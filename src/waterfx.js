// Vesiefektit pelaajan ympärillä (järvi, joki, suolampi, rimpi): askeleista pieni loiskahdus, hypystä ja
// alastulosta roiskahdus, ja kohdasta lähtevät laajenevat aaltorenkaat. Toimii kaikessa vedessä, jonka pinta
// on WATER_LEVEL-tasolla (saaren yhteinen vesitaso).
import * as THREE from 'three';
import { WATER_LEVEL } from './terrain.js';

const RINGS = 28;

export class WaterFX {
  constructor(scene, particles) {
    this.particles = particles;
    const geo = new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2);
    this.rings = [];
    for (let i = 0; i < RINGS; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xdfeaf0, transparent: true, opacity: 0, depthWrite: false });
      const m = new THREE.Mesh(geo, mat);
      m.visible = false; m.renderOrder = 2;
      scene.add(m);
      this.rings.push({ m, t: 0, life: 1, r0: 0.2, r1: 1.5, a: 0.5 });
    }
    this.ri = 0;
    this.step = 0;
    this.idle = 0;
    this.wasAir = false;
    this.wasWet = false;
  }

  ring(x, z, r0, r1, life, a) {
    const R = this.rings[this.ri++ % RINGS];
    R.m.position.set(x, WATER_LEVEL + 0.015, z);
    R.t = 0; R.life = life; R.r0 = r0; R.r1 = r1; R.a = a;
    R.m.visible = true;
  }

  splash(x, z, n, up, spread) {
    this.particles.emit(x, WATER_LEVEL + 0.05, z, n, 0xd6e6ee, { speed: spread, up, grav: -9, life: 0.55, spread: 0.25 });
  }

  update(dt, player, sky) {
    const p = player.pos;
    const depth = WATER_LEVEL - p.y;                       // kuinka syvällä jalat ovat
    const wet = depth > 0.03 || player.swimming;
    const hs = Math.hypot(player.vel.x, player.vel.z);
    const air = !player.onGround && !player.swimming;
    const dim = 1 - (sky.night || 0) * 0.65;
    if (wet && !air) {
      if (hs > 0.5) {
        // askeleet: loiskahdus ja pieni rengas noin 2,5 kertaa sekunnissa kävellen, tiheämmin juosten
        this.step += dt * (1.6 + hs * 0.35);
        if (this.step >= 1) {
          this.step = 0;
          const fx = p.x + player.vel.x * 0.12, fz = p.z + player.vel.z * 0.12;
          this.splash(fx, fz, player.swimming ? 4 : 5 + Math.min(6, depth * 10), 1.2 + Math.min(1.2, depth * 2), 0.9);
          this.ring(fx, fz, 0.15, 1.3 + Math.min(1, depth), 1.1, 0.5 * dim);
        }
      } else {
        // paikallaan: hiljaiset renkaat silloin tällöin
        this.idle -= dt;
        if (this.idle <= 0) { this.idle = 1.6 + Math.random() * 1.2; this.ring(p.x, p.z, 0.3, 1.1, 1.6, 0.28 * dim); }
      }
    }
    // Alastulo veteen: isompi roiskahdus ja kaksi rengasta
    if (this.wasAir && !air && wet) {
      this.splash(p.x, p.z, 22, 3.2, 2.2);
      this.ring(p.x, p.z, 0.2, 2.4, 1.4, 0.6 * dim);
      this.ring(p.x, p.z, 0.1, 1.4, 1.0, 0.45 * dim);
    }
    // Hyppy vedestä: roiskahdus ponnistuskohtaan
    if (!this.wasAir && air && this.wasWet) {
      this.splash(p.x, p.z, 12, 2.4, 1.4);
      this.ring(p.x, p.z, 0.15, 1.6, 1.1, 0.45 * dim);
    }
    this.wasAir = air;
    this.wasWet = wet;
    for (const R of this.rings) {
      if (!R.m.visible) continue;
      R.t += dt;
      const k = R.t / R.life;
      if (k >= 1) { R.m.visible = false; continue; }
      const e = 1 - (1 - k) * (1 - k);                       // hidastuva laajeneminen
      const r = R.r0 + (R.r1 - R.r0) * e;
      R.m.scale.set(r, 1, r);
      R.m.material.opacity = R.a * (1 - k) * (1 - k);
    }
  }
}
