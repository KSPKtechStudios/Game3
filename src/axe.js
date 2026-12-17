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

// Kiinnitys oikean käden luuhun: nyrkin aukko (mitattu luun yksiköissä), rystyslinja +Z, sormet -X.
// Varsi kulkee nyrkissä vinosti kämmenen poikki (etusormen tyvestä kämmenen ulkosyrjälle) kuten oikeassa
// vasaraotteessa: terän pää kallistuu GRIP_TILT verran sormien suuntaan. Ilman tätä varsi oli tasan kohtisuorassa
// kyynärvarteen, ja osumassa ranteen olisi pitänyt taipua noin 54° sivulle, jolloin kädet kiertyivät solmuun.
const GRIP = new THREE.Vector3(-8.6, -3.2, 0.2);
const GRIP_TILT = 0.3;
// työkalun akselit käden akseleista: tf = terän suunta, tk = varren suunta
const toolAxes = (f, k) => ({ tf: f.clone().multiplyScalar(Math.cos(GRIP_TILT)).addScaledVector(k, -Math.sin(GRIP_TILT)).normalize(),
  tk: k.clone().multiplyScalar(Math.cos(GRIP_TILT)).addScaledVector(f, Math.sin(GRIP_TILT)).normalize() });
const RT = toolAxes(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1));
const AXE_BASIS = new THREE.Matrix4().makeBasis(RT.tf, RT.tk, new THREE.Vector3().crossVectors(RT.tf, RT.tk).normalize());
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
    p = 1.04 + 0.96 * a; lean = -0.09 + 0.33 * ss(x); coil = 0.49 - 0.64 * ss(x); dip = 0.02 + 0.06 * ss(x); drive = -0.45 + 1.4 * ss(x);
  } else if (t < BITE) {
    const x = (t - IMPACT) / (BITE - IMPACT), e = 1 - (1 - x) * (1 - x);   // hidastuu tasaisesti nollaan
    p = 2 + BITE_P * e; lean = 0.24 + 0.04 * e; coil = -0.15 - 0.05 * e; dip = 0.08 + 0.03 * e; drive = 0.95;
  } else {
    const x = ss((t - BITE) / (SWING_T - BITE));
    p = 2 + BITE_P + (1 - BITE_P) * ss(x / 0.8); lean = 0.28 * (1 - x); coil = -0.2 * (1 - x); dip = 0.11 * (1 - x); drive = 0.95 * (1 - x); w = 1 - x;
    // palautus: oikea käsi kantaa kirveen IK:lla lantion viereen ja sekoittuu animaatioon vasta lopussa; vasen päästää
    // irti heti. Luiden kierron sekoitus suoraan veisi ristissä olevan käden lyhintä tietä vartalon läpi (mitattu 18 cm).
    return { p, lean, coil, dip, drive, w, wR: 1 - ss((x - 0.65) / 0.35), wL: 1 - ss(x / 0.55), x };
  }
  return { p, lean, coil, dip, drive, w, wR: w, wL: w, x: 0 };
}
export const swingDrive = (t) => swingPhase(t).drive;
export const swingDip = (t) => { const P = swingPhase(t); return P.dip; };

// Vartalo (ennen käsiä): rot = rotateBoneAboutSide hahmon juuren suhteen. Kierto y-akselin ympäri positiivisena kääntää
// rintaa vasemmalle, joten coil (+ = oikealle) käännetään (mitattu: ennen nosto käänsi rintaa 32° väärään suuntaan).
// Peilatussa iskussa myös perusasennon vinous peilataan: kirves oikeassa kädessä hartialinja on valmiiksi hieman
// kääntynyt (oikea olka edempänä). Ilman korjausta peilatussa osumassa vasen olka oli vain 4 cm edempänä, kun
// tavallisessa iskussa oikea on 12 cm edempänä, ja alempi oikea käsi jäi koukkuun kyynärpää pystyssä.
const _sbL = new THREE.Vector3(), _sbR = new THREE.Vector3();
export function swingBody(rp, rot, t, mir = false, facing = null) {
  const P = swingPhase(t), ln = P.lean * P.w;
  let tw = -P.coil * P.w * (mir ? -1 : 1);
  if (mir && facing !== null && rp.runBones?.[6] && rp.runBones?.[8]) {
    rp.runBones[6].getWorldPosition(_sbL); rp.runBones[8].getWorldPosition(_sbR);
    const sx = _sbR.x - _sbL.x, sz = _sbR.z - _sbL.z;
    // rinnan suunta = sivu x ylös; kulma katsesuuntaan nähden (+ = vasemmalle, kuten kierto y-akselin ympäri)
    const fx = sz, fz = -sx, ax = Math.sin(facing), az = Math.cos(facing);
    let a0 = Math.atan2(az * fx - ax * fz, ax * fx + az * fz);
    if (Math.cos(a0) < 0) a0 = Math.atan2(-(az * fx - ax * fz), -(ax * fx + az * fz));
    tw -= 2 * Math.max(-0.25, Math.min(0.25, a0)) * P.w;
  }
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
  { c: [0.34, 0.1, 0.17], h: [-0.83, 0.39, 0.39] },     // 1 nosto: kädet oikean olan edessä, kirves olan päällä taakse
  { c: [0.36, -0.06, 0.18], h: [0.12, 0.7, 0.7] },      //   puolivälissä kirves kaartaa oikealta
  { c: [0.42, -0.33, 0.03], h: [0.9, -0.2, -0.38] },   // 2 osuma: kädet edessä vyötärön yläpuolella, varsi kohti runkoa
  { c: [0.4, -0.38, -0.01], h: [0.84, -0.3, -0.45] },   // 2.3 puraisu: terä painuu runkoon
  { c: [0.1, -0.52, 0.25], h: [0.75, 0.34, -0.56], fixed: true },   // 3 lepo: kirves oikeassa kädessä lantion vieressä (ei peilata)
];
// Varren suunnat ovat samassa 45° kallistetussa iskutasossa (normaali oikealle-alas): nosto 155° oikealle taakse
// (kirves lähes vaakana olan päällä, ranne peukalon puolelle kuten oikeasti), puoliväli 80°, osuma 22° vasemmalle ja
// puraisu 35°. Terä on koko ajan tason suuntainen, joten se osuu runkoon
// vasemmalle alaviistoon, ja ylempi kyynärvarsi on osumassa lähes rystysten suuntainen (ranne suorana).
// Peilattu isku (vasemman olan yli, vasen käsi ylempänä): sivusuunnat ja vartalon kierto käännetään.
function pose(p, F, ms = 1) {
  // p -> kahden avainasennon väli; nosto (0-1) kulkee kaarena kasvojen edestä, isku (1-2) pystykirveen kautta
  let A, B, s;
  if (p <= 1) { A = KEYS[0]; B = KEYS[1]; s = p; }
  else if (p <= 1.5) { A = KEYS[1]; B = KEYS[2]; s = (p - 1) / 0.5; }
  else if (p <= 2) { A = KEYS[2]; B = KEYS[3]; s = (p - 1.5) / 0.5; }
  else if (p <= 2 + BITE_P) { A = KEYS[3]; B = KEYS[4]; s = (p - 2) / BITE_P; }
  else { A = KEYS[4]; B = KEYS[5]; s = Math.min(1, (p - 2 - BITE_P) / (1 - BITE_P)); }
  const mA = A.fixed ? 1 : ms, mB = B.fixed ? 1 : ms;
  const V = (a, out, m = ms) => out.copy(F.FB).multiplyScalar(a[0]).addScaledVector(F.U, a[1]).addScaledVector(F.side, a[2] * m);
  // Kädet kiertävät hartioiden ympäri: suunta pyöritetään ja etäisyys muutetaan erikseen. Suora viiva veisi kädet
  // olkapäiden viereen, jolloin kyynärpää taittuisi ja IK:n ratkaisu kääntyisi kesken iskun.
  V(A.c, _C, mA); V(B.c, _v, mB);
  const ra = _C.length(), rb = _v.length();
  slerpV(_C, _C.clone().normalize(), _v.normalize(), s).multiplyScalar(ra + (rb - ra) * s);
  slerpV(_H, V(A.h, _v, mA).normalize(), V(B.h, _v2, mB).normalize(), s);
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
function swivel(H, S, W, la, lb, pole, fdir, low = 0) {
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
    // iskun loppuosassa olkavarsi ei nouse lähes vaakaan (kyynärpää alle 20 cm olkapään alapuolella)
    const hi2 = low * Math.max(0, _dE.y - S.y + 0.2);
    return armCost(H, S, _dE, W) * 2500 + wb * 2.2 + (1 - Math.cos(phi)) * 0.6 + hi * 30 + hi2 * 12;
  };
  // kustannus 10° välein; kutsuja lisää kyynärvarren todellisen kierron ja valitsee
  for (let k = 0; k < 36; k++) SW_C[k] = cost(k * Math.PI / 18);
  return SW_C;
}

const RAX = { f: XL, k: HL, palm: new THREE.Vector3(0, -1, 0), grip: GRIP, ...RT };   // oikean käden akselit (mitattu käsin)
// Vasemman käden paikalliset akselit mitataan kerran sormien luista (oikealle ne on mitattu käsin, ks. yllä)
function leftAxes(rp, hand) {
  if (rp.lhAx) return rp.lhAx;
  const find = (re) => { let b = null; hand.traverse((o) => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
  const mid = find(/middle_01/), idx = find(/index_01/), pk = find(/pinky_01/);
  if (!mid || !idx || !pk) return null;
  const f = mid.position.clone().normalize(), k = idx.position.clone().sub(pk.position);
  k.addScaledVector(f, -k.dot(f)).normalize();
  const palm = new THREE.Vector3().crossVectors(f, k).normalize();        // peilikuva oikean käden kämmenestä
  rp.lhAx = { f, k, palm, grip: f.clone().multiplyScalar(8.6).addScaledVector(palm, 3.2), ...toolAxes(f, k) };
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
// Ranteen taivutuksen kustannus anatomisten rajojen mukaan. dev > 0 = kyynärpoikkeama (pikkusormen puolelle),
// < 0 = värttinäpoikkeama; flex > 0 = koukistus kämmenen puolelle, < 0 = ojennus. Luontevat rajat: kyynär 25°,
// värttinä 12°, koukistus 40°, ojennus 35° (ääriliike noin 35 / 20 / 70 / 60°). Mitattu ennen: kyynärpoikkeama
// 32-40° koko iskun ajan ja alemmassa kädessä lisäksi 34° ojennus, mikä näytti taittuneelta ranteelta.
const _wf = new THREE.Vector3(), _wd = new THREE.Vector3(), _wk = new THREE.Vector3(), _wp = new THREE.Vector3(), _we = new THREE.Vector3();
function bendCost(dev, flex) {
  const o = Math.max(0, dev - 0.44) + Math.max(0, -0.21 - dev) + Math.max(0, flex - 0.7) + Math.max(0, -0.6 - flex);
  return o * o * 14 + (dev * dev + flex * flex) * 0.35;
}
function bendOf(fa, Rw, axes) {
  _wd.copy(axes.f).applyQuaternion(Rw).normalize();
  _wk.copy(axes.k).applyQuaternion(Rw).normalize();
  _wp.copy(axes.palm).applyQuaternion(Rw).normalize();
  const x = fa.dot(_wd);
  return [Math.atan2(fa.dot(_wk), x), Math.atan2(-fa.dot(_wp), x)];
}
function wristBend(lo, wrist, Rw, axes) {
  lo.getWorldPosition(_we); _wf.subVectors(wrist, _we).normalize();
  const [d, f] = bendOf(_wf, Rw, axes);
  return bendCost(d, f);
}
// Ranteen jäännöskulma (taivutus ja kyynärvarteen jakamatta jäänyt kierto), jota ranteen raja mittaa placeArmissa
const _rq1 = new THREE.Quaternion(), _rq2 = new THREE.Quaternion(), _rq3 = new THREE.Quaternion(), _rax = new THREE.Vector3();
function residualAng(lo, hand, Rw, rest) {
  lo.getWorldQuaternion(_rq1);
  const L = _rq2.copy(_rq1).invert().multiply(Rw);                      // paikallinen ilman kyynärvarren kiertoa
  const D = _rq1.copy(L).multiply(_rq3.copy(rest).invert());
  _rax.copy(hand.position).normalize();
  if (D.w < 0) { D.x = -D.x; D.y = -D.y; D.z = -D.z; D.w = -D.w; }
  const th = 2 * Math.atan2(D.x * _rax.x + D.y * _rax.y + D.z * _rax.z, D.w);
  const Ln = _rq1.setFromAxisAngle(_rax, -LO_TW * th).multiply(L);
  return Ln.angleTo(_rq3.setFromAxisAngle(_rax, (1 - LO_TW) * th).multiply(rest));
}
const residualCost = (a) => Math.max(0, a - 0.6) ** 2 * 12 + a * 0.15;
const _sq0 = new THREE.Quaternion(), _sq1 = new THREE.Quaternion(), _tq1 = new THREE.Quaternion(), _tq2 = new THREE.Quaternion(), _tax = new THREE.Vector3();
// Käden kierto kyynärvarren akselin ympäri lepoasentoon nähden (rad), kun käden maailma-asento on Rw
function twistOf(lo, hand, Rw, rest) {
  lo.getWorldQuaternion(_tq1);
  const D = _tq2.copy(_tq1).invert().multiply(Rw).multiply(_tq1.copy(rest).invert());
  _tax.copy(hand.position).normalize();
  if (D.w < 0) { D.x = -D.x; D.y = -D.y; D.z = -D.z; D.w = -D.w; }
  return 2 * Math.atan2(D.x * _tax.x + D.y * _tax.y + D.z * _tax.z, D.w);
}
// Ranteen anatomiset rajat suunnittain: kyynärpoikkeama 30°, värttinäpoikkeama 15°, ojennus 45°, koukistus 57°.
// Jos käden asento ylittää rajan, kättä käännetään niin, että kyynärvarsi näkyy käden koordinaatistossa rajan kohdalla
// (pienin kierto). Mitattu ennen: ylemmän käden kyynärpoikkeama osumassa 35-41°, mikä näytti taittuneelta ranteelta.
const DEV_MAX = 0.52, RAD_MAX = 0.26, EXT_MAX = 0.79, FLEX_MAX = 1.0;
const _cq = new THREE.Quaternion(), _cq2 = new THREE.Quaternion(), _cv = new THREE.Vector3(), _cv2 = new THREE.Vector3(), _ce = new THREE.Vector3();
function clampWrist(lo, hand, axes) {
  lo.getWorldPosition(_ce); hand.getWorldPosition(_cv); _cv.sub(_ce).normalize();       // kyynärvarsi maailmassa
  hand.getWorldQuaternion(_cq);
  _cv.applyQuaternion(_cq2.copy(_cq).invert());                                        // käden koordinaatistossa
  const x = _cv.dot(axes.f);
  if (x <= 0.05) return;
  const dev = Math.atan2(_cv.dot(axes.k), x), flex = Math.atan2(-_cv.dot(axes.palm), x);
  const d2 = Math.max(-RAD_MAX, Math.min(DEV_MAX, dev)), f2 = Math.max(-EXT_MAX, Math.min(FLEX_MAX, flex));
  if (d2 === dev && f2 === flex) return;
  _cv.normalize();
  _cv2.copy(axes.f).addScaledVector(axes.k, Math.tan(d2)).addScaledVector(axes.palm, -Math.tan(f2)).normalize();
  _cq2.setFromUnitVectors(_cv, _cv2).invert();
  _cq.multiply(_cq2);                                                                  // uusi käden maailma-asento
  lo.getWorldQuaternion(_cq2);
  hand.quaternion.copy(_cq2.invert().multiply(_cq));
  hand.updateMatrixWorld(true);
}
function placeArm(up, lo, hand, tw, wrist, Rw, axes, rest, F, sd, dev, low, H, G) {
  const fingers = axes.f;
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
    const C0 = swivel(H, _pc, wrist, _pc.distanceTo(lo.getWorldPosition(_pb)), lb, pole, _hv2, low);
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
      return C0[k] + Math.max(0, th - 1.0) ** 2 * 3 + th * 0.12 + (prevOk ? (1 - _pa.dot(sp0.p)) * 0.8 : 0) + wristBend(lo, wrist, Rw, axes) + residualCost(residualAng(lo, hand, Rw, rest));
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
  const q0 = up.quaternion.clone(), q1 = lo.quaternion.clone(), q2 = tw ? tw.quaternion.clone() : null;
  const solve = (target) => {
    armIK(up, lo, hand, target, pole);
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
    clampWrist(lo, hand, axes);
    return ang;
  };
  solve(wrist);
  // Kun ranteen raja kääntää kättä, nyrkki kiertyy ranteen ympäri pois otteen kohdalta (mitattu: alempi käsi irtosi
  // varresta). Ranteen paikkaa siirretään virheen verran ja ratkaistaan uudelleen, jotta nyrkki pysyy varressa.
  if (G) {
    for (let it = 0; it < 2; it++) {
      _we.copy(axes.grip); hand.localToWorld(_we);
      _wf.subVectors(G, _we);
      if (_wf.lengthSq() < 1.6e-5) break;
      up.quaternion.copy(q0); lo.quaternion.copy(q1); if (tw) { tw.quaternion.copy(q2); tw.updateMatrixWorld(true); }
      up.updateMatrixWorld(true);
      wrist = wrist.clone().add(_wf);
      solve(wrist);
    }
  }
}

// Käden asento, kun sormet osoittavat suuntaan fW ja rystyslinja (pikkusormesta etusormeen) varren suuntaan H
const _hm1 = new THREE.Matrix4(), _hm2 = new THREE.Matrix4(), _hv3 = new THREE.Vector3();
function handQ(out, axes, fW, H) {
  _hm1.makeBasis(fW, H, _hv3.crossVectors(fW, H).normalize());
  _hm2.makeBasis(axes.tf, axes.tk, new THREE.Vector3().crossVectors(axes.tf, axes.tk).normalize());
  return out.setFromRotationMatrix(_hm1.multiply(_hm2.transpose()));
}

// Kirves on aina oikean käden lapsi. Peilatussa iskussa sitä kantaa vasen käsi: silloin sen paikallinen asento lasketaan
// vasemman käden otteesta (u = 0) ja sekoitetaan oikean käden otteeseen (u = 1), jolloin kädenvaihto on pehmeä eikä
// kirves nytkähdä (ennen mitattu 20° hyppy). Oikean käden ote voi olla myös alempana: off = siirtymä varren suuntaan (m),
// eli ote liukuu varressa.
const _tm1 = new THREE.Matrix4(), _tm2 = new THREE.Matrix4(), _tp = new THREE.Vector3(), _tqa = new THREE.Quaternion(), _tsc = new THREE.Vector3();
function placeTools(rp, hand, handL, u, off, roll = 0, corr = null) {
  if (!rp.tools) return;
  for (const k in rp.tools) {
    const m = rp.tools[k];
    if (m.parent !== hand) hand.add(m);
    m.position.copy(GRIP).addScaledVector(corr ? _tp.copy(RT.tk).applyQuaternion(corr) : RT.tk, off * m.scale.x);
    m.quaternion.setFromRotationMatrix(AXE_BASIS);
    // käsi kiertynyt varren ympäri roll verran: kirves kierretään takaisin, jotta terä pysyy iskun suunnassa
    if (Math.abs(roll) > 1e-4) m.quaternion.premultiply(_tqa.setFromAxisAngle(RT.tk, -roll));
    // corr = käden todellisesta asennosta haluttuun: kirves pysyy iskun asennossa, vaikka ranteen raja kääntää kättä
    if (corr) m.quaternion.premultiply(corr);
    if (u < 0.999 && handL) {
      const ax = leftAxes(rp, handL);
      _hm1.makeBasis(ax.tf, ax.tk, _hv3.crossVectors(ax.tf, ax.tk).normalize()).setPosition(ax.grip);
      _tm1.multiplyMatrices(handL.matrixWorld, _hm1);                   // kirves vasemmassa kädessä (maailma, mittakaava käden)
      _tm2.copy(hand.matrixWorld).invert().multiply(_tm1);              // oikean käden paikallisena
      _tm2.decompose(_tp, _tqa, _tsc);
      m.position.lerp(_tp, 1 - u);
      m.quaternion.slerp(_tqa, 1 - u);
    }
  }
  rp.toolsMoved = u < 0.999 || off > 1e-4 || Math.abs(roll) > 1e-4 || !!corr;
}
// Heilautuksen keskeytyessä kirves palautetaan oikeaan käteen tavalliseen otteeseen
export function restoreTools(rp) {
  if (!rp.toolsMoved || !rp.tools) return;
  let h = null; rp.model.traverse((o) => { if (!h && o.isBone && o.name.endsWith('_hand_r')) h = o; });
  if (h) placeTools(rp, h, null, 1, 0);
}

export function swingArms(rp, facing, t, hand, handL, mir = false) {
  const P = swingPhase(t);
  if (Math.max(P.wR, P.wL) < 0.005) { if (rp.toolsMoved) placeTools(rp, hand, handL, 1, 0); return; }
  _swT = t;
  const ms = mir ? -1 : 1;
  const B = rp.runBones, up = B[8], lo = B[9], upL = B[6], loL = B[7];
  if (!up || !lo || !hand || !upL || !loL || !handL) return;
  const axL = leftAxes(rp, handL);
  if (!axL) return;
  const tws = rp.laTw || [];
  const save = [up, lo, hand, upL, loL, handL, tws[0], tws[1]].map((b) => b && b.quaternion.clone());
  for (const i of [6, 7, 8, 9]) if (B[i]) B[i].quaternion.copy(rp.runBase[i]);
  B[8].parent.updateMatrixWorld(true); B[6].parent.updateMatrixWorld(true);
  let F = bodyFrame(rp, facing);
  pose(P.p, F, ms);
  // olkapäät seuraavat käsiä: kohoavat kun kädet ovat pään korkeudella, työntyvät eteen kun kädet ovat edessä
  const hu = _v.subVectors(_C, F.M).dot(F.U), hf = _v.dot(F.FB);
  const lift = P.w * Math.min(1, Math.max(0, (hu + 0.1) / 0.45)), fwd = P.w * Math.min(1, Math.max(0, hf / 0.4));
  clavicle(rp, 1, F, lift * (mir ? 0.5 : 0.6), fwd * 0.45); clavicle(rp, 0, F, lift * (mir ? 0.6 : 0.5), fwd * 0.45);   // maltillisesti: iso nosto venytti hartian ihoa
  B[8].parent.updateMatrixWorld(true); B[6].parent.updateMatrixWorld(true);
  F = bodyFrame(rp, facing);
  pose(P.p, F, ms);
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
  if (!rp.laTw) { const f = (n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; }; rp.laTw = [f('_lowerarm_twist_l'), f('_lowerarm_twist_r')]; }
  const sr = new THREE.Vector3(); hand.getWorldScale(sr);
  const sl = new THREE.Vector3(); handL.getWorldScale(sl);
  const R = { up, lo, hand, tw: rp.laTw[1], axes: RAX, rest: save[2], sd: 1, sc: sr.x };
  const L = { up: upL, lo: loL, hand: handL, tw: rp.laTw[0], axes: axL, rest: save[5], sd: -1, sc: sl.x };
  // Kirvestä kantaa aina oikea käsi. Peilatussa iskussa (vasemman olan yli) se on alempana varressa, ja vasen käsi
  // on ylempänä. Ennen kirves vaihtoi kättä kahdesti, ja kummassakin vaihdossa toisen käden kierto lukittiin
  // kirveeseen: puraisussa oikea olkavarsi nousi vaakaan kasvojen eteen ja käsi meni mutkalle.
  const recov = t >= BITE;
  // Kätten väli varressa: 12 cm nostossa, iskussa ylempi käsi liukuu alemman viereen (7 cm) kuten oikeassa hakkuussa.
  const gap = recov ? 0.07 : 0.12 - 0.05 * ss((P.p - 1.5) / 0.45);
  // peilatussa iskussa oikean käden ote liukuu alussa alas ja palautuksessa takaisin tavalliseen kohtaan
  const mw = !mir ? 0 : recov ? 1 - ss(P.x) : Math.min(1, P.w);
  const gOff = gap * mw;
  const dev = P.p < 1.2 ? 0.2 : P.p < 2 ? 0.2 + 0.3 * ss((P.p - 1.2) / 0.8) : 0.5 + 0.05 * Math.min(1, P.p - 2);   // kyynärpoikkeama enintään noin 30°
  const low = P.p < 1.45 ? 0 : P.p < 1.85 ? ss((P.p - 1.45) / 0.4) : 1;
  // Käden kierto varren ympäri (nyrkki puristaa pyöreää vartta missä kulmassa tahansa): haetaan kierto, jolla ranne
  // taipuu ja kyynärvarsi kiertyy mahdollisimman vähän. Ea = terän suunta, Ha = varren suunta, G = otteen kohta.
  const rollSearch = (A, Ea, Ha, G, key) => {
    const st = A.up.userData[key], prevOk = st && t - st.t > 0 && t - st.t < 0.1;
    const sp0 = A.up.userData.swPole;
    // peilatun iskun kantava käsi on alempi: sen kierto haetaan luontevalla kyynärpäällä (alas, taakse ja ulos), muuten
    // haku jäi edellisen kuvan ylös nousseeseen kyynärpäähän
    const nat = _pa.copy(F.U).multiplyScalar(-0.85).addScaledVector(F.FB, -0.3).addScaledVector(F.side, 0.35 * A.sd).normalize();
    const poleG = key === 'swPsiP' ? nat : sp0 ? sp0.p : nat.copy(F.U).negate().addScaledVector(F.side, 0.45 * A.sd).normalize();
    _sq0.copy(A.up.quaternion); _sq1.copy(A.lo.quaternion);
    const tryPsi = (ps) => {
      _v.copy(Ea).applyAxisAngle(Ha, ps);
      handQ(_ql, A.axes, _v, Ha);
      _v2.copy(G).sub(_v.copy(A.axes.grip).multiplyScalar(A.sc).applyQuaternion(_ql));
      A.up.quaternion.copy(_sq0); A.lo.quaternion.copy(_sq1); A.up.updateMatrixWorld(true);
      armIK(A.up, A.lo, A.hand, _v2, poleG);
      A.lo.getWorldPosition(_pb); _pc.subVectors(_v2, _pb).normalize();
      const [d, f] = bendOf(_pc, _ql, A.axes);
      const th = Math.abs(twistOf(A.lo, A.hand, _ql, A.rest));
      return bendCost(d, f) + residualCost(residualAng(A.lo, A.hand, _ql, A.rest)) + Math.max(0, th - 1.0) ** 2 * 3 + th * 0.12 + (prevOk ? (ps - st.p) ** 2 * 0.6 : 0) + ps * ps * 0.03;
    };
    let best = Infinity, bp = 0;
    for (let k = -15; k <= 15; k++) { const c = tryPsi(k * 0.2); if (c < best) { best = c; bp = k * 0.2; } }
    for (const d of [-0.1, -0.05, 0.05, 0.1]) { const c = tryPsi(bp + d); if (c < best) { best = c; bp += d; } }
    if (prevOk) bp = st.p + Math.max(-6 * (t - st.t), Math.min(6 * (t - st.t), bp - st.p));   // enintään 6 rad/s
    A.up.quaternion.copy(_sq0); A.lo.quaternion.copy(_sq1); A.up.updateMatrixWorld(true);
    A.up.userData[key] = { p: bp, t };
    return bp;
  };
  // kantava (oikea) käsi: ote 6 cm keskikohdan yläpuolella, peilatussa iskussa välin verran alempana
  _G.copy(_C).addScaledVector(_H, 0.06 - gOff);
  let psiR = 0;
  if (mw > 0.001) psiR = rollSearch(R, _Eg.clone(), _H.clone(), _G.clone(), 'swPsiP') * mw;
  if (psiR) _Eg.applyAxisAngle(_H, psiR);
  handQ(_q, R.axes, _Eg, _H);
  const qWant = _q.clone();
  const wp = _G.clone().sub(_v.copy(R.axes.grip).multiplyScalar(R.sc).applyQuaternion(_q));
  placeArm(R.up, R.lo, R.hand, R.tw, wp, _q, R.axes, R.rest, F, R.sd, dev, low, Hl, _G.clone());
  // vasen käsi tarttuu varteen siinä asennossa, jossa kirves todella on. Tavallisessa iskussa oikean (ylemmän) ranteen
  // raja saa kääntää kirvestä hieman. Peilatussa iskussa oikea käsi on alempana, ja sen raja käänsi vartta 28° alas,
  // jolloin ylempi vasen käsi joutui alemmas ja oikea kyynärpää nousi vaakaan. Siksi peilatussa iskussa kirves pysyy
  // iskun asennossa (corr) ja oikea nyrkki puristaa vartta hieman vinossa, kuten vasen tavallisessa iskussa.
  const qh = R.hand.getWorldQuaternion(new THREE.Quaternion());
  const corr = mw > 0.001 ? new THREE.Quaternion().slerp(qh.clone().invert().multiply(qWant), mw) : null;
  if (corr) qh.multiply(corr);
  const Ha = R.axes.tk.clone().applyQuaternion(qh).normalize(), Ea = R.axes.tf.clone().applyQuaternion(qh).normalize();
  Ea.applyAxisAngle(Ha, -psiR);
  const Gp = R.hand.localToWorld(R.axes.grip.clone());
  // vasen käsi välin päässä: tavallisessa iskussa alempana, peilatussa ylempänä (liukuu puolelta toiselle)
  _G.copy(Gp).addScaledVector(Ha, gap * (2 * mw - 1));
  const psi = rollSearch(L, Ea, Ha, _G.clone(), 'swPsi');
  _v.copy(Ea).applyAxisAngle(Ha, psi);
  handQ(_ql, L.axes, _v.clone(), Ha);
  const ws = _G.clone().sub(_v.copy(L.axes.grip).multiplyScalar(L.sc).applyQuaternion(_ql));
  placeArm(L.up, L.lo, L.hand, L.tw, ws, _ql, L.axes, L.rest, F, L.sd, dev, low, Hl, _G.clone());
  // sekoitus animaatioon: oikea ja vasen käsivarsi omilla painoillaan
  const WB = [P.wR, P.wR, P.wR, P.wL, P.wL, P.wL, P.wL, P.wR];
  [up, lo, hand, upL, loL, handL, tws[0], tws[1]].forEach((b, i) => { if (!b) return; const r = b.quaternion.clone(); b.quaternion.copy(save[i]).slerp(r, WB[i]); b.updateMatrixWorld(true); });
  placeTools(rp, hand, handL, 1, gOff, psiR, corr);
}
