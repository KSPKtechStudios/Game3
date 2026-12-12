// Low-poly-mallit kasvillisuudelle ja kiville. Värit tallennetaan verteksiväreinä,
// jolloin jokainen kolmio on yhtä väriä (flat shading -> pikselimäinen ilme).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash2 } from './noise.js';

function prep(geo, color, o = {}) {
  const { jitter = 0, vary = 0.08, seed = 1, tx = 0, ty = 0, tz = 0, sx = 1, sy = 1, sz = 1, rz = 0, spots = 0, spotColor = 0x1a1a1a } = o;
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.scale(sx, sy, sz);
  if (rz) g.rotateZ(rz);
  g.translate(tx, ty, tz);
  if (g.attributes.uv) g.deleteAttribute('uv');
  const p = g.attributes.position;
  if (jitter) {
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = (Math.round(x * 100) * 7 + Math.round(y * 100) * 13 + Math.round(z * 100) * 31) | 0;
      p.setXYZ(i,
        x + (hash2(k, 1, seed) - 0.5) * jitter,
        y + (hash2(k, 2, seed) - 0.5) * jitter * 0.6,
        z + (hash2(k, 3, seed) - 0.5) * jitter);
    }
  }
  const c = new THREE.Color(color), sc = new THREE.Color(spotColor);
  const cols = new Float32Array(p.count * 3);
  for (let f = 0; f < p.count / 3; f++) {
    const v = 1 + (hash2(f, seed, 99) - 0.5) * vary * 2;
    const useSpot = spots && hash2(f, seed, 7) < spots;
    const cc = useSpot ? sc : c;
    for (let k = 0; k < 3; k++) {
      const i = (f * 3 + k) * 3;
      cols[i] = cc.r * v; cols[i + 1] = cc.g * v; cols[i + 2] = cc.b * v;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
}

export function makeSpruce() {
  const parts = [prep(new THREE.CylinderGeometry(0.14, 0.24, 2.2, 5), 0x4a3222, { ty: 1.1, seed: 1 })];
  const tiers = [[1.7, 2.4, 1.9], [1.35, 2.1, 3.1], [1.0, 1.9, 4.2], [0.65, 1.6, 5.2], [0.32, 1.1, 6.1]];
  tiers.forEach(([r, h, y], i) => parts.push(prep(new THREE.ConeGeometry(r, h, 7, 1), 0x24452a, { ty: y, jitter: 0.25, seed: 10 + i, vary: 0.14 })));
  return mergeGeometries(parts);
}

export function makeBirch() {
  const parts = [prep(new THREE.CylinderGeometry(0.1, 0.16, 4.6, 6, 4), 0xdcd8cc, { ty: 2.3, seed: 2, spots: 0.3, vary: 0.05 })];
  [[0, 4.7, 0, 1.3], [0.6, 4.0, 0.3, 1.0], [-0.55, 4.2, -0.35, 1.0], [0.1, 3.5, -0.5, 0.8]].forEach(([x, y, z, r], i) =>
    parts.push(prep(new THREE.IcosahedronGeometry(r, 0), 0x74a03c, { tx: x, ty: y, tz: z, jitter: 0.3, seed: 20 + i, vary: 0.15 })));
  return mergeGeometries(parts);
}

export function makePine() {
  const parts = [prep(new THREE.CylinderGeometry(0.13, 0.22, 5.6, 6), 0x8a5a35, { ty: 2.8, seed: 3 })];
  [[0, 5.8, 0, 1.25], [0.85, 5.2, 0.2, 0.9], [-0.75, 5.4, -0.3, 0.95], [0.1, 4.8, 0.8, 0.7]].forEach(([x, y, z, r], i) =>
    parts.push(prep(new THREE.IcosahedronGeometry(r, 0), 0x2f5530, { tx: x, ty: y, tz: z, sy: 0.6, jitter: 0.25, seed: 30 + i, vary: 0.14 })));
  return mergeGeometries(parts);
}

export function makeRock() {
  return prep(new THREE.DodecahedronGeometry(1, 0), 0x77756f, { sy: 0.75, ty: 0.35, jitter: 0.45, seed: 4, vary: 0.12 });
}

export function makeBush(berryColor) {
  const parts = [
    prep(new THREE.IcosahedronGeometry(0.55, 0), 0x3d5e2c, { ty: 0.4, sx: 1.3, jitter: 0.2, seed: 5 }),
  ];
  [[0.4, 0.55, 0.3], [-0.35, 0.6, 0.25], [0.1, 0.75, -0.35], [-0.2, 0.4, -0.45], [0.5, 0.35, -0.1], [0.0, 0.85, 0.2]].forEach(([x, y, z], i) =>
    parts.push(prep(new THREE.OctahedronGeometry(0.09, 0), berryColor, { tx: x, ty: y, tz: z, seed: 50 + i, vary: 0.05 })));
  return mergeGeometries(parts);
}

export function makeGrass() {
  const parts = [];
  [[0, 0], [0.18, 0.1], [-0.12, 0.15], [0.05, -0.17]].forEach(([x, z], i) =>
    parts.push(prep(new THREE.ConeGeometry(0.07, 0.6, 3), 0x6b8a35, { tx: x, ty: 0.28, tz: z, rz: (i - 1.5) * 0.15, seed: 60 + i, vary: 0.15 })));
  return mergeGeometries(parts);
}

export function makeSeitaStones() {
  return mergeGeometries([
    prep(new THREE.DodecahedronGeometry(1.4, 0), 0x6f6c66, { ty: 1.0, sy: 0.8, jitter: 0.4, seed: 70 }),
    prep(new THREE.DodecahedronGeometry(1.0, 0), 0x7d7a72, { ty: 2.5, sy: 0.9, tx: 0.15, jitter: 0.3, seed: 71 }),
    prep(new THREE.DodecahedronGeometry(0.6, 0), 0x8a867c, { ty: 3.5, tx: -0.1, jitter: 0.2, seed: 72 }),
  ]);
}

export function makeFireStones() {
  const parts = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    parts.push(prep(new THREE.DodecahedronGeometry(0.22, 0), 0x6d6a66, { tx: Math.cos(a) * 0.7, tz: Math.sin(a) * 0.7, ty: 0.1, jitter: 0.08, seed: 80 + i }));
  }
  for (let i = 0; i < 3; i++) {
    const g = new THREE.BoxGeometry(0.16, 0.16, 1.1);
    g.rotateY(i / 3 * Math.PI);
    parts.push(prep(g, 0x5a3a22, { ty: 0.15 + i * 0.06, seed: 90 + i }));
  }
  return mergeGeometries(parts);
}
