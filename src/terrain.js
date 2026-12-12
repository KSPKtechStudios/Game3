// Sarajan saaren korkeus- ja biomifunktiot (puhdasta laskentaa, ei Three.js:ää).
import { makeRng, createNoise2D } from './noise.js';

export const WORLD_RADIUS = 900;
export const WATER_LEVEL = 0;
export const BIOME = { RANTA: 0, NIITTY: 1, HAVU: 2, SUO: 3, TUNTURI: 4, MERI: 5, AARNI: 6 };
export const BIOME_NAMES = ['Ranta', 'Niitty', 'Havumetsä', 'Suo', 'Tunturi', 'Meri', 'Aarnimetsä'];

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
  }

  fbm(n, x, z, oct, f) {
    let a = 1, s = 0, t = 0;
    for (let i = 0; i < oct; i++) { s += a * n(x * f, z * f); t += a; a *= 0.5; f *= 2; }
    return s / t;
  }

  moisture(x, z) { return this.fbm(this.nMoist, x, z, 3, 0.0021) * 0.5 + 0.5; }
  mountainMask(x, z) { return smooth(0.12, 0.5, this.fbm(this.nMnt, x, z, 2, 0.0014)); }
  // Aarnimetsä: vanhan metsän laikut havumetsän sisällä
  forestMask(x, z) { return smooth(0.08, 0.4, this.fbm(this.nForest, x, z, 2, 0.0032)); }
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
    return hb + (0.75 - hb) * isl;                                                           // puusaarekkeet
  }
  // Suonsilmät: harvinaiset upottavat kohdat rimpien keskellä
  bogEye(x, z) { return smooth(0.62, 0.75, this.nBog(x * 0.12 + 300, z * 0.12 - 120)); }
  bogMask(x, z) { return smooth(0.6, 0.72, this.moisture(x, z)) * (1 - this.mountainMask(x, z)); }

  height(x, z) {
    const d = Math.hypot(x, z) / WORLD_RADIUS;
    const island = 1 - smooth(0.7, 1.0, d);
    let h = this.fbm(this.nBase, x, z, 5, 0.0035) * 13 + 5;
    h += this.nDetail(x * 0.08, z * 0.08) * 0.35;
    const mnt = this.mountainMask(x, z);
    if (mnt > 0) {
      const r = 1 - Math.abs(this.fbm(this.nRidge, x, z, 4, 0.005));
      h += mnt * r * r * 60;
    }
    const bog = this.bogMask(x, z);
    if (bog > 0) h = lerp(h, this.bogHeight(x, z), Math.min(1, bog * 1.05));
    // Aloitusniitty saaren keskellä
    const c = 1 - smooth(30, 90, Math.hypot(x, z));
    if (c > 0) h = lerp(h, 4 + this.nDetail(x * 0.02, z * 0.02) * 1.5, c * 0.85);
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
    if (h < -1.5) return BIOME.MERI;
    if (h > 30) return BIOME.TUNTURI;
    if (this.bogMask(x, z) > 0.5) return BIOME.SUO;
    if (h < 1.4) return BIOME.RANTA;
    if (this.mountainMask(x, z) > 0.5 && h > 20) return BIOME.TUNTURI;
    if (this.moisture(x, z) > 0.48) return h < 28 && this.forestMask(x, z) > 0.5 && Math.hypot(x, z) > 70 ? BIOME.AARNI : BIOME.HAVU;
    return BIOME.NIITTY;
  }
}
