// Kivikirves: low poly -malli pikselitekstuurilla ja raaka kirveenheilautus koko vartalolla.
//
// Malli: pelin ensimmäinen kirves on nopeasti kyhätty: paksu, vähän vino risu kuorineen ja katkaistun oksan tynkineen,
// jonka halkaistuun yläpäähän on lyöty muhkurainen luonnonkivi vinoon. Kivi on lohkottu teräväksi vain muutamalla
// iskulla. Sidontana kuitunarua epätasaisin, vinoin kierroksin ja ristiin kiven yli. Tekstuuri on 64 x 64 px
// pikselitaidetta: kuori halkeamineen ja kahvan kohdalta kulunut vaalea puu, harmaa rae-kivi lohkeamineen, kierretty naru.
//
// Kiinnitys: malli on oikean käden luun lapsi. Varsi kulkee nyrkin läpi rystyslinjan suuntaan (pikkusormesta
// etusormeen = terä ylhäällä), ja terä osoittaa rystysten suuntaan. Luun paikallisakselit on mitattu
// (sormet -X, rystyslinja +Z, kämmen -Y; yksikkö 1,07 cm).
//
// Heilautus: vino puunhakkuuisku kahdella kädellä. Oikea käsi on varressa ylempänä, vasen alempana nupin lähellä.
// Kirves nousee oikean olan yli taakse (rinta kiertyy oikealle ja paino on takajalalla), ylhäällä on hetken jännittynyt
// pito, ja sitten isku kaartaa 45° kallistetussa tasossa oikealta ylhäältä eteen vasemmalle. Osumassa varsi osoittaa
// runkoa kohti, vartalo on kiertynyt vasemmalle ja polvet notkahtavat; terä puree ja liike pysähtyy ennen palautusta.
// Käsivarret ratkaistaan törmäystietoisesti: kyynärpää valitaan niin, ettei käsivarsi mene vartalon tai pään läpi,
// ranne ei taitu liikaa ja kyynärvarren kierto tulee olkapäästä. Vasen käsi kiertyy vapaasti varren ympäri.
import * as THREE from 'three';
import { armIK, bodyFrame, clavicle, rotW } from './fight.js';
import { canvasTex } from './textures.js';

export const SWING_T = 1.5;     // koko heilautus (s): raskas kirves
export const SWING_HIT = 0.92;  // osumahetki
const ss = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// ---------- Tekstuuri ----------
// Ei satunnaiskohinaa: jokainen pikseli tulee harkitusta muodosta (kuoren halkeama, kulunut laikku, lohkeaman
// kaari, narun säie). Valo ylävasemmalta. Muutama harva pilkku on hajautettu kiinteällä hajautusfunktiolla.
const PAL = {
  b: [[38, 31, 25], [60, 49, 39], [84, 70, 56], [108, 93, 75], [134, 118, 96]],             // risun kuori
  w: [[118, 88, 56], [158, 124, 82], [194, 162, 114], [222, 196, 148]],                      // paljas puu
  s: [[42, 42, 40], [66, 64, 60], [90, 88, 82], [116, 112, 104], [144, 140, 130], [184, 178, 166]],   // rae-kivi
  c: [[52, 42, 28], [92, 76, 50], [130, 110, 76], [166, 146, 104], [198, 180, 136]],          // kuitunaru
};
export const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function axeTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    const cl = (k, n) => Math.max(0, Math.min(n - 1, k));
    // --- Risu (x 0-31 = seitsemän tahkoa ympäri, y 0 = yläpää, 64 px = 62 cm) ---
    // Kuori: pystysuorat, katkonaiset halkeamat (tumma rako + vaalea reuna vasemmalla). Kahvan kohdalla (y 36-58)
    // kuori on kulunut pois repaleisena vyönä (kuorta jäänyt kaistaleina), alta vaalea puu tummalla reunalla.
    const top = (x) => 39 + ((hash(x >> 1, 1) * 5) | 0), bot = (x) => 57 - ((hash(x >> 1, 2) * 5) | 0);
    const strip = (x) => hash(x >> 1, 5) < 0.3;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      if (y <= 1 || y >= 62) { put(x, y, PAL.w[y === 1 || y === 62 ? 1 : 2]); continue; }   // katkaisupinnat
      if (!strip(x) && y >= top(x) && y <= bot(x)) {
        const edge = y === top(x) || y === bot(x) || strip((x + 1) % 32) || strip((x + 31) % 32);
        put(x, y, PAL.w[edge ? 0 : (x % 5 === 2 ? 3 : 2)]); continue;
      }
      const off = (hash(x, 3) * 17) | 0, seg = Math.floor((y + off) / 9), sy = (y + off) % 9;
      const crack = x % 4 === 1 && hash(x, seg) < 0.55 && sy > 0 && sy < 7;
      let k = 2 + (x % 4 === 3 ? 1 : 0);
      if (crack) k = 0; else if (x % 4 === 0 && hash((x + 1) % 32, Math.floor((y + ((hash((x + 1) % 32, 3) * 17) | 0)) / 9)) < 0.55) k = 4;
      if (!crack && hash(x + 50, y) < 0.03) k = 1;               // kuoren nystyrät
      put(x, y, PAL.b[cl(k, 5)]);
    }
    // --- Kivi (x 32-63, y 0-31; paikallinen sx 0 = perä, 31 = terä) ---
    // Pyöristynyt harmaa rae-kivi: sävy tummenee perää kohti, rakeina harvat vaaleat ja tummat pilkut.
    // Terä on lohkottu kolmella iskulla: koverat kaaret, joiden reuna tumma ja sisäpinta vaaleampi, särmä vaalea.
    const scars = [[33, 5, 8], [34, 16, 8.5], [33, 27, 7.5]];
    for (let sy = 0; sy < 32; sy++) for (let sx = 0; sx < 32; sx++) {
      let k = sx < 3 ? 2 : 3;
      if (sy < 3 || sy > 28) k = Math.max(1, k - 1);
      const hh = hash(sx + 90, sy + 7);
      if (hh < 0.025) k = Math.max(1, k - 1); else if (hh > 0.965) k = Math.min(5, k + 1);
      for (const [cx, cy, r] of scars) {
        const d = Math.hypot(sx - cx, (sy - cy) * 1.1);
        if (d < r) { k = d > r - 1 ? 1 : (sy - cy) < 0 ? 4 : 3; if (d < r - 1 && hash(sx, sy + 40) < 0.05) k = 5; }
      }
      if (sx === 31) k = 5;
      put(32 + sx, sy, PAL.s[k]);
    }
    // --- Kuitunaru (x 32-63, y 32-63): kierretyt säikeet, kierrosten välissä tumma rako, irtokuituja ---
    for (let ly = 0; ly < 32; ly++) for (let lx = 0; lx < 32; lx++) {
      let k;
      if (ly % 6 === 5) k = 0;
      else { const t = (lx + (ly % 6) * 2) % 5; k = [1, 2, 3, 4, 2][t]; if (ly % 6 === 0) k = Math.max(1, k - 1); }
      if (hash(lx + 7, ly + 77) < 0.04) k = 4;
      put(32 + lx, 32 + ly, PAL.c[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

// ---------- Geometria ----------
// Litteä varjostus: jokainen kolmio omilla kärjillään (fasetoitu, low poly)
export function flatGeo(tris) {
  const pos = [], uv = [];
  for (const [a, b, c] of tris) { pos.push(...a.p, ...b.p, ...c.p); uv.push(...a.uv, ...b.uv, ...c.uv); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// Prisma y-akselin suuntaan: renkaat [y, säde, x-siirto], n sivua; u-alue ja v-alue tekstuurissa (0-1)
export function prism(rings, n, u0, u1, v0, v1, rot = 0) {
  const tris = [], y0 = rings[0][0], y1 = rings[rings.length - 1][0];
  const P = (ri, k) => { const [y, rad, ox = 0, oz = 0] = rings[ri], a = rot + (k / n) * Math.PI * 2; return [ox + Math.cos(a) * rad, y, oz + Math.sin(a) * rad]; };
  const V = (y) => v0 + (v1 - v0) * (y1 - y) / (y1 - y0);
  for (let ri = 0; ri < rings.length - 1; ri++) for (let k = 0; k < n; k++) {
    const ua = u0 + (u1 - u0) * k / n, ub = u0 + (u1 - u0) * (k + 1) / n;
    const a = { p: P(ri, k), uv: [ua, V(rings[ri][0])] }, b = { p: P(ri, k + 1), uv: [ub, V(rings[ri][0])] };
    const c = { p: P(ri + 1, k + 1), uv: [ub, V(rings[ri + 1][0])] }, d = { p: P(ri + 1, k), uv: [ua, V(rings[ri + 1][0])] };
    tris.push([a, c, b], [a, d, c]);
  }
  // päädyt
  for (const [ri, flip] of [[0, true], [rings.length - 1, false]]) {
    const [y, , ox = 0, oz = 0] = rings[ri], cc = { p: [ox, y, oz], uv: [(u0 + u1) / 2, V(y)] };
    for (let k = 0; k < n; k++) { const a = { p: P(ri, k), uv: [u0, V(y)] }, b = { p: P(ri, k + 1), uv: [u1, V(y)] }; tris.push(flip ? [cc, a, b] : [cc, b, a]); }
  }
  return tris;
}
// Kivi: kupera, muhkurainen monitahokas (x = terän suunta, y = varren suunta, z = paksuus), epäsymmetrinen
export function stoneHead() {
  const px = (x) => 0.5 + 0.49 * (x + 0.056) / 0.216;   // u: perä -> terä
  const L = [
    [-0.05, 0.026, 0.021], [-0.056, -0.02, 0.018], [-0.047, 0.022, -0.023], [-0.053, -0.025, -0.019],
    [0.018, 0.041, 0.031], [0.026, -0.036, 0.027], [0.021, 0.037, -0.028], [0.031, -0.041, -0.03],
    [0.09, 0.05, 0.017], [0.096, -0.047, 0.021], [0.086, 0.044, -0.021], [0.1, -0.051, -0.015],
    [0.146, 0.041, 0.003], [0.139, -0.05, -0.002], [0.16, -0.008, 0.001],
  ];
  const v = (i) => ({ p: L[i], uv: [px(L[i][0]), 1 - (0.5 * (L[i][1] + 0.06) / 0.12)] });
  const F = [
    [0, 2, 1], [1, 2, 3],
    [0, 1, 4], [1, 5, 4], [4, 5, 8], [5, 9, 8], [8, 9, 12], [9, 14, 12], [9, 13, 14],
    [2, 6, 3], [3, 6, 7], [6, 10, 7], [7, 10, 11], [10, 12, 11], [11, 12, 14], [11, 14, 13],
    [0, 4, 2], [2, 4, 6], [4, 8, 6], [6, 8, 10], [8, 12, 10],
    [1, 3, 5], [3, 7, 5], [5, 7, 9], [7, 11, 9], [9, 11, 13],
  ];
  return F.map(([a, b, c]) => [v(a), v(b), v(c)]);
}
// Kolmioiden muunnos: kierto z-akselin ympäri (xy-taso), x-akselin ympäri ja siirto
export const xf = (tris, { rz = 0, rx = 0, t = [0, 0, 0] }) => tris.map((tri) => tri.map((q) => {
  let [x, y, z] = q.p;
  [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
  [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
  return { p: [x + t[0], y + t[1], z + t[2]], uv: q.uv };
}));

let _axeGeo = null, _axeMat = null;
export function makeAxe() {
  if (!_axeGeo) {
    const U = (px) => px / 64, Vv = (px) => 1 - px / 64;
    const tris = [];
    // risu: paksu, hieman mutkitteleva, seitsemän tahkoa, päät katkaistu
    tris.push(...prism([[-0.15, 0.021, 0.004, 0.001], [-0.11, 0.024, 0.002, 0], [-0.04, 0.022, -0.002, 0.002], [0.06, 0.021, 0, -0.002],
      [0.16, 0.023, 0.005, 0], [0.25, 0.021, 0.007, 0.002], [0.34, 0.023, 0.004, 0], [0.44, 0.021, 0.001, -0.001], [0.47, 0.018, 0.002, 0]], 7, U(0), U(32), Vv(0), Vv(64) + 0.001, 0.2));
    // katkaistun oksan tynkä
    tris.push(...xf(prism([[0, 0.009], [0.03, 0.008], [0.034, 0.006]], 5, U(0), U(8), Vv(14), Vv(20)), { rz: 1.1, rx: -0.5, t: [0.004, 0.2, 0] }));
    // kivi lyötynä halkioon vinoon
    tris.push(...xf(stoneHead(), { rz: -0.14, rx: 0.06, t: [0.004, 0.39, 0] }));
    // narukierrokset: epätasaiset ja vinot terän ala- ja yläpuolella
    tris.push(...xf(prism([[-0.012, 0.025], [0.012, 0.026]], 7, U(32), U(64), Vv(32), Vv(44), 0.5), { rz: 0.18, rx: 0.1, t: [0.004, 0.335, 0] }));
    tris.push(...xf(prism([[-0.008, 0.024], [0.008, 0.024]], 7, U(32), U(64), Vv(44), Vv(52), 0.9), { rz: -0.12, rx: -0.15, t: [0.004, 0.31, 0] }));
    tris.push(...xf(prism([[-0.011, 0.024], [0.011, 0.023]], 7, U(32), U(64), Vv(52), Vv(64), 0.2), { rz: -0.22, rx: 0.12, t: [0.003, 0.442, 0] }));
    // ristiin kiven yli: litteät narut, jotka kiertävät kiven ja varren
    for (const [rz, dx] of [[0.75, 0.0], [-0.75, 0.002]]) {
      const strap = prism([[-0.062, 0.006], [0.062, 0.006]], 4, U(32), U(64), Vv(32), Vv(40), 0.785).map((tr) => tr.map((q) => ({ p: [q.p[0], q.p[1], q.p[2] * 5.6], uv: q.uv })));
      tris.push(...xf(strap, { rz, t: [dx + 0.006, 0.39, 0] }));
    }
    _axeGeo = flatGeo(tris);
    _axeMat = new THREE.MeshLambertMaterial({ map: axeTexture(), flatShading: true, side: THREE.DoubleSide });
  }
  const m = new THREE.Mesh(_axeGeo, _axeMat);
  m.castShadow = true;
  m.name = 'kivikirves';
  return m;
}

// Kiinnitys oikean käden luuhun: nyrkin aukko (mitattu luun yksiköissä), varsi +Z, terä -X
const GRIP = new THREE.Vector3(-8.6, -3.2, 0.2);
const AXE_BASIS = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
// Kädessä pidettävä työkalu (kirves, nuija): sama ote, varsi mallin +Y
export function attachTool(rp, hand, key, make) {
  rp.tools = rp.tools || {};
  if (rp.tools[key]) return rp.tools[key];
  const m = make();
  const s = new THREE.Vector3(); hand.getWorldScale(s);   // mallin koko metreinä maailmassa
  m.position.copy(GRIP);
  m.quaternion.setFromRotationMatrix(AXE_BASIS);
  m.scale.setScalar(1 / s.x);
  hand.add(m);
  rp.tools[key] = m;
  return m;
}

// ---------- Heilautus ----------
const _H = new THREE.Vector3(), _Eg = new THREE.Vector3(), _C = new THREE.Vector3(), _G = new THREE.Vector3(), _A = new THREE.Vector3();
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _ql = new THREE.Quaternion(), _pq = new THREE.Quaternion();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const HL = new THREE.Vector3(0, 0, 1), XL = new THREE.Vector3(-1, 0, 0);   // oikean käden paikallinen varsi / terä
const slerpV = (out, a, b, t) => { const ang = a.angleTo(b); if (ang < 1e-4) return out.copy(a); const s = Math.sin(ang); return out.copy(a).multiplyScalar(Math.sin((1 - t) * ang) / s).addScaledVector(b, Math.sin(t * ang) / s); };

// Vaiheet ajan funktiona.
// p = liikkeen kohta: 0 = valmiusasento edessä, 1 = kirves oikean olan takana, 2 = osuma edessä rungon
// korkeudella, 2.3 = terä painunut. lean = vartalon nojaus (+ eteen), coil = kierto (+ oikealle taakse),
// dip = polvinotkahdus, drive = painonsiirto (-1 taakse ... +1 eteen), w = paino animaatioon nähden.
// Nopeus on lähes jatkuva: iskun loppuvauhti 0,96 * 0,7 / 0,2 = 3,4 p/s ja puraisun alkuvauhti 2 * 0,35 / 0,25 = 2,8 p/s,
// joten osumassa ei ole äkkipysähdystä, vaan terä hidastuu tasaisesti nollaan.
const RAISE = 0.6, HOLD = 0.72, IMPACT = SWING_HIT, BITE = 1.17, STRIKE = IMPACT - HOLD, BITE_P = 0.35;
export function swingPhase(t) {
  let p, lean, coil, dip, drive, w = 1;
  if (t < RAISE) {
    const u = ss(t / RAISE);
    p = u; lean = -0.06 * u; coil = 0.45 * u; dip = 0.02 * u; drive = -0.45 * u; w = ss(t / 0.25);
  } else if (t < HOLD) {
    const u = ss((t - RAISE) / (HOLD - RAISE));
    p = 1 + 0.04 * u; lean = -0.06 - 0.03 * u; coil = 0.45 + 0.04 * u; dip = 0.02; drive = -0.45;   // jännitys ylhäällä
  } else if (t < IMPACT) {
    const x = (t - HOLD) / STRIKE, a = 0.35 * x * x + 0.65 * ss(x);      // kiihtyy; loppunopeus 0,7 x²:n nopeudesta
    p = 1.04 + 0.96 * a; lean = -0.09 + 0.33 * ss(x); coil = 0.49 - 0.79 * ss(x); dip = 0.02 + 0.06 * ss(x); drive = -0.45 + 1.4 * ss(x);
  } else if (t < BITE) {
    const x = (t - IMPACT) / (BITE - IMPACT), e = 1 - (1 - x) * (1 - x);   // hidastuu tasaisesti nollaan
    p = 2 + BITE_P * e; lean = 0.24 + 0.04 * e; coil = -0.3 - 0.05 * e; dip = 0.08 + 0.03 * e; drive = 0.95;
  } else {
    const x = ss((t - BITE) / (SWING_T - BITE));
    p = 2 + BITE_P; lean = 0.28 * (1 - x); coil = -0.35 * (1 - x); dip = 0.11 * (1 - x); drive = 0.95 * (1 - x); w = 1 - x;
  }
  return { p, lean, coil, dip, drive, w };
}
export const swingDrive = (t) => swingPhase(t).drive;
export const swingDip = (t) => { const P = swingPhase(t); return P.dip; };

// Vartalo (ennen käsiä): rot = rotateBoneAboutSide hahmon juuren suhteen. Kierto y-akselin ympäri positiivisena kääntää
// rintaa vasemmalle, joten coil (+ = oikealle) käännetään (mitattu: ennen nosto käänsi rintaa 32° väärään suuntaan).
export function swingBody(rp, rot, t) {
  const P = swingPhase(t), tw = -P.coil * P.w, ln = P.lean * P.w;
  if (rp.sp2) { rot(rp.sp2, tw * 0.45, 0, 1, 0); rot(rp.sp2, ln * 0.55); rp.sp2.updateMatrixWorld(true); }
  if (rp.sp3) { rot(rp.sp3, tw * 0.55, 0, 1, 0); rot(rp.sp3, ln * 0.45); rp.sp3.updateMatrixWorld(true); }
  if (rp.neck) { rot(rp.neck, -tw * 0.85, 0, 1, 0); rot(rp.neck, -ln * 0.7); rp.neck.updateMatrixWorld(true); }
}

// Avainasennot hartioiden keskipisteen M ja vartalon akseleiden suhteen: kahvan keskikohta (kätten välissä)
// [eteen, ylös, sivulle (+ oikealle)] ja varren suunta kädestä terää kohti [eteen, ylös, sivulle].
// Puunhakkuu: kirves nousee oikean olan taakse pään sivulle (ei pään yli), ja isku tulee vinosti ylhäältä
// oikealta alas eteen rungon korkeudelle. Kädet pysyvät koko liikkeen ajan pään edessä tai sivulla ja hartioiden
// alapuolella, eivätkä käsivarret ojennu aivan suoriksi.
const KEYS = [
  { c: [0.32, -0.3, 0.05], h: [0.5, 0.8, 0.2] },        // 0 valmius: kirves vinosti pystyssä edessä
  { c: [0.34, 0.1, 0.17], h: [-0.58, 0.58, 0.58] },     // 1 nosto: kädet oikean olan edessä, terä olan takana
  { c: [0.36, -0.06, 0.18], h: [0.12, 0.7, 0.7] },      //   puolivälissä kirves kaartaa oikealta
  { c: [0.3, -0.28, -0.1], h: [0.96, -0.17, -0.17] },    // 2 osuma: kädet edessä vyötärön yläpuolella, varsi kohti runkoa
  { c: [0.27, -0.34, -0.15], h: [0.84, -0.39, -0.39] }, // 2.3 puraisu: terä painuu runkoon
];
// Varren suunnat ovat samassa 45° kallistetussa iskutasossa (normaali oikealle-alas): nosto 135° oikealle taakse,
// puoliväli 80°, osuma 10° vasemmalle ja puraisu 25°. Terä on koko ajan tason suuntainen, joten se osuu runkoon
// vasemmalle alaviistoon, ja oikea kyynärvarsi on osumassa lähes rystysten suuntainen (ranne suorana).
function pose(p, F) {
  // p -> kahden avainasennon väli; nosto (0-1) kulkee kaarena kasvojen edestä, isku (1-2) pystykirveen kautta
  let A, B, s;
  if (p <= 1) { A = KEYS[0]; B = KEYS[1]; s = p; }
  else if (p <= 1.5) { A = KEYS[1]; B = KEYS[2]; s = (p - 1) / 0.5; }
  else if (p <= 2) { A = KEYS[2]; B = KEYS[3]; s = (p - 1.5) / 0.5; }
  else { A = KEYS[3]; B = KEYS[4]; s = Math.min(1, (p - 2) / BITE_P); }
  const V = (a, out) => out.copy(F.FB).multiplyScalar(a[0]).addScaledVector(F.U, a[1]).addScaledVector(F.side, a[2]);
  // Kädet kiertävät hartioiden ympäri: suunta pyöritetään ja etäisyys muutetaan erikseen. Suora viiva veisi kädet
  // olkapäiden viereen, jolloin kyynärpää taittuisi ja IK:n ratkaisu kääntyisi kesken iskun.
  V(A.c, _C); V(B.c, _v);
  const ra = _C.length(), rb = _v.length();
  slerpV(_C, _C.clone().normalize(), _v.normalize(), s).multiplyScalar(ra + (rb - ra) * s);
  slerpV(_H, V(A.h, _v).normalize(), V(B.h, _v2).normalize(), s);
  _C.add(F.M);
  // terä iskun suuntaan: iskutason normaali N = nostoasennon varsi x osuman varsi, ja terä = N x varsi. Kierto
  // on kiinteä, joten terä johtaa iskua eikä voi napsahtaa toisin päin kesken liikkeen.
  V(KEYS[1].h, _v).normalize(); V(KEYS[3].h, _v2).normalize();
  _A.crossVectors(_v, _v2).normalize();
  _Eg.crossVectors(_A, _H);
  if (_Eg.lengthSq() < 1e-6) _Eg.crossVectors(F.U, _H);
  _Eg.normalize();
}


// ---------- Vartalon muoto käsivarsien törmäyksiin ----------
// Mitattu hahmon skinnatusta verkosta lepoasennossa hartioiden keskipisteen M ja vartalon akseleiden suhteen.
// Vartalo = elliptinen sylinteri lantion luusta kaulan luuhun: [korkeus M:stä, keskikohta eteen, puolisyvyys, puolileveys].
// Akseli seuraa nojausta, ja poikkileikkauksen kierto liukuu lantion suunnasta rinnan suuntaan (vartalon kierto).
// Pää on ellipsoidi. Hartioiden kohdalla leveys on kapeampi, koska olkavarsi kiinnittyy siihen.
const HIP_Y = -0.573, NECK_Y = 0.058;
const TORSO = [
  [0.05, 0.02, 0.1, 0.12], [0.0, -0.01, 0.135, 0.16], [-0.1, -0.01, 0.15, 0.175], [-0.2, 0.0, 0.14, 0.17],
  [-0.3, -0.03, 0.13, 0.16], [-0.45, -0.03, 0.13, 0.16], [-0.6, -0.03, 0.16, 0.2], [-0.78, -0.02, 0.15, 0.2],
];
const HEAD_C = 0.085, HEAD_R = [0.13, 0.15, 0.1];   // pään keskikohta pään luun yläpuolella; säteet eteen, ylös, sivulle
const _hv = new THREE.Vector3(), _hs = new THREE.Vector3(), _hf = new THREE.Vector3(), _hw = new THREE.Vector3();
function makeHull(rp, F, facing) {
  if (!rp.axHB) { const f = (n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; }; rp.axHB = [f('_hip'), f('_neck'), f('_head')]; }
  const [hb, nb, hd] = rp.axHB;
  if (!hb || !nb || !hd) return null;
  const hip = hb.getWorldPosition(new THREE.Vector3()), neck = nb.getWorldPosition(new THREE.Vector3());
  const A = neck.clone().sub(hip), len = A.length(); A.normalize();
  const head = hd.getWorldPosition(new THREE.Vector3()); head.y += HEAD_C;
  const s0 = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing)).cross(F.U).normalize();   // lantion oikea
  return { hip, A, len, head, s0, s1: F.side.clone(), F };
}
// Tunkeutuma (m, > 0 = sisällä) pisteelle p, jonka säde on r; out = ulospäin työntävä suunta
function hullPen(H, p, r, out) {
  let best = -1;
  _hv.subVectors(p, H.hip);
  const s = _hv.dot(H.A) / H.len, yr = HIP_Y + s * (NECK_Y - HIP_Y);
  if (yr > TORSO[TORSO.length - 1][0] && yr < TORSO[0][0]) {
    let i = 0; while (TORSO[i + 1][0] > yr) i++;
    const a = TORSO[i], b = TORSO[i + 1], k = (a[0] - yr) / (a[0] - b[0]);
    const cf = a[1] + (b[1] - a[1]) * k, hd = a[2] + (b[2] - a[2]) * k + r, hw = a[3] + (b[3] - a[3]) * k + r;
    const w = Math.min(1, Math.max(0, s));
    _hs.copy(H.s0).lerp(H.s1, w); _hs.addScaledVector(H.A, -_hs.dot(H.A)).normalize();
    _hf.crossVectors(H.A, _hs);
    const lf = _hv.dot(_hf) - cf, ls = _hv.dot(_hs), e = Math.hypot(lf / hd, ls / hw);
    if (e < 1) {
      best = (1 - e) * Math.min(hd, hw);
      if (out) out.copy(_hf).multiplyScalar(lf / (hd * hd)).addScaledVector(_hs, ls / (hw * hw)).normalize();
    }
  }
  _hw.subVectors(p, H.head);
  const F = H.F, x = _hw.dot(F.FB) / (HEAD_R[0] + r), y = _hw.dot(F.U) / (HEAD_R[1] + r), z = _hw.dot(F.side) / (HEAD_R[2] + r);
  const e = Math.hypot(x, y, z);
  if (e < 1) {
    const d = (1 - e) * (HEAD_R[2] + r);
    if (d > best) { best = d; if (out) out.copy(F.FB).multiplyScalar(x).addScaledVector(F.U, y).addScaledVector(F.side, z).normalize(); }
  }
  return best;
}
// Käsivarren törmäyskustannus, kun kyynärpää on E: olkavarsi 40 %:sta alkaen (olkapää on kiinni vartalossa) ja kyynärvarsi
const _sp = new THREE.Vector3();
function armCost(H, S, E, W) {
  let c = 0;
  for (let k = 0; k <= 4; k++) { const d = hullPen(H, _sp.lerpVectors(S, E, 0.4 + 0.15 * k), 0.05); if (d > 0) c += d * d; }
  for (let k = 0; k <= 5; k++) { const d = hullPen(H, _sp.lerpVectors(E, W, 0.2 * k), 0.042); if (d > 0) c += d * d; }
  return c;
}
// Kyynärpään kiertokulma olkapää-ranne-akselin ympäri: valitaan kulma, jolla käsivarsi ei mene vartalon sisään ja joka on
// lähinnä toivottua suuntaa (pole). Haku 10° välein ja tarkennus 2,5° välein.
const _du = new THREE.Vector3(), _dv = new THREE.Vector3(), _dd = new THREE.Vector3(), _dE = new THREE.Vector3(), _db = new THREE.Vector3();
const SW_C = new Float32Array(36), SW_T = new Float64Array(36);
function swivel(H, S, W, la, lb, pole, fdir) {
  _dd.subVectors(W, S);
  const dist = Math.min(Math.max(_dd.length(), Math.abs(la - lb) + 0.02), (la + lb) * 0.998); _dd.normalize();
  const cosA = (la * la + dist * dist - lb * lb) / (2 * la * dist), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _du.copy(pole).addScaledVector(_dd, -pole.dot(_dd));
  if (_du.lengthSq() < 1e-8) _du.set(0, -1, 0).addScaledVector(_dd, -_dd.y);
  _du.normalize(); _dv.crossVectors(_dd, _du);
  const cost = (phi) => {
    _db.copy(_du).multiplyScalar(Math.cos(phi)).addScaledVector(_dv, Math.sin(phi));
    _dE.copy(S).addScaledVector(_dd, la * cosA).addScaledVector(_db, la * sinA);
    // 2 cm tunkeutuma ~ 1; ranteen taivutus yli 25°: 45° = 0,4; luontevasta suunnasta 90° = 0,6; kyynärpää olkapään
    // tasolla tai yli (kanansiipi) 10 cm = 1
    _sp.subVectors(W, _dE).normalize();
    const wb = Math.max(0, 0.906 - _sp.dot(fdir));
    const hi = Math.max(0, _dE.y - S.y + 0.06);
    return armCost(H, S, _dE, W) * 2500 + wb * 2.2 + (1 - Math.cos(phi)) * 0.6 + hi * 10;
  };
  // kustannus 10° välein; kutsuja lisää kyynärvarren todellisen kierron ja valitsee
  for (let k = 0; k < 36; k++) SW_C[k] = cost(k * Math.PI / 18);
  return SW_C;
}

// Vasemman käden paikalliset akselit mitataan kerran sormien luista (oikealle ne on mitattu käsin, ks. yllä)
function leftAxes(rp, hand) {
  if (rp.lhAx) return rp.lhAx;
  const find = (re) => { let b = null; hand.traverse((o) => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
  const mid = find(/middle_01/), idx = find(/index_01/), pk = find(/pinky_01/);
  if (!mid || !idx || !pk) return null;
  const f = mid.position.clone().normalize(), k = idx.position.clone().sub(pk.position);
  k.addScaledVector(f, -k.dot(f)).normalize();
  const palm = new THREE.Vector3().crossVectors(f, k).normalize();        // peilikuva oikean käden kämmenestä
  rp.lhAx = { f, k, palm, grip: f.clone().multiplyScalar(8.6).addScaledVector(palm, 3.2) };
  return rp.lhAx;
}

// Käsivarsi kohti annettua käden asentoa (Rw maailmassa) kuten oikea käsi:
// 1) Kyynärpää valitaan niin, että kyynärvarsi osoittaa käden suuntaan (ihannepiste = ranne - sormien suunta *
//    kyynärvarren pituus). Muuten ranne joutuisi taittumaan, kun käden asento tulee kirveestä.
// 2) Käden kierto kyynärvarren akselin ympäri (pronaatio) jaetaan pitkin kyynärvartta kuten oikeassa kädessä:
//    kyynärvarren luuhun 35 % (kyynärpään iho kiertyy vähän) ja sen kiertoluuhun lisäksi 30 % (keskivarsi 65 %).
//    Käsi saa loput 35 % kyynärvarteen nähden, jolloin ranteen iho seuraa kiertoluuta eikä kierry ohueksi. Aiemmin
//    80 % meni kyynärpäähän, ja iho kiertyi siinä jopa 95°. Ranteeseen jää taivutus, enintään WRIST_MAX.
const LO_TW = 0.35, MID_TW = 0.3;
const WRIST_MAX = 0.75, POLE_RATE = 9; // ranteen taivutus enintään noin 35°; kyynärpään suunnan muutos rad/s
let _swT = 0;
const _hv2 = new THREE.Vector3(), _pa = new THREE.Vector3(), _pb = new THREE.Vector3(), _pc = new THREE.Vector3(), _hq = new THREE.Quaternion(), _hq2 = new THREE.Quaternion(), _ha = new THREE.Vector3();
const _sq0 = new THREE.Quaternion(), _sq1 = new THREE.Quaternion(), _tq1 = new THREE.Quaternion(), _tq2 = new THREE.Quaternion(), _tax = new THREE.Vector3();
// Käden kierto kyynärvarren akselin ympäri lepoasentoon nähden (rad), kun käden maailma-asento on Rw
function twistOf(lo, hand, Rw, rest) {
  lo.getWorldQuaternion(_tq1);
  const D = _tq2.copy(_tq1).invert().multiply(Rw).multiply(_tq1.copy(rest).invert());
  _tax.copy(hand.position).normalize();
  if (D.w < 0) { D.x = -D.x; D.y = -D.y; D.z = -D.z; D.w = -D.w; }
  return 2 * Math.atan2(D.x * _tax.x + D.y * _tax.y + D.z * _tax.z, D.w);
}
function placeArm(up, lo, hand, tw, wrist, Rw, fingers, rest, F, sd, dev, low, H) {
  lo.getWorldPosition(_pa); hand.getWorldPosition(_pb);
  const lb = _pa.distanceTo(_pb);
  up.getWorldPosition(_pc);
  // kyynärvarren suunta: rystysten suunta käännettynä varren suuntaan ranteen kyynärpoikkeaman verran (dev, rad):
  // iskussa ranne kääntyy pikkusormen puolelle, jolloin varsi jatkaa käsien linjaa
  _hv2.copy(fingers).applyQuaternion(Rw).normalize().addScaledVector(_H, Math.tan(dev)).normalize();
  // luonteva kyynärpään suunta: alas ja vähän ulos; iskussa ja osumassa alas, taakse ja ulos (kohti lantiota)
  const pole = _pa.copy(F.U).multiplyScalar(-1).addScaledVector(F.side, 0.45 * sd).addScaledVector(F.FB, -0.1).normalize();
  if (low > 0) pole.multiplyScalar(1 - low).addScaledVector(_pb.copy(F.U).multiplyScalar(-0.85).addScaledVector(F.FB, -0.3).addScaledVector(F.side, 0.35 * sd).normalize(), low);
  pole.normalize();
  // kyynärpää valitaan: ei vartalon tai pään läpi, ranne korkeintaan vähän taittunut, muuten luontevin suunta
  // Lisäksi kyynärvarren kierto mitataan oikeasti ratkaisemalla käsivarsi jokaiselle ehdokkaalle: kun kyynärpää kääntyy,
  // koko käsivarsi kiertyy olkapäästä, jolloin kyynärvarren ei tarvitse kiertyä (mitattu ennen: 115-155° osumassa,
  // ihmisellä ääriraja noin 80° kumpaankin suuntaan).
  if (H) {
    const C0 = swivel(H, _pc, wrist, _pc.distanceTo(lo.getWorldPosition(_pb)), lb, pole, _hv2);
    let mn = Infinity; for (let k = 0; k < 36; k++) mn = Math.min(mn, C0[k]);
    _sq0.copy(up.quaternion); _sq1.copy(lo.quaternion);
    // edellisen kuvan kyynärpään suunta: pieni kustannus muutokselle, ettei valinta hypi ehdokkaiden välillä
    const sp0 = up.userData.swPole, prevOk = sp0 && _swT - sp0.t > 0 && _swT - sp0.t < 0.1;
    const total = (ph) => {
      _pa.copy(_du).multiplyScalar(Math.cos(ph)).addScaledVector(_dv, Math.sin(ph));
      up.quaternion.copy(_sq0); lo.quaternion.copy(_sq1); up.updateMatrixWorld(true);
      armIK(up, lo, hand, wrist, _pa);
      const th = Math.abs(twistOf(lo, hand, Rw, rest));
      const k = ((Math.round(ph * 18 / Math.PI) % 36) + 36) % 36;
      return C0[k] + Math.max(0, th - 1.0) ** 2 * 3 + th * 0.12 + (prevOk ? (1 - _pa.dot(sp0.p)) * 0.8 : 0);
    };
    const TT = SW_T; let best = Infinity, bk = 0;
    for (let k = 0; k < 36; k++) {
      TT[k] = C0[k] > mn + 1.2 ? Infinity : total(k * Math.PI / 18);
      if (TT[k] < best) { best = TT[k]; bk = k; }
    }
    // hienosäätö paraabelilla naapureiden kautta (10° askel ilman tätä näkyy nykäyksinä)
    const km = (bk + 35) % 36, kp = (bk + 1) % 36;
    const cm = Number.isFinite(TT[km]) ? TT[km] : total(km * Math.PI / 18), cp = Number.isFinite(TT[kp]) ? TT[kp] : total(kp * Math.PI / 18);
    const den = cm - 2 * best + cp;
    const off = den > 1e-6 ? Math.max(-0.5, Math.min(0.5, 0.5 * (cm - cp) / den)) : 0;
    up.quaternion.copy(_sq0); lo.quaternion.copy(_sq1); up.updateMatrixWorld(true);
    const ph = (bk + off) * Math.PI / 18;
    pole.copy(_du).multiplyScalar(Math.cos(ph)).addScaledVector(_dv, Math.sin(ph)).normalize();
  }
  // kyynärpään suunnan kääntymisnopeus rajataan: kun käsi lähes suoristuu alaslyönnissä, suunta voi muuten kääntyä
  // yhdessä kuvassa ja koko olkavarsi pyörähtää (mitattu 154°/kuva)
  const st = up.userData.swPole, dt = _swT - (st ? st.t : -1);
  if (st && dt > 0 && dt < 0.1) {
    const ang = st.p.angleTo(pole), mx = POLE_RATE * dt;
    if (ang > mx) {
      _ha.crossVectors(st.p, pole); if (_ha.lengthSq() < 1e-8) _ha.copy(F.U);
      pole.copy(st.p).applyAxisAngle(_ha.normalize(), mx);
    }
  }
  if (st) { st.p.copy(pole); st.t = _swT; } else up.userData.swPole = { p: pole.clone(), t: _swT };
  armIK(up, lo, hand, wrist, pole);
  // käden haluttu paikallinen asento ja sen kierto kyynärvarren akselin ympäri lepoasentoon nähden
  lo.getWorldQuaternion(_hq);
  const L = _hq2.copy(_hq).invert().multiply(Rw);
  const D = _hq.copy(L).multiply(_hq2.copy(rest).invert());
  _ha.copy(hand.position).normalize();
  if (D.w < 0) { D.x = -D.x; D.y = -D.y; D.z = -D.z; D.w = -D.w; }
  const th = 2 * Math.atan2(D.x * _ha.x + D.y * _ha.y + D.z * _ha.z, D.w);
  lo.quaternion.multiply(_hq.setFromAxisAngle(_ha, LO_TW * th));
  lo.updateMatrixWorld(true);
  if (tw) { tw.quaternion.premultiply(_hq.setFromAxisAngle(_ha, MID_TW * th)); tw.updateMatrixWorld(true); }
  lo.getWorldQuaternion(_hq);
  hand.quaternion.copy(_hq.invert().multiply(Rw));
  // ranteen raja: taivutus (ja jäljelle jäänyt kierto) lepoasentoon nähden enintään WRIST_MAX; yli menevä osa jää
  // kirveen asennosta pois (kirves kääntyy kädessä luonnollisemmaksi, ranne ei väänny mahdottomaksi)
  const R0 = _hq2.setFromAxisAngle(_ha, (1 - LO_TW) * th).multiply(rest);
  const ang = hand.quaternion.angleTo(R0);
  if (ang > WRIST_MAX) hand.quaternion.copy(R0.clone().slerp(hand.quaternion, WRIST_MAX / ang));
  hand.updateMatrixWorld(true);
  return [ang, th];
}

export function swingArms(rp, facing, t, hand, handL) {
  const P = swingPhase(t);
  if (P.w < 0.005) return;
  _swT = t;
  const B = rp.runBones, up = B[8], lo = B[9], upL = B[6], loL = B[7];
  if (!up || !lo || !hand) return;
  const tws = rp.laTw || [];
  const save = [up, lo, hand, upL, loL, handL, tws[0], tws[1]].map((b) => b && b.quaternion.clone());
  for (const i of [6, 7, 8, 9]) if (B[i]) B[i].quaternion.copy(rp.runBase[i]);
  B[8].parent.updateMatrixWorld(true); B[6].parent.updateMatrixWorld(true);
  let F = bodyFrame(rp, facing);
  pose(P.p, F);
  // olkapäät seuraavat käsiä: kohoavat kun kädet ovat pään korkeudella, työntyvät eteen kun kädet ovat edessä
  const hu = _v.subVectors(_C, F.M).dot(F.U), hf = _v.dot(F.FB);
  const lift = P.w * Math.min(1, Math.max(0, (hu + 0.1) / 0.45)), fwd = P.w * Math.min(1, Math.max(0, hf / 0.4));
  clavicle(rp, 1, F, lift * 0.6, fwd * 0.45); clavicle(rp, 0, F, lift * 0.5, fwd * 0.45);   // maltillisesti: iso nosto venytti hartian ihoa
  B[8].parent.updateMatrixWorld(true); B[6].parent.updateMatrixWorld(true);
  F = bodyFrame(rp, facing);
  pose(P.p, F);
  // kädet vartalon ulkopuolelle: jos ote osuisi vartaloon tai päähän, kahvan keskikohtaa työnnetään ulos
  const Hl = makeHull(rp, F, facing);
  if (Hl) for (let it = 0; it < 4; it++) {
    let moved = false;
    for (const o of [0.06, -0.06]) {
      const d = hullPen(Hl, _v.copy(_C).addScaledVector(_H, o), 0.055, _v2);
      if (d > 0) { _C.addScaledVector(_v2, d + 0.005); moved = true; }
    }
    if (!moved) break;
  }
  const sc = new THREE.Vector3(); hand.getWorldScale(sc);
  if (!rp.laTw) { const f = (n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; }; rp.laTw = [f('_lowerarm_twist_l'), f('_lowerarm_twist_r')]; }
  // oikea käsi: kirves on käden lapsi, joten käden asento = kirveen asento (terä Eg, varsi H)
  _m1.makeBasis(_Eg, _H, _v.crossVectors(_Eg, _H));
  _m2.makeBasis(XL, HL, _v2.crossVectors(XL, HL));
  _q.setFromRotationMatrix(_m1.multiply(_m2.transpose()));
  // ote: oikea 6 cm keskikohdan yläpuolella, vasen 6 cm alapuolella; ranne = ote - nyrkin keskipiste
  _G.copy(_C).addScaledVector(_H, 0.06);
  const wr = _G.clone().sub(_v.copy(GRIP).multiplyScalar(sc.x).applyQuaternion(_q));
  const dev = P.p < 1.2 ? 0.2 : P.p < 2 ? 0.2 + 0.3 * ss((P.p - 1.2) / 0.8) : 0.5 + 0.05 * Math.min(1, P.p - 2);   // kyynärpoikkeama enintään noin 30°
  const low = P.p < 1.45 ? 0 : P.p < 1.85 ? ss((P.p - 1.45) / 0.4) : 1;
  placeArm(up, lo, hand, rp.laTw[1], wr, _q, XL, save[2], F, 1, dev, low, Hl);
  // vasen käsi: sormet kiertävät vartta samaan suuntaan kuin oikealla, etusormi terää kohti, kämmen vastakkain
  const ax = handL && leftAxes(rp, handL);
  if (upL && loL && ax) {
    const fW = _v.copy(XL).applyQuaternion(_q);                           // oikean käden sormien suunta maailmassa
    // Vasen käsi voi kiertyä varren ympäri vapaasti (nyrkki puristaa pyöreää vartta missä kulmassa tahansa). Kierto
    // valitaan niin, että rystyset osoittavat poispäin vasemmasta olkapäästä: kyynärvarsi tulee silloin käden jatkeeksi,
    // eikä ranne joudu taittumaan. Enintään 70° vastakkaisesta otteesta.
    upL.getWorldPosition(_pb); _pb.subVectors(_C, _pb); _pb.addScaledVector(_H, -_pb.dot(_H));
    const hx = _pa.crossVectors(_H, fW), psi = Math.max(-1.2, Math.min(1.2, Math.atan2(_pb.dot(hx), _pb.dot(fW))));
    fW.applyAxisAngle(_H, psi);
    _m1.makeBasis(fW.clone(), _H, _v2.crossVectors(fW, _H).normalize());
    _m2.makeBasis(ax.f, ax.k, new THREE.Vector3().crossVectors(ax.f, ax.k).normalize());
    _ql.setFromRotationMatrix(_m1.multiply(_m2.transpose()));
    const sl = new THREE.Vector3(); handL.getWorldScale(sl);
    _G.copy(_C).addScaledVector(_H, -0.06);
    const wl = _G.clone().sub(ax.grip.clone().multiplyScalar(sl.x).applyQuaternion(_ql));
    placeArm(upL, loL, handL, rp.laTw[0], wl, _ql, ax.f, save[5], F, -1, dev, low, Hl);
  }
  // sekoitus animaatioon
  [up, lo, hand, upL, loL, handL, tws[0], tws[1]].forEach((b, i) => { if (!b) return; const r = b.quaternion.clone(); b.quaternion.copy(save[i]).slerp(r, P.w); b.updateMatrixWorld(true); });
}
