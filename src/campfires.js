// Nuotiot: valo, lämpö, lepopaikka ja suoja hiisiltä.
import * as THREE from 'three';
import { makeFireStones } from './models.js';
import { terrainRockTexture } from './textures.js';

export class Campfires {
  constructor(scene, world, particles) {
    this.scene = scene; this.world = world; this.particles = particles;
    this.list = [];
    this.lights = [];
    for (let i = 0; i < 4; i++) {
      const l = new THREE.PointLight(0xff8a3a, 0, 22, 1.3);
      scene.add(l);
      this.lights.push(l);
    }
    this.stoneGeo = makeFireStones();
    this.stoneMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: terrainRockTexture() });
    this.flameMat1 = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.4, 0.25), transparent: true, opacity: 0.9 });
    this.flameMat2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 1.2) });
    this.flameGeo = new THREE.ConeGeometry(0.32, 0.9, 5);
    this.t = 0;
  }

  add(x, z) {
    const y = this.world.terrain.height(x, z);
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const stones = new THREE.Mesh(this.stoneGeo, this.stoneMat);
    stones.castShadow = stones.receiveShadow = true;
    group.add(stones);
    const f1 = new THREE.Mesh(this.flameGeo, this.flameMat1);
    f1.position.y = 0.5;
    const f2 = new THREE.Mesh(this.flameGeo, this.flameMat2);
    f2.scale.setScalar(0.55);
    f2.position.y = 0.45;
    group.add(f1, f2);
    this.scene.add(group);
    const fire = { x, y, z, group, f1, f2, seed: Math.random() * 10 };
    this.list.push(fire);
    return fire;
  }

  nearest(x, z) {
    let best = null, bd = Infinity;
    for (const f of this.list) { const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; best = f; } }
    return best ? { fire: best, dist: bd } : null;
  }

  update(dt, px, pz, night) {
    this.t += dt;
    for (const f of this.list) {
      const s = 1 + Math.sin(this.t * 13 + f.seed) * 0.12 + Math.sin(this.t * 7.3 + f.seed) * 0.1;
      f.f1.scale.set(1, s, 1);
      f.f1.rotation.y += dt * 2;
      f.f2.scale.set(0.55, 0.55 * (2 - s), 0.55);
      if (Math.hypot(f.x - px, f.z - pz) < 70 && Math.random() < dt * 14) {
        this.particles.emit(f.x, f.y + 0.8, f.z, 1, Math.random() < 0.5 ? 0xffb040 : 0xff6a20, { speed: 0.4, up: 2.5, grav: 0.4, life: 1.2, spread: 0.4 });
      }
    }
    const sorted = [...this.list].sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz));
    this.lights.forEach((l, i) => {
      const f = sorted[i];
      if (!f) { l.intensity = 0; return; }
      l.position.set(f.x, f.y + 1.3, f.z);
      l.intensity = (7 + night * 14) * (0.85 + Math.sin(this.t * 11 + f.seed) * 0.1 + Math.sin(this.t * 17 + f.seed) * 0.05);
    });
  }
}
