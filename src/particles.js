// Kevyt hiukkasjärjestelmä: lastut, kipinät, savu.
import * as THREE from 'three';

export class Particles {
  constructor(scene, n = 800, size = 0.07) {
    this.n = n;
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    this.grav = new Float32Array(n);
    for (let i = 0; i < n; i++) this.pos[i * 3 + 1] = -9999;
    const geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.pos, 3);
    this.colAttr = new THREE.BufferAttribute(this.col, 3);
    geo.setAttribute('position', this.posAttr);
    geo.setAttribute('color', this.colAttr);
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({ size, vertexColors: true }));
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.i = 0;
    this.c = new THREE.Color();
  }

  emit(x, y, z, count, color, { speed = 2, up = 2, grav = -9, life = 0.8, spread = 0.3, glow = 1, vel = null } = {}) {
    this.c.set(color).multiplyScalar(glow);
    for (let k = 0; k < count; k++) {
      const i = this.i++ % this.n, j = i * 3;
      this.pos[j] = x + (Math.random() - 0.5) * spread;
      this.pos[j + 1] = y + (Math.random() - 0.5) * spread;
      this.pos[j + 2] = z + (Math.random() - 0.5) * spread;
      const a = Math.random() * Math.PI * 2, s = Math.random() * speed;
      this.vel[j] = Math.cos(a) * s + (vel ? vel[0] : 0);
      this.vel[j + 1] = up * (0.5 + Math.random() * 0.5) + (vel ? vel[1] : 0);
      this.vel[j + 2] = Math.sin(a) * s + (vel ? vel[2] : 0);
      const v = 0.8 + Math.random() * 0.4;
      this.col[j] = this.c.r * v; this.col[j + 1] = this.c.g * v; this.col[j + 2] = this.c.b * v;
      this.life[i] = life * (0.6 + Math.random() * 0.6);
      this.grav[i] = grav;
    }
  }

  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      const j = i * 3;
      this.life[i] -= dt;
      this.vel[j + 1] += this.grav[i] * dt;
      this.pos[j] += this.vel[j] * dt;
      this.pos[j + 1] += this.vel[j + 1] * dt;
      this.pos[j + 2] += this.vel[j + 2] * dt;
      if (this.life[i] <= 0) this.pos[j + 1] = -9999;
    }
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }
}
