// HUD: elinvoima- ja kestävyyspalkit sekä pikavalikko (hotbar).
// Tyyli: "realistinen pikselitaide". Kaikki piirretään pikseli kerrallaan proseduraalisesti
// (korkeuskenttä -> normaali -> valaistus, puun syyt ja metallin kiilto kohinasta) näytön CSS-resoluutiolla,
// joten pinnat ovat yksityiskohtaisia mutta pikselit pysyvät terävinä (image-rendering: pixelated).
// Mitat annetaan suunnitteluyksiköissä; K = pikseliä / yksikkö (työpöytä 2, kosketus 1,5–2, iso näyttö 3).
//
// Aiheet muinaissuomalaisesta esineistöstä (ei viikinkiaiheita):
//  - pyöreä pronssisolki, reunassa nastarivi; keskellä emaliupotus: tursaansydän ⌘ (elinvoima) ja
//    salama (kestävyys)
//  - pronssikierukkanauha: rautakautisten pukujen (Eura, Masku) reunoihin ommellut pronssispiraalit
//  - tervattu mäntykehys ja päätypalassa lautanauhan vinoneliökuvio
// Pikavalikko on kevyt: läpikuultavat ruudut, ohut puureuna, narusidokset kulmissa ja naru ruutujen välissä.

import { itemIcon } from './itemicons.js';
import { ITEMS, HOTBAR_N } from './inventory.js';
export { HOTBAR_N };

// ---------- apufunktiot ----------
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3, y * f); n += a; f *= 2.03; a *= 0.5; } return s / n; };
// jaksollinen kohina (x-suunnassa jakso per hilaruutua), nesteen saumattomasti vierivään pintaan
function pnoise(x, y, per) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, w = (q) => ((q % per) + per) % per;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(w(xi), yi), b = hash(w(xi + 1), yi), c = hash(w(xi), yi + 1), d = hash(w(xi + 1), yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const pfbm = (x, y, per, o = 3) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * pnoise(x * f, y * f + i * 7.1, per * f); n += a; f *= 2; a *= 0.5; } return s / n; };
const L = (() => { const v = [-0.42, -0.62, 0.66], l = Math.hypot(...v); return v.map((c) => c / l); })();
const H = (() => { const v = [L[0], L[1], L[2] + 1], l = Math.hypot(...v); return v.map((c) => c / l); })();
// valaistus: perussävy, normaali, kiilto (spec), kiillon terävyys, ympäristövalo
function shade(base, nx, ny, nz, spec = 0.2, shin = 20, amb = 0.38) {
  const d = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
  const s = Math.pow(Math.max(0, nx * H[0] + ny * H[1] + nz * H[2]), shin) * spec * 255;
  const k = amb + (1 - amb) * d * 1.15;
  return [base[0] * k + s, base[1] * k + s * 0.92, base[2] * k + s * 0.78];
}
// normaali korkeuskentästä h(u, v) (yksiköissä); e = näytteenottoväli yksiköissä
function normalOf(h, u, v, e, amp = 1) {
  const dx = (h(u + e, v) - h(u - e, v)) / (2 * e) * amp, dy = (h(u, v + e) - h(u, v - e)) / (2 * e) * amp;
  const l = Math.hypot(dx, dy, 1);
  return [-dx / l, -dy / l, 1 / l];
}
const sdSeg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(px - ax - dx * t, py - ay - dy * t); };
function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function sdPoly(x, y, P) { let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) d = Math.min(d, sdSeg(x, y, P[j][0], P[j][1], P[i][0], P[i][1])); return inPoly(x, y, P) ? -d : d; }

// pikselitaiteen viimeistely: 4×4 Bayer-rasteroitu värien porrastus ja kovat reunat
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((b) => (b + 0.5) / 16);
const QSTEP = 22;   // värisävyn porras (0–255)
function pixelize(d, w, x0, y0, x1, y1, alpha) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * w + x) * 4, b = BAYER[(y & 3) * 4 + (x & 3)];
    if (alpha) { if (d[i + 3] < 128) { d[i + 3] = 0; continue; } d[i + 3] = 255; }
    for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, Math.floor(d[i + j] / QSTEP + b) * QSTEP);
  }
}

class Canvas {
  constructor() { this.c = document.createElement('canvas'); this.g = this.c.getContext('2d'); }
  size(w, h) { this.c.width = this.w = w; this.c.height = this.h = h; this.img = this.g.createImageData(w, h); this.d = this.img.data; }
  // piirtää yksikkösuorakulmion alueen: fn(u, v, e) -> [r, g, b, a(0..1)] tai null; yhdistetään alfalla päälle
  paint(K, u0, v0, u1, v1, fn) {
    if (u0 > u1) [u0, u1] = [u1, u0];
    if (v0 > v1) [v0, v1] = [v1, v0];
    const x0 = Math.max(0, Math.floor(u0 * K)), x1 = Math.min(this.w - 1, Math.ceil(u1 * K)), y0 = Math.max(0, Math.floor(v0 * K)), y1 = Math.min(this.h - 1, Math.ceil(v1 * K));
    const e = 1 / K, d = this.d;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = fn((x + 0.5) / K, (y + 0.5) / K, e);
      if (!c || !(c[3] > 0)) continue;
      const i = (y * this.w + x) * 4, a = clamp(c[3]), ia = d[i + 3] / 255, oa = a + ia * (1 - a);
      for (let j = 0; j < 3; j++) d[i + j] = (clamp(c[j], 0, 255) * a + d[i + j] * ia * (1 - a)) / oa;
      d[i + 3] = oa * 255;
    }
  }
  flush() { this.g.putImageData(this.img, 0, 0); }
}

// ---------- materiaalit ----------
const BRONZE = [168, 112, 52], PATINA = [58, 98, 82];
function bronzeCol(u, v, h) {   // pronssi: kulumaa ja vihreää patinaa painaumissa
  const n = fbm(u * 0.9, v * 0.9, 3);
  let c = mixc(BRONZE, [204, 150, 80], n * 0.55);
  c = mixc(c, PATINA, clamp((0.35 - h) * 0.9) * sstep(0.42, 0.72, fbm(u * 0.6 + 9, v * 0.6, 3)) * 0.75);
  return c;
}
function woodCol(u, v, seed) {   // tervattu mänty: pitkittäiset syyt, vuosilustot ja tummat oksankohdat
  const w = fbm(u * 0.04 + seed, v * 0.25, 3) * 3;
  const g = Math.sin((v * 2.6 + w * 2.2 + fbm(u * 0.15, v * 0.7 + seed, 2) * 1.5) * 3.1);
  const fine = fbm(u * 1.6 + seed, v * 6, 2);
  let c = mixc([46, 28, 15], [110, 70, 38], 0.45 + g * 0.25 + (fine - 0.5) * 0.4);
  if (fine > 0.72) c = mixc(c, [138, 94, 52], 0.45);
  return c;
}

// ---------- muodot ----------
// pyöreä pronssisolki: korkeuskenttä keskipisteen ympärillä
function brooch(cx, cy, R, symH) {
  const rim = R * 0.27, dotR = R - rim - R * 0.12;
  return (u, v) => {
    const dx = u - cx, dy = v - cy, d = Math.hypot(dx, dy);
    if (d > R) return -1;
    let h;
    if (d > R - rim) h = 0.25 + Math.sin(((R - d) / rim) * Math.PI) * 0.9;            // pyöristetty reunarengas
    else if (d > dotR - R * 0.1) {                                                       // nastarivi
      h = 0.2;
      const a = Math.atan2(dy, dx), k = Math.round(a / (Math.PI * 2) * 16) / 16 * Math.PI * 2;
      const qx = cx + Math.cos(k) * dotR, qy = cy + Math.sin(k) * dotR, q = Math.hypot(u - qx, v - qy) / (R * 0.085);
      if (q < 1) h += Math.sqrt(1 - q * q) * 0.55;
    } else {
      h = -0.25 + (fbm(u * 1.4, v * 1.4, 2) - 0.5) * 0.1;                                  // painunut kenttä
      const s = symH(dx, dy);
      if (s > 0) h += s;
    }
    return h;
  };
}
// tursaansydän: neliö, jonka sivut jatkuvat ja kiertyvät silmukoiksi kulmissa (viivan etäisyyskenttä)
function tursasSDF(x, y, a, rr) {
  const e = a + rr;
  let d = Math.min(sdSeg(x, y, -a, -e, -a, e), sdSeg(x, y, a, -e, a, e), sdSeg(x, y, -e, -a, e, -a), sdSeg(x, y, -e, a, e, a));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) d = Math.min(d, Math.abs(Math.hypot(x - sx * e, y - sy * e) - rr));
  return d;
}
// kestävyyden salama: leveä yläosa, porras ja terävä kärki alas vasemmalle
const BOLT = [[0.9, -6.0], [4.3, -6.0], [1.6, -1.5], [4.1, -1.5], [-2.4, 6.2], [-0.7, 0.7], [-3.5, 0.7]];
function boltSDF(x, y) { return sdPoly(x, y, BOLT); }

// ---------- ikonit (16 yksikköä) ----------
function iconPainter(key) {
  const edge = (sd, e) => clamp(0.5 - sd / e);   // reunan pehmennys pikselin verran
  // puulaadut: sama halko sävytettynä (ydinpuu punertava männyn sydänpuu, jalopuu vaalea koivu)
  const WT = { ydinpuu: (x, i) => Math.min(255, x * [1.02, 0.66, 0.46][i]), jalopuu: (x, i) => x + ([238, 216, 176][i] - x) * 0.55 };
  if (WT[key]) { const f = iconPainter('puu'), t = WT[key]; return (u, v, e) => { const c = f(u, v, e); return c && [...c.slice(0, 3).map(t), c[3]]; }; }
  if (key === 'puu') return (u, v, e) => {
    // halko: makaava runko (kaarna) ja vuosirenkainen pää oikealla
    const cy = 8.6, r = 3.6, ex = 11.6, rx = 2.4;
    const ed = Math.hypot((u - ex) / rx, (v - cy) / r);
    if (ed < 1 + e / rx) {
      const ring = Math.sin(ed * 17 + fbm(u * 2, v * 2, 2) * 2), base = ed > 0.84 ? [70, 44, 24] : mixc([176, 128, 74], [218, 174, 110], 0.5 + ring * 0.35);
      const crack = Math.abs(Math.atan2(v - cy, u - ex) - 0.7) < 0.06 && ed > 0.2 && ed < 0.84 ? 0.55 : 1;
      const c = shade(base.map((x) => x * crack), 0.62, -0.25, 0.74, 0.05, 8);
      return [...c, edge((ed - 1) * rx, e)];
    }
    if (u > 1.4 && u < ex && Math.abs(v - cy) < r + e) {
      const t = clamp((v - cy) / r, -1, 1), nz = Math.sqrt(1 - t * t);
      const fur = fbm(u * 0.5, v * 3.2, 3), base = mixc([52, 32, 18], [124, 84, 48], fur);
      const c = shade(fur < 0.4 ? base.map((x) => x * 0.6) : base, 0, t, nz, 0.08, 10);
      return [...c, edge(Math.abs(v - cy) - r, e)];
    }
    if (u <= 1.4 && Math.hypot((u - 1.4) / 1.3, (v - cy) / r) < 1) return [...shade([60, 38, 20], -0.6, 0, 0.8, 0.05), 1];
    return null;
  };
  if (key === 'kivi') return (u, v, e) => {
    const dx = (u - 8) / 6.2, dy = (v - 8.8) / 4.6, ang = Math.atan2(dy, dx);
    const R = 1 + (fbm(Math.cos(ang) * 1.3 + 4, Math.sin(ang) * 1.3, 2) - 0.5) * 0.35, d = Math.hypot(dx, dy) / R;
    if (d > 1 + e / 4) return null;
    const hgt = (uu, vv) => { const a = Math.hypot((uu - 8) / 6.2, (vv - 8.8) / 4.6) / R; return Math.sqrt(Math.max(0, 1 - a * a)) * 3 + Math.floor(fbm(uu * 0.35, vv * 0.35, 1) * 4) * 0.35; };
    const n = normalOf(hgt, u, v, 0.4, 1.2);
    let base = mixc([96, 94, 90], [156, 150, 140], fbm(u * 1.2, v * 1.2, 3));
    if (fbm(u * 0.8 + 7, v * 0.8, 3) > 0.64) base = mixc(base, [168, 172, 120], 0.5);   // jäkälä
    const c = shade(base, n[0], n[1], n[2], 0.12, 14);
    return [...c, edge((d - 1) * 4.6, e)];
  };
  if (key === 'vadelma') return (u, v, e) => {
    const dr = [[8, 6.6], [6, 7.8], [10, 7.8], [5, 10], [7.2, 9.6], [9.4, 9.8], [11.2, 10.2], [6.2, 12.4], [8.4, 12.2], [10.4, 12.4], [8, 14.2]];
    let best = null, bz = -1;
    for (const [bx, by] of dr) {
      const br = 2.1, dx = (u - bx) / br, dy = (v - by) / br, d2 = dx * dx + dy * dy, dd = Math.sqrt(d2);
      if (dd >= 1 + e / br) continue;
      const nz = Math.sqrt(Math.max(0, 1 - d2));
      if (nz + by * 0.05 < bz) continue;
      bz = nz + by * 0.05;
      const c = shade(mixc([150, 20, 44], [226, 84, 96], clamp(0.5 - dy * 0.25 + (fbm(u * 1.6, v * 1.6, 2) - 0.5) * 0.4)), dx, dy, nz, 0.3, 26);
      best = [...c, edge((dd - 1) * br, e)];
    }
    if (best) return best;
    for (const [lx, ly, ang] of [[11.5, 3.6, -0.5], [5.6, 3.4, 0.7]]) {
      const ca = Math.cos(ang), sa = Math.sin(ang), x = (u - lx) * ca - (v - ly) * sa, y = (u - lx) * sa + (v - ly) * ca;
      const d = Math.hypot(x / 2.8, y / 1.3);
      if (d < 1 + e) { let c = shade(mixc([40, 96, 36], [100, 160, 62], 0.5 - y * 0.25), 0, -0.3, 0.95, 0.15); if (Math.abs(y) < 0.14) c = c.map((q) => q * 0.7); return [...c, edge((d - 1) * 1.3, e)]; }
    }
    return null;
  };
  if (key === 'mustikka') return (u, v, e) => {
    const berries = [[8.6, 6.6, 2.7], [5.4, 10.2, 3.1], [10.7, 10.8, 3.0]];
    let best = null;
    for (const [bx, by, br] of berries) {
      const dx = (u - bx) / br, dy = (v - by) / br, d2 = dx * dx + dy * dy, dd = Math.sqrt(d2);
      if (dd >= 1 + e / br) continue;
      const nz = Math.sqrt(Math.max(0, 1 - d2)), bloom = fbm(u * 1.4, v * 1.4, 2);
      const base = mixc([30, 40, 96], [96, 112, 166], clamp(bloom * 0.8 - 0.15));   // huurrekerros
      let c = shade(base, dx, dy, nz, 0.35, 28);
      const cr = Math.hypot(u - bx - br * 0.25, v - by - br * 0.3);
      if (cr < br * 0.28 && cr > br * 0.12) c = c.map((x) => x * 0.45);           // kukkapohjan rengas
      best = [...c, edge((dd - 1) * br, e)];
    }
    if (best) return best;
    for (const [lx, ly, ang] of [[11.5, 3.4, -0.5], [6.4, 3.2, 0.7]]) {           // lehdet
      const ca = Math.cos(ang), sa = Math.sin(ang), x = (u - lx) * ca - (v - ly) * sa, y = (u - lx) * sa + (v - ly) * ca;
      const d = Math.hypot(x / 2.6, y / 1.2);
      if (d < 1 + e) { let c = shade(mixc([40, 90, 36], [96, 156, 64], 0.5 - y * 0.25), 0, -0.3, 0.95, 0.15); if (Math.abs(y) < 0.14) c = c.map((q) => q * 0.7); return [...c, edge((d - 1) * 1.2, e)]; }
    }
    return null;
  };
  if (key === 'lakka') return (u, v, e) => {
    const dr = [[8, 7.2], [6, 7.8], [10, 7.8], [5.2, 10], [7.4, 9.8], [9.6, 9.8], [11.4, 10.2], [6.2, 12.2], [8.4, 12.1], [10.4, 12.2], [8, 14]];
    let best = null, bz = -1;
    for (const [bx, by] of dr) {
      const br = 1.75, dx = (u - bx) / br, dy = (v - by) / br, d2 = dx * dx + dy * dy, dd = Math.sqrt(d2);
      if (dd >= 1 + e / br) continue;
      const nz = Math.sqrt(Math.max(0, 1 - d2));
      if (nz + by * 0.05 < bz) continue;
      bz = nz + by * 0.05;
      const base = mixc([196, 90, 18], [246, 168, 52], nz * 0.6 + 0.2);
      const c = shade(base, dx, dy, nz, 0.5, 40, 0.5);
      best = [...c, edge((dd - 1) * br, e)];
    }
    if (best) return best;
    for (let i = 0; i < 5; i++) {   // verholehdet
      const a = i / 5 * Math.PI * 2 - 1.57, x = u - 8 - Math.cos(a) * 2.6, y = v - 5.8 - Math.sin(a) * 1.4;
      const d = Math.hypot(x / 2.0, y / 0.9);
      if (d < 1 + e) return [...shade([70, 120, 46], 0, -0.4, 0.9, 0.1), edge((d - 1) * 0.9, e)];
    }
    return null;
  };

  // työkalut: varsi vinottain vasemmalta alhaalta oikealle ylös, valo vasemmalta ylhäältä
  const handle = (T) => {
    const g = fbm(T.a * 0.5 + 3, T.q * 2.5, 2), base = mixc([118, 78, 42], [190, 142, 86], 0.35 + g * 0.5);
    return shade(base, T.nx * T.q, T.ny * T.q, Math.sqrt(1 - T.q * T.q), 0.12, 12, 0.42);
  };
  const lash = (T, k) => { const st = 0.6 + 0.4 * Math.abs(Math.sin(T.a * 5.5 + T.q * 1.6 + k)); return shade([206, 176, 122].map((x) => x * st), T.nx * T.q, T.ny * T.q, Math.sqrt(1 - T.q * T.q), 0.1, 10, 0.45); };
  const stoneAt = (u, v, n) => { let c = mixc([92, 90, 86], [158, 152, 142], fbm(u * 1.3, v * 1.3, 3)); return shade(c, n[0], n[1], n[2], 0.25, 18); };
  const local = (u, v, cx, cy, dx, dy) => { const l = Math.hypot(dx, dy), tx = dx / l, ty = dy / l; return [(u - cx) * tx + (v - cy) * ty, (u - cx) * ty - (v - cy) * tx]; };
  if (key === 'kivikirves') return (u, v, e) => {
    const A = [3.2, 14.4], B = [11.2, 3.2], dx = B[0] - A[0], dy = B[1] - A[1];
    const [a, b] = local(u, v, 10.4, 4.3, dx, dy);   // a varren suuntaan, b terän suuntaan (vasemmalle ylös)
    if (Math.abs(a) < 1.3 && Math.abs(b) < 1.25) { const T = tube(u, v, ...A, ...B, 0.95, 0.95); if (T.d < 0.35) return [...lash({ ...T, q: clamp(b / 1.25, -1, 1) }, 0), 1]; }
    const HEAD = [[-1.3, -1.4], [1.3, -1.4], [1.9, 2.6], [3.5, 6.0], [-3.5, 6.0], [-1.9, 2.6]];
    const sd = sdPolyLocal(a, b, HEAD);
    if (sd < e) {
      const facet = Math.floor(fbm(a * 0.6 + 5, b * 0.6, 1) * 5);
      const n = [Math.sin(facet * 2.1) * 0.35 - 0.2, Math.cos(facet * 1.7) * 0.35 - 0.25, 0.85];
      let c = stoneAt(u, v, n);
      if (b > 5.1) c = mixc(c, [214, 210, 200], 0.55);          // hiottu terä
      return [...c, edge(sd, e)];
    }
    const T = tube(u, v, ...A, ...B, 0.85, 0.8);
    if (T.d < e) return [...handle(T), edge(T.d, e)];
    return null;
  };
  if (key === 'nuija') return (u, v, e) => {
    const H = tube(u, v, 7.0, 9.8, 12.2, 4.2, 1.9, 3.0);
    if (H.d < e) {
      const knot = fbm(u * 0.9 + 2, v * 0.9, 2) > 0.7 ? 0.55 : 1;
      const g = fbm(H.a * 0.45, H.q * 3, 3), base = mixc([96, 60, 32], [158, 110, 62], 0.3 + g * 0.6).map((x) => x * knot);
      const tip = sstep(0.75, 1, H.t), nz = Math.sqrt(1 - H.q * H.q);
      return [...shade(base, H.nx * H.q + tip * 0.3, H.ny * H.q - tip * 0.3, nz, 0.1, 10, 0.42), edge(H.d, e)];
    }
    const T = tube(u, v, 3.0, 14.4, 8.0, 8.6, 0.75, 0.85);
    if (T.d < e) return [...handle(T), edge(T.d, e)];
    return null;
  };
  if (key === 'vasara') return (u, v, e) => {
    const A = [3.4, 14.4], B = [10.6, 5.0], dx = B[0] - A[0], dy = B[1] - A[1];
    const [a, b] = local(u, v, 10.6, 4.8, dx, dy);
    if (Math.abs(a) < 1.2 && Math.abs(b) < 2.3 && Math.abs(b) > 0.9) {
      const sdl = Math.max(Math.abs(a) - 1.2, Math.abs(b) - 2.3);
      if (sdl < 0) return [...lash({ a: b, q: clamp(a / 1.2, -1, 1), nx: dx / Math.hypot(dx, dy), ny: dy / Math.hypot(dx, dy) }, 1), 1];
    }
    const qa = Math.abs(a) - 1.6, qb = Math.abs(b) - 4.6, r = 0.7;
    const sd = Math.hypot(Math.max(qa + r, 0), Math.max(qb + r, 0)) + Math.min(Math.max(qa + r, qb + r), 0) - r;
    if (sd < e) {
      const facet = Math.floor(fbm(a * 0.7 + 1, b * 0.5, 1) * 4);
      const n = [Math.sin(facet * 2.3) * 0.3 - 0.2, Math.cos(facet * 1.3) * 0.3 - 0.25, 0.85];
      return [...stoneAt(u, v, n), edge(sd, e)];
    }
    const T = tube(u, v, ...A, ...B, 0.8, 0.75);
    if (T.d < e) return [...handle(T), edge(T.d, e)];
    return null;
  };
  if (key === 'puunuoli') return (u, v, e) => {
    for (const [ox, oy] of [[-1.3, -1.0], [1.3, 1.0]]) {
      const A = [2.6 + ox, 13.6 + oy], B = [11.2 + ox, 5.0 + oy], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy);
      const [a, b] = local(u, v, A[0], A[1], dx, dy);
      // kivikärki
      const ta = a - l, tw = 1.0 * (1 - ta / 2.6);
      if (ta > -0.2 && ta < 2.6 && Math.abs(b) < tw) { const c = shade([132, 128, 120], 0, b > 0 ? -0.4 : 0.3, 0.9, 0.3, 18); return [...c, edge(Math.abs(b) - tw, e)]; }
      // sulat
      if (a > -0.4 && a < 3.4 && Math.abs(b) < 1.2 * (1 - Math.max(0, a - 1.2) / 2.4) && Math.abs(b) > 0.25) {
        const barb = 0.8 + 0.2 * Math.sin((a + Math.abs(b)) * 9);
        const c = (b > 0 ? [168, 64, 44] : [206, 200, 188]).map((x) => x * barb);
        return [...c, 1];
      }
      const T = tube(u, v, ...A, ...B, 0.42, 0.42);
      if (T.d < e) return [...handle(T), edge(T.d, e)];
    }
    return null;
  };
  // liha (raaka ja paistettu): pyöreähkö pala, rasvareunus ja luun pää
  const meat = (cooked) => (u, v, e) => {
    const bx = 12.2, by = 5.0;
    const db = Math.hypot(u - bx, v - by);
    if (db < 1.7 + e) { const c = shade([226, 216, 196], (u - bx) / 1.7, (v - by) / 1.7, 0.7, 0.2, 14); return [...c, edge(db - 1.7, e)]; }
    const [a, b] = local(u, v, 7.4, 9.4, 1, -0.55);
    const d = Math.hypot(a / 5.6, b / 4.2), w = 1 + (fbm(u * 0.6, v * 0.6, 2) - 0.5) * 0.18;
    if (d > w + e / 4) return null;
    const n = [-(u - 7.4) / 6, -(v - 9.4) / 6, 0.8];
    let c;
    if (d > w * 0.84) c = cooked ? [168, 108, 52] : [238, 214, 196];                    // rasvareuna
    else {
      const mar = fbm(u * 1.4 + 3, v * 1.4, 3);
      c = cooked ? mixc([92, 46, 20], [150, 84, 34], mar) : mixc([150, 28, 34], [206, 70, 72], mar);
      if (!cooked && mar > 0.68) c = mixc(c, [240, 206, 200], 0.6);                       // marmorointi
      if (cooked && fbm(u * 2, v * 2, 2) > 0.66) c = mixc(c, [208, 140, 62], 0.55);       // rapea pinta
    }
    return [...shade(c, n[0], n[1], n[2], 0.22, 16), edge((d - w) * 4.2, e)];
  };
  if (key === 'sieni') return (u, v, e) => {
    // kaksi tattia: ruskea lakki, vaalea jalka
    for (const [cx, cy, R, hgt] of [[6.2, 7.2, 4.2, 6.5], [11.6, 9.6, 2.9, 4.5]]) {
      const dy = (v - cy) / (R * 0.62), dx = (u - cx) / R, d = Math.hypot(dx, Math.min(dy, 0) * 1.0 + Math.max(dy, 0) * 3.2);
      if (d < 1 + e / R && v < cy + R * 0.3) { const c = shade(mixc([110, 64, 30], [168, 106, 54], fbm(u * 0.9, v * 0.9, 2)), dx * 0.8, dy * 0.6, 0.7, 0.25, 16); return [...c, edge((d - 1) * R, e)]; }
      const sx = Math.abs(u - cx) - R * 0.32 * (1 + (v - cy) / hgt * 0.4);
      if (v >= cy + R * 0.1 && v < cy + hgt && sx < e) return [...shade([226, 214, 186], (u - cx) / (R * 0.4), 0, 0.8, 0.15, 10), edge(sx, e)];
    }
    return null;
  };
  if (key === 'tuohi') return (u, v, e) => {
    // kääröllä oleva tuohilevy: valkoinen, mustat huokosviirut, sisäpuoli ruskea
    const x = u - 8, y = v - 8.5, d = Math.max(Math.abs(x) - 5.6, Math.abs(y) - 3.6);
    const roll = Math.hypot(x + 5.2, y) - 3.0;
    if (roll < e && x < -4) return [...shade([176, 120, 74], (x + 5.2) / 3, y / 3, 0.7, 0.2, 10), edge(roll, e)];
    if (d < e) { let c = mixc([214, 208, 196], [244, 240, 230], fbm(u * 0.8, v * 2, 2)); if (Math.abs(Math.sin(v * 1.3 + Math.sin(u * 0.4))) < 0.18 && fbm(u * 1.5, v, 1) > 0.45) c = [36, 30, 26]; return [...shade(c, 0, -y / 6, 0.85, 0.1, 8), edge(d, e)]; }
    return null;
  };
  if (key === 'pihka') return (u, v, e) => {
    // pihkapisara: meripihkan värinen, kirkas kiilto
    const x = u - 8, y = v - 9.4, d = Math.hypot(x / 4.4, y < 0 ? y / 6.2 : y / 4.2) - 1 + Math.max(0, -y - 2) * 0.06 * Math.abs(x);
    if (d > e / 4) return null;
    let c = mixc([150, 72, 12], [236, 164, 46], 0.5 - y * 0.06 + (fbm(u, v, 2) - 0.5) * 0.3);
    if (Math.hypot(x + 1.6, y + 1.8) < 1.1) c = [255, 236, 170];
    return [...c, edge(d * 4, e)];
  };
  if (key === 'soihtu') return (u, v, e) => {
    // varsi vinottain, yläpäässä tuohikääre ja liekki
    const A = [4.0, 15.0], B = [10.4, 6.2];
    const fx = 11.2, fy = 4.2, fd = Math.hypot((u - fx) / 2.6, (v - fy) / 3.6);
    if (fd < 1 + e && v < fy + 2.4) { const t = Math.min(1, fd); return [...mixc([255, 238, 150], [226, 92, 26], t), 1]; }
    const W = tube(u, v, 9.0, 8.0, 10.8, 5.6, 1.15, 1.15);
    if (W.d < e) return [...shade(mixc([200, 190, 170], [236, 230, 218], 0.5 + W.q * 0.3), W.nx * W.q, W.ny * W.q, 0.8, 0.1, 8), edge(W.d, e)];
    const T = tube(u, v, ...A, ...B, 0.75, 0.7);
    if (T.d < e) return [...handle(T), edge(T.d, e)];
    return null;
  };
  if (key === 'raakaliha') return meat(false);
  if (key === 'paisti') return meat(true);
  if (key === 'nahka') return (u, v, e) => {
    const x = u - 8, y = v - 8.4;
    const lobes = [[-5.2, -4.6], [5.2, -4.6], [-5.4, 4.8], [5.4, 4.8]];
    let m = Math.hypot(x / 5.0, y / 5.6) - 1;
    for (const [lx, ly] of lobes) m = Math.min(m, Math.hypot(x - lx, y - ly) / 1.6 - 1);
    m += (fbm(u * 0.9, v * 0.9, 2) - 0.5) * 0.25;
    if (m > e / 3) return null;
    const fur = fbm(u * 2.2, v * 0.8, 3);
    let c = mixc([94, 62, 34], [168, 120, 70], fur);
    if (m > -0.12) c = c.map((q) => q * 0.72);
    return [...shade(c, -x / 8, -y / 8, 0.8, 0.12, 10), edge(m * 3, e)];
  };
  if (key === 'luu') return (u, v, e) => {
    const A = [3.6, 12.4], B = [12.4, 3.6];
    for (const [cx, cy, sx, sy] of [[A[0] - 0.9, A[1] - 0.9, 1, 1], [A[0] + 0.9, A[1] + 0.9, 1, 1], [B[0] - 0.9, B[1] - 0.9, 1, 1], [B[0] + 0.9, B[1] + 0.9, 1, 1]]) {
      const d = Math.hypot(u - cx, v - cy);
      if (d < 1.5 + e) return [...shade([234, 224, 200], (u - cx) / 1.5, (v - cy) / 1.5, 0.7, 0.18, 12), edge(d - 1.5, e)];
    }
    const T = tube(u, v, ...A, ...B, 0.95, 0.95);
    if (T.d < e) return [...shade([226, 214, 188], T.nx * T.q, T.ny * T.q, Math.sqrt(1 - T.q * T.q), 0.16, 12), edge(T.d, e)];
    return null;
  };
  if (key === 'keihas') return (u, v, e) => {
    const A = [1.6, 15.2], B = [12.0, 4.8], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy);
    const [a, b] = local(u, v, A[0], A[1], dx, dy);
    const ta = a - l, tw = 1.5 * (1 - Math.max(0, ta) / 3.4);
    if (ta > -1.0 && ta < 3.4 && Math.abs(b) < tw) { const c = shade([128, 124, 118], 0, b > 0 ? -0.45 : 0.35, 0.9, 0.3, 18); return [...c, edge(Math.abs(b) - tw, e)]; }
    if (ta > -2.2 && ta < -0.9 && Math.abs(b) < 0.8) return [...lash({ a, q: clamp(b / 0.8, -1, 1), nx: dx / l, ny: dy / l }, 1), 1];
    const T = tube(u, v, ...A, ...B, 0.55, 0.5);
    if (T.d < e) return [...handle(T), edge(T.d, e)];
    return null;
  };
  if (key === 'jousi') return (u, v, e) => {
    // kaari (ympyrän osa) ja jänne
    const cx = 15.5, cy = 15.5, R = 13.2, d = Math.hypot(u - cx, v - cy), ang = Math.atan2(v - cy, u - cx);
    const inArc = ang < -1.62 - 0.0 && ang > -3.08;
    const th = 0.85 - 0.35 * Math.abs((ang + 2.35) / 0.73);
    if (inArc && Math.abs(d - R) < th + e) {
      const q = clamp((d - R) / th, -1, 1), g = fbm(ang * 6, q, 2);
      const c = shade(mixc([112, 70, 36], [178, 126, 72], 0.3 + g * 0.5), Math.cos(ang) * q, Math.sin(ang) * q, Math.sqrt(1 - q * q), 0.12, 12, 0.42);
      if (Math.abs(ang + 2.35) < 0.12) return [...mixc(c, [206, 176, 122], 0.7), 1];   // kahva
      return [...c, edge(Math.abs(d - R) - th, e)];
    }
    const S = tube(u, v, cx + R * Math.cos(-1.62), cy + R * Math.sin(-1.62), cx + R * Math.cos(-3.08), cy + R * Math.sin(-3.08), 0.22, 0.22);
    if (S.d < e) return [214, 206, 186, edge(S.d, e)];
    return null;
  };
  return () => null;
}

// paikallinen kapseli/putki: etäisyys d (negatiivinen sisällä), poikkisijainti q (−1..1), osuus t ja suunnan normaali
function tube(u, v, ax, ay, bx, by, r0, r1) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), tx = dx / L, ty = dy / L;
  const a = (u - ax) * tx + (v - ay) * ty, t = clamp(a / L), r = mix(r0, r1, t);
  const px = ax + tx * L * t, py = ay + ty * L * t, b = (u - px) * -ty + (v - py) * tx, d = Math.hypot(u - px, v - py);
  return { d: d - r, q: clamp(b / r, -1, 1), t, a, nx: -ty, ny: tx };
}
const sdPolyLocal = (x, y, P) => sdPoly(x, y, P);

// ---------- asettelu (yksiköissä) ----------
// Kolme samanmittaista ja -paksuista palkkia. Ruokabonus näkyy palkin loppuosana (kultareunainen bonusosa,
// lovi sen alussa): ilman ruokaa palkki on täynnä, syödessä bonusosa ilmestyy ja täyttyy palautumisen myötä.
const FR = 3.2;      // puukehyksen paksuus
const CAP = 9;       // lautanauhapäädyn leveys
const ROWS = {
  hp: { cy: 12, r: 11, x0: 20, x1: 140, y0: 4.5, y1: 19.5 },
  st: { cy: 35, r: 11, x0: 20, x1: 140, y0: 27.5, y1: 42.5 },
  fd: { cy: 58, r: 11, x0: 20, x1: 140, y0: 50.5, y1: 65.5 },
};
const VW = 142, VH = 71;
const BONUS_ICON = 17;   // bonuskuvakkeen halkaisija yksiköissä (kaikki samankokoisia)
const MED_X = 10.5;  // soljen keskipisteen x
const NPER = 48;     // nesteen kohinan jakso yksiköissä
const SLOT = 22, SLOT_STEP = 25, ICON = 18;   // pikavalikon ruutu, ruutujen väli ja ikonin koko

export class PixelHud {
  constructor() {
    this.vitals = document.getElementById('vitals');
    this.hotbar = document.getElementById('hotbar');
    this.nameEl = document.getElementById('hb-name');
    this.v = new Canvas(); this.vitals.appendChild(this.v.c);
    this.hpEl = document.createElement('span'); this.hpEl.className = 'hpnum'; this.vitals.appendChild(this.hpEl);
    this.hb = new Canvas(); this.hotbar.appendChild(this.hb.c);
    this.lag = 1; this.lagT = 0; this.prevHp = 1; this.t = 0; this.acc = 1; this.vKey = ''; this.sel = 0; this.hbKey = '';
    this.scale();
    addEventListener('resize', () => this.scale());
  }

  // K = CSS-pikseliä / yksikkö (koko ruudulla), P = todellisia näytön pikseleitä / yksikkö (tarkkuus).
  // Tarkan näytön (devicePixelRatio > 1) laitteilla piirretään laitteen omalla pikselitiheydellä.
  scale() {
    const touch = document.body.classList.contains('touch');
    const K = touch ? (innerHeight < 430 ? 1.5 : 2) : innerWidth >= 2200 ? 3 : 2;
    const P = Math.min(4, K * Math.min(2, Math.max(1, devicePixelRatio || 1)));
    if (K === this.K && P === this.P) return;
    this.K = K; this.P = P;
    const fit = (cv, w, h, q, css = K) => { cv.size(Math.round(w * q), Math.round(h * q)); cv.c.style.width = w * css + 'px'; cv.c.style.height = h * css + 'px'; };
    // palkit: tarkoituksella pikselitaidetta, yksi taidepikseli = yksi CSS-pikseli myös tarkoilla näytöillä
    // (selain suurentaa ne teräväreunaisina); pikavalikko piirretään laitteen tarkkuudella
    // palkit 20 % pienempinä kuin muu HUD (kosketusnäytöllä 15 %)
    this.PV = K * (touch ? 0.66 : 0.6);   // pienet palkit: tilaa tuleville tilavaikutuksille
    fit(this.v, VW, VH, this.PV, this.PV);
    this.placeNum();
    this.buildBase();
    // nesteen kohinataulukko: NPER yksikköä leveä, jaksollinen, rivit putken korkeudelta
    const PV = this.PV, hgt = ROWS.hp.y1 - ROWS.hp.y0 - 2 * FR, cols = Math.round(NPER * PV), rows = Math.ceil(hgt * PV) + 2;
    this.noise = { cols, rows, a: new Float32Array(cols * rows) };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) this.noise.a[y * cols + x] = pfbm(x / cols * 16, (y / PV) * 0.9, 16, 3) - 0.5;
    this.icons = {};
    const ip = P * ICON / 16;
    for (const k of Object.keys(ITEMS)) {
      const m = itemIcon(k, Math.round(16 * ip)); if (m) { this.icons[k] = { c: m }; continue; }
      const c = new Canvas(); c.size(Math.round(16 * ip), Math.round(16 * ip)); c.paint(ip, 0, 0, 16, 16, iconPainter(k)); c.flush(); this.icons[k] = c;
    }
    fit(this.hb, HOTBAR_N * SLOT_STEP + 1, 27, P);
    this.hbKey = ''; this.vKey = '';
    if (this.lastItems) this.hotbarUpdate(this.lastItems, this.sel);
  }

  // elinvoiman numerot palkin oikeaan päähän (palkin pituus muuttuu)
  placeNum() {
    const R = ROWS.hp, P = this.PV;
    Object.assign(this.hpEl.style, { right: (VW - (R.x1 - CAP - 2.4)) * P + 'px', top: ((R.y0 + R.y1) / 2 + 0.2) * P + 'px', fontSize: Math.max(10, 7.4 * P).toFixed(1) + 'px' });
  }
  // ruokabonuksen kuvakkeen paikka (CSS-px #vitals-laatikon vasemmasta yläkulmasta): sen palkin perään, jota bonus pidentää
  bonusAnchor(key) {
    const R = ROWS[key], P = this.PV;
    return { x: (R.x1 + 1.5) * P, y: R.cy * P, s: BONUS_ICON * P };
  }

  // staattinen pohja: kierukkanauha, puukehykset, lautanauhapäädyt, soljet
  buildBase() {
    const P = this.PV, b = new Canvas();
    b.size(this.v.w, this.v.h);
    // pronssikierukkanauha kestävyyspalkin alla (kierteinen putki)
    const yc = ROWS.fd.y1 + 2.3, rr = 1.4;
    b.paint(P, ROWS.fd.x0 + 2, yc - rr - 1, ROWS.fd.x1 - 1, yc + rr + 1, (u, v, e) => {
      const t = (v - yc) / rr;
      if (Math.abs(t) >= 1 + e / rr) return null;
      const tc = clamp(t, -1, 1), nz = Math.sqrt(1 - tc * tc), ph = ((u * 0.95 + tc * 0.55) % 1.35 + 1.35) % 1.35;
      const groove = 0.42 + 0.58 * sstep(0.12, 0.42, Math.min(ph, 1.35 - ph + 0.3));   // pehmeä kierreura
      const c = shade(bronzeCol(u, v, 0.5).map((x) => x * groove), 0, tc, nz, 0.55, 26);
      return [...c, clamp((1 - Math.abs(t)) * rr / e + 0.5)];
    });
    for (const [key, R] of Object.entries(ROWS)) {
      this.frame(b, R, key === 'hp' ? 3 : key === 'st' ? 11 : 7);
      this.medallion(b, MED_X, R.cy, R.r, key);
    }
    pixelize(b.d, b.w, 0, 0, b.w, b.h, true);
    b.flush();
    this.base = b;
  }

  frame(b, R, seed) {
    const P = this.PV, ix0 = R.x0 + FR, ix1 = R.x1 - CAP, iy0 = R.y0 + FR, iy1 = R.y1 - FR;
    // puukehys: pyöristetty listaprofiili ulkoreunalta sisäreunalle
    const prof = (u, v) => {
      const dOut = Math.min(u - R.x0, R.x1 - u, v - R.y0, R.y1 - v);
      if (dOut < 0) return 0;
      return Math.sin(clamp(dOut / FR) * Math.PI * 0.85) * 1.1;
    };
    b.paint(P, R.x0 - 1, R.y0 - 1, R.x1 + 1, R.y1 + 1, (u, v, e) => {
      const dOut = Math.min(u - R.x0, R.x1 - u, v - R.y0, R.y1 - v);
      if (dOut < -e) return null;
      if (u > ix0 && u < ix1 && v > iy0 && v < iy1) return null;
      if (u >= ix1 && v > R.y0 + 1 && v < R.y1 - 1 && u < R.x1 - 1) {
        // lautanauhapääty: vinoneliöt kankaan säikeinä (punainen, keltainen, tumma), reunoilla varjo
        if (u < ix1 + 0.55) return [28, 16, 9, 1];
        const cu = (ix1 + R.x1 - 1) / 2, cv = (R.y0 + R.y1) / 2, du = u - cu, dv = v - cv;
        const dd = Math.abs(du) + Math.abs(dv) * 0.85, k = Math.floor(dd / 1.55) % 3;
        const base = k === 0 ? [158, 36, 30] : k === 1 ? [212, 158, 56] : [44, 28, 20];
        const weave = 0.8 + 0.2 * ((Math.floor(u * 2.4) + Math.floor(v * 2.4)) & 1);   // sidos
        const thread = weave * (0.88 + 0.12 * Math.sin((u + v) * 9));
        const sh = 0.55 + 0.45 * sstep(0, 1.6, Math.min(v - R.y0 - 1, R.y1 - 1 - v)) * (0.8 + 0.2 * (1 - (v - R.y0) / (R.y1 - R.y0)));
        return [...base.map((x) => x * thread * sh), 1];
      }
      // syyt kulkevat pystypaloissa pystysuoraan; kulmissa jiiriliitos
      const dl = u - R.x0, dt = v - R.y0, db = R.y1 - v, vert = dl < Math.min(dt, db);
      const n = normalOf(prof, u, v, e * 0.75, 0.9);
      let c = shade(vert ? woodCol(v * 1.5 + 40, u, seed + 2) : woodCol(u, v, seed), n[0], n[1], n[2], 0.16, 14, 0.42);
      if (dl < FR && (Math.abs(dl - dt) < e * 0.8 || Math.abs(dl - db) < e * 0.8)) c = c.map((x) => x * 0.5);
      // sisäreunan pronssilista (ohut helmiprofiili)
      const dIn = Math.max(ix0 - u, u - ix1, iy0 - v, v - iy1);
      if (dIn < 0.85 && dIn >= 0) {
        const t = (dIn - 0.42) / 0.42, nz = Math.sqrt(Math.max(0.1, 1 - t * t));
        const tx = u < ix0 + 0.85 ? -t : u > ix1 - 0.85 ? t : 0, ty = v < iy0 + 0.85 ? -t : v > iy1 - 0.85 ? t : 0;
        c = shade(bronzeCol(u, v, 0.6), tx, ty, nz, 0.6, 30);
      }
      if (dOut < 0.6) c = c.map((x) => x * (0.3 + 0.25 * dOut / 0.6));   // tumma ulkoreuna
      return [...c, clamp(dOut / e + 0.5)];
    });
  }

  medallion(b, cx, cy, R, key) {
    const P = this.PV, s = R / 11;
    // pehmeä varjo kehyksen päälle
    b.paint(P, cx - R, cy - R, cx + R + 2, cy + R + 2, (u, v) => {
      const d = Math.hypot(u - cx - 0.5, v - cy - 0.9), a = sstep(R + 1.2, R - 0.6, d);
      return a > BAYER[((Math.floor(v * P) & 3) * 4) + (Math.floor(u * P) & 3)] ? [0, 0, 0, 0.6] : null;   // rasteroitu varjo
    });
    const symH = key === 'hp'
      ? (dx, dy) => { const d = tursasSDF(dx / s, dy / s, 2.0, 1.75) - 0.75; return d < 0 ? 0.32 + clamp(-d * 0.6) * 0.15 : 0; }
      : key === 'st' ? (dx, dy) => { const d = boltSDF(dx / s + 0.3, dy / s) - 0.15; return d < 0 ? 0.3 + clamp(-d) * 0.12 : 0; }
      // nälkä: ruisreikäleipä (rengas, jossa pinnan viillot)
      : (dx, dy) => { const x = dx / s, y = dy / s, d = Math.abs(Math.hypot(x, y) - 3.6) - 2.1; const cut = Math.abs(((Math.atan2(y, x) / Math.PI * 4) % 1 + 1) % 1 - 0.5) < 0.07; return d < 0 && !cut ? 0.3 + clamp(-d * 0.7) * 0.14 : 0; };
    const h = brooch(cx, cy, R, symH);
    const hc = (uu, vv) => Math.max(-0.4, h(uu, vv));
    b.paint(P, cx - R - 1, cy - R - 1, cx + R + 1, cy + R + 1, (u, v, e) => {
      const d = Math.hypot(u - cx, v - cy);
      if (d > R + e) return null;
      const hv = h(u, v), n = normalOf(hc, u, v, e * 0.8, 1.1);
      const sym = d < R * 0.62 && symH(u - cx, v - cy) > 0;
      let c;
      if (sym) {
        // emaliupotus: kiiltävä, syvä väri (elinvoima puolukanpunainen, kestävyys punamulta)
        const base = key === 'hp' ? [176, 26, 32] : key === 'st' ? [196, 92, 38] : [232, 196, 128];
        c = shade(mixc(base, base.map((x) => x * 0.6), fbm(u * 2.2, v * 2.2, 2) * 0.5), n[0] * 0.4, n[1] * 0.4, 1, 0.8, 50, 0.5);
      } else if (hv < -0.1) {
        // painunut kenttä: tumma patina ja vihertävää kuparikarstaa
        const pat = fbm(u * 1.1 + 3, v * 1.1, 3);
        c = shade(mixc([44, 32, 22], [52, 80, 68], sstep(0.5, 0.8, pat) * 0.6), n[0], n[1], n[2], 0.1, 10, 0.55);
      } else c = shade(bronzeCol(u, v, hv), n[0], n[1], n[2], 0.75, 32, 0.35);
      if (d > R - 0.5) c = c.map((x) => x * 0.45);
      return [...c, clamp((R - d) / e + 0.5)];
    });
  }

  // elinvoima ja kestävyys; dt animaatioihin (vahingon viive, kuplat, kiilto, heikon elinvoiman syke)
  // baseHp/baseSt = enimmäisarvo ilman ruokabonusta (bonusosan alku)
  vitalsUpdate(hp, maxHp, st, maxSt, hunger, dt, baseHp = maxHp, baseSt = maxSt) {
    this.t += dt; this.acc += dt;
    // enimmäisarvo liukuu (bonusosa avautuu ja haihtuu pehmeästi, lovi liikkuu)
    this.mHp ??= maxHp; this.mSt ??= maxSt;
    this.mHp += (maxHp - this.mHp) * Math.min(1, dt * 4); if (Math.abs(maxHp - this.mHp) < 0.3) this.mHp = maxHp;
    this.mSt += (maxSt - this.mSt) * Math.min(1, dt * 4); if (Math.abs(maxSt - this.mSt) < 0.3) this.mSt = maxSt;
    const bh = clamp(baseHp / this.mHp), bs = clamp(baseSt / this.mSt);
    const fh = clamp(hp / this.mHp), fs = clamp(st / this.mSt), ff = clamp(hunger / 100);
    if (fh < this.prevHp - 1e-4) this.lagT = 0.55;
    this.prevHp = fh;
    if (this.lag < fh) this.lag = fh;
    if ((this.lagT -= dt) <= 0) this.lag += (fh - this.lag) * Math.min(1, dt * 3.5);
    // piirretään enintään ~30 kertaa sekunnissa (pinnan aaltoilu ja kiilto liikkuvat hitaasti)
    const key = `${Math.ceil(hp)}|${bh.toFixed(3)}|${bs.toFixed(3)}|${fh.toFixed(3)}|${fs.toFixed(3)}|${ff.toFixed(3)}|${this.lag.toFixed(3)}`;
    if (this.acc < 1 / 30 && key === this.vKey) return;
    this.acc = 0; this.vKey = key;
    const p = this.v;
    p.d.set(this.base.d);
    const low = fh < 0.25 && fh > 0 ? 0.5 + 0.5 * Math.sin(this.t * 7) : 0;
    this.fill(ROWS.hp, fh, this.lag, [[60, 6, 12], [120, 16, 24], [176, 30, 38], [226, 84, 80], [255, 200, 190]], low, false);
    this.fill(ROWS.st, fs, fs, [[78, 40, 6], [150, 86, 14], [214, 144, 36], [246, 202, 92], [255, 240, 196]], 0, true);
    const hl = hunger < 25 ? 0.5 + 0.5 * Math.sin(this.t * 5) : 0;   // nälkäisenä palkki sykkii
    this.fill(ROWS.fd, ff, ff, [[40, 20, 8], [98, 52, 20], [154, 92, 40], [204, 140, 72], [240, 204, 150]], hl, false);
    this.bonusZone(ROWS.hp, bh, fh); this.bonusZone(ROWS.st, bs, fs);
    for (const R of [ROWS.hp, ROWS.st, ROWS.fd]) pixelize(p.d, p.w, Math.floor((R.x0 + FR) * this.PV), Math.floor((R.y0 + FR) * this.PV), Math.ceil((R.x1 - CAP) * this.PV), Math.ceil((R.y1 - FR) * this.PV), false);
    p.flush();
    const g = p.g, P = this.PV, R = ROWS.hp;
    // elinvoima numeroina DOM-tekstinä (terävä fontti myös tarkoilla näytöillä)
    const txt = `${Math.ceil(Math.max(0, hp))} / ${maxHp}`;
    if (this.hpEl.textContent !== txt) this.hpEl.textContent = txt;
    if (low) { // tursaansydän hehkuu sykkien
      g.globalCompositeOperation = 'lighter';
      const gr = g.createRadialGradient(MED_X * P, R.cy * P, 0, MED_X * P, R.cy * P, R.r * P);
      gr.addColorStop(0, `rgba(255,60,40,${0.45 * low})`); gr.addColorStop(1, 'rgba(255,60,40,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 22 * P, 24 * P);
      g.globalCompositeOperation = 'source-over';
    }
  }

  // bonusosa putken lopussa (b = bonuksen alku osuutena): lovi alussa, kultainen reunaviiva ylä- ja alalaidassa
  // ja tyhjässä osassa lämmin kultainen hohde, ettei bonusosa näytä tavalliselta vajaalta palkilta
  bonusZone(R, b, f) {
    if (b > 0.995) return;
    const P = this.PV, d = this.v.d, W = this.v.w;
    const x0 = R.x0 + FR, x1 = R.x1 - CAP, y0 = R.y0 + FR, y1 = R.y1 - FR, xb = x0 + (x1 - x0) * b, xf = x0 + (x1 - x0) * f;
    const px0 = Math.floor(xb * P), px1 = Math.ceil(x1 * P), py0 = Math.floor(y0 * P), py1 = Math.ceil(y1 * P), line = Math.max(1, Math.round(P));
    const tw = 0.5 + 0.5 * Math.sin(this.t * 2.2);
    for (let y = py0; y < py1; y++) for (let x = px0; x < px1; x++) {
      const o = (y * W + x) * 4, u = (x + 0.5) / P, edge = y < py0 + line || y >= py1 - line;
      if (x < px0 + line) { d[o] = 255; d[o + 1] = 222; d[o + 2] = 130; continue; }   // kultainen lovi
      if (edge) { const k = 0.85 + 0.15 * tw; d[o] = 250 * k; d[o + 1] = 206 * k; d[o + 2] = 104 * k; continue; }
      if (u > xf) { d[o] = d[o] * 0.45 + 96 * 0.55; d[o + 1] = d[o + 1] * 0.45 + 66 * 0.55; d[o + 2] = d[o + 2] * 0.45 + 24 * 0.55; }   // tyhjä bonusosa: kultainen hohde
    }
  }

  // nestetäyttö lasiputkessa: syvä väri, kirkas pinta ylhäällä, lasin heijastus ja kiiltoviiru,
  // liikkuva kiiltoaalto, meniski, kuplat sekä kehyksen varjo putken reunoilla.
  // Kirjoitetaan suoraan pikseleihin (piirretään joka ruutu, joten ei funktiokutsuja per pikseli).
  fill(R, f, lag, ramp, flash, bubbles) {
    const P = this.PV, d = this.v.d, W = this.v.w;
    const x0 = R.x0 + FR, x1 = R.x1 - CAP, y0 = R.y0 + FR, y1 = R.y1 - FR, w = x1 - x0, hgt = y1 - y0;
    const xe = x0 + w * f, xl = x0 + w * lag, t = this.t, n = ramp.length - 1, top = ramp[n];
    const bub = [];
    if (bubbles && xe - x0 > 2) for (let i = 0; i < 7; i++) bub.push([x0 + 0.6 + ((i * 37.7 + t * (1.2 + i * 0.25)) % (xe - x0 - 1.2)), y1 - 0.4 - ((t * (0.9 + i * 0.17) + i * 1.3) % (hgt - 0.8)), 0.38 + (i % 3) * 0.1]);
    const px0 = Math.floor(x0 * P), px1 = Math.ceil(x1 * P), py0 = Math.floor(y0 * P), py1 = Math.ceil(y1 * P);
    const NA = this.noise.a, NC = this.noise.cols, NR = this.noise.rows;
    const shift = Math.round(t * 1.7 * P), shift2 = Math.round(t * 0.9 * P) + (R === ROWS.st ? 300 : 0);
    for (let y = py0; y < py1; y++) {
      const v = (y + 0.5) / P;
      if (v < y0 || v > y1) continue;
      const ny = Math.min(NR - 1, y - py0);
      const vy = (v - y0) / hgt, cyl = Math.sin(vy * Math.PI);
      const ao = 0.62 + 0.38 * sstep(0, 0.2, vy);                              // kehyksen varjo yläreunassa
      const gl = Math.max(0, 1 - Math.abs(vy - 0.2) / 0.11) * 0.08;   // hento lasin heijastus (ei hehkua)
      const bot = vy > 0.78 ? 1 - (vy - 0.78) * 1.7 : 1;
      for (let x = px0; x < px1; x++) {
        const u = (x + 0.5) / P;
        if (u < x0 || u > x1) continue;
        let r, g, b;
        if (u < xe) {
          const wave = Math.sin(u * 0.55 - t * 2.4) * 0.03 + NA[ny * NC + (((x - shift) % NC) + NC) % NC] * 0.24 + NA[ny * NC + (((x + shift2) % NC) + NC) % NC] * 0.08;
          let k = clamp(0.1 + cyl * 0.42 + (1 - vy) * 0.16 + wave + flash * 0.25, 0, 0.999) * n;
          const i = k | 0; k -= i;
          const A = ramp[i], B = ramp[i + 1];
          r = A[0] + (B[0] - A[0]) * k; g = A[1] + (B[1] - A[1]) * k; b = A[2] + (B[2] - A[2]) * k;
          let m = 0.3 * sstep(xe - 1.1, xe, u);                                 // meniski
          for (let j = 0; j < bub.length; j++) {
            const q = bub[j], bd = Math.hypot(u - q[0], v - q[1]);
            if (bd < q[2]) m = Math.max(m, bd < q[2] * 0.55 ? 0.15 : 0.55);
          }
          r += (top[0] - r) * m; g += (top[1] - g) * m; b += (top[2] - b) * m;
        } else if (u < xl) { r = 214 + 32 * (1 - vy); g = 128 + 78 * (1 - vy); b = 108 + 78 * (1 - vy); }
        else { const q = cyl * 0.6; r = 14 + 22 * q; g = 9 + 15 * q; b = 7 + 11 * q; }
        const end = (0.7 + 0.3 * sstep(x0, x0 + 1.4, u)) * (0.8 + 0.2 * sstep(x1, x1 - 1, u)) * ao * bot;
        r *= end; g *= end; b *= end;
        r += (255 - r) * gl; g += (250 - g) * gl; b += (240 - b) * gl;
        const o = (y * W + x) * 4;
        d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
      }
    }
  }

  // pikavalikko: items = [{ key, count }] tai null. Tarkoituksella yksinkertainen, jotta esineet erottuvat:
  // tasainen läpikuultava pohja, ohut tumma puureuna; valittu ruutu pronssireunainen ja lämpimästi hehkuva.
  hotbarUpdate(items, sel) {
    this.lastItems = items;
    const key = JSON.stringify(items) + sel + this.P;
    if (key === this.hbKey) return;
    if (sel !== this.sel || !this.hbKey) this.showName(items[sel]);
    this.hbKey = key; this.sel = sel;
    const p = this.hb, P = this.P, S = SLOT;
    p.d.fill(0);
    for (let i = 0; i < HOTBAR_N; i++) {
      const x0 = 1.5 + i * SLOT_STEP, y0 = 2.5, x1 = x0 + S, y1 = y0 + S, on = i === sel, B = on ? 1.1 : 0.85;
      p.paint(P, x0 - 0.5, y0 - 0.5, x1 + 0.5, y1 + 0.5, (u, v, e) => {
        const dOut = Math.min(u - x0, x1 - u, v - y0, y1 - v);
        if (dOut < -e) return null;
        const a = clamp(dOut / e + 0.5);
        if (dOut > B) {   // pohja: lähes tasainen, hieman tummempi reunoilta
          const dIn = dOut - B, vig = clamp(1 - dIn / 4);
          if (on) { const glow = clamp(1 - dIn / 3.5); return [mix(46, 150, glow * 0.35), mix(30, 104, glow * 0.35), mix(16, 50, glow * 0.35), 0.48 + vig * 0.1]; }
          return [10, 8, 6, 0.36 + vig * 0.1];
        }
        // reuna: pyöristetty profiili, valo ylhäältä vasemmalta
        const t = clamp((dOut / B) * 2 - 1, -1, 1), side = Math.min(u - x0, x1 - u) < Math.min(v - y0, y1 - v);
        const nx = side ? (u - x0 < x1 - u ? -t : t) : 0, ny = side ? 0 : (v - y0 < y1 - v ? -t : t);
        const nz = Math.sqrt(Math.max(0.05, 1 - t * t));
        const c = on ? shade(bronzeCol(u, v, 0.6), nx, ny, nz, 0.7, 30) : shade([92, 64, 40], nx, ny, nz, 0.08, 10, 0.5);
        return [...c, a * (on ? 1 : 0.85)];
      });
    }
    p.flush();
    const g = p.g;
    g.lineJoin = 'round';
    for (let i = 0; i < HOTBAR_N; i++) {
      const x0 = 1.5 + i * SLOT_STEP, y0 = 2.5, on = i === sel, it = items[i];
      if (it && this.icons[it.key]) {
        g.save();
        g.globalAlpha = it.count > 0 ? 1 : 0.25;
        g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 1.6 * P; g.shadowOffsetY = 0.5 * P;
        const o = (S - ICON) / 2;
        g.drawImage(this.icons[it.key].c, Math.round((x0 + o) * P), Math.round((y0 + o) * P));
        g.restore();
      }
      g.textBaseline = 'top'; g.textAlign = 'left';
      g.font = `600 ${Math.round(4.4 * P)}px Cinzel, Georgia, serif`;
      g.fillStyle = on ? 'rgba(250,214,140,.9)' : 'rgba(226,210,180,.45)';
      g.fillText(String(i + 1), (x0 + 2) * P, (y0 + 1.6) * P);
      if (it && it.count > 0) {
        g.font = `700 ${Math.round(6 * P)}px Cinzel, Georgia, serif`; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.lineWidth = Math.max(2, P * 1.2); g.strokeStyle = 'rgba(16,8,4,.9)';
        g.strokeText(String(it.count), (x0 + S - 1.4) * P, (y0 + S - 1.4) * P);
        g.fillStyle = '#f6e9cf'; g.fillText(String(it.count), (x0 + S - 1.4) * P, (y0 + S - 1.4) * P);
      }
    }
  }

  showName(it) {
    if (!this.nameEl) return;
    this.nameEl.textContent = it ? ITEMS[it.key]?.name || '' : '';
    this.nameEl.classList.remove('fade');
    clearTimeout(this.nameT);
    this.nameT = setTimeout(() => this.nameEl.classList.add('fade'), 1600);
  }

  // kosketus: mikä ruutu napautettiin (null jos ei mikään)
  slotAt(clientX, clientY) {
    const r = this.hb.c.getBoundingClientRect();
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null;
    const i = Math.floor((clientX - r.left) / this.K / SLOT_STEP);
    return i >= 0 && i < HOTBAR_N ? i : null;
  }
}

// apufunktiot inventaarion piirtoon (invui.js)
export { clamp, mix, mixc, sstep, hash, fbm, shade, normalOf, sdSeg, Canvas, pixelize, BAYER, bronzeCol, woodCol, iconPainter };
