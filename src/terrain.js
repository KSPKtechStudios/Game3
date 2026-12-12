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
    if (bog > 0) {
      const flat = 0.9 + this.nDetail(x * 0.03, z * 0.03) * 1.2;
      h = lerp(h, flat, bog * 0.9);
    }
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
