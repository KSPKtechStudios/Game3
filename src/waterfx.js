// Realistinen vesi pelaajan ympärillä: vaimennettu aaltoyhtälö (korkeuskenttä) 128 x 128 ruudukossa, 0,2 m ruudut
// (~26 x 26 m), joka seuraa pelaajaa. Kuiva maa on heijastava reuna (aallot kimpoavat rannoista). Liike vedessä,
// askeleet ja hypyt työntävät pintaa; aallot etenevät, interferoivat ja vaimenevat. Vesivarjostin (post.js) lukee
// kentän kallistuksen, joten aallot taittavat heijastukset ja valon kuten oikeassa vedessä. Pisarat ovat
// hiukkasia, jotka kaartuvat painovoiman mukaan.
import * as THREE from 'three';
import { WATER_LEVEL } from './terrain.js';

const N = 128, CELL = 0.2, SIZE = N * CELL;
const DT = 1 / 60;
const DAMP = 0.994;       // vaimennus per askel (~0,7 / s)

export class WaterFX {
  constructor(scene, particles, terrain) {
    this.particles = particles;
    this.T = terrain;
    this.h0 = new Float32Array(N * N);
    this.h1 = new Float32Array(N * N);
    this.wet = new Uint8Array(N * N);      // 1 = vettä, 0 = kuiva maa (reuna)
    this.c2 = new Float32Array(N * N);     // (c dt / dx)^2 ruuduittain: matalan veden aaltonopeus c = sqrt(g * syvyys)
    this.data = new Uint16Array(N * N);
    this.tex = new THREE.DataTexture(this.data, N, N, THREE.RedFormat, THREE.HalfFloatType);
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.tex.wrapS = this.tex.wrapT = THREE.ClampToEdgeWrapping;
    this.tex.needsUpdate = true;
    this.origin = new THREE.Vector2(1e9, 1e9);   // alueen kulma maailmassa (x, z)
    this.uniforms = { tex: this.tex, origin: this.origin, size: SIZE, active: 0 };
    this.acc = 0; this.step = 0; this.wasAir = false; this.wasWet = false; this.energy = 0;
  }

  recenter(px, pz) {
    const ox = Math.round((px - SIZE / 2) / CELL) * CELL, oz = Math.round((pz - SIZE / 2) / CELL) * CELL;
    const di = Math.round((ox - this.origin.x) / CELL), dj = Math.round((oz - this.origin.y) / CELL);
    if (di === 0 && dj === 0) return;
    // siirretään kenttää, jotta aallot pysyvät paikoillaan maailmassa
    const a0 = new Float32Array(N * N), a1 = new Float32Array(N * N);
    if (Math.abs(di) < N && Math.abs(dj) < N) {
      for (let j = 0; j < N; j++) { const sj = j + dj; if (sj < 0 || sj >= N) continue;
        for (let i = 0; i < N; i++) { const si = i + di; if (si < 0 || si >= N) continue;
          a0[j * N + i] = this.h0[sj * N + si]; a1[j * N + i] = this.h1[sj * N + si]; } }
    }
    this.h0 = a0; this.h1 = a1;
    this.origin.set(ox, oz);
    // kuivan maan maski (harva näytteistys, 2 x 2 ruutua)
    for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) {
      const d = WATER_LEVEL - this.T.height(ox + (i + 1) * CELL, oz + (j + 1) * CELL);
      const w = d > 0.02 ? 1 : 0;
      const c = Math.sqrt(9.81 * Math.min(Math.max(d, 0.04), 0.8));     // 0,6 ... 2,8 m/s
      const c2 = (c * DT / CELL) ** 2;
      for (const k of [j * N + i, j * N + i + 1, (j + 1) * N + i, (j + 1) * N + i + 1]) { this.wet[k] = w; this.c2[k] = c2; }
    }
  }

  push(x, z, amount, radius) {
    const ci = (x - this.origin.x) / CELL, cj = (z - this.origin.y) / CELL, r = Math.max(1, radius / CELL);
    const i0 = Math.max(1, Math.floor(ci - r * 2)), i1 = Math.min(N - 2, Math.ceil(ci + r * 2));
    const j0 = Math.max(1, Math.floor(cj - r * 2)), j1 = Math.min(N - 2, Math.ceil(cj + r * 2));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d2 = ((i - ci) ** 2 + (j - cj) ** 2) / (r * r);
      if (d2 > 4) continue;
      const k = j * N + i;
      if (this.wet[k]) this.h1[k] -= amount * Math.exp(-d2 * 1.5);
    }
    this.energy = 1;
  }

  simulate() {
    const a = this.h0, b = this.h1, w = this.wet, C = this.c2;
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i;
      if (!w[k]) { a[k] = 0; continue; }
      const c = b[k];
      // heijastava reuna: kuiva naapuri käyttäytyy kuin sama korkeus (Neumann)
      const l = w[k - 1] ? b[k - 1] : c, r = w[k + 1] ? b[k + 1] : c, u = w[k - N] ? b[k - N] : c, d = w[k + N] ? b[k + N] : c;
      a[k] = (2 * c - a[k] + C[k] * (l + r + u + d - 4 * c)) * DAMP;
    }
    this.h0 = b; this.h1 = a;
  }

  splash(x, z, n, up, spread) {
    this.particles.emit(x, WATER_LEVEL + 0.05, z, n, 0xc8d8e0, { speed: spread, up, grav: -9.8, life: 0.6, spread: 0.2 });
  }

  update(dt, player, sky) {
    const p = player.pos;
    const depth = WATER_LEVEL - p.y;
    const wet = depth > 0.03 || player.swimming;
    const air = !player.onGround && !player.swimming;
    const near = wet || this.T.height(p.x, p.z) < 0.6;
    if (!near && this.energy < 0.01) { this.uniforms.active = Math.max(0, this.uniforms.active - dt); return; }
    this.uniforms.active = Math.min(1, this.uniforms.active + dt * 2);
    if (Math.hypot(p.x - (this.origin.x + SIZE / 2), p.z - (this.origin.y + SIZE / 2)) > 3) this.recenter(p.x, p.z);
    const hs = Math.hypot(player.vel.x, player.vel.z);
    if (wet && !air) {
      // jalat/vartalo työntävät vettä koko ajan liikkuessa (keulaaalto), askeleista lisäsysäys
      if (hs > 0.3) this.push(p.x + player.vel.x * 0.05, p.z + player.vel.z * 0.05, 0.0026 * hs * Math.min(1, depth * 3 + 0.3), 0.26);
      this.step += dt * (1.6 + hs * 0.35);
      if (hs > 0.5 && this.step >= 1) {
        this.step = 0;
        this.push(p.x, p.z, 0.03 * Math.min(1.5, 0.4 + depth * 2), 0.22);
        if (Math.random() < 0.7) this.splash(p.x + player.vel.x * 0.1, p.z + player.vel.z * 0.1, 3 + Math.min(5, depth * 8), 1.0 + Math.min(1.2, depth * 2), 0.7);
      }
    }
    if (this.wasAir && !air && wet) { this.push(p.x, p.z, 0.18, 0.38); this.splash(p.x, p.z, 20, 3.0, 2.0); }   // alastulo veteen
    if (!this.wasAir && air && this.wasWet) { this.push(p.x, p.z, 0.08, 0.3); this.splash(p.x, p.z, 10, 2.2, 1.3); }   // hyppy vedestä
    this.wasAir = air; this.wasWet = wet;
    // simulaatio kiinteällä askeleella (60 Hz)
    this.acc += Math.min(dt, 0.1);
    let steps = 0;
    while (this.acc >= DT && steps < 6) { this.acc -= DT; this.simulate(); steps++; }
    if (steps) {
      let e = 0;
      const h = this.h1, D = this.data;
      for (let k = 0; k < N * N; k++) { const v = h[k]; e += v * v; D[k] = THREE.DataUtils.toHalfFloat(v); }
      this.energy = e;
      this.tex.needsUpdate = true;
    }
  }
}
