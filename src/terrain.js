// Sarajan saaren korkeus- ja biomifunktiot (puhdasta laskentaa, ei Three.js:ää).
import { makeRng, createNoise2D } from './noise.js';

export const WORLD_RADIUS = 6000;   // 12 km halkaisija (Valheimin tapaan tutkittava)
export const WATER_LEVEL = 0;
export const BIOME = { RANTA: 0, NIITTY: 1, HAVU: 2, SUO: 3, TUNTURI: 4, MERI: 5, AARNI: 6, JARVI: 7 };
export const BIOME_NAMES = ['Ranta', 'Niitty', 'Havumetsä', 'Suo', 'Tunturi', 'Meri', 'Aarnimetsä', 'Järvi'];

// Biomialueet: keskimäärin noin 850 m kokoisia (vaihtelevat), rajat mutkittelevat
const REGION = 460;   // biomisolujen väli: tyypillinen biomi ~300-500 m (kävellen ~2 min), painojen ansiosta 150 m ... 1 km

// pehmeä minimi (polynominen), k = pyöristyksen leveys
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;

export class Terrain {
  constructor(seed) {
    const r = makeRng(seed);
    this.nBase = createNoise2D(r);
    this.nMoist = createNoise2D(r);
    this.nMnt = createNoise2D(r);
    this.nRidge = createNoise2D(r);
    this.nDetail = createNoise2D(r);
    this.nForest = createNoise2D(r); // lisätty viimeisenä, jotta vanhat maailmat pysyvät samoina
    this.nBog = createNoise2D(r);    // suon muoto (mättäät, lammet, saarekkeet)
    this.nWarp = createNoise2D(r);   // biomirajojen mutkittelu
    this.nPocket = createNoise2D(r); // pienet suolaikut muiden biomien sisällä
    this.nLake = createNoise2D(r);   // järvet ja lammet
    this.nRiver = createNoise2D(r);  // joet
    this.seed = seed | 0;
    this.rmemo = { x: NaN, z: NaN, c: 0, on: 0, d: 1e9, hw: 0 };
    this.cells = new Map();
    this.memo = { x: NaN, z: NaN, r: null };
  }

  fbm(n, x, z, oct, f) {
    let a = 1, s = 0, t = 0;
    for (let i = 0; i < oct; i++) { s += a * n(x * f, z * f); t += a; a *= 0.5; f *= 2; }
    return s / t;
  }

  // ---------- Biomialueet (Voronoi-solut, mutkittelevat rajat) ----------
  hash(i, j, k) {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647) + Math.imul(this.seed, 144665)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  cell(i, j) {
    const key = i * 100003 + j;
    let c = this.cells.get(key);
    if (c) return c;
    const x = (i + 0.05 + 0.9 * this.hash(i, j, 1)) * REGION, z = (j + 0.05 + 0.9 * this.hash(i, j, 2)) * REGION;
    const d = Math.hypot(x, z) / WORLD_RADIUS;
    let biome;
    if (Math.hypot(x, z) < REGION * 0.75) biome = BIOME.NIITTY;                       // aloitusalue
    else {
      // kauempana enemmän tuntureita ja aarnimetsää (vaikeampaa ja villimpää kuin keskellä)
      const W = [[BIOME.NIITTY, 0.17 - d * 0.08], [BIOME.HAVU, 0.3], [BIOME.AARNI, 0.13 + d * 0.1], [BIOME.SUO, 0.14],
        [BIOME.TUNTURI, 0.06 + d * 0.22], [BIOME.JARVI, 0.08]];
      const tot = W.reduce((a, w) => a + w[1], 0);
      let r = this.hash(i, j, 3) * tot;
      biome = W[W.length - 1][0];
      for (const [b, w] of W) { if (r < w) { biome = b; break; } r -= w; }
    }
    // Solun paino (painotettu Voronoi): iso paino -> laaja biomi, pieni -> pieni. Vino jakauma: enimmäkseen
    // keskikokoisia, harvoin jättialueita. Aloitusalueen ympärillä ei jättinaapureita.
    let wgt = (Math.pow(this.hash(i, j, 4), 2) * 0.6 - 0.15) * REGION;
    if (Math.hypot(x, z) < REGION * 0.75) wgt = REGION * 0.3;
    else if (Math.hypot(x, z) < REGION * 1.8) wgt = Math.min(wgt, 0);
    c = { x, z, biome, i, j, wgt };
    this.cells.set(key, c);
    return c;
  }
  regions(x, z) {
    const m = this.memo;
    if (m.x === x && m.z === z) return m.r;
    const wx = x + this.nWarp(x * 0.002, z * 0.002) * 115 + this.nWarp(x * 0.007 + 50, z * 0.007) * 22;
    const wz = z + this.nWarp(x * 0.002 + 91, z * 0.002 - 37) * 115 + this.nWarp(x * 0.007 - 20, z * 0.007 + 60) * 22;
    const ci = Math.floor(wx / REGION), cj = Math.floor(wz / REGION);
    // Kaikki lähisolut painotetaan jatkuvasti (lähin = 1, muut putoavat nollaan 110 m matkalla): kahden lähimmän
    // sekoitus hyppäisi kolmen solun risteyksissä ja tekisi maastoon portaita.
    const near = [];
    let a = null, da = 1e9;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const c = this.cell(ci + di, cj + dj);
      const dd = Math.hypot(wx - c.x, wz - c.z) - c.wgt;
      near.push(c, dd);
      if (dd < da) { a = c; da = dd; }
    }
    const list = []; let tot = 0;
    for (let k = 0; k < near.length; k += 2) {
      const w = 1 - smooth(0, 110, near[k + 1] - da);
      if (w > 0) { list.push({ c: near[k], w }); tot += w; }
    }
    for (const e of list) e.w /= tot;
    const r = { a, list, da, wx, wz };
    m.x = x; m.z = z; m.r = r;
    return r;
  }
  weight(x, z, biome) {
    let w = 0;
    for (const e of this.regions(x, z).list) if (e.c.biome === biome) w += e.w;
    return w;
  }
  startArea(x, z) { return 1 - smooth(60, 160, Math.hypot(x, z)); }

  moisture(x, z) { return this.fbm(this.nMoist, x, z, 3, 0.0021) * 0.5 + 0.5; }
  mountainMask(x, z) { return this.weight(x, z, BIOME.TUNTURI); }
  forestMask(x, z) { return this.weight(x, z, BIOME.AARNI); }
  // Järvet: järvialueen keskellä iso järvi (muoto vaihtelee) + pienet lammet ja järvet muiden biomien sisällä
  lakeMask(x, z, base) {
    const r = this.regions(x, z);
    let big = 0;
    for (const { c, w } of r.list) {
      if (c.biome !== BIOME.JARVI) continue;
      const f = 0.75 + 0.45 * (this.nLake(x * 0.004 + 7, z * 0.004 - 3) * 0.5 + 0.5);
      big = Math.max(big, smooth(REGION * 0.5 * f, REGION * 0.24 * f, Math.hypot(r.wx - c.x, r.wz - c.z) - c.wgt * 0.7) * Math.min(1, w * 1.6));
    }
    let pocket = smooth(0.42, 0.78, this.nLake(x * 0.0052 + 30, z * 0.0052 - 11)) * (1 - smooth(0, 0.2, this.mountainMask(x, z)));
    if (pocket > 0) pocket *= smooth(12, 4, base ?? this.baseHeight(x, z));       // järvet vain luontaisiin notkoihin -> loivat rannat
    return Math.max(big, pocket) * (1 - this.startArea(x, z));
  }
  // Pikkulammet (20-60 m): metsissä ja niityillä notkojen pohjalla, matalampia kuin järvet
  pondFade(x, z, base) {
    let f = (1 - smooth(0, 0.2, this.mountainMask(x, z))) * (1 - this.startArea(x, z));
    if (f > 0) f *= smooth(12, 5, base ?? this.baseHeight(x, z));
    return f;
  }
  pondMask(x, z, base) {
    const n = this.nLake(x * 0.012 + 111, z * 0.012 - 57);
    if (n < 0.55) return 0;
    return smooth(0.58, 0.72, n) * this.pondFade(x, z, base);
  }
  // Lammen pohja ja rannat: rannat noin 0,22 kaltevuudella
  pondCarve(x, z, base) {
    const f = 0.012, fx = x * f + 111, fz = z * f - 57;
    const n = this.nLake(fx, fz);
    if (n < 0.2) return 1e9;
    const fade = this.pondFade(x, z, base);
    if (fade <= 0) return 1e9;
    const sd = (0.7 - n) / 0.016;                  // ~etäisyys rantaviivaan (m), > 0 ulkopuolella; vakiokaltevuus -> sileä
    const c = sd < 0 ? Math.max(-1.9, -0.4 + sd * 0.3) : -0.4 + sd * 0.17;
    return c + (1 - fade) * 30 + smooth(0.34, 0.2, n) * 60;   // nousee jatkuvasti pois ennen katkaisua (ei porrasta)
  }
  // Lammen rantavyöhyke (biomi: ruohoa/sammalta, ei hiekkaa)
  pondNear(x, z) {
    const n = this.nLake(x * 0.012 + 111, z * 0.012 - 57);
    return n < 0.4 ? 0 : smooth(0.42, 0.55, n) * this.pondFade(x, z);
  }
  // Joet: kohinan nollakohta piirtää pitkiä mutkittelevia linjoja; etäisyys linjaan metreinä = |n| / |∇n|.
  // Joki kapenee puroksi ja loppuu ylängöllä, tuntureilla ja osalla linjoista (oma maski) -> lähteet ja latvapurot.
  river(x, z, base) {
    const m = this.rmemo;
    if (m.x === x && m.z === z) return m;
    m.x = x; m.z = z; m.c = 0; m.on = 0; m.d = 1e9; m.hw = 0; m.near = 0;
    const d0 = Math.hypot(x, z);
    let on = (1 - smooth(WORLD_RADIUS * 0.7, WORLD_RADIUS * 0.8, d0)) * (1 - this.startArea(x, z));
    if (on <= 0) return m;
    on *= smooth(-0.15, 0.2, this.nRiver(x * 0.0005 + 50, z * 0.0005 - 20));          // osa linjoista ilman jokea
    if (on <= 0) return m;
    const wx = x + this.nWarp(x * 0.006 + 300, z * 0.006) * 25, wz = z + this.nWarp(x * 0.006, z * 0.006 + 300) * 25;   // meanderit
    const f = 0.0008, e = 1.5;
    const n = this.fbm(this.nRiver, wx, wz, 2, f);
    const g = Math.max(0.0005, Math.hypot(this.fbm(this.nRiver, wx + e, wz, 2, f) - n, this.fbm(this.nRiver, wx, wz + e, 2, f) - n) / e);
    const d = Math.abs(n) / g;
    if (d > 160) return m;
    on *= (1 - smooth(0.03, 0.25, this.mountainMask(x, z))) * smooth(26, 15, base ?? this.baseHeight(x, z));
    if (on <= 0) return m;
    const hw = 0.6 + (1.5 + 7 * (this.nRiver(x * 0.0015 - 80, z * 0.0015 + 20) * 0.5 + 0.5)) * on;   // puolileveys 1-9 m
    m.on = on; m.d = d; m.hw = hw; m.c = on * smooth(hw + 2, hw * 0.5, d); m.near = on * smooth(hw + 25, hw + 8, d);
    return m;
  }
  // Joen uoma ja laakso: pohja keskellä syvin, matala penger, laakson seinät korkeintaan 0,25 kaltevuudella
  riverCarve(r) {
    const { d, hw, on } = r;
    let c;
    if (d < hw) c = -0.4 - (0.6 + 0.14 * hw) * (1 - (d / hw) ** 2);
    else if (d < hw + 3) c = -0.4 + (d - hw) / 3;
    else c = 0.6 + (d - hw - 3) * 0.25;
    return c + (1 - on) * 25;
  }
  // Suo: märkyys vaihtelee laajasti -> märkä rimpineva (paljon lampia) ja kuivempi mätäsneva (turvetta ja mättäitä)
  bogWet(x, z) { return this.fbm(this.nBog, x + 400, z - 300, 2, 0.003) * 0.5 + 0.5; }
  // Puusaarekkeet suon keskellä (umpeenkasvaneiden lampien entiset saaret)
  bogIsland(x, z) { return smooth(0.3, 0.48, this.nBog(x * 0.011 + 71, z * 0.011 - 13)); }
  // Aapasuon rakenne: kapeat mutkittelevat jänteet (2-3 m leveät, ~9 m välein) poikittain virtaussuuntaan, niiden
  // välissä märät rimmet. Märällä suolla rimmet ovat matalaa vettä saran seassa ja lisäksi on avoimia lampareita,
  // kuivalla suolla rimmet ovat märkää sammalpintaa ja mättäitä.
  bogStrings(x, z) {
    const th = this.nBog(x * 0.004 + 200, z * 0.004) * Math.PI;              // virtaussuunta vaihtelee hitaasti
    const u = x * Math.cos(th) + z * Math.sin(th) + this.nBog(x * 0.02, z * 0.02) * 6;
    return smooth(-0.35, 0.85, Math.sin(u * Math.PI * 2 / 11));   // loivat reunat (maastoverkko 1,5 m)
  }
  bogHeight(x, z) {
    const hum = Math.pow(Math.max(0, this.nBog(x * 0.12, z * 0.12)), 1.3) * 0.38;   // mättäät (isoja, verkko piirtää ne pehmeästi)
    const wet = this.bogWet(x, z);
    const str = this.bogStrings(x, z);
    const lawn = 0.14 + hum * 0.6;                                                           // rimpi kuivalla suolla
    const fd = smooth(0.4, 0.7, wet) * (0.16 + 0.1 * (this.nBog(x * 0.05 - 7, z * 0.05 + 3) * 0.5 + 0.5));   // matala rimpi: saraa vedessä
    const flark = lawn * (1 - smooth(0.4, 0.7, wet)) - fd;                                   // märällä suolla vettä
    let hb = flark + (0.42 + hum * 0.5 - flark) * str;                                       // jänne
    const pn = this.nBog(x * 0.028 + 11, z * 0.028 - 5) * 0.6 + this.nBog(x * 0.075 - 3, z * 0.075 + 9) * 0.4;
    const thr = 0.52 - wet * 0.45;
    const pool = smooth(thr, thr + 0.2, pn) * (1 - str * 0.7);                               // avoimet lampareet
    hb = hb + (-0.5 - hb) * pool;
    const isl = this.bogIsland(x, z);
    // Suolammet: silloin tällöin iso, avovetinen ja syvempi lampi suon keskellä (sararanta, lumpeita)
    const pond = smooth(0.52, 0.62, this.nLake(x * 0.008 + 300, z * 0.008 - 140)) * (1 - isl);
    hb = hb + (-1.3 - hb) * pond;
    return hb + (0.75 - hb) * isl;                                                           // puusaarekkeet
  }
  // Suonsilmät: harvinaiset upottavat kohdat rimpien keskellä
  bogEye(x, z) { return smooth(0.62, 0.75, this.nBog(x * 0.12 + 300, z * 0.12 - 120)); }
  bogMask(x, z, base) {
    let pocket = smooth(0.48, 0.78, this.nPocket(x * 0.0042, z * 0.0042)) * (1 - smooth(0, 0.2, this.mountainMask(x, z)));   // suolaikut metsien keskellä
    if (pocket > 0) pocket *= smooth(10, 4, base ?? this.baseHeight(x, z));      // vain notkoihin: ei jyrkkiä reunamuureja
    return Math.max(this.weight(x, z, BIOME.SUO) * 1.15, pocket) * (1 - this.startArea(x, z));
  }

  // Perusmaasto ennen soita ja järviä (kumpareet, mäet, tunturit, niityt)
  baseHeight(x, z) {
    let h = this.fbm(this.nBase, x, z, 5, 0.0011) * 15 + 9.5;                             // laajat kumpareet
    h += this.fbm(this.nForest, x, z, 3, 0.004) * 4;                                       // pienemmät mäet
    h += this.nDetail(x * 0.08, z * 0.08) * 0.35;
    const mnt = this.mountainMask(x, z);
    if (mnt > 0) {
      const r = 1 - Math.abs(this.fbm(this.nRidge, x, z, 4, 0.0026));
      h += mnt * mnt * (r * r * 85 + 10);                                                 // neliö: loiva juuri, jyrkkä ydin
    }
    const nit = this.weight(x, z, BIOME.NIITTY);
    if (nit > 0) h = lerp(h, 3.5 + (h - 3.5) * 0.45, nit);                                // niityt loivia
    const jw = this.weight(x, z, BIOME.JARVI);
    if (jw > 0) h = lerp(h, 2.5 + (h - 2.5) * 0.35, jw);                                  // järviseudulla loivat rannat
    return h;
  }

  height(x, z) {
    const d = Math.hypot(x, z) / WORLD_RADIUS;
    const island = 1 - smooth(0.82, 1.0, d);
    let h = this.baseHeight(x, z);
    const base = h;
    const bog = this.bogMask(x, z, base);
    if (bog > 0) h = lerp(h, this.bogHeight(x, z), Math.min(1, bog * 1.05));
    const lake = this.lakeMask(x, z, base);
    if (lake > 0) h = lerp(h, -3.2 - this.nDetail(x * 0.02, z * 0.02) * 0.8, lake);         // järvialtaat
    if (bog < 0.5) h = smin(h, this.pondCarve(x, z, base) + bog * 40, 1.2);                // pikkulammet
    const riv = this.river(x, z, base);
    if (riv.on > 0) h = smin(h, this.riverCarve(riv), 1.5);                                 // joet ja jokilaaksot
    const c = this.startArea(x, z);
    if (c > 0) h = lerp(h, 4 + this.nDetail(x * 0.02, z * 0.02) * 1.5, c * 0.85);          // aloitusniitty
    return h * island - 16 * (1 - island);
  }

  normal(x, z) {
    const e = 0.6;
    const nx = this.height(x - e, z) - this.height(x + e, z);
    const nz = this.height(x, z - e) - this.height(x, z + e);
    const ny = 2 * e;
    const l = Math.hypot(nx, ny, nz);
    return { x: nx / l, y: ny / l, z: nz / l };
  }

  biome(x, z, h = this.height(x, z)) {
    if (h < -1.5) return (this.lakeMask(x, z) > 0.3 || this.pondMask(x, z) > 0.3 || this.river(x, z).c > 0.3) && Math.hypot(x, z) < WORLD_RADIUS * 0.8 ? BIOME.JARVI : BIOME.MERI;
    if (h > 62) return BIOME.TUNTURI;
    if (this.startArea(x, z) > 0.3 && h >= 1.4) return BIOME.NIITTY;                     // aloitusniitty
    if (this.bogMask(x, z) > 0.5) return BIOME.SUO;
    if (h < 1.4 && this.river(x, z).near < 0.3 && this.pondNear(x, z) < 0.3) return BIOME.RANTA;   // jokien ja lampien rannat ovat ruohoa/metsää
    const mnt = this.mountainMask(x, z);
    if (mnt > 0.5 && h > 18) return BIOME.TUNTURI;
    const main = this.regions(x, z).a.biome;
    if (main === BIOME.NIITTY) return BIOME.NIITTY;
    if (main === BIOME.AARNI) return h < 40 && Math.hypot(x, z) > 70 ? BIOME.AARNI : BIOME.HAVU;
    return BIOME.HAVU;                                                                     // havumetsä myös järvien, soiden ja tuntureiden reunoilla
  }

}
