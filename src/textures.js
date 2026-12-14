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
  t.anisotropy = 16; // three rajaa laitteen maksimiin; pitää maaston tekstuurit terävinä viistossa kulmassa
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

// Kivi (siirtolohkare): graniitin rakeisuus (vaaleat maasälpä- ja tummat kiillepilkut), halkeamat ja jäkäläläiskät.
// Sammal tulee pinnan suunnan mukaan varjostimessa (mossify), joten tekstuuri on puhdasta kiveä.
export function boulderTexture() {
  // graniittilohkare: pehmeät isot sävyvaihtelut (kulunut pinta), tasainen rae (maasälpä, kiille, kvartsi
  // 1–2 px rakeina), harvat ohuet halkeamat ja pienet pyöreät jäkälälaikut
  const W = 128, H = 128;
  const n1 = pnoise(W, H, 32, 81), n2 = pnoise(W, H, 32, 82), n3 = pnoise(W, H, 64, 83), r = rng(84);
  const lich = pnoise(W, H, 8, 85), grain = pnoise(W, H, 2, 87), warm = pnoise(W, H, 64, 88);
  const pix = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let l = 0.64 + (n1(x, y) - 0.5) * 0.22 + (n3(x, y) - 0.5) * 0.18 + (grain(x, y) - 0.5) * 0.12;
    const c = Math.abs(n2(x, y) - 0.5);
    if (c < 0.012) l *= 0.6;                                                    // ohut halkeama
    else if (c < 0.022) l *= 1.06;
    const w = (warm(x, y) - 0.5) * 0.12;                                        // lämmin/kylmä vivahde
    let col = [l * (232 + w * 160), l * (228 + w * 60), l * (222 - w * 90)];
    const q = r();
    if (q < 0.07) col = col.map((v, i) => v * [1.12, 1.05, 1.0][i]);          // maasälpä: punertava
    else if (q < 0.11) col = col.map((v) => v * 0.74);                         // kiille: tumma
    else if (q < 0.14) col = col.map((v) => v * 1.15);                          // kvartsi: kirkas
    const lv = lich(x, y);
    if (lv > 0.76) col = lv > 0.82 ? [150, 158, 112] : [176, 184, 140];         // jäkälä
    const i = (y * W + x) * 3; pix[i] = col[0]; pix[i + 1] = col[1]; pix[i + 2] = col[2];
  }
  return genTex(W, H, (x, y) => { const i = (y * W + x) * 3; return [cl(pix[i]), cl(pix[i + 1]), cl(pix[i + 2])]; });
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
// Lahopuun kuori: pystysuuntaiset kaarnalevyt ja halkeamat, sammaltuppaat (vaalea valoreuna, tumma pohja),
// jäkäläpilkut ja kuoren alta paljastunut lahonnut, punaruskea puu
export function mossyBarkTexture() {
  const W = 64, H = 128;
  const n1 = pnoise(W, H, 16, 47), n2 = pnoise(W, H, 6, 48), n3 = pnoise(W, H, 24, 46), r = rng(49);
  const plate = pnoise(W, H, 4, 45);
  return genTex(W, H, (x, y) => {
    const crack = Math.abs(((x + n2(x, y) * 6) % 8) - 4) < 0.7;            // pystyhalkeamat
    let l = 0.72 + plate(x, Math.floor(y / 3) * 3) * 0.3 + (r() - 0.5) * 0.08;
    const moss = n1(x, y) * 0.75 + n3(x, y) * 0.35;
    const rot = n3(x + 31, y + 7) > 0.72;
    if (moss > 0.62) {                                                     // sammaltuppaat
      const edge = moss < 0.66;
      const tuft = (x + y * 3) % 5 === 0 ? 0.85 : 1;
      const k = (edge ? 0.8 : 1.0 + (moss - 0.66) * 0.8) * tuft * (0.9 + r() * 0.15);
      return [cl(70 * k), cl(112 * k), cl(40 * k)];
    }
    if (rot) return [cl(122 * l), cl(76 * l), cl(52 * l)];                 // lahonnut puu
    if (r() < 0.012) return [cl(170), cl(176), cl(140)];                   // jäkäläpilkku
    if (crack) l *= 0.55;
    return [cl(84 * l), cl(68 * l), cl(54 * l)];
  });
}

// Saniaisen lehti (kotkansiipi / metsäalvejuuri): keskiruoti, vuorottaiset lehdykät, joissa pienet liuskat;
// lehti suippenee kärkeä ja tyveä kohti. Kärki ylhäällä (v = 1), tyvi alhaalla.
export function fernTexture() {
  const W = 64, H = 128, r = rng(61);
  return canvasTex(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    const c = W / 2;
    const px = (x, y, rr, gg, bb) => { g.fillStyle = `rgb(${cl(rr)},${cl(gg)},${cl(bb)})`; g.fillRect(x, y, 1, 1); };
    for (let k = 0; k < 22; k++) {                       // lehdykät tyvestä kärkeen, vuorotellen
      for (const side of [-1, 1]) {
        const t = (k + (side > 0 ? 0.5 : 0)) / 22;      // 0 = kärki, 1 = tyvi
        const y0 = 4 + t * (H - 10);
        const len = Math.sin(Math.min(1, (1 - t) * 0.15 + t * 1.15) * Math.PI) * (c - 3) * (0.35 + 0.65 * Math.min(1, t * 2.2));
        const tone = 0.85 + r() * 0.2;
        for (let i = 1; i < len; i++) {
          const x = c + side * i;
          const yy = y0 - i * 0.45;                       // lehdykät osoittavat kärkeä kohti
          const lob = (i % 4 < 2) ? 1.6 : 0.9;              // liuskat
          const wdt = Math.max(1, (1 - i / len) * 3.2 + lob * 0.6);
          for (let d = -wdt; d <= wdt; d++) {
            const shade = d < 0 ? 1.08 : 0.84;              // yläreuna valo, alareuna varjo
            px(Math.round(x), Math.round(yy + d), 118 * tone * shade, 176 * tone * shade, 70 * tone * shade);
          }
          if (i % 4 === 0) px(Math.round(x), Math.round(yy), 92 * tone, 140 * tone, 54 * tone); // liuskojen väli
        }
      }
    }
    for (let y = 2; y < H; y++) { px(c, y, 110, 128, 62); px(c - 1, y, 132, 156, 74); }   // keskiruoti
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

// ---------- Pikselitaidetekstuurit (rajattu paletti, piirretyt muodot) ----------
function pixelArt(w, h, draw) {
  return canvasTex(w, h, (g) => {
    g.clearRect(0, 0, w, h);
    const img = g.createImageData(w, h);
    const put = (x, y, c) => {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const i = (y * w + x) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    };
    const line = (x0, y0, x1, y1, c) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c);
    };
    draw(put, line, img);
    g.putImageData(img, 0, 0);
  });
}
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

// Kuusen oksa (128 px): keskiranka tyvestä (alhaalla) kärkeen, vuorottelevat sivuversot ja niiden pikkuversot,
// neulaset lyhyinä vinoina vetoina. Varjopuoli tummempi, versojen kärjissä vaaleaa uutta kasvua.
export function spruceBranchTexture() {
  const P = ['#14281b', '#1d3824', '#264a2d', '#315c35', '#3f6f3e', '#55864a', '#77a35a'].map(hex);
  const TW = ['#3a2a1e', '#5a402b'].map(hex);
  const r = rng(131);
  return pixelArt(128, 128, (put, line) => {
    const needleRow = (x0, y0, x1, y1, dirSide, light) => {
      const n = Math.hypot(x1 - x0, y1 - y0);
      const ux = (x1 - x0) / n, uy = (y1 - y0) / n;
      for (let s = 0; s < n; s += 1.3) {
        const k = s / n, x = x0 + ux * s, y = y0 + uy * s;
        const len = 3 + (1 - k) * 2 + (r() < 0.3 ? 1 : 0);
        for (const sd of [-1, 1]) {
          // neulanen osoittaa eteenpäin ja sivulle
          const nx = ux * 0.55 + -uy * sd * 0.85, ny = uy * 0.55 + ux * sd * 0.85;
          const shade = sd === dirSide ? light : light - 2;
          const ci = Math.max(0, Math.min(6, shade + (k > 0.8 ? 1 : 0) + (r() < 0.15 ? 1 : 0) - (r() < 0.1 ? 1 : 0)));
          line(x, y, x + nx * len, y + ny * len, P[ci]);
        }
      }
      // uusi vaalea kasvu kärjessä
      for (let i = 0; i < 3; i++) put(x1 + ux * i, y1 + uy * i, P[6]);
    };
    const cx = 64;
    const twigs = [];
    for (let i = 0, y = 118; y > 12; i++, y -= 8) {
      const t = (124 - y) / 112;
      const half = 58 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI * 0.9);
      const side = i % 2 ? 1 : -1;
      const len = half * (0.85 + r() * 0.2);
      const ex = cx + side * len * 0.82, ey = y - len * 0.58;
      twigs.push([cx, y, ex, ey, side, t]);
    }
    // varjoisimmat (alimmat) ensin, kärjet päällimmäisiksi
    for (const [x0, y0, x1, y1, side, t] of twigs) {
      needleRow(x0, y0, x1, y1, side, 3);
      const L = Math.hypot(x1 - x0, y1 - y0);
      for (let s = 6; s < L - 4; s += 6) {
        const k = s / L, bx = x0 + (x1 - x0) * k, by = y0 + (y1 - y0) * k;
        const sl = (L - s) * 0.4 + 3;
        needleRow(bx, by, bx + side * sl * 0.45, by - sl * 0.9, side, 4);
      }
      line(x0, y0, x1, y1, TW[1]);
    }
    needleRow(cx, 12, cx, 2, 1, 5);
    line(cx, 126, cx, 6, TW[0]);
    line(cx + 1, 126, cx + 1, 30, TW[1]);
  });
}

// Männyn neulastupsu (128 px): useita versoja keskeltä, pitkät sinivihreät neulasparit kaartuvat ylöspäin.
export function pineTuftTexture() {
  const P = ['#16271f', '#1f382b', '#2a4a37', '#375e45', '#467453', '#5c8c62', '#7ca877'].map(hex);
  const TW = hex('#7a4a2c');
  const r = rng(141);
  return pixelArt(128, 128, (put, line) => {
    const shoots = [];
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2 + r() * 0.3;
      const len = 30 + r() * 24;
      shoots.push([a, len]);
    }
    shoots.sort((p, q) => Math.sin(p[0]) - Math.sin(q[0])); // takimmaiset ensin
    for (const [a, len] of shoots) {
      const x0 = 64 + Math.cos(a) * 6, y0 = 66 + Math.sin(a) * 5;
      const x1 = 64 + Math.cos(a) * len, y1 = 66 + Math.sin(a) * len * 0.8;
      const back = Math.sin(a) < 0;            // kuvan yläosa = tupsun takaosa -> tummempi
      for (let s = 0; s <= 1; s += 0.04) {
        const x = x0 + (x1 - x0) * s, y = y0 + (y1 - y0) * s;
        for (const sd of [-1, 1]) {
          const na = a + sd * (0.75 - s * 0.35) + (r() - 0.5) * 0.25;
          const nl = 11 + (1 - s) * 6 + r() * 3;
          const ex = x + Math.cos(na) * nl, ey = y + Math.sin(na) * nl * 0.85 - 2;
          const ci = Math.max(0, Math.min(6, (back ? 2 : 4) + Math.round(s * 2) + (r() < 0.2 ? 1 : 0) - (r() < 0.2 ? 1 : 0)));
          line(x, y, ex, ey, P[ci]);
        }
      }
      line(x0, y0, x1, y1, TW);
      for (let i = 0; i < 4; i++) put(x1 + Math.cos(a) * i, y1 + Math.sin(a) * i * 0.8, P[6]);
    }
  });
}

// Kuusen kaarna (64x128, saumaton): harmaanruskea, pienet epäsäännölliset hilseet (jitteröity solukuvio),
// osa reunoista tummia rakoja, hilseen yläreuna vaaleampi. Ei tiilirivejä.
export function spruceBarkTexture() {
  const C = ['#2b2622', '#3a342e', '#48413a', '#554d45', '#625950', '#71675d'].map(hex);
  const r = rng(171);
  const W = 64, H = 128, pts = [];
  for (let gy = 0; gy < H; gy += 7) for (let gx = 0; gx < W; gx += 6) pts.push([gx + r() * 6, gy + r() * 7, 1 + Math.floor(r() * 4)]);
  const wrapD = (a, b, m) => { const d = Math.abs(a - b) % m; return Math.min(d, m - d); };
  return pixelArt(W, H, (put) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let d1 = 1e9, d2 = 1e9, i1 = 0, i2 = 0;
      for (let i = 0; i < pts.length; i++) {
        const dx = wrapD(x, pts[i][0], W), dy = wrapD(y, pts[i][1], H) * 1.25;
        const d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; i2 = i1; d1 = d; i1 = i; } else if (d < d2) { d2 = d; i2 = i; }
      }
      let ci = pts[i1][2];
      const edge = Math.sqrt(d2) - Math.sqrt(d1);
      const crack = ((i1 * 7 + i2 * 13) % 3) !== 0;          // vain osa rajoista on rakoja
      if (edge < 0.9 && crack) ci = 0;
      else if (edge < 1.8 && y < pts[i1][1]) ci = Math.min(5, ci + 1); // yläreunan valo
      if (r() < 0.06) ci = Math.max(1, ci - 1);
      put(x, y, C[ci]);
    }
  });
}

// Männyn kaarna (64x512, v = 0..1 koko rungon korkeudelta): tyvellä paksu harmaanruskea laattakaarna
// syvine uurteineen, ylhäällä ohut oranssi hilseilevä peilikaarna.
export function pineBarkTexture() {
  const D = ['#1f1814', '#3a2e26', '#54463a', '#6b5a4a', '#857160'].map(hex);
  const O = ['#7a3e1e', '#a2552a', '#c46e36', '#dd8a48', '#efa968'].map(hex);
  const r = rng(161);
  const cols = Array.from({ length: 10 }, (_, i) => i * 6.4 + r() * 3);
  return pixelArt(64, 512, (put) => {
    for (let y = 0; y < 512; y++) {
      const v = 1 - y / 512;                                   // 0 = tyvi (kuvan alareuna)
      const mix = Math.min(1, Math.max(0, (v - 0.3) / 0.25));  // 0 paksu kaarna -> 1 oranssi
      for (let x = 0; x < 64; x++) {
        if (r() > mix) {
          // laattakaarna: pystysuorat laatat, uurteet välissä
          let dmin = 99;
          for (const c of cols) dmin = Math.min(dmin, Math.abs(((x - c + 32 + 64) % 64) - 32 + Math.sin(y * 0.09 + c) * 2));
          const plateY = (y + Math.round(cols[(x / 6.4) | 0] * 7)) % 22;
          let ci = dmin < 1.2 ? 0 : dmin < 2.2 ? 1 : 3;
          if (plateY === 0) ci = 1; else if (plateY === 1 && ci > 1) ci = 4;
          if (ci === 3 && r() < 0.2) ci = 2;
          put(x, y, D[ci]);
        } else {
          // oranssi hilse: lyhyitä vaakasuuntaisia suomuja
          const fy = (y + ((x * 7) % 5)) % 5;
          let ci = fy === 0 ? 1 : fy === 1 ? 3 : 2;
          if (r() < 0.08) ci = 4;
          if (r() < 0.05) ci = 0;
          put(x, y, O[ci]);
        }
      }
    }
  });
}

// Koivun lehtivarpu (128 px): yläreunasta roikkuvat ohuet varvut, joissa pienet vuorottelevat
// kolmiomaiset lehdet; valoisa puoli vaaleampi. v = 1 kiinnityskohta (yläreuna), v = 0 kärki.
export function birchLeafCardTexture() {
  // Koivun lehtimöykky (2 muunnelmaa, kumpikin 128x128 kortin puolikkaassa): pyöreä möykky pieniä kolmiomaisia
  // lehtiä, joiden välistä näkyy oksia ja taivasta; alareunasta riippuu rauduskoivun varpuja. Valo tulee
  // ylhäältä: yläreunan lehdet vaaleita ja kellertäviä, alaosa ja sisus tummempia.
  const P = ['#1f3a17', '#2b4c1c', '#3a6224', '#4b772b', '#5f8d33', '#77a63e', '#93bd4c', '#b2d066'].map(hex);
  const TW = ['#3b2f26', '#56463a'].map(hex);
  const r = rng(181);
  return pixelArt(256, 128, (put, line) => {
    for (let v = 0; v < 2; v++) {
      const ox = v * 128;
      // möykyn muoto: ympyröiden unioni
      const blobs = [[64, 52, 38]];
      for (let k = 0; k < 6; k++) { const a = r() * Math.PI * 2, d = 14 + r() * 18; blobs.push([64 + Math.cos(a) * d * 1.15, 50 + Math.sin(a) * d * 0.8, 15 + r() * 12]); }
      const inside = (x, y) => { let m = -1; for (const [bx, by, br] of blobs) m = Math.max(m, 1 - Math.hypot(x - bx, y - by) / br); return m; };
      // oksat möykyn sisällä
      for (let k = 0; k < 5; k++) {
        let x = 64 + (r() - 0.5) * 30, y = 30 + r() * 30; const a = (r() - 0.5) * 2.4 + Math.PI / 2;
        for (let i = 0; i < 26; i++) { x += Math.cos(a) * 1.2 + (r() - 0.5) * 0.6; y += Math.sin(a) * 0.9; put(ox + x, y, TW[i % 5 ? 0 : 1]); }
      }
      const leaves = [];
      const leafAt = (x, y, depth) => {
        // valaistus: ylhäältä vaalea, alhaalta ja sisältä tumma
        let l = 4.2 - (y - 14) / 22 + depth * 1.6 + (r() - 0.5) * 2.2;
        leaves.push([x, y, Math.max(0, Math.min(7, Math.round(l))), r() < 0.5 ? 1 : -1]);
      };
      for (let k = 0; k < 900; k++) {
        const x = 8 + r() * 112, y = 4 + r() * 96, m = inside(x, y);
        if (m <= 0) continue;
        if (r() > 0.25 + m * 1.6) continue;                      // reunat harvempia (aukkoja)
        leafAt(x, y, Math.min(1, (1 - m) * 1.2) - 0.4);
      }
      // riippuvat varvut möykyn alareunasta
      for (let k = 0; k < 9; k++) {
        let x = 26 + r() * 76, y = 0; for (let yy = 100; yy > 20; yy--) if (inside(x, yy) > 0.05) { y = yy - 4; break; }
        if (!y) continue;
        const len = 18 + r() * 26, sway = (r() - 0.5) * 0.35;
        for (let i = 0; i < len; i++) {
          x += sway + Math.sin(i * 0.25 + k) * 0.25; y += 1;
          if (y > 126) break;
          put(ox + x, y, TW[0]);
          if (i % 3 === 1) leaves.push([x + (i % 6 < 3 ? 2 : -2), y, Math.max(0, 3 - (i > len * 0.6 ? 1 : 0) + Math.round((r() - 0.5) * 2)), i % 6 < 3 ? 1 : -1]);
        }
      }
      leaves.sort((a, b) => a[2] - b[2]);                          // tummat (takana) ensin, vaaleat päälle
      for (const [x, y, ci, dir] of leaves) {
        // rauduskoivun lehti: kolmiomainen, kärki alaspäin, 4-5 px; varjopuoli tummempi
        const c = P[ci], cd = P[Math.max(0, ci - 1)], cl2 = P[Math.min(7, ci + 1)];
        put(ox + x - 1, y, cl2); put(ox + x, y, c); put(ox + x + 1, y, c); if (dir > 0) put(ox + x + 2, y, cd); else put(ox + x - 2, y, cl2);
        put(ox + x - 1, y + 1, c); put(ox + x, y + 1, c); put(ox + x + 1, y + 1, cd);
        put(ox + x, y + 2, cd); put(ox + x + dir * 0.6, y + 3, P[Math.max(0, ci - 2)]);
      }
    }
  });
}

// Tervalepän lehtimöykky: tummanvihreät, kiiltävät, pyöreät lehdet (kärki lovinen), tiheä möykky ilman riippuvia
// varpuja; sävyt kylmemmät ja tummemmat kuin koivulla.
export function alderLeafCardTexture() {
  // Koivun lehtimöykky (2 muunnelmaa, kumpikin 128x128 kortin puolikkaassa): pyöreä möykky pieniä kolmiomaisia
  // lehtiä, joiden välistä näkyy oksia ja taivasta; alareunasta riippuu rauduskoivun varpuja. Valo tulee
  // ylhäältä: yläreunan lehdet vaaleita ja kellertäviä, alaosa ja sisus tummempia.
  const P = ['#122612', '#1a3318', '#22411d', '#2c5223', '#38632a', '#477533', '#5a8a3e', '#79a452'].map(hex);
  const TW = ['#3b2f26', '#56463a'].map(hex);
  const r = rng(281);
  return pixelArt(256, 128, (put, line) => {
    for (let v = 0; v < 2; v++) {
      const ox = v * 128;
      // möykyn muoto: ympyröiden unioni
      const blobs = [[64, 52, 38]];
      for (let k = 0; k < 6; k++) { const a = r() * Math.PI * 2, d = 14 + r() * 18; blobs.push([64 + Math.cos(a) * d * 1.15, 50 + Math.sin(a) * d * 0.8, 15 + r() * 12]); }
      const inside = (x, y) => { let m = -1; for (const [bx, by, br] of blobs) m = Math.max(m, 1 - Math.hypot(x - bx, y - by) / br); return m; };
      // oksat möykyn sisällä
      for (let k = 0; k < 5; k++) {
        let x = 64 + (r() - 0.5) * 30, y = 30 + r() * 30; const a = (r() - 0.5) * 2.4 + Math.PI / 2;
        for (let i = 0; i < 26; i++) { x += Math.cos(a) * 1.2 + (r() - 0.5) * 0.6; y += Math.sin(a) * 0.9; put(ox + x, y, TW[i % 5 ? 0 : 1]); }
      }
      const leaves = [];
      const leafAt = (x, y, depth) => {
        // valaistus: ylhäältä vaalea, alhaalta ja sisältä tumma
        let l = 4.2 - (y - 14) / 22 + depth * 1.6 + (r() - 0.5) * 2.2;
        leaves.push([x, y, Math.max(0, Math.min(7, Math.round(l))), r() < 0.5 ? 1 : -1]);
      };
      for (let k = 0; k < 900; k++) {
        const x = 8 + r() * 112, y = 4 + r() * 96, m = inside(x, y);
        if (m <= 0) continue;
        if (r() > 0.25 + m * 1.6) continue;                      // reunat harvempia (aukkoja)
        leafAt(x, y, Math.min(1, (1 - m) * 1.2) - 0.4);
      }
      leaves.sort((a, b) => a[2] - b[2]);                          // tummat (takana) ensin, vaaleat päälle
      for (const [x, y, ci, dir] of leaves) {
        // lepän lehti: pyöreä 5x4, yläreunassa lovi, kiiltävä vaalea kohta valon puolella
        const c = P[ci], cd = P[Math.max(0, ci - 1)], cl2 = P[Math.min(7, ci + 1)], cl3 = P[Math.min(7, ci + 2)];
        put(ox + x - 1, y - 1, c); put(ox + x + 1, y - 1, c);
        put(ox + x - 2, y, c); put(ox + x - 1, y, cl3); put(ox + x, y, cl2); put(ox + x + 1, y, c); put(ox + x + 2, y, cd);
        put(ox + x - 2, y + 1, c); put(ox + x - 1, y + 1, cl2); put(ox + x, y + 1, c); put(ox + x + 1, y + 1, c); put(ox + x + 2, y + 1, cd);
        put(ox + x - 1, y + 2, cd); put(ox + x, y + 2, cd); put(ox + x + 1, y + 2, cd);
      }
    }
  });
}

// Tervalepän runko (sama asettelu kuin koivulla: vasen puolikas runko, oikea oksat): tumman harmaanruskea, nuorena
// sileähkö ja pienin vaalein huokosin, tyvellä syvät pystyuurteet ja laattamainen kaarna.
export function alderTrunkTexture() {
  const W = 32, H = 256, TW2 = 64;
  const r = rng(77), n1 = pnoise(W, H, 8, 78), n2 = pnoise(W, H, 4, 79);
  const C = ['#1e1a17', '#2b2622', '#3a342e', '#4a433b', '#5d554b', '#726a5e'].map(hex);
  return pixelArt(TW2, H, (put) => {
    for (let yy = 0; yy < H; yy++) for (let x = 0; x < W; x++) {
      const v = yy / H, y = H - 1 - yy;
      const rough = Math.max(0, 1 - v / 0.45);                  // tyveltä ylös: uurteet madaltuvat
      const ridge = Math.sin(x * 1.1 + n2(x, yy) * 5 + Math.sin(yy * 0.07) * 1.2);
      let l = 3.1 + (n1(x, yy) - 0.5) * 1.6 + (r() - 0.5) * 0.6;
      l += rough * (ridge > 0.3 ? 0.9 : ridge < -0.4 ? -1.9 : -0.3);
      if (rough > 0.2 && ((yy + (x * 5) % 13) % 17 === 0)) l -= 1.5;          // laattojen poikkiraot
      if (rough < 0.3 && r() < 0.025) { put(x, y, C[5]); continue; }        // huokoset (vaaleat pilkut)
      put(x, y, C[Math.max(0, Math.min(5, Math.round(l)))]);
      const lb = 3 + (n1(x + 7, yy) - 0.5) * 1.8 + (r() - 0.5) * 0.7;          // oksat: sileä tumma harmaa
      put(W + x, y, C[Math.max(1, Math.min(5, Math.round(lb)))]);
    }
  });
}

// Rauduskoivun runko (32x256): v = 0 tyvi, 1 latva (koko rungon matka). Tyvellä 1–1,5 m tummaa, syvään
// uurteista kaarnaa, joka nousee repaleisina kielinä valkoiseen tuoheen. Tuohessa vaakasuoria
// pienireikiä (lentisellit), mustia "silmiä" oksankohdissa ja vaaleanpunertavia kuoriutuvia suikaleita.
// Runko käyttää vasenta puolikasta (u 0..0.5), oksat oikeaa (harmaampi oksakuori).
export function birchTrunkTexture() {
  const W = 32, H = 256, TW2 = 64;
  const r = rng(57), n1 = pnoise(W, H, 8, 58), n2 = pnoise(W, H, 4, 59), tongue = pnoise(W, 32, 4, 60);
  const WH = ['#9d988e', '#bdb8ad', '#d6d1c5', '#e6e1d6', '#f1ede4'].map(hex);
  const DK = ['#26221e', '#3a342e', '#504840', '#6a6157', '#8a8276'].map(hex);
  const PE = ['#c9a48c', '#ddbfa8'].map(hex);
  const BR = ['#3a332d', '#5a5048', '#7d756b', '#a39d92', '#c4beb3'].map(hex);
  return pixelArt(TW2, H, (put) => {
    // oikea puolikas: oksien kuori (harmaanvalkoinen, tummia laikkuja ja renkaita; ohuet oksat tummuvat)
    const nb = pnoise(W, H, 6, 61);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let l = 2.7 + (nb(x, y) - 0.5) * 2.6 + (r() - 0.5) * 0.8;
      if ((y * 7 + ((x * 3) % 11)) % 23 === 0) l -= 2;           // poikittaiset renkaat
      put(W + x, y, BR[Math.max(0, Math.min(4, Math.round(l)))]);
    }
    const marks = new Uint8Array(W * H);
    // lentisellit: lyhyet vaakaviivat
    for (let k = 0; k < 120; k++) {
      const x = (r() * W) | 0, y = (r() * H) | 0, len = 2 + ((r() * 4) | 0);
      for (let i = 0; i < len; i++) marks[y * W + ((x + i) % W)] = 1;
    }
    // mustat silmät (oksanarpien kolmiot) ja kuoriutuvat suikaleet
    for (let k = 0; k < 9; k++) {
      const x = (r() * W) | 0, y = 60 + ((r() * 170) | 0), w = 3 + ((r() * 4) | 0);
      for (let j = 0; j < w; j++) for (let i = -w + j; i <= w - j; i++) marks[((y + j) % H) * W + ((x + i + W) % W)] = 2;
    }
    for (let k = 0; k < 14; k++) {
      const x = (r() * W) | 0, y = 40 + ((r() * 200) | 0), len = 4 + ((r() * 9) | 0);
      for (let i = 0; i < len; i++) { marks[y * W + ((x + i) % W)] = 3; if (i > 1 && i < len - 1) marks[((y + 1) % H) * W + ((x + i) % W)] = 4; }
    }
    for (let yy = 0; yy < H; yy++) for (let x = 0; x < W; x++) {
      const v = yy / H, y = H - 1 - yy;                       // canvas: y=0 ylhäällä = latva
      const edge = 0.1 + tongue(x, yy * 0.125) * 0.13 + (r() - 0.5) * 0.01;
      if (v < edge) {                                         // tyvikaarna: pystyuurteet ja harjanteet
        const ridge = Math.sin(x * 1.25 + n2(x, yy) * 4 + Math.sin(yy * 0.05) * 1.5);
        let ci = ridge > 0.55 ? 3 : ridge > -0.1 ? 2 : ridge > -0.7 ? 1 : 0;
        if (v > edge - 0.025 && ridge > 0.2) ci = 4;          // reunassa vaaleampaa siirtymää
        if (r() < 0.06) ci = Math.min(4, ci + 1);
        put(x, y, DK[ci]); continue;
      }
      const m = marks[yy * W + x];
      if (m === 1) { put(x, y, v < edge + 0.06 ? DK[1] : (x + yy) % 3 ? DK[3] : DK[2]); continue; }
      if (m === 2) { put(x, y, DK[0]); continue; }
      if (m === 3) { put(x, y, PE[1]); continue; }
      if (m === 4) { put(x, y, PE[0]); continue; }
      let l = 2.6 + (n1(x, yy) - 0.5) * 1.6 + (r() - 0.5) * 0.7;
      if (v < edge + 0.05) l -= 1.2;                          // likainen siirtymä tyven yllä
      if (v < edge + 0.05 && r() < 0.18) { put(x, y, DK[3]); continue; }   // tummia laikkuja
      put(x, y, WH[Math.max(0, Math.min(4, Math.round(l)))]);
    }
  });
}

// Mustikan varpu (64 px): vihreä varsi, vuorottelevat pienet soikeat lehdet, vaaleampi yläpinta
// Sara (64x64): kapeat kaartuvat lehdet tyvestä (alhaalla) ylös, vihreä -> kellertävä kärki, seassa kuolleita
// ruskeita lehtiä. Läpinäkyvä tausta.
export function sedgeTexture() {
  const G = ['#4e6e26', '#628a30', '#7aa43c', '#98bc4c'].map(hex), Y = ['#b8b058', '#c8bc6a'].map(hex), D = ['#7a6038', '#9a7a48'].map(hex);
  const r = rng(301);
  return pixelArt(64, 64, (put) => {
    for (let k = 0; k < 46; k++) {
      let x = 6 + r() * 52, y = 63;
      const len = 30 + r() * 33, lean = (r() - 0.5) * 0.9, dead = r() < 0.15;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        x += lean * (0.3 + t * 1.4); y -= 1;
        const c = dead ? D[i % 2] : t > 0.78 ? Y[(i >> 1) % 2] : G[Math.min(3, ((t * 4) | 0) + (r() < 0.2 ? 1 : 0))];
        put(x, y, c);
        if (t < 0.35) put(x + 1, y, c);                       // tyvellä leveämpi
      }
    }
  });
}

// Osmankäämin lehti (8x64): nauhamainen sinivihreä lehti, vaalea keskiraita ja tummemmat reunat, kärki
// kellastuu ja ruskettuu. Mallissa lehti on yksi nauha, jonka v kulkee tyvestä (alhaalla) kärkeen (ylhäällä).
export function cattailLeafTexture() {
  const G = ['#3e5a2a', '#4c6a30', '#5a7a38', '#6a8a42'].map(hex), Y = ['#a09a52', '#b4a45e'].map(hex), D = ['#7a5e36', '#8e6e40'].map(hex);
  const r = rng(331);
  return pixelArt(8, 64, (put) => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 8; x++) {
      const t = 1 - y / 63;                                        // 0 tyvi, 1 kärki
      const edge = x === 0 || x === 7, mid = x === 3 || x === 4;
      let c = G[Math.min(3, (edge ? 0 : mid ? 3 : 1 + (r() < 0.35 ? 1 : 0)))];
      if (t > 0.86 + r() * 0.06) c = t > 0.95 ? D[x & 1] : Y[(x + y) & 1];
      else if (t < 0.08) c = G[0];
      put(x, y, c);
    }
  });
}

// Katajan oksasuihku (64x64): kortin tyvi alareunassa keskellä, pääranka ylös, sivuhaarat vuorotellen ja niiden
// ympärillä lyhyet, piikikkäät harmaanvihreät neulaset; muutama sinimusta marja. Läpinäkyvä tausta, joten
// kortti ei näy levynä vaan harvana, piikikkäänä oksana.
export function katajaTexture() {
  const N = ['#2a4232', '#34503c', '#405e48', '#4e6c56', '#5e7c62', '#74906e', '#8ea684'].map(hex), T = ['#4a3a2a', '#5a4632'].map(hex);
  const B = ['#2a3448', '#3a4a64', '#6a7a94'].map(hex);
  const r = rng(577);
  return pixelArt(64, 64, (put, line) => {
    // suihkun ääriviiva: kapea tyvi, levenee ylöspäin, pyöristyvä kärki
    const half = (y) => { const t = 1 - y / 63; return 3 + 27 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) * (t > 0.8 ? 1 - (t - 0.8) * 2.2 : 1); };
    // rangat: pääranka ja viuhkamaiset sivuhaarat
    line(32, 63, 32, 6, T[0]);
    for (let y = 54; y > 10; y -= 6) for (const sd of [-1, 1]) {
      const h = half(y) * (0.75 + r() * 0.2);
      line(32, y, 32 + sd * h * 0.9, y - h * 0.55, T[1]);
    }
    // neulaset: tiheät lyhyet viirut ääriviivan sisällä, suunta ylös ja ulos rangasta; reunoilla vaaleammat
    for (let k = 0; k < 900; k++) {
      const y = 4 + r() * 58, h = half(y), x = 32 + (r() * 2 - 1) * h;
      const e = Math.abs(x - 32) / Math.max(h, 1);
      if (r() < 0.12 + e * 0.2) continue;                             // harvat aukot
      const a = Math.sign(x - 32 || 1) * (0.35 + e * 0.6) + (r() - 0.5) * 0.7, l = 2 + r() * 3;
      const c = N[Math.min(6, Math.max(0, Math.round(e * 3.2 + r() * 2.2 + (y < 24 ? 0.8 : 0) - 0.4)))];
      line(x, y, x + Math.sin(a) * l, y - Math.cos(a) * l, c);
    }
    for (let k = 0; k < 5; k++) {                                     // marjat
      const y = 14 + r() * 38, x = 32 + (r() * 2 - 1) * half(y) * 0.7, c = B[(r() * 2) | 0];
      put(x, y, c); put(x + 1, y, c); put(x, y + 1, B[0]); put(x + 1, y + 1, B[0]); put(x, y, r() < 0.5 ? B[2] : c);
    }
  });
}

// Suovarvikko (64x64): vaivaiskoivun pyöreät punaruskeat lehdet, suopursun tummat neulasmaiset lehdet ja
// kanervan pienet purppuraiset latvat oksien päällä. Läpinäkyvä tausta.
// Tupasvilla (32x64): ohuet korret, joiden päässä valkoinen, pörröinen villatupsu
export function cottonGrassTexture() {
  const S = ['#6a7a3a', '#8a9448'].map(hex), W = ['#f4f2ea', '#e2e0d4', '#ffffff'].map(hex);
  const r = rng(321);
  return pixelArt(32, 64, (put) => {
    for (let k = 0; k < 5; k++) {
      let x = 6 + r() * 20; const top = 6 + r() * 22, lean = (r() - 0.5) * 0.25;
      for (let y = 63; y > top; y--) { x += lean; put(x, y, S[k % 2]); }
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j * 0.8 < 9.5 + r() * 3) put(x + i, top + j, W[(r() * 3) | 0]);
    }
  });
}

export function bogShrubTexture() {
  const T = ['#4a2e1e', '#5e3a24'].map(hex), L = ['#7a2e1c', '#9a3e22', '#b85a2a', '#c87a36'].map(hex), P = ['#3e4a26', '#56622e'].map(hex), H = ['#8a4a6a', '#a46080'].map(hex);
  const r = rng(311);
  return pixelArt(64, 64, (put, line) => {
    for (let k = 0; k < 14; k++) {                              // oksat
      const x0 = 4 + r() * 56, x1 = x0 + (r() - 0.5) * 24, y1 = 8 + r() * 30;
      line(x0, 63, x1, y1, T[k % 2]);
      const n = 6 + ((r() * 8) | 0);
      for (let i = 0; i < n; i++) {
        const t = 0.25 + r() * 0.75, x = x0 + (x1 - x0) * t, y = 63 + (y1 - 63) * t;
        const kind = r();
        if (kind < 0.55) {                                       // vaivaiskoivun lehti (2x2..3x2)
          const c = L[(r() * 4) | 0];
          put(x, y, c); put(x + 1, y, c); put(x, y - 1, c); if (r() < 0.5) put(x + 1, y - 1, L[3]);
        } else if (kind < 0.85) {                                // suopursun lehti (pitkä tumma)
          const c = P[(r() * 2) | 0];
          put(x, y, c); put(x + 1, y - 1, c); put(x + 2, y - 2, c);
        } else {                                                 // kanervan kukinto
          put(x, y, H[0]); put(x, y - 1, H[1]); put(x + 1, y - 1, H[0]);
        }
      }
    }
  });
}

export function blueberryTexture() {
  const P = ['#1f3a1c', '#2b5024', '#3a662c', '#4c7d36', '#67974a'].map(hex);
  const ST = hex('#4f7a2e');
  const r = rng(191);
  return pixelArt(64, 64, (put, line) => {
    for (let k = 0; k < 5; k++) {
      const x0 = 10 + k * 11 + (r() - 0.5) * 6, lean = (r() - 0.5) * 0.5;
      const h = 40 + r() * 22;
      for (let y = 0; y < h; y++) put(x0 + lean * y * 0.4, 63 - y, ST);
      for (let y = 8; y < h; y += 5) {
        const side = (y / 5) % 2 ? 1 : -1, cx = x0 + lean * y * 0.4 + side * 4, cy = 63 - y;
        for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) {
          if ((i * i) / 9 + (j * j) / 4 > 1) continue;
          put(cx + i, cy + j, P[Math.max(0, Math.min(4, 2 + (j < 0 ? 1 : -1) + (i * side > 1 ? 1 : 0)))]);
        }
      }
    }
  });
}

// Lakan lehti (64 px), v2: munuaismainen, viisi matalaa liuskaa ja hammastettu reuna, kämmenmäiset
// suonet tyvestä ja niiden väleissä ryppyinen (kurttuinen) pinta. Reunoilla loppukesän kellertävää.
// Malli: keskisuoni u = 0,5, tyvi v = 0 (kuvan alareuna), kärki v = 1.
export function cloudberryLeafTexture() {
  const P = ['#1f3a18', '#2c4c1f', '#3b6127', '#4c7731', '#5f8c3b', '#78a24a'].map(hex);
  const V = ['#86ab58', '#9cbd6a'].map(hex), Y = hex('#a39a3c');
  const r = rng(201), n = pnoise(64, 64, 4, 202);
  return pixelArt(64, 64, (put) => {
    const cx = 32, cy = 40;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const dx = x - cx, dy = y - cy, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy);
      // reuna: viisi liuskaa yläpuolella, hampaat, tyvessä lovi ruodille
      const lobe = 23 + Math.cos((a + Math.PI / 2) * 5) * 2.6 + (Math.floor(a * 18) % 2 ? 0.9 : -0.4);
      if (d > lobe || (dy > 7 && Math.abs(dx) < 2 + (dy - 7) * 0.6)) continue;
      // kurttuisuus: suonien välissä kuopat ja kohoumat
      const va = ((a + Math.PI / 2) / 0.55) % 1, rib = Math.abs(va - 0.5);
      const wr = Math.sin(d * 0.85 + rib * 6) + (n(x, y) - 0.5) * 1.6;
      let k = 2 + (wr > 0.4 ? 1 : wr < -0.6 ? -1 : 0) + (dy < -8 ? 1 : 0);
      if (d > lobe - 1.6) k -= 1;                                         // reuna tummempi
      let c = P[Math.max(0, Math.min(5, k))];
      if (d > lobe - 3.5 && n(x * 2, y * 2) > 0.72) c = Y;                // kellastuvia reunoja
      if (r() < 0.03) c = P[Math.min(5, k + 2)];
      put(x, y, c);
    }
    // kämmenmäiset suonet tyvestä + sivusuonet
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * 0.55, L = 20 - Math.abs(k - 3) * 1.2;
      for (let t = 0; t < L; t += 0.7) {
        const x = cx + Math.cos(a) * t, y = cy + Math.sin(a) * t;
        put(x, y, V[t < 6 ? 1 : 0]);
        if (t > 5 && Math.floor(t) % 4 === 0) for (let q = 1; q < 4; q++) put(x + Math.cos(a + 0.9) * q, y + Math.sin(a + 0.9) * q, V[0]);
      }
    }
  });
}

// Lakan marja (32 px): kullanoranssit luumarjat, kussakin kiiltopiste ja tumma sauma. UV-pallo: yläosa
// (v lähellä 1) vähän vaaleampi, kypsän hillan meripihkainen sävy.
export function cloudberryTexture() {
  const C = ['#9a4a12', '#c66a1c', '#e48c2a', '#f2a83c', '#fbc862', '#ffe6a6'].map(hex);
  const r = rng(205);
  return pixelArt(32, 32, (put) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const cx = (x % 8) - 3.5, cy = (y % 8) - 3.5, d = Math.hypot(cx, cy);
      let k = d > 3.6 ? 1 : d > 2.6 ? 2 : 3;
      if (cx < -0.5 && cy < -0.5 && d < 2.2) k = 4;
      if (Math.abs(cx + 1.5) < 0.6 && Math.abs(cy + 1.5) < 0.6) k = 5;    // kiilto
      if (y < 8) k = Math.max(1, k - 1);                                  // alapuoli varjossa
      if (r() < 0.04) k = Math.max(0, k - 2);
      put(x, y, C[k]);
    }
  });
}

// Kelon kaarna (64x128): hopeanharmaa, kuoreton pinta, pitkittäiset syyt ja halkeamat
export function keloBarkTexture() {
  const C = ['#4a4844', '#6c6964', '#86827b', '#9d9890', '#b6b0a6', '#cbc5ba'].map(hex);
  const r = rng(211);
  const cols = Array.from({ length: 64 }, () => r());
  return pixelArt(64, 128, (put) => {
    for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
      const g = Math.sin(x * 0.9 + Math.sin(y * 0.05 + x * 0.2) * 2.5);
      let ci = g > 0.6 ? 4 : g > -0.2 ? 3 : 2;
      if (cols[x] < 0.08 && (y + x * 3) % 40 < 30) ci = 0;     // syvät halkeamat
      else if (cols[x] < 0.14) ci = 1;
      if (r() < 0.04) ci = 5;
      put(x, y, C[ci]);
    }
  });
}

// Naava (64x128): ohuet, haaroittuvat harmaanvihreät rihmat roikkuvat yläreunasta (v=1)
export function naavaTexture() {
  const P = ['#5f6e58', '#76866c', '#8e9e82', '#a9b89a', '#c2cfb2'].map(hex);
  const r = rng(221);
  return pixelArt(64, 128, (put) => {
    const strand = (x, y, len, depth) => {
      for (let i = 0; i < len; i++) {
        x += (r() - 0.5) * 0.9; y += 1;
        put(x, y, P[Math.min(4, 1 + ((i + depth) % 3) + (r() < 0.2 ? 1 : 0))]);
        if (depth < 2 && r() < 0.05) strand(x, y, len * 0.5, depth + 1);
      }
    };
    for (let k = 0; k < 22; k++) strand(4 + r() * 56, 0, 50 + r() * 75, 0);
  });
}

// Kärpässienen lakki: punainen, valkoiset pilkut (UV-pallo: v napa -> napa)
export function mushroomCapTexture() {
  const r = rng(231);
  return pixelArt(32, 32, (put) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const under = y > 18;                                   // lakin alapinta (heltat)
      put(x, y, under ? hex(x % 2 ? '#e8e0cc' : '#d4cbb4') : hex(r() < 0.1 ? '#b81e14' : '#d42a1c'));
    }
    for (let k = 0; k < 16; k++) { const x = (r() * 32) | 0, y = (r() * 16) | 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) put((x + i) % 32, y + j, hex('#f4eee0')); }
  });
}

// Kannon katkaisupinta: vuosirenkaat ja säteittäiset halkeamat
export function stumpTopTexture() {
  // Katkaisupinta (64x64, keskipiste keskellä): tumma kaarnakehä (r > 25,5), vaalea pintapuu, punertavampi
  // sydänpuu, epätasaiset vuosirenkaat, säteittäiset kuivumishalkeamat ja reunalla sammal- ja jäkäläpilkkuja.
  const C = ['#2e241c', '#4a3626', '#6a4c32', '#86643f', '#a07c50', '#b99666', '#cdb07e'].map(hex);
  const HW = ['#7a4a2c', '#8e5a36', '#a46c42'].map(hex);
  const MO = ['#3f5a24', '#5a7a30'].map(hex);
  const r = rng(241), n = pnoise(64, 64, 8, 242);
  const cracks = Array.from({ length: 5 }, () => [r() * Math.PI * 2, 8 + r() * 14]);
  return pixelArt(64, 64, (put) => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const dx = x - 31.5, dy = y - 31.5, a = Math.atan2(dy, dx);
      const d = Math.hypot(dx, dy) * (1 + Math.sin(a * 3 + 1) * 0.04) + (n(x, y) - 0.5) * 2.2;
      if (d > 25.5) {                                                       // kaarna
        const k = d > 27.5 ? 0 : 1;
        put(x, y, (r() < 0.12 && d < 27) ? MO[(r() * 2) | 0] : C[k]); continue;
      }
      const ring = Math.floor(d / 2.2 + Math.sin(a * 2) * 0.3) % 2;
      let col;
      if (d < 9) col = HW[ring ? 1 : 2];                                    // sydänpuu
      else col = C[ring ? 4 : 5];
      if (d > 23.5) col = C[3];                                             // pintapuun reuna
      for (const [ca, cr] of cracks) {
        const da = Math.abs(Math.atan2(Math.sin(a - ca), Math.cos(a - ca)));
        if (d > 25 - cr && da * d < 0.7) col = C[2];
      }
      if (r() < 0.05) col = C[6];
      if (r() < 0.04) col = C[3];
      put(x, y, col);
    }
  });
}

// Muurahaiskeko (64 px), v2: tumma karikepohja, jonka päällä lyhyitä ruosteenruskeita ja vaaleita
// neulasia ristiin, kaarnanpaloja ja pihkamuruja, mustia käytäväaukkoja ja pikkuruisia muurahaisia.
export function anthillTexture() {
  const C = ['#22140b', '#3a2312', '#55341a', '#714622', '#8e5a2c', '#ab7238', '#c89150'].map(hex);
  const BARK = ['#4a3c30', '#5e4e3e'].map(hex), RES = hex('#d6a24a');
  const r = rng(251), n = pnoise(64, 64, 8, 252);
  return pixelArt(64, 64, (put, line) => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) put(x, y, C[1 + (n(x, y) > 0.55 ? 1 : 0) + (r() < 0.3 ? 1 : 0)]);
    for (let k = 0; k < 300; k++) {                                       // neulaset
      const x = r() * 64, y = r() * 64, a = r() * 6.28, l = 2 + r() * 3.5;
      const c = C[r() < 0.04 ? 6 : r() < 0.3 ? 5 : r() < 0.75 ? 4 : 3];
      line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, c);
      put(x + Math.cos(a) * l + 1, y + Math.sin(a) * l, C[2]);            // varjo neulasen vieressä
    }
    for (let k = 0; k < 14; k++) {                                        // kaarnanpalat
      const x = r() * 64, y = r() * 64, w = 2 + ((r() * 2) | 0);
      for (let j = 0; j < 2; j++) for (let i = 0; i < w; i++) put(x + i, y + j, BARK[j]);
    }
    for (let k = 0; k < 10; k++) put(r() * 64, r() * 64, RES);              // pihkamurut
    for (let k = 0; k < 7; k++) {                                         // käytäväaukot
      const x = r() * 64, y = r() * 64;
      put(x, y, C[0]); put(x + 1, y, C[0]); put(x, y + 1, C[0]); put(x + 1, y + 1, C[1]);
    }
    for (let k = 0; k < 9; k++) { const x = r() * 64, y = r() * 64; put(x, y, hex('#120a06')); put(x + 1, y, hex('#3a1408')); }   // muurahaiset
  });
}

// Sammal: tiheä, pehmeä vihreä
export function mossTexture() {
  const C = ['#2c4a1c', '#3a5e24', '#4a722c', '#5c8636', '#729c44'].map(hex);
  const r = rng(261), n = pnoise(64, 64, 8, 262);
  return pixelArt(64, 64, (put) => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) put(x, y, C[Math.max(0, Math.min(4, Math.floor(n(x, y) * 4 + r() * 1.6)))]);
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

// ---------- Pelaajahahmo (Blender-malli): pikselimäiset, pienet tekstuurit ----------
// UV-sopimus: u kiertää osan ympäri (u = 0,5 edessä), v kulkee pituussuunnassa (v = 0 alhaalla / olkapäässä).
export const PLAYER_TEX = {
  skin: () => pixelArt(8, 8, (put) => { const r = rng(301); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) put(x, y, hex(r() < 0.2 ? '#cf9a76' : '#dba882')); }),
  face: () => pixelArt(32, 16, (put) => {
    const r = rng(302);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) put(x, y, hex(r() < 0.15 ? '#cf9a76' : '#dba882'));
    for (const ex of [13, 18]) { put(ex, 7, hex('#f2ebe0')); put(ex + 1, 7, hex('#3a5a8a')); put(ex, 6, hex('#a0703a')); put(ex + 1, 6, hex('#a0703a')); } // silmät ja kulmat
    put(15, 9, hex('#c48a66')); put(16, 9, hex('#c48a66'));                                   // nenänvarjo
    for (const cx of [12, 20]) put(cx, 9, hex('#e0a08a'));                                     // posket
  }),
  hair: () => pixelArt(16, 16, (put) => {
    const C = ['#8a6224', '#a87c34', '#c49a4c', '#dcb868'].map(hex); const r = rng(303);
    for (let x = 0; x < 16; x++) { const off = (r() * 4) | 0; for (let y = 0; y < 16; y++) put(x, y, C[((y + off) % 5 === 0) ? 0 : (x % 3 === 0 ? 1 : 2 + (r() < 0.25 ? 1 : 0))]); }
  }),
  tunic: () => pixelArt(32, 32, (put) => {
    const r = rng(304), L = ['#c2b490', '#cfc29e', '#dacdaa'].map(hex), R = hex('#a4302a'), B = hex('#2c3e6e'), Y = hex('#d8a83c');
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) put(x, y, L[((x + y) % 2) + (r() < 0.15 ? 1 : 0)]);
    const band = (y0, h) => { for (let y = y0; y < y0 + h; y++) for (let x = 0; x < 32; x++) put(x, y, R); for (let x = 0; x < 32; x++) { put(x, y0 + 1 + ((x >> 1) % 2), B); if (x % 4 === 0) put(x, y0 + h - 1, Y); } };
    band(29, 3);   // helma (v ≈ 0)
    band(0, 3);    // kaulus (v ≈ 1)
    for (let y = 3; y < 9; y++) put(16, y, R);          // kaula-aukon halkio edessä (u = 0,5)
  }),
  sleeve: () => pixelArt(16, 32, (put) => {
    const r = rng(305), L = ['#c2b490', '#cfc29e', '#dacdaa'].map(hex), R = hex('#a4302a'), B = hex('#2c3e6e');
    for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) put(x, y, L[((x + y) % 2) + (r() < 0.15 ? 1 : 0)]);
    for (let y = 1; y < 4; y++) for (let x = 0; x < 16; x++) put(x, y, y === 2 && x % 2 ? B : R);   // hihansuu (v ≈ 0,9–0,97)
  }),
  trousers: () => pixelArt(16, 16, (put) => { const C = ['#33394a', '#3d4558', '#485166'].map(hex); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) put(x, y, C[(x + y * 2) % 3]); }),
  wraps: () => pixelArt(16, 16, (put) => {
    const C = ['#4a4034', '#6a5c48', '#837258', '#9a8868'].map(hex);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = (x + y) % 8, e = (x - y + 32) % 8; put(x, y, C[d < 1 || e < 1 ? 0 : d < 4 ? 2 : 1 + (e < 4 ? 2 : 0) % 3]); }
  }),
  leather: () => pixelArt(16, 16, (put) => { const C = ['#3e2614', '#52331c', '#664226'].map(hex); const r = rng(306); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) put(x, y, C[(r() * 3) | 0]); }),
  fur: () => pixelArt(16, 16, (put) => { const C = ['#4a3422', '#634630', '#7c5a3c', '#967048'].map(hex); const r = rng(307); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) put(x, y, C[Math.min(3, ((r() * 3) | 0) + (y % 4 === 0 ? 1 : 0))]); }),
  iron: () => pixelArt(8, 8, (put) => { const C = ['#7c828a', '#9aa0a8', '#b8bec6'].map(hex); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) put(x, y, C[y < 2 ? 2 : (x + y) % 2]); }),
  wood: () => pixelArt(8, 16, (put) => { const C = ['#5a3c22', '#6e4c2c', '#825c36'].map(hex); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) put(x, y, C[(x + (y >> 2)) % 3]); }),
};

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
