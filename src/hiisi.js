// Hiidet: yöllä korvesta nousevat pahat metsänhenget.
import * as THREE from 'three';

const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

let shared = null;
function sharedAssets() {
  if (shared) return shared;
  shared = {
    dark: new THREE.MeshLambertMaterial({ color: 0x1e2219 }),
    horn: new THREE.MeshLambertMaterial({ color: 0x6a5638 }),
    moss: new THREE.MeshLambertMaterial({ color: 0x4f6a2a, flatShading: true }),
    eye: new THREE.MeshBasicMaterial({ color: 0xffd23a }),
    box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  };
  return shared;
}

function makeHiisi() {
  const S = sharedAssets();
  const skin = new THREE.MeshLambertMaterial({ color: 0x343d2b });
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const B = (w, h, d, m, x, y, z, parent = inner) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const torso = B(0.6, 0.72, 0.42, skin, 0, 1.0, 0);
  torso.rotation.x = 0.45;
  B(0.44, 0.38, 0.44, skin, 0, 1.42, 0.3);
  B(0.36, 0.1, 0.3, S.dark, 0, 1.24, 0.4);
  B(0.09, 0.06, 0.04, S.eye, -0.11, 1.46, 0.53);
  B(0.09, 0.06, 0.04, S.eye, 0.11, 1.46, 0.53);
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 4), S.horn);
    horn.position.set(sx * 0.17, 1.75, 0.25);
    horn.rotation.z = -sx * 0.5;
    horn.rotation.x = -0.3;
    inner.add(horn);
  }
  for (const [x, y, z, r] of [[0, 1.3, -0.2, 0.24], [0.17, 1.02, -0.28, 0.18], [-0.15, 1.15, -0.25, 0.16]]) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), S.moss);
    m.position.set(x, y, z);
    inner.add(m);
  }
  const pivot = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); inner.add(g); return g; };
  const armL = pivot(-0.38, 1.25, 0.15), armR = pivot(0.38, 1.25, 0.15);
  for (const a of [armL, armR]) { B(0.14, 0.9, 0.14, skin, 0, -0.42, 0, a); B(0.2, 0.08, 0.2, S.horn, 0, -0.9, 0, a); }
  const legL = pivot(-0.17, 0.62, 0), legR = pivot(0.17, 0.62, 0);
  for (const l of [legL, legR]) B(0.17, 0.62, 0.17, S.dark, 0, -0.31, 0, l);
  return { group, inner, armL, armR, legL, legR, skin };
}

export class HiisiManager {
  constructor(scene, world, particles, sfx) {
    this.scene = scene; this.world = world; this.particles = particles; this.sfx = sfx;
    this.list = [];
    this.spawnT = 4;
  }

  alive() { return this.list.filter((h) => !h.dead).length; }

  spawn(px, pz, fires) {
    const T = this.world.terrain;
    for (let tries = 0; tries < 12; tries++) {
      const a = Math.random() * Math.PI * 2, d = 32 + Math.random() * 20;
      const x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
      if (T.height(x, z) < 0.5) continue;
      if (fires.some((f) => Math.hypot(f.x - x, f.z - z) < 16)) continue;
      const m = makeHiisi();
      const s = 0.9 + Math.random() * 0.4;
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
    if (isNight) {
      this.spawnT -= dt;
      const max = Math.min(2 + game.sky.day, 8);
      if (this.spawnT <= 0) {
        this.spawnT = 6 + Math.random() * 6;
        if (this.alive() < max) this.spawn(player.pos.x, player.pos.z, fires);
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
      if (!isNight) {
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
      if (d < 1.5) { mx *= 0.1; mz *= 0.1; }
      const speed = 3.7;
      const nx = h.pos.x + (mx * speed + h.kx) * dt, nz = h.pos.z + (mz * speed + h.kz) * dt;
      if (T.height(nx, nz) > -0.6) { h.pos.x = nx; h.pos.z = nz; }
      const kd = Math.pow(0.01, dt);
      h.kx *= kd; h.kz *= kd;
      h.pos.y = T.height(h.pos.x, h.pos.z);
      const target = d < 45 ? Math.atan2(dx, dz) : Math.atan2(mx, mz);
      h.facing += wrapAngle(target - h.facing) * Math.min(1, dt * 6);

      h.atkCd -= dt;
      if (d < 1.9 && h.atkCd <= 0 && player.alive && game.state === 'play') {
        h.atkCd = 1.4; h.atkAnim = 0.35;
        player.damage(12, game);
      }

      h.phase += dt * speed * 2.5 * ml;
      const s = Math.sin(h.phase);
      h.legL.rotation.x = s * 0.7; h.legR.rotation.x = -s * 0.7;
      if (h.atkAnim > 0) {
        h.atkAnim -= dt;
        h.armL.rotation.x = h.armR.rotation.x = -1.9 * (h.atkAnim / 0.35);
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
