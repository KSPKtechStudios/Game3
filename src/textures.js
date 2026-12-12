// Pikselitekstuurit piirretään canvasille ajonaikaisesti (ei ulkoisia tiedostoja -> toimii offline).
import * as THREE from 'three';

export function canvasTex(w, h, draw, { srgb = true, mip = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = mip ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = mip;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const px = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };

export function detailTexture() {
  return canvasTex(32, 32, (g, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = (218 + Math.random() * 37) | 0;
      px(g, x, y, `rgb(${v},${v},${v})`);
    }
  }, { mip: true });
}

export function waterNormalTexture() {
  return canvasTex(32, 32, (g, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const r = (128 + (Math.random() - 0.5) * 70) | 0;
      const gg = (128 + (Math.random() - 0.5) * 70) | 0;
      px(g, x, y, `rgb(${r},${gg},255)`);
    }
  }, { srgb: false, mip: true });
}

// Pelaajan vaatteet: pellavatunika, punainen kansanomainen reunus
export function tunicTexture() {
  return canvasTex(8, 8, (g) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = Math.random() * 18 | 0;
      px(g, x, y, `rgb(${206 - v},${194 - v},${164 - v})`);
    }
    g.fillStyle = '#a3302a'; g.fillRect(0, 0, 8, 1); g.fillRect(0, 6, 8, 1);
    for (let x = 0; x < 8; x += 2) px(g, x, 7, '#26386a');
    for (let x = 1; x < 8; x += 2) px(g, x, 7, '#a3302a');
  });
}
export function pantsTexture() {
  return canvasTex(4, 8, (g) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
      const v = Math.random() * 14 | 0;
      px(g, x, y, `rgb(${58 - v},${64 - v},${78 - v})`);
    }
    g.fillStyle = '#4a3222'; g.fillRect(0, 6, 4, 2);
  });
}
export function furTexture() {
  return canvasTex(8, 8, (g) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = Math.random() * 30 | 0;
      px(g, x, y, `rgb(${110 - v},${84 - v},${58 - v})`);
    }
  });
}
export function faceTexture() {
  return canvasTex(8, 8, (g) => {
    g.fillStyle = '#e2b48c'; g.fillRect(0, 0, 8, 8);
    g.fillStyle = '#c9965f'; g.fillRect(0, 0, 8, 2);
    px(g, 2, 3, '#1c2a3a'); px(g, 5, 3, '#1c2a3a');
    g.fillStyle = '#c8a050'; g.fillRect(1, 5, 6, 3);
    px(g, 3, 5, '#9a5a40'); px(g, 4, 5, '#9a5a40');
  });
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
    pat.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') px(g, x + 1, y + 1, '#ffffff'); }));
  });
}
