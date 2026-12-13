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

// Vesipisarat: oma pistejärjestelmä (pyöreät, erikokoiset, valaistus taivaan mukaan). Veteen putoava pisara kuolee
// ja tekee pintaan pienen sysäyksen aaltokenttään, joten roiskeista syntyy omia pikku väreitä.
const SPRAY_N = 1600;
class Spray {
  constructor(scene) {
    this.pos = new Float32Array(SPRAY_N * 3); this.vel = new Float32Array(SPRAY_N * 3);
    this.size = new Float32Array(SPRAY_N); this.life = new Float32Array(SPRAY_N); this.life0 = new Float32Array(SPRAY_N);
    for (let i = 0; i < SPRAY_N; i++) this.pos[i * 3 + 1] = -9999;
    const geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.pos, 3); this.sizeAttr = new THREE.BufferAttribute(new Float32Array(SPRAY_N), 1);
    geo.setAttribute('position', this.posAttr); geo.setAttribute('psize', this.sizeAttr);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 300 }, uColor: { value: new THREE.Color(0.8, 0.85, 0.9) } },
      vertexShader: `attribute float psize; uniform float uScale; varying float vS;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = max(psize * uScale / -mv.z, 1.0); vS = gl_PointSize; }`,
      fragmentShader: `uniform vec3 uColor; varying float vS;
        void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard;
          float hl = vS > 3.0 ? smoothstep(0.06, 0.0, dot(d + vec2(0.15, 0.15), d + vec2(0.15, 0.15))) : 0.0;   // pieni kiilto isoissa pisaroissa
          gl_FragColor = vec4(uColor * (0.7 + hl * 0.9), 1.0); }`,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.onBeforeRender = (renderer, scene, camera) => {
      const rt = renderer.getRenderTarget();
      const h = rt ? rt.height : renderer.domElement.height;
      this.mat.uniforms.uScale.value = h * 0.5 * camera.projectionMatrix.elements[5];
    };
    scene.add(this.points);
    this.i = 0; this.alive = 0;
  }
  // x,y,z lähtöpiste; vx,vy,vz perusnopeus; jitter satunnaisvaihtelu; size pisaran halkaisija (m)
  drop(x, y, z, vx, vy, vz, jitter, size, life = 1.2) {
    const i = this.i++ % SPRAY_N, j = i * 3;
    this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z;
    this.vel[j] = vx + (Math.random() - 0.5) * jitter; this.vel[j + 1] = vy * (0.7 + Math.random() * 0.5); this.vel[j + 2] = vz + (Math.random() - 0.5) * jitter;
    this.size[i] = size * (0.5 + Math.random()); this.life[i] = this.life0[i] = life * (0.7 + Math.random() * 0.5);
  }
  update(dt, fx) {
    const S = this.sizeAttr.array;
    let alive = 0;
    for (let i = 0; i < SPRAY_N; i++) {
      if (this.life[i] <= 0) continue;
      const j = i * 3;
      this.life[i] -= dt;
      // ilmanvastus: pienet pisarat hidastuvat enemmän
      const drag = Math.exp(-dt * (0.4 + 0.012 / this.size[i]));
      this.vel[j] *= drag; this.vel[j + 2] *= drag; this.vel[j + 1] = this.vel[j + 1] * drag - 9.81 * dt;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      const x = this.pos[j], y = this.pos[j + 1], z = this.pos[j + 2];
      if (this.vel[j + 1] < 0 && y < WATER_LEVEL) {
        if (fx.isWet(x, z)) { fx.push(x, z, Math.min(0.012, this.size[i] * 0.25), 0.2); if (this.size[i] > 0.02) fx.addFoam(x, z, 0.05, 0.08); this.life[i] = 0; }   // pisara osuu pintaan
        else if (y < fx.T.height(x, z) + 0.02) this.life[i] = 0;
      } else if (this.vel[j + 1] < 0 && y < WATER_LEVEL + 3 && y < fx.T.height(x, z) + 0.02) this.life[i] = 0;   // maahan
      if (this.life[i] <= 0) { this.pos[j + 1] = -9999; S[i] = 0; continue; }
      S[i] = this.size[i] * Math.min(1, this.life[i] / (this.life0[i] * 0.25));   // kutistuu lopussa
      alive++;
    }
    this.alive = alive;
    this.posAttr.needsUpdate = true; this.sizeAttr.needsUpdate = true;
  }
}

export class WaterFX {
  constructor(scene, particles, terrain) {
    this.particles = particles;
    this.T = terrain;
    this.h0 = new Float32Array(N * N);
    this.h1 = new Float32Array(N * N);
    this.wet = new Uint8Array(N * N);      // 1 = vettä, 0 = kuiva maa (reuna)
    this.c2 = new Float32Array(N * N);     // (c dt / dx)^2 ruuduittain: matalan veden aaltonopeus c = sqrt(g * syvyys)
    this.foam = new Float32Array(N * N);   // vaahto 0..1: syntyy pyörteistä ja roiskeista, leviää ja hajoaa
    this.data = new Uint16Array(N * N * 2);   // r = pinnan korkeus, g = vaahto
    this.tex = new THREE.DataTexture(this.data, N, N, THREE.RGFormat, THREE.HalfFloatType);
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.tex.wrapS = this.tex.wrapT = THREE.ClampToEdgeWrapping;
    this.tex.needsUpdate = true;
    this.origin = new THREE.Vector2(1e9, 1e9);   // alueen kulma maailmassa (x, z)
    this.uniforms = { tex: this.tex, origin: this.origin, size: SIZE, active: 0 };
    this.acc = 0; this.step = 0; this.wasAir = false; this.wasWet = false; this.energy = 0;
    this.spray = new Spray(scene); this.drip = 0; this.jet = -1; this.jetPos = [0, 0]; this.foot = 1; this.maxDepth = 0;
  }

  recenter(px, pz) {
    const ox = Math.round((px - SIZE / 2) / CELL) * CELL, oz = Math.round((pz - SIZE / 2) / CELL) * CELL;
    const di = Math.round((ox - this.origin.x) / CELL), dj = Math.round((oz - this.origin.y) / CELL);
    if (di === 0 && dj === 0) return;
    // siirretään kenttää, jotta aallot pysyvät paikoillaan maailmassa
    const a0 = new Float32Array(N * N), a1 = new Float32Array(N * N), f0 = new Float32Array(N * N);
    if (Math.abs(di) < N && Math.abs(dj) < N) {
      for (let j = 0; j < N; j++) { const sj = j + dj; if (sj < 0 || sj >= N) continue;
        for (let i = 0; i < N; i++) { const si = i + di; if (si < 0 || si >= N) continue;
          a0[j * N + i] = this.h0[sj * N + si]; a1[j * N + i] = this.h1[sj * N + si]; f0[j * N + i] = this.foam[sj * N + si]; } }
    }
    this.h0 = a0; this.h1 = a1; this.foam = f0;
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

  // Sysäys säilyttää veden määrän: keskelle kuoppa, ympärille yhtä suuri tilavuus leveämpänä kohoumana
  // (pelkkä painaminen kerryttäisi pelaajan ympärille pysyvän kuopan).
  push(x, z, amount, radius) {
    const ci = (x - this.origin.x) / CELL, cj = (z - this.origin.y) / CELL, r = Math.max(1, radius / CELL);
    const R = r * 2.2, i0 = Math.max(1, Math.floor(ci - R * 2)), i1 = Math.min(N - 2, Math.ceil(ci + R * 2));
    const j0 = Math.max(1, Math.floor(cj - R * 2)), j1 = Math.min(N - 2, Math.ceil(cj + R * 2));
    const k2 = amount * (r * r) / (R * R);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d2 = (i - ci) ** 2 + (j - cj) ** 2;
      if (d2 > 4 * R * R) continue;
      const k = j * N + i;
      if (this.wet[k]) this.h1[k] += -amount * Math.exp(-d2 / (r * r) * 1.5) + k2 * Math.exp(-d2 / (R * R) * 1.5);
    }
    this.energy = 1;
  }
  // Vaahtoa kohtaan (roiske, alastulo, pisaran osuma)
  addFoam(x, z, amount, radius) {
    const ci = (x - this.origin.x) / CELL, cj = (z - this.origin.y) / CELL, r = Math.max(0.7, radius / CELL);
    const i0 = Math.max(1, Math.floor(ci - r * 2)), i1 = Math.min(N - 2, Math.ceil(ci + r * 2));
    const j0 = Math.max(1, Math.floor(cj - r * 2)), j1 = Math.min(N - 2, Math.ceil(cj + r * 2));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * N + i;
      if (!this.wet[k]) continue;
      const d2 = ((i - ci) ** 2 + (j - cj) ** 2) / (r * r);
      if (d2 < 4) this.foam[k] = Math.min(1, this.foam[k] + amount * Math.exp(-d2 * 1.2) * (0.6 + Math.random() * 0.8));
    }
    this.energy = Math.max(this.energy, 0.02);
  }

  isWet(x, z) {
    const i = Math.round((x - this.origin.x) / CELL), j = Math.round((z - this.origin.y) / CELL);
    if (i < 1 || j < 1 || i > N - 2 || j > N - 2) return this.T.height(x, z) < WATER_LEVEL;
    return this.wet[j * N + i] === 1;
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
    // Vaahto: rajusti liikkuva pinta (nopea pystyliike) vaahtoaa; vaahto leviää hiukan ja hajoaa. Hajoaminen on
    // osin tasaista (ohut vaahto katoaa kokonaan noin 2-3 s:ssa), ettei himmeä vaahtovana jää kellumaan pitkäksi aikaa.
    const F = this.foam;
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i;
      if (!w[k]) { F[k] = 0; continue; }
      const v = Math.abs(a[k] - b[k]);
      let f = F[k] * 0.984 - 0.0016 + Math.max(0, v - 0.005) * 0.7;
      f += ((F[k - 1] + F[k + 1] + F[k - N] + F[k + N]) * 0.25 - F[k]) * 0.04;
      F[k] = f > 1 ? 1 : f < 0 ? 0 : f;
    }
    this.h0 = b; this.h1 = a;
  }

  // Rengasmainen roiske (alastulo): kruunu ulospäin ja ylös
  crown(x, z, n, r, out, up, size) {
    const S = this.spray;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = out * (0.6 + Math.random() * 0.6);
      S.drop(x + c * r, WATER_LEVEL + 0.03, z + s * r, c * o, up, s * o, 0.5, size);
    }
  }
  splash(x, z, n, up, spread) { this.crown(x, z, n, 0.15, spread, up, 0.022); }

  update(dt, player, sky) {
    const S = this.spray;
    // pisaroiden väri valaistuksen mukaan (yöllä tummat)
    if (sky && sky.hemi) {
      const c = S.mat.uniforms.uColor.value;
      const sk = sky.sun.intensity * 0.12, hk = sky.hemi.intensity * 0.55, hc = sky.hemi.color, sc = sky.sun.color;
      c.setRGB(hc.r * hk + sc.r * sk, hc.g * hk + sc.g * sk, hc.b * hk + sc.b * sk);
      c.multiply(this.tint || (this.tint = new THREE.Color(0.86, 0.92, 0.95)));
    }
    S.update(dt, this);
    const p = player.pos;
    const depth = WATER_LEVEL - p.y;
    const wet = depth > 0.03 || player.swimming;
    const air = !player.onGround && !player.swimming;
    // vartalosta valuu vettä, kun noustaan syvästä vedestä
    if (wet) this.maxDepth = Math.max(this.maxDepth * 0.98, depth); 
    if (this.wasWet && !wet && this.maxDepth > 0.35) { this.drip = Math.min(2.2, this.maxDepth * 2.5); this.maxDepth = 0; }
    if (this.drip > 0) {
      this.drip -= dt;
      const n = Math.random() < this.drip * 20 * dt ? 1 : 0;
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2, r = 0.24 + Math.random() * 0.06;
        S.drop(p.x + Math.cos(a) * r, p.y + 0.15 + Math.random() * 1.1, p.z + Math.sin(a) * r, player.vel.x * 0.8, -0.2, player.vel.z * 0.8, 0.1, 0.011, 1);
      }
    }
    // keskisuihku (Worthingtonin suihku) hetki alastulon jälkeen
    if (this.jet >= 0) { this.jet -= dt; if (this.jet < 0) for (let k = 0; k < 18; k++) S.drop(this.jetPos[0], WATER_LEVEL + 0.05, this.jetPos[1], 0, 3.2 + Math.random() * 1.6, 0, 0.7, 0.03); }
    // simulaatio käyntiin jo veden lähellä (rannalta katsottuna ja veteen hypätessä), tarkistus ~3 kertaa sekunnissa
    this.nearT = (this.nearT || 0) - dt;
    if (this.nearT <= 0) {
      this.nearT = 0.3; this.nearWater = false;
      for (let k = 0; k < 12 && !this.nearWater; k++) {
        const a = k / 12 * Math.PI * 2, r = k % 2 ? 5 : 10;
        if (this.T.height(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r) < WATER_LEVEL) this.nearWater = true;
      }
    }
    const near = wet || this.nearWater || this.T.height(p.x, p.z) < 0.6;
    if (!near && this.energy < 0.01) { this.uniforms.active = Math.max(0, this.uniforms.active - dt); this.wasAir = air; this.wasWet = wet; return; }
    this.uniforms.active = Math.min(1, this.uniforms.active + dt * 2);
    if (Math.hypot(p.x - (this.origin.x + SIZE / 2), p.z - (this.origin.y + SIZE / 2)) > 3) this.recenter(p.x, p.z);
    const hs = Math.hypot(player.vel.x, player.vel.z);
    if (wet && !air) {
      const dx = hs > 0.01 ? player.vel.x / hs : 0, dz = hs > 0.01 ? player.vel.z / hs : 0;
      const dsh = Math.min(depth, 0.6);   // vesi säärien korkeudella
      // jalat/vartalo työntävät vettä koko ajan liikkuessa (keulaaalto), askeleista lisäsysäys
      if (hs > 0.3) { const a = 0.0026 * hs * Math.min(1, depth * 3 + 0.3); this.push(p.x + dx * 0.3, p.z + dz * 0.3, -a, 0.24); this.push(p.x - dx * 0.25, p.z - dz * 0.25, a, 0.24); }   // keulaaalto edessä, vana takana
      // jatkuva roiske säärien edestä (enemmän juostessa ja syvemmällä, ei uidessa)
      if (hs > 0.8 && !player.swimming) {
        const rate = hs * hs * (0.5 + dsh * 6) * 1.6;
        let n = Math.floor(rate * dt + Math.random());
        while (n-- > 0) {
          const sd = (Math.random() - 0.5) * 0.4;
          S.drop(p.x + dx * 0.25 - dz * sd, WATER_LEVEL + 0.03, p.z + dz * 0.25 + dx * sd, dx * hs * 0.55 - dz * sd * 2, 0.8 + hs * 0.3, dz * hs * 0.55 + dx * sd * 2, 0.6, 0.013, 0.9);
        }
      }
      this.step += dt * (1.6 + hs * 0.35);
      if (hs > 0.5 && this.step >= 1) {
        this.step = 0; this.foot = -this.foot;
        this.push(p.x, p.z, 0.03 * Math.min(1.5, 0.4 + depth * 2), 0.22);
        this.addFoam(p.x + dx * 0.25, p.z + dz * 0.25, 0.3 + Math.min(0.25, hs * 0.05), 0.26);   // askel kuohauttaa
        if (!player.swimming) {
          // jalka potkaisee vettä eteen ja sivulle: pisaraviuhka
          const fx = p.x - dz * 0.14 * this.foot, fz = p.z + dx * 0.14 * this.foot;
          const n = Math.round((6 + hs * 4) * (0.6 + dsh * 2.5));
          for (let k = 0; k < n; k++) {
            const sp = hs * (0.45 + Math.random() * 0.6), side = (Math.random() - 0.5) * 1.4 + this.foot * 0.3;
            S.drop(fx + dx * 0.15, WATER_LEVEL + 0.04, fz + dz * 0.15, dx * sp - dz * side, 1.2 + dsh * 2.2 + hs * 0.2, dz * sp + dx * side, 0.5, 0.019);
          }
        } else this.crown(p.x + dx * 0.4, p.z + dz * 0.4, 8, 0.2, 0.8, 1.0, 0.03);   // uintivedot
      }
    }
    if (this.wasAir && !air && wet) {   // alastulo veteen: kruunu, sivuroiske ja keskisuihku
      const vy = Math.abs(player.vel.y || 5);
      this.push(p.x, p.z, 0.18, 0.38);
      this.crown(p.x, p.z, 80, 0.3, 1.6 + vy * 0.25, 2.2 + vy * 0.3, 0.026);
      this.crown(p.x, p.z, 40, 0.2, 3.0, 1.0, 0.016);
      this.jet = 0.14; this.jetPos[0] = p.x; this.jetPos[1] = p.z;
      this.addFoam(p.x, p.z, 0.95, 0.6);
    }
    if (!this.wasAir && air && this.wasWet) { this.push(p.x, p.z, 0.08, 0.3); this.addFoam(p.x, p.z, 0.45, 0.32); this.crown(p.x, p.z, 34, 0.2, 1.2, 2.4, 0.022); }   // ponnistus vedestä
    this.wasAir = air; this.wasWet = wet;
    // simulaatio kiinteällä askeleella (60 Hz)
    this.acc += Math.min(dt, 0.1);
    let steps = 0;
    while (this.acc >= DT && steps < 6) { this.acc -= DT; this.simulate(); steps++; }
    if (steps) {
      let e = 0;
      const h = this.h1, D = this.data;
      const F = this.foam;
      for (let k = 0; k < N * N; k++) { const v = h[k]; e += v * v + F[k] * 0.05; D[k * 2] = THREE.DataUtils.toHalfFloat(v); D[k * 2 + 1] = THREE.DataUtils.toHalfFloat(F[k]); }
      this.energy = e;
      this.tex.needsUpdate = true;
    }
  }
}

// Suokartta vedelle: suon peittävyys (bogMask) 4 m ruuduin 384 m alueelta pelaajan ympäriltä. Jälkikäsittely
// värjää vain suon vedet humusvedeksi (ruskeanvihreä, sameaa, levää ja limaskaa pinnalla); järvet pysyvät
// järvivetenä, vaikka pelaaja seisoisi suon laidalla. Kartta lasketaan uudelleen taustalla muutama rivi kerrallaan,
// kun pelaaja on siirtynyt 64 m, ettei peli nyki.
const BN = 96, BCELL = 4;
export class BogMap {
  constructor() {
    this.data = new Uint8Array(BN * BN);
    this.back = new Uint8Array(BN * BN);
    this.tex = new THREE.DataTexture(this.data, BN, BN, THREE.RedFormat, THREE.UnsignedByteType);
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.tex.wrapS = this.tex.wrapT = THREE.ClampToEdgeWrapping;
    this.tex.needsUpdate = true;
    this.origin = new THREE.Vector2(1e9, 1e9);
    this.size = BN * BCELL;
    this.row = -1; this.next = null;
  }
  update(T, px, pz, all = false) {
    if (!T) return;
    if (T !== this.T) { this.T = T; this.origin.set(1e9, 1e9); this.row = -1; }   // uusi maailma
    if (this.row < 0) {
      const cx = this.origin.x + this.size / 2, cz = this.origin.y + this.size / 2;
      if (Math.abs(px - cx) < 64 && Math.abs(pz - cz) < 64) return;
      this.next = [Math.round((px - this.size / 2) / BCELL) * BCELL, Math.round((pz - this.size / 2) / BCELL) * BCELL];
      this.row = 0;
      all = all || this.origin.x > 1e8;                           // ensimmäinen kerta kerralla valmiiksi
    }
    const [ox, oz] = this.next;
    const end = all ? BN : Math.min(BN, this.row + 6);
    for (; this.row < end; this.row++) for (let i = 0; i < BN; i++) {
      this.back[this.row * BN + i] = Math.round(Math.min(1, T.bogMask(ox + (i + 0.5) * BCELL, oz + (this.row + 0.5) * BCELL)) * 255);
    }
    if (this.row >= BN) {
      [this.data, this.back] = [this.back, this.data];
      this.tex.image.data = this.data; this.tex.needsUpdate = true;
      this.origin.set(ox, oz); this.row = -1;
    }
  }
}
