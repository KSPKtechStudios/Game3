// Kartan tunnelmaosat pikselitaiteena: pronssinapit, karttalehden kärventyneet reunat, otsikkonauha, selitteen
// maastoruudut ja ruudun alareunasta nousevat kipinät. Kaikki pikselit ovat CSS-pikselin kokoisia tai
// kokonaislukumonikertoja, ja sävyt porrastetaan Bayer-rasterilla kuten repussa ja valikossa.
import { fbm, hash, mixc, sstep, clamp, bronzeCol, pixelize, BAYER } from './hud.js';

const bronze = (u, v, k = 1) => bronzeCol(u, v, 0.6).map((x) => x * k);
const bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

// ---------- napit: pyöreäkulmainen savulaatta pronssireunuksella ja pronssinen merkki ----------
const GLY = {
  in: ['...#...', '...#...', '...#...', '#######', '...#...', '...#...', '...#...'],
  out: ['.......', '.......', '.......', '#######', '.......', '.......', '.......'],
  me: ['..###..', '.#...#.', '#.....#', '#..#..#', '#.....#', '.#...#.', '..###..'],
  list: ['.......', '#######', '.......', '#######', '.......', '#######', '.......'],
};
export function buttonArt(kind, size, PV) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d'), im = g.createImageData(size, size), d = im.data;
  const kp = PV > 2.4 ? 2 : 1, G = GLY[kind], gn = G.length, g0 = Math.floor((size - gn * kp) / 2);
  const at = (x, y) => { const gx = Math.floor((x - g0) / kp), gy = Math.floor((y - g0) / kp); return x >= g0 && y >= g0 && G[gy]?.[gx] === '#'; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    // pyöristetyt kulmat: etäisyys reunasta kulmissa ympyränä
    const cx = Math.min(x, size - 1 - x), cy = Math.min(y, size - 1 - y), r = 3;
    let dd = Math.min(cx, cy);
    if (cx < r && cy < r) dd = r - Math.hypot(r - cx - 0.5, r - cy - 0.5);
    let c = null;
    const u = x / PV, v = y / PV;
    if (dd < 0) c = null;
    else if (dd < 1) c = [5, 3, 2, 1];
    else if (dd < 2) c = [...bronze(u, v, y < size / 2 ? 1.2 : 0.72), 1];
    else if (dd < 3) c = [8, 5, 3, 1];
    else {
      const t = y / size;
      c = [...mixc([52, 36, 22], [18, 12, 8], t).map((q) => q * (0.88 + 0.24 * fbm(u * 0.5, v * 0.8, 2))), 0.96];
      if (at(x, y)) c = [...bronze(u, v, 1.35 - 0.6 * (y - g0) / (gn * kp)), 1];
      else if (at(x - 1, y - 1) || at(x, y - 1)) c = [6, 4, 2, 1];           // varjo alaoikealle
      else if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1)) c = [10, 6, 4, 1];
    }
    if (!c) continue;
    const o = (y * size + x) * 4;
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = c[3] * 255;
  }
  pixelize(d, size, 0, 0, size, size, false);
  g.putImageData(im, 0, 0);
  return cv;
}

// ---------- kärventyneet ja tummuneet karttalehden reunat (yksi taidepikseli = ep CSS-pikseliä) ----------
export function burntEdge(w, h, seed = 3) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = Math.min(x, w - 1 - x), dy = Math.min(y, h - 1 - y), dist = Math.min(dx, dy);
    if (dist > 40) {   // pilkut (vanhan paperin ruostetäplät) harvakseltaan sisäosissa
      const sp = hash(x >> 1, (y >> 1) + seed * 31);
      if (sp > 0.9982) { const o = (y * w + x) * 4; d[o] = 120; d[o + 1] = 74; d[o + 2] = 34; d[o + 3] = 50; }
      continue;
    }
    // reunan rosoisuus: kohina reunan suuntaisesti (kulmissa pisteen mukaan)
    const n = fbm(x * 0.09 + seed, y * 0.09 - seed, 3), n2 = fbm(x * 0.35, y * 0.35 + 9, 2);
    const burn = dist - (n * 6 + n2 * 2.2 - 1.6);
    const b = bay(x, y);
    let c = null;
    if (burn < 0.6) c = [24, 13, 6, 1];                                          // hiiltynyt reuna
    else if (burn < 1.8) c = [74, 36, 14, 0.95];                                // kärvennys
    else if (burn < 5) { const a = 0.55 * (1 - (burn - 1.8) / 3.2); c = [128, 70, 26, Math.round(a * 4 + b - 0.5) / 4]; }
    else { const a = 0.22 * (1 - (burn - 5) / 35) ** 2; c = [118, 74, 32, Math.round(a * 6 + b - 0.5) / 6]; }
    if (!c || c[3] <= 0) continue;
    const o = (y * w + x) * 4;
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = clamp(c[3]) * 255;
  }
  g.putImageData(im, 0, 0);
  return cv;
}

// ---------- otsikkonauha: pergamenttinauha kiertyvine, lovipäisine päineen (pikselit) ----------
export function ribbon(W, H) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  const T = Math.round(H * 0.18), bandTop = 1, bandBot = H - T - 2, tail = Math.round(H * 0.7);
  const put = (x, y, c, a = 1) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = a * 255; };
  const paper = (x, y, k) => { const n = fbm(x * 0.2, y * 0.3, 2); return mixc([226, 206, 160], [244, 230, 194], n).map((q) => q * k); };
  const sag = (x) => Math.round(Math.sin(x / (W - 1) * Math.PI) * 1.5);   // nauha notkahtaa keskeltä
  // takana kiertyvät päät
  for (let side = 0; side < 2; side++) for (let i = 0; i < tail; i++) {
    const x = side ? W - 1 - i : i, y0 = T + 1, y1 = H - 1;
    for (let y = y0; y <= y1; y++) {
      const mid = (y0 + y1) / 2, nd = Math.round(Math.max(0, 4 - Math.abs(y - mid) * 0.9));   // lovi (pääskynpyrstö)
      if (i < nd) continue;
      const edge = i === nd || y === y0 || y === y1 || i === tail - 1;
      put(x, y, edge ? [46, 30, 16] : paper(x, y, 0.72 - 0.12 * (y - y0) / (y1 - y0)));
    }
  }
  // taitteet: tumma kolmio nauhan ja pään välissä
  for (let side = 0; side < 2; side++) for (let k = 0; k < T + 2; k++) for (let j = 0; j <= k; j++) {
    const x = side ? W - tail - 1 + j : tail - j, y = bandBot + 1 + k - j;
    if (y <= H - 1) put(x, y, j === k ? [46, 30, 16] : [92, 62, 34]);
  }
  // varsinainen nauha
  for (let x = tail - 3; x <= W - tail + 2; x++) {
    const s = sag(x), y0 = bandTop + s, y1 = bandBot + s;
    for (let y = y0; y <= y1; y++) {
      const t = (y - y0) / (y1 - y0);
      if (x === tail - 3 || x === W - tail + 2 || y === y0 || y === y1) { put(x, y, [46, 30, 16]); continue; }
      let k = 1.02 - t * 0.2;
      if (y === y0 + 1) k = 1.1; else if (y >= y1 - 1) k = 0.82;
      const c = paper(x, y, k), b = bay(x, y) - 0.5;
      put(x, y, c.map((q) => Math.round((q + b * 10) / 10) * 10));
    }
    // ohut kaksoisviiva nauhan sisällä
    if (x > tail + 1 && x < W - tail - 2) { put(x, y0 + 2 + 0, [150, 112, 66], 0.55); put(x, y1 - 2, [150, 112, 66], 0.55); }
  }
  g.putImageData(im, 0, 0);
  cv.band = { y0: bandTop, y1: bandBot, x0: tail - 3, x1: W - tail + 2 };
  return cv;
}

// ---------- paperirulla: pystysuora pergamenttilieriö, päissä tervattu puukeppi ----------
export function scrollRoll(n, h) {
  const cv = document.createElement('canvas'); cv.width = n; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(n, h), d = im.data;
  const cap = 5;
  for (let y = 0; y < h; y++) for (let x = 0; x < n; x++) {
    const nx = (x + 0.5) / n * 2 - 1;
    const lit = Math.max(0, 1 - ((nx + 0.35) / 1.15) ** 2);   // valo vasemmalta: kirkas juova vasemmalla kolmanneksella
    let c = null;
    const yc = Math.min(y, h - 1 - y);
    if (yc < cap) {   // tervattu puunuppi, kapeampi kuin rulla
      const ins = yc < 2 ? 3 : 2;
      if (x >= ins && x < n - ins) {
        const k = 0.35 + 0.9 * lit;
        c = (x === ins || x === n - ins - 1 || yc === 0) ? [20, 11, 5] : [96 * k, 58 * k, 28 * k];
        if (yc === cap - 1) c = [30, 18, 9];
      }
    } else if (yc === cap) c = x === 0 || x === n - 1 ? [40, 24, 12] : [120 * (0.4 + 0.6 * lit), 92 * (0.4 + 0.6 * lit), 58 * (0.4 + 0.6 * lit)];   // kierteen pää
    else {
      let k = 0.34 + 0.78 * lit + (fbm(x * 0.4, y * 0.08, 2) - 0.5) * 0.1;
      if (((y + x * 3) % 29) < 1 && x > 0 && x < n - 1) k *= 0.72;   // kierteen reuna vinona juovana
      k = Math.round((k + (bay(x, y) - 0.5) * 0.12) * 8) / 8;
      c = x === 0 || x === n - 1 ? [40, 24, 12] : [236 * k, 212 * k, 164 * k];
    }
    if (!c) continue;
    const o = (y * n + x) * 4;
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return cv;
}

// ---------- selitteen maastoruutu ----------
export function swatch(w, h, pal, kind, seed) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  const lerp3 = (t) => { t = Math.max(0, Math.min(2, t * 2)); const i = Math.min(1, t | 0), f = t - i; return [0, 1, 2].map((q) => pal[i][q] + (pal[i + 1][q] - pal[i][q]) * f); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) c = [20, 13, 8];
    else {
      let t = 0.62 - (y / h) * 0.25 + (fbm(x * 0.35 + seed, y * 0.35, 2) - 0.5) * 0.5;
      if (kind === 'forest' && hash(x >> 1, (y >> 1) + seed) < 0.38) t -= (x & 1) || (y & 1) ? 0.3 : 0.08;
      if (kind === 'water') t += Math.sin(x * 0.9 + y * 2.2) > 0.8 ? 0.35 : 0;
      if (kind === 'snow' && hash(x, y + seed) < 0.12) t -= 0.25;
      if (kind === 'swamp' && hash(x, y + seed) < 0.14) t += 0.35;
      c = lerp3(t).map((q) => Math.round((q + (bay(x, y) - 0.5) * 12) / 12) * 12);
      if (x === 1 || y === 1) c = c.map((q) => Math.min(255, q * 1.1));
    }
    const o = (y * w + x) * 4;
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return cv;
}

// ---------- kipinät ja leijuva pöly koko ruudun päällä ----------
export class Embers {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.p = []; this.t = 0; this.last = 0; }
  size(w, h, ep) { this.ep = ep; this.cv.width = Math.ceil(w / ep); this.cv.height = Math.ceil(h / ep); this.p = []; }
  spawn(dust) {
    const W = this.cv.width, H = this.cv.height;
    if (dust) return { dust: 1, x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 2, vy: -0.5 - Math.random(), life: 0, max: 6 + Math.random() * 8, ph: Math.random() * 6 };
    return { x: Math.random() * W, y: H + 2, vx: (Math.random() - 0.5) * 4, vy: -(10 + Math.random() * 18), life: 0, max: 2.5 + Math.random() * 3.5, ph: Math.random() * 6, big: Math.random() < 0.25 };
  }
  step() {
    const now = performance.now() / 1000, dt = Math.min(0.05, this.last ? now - this.last : 0.016);
    this.last = now; this.t += dt;
    const g = this.g, W = this.cv.width, H = this.cv.height;
    const nE = this.p.filter((q) => !q.dust).length, nD = this.p.length - nE;
    if (nE < Math.round(W / 22) && Math.random() < dt * 9) this.p.push(this.spawn(false));
    if (nD < Math.round(W / 30) && Math.random() < dt * 3) this.p.push(this.spawn(true));
    g.clearRect(0, 0, W, H);
    for (const q of this.p) {
      q.life += dt;
      q.x += (q.vx + Math.sin(this.t * 1.7 + q.ph) * (q.dust ? 1.2 : 3)) * dt; q.y += q.vy * dt;
      q.vy *= q.dust ? 1 : 1 - dt * 0.15;
      const k = q.life / q.max;
      if (q.dust) {
        const a = Math.sin(Math.PI * Math.min(1, k)) * 0.22;
        g.fillStyle = `rgba(238,214,170,${a.toFixed(3)})`; g.fillRect(Math.round(q.x), Math.round(q.y), 1, 1);
        continue;
      }
      // väri: valkokeltainen -> oranssi -> tummanpunainen; lepattaa
      const fl = 0.7 + 0.3 * Math.sin(this.t * 23 + q.ph * 5);
      const col = k < 0.3 ? mixc([255, 236, 170], [255, 150, 60], k / 0.3) : mixc([255, 150, 60], [150, 40, 18], Math.min(1, (k - 0.3) / 0.7));
      const a = (1 - sstep(0.55, 1, k)) * fl * sstep(0, 0.08, k);
      const x = Math.round(q.x), y = Math.round(q.y);
      g.fillStyle = `rgba(${col.map(Math.round).join(',')},${(a * 0.22).toFixed(3)})`;   // hehku
      g.fillRect(x - 1, y - 1, 3, 3);
      g.fillStyle = `rgba(${col.map(Math.round).join(',')},${a.toFixed(3)})`;
      g.fillRect(x, y, q.big ? 2 : 1, q.big && k < 0.4 ? 2 : 1);
    }
    this.p = this.p.filter((q) => q.life < q.max && q.y > -4);
  }
}
