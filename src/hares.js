// Jänikset koivulehdoissa (ja harvakseltaan niityillä). Malli: Sketchfab "Rabbit Rigged" (FourthGreen, CC BY 4.0),
// yksinkertaistettu ja pikselitekstuuri (tools/blender/convert_rabbit.py). Mallin oma juoksuanimaatio: paikallaan
// jänis istuu (animaation kyyristynyt alkuasento), välillä se loikkii muutaman hypyn ja nyhtää pää maassa.
// Kun pelaaja tulee lähelle (juosten kauempaa, hiipien tuskin lainkaan), se säikähtää, jähmettyy hetkeksi
// ja pinkaisee pakoon siksakaten.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { BIOME } from './terrain.js';
import janisGlb from '../assets/models/janis.glb';

let model = null;
export async function loadHareModel() {
  const b = janisGlb;
  const g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  let map = null;
  g.scene.traverse((o) => { if (o.isMesh && o.material.map) map = o.material.map; });
  if (map) { map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.needsUpdate = true; }
  const box = new THREE.Box3().setFromObject(g.scene, true);
  model = { scene: g.scene, clip: g.animations[0], mat: new THREE.MeshLambertMaterial({ map }), h: box.max.y - box.min.y, y0: box.min.y };
}

const H = 0.42;                 // istuvan jäniksen korkeus korvineen (m)
const MAX = 5;
const rnd = (a, b) => a + Math.random() * (b - a);
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export class HareManager {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.T = world.terrain;
    this.list = []; this.spawnT = 2;
  }

  okSpot(x, z) {
    const T = this.T, h = T.height(x, z);
    if (h < 0.6 || T.normal(x, z).y < 0.85) return false;
    const b = T.biome(x, z, h);
    return b === BIOME.LEHTO || (b === BIOME.NIITTY && Math.random() < 0.15);
  }

  spawn(x, z) {
    const root = SkeletonUtils.clone(model.scene);
    root.traverse((o) => { if (o.isMesh) { o.material = model.mat; o.castShadow = true; o.frustumCulled = false; } });
    const s = H / model.h * rnd(0.9, 1.1);
    const group = new THREE.Group();
    root.scale.setScalar(s); root.position.y = -model.y0 * s;
    group.add(root);
    this.scene.add(group);
    const mixer = new THREE.AnimationMixer(root);
    const act = mixer.clipAction(model.clip); act.play(); act.paused = true; act.time = 0;
    const h = {
      group, root, mixer, act, s, pos: new THREE.Vector3(x, this.T.height(x, z), z), facing: rnd(-Math.PI, Math.PI),
      state: 'sit', t: rnd(1, 4), speed: 0, hops: 0, aw: 0, zig: 0, nib: 0, hp: 8,
    };
    this.list.push(h);
  }

  update(dt, player) {
    if (!model) return;
    const T = this.T, p = player.pos;
    // ilmestyminen ja poistuminen pelaajan ympäriltä
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 3;
      if (this.list.length < MAX) {
        for (let k = 0; k < 6; k++) {
          const a = Math.random() * Math.PI * 2, d = rnd(30, 60), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
          if (this.okSpot(x, z)) { this.spawn(x, z); break; }
        }
      }
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const h = this.list[i];
      if (Math.hypot(h.pos.x - p.x, h.pos.z - p.z) > 110 || (h.dead && (h.deadT += dt) > 300)) { this.scene.remove(h.group); this.list.splice(i, 1); continue; }
      if (h.dead) { const u = Math.min(1, h.deadT / 0.4); h.group.rotation.z = h.fallSide * 1.5 * u * u * (3 - 2 * u); continue; }
      this.think(h, dt, player);
      this.move(h, dt);
    }
  }

  think(h, dt, player) {
    const p = player.pos, dx = p.x - h.pos.x, dz = p.z - h.pos.z, d = Math.hypot(dx, dz);
    const hs = Math.hypot(player.vel.x, player.vel.z);
    const near = hs > 5 ? 22 : hs > 2.6 ? 14 : hs > 0.3 ? (player.sneak ? 4 : 10) : (player.sneak ? 2.5 : 5);
    h.t -= dt;
    if (h.state !== 'flee' && h.state !== 'freeze' && d < near && player.alive !== false) {
      h.state = 'freeze'; h.t = rnd(0.35, 0.8); h.fleeDir = Math.atan2(-dx, -dz); h.speed = 0;   // säikähdys: jähmettyy
    }
    switch (h.state) {
      case 'freeze':
        if (h.t <= 0) { h.state = 'flee'; h.t = rnd(4, 7); h.zig = 0; }
        break;
      case 'flee':
        h.zig -= dt;
        if (h.zig <= 0) { h.zig = rnd(0.4, 0.9); h.fleeDir = Math.atan2(-dx, -dz) + rnd(-0.8, 0.8); }   // siksak
        if (h.t <= 0 && d > 25) { h.state = 'sit'; h.t = rnd(2, 5); }
        break;
      case 'hop':
        if (h.t <= 0) { h.hops--; if (h.hops <= 0) { h.state = Math.random() < 0.5 ? 'nibble' : 'sit'; h.t = rnd(2, 6); } else h.t = 0.45; }
        break;
      default:   // sit, nibble
        if (h.t <= 0) {
          if (Math.random() < 0.55) { h.state = 'hop'; h.hops = 1 + ((Math.random() * 4) | 0); h.t = 0.45; h.facing += rnd(-1.2, 1.2); }
          else { h.state = h.state === 'sit' ? 'nibble' : 'sit'; h.t = rnd(2, 6); }
        }
    }
  }

  move(h, dt) {
    const T = this.T;
    const tgt = h.state === 'flee' ? 9 : h.state === 'hop' ? 2.6 : 0;
    if (h.state === 'flee') h.facing += Math.max(-dt * 6, Math.min(dt * 6, wrap(h.fleeDir - h.facing)));
    h.speed += (tgt - h.speed) * Math.min(1, dt * (h.state === 'flee' ? 6 : 8));
    if (h.speed > 0.05) {
      const nx = h.pos.x + Math.sin(h.facing) * h.speed * dt, nz = h.pos.z + Math.cos(h.facing) * h.speed * dt;
      if (T.height(nx, nz) < 0.35) { h.facing += Math.PI * 0.6; if (h.state === 'flee') h.fleeDir = h.facing; }   // ei veteen
      else { h.pos.x = nx; h.pos.z = nz; }
    }
    h.pos.y = T.height(h.pos.x, h.pos.z);
    h.group.position.copy(h.pos);
    h.group.rotation.y = h.facing;
    // animaatio: liikkuessa juoksusykli nopeuden mukaan; paikallaan kyyristynyt alkuasento, nyhtäessä pää nyökkii
    const moving = h.speed > 0.3;
    if (moving) { h.act.paused = false; h.mixer.timeScale = Math.min(2.2, 0.5 + h.speed * 0.2); h.mixer.update(dt); }
    else {
      h.act.paused = true;
      const t0 = h.state === 'nibble' ? 0.04 + Math.max(0, Math.sin(performance.now() * 0.009 + h.s * 40)) * 0.04 : 0;
      h.act.time += (t0 - h.act.time) * Math.min(1, dt * 8);
      h.mixer.update(0);
    }
  }

  damage(h, amount, fromX, fromZ, game) {
    if (h.dead) return;
    h.hp -= amount;
    game?.sfx.hit();
    game?.particles.emit(h.pos.x, h.pos.y + 0.2, h.pos.z, 6, 0x7a1414, { speed: 2, up: 1.5, grav: -9, life: 0.6 });
    if (h.hp <= 0) {
      h.dead = true; h.deadT = 0; h.speed = 0; h.fallSide = Math.random() < 0.5 ? 1 : -1; h.act.paused = true;
      game?.ui.toast('Jänis kaatui. Nylje se (E).', 'good');
      return;
    }
    h.state = 'flee'; h.t = rnd(4, 7); h.zig = 0; h.fleeDir = Math.atan2(h.pos.x - fromX, h.pos.z - fromZ);
  }

  carcassNear(x, z, r = 1.8) {
    let best = null, bd = r;
    for (const h of this.list) { if (!h.dead || h.looted) continue; const d = Math.hypot(h.pos.x - x, h.pos.z - z); if (d < bd) { bd = d; best = h; } }
    return best;
  }

  clear() { for (const h of this.list) this.scene.remove(h.group); this.list = []; }
}
