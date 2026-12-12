// Maailma: maastolohkot (chunkit), kasvillisuus, vesi ja seitakivet.
import * as THREE from 'three';
import { Terrain, BIOME, smooth, WATER_LEVEL } from './terrain.js';
import { hash2, makeRng } from './noise.js';
import * as M from './models.js';
import { detailTexture, waterNormalTexture, runeTexture } from './textures.js';
import { GODS } from './lore.js';

export const CHUNK = 48;
const RES = 2;
const CELL = 3;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export const TYPES = {
  kuusi: { geo: 'spruce', r: 0.45, hp: 4, drop: ['puu', 3], tree: true },
  koivu: { geo: 'birch', r: 0.3, hp: 3, drop: ['puu', 2], tree: true },
  manty: { geo: 'pine', r: 0.38, hp: 4, drop: ['puu', 3], tree: true },
  kivi: { geo: 'rock', r: 0.85, hp: 4, drop: ['kivi', 2], rock: true },
  mustikka: { geo: 'bush', r: 0, pick: ['mustikka', 3] },
  lakka: { geo: 'lakka', r: 0, pick: ['lakka', 2] },
  heina: { geo: 'grass', deco: true },
};

const TABLE = {
  [BIOME.NIITTY]: [['koivu', 0.04], ['kuusi', 0.012], ['kivi', 0.01], ['mustikka', 0.012], ['heina', 0.5]],
  [BIOME.HAVU]: [['kuusi', 0.2], ['manty', 0.03], ['koivu', 0.025], ['kivi', 0.018], ['mustikka', 0.045], ['heina', 0.06]],
  [BIOME.SUO]: [['manty', 0.05], ['koivu', 0.03], ['lakka', 0.035], ['heina', 0.35]],
  [BIOME.RANTA]: [['manty', 0.02], ['kivi', 0.03], ['heina', 0.08]],
  [BIOME.TUNTURI]: [['kivi', 0.05], ['koivu', 0.015], ['heina', 0.04]],
  [BIOME.MERI]: [],
};

const C = (hex) => new THREE.Color(hex);
const COL = {
  sand: C(0xc2b280), wetsand: C(0x8f8160), grass: C(0x5f8a32), grass2: C(0x7f9e3c),
  forest: C(0x3b5a2a), needles: C(0x55502c), moss: C(0x6a7a34), peat: C(0x5e4c32),
  rock: C(0x6d6a66), rock2: C(0x85826f), snow: C(0xe8eef2), lichen: C(0x9a9466), under: C(0x6a6045),
};

function terrainColor(T, x, z, h, ny, out) {
  const b = T.biome(x, z, h);
  const v = hash2(Math.floor(x), Math.floor(z), 3);
  let snow = false;
  if (h < 0.15) {
    out.copy(COL.under).lerp(COL.wetsand, smooth(-3, 0.15, h));
    if (h < -3) out.multiplyScalar(0.8);
  } else if (b === BIOME.SUO) {
    out.copy(COL.moss).lerp(COL.peat, T.nDetail(x * 0.07, z * 0.07) > 0.2 ? 0.8 : 0.1 * v);
  } else if (b === BIOME.RANTA) {
    out.copy(COL.sand).lerp(COL.grass2, smooth(0.9, 1.4, h));
  } else if (b === BIOME.TUNTURI) {
    if (h > 46 && ny > 0.7) { out.copy(COL.snow); snow = true; }
    else out.copy(COL.lichen).lerp(COL.rock2, v);
  } else if (b === BIOME.HAVU) {
    out.copy(COL.forest).lerp(COL.needles, v * 0.5);
  } else {
    out.copy(COL.grass).lerp(COL.grass2, v * 0.6 + (T.nDetail(x * 0.02, z * 0.02) * 0.5 + 0.5) * 0.4);
  }
  if (!snow && ny < 0.8 && h > 0.3) out.lerp(COL.rock, smooth(0.8, 0.62, ny));
  out.multiplyScalar(0.92 + v * 0.16);
}

export class World {
  constructor(scene, seed, removed = new Set()) {
    this.scene = scene;
    this.seed = seed;
    this.terrain = new Terrain(seed);
    this.removed = removed;
    this.chunks = new Map();
    this.queue = [];
    this.viewRadius = 5;
    this.lastCenter = null;
    this.terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: detailTexture() });
    this.vegMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.geos = {
      spruce: M.makeSpruce(), birch: M.makeBirch(), pine: M.makePine(), rock: M.makeRock(),
      bush: M.makeBush(0x2a3a8a), lakka: M.makeBush(0xe8962a), grass: M.makeGrass(),
    };
    this.makeWater();
    this.makeSeitas();
  }

  // ---------- Vesi ----------
  makeWater() {
    const tex = waterNormalTexture();
    tex.repeat.set(150, 150);
    this.waterTex = tex;
    this.waterPeriod = 1400 / 150;
    const geo = new THREE.PlaneGeometry(1400, 1400);
    geo.rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
      color: 0x2d5f7a, transparent: true, opacity: 0.8, shininess: 90, specular: 0x9fc4d8,
      normalMap: tex, normalScale: new THREE.Vector2(0.7, 0.7),
    }));
    this.water.position.y = WATER_LEVEL;
    this.water.renderOrder = 1;
    this.scene.add(this.water);
  }

  // ---------- Seitakivet ----------
  makeSeitas() {
    const T = this.terrain;
    const rng = makeRng(this.seed * 7 + 13);
    const stones = M.makeSeitaStones();
    this.seitas = [];
    GODS.forEach((god, k) => {
      let best = null;
      for (let tries = 0; tries < 3000 && !best; tries++) {
        const relax = tries / 3000;
        const a = (k / GODS.length) * Math.PI * 2 + (rng() - 0.5) * (0.9 + relax * 2);
        const rad = (200 - relax * 120) + rng() * 380;
        const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
        const h = T.height(x, z);
        if (h < 2.5 || h > 38) continue;
        if (T.normal(x, z).y < 0.88 - relax * 0.2) continue;
        best = { x, z, h };
      }
      if (!best) best = { x: 20 + k * 6, z: 20, h: T.height(20 + k * 6, 20) };
      const group = new THREE.Group();
      group.position.set(best.x, best.h - 0.2, best.z);
      const rock = new THREE.Mesh(stones, this.vegMat);
      rock.castShadow = rock.receiveShadow = true;
      group.add(rock);
      const runeMat = new THREE.MeshBasicMaterial({ map: runeTexture(god.id), transparent: true, color: god.color, side: THREE.DoubleSide, fog: false });
      for (let i = 0; i < 4; i++) {
        const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), runeMat);
        const a = i * Math.PI / 2;
        rune.position.set(Math.sin(a) * 1.25, 1.05, Math.cos(a) * 1.25);
        rune.rotation.y = a;
        group.add(rune);
      }
      const beamMat = new THREE.MeshBasicMaterial({ color: god.color, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 160, 6, 1, true), beamMat);
      beam.position.y = 82;
      group.add(beam);
      this.scene.add(group);
      this.seitas.push({ god, x: best.x, y: best.h, z: best.z, r: 1.5, awake: false, group, beam, runeMat, type: 'seita' });
    });
  }

  awakenSeita(s) {
    s.awake = true;
    s.beam.material.color.set(0xffd27a);
    s.beam.material.opacity = 0.45;
    s.runeMat.color.set(0xffd27a);
  }

  // ---------- Lohkot ----------
  key(cx, cz) { return cx + ',' + cz; }

  preload(px, pz, R) {
    const pcx = Math.floor(px / CHUNK), pcz = Math.floor(pz / CHUNK);
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const k = this.key(pcx + dx, pcz + dz);
      if (!this.chunks.has(k)) this.chunks.set(k, this.buildChunk(pcx + dx, pcz + dz));
    }
  }

  update(px, pz, dt) {
    const pcx = Math.floor(px / CHUNK), pcz = Math.floor(pz / CHUNK);
    const center = this.key(pcx, pcz);
    if (center !== this.lastCenter) {
      this.lastCenter = center;
      const R = this.viewRadius;
      const need = [];
      for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
        const d2 = dx * dx + dz * dz;
        if (d2 > R * R + 1) continue;
        const k = this.key(pcx + dx, pcz + dz);
        if (!this.chunks.has(k)) need.push([d2, pcx + dx, pcz + dz, k]);
      }
      need.sort((a, b) => a[0] - b[0]);
      this.queue = need;
      const lim = (R + 1.5) * (R + 1.5);
      for (const [k, ch] of this.chunks) {
        const dx = ch.cx - pcx, dz = ch.cz - pcz;
        if (dx * dx + dz * dz > lim) { this.disposeChunk(ch); this.chunks.delete(k); }
      }
    }
    let budget = this.queue.length > 20 ? 3 : 2;
    while (budget-- > 0 && this.queue.length) {
      const [, cx, cz, k] = this.queue.shift();
      if (!this.chunks.has(k)) this.chunks.set(k, this.buildChunk(cx, cz));
    }
    // Vesi seuraa pelaajaa tekstuurin jakson verran pyöristettynä, jolloin kuvio pysyy paikallaan
    const P = this.waterPeriod;
    this.water.position.x = Math.round(px / P) * P;
    this.water.position.z = Math.round(pz / P) * P;
    if (dt) { this.waterTex.offset.x += dt * 0.012; this.waterTex.offset.y += dt * 0.007; }
  }

  buildChunk(cx, cz) {
    const T = this.terrain;
    const n = CHUNK / RES, W = n + 1;
    const x0 = cx * CHUNK, z0 = cz * CHUNK;
    const H = new Float32Array(W * W);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) H[j * W + i] = T.height(x0 + i * RES, z0 + j * RES);

    const pos = new Float32Array(n * n * 18), col = new Float32Array(n * n * 18), uv = new Float32Array(n * n * 12);
    let pi = 0, ui = 0;
    const c = new THREE.Color();
    const tri = (ax, ay, az, bx, by, bz, qx, qy, qz) => {
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = qx - ax, vy = qy - ay, vz = qz - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nyN = Math.abs(ny / Math.hypot(nx, ny, nz));
      terrainColor(T, (ax + bx + qx) / 3, (az + bz + qz) / 3, (ay + by + qy) / 3, nyN, c);
      pos[pi] = ax; pos[pi + 1] = ay; pos[pi + 2] = az;
      pos[pi + 3] = bx; pos[pi + 4] = by; pos[pi + 5] = bz;
      pos[pi + 6] = qx; pos[pi + 7] = qy; pos[pi + 8] = qz;
      for (let k = 0; k < 3; k++) { col[pi + k * 3] = c.r; col[pi + k * 3 + 1] = c.g; col[pi + k * 3 + 2] = c.b; }
      pi += 9;
      uv[ui] = ax / 3; uv[ui + 1] = az / 3; uv[ui + 2] = bx / 3; uv[ui + 3] = bz / 3; uv[ui + 4] = qx / 3; uv[ui + 5] = qz / 3;
      ui += 6;
    };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const xa = x0 + i * RES, xb = xa + RES, za = z0 + j * RES, zb = za + RES;
      const ha = H[j * W + i], hb = H[j * W + i + 1], hc = H[(j + 1) * W + i], hd = H[(j + 1) * W + i + 1];
      if ((i + j) & 1) {
        tri(xa, ha, za, xa, hc, zb, xb, hb, za);
        tri(xb, hb, za, xa, hc, zb, xb, hd, zb);
      } else {
        tri(xa, ha, za, xa, hc, zb, xb, hd, zb);
        tri(xa, ha, za, xb, hd, zb, xb, hb, za);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, this.terrainMat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.scene.add(mesh);

    // Kasvillisuus
    const lists = {};
    const items = [];
    const nc = CHUNK / CELL;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const seed = this.seed;
    for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) {
      const gx = cx * nc + i, gz = cz * nc + j;
      const r = hash2(gx, gz, seed);
      const x = gx * CELL + hash2(gx, gz, seed + 1) * CELL;
      const z = gz * CELL + hash2(gx, gz, seed + 2) * CELL;
      const h = T.height(x, z);
      if (h < 0.35) continue;
      const b = T.biome(x, z, h);
      let acc = 0, type = null;
      for (const [t, p] of TABLE[b]) { acc += p; if (r < acc) { type = t; break; } }
      if (!type) continue;
      const def = TYPES[type];
      if (!def.deco && !def.rock && T.normal(x, z).y < 0.82) continue;
      const id = gx + ':' + gz;
      if (this.removed.has(id)) continue;
      let s = 0.8 + hash2(gx, gz, seed + 3) * 0.5;
      if (b === BIOME.TUNTURI && type === 'koivu') s *= 0.55;
      let sy = s;
      if (type === 'kivi') { s = 0.5 + hash2(gx, gz, seed + 3) * 1.1; sy = s * (0.7 + hash2(gx, gz, seed + 5) * 0.4); }
      const tint = new THREE.Color(1, 1, 1);
      if (type === 'heina') {
        if (b === BIOME.SUO) { tint.setRGB(1.5, 1.3, 0.7); sy *= 1.7; }
        else if (b === BIOME.RANTA || b === BIOME.TUNTURI) tint.setRGB(1.3, 1.2, 0.8);
      } else {
        const t = 0.88 + hash2(gx, gz, seed + 6) * 0.24;
        tint.setRGB(t, t * (0.95 + hash2(gx, gz, seed + 7) * 0.1), t);
      }
      q.setFromAxisAngle(up, hash2(gx, gz, seed + 4) * Math.PI * 2);
      p3.set(x, h - 0.15, z);
      s3.set(s, sy, s);
      m4.compose(p3, q, s3);
      const item = def.deco ? null : { type, x, y: h, z, r: (def.r || 0) * s, hp: def.hp || 1, id, alive: true };
      (lists[type] ||= []).push({ m: m4.clone(), c: tint, item });
      if (item) items.push(item);
    }
    const inst = [];
    for (const type in lists) {
      const arr = lists[type], def = TYPES[type];
      const im = new THREE.InstancedMesh(this.geos[def.geo], this.vegMat, arr.length);
      arr.forEach((e, k) => {
        im.setMatrixAt(k, e.m);
        im.setColorAt(k, e.c);
        if (e.item) { e.item.mesh = im; e.item.index = k; }
      });
      im.castShadow = !def.deco;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      this.scene.add(im);
      inst.push(im);
    }
    return { cx, cz, mesh, inst, items };
  }

  disposeChunk(ch) {
    this.scene.remove(ch.mesh);
    ch.mesh.geometry.dispose();
    for (const im of ch.inst) { this.scene.remove(im); im.dispose(); }
  }

  dispose() {
    for (const ch of this.chunks.values()) this.disposeChunk(ch);
    this.chunks.clear();
  }

  // ---------- Kyselyt ----------
  nearbyItems(x, z, r) {
    const out = [];
    const c0x = Math.floor((x - r - 2) / CHUNK), c1x = Math.floor((x + r + 2) / CHUNK);
    const c0z = Math.floor((z - r - 2) / CHUNK), c1z = Math.floor((z + r + 2) / CHUNK);
    for (let cz = c0z; cz <= c1z; cz++) for (let cx = c0x; cx <= c1x; cx++) {
      const ch = this.chunks.get(this.key(cx, cz));
      if (!ch) continue;
      for (const it of ch.items) {
        if (!it.alive) continue;
        const dx = it.x - x, dz = it.z - z, rr = r + it.r;
        if (dx * dx + dz * dz < rr * rr) out.push(it);
      }
    }
    for (const s of this.seitas) {
      const dx = s.x - x, dz = s.z - z, rr = r + s.r;
      if (dx * dx + dz * dz < rr * rr) out.push(s);
    }
    return out;
  }

  resolveCollisions(pos, radius) {
    for (const it of this.nearbyItems(pos.x, pos.z, radius)) {
      if (!it.r) continue;
      if (TYPES[it.type]?.rock && pos.y > it.y + it.r * 1.1) continue; // kiven päällä
      const dx = pos.x - it.x, dz = pos.z - it.z;
      const d = Math.hypot(dx, dz), min = radius + it.r;
      if (d < min && d > 1e-4) {
        pos.x = it.x + dx / d * min;
        pos.z = it.z + dz / d * min;
      }
    }
  }

  removeItem(it) {
    it.alive = false;
    it.mesh.setMatrixAt(it.index, ZERO);
    it.mesh.instanceMatrix.needsUpdate = true;
    this.removed.add(it.id);
  }
}
