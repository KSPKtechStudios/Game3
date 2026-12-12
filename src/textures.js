// Pikselitekstuurit piirretään canvasille ajonaikaisesti (ei ulkoisia tiedostoja -> toimii offline).
// Tyyli: matalaresoluutioiset (32–64 px) tekstuurit lähimmän naapurin suodatuksella täyden
// resoluution 3D-näkymässä, kuten Valheimissa.
import * as THREE from 'three';

export function canvasTex(w, h, draw, { srgb = true, mip = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = mip ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = mip;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Siemenellinen satunnaisluku
function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// Jaksollinen arvokohina -> saumattomasti toistuvat tekstuurit
function pnoise(w, h, cell, seed) {
  const r = rng(seed);
  const gw = Math.ceil(w / cell), gh = Math.ceil(h / cell);
  const grid = Array.from({ length: gw * gh }, r);
  const g = (i, j) => grid[(((j % gh) + gh) % gh) * gw + (((i % gw) + gw) % gw)];
  return (x, y) => {
    const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy);
    let tx = fx - x0, ty = fy - y0;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = g(x0, y0) + (g(x0 + 1, y0) - g(x0, y0)) * tx;
    const b = g(x0, y0 + 1) + (g(x0 + 1, y0 + 1) - g(x0, y0 + 1)) * tx;
    return a + (b - a) * ty;
  };
}

// Pikseli kerrallaan: fn(x,y) -> [r,g,b,a]
function genTex(w, h, fn, opts) {
  return canvasTex(w, h, (g) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const [r, gg, b, a = 255] = fn(x, y);
      const i = (y * w + x) * 4;
      img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = a;
    }
    g.putImageData(img, 0, 0);
  }, opts);
}
const cl = (v) => Math.max(0, Math.min(255, v | 0));

// ---------- Maasto (kerrotaan verteksivärillä, siksi lähes neutraaleja) ----------
export function terrainGrassTexture() {
  const n1 = pnoise(64, 64, 16, 11), n2 = pnoise(64, 64, 4, 12), r = rng(13);
  const streak = new Float32Array(64 * 64);
  for (let k = 0; k < 260; k++) {
    const x = (r() * 64) | 0, y = (r() * 64) | 0, len = 2 + ((r() * 4) | 0), v = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < len; i++) streak[((y - i + 64) % 64) * 64 + x] = v;
  }
  return genTex(64, 64, (x, y) => {
    let l = 0.62 + n1(x, y) * 0.22 + n2(x, y) * 0.16 + (r() - 0.5) * 0.08;
    const s = streak[y * 64 + x];
    l += s * 0.14;
    return [cl(l * 235 + (s > 0 ? 12 : 0)), cl(l * 245), cl(l * 205 - (s > 0 ? 10 : 0))];
  });
}

export function terrainRockTexture() {
  const n1 = pnoise(64, 64, 16, 21), n2 = pnoise(64, 64, 8, 22), n3 = pnoise(64, 64, 4, 23), r = rng(24);
  return genTex(64, 64, (x, y) => {
    let l = 0.5 + n1(x, y) * 0.25 + n3(x, y) * 0.2 + (r() - 0.5) * 0.06;
    const c = Math.abs(n2(x, y) - 0.5);
    if (c < 0.035) l *= 0.55;
    else if (c < 0.06) l *= 1.12;
    const warm = n1(x + 17, y + 5) * 14;
    return [cl(l * 245 + warm), cl(l * 242 + warm * 0.5), cl(l * 238)];
  });
}

export function terrainSoilTexture() {
  const n1 = pnoise(64, 64, 16, 31), n2 = pnoise(64, 64, 4, 32), r = rng(33);
  const marks = new Int8Array(64 * 64);
  for (let k = 0; k < 120; k++) { // neulasia ja oksanpätkiä
    const x = (r() * 64) | 0, y = (r() * 64) | 0, dx = r() < 0.5 ? 1 : -1, len = 2 + ((r() * 3) | 0);
    for (let i = 0; i < len; i++) marks[((y + i) % 64) * 64 + ((x + dx * i + 64) % 64)] = 1;
  }
  for (let k = 0; k < 70; k++) marks[((r() * 64) | 0) * 64 + ((r() * 64) | 0)] = 2; // pikkukiviä
  return genTex(64, 64, (x, y) => {
    let l = 0.6 + n1(x, y) * 0.25 + n2(x, y) * 0.12 + (r() - 0.5) * 0.08;
    const m = marks[y * 64 + x];
    if (m === 1) return [cl(l * 255 + 20), cl(l * 220), cl(l * 170)];
    if (m === 2) return [cl(l * 255 + 25), cl(l * 255 + 25), cl(l * 250 + 25)];
    return [cl(l * 240), cl(l * 230), cl(l * 215)];
  });
}

// ---------- Kasvillisuus ----------
export function barkTexture(base = [92, 64, 44], seed = 41) {
  const n1 = pnoise(32, 64, 8, seed), r = rng(seed + 1);
  const cols = Array.from({ length: 32 }, () => r());
  return genTex(32, 64, (x, y) => {
    let l = 0.75 + n1(x, y) * 0.35 + (r() - 0.5) * 0.1;
    if (cols[x] < 0.22) l *= 0.55; // halkeamat
    if ((y + ((cols[x] * 64) | 0)) % 16 === 0) l *= 0.7;
    return [cl(base[0] * l), cl(base[1] * l), cl(base[2] * l)];
  });
}

// Sammaloitunut kaarna lahopuille
export function mossyBarkTexture() {
  const n1 = pnoise(32, 64, 8, 47), n2 = pnoise(32, 64, 4, 48), r = rng(49);
  return genTex(32, 64, (x, y) => {
    const l = 0.7 + n2(x, y) * 0.4 + (r() - 0.5) * 0.15;
    if (n1(x, y) > 0.5) return [cl(78 * l), cl(112 * l), cl(48 * l)];
    return [cl(88 * l), cl(70 * l), cl(52 * l)];
  });
}

// Saniaisen lehti: keskiruoti ja kapenevat lehdykät
export function fernTexture() {
  return canvasTex(32, 64, (g) => {
    g.clearRect(0, 0, 32, 64);
    for (let y = 2; y < 64; y++) {
      const t = y / 64;                         // 0 = kärki (ylhäällä), 1 = tyvi
      const w = Math.sin(Math.min(1, t * 1.25) * Math.PI) * 14 * (1 - t * 0.25);
      const l = 0.75 + (y % 4 < 2 ? 0.15 : 0);
      g.fillStyle = `rgb(${cl(150 * l)},${cl(205 * l)},${cl(110 * l)})`;
      if (y % 3 !== 0) { g.fillRect(16 - w, y, w - 1, 1); g.fillRect(17, y - 1, w - 1, 1); }
      g.fillStyle = 'rgb(120,150,80)';
      g.fillRect(16, y, 1, 1);
    }
  }, { mip: false });
}

export function birchBarkTexture() {
  const r = rng(51), n1 = pnoise(32, 64, 8, 52);
  const marks = new Uint8Array(32 * 64);
  for (let k = 0; k < 40; k++) {
    const x = (r() * 32) | 0, y = (r() * 64) | 0, len = 3 + ((r() * 8) | 0);
    for (let i = 0; i < len; i++) marks[y * 32 + ((x + i) % 32)] = 1;
  }
  return genTex(32, 64, (x, y) => {
    const l = 0.88 + n1(x, y) * 0.12 + (r() - 0.5) * 0.06;
    if (marks[y * 32 + x]) return [30, 28, 26];
    return [cl(232 * l), cl(228 * l), cl(216 * l)];
  });
}

// Kuusen oksakerros: alareuna roikkuvia neulasia, läpinäkyvä kohdissa (alphaTest)
export function needleTexture() {
  const r = rng(61), n1 = pnoise(64, 64, 8, 62);
  const len = Array.from({ length: 64 }, () => 6 + r() * 22);
  return genTex(64, 64, (x, y) => {
    const fromBottom = 63 - y;
    const strand = (x % 3 === 0) ? len[x] : len[x] * 0.6;
    if (fromBottom < 26 && fromBottom < 26 - strand * 0.9) return [0, 0, 0, 0];
    if (r() < 0.04) return [0, 0, 0, 0];
    let l = 0.55 + n1(x, y) * 0.35 + (r() - 0.5) * 0.25;
    if ((x + y) % 7 === 0) l *= 0.7;
    if (r() < 0.06) l *= 1.35;
    return [cl(62 * l), cl(110 * l), cl(66 * l), 255];
  });
}

// Kuusen oksakortti: keskiruoti tyvestä kärkeen, sivuversot vinosti eteenpäin, tiheät neulaset.
// Kortin muoto kapenee kärkeä kohti (v = 0 tyvi = kuvan alareuna).
export function spruceBranchTexture() {
  const r = rng(111);
  return canvasTex(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    const needle = (x, y, l) => {
      g.fillStyle = `rgb(${cl(48 * l)},${cl(92 * l)},${cl(56 * l)})`;
      g.fillRect(Math.round(x), Math.round(y), 1, 1);
    };
    for (let y = 62; y >= 3; y -= 2) {
      const t = (63 - y) / 63;
      const half = 29 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.92);
      for (const side of [-1, 1]) {
        const len = half * (0.75 + r() * 0.3);
        for (let s = 0; s < len; s += 0.7) {
          const x = 32 + side * s, yy = y - s * 0.55;
          const l = 0.6 + r() * 0.55 + (s / len) * 0.25;
          needle(x, yy, l);
          if (r() < 0.8) needle(x + side * 0.5, yy - 1, l * 0.9);
          if (r() < 0.7) needle(x, yy + 1, l * 0.8);
          if (r() < 0.35) needle(x - side, yy - 2, l * 1.1);
        }
      }
    }
    g.fillStyle = 'rgb(92,64,44)';
    for (let y = 63; y > 4; y--) g.fillRect(32, y, 1, 1);
  });
}

// Männyn neulastupsu: säteittäisiä neulasryppäitä, sinivihreä, epäsäännöllinen pyöreähkö siluetti
export function pineTuftTexture() {
  const r = rng(121);
  return canvasTex(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    const centers = [[32, 32, 1]];
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + r(); centers.push([32 + Math.cos(a) * 14, 32 + Math.sin(a) * 14, 0.7]); }
    for (const [cx, cy, sc] of centers) {
      for (let n = 0; n < 60; n++) {
        const a = r() * 6.283, len = (6 + r() * 12) * sc;
        const l = 0.55 + r() * 0.6;
        g.fillStyle = `rgb(${cl(70 * l)},${cl(110 * l)},${cl(78 * l)})`;
        for (let s = 1; s < len; s++) g.fillRect(Math.round(cx + Math.cos(a) * s), Math.round(cy + Math.sin(a) * s), 1, 1);
      }
      g.fillStyle = 'rgb(110,72,44)';
      g.fillRect(Math.round(cx) - 1, Math.round(cy), 3, 1);
    }
  });
}

// Lehvästö: lehtiryppäitä, joiden välissä on reikiä
export function leafTexture(base = [120, 170, 70], seed = 71) {
  const r = rng(seed);
  return canvasTex(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    for (let k = 0; k < 520; k++) {
      const x = (r() * 64) | 0, y = (r() * 64) | 0, l = 0.55 + r() * 0.6;
      const yel = r() < 0.08 ? 40 : 0;
      g.fillStyle = `rgb(${cl(base[0] * l + yel)},${cl(base[1] * l + yel * 0.5)},${cl(base[2] * l)})`;
      const w = 2 + ((r() * 2) | 0), h = 2 + ((r() * 2) | 0);
      g.fillRect(x, y, w, h);
      if (x + w > 64) g.fillRect(x - 64, y, w, h);
      if (y + h > 64) g.fillRect(x, y - 64, w, h);
    }
  });
}

// Ruohokortit: yksittäisiä korsia, väritys instanssiväristä
export function grassBladeTexture() {
  const r = rng(81);
  return canvasTex(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    for (let k = 0; k < 46; k++) {
      let x = 2 + r() * 60;
      const hgt = 26 + r() * 37, drift = (r() - 0.5) * 0.35, w = r() < 0.3 ? 2 : 1, tone = 0.85 + r() * 0.3;
      for (let i = 0; i < hgt; i++) {
        const t = i / hgt;
        const l = (0.6 + t * 0.4) * tone;
        g.fillStyle = `rgb(${cl(205 * l + t * 30)},${cl(235 * l)},${cl(170 * l)})`;
        g.fillRect(Math.round(x), 63 - i, (t > 0.8 ? 1 : w), 1);
        x += drift * (0.5 + t);
      }
    }
  }, { mip: false });
}

// ---------- Hahmot ----------
export function tunicTexture() {
  const r = rng(91);
  return genTex(16, 16, (x, y) => {
    if (y <= 1 || y === 13 || y === 14) return [163, 48, 42];
    if (y === 15) return x % 2 ? [38, 56, 106] : [163, 48, 42];
    if (y === 12 && x % 4 === 0) return [38, 56, 106];
    const v = (r() * 22) | 0, weave = (x + y) % 2 ? 6 : 0;
    return [206 - v - weave, 192 - v - weave, 160 - v - weave];
  });
}
export function pantsTexture() {
  const r = rng(92);
  return genTex(8, 16, (x, y) => {
    if (y >= 12) return y % 2 ? [70, 50, 34] : [92, 68, 46]; // nilkkaterät
    const v = (r() * 14) | 0;
    return [62 - v, 68 - v, 84 - v];
  });
}
export function furTexture() {
  const r = rng(93), n = pnoise(16, 16, 4, 94);
  return genTex(16, 16, (x, y) => {
    const l = 0.7 + n(x, y) * 0.4 + (r() - 0.5) * 0.3;
    return [cl(120 * l), cl(92 * l), cl(64 * l)];
  });
}
export function leatherTexture() {
  const r = rng(95);
  return genTex(8, 8, () => { const v = (r() * 18) | 0; return [86 - v, 58 - v, 38 - v]; });
}
export function skinTexture() {
  const r = rng(96);
  return genTex(8, 8, () => { const v = (r() * 10) | 0; return [228 - v, 182 - v, 146 - v]; });
}
export function hairTexture() {
  const r = rng(97);
  return genTex(8, 8, (x) => { const v = (r() * 30) | 0 + (x % 2) * 10; return [cl(206 - v), cl(160 - v), cl(84 - v)]; });
}
export function hiisiSkinTexture() {
  const r = rng(98), n = pnoise(16, 16, 4, 99);
  return genTex(16, 16, (x, y) => {
    const l = 0.6 + n(x, y) * 0.5 + (r() - 0.5) * 0.2;
    if (r() < 0.12) return [cl(70 * l), cl(96 * l), cl(48 * l)]; // sammalta
    return [cl(74 * l), cl(80 * l), cl(66 * l)];
  });
}

export function waterNormalTexture() {
  const n1 = pnoise(64, 64, 8, 101), n2 = pnoise(64, 64, 16, 102);
  return genTex(64, 64, (x, y) => {
    const e = 1;
    const hx = (n1(x + e, y) - n1(x - e, y)) + (n2(x + e, y) - n2(x - e, y)) * 0.5;
    const hy = (n1(x, y + e) - n1(x, y - e)) + (n2(x, y + e) - n2(x, y - e)) * 0.5;
    return [cl(128 + hx * 300), cl(128 + hy * 300), 255];
  }, { srgb: false });
}

// Riimut seitakiville (7x7 pikselikuviot)
const RUNES = {
  ukko: ['...#...', '..##...', '.##....', '#######', '....##.', '...##..', '...#...'],
  tapio: ['...#...', '..###..', '.#####.', '...#...', '.#####.', '#######', '...#...'],
  ahti: ['.......', '##...##', '.##.##.', '..###..', '##...##', '.##.##.', '..###..'],
  mielikki: ['..#.#..', '.#####.', '#..#..#', '.#####.', '..#.#..', '...#...', '..###..'],
  vainamoinen: ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#######'],
};
export function runeTexture(id) {
  const pat = RUNES[id] || RUNES.ukko;
  return canvasTex(9, 9, (g) => {
    g.clearRect(0, 0, 9, 9);
    pat.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') { g.fillStyle = '#fff'; g.fillRect(x + 1, y + 1, 1, 1); } }));
  }, { mip: false });
}
