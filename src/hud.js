// HUD: elinvoima- ja kestävyyspalkit sekä pikavalikko (hotbar).
// Tyyli: "realistinen pikselitaide". Kaikki piirretään pikseli kerrallaan proseduraalisesti
// (korkeuskenttä -> normaali -> valaistus, puun syyt ja metallin kiilto kohinasta) näytön CSS-resoluutiolla,
// joten pinnat ovat yksityiskohtaisia mutta pikselit pysyvät terävinä (image-rendering: pixelated).
// Mitat annetaan suunnitteluyksiköissä; K = pikseliä / yksikkö (työpöytä 2, kosketus 1,5–2, iso näyttö 3).
//
// Aiheet muinaissuomalaisesta esineistöstä (ei viikinkiaiheita):
//  - pyöreä pronssisolki, reunassa nastarivi; keskellä emaliupotus: tursaansydän ⌘ (elinvoima) ja
//    kalliomaalausten hirvi (kestävyys, Astuvansalmen tyyliin)
//  - pronssikierukkanauha: rautakautisten pukujen (Eura, Masku) reunoihin ommellut pronssispiraalit
//  - tervattu mäntykehys ja päätypalassa lautanauhan vinoneliökuvio
// Pikavalikko on kevyt: läpikuultavat ruudut, ohut puureuna, narusidokset kulmissa ja naru ruutujen välissä.

export const HOTBAR_N = 8;
const ITEM_NAMES = { puu: 'Puu', kivi: 'Kivi', mustikka: 'Mustikka', lakka: 'Lakka' };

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
const ELK = [[-5.0, -0.9], [-3.4, -1.5], [-1.0, -1.6], [0.8, -2.2], [2.0, -2.0], [2.8, -2.4], [3.4, -3.3], [4.3, -3.4], [5.4, -2.7], [6.0, -1.5], [6.0, -0.6],
  [5.3, -0.7], [4.6, -1.4], [3.7, -1.2], [3.0, -0.2], [2.6, 0.8], [-3.8, 0.8], [-4.8, 0.3], [-5.6, -0.4]];
const ELK_LEGS = [[2.2, 0.6, 2.6, 4.6], [1.2, 0.6, 1.0, 4.6], [-3.0, 0.6, -3.2, 4.6], [-3.9, 0.4, -4.5, 4.6], [3.3, -3.0, 3.0, -4.3]];
function elkSDF(x, y) {
  let d = sdPoly(x, y, ELK);
  for (const [ax, ay, bx, by] of ELK_LEGS) d = Math.min(d, sdSeg(x, y, ax, ay, bx, by) - 0.38);
  return d;
}

// ---------- ikonit (16 yksikköä) ----------
function iconPainter(key) {
  const edge = (sd, e) => clamp(0.5 - sd / e);   // reunan pehmennys pikselin verran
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
  return () => null;
}

// ---------- asettelu (yksiköissä) ----------
const VW = 142, VH = 48;
const ROWS = {
  hp: { cy: 12, r: 11, x0: 20, x1: 140, y0: 4.5, y1: 19.5 },
  st: { cy: 35, r: 10, x0: 19, x1: 120, y0: 29.5, y1: 40.5 },
};
const FR = 3.2;      // puukehyksen paksuus
const CAP = 9;       // lautanauhapäädyn leveys
const MED_X = 10.5;  // soljen keskipisteen x

export class PixelHud {
  constructor() {
    this.vitals = document.getElementById('vitals');
    this.hotbar = document.getElementById('hotbar');
    this.nameEl = document.getElementById('hb-name');
    this.v = new Canvas(); this.vitals.appendChild(this.v.c);
    this.hb = new Canvas(); this.hotbar.appendChild(this.hb.c);
    this.lag = 1; this.lagT = 0; this.prevHp = 1; this.t = 0; this.acc = 1; this.vKey = ''; this.sel = 0; this.hbKey = '';
    this.scale();
    addEventListener('resize', () => this.scale());
  }

  scale() {
    const touch = document.body.classList.contains('touch');
    const K = touch ? (innerHeight < 430 ? 1.5 : 2) : innerWidth >= 2200 ? 3 : 2;
    if (K === this.K) return;
    this.K = K;
    this.v.size(Math.round(VW * K), Math.round(VH * K));
    this.v.c.style.width = this.v.w + 'px'; this.v.c.style.height = this.v.h + 'px';
    this.buildBase();
    this.icons = {};
    for (const k of Object.keys(ITEM_NAMES)) {
      const c = new Canvas(); c.size(Math.round(16 * K), Math.round(16 * K)); c.paint(K, 0, 0, 16, 16, iconPainter(k)); c.flush(); this.icons[k] = c;
    }
    this.hb.size(Math.round((HOTBAR_N * 25 + 1) * K), Math.round(27 * K));
    this.hb.c.style.width = this.hb.w + 'px'; this.hb.c.style.height = this.hb.h + 'px';
    this.hbKey = ''; this.vKey = '';
    if (this.lastItems) this.hotbarUpdate(this.lastItems, this.sel);
  }

  // staattinen pohja: kierukkanauha, puukehykset, lautanauhapäädyt, soljet
  buildBase() {
    const K = this.K, b = new Canvas();
    b.size(this.v.w, this.v.h);
    // pronssikierukkanauha kestävyyspalkin alla (kierteinen putki)
    const yc = ROWS.st.y1 + 2.3, rr = 1.4;
    b.paint(K, ROWS.st.x0 + 2, yc - rr - 1, ROWS.st.x1 - 1, yc + rr + 1, (u, v, e) => {
      const t = (v - yc) / rr;
      if (Math.abs(t) >= 1 + e / rr) return null;
      const tc = clamp(t, -1, 1), nz = Math.sqrt(1 - tc * tc), ph = ((u * 0.95 + tc * 0.55) % 1.35 + 1.35) % 1.35;
      const groove = ph < 0.32 ? 0.42 : 1;
      const c = shade(bronzeCol(u, v, 0.5).map((x) => x * groove), 0, tc, nz, 0.55, 26);
      return [...c, clamp((1 - Math.abs(t)) * rr / e + 0.5)];
    });
    for (const [key, R] of Object.entries(ROWS)) {
      this.frame(b, R, key === 'hp' ? 3 : 11);
      this.medallion(b, MED_X, R.cy, R.r, key);
    }
    b.flush();
    this.base = b;
  }

  frame(b, R, seed) {
    const K = this.K, ix0 = R.x0 + FR, ix1 = R.x1 - CAP, iy0 = R.y0 + FR, iy1 = R.y1 - FR;
    // puukehys: pyöristetty listaprofiili ulkoreunalta sisäreunalle
    const prof = (u, v) => {
      const dOut = Math.min(u - R.x0, R.x1 - u, v - R.y0, R.y1 - v);
      if (dOut < 0) return 0;
      return Math.sin(clamp(dOut / FR) * Math.PI * 0.85) * 1.1;
    };
    b.paint(K, R.x0 - 1, R.y0 - 1, R.x1 + 1, R.y1 + 1, (u, v, e) => {
      const dOut = Math.min(u - R.x0, R.x1 - u, v - R.y0, R.y1 - v);
      if (dOut < -e) return null;
      if (u > ix0 && u < ix1 && v > iy0 && v < iy1) return null;
      if (u >= ix1 && v > R.y0 + 1 && v < R.y1 - 1 && u < R.x1 - 1) {
        // lautanauhapääty: vinoneliöt kankaan säikeinä (punainen, keltainen, tumma)
        if (u < ix1 + 0.55) return [28, 16, 9, 1];
        const cu = (ix1 + R.x1 - 1) / 2, cv = (R.y0 + R.y1) / 2, du = u - cu, dv = v - cv;
        const dd = Math.abs(du) + Math.abs(dv) * 0.85, k = Math.floor(dd / 1.55) % 3;
        const base = k === 0 ? [158, 36, 30] : k === 1 ? [212, 158, 56] : [44, 28, 20];
        const thread = 0.74 + 0.26 * Math.sin((u - v) * K * 2.2) * Math.sin((u + v) * 1.6);
        const c = base.map((x) => x * thread * (0.72 + 0.28 * (1 - Math.abs(dv) / (R.y1 - R.y0))));
        return [...c, 1];
      }
      const n = normalOf(prof, u, v, e * 0.75, 0.9);
      let c = shade(woodCol(u, v, seed), n[0], n[1], n[2], 0.14, 12, 0.42);
      // sisäreunan pronssilista (ohut helmiprofiili)
      const dIn = Math.max(ix0 - u, u - ix1, iy0 - v, v - iy1);
      if (dIn < 0.85 && dIn >= 0) {
        const t = (dIn - 0.42) / 0.42, nz = Math.sqrt(Math.max(0.1, 1 - t * t));
        const tx = u < ix0 + 0.85 ? -t : u > ix1 - 0.85 ? t : 0, ty = v < iy0 + 0.85 ? -t : v > iy1 - 0.85 ? t : 0;
        c = shade(bronzeCol(u, v, 0.6), tx, ty, nz, 0.6, 30);
      }
      if (dOut < 0.6) c = c.map((x) => x * 0.35);                  // tumma ulkoreuna
      return [...c, clamp(dOut / e + 0.5)];
    });
  }

  medallion(b, cx, cy, R, key) {
    const K = this.K, s = R / 11;
    const symH = key === 'hp'
      ? (dx, dy) => { const d = tursasSDF(dx / s, dy / s, 2.0, 1.75) - 0.75; return d < 0 ? 0.32 + clamp(-d * 0.6) * 0.15 : 0; }
      : (dx, dy) => { const d = elkSDF(dx / s / 0.98 + 0.2, dy / s / 0.98 + 0.1); return d < 0 ? 0.3 + clamp(-d) * 0.1 : 0; };
    const h = brooch(cx, cy, R, symH);
    const hc = (uu, vv) => Math.max(-0.4, h(uu, vv));
    b.paint(K, cx - R - 1, cy - R - 1, cx + R + 1, cy + R + 1, (u, v, e) => {
      const d = Math.hypot(u - cx, v - cy);
      if (d > R + e) return null;
      const hv = h(u, v), n = normalOf(hc, u, v, e * 0.8, 1.1);
      const sym = d < R * 0.62 && symH(u - cx, v - cy) > 0;
      let c;
      if (sym) {
        // emaliupotus: kiiltävä, syvä väri (elinvoima puolukanpunainen, kestävyys punamulta)
        const base = key === 'hp' ? [176, 26, 32] : [196, 92, 38];
        c = shade(base, n[0] * 0.4, n[1] * 0.4, 1, 0.8, 50, 0.5);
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
  vitalsUpdate(hp, maxHp, st, maxSt, dt) {
    this.t += dt; this.acc += dt;
    const fh = clamp(hp / maxHp), fs = clamp(st / maxSt);
    if (fh < this.prevHp - 1e-4) this.lagT = 0.55;
    this.prevHp = fh;
    if (this.lag < fh) this.lag = fh;
    if ((this.lagT -= dt) <= 0) this.lag += (fh - this.lag) * Math.min(1, dt * 3.5);
    // piirretään enintään ~30 kertaa sekunnissa (pinnan aaltoilu ja kiilto liikkuvat hitaasti)
    const key = `${Math.ceil(hp)}|${fh.toFixed(3)}|${fs.toFixed(3)}|${this.lag.toFixed(3)}`;
    if (this.acc < 1 / 30 && key === this.vKey) return;
    this.acc = 0; this.vKey = key;
    const p = this.v;
    p.d.set(this.base.d);
    const low = fh < 0.25 && fh > 0 ? 0.5 + 0.5 * Math.sin(this.t * 7) : 0;
    this.fill(ROWS.hp, fh, this.lag, [[60, 6, 12], [120, 16, 24], [176, 30, 38], [226, 84, 80], [255, 200, 190]], low, false);
    this.fill(ROWS.st, fs, fs, [[78, 40, 6], [150, 86, 14], [214, 144, 36], [246, 202, 92], [255, 240, 196]], 0, true);
    p.flush();
    // elinvoima numeroina
    const g = p.g, K = this.K, R = ROWS.hp;
    g.font = `700 ${Math.round(6.4 * K)}px Cinzel, "Trajan Pro", Georgia, serif`;
    g.textAlign = 'right'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const txt = `${Math.ceil(Math.max(0, hp))} / ${maxHp}`, tx = (R.x1 - CAP - 2.4) * K, ty = ((R.y0 + R.y1) / 2 + 0.3) * K;
    g.lineWidth = Math.max(2, K * 1.3); g.strokeStyle = 'rgba(20,8,4,.85)';
    g.strokeText(txt, tx, ty);
    g.fillStyle = '#f6e9cf'; g.fillText(txt, tx, ty);
    if (low) { // tursaansydän hehkuu sykkien
      g.globalCompositeOperation = 'lighter';
      const gr = g.createRadialGradient(MED_X * K, R.cy * K, 0, MED_X * K, R.cy * K, R.r * K);
      gr.addColorStop(0, `rgba(255,60,40,${0.45 * low})`); gr.addColorStop(1, 'rgba(255,60,40,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 22 * K, 24 * K);
      g.globalCompositeOperation = 'source-over';
    }
  }

  // nestetäyttö lasiputkessa: syvä väri, kirkas pinta ylhäällä, lasin heijastus, liikkuva kiilto, meniski
  fill(R, f, lag, ramp, flash, bubbles) {
    const K = this.K, x0 = R.x0 + FR, x1 = R.x1 - CAP, y0 = R.y0 + FR, y1 = R.y1 - FR, w = x1 - x0, hgt = y1 - y0;
    const xe = x0 + w * f, xl = x0 + w * lag, t = this.t;
    const ramp5 = (k) => { k = clamp(k, 0, 0.999) * (ramp.length - 1); const i = Math.floor(k); return mixc(ramp[i], ramp[i + 1], k - i); };
    const bub = [];
    if (bubbles && xe - x0 > 2) for (let i = 0; i < 7; i++) bub.push([x0 + 0.6 + ((i * 37.7 + t * (1.2 + i * 0.25)) % (xe - x0 - 1.2)), y1 - 0.4 - ((t * (0.9 + i * 0.17) + i * 1.3) % (hgt - 0.8)), 0.38 + (i % 3) * 0.1]);
    this.v.paint(K, x0, y0, x1, y1, (u, v) => {
      if (u < x0 || u > x1 || v < y0 || v > y1) return null;
      const vy = (v - y0) / hgt, cyl = Math.sin(vy * Math.PI);           // putken pyöreys
      let c;
      if (u < xe) {
        const wave = Math.sin(u * 0.55 - t * 2.4) * 0.04 + (fbm(u * 0.35 - t * 0.6, v * 0.9, 2) - 0.5) * 0.2;
        c = ramp5(0.12 + cyl * 0.5 + (1 - vy) * 0.22 + wave + flash * 0.25);
        const sh = ((u - x0 - t * 22) % 60 + 60) % 60;                     // hidas kiiltoaalto
        if (sh < 4 && vy < 0.7) c = mixc(c, ramp[4], 0.3 * (1 - Math.abs(sh - 2) / 2));
        if (u > xe - 0.8) c = mixc(c, ramp[4], 0.5);                      // meniski
        for (const [bx, by, br] of bub) {                                   // kuplat
          const bd = Math.hypot(u - bx, v - by);
          if (bd < br) c = mixc(c, ramp[4], bd < br * 0.55 ? 0.15 : 0.55);
        }
      } else if (u < xl) c = mixc([214, 128, 108], [246, 206, 186], 1 - vy);
      else c = mixc([14, 9, 7], [36, 24, 18], cyl * 0.6 + (fbm(u * 0.8, v * 0.8, 2) - 0.5) * 0.3);
      // lasin heijastus putken yläosassa ja varjo alaosassa
      if (vy < 0.28) c = mixc(c, [255, 250, 240], (0.28 - vy) / 0.28 * 0.3);
      if (vy > 0.8) c = c.map((x) => x * (1 - (vy - 0.8) * 1.6));
      return [...c, 1];
    });
  }

  // pikavalikko: items = [{ key, count }] tai null
  hotbarUpdate(items, sel) {
    this.lastItems = items;
    const key = JSON.stringify(items) + sel + this.K;
    if (key === this.hbKey) return;
    if (sel !== this.sel || !this.hbKey) this.showName(items[sel]);
    this.hbKey = key; this.sel = sel;
    const p = this.hb, K = this.K;
    p.d.fill(0);
    const S = 22, B = 1.2;   // ruudun koko ja reunan paksuus
    const rope = (ax, ay, bx, by, r) => (u, v, e) => {   // kierretty naru: putki, jossa vinot säikeet
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), tt = clamp(((u - ax) * dx + (v - ay) * dy) / (len * len));
      const px = ax + dx * tt, py = ay + dy * tt, nxv = -dy / len, nyv = dx / len;
      const off = (u - px) * nxv + (v - py) * nyv, d = Math.hypot(u - px, v - py);
      if (d > r + e) return null;
      const q = clamp(off / r, -1, 1), nz = Math.sqrt(1 - q * q), along = tt * len;
      const strand = 0.6 + 0.4 * Math.abs(Math.sin((along * 1.9 + q * 1.4) * Math.PI));
      const c = shade([192, 160, 108].map((x) => x * strand), nxv * q, nyv * q, nz, 0.12, 10, 0.45);
      return [...c, clamp((r - d) / e + 0.5)];
    };
    for (let i = 0; i < HOTBAR_N; i++) {
      const x0 = 1.5 + i * 25, y0 = 2.5, x1 = x0 + S, y1 = y0 + S, on = i === sel;
      // läpikuultava pohja: reunoilta tummempi
      p.paint(K, x0, y0, x1, y1, (u, v) => {
        const dIn = Math.min(u - x0, x1 - u, v - y0, y1 - v);
        if (dIn < 0) return null;
        const vig = clamp(1 - dIn / 6);
        return on ? [56, 36, 18, 0.5 + vig * 0.15] : [12, 9, 6, 0.3 + vig * 0.18];
      });
      // ohut puureuna (valittu: pronssi)
      p.paint(K, x0 - 0.5, y0 - 0.5, x1 + 0.5, y1 + 0.5, (u, v, e) => {
        const dOut = Math.min(u - x0, x1 - u, v - y0, y1 - v);
        if (dOut < -e || dOut > B) return null;
        const t = clamp((dOut / B) * 2 - 1, -1, 1), side = Math.min(u - x0, x1 - u) < Math.min(v - y0, y1 - v);
        const nx = side ? (u - x0 < x1 - u ? -t : t) : 0, ny = side ? 0 : (v - y0 < y1 - v ? -t : t);
        const nz = Math.sqrt(Math.max(0.05, 1 - t * t));
        const c = on ? shade(bronzeCol(u, v, 0.6), nx, ny, nz, 0.7, 30) : shade(woodCol(side ? v * 3 : u, side ? u : v, 5), nx, ny, nz, 0.1, 10, 0.5);
        return [...c, clamp(dOut / e + 0.5) * (on ? 1 : 0.9)];
      });
      // narusidokset kulmissa (ristiin)
      for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        // kolme kierrosta naru kulmaliitoksen yli, poikittain lävistäjään nähden
        for (const k of [0.9, 1.9, 2.9]) p.paint(K, cx - 1, cy - 1, cx + 4 * sx, cy + 4 * sy, rope(cx + (k - 0.9) * sx - 0.3 * sx, cy + (k + 0.9) * sy, cx + (k + 0.9) * sx, cy + (k - 0.9) * sy - 0.3 * sy, 0.42));
      }
      // naru seuraavaan ruutuun
      if (i < HOTBAR_N - 1) p.paint(K, x1, y0 + S / 2 - 1.5, x1 + 3, y0 + S / 2 + 1.5, rope(x1 + 0.6, y0 + S / 2, x1 + 2.4, y0 + S / 2 + 0.25, 0.48));
    }
    p.flush();
    const g = p.g;
    g.lineJoin = 'round';
    for (let i = 0; i < HOTBAR_N; i++) {
      const x0 = 1.5 + i * 25, y0 = 2.5, on = i === sel, it = items[i];
      if (it && this.icons[it.key]) {
        g.globalAlpha = it.count > 0 ? 1 : 0.22;
        g.drawImage(this.icons[it.key].c, Math.round((x0 + 3) * K), Math.round((y0 + 3) * K));
        g.globalAlpha = 1;
      }
      g.textBaseline = 'top'; g.textAlign = 'left';
      g.font = `600 ${Math.round(4.6 * K)}px Cinzel, Georgia, serif`;
      g.fillStyle = on ? 'rgba(250,214,140,.95)' : 'rgba(226,210,180,.55)';
      g.fillText(String(i + 1), (x0 + 3.6) * K, (y0 + 2.2) * K);
      if (it && it.count > 0) {
        g.font = `700 ${Math.round(6 * K)}px Cinzel, Georgia, serif`; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
        g.lineWidth = Math.max(2, K * 1.2); g.strokeStyle = 'rgba(16,8,4,.9)';
        g.strokeText(String(it.count), (x0 + S - 1.4) * K, (y0 + S - 1.4) * K);
        g.fillStyle = '#f6e9cf'; g.fillText(String(it.count), (x0 + S - 1.4) * K, (y0 + S - 1.4) * K);
      }
    }
  }

  showName(it) {
    if (!this.nameEl) return;
    this.nameEl.textContent = it ? ITEM_NAMES[it.key] || '' : '';
    this.nameEl.classList.remove('fade');
    clearTimeout(this.nameT);
    this.nameT = setTimeout(() => this.nameEl.classList.add('fade'), 1600);
  }

  // kosketus: mikä ruutu napautettiin (null jos ei mikään)
  slotAt(clientX, clientY) {
    const r = this.hb.c.getBoundingClientRect();
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null;
    const i = Math.floor((clientX - r.left) / this.K / 25);
    return i >= 0 && i < HOTBAR_N ? i : null;
  }
}
