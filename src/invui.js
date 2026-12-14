// Inventaarioikkuna (Tab). Yksi esine: savustettu vuota pingotettuna sään harmaannuttamaan mäntykehykseen,
// kiinnitettynä nahkanauhoilla kehyksen hirsien ympäri. Ylähirressä roikkuu tuohilappuja välilehtinä
// (Reppu, Taidot, Löydöt, Seidat); valitun lapun alareunassa on lautanauha. Pohja maalataan proseduraalisesti
// näytön tarkkuudella (hud.js:n apufunktiot); tekstit ovat DOM-tekstiä: otsikot Cinzel, leipäteksti EB Garamond.
//
// Reppu-sivu: vasemmalla pelaajahahmo 3D:nä (vuodassa on aukko, josta pelin WebGL-kuva näkyy; hahmoa voi pyörittää
// vetämällä) ja sen ympärillä tulevien varusteiden paikat. Keskellä reppu (3 riviä) ja pikavalikko, alla valitun
// esineen tiedot. Oikealla pieni valmistus: tunnetut reseptit, valitun reseptin aineet kuvakkeineen ja Valmista-lankku.
//
// Siirtely: napsautus valitsee esineen (ponnahtaa ja välkkyy) ja toinen napsautus vie sen ruutuun (tyhjään siirtyy,
// samaan pinoutuu, muuten vaihtaa paikkaa). Painike pohjassa raahaaminen siirtää vetämällä. Shift+napsautus on
// pikasiirto pikavalikon ja repun välillä. Numeronäppäin kursorin ollessa ruudun päällä vie esineen pikavalikkoon.
import { ITEMS, RECIPES, HOTBAR_N } from './inventory.js';
import { clamp, mixc, sstep, hash, fbm, shade, sdSeg, Canvas, iconPainter } from './hud.js';
import { GODS } from './lore.js';

// ---------- mitat yksiköissä ----------
const W = 496, H = 256, FY = 16, FT = 9;               // koko kuva; kehys alkaa y = FY, kehyslaudan leveys FT
const S = 24, STEP = 27;
const BX = 160, ROWS = [36, 63, 90], HBY = 128, GROOVE_Y = 121.5;
const HOLE = { x0: 34, y0: 34, x1: 136, y1: 208 };     // hahmon kaarevan syvennyksen rajat
const HR = (HOLE.x1 - HOLE.x0) / 2, HCX = (HOLE.x0 + HOLE.x1) / 2, HCY = HOLE.y0 + HR;
const INFO = { x0: 160, y0: 160, x1: 373, y1: 238 };
const CR = { x0: 389, x1: 476 };
const BTN = { x0: 394, y0: 216, x1: 471, y1: 235 };
const TABS = ['Reppu', 'Taidot', 'Löydöt', 'Seidat'];
const TAB_X = (i) => 22 + i * 70, TAB_W = 64;
const CLOSE = { cx: W - 15, cy: 8.5, r: 7.5 };
const SKILLS = [
  ['Puunkaato', 'Puiden kaato ja pilkkominen.'], ['Louhinta', 'Kiven irrotus ja hakkuu.'],
  ['Keräily', 'Marjojen ja yrttien poiminta.'], ['Juoksu', 'Vauhti ja kestävyys.'],
  ['Uinti', 'Uinti ja sukellus.'], ['Hiipiminen', 'Hiisien ohi hiipiminen.'],
  ['Hyppääminen', 'Hypyt ja loikat.'], ['Runonlaulu', 'Loitsujen ja laulujen voima.'],
];
const C = {
  text: '#e6d6b6', dim: '#a8916f', faint: '#7c6750', head: '#f0dfbc', ok: '#bcd28c', no: '#de8e76',
  shadow: 'rgba(8,4,2,.9)', tab: '#e6d2ae', tabDim: '#9c8466', burn: '#f0dcb4',
};

function slotPos(i) {
  if (i < HOTBAR_N) return [BX + i * STEP, HBY];
  const j = i - HOTBAR_N;
  return [BX + (j % 8) * STEP, ROWS[(j / 8) | 0]];
}

// ---------- piirron apufunktiot ----------
function roundRectSD(u, v, x0, y0, x1, y1, r) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, qx = Math.abs(u - cx) - (x1 - x0) / 2 + r, qy = Math.abs(v - cy) - (y1 - y0) / 2 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}
const dark = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// tummunut, savustunut mänty: t = syiden suunta, s = poikittain (yksiköissä)
function wood(t, s, seed, tone = 1) {
  const w = fbm(t * 0.022 + seed, s * 0.22 + seed * 1.3, 3);
  const ring = Math.sin((s * 1.05 + w * 8 + fbm(t * 0.09 + seed, s * 0.8, 2) * 1.4) * 2.3);
  const fine = fbm(t * 0.75 + seed, s * 2.8, 2);
  let c = mixc([24, 16, 10], [64, 44, 28], 0.5 + ring * 0.17 + (fine - 0.5) * 0.42);
  c = dark(c, (0.84 + 0.32 * fbm(t * 0.01 + seed * 3, s * 0.05 + seed, 3)) * tone);   // tervan tummentamat laikut ja kulunut pinta
  // halkeamat syiden suuntaan ja oksankohta
  if (Math.abs(fbm(t * 0.014 + seed * 5, s * 0.33, 3) - 0.5) < 0.011 && fbm(t * 0.007 + seed, 3.3 + s * 0.01, 2) > 0.54) c = dark(c, 0.45);
  const kt = 60 + hash(seed | 0, 1) * 360, ks = (hash(seed | 0, 2) - 0.5) * 6;
  const kd = Math.hypot((t - kt) / 3, (s - ks - 4) / 2);
  if (kd < 1.7) c = mixc(c, kd < 1 ? [20, 12, 7] : [54, 36, 22], kd < 1 ? 0.85 - 0.25 * Math.sin(kd * 9) : 0.5 * (1.7 - kd) / 0.7);
  return c;
}
// laudan poikkileikkaus: pyöristetyt särmät; na = normaalin kallistus poikittain
function bevel(s, th, b = 1.4) { const dE = Math.min(s, th - s); return dE < b ? (1 - dE / b) * 0.9 * (s < th / 2 ? -1 : 1) : 0; }
function lit(c, nx, ny) { const l = Math.hypot(nx, ny, 1); return shade(c, nx / l, ny / l, 1 / l, 0.07, 10, 0.5); }

function pegPix(u, v, cx, cy, r) {   // puutappi: päätypuu, kupera
  const d = Math.hypot(u - cx, v - cy);
  if (d > r) return null;
  if (d > r - 0.4) return [12, 8, 5, 1];
  const q = d / r, nz = Math.sqrt(1 - q * q * 0.6);
  const c = shade(mixc([62, 44, 28], [96, 70, 46], 0.5 + 0.3 * Math.sin(d * 5.5)), (u - cx) / r * 0.6, (v - cy) / r * 0.6, nz, 0.12, 14, 0.5);
  return [...c, 1];
}

// kolmiolovikoristelu: vuorottelevat kolmiot, kukin kolmella viistolla pinnalla (kaiverrettu syvemmäksi keskeltä)
function chip(t, s, h, per) {   // t pitkin, s 0..h poikki; palauttaa [syvyys 0..1, normaali x (pitkin), y (poikki)] tai null
  const k = Math.floor(t / per), a = t / per - k, up = k % 2 === 0, b = up ? s / h : 1 - s / h;
  if (b < 0 || b > 1) return null;
  const half = (1 - b) * 0.5;          // kolmion puolileveys tällä korkeudella (kanta b = 0)
  const dx = a - 0.5;
  if (Math.abs(dx) > half) return null;
  // etäisyys reunoihin: kanta ja kaksi kylkeä; lähin reuna määrää viistopinnan
  const dBase = b, dSide = (half - Math.abs(dx)) * 0.9;
  const depth = Math.min(dBase, dSide);
  if (dBase < dSide) return [depth, 0, (up ? -1 : 1)];
  return [depth, dx > 0 ? 1 : -1, (up ? 0.5 : -0.5)];
}

// koko pohja: kehys (jiiratut kulmat, tapit) ja vaakalankuista koottu kenttä
const PLANK = 37.5;
function basePix(u, v) {
  if (v < FY) return null;
  const dl = u, dr = W - u, dt = v - FY, db = H - v, m = Math.min(dl, dr, dt, db);
  if (m < FT) {
    const horiz = m === dt || m === db, s = m, t = horiz ? u : v, seed = m === dt ? 1 : m === db ? 2 : m === dl ? 3 : 4;
    let c = wood(t, s + seed * 7, seed, 1.12);
    if (s < 0.5) return [...dark(c, 0.4), 1];
    let na = bevel(s, FT) * (m === dt || m === dl ? 1 : -1);
    if (Math.abs(dl - dt) < 0.3 || Math.abs(dr - dt) < 0.3 || Math.abs(dl - db) < 0.3 || Math.abs(dr - db) < 0.3) c = dark(c, 0.4);   // jiirisauma
    // kolmiolovi kehyksen keskellä (kulmissa tapit)
    const corner = Math.min(dl, dr) < FT + 2 && Math.min(dt, db) < FT + 2;
    if (!corner && Math.abs(t - (horiz ? W / 2 : (FY + H) / 2)) < (horiz ? W / 2 - FT - 6 : (H - FY) / 2 - FT - 6)) {
      const ch = chip(t + 0.3, s - FT * 0.24, FT * 0.52, 4.2);
      if (ch) {
        const [dep, nx, ny] = ch, sgn = m === dt || m === dl ? 1 : -1;
        c = dark(c, 0.62 - 0.22 * dep);
        const ax = horiz ? nx * 0.8 : ny * 0.8 * sgn, ay = horiz ? ny * 0.8 * sgn : nx * 0.8;
        return [...lit(c, ax, ay), 1];
      }
    }
    for (const [cx, cy] of [[FT / 2, FY + FT / 2], [W - FT / 2, FY + FT / 2], [FT / 2, H - FT / 2], [W - FT / 2, H - FT / 2]]) {
      const p = pegPix(u, v, cx, cy, 1.9);
      if (p) return p;
    }
    return [...(horiz ? lit(c, 0, na) : lit(c, na, 0)), 1];
  }
  // kenttä: vaakalankut, saumat ja tapit kehyksen kohdalla; kehys varjostaa reunaa
  const pv = v - FY - FT, k = Math.floor(pv / PLANK), s = pv - k * PLANK;
  let c = wood(u, s + k * 13, 10 + k * 3.7);
  c = lit(c, 0, bevel(s, PLANK, 1.0) * 0.8);
  if (s < 0.45 || s > PLANK - 0.2) c = dark(c, 0.35);
  for (const px of [FT + 5, W - FT - 5]) {
    const p = pegPix(u, v, px, FY + FT + k * PLANK + PLANK / 2, 1.5);
    if (p) return p;
  }
  const inner = Math.min(dl, dt) - FT;
  if (inner < 3) c = dark(c, 0.55 + 0.45 * inner / 3);
  else if (Math.min(dr, db) - FT < 1.2) c = dark(c, 0.8);
  return [...c, 1];
}

// ---------- sivujen osat ----------
function recess(b, PV, x0, y0, x1, y1, r = 1.6) {   // puuhun kaiverrettu syvennys
  b.paint(PV, x0 - 1, y0 - 1, x1 + 1, y1 + 1, (u, v) => {
    const d = -roundRectSD(u, v, x0, y0, x1, y1, r);
    if (d < -0.8) return null;
    if (d < 0) return (u - x0) / (x1 - x0) + (v - y0) / (y1 - y0) > 1 ? [118, 88, 60, 0.55] : [4, 2, 1, 0.6];
    const sh = 0.45 + 0.55 * sstep(0, 3, Math.min(u - x0, v - y0));
    return [...mixc([17, 11, 7], [28, 19, 12], fbm(u * 0.6, v * 0.9, 2)).map((x) => x * sh), 0.96];
  });
}
function groove(b, PV, x0, y0, x1, y1) {   // kaiverrettu viiva: tumma ura ja vaalea korostus alla/oikealla
  const vert = x0 === x1;
  b.paint(PV, x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 1.5, (u, v) => {
    const o = vert ? u - x0 : v - y0, a = vert ? v : u, a0 = vert ? y0 : x0, a1 = vert ? y1 : x1;
    const fade = sstep(a0, a0 + 3, a) * sstep(a1, a1 - 3, a);
    if (o > -0.5 && o < 0.35) return [6, 3, 2, 0.8 * fade];
    if (o >= 0.35 && o < 1.0) return [120, 90, 62, 0.35 * fade];
    return null;
  });
}
function plank(b, PV, x0, y0, x1, y1, seed) {   // Valmista-lauta: korotettu, vaaleammaksi kulunut
  b.paint(PV, x0 - 1, y0 - 1, x1 + 1.5, y1 + 1.5, (u, v) => {
    const d = -roundRectSD(u, v, x0, y0, x1, y1, 1.2);
    if (d < -0.9) return (u > x0 && v > y1 - 0.2 && v < y1 + 1.3) ? [0, 0, 0, 0.55] : null;
    if (d < 0) return [8, 5, 3, 1];
    let c = wood(u, v - y0 + seed, seed, 1.5);
    c = lit(c, 0, bevel(v - y0, y1 - y0, 1.6) * 0.9);
    const p = pegPix(u, v, x0 + 3.2, (y0 + y1) / 2, 1.3) || pegPix(u, v, x1 - 3.2, (y0 + y1) / 2, 1.3);
    return p || [...c, 1];
  });
}
function archSD(u, v) {   // kaariaukko: puoliympyrä ylhäällä, suora alaosa
  const { y1 } = HOLE;
  return v < HCY ? Math.max(Math.hypot(u - HCX, v - HCY) - HR, v - y1) : Math.max(Math.abs(u - HCX) - HR, v - y1);
}
function niche(b, PV) {   // hahmon syvennys: viistetty reuna kaaren ympärillä, sisus läpinäkyvä (WebGL-kuva näkyy)
  const { x0, y0, x1, y1 } = HOLE, rim = 3.2;
  b.paint(PV, x0 - rim - 1, y0 - rim - 1, x1 + rim + 1, y1 + rim + 1, (u, v) => {
    const d = archSD(u, v);
    if (d > rim || d <= 0) return null;
    // viiste laskee aukkoa kohti: normaali osoittaa aukon keskelle päin
    const e = 0.05, gx = (archSD(u + e, v) - archSD(u - e, v)) / (2 * e), gy = (archSD(u, v + e) - archSD(u, v - e)) / (2 * e);
    const k = 0.9 * (1 - d / rim) + 0.3;
    let c = wood(v, u * 0.3, 31, 1.05);
    c = lit(c, -gx * k, -gy * k);
    if (d > rim - 0.45) c = dark(c, 0.55);
    return [...c, 1];
  });
  const d = b.d;   // aukko: läpinäkyvä, reunoilla pehmeä varjo
  for (let y = Math.max(0, Math.floor(y0 * PV)); y < Math.ceil(y1 * PV); y++) for (let x = Math.floor(x0 * PV); x < Math.ceil(x1 * PV); x++) {
    const u = (x + 0.5) / PV, v = (y + 0.5) / PV, sd = archSD(u, v);
    if (sd > 0) continue;
    const i = (y * b.w + x) * 4, de = -sd;
    const a = (1 - sstep(0, 14, de)) * 0.85 + (v > y1 - 10 ? 0.2 * (1 - (y1 - v) / 10) : 0);
    d[i] = 10; d[i + 1] = 6; d[i + 2] = 4; d[i + 3] = clamp(a) * 255;
  }
}

function tab(b, PV, x0, x1, active, seed) {   // välilehti: kehyksestä nouseva lauta; valittu on edessä ja yhtenäinen kehyksen kanssa
  const y0 = active ? 1 : 4.5, y1 = active ? FY + FT - 0.5 : FY + 0.5;
  b.paint(PV, x0 - 1.5, y0 - 1, x1 + 1.5, y1 + 1, (u, v) => {
    const d = -roundRectSD(u, v, x0, y0, x1, y1 + 6, 4);
    if (v > y1) return null;
    if (d < 0) return d > -1.3 && u > x0 + 1 && !active ? [0, 0, 0, 0.45] : null;
    let c = wood(u, v * 0.7 + seed * 9, seed + 40, active ? 1.12 : 0.8);
    const na = d < 1.4 ? (1 - d / 1.4) * 0.9 : 0;
    const gx = u < x0 + 4 ? -1 : u > x1 - 4 ? 1 : 0, gy = v < y0 + 4 ? -1 : 0;
    c = lit(c, gx * na, gy * na);
    if (d < 0.45) c = dark(c, 0.45);
    if (!active && v > FY - 1.5) c = dark(c, 0.7);   // kehyksen taakse
    return [...c, 1];
  });
}
function knob(b, PV) {   // sulkemisnuppi
  const { cx, cy, r } = CLOSE;
  b.paint(PV, cx - r - 1, cy - r - 1, cx + r + 1.5, cy + r + 1.5, (u, v) => {
    const dd = Math.hypot(u - cx, v - cy);
    if (dd > r) return dd < r + 1.2 && u > cx - r * 0.5 && v > cy - r * 0.5 ? [0, 0, 0, 0.45] : null;
    const q = dd / r, nz = Math.sqrt(1 - q * q * 0.75);
    let c = wood(u, v, 51, 1.1);
    c = shade(c, (u - cx) / r * 0.55, (v - cy) / r * 0.55, nz, 0.1, 12, 0.5);
    if (dd > r - 0.45) c = dark(c, 0.4);
    return [...c, 1];
  });
}

function stone(b, PV, cx, cy, rx, ry, awake, seed) {   // seitakivi; herätetyssä punamullalla maalattu kuvio
  const fig = ['..#..', '.###.', '#.#.#', '..#..', '.#.#.', '#...#'];
  b.paint(PV, cx - rx - 1.5, cy - ry - 1.5, cx + rx + 2, cy + ry + 2.5, (u, v) => {
    const a = Math.atan2(v - cy, u - cx), rr = 1 + (fbm(Math.cos(a) * 1.3 + seed, Math.sin(a) * 1.3, 2) - 0.5) * 0.35;
    const q = Math.hypot((u - cx) / rx, (v - cy) / ry) / rr;
    if (q > 1) return q < 1.12 && v > cy ? [0, 0, 0, 0.5] : null;
    const nz = Math.sqrt(1 - q * q * 0.8);
    let c = mixc([92, 90, 84], [140, 136, 124], fbm(u * 0.5 + seed, v * 0.5, 3));
    if (fbm(u * 0.3 + seed, v * 0.3 + 4, 2) > 0.62) c = mixc(c, [104, 112, 78], 0.45);   // jäkälä
    c = shade(c, (u - cx) / rx * 0.7, (v - cy) / ry * 0.7, nz, 0.06, 8, 0.45);
    if (awake) {   // punamultamaalaus: pehmeäreunainen, sivellyn näköinen hahmo
      const px = 1.6, fx = (u - (cx - 4)) / px - 0.5, fy = (v - (cy - 5.5)) / px - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const at = (x, y) => (fig[y]?.[x] === '#' ? 1 : 0);
      const val = (at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty;
      const k = sstep(0.32, 0.6, val) * (0.65 + 0.35 * fbm(u * 2, v * 2, 2));
      if (k > 0) c = mixc(c, [158, 58, 32], 0.85 * k);
    } else c = dark(c, 0.62);
    return [...c, 1];
  });
}

function bar(b, PV, x0, y0, x1, y1) {   // taitopalkin kouru
  recess(b, PV, x0, y0, x1, y1, 1);
}

// ---------- käyttöliittymä ----------
export class InvUI {
  constructor(game) {
    this.g = game;
    this.open = false; this.page = 0; this.sel = null; this.press = null; this.drag = null; this.hover = null;
    this.recipe = 0; this.ver = -1; this.sc = 0; this.rot = 0; this.pages = []; this.icons = {};
    const root = this.root = document.createElement('div');
    root.id = 'inv';
    root.className = 'hidden';
    const sl = Array.from({ length: 32 }, (_, i) => `<div class="slot${i < HOTBAR_N ? ' hb' : ''}" data-i="${i}"><canvas class="ic"></canvas><span class="n"></span>${i < HOTBAR_N ? '<span class="hk"></span>' : ''}</div>`).join('');
    root.innerHTML = `<div class="panel"><canvas class="bg"></canvas>
      <div class="tabs">${TABS.map((_, i) => `<div class="tab" data-t="${i}"></div>`).join('')}<div class="tab close" title="Sulje (Tab)"></div></div>
      <div class="pg" data-p="0"><div class="view"></div><div class="stats"></div><div class="slots">${sl}</div>
        <div class="info"><canvas class="ic big"></canvas><div class="itx"><div class="nm"></div><div class="kd"></div><div class="ds"></div></div></div>
        <div class="cr"><div class="ttl"></div><div class="recs"></div><div class="det"><canvas class="ic"></canvas><div class="nm"></div><div class="need"></div></div></div>
        <button class="mk"></button></div>
      <div class="pg" data-p="1"></div><div class="pg" data-p="2"></div><div class="pg" data-p="3"></div></div>
      <div class="ghost"><canvas class="ic"></canvas><span class="n"></span></div>`;
    document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.panel = $('.panel');
    this.bg = new Canvas(); $('canvas.bg').replaceWith(this.bg.c); this.bg.c.className = 'bg';
    this.pgEls = [...root.querySelectorAll('.pg')];
    this.tabEls = [...root.querySelectorAll('.tab')];
    this.view = $('.view');
    this.ghost = $('.ghost');
    this.slots = [...root.querySelectorAll('.slot')].map((el) => ({ el, cv: el.querySelector('canvas'), n: el.querySelector('.n'), hk: el.querySelector('.hk'), key: '' }));
    this.stats = $('.stats');
    this.info = { el: $('.info'), ic: $('.info canvas'), nm: $('.info .nm'), kd: $('.info .kd'), ds: $('.info .ds') };
    this.cr = { el: $('.cr'), ttl: $('.cr .ttl'), recs: $('.cr .recs'), ic: $('.det canvas'), nm: $('.det .nm'), need: $('.det .need') };
    this.btn = $('button.mk');
    this.btn.addEventListener('click', () => this.craft());
    this.tabEls.forEach((t, i) => t.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (t.classList.contains('close')) this.g.toggleInventory(false);
      else if (i !== this.page) { this.setPage(i); this.g.sfx.tone?.(420, 0.05, 'triangle', 0.08); }
    }));
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    root.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
    $('.slots').addEventListener('pointerdown', (e) => this.down(e));
    this.view.addEventListener('pointerdown', (e) => { e.preventDefault(); this.spin = { x: e.clientX, id: e.pointerId }; this.view.classList.add('grab'); });
    addEventListener('pointermove', (e) => this.moveP(e));
    addEventListener('pointerup', (e) => this.up(e));
    addEventListener('pointercancel', () => { this.endDrag(true); this.spin = null; this.view.classList.remove('grab'); });
  }

  get inv() { return this.g.inv; }

  show(v) {
    this.open = v;
    this.root.classList.toggle('hidden', !v);
    this.endDrag(true);
    this.sel = null; this.hover = null; this.spin = null;
    if (v) { this.layout(); this.setPage(this.page); }
  }

  // ---------- mitoitus ----------
  layout() {
    const touch = matchMedia('(pointer: coarse)').matches, dpr = devicePixelRatio || 1;
    const sc = Math.min(innerHeight * 0.88 / (H - FY + 6), innerWidth * 0.96 / W);   // CSS-pikseliä / yksikkö
    const PV = Math.round(W * sc * Math.min(dpr, 1.5)) / W;                           // pohjan pikseliä / yksikkö
    if (sc === this.sc && PV === this.PV && dpr === this.dpr && touch === this.touch) return;
    this.sc = sc; this.PV = PV; this.dpr = dpr; this.touch = touch;
    const fs = (u, min) => Math.max(min, u * sc).toFixed(1) + 'px';   // b/t = Cinzel (otsikot), muut EB Garamond
    this.root.style.setProperty('--fn', fs(5.6, 12.5)); this.root.style.setProperty('--fb', fs(6.4, 13));
    this.root.style.setProperty('--fs', fs(4.6, 10.5)); this.root.style.setProperty('--ft', fs(5.6, 11.5)); this.root.style.setProperty('--fc', fs(5.6, 11.5));
    this.job = null;
    this.pages = []; this.icons = {}; this.baseImg = null;
    const px = (u) => u * sc + 'px';
    this.px = px;
    Object.assign(this.panel.style, { width: px(W), height: px(H - FY) });
    this.bg.size(Math.round(W * PV), Math.round(H * PV));
    Object.assign(this.bg.c.style, { width: px(W), height: px(H), top: px(-FY) });
    this.place(this.view, HOLE.x0, HOLE.y0, HOLE.x1 - HOLE.x0, HOLE.y1 - HOLE.y0);
    // välilehdet
    this.tabEls.forEach((t, i) => {
      const close = t.classList.contains('close');
      if (close) this.place(t, CLOSE.cx - CLOSE.r, CLOSE.cy - CLOSE.r, CLOSE.r * 2, CLOSE.r * 2); else this.place(t, TAB_X(i), 1, TAB_W, FY + FT - 2);
    });
    this.slots.forEach((s, i) => {
      const [x, y] = slotPos(i);
      this.place(s.el, x, y, S, S);
      this.iconCv(s.cv, 20, 2, 2); s.key = '';
      if (s.hk) { s.hk.style.left = px(1.6); s.hk.style.top = px(1.2); this.txt(s.hk, String(i + 1), 's', C.faint, 0, C.shadow); }
      s.n.style.right = px(1.4); s.n.style.bottom = px(1.1);
    });
    this.iconCv(this.ghost.querySelector('canvas'), 20);
    Object.assign(this.ghost.querySelector('.n').style, { right: px(1.4), bottom: px(1.1) });
    this.place(this.stats, HOLE.x0, 214, HOLE.x1 - HOLE.x0, 24);
    this.place(this.info.el, INFO.x0, INFO.y0, INFO.x1 - INFO.x0, INFO.y1 - INFO.y0);
    this.iconCv(this.info.ic, 36, 2, 2);
    Object.assign(this.info.el.querySelector('.itx').style, { left: px(46), top: px(2), right: '0', bottom: '0' });
    this.place(this.cr.el, CR.x0, 34, CR.x1 - CR.x0, BTN.y0 - 38);
    this.iconCv(this.cr.ic, 28);
    this.place(this.btn, BTN.x0, BTN.y0, BTN.x1 - BTN.x0, BTN.y1 - BTN.y0);
    
    this.buildRecs();
    this.buildPages();
  }

  place(el, x, y, w, h) {
    const px = this.px;
    Object.assign(el.style, { left: px(x), top: px(y - FY), width: w != null ? px(w) : '', height: h != null ? px(h) : '' });
  }

  // teksti elementtiin (koko: n tavallinen, b otsikko, s pieni, t välilehti)
  txt(el, str, size = 'n', color = C.text, maxWu = 0, shadow = C.shadow) {
    const key = str + '|' + size + '|' + color + '|' + maxWu + '|' + shadow + '|' + this.sc;
    if (el._t === key) return;
    el._t = key;
    el.textContent = str || '';
    el.dataset.f = size;
    el.style.color = color;
    el.style.textShadow = shadow ? `0 1px 1px ${shadow}, 0 0 2px ${shadow}` : 'none';
    if (maxWu) el.style.width = this.px(maxWu);
  }

  // kuvakkeet piirretään suoraan samalla taidepikselillä kuin pohja
  iconCv(cv, u, x, y) {
    const n = Math.max(8, Math.round(u * this.sc * this.dpr));
    cv.width = cv.height = n; cv._u = u; cv._k = undefined;
    Object.assign(cv.style, { width: this.px(u), height: this.px(u) });
    if (x != null) Object.assign(cv.style, { left: this.px(x), top: this.px(y) });
  }
  iconImg(k, n) {
    const id = k + n;
    if (!this.icons[id]) {
      const c = new Canvas(); c.size(n, n);
      c.paint(n / 16, 0, 0, 16, 16, iconPainter(k));
      c.flush();
      this.icons[id] = c.c;
    }
    return this.icons[id];
  }
  drawIcon(cv, k, unknown = false) {
    const tag = (k || '') + (unknown ? '?' : '');
    if (cv._k === tag) return;
    cv._k = tag;
    const g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    if (!k) return;
    g.drawImage(this.iconImg(k, cv.width), 0, 0);
    if (unknown) { g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(20,12,7,.75)'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; }
  }

  // ---------- pohjat ----------
  *baseJob() {   // pohja piirretään kaistoina, jotta sen voi valmistella taustalla pelin aikana
    const b = this.bg;
    b.d.fill(0);
    for (let v = 0; v < H; v += 4) { b.paint(this.PV, 0, v, W, Math.min(H, v + 4), basePix); yield; }
    this.baseImg = new Uint8ClampedArray(b.d);
  }
  warm() {   // kutsutaan pelin alussa: pohja valmiiksi ennen kuin reppu avataan ensimmäisen kerran
    this.layout();
    if (this.baseImg || this.job) return;
    const job = this.job = this.baseJob();
    const step = () => {
      if (this.job !== job) return;
      const t = performance.now();
      while (performance.now() - t < 6) if (job.next().done) { this.job = null; return; }
      setTimeout(step, 10);
    };
    setTimeout(step, 0);
  }
  paintBase() {
    if (this.baseImg) return;
    const t0 = performance.now();
    if (!this.job) this.job = this.baseJob();
    const job = this.job;
    while (!job.next().done);
    this.job = null;
    this.paintMs = performance.now() - t0;
  }
  pageKey(p) { return p === 3 ? [...this.g.blessed].sort().join() : ''; }
  paintPage(p) {
    const key = this.pageKey(p);
    if (this.pages[p] && this.pages[p].key === key) return this.pages[p].img;
    this.paintBase();
    const b = this.bg, PV = this.PV;
    b.d.set(this.baseImg);
    TABS.forEach((_, i) => { if (i !== p) tab(b, PV, TAB_X(i), TAB_X(i) + TAB_W, false, i + 1); });
    tab(b, PV, TAB_X(p), TAB_X(p) + TAB_W, true, p + 1);
    knob(b, PV);
    if (p === 0) {
      for (let i = 0; i < 32; i++) { const [x, y] = slotPos(i); recess(b, PV, x, y, x + S, y + S); }
      groove(b, PV, 154.5, 36, 154.5, 238);
      groove(b, PV, 382, 36, 382, 238);
      groove(b, PV, BX - 2, GROOVE_Y, BX + 7 * STEP + S + 2, GROOVE_Y);
      groove(b, PV, CR.x0 + 2, 117, CR.x1 - 2, 117);
      recess(b, PV, INFO.x0, INFO.y0, INFO.x0 + 40, INFO.y0 + 40);
      plank(b, PV, BTN.x0, BTN.y0, BTN.x1, BTN.y1, 21);
    } else if (p === 1) {
      groove(b, PV, W / 2, 40, W / 2, 222);
      SKILLS.forEach((_, i) => { const [x, y] = this.skillPos(i); bar(b, PV, x, y + 14, x + 200, y + 19); });
    } else if (p === 2) {
      groove(b, PV, 250, 36, 250, 238);
      Object.keys(ITEMS).forEach((_, i) => { const [x, y] = this.findPos(i); recess(b, PV, x, y, x + S, y + S); });
      groove(b, PV, 26, 180, 242, 180);
    } else if (p === 3) {
      GODS.forEach((god, i) => {
        const x = this.cardX(i), w = 82, awake = this.g.blessed.has(god.id);
        recess(b, PV, x, 50, x + w, 234, 2);
        stone(b, PV, x + w / 2, 72, 13, 13, awake, i * 3 + 1);
      });
    }
    if (p === 0) niche(b, PV);
    const img = new ImageData(new Uint8ClampedArray(b.d), b.w, b.h);
    this.pages[p] = { key, img };
    return img;
  }
  skillPos(i) { return [i < 4 ? 32 : 264, 44 + (i % 4) * 46]; }
  findPos(i) { return [26 + (i % 8) * STEP, 56 + ((i / 8) | 0) * STEP]; }
  cardX(i) { return 22 + i * 91; }

  setPage(p) {
    this.page = p;
    const img = this.paintPage(p);
    this.bg.g.putImageData(img, 0, 0);
    this.pgEls.forEach((el, i) => el.classList.toggle('on', i === p));
    this.tabEls.forEach((t, i) => {
      if (t.classList.contains('close')) { this.txt(t, '×', 'b', C.tab, 0, C.shadow); return; }
      t.classList.toggle('on', i === p);
      this.txt(t, TABS[i], 't', i === p ? C.tab : C.tabDim, 0, C.shadow);
    });
    this.render(true);
  }

  buildRecs() {
    this.cr.recs.replaceChildren();
    this.recEls = RECIPES.map((r, i) => {
      const el = document.createElement('div');
      el.className = 'rec';
      el.innerHTML = '<canvas class="ic"></canvas><span class="nm"></span>';
      el.style.height = this.px(16);
      const cv = el.querySelector('canvas');
      this.iconCv(cv, 13);
      cv.style.position = 'static';
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.recipe = i; this.render(true); this.g.sfx.tone?.(540, 0.04, 'triangle', 0.08); });
      this.cr.recs.appendChild(el);
      return { el, cv, nm: el.querySelector('.nm'), r };
    });
  }

  // Taidot, Löydöt ja Seidat: tekstit ja kuvakkeet sivupohjien päälle
  buildPages() {
    const [, sk, fd, sd] = this.pgEls, mk = (parent, cls, x, y, w, h) => {
      const el = document.createElement('div'); el.className = cls; parent.appendChild(el); this.place(el, x, y, w, h); return el;
    };
    sk.replaceChildren(); fd.replaceChildren(); sd.replaceChildren();
    this.skillEls = SKILLS.map((s, i) => {
      const [x, y] = this.skillPos(i);
      const nm = mk(sk, 'tx', x, y), lv = mk(sk, 'tx r', x + 120, y, 80), ds = mk(sk, 'tx', x, y + 22);
      this.txt(nm, s[0], 'b', C.head); this.txt(lv, 'Taso 0', 'n', C.dim); this.txt(ds, s[1], 'n', C.dim, 200);
      return { nm, lv, ds };
    });
    this.txt(mk(sk, 'tx', 32, 226, 430), 'Taidot karttuvat tekemällä: kaada, louhi, juokse ja laula. (Tulossa myöhemmin.)', 'n', C.faint, 430);
    this.txt(mk(fd, 'tx', 28, 38), 'Esineet ja aineet', 'b', C.head);
    this.findEls = Object.keys(ITEMS).map((k, i) => {
      const [x, y] = this.findPos(i);
      const el = mk(fd, 'slot find', x, y, S, S);
      el.dataset.f = k;
      el.innerHTML = '<canvas class="ic"></canvas>';
      const cv = el.firstChild; this.iconCv(cv, 20, 2, 2);
      return { k, el, cv };
    });
    this.findInfo = mk(fd, 'tx', 28, 186, 214, 50);
    this.txt(mk(fd, 'tx', 260, 38), 'Reseptit', 'b', C.head);
    this.recipeRows = RECIPES.map((r, i) => {
      const row = mk(fd, 'row', 260, 56 + i * 26, 212, 24);
      row.innerHTML = '<canvas class="ic"></canvas><div class="col"><div class="a"></div><div class="b"></div></div>';
      const cv = row.querySelector('canvas'); this.iconCv(cv, 18); cv.style.position = 'static';
      return { r, row, cv, a: row.querySelector('.a'), b: row.querySelector('.b') };
    });
    this.godHead = mk(sd, 'tx', 22, 36);
    this.godEls = GODS.map((god, i) => {
      const x = this.cardX(i);
      const el = mk(sd, 'card', x + 4, 90, 74, 140);
      el.innerHTML = '<div class="nm"></div><div class="tt"></div><div class="bl"></div><div class="vs"></div>';
      return { god, nm: el.children[0], tt: el.children[1], bl: el.children[2], vs: el.children[3] };
    });
  }

  // ---------- piirto ----------
  render(force = false) {
    if (!this.open) return;
    this.layout();
    if (this.page === 0) this.renderBag(force);
    else if (this.page === 1) { /* sivupohja: tasot tulevat myöhemmin */ }
    else if (this.page === 2) this.renderFinds();
    else this.renderGods();
  }

  renderBag(force) {
    const inv = this.inv;
    if (force || this.ver !== inv.ver) {
      this.ver = inv.ver;
      inv.slots.forEach((s, i) => {
        const S2 = this.slots[i], key = s ? s.k + ':' + s.n : '';
        if (key === S2.key) return;
        this.drawIcon(S2.cv, s?.k);
        S2.key = key;
        this.txt(S2.n, s && (s.n > 1 || ITEMS[s.k].stack > 1) ? String(s.n) : '', 'c', '#f4e8d0', 0, '#120a04');
      });
      const known = RECIPES.map((r, i) => [r, i]).filter(([r]) => inv.knows(r));
      if (known.length && !known.some(([, i]) => i === this.recipe)) this.recipe = known[0][1];
      this.recEls.forEach((R, i) => {
        const k = inv.knows(R.r);
        R.el.style.display = k ? '' : 'none';
        if (!k) return;
        R.el.classList.toggle('on', i === this.recipe);
        const can = inv.canCraft(R.r);
        R.el.classList.toggle('can', can);
        this.drawIcon(R.cv, R.r.out);
        this.txt(R.nm, ITEMS[R.r.out].name + (R.r.n > 1 ? ' ×' + R.r.n : ''), 'n', can ? C.text : C.dim);
      });
      this.txt(this.cr.ttl, 'Valmistus', 'b', C.head);
      const r = known.length ? RECIPES[this.recipe] : null;
      this.cr.el.classList.toggle('none', !r);
      if (r) {
        this.drawIcon(this.cr.ic, r.out);
        this.txt(this.cr.nm, ITEMS[r.out].name + (r.n > 1 ? ' ×' + r.n : ''), 'b', C.head, CR.x1 - CR.x0);
        this.renderNeed(this.cr.need, r);
        const can = inv.canCraft(r);
        this.btn.disabled = !can;
        this.txt(this.btn, 'Valmista', 'b', can ? C.burn : '#7a6450', 0, C.shadow);
      } else {
        this.drawIcon(this.cr.ic, null);
        this.txt(this.cr.nm, '', 'n');
        this.cr.need.replaceChildren(); this.cr.need._need = null; this.cr.need._t = null;
        this.txt(this.cr.need, 'Kerää aineita: reseptit avautuvat, kun löydät niiden aineet.', 'n', C.dim, CR.x1 - CR.x0);
        this.btn.disabled = true;
        this.txt(this.btn, 'Valmista', 'b', '#7a6450', 0, C.shadow);
      }
      this.updStats();
    }
    for (let i = 0; i < 32; i++) {
      const c = this.slots[i].el.classList;
      c.toggle('sel', this.sel === i);
      c.toggle('src', this.drag?.i === i);
      c.toggle('active', i === this.g.ui.sel);
    }
    this.renderInfo();
  }

  renderNeed(el, r) {
    const inv = this.inv;
    const key = Object.entries(r.need).map(([k, n]) => k + n + ':' + inv.count(k)).join() + this.sc;
    if (el._need === key) return;
    el._need = key; el._t = null;
    el.replaceChildren();
    for (const [k, n] of Object.entries(r.need)) {
      const have = inv.count(k), row = document.createElement('div');
      row.className = 'nd';
      row.innerHTML = '<canvas class="ic"></canvas><span class="a"></span><span class="b"></span>';
      const cv = row.firstChild; this.iconCv(cv, 12); cv.style.position = 'static';
      this.drawIcon(cv, k);
      this.txt(row.children[1], ITEMS[k].name, 'n', C.text);
      this.txt(row.children[2], `${Math.min(have, 999)}/${n}`, 'n', have >= n ? C.ok : C.no);
      el.appendChild(row);
    }
  }

  renderInfo() {
    const inv = this.inv, I = this.info;
    const di = this.drag ? this.drag.i : this.hover ?? this.sel;
    let icon = null, nm = '', kd = '', ds = '';
    if (typeof di === 'number' && inv.slots[di]) {
      const s = inv.slots[di], it = ITEMS[s.k];
      icon = s.k; nm = it.name;
      kd = it.stack > 1 ? `${it.kind} · ${s.n} / ${it.stack}` : it.kind;
      ds = it.desc + (di < HOTBAR_N ? ` Pikavalikossa paikalla ${di + 1}.` : '');
    } else {
      nm = 'Reppu'; kd = `${inv.slots.filter(Boolean).length} / 32 paikkaa käytössä`;
      ds = this.touch ? 'Napauta esinettä ja sitten ruutua siirtääksesi. Vedä esinettä sormella. Pyöritä hahmoa vetämällä.'
        : 'Napsauta ja vie · raahaa · Shift+napsautus: pikasiirto · 1–8: pikavalikkoon. Pyöritä hahmoa vetämällä.';
    }
    this.drawIcon(I.ic, icon);
    const tw = INFO.x1 - INFO.x0 - 48;
    this.txt(I.nm, nm, 'b', C.head, tw);
    this.txt(I.kd, kd, 'n', C.dim, tw);
    this.txt(I.ds, ds, 'n', C.text, tw);
  }

  renderFinds() {
    const inv = this.inv;
    this.findEls.forEach((f) => this.drawIcon(f.cv, f.k, !inv.found.has(f.k)));
    const h = typeof this.hover === 'string' && this.hover[0] === 'f' ? this.hover.slice(1) : null;
    const n = Object.keys(ITEMS).filter((k) => inv.found.has(k)).length;
    this.txt(this.findInfo, h ? (inv.found.has(h) ? `${ITEMS[h].name} · ${ITEMS[h].kind}. ${ITEMS[h].desc}` : '??? · Et ole vielä löytänyt tätä.')
      : `Löydetty ${n} / ${Object.keys(ITEMS).length}. Vie osoitin esineen päälle.`, 'n', h ? C.text : C.dim, 214);
    this.recipeRows.forEach((R) => {
      const k = inv.knows(R.r);
      this.drawIcon(R.cv, R.r.out, !k);
      this.txt(R.a, k ? ITEMS[R.r.out].name + (R.r.n > 1 ? ' ×' + R.r.n : '') : '???', 'n', k ? C.text : C.faint);
      this.txt(R.b, k ? Object.entries(R.r.need).map(([q, m]) => `${ITEMS[q].name} ${m}`).join(', ')
        : 'Löydä aineet: ' + Object.keys(R.r.need).map((q) => (inv.found.has(q) ? ITEMS[q].name : '???')).join(', '), 'n', C.dim, 186);
    });
  }

  renderGods() {
    const B = this.g.blessed;
    if (this.pages[3]?.key !== this.pageKey(3)) { this.bg.g.putImageData(this.paintPage(3), 0, 0); }
    this.txt(this.godHead, `Herätetyt seidat ${B.size} / ${GODS.length}`, 'b', C.head);
    this.godEls.forEach(({ god, nm, tt, bl, vs }) => {
      const a = B.has(god.id);
      this.txt(nm, god.name, 'b', a ? C.head : C.dim, 74);
      this.txt(tt, god.title, 'n', a ? C.dim : C.faint, 74);
      this.txt(bl, a ? god.blessing : 'Seita nukkuu. Etsi se ja herätä haltija, niin saat siunauksen.', 'n', a ? C.text : C.faint, 74);
      this.txt(vs, a ? god.verse.join('\n') : '', 'n', C.dim, 74);
    });
  }

  updStats() {
    const p = this.g.player;
    if (!p) return;
    if (!this.stats.children.length) this.stats.append(document.createElement('div'), document.createElement('div'));
    const a = this.stats.children;
    this.txt(a[0], `Elinvoima ${Math.ceil(p.hp)} / ${p.maxHp}`, 'n', C.dim);
    this.txt(a[1], `Kestävyys ${Math.ceil(p.stamina)} / ${p.maxSt}`, 'n', C.dim);
  }
  frame(dt) {   // joka ruutu inventaarion ollessa auki
    this.statT = (this.statT || 0) - dt;
    if (this.page === 0 && this.statT <= 0) { this.statT = 0.25; this.updStats(); }
  }

  // ---------- 3D-esikatselu (main.js piirtää aukkoon) ----------
  holeRect() { return this.open && this.page === 0 ? this.view.getBoundingClientRect() : null; }

  // ---------- osoitin ----------
  pop(i) {
    const cv = this.slots[i]?.cv;
    if (!cv) return;
    cv.classList.remove('pop'); void cv.offsetWidth; cv.classList.add('pop');
  }
  tick(up) { this.g.sfx.tone?.(up ? 620 : 480, 0.05, 'triangle', 0.1); }

  hitAt(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el || !this.root.contains(el)) return null;
    const s = el.closest('.slot:not(.find)');
    if (s) return +s.dataset.i;
    const f = el.closest('.find');
    if (f) return 'f' + f.dataset.f;
    return null;
  }
  slotFrom(x, y) { const h = this.hitAt(x, y); return typeof h === 'number' ? h : null; }

  down(e) {
    if (e.button !== 0 || this.drag) return;
    const i = this.slotFrom(e.clientX, e.clientY);
    if (i == null) return;
    e.preventDefault();
    if (e.shiftKey) {   // pikasiirto
      const hit = this.inv.quick(i);
      if (hit.length) { hit.forEach((j) => this.pop(j)); this.tick(false); }
      this.sel = null; this.render();
      return;
    }
    this.press = { i, x: e.clientX, y: e.clientY, id: e.pointerId };
  }

  moveP(e) {
    if (!this.open) return;
    if (this.spin && e.pointerId === this.spin.id) { this.rot += (e.clientX - this.spin.x) * 0.012; this.spin.x = e.clientX; return; }
    const h = this.hitAt(e.clientX, e.clientY);
    if (h !== this.hover) { this.hover = h; this.render(); }
    if (this.press && !this.drag && e.pointerId === this.press.id && Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) > 5 && this.inv.slots[this.press.i]) {
      // raahaus alkaa: esine irtoaa ruudusta ja seuraa osoitinta
      const i = this.press.i, s = this.inv.slots[i];
      this.drag = { i }; this.sel = null;
      this.drawIcon(this.ghost.querySelector('canvas'), s.k);
      this.txt(this.ghost.querySelector('.n'), s.n > 1 ? String(s.n) : '', 'c', '#f4e8d0', 0, '#120a04');
      this.ghost.classList.add('on');
      this.tick(true);
      this.render();
    }
    if (this.drag) Object.assign(this.ghost.style, { left: e.clientX - 10 * this.sc + 'px', top: e.clientY - 10 * this.sc + 'px' });
  }

  up(e) {
    if (!this.open) return;
    if (this.spin && e.pointerId === this.spin.id) { this.spin = null; this.view.classList.remove('grab'); return; }
    if (this.drag) {
      const j = this.slotFrom(e.clientX, e.clientY), i = this.drag.i;
      this.endDrag(false);
      if (j != null && j !== i) { this.inv.move(i, j); this.pop(j); if (this.inv.slots[i]) this.pop(i); this.tick(false); }
      else this.pop(i);   // pudotus ruudukon ulkopuolelle: esine palaa paikalleen
      this.press = null; this.render();
      return;
    }
    if (!this.press || e.pointerId !== this.press.id) return;
    const i = this.press.i;
    this.press = null;
    this.click(i);
  }

  click(i) {
    const inv = this.inv;
    if (this.sel == null) {
      if (inv.slots[i]) { this.sel = i; this.pop(i); this.tick(true); }
    } else if (this.sel === i) { this.sel = null; this.pop(i); }
    else { const a = this.sel; inv.move(a, i); this.sel = null; this.pop(i); if (inv.slots[a]) this.pop(a); this.tick(false); }
    this.render();
  }

  endDrag(cancel) {
    if (this.drag && cancel) this.pop(this.drag.i);
    this.drag = null;
    this.ghost.classList.remove('on');
  }

  // numeronäppäin inventaarion ollessa auki: kursorin alla oleva esine vaihtaa paikkaa pikavalikon paikan kanssa
  hotkey(n) {
    const i = typeof this.hover === 'number' ? this.hover : this.sel;
    if (i == null || i === n || !this.inv.slots[i]) { this.g.ui.selectSlot(n); this.render(); return; }
    this.inv.move(i, n); this.pop(n); if (this.inv.slots[i]) this.pop(i);
    this.sel = null; this.tick(false); this.render();
  }

  craft() {
    const r = RECIPES[this.recipe], inv = this.inv;
    if (!inv.knows(r)) return;
    if (!inv.hasAll(r.need)) { this.g.ui.toast('Aineet eivät riitä.', 'bad'); return; }
    const at = inv.craft(r);
    if (at < 0) { this.g.ui.toast('Reppu on täynnä.', 'bad'); return; }
    this.pop(at);
    this.g.sfx.chop?.();
    this.g.ui.toast(`Valmistit: ${ITEMS[r.out].name}${r.n > 1 ? ' ×' + r.n : ''}`, 'good');
    this.render(true);
  }
}
