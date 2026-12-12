// Tiheä ruohikko pelaajan ympärillä: ristikkäisiä pikselitekstuurikortteja, jotka heiluvat tuulessa.
// Ruoho rakennetaan 16 m laikkuina ja puretaan, kun pelaaja liikkuu kauemmas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BIOME } from './terrain.js';
import { hash2 } from './noise.js';
import { grassBladeTexture } from './textures.js';
import { wind } from './materials.js';
import { surface } from './world.js';

const PATCH = 16, CELL = 0.8;
const DENSITY = { [BIOME.NIITTY]: 0.9, [BIOME.HAVU]: 0.28, [BIOME.SUO]: 0.7, [BIOME.RANTA]: 0.22, [BIOME.TUNTURI]: 0.25, [BIOME.MERI]: 0 };

function makeCard() {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.PlaneGeometry(1, 1);
    p.translate(0, 0.5, 0);
    p.rotateY(i * Math.PI / 3);
    parts.push(p);
  }
  const g = mergeGeometries(parts);
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); // valaistaan kuin maanpinta
  return g;
}

export class Grass {
  constructor(scene, world) {
    this.scene = scene; this.world = world;
    this.patches = new Map();
    this.queue = [];
    this.radius = 46;
    this.last = null;
    this.geo = makeCard();
    const mat = new THREE.MeshLambertMaterial({ map: grassBladeTexture(), alphaTest: 0.45, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = wind;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = instanceMatrix[3].xyz;
        float k = uv.y * uv.y;
        float ph = uTime * 1.9 + ip.x * 0.31 + ip.z * 0.23;
        transformed.x += (sin(ph) * 0.14 + sin(ph * 2.7) * 0.04) * k;
        transformed.z += cos(ph * 0.8) * 0.08 * k;`);
      // Kaksipuolinen kortti: ei käännetä normaalia takapuolella, muuten takaa katsottu kasvi jää mustaksi
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
  };
    mat.customProgramCacheKey = () => 'grass';
    this.mat = mat;
  }

  update(px, pz) {
    const cx = Math.floor(px / PATCH), cz = Math.floor(pz / PATCH);
    const key = cx + ',' + cz;
    const R = Math.ceil(this.radius / PATCH);
    if (key !== this.last) {
      this.last = key;
      const need = [];
      for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
        const mx = (cx + dx + 0.5) * PATCH - px, mz = (cz + dz + 0.5) * PATCH - pz;
        const d = Math.hypot(mx, mz);
        if (d > this.radius + PATCH * 0.7) continue;
        const k = (cx + dx) + ',' + (cz + dz);
        if (!this.patches.has(k)) need.push([d, cx + dx, cz + dz, k]);
      }
      need.sort((a, b) => a[0] - b[0]);
      this.queue = need;
      for (const [k, p] of this.patches) {
        const d = Math.hypot((p.cx + 0.5) * PATCH - px, (p.cz + 0.5) * PATCH - pz);
        if (d > this.radius + PATCH * 1.6) { this.scene.remove(p.mesh); p.mesh.dispose(); this.patches.delete(k); }
      }
    }
    let budget = this.queue.length > 10 ? 3 : 1;
    while (budget-- > 0 && this.queue.length) {
      const [, x, z, k] = this.queue.shift();
      if (!this.patches.has(k)) this.patches.set(k, this.build(x, z));
    }
  }

  build(cx, cz) {
    const T = this.world.terrain, seed = this.world.seed + 991;
    const n = PATCH / CELL;
    const mats = [], cols = [];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3(), scl = new THREE.Vector3(), col = new THREE.Color();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const gx = cx * n + i, gz = cz * n + j;
      const x = (gx + hash2(gx, gz, seed + 1)) * CELL, z = (gz + hash2(gx, gz, seed + 2)) * CELL;
      const h = T.height(x, z);
      if (h < 0.25) continue;
      const b = T.biome(x, z, h);
      if (hash2(gx, gz, seed) > (DENSITY[b] || 0)) continue;
      if (b === BIOME.TUNTURI && h > 42) continue;
      const nrm = T.normal(x, z);
      if (nrm.y < 0.78) continue;
      surface(T, x, z, h, nrm.y, col);
      const v = 0.9 + hash2(gx, gz, seed + 3) * 0.3;
      let w = 0.9 + hash2(gx, gz, seed + 4) * 0.5, hh = 0.55 + hash2(gx, gz, seed + 5) * 0.45;
      if (b === BIOME.SUO) { hh *= 1.8; col.lerp(new THREE.Color(0xa09a50), 0.45); }
      if (b === BIOME.HAVU) { hh *= 0.8; col.lerp(new THREE.Color(0x5f8a34), 0.55); }
      col.multiplyScalar(1.25 * v);
      q.setFromAxisAngle(up, hash2(gx, gz, seed + 6) * Math.PI);
      m4.compose(pos.set(x, h - 0.05, z), q, scl.set(w, hh, w));
      mats.push(m4.clone());
      cols.push(col.clone());
    }
    const im = new THREE.InstancedMesh(this.geo, this.mat, Math.max(1, mats.length));
    im.count = mats.length;
    mats.forEach((m, k) => { im.setMatrixAt(k, m); im.setColorAt(k, cols[k]); });
    im.receiveShadow = true;
    im.castShadow = false;
    im.computeBoundingSphere();
    this.scene.add(im);
    return { cx, cz, mesh: im };
  }

  dispose() {
    for (const p of this.patches.values()) { this.scene.remove(p.mesh); p.mesh.dispose(); }
    this.patches.clear();
  }
}
