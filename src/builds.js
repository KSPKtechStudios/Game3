// Rakentaminen: valitun palan haamu kameran keskisäteen osumakohtaan, kohdistus 2 m:n ruudukkoon (lattiat ruutujen
// keskelle, seinät ruutujen reunoille, pylväät kulmiin), kääntö 90° (R), asetus hiiren vasemmalla, purku X:llä.
// Pohjan korkeus: korkein maasto tai olemassa olevan palan yläpinta palan kohdalla (seinät pinoutuvat ja nousevat
// lattioiden päälle). Törmäykset: palat ovat akselinsuuntaisia laatikoita (kääntö 90°), joiden päällä voi kävellä
// ja joiden läpi ei pääse (askel enintään 0,55 m, joten portaat nousevat).
import * as THREE from 'three';
import { PIECES } from './building.js';
import { makeFireStones } from './models.js';

const G = 2;                 // ruudukko (m)
const STEP_UP = 0.55;
const REACH = 9;             // asetusmatka pelaajasta (m)
const STRUCTURAL = new Set(['lattia', 'kivilattia', 'portaat', 'pylvas', 'palkki', 'seina', 'ikkuna', 'ovi', 'kiviseina', 'katto', 'harja', 'aita']);
const STONE = new Set(['kivilattia', 'kiviseina']);
const WOOD_LIMIT = 8, STONE_LIMIT = 14, LOAD_PER_PART = 0.35;

// ---------- pikselitekstuurit ----------
function tex(draw, n = 32) {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'); const im = g.createImageData(n, n);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [R, Gc, B] = draw(x, y, r); const o = (y * n + x) * 4; im.data[o] = R; im.data[o + 1] = Gc; im.data[o + 2] = B; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
function makeMats() {
  const plank = tex((x, y, r) => {   // lankut: 4 lankkua / 32 px, saumat ja syyt
    const row = y >> 3, seam = (y & 7) === 0, k = Math.sin(x * 0.4 + row * 3.1) * 0.06 + r() * 0.08;
    let c = mix([112, 74, 42], [156, 108, 64], 0.4 + k + (row % 2) * 0.15);
    if (seam) c = c.map((q) => q * 0.45);
    if (((x + row * 11) % 32) === 0) c = c.map((q) => q * 0.6);
    return c;
  });
  const log = tex((x, y, r) => {     // hirret: pyöreä varjostus pystysuunnassa, 4 hirttä / 32 px
    const v = (y & 7) / 7, q = 1 - Math.pow(Math.abs(v - 0.45) * 2, 2) * 0.55;
    let c = mix([92, 60, 34], [150, 104, 60], 0.45 + r() * 0.15 + Math.sin(x * 0.5 + (y >> 3) * 2) * 0.05).map((z) => z * q);
    if ((y & 7) === 7) c = [38, 26, 16];
    return c;
  });
  const stone = tex((x, y, r) => {
    const row = y >> 3, xo = (x + (row % 2) * 6) % 12, seam = (y & 7) === 0 || xo === 0;
    let c = mix([96, 94, 88], [156, 150, 140], 0.35 + r() * 0.35);
    if (r() < 0.06) c = mix(c, [110, 122, 86], 0.5);
    return seam ? c.map((q) => q * 0.42) : (y & 7) === 1 ? c.map((q) => q * 1.12) : c;
  });
  const roof = tex((x, y, r) => {    // turvekatto: vihreä ja ruskea nurmi tuohen päällä, reunoilta tuohta näkyvissä
    const n = r(), w = Math.sin(x * 0.9 + y * 0.35) * 0.5 + 0.5;
    let c = mix([58, 78, 34], [104, 126, 54], n * 0.6 + w * 0.3);
    if (n > 0.86) c = mix(c, [132, 108, 66], 0.7);
    if (y > 28) c = mix([186, 176, 156], [224, 216, 200], n);   // tuohireuna
    return c;
  });
  const straw = tex((x, y, r) => mix([168, 132, 62], [222, 190, 112], r() * 0.6 + Math.sin(x * 1.7 + y * 0.3) * 0.15));
  const wool = tex((x, y, r) => mix([168, 156, 128], [214, 204, 180], r() * 0.5));
  const iron = tex((x, y, r) => mix([60, 58, 56], [110, 106, 100], r()));
  const L = (map) => new THREE.MeshLambertMaterial({ map });
  return { plank: L(plank), log: L(log), stone: L(stone), roof: L(roof), straw: L(straw), wool: L(wool), iron: L(iron) };
}

// laatikko, jonka UV:t ovat metreinä (1 tekstuuri = 1 m)
function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Palojen rakenne paikallisissa koordinaateissa (pohja y = 0, keskellä; seinä X-akselin suuntaan, z = 0).
// kind: 'floor' ruudun keskelle, 'wall' ruudun reunalle, 'post' kulmaan, 'item' 0,5 m:n ruudukkoon.
// cols: törmäyslaatikot [x0, y0, z0, x1, y1, z1]
export const BP = {
  lattia: { kind: 'floor', make: (M) => [box(2, 0.2, 2, M.plank, 0, 0.1)], cols: [[-1, 0, -1, 1, 0.2, 1]] },
  kivilattia: { kind: 'floor', make: (M) => [box(2, 0.2, 2, M.stone, 0, 0.1)], cols: [[-1, 0, -1, 1, 0.2, 1]] },
  portaat: { kind: 'floor', make: (M) => [0, 1, 2, 3].map((k) => box(2, 0.5 * (k + 1), 0.5, M.plank, 0, 0.25 * (k + 1), -0.75 + 0.5 * k)),
    cols: [0, 1, 2, 3].map((k) => [-1, 0, -1 + 0.5 * k, 1, 0.5 * (k + 1), -0.5 + 0.5 * k]) },
  pylvas: { kind: 'post', make: (M) => [box(0.26, 2, 0.26, M.log, 0, 1)], cols: [[-0.13, 0, -0.13, 0.13, 2, 0.13]] },
  palkki: { kind: 'wall', make: (M) => [box(2, 0.26, 0.26, M.log, 0, 0.13)], cols: [[-1, 0, -0.13, 1, 0.26, 0.13]] },
  seina: { kind: 'wall', make: (M) => [box(2, 2, 0.22, M.log, 0, 1)], cols: [[-1, 0, -0.11, 1, 2, 0.11]] },
  ikkuna: { kind: 'wall', make: (M) => [box(2, 0.9, 0.22, M.log, 0, 0.45), box(2, 0.5, 0.22, M.log, 0, 1.75), box(0.6, 0.6, 0.22, M.log, -0.7, 1.2), box(0.6, 0.6, 0.22, M.log, 0.7, 1.2)],
    cols: [[-1, 0, -0.11, 1, 2, 0.11]] },
  ovi: { kind: 'wall', door: true, make: (M) => [box(0.6, 2, 0.22, M.log, -0.7, 1), box(0.6, 2, 0.22, M.log, 0.7, 1), box(0.8, 0.36, 0.22, M.log, 0, 1.82)],
    cols: [[-1, 0, -0.11, -0.4, 2, 0.11], [0.4, 0, -0.11, 1, 2, 0.11]], leaf: [[-0.4, 0, -0.05, 0.4, 1.64, 0.05]] },
  kiviseina: { kind: 'wall', make: (M) => [box(2, 2, 0.3, M.stone, 0, 1)], cols: [[-1, 0, -0.15, 1, 2, 0.15]] },
  katto: { kind: 'floor', make: (M) => { const m = box(2.0, 0.12, 2.3, M.roof, 0, 0.55, 0); m.rotation.x = -Math.atan2(1.1, 2); return [m]; }, cols: [] },
  harja: { kind: 'floor', make: (M) => { const a = box(2, 0.12, 1.2, M.roof, 0, 0.32, -0.5), b = box(2, 0.12, 1.2, M.roof, 0, 0.32, 0.5); a.rotation.x = 0.55; b.rotation.x = -0.55; return [a, b]; }, cols: [] },
  tyopenkki: { kind: 'item', make: (M) => [box(1.6, 0.12, 0.7, M.plank, 0, 0.86), ...[[-0.7, -0.28], [0.7, -0.28], [-0.7, 0.28], [0.7, 0.28]].map(([x, z]) => box(0.1, 0.8, 0.1, M.log, x, 0.4, z)), box(1.4, 0.06, 0.08, M.plank, 0, 0.3, 0.28), box(0.3, 0.12, 0.12, M.iron, 0.4, 0.98, 0)],
    cols: [[-0.8, 0, -0.35, 0.8, 0.92, 0.35]] },
  arkku: { kind: 'item', make: (M) => [box(1, 0.5, 0.6, M.plank, 0, 0.25), box(1.02, 0.14, 0.62, M.plank, 0, 0.57), box(1.04, 0.08, 0.08, M.iron, 0, 0.3, 0.29), box(0.12, 0.14, 0.04, M.iron, 0, 0.45, 0.31)], cols: [[-0.5, 0, -0.3, 0.5, 0.64, 0.3]] },
  vuode: { kind: 'item', make: (M) => [box(2, 0.3, 1, M.plank, 0, 0.15), box(1.9, 0.14, 0.9, M.straw, 0, 0.37), box(0.5, 0.12, 0.7, M.wool, -0.6, 0.48)], cols: [[-1, 0, -0.5, 1, 0.45, 0.5]] },
  aita: { kind: 'wall', make: (M) => [box(0.12, 1.1, 0.12, M.log, -0.94, 0.55), box(0.12, 1.1, 0.12, M.log, 0.94, 0.55), box(2, 0.08, 0.08, M.log, 0, 0.45), box(2, 0.08, 0.08, M.log, 0, 0.85)], cols: [[-1, 0, -0.06, 1, 1, 0.06]] },
  // Nuotio käyttää pelin olemassa olevaa kivikehämallia myös haamun kuvana.
  nuotio: { kind: 'item', make: (M) => [new THREE.Mesh(makeFireStones(), M.stone)], cols: [[-0.7, 0, -0.7, 0.7, 0.5, 0.7]] },
};

export class BuildSystem {
  constructor(game) {
    this.g = game; this.scene = game.scene; this.T = game.world.terrain;
    this.M = makeMats();
    this.list = []; this.supportCache = new Map(); this.rot = 0; this.snapEnabled = true; this.ghost = null; this.ghostId = null;
    this.ghostMat = new THREE.MeshBasicMaterial({ color: 0x9ce07a, transparent: true, opacity: 0.45, depthWrite: false });
    this.badMat = new THREE.MeshBasicMaterial({ color: 0xe0705a, transparent: true, opacity: 0.45, depthWrite: false });
    this.ray = new THREE.Raycaster();
  }

  // ---------- tallennus ----------
  toJSON() { return this.list.map((b) => [b.id, +b.x.toFixed(2), +b.y.toFixed(3), +b.z.toFixed(2), b.rot, b.open ? 1 : 0]); }
  load(arr) {
    this.clear();
    for (const a of arr || []) if (BP[a[0]]) this.add(a[0], a[1], a[2], a[3], a[4], !!a[5]);
    this.supportCache.clear();
  }
  clear() { for (const b of this.list) this.scene.remove(b.obj); this.list = []; this.supportCache.clear(); }

  // ---------- palat ----------
  build(id) {
    const bp = BP[id], o = new THREE.Group();
    for (const m of bp.make(this.M)) o.add(m);
    if (bp.door) {   // ovilehti saranasta (vasen reuna)
      const hinge = new THREE.Group(); hinge.position.set(-0.4, 0, 0);
      const leaf = box(0.8, 1.64, 0.08, this.M.plank, 0.4, 0.82, 0); hinge.add(leaf);
      hinge.add(box(0.06, 0.06, 0.04, this.M.iron, 0.68, 0.9, 0.06));
      o.add(hinge); o.userData.hinge = hinge;
    }
    return o;
  }
  add(id, x, y, z, rot, open = false) {
    const obj = this.build(id);
    obj.position.set(x, y, z); obj.rotation.y = rot * Math.PI / 2;
    this.scene.add(obj);
    const b = { id, x, y, z, rot, obj, open };
    if (obj.userData.hinge) obj.userData.hinge.rotation.y = open ? -1.5 : 0;
    b.boxes = this.boxesOf(b);
    this.list.push(b);
    this.supportCache.clear();
    return b;
  }
  rotate(steps = 1) {
    if (!Number.isFinite(steps) || !steps) return;
    this.rot = ((this.rot + Math.trunc(steps)) % 4 + 4) % 4;
    this.g.ui?.prompt(`Rakennussuunta ${this.rot * 90}°`);
  }
  // paikalliset laatikot maailmaan (kääntö 90°:n monikerroin -> akselinsuuntaiset)
  boxesOf(b) {
    const bp = BP[b.id], out = [], c = [1, 0, -1, 0][b.rot & 3], s = [0, 1, 0, -1][b.rot & 3];
    const cols = [...bp.cols, ...(bp.leaf && !b.open ? bp.leaf : [])];
    for (const [x0, y0, z0, x1, y1, z1] of cols) {
      const pts = [[x0, z0], [x1, z1]].map(([x, z]) => [x * c + z * s, -x * s + z * c]);
      out.push({ x0: b.x + Math.min(pts[0][0], pts[1][0]), x1: b.x + Math.max(pts[0][0], pts[1][0]), z0: b.z + Math.min(pts[0][1], pts[1][1]), z1: b.z + Math.max(pts[0][1], pts[1][1]), y0: b.y + y0, y1: b.y + y1 });
    }
    return out;
  }
  near(x, z, r) { return this.list.filter((b) => Math.abs(b.x - x) < r + 2 && Math.abs(b.z - z) < r + 2); }

  // ---------- törmäys pelaajalle: palauttaa korkeimman pinnan jalkojen alla, työntää seinistä ulos ----------
  collide(pos, feetY, rad = 0.4) {
    let top = -Infinity;
    for (const b of this.near(pos.x, pos.z, 1.5)) for (const B of b.boxes) {
      const inX = pos.x > B.x0 - rad && pos.x < B.x1 + rad, inZ = pos.z > B.z0 - rad && pos.z < B.z1 + rad;
      if (!inX || !inZ) continue;
      const onTopZone = pos.x > B.x0 - 0.15 && pos.x < B.x1 + 0.15 && pos.z > B.z0 - 0.15 && pos.z < B.z1 + 0.15;
      if (feetY >= B.y1 - STEP_UP && onTopZone) { top = Math.max(top, B.y1); continue; }   // päälle / askel ylös
      if (feetY + 1.7 < B.y0 || feetY >= B.y1 - 0.02) continue;                             // alla tai yllä
      // seinä: ulos lyhintä tietä x- tai z-suunnassa
      const px = Math.min(pos.x - (B.x0 - rad), (B.x1 + rad) - pos.x), pz = Math.min(pos.z - (B.z0 - rad), (B.z1 + rad) - pos.z);
      if (px < pz) pos.x = pos.x - (B.x0 - rad) < (B.x1 + rad) - pos.x ? B.x0 - rad : B.x1 + rad;
      else pos.z = pos.z - (B.z0 - rad) < (B.z1 + rad) - pos.z ? B.z0 - rad : B.z1 + rad;
    }
    return top;
  }

  // ---------- tähtäys ----------
  aim() {
    const cam = this.g.camera, o = cam.position.clone(), d = new THREE.Vector3(); cam.getWorldDirection(d);
    const p = this.g.player.pos;
    // osuma paloihin (säde vs. laatikko) ja maastoon (askelittain)
    let best = Infinity, hitB = null, nrm = null;
    for (const b of this.near(p.x, p.z, REACH + 6)) for (const B of b.boxes.length ? b.boxes : [{ x0: b.x - 1, x1: b.x + 1, y0: b.y, y1: b.y + 1, z0: b.z - 1, z1: b.z + 1 }]) {
      const t = rayBox(o, d, B);
      if (t && t.t < best) { best = t.t; hitB = b; nrm = t.n; }
    }
    let hitFire = null;
    for (const fire of this.g.campfires.list) {
      if (Math.hypot(fire.x - p.x, fire.z - p.z) > REACH + 2) continue;
      const t = rayBox(o, d, { x0: fire.x - 0.8, x1: fire.x + 0.8, y0: fire.y, y1: fire.y + 1.1, z0: fire.z - 0.8, z1: fire.z + 0.8 });
      if (t && t.t < best) { best = t.t; hitB = { id: 'nuotio', ...fire, fire }; nrm = t.n; hitFire = true; }
    }
    let tT = Infinity;
    for (let t = 0.5; t < 30; t += 0.25) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (y < this.T.height(x, z)) { tT = t; break; }
    }
    const t = Math.min(best, tT);
    if (!isFinite(t)) return null;
    const P = o.clone().addScaledVector(d, t);
    if (Math.hypot(P.x - p.x, P.z - p.z) > REACH) return null;
    return { P, b: t === best ? hitB : null, n: t === best ? nrm : null, fire: t === best && hitFire };
  }

  // haamun paikka palalle id: ruudukko, kääntö ja pohjan korkeus
  snap(id, A) {
    const bp = BP[id], P = A.P, r = this.rot & 3;
    let x, z;
    if (!this.snapEnabled) { x = P.x; z = P.z; }
    else if (bp.kind === 'floor') { x = Math.floor(P.x / G) * G + G / 2; z = Math.floor(P.z / G) * G + G / 2; }
    else if (bp.kind === 'wall') {
      if (r % 2 === 0) { x = Math.floor(P.x / G) * G + G / 2; z = Math.round(P.z / G) * G; }
      else { x = Math.round(P.x / G) * G; z = Math.floor(P.z / G) * G + G / 2; }
    } else if (bp.kind === 'post') { x = Math.round(P.x / G) * G; z = Math.round(P.z / G) * G; }
    else { x = Math.round(P.x * 2) / 2; z = Math.round(P.z * 2) / 2; }
    // pohja: korkein maasto palan alla tai olemassa olevan palan yläpinta (ei ylempää kuin osumakohta + 0,4)
    const tmp = { id, x, y: 0, z, rot: r };
    const fp = this.boxesOf(tmp);
    const ext = fp.length ? fp.reduce((a, B) => ({ x0: Math.min(a.x0, B.x0), x1: Math.max(a.x1, B.x1), z0: Math.min(a.z0, B.z0), z1: Math.max(a.z1, B.z1) }), { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }) : { x0: x - 1, x1: x + 1, z0: z - 1, z1: z + 1 };
    let y = -Infinity;
    for (const [qx, qz] of [[ext.x0, ext.z0], [ext.x1, ext.z0], [ext.x0, ext.z1], [ext.x1, ext.z1], [x, z]]) y = Math.max(y, this.T.height(qx, qz));
    for (const b of this.near(x, z, 2)) for (const B of b.boxes) {
      if (B.x1 <= ext.x0 + 0.05 || B.x0 >= ext.x1 - 0.05 || B.z1 <= ext.z0 + 0.05 || B.z0 >= ext.z1 - 0.05) continue;
      if (B.y1 <= P.y + 0.4) y = Math.max(y, B.y1);
    }
    // katto: seinien yläreunaan (korkein palan alla oleva seinä)
    if (id === 'katto' || id === 'harja') for (const b of this.near(x, z, 2)) if (BP[b.id].kind === 'wall' || BP[b.id].kind === 'post') for (const B of b.boxes) {
      if (B.x1 < x - 1.05 || B.x0 > x + 1.05 || B.z1 < z - 1.05 || B.z0 > z + 1.05) continue;
      if (B.y1 <= P.y + 1.2) y = Math.max(y, B.y1);
    }
    return { x, y, z, rot: r };
  }

  canAfford(id) {
    const pc = PIECES.find((p) => p.id === id);
    return !pc || Object.entries(pc.cost).every(([k, n]) => this.g.inv.count(k) >= n);
  }
  occupied(id, S) {
    if (id === 'nuotio' && this.g.campfires.list.some((f) => Math.hypot(f.x - S.x, f.z - S.z) < 1.1)) return true;
    const kind = BP[id]?.kind;
    // Estä samaan ruutuun korvaavan palan asetus sekä fyysinen päällekkäisyys myös,
    // kun ruudukkonapsautus on pois päältä.
    const E = this.extent(id, S.x, S.y, S.z, S.rot);
    return this.list.some((b) => {
      if (BP[b.id]?.kind !== kind) return false;
      const P = this.extent(b.id, b.x, b.y, b.z, b.rot);
      const ox = Math.min(E.x1, P.x1) - Math.max(E.x0, P.x0), oz = Math.min(E.z1, P.z1) - Math.max(E.z0, P.z0);
      const oy = Math.min(E.top, P.top) - Math.max(S.y, b.y);
      return ox > 0.05 && oz > 0.05 && oy > 0.05;
    });
  }

  heightOf(id) {
    if (id === 'katto' || id === 'harja') return 1;
    const boxes = BP[id]?.cols || [];
    return Math.max(0.25, ...boxes.map((b) => b[4]));
  }
  rootLimit(id) { return STONE.has(id) ? STONE_LIMIT : WOOD_LIMIT; }
  extent(id, x, y, z, rot) {
    const b = { id, x, y, z, rot }, boxes = this.boxesOf(b);
    if (!boxes.length) return { x0: x - 1, x1: x + 1, z0: z - 1, z1: z + 1, top: y + this.heightOf(id) };
    return boxes.reduce((e, q) => ({ x0: Math.min(e.x0, q.x0), x1: Math.max(e.x1, q.x1), z0: Math.min(e.z0, q.z0), z1: Math.max(e.z1, q.z1), top: Math.max(e.top, q.y1) }), { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, top: -Infinity });
  }
  supportParents(id, x, y, z, rot, pool = this.list) {
    const E = this.extent(id, x, y, z, rot), roof = id === 'katto' || id === 'harja';
    return pool.filter((b) => {
      if (!STRUCTURAL.has(b.id)) return false;
      const P = this.extent(b.id, b.x, b.y, b.z, b.rot);
      const overlap = Math.min(E.x1, P.x1) - Math.max(E.x0, P.x0) > 0.08 && Math.min(E.z1, P.z1) - Math.max(E.z0, P.z0) > 0.08;
      if (Math.abs(P.top - y) <= 0.32 && overlap) return true;
      return roof && ['seina', 'ikkuna', 'ovi', 'kiviseina', 'pylvas', 'palkki'].includes(b.id) &&
        Math.abs(b.x - x) <= 1.55 && Math.abs(b.z - z) <= 1.55 && P.top >= y - 0.3 && P.top <= y + 1.25;
    });
  }
  supportLimit(b, visiting = new Set()) {
    if (!STRUCTURAL.has(b.id)) return -Infinity;
    if (this.supportCache.has(b)) return this.supportCache.get(b);
    const ground = this.T.height(b.x, b.z), roof = b.id === 'katto' || b.id === 'harja';
    const carried = this.list.filter((child) => child !== b && this.supportParents(child.id, child.x, child.y, child.z, child.rot).includes(b)).length;
    const loadPenalty = carried * LOAD_PER_PART;
    if (!roof && b.y <= ground + 0.32) { const limit = ground + this.rootLimit(b.id) - loadPenalty; this.supportCache.set(b, limit); return limit; }
    if (visiting.has(b)) return -Infinity;
    visiting.add(b);
    const parents = this.supportParents(b.id, b.x, b.y, b.z, b.rot).filter((p) => p !== b);
    const minSupports = roof || b.id === 'lattia' || b.id === 'kivilattia' ? 2 : 1;
    if (parents.length < minSupports) { visiting.delete(b); this.supportCache.set(b, -Infinity); return -Infinity; }
    let limit = -Infinity;
    for (const p of parents) limit = Math.max(limit, this.supportLimit(p, visiting));
    visiting.delete(b);
    limit -= loadPenalty; this.supportCache.set(b, limit); return limit;
  }
  supportAt(id, S) {
    if (!STRUCTURAL.has(id)) return { ok: true, reason: 'Paikka vapaa', limit: Infinity };
    const roof = id === 'katto' || id === 'harja', ground = this.T.height(S.x, S.z);
    let limit = -Infinity;
    if (!roof && S.y <= ground + 0.32) limit = ground + this.rootLimit(id);
    else {
      const parents = this.supportParents(id, S.x, S.y, S.z, S.rot);
      const minSupports = roof || id === 'lattia' || id === 'kivilattia' ? 2 : 1;
      if (parents.length < minSupports) return { ok: false, reason: `${roof ? 'Katto' : 'Lattia'} tarvitsee vähintään kaksi kantavaa tukea` };
      for (const p of parents) limit = Math.max(limit, this.supportLimit(p));
    }
    if (!Number.isFinite(limit)) return { ok: false, reason: 'Osa tarvitsee perustuksen tai kantavan tuen' };
    const top = S.y + this.heightOf(id);
    if (top > limit + 0.05) return { ok: false, reason: `Tuki ylikuormittuu · kantoraja ${Math.max(0, limit - ground).toFixed(1)} m` };
    return { ok: true, reason: `Kantavuus ${Math.max(0, limit - top).toFixed(1)} m jäljellä`, limit };
  }
  collapseUnstable() {
    const collapsed = [];
    let changed = true;
    while (changed) {
      changed = false;
      const unstable = this.list.filter((b) => STRUCTURAL.has(b.id) && this.supportLimit(b) < this.extent(b.id, b.x, b.y, b.z, b.rot).top - 0.05);
      if (unstable.length) {
        changed = true;
        for (const b of unstable) { this.scene.remove(b.obj); this.list = this.list.filter((q) => q !== b); collapsed.push(b); }
        this.supportCache.clear();
      }
    }
    return collapsed;
  }

  // ---------- joka ruutu: haamu ja toiminnot (vasara valittuna ja pala valittuna) ----------
  update(dt, inp, active) {
    const id = this.g.buildSel;
    if (!active || !id) { this.hideGhost(); return false; }
    const A = this.aim();
    if (!A) { this.hideGhost(); this.g.ui.prompt(`${this.name(id)} · suunta ${this.rot * 90}° · rulla/R kiertää · X purkaa · oikea avaa valikon`); if (inp.consume('KeyX')) this.removeAimed(); return true; }
    const S = this.snap(id, A);
    if (this.ghostId !== id) { this.hideGhost(); this.ghost = this.build(id); this.ghost.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } }); this.ghostId = id; this.scene.add(this.ghost); }
    const affordable = this.canAfford(id), alreadyPlaced = this.occupied(id, S), support = this.supportAt(id, S), ok = affordable && !alreadyPlaced && support.ok;
    this.ghost.traverse((m) => { if (m.isMesh) m.material = ok ? this.ghostMat : this.badMat; });
    this.ghost.position.set(S.x, S.y, S.z); this.ghost.rotation.y = S.rot * Math.PI / 2; this.ghost.visible = true;
    const pc = PIECES.find((p) => p.id === id);
    const cost = Object.entries(pc.cost).map(([k, n]) => `${n} ${k}`).join(', ');
    const status = !affordable ? ' · <b>EI RIITTÄVÄSTI AINEITA</b>' : alreadyPlaced ? ' · <b>RUUTU ON JO KÄYTÖSSÄ</b>' : !support.ok ? ` · <b>${support.reason.toUpperCase()}</b>` : ` · <b>${support.reason.toUpperCase()}</b>`;
    this.g.ui.prompt(`<b>[Vasen]</b> aseta ${pc.name}${status} · suunta ${S.rot * 90}° · <b>[Rulla]</b> / <b>[R]</b> kierrä · <b>[X]</b> pura · <b>[Oikea]</b> valikko`);
    if (inp.consume('Attack')) {
      if (!ok) this.g.ui.toast(!affordable ? `Aineet eivät riitä: ${cost}.` : alreadyPlaced ? 'Tämä rakennusruutu on jo käytössä.' : support.reason, 'bad');
      else {
        for (const [k, n] of Object.entries(pc.cost)) this.g.inv.remove(k, n);
        if (id === 'nuotio') { this.g.campfires.add(S.x, S.z); this.g.respawn = { x: S.x, z: S.z }; this.g.sfx.fire(); }
        else { this.add(id, S.x, S.y, S.z, S.rot); this.g.sfx.chop(); }
        this.g.particles.emit(S.x, S.y + 0.5, S.z, 10, 0xc9a26b, { speed: 2, up: 2 });
        this.g.ui.inv(this.g.inv); this.g.save();
      }
    }
    if (inp.consume('KeyX')) this.removeAimed();
    return true;
  }
  removeAimed() {
    const A = this.aim();
    if (!A || !A.b) { this.g.ui.toast('Tähtää purettavaan palaan.', 'bad'); return; }
    const b = A.b;
    if (b.fire) {
      this.scene.remove(b.group);
      this.g.campfires.list = this.g.campfires.list.filter((f) => f !== b.fire);
      if (this.g.respawn && Math.hypot(this.g.respawn.x - b.x, this.g.respawn.z - b.z) < 0.1) this.g.respawn = { x: this.g.spawnPoint.x, z: this.g.spawnPoint.z };
      const pcFire = PIECES.find((p) => p.id === 'nuotio');
      for (const [k, n] of Object.entries(pcFire?.cost || {})) this.g.gain(k, n);
      this.g.ui.inv(this.g.inv); this.g.ui.toast('Nuotio purettu. Aineet palautettiin.', 'good'); this.g.sfx.chop(); this.g.save();
      return;
    }
    this.scene.remove(b.obj); this.list = this.list.filter((q) => q !== b); this.supportCache.clear();
    const pc = PIECES.find((p) => p.id === b.id);
    for (const [k, n] of Object.entries(pc?.cost || {})) this.g.gain(k, n);
    const collapsed = this.collapseUnstable();
    for (const fallen of collapsed) {
      const piece = PIECES.find((p) => p.id === fallen.id);
      for (const [k, n] of Object.entries(piece?.cost || {})) this.g.gain(k, n);
    }
    this.g.ui.inv(this.g.inv);
    const fallMsg = collapsed.length ? ` ${collapsed.length} tuentansa menettänyttä osaa romahti.` : '';
    this.g.ui.toast(`${pc?.name || 'Rakennuspala'} purettu. Aineet palautettiin.${fallMsg}`, collapsed.length ? 'bad' : 'good');
    this.g.sfx.chop(); this.g.save();
  }
  hideGhost() { if (this.ghost) this.ghost.visible = false; }
  name(id) { return PIECES.find((p) => p.id === id)?.name || id; }

  // E: ovi auki/kiinni, makuulava herätyspaikaksi, työpenkki ja arkku (tulossa)
  focus(x, z) {
    let best = null, bd = 2.2;
    for (const b of this.near(x, z, 2)) {
      if (!['ovi', 'vuode', 'arkku', 'tyopenkki'].includes(b.id)) continue;
      const d = Math.hypot(b.x - x, b.z - z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }
  use(b) {
    if (b.id === 'ovi') {
      b.open = !b.open; b.obj.userData.hinge.rotation.y = b.open ? -1.5 : 0; b.boxes = this.boxesOf(b);
      this.g.sfx.chop(); this.g.save();
    } else if (b.id === 'vuode') { this.g.respawn = { x: b.x, z: b.z }; this.g.ui.toast('Makuulava on nyt herätyspaikkasi.', 'good'); this.g.save(); }
    else this.g.ui.toast(b.id === 'arkku' ? 'Arkun säilytys tulee pian.' : 'Työpenkin valmistus tulee pian.');
  }
  label(b) { return b.id === 'ovi' ? (b.open ? 'Sulje ovi' : 'Avaa ovi') : b.id === 'vuode' ? 'Aseta herätyspaikka' : b.id === 'arkku' ? 'Arkku' : 'Työpenkki'; }
}

// säde vs. akselinsuuntainen laatikko: { t, n } tai null
function rayBox(o, d, B) {
  let t0 = 0, t1 = Infinity, n = null;
  for (const [a, lo, hi, nn] of [['x', B.x0, B.x1, [1, 0, 0]], ['y', B.y0, B.y1, [0, 1, 0]], ['z', B.z0, B.z1, [0, 0, 1]]]) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo || o[a] > hi) return null; continue; }
    let ta = (lo - o[a]) / d[a], tb = (hi - o[a]) / d[a], sgn = -1;
    if (ta > tb) { [ta, tb] = [tb, ta]; sgn = 1; }
    if (ta > t0) { t0 = ta; n = nn.map((v) => v * sgn); }
    t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0 > 0 ? { t: t0, n } : null;
}
