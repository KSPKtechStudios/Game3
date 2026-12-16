// Nuija: alkukantainen, juurakosta veistetty puunuija. Low poly -malli ja 64 x 64 px pikselitekstuuri samaan
// tyyliin kuin kivikirveessä (ei satunnaiskohinaa, valo ylävasemmalta).
//
// Malli: kirves-tyylinen varsi (y = varren suunta), joka paksuuntuu ylöspäin ja päättyy muhkuraiseen juurakkonuppiin.
// Nupissa on kolme oksankyhmyä ja pari lyöntijälkeä. Kahvassa on nahkasuikale kierrettynä ja nupin juuressa
// sidottu naru. Kiinnitys ja heilautus käyttävät samaa otetta kuin kirves (axe.js).
import * as THREE from 'three';
import { canvasTex } from './textures.js';
import { flatGeo, prism, xf, hash } from './axe.js';

const PAL = {
  w: [[46, 30, 18], [74, 50, 30], [104, 72, 44], [136, 98, 62], [170, 130, 86], [204, 166, 116]],   // veistetty koivu/juurakko
  r: [[34, 22, 14], [58, 38, 22], [84, 56, 32], [112, 78, 46], [142, 104, 64]],                     // juurakon tumma, kiertyvä syy
  l: [[40, 24, 16], [70, 42, 26], [102, 64, 40], [136, 92, 60], [168, 124, 84]],                    // nahkasuikale
};

function clubTexture() {
  return canvasTex(64, 64, (g) => {
    const img = g.createImageData(64, 64);
    const put = (x, y, c) => { const i = (y * 64 + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    // --- Varsi (x 0-31, y 0-63): puukon veistämät pitkät lastut. Jokaisella lastulla on vaalea ylä/vasen reuna ja
    //     tumma alareuna; lastujen rajat ovat vinoja ja eri pituisia. Syy kulkee pystyyn ohuina viivoina.
    for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
      const col = x >> 2, off = (hash(col, 9) * 12) | 0, len = 9 + ((hash(col, 4) * 6) | 0);
      const sy = (y + off + (x & 3)) % len;
      let k = 3 + (col % 2);
      if (sy === 0) k = 1; else if (sy === 1) k = 5;              // lastun pää: tumma kolo + vaalea reuna
      else if ((x & 3) === 0) k = 4; else if ((x & 3) === 3) k = 2; // fasetin reunat
      if (k > 1 && x % 7 === 5 && hash(x, y >> 2) < 0.6) k--;     // syy
      if (y <= 1) k = 4;
      put(x, y, PAL.w[k]);
    }
    // --- Nuppi (x 32-63, y 0-31): juurakon kiertyvä syy (samankeskiset kaaret oksankyhmyjen ympäri),
    //     kyhmyissä tumma ydin ja vaalea reunus, kaksi lyöntijälkeä (vaalea, rispaantunut laikku).
    const knots = [[8, 9, 5], [23, 20, 6], [12, 26, 4]];
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      let best = 99, kd = 0;
      for (const [cx, cy, r] of knots) { const d = Math.hypot(x - cx, (y - cy) * 1.2) / r; if (d < best) { best = d; kd = d * r; } }
      let k;
      if (best < 0.35) k = 0;
      else if (best < 0.55) k = 4;
      else { const ring = Math.floor(kd * 0.9) % 3; k = [1, 2, 3][ring]; if (Math.floor(kd * 0.9) % 6 === 5) k = 1; }
      if (k > 0 && hash(x + 300, y) < 0.03) k = 4;
      put(32 + x, y, PAL.r[k]);
    }
    for (const [cx, cy, rw, rh] of [[22, 6, 4, 2.5], [6, 20, 3, 2]]) for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const d = Math.hypot((x - cx) / rw, (y - cy) / rh);
      if (d < 1) put(32 + x, y, PAL.w[d > 0.75 ? 2 : (hash(x, y + 70) < 0.3 ? 3 : 5)]);
    }
    // --- Nahkasuikale (x 32-63, y 32-47): vinot kierrokset, saumassa tumma rako, kulunut vaalea harja
    for (let y = 32; y < 48; y++) for (let x = 0; x < 32; x++) {
      const t = (x + (y - 32) * 2) % 8;
      let k = [0, 2, 3, 4, 3, 2, 2, 1][t];
      if (hash(x + 11, y) < 0.04) k = Math.max(1, k - 1);
      put(32 + x, y, PAL.l[k]);
    }
    // --- Naru (x 32-63, y 48-63): kuitunaru kuten kirveessä
    const C = [[52, 42, 28], [92, 76, 50], [130, 110, 76], [166, 146, 104], [198, 180, 136]];
    for (let y = 48; y < 64; y++) for (let x = 0; x < 32; x++) {
      const ly = y - 48; let k;
      if (ly % 5 === 4) k = 0; else { k = [1, 2, 3, 4, 2][(x + (ly % 5) * 2) % 5]; if (ly % 5 === 0) k = Math.max(1, k - 1); }
      put(32 + x, y, C[k]);
    }
    g.putImageData(img, 0, 0);
  }, { mip: false });
}

// Muhkurainen nuppi: prisma, jonka renkaiden kärkiä siirretään kiinteällä hajautuksella (ei satunnaisuutta)
function knob(rings, n, u0, u1, v0, v1) {
  const tris = prism(rings, n, u0, u1, v0, v1, 0.3);
  const bump = (p) => {
    const a = Math.atan2(p[2], p[0]), k = Math.round(((a + Math.PI) / (Math.PI * 2)) * n) % n, r = Math.round(p[1] * 200);
    const h = hash(k + 13, r + 500);
    const s = 1 + (h - 0.5) * 0.22;
    return [p[0] * s, p[1] + (hash(k, r) - 0.5) * 0.008, p[2] * s];
  };
  return tris.map((tri) => tri.map((q) => ({ p: bump(q.p), uv: q.uv })));
}

let _geo = null, _mat = null;
export function makeClub() {
  if (!_geo) {
    const U = (px) => px / 64, V = (px) => 1 - px / 64;
    const tris = [];
    // varsi: kahdeksan tahkoa, ohut kahvasta ja paksunee nuppia kohti, pienoinen nuppi kahvan päässä
    tris.push(...prism([[-0.2, 0.022], [-0.185, 0.026], [-0.17, 0.019], [-0.05, 0.02], [0.08, 0.023], [0.2, 0.029], [0.3, 0.036]],
      8, U(0), U(32), V(0), V(64) + 0.001, 0.1));
    // juurakkonuppi
    tris.push(...knob([[0.29, 0.036], [0.33, 0.056, 0.004], [0.38, 0.068, 0.006, 0.003], [0.44, 0.071, 0.002, -0.003], [0.5, 0.062, -0.004], [0.545, 0.04, -0.003], [0.56, 0.012]],
      9, U(32), U(64), V(0), V(32)));
    // oksankyhmyt
    for (const [rz, rx, y] of [[1.25, 0.3, 0.4], [-1.3, -0.4, 0.46], [1.0, -1.9, 0.5]]) {
      tris.push(...xf(prism([[0, 0.02], [0.05, 0.022], [0.075, 0.017], [0.084, 0.007]], 6, U(36), U(48), V(4), V(14)), { rz, rx, t: [0, y, 0] }));
    }
    // nahkasuikale kahvassa: kaksi vinoa kerrosta
    tris.push(...xf(prism([[-0.075, 0.025], [0.075, 0.025]], 8, U(32), U(64), V(32), V(48), 0.2), { rz: 0.03, t: [0, -0.09, 0] }));
    // naru nupin juuressa
    tris.push(...xf(prism([[-0.012, 0.039], [0.012, 0.039]], 8, U(32), U(64), V(48), V(64), 0.5), { rz: 0.12, rx: 0.08, t: [0, 0.29, 0] }));
    _geo = flatGeo(tris);
    _mat = new THREE.MeshLambertMaterial({ map: clubTexture(), flatShading: true, side: THREE.DoubleSide });
  }
  const m = new THREE.Mesh(_geo, _mat);
  m.castShadow = true;
  m.name = 'nuija';
  return m;
}
