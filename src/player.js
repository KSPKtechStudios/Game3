// Pelaajahahmo: palikkamalli, animaatiot ja liikkumisen fysiikka.
import * as THREE from 'three';
import { WATER_LEVEL, WORLD_RADIUS } from './terrain.js';
import { tunicTexture, pantsTexture, furTexture, faceTexture } from './textures.js';

const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

function buildModel() {
  const mats = {
    tunic: new THREE.MeshLambertMaterial({ map: tunicTexture() }),
    pants: new THREE.MeshLambertMaterial({ map: pantsTexture() }),
    fur: new THREE.MeshLambertMaterial({ map: furTexture() }),
    skin: new THREE.MeshLambertMaterial({ color: 0xe2b48c }),
    face: new THREE.MeshLambertMaterial({ map: faceTexture() }),
    hair: new THREE.MeshLambertMaterial({ color: 0xc8a050 }),
    wood: new THREE.MeshLambertMaterial({ color: 0x6a4a2a }),
    iron: new THREE.MeshLambertMaterial({ color: 0x9aa0a8 }),
    belt: new THREE.MeshLambertMaterial({ color: 0x3a2618 }),
  };
  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.y = 0.9;
  root.add(inner);
  const B = (w, h, d, m, x, y, z, parent = inner) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  B(0.56, 0.72, 0.32, mats.tunic, 0, 0.25, 0);
  B(0.6, 0.1, 0.36, mats.belt, 0, -0.06, 0);
  B(0.62, 0.32, 0.36, mats.fur, 0, 0.5, -0.02); // turkisviitta harteilla
  // Pää: kasvot edessä (+Z), muilla sivuilla iho/hiukset
  const head = B(0.4, 0.4, 0.4, [mats.skin, mats.skin, mats.hair, mats.skin, mats.face, mats.hair], 0, 0.84, 0);
  B(0.44, 0.12, 0.44, mats.hair, 0, 0.18, 0, head);
  B(0.44, 0.3, 0.1, mats.hair, 0, -0.03, -0.19, head);
  const pivot = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); inner.add(g); return g; };
  const armL = pivot(-0.37, 0.55, 0), armR = pivot(0.37, 0.55, 0);
  B(0.16, 0.62, 0.18, mats.tunic, 0, -0.28, 0, armL);
  B(0.16, 0.62, 0.18, mats.tunic, 0, -0.28, 0, armR);
  B(0.14, 0.12, 0.14, mats.skin, 0, -0.64, 0, armL);
  B(0.14, 0.12, 0.14, mats.skin, 0, -0.64, 0, armR);
  // Kirves oikeassa kädessä
  const axe = new THREE.Group();
  axe.position.set(0, -0.66, 0.05);
  armR.add(axe);
  B(0.05, 0.05, 0.75, mats.wood, 0, 0, 0.25, axe);
  B(0.05, 0.22, 0.16, mats.iron, 0, 0.1, 0.58, axe);
  const legL = pivot(-0.14, -0.1, 0), legR = pivot(0.14, -0.1, 0);
  B(0.2, 0.8, 0.22, mats.pants, 0, -0.4, 0, legL);
  B(0.2, 0.8, 0.22, mats.pants, 0, -0.4, 0, legR);
  return { root, inner, armL, armR, legL, legR };
}

export class Player {
  constructor(scene, world) {
    this.world = world;
    this.model = buildModel();
    scene.add(this.model.root);
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.facing = 0;
    this.onGround = false;
    this.swimming = false;
    this.maxHp = 100; this.hp = 100;
    this.maxSt = 100; this.stamina = 100;
    this.stDelay = 0;
    this.lastHurt = 99;
    this.swingT = -1;
    this.hitDone = false;
    this.walkPhase = 0;
    this.time = 0;
    this.alive = true;
  }

  damage(amount, game) {
    if (!this.alive) return;
    this.hp -= amount;
    this.lastHurt = 0;
    game.sfx.hurt();
    game.ui.hurt();
  }

  update(dt, input, camYaw, game) {
    const T = this.world.terrain;
    const pos = this.pos, vel = this.vel;
    this.time += dt;
    this.lastHurt += dt;

    let ix = (input.down('KeyD') ? 1 : 0) - (input.down('KeyA') ? 1 : 0);
    let iz = (input.down('KeyW') ? 1 : 0) - (input.down('KeyS') ? 1 : 0);
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    let mx = fx * iz + rx * ix, mz = fz * iz + rz * ix;
    const len = Math.hypot(mx, mz);
    if (len > 0) { mx /= len; mz /= len; }

    const ground = T.height(pos.x, pos.z);
    const depth = WATER_LEVEL - ground;
    this.swimming = depth > 1.3 && pos.y < WATER_LEVEL - 0.6;
    const ahti = game.blessed.has('ahti');

    let speed = 4.6;
    const sprinting = input.down('ShiftLeft') && len > 0 && this.stamina > 0 && !this.swimming;
    if (sprinting) { speed = 8.2; this.stamina -= 18 * dt; this.stDelay = 1; }
    if (this.swimming) {
      speed = ahti ? 6 : 2.8;
      if (!ahti && len > 0) { this.stamina -= 6 * dt; this.stDelay = 1; }
    }
    if (this.swingT >= 0) speed *= 0.5;

    const accel = this.onGround || this.swimming ? 10 : 2.5;
    const k = Math.min(1, accel * dt);
    vel.x += (mx * speed - vel.x) * k;
    vel.z += (mz * speed - vel.z) * k;

    // Jyrkät rinteet: liuku alas, ei kiipeämistä
    if (this.onGround && !this.swimming) {
      const n = T.normal(pos.x, pos.z);
      if (n.y < 0.64) {
        const hl = Math.hypot(n.x, n.z) || 1;
        const dx = n.x / hl, dz = n.z / hl;
        const along = vel.x * dx + vel.z * dz;
        if (along < 0) { vel.x -= dx * along; vel.z -= dz * along; }
        vel.x += dx * 14 * dt; vel.z += dz * 14 * dt;
      }
    }

    if (this.swimming) {
      const targetY = WATER_LEVEL - 1.05;
      vel.y += ((targetY - pos.y) * 10 - vel.y * 4) * dt;
      input.consume('Space');
    } else {
      vel.y -= 25 * dt;
      if (input.consume('Space') && this.onGround && this.stamina > 8) {
        vel.y = 8.5; this.stamina -= 8; this.stDelay = 0.8; this.onGround = false;
      }
    }

    // Hyökkäys / kirveen isku
    if (input.consume('Attack') && this.swingT < 0 && !this.swimming) {
      if (this.stamina >= 6) {
        this.swingT = 0; this.hitDone = false;
        this.stamina -= 6; this.stDelay = 1;
        this.facing = Math.atan2(fx, fz);
        game.sfx.swish();
      }
    }
    if (this.swingT >= 0) {
      this.swingT += dt;
      if (!this.hitDone && this.swingT > 0.2) { this.hitDone = true; game.resolveSwing(); }
      if (this.swingT > 0.45) this.swingT = -1;
    }

    pos.addScaledVector(vel, dt);
    this.world.resolveCollisions(pos, 0.4);
    const rr = Math.hypot(pos.x, pos.z), lim = WORLD_RADIUS * 1.05;
    if (rr > lim) { pos.x *= lim / rr; pos.z *= lim / rr; }

    const g2 = T.height(pos.x, pos.z);
    const wasGround = this.onGround;
    if (pos.y <= g2) {
      if (!wasGround && vel.y < -17) this.damage((-vel.y - 17) * 4, game);
      pos.y = g2; vel.y = 0; this.onGround = true;
    } else if (wasGround && vel.y <= 0 && pos.y - g2 < 0.6 && !this.swimming) {
      pos.y = g2; vel.y = 0; this.onGround = true;
    } else {
      this.onGround = false;
    }

    // Kestävyys ja elinvoima
    if (this.stDelay > 0) this.stDelay -= dt;
    else {
      let regen = 22;
      if (game.blessed.has('tapio') && game.biome === 2) regen *= 1.5;
      this.stamina += regen * dt;
    }
    this.stamina = Math.min(this.maxSt, Math.max(0, this.stamina));
    if (this.swimming && this.stamina <= 0) {
      this.hp -= 8 * dt;
      if (Math.random() < dt * 2) game.ui.hurt();
    }
    if (this.lastHurt > 6) this.hp += 0.8 * dt;
    this.hp = Math.min(this.maxHp, this.hp);

    // Suunta ja animaatio
    const hs = Math.hypot(vel.x, vel.z);
    if (this.swingT < 0 && len > 0 && hs > 0.3) {
      const target = Math.atan2(vel.x, vel.z);
      this.facing += wrapAngle(target - this.facing) * Math.min(1, dt * 12);
    }
    this.animate(dt, hs, sprinting);
  }

  animate(dt, hs, sprinting) {
    const m = this.model;
    m.root.position.copy(this.pos);
    m.root.rotation.y = this.facing;
    this.walkPhase += dt * hs * 2.2;
    const amp = Math.min(1, hs / 5) * 0.75;
    const s = Math.sin(this.walkPhase);
    const ease = Math.min(1, dt * 10);
    if (this.swimming) {
      m.inner.rotation.x += (1.3 - m.inner.rotation.x) * ease;
      m.inner.position.y = 0.9 + Math.sin(this.time * 2) * 0.05;
      const sw = Math.sin(this.time * 5);
      m.armL.rotation.x = -1.6 + sw * 1.2; m.armR.rotation.x = -1.6 - sw * 1.2;
      m.legL.rotation.x = sw * 0.5; m.legR.rotation.x = -sw * 0.5;
      return;
    }
    m.inner.rotation.x += ((sprinting ? 0.18 : 0) - m.inner.rotation.x) * ease;
    m.inner.position.y = 0.9 + Math.abs(s) * 0.06 * amp;
    if (!this.onGround) {
      m.legL.rotation.x = -0.5; m.legR.rotation.x = 0.3;
    } else {
      m.legL.rotation.x = s * amp; m.legR.rotation.x = -s * amp;
    }
    m.armL.rotation.x = -s * amp * 0.8;
    if (this.swingT >= 0) {
      const t = this.swingT / 0.45;
      m.armR.rotation.x = t < 0.35 ? -0.3 - (t / 0.35) * 2.6 : -2.9 + Math.pow((t - 0.35) / 0.65, 0.5) * 2.5;
    } else {
      m.armR.rotation.x = s * amp * 0.8 - 0.15;
    }
  }
}
