// Hiidet: yöllä korvesta nousevat pahat metsänhenget.
import * as THREE from 'three';
import { BIOME } from './terrain.js';
import { hiisiSkinTexture, barkTexture, leafTexture } from './textures.js';

const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

let shared = null;
function sharedAssets() {
  if (shared) return shared;
  const tex = hiisiSkinTexture();
  shared = {
    tex,
    horn: new THREE.MeshLambertMaterial({ map: barkTexture([90, 72, 54], 45) }),
    moss: new THREE.MeshLambertMaterial({ map: leafTexture([70, 100, 48], 73), alphaTest: 0.4, side: THREE.DoubleSide }),
    eye: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 3.0, 0.6) }),
  };
  return shared;
}

// Hiisi: kumara, pitkäkätinen ja sammaleinen korven henki (~2,2 m), silmät hehkuvat
function makeHiisi() {
  const S = sharedAssets();
  const skin = new THREE.MeshLambertMaterial({ map: S.tex });
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const M = (geo, m, x, y, z, parent = inner) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 9);
  const torso = M(cap(0.34, 0.55), skin, 0, 1.28, 0.05);
  torso.rotation.x = 0.55; torso.scale.set(1.15, 1, 0.9);
  M(new THREE.SphereGeometry(0.36, 10, 8), skin, 0, 0.98, 0.08);
  const head = new THREE.Group();
  head.position.set(0, 1.78, 0.42);
  inner.add(head);
  M(new THREE.SphereGeometry(0.25, 12, 10), skin, 0, 0, 0, head).scale.set(1, 0.9, 1.05);
  M(new THREE.ConeGeometry(0.07, 0.38, 6), skin, 0, -0.08, 0.3, head).rotation.x = Math.PI / 2 + 0.5;
  for (const sx of [-1, 1]) {
    M(new THREE.ConeGeometry(0.06, 0.26, 5), skin, sx * 0.26, 0.04, -0.02, head).rotation.z = -sx * 1.25;
    M(new THREE.SphereGeometry(0.045, 6, 4), S.eye, sx * 0.09, 0.05, 0.22, head);
    const horn = M(new THREE.CylinderGeometry(0.018, 0.045, 0.5, 5), S.horn, sx * 0.14, 0.28, -0.05, head);
    horn.rotation.z = -sx * 0.6; horn.rotation.x = -0.4;
  }
  M(new THREE.ConeGeometry(0.16, 0.42, 7, 1, true), S.moss, 0, -0.32, 0.08, head).rotation.x = Math.PI; // sammalparta
  M(new THREE.SphereGeometry(0.4, 8, 6), S.moss, 0, 1.48, -0.18).scale.set(1.1, 0.6, 0.8);           // sammalta selässä
  const pivot = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); inner.add(g); return g; };
  const armL = pivot(-0.48, 1.52, 0.3), armR = pivot(0.48, 1.52, 0.3);
  for (const a of [armL, armR]) {
    M(cap(0.11, 0.42), skin, 0, -0.3, 0, a);
    M(cap(0.1, 0.42), skin, 0, -0.78, 0.02, a);
    M(new THREE.SphereGeometry(0.14, 8, 6), skin, 0, -1.08, 0.04, a).scale.set(1, 0.8, 1.2);
    M(new THREE.ConeGeometry(0.1, 0.4, 6, 1, true), S.moss, 0, -0.55, 0, a).rotation.x = Math.PI;
  }
  const legL = pivot(-0.22, 0.78, 0), legR = pivot(0.22, 0.78, 0);
  for (const l of [legL, legR]) {
    M(cap(0.14, 0.36), skin, 0, -0.36, 0, l);
    M(new THREE.SphereGeometry(0.16, 8, 6), skin, 0, -0.72, 0.1, l).scale.set(1, 0.5, 1.4);
  }
  return { group, inner, armL, armR, legL, legR, skin };
}

export class HiisiManager {
  constructor(scene, world, particles, sfx) {
    this.scene = scene; this.world = world; this.particles = particles; this.sfx = sfx;
    this.list = [];
    this.spawnT = 4;
  }

  alive() { return this.list.filter((h) => !h.dead).length; }

  spawn(px, pz, fires, deepOnly = false) {
    const T = this.world.terrain;
    for (let tries = 0; tries < 12; tries++) {
      const a = Math.random() * Math.PI * 2, d = 32 + Math.random() * 20;
      const x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
      if (T.height(x, z) < 0.5) continue;
      if (deepOnly && T.biome(x, z) !== BIOME.AARNI) continue;
      if (fires.some((f) => Math.hypot(f.x - x, f.z - z) < 16)) continue;
      const m = makeHiisi();
      const s = 0.85 + Math.random() * 0.35;
      m.group.scale.setScalar(s);
      this.scene.add(m.group);
      this.list.push({
        ...m, s, pos: new THREE.Vector3(x, T.height(x, z), z), hp: 60, facing: 0, phase: 0,
        atkCd: 1, atkAnim: 0, flash: 0, kx: 0, kz: 0, wanderA: Math.random() * 6.28, dead: false, burnT: null, noticed: false,
      });
      return;
    }
  }

  damage(h, amount, kx, kz) {
    if (h.dead) return;
    h.hp -= amount;
    h.flash = 0.15;
    h.kx = kx * 7; h.kz = kz * 7;
    this.sfx.hit();
    this.particles.emit(h.pos.x, h.pos.y + 1.2, h.pos.z, 10, 0x2a3320, { speed: 3, up: 2 });
    if (h.hp <= 0) this.kill(h);
  }

  kill(h) {
    if (h.dead) return;
    h.dead = true;
    h.dieT = 0.7;
    this.particles.emit(h.pos.x, h.pos.y + 1, h.pos.z, 30, 0x1a1f16, { speed: 2.5, up: 3, grav: 1, life: 1.4 });
    this.particles.emit(h.pos.x, h.pos.y + 1, h.pos.z, 12, 0x8aff5a, { speed: 1.5, up: 2, grav: 0.5, life: 1.0 });
  }

  clearAll() {
    for (const h of this.list) this.kill(h);
  }

  update(dt, player, isNight, fires, game) {
    const T = this.world.terrain;
    // Aarnimetsän hämärässä hiidet liikkuvat myös päivällä (harvemmin)
    const deepWoods = !isNight && game.biome === BIOME.AARNI;
    if (isNight || deepWoods) {
      this.spawnT -= dt * (deepWoods ? 0.5 : 1);
      const max = deepWoods ? 2 : Math.min(2 + game.sky.day, 8);
      if (this.spawnT <= 0) {
        this.spawnT = 6 + Math.random() * 6;
        if (this.alive() < max) this.spawn(player.pos.x, player.pos.z, fires, deepWoods);
      }
    } else {
      this.spawnT = 3;
    }

    for (let i = this.list.length - 1; i >= 0; i--) {
      const h = this.list[i];
      if (h.dead) {
        h.dieT -= dt;
        h.group.scale.setScalar(Math.max(0.01, h.dieT / 0.7) * h.s);
        h.group.position.y -= dt * 1.2;
        if (Math.random() < 0.5) this.particles.emit(h.pos.x, h.group.position.y + 1, h.pos.z, 1, 0x222822, { speed: 0.5, up: 1.5, grav: 0.5, life: 1 });
        if (h.dieT <= 0) { this.scene.remove(h.group); h.skin.dispose(); this.list.splice(i, 1); }
        continue;
      }
      if (!isNight && !(h.burnT === null && T.biome(h.pos.x, h.pos.z) === BIOME.AARNI)) {
        if (h.burnT === null) h.burnT = Math.random() * 3;
        h.burnT -= dt;
        if (Math.random() < 0.6) this.particles.emit(h.pos.x, h.pos.y + 1.2, h.pos.z, 1, 0xff8a3a, { speed: 0.6, up: 2, grav: 0.5, life: 0.7 });
        if (h.burnT <= 0) this.kill(h);
      }
      const dx = player.pos.x - h.pos.x, dz = player.pos.z - h.pos.z;
      const d = Math.hypot(dx, dz) || 0.001;
      if (d > 110) { this.scene.remove(h.group); h.skin.dispose(); this.list.splice(i, 1); continue; }

      let mx = 0, mz = 0;
      if (d < 45 && player.alive) {
        mx = dx / d; mz = dz / d;
        if (!h.noticed) { h.noticed = true; if (d < 35) this.sfx.growl(); }
      } else {
        h.wanderA += (Math.random() - 0.5) * dt * 2;
        mx = Math.sin(h.wanderA) * 0.4; mz = Math.cos(h.wanderA) * 0.4;
      }
      for (const f of fires) {
        const fdx = h.pos.x - f.x, fdz = h.pos.z - f.z, fd = Math.hypot(fdx, fdz) || 0.01;
        if (fd < 9) { const w = (9 - fd) / 9 * 2.5; mx += fdx / fd * w; mz += fdz / fd * w; }
      }
      let ml = Math.hypot(mx, mz);
      if (ml > 1) { mx /= ml; mz /= ml; ml = 1; }
      if (d < 1.8) { mx *= 0.1; mz *= 0.1; }
      const speed = 3.7;
      const nx = h.pos.x + (mx * speed + h.kx) * dt, nz = h.pos.z + (mz * speed + h.kz) * dt;
      if (T.height(nx, nz) > -0.6) { h.pos.x = nx; h.pos.z = nz; }
      const kd = Math.pow(0.01, dt);
      h.kx *= kd; h.kz *= kd;
      h.pos.y = T.height(h.pos.x, h.pos.z);
      const target = d < 45 ? Math.atan2(dx, dz) : Math.atan2(mx, mz);
      h.facing += wrapAngle(target - h.facing) * Math.min(1, dt * 6);

      h.atkCd -= dt;
      if (d < 2.3 && h.atkCd <= 0 && player.alive && game.state === 'play') {
        h.atkCd = 1.4; h.atkAnim = 0.35;
        player.damage(12, game, h.pos);
      }

      h.phase += dt * speed * 2.5 * ml;
      const s = Math.sin(h.phase);
      h.legL.rotation.x = s * 0.7; h.legR.rotation.x = -s * 0.7;
      if (h.atkAnim > 0) {
        h.atkAnim -= dt;
        h.armL.rotation.x = h.armR.rotation.x = -2.2 * Math.sin(Math.PI * (1 - h.atkAnim / 0.35));
      } else {
        h.armL.rotation.x = -s * 0.5 - 0.3; h.armR.rotation.x = s * 0.5 - 0.3;
      }
      h.inner.position.y = Math.abs(s) * 0.08;
      if (h.flash > 0) { h.flash -= dt; h.skin.emissive.setRGB(0.6, 0.15, 0.1); } else h.skin.emissive.setRGB(0, 0, 0);
      h.group.position.copy(h.pos);
      h.group.rotation.y = h.facing;
    }
  }
}
