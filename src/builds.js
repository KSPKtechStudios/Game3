// Rakentaminen (v0.70): valitun palan haamu kameran keskisäteen osumakohtaan.
// - Napsautus lukee tähdätyn pinnan: palan päälle (yläpinta), viereen samaan tasoon (sivupinta) tai maastoon.
//   2 m:n ruudukko: lattiat ruutujen keskelle, seinät lähimmälle ruudun reunalle (suunta valitaan itse), pylväät
//   kulmiin, kalusteet 0,5 m:n ruudukkoon. Ctrl pohjassa: vapaa sijoitus ilman ruudukkoa.
// - Kierto rullalla (90°, 45° tai 15° askel; rakenneosat ruudukossa aina 90°), Shift + rulla vaihtaa palaa.
// - Kantavuus: ks. WOOD (building.js), menetys puulaadun mukaan. Haamu ja (asetuksesta) kaikki palat värjätään kantavuuden mukaan; tuen purku romahduttaa
//   tuettomat palat (putoamisanimaatio, aineet palautuvat).
// Törmäykset: palat ovat akselinsuuntaisia laatikoita (vino kierto -> ympäröivä laatikko), joiden päällä voi kävellä
// ja joiden läpi ei pääse (askel enintään 0,55 m, joten portaat nousevat).
import * as THREE from 'three';
import { PIECES, WOOD, pieceWood } from './building.js';
import { ITEMS, CHEST_N } from './inventory.js';
import { makeFireStones } from './models.js';

const G = 2;                 // ruudukko (m)
const STEP_UP = 0.55;
const REACH = 9;             // asetusmatka pelaajasta (m)
const STRUCTURAL = new Set(['lattia', 'kivilattia', 'portaat', 'pylvas', 'palkki', 'seina', 'ikkuna', 'ovi', 'kiviseina', 'katto', 'harja', 'aita', 'honkapylvas', 'honkaorsi', 'honkaseina']);
// Kantavuus (Valheimin tapaan): maahan tukeutuva pala = 100 %. Tuki heikkenee jokaisessa liitoksessa: pystysuunnassa
// (pala toisen päällä) vähän, sivusuunnassa (uloke) paljon. Kivi kantaa pystyyn pitkälle mutta huonosti ulokkeena.
// Menetys riippuu palan puulaadusta (building.js WOOD): puu heikoin, ydinpuu (honka) vahvin puista, kivi kantaa
// pystyyn pitkälle mutta huonosti ulokkeena.
const ROT_STEPS = [90, 45, 15];
// kantavuuden värit: sininen (vahva) -> vihreä -> keltainen -> punainen (heikko)
const STAB_COL = [[0.75, 0x6ab4ff], [0.5, 0x86d860], [0.25, 0xe8c64a], [0, 0xe0703a]];
export const stabColor = (s) => (STAB_COL.find(([t]) => s >= t) || STAB_COL[3])[1];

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
// puulaadun sävy tekstuuriin: ydinpuu punertava männyn sydänpuu, jalopuu vaalea koivu
const TONE = { ydinpuu: (c) => [c[0] * 1.02, c[1] * 0.7, c[2] * 0.52], jalopuu: (c) => mix(c, [238, 216, 176], 0.6) };
function makeMats(wood) {
  const tone = TONE[wood] || ((c) => c);
  const plank = tex((x, y, r) => {   // lankut: 4 lankkua / 32 px, saumat ja syyt
    const row = y >> 3, seam = (y & 7) === 0, k = Math.sin(x * 0.4 + row * 3.1) * 0.06 + r() * 0.08;
    let c = mix([112, 74, 42], [156, 108, 64], 0.4 + k + (row % 2) * 0.15);
    if (seam) c = c.map((q) => q * 0.45);
    if (((x + row * 11) % 32) === 0) c = c.map((q) => q * 0.6);
    return tone(c);
  });
  const log = tex((x, y, r) => {     // hirret: pyöreä varjostus pystysuunnassa, 4 hirttä / 32 px
    const v = (y & 7) / 7, q = 1 - Math.pow(Math.abs(v - 0.45) * 2, 2) * 0.55;
    let c = mix([92, 60, 34], [150, 104, 60], 0.45 + r() * 0.15 + Math.sin(x * 0.5 + (y >> 3) * 2) * 0.05).map((z) => z * q);
    if ((y & 7) === 7) c = [38, 26, 16];
    return tone(c);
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
// Puulaatuversiot (esim. Honkapylväs = Tukipylvään malli ydinpuusta) ja jokaisen palan puulaatu
for (const p of PIECES) { if (p.base && BP[p.base]) BP[p.id] = { ...BP[p.base] }; if (BP[p.id]) BP[p.id].wood = pieceWood(p); }

export class BuildSystem {
  constructor(game) {
    this.g = game; this.scene = game.scene; this.T = game.world.terrain;
    this.M = makeMats(); this.tints = new Map();
    this.list = []; this.rot = 0; this.ghost = null; this.ghostId = null;
    const st = (() => { try { return JSON.parse(localStorage.getItem('saraja-build') || '{}'); } catch { return {}; } })();
    this.snapEnabled = st.snap ?? true; this.rotStep = ROT_STEPS.includes(st.step) ? st.step : 90; this.showStab = st.stab ?? true;
    this.ghostMat = new THREE.MeshBasicMaterial({ color: 0x86d860, transparent: true, opacity: 0.5, depthWrite: false });
    this.badMat = new THREE.MeshBasicMaterial({ color: 0xe0503a, transparent: true, opacity: 0.45, depthWrite: false });
    this.anims = []; this.falling = []; this.stab = new Map(); this.dirty = true; this.tinted = false; this.t = 0;
    this.hud = document.getElementById('bhud');
  }
  // puulaadun materiaalit: puu ja hirsi sävytetään (ydinpuu punertava, jalopuu vaalea), muut ennallaan
  matsFor(w) {
    const t = WOOD[w]?.tint;
    if (!t) return this.M;
    if (!this.mw) this.mw = {};
    if (!this.mw[w]) { const W = makeMats(w); this.mw[w] = { ...this.M, plank: W.plank, log: W.log }; }
    return this.mw[w];
  }
  saveSettings() { try { localStorage.setItem('saraja-build', JSON.stringify({ snap: this.snapEnabled, step: this.rotStep, stab: this.showStab })); } catch { /* ei tilaa */ } }
  setSnap(v) { this.snapEnabled = v; this.saveSettings(); }
  setStep(v) { this.rotStep = v; this.saveSettings(); }
  setShowStab(v) { this.showStab = v; this.saveSettings(); this.applyTint(this.tinted); }

  // ---------- tallennus: kierto asteina (7. kenttä = 1); vanhat tallennukset 90°:n askelina ----------
  // 8. kenttä: kirstun sisältö [[esine, määrä] | 0, ...]
  toJSON() { return this.list.map((b) => { const a = [b.id, +b.x.toFixed(2), +b.y.toFixed(3), +b.z.toFixed(2), b.rot, b.open ? 1 : 0, 1]; if (b.items) a.push(b.items.map((s) => (s ? [s.k, s.n] : 0))); return a; }); }
  load(arr) {
    this.clear();
    for (const a of arr || []) if (BP[a[0]]) {
      const b = this.add(a[0], a[1], a[2], a[3], a[6] ? a[4] : a[4] * 90, !!a[5], false);
      if (b.items && Array.isArray(a[7])) a[7].slice(0, CHEST_N).forEach((s, i) => { if (s && ITEMS[s[0]]) b.items[i] = { k: s[0], n: s[1] }; });
    }
  }
  clear() { for (const b of this.list) this.scene.remove(b.obj); this.list = []; this.dirty = true; }

  // ---------- palat ----------
  build(id) {
    const bp = BP[id], o = new THREE.Group();
    const M = this.matsFor(bp.wood);
    for (const m of bp.make(M)) o.add(m);
    if (bp.door) {   // ovilehti saranasta (vasen reuna)
      const hinge = new THREE.Group(); hinge.position.set(-0.4, 0, 0);
      const leaf = box(0.8, 1.64, 0.08, M.plank, 0.4, 0.82, 0); hinge.add(leaf);
      hinge.add(box(0.06, 0.06, 0.04, this.M.iron, 0.68, 0.9, 0.06));
      o.add(hinge); o.userData.hinge = hinge;
    }
    o.traverse((m) => { if (m.isMesh) m.userData.base = m.material; });
    return o;
  }
  add(id, x, y, z, rot, open = false, pop = true) {
    const obj = this.build(id);
    obj.position.set(x, y, z); obj.rotation.y = rot * Math.PI / 180;
    this.scene.add(obj);
    const b = { id, x, y, z, rot, obj, open };
    if (id === 'arkku') b.items = new Array(CHEST_N).fill(null);
    if (obj.userData.hinge) obj.userData.hinge.rotation.y = open ? -1.5 : 0;
    b.boxes = this.boxesOf(b);
    this.list.push(b); this.dirty = true;
    if (pop) { obj.scale.setScalar(0.86); this.anims.push({ b, t: 0 }); }
    return b;
  }
  // rakenneosat ruudukossa käännetään aina 90°, muut valitulla askeleella
  stepFor(id) { return this.snapEnabled && STRUCTURAL.has(id) && BP[id]?.kind !== 'item' ? 90 : this.rotStep; }
  rotate(steps = 1) {
    if (!Number.isFinite(steps) || !steps) return;
    const step = this.stepFor(this.g.buildSel);
    this.rot = (((Math.round(this.rot / step) + Math.trunc(steps)) * step) % 360 + 360) % 360;
    this.g.sfx.uiSound?.('naps', 0.25);
  }
  // Shift + rulla: seuraava / edellinen pala samasta osastosta
  cycle(steps) {
    const cur = PIECES.find((p) => p.id === this.g.buildSel); if (!cur) return;
    const same = PIECES.filter((p) => p.cat === cur.cat), i = same.indexOf(cur);
    this.g.buildSel = same[((i + Math.sign(steps)) % same.length + same.length) % same.length].id;
    this.g.sfx.uiSound?.('naps', 0.3);
  }
  // paikalliset laatikot maailmaan: kierretyn laatikon ympäröivä akselinsuuntainen laatikko
  boxesOf(b) {
    const bp = BP[b.id], out = [], a = b.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const cols = [...bp.cols, ...(bp.leaf && !b.open ? bp.leaf : [])];
    for (const [x0, y0, z0, x1, y1, z1] of cols) {
      let ax = Infinity, bx = -Infinity, az = Infinity, bz = -Infinity;
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
        const wx = x * c + z * s, wz = -x * s + z * c;
        ax = Math.min(ax, wx); bx = Math.max(bx, wx); az = Math.min(az, wz); bz = Math.max(bz, wz);
      }
      out.push({ x0: b.x + ax, x1: b.x + bx, z0: b.z + az, z1: b.z + bz, y0: b.y + y0, y1: b.y + y1 });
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
    let best = Infinity, hitB = null, nrm = null;
    for (const b of this.near(p.x, p.z, REACH + 6)) for (const B of b.boxes.length ? b.boxes : [this.extentBox(b)]) {
      const t = rayBox(o, d, B);
      if (t && t.t < best) { best = t.t; hitB = b; nrm = t.n; }
    }
    let hitFire = false;
    for (const fire of this.g.campfires.list) {
      if (Math.hypot(fire.x - p.x, fire.z - p.z) > REACH + 2) continue;
      const t = rayBox(o, d, { x0: fire.x - 0.8, x1: fire.x + 0.8, y0: fire.y, y1: fire.y + 1.1, z0: fire.z - 0.8, z1: fire.z + 0.8 });
      if (t && t.t < best) { best = t.t; hitB = { id: 'nuotio', ...fire, fire }; nrm = t.n; hitFire = true; }
    }
    let tT = Infinity;
    for (let t = 0.5; t < 30; t += 0.25) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (y < this.T.height(x, z)) {   // tarkennus puolitushaulla
        let lo = t - 0.25, hi = t;
        for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (o.y + d.y * m < this.T.height(o.x + d.x * m, o.z + d.z * m)) hi = m; else lo = m; }
        tT = hi; break;
      }
    }
    const t = Math.min(best, tT);
    if (!isFinite(t)) return null;
    const P = o.clone().addScaledVector(d, t);
    if (Math.hypot(P.x - p.x, P.z - p.z) > REACH) return null;
    const onB = t === best;
    return { P, d, b: onB ? hitB : null, n: onB ? nrm : null, fire: onB && hitFire };
  }
  extentBox(b) { const E = this.extent(b.id, b.x, b.y, b.z, b.rot); return { x0: E.x0, x1: E.x1, z0: E.z0, z1: E.z1, y0: b.y, y1: E.top }; }

  // haamun paikka palalle id: tähdätty pinta, ruudukko, kierto ja pohjan korkeus
  snap(id, A) {
    const bp = BP[id], free = !this.snapEnabled || this.g.input?.down('ControlLeft') || this.g.input?.down('ControlRight');
    const n = A.n, hit = A.b && !A.b.fire ? A.b : null, P = A.P;
    // kyselypiste hieman irti tähdätystä pinnasta (sivupinta -> viereinen ruutu; yläpinta -> katsesuuntaan)
    const Q = P.clone();
    if (n) Q.x += n[0] * 0.08, Q.y += n[1] * 0.08, Q.z += n[2] * 0.08;
    let rot = this.rot;
    const structural = STRUCTURAL.has(id) && bp.kind !== 'item';
    if (!free && structural) rot = Math.round(rot / 90) * 90 % 360;
    let x, z;
    if (free) { x = Q.x; z = Q.z; }
    else if (bp.kind === 'floor') { x = Math.floor(Q.x / G) * G + G / 2; z = Math.floor(Q.z / G) * G + G / 2; }
    else if (bp.kind === 'wall') {
      // lähin ruudun reuna kumpaan tahansa suuntaan; oma kierto valitsee vain puolen (esim. oven aukeamissuunta)
      const dz = Math.abs(Q.z / G - Math.round(Q.z / G)), dx = Math.abs(Q.x / G - Math.round(Q.x / G));
      const flip = rot >= 180 ? 180 : 0;
      if (dz <= dx) { x = Math.floor(Q.x / G) * G + G / 2; z = Math.round(Q.z / G) * G; rot = flip; }
      else { x = Math.round(Q.x / G) * G; z = Math.floor(Q.z / G) * G + G / 2; rot = 90 + flip; }
    } else if (bp.kind === 'post') { x = Math.round(Q.x / G) * G; z = Math.round(Q.z / G) * G; }
    else { x = Math.round(Q.x * 2) / 2; z = Math.round(Q.z * 2) / 2; }
    const S = { id, x, y: 0, z, rot };
    const E = this.extent(id, x, 0, z, rot), h = this.heightOf(id);
    let y;
    if (hit && n && n[1] > 0.5) y = P.y;                                   // päälle
    else if (hit && n && n[1] < -0.5) y = P.y - h;                         // alle (riippuva palkki)
    else if (hit) {                                                        // viereen
      const hk = BP[hit.id]?.kind, top = this.extent(hit.id, hit.x, hit.y, hit.z, hit.rot).top;
      if (hk === bp.kind) y = hit.y;                                       // lattia lattian viereen, seinä seinän viereen
      else if (hk === 'floor') y = top;                                    // seinä / pylväs lattian reunalle
      else y = Math.abs(P.y - hit.y) < Math.abs(P.y - top) ? hit.y : top;  // lähempi taso: alareuna tai yläreuna
    } else {
      // maasto: korkein kohta palan alla, tai alla olevan palan yläpinta
      y = -Infinity;
      for (const [qx, qz] of [[E.x0, E.z0], [E.x1, E.z0], [E.x0, E.z1], [E.x1, E.z1], [x, z]]) y = Math.max(y, this.T.height(qx, qz));
      for (const b of this.near(x, z, 2)) for (const B of b.boxes) {
        if (B.x1 <= E.x0 + 0.05 || B.x0 >= E.x1 - 0.05 || B.z1 <= E.z0 + 0.05 || B.z0 >= E.z1 - 0.05) continue;
        if (B.y1 <= P.y + 0.4) y = Math.max(y, B.y1);
      }
    }
    // katto: seinien / pylväiden yläreunaan
    if (id === 'katto' || id === 'harja') for (const b of this.near(x, z, 2)) if (BP[b.id].kind === 'wall' || BP[b.id].kind === 'post') for (const B of b.boxes) {
      if (B.x1 < x - 1.05 || B.x0 > x + 1.05 || B.z1 < z - 1.05 || B.z0 > z + 1.05) continue;
      if (B.y1 <= y + 1.2 && B.y1 >= y - 0.3) y = Math.max(y, B.y1);
    }
    S.y = y;
    return S;
  }

  canAfford(id) {
    const pc = PIECES.find((p) => p.id === id);
    return !pc || Object.entries(pc.cost).every(([k, n]) => this.g.inv.count(k) >= n);
  }
  // fyysinen päällekkäisyys: yli 30 % pienemmän palan tilavuudesta (nurkkaliitokset ja pylväät seinän päässä sallitaan)
  occupied(id, S) {
    if (id === 'nuotio') return this.g.campfires.list.some((f) => Math.hypot(f.x - S.x, f.z - S.z) < 1.1);
    const A = this.solid(id, S.x, S.y, S.z, S.rot), vA = vol(A);
    for (const b of this.near(S.x, S.z, 3)) {
      const B = this.solid(b.id, b.x, b.y, b.z, b.rot), vB = vol(B);
      let ov = 0;
      for (const a of A) for (const q of B) ov += Math.max(0, Math.min(a.x1, q.x1) - Math.max(a.x0, q.x0)) * Math.max(0, Math.min(a.y1, q.y1) - Math.max(a.y0, q.y0)) * Math.max(0, Math.min(a.z1, q.z1) - Math.max(a.z0, q.z0));
      if (ov > 0.3 * Math.min(vA, vB) + 1e-4) return b;
    }
    return null;
  }
  // laatikot päällekkäisyystestiin (katoille ympäröivä laatikko)
  solid(id, x, y, z, rot) {
    const bx = this.boxesOf({ id, x, y, z, rot });
    if (bx.length) return bx;
    const E = this.extent(id, x, y, z, rot); return [{ x0: E.x0, x1: E.x1, z0: E.z0, z1: E.z1, y0: y, y1: E.top }];
  }
  heightOf(id) {
    if (id === 'katto' || id === 'harja') return 1;
    const boxes = BP[id]?.cols || [];
    return Math.max(0.25, ...boxes.map((b) => b[4]));
  }
  extent(id, x, y, z, rot) {
    const boxes = this.boxesOf({ id, x, y, z, rot });
    if (!boxes.length) return { x0: x - 1, x1: x + 1, z0: z - 1, z1: z + 1, top: y + this.heightOf(id) };
    return boxes.reduce((e, q) => ({ x0: Math.min(e.x0, q.x0), x1: Math.max(e.x1, q.x1), z0: Math.min(e.z0, q.z0), z1: Math.max(e.z1, q.z1), top: Math.max(e.top, q.y1) }), { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, top: -Infinity });
  }

  // ---------- kantavuus ----------
  mat(id) { return WOOD[BP[id]?.wood] || WOOD.puu; }
  grounded(id, x, y, z, rot) {
    const E = this.extent(id, x, y, z, rot);
    for (const [qx, qz] of [[E.x0 + 0.1, E.z0 + 0.1], [E.x1 - 0.1, E.z0 + 0.1], [E.x0 + 0.1, E.z1 - 0.1], [E.x1 - 0.1, E.z1 - 0.1], [x, z]]) if (this.T.height(qx, qz) >= y - 0.35) return true;
    return false;
  }
  // liitos: null (ei kosketa), 'v' (tuki suoraan alla) tai 'h' (sivuliitos / riippuva)
  link(child, parent) {
    const C = child, P = parent, g = 0.07;
    const ox = Math.min(C.x1, P.x1) - Math.max(C.x0, P.x0), oz = Math.min(C.z1, P.z1) - Math.max(C.z0, P.z0), oy = Math.min(C.top, P.top) - Math.max(C.y, P.y);
    if (ox < -g || oz < -g || oy < -g) return null;
    if (Math.abs(P.top - C.y) < 0.3 && ox > 0.05 && oz > 0.05) return 'v';
    return 'h';
  }
  ext(b) { const E = this.extent(b.id, b.x, b.y, b.z, b.rot); E.y = b.y; return E; }
  // kaikkien palojen kantavuus: maasta alkava "paras polku" (Dijkstra, suurin arvo)
  computeStab() {
    this.dirty = false; this.stab.clear();
    const nodes = this.list.filter((b) => STRUCTURAL.has(b.id)), E = new Map(nodes.map((b) => [b, this.ext(b)]));
    const open = [];
    for (const b of nodes) if (this.grounded(b.id, b.x, b.y, b.z, b.rot)) { this.stab.set(b, 1); open.push(b); }
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (this.stab.get(open[i]) > this.stab.get(open[bi])) bi = i;
      const p = open.splice(bi, 1)[0], sp = this.stab.get(p), Ep = E.get(p);
      for (const c of nodes) {
        if (c === p || Math.abs(c.x - p.x) > 4.5 || Math.abs(c.z - p.z) > 4.5) continue;
        const l = this.link(E.get(c), Ep); if (!l) continue;
        const s = sp - this.mat(c.id)[l];
        if (s > (this.stab.get(c) ?? 0) + 1e-6) { this.stab.set(c, s); open.push(c); }
      }
    }
  }
  stabOf(b) { if (this.dirty) this.computeStab(); return STRUCTURAL.has(b.id) ? (this.stab.get(b) ?? 0) : 1; }
  // haamun kantavuus nykyisessä rakennelmassa
  stabAt(id, S) {
    if (!STRUCTURAL.has(id)) return 1;
    if (this.grounded(id, S.x, S.y, S.z, S.rot)) return 1;
    if (this.dirty) this.computeStab();
    const C = this.extent(id, S.x, S.y, S.z, S.rot); C.y = S.y;
    let best = 0;
    for (const b of this.near(S.x, S.z, 3)) {
      if (!STRUCTURAL.has(b.id)) continue;
      const l = this.link(C, this.ext(b)); if (!l) continue;
      best = Math.max(best, (this.stab.get(b) ?? 0) - this.mat(id)[l]);
    }
    return best;
  }
  collapseUnstable() {
    this.computeStab();
    const fallen = this.list.filter((b) => STRUCTURAL.has(b.id) && (this.stab.get(b) ?? 0) <= 0.001);
    for (const b of fallen) {
      this.list = this.list.filter((q) => q !== b);
      this.falling.push({ b, t: 0, vy: 0, spin: (Math.random() - 0.5) * 3, tilt: (Math.random() - 0.5) * 2 });
    }
    if (fallen.length) this.dirty = true;
    return fallen;
  }

  // kantavuusvärit palojen materiaaleihin (vasara kädessä ja asetus päällä)
  tintMat(base, col) {
    const k = base.uuid + col;
    if (!this.tints.has(k)) { const m = base.clone(); m.emissive = new THREE.Color(col); m.emissiveIntensity = 0.2; m.color = base.color.clone().lerp(new THREE.Color(col), 0.12); this.tints.set(k, m); }
    return this.tints.get(k);
  }
  applyTint(on) {
    on = on && this.showStab;
    this.tinted = on;
    for (const b of this.list) {
      const col = on && STRUCTURAL.has(b.id) ? stabColor(this.stabOf(b)) : null;
      if (b.tint === col) continue;
      b.tint = col;
      b.obj.traverse((m) => { if (m.isMesh && m.userData.base) m.material = col == null ? m.userData.base : this.tintMat(m.userData.base, col); });
    }
  }

  // ---------- animaatiot: asetus (pieni ponnahdus) ja romahdus (putoaa, kiertyy ja katoaa pölypilveen) ----------
  tick(dt) {
    this.t += dt;
    for (const a of this.anims) { a.t += dt; const u = Math.min(1, a.t / 0.2), k = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); a.b.obj.scale.setScalar(0.86 + 0.14 * k); }
    this.anims = this.anims.filter((a) => a.t < 0.2 || (a.b.obj.scale.setScalar(1), false));
    for (const f of this.falling) {
      f.t += dt; f.vy -= 14 * dt;
      const o = f.b.obj; o.position.y += f.vy * dt; o.rotation.y += f.spin * dt; o.rotation.z += f.tilt * dt;
      if (f.t > 0.9) { this.scene.remove(o); this.g.particles.emit(o.position.x, o.position.y + 0.6, o.position.z, 16, 0x9c8a6c, { speed: 3, up: 1.5, life: 1.2 }); }
    }
    if (this.falling.some((f) => f.t > 0.9)) this.g.sfx.chop();
    this.falling = this.falling.filter((f) => f.t <= 0.9);
  }

  // ---------- joka ruutu: haamu, HUD ja toiminnot (vasara valittuna ja pala valittuna) ----------
  update(dt, inp, active) {
    this.tick(dt);
    const hammer = active || this.g.ui.selectedItem?.() === 'vasara';
    this.applyTint(hammer && !this.g.invOpen);
    const id = this.g.buildSel;
    if (!active || !id) { this.hideGhost(); this.showHud(null); return false; }
    this.g.ui.prompt('');
    const A = this.aim();
    if (!A) { this.hideGhost(); this.showHud({ id, msg: 'Liian kaukana: tähtää lähemmäs', bad: true }); if (inp.consume('KeyX')) this.removeAimed(); return true; }
    const S = this.snap(id, A);
    if (this.ghostId !== id) {
      this.hideGhost(); this.ghost = this.build(id); this.ghostId = id; this.scene.add(this.ghost);
      this.ghost.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.renderOrder = 5; } });
      this.ghost.position.set(S.x, S.y, S.z);
    }
    const affordable = this.canAfford(id), occ = this.occupied(id, S), st = this.stabAt(id, S);
    const water = id !== 'nuotio' ? false : this.T.height(S.x, S.z) < 0.3;
    const ok = affordable && !occ && st > 0.001 && !water;
    // haamu: kantavuuden väri, hento syke; liukuu napsautuskohtaan
    this.ghostMat.color.setHex(stabColor(st)); this.ghostMat.opacity = 0.42 + 0.1 * Math.sin(this.t * 5);
    this.ghost.traverse((m) => { if (m.isMesh) m.material = ok ? this.ghostMat : this.badMat; });
    const gp = this.ghost.position, far = Math.hypot(gp.x - S.x, gp.y - S.y, gp.z - S.z) > 3, k = far ? 1 : Math.min(1, dt * 28);
    gp.x += (S.x - gp.x) * k; gp.y += (S.y - gp.y) * k; gp.z += (S.z - gp.z) * k;
    const ry = S.rot * Math.PI / 180; let dr = ry - this.ghost.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    this.ghost.rotation.y += dr * Math.min(1, dt * 22); this.ghost.visible = true;
    const pc = PIECES.find((p) => p.id === id);
    const reason = !affordable ? 'Aineet eivät riitä' : occ ? `Paikalla on jo ${this.name(occ.id).toLowerCase()}` : water ? 'Ei veteen' : st <= 0.001 ? 'Ei tukea: rakenna maasta tai kantavan palan viereen' : null;
    this.showHud({ id, S, st, reason, aimed: A.b && !A.b.fire ? A.b : null });
    if (inp.consume('Attack')) {
      if (!ok) { this.g.ui.toast(reason, 'bad'); this.g.sfx.uiSound?.('naps', 0.4); }
      else {
        for (const [k2, n2] of Object.entries(pc.cost)) this.g.inv.remove(k2, n2);
        if (id === 'nuotio') { this.g.campfires.add(S.x, S.z); this.g.respawn = { x: S.x, z: S.z }; this.g.sfx.fire(); }
        else { this.add(id, S.x, S.y, S.z, S.rot); this.g.sfx.chop(); }
        this.g.particles.emit(S.x, S.y + 0.3, S.z, 14, 0xc9a26b, { speed: 2.2, up: 1.6 });
        this.g.ui.inv(this.g.inv); this.g.save();
      }
    }
    if (inp.consume('KeyX')) this.removeAimed();
    return true;
  }

  // rakennus-HUD: valittu pala, kierto, napsautus, kantavuus, hinta ja ohjeet
  showHud(o) {
    const el = this.hud; if (!el) return;
    if (!o) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); this.hudKey = ''; return; }
    const pc = PIECES.find((p) => p.id === o.id), inv = this.g.inv;
    const free = !this.snapEnabled || this.g.input?.down('ControlLeft');
    const pct = o.st != null ? Math.round(o.st * 100) : null;
    const cost = Object.entries(pc.cost).map(([k, n]) => { const h = inv.count(k); return `<span class="${h >= n ? 'ok' : 'no'}">${n} ${ITEMS[k]?.name || k} <i>(${h})</i></span>`; }).join(' ');
    const status = o.reason || o.msg;
    const key = [o.id, o.S?.rot ?? this.rot, free, pct, status, cost, o.aimed?.id].join('|');
    if (key === this.hudKey) return;
    this.hudKey = key; el.classList.remove('hidden');
    const col = pct == null ? '#aaa' : '#' + stabColor(o.st).toString(16).padStart(6, '0');
    el.innerHTML = `<div class="bh-top"><b>${pc.name}</b><span>${Math.round(o.S?.rot ?? this.rot)}°</span><span>${free ? 'Vapaa' : 'Ruudukko'}</span></div>
      ${pct != null && STRUCTURAL.has(o.id) ? `<div class="bh-stab"><span>Kantavuus</span><div class="bar"><i style="width:${Math.max(0, pct)}%;background:${col}"></i></div><b style="color:${col}">${Math.max(0, pct)} %</b></div>` : ''}
      <div class="bh-cost">${cost}</div>
      ${status ? `<div class="bh-bad">${status}</div>` : ''}
      <div class="bh-keys"><span><b>Vasen</b> aseta</span><span><b>Rulla</b> kierrä</span><span><b>Shift+rulla</b> vaihda</span><span><b>Ctrl</b> vapaa</span><span><b>X</b> pura${o.aimed ? ' ' + this.name(o.aimed.id).toLowerCase() : ''}</span><span><b>Oikea</b> valikko</span></div>`;
  }

  removeAimed() {
    const A = this.aim();
    if (!A || !A.b) { this.g.ui.toast('Tähtää purettavaan palaan.', 'bad'); return; }
    const b = A.b;
    if (b.items?.some(Boolean)) { this.g.ui.toast('Tyhjennä kirstu ennen purkamista.', 'bad'); return; }
    if (b.fire) {
      this.scene.remove(b.group);
      this.g.campfires.list = this.g.campfires.list.filter((f) => f !== b.fire);
      if (this.g.respawn && Math.hypot(this.g.respawn.x - b.x, this.g.respawn.z - b.z) < 0.1) this.g.respawn = { x: this.g.spawnPoint.x, z: this.g.spawnPoint.z };
      const pcFire = PIECES.find((p) => p.id === 'nuotio');
      for (const [k, n] of Object.entries(pcFire?.cost || {})) this.g.gain(k, n);
      this.g.ui.inv(this.g.inv); this.g.ui.toast('Nuotio purettu. Aineet palautettiin.', 'good'); this.g.sfx.chop(); this.g.save();
      return;
    }
    this.list = this.list.filter((q) => q !== b); this.dirty = true;
    this.falling.push({ b, t: 0.5, vy: -1, spin: 0, tilt: 0.6 });   // purettu pala kaatuu lyhyesti ja hajoaa
    const pc = PIECES.find((p) => p.id === b.id);
    for (const [k, n] of Object.entries(pc?.cost || {})) this.g.gain(k, n);
    const collapsed = this.collapseUnstable();
    for (const fallen of collapsed) for (const [k, n] of Object.entries(PIECES.find((p) => p.id === fallen.id)?.cost || {})) this.g.gain(k, n);
    this.g.ui.inv(this.g.inv);
    this.g.ui.toast(`${pc?.name || 'Rakennuspala'} purettu.${collapsed.length ? ` ${collapsed.length} tuen menettänyttä palaa romahti.` : ''} Aineet palautettiin.`, collapsed.length ? 'bad' : 'good');
    this.g.sfx.chop(); this.g.save();
  }
  hideGhost() { if (this.ghost) this.ghost.visible = false; }
  name(id) { return PIECES.find((p) => p.id === id)?.name || id; }

  // E: ovi auki/kiinni, makuulava herätyspaikaksi, höyläpenkki (jalopuun veisto) ja kirstu (säilytys)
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
    else if (b.id === 'tyopenkki') this.carve();
    else if (b.id === 'arkku') this.g.openChest(b);
  }
  // Höyläpenkki: koivun puusta (3 puuta, tuohi kertoo puun koivuksi) veistetään 1 jalopuu
  carve() {
    const inv = this.g.inv, P = 3;
    if (inv.count('puu') < P || inv.count('tuohi') < 1) {
      this.g.ui.toast(`Jalopuun veistoon tarvitaan ${P} puuta ja 1 tuohi koivusta (sinulla ${inv.count('puu')} ja ${inv.count('tuohi')}).`, 'bad'); return;
    }
    inv.remove('puu', P); inv.remove('tuohi', 1); this.g.gain('jalopuu', 1); this.g.ui.inv(inv);
    this.g.sfx.chop(); this.g.save();
  }
  label(b) { return b.id === 'ovi' ? (b.open ? 'Sulje ovi' : 'Avaa ovi') : b.id === 'vuode' ? 'Aseta herätyspaikka' : b.id === 'arkku' ? 'Avaa kirstu' : 'Veistä jalopuuta (3 puuta + tuohi)'; }
}

// säde vs. akselinsuuntainen laatikko: { t, n } tai null
const vol = (L) => L.reduce((v, q) => v + (q.x1 - q.x0) * (q.y1 - q.y0) * (q.z1 - q.z0), 0);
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
