// Sarajan saaren korkeus- ja biomifunktiot (puhdasta laskentaa, ei Three.js:ää).
import { makeRng, createNoise2D } from './noise.js';

export const WORLD_RADIUS = 6000;   // 12 km halkaisija (Valheimin tapaan tutkittava)
export const WATER_LEVEL = 0;
export const BIOME = { RANTA: 0, NIITTY: 1, HAVU: 2, SUO: 3, TUNTURI: 4, MERI: 5, AARNI: 6, JARVI: 7, LEHTO: 8 };
export const BIOME_NAMES = ['Ranta', 'Niitty', 'Havumetsä', 'Suo', 'Tunturi', 'Meri', 'Aarnimetsä', 'Järvi', 'Koivulehto'];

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
  // Isot järvet järvialueen (JARVI-solu) keskellä: muoto vaihtelee
  lakeMask(x, z) {
    const r = this.regions(x, z);
    let big = 0;
    for (const { c, w } of r.list) {
      if (c.biome !== BIOME.JARVI) continue;
      const f = 0.75 + 0.45 * (this.nLake(x * 0.004 + 7, z * 0.004 - 3) * 0.5 + 0.5);
      big = Math.max(big, smooth(REGION * 0.5 * f, REGION * 0.24 * f, Math.hypot(r.wx - c.x, r.wz - c.z) - c.wgt * 0.7) * Math.min(1, w * 1.6));
    }
    return big;
  }
  // Alangot: laajoja matalia järviseutuja, joihin vesi kerääntyy (Suomen järviylängön tapaan)
  lowland(x, z) { return smooth(-0.15, 0.4, this.nLake(x * 0.0009 - 40, z * 0.0009 + 75)); }
  // Painanteet: jäätikön jättämiä loivia kuoppia (järvi- ja lampikokoisia). Ne lasketaan maastosta, ja vesi täyttää
  // ne vain, jos pohja ulottuu vedenpinnan alle -> järvet ja lammet syntyvät luonnostaan alaville paikoille, ja
  // ylempänä sama painanne on kuiva notko. Kaikki vesi on samalla tasolla, joten vierekkäiset vedet yhdistyvät
  // matalan kannaksen yli eivätkä ole "eri korkeudella". Ei kaivettuja kuoppia eikä äkkijyrkkiä rantoja.
  depression(x, z) {
    const fade = (1 - smooth(0, 0.3, this.mountainMask(x, z))) * (1 - this.startArea(x, z));
    if (fade <= 0) return 0;
    let D = smooth(0.2, 0.85, this.nLake(x * 0.0045 + 30, z * 0.0045 - 11)) * 7.5;         // järvikokoiset
    D += smooth(0.3, 0.92, this.nLake(x * 0.013 + 111, z * 0.013 - 57)) * 3.8;             // lampikokoiset
    const big = this.lakeMask(x, z);
    if (big > 0) D = Math.max(D, big * 10);
    return D * fade;
  }
  // Hiekkaranta: merenrannat, osa isojen järvien rannoista ja satunnaiset hiekkapoukamat; muuten ruohoa ja metsää
  isBeach(x, z) {
    if (Math.hypot(x, z) > WORLD_RADIUS * 0.74) return true;
    const n = this.nDetail(x * 0.01 + 5, z * 0.01 - 9);
    return n > (this.lakeMask(x, z) > 0.2 ? -0.1 : 0.45);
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
    on *= (1 - smooth(0.03, 0.25, this.mountainMask(x, z))) * smooth(19, 11, base ?? this.baseHeight(x, z));   // perusmaastosta: tasainen kerroin poikki laakson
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
    return c;
  }
  // Suo: märkyys vaihtelee laajasti -> märkä rimpineva (paljon lampia) ja kuivempi mätäsneva (turvetta ja mättäitä)
  bogWet(x, z) { return Math.min(1, Math.max(0, this.fbm(this.nBog, x + 400, z - 300, 2, 0.003) * 0.8 + 0.6)); }
  // Puusaarekkeet suon keskellä (umpeenkasvaneiden lampien entiset saaret)
  bogIsland(x, z) { return smooth(0.4, 0.56, this.nBog(x * 0.011 + 71, z * 0.011 - 13)); }
  // Aapasuon rakenne: kapeat mutkittelevat jänteet (2-3 m leveät, ~9 m välein) poikittain virtaussuuntaan, niiden
  // välissä märät rimmet. Märällä suolla rimmet ovat matalaa vettä saran seassa ja lisäksi on avoimia lampareita,
  // kuivalla suolla rimmet ovat märkää sammalpintaa ja mättäitä.
  bogStrings(x, z, wet = 0.5) {
    // Jänteet seuraavat hitaasti kaartuvan "virtauspotentiaalin" tasa-arvokäyriä (kuten aapasuolla rinteen
    // korkeuskäyriä): vaihe u on matalataajuista kohinaa, jonka kaltevuus on keskimäärin ~1, joten jänteitä on
    // ~11 m välein. (Ennen suunta käännettiin origon ympäri: kaukana origosta jänteet tihenivät 1-2 m raidoiksi.)
    const ph = (px, pz) => (this.nBog(px * 0.005 + 200, pz * 0.005) * 0.7 + this.nBog(px * 0.011 - 50, pz * 0.011 + 20) * 0.3) * 68;
    const u = ph(x, z), e = 1.5;
    const gu = Math.hypot(ph(x + e, z) - u, ph(x, z + e) - u) / e;
    const dens = smooth(2.0, 1.3, gu);                                         // liian tiheät kohdat häivytetään
    const brk = smooth(-0.4, 0.15, this.nBog(x * 0.035 + 90, z * 0.035 - 40));   // jänteet katkeilevat pätkiksi
    const lo = -0.6 + wet * 0.7;                                               // märällä suolla jänteet kapeampia, rimmet leveämpiä
    return smooth(lo, 1.0, Math.sin(u * Math.PI * 2 / 11)) * dens * brk;       // pyöreät, loivat jänteet
  }
  bogHeight(x, z) {
    const hum = Math.pow(Math.max(0, this.nBog(x * 0.12, z * 0.12)), 1.3) * 0.38;   // mättäät (isoja, verkko piirtää ne pehmeästi)
    const wet = this.bogWet(x, z);
    const str = this.bogStrings(x, z, wet);
    const lawn = 0.05 + hum * 0.6;                                                           // rimpi kuivalla suolla
    const fd = smooth(0.3, 0.6, wet) * (0.16 + 0.1 * (this.nBog(x * 0.05 - 7, z * 0.05 + 3) * 0.5 + 0.5));   // matala rimpi: saraa vedessä
    const flark = lawn * (1 - smooth(0.3, 0.6, wet)) - fd;                                   // märällä suolla vettä
    let hb = flark + (0.36 + hum * 0.5 - flark) * str;                                       // jänne
    const pn = this.nBog(x * 0.028 + 11, z * 0.028 - 5) * 0.6 + this.nBog(x * 0.075 - 3, z * 0.075 + 9) * 0.4;
    const thr = 0.42 - wet * 0.45;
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
    const lw = this.lowland(x, z) * (1 - smooth(0, 0.25, mnt));
    if (lw > 0) h = lerp(h, 2.4 + (h - 2.4) * 0.3, lw * 0.85);                            // alangot: matalaa ja loivaa
    return h;
  }

  height(x, z) {
    const d = Math.hypot(x, z) / WORLD_RADIUS;
    const island = 1 - smooth(0.82, 1.0, d);
    const base0 = this.baseHeight(x, z);
    let h = base0 - this.depression(x, z);                                                 // painanteet -> järvet, lammet, notkot
    const base = h;
    const bog = this.bogMask(x, z, base);
    if (bog > 0) h = lerp(h, this.bogHeight(x, z), Math.min(1, bog * 1.05));
    const riv = this.river(x, z, base0);
    if (riv.on > 0) h = lerp(h, smin(h, this.riverCarve(riv), 1.5), riv.on);               // joet ja jokilaaksot, häipyvät latvoilla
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

  // Koivulehto: pieniä (50-150 m) laikkuja järvien ja lampien painanteiden tuntumassa, matalalla maalla
  lehtoMask(x, z) {
    const n = this.nPocket(x * 0.0042 + 90, z * 0.0042 - 40) * 0.78 + this.nPocket(x * 0.011 - 20, z * 0.011 + 7) * 0.22;
    if (n < 0.02) return 0;
    const m = smooth(0.02, 0.16, n) * Math.max(smooth(-0.25, 0.25, this.nLake(x * 0.0045 + 30, z * 0.0045 - 11)), this.lakeMask(x, z)) * (1 - this.startArea(x, z));   // järvikokoisten painanteiden seutu (laaja kohina, ei lampien pientä kohinaa -> yhtenäiset lehdot)
    return m;
  }

  biome(x, z, h = this.height(x, z)) {
    if (h < -1.5) return Math.hypot(x, z) < WORLD_RADIUS * 0.8 ? BIOME.JARVI : BIOME.MERI;
    if (h > 62) return BIOME.TUNTURI;
    if (this.startArea(x, z) > 0.3 && h >= 1.4) return BIOME.NIITTY;                     // aloitusniitty
    if (this.bogMask(x, z) > 0.5) return BIOME.SUO;
    if (h < 1.4 && this.river(x, z).near < 0.3 && this.isBeach(x, z)) return BIOME.RANTA;    // muut rannat ruohoa/metsää
    const mnt = this.mountainMask(x, z);
    if (mnt > 0.5 && h > 18) return BIOME.TUNTURI;
    if (h < 12 && mnt < 0.2 && this.lehtoMask(x, z) > 0.5) return BIOME.LEHTO;
    const main = this.regions(x, z).a.biome;
    if (main === BIOME.NIITTY) return BIOME.NIITTY;
    if (main === BIOME.AARNI) return h < 40 && Math.hypot(x, z) > 70 ? BIOME.AARNI : BIOME.HAVU;
    return BIOME.HAVU;                                                                     // havumetsä myös järvien, soiden ja tuntureiden reunoilla
  }

}
