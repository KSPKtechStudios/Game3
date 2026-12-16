// Kartan kaiverruskuvitus: muinaisten karttojen (Carta Marina, 1539) tyyliin seepiamusteella piirretyt koristeet
// tuntemattomalle pergamentille. Ei pikselitaidetta: ohuet vapaat viivat, varjostus viivoituksella, hieman
// epätarkka käsi (kiinteä hajautus). Jokaisesta aiheesta on muutama muunnelma, jotka piirretään kerran omille
// canvaksilleen ja kopioidaan kartalle.
const INK = '#3a2816';

// kiinteä näennäissatunnaisuus muunnelmille
function rng(seed) { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

// Kynä: viivat pienellä vapinalla, ettei kuva näytä koneelliselta
function pen(g, r) {
  const j = (v, a = 0.35) => v + (r() - 0.5) * a;
  return {
    line(x0, y0, x1, y1, w = 1) { g.lineWidth = w; g.beginPath(); g.moveTo(j(x0), j(y0)); g.quadraticCurveTo(j((x0 + x1) / 2, 0.9), j((y0 + y1) / 2, 0.9), j(x1), j(y1)); g.stroke(); },
    path(pts, w = 1, close = false, fill = null) {
      g.lineWidth = w; g.beginPath(); g.moveTo(j(pts[0][0]), j(pts[0][1]));
      for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i], [nx, ny] = pts[i + 1]; g.quadraticCurveTo(j(x), j(y), (x + nx) / 2, (y + ny) / 2); }
      const L = pts[pts.length - 1]; g.lineTo(j(L[0]), j(L[1]));
      if (close) g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
      g.stroke();
    },
    // viivoitus suljetun muodon sisään (leikkaus), kulma a, väli s
    hatch(pts, a, s, w = 0.6) {
      g.save(); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.clip();
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs) - 40, x1 = Math.max(...xs) + 40, y0 = Math.min(...ys) - 40, y1 = Math.max(...ys) + 40;
      const c = Math.cos(a), sn = Math.sin(a), R = Math.hypot(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      g.lineWidth = w; g.beginPath();
      for (let t = -R; t < R; t += s) { g.moveTo(cx + c * -R - sn * t, cy + sn * -R + c * t); g.lineTo(cx + c * R - sn * t, cy + sn * R + c * t); }
      g.stroke(); g.restore();
    },
  };
}

// aaltokiehkura: Carta Marinan meri on täynnä lyhyitä kaarevia viivoja
function waveCurl(P, x, y, w, r) {
  P.path([[x - w, y + 1], [x - w * 0.5, y - 2.2 - r() * 1.2], [x, y], [x + w * 0.5, y - 2 - r()], [x + w, y + 1]], 0.8);
}
function seaWaves(g, P, r, W, H, n = 14) {
  for (let i = 0; i < n; i++) waveCurl(P, 8 + r() * (W - 16), 6 + r() * (H - 10), 5 + r() * 5, r);
}

// ---------- aiheet (piirretään alueeseen W x H, pohjaviiva alhaalla) ----------
const ART = {
  // merikäärme: kiemurainen ruumis aaltojen yllä, piikkiharja, kita auki
  serpent(g, P, r, W, H) {
    const base = H * 0.72, humps = [[16, 0], [34, 1], [52, 0]];
    for (const [x] of humps) {
      const top = base - 13 - r() * 4;
      const outer = [[x - 9, base], [x - 9, top + 5], [x, top], [x + 9, top + 5], [x + 9, base]];
      const inner = [[x - 4, base], [x - 4, top + 9], [x, top + 6], [x + 4, top + 9], [x + 4, base]];
      g.fillStyle = '#e6d3a8'; g.beginPath(); g.moveTo(...outer[0]); outer.forEach((p) => g.lineTo(...p)); inner.reverse().forEach((p) => g.lineTo(...p)); g.fill();
      P.path(outer, 1.3); P.path(inner.reverse(), 0.9);
      for (let k = -2; k <= 2; k++) P.line(x + k * 2.5, top + 6 - Math.abs(k), x + k * 3.2, top + 1 - Math.abs(k) * 0.5, 0.8);   // harja
      P.hatch([[x + 2, top + 3], [x + 9, top + 5], [x + 9, base], [x + 4, base], [x + 4, top + 9]], 0.9, 1.6, 0.45);
    }
    // pää ja kaula
    const hx = 66, hy = base - 20;
    P.path([[60, base], [61, hy + 8], [hx, hy], [hx + 9, hy - 1], [hx + 14, hy + 2], [hx + 8, hy + 4], [hx + 13, hy + 7], [hx + 5, hy + 8], [66, base]], 1.3, false, '#e6d3a8');
    g.fillStyle = INK; g.beginPath(); g.arc(hx + 6, hy + 1.5, 1, 0, 7); g.fill();
    P.line(hx + 2, hy - 1, hx - 2, hy - 7, 0.9); P.line(hx + 5, hy - 1, hx + 3, hy - 8, 0.9);   // sarvet
    P.hatch([[61, hy + 8], [hx, hy + 4], [hx + 5, hy + 8], [66, base]], -0.7, 1.7, 0.45);
    // pyrstö
    P.path([[4, base], [2, base - 7], [-1, base - 10]], 1.1); P.path([[2, base - 7], [6, base - 11]], 1);
    seaWaves(g, P, r, W, H, 9);
    for (let x = 6; x < W - 6; x += 9) waveCurl(P, x, base + 3, 4.2, r);
  },
  // tursas: muinainen merihirviö; pyöreä kupolipää, isot silmät ja lonkerot kiertyvät ylös aalloista
  tursas(g, P, r, W, H) {
    const b = H * 0.74, cx = W / 2;
    // lonkerot taakse: S-kaari ja kierteinen kärki
    const tent = (x0, dir, hgt, w) => {
      const pts = [];
      for (let t = 0; t <= 1.001; t += 0.08) pts.push([x0 + dir * (Math.sin(t * 3.4) * 7 + t * 10), b - t * hgt]);
      const [ex, ey] = pts[pts.length - 1];
      for (let a = 0.4; a < 7.4; a += 0.45) { const rr = 4.2 * (1 - a / 8.5); pts.push([ex - dir * 4.2 + dir * Math.cos(a) * rr, ey - Math.sin(a) * rr]); }
      P.path(pts, w);
      for (let k = 2; k < 10; k += 2) { const [px, py] = pts[k]; g.fillStyle = '#3a2816'; g.beginPath(); g.arc(px + dir * 1.6, py, 0.55, 0, 7); g.fill(); }   // imukupit
    };
    tent(cx - 26, -1, 30 + r() * 6, 1.2); tent(cx - 16, -1, 22 + r() * 5, 1.05);
    tent(cx + 26, 1, 32 + r() * 6, 1.2); tent(cx + 17, 1, 21 + r() * 5, 1.05);
    // pää
    const head = [];
    for (let a = 0; a <= Math.PI + 0.01; a += 0.2) head.push([cx + Math.cos(a) * 15, b - 2 - Math.sin(a) * 17]);
    P.path(head, 1.4, false, '#e6d3a8');
    P.hatch([[cx + 4, b - 18], [cx + 15, b - 8], [cx + 15, b - 2], [cx + 5, b - 2]], 0.9, 1.5, 0.45);
    for (const ex of [-6, 6]) {   // silmät
      g.fillStyle = '#efe0bb'; g.beginPath(); g.ellipse(cx + ex, b - 9, 3.4, 2.6, 0, 0, 7); g.fill();
      P.path([[cx + ex - 3.4, b - 9], [cx + ex, b - 11.8], [cx + ex + 3.4, b - 9], [cx + ex, b - 6.4], [cx + ex - 3.4, b - 9]], 0.9);
      g.fillStyle = '#3a2816'; g.beginPath(); g.arc(cx + ex + 0.4, b - 9, 1.2, 0, 7); g.fill();
      P.line(cx + ex - 4, b - 13 - (ex > 0 ? 0 : 1), cx + ex + 3, b - 13.5 + (ex > 0 ? -1 : 0), 0.9);   // kulmat
    }
    for (let k = -2; k <= 2; k++) P.line(cx + k * 5, b - 16 + Math.abs(k) * 1.5, cx + k * 6.5, b - 21 + Math.abs(k) * 2.5, 0.7);   // piikit
    seaWaves(g, P, r, W, H, 9);
    for (let x = 5; x < W - 5; x += 8) waveCurl(P, x, b + 2, 4.2, r);
  },
  // valas: kyttyräselkä, suihku, pyrstö
  whale(g, P, r, W, H) {
    const b = H * 0.72;
    const body = [[10, b], [12, b - 12], [24, b - 19], [42, b - 17], [54, b - 9], [58, b], [10, b]];
    P.path(body, 1.3, true, '#e6d3a8');
    P.hatch([[12, b - 4], [30, b - 8], [52, b - 5], [58, b], [10, b]], 0.2, 1.4, 0.45);
    g.fillStyle = INK; g.beginPath(); g.arc(17, b - 9, 1.2, 0, 7); g.fill();
    P.path([[15, b - 4], [20, b - 3], [25, b - 4]], 0.9);           // suu
    P.path([[34, b - 17], [36, b - 22], [41, b - 18]], 1, false, '#e6d3a8');   // evä
    P.path([[58, b - 3], [64, b - 13], [68, b - 9], [63, b - 4], [70, b - 2]], 1.1);   // pyrstö
    for (const dx of [-3, 0, 3]) P.path([[22, b - 19], [22 + dx * 0.6, b - 27], [22 + dx * 1.6, b - 32]], 0.8);   // suihku
    seaWaves(g, P, r, W, H, 8);
    for (let x = 6; x < W - 6; x += 8) waveCurl(P, x, b + 3, 4, r);
  },
  // laiva: pyöreä runko, yksi masto ja raidallinen purje
  ship(g, P, r, W, H) {
    const b = H * 0.7, cx = W / 2;
    P.path([[cx - 22, b - 10], [cx - 16, b], [cx + 16, b], [cx + 24, b - 11]], 1.3);
    P.path([[cx - 22, b - 10], [cx - 26, b - 14]], 1.1); P.path([[cx + 24, b - 11], [cx + 28, b - 17]], 1.1);
    P.hatch([[cx - 21, b - 9], [cx + 23, b - 10], [cx + 16, b], [cx - 16, b]], 0.15, 1.5, 0.5);
    P.line(cx, b - 10, cx, b - 42, 1.2);
    const sail = [[cx - 13, b - 38], [cx + 13, b - 38], [cx + 15, b - 16], [cx - 15, b - 16]];
    P.path(sail, 1.1, true, '#efe0bb');
    for (let k = 1; k < 4; k++) P.line(cx - 13 + k * 6.6, b - 38, cx - 15 + k * 7.6, b - 16, 0.6);
    P.hatch([[cx + 6, b - 38], [cx + 13, b - 38], [cx + 15, b - 16], [cx + 8, b - 16]], 1.2, 1.4, 0.4);
    P.path([[cx, b - 42], [cx + 8, b - 44], [cx + 5, b - 41], [cx + 9, b - 39], [cx, b - 40]], 0.9);
    seaWaves(g, P, r, W, H, 7);
    for (let x = 6; x < W - 6; x += 8) waveCurl(P, x, b + 3, 4, r);
  },
  waves(g, P, r, W, H) { seaWaves(g, P, r, W, H, 16); },
  // kuusikko: kerroksittaiset oksat, varjopuoli viivoitettu
  spruce(g, P, r, W, H) {
    const n = 2 + ((r() * 3) | 0);
    const trees = Array.from({ length: n }, (_, i) => [10 + (i + 0.5) * (W - 20) / n + (r() - 0.5) * 6, H - 4 - r() * 6, 22 + r() * 14]).sort((a, b) => a[1] - b[1]);
    for (const [x, b, h] of trees) {
      const w = h * 0.36, out = [[x, b - h]];
      for (let k = 1; k <= 4; k++) { const y = b - h + (h - 4) * k / 4; out.push([x + w * k / 4 + 1.5, y], [x + w * (k - 0.6) / 4, y - 1.5]); }
      const L = out.slice(1).map(([px, py]) => [2 * x - px, py]).reverse();
      const shape = [...out, [x + 2, b - 4], [x - 2, b - 4], ...L];
      P.path(shape, 1, true, '#e8d6ac');
      P.hatch([[x, b - h], ...out.slice(1), [x + 1, b - 4]], 1.25, 1.5, 0.5);
      P.line(x, b - 4, x, b, 1.2);
    }
    P.line(4, H - 1, W - 4, H - 1, 0.6);
  },
  // lehtipuut: pyöreät latvukset kaarilla
  birch(g, P, r, W, H) {
    for (let i = 0; i < 2; i++) {
      const x = W * (0.32 + i * 0.36) + (r() - 0.5) * 4, b = H - 3, h = 24 + r() * 6, R = 8 + r() * 2;
      P.line(x, b, x, b - h + R, 1.2); P.line(x - 1, b - 6, x + 1, b - 6, 0.8); P.line(x - 1, b - 11, x + 1, b - 11, 0.8);
      const cy = b - h + R, pts = [];
      for (let k = 0; k <= 12; k++) { const a = Math.PI * 0.95 - k / 12 * Math.PI * 1.9, rr = R + (k % 2 ? 1.6 : 0); pts.push([x + Math.cos(a) * rr, cy - Math.sin(a) * rr * 0.9]); }
      P.path(pts, 1, true, '#e8d6ac');
      P.hatch(pts.slice(5), 1.0, 1.6, 0.45);
    }
    P.line(4, H - 1, W - 4, H - 1, 0.6);
  },
  // vuoret: huiput, harjanne, oikea kylki viivoitettu, korkeilla lumi (ei viivoitusta ylhäällä)
  mountain(g, P, r, W, H, snow) {
    const peaks = [[W * 0.35, 30 + r() * 6], [W * 0.66, 22 + r() * 6]];
    for (const [x, h] of peaks.reverse()) {
      const b = H - 2, w = h * 0.85, top = [x, b - h];
      const shape = [[x - w, b], [x - w * 0.45, b - h * 0.55], top, [x + w * 0.4, b - h * 0.6], [x + w, b]];
      P.path(shape, 1.2, false, '#e8d6ac');
      const cut = snow ? 0.38 : 0;
      P.hatch([[x, b - h * (1 - cut)], [x + w * 0.4, b - h * 0.6], [x + w, b], [x + 2, b]], 1.35, 1.5, 0.5);
      P.path([[x, b - h], [x + 2, b - h * 0.7], [x - 1, b - h * 0.45], [x + 1, b - h * 0.2]], 0.7);
      if (snow) P.path([[x - w * 0.22, b - h * 0.75], [x - 2, b - h * 0.68], [x + 3, b - h * 0.74], [x + w * 0.2, b - h * 0.68]], 0.7);
    }
  },
  // suo: ruokotupsut ja vesiviivoja
  reeds(g, P, r, W, H) {
    for (let i = 0; i < 3; i++) {
      const x = 12 + i * (W - 24) / 2 + (r() - 0.5) * 6, b = H - 6;
      for (let k = -2; k <= 2; k++) P.path([[x + k, b], [x + k * 2.2, b - 7], [x + k * 3.4 + (r() - 0.5), b - 13 - r() * 4]], 0.8);
      g.fillStyle = INK; g.beginPath(); g.ellipse(x + 1, b - 15, 1, 2.6, 0.2, 0, 7); g.fill();
    }
    for (let k = 0; k < 4; k++) { const y = H - 4 + (k % 2) * 2, x = 6 + r() * (W - 26); P.line(x, y, x + 10 + r() * 8, y, 0.7); }
  },
  // niitty: heinätupsut ja kukkia
  grass(g, P, r, W, H) {
    for (let i = 0; i < 4; i++) {
      const x = 8 + r() * (W - 16), b = H - 3 - r() * 8;
      for (let k = -1; k <= 1; k++) P.line(x, b, x + k * 3 + (r() - 0.5), b - 5 - r() * 3, 0.7);
      if (r() < 0.5) { g.beginPath(); g.arc(x + 4, b - 8, 1.3, 0, 7); g.lineWidth = 0.6; g.stroke(); }
    }
  },
  // riimukivi seidan lähellä: pystykivi, riimuja ja halkeama
  rune(g, P, r, W, H) {
    const x = W / 2, b = H - 3;
    const st = [[x - 9, b], [x - 10, b - 18], [x - 6, b - 30], [x + 2, b - 33], [x + 8, b - 27], [x + 10, b - 12], [x + 9, b]];
    P.path(st, 1.3, true, '#ecdcb4');
    P.hatch([[x + 3, b - 32], [x + 8, b - 27], [x + 10, b - 12], [x + 9, b], [x + 4, b]], 1.3, 1.4, 0.5);
    g.strokeStyle = '#7a2a14';
    P.line(x - 3, b - 25, x - 3, b - 7, 1.1); P.line(x - 3, b - 23, x + 2, b - 19, 1.1); P.line(x - 3, b - 17, x + 2, b - 13, 1.1);
    P.line(x + 3, b - 26, x + 3, b - 18, 1.1);
    g.strokeStyle = INK;
    P.line(x - 14, b, x + 14, b, 0.8);
    for (let k = 0; k < 4; k++) P.line(x - 14 + k * 2, b + 2, x - 10 + k * 2, b + 2, 0.5);
  },
  // hirvi metsän reunalla (eläimiä on havu- ja aarnimetsissä)
  elk(g, P, r, W, H) {
    const b = H - 3, x = W * 0.45;
    const body = [[x - 16, b - 16], [x - 14, b - 22], [x + 6, b - 24], [x + 12, b - 26], [x + 16, b - 31], [x + 22, b - 30], [x + 24, b - 26], [x + 20, b - 25], [x + 15, b - 19], [x + 8, b - 15], [x - 14, b - 14]];
    P.path(body, 1.2, true, '#e8d6ac');
    P.hatch([[x - 14, b - 18], [x + 8, b - 19], [x + 8, b - 15], [x - 14, b - 14]], 0.3, 1.4, 0.45);
    for (const lx of [x - 13, x - 9, x + 4, x + 8]) P.line(lx, b - 15, lx + (r() - 0.5) * 2, b, 1);
    // sarvet lapioina
    P.path([[x + 17, b - 31], [x + 13, b - 37], [x + 9, b - 38], [x + 11, b - 35], [x + 7, b - 36]], 0.9);
    P.path([[x + 19, b - 31], [x + 22, b - 38], [x + 26, b - 39], [x + 24, b - 36], [x + 28, b - 36]], 0.9);
    g.fillStyle = INK; g.beginPath(); g.arc(x + 20, b - 28, 0.8, 0, 7); g.fill();
    P.line(4, b, W - 4, b, 0.6);
  },
};
export const ART_SIZE = { tursas: [84, 54], serpent: [84, 44], whale: [76, 40], ship: [64, 56], waves: [70, 30], spruce: [56, 44], birch: [50, 38], mountain: [70, 40], reeds: [50, 26], grass: [40, 18], rune: [40, 40], elk: [62, 44] };

// esipiirretyt muunnelmat (dpr-tarkkuudella)
const cache = new Map();
export function artSprite(kind, variant, scale, snow = false) {
  const id = kind + variant + '|' + scale + (snow ? 's' : '');
  if (cache.has(id)) return cache.get(id);
  const [W, H] = ART_SIZE[kind], c = document.createElement('canvas');
  c.width = Math.ceil(W * scale); c.height = Math.ceil(H * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale); g.strokeStyle = INK; g.fillStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round';
  const r = rng(variant * 31 + kind.length * 7 + 1);
  ART[kind](g, pen(g, r), r, W, H, snow);
  cache.set(id, c);
  return c;
}

// ---------- tuuliruusu: 32 sakaraa, puolet varjostettu, kehä asteikolla, pohjoisessa P ----------
export function compassRose(g, cx, cy, R) {
  g.save(); g.translate(cx, cy); g.strokeStyle = INK; g.lineJoin = 'round';
  g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, R * 0.98, 0, 7); g.stroke();
  g.lineWidth = 0.7; g.beginPath(); g.arc(0, 0, R * 0.88, 0, 7); g.stroke();
  for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2, r0 = k % 2 ? R * 0.92 : R * 0.88; g.beginPath(); g.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0); g.lineTo(Math.sin(a) * R * 0.98, -Math.cos(a) * R * 0.98); g.stroke(); }
  const point = (a, len, wd, dark) => {
    const tx = Math.sin(a) * len, ty = -Math.cos(a) * len, px = Math.cos(a) * wd, py = Math.sin(a) * wd;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(tx, ty); g.lineTo(px, py); g.closePath(); g.fillStyle = dark ? INK : '#efe0bb'; g.fill(); g.lineWidth = 0.6; g.stroke();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(tx, ty); g.lineTo(-px, -py); g.closePath(); g.fillStyle = dark ? '#efe0bb' : INK; g.fill(); g.stroke();
  };
  for (let k = 0; k < 16; k++) point(k * Math.PI / 8 + Math.PI / 16, R * 0.5, R * 0.05, k % 2);
  for (let k = 0; k < 8; k++) point(k * Math.PI / 4 + Math.PI / 8, R * 0.66, R * 0.08, k % 2);
  for (let k = 0; k < 4; k++) point(k * Math.PI / 2 + Math.PI / 4, R * 0.72, R * 0.11, k % 2);
  for (let k = 0; k < 4; k++) point(k * Math.PI / 2, R * 0.86, R * 0.14, k % 2 === 0);
  g.beginPath(); g.arc(0, 0, R * 0.07, 0, 7); g.fillStyle = '#efe0bb'; g.fill(); g.lineWidth = 0.8; g.stroke();
  g.fillStyle = '#7a2a14'; g.font = `700 ${Math.round(R * 0.32)}px 'Cinzel', Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText('P', 0, -R * 1.04);
  g.restore();
}
