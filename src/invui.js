// Inventaario (Tab): koko ruudun näkymä pelimaailman päällä. Maailma himmennetään ja hahmo seisoo vapaana
// keskellä (main.js piirtää sen WebGL:llä omalla kameralla). Vasemmalla valmistus, oikealla reppu, alhaalla
// pikavalikko. Ylhäällä välilehdet: Reppu, Taidot, Löydöt, Seidat.
//
// Paneelit ovat pikselitaidetta samalla tekniikalla kuin elinvoimapalkit (hud.js): yksi taidepikseli on yksi
// CSS-pikseli ja värit porrastetaan Bayer-rasteroinnilla. Pohja on tummaa savua, reunat ja kulmakoristeet
// pronssia kalevalakorujen tapaan. Tekstit ovat oikeaa fonttia: otsikot Cinzel, leipäteksti EB Garamond.
//
// Siirtely: napsautus valitsee esineen (ponnahtaa ja välkkyy) ja toinen napsautus vie sen ruutuun (tyhjään siirtyy,
// samaan pinoutuu, muuten vaihtaa paikkaa). Painike pohjassa raahaaminen siirtää vetämällä. Shift+napsautus on
// pikasiirto pikavalikon ja repun välillä. Numeronäppäin kursorin ollessa ruudun päällä vie esineen pikavalikkoon.
import { itemIcon } from './itemicons.js';
import { ITEMS, RECIPES, HOTBAR_N, INV_N, CHEST_N, itemStats } from './inventory.js';
import { clamp, mixc, sstep, fbm, hash, shade, Canvas, pixelize, BAYER, bronzeCol, iconPainter } from './hud.js';
import { GODS } from './lore.js';
import { MENU_VOL } from './audio.js';
import { FOODS } from './food.js';

// ---------- mitat yksiköissä (koko näkymä W × H, keskitetään ruutuun) ----------
const W = 480, H = 270;
const S = 17, STEP = 19;                                  // ruutu ja ruutuväli
const CRP = { x0: 12, y0: 30, x1: 132, y1: 236 };         // valmistuspaneeli
const BAG = { x0: 348, y0: 30, x1: 468, y1: 236 };        // reppupaneeli
const GX = BAG.x0 + 5, GY = 52;                           // repun ruudukko 6 × 4
const HB = { x0: 157, y0: 240, x1: 323, y1: 264 };        // pikavalikon pohja
const HBX = 165, HBY = 243.5;
const VIEW = { x0: 156, y0: 30, x1: 324, y1: 236 };       // hahmon alue: ohut pronssikehys, sisus läpinäkyvä (WebGL näkyy)
const BTN = { x0: 24, y0: 214, x1: 120, y1: 229 };
// Kirstun oma ikkuna: päällekkäin kirstu (8 × 3 = 24) ja reppu (8 × 3) + pikavalikko (8)
const KT = { x0: 152, y0: 24, x1: 328, y1: 112 }, KB = { x0: 152, y0: 118, x1: 328, y1: 232 };
const KX = KT.x0 + 13, KCY = 46, KBY = 140, KHY = 205;
const CB = [{ x0: 280, y0: 27, x1: 322, y1: 37 }];   // pieni "Ota kaikki" kirstun oikeassa yläkulmassa
const BIG = { x0: 40, y0: 30, x1: 440, y1: 240 };         // muiden sivujen paneeli
const TABS = ['Reppu', 'Taidot', 'Löydöt', 'Seidat'];
const CLOSE_X = W - 16, CLOSE_Y = 11;
const TAB_CX = (i) => 240 + (i - 1.5) * 64, TAB_Y = 5, RULE_Y = 20;
const SKILLS = [
  ['Puunkaato', 'Puiden kaato ja pilkkominen.'], ['Louhinta', 'Kiven irrotus ja hakkuu.'],
  ['Keräily', 'Marjojen ja yrttien poiminta.'], ['Juoksu', 'Vauhti ja kestävyys.'],
  ['Uinti', 'Uinti ja sukellus.'], ['Hiipiminen', 'Hiisien ohi hiipiminen.'],
  ['Hyppääminen', 'Hypyt ja loikat.'], ['Runonlaulu', 'Loitsujen ja laulujen voima.'],
];
const C = {
  text: '#e4d6bc', dim: '#a8977c', faint: '#76675a', head: '#e8c88e', ok: '#bcd28c', no: '#de8e76',
  shadow: 'rgba(0,0,0,.85)', tab: '#ecd09a', tabDim: '#9a8a74',
};

function slotPos(i, chest = false) {
  if (i >= INV_N) { const j = i - INV_N; return [KX + (j % 8) * STEP, KCY + ((j / 8) | 0) * STEP]; }
  if (chest) { if (i < HOTBAR_N) return [KX + i * STEP, KHY]; const j = i - HOTBAR_N; return [KX + (j % 8) * STEP, KBY + ((j / 8) | 0) * STEP]; }
  if (i < HOTBAR_N) return [HBX + i * STEP, HBY];
  const j = i - HOTBAR_N;
  return [GX + (j % 6) * STEP, GY + ((j / 6) | 0) * STEP];
}

// ---------- pikselitaiteen piirto ----------
const QS = 10;
function dither(b, PV, x0, y0, x1, y1) {   // värien porrastus Bayer-rasterilla (alfa säilyy)
  pixelize(b.d, b.w, Math.max(0, Math.floor(x0 * PV) - 3), Math.max(0, Math.floor(y0 * PV) - 3), Math.min(b.w, Math.ceil(x1 * PV) + 3), Math.min(b.h, Math.ceil(y1 * PV) + 3), false);
}
// piirto kaistoina (generaattori): taustavalmistelu voi pilkkoa työn pieniin osiin
function* bands(b, PV, x0, y0, x1, y1, fn) {
  for (let v = y0; v < y1; v += 8) { b.paint(PV, x0, v, x1, Math.min(y1, v + 8), fn); yield; }
}
const bronze = (u, v, k = 1) => bronzeCol(u, v, 0.6).map((x) => x * k);

// paneeli: savuinen tumma pohja (läpikuultava), pronssireuna ja kulmissa korumaiset pronssikoristeet
function* panel(b, PV, P, orn = true, fill = true) {
  const e = 1 / PV, { x0, y0, x1, y1 } = P, L = 10;
  yield* bands(b, PV, x0 - 4 * e, y0 - 4 * e, x1 + 4 * e, y1 + 4 * e, (u, v) => {
    const dx = Math.min(u - x0, x1 - u) / e, dy = Math.min(v - y0, y1 - v) / e, d = Math.min(dx, dy);
    if (!fill) {   // ylä- ja alareunan keskellä pieni vinoneliö (kuin tursaansydämen keskus)
      const m = Math.abs(u - (x0 + x1) / 2) / e + Math.abs(dy - 1.5);
      if (dy < 6) {
        if (m < 1.6) return [8, 5, 3, 1];
        if (m < 4.6) return [...bronze(u, v, m < 2.6 ? 1.2 : 0.85), 1];
        if (m < 5.6 && dy > 2.5) return [6, 4, 3, 1];
      }
    }
    if (d < 0) return d > -3 && Math.min(dx, dy) > -3 ? [0, 0, 0, 0.3 * (1 + d / 3)] : null;
    if (d < 1) return [5, 3, 2, 1];
    if (d < 2) return [...bronze(u, v, (dy === d ? v - y0 < y1 - v : u - x0 < x1 - u) ? 1.15 : 0.7), 1];
    if (d < 3) return [7, 5, 4, 1];
    if (orn) {   // kulmakoriste: vinoneliö kulmassa ja kaksi vartta, joiden päissä pienet vinoneliöt
      const pu = (u - x0 < x1 - u ? u - x0 : x1 - u) / e, pv = (v - y0 < y1 - v ? v - y0 : y1 - v) / e, Lp = L / e;
      const m = Math.abs(pu - 6) + Math.abs(pv - 6);
      if (m < 4.6) return m < 1.6 ? [8, 5, 3, 1] : m < 2.6 ? [...bronze(u, v, 0.6), 1] : [...bronze(u, v, 1.1), 1];
      if (m < 5.6) return [6, 4, 3, 1];
      const arm = (a, c) => a >= 8 && a < Lp && c >= 5.5 && c < 7;
      if (arm(pu, pv) || arm(pv, pu)) return [...bronze(u, v, 0.95), 1];
      if (Math.abs(pu - Lp - 1.5) + Math.abs(pv - 6.2) < 2.3 || Math.abs(pv - Lp - 1.5) + Math.abs(pu - 6.2) < 2.3) return [...bronze(u, v, 1.05), 1];
    }
    if (fill && orn) {   // alareunassa hento rombiketju kulmakoristeiden välissä
      const pc = Math.abs(u - (x0 + x1) / 2) / e, pb = (y1 - v) / e;
      const half = Math.floor(((x1 - x0) / 2 / e - L / e - 11) / 6) * 6 + 3;   // vain kokonaisia rombeja
      if (pb > 4 && pb < 10 && pc < half) {
        const a = ((pc + 3) % 6) - 3, q = Math.abs(a) + Math.abs(pb - 7);
        if (Math.abs(q - 2.5) < 0.5) return [...bronze(u, v, 0.55 + 0.25 * sstep(10, 4, pb)), 0.95];
        if (q < 1) return [...bronze(u, v, 0.4), 0.9];
      }
    }
    if (!fill) { const k = 1 - sstep(3, 3 + 9 * PV, d); return k > 0.02 ? [0, 0, 0, 0.42 * k * k] : null; }
    const sm = fbm(u * 0.04, v * 0.055, 4), wisp = fbm(u * 0.09 + 7, v * 0.03, 3);
    let c = mixc([10, 7, 5], [31, 22, 15], sm * 0.8 + wisp * 0.3);
    c = c.map((x) => x * (0.9 + 0.25 * sstep(y0, y1, v)));
    // kudottu villa (toimikas): langat kulkevat vinoina riveinä, jokaisella langalla oma sävynsä. Isolla
    // näytöllä lanka on 2 px leveä. Hillitty kontrasti: savulasi säilyy, mutta pinta tuntuu kankaalta.
    const tp = PV > 2.4 ? 2 : 1, X = Math.floor((u - x0) / e / tp), Y = Math.floor((v - y0) / e / tp), tw = ((X + Y) % 4 + 4) % 4;
    let th = tw < 2 ? 0.84 + 0.3 * hash(Y, 17) : 0.84 + 0.3 * hash(X, 31);
    if (tw === 0 || tw === 2) th *= 0.8;   // langan reuna painuu
    c = c.map((x, i) => Math.max(0, x + (th - 0.98) * [42, 32, 22][i]));   // lisäävä: tummalla pohjalla kerroin hukkuisi rasteriin
    if (orn) {   // raanun raidat alareunassa: punamulta ja okra, haaleina
      const rb = Math.floor((y1 - v) / e / tp), st = rb === 7 || rb === 8 || rb === 13 || rb === 14 ? [74, 30, 18] : rb === 10 || rb === 11 ? [82, 62, 28] : null;
      if (st) c = mixc(c, st.map((x) => x * th), 0.6);
    }
    return [...c, 0.84];
  });
  dither(b, PV, x0 - 4 * e, y0 - 4 * e, x1 + 4 * e, y1 + 4 * e);
}
// hannunvaakuna (⌘): vanha suojamerkki, jota näkee kalevalakoruissa ja tuohitöissä. Yksi merkki = yksi CSS-pikseli.
const KNOT = [
  '.###.....###.',
  '#...#...#...#',
  '#...#...#...#',
  '#...#...#...#',
  '.###########.',
  '....#...#....',
  '....#...#....',
  '....#...#....',
  '.###########.',
  '#...#...#...#',
  '#...#...#...#',
  '#...#...#...#',
  '.###.....###.',
];
const KNOT_S = [   // pienille ruuduille (puhelin), jottei merkki osu otsikkotekstiin
  '.#...#.',
  '#.#.#.#',
  '.#####.',
  '..#.#..',
  '.#####.',
  '#.#.#.#',
  '.#...#.',
];
let K = KNOT, KN = K.length, KH = (KN - 1) / 2;
const useKnot = (PV) => { K = PV < 2 ? KNOT_S : KNOT; KN = K.length; KH = (KN - 1) / 2; };
const knotAt = (x, y) => K[y]?.[x] === '#';
// pronssinen hannunvaakuna pikseleinä: yläosa kirkkaampi (valo ylhäältä), tumma 1 px:n reunus erottaa taustasta
function knotPix(u, v, pu, pv, kp) {   // kp: montako CSS-pikseliä yksi merkin pikseli on
  const x = Math.floor(pu / kp + KH + 0.5), y = Math.floor(pv / kp + KH + 0.5);
  if (x < -1 || y < -1 || x > KN || y > KN) return undefined;
  if (knotAt(x, y)) return [...bronze(u, v, 1.3 - 0.5 * y / KN), 1];
  if (knotAt(x - 1, y) || knotAt(x + 1, y) || knotAt(x, y - 1) || knotAt(x, y + 1)) return [5, 3, 2, 0.9];
  if (knotAt(x - 1, y - 1)) return [0, 0, 0, 0.45];   // pieni varjo oikealle alas
  return x >= 0 && y >= 0 && x < KN && y < KN ? null : undefined;
}
// otsikon alla pronssiviiva: häipyvät päät ja keskellä vinoneliö (tai hannunvaakuna)
function* rule(b, PV, x0, x1, y, active = 0, knot = false) {
  useKnot(PV);
  const e = 1 / PV, cx = (x0 + x1) / 2, kp = PV > 2.4 ? 2 : 1, hh = knot ? Math.max(3, (KH + 3) * kp * e) : 3;
  yield* bands(b, PV, x0, y - hh, x1, y + hh, (u, v) => {
    const pv = (v - y) / e, pu = (u - cx) / e, fade = sstep(x0, x0 + 18, u) * sstep(x1, x1 - 18, u);
    if (knot) {
      const k = knotPix(u, v, pu, pv, kp);
      if (k !== undefined) return k;
      if (Math.abs(pu) < (KH + 3) * kp) return null;   // viiva katkeaa merkin kohdalla
    }
    const m = Math.abs(pu) + Math.abs(pv);
    if (!knot && m < 4.5) return m < 1.5 ? [6, 4, 3, 1] : [...bronze(u, v, m < 3 ? 1.2 : 0.8), 1];
    const th = active ? 2 : 1;
    if (pv >= -th / 2 && pv < th / 2 + (th === 1 ? 0.5 : 0)) return [...bronze(u, v, 1), fade * (active ? 1 : 0.7)];
    if (pv >= th / 2 && pv < th / 2 + 1.2) return [0, 0, 0, 0.5 * fade];
    return null;
  });
  dither(b, PV, x0, y - hh, x1, y + hh);
}
// ruutu: syvennys tummaan pohjaan, 1 px:n reunat
function* slot(b, PV, x0, y0, s, h = s) {
  const e = 1 / PV;
  yield* bands(b, PV, x0, y0, x0 + s, y0 + h, (u, v) => {
    const pu = (u - x0) / e, pv = (v - y0) / e, qu = (x0 + s - u) / e, qv = (y0 + h - v) / e;
    const d = Math.min(pu, pv, qu, qv);
    if (d < 0) return null;
    if (d < 1) return [4, 3, 2, 1];
    if (d < 2) return Math.min(pu, pv) < Math.min(qu, qv) ? [8, 6, 4, 1] : [74, 56, 38, 1];
    const sh = 0.7 + 0.3 * sstep(2, 9, Math.min(pu, pv));
    return [...mixc([14, 11, 8], [27, 20, 15], fbm(u * 0.5, v * 0.5, 2)).map((x) => x * sh), 0.94];
  });
  dither(b, PV, x0, y0, x0 + s, y0 + h);
}
// Valmista-painike: pronssireuna, lämmin tumma pinta
function* button(b, PV, P) {
  const e = 1 / PV, { x0, y0, x1, y1 } = P;
  yield* bands(b, PV, x0, y0, x1, y1 + 2 * e, (u, v) => {
    const d = Math.min(u - x0, x1 - u, v - y0, y1 - v) / e;
    if (d < 0) return v > y1 && u > x0 && u < x1 ? [0, 0, 0, 0.5] : null;
    if (d < 1) return [5, 3, 2, 1];
    if (d < 2) return [...bronze(u, v, v - y0 < (y1 - y0) / 2 ? 1.2 : 0.75), 1];
    const t = (v - y0) / (y1 - y0);
    return [...mixc([66, 42, 24], [30, 19, 11], t).map((x) => x * (0.9 + 0.2 * fbm(u * 0.4, v * 0.8, 2))), 1];
  });
  dither(b, PV, x0, y0, x1, y1 + 2 * e);
}
// seitakivi; herätetyssä punamullalla maalattu ihmishahmo kuten kalliomaalauksissa
function* stone(b, PV, cx, cy, rx, ry, awake, seed) {
  const fig = ['..#..', '.###.', '#.#.#', '..#..', '.#.#.', '#...#'];
  yield* bands(b, PV, cx - rx - 1.5, cy - ry - 1.5, cx + rx + 2, cy + ry + 2.5, (u, v) => {
    const a = Math.atan2(v - cy, u - cx), rr = 1 + (fbm(Math.cos(a) * 1.3 + seed, Math.sin(a) * 1.3, 2) - 0.5) * 0.35;
    const q = Math.hypot((u - cx) / rx, (v - cy) / ry) / rr;
    if (q > 1) return q < 1.12 && v > cy ? [0, 0, 0, 0.5] : null;
    let c = mixc([82, 80, 76], [134, 130, 120], fbm(u * 0.5 + seed, v * 0.5, 3));
    if (fbm(u * 0.3 + seed, v * 0.3 + 4, 2) > 0.62) c = mixc(c, [98, 108, 72], 0.45);   // jäkälä
    c = shade(c, (u - cx) / rx * 0.7, (v - cy) / ry * 0.7, Math.sqrt(1 - q * q * 0.8), 0.06, 8, 0.45);
    if (awake) {
      const px = 1.4, fx = Math.floor((u - (cx - 3.5)) / px), fy = Math.floor((v - (cy - 4.8)) / px);
      if (fig[fy]?.[fx] === '#') c = mixc(c, [164, 58, 32], 0.85);
    } else c = c.map((x) => x * 0.55);
    return [...c, 1];
  });
  dither(b, PV, cx - rx - 2, cy - ry - 2, cx + rx + 2, cy + ry + 3);
}
// sulkemisnappi: pelkkä pronssinen X tummalla varjolla (ei kehystä)
function* closeBtn(b, PV, cx, cy) {
  const e = 1 / PV, R = Math.round(Math.max(9, 4 * PV)), a = Math.round(R * 0.72);
  const th = PV > 2.5 ? 1.9 : 1.4;
  const onX = (pu, pv) => Math.abs(pu) < a + 0.5 && Math.abs(pv) < a + 0.5 && (Math.abs(pu - pv) < th || Math.abs(pu + pv) < th);
  yield* bands(b, PV, cx - (R + 3) * e, cy - (R + 3) * e, cx + (R + 3) * e, cy + (R + 4) * e, (u, v) => {
    const pu = Math.floor((u - cx) / e) + 0.5, pv = Math.floor((v - cy) / e) + 0.5;
    if (onX(pu, pv)) return [...bronze(u, v, 1.3 - 0.35 * (pv / a)), 1];
    if (onX(pu, pv - 1) || onX(pu - 1, pv - 1)) return [4, 2, 1, 0.75];                     // varjo alaoikealle
    if (onX(pu + 1, pv) || onX(pu - 1, pv) || onX(pu, pv + 1)) return [8, 5, 3, 0.6];      // tumma ääriviiva
    return null;
  });
  dither(b, PV, cx - (R + 3) * e, cy - (R + 3) * e, cx + (R + 3) * e, cy + (R + 4) * e);
}
function* bar(b, PV, x0, y0, x1, y1) {   // taitopalkin kouru, pronssiset kymmenykset
  const e = 1 / PV;
  yield* bands(b, PV, x0, y0, x1, y1, (u, v) => {
    const d = Math.min(u - x0, x1 - u, v - y0, y1 - v) / e;
    if (d < 0) return null;
    if (d < 1) return [4, 3, 2, 1];
    if (d < 2) return v - y0 < (y1 - y0) / 2 ? [8, 6, 4, 1] : [74, 56, 38, 1];
    const k = (u - x0) / (x1 - x0) * 10;
    if (Math.abs(k - Math.round(k)) * (x1 - x0) / 10 / e < 0.6 && k > 0.5 && k < 9.5) return [...bronze(u, v, 0.55), 1];
    return [16, 12, 9, 0.95];
  });
  dither(b, PV, x0, y0, x1, y1);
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
    const sl = Array.from({ length: INV_N + CHEST_N }, (_, i) => `<div class="slot${i < HOTBAR_N ? ' hb' : ''}" data-i="${i}"><canvas class="ic"></canvas><span class="n"></span>${i < HOTBAR_N ? '<span class="hk"></span>' : ''}</div>`).join('');
    root.innerHTML = `<div class="panel"><canvas class="bg"></canvas>
      <div class="tabs">${TABS.map((_, i) => `<div class="tab" data-t="${i}"></div>`).join('')}<div class="tab close" title="Sulje (Tab)"></div></div>
      <div class="pg" data-p="0"><div class="view"></div><div class="stats"></div><div class="slots">${sl}</div>
        <div class="bagttl"></div><div class="bagn"></div>
        <div class="info"><canvas class="ic big"></canvas><div class="hd"><div class="nm"></div><div class="kd"></div></div><div class="tg"></div><div class="sp"></div><div class="ds"></div></div>
        <div class="cr"><div class="ttl"></div><div class="recs"></div><div class="det"><canvas class="ic"></canvas><div class="nm"></div><div class="need"></div></div></div>
        <button class="mk"></button><div class="hint"></div>
        <div class="bagttl chttl"></div><div class="bagn chn"></div><button class="mk cb"></button><div class="chtip"></div>
        <div class="qty"><input type="range" min="1" value="1"><span class="qn"></span><button class="mk qok"></button></div></div>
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
    this.bagTtl = $('.bagttl'); this.bagN = $('.bagn'); this.hint = $('.hint');
    this.info = { hd: $('.info .hd'), el: $('.info'), ic: $('.info canvas'), nm: $('.info .nm'), kd: $('.info .kd'), ds: $('.info .ds'), tg: $('.info .tg'), sp: $('.info .sp') };
    this.cr = { el: $('.cr'), ttl: $('.cr .ttl'), recs: $('.cr .recs'), ic: $('.det canvas'), nm: $('.det .nm'), need: $('.det .need') };
    this.btn = $('button.mk');
    this.ch = { ttl: $('.chttl'), n: $('.chn'), tip: $('.chtip'), btn: [...root.querySelectorAll('button.cb')] };
    this.ch.btn.forEach((b) => { b.addEventListener('click', () => this.chestAll()); this.hoverSnd(b); });
    // määrävalitsin (Ctrl + vasen): liukusäädin, määrä ja Ota
    const q = this.qty = { el: $('.qty'), r: $('.qty input'), n: $('.qty .qn'), ok: $('.qty .qok') };
    q.r.addEventListener('input', () => this.txt(q.n, q.r.value, 'n', C.text));
    q.ok.addEventListener('click', () => this.qtyTake());
    q.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.hand = null;
    this.chest = null;
    this.btn.addEventListener('click', () => this.craft());
    this.tabEls.forEach((t) => this.hoverSnd(t));
    this.hoverSnd(this.btn);
    this.tabEls.forEach((t, i) => t.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (t.classList.contains('close')) this.g.toggleInventory(false);   // sulkemisessa soi vetoketju
      else if (i !== this.page) { this.setPage(i); this.snd('klikkaus'); }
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

  // ---------- mitoitus: taidepikseli = CSS-pikseli kuten palkeissa ----------
  layout() {
    const touch = matchMedia('(pointer: coarse)').matches;
    const cw = Math.floor(Math.min(innerWidth * 0.98, innerHeight * 0.98 * W / H));
    const sc = cw / W, ch = Math.round(H * sc);
    if (sc === this.sc && touch === this.touch) return;
    this.sc = sc; this.PV = sc; this.touch = touch;
    this.pages = []; this.icons = {}; this.job = null;
    const fs = (u, min) => Math.max(min, u * sc).toFixed(1) + 'px';
    const st = this.root.style;
    st.setProperty('--fn', fs(4.3, 10.5)); st.setProperty('--fb', fs(5.2, 11.5)); st.setProperty('--fs', fs(3.4, 9));
    st.setProperty('--ft', fs(4.6, 11)); st.setProperty('--fc', fs(4, 9.5));
    const px = (u) => u * sc + 'px';
    this.px = px;
    Object.assign(this.panel.style, { width: cw + 'px', height: ch + 'px' });
    this.bg.size(cw, ch);
    Object.assign(this.bg.c.style, { width: cw + 'px', height: ch + 'px' });
    this.place(this.view, VIEW.x0, VIEW.y0, VIEW.x1 - VIEW.x0, VIEW.y1 - VIEW.y0);
    this.tabEls.forEach((t, i) => {
      if (t.classList.contains('close')) this.place(t, CLOSE_X - 11, CLOSE_Y - 9, 22, 18); else this.place(t, TAB_CX(i) - 30, 2, 60, 15);
    });
    this.slots.forEach((s, i) => {
      const [x, y] = slotPos(i, !!this.chest);
      this.place(s.el, x, y, S, S);
      this.iconCv(s.cv, 14, 1.5, 1.5); s.key = '';
      if (s.hk) { s.hk.style.left = px(1.2); s.hk.style.top = px(0.8); this.txt(s.hk, String(i + 1), 's', C.faint, 0, C.shadow); }
      s.n.style.right = px(1.2); s.n.style.bottom = px(0.6);
    });
    this.iconCv(this.ghost.querySelector('canvas'), 14);
    Object.assign(this.ghost.querySelector('.n').style, { right: px(1.2), bottom: px(0.6) });
    this.placeMode();
    this.place(this.info.el, BAG.x0 + 5, GY + 4 * STEP + 10, BAG.x1 - BAG.x0 - 10, BAG.y1 - (GY + 4 * STEP + 10) - 4);
    this.iconCv(this.info.ic, 20, 0, 1);
    Object.assign(this.info.hd.style, { marginLeft: px(24), minHeight: px(23) });
    this.place(this.cr.el, CRP.x0 + 6, CRP.y0 + 3, CRP.x1 - CRP.x0 - 12, BTN.y0 - CRP.y0 - 6);
    this.iconCv(this.cr.ic, 22);
    this.place(this.btn, BTN.x0, BTN.y0, BTN.x1 - BTN.x0, BTN.y1 - BTN.y0);
    this.place(this.ch.ttl, KT.x0, KT.y0 + 3, KT.x1 - KT.x0, 10);
    this.place(this.ch.n, KT.x0 + 12, KT.y0 + 6, 40, 6); this.ch.n.style.textAlign = 'left';
    this.ch.btn.forEach((b, i) => this.place(b, CB[i].x0, CB[i].y0, CB[i].x1 - CB[i].x0, CB[i].y1 - CB[i].y0));
    this.place(this.ch.tip, 60, KB.y1 + 4, 360, 10);
    this.place(this.stats, VIEW.x0, VIEW.y1 - 12, VIEW.x1 - VIEW.x0, 10);
    this.place(this.hint, CRP.x0, HB.y0 + 1, HB.x0 - CRP.x0 - 6, 26);
    this.buildRecs();
    this.buildPages();
    if (this.open) this.bg.g.putImageData(this.paintPage(this.page), 0, 0);   // koon muutos tyhjentää canvasin
  }

  // tila vaihtuu (reppu / kirstun ikkuna): ruutujen ja repun otsikon paikat
  placeMode() {
    const k = !!this.chest;
    this.slots.forEach((s, i) => { const [x, y] = slotPos(i, k); this.place(s.el, x, y, S, S); });
    if (k) { this.place(this.bagTtl, KB.x0, KB.y0 + 3, KB.x1 - KB.x0, 10); this.place(this.bagN, KB.x0, KB.y0 + 6, KB.x1 - KB.x0 - 12, 6); }
    else { this.place(this.bagTtl, BAG.x0, BAG.y0 + 3, BAG.x1 - BAG.x0, 10); this.place(this.bagN, BAG.x0, GY + 4 * STEP + 1, BAG.x1 - BAG.x0 - 5, 6); }
    this.tabEls.forEach((t) => { if (!t.classList.contains('close')) t.style.display = k ? 'none' : ''; });
    for (const el of [this.view, this.stats, this.info.el, this.hint]) el.style.display = k ? 'none' : '';
  }
  place(el, x, y, w, h) {
    const px = this.px;
    Object.assign(el.style, { left: px(x), top: px(y), width: w != null ? px(w) : '', height: h != null ? px(h) : '' });
  }

  // teksti elementtiin (koko: n tavallinen, b otsikko, t välilehti, s pieni, c määrä)
  txt(el, str, size = 'n', color = C.text, maxWu = 0, shadow = C.shadow) {
    const key = str + '|' + size + '|' + color + '|' + maxWu + '|' + shadow + '|' + this.sc;
    if (el._t === key) return;
    el._t = key;
    el.textContent = str || '';
    el.dataset.f = size;
    el.style.color = color;
    el.style.textShadow = shadow ? `0 1px 0 ${shadow}, 0 0 2px ${shadow}` : 'none';
    if (maxWu) el.style.width = this.px(maxWu);
  }

  // kuvakkeet näytön todellisella tarkkuudella (3D-renderöinti pysyy terävänä myös tarkoilla näytöillä)
  iconCv(cv, u, x, y) {
    const n = Math.max(8, Math.round(u * this.sc)), dpr = Math.min(3, devicePixelRatio || 1);
    cv.width = cv.height = Math.round(n * dpr); cv._k = undefined;
    Object.assign(cv.style, { width: n + 'px', height: n + 'px' });
    if (x != null) Object.assign(cv.style, { left: this.px(x), top: this.px(y) });
  }
  iconImg(k, n) {
    const id = k + n;
    if (!this.icons[id]) {
      const m = itemIcon(k, n); if (m) return (this.icons[id] = m);
      const c = new Canvas(); c.size(n, n);
      c.paint(n / 16, 0, 0, 16, 16, iconPainter(k));
      pixelize(c.d, n, 0, 0, n, n, true); c.flush();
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
    if (unknown) { g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(8,6,4,.8)'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; }
  }

  // ---------- pohjat (generaattorit, jotta taustavalmistelu voi pilkkoa työn) ----------
  *pageJob(p) {
    const b = this.bg, PV = this.PV;
    b.d.fill(0);
    if (!(p === 0 && this.chest)) yield* rule(b, PV, 60, 420, RULE_Y, 0, true);
    yield* closeBtn(b, PV, CLOSE_X, CLOSE_Y);
    if (!(p === 0 && this.chest)) yield* rule(b, PV, TAB_CX(p) - 26, TAB_CX(p) + 26, RULE_Y, 1);
    if (p === 0 && this.chest) {   // kirstun oma ikkuna
      yield* panel(b, PV, KT); yield* panel(b, PV, KB);
      yield* rule(b, PV, KT.x0 + 8, KT.x1 - 8, KT.y0 + 15, 0, true);
      yield* rule(b, PV, KB.x0 + 8, KB.x1 - 8, KB.y0 + 15, 0, true);
      yield* rule(b, PV, KB.x0 + 8, KB.x1 - 8, KHY - 5);
      for (let i = 0; i < INV_N + CHEST_N; i++) { const [x, y] = slotPos(i, true); yield* slot(b, PV, x, y, S); }
      for (const B of CB) yield* button(b, PV, B);
    } else if (p === 0) {
      yield* panel(b, PV, CRP); yield* panel(b, PV, BAG); yield* panel(b, PV, HB, false); yield* panel(b, PV, VIEW, true, false);
      yield* rule(b, PV, CRP.x0 + 8, CRP.x1 - 8, CRP.y0 + 15, 0, true);
      yield* rule(b, PV, BAG.x0 + 8, BAG.x1 - 8, BAG.y0 + 15, 0, true);
      yield* rule(b, PV, BAG.x0 + 8, BAG.x1 - 8, GY + 4 * STEP + 7);
      for (let i = 0; i < 32; i++) { const [x, y] = slotPos(i); yield* slot(b, PV, x, y, S); }
      yield* slot(b, PV, BAG.x0 + 5, GY + 4 * STEP + 10, 21);
      yield* button(b, PV, BTN);
    } else {
      yield* panel(b, PV, BIG);
      if (p === 1) for (let i = 0; i < SKILLS.length; i++) { const [x, y] = this.skillPos(i); yield* bar(b, PV, x, y + 12, x + 170, y + 16); }
      if (p === 2) {
        yield* rule(b, PV, 52, 232, 46); yield* rule(b, PV, 250, 428, 46);
        const keys = Object.keys(ITEMS);
        for (let i = 0; i < keys.length; i++) { const [x, y] = this.findPos(i); yield* slot(b, PV, x, y, S); }
      }
      if (p === 3) for (let i = 0; i < GODS.length; i++) {
        const x = this.cardX(i), awake = this.g.blessed.has(GODS[i].id);
        yield* slot(b, PV, x, 50, 72, 180);
        yield* stone(b, PV, x + 36, 66, 10, 10, awake, i * 3 + 1);
      }
    }
    return new ImageData(new Uint8ClampedArray(b.d), b.w, b.h);
  }
  pageKey(p) { return p + (p === 0 && this.chest ? 'k' : '') + ':' + (p === 3 ? [...this.g.blessed].sort().join() : '') + ':' + this.sc; }
  paintPage(p) {
    const key = this.pageKey(p);
    if (this.pages[p]?.key === key) return this.pages[p].img;
    if (this.job) { this.job = null; }
    const t0 = performance.now(), it = this.pageJob(p);
    let r;
    while (!(r = it.next()).done);
    this.paintMs = performance.now() - t0;
    this.pages[p] = { key, img: r.value };
    return r.value;
  }
  warm() {   // pelin alussa taustalla: kaikki sivut valmiiksi pieninä paloina
    this.layout();
    let p = 0, it = null;
    const step = () => {
      if (this.open) { setTimeout(step, 500); return; }
      const t = performance.now();
      while (performance.now() - t < 6) {
        if (p > 3) return;
        if (this.pages[p]?.key === this.pageKey(p)) { p++; it = null; continue; }
        if (!it) it = this.pageJob(p);
        const r = it.next();
        if (r.done) { this.pages[p] = { key: this.pageKey(p), img: r.value }; p++; it = null; }
      }
      setTimeout(step, 10);
    };
    setTimeout(step, 0);
  }
  skillPos(i) { return [56 + ((i / 4) | 0) * 196, 42 + (i % 4) * 46]; }
  findPos(i) { return [56 + (i % 9) * STEP, 54 + ((i / 9) | 0) * STEP]; }
  cardX(i) { return 52 + i * 76; }

  setPage(p) {
    this.page = p;
    this.bg.g.putImageData(this.paintPage(p), 0, 0);
    this.pgEls.forEach((el, i) => el.classList.toggle('on', i === p));
    this.tabEls.forEach((t, i) => {
      if (t.classList.contains('close')) return;
      t.classList.toggle('on', i === p);
      this.txt(t, TABS[i], 't', i === p ? C.tab : C.tabDim);
    });
    this.render(true);
  }

  buildRecs() {
    this.cr.recs.replaceChildren();
    this.recEls = RECIPES.map((r, i) => {
      const el = document.createElement('div');
      el.className = 'rec';
      el.innerHTML = '<canvas class="ic"></canvas><span class="nm"></span>';
      el.style.height = this.px(13);
      const cv = el.querySelector('canvas');
      this.iconCv(cv, 11);
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.recipe = i; this.render(true); this.snd('klikkaus'); });
      this.hoverSnd(el);
      this.cr.recs.appendChild(el);
      return { el, cv, nm: el.querySelector('.nm'), r };
    });
  }

  buildPages() {
    const [, sk, fd, sd] = this.pgEls, mk = (parent, cls, x, y, w, h) => {
      const el = document.createElement('div'); el.className = cls; parent.appendChild(el); this.place(el, x, y, w, h); return el;
    };
    sk.replaceChildren(); fd.replaceChildren(); sd.replaceChildren();
    SKILLS.forEach((s, i) => {
      const [x, y] = this.skillPos(i);
      this.txt(mk(sk, 'tx', x, y), s[0], 'b', C.head); this.txt(mk(sk, 'tx r', x + 100, y + 1, 70), 'Taso 0', 'n', C.dim);
      this.txt(mk(sk, 'tx', x, y + 18), s[1], 'n', C.dim, 170);
    });
    this.txt(mk(sk, 'tx', 56, 226, 360), 'Taidot karttuvat tekemällä: kaada, louhi, juokse ja laula. (Tulossa myöhemmin.)', 'n', C.faint, 360);
    this.txt(mk(fd, 'tx', 52, 36), 'Esineet ja aineet', 'b', C.head);
    this.findEls = Object.keys(ITEMS).map((k, i) => {
      const [x, y] = this.findPos(i);
      const el = mk(fd, 'slot find', x, y, S, S);
      el.dataset.f = k;
      el.innerHTML = '<canvas class="ic"></canvas>';
      const cv = el.firstChild; this.iconCv(cv, 14, 1.5, 1.5);
      return { k, el, cv };
    });
    this.findInfo = mk(fd, 'tx', 52, 120, 180, 60);
    this.txt(mk(fd, 'tx', 250, 36), 'Reseptit', 'b', C.head);
    this.recipeRows = RECIPES.map((r, i) => {
      const row = mk(fd, 'row', 250, 54 + i * 24, 178, 22);
      row.innerHTML = '<canvas class="ic"></canvas><div class="col"><div class="a"></div><div class="b"></div></div>';
      const cv = row.querySelector('canvas'); this.iconCv(cv, 15);
      return { r, row, cv, a: row.querySelector('.a'), b: row.querySelector('.b') };
    });
    this.godHead = mk(sd, 'tx', 52, 36);
    this.godEls = GODS.map((god, i) => {
      const el = mk(sd, 'card', this.cardX(i) + 3, 80, 66, 150);
      el.innerHTML = '<div class="nm"></div><div class="tt"></div><div class="bl"></div><div class="vs"></div>';
      return { god, nm: el.children[0], tt: el.children[1], bl: el.children[2], vs: el.children[3] };
    });
  }

  // ---------- sisältö ----------
  render(force = false) {
    if (!this.open) return;
    this.layout();
    if (this.page === 0) this.renderBag(force);
    else if (this.page === 2) this.renderFinds();
    else if (this.page === 3) this.renderGods();
  }

  renderBag(force) {
    const inv = this.inv;
    if (force || this.ver !== inv.ver) {
      this.ver = inv.ver;
      const chest = !!this.chest;
      for (let i = INV_N; i < INV_N + CHEST_N; i++) this.slots[i].el.style.display = chest ? '' : 'none';
      this.cr.el.style.display = this.btn.style.display = chest ? 'none' : '';
      for (const el of [this.ch.ttl, this.ch.n, this.ch.tip, ...this.ch.btn]) el.style.display = chest ? '' : 'none';
      if (chest) {
        const used = this.chest.items.filter(Boolean).length;
        this.txt(this.ch.ttl, 'Kirstu', 'b', C.head);
        this.txt(this.ch.n, `${used} / ${CHEST_N}`, 's', C.faint);
        this.txt(this.ch.btn[0], 'Ota kaikki', 's', used ? '#f0d8a8' : '#7a6a58'); this.ch.btn[0].disabled = !used;
        this.txt(this.ch.tip, this.touch ? 'Napauta esinettä ja sitten ruutua'
          : 'Shift + napsautus: pikasiirto  ·  oikea: puolet käteen  ·  Ctrl + vasen: valitse määrä', 's', C.faint);
      }
      Array.from({ length: INV_N + (chest ? CHEST_N : 0) }, (_, i) => inv.at(i)).forEach((s, i) => {
        const S2 = this.slots[i], key = s ? s.k + ':' + s.n : '';
        if (key === S2.key) return;
        this.drawIcon(S2.cv, s?.k);
        S2.key = key;
        this.txt(S2.n, s && (s.n > 1 || ITEMS[s.k].stack > 1) ? String(s.n) : '', 'c', '#f2e6d0', 0, '#000');
      });
      this.txt(this.bagTtl, 'Reppu', 'b', C.head);
      this.txt(this.bagN, `${inv.slots.filter(Boolean).length} / 32`, 's', C.faint);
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
        this.txt(this.cr.nm, ITEMS[r.out].name + (r.n > 1 ? ' ×' + r.n : ''), 'b', C.text);
        this.renderNeed(this.cr.need, r);
        const can = inv.canCraft(r) && !this.making;
        this.btn.disabled = !can;
        this.txt(this.btn, this.making ? 'Valmistetaan…' : 'Valmista', 't', can || this.making ? '#f0d8a8' : '#7a6a58');
      } else {
        this.drawIcon(this.cr.ic, null);
        this.txt(this.cr.nm, '', 'n');
        this.cr.need.replaceChildren(); this.cr.need._need = null; this.cr.need._t = null;
        this.txt(this.cr.need, 'Reseptit avautuvat, kun löydät niiden aineet.', 'n', C.dim);
        this.btn.disabled = true;
        this.txt(this.btn, 'Valmista', 't', '#7a6a58');
      }
      this.txt(this.hint, this.touch ? 'Napauta esinettä ja sitten ruutua · vedä hahmoa pyörittääksesi'
        : 'Napsauta ja vie · raahaa · Shift+napsautus: pikasiirto · oikea: syö · 1–8: pikavalikkoon · vedä hahmoa pyörittääksesi', 's', C.faint);
      this.updStats();
    }
    for (let i = 0; i < INV_N + (this.chest ? CHEST_N : 0); i++) {
      const c = this.slots[i].el.classList;
      c.toggle('sel', this.sel === i);
      c.toggle('src', this.drag?.i === i);
      c.toggle('active', i === this.g.ui.sel);
    }
    this.renderInfo();
  }

  renderNeed(el, r) {
    const inv = this.inv;
    const key = Object.entries(r.need).map(([k, n]) => k + n + ':' + inv.need(k)).join() + this.sc;
    if (el._need === key) return;
    el._need = key; el._t = null;
    el.replaceChildren();
    for (const [k, n] of Object.entries(r.need)) {
      const have = inv.need(k), row = document.createElement('div');
      row.className = 'nd';
      row.innerHTML = '<canvas class="ic"></canvas><span class="a"></span><span class="b"></span>';
      const cv = row.firstChild; this.iconCv(cv, 10);
      this.drawIcon(cv, k);
      this.txt(row.children[1], ITEMS[k].name, 'n', C.text);
      this.txt(row.children[2], `${Math.min(have, 999)} / ${n}`, 'n', have >= n ? C.ok : C.no);
      el.appendChild(row);
    }
  }

  renderInfo() {
    const inv = this.inv, I = this.info;
    const di = this.drag ? this.drag.i : this.hover ?? this.sel;
    let icon = null, nm = '', kd = '', ds = '';
    if (typeof di === 'number' && inv.at(di)) {
      const s = inv.at(di), it = ITEMS[s.k];
      icon = s.k; nm = it.name;
      kd = it.stack > 1 ? `${it.kind} · ${s.n} / ${it.stack}` : it.kind;
      ds = it.desc + (di < HOTBAR_N ? ` Pikavalikossa paikalla ${di + 1}.` : '');
    } else { nm = ''; kd = ''; ds = this.touch ? 'Napauta esinettä nähdäksesi sen tiedot.' : 'Vie osoitin esineen päälle nähdäksesi sen tiedot.'; }
    this.drawIcon(I.ic, icon);
    const w = BAG.x1 - BAG.x0 - 10;
    this.txt(I.nm, nm, 'b', C.text);
    this.txt(I.kd, kd, 'n', C.dim);
    this.txt(I.ds, ds, 'n', icon ? C.text : C.faint, w);
    this.txt(I.tg, icon ? '“' + (ITEMS[icon].tag || '') + '”' : '', 'n', C.dim, w);
    const sk = (icon || '') + '|' + this.sc;
    if (I.sp._k !== sk) {
      I.sp._k = sk; I.sp.replaceChildren();
      if (icon) for (const [a, v, f] of itemStats(icon, FOODS, 30)) {
        const row = document.createElement('div'); row.className = 'st';
        row.innerHTML = '<span class="a"></span><span class="v"></span>' + (f != null ? `<i style="--p:${Math.round(Math.min(1, f) * 100)}%"></i>` : '');
        this.txt(row.children[0], a, 'n', C.dim); this.txt(row.children[1], v, 'n', C.text);
        I.sp.appendChild(row);
      }
    }
    I.el.classList.toggle('empty', !icon);
  }

  renderFinds() {
    const inv = this.inv;
    this.findEls.forEach((f) => this.drawIcon(f.cv, f.k, !inv.found.has(f.k)));
    const h = typeof this.hover === 'string' && this.hover[0] === 'f' ? this.hover.slice(1) : null;
    const n = Object.keys(ITEMS).filter((k) => inv.found.has(k)).length;
    this.txt(this.findInfo, h ? (inv.found.has(h) ? `${ITEMS[h].name} · ${ITEMS[h].kind}. ${ITEMS[h].desc}` : '??? · Et ole vielä löytänyt tätä.')
      : `Löydetty ${n} / ${Object.keys(ITEMS).length}. Vie osoitin esineen päälle.`, 'n', h ? C.text : C.dim, 180);
    this.recipeRows.forEach((R) => {
      const k = inv.knows(R.r);
      this.drawIcon(R.cv, R.r.out, !k);
      this.txt(R.a, k ? ITEMS[R.r.out].name + (R.r.n > 1 ? ' ×' + R.r.n : '') : '???', 'n', k ? C.text : C.faint);
      this.txt(R.b, k ? Object.entries(R.r.need).map(([q, m]) => `${ITEMS[q].name} ${m}`).join(', ')
        : 'Löydä aineet: ' + Object.keys(R.r.need).map((q) => (inv.found.has(q) ? ITEMS[q].name : '???')).join(', '), 's', C.dim, 158);
    });
  }

  renderGods() {
    const B = this.g.blessed;
    if (this.pages[3]?.key !== this.pageKey(3)) this.bg.g.putImageData(this.paintPage(3), 0, 0);
    this.txt(this.godHead, `Herätetyt seidat ${B.size} / ${GODS.length}`, 'b', C.head);
    this.godEls.forEach(({ god, nm, tt, bl, vs }) => {
      const a = B.has(god.id);
      this.txt(nm, god.name, 'b', a ? C.head : C.dim);
      this.txt(tt, god.title, 's', a ? C.dim : C.faint, 66);
      this.txt(bl, a ? god.blessing : 'Seita nukkuu. Etsi se ja herätä haltija, niin saat siunauksen.', 'n', a ? C.text : C.faint, 66);
      this.txt(vs, a ? god.verse.join('\n') : '', 's', C.dim, 66);
    });
  }

  updStats() {
    const p = this.g.player;
    if (!p) return;
    this.txt(this.stats, `Elinvoima ${Math.ceil(p.hp)} / ${p.maxHp}   ·   Kestävyys ${Math.ceil(p.stamina)} / ${p.maxSt}   ·   Kylläisyys ${Math.ceil(p.hunger ?? 100)} / 100`, 's', C.dim);
  }
  frame(dt) {
    this.statT = (this.statT || 0) - dt;
    if (this.page === 0 && this.statT <= 0) { this.statT = 0.25; this.updStats(); }
  }

  // ---------- hahmon esikatselu (main.js piirtää maailman päälle) ----------
  holeRect() { return this.open && this.page === 0 && !this.chest ? this.view.getBoundingClientRect() : null; }

  // ---------- osoitin ----------
  pop(i) {
    const cv = this.slots[i]?.cv;
    if (!cv) return;
    cv.classList.remove('pop'); void cv.offsetWidth; cv.classList.add('pop');
  }
  tick() { this.snd('klikkaus'); }
  // samat äänet kuin päävalikossa: osoitin kohteen päälle = naps (enintään 90 ms välein), painallus = klikkaus
  snd(name) {
    if (name === 'naps') {
      const t = performance.now();
      if (t - (this.lastNaps || 0) < 90) return;
      this.lastNaps = t;
    }
    this.g.sfx.uiSound(name, name === 'naps' ? MENU_VOL.hover : MENU_VOL.press);
  }
  hoverSnd(el) { el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !this.drag) this.snd('naps'); }); }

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
    if (this.qty.i != null) this.closeQty();
    if (this.hand && !this.drag) {   // käsi täynnä: vasen pudottaa, oikea pudottaa yhden
      const i = this.slotFrom(e.clientX, e.clientY);
      if (i != null && (e.button === 0 || e.button === 2)) { e.preventDefault(); this.dropHand(i, e.button === 2); }
      return;
    }
    if (e.button === 2 && !this.drag) {   // hiiren oikea: repussa ruoka syödään, muuten puolet pinosta käteen
      const i = this.slotFrom(e.clientX, e.clientY), s = i != null ? this.inv.at(i) : null, k = s?.k;
      if (!this.chest && i < INV_N && k && FOODS[k]) { e.preventDefault(); if (this.g.eatItem(k, i)) { this.pop(i); this.render(true); } }
      else if (!this.chest && k === 'raakaliha') this.g.eatItem(k, i);
      else if (s) { e.preventDefault(); this.takeToHand(i, s.n > 1 ? Math.ceil(s.n / 2) : 1, e.clientX, e.clientY); }
      return;
    }
    if (e.button !== 0 || this.drag) return;
    const i = this.slotFrom(e.clientX, e.clientY);
    if (i == null) return;
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) { this.openQty(i, e.clientX, e.clientY); return; }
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
    if (h !== this.hover) {
      this.hover = h; this.render();
      if (e.pointerType === 'mouse' && (typeof h === 'number' ? this.inv.at(h) : h != null)) this.snd('naps');
    }
    if (this.press && !this.drag && e.pointerId === this.press.id && Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) > 5 && this.inv.at(this.press.i)) {
      // raahaus alkaa: esine irtoaa ruudusta ja seuraa osoitinta
      const i = this.press.i, s = this.inv.at(i);
      this.drag = { i }; this.sel = null;
      this.drawIcon(this.ghost.querySelector('canvas'), s.k);
      this.txt(this.ghost.querySelector('.n'), s.n > 1 ? String(s.n) : '', 'c', '#f4e8d0', 0, '#120a04');
      this.ghost.classList.add('on');
      this.tick(true);
      this.render();
    }
    if (this.drag || this.hand) Object.assign(this.ghost.style, { left: e.clientX - 7 * this.sc + "px", top: e.clientY - 7 * this.sc + "px" });
  }

  up(e) {
    if (!this.open) return;
    if (this.spin && e.pointerId === this.spin.id) { this.spin = null; this.view.classList.remove('grab'); return; }
    if (this.drag) {
      const j = this.slotFrom(e.clientX, e.clientY), i = this.drag.i;
      this.endDrag(false);
      if (j != null && j !== i) { this.inv.move(i, j); this.pop(j); if (this.inv.at(i)) this.pop(i); this.tick(false); }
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
      if (inv.at(i)) { this.sel = i; this.pop(i); this.tick(true); }
    } else if (this.sel === i) { this.sel = null; this.pop(i); }
    else { const a = this.sel; inv.move(a, i); this.sel = null; this.pop(i); if (inv.at(a)) this.pop(a); this.tick(false); }
    this.render();
  }

  // ---------- kirstu ----------
  setChest(b) {
    this.sel = null; this.endDrag(true);   // käsi palautetaan ennen kuin kirstu vaihtuu
    this.chest = b; this.inv.ext = b ? b.items : null;
    if (this.sc) this.placeMode();
    if (this.open) { this.bg.g.putImageData(this.paintPage(this.page), 0, 0); this.render(true); }
  }
  // Ota kaikki: kirstun sisältö reppuun (ensin repun paikat, sitten pikavalikko)
  chestAll() {
    const inv = this.inv, ch = this.chest;
    if (!ch) return;
    let moved = 0;
    for (let j = 0; j < CHEST_N; j++) if (ch.items[j]) moved += inv.quick(INV_N + j).length;
    if (ch.items.some(Boolean)) this.g.ui.toast('Reppu on täynnä.', 'bad');
    if (moved) this.tick(false);
    this.render(true);
  }

  // ---------- käsi: osa pinosta osoittimessa (oikea = puolet, Ctrl + vasen = valittu määrä) ----------
  showHand(x, y) {
    const h = this.hand;
    if (!h) { if (!this.drag) this.ghost.classList.remove('on'); return; }
    this.drawIcon(this.ghost.querySelector('canvas'), h.k);
    this.txt(this.ghost.querySelector('.n'), h.n > 1 ? String(h.n) : '', 'c', '#f4e8d0', 0, '#120a04');
    this.ghost.classList.add('on');
    if (x != null) Object.assign(this.ghost.style, { left: x - 7 * this.sc + 'px', top: y - 7 * this.sc + 'px' });
  }
  takeToHand(i, n, x, y) {
    const s = this.inv.at(i);
    if (!s || n <= 0) return;
    n = Math.min(n, s.n);
    s.n -= n; if (s.n <= 0) this.inv.put(i, null);
    this.hand = { k: s.k, n, from: i }; this.sel = null;
    this.inv.changed(); this.pop(i); this.tick(true);
    this.showHand(x, y); this.render();
  }
  // käden pudotus ruutuun: tyhjään tai samaan esineeseen (loput jäävät käteen), muuten vaihto; one = vain yksi
  dropHand(i, one = false) {
    const h = this.hand, inv = this.inv, t = inv.at(i), max = ITEMS[h.k]?.stack || 1;
    if (i >= INV_N && !inv.ext) return;
    const n = one ? 1 : h.n;
    if (!t) { inv.put(i, { k: h.k, n }); h.n -= n; }
    else if (t.k === h.k) { const m = Math.min(n, max - t.n); t.n += m; h.n -= m; }
    else if (!one) { inv.put(i, { k: h.k, n: h.n }); this.hand = { k: t.k, n: t.n, from: i }; }
    if (this.hand.n <= 0) this.hand = null;
    inv.changed(); this.pop(i); this.tick(false);
    this.showHand(); this.render();
  }
  // käsi takaisin (ikkunan sulku): lähtöruutuun, sitten reppuun, sitten kirstuun
  returnHand() {
    const h = this.hand; if (!h) return;
    this.hand = null;
    const inv = this.inv, t = inv.at(h.from), max = ITEMS[h.k]?.stack || 1;
    if (!t) { inv.put(h.from, { k: h.k, n: h.n }); h.n = 0; }
    else if (t.k === h.k) { const m = Math.min(h.n, max - t.n); t.n += m; h.n -= m; }
    if (h.n > 0) h.n = inv.add(h.k, h.n);
    if (h.n > 0 && inv.ext) for (let j = 0; j < inv.ext.length && h.n > 0; j++) if (!inv.ext[j]) { inv.ext[j] = { k: h.k, n: h.n }; h.n = 0; }
    inv.changed(); this.showHand();
  }
  openQty(i, x, y) {
    const s = this.inv.at(i), q = this.qty;
    if (!s || s.n < 2) return;
    q.i = i; q.r.max = String(s.n); q.r.value = String(Math.ceil(s.n / 2));
    this.txt(q.n, q.r.value, 'n', C.text); this.txt(q.ok, 'Ota', 's', '#f0d8a8');
    const pr = this.panel.getBoundingClientRect();
    const [sx, sy] = slotPos(i, !!this.chest);
    this.place(q.el, Math.min(sx - 10, W - 92), sy + S + 2, 82, 13);
    q.el.classList.add('on'); this.qtyPos = pr;
    this.tick(true);
  }
  closeQty() { this.qty.el.classList.remove('on'); this.qty.i = null; }
  qtyTake() {
    const q = this.qty, i = q.i;
    if (i == null) return;
    this.closeQty();
    const r = this.qty.el.getBoundingClientRect();
    this.takeToHand(i, +q.r.value, r.left, r.top);
  }

  endDrag(cancel) {
    if (this.drag && cancel) this.pop(this.drag.i);
    this.drag = null;
    if (cancel) { this.returnHand(); this.closeQty?.(); }
    if (!this.hand) this.ghost.classList.remove('on');
  }

  // numeronäppäin inventaarion ollessa auki: kursorin alla oleva esine vaihtaa paikkaa pikavalikon paikan kanssa
  hotkey(n) {
    const i = typeof this.hover === 'number' ? this.hover : this.sel;
    if (i == null || i === n || !this.inv.at(i)) { this.g.ui.selectSlot(n); this.render(); return; }
    this.inv.move(i, n); this.pop(n); if (this.inv.at(i)) this.pop(i);
    this.sel = null; this.tick(false); this.render();
  }

  // Valmistus kestää hetken (2 s, napissa edistymispalkki), joten esineitä ei voi tehdä kerralla valtavia määriä
  craft() {
    const r = RECIPES[this.recipe], inv = this.inv;
    if (!inv.knows(r) || this.making) return;
    if (!inv.hasAll(r.need)) { this.g.ui.toast('Aineet eivät riitä.', 'bad'); return; }
    const T = 2000, t0 = performance.now();
    this.making = { r, t0 };
    this.snd('klikkaus');
    this.g.sfx.uiSound('valmRasahdus', MENU_VOL.craft); this.g.sfx.uiSound('valmSaha', MENU_VOL.craft);   // kaksi kerrosta päällekkäin
    this.render(true);
    const step = () => {
      if (!this.making) return;
      if (!this.open) { this.making = null; this.btn.style.removeProperty('--p'); return; }   // reppu suljettiin: keskeytyy
      const p = Math.min(1, (performance.now() - t0) / T);
      this.btn.style.setProperty('--p', p.toFixed(3));
      if (p < 1) { requestAnimationFrame(step); return; }
      this.making = null;
      this.btn.style.removeProperty('--p');
      this.finishCraft(r);
    };
    requestAnimationFrame(step);
  }

  finishCraft(r) {
    const inv = this.inv;
    if (!inv.hasAll(r.need)) { this.g.ui.toast('Aineet eivät riitä.', 'bad'); this.render(true); return; }
    const at = inv.craft(r);
    if (at < 0) { this.g.ui.toast('Reppu on täynnä.', 'bad'); return; }
    this.pop(at);
    this.g.ui.toast(`Valmistit: ${ITEMS[r.out].name}${r.n > 1 ? ' ×' + r.n : ''}`, 'good');
    this.render(true);
  }
}

// rakennusvalikko (buildui.js) käyttää samoja pikselitaiteen piirtäjiä
export { panel, rule, slot, closeBtn, button, C as UI_COLORS };
