// Kartta (M): vanhalle pergamentille piirretty pikselikartta.
//
// Tutkittu alue: maasto 6 m soluina pikselitaiteena. Biomeilla on rajattu paletti (tumma, keski ja vaalea), ja
// rinnevarjostus luoteesta kvantisoidaan Bayer-rasterilla. Metsissä on puupilkkuja, vedessä syvyysvyöhykkeet ja
// aallonharjat, rannoilla musteviiva ja korkeuskäyrät 8 m välein. Alue piirtyy sitä mukaa kuin pelaaja kulkee
// (näkösäde noin 60 m).
//
// Tuntematon alue on paljasta pergamenttia, jolle muinaisten karttojen tapaan on piirretty koristeita. Ne eivät ole
// sattumaa: jokainen koriste vastaa sitä, mitä kohdassa oikeasti on. Merellä on aaltoja ja joskus tursas, metsissä
// kuusia, lehdoissa koivuja, tuntureilla vuoria, soilla ruokoja, niityillä heinätupsuja ja seitojen lähellä
// riimukivi. Koristeet sijoitetaan ruudukkoon, jonka tiheys riippuu zoomista. Paikat ovat kiinteät (hajautus), ja
// koriste katoaa, kun kohta on tutkittu.
//
// Omat karttamerkit: oikea napsautus, kaksoisnapsautus tai pitkä painallus luo merkin. Merkille valitaan muoto
// (10 pikselikuvaa), väri (valmiit tai oma värivalitsin) ja nimi. Merkkiluettelo sivussa: napsautus keskittää.
import { BIOME, WORLD_RADIUS } from './terrain.js';
import { artSprite, ART_SIZE, compassRose } from './mapart.js';
import { Canvas } from './hud.js';
import { panel, rule, closeBtn, stone, bar } from './invui.js';
import { pixelize } from './hud.js';
import { buttonArt, burntEdge, ribbon, swatch, scrollRoll, Embers } from './mapui.js';

const CELL = 6;                                    // m / kartan solu
const N = Math.ceil(WORLD_RADIUS * 2 / CELL);      // 2000 x 2000 solua
const REVEAL = 62;                                 // näkösäde (m)
const FX = N * 2, FCELL = CELL / 2, TILE = 500, NT = Math.ceil(FX / TILE);   // piirtotarkkuus 3 m, 500 px ruuduissa
const OLD_CELL = 12, OLD_N = Math.ceil(WORLD_RADIUS * 2 / OLD_CELL);

// ---------- karttamerkit: pikselikuvat (x = täyttö merkin värillä, k = muste, w = kiilto) ----------
const MARKS = {
  koti: ['.....k.....', '....kxk....', '...kxxxk...', '..kxxxxxk..', '.kxxxxxxxk.', 'kkxxxxxxxkk', '.kxxkkkxxk.', '.kxxkwkxxk.', '.kxxk.kxxk.', '.kkkkkkkkk.'],
  risti: ['kk.......kk', 'kxk.....kxk', '.kxk...kxk.', '..kxk.kxk..', '...kxkxk...', '....kxk....', '...kxkxk...', '..kxk.kxk..', '.kxk...kxk.', 'kxk.....kxk', 'kk.......kk'],
  pallo: ['...kkkkk...', '..kxxxxxk..', '.kxwwxxxxk.', 'kxxwxxxxxxk', 'kxxxxxxxxxk', 'kxxxxxxxxxk', 'kxxxxxxxxxk', '.kxxxxxxxk.', '..kxxxxxk..', '...kkkkk...'],
  kolmio: ['.....k.....', '....kxk....', '....kxk....', '...kxxxk...', '...kxwxk...', '..kxxxxxk..', '..kxxxxxk..', '.kxxxxxxxk.', '.kxxxxxxxk.', 'kkkkkkkkkkk'],
  tahti: ['.....k.....', '....kxk....', '....kxk....', 'kkkkkxkkkkk', '.kxxxwxxxk.', '..kxxxxxk..', '..kxxxxxk..', '.kxxkkkxxk.', '.kxk...kxk.', 'kk.......kk'],
  lippu: ['.kk........', '.kxkk......', '.kxxxkk....', '.kxwxxxkk..', '.kxxxxkk...', '.kxxkk.....', '.kkk.......', '.k.........', '.k.........', 'kkk........'],
  kallo: ['..kkkkkkk..', '.kxxxxxxxk.', 'kxxwxxxxxxk', 'kxkkxxxkkxk', 'kxkkxxxkkxk', 'kxxxxkxxxxk', '.kxxxxxxxk.', '..kxkxkxk..', '..kkkkkkk..'],
  puu: ['...kkkkk...', '..kxxwxxk..', '.kxxwxxxxk.', '.kxxxxxxxk.', '.kxxxxxxxk.', '..kxxxxxk..', '...kkkkk...', '.....k.....', '.....k.....', '....kkk....'],
  nuotio: ['.....k.....', '....kxk....', '...kxxk....', '...kxxxk...', '..kxxwxxk..', '..kxwwwxk..', '...kxwxk...', '.kkkkkkkkk.', '..k.k.k.k..'],
  luola: ['...kkkkk...', '..kxxxxxk..', '.kxxkkkxxk.', '.kxk...kxk.', 'kxxk...kxxk', 'kxk.....kxk', 'kxk.....kxk', 'kkk.....kkk'],
};
export const MARK_TYPES = Object.keys(MARKS);
const MARK_NAMES = { koti: 'Koti (othala)', risti: 'Risti (gebo)', pallo: 'Aurinko', kolmio: 'Kolmio', tahti: 'Tähti (hagal)', lippu: 'Suunta (tiwaz)', kallo: 'Vaara (thurisaz)', puu: 'Puu (algiz)', nuotio: 'Tuli (kenaz)', luola: 'Luola (uruz)' };
export const MARK_COLORS = ['#c0392b', '#e07b2a', '#e3b53b', '#5e9b3a', '#2f8a86', '#3a63a8', '#7b4aa0', '#e8e0cc', '#2a221a', '#8a5a32'];
const OLD_TYPES = { ympyra: 'pallo', talo: 'koti' };

// ---------- paletti: biomi -> [tumma, keski, vaalea] ----------
const PAL = {
  deep: [[58, 84, 98], [70, 98, 110], [92, 120, 128]], mid: [[86, 116, 122], [100, 130, 134], [126, 152, 150]],
  shallow: [[120, 148, 144], [138, 164, 156], [164, 184, 168]],
  sand: [[188, 166, 116], [212, 192, 142], [230, 214, 168]], niitty: [[146, 150, 84], [172, 172, 102], [196, 192, 126]],
  havu: [[78, 98, 58], [104, 124, 74], [130, 146, 92]], aarni: [[58, 76, 46], [80, 98, 58], [104, 120, 72]],
  suo: [[132, 122, 76], [158, 148, 94], [182, 172, 118]], tunturi: [[134, 124, 106], [164, 152, 130], [190, 180, 158]],
  snow: [[196, 196, 190], [222, 220, 210], [240, 238, 228]], lehto: [[118, 142, 70], [146, 168, 92], [174, 192, 118]],
  ink: [58, 42, 26],
};
// selite: maaston nimet ja niiden ruudut sivupaneelissa
const LEGEND = [['Havumetsä', 'havu', 'forest'], ['Aarnimetsä', 'aarni', 'forest'], ['Lehto', 'lehto', 'forest'], ['Niitty', 'niitty', ''],
  ['Suo', 'suo', 'swamp'], ['Tunturi', 'tunturi', 'snow'], ['Ranta', 'sand', ''], ['Vesi', 'mid', 'water']];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

function sprite(rows, col) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length)), c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = col(ch); g.fillRect(x, y, 1, 1); } }));
  return c;
}
// Karttamerkit muinaisina riimuina ja symboleina, kaiverrettuina ja himmeinä (väri sekoitetaan musteeseen).
// Viivat yksikköruudussa [-1, 1]; 'c' = ympyrä [cx, cy, r], 'd' = täytetty piste.
const GLYPHS = {
  koti: [[[0, -0.95], [0.62, -0.3], [-0.6, 0.92]], [[0, -0.95], [-0.62, -0.3], [0.6, 0.92]]],          // othala: kotitila, perintö
  risti: [[[-0.72, -0.92], [0.72, 0.92]], [[0.72, -0.92], [-0.72, 0.92]]],                              // gebo
  pallo: [['c', 0, 0, 0.72], ['d', 0, 0, 0.2]],                                                          // aurinkopyörä
  kolmio: [[[0, -0.9], [0.82, 0.7], [-0.82, 0.7], [0, -0.9]], [[0, -0.25], [0.3, 0.38], [-0.3, 0.38], [0, -0.25]]],
  tahti: [[[0, -0.95], [0, 0.95]], [[-0.62, -0.5], [0.62, 0.5]], [[0.62, -0.5], [-0.62, 0.5]]],         // hagal
  lippu: [[[0, -0.92], [0, 0.95]], [[-0.62, -0.32], [0, -0.92], [0.62, -0.32]]],                         // tiwaz
  kallo: [[[-0.35, -0.95], [-0.35, 0.95]], [[-0.35, -0.5], [0.45, 0], [-0.35, 0.5]]],                    // thurisaz: vaara
  puu: [[[0, -0.95], [0, 0.95]], [[-0.62, -0.92], [0, -0.25], [0.62, -0.92]]],                           // algiz: suoja, puu
  nuotio: [[[0.45, -0.75], [-0.4, 0], [0.45, 0.75]]],                                                    // kenaz: tuli
  luola: [[[-0.55, 0.92], [-0.55, -0.92], [0.55, -0.4], [0.55, 0.92]]],                                 // uruz
};
const INK = [44, 32, 20];
function mute(color, k = 0.35) {
  const n = parseInt((color || '#888').slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  if (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 60) return 'rgb(92,78,62)';   // musta kaiverrus näkyy myös tummalla pohjalla
  return `rgb(${c.map((v, i) => Math.round(v + (INK[i] - v) * k)).join(',')})`;
}
function glyphPath(g, type, x, y, R) {
  g.beginPath();
  for (const st of GLYPHS[type] || GLYPHS.risti) {
    if (st[0] === 'c') { g.moveTo(x + (st[1] + st[3]) * R, y + st[2] * R); g.arc(x + st[1] * R, y + st[2] * R, st[3] * R, 0, Math.PI * 2); continue; }
    if (st[0] === 'd') continue;
    st.forEach(([u, v], i) => (i ? g.lineTo(x + u * R, y + v * R) : g.moveTo(x + u * R, y + v * R)));
  }
}
// px = koko (2 = normaali). Varjoviiva tummana, päälle värillinen kaiverrus; himmeä eikä hypi silmille.
export function drawMark(g, type, color, x, y, px = 2) {
  const R = px * 4.6, lw = Math.max(1.6, px * 1.15);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.globalAlpha = 0.5; g.strokeStyle = 'rgba(30,20,10,.9)'; g.lineWidth = lw + 2.2; glyphPath(g, type, x + 0.6, y + 0.8, R); g.stroke();
  g.globalAlpha = 0.88; g.strokeStyle = mute(color); g.lineWidth = lw; glyphPath(g, type, x, y, R); g.stroke();
  for (const st of GLYPHS[type] || []) if (st[0] === 'd') { g.fillStyle = mute(color); g.beginPath(); g.arc(x + st[1] * R, y + st[2] * R, st[3] * R + lw * 0.3, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

export class GameMap {
  constructor(game) {
    this.g = game;
    this.fog = new Uint8Array(N * N);
    this.tiles = new Array(NT * NT).fill(null);   // luodaan vasta, kun ruudulla on jotain tutkittua
    this.markers = [];
    this.open = false;
    this.view = { x: 0, z: 0, zoom: 0.5 };   // keskipiste maailmassa, CSS-pikseliä / m
    this.revealT = 0;
    this.queue = [];                          // ladatut mutta vielä piirtämättömät solut
    this.deco = new Map();
    this.build();
  }

  // ---------- tallennus: sumu RLE:nä omaan avaimeensa (maailman siemenen mukaan), merkit pelitallennukseen ----------
  key() { return 'saraja-kartta2-' + this.g.world.seed; }
  load(markers) {
    this.markers = Array.isArray(markers) ? markers.filter((m) => m && isFinite(m.x)).map((m) => ({ ...m, type: OLD_TYPES[m.type] || (MARKS[m.type] ? m.type : 'risti') })) : [];
    this.fog.fill(0); this.tiles.fill(null); this.queue = []; this.deco.clear();
    const decode = (s, len, put) => {
      const b = atob(s); let i = 0, o = 0;
      while (i + 2 < b.length && o < len) {
        const v = b.charCodeAt(i), n = b.charCodeAt(i + 1) | (b.charCodeAt(i + 2) << 8); i += 3;
        if (v) for (let k = 0; k < n && o + k < len; k++) put(o + k, v);
        o += n;
      }
    };
    try {
      const s = localStorage.getItem(this.key());
      if (s) decode(s, N * N, (k, v) => { this.fog[k] = v; });
      else {
        // vanha 12 m kartta: jokainen solu neljäksi uudeksi
        const old = localStorage.getItem('saraja-kartta-' + this.g.world.seed);
        if (old) decode(old, OLD_N * OLD_N, (k, v) => {
          const x = (k % OLD_N) * 2, z = ((k / OLD_N) | 0) * 2;
          for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (x + dx < N && z + dz < N) this.fog[(z + dz) * N + x + dx] = v;
        });
      }
    } catch { /* vanha tai rikkinäinen kartta */ }
    // piirretään vähitellen (lähimmät ensin), ettei lataus pysähdy
    const p = this.g.player?.pos || { x: 0, z: 0 }, pcx = (p.x + WORLD_RADIUS) / CELL, pcz = (p.z + WORLD_RADIUS) / CELL;
    for (let k = 0; k < this.fog.length; k++) if (this.fog[k]) this.queue.push(k);
    this.queue.sort((a, b) => ((b % N - pcx) ** 2 + ((b / N | 0) - pcz) ** 2) - ((a % N - pcx) ** 2 + ((a / N | 0) - pcz) ** 2));
  }
  tile(t) {
    if (!this.tiles[t]) { const cv = document.createElement('canvas'); cv.width = cv.height = TILE; const ctx = cv.getContext('2d'); this.tiles[t] = { cv, ctx, data: ctx.createImageData(TILE, TILE), dirty: false }; }
    return this.tiles[t];
  }
  // solun (6 m) neljä piirtopikseliä: [ruutu, indeksi]
  *fine(k) {
    const ix = (k % N) * 2, iz = ((k / N) | 0) * 2;
    for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) {
      const x = ix + a, z = iz + b, T = this.tile(((z / TILE) | 0) * NT + ((x / TILE) | 0));
      yield [T, ((z % TILE) * TILE + (x % TILE)) * 4, x, z];
    }
  }
  setAlpha(k, al) { for (const [T, o] of this.fine(k)) { T.data.data[o + 3] = al; T.dirty = true; } }
  saveFog() {
    const f = this.fog; let s = '', i = 0;
    const parts = [];
    while (i < f.length) {
      const v = f[i]; let n = 1;
      while (i + n < f.length && f[i + n] === v && n < 65535) n++;
      s += String.fromCharCode(v, n & 255, n >> 8); i += n;
      if (s.length > 30000) { parts.push(s); s = ''; }
    }
    parts.push(s);
    try { localStorage.setItem(this.key(), btoa(parts.join(''))); } catch { /* tila täynnä */ }
  }

  // ---------- paljastaminen ja solujen värit ----------
  update(dt, pos) {
    // jonossa olevat solut: noin 3 ms kuvaa kohden
    if (this.queue.length) {
      const t0 = performance.now();
      while (this.queue.length && performance.now() - t0 < 3) for (let i = 0; i < 100 && this.queue.length; i++) this.paintCell(this.queue.pop());
    }
    this.revealT -= dt;
    if (this.revealT > 0) return;
    this.revealT = 0.3;
    const cx = Math.floor((pos.x + WORLD_RADIUS) / CELL), cz = Math.floor((pos.z + WORLD_RADIUS) / CELL), r = Math.ceil(REVEAL / CELL);
    let any = false;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const x = cx + i, z = cz + j;
      const dd = Math.sqrt(i * i + j * j);
      if (x < 0 || z < 0 || x >= N || z >= N || dd > r) continue;
      const k = z * N + x, al = Math.round(Math.max(0.3, Math.min(1, (r - dd) / 2.5)) * 255);   // reuna häipyy
      if (this.fog[k] >= al) continue;
      const first = !this.fog[k];
      this.fog[k] = al; if (first) this.paintCell(k); else this.setAlpha(k, al); any = true;
    }
    if (any) { this.saveT = (this.saveT || 0) + 1; if (this.saveT > 30) { this.saveT = 0; this.saveFog(); } }
  }

  paintCell(k) {
    const T = this.g.world.terrain, al = this.fog[k] || 255;
    const ix = (k % N) * 2, iz = ((k / N) | 0) * 2;
    // korkeudet 3 x 3 pisteessä (neljä pikseliä ja niiden itä- ja eteläpuoli)
    const H = [];
    for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) H.push(T.height((ix + a + 0.5) * FCELL - WORLD_RADIUS, (iz + b + 0.5) * FCELL - WORLD_RADIUS));
    for (const [Tl, o, fx, fz] of this.fine(k)) {
      const a = fx - ix, b = fz - iz, h = H[b * 3 + a], hE = H[b * 3 + a + 1], hS = H[(b + 1) * 3 + a];
      const x = (fx + 0.5) * FCELL - WORLD_RADIUS, z = (fz + 0.5) * FCELL - WORLD_RADIUS;
      const c = this.cellColor(T, x, z, h, hE, hS, fx, fz), d = Tl.data.data;
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = al;
      Tl.dirty = true;
    }
  }
  // Maalauksellinen maasto: liukuva rinnevalo paletin tummasta vaaleaan, hiukan kohinaa ja vain hienovarainen
  // Bayer-porrastus (8 sävyporrasta), joten pinta näyttää maalatulta mutta pikselin tuntu säilyy lähelle zoomattaessa.
  cellColor(T, x, z, h, hE, hS, ix, iz) {
    const bay = (BAYER[(iz & 3) * 4 + (ix & 3)] + 0.5) / 16 - 0.5, rnd = hash2(ix, iz);
    const lerp3 = (P, t) => { t = Math.max(0, Math.min(2, t * 2)); const i = Math.min(1, t | 0), f = t - i; return [0, 1, 2].map((q) => P[i][q] + (P[i + 1][q] - P[i][q]) * f); };
    let c;
    const sh = Math.max(-1, Math.min(1, ((h - hE) + (h - hS)) * 0.55));   // valo luoteesta
    if (h < 0) {
      const dep = -h, t = Math.min(1, dep / 12);
      const A = lerp3(PAL.shallow, 0.7 - t * 0.4), B = lerp3(PAL.deep, 0.55 - t * 0.35), m = Math.min(1, Math.max(0, (dep - 1.5) / 7));
      c = A.map((v, q) => v + (B[q] - v) * m);
      const wv = Math.sin(x * 0.06 + Math.sin(z * 0.045) * 2.2) * Math.sin(z * 0.08 - x * 0.02);   // hento aaltokuvio
      const k = 1 + wv * 0.035 * Math.min(1, dep / 3) + (rnd - 0.5) * 0.025;
      c = c.map((v) => v * k);
    } else {
      const b = T.biome(x, z, h);
      const pal = b === BIOME.RANTA ? PAL.sand : b === BIOME.NIITTY ? PAL.niitty : b === BIOME.HAVU ? PAL.havu : b === BIOME.AARNI ? PAL.aarni
        : b === BIOME.SUO ? PAL.suo : b === BIOME.TUNTURI ? (h > 46 ? PAL.snow : PAL.tunturi) : b === BIOME.LEHTO ? PAL.lehto : PAL.niitty;
      const n = hash2(ix >> 2, iz >> 2) * 0.5 + hash2(ix >> 1, iz >> 1) * 0.3 + rnd * 0.2;
      let t = 0.5 + sh * 0.42 + (n - 0.5) * 0.16;
      // metsän latvukset pehmeinä tummina täplinä, joiden luoteisreuna saa valon
      const tr = hash2(ix >> 1, iz >> 1);
      if ((b === BIOME.HAVU && tr < 0.32) || (b === BIOME.AARNI && tr < 0.5) || (b === BIOME.LEHTO && tr < 0.22)) t -= ((ix & 1) || (iz & 1)) ? 0.22 : 0.06;
      else if (b === BIOME.SUO && rnd < 0.1) t += 0.18;
      c = lerp3(pal, t);
    }
    // hienovarainen porrastus: 8 tasoa / kanava
    c = c.map((v) => Math.round((v + bay * 9) / 9) * 9);
    const shore = (h < 0) !== (hE < 0) || (h < 0) !== (hS < 0);
    const contour = h > 0 && (Math.floor(h / 8) !== Math.floor(hE / 8) || Math.floor(h / 8) !== Math.floor(hS / 8));
    const ink = shore ? 0.62 : contour ? 0.14 : 0;
    return [0, 1, 2].map((q) => Math.max(0, Math.min(255, c[q] * (1 - ink) + PAL.ink[q] * ink)));
  }

  // ---------- käyttöliittymä ----------
  build() {
    const root = this.root = document.createElement('div');
    root.id = 'map'; root.className = 'hidden';
    root.innerHTML = `<canvas class="mc"></canvas><div class="mttl">Kartta</div><div class="mx" title="Sulje (M)"></div>
      <div class="mbtns"><button data-a="in" title="Lähemmäs">+</button><button data-a="out" title="Kauemmas">−</button><button data-a="me" title="Keskitä itseesi">◎</button><button data-a="list" class="mlb" title="Merkit">☰</button></div>
      <div class="mlist"><div class="mlh">Karttamerkit</div><div class="mli"></div></div>
      <div class="mside"><div class="msh" data-k="exp">Tutkittu</div><div class="msv" data-k="expv"></div>
        <div class="msh" data-k="seit">Seidat</div><div class="msv" data-k="seitv"></div>
        <div class="msh" data-k="leg">Selite</div>${LEGEND.map((l, i) => `<div class="mlg" data-i="${i}"><canvas></canvas><span>${l[0]}</span></div>`).join('')}</div>
      <canvas class="mfx"></canvas>
      <div class="mcoord"></div>
      <div class="mhint">Vedä: siirrä · rulla: zoomaa · oikea napsautus tai kaksoisnapsautus: uusi merkki · napsauta merkkiä: muokkaa</div>
      <div class="mpop hidden"><div class="mph">Karttamerkki</div><input class="mname" maxlength="24" placeholder="Merkin nimi">
        <div class="mtypes">${MARK_TYPES.map((t) => `<button data-t="${t}" title="${MARK_NAMES[t]}"><canvas></canvas></button>`).join('')}</div>
        <div class="mcols">${MARK_COLORS.map((c) => `<button data-c="${c}" style="background:${c}"></button>`).join('')}<label class="mcustom" title="Oma väri"><input type="color" value="#c0392b"><span>+</span></label></div>
        <div class="macts"><button data-x="save">Tallenna</button><button data-x="del">Poista</button><button data-x="cancel">Peru</button></div></div>`;
    this.bgc = new Canvas(); this.bgc.c.className = 'mbg'; root.prepend(this.bgc.c);
    document.body.appendChild(root);
    this.cv = root.querySelector('.mc'); this.c2 = this.cv.getContext('2d');
    this.pop = root.querySelector('.mpop');
    this.list = root.querySelector('.mlist'); this.listItems = root.querySelector('.mli');
    this.side = root.querySelector('.mside');
    this.fx = new Embers(root.querySelector('.mfx'));
    root.querySelectorAll('.mbtns button').forEach((b) => b.prepend(document.createElement('canvas')));
    this.coord = root.querySelector('.mcoord'); this.hint = root.querySelector('.mhint'); this.ttl = root.querySelector('.mttl'); this.xbtn = root.querySelector('.mx'); this.btns = root.querySelector('.mbtns');
    this.xbtn.addEventListener('click', () => this.g.toggleMap(false));
    addEventListener('resize', () => { if (this.open) this.resize(); });
    this.paper = this.makePaper();
    root.querySelectorAll('.mbtns button').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.a;
      if (a === 'in') this.zoomAt(this.R.w / 2, this.R.h / 2, 1.5);
      if (a === 'out') this.zoomAt(this.R.w / 2, this.R.h / 2, 1 / 1.5);
      if (a === 'me') { const p = this.g.player.pos; this.view.x = p.x; this.view.z = p.z; }
      if (a === 'list') this.list.classList.toggle('hidden');
      this.g.sfx.uiSound('klikkaus', 0.18);
    }));
    // panorointi ja zoomaus (hiiri ja kosketus)
    const pts = new Map();
    let last = null, pinch = null, moved = 0, longT = null;
    this.cv.addEventListener('pointerdown', (e) => {
      if (!this.pop.classList.contains('hidden')) return;
      this.cv.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: (e.clientX - this.R.x), y: (e.clientY - this.R.y) });
      moved = 0;
      if (e.button === 2) { this.markerAt((e.clientX - this.R.x), (e.clientY - this.R.y)); return; }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.view.zoom }; clearTimeout(longT); }
      else {
        last = { x: (e.clientX - this.R.x), y: (e.clientY - this.R.y) };
        if (e.pointerType !== 'mouse') longT = setTimeout(() => { if (moved < 8) this.markerAt((e.clientX - this.R.x), (e.clientY - this.R.y)); }, 650);
      }
    });
    this.cv.addEventListener('pointermove', (e) => {
      this.mouse = { x: (e.clientX - this.R.x), y: (e.clientY - this.R.y) };
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: (e.clientX - this.R.x), y: (e.clientY - this.R.y) });
      if (pinch && pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        this.view.zoom = Math.min(1.5, Math.max(0.04, pinch.z * d / Math.max(10, pinch.d)));
        return;
      }
      if (!last) return;
      const dx = (e.clientX - this.R.x) - last.x, dy = (e.clientY - this.R.y) - last.y; moved += Math.abs(dx) + Math.abs(dy);
      this.view.x -= dx / this.view.zoom; this.view.z -= dy / this.view.zoom;
      last = { x: (e.clientX - this.R.x), y: (e.clientY - this.R.y) };
    });
    const up = (e) => {
      pts.delete(e.pointerId); clearTimeout(longT);
      if (pts.size < 2) pinch = null;
      if (pts.size === 0) {
        if (last && moved < 6 && e.button === 0) { const m = this.hitMarker((e.clientX - this.R.x), (e.clientY - this.R.y)); if (m) this.edit(m); }
        last = null;
      }
    };
    this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
    this.cv.addEventListener('pointerleave', () => { this.mouse = null; });
    this.cv.addEventListener('dblclick', (e) => { if (!this.hitMarker((e.clientX - this.R.x), (e.clientY - this.R.y))) this.markerAt((e.clientX - this.R.x), (e.clientY - this.R.y)); });
    this.cv.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomAt((e.clientX - this.R.x), (e.clientY - this.R.y), e.deltaY < 0 ? 1.18 : 1 / 1.18); }, { passive: false });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    // merkin muokkaus
    this.pop.querySelectorAll('.mtypes button').forEach((b) => b.addEventListener('click', () => { this.cur.type = b.dataset.t; this.syncPop(); }));
    this.pop.querySelectorAll('.mcols button').forEach((b) => b.addEventListener('click', () => { this.cur.color = b.dataset.c; this.syncPop(); }));
    const ci = this.pop.querySelector('.mcustom input');
    ci.addEventListener('input', () => { this.cur.color = ci.value; this.syncPop(); });
    this.pop.querySelector('.mname').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') this.popAct('save'); if (e.key === 'Escape') this.popAct('cancel'); });
    this.pop.querySelectorAll('.macts button').forEach((b) => b.addEventListener('click', () => this.popAct(b.dataset.x)));
  }

  // pergamentti: vanha, kellertävä ja tahrainen paperi (pehmeä kohina, kuidut, kosteustahrat)
  makePaper() {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
    const vn = (x, y, f, sd) => {   // toistuva arvokohina
      const X = x * f / S, Y = y * f / S, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0;
      const h = (i, j) => hash2(((i % f) + f) % f + sd, ((j % f) + f) % f - sd);
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      return (h(x0, y0) * (1 - sx) + h(x0 + 1, y0) * sx) * (1 - sy) + (h(x0, y0 + 1) * (1 - sx) + h(x0 + 1, y0 + 1) * sx) * sy;
    };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const big = vn(x, y, 4, 11), mid = vn(x, y, 16, 37), fine = vn(x, y, 64, 71);
      const stain = Math.max(0, big - 0.7) * 0.32 + Math.max(0, mid - 0.82) * 0.2;
      const fib = Math.max(0, Math.sin(x * 0.9 + mid * 14) * Math.sin(y * 0.05 + big * 9) - 0.96) * 2;
      const n = 0.9 + big * 0.07 + fine * 0.05 - stain - fib * 0.1;
      const o = (y * S + x) * 4;
      d[o] = 232 * n; d[o + 1] = 212 * n * (1 - stain * 0.25); d[o + 2] = 166 * n * (1 - stain * 0.6); d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return this.c2.createPattern(c, 'repeat');
  }

  show(v) {
    this.open = v;
    this.root.classList.toggle('hidden', !v);
    this.pop.classList.add('hidden');
    if (v) { const p = this.g.player.pos; this.view.x = p.x; this.view.z = p.z; this.openT = performance.now(); this.stats(); this.resize(); this.renderList(); this.draw(); }
    else this.saveFog();
  }
  // Sivupaneelin luvut: tutkittu osuus saaresta (solut saaren ympyrän sisällä) ja herätetyt seidat
  stats() {
    const h = N / 2, R2 = h * h;
    let k = 0, all = 0;
    for (let z = 0; z < N; z += 2) for (let x = 0; x < N; x += 2) {
      if ((x - h) ** 2 + (z - h) ** 2 > R2) continue;
      all++; if (this.fog[z * N + x]) k++;
    }
    this.explored = all ? k / all : 0;
    const ss = this.g.world.seitas || [];
    this.seitaInfo = ss.map((s) => ({ awake: !!s.awake, known: this.isKnown(s.x, s.z) }));
  }
  // Asettelu kuten repussa: näkymä 480 x 270 yksikköä, yksi taidepikseli = yksi CSS-pikseli. Vasemmalla karttalehti
  // pronssikehyksessä, oikealla merkkipaneeli, ylhäällä otsikko hannunvaakunaviivalla ja sulkemisnappi.
  resize() {
    const UW = 480, UH = 270;
    const cw = Math.floor(Math.min(innerWidth * 0.98, innerHeight * 0.98 * UW / UH)), sc = cw / UW, ch = Math.round(UH * sc);
    const ox = Math.round((innerWidth - cw) / 2), oy = Math.round((innerHeight - ch) / 2);
    const side = innerWidth < 700 ? 0 : 1;   // kapealla ruudulla merkkiluettelo kartan päällä
    const MV = { x0: 10, y0: 26, x1: side ? 352 : 470, y1: 262 }, SP = { x0: 360, y0: 26, x1: 470, y1: 262 };
    const px = (u) => Math.round(u * sc);
    this.sc = sc; this.UI = { MV, SP, side };
    this.R = { x: ox + px(MV.x0 + 3), y: oy + px(MV.y0 + 3), w: px(MV.x1 - MV.x0 - 6), h: px(MV.y1 - MV.y0 - 6) };
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.dpr = dpr;
    this.cv.width = this.R.w * dpr; this.cv.height = this.R.h * dpr;
    Object.assign(this.cv.style, { left: this.R.x + 'px', top: this.R.y + 'px', width: this.R.w + 'px', height: this.R.h + 'px' });
    this.P = 2;
    // pronssikehykset ja paneelit (repun piirtorutiinit)
    const bg = this.bgc; bg.size(cw, ch);
    Object.assign(bg.c.style, { left: ox + 'px', top: oy + 'px', width: cw + 'px', height: ch + 'px' });
    const run = (it) => { for (const _ of it); };
    run(panel(bg, sc, MV, true, false));
    if (side) run(panel(bg, sc, SP));
    run(rule(bg, sc, 60, 420, 18, 0, true));
    run(closeBtn(bg, sc, UW - 16, 11));
    const at = (el, x, y, w, h) => Object.assign(el.style, { left: ox + px(x) + 'px', top: oy + px(y) + 'px', width: w != null ? px(w) + 'px' : '', height: h != null ? px(h) + 'px' : '' });
    at(this.ttl, 140, 2, 200, 12); this.ttl.style.fontSize = Math.max(13, 6.2 * sc) + 'px';
    at(this.xbtn, UW - 27, 0, 22, 22);
    const fs = Math.max(11, 4.4 * sc) + 'px';
    this.root.style.setProperty('--mf', fs); this.root.style.setProperty('--mfh', Math.max(12, 5.2 * sc) + 'px');
    this.root.classList.toggle('narrow', !side);
    if (!side && this._side !== 0) this.list.classList.add('hidden');
    if (side) this.list.classList.remove('hidden');
    this._side = side;
    if (side) { at(this.list, SP.x0 + 6, SP.y0 + 6, SP.x1 - SP.x0 - 12, 92); this.list.classList.remove('float'); }
    else { Object.assign(this.list.style, { left: this.R.x + this.R.w - 210 + 'px', top: this.R.y + 44 + 'px', width: '200px', height: '' }); this.list.classList.add('float'); }
    this.side.style.display = side ? '' : 'none';
    if (side) this.sidePanel(bg, sc, SP, at);
    bg.flush();
    // napit pikselitaiteena
    const bs = Math.max(26, Math.round(12 * sc));
    this.btns.querySelectorAll('button').forEach((b) => {
      const cv = b.querySelector('canvas'), art = buttonArt(b.dataset.a, bs, sc);
      cv.width = cv.height = bs; cv.getContext('2d').drawImage(art, 0, 0);
      Object.assign(b.style, { width: bs + 'px', height: bs + 'px' });
    });
    // karttalehden reunat, otsikkonauha ja kipinät (taidepikseli = ep CSS-pikseliä)
    const ep = this.ep = Math.max(2, Math.round(sc * 0.66));
    this.edge = burntEdge(Math.ceil(this.R.w / ep), Math.ceil(this.R.h / ep), this.g.world.seed % 97);
    this.rib = ribbon(Math.round(230 / ep), Math.round(46 / ep));
    this.roll = scrollRoll(18, Math.ceil(this.R.h / ep));
    this.fx.size(innerWidth, innerHeight, ep);
    Object.assign(this.btns.style, { left: this.R.x + this.R.w - Math.max(26, Math.round(12 * sc)) - px(4) + 'px', top: this.R.y + px(4) + 'px' });
    Object.assign(this.coord.style, { left: '', right: innerWidth - this.R.x - this.R.w + 12 + 'px', top: this.R.y + this.R.h - 24 + 'px' });
    this.hint.style.display = innerHeight < 560 ? 'none' : '';
    Object.assign(this.hint.style, { left: this.R.x + this.R.w / 2 + 'px', top: oy + ch - px(7) + 'px' });
  }
  // Sivupaneelin alaosa: tutkittu osuus palkkina, seitakivet (herätetyssä punamultainen hahmo) ja maastojen selite.
  sidePanel(bg, sc, SP, at) {
    const run = (it) => { for (const _ of it); };
    const x0 = SP.x0 + 8, x1 = SP.x1 - 8, el = (k) => this.side.querySelector(`[data-k="${k}"]`);
    const fs = Math.max(10, 3.9 * sc) + 'px';
    this.side.style.setProperty('--sf', fs);
    for (const y of [129, 152, 183]) run(rule(bg, sc, x0, x1, y));
    at(el('exp'), x0, 132, 60, 9); at(el('expv'), x1 - 40, 132, 40, 9);
    el('expv').textContent = Math.round(this.explored * 1000) / 10 + ' %';
    run(bar(bg, sc, x0, 143, x1, 148));
    const e = 1 / sc, fx = x0 + 2 * e + (x1 - x0 - 4 * e) * Math.min(1, this.explored);
    if (this.explored > 0) {
      bg.paint(sc, x0 + 2 * e, 143 + 2 * e, fx, 148 - 2 * e, (u, v) => {
        const t = (v - 143) / 5;
        return [...[176, 132, 64].map((c, i) => c * (1.25 - t * 0.6) + [0, 8, 4][i]), 1];
      });
      pixelize(bg.d, bg.w, Math.floor(x0 * sc), Math.floor(143 * sc), Math.ceil(fx * sc), Math.ceil(148 * sc), false);
    }
    at(el('seit'), x0, 155, 50, 9);
    const si = this.seitaInfo || [];
    el('seitv').textContent = `${si.filter((s) => s.awake).length} / ${si.length || 5}`;
    at(el('seitv'), x1 - 40, 155, 40, 9);
    const n = Math.max(1, si.length || 5), stp = (x1 - x0) / n;
    for (let i = 0; i < n; i++) run(stone(bg, sc, x0 + stp * (i + 0.5), 172, 5.2, 6.2, !!si[i]?.awake, i * 3.7 + 1));
    at(el('leg'), x0, 186, 60, 9);
    const ep = Math.max(2, Math.round(sc * 0.66));
    this.side.querySelectorAll('.mlg').forEach((row) => {
      const i = +row.dataset.i, [, pk, kind] = LEGEND[i];
      at(row, i < 4 ? x0 : x0 + 48, 197 + (i % 4) * 10, 46, 8);
      const cv = row.querySelector('canvas'), w = Math.round(10 * sc / ep), h = Math.round(7 * sc / ep);
      const sw = swatch(w, h, PAL[pk], kind, i * 7);
      cv.width = w; cv.height = h; cv.getContext('2d').drawImage(sw, 0, 0);
      Object.assign(cv.style, { width: w * ep + 'px', height: h * ep + 'px' });
    });
  }
  zoomAt(sx, sy, f) {
    const w = this.toWorld(sx, sy);
    this.view.zoom = Math.min(1.5, Math.max(0.04, this.view.zoom * f));
    const w2 = this.toWorld(sx, sy);
    this.view.x += w.x - w2.x; this.view.z += w.z - w2.z;
  }
  toWorld(sx, sy) { return { x: this.view.x + (sx - this.R.w / 2) / this.view.zoom, z: this.view.z + (sy - this.R.h / 2) / this.view.zoom }; }
  toScreen(x, z) { return { x: this.R.w / 2 + (x - this.view.x) * this.view.zoom, y: this.R.h / 2 + (z - this.view.z) * this.view.zoom }; }
  hitMarker(sx, sy) {
    let best = null, bd = 18;
    for (const m of this.markers) { const p = this.toScreen(m.x, m.z), d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; best = m; } }
    return best;
  }
  markerAt(sx, sy) {
    const w = this.toWorld(sx, sy);
    this.edit({ x: w.x, z: w.z, type: this.lastType || 'risti', color: this.lastColor || MARK_COLORS[0], name: '', isNew: true });
  }
  edit(m) {
    this.cur = { ...m }; this.curRef = m.isNew ? null : m;
    this.pop.classList.remove('hidden');
    const inp = this.pop.querySelector('.mname'); inp.value = m.name || '';
    this.pop.querySelector('[data-x="del"]').style.display = m.isNew ? 'none' : '';
    this.syncPop();
    requestAnimationFrame(() => this.popBg());
    setTimeout(() => inp.focus(), 30);
  }
  // muokkausikkunan tausta: sama savupaneeli pronssikehyksin kuin repussa
  popBg() {
    const w = this.pop.offsetWidth, h = this.pop.offsetHeight, PV = this.sc || 2;
    if (!w || (this.popKey === w + 'x' + h + 'x' + PV)) return;
    this.popKey = w + 'x' + h + 'x' + PV;
    let b = this.popCv;
    if (!b) { b = this.popCv = new Canvas(); b.c.className = 'mpbg'; this.pop.prepend(b.c); }
    b.size(w, h);
    const e = 1 / PV;
    for (const _ of panel(b, PV, { x0: 4 * e, y0: 4 * e, x1: (w - 4) * e, y1: (h - 4) * e }));
    b.flush();
  }
  syncPop() {
    this.pop.querySelectorAll('.mtypes button').forEach((b) => {
      b.classList.toggle('on', b.dataset.t === this.cur.type);
      const cv = b.querySelector('canvas'); cv.width = cv.height = 30;
      const g = cv.getContext('2d'); g.clearRect(0, 0, 30, 30); drawMark(g, b.dataset.t, this.cur.color, 14, 14, 2);
    });
    const preset = MARK_COLORS.includes(this.cur.color);
    this.pop.querySelectorAll('.mcols button').forEach((b) => b.classList.toggle('on', b.dataset.c === this.cur.color));
    const cl = this.pop.querySelector('.mcustom');
    cl.classList.toggle('on', !preset);
    if (!preset) { cl.style.background = this.cur.color; cl.querySelector('input').value = this.cur.color; }
  }
  popAct(a) {
    const name = this.pop.querySelector('.mname').value.trim();
    if (a === 'save') {
      const m = { x: this.cur.x, z: this.cur.z, type: this.cur.type, color: this.cur.color, name };
      if (this.curRef) Object.assign(this.curRef, m); else this.markers.push(m);
      this.lastType = m.type; this.lastColor = m.color;
      this.g.sfx.uiSound('klikkaus', 0.24);
    } else if (a === 'del' && this.curRef) this.markers = this.markers.filter((x) => x !== this.curRef);
    this.pop.classList.add('hidden');
    this.renderList();
    this.g.save();
  }
  renderList() {
    const el = this.listItems, p = this.g.player.pos;
    el.replaceChildren();
    if (!this.markers.length) { el.innerHTML = '<div class="mle">Ei merkkejä. Oikea napsautus tai kaksoisnapsautus kartalla lisää merkin.</div>'; return; }
    const ms = [...this.markers].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    for (const m of ms) {
      const row = document.createElement('div'); row.className = 'mlr';
      const cv = document.createElement('canvas'); cv.width = cv.height = 26;
      drawMark(cv.getContext('2d'), m.type, m.color, 12, 12, 2);
      const d = Math.hypot(m.x - p.x, m.z - p.z);
      row.append(cv);
      const t = document.createElement('span'); t.className = 'n'; t.textContent = m.name || MARK_NAMES[m.type]; row.append(t);
      const ds = document.createElement('span'); ds.className = 'd'; ds.textContent = d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d) + ' m'; row.append(ds);
      row.addEventListener('click', () => { this.view.x = m.x; this.view.z = m.z; this.g.sfx.uiSound('klikkaus', 0.18); });
      el.append(row);
    }
  }

  // ---------- koristeet ----------
  // Koristeruudukko: ruutu (m) valitaan niin, että koristeiden väli ruudulla on vähintään noin 110 px. Paikka ja
  // muunnelma tulevat hajautuksesta (pysyvät paikallaan), aihe kohdan korkeudesta ja biomista.
  decoAt(S, i, j) {
    const id = S + '|' + i + '|' + j;
    let d = this.deco.get(id);
    if (d !== undefined) return d;
    const T = this.g.world.terrain, r = hash2(i * 7 + S, j * 13 - S);
    const x = (i + 0.2 + hash2(i, j + S) * 0.6) * S, z = (j + 0.2 + hash2(i + S, j) * 0.6) * S;
    d = null;
    if (Math.hypot(x, z) < WORLD_RADIUS + 1800 && r > 0.15) {
      const h = Math.hypot(x, z) > WORLD_RADIUS - 60 ? -20 : T.height(x, z), b = h < 0 ? -1 : T.biome(x, z, h), q = hash2(j * 3 + S, i * 5);
      let kind = null;
      if (h < -5) kind = q > 0.93 ? 'tursas' : q > 0.88 ? 'serpent' : q > 0.82 ? 'whale' : q > 0.74 ? 'ship' : 'waves';
      else if (h < 0) kind = 'waves';
      else if (b === BIOME.TUNTURI) kind = 'mountain';
      else if (b === BIOME.HAVU || b === BIOME.AARNI) kind = q > 0.9 ? 'elk' : 'spruce';
      else if (b === BIOME.LEHTO) kind = 'birch';
      else if (b === BIOME.SUO) kind = 'reeds';
      else if (b === BIOME.NIITTY) kind = 'grass';
      if (kind) d = { x, z, kind, v: (q * 3) | 0, flip: hash2(i, j * 7) < 0.5, snow: kind === 'mountain' && h > 40 };
    }
    this.deco.set(id, d);
    if (this.deco.size > 6000) this.deco.clear();
    return d;
  }
  art(g, kind, v, sx, sy, alpha, flip = false, snow = false) {
    const sc = this.artScale, spr = artSprite(kind, v, sc * this.dpr, snow), [W, H] = ART_SIZE[kind];
    g.globalAlpha = alpha;
    if (flip) { g.save(); g.translate(Math.round(sx), 0); g.scale(-1, 1); g.drawImage(spr, Math.round(-W * sc / 2), Math.round(sy - H * sc), W * sc, H * sc); g.restore(); }
    else g.drawImage(spr, Math.round(sx - W * sc / 2), Math.round(sy - H * sc), W * sc, H * sc);
  }
  drawDeco(g, W, H) {
    const z = this.view.zoom;
    let S = 100; while (S * z < 90) S *= 2;
    const w0 = this.toWorld(-90, -90), w1 = this.toWorld(W + 90, H + 90);
    g.imageSmoothingEnabled = true;
    g.globalCompositeOperation = 'multiply';
    for (let j = Math.floor(w0.z / S); j <= Math.floor(w1.z / S); j++) for (let i = Math.floor(w0.x / S); i <= Math.floor(w1.x / S); i++) {
      const d = this.decoAt(S, i, j);
      if (!d || this.isKnown(d.x, d.z) || this.isKnown(d.x + 30, d.z) || this.isKnown(d.x - 30, d.z)) continue;
      const p = this.toScreen(d.x, d.z);
      this.art(g, d.kind, d.v, p.x, p.y, d.kind === 'waves' || d.kind === 'grass' ? 0.42 : 0.66, d.flip, d.snow);
    }
    // seitojen riimukivet: vihje noin 60 m tarkkuudella, kunnes seita on löydetty
    for (const s of this.g.world.seitas || []) {
      if (this.isKnown(s.x, s.z)) continue;
      const ox = (hash2(s.x | 0, 1) - 0.5) * 120, oz = (hash2(s.z | 0, 2) - 0.5) * 120, p = this.toScreen(s.x + ox, s.z + oz);
      if (p.x < -60 || p.y < -60 || p.x > W + 60 || p.y > H + 60) continue;
      this.art(g, 'rune', 0, p.x, p.y + 12, 0.72);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  // ---------- piirto ----------
  draw() {
    if (!this.open) return;
    for (const T of this.tiles) if (T && T.dirty) { T.ctx.putImageData(T.data, 0, 0); T.dirty = false; }
    const g = this.c2, dpr = this.dpr, W = this.R.w, H = this.R.h, z = this.view.zoom, P = this.P;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.artScale = 1.25;
    // pergamentti ja koristeet tuntemattomalle alueelle
    const pw = this.toScreen(0, 0);
    g.save(); g.translate(Math.round(pw.x % 512), Math.round(pw.y % 512)); g.fillStyle = this.paper; g.fillRect(-512, -512, W + 1024, H + 1024); g.restore();
    // suuntaviivat tuuliruususta yli kartan (kuten vanhoissa merikartoissa)
    const cr = Math.max(26, Math.min(44, H * 0.11)), rc = { x: cr + 30, y: H - cr - 34 };
    g.save(); g.strokeStyle = 'rgba(58,40,22,.16)'; g.lineWidth = 0.8; g.beginPath();
    for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; g.moveTo(rc.x, rc.y); g.lineTo(rc.x + Math.sin(a) * 3000, rc.y - Math.cos(a) * 3000); }
    g.stroke(); g.restore();
    this.drawDeco(g, W, H);
    // paljastettu maasto ruuduittain: lähellä pikselit näkyvät terävinä
    const tsz = TILE * FCELL * z;
    g.imageSmoothingEnabled = z * FCELL < 1.2;
    for (let t = 0; t < this.tiles.length; t++) {
      const T = this.tiles[t]; if (!T) continue;
      const p = this.toScreen((t % NT) * TILE * FCELL - WORLD_RADIUS, ((t / NT) | 0) * TILE * FCELL - WORLD_RADIUS);
      if (p.x > W || p.y > H || p.x + tsz < 0 || p.y + tsz < 0) continue;
      g.drawImage(T.cv, p.x, p.y, tsz + 0.5, tsz + 0.5);
    }
    g.imageSmoothingEnabled = true;
    // maailman reuna (meren raja)
    const wr = WORLD_RADIUS * z, c0 = this.toScreen(0, 0);
    g.beginPath(); g.arc(c0.x, c0.y, wr, 0, Math.PI * 2); g.lineWidth = 1.5; g.strokeStyle = 'rgba(59,42,24,.45)'; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
    // ruudukko (100 m, 500 m tai 1 km)
    const step = z > 0.6 ? 100 : z > 0.12 ? 500 : 1000;
    g.strokeStyle = 'rgba(60, 46, 30, 0.1)'; g.lineWidth = 1; g.beginPath();
    const w0 = this.toWorld(0, 0), w1 = this.toWorld(W, H);
    for (let x = Math.ceil(w0.x / step) * step; x < w1.x; x += step) { const s = Math.round(this.toScreen(x, 0).x) + 0.5; g.moveTo(s, 0); g.lineTo(s, H); }
    for (let q = Math.ceil(w0.z / step) * step; q < w1.z; q += step) { const s = Math.round(this.toScreen(0, q).y) + 0.5; g.moveTo(0, s); g.lineTo(W, s); }
    g.stroke();
    // nuotiot ja löydetyt seidat
    for (const f of this.g.campfires.list) {
      if (!this.isKnown(f.x, f.z)) continue;
      const p = this.toScreen(f.x, f.z); drawMark(g, 'nuotio', '#e07b2a', p.x, p.y, Math.max(1, P - 1));
    }
    for (const s of this.g.world.seitas || []) {
      if (!this.isKnown(s.x, s.z)) continue;
      const p = this.toScreen(s.x, s.z);
      this.art(g, 'rune', 0, p.x, p.y + 12, 1); g.globalAlpha = 1;
      if (z > 0.1) this.label(g, s.god.name, p.x, p.y + 24, '#3b2a18');
    }
    // omat merkit
    const hov = this.mouse ? this.hitMarker(this.mouse.x, this.mouse.y) : null;
    for (const m of this.markers) {
      const p = this.toScreen(m.x, m.z);
      if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) continue;
      drawMark(g, m.type, m.color, p.x, p.y, P + (m === hov ? 1 : 0));
      if (m.name && z > 0.1) this.label(g, m.name, p.x, p.y + 6.5 * P + 10, '#2a1e12');
    }
    // pelaaja: kaiverrettu kompassineula kuten tuuliruusun sakara. Edessä hento näkökeila, keskellä pronssirengas
    // ja ympärillä hitaasti laajeneva sykäys, joten oman paikan löytää heti mutta merkki pysyy kartan tyylissä.
    const pl = this.g.player, pp = this.toScreen(pl.pos.x, pl.pos.z), S = 1 + Math.min(0.5, z * 0.25);
    g.save(); g.translate(pp.x, pp.y);
    const ph = (performance.now() / 1600) % 1;
    g.strokeStyle = `rgba(120, 36, 18, ${0.45 * (1 - ph)})`; g.lineWidth = 1.4;
    g.beginPath(); g.arc(0, 0, (9 + ph * 16) * S, 0, Math.PI * 2); g.stroke();
    g.rotate(-pl.facing + Math.PI);
    const cone = g.createRadialGradient(0, 0, 4 * S, 0, 0, 46 * S);
    cone.addColorStop(0, 'rgba(120, 40, 20, 0.22)'); cone.addColorStop(1, 'rgba(120, 40, 20, 0)');
    g.fillStyle = cone; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 46 * S, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42); g.closePath(); g.fill();
    const L = 19 * S, T = 8 * S, Wd = 6.5 * S;   // kärki, häntä, puolileveys
    g.lineJoin = 'round';
    g.shadowColor = 'rgba(30, 16, 6, 0.45)'; g.shadowBlur = 3; g.shadowOffsetY = 1;
    g.fillStyle = '#a3321c'; g.beginPath(); g.moveTo(0, -L); g.lineTo(-Wd, 0); g.lineTo(0, T); g.closePath(); g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = '#d98a5c'; g.beginPath(); g.moveTo(0, -L); g.lineTo(Wd, 0); g.lineTo(0, T); g.closePath(); g.fill();
    g.strokeStyle = '#2a170a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -L); g.lineTo(-Wd, 0); g.lineTo(0, T); g.lineTo(Wd, 0); g.closePath(); g.moveTo(0, -L); g.lineTo(0, T); g.stroke();
    g.fillStyle = '#c8944e'; g.beginPath(); g.arc(0, 0, 3 * S, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2a170a'; g.lineWidth = 1; g.stroke();
    g.restore();
    // reunojen vanhentuma, tuuliruusu, kehys
    // kynttilänvalo: lämmin valokeila lepattaa hiljaa, reunat tummuvat sen mukana
    const tt = performance.now() / 1000, fl = Math.sin(tt * 6.1) * 0.5 + Math.sin(tt * 13.7 + 1.3) * 0.3 + Math.sin(tt * 2.3 + 0.4) * 0.2;
    const vg = g.createRadialGradient(W * 0.42, H * 0.4, Math.min(W, H) * (0.36 + fl * 0.01), W / 2, H / 2, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(90, 58, 24, 0)'); vg.addColorStop(1, `rgba(70, 40, 16, ${0.42 + fl * 0.035})`);
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    const lg = g.createRadialGradient(W * 0.42, H * 0.4, 0, W * 0.42, H * 0.4, Math.max(W, H) * 0.55);
    lg.addColorStop(0, `rgba(255, 196, 120, ${0.09 + fl * 0.02})`); lg.addColorStop(1, 'rgba(255, 196, 120, 0)');
    g.globalCompositeOperation = 'screen'; g.fillStyle = lg; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    // kärventyneet reunat ja otsikkonauha pikseleinä
    g.imageSmoothingEnabled = false;
    if (this.edge) g.drawImage(this.edge, 0, 0, this.edge.width * this.ep, this.edge.height * this.ep);
    if (this.rib) {
      const rb = this.rib, ep = this.ep, rx = Math.round(12 + ep * 3), ry = Math.round(8 + ep * 2), b = rb.band;
      g.drawImage(rb, rx, ry, rb.width * ep, rb.height * ep);
      g.imageSmoothingEnabled = true;
      const cx = rx + (b.x0 + b.x1 + 1) / 2 * ep, cy = ry + (b.y0 + b.y1 + 1) / 2 * ep + ep * 0.6;
      const fsz = Math.round((b.y1 - b.y0) * ep * 0.58);
      g.font = `700 ${fsz}px 'Cinzel', Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.letterSpacing = '3px';
      g.fillStyle = 'rgba(255, 244, 214, .6)'; g.fillText('SARAJA', cx, cy + 1);
      g.fillStyle = '#3a2412'; g.fillText('SARAJA', cx, cy);
      g.letterSpacing = '0px';
    }
    g.imageSmoothingEnabled = true;
    g.globalAlpha = 0.9; compassRose(g, rc.x, rc.y, cr); g.globalAlpha = 1;
    // mittakaava: kaiverrettu tanko
    const sl = Math.round(step * z), sx = rc.x + cr + 22, sy = H - 22;
    g.fillStyle = '#3a2816';
    for (let k = 0; k < 4; k++) if (!(k % 2)) g.fillRect(Math.round(sx + k * sl / 4), sy, Math.round(sl / 4), 4);
    g.strokeStyle = '#3a2816'; g.lineWidth = 1; g.strokeRect(sx + 0.5, sy + 0.5, sl, 4);
    g.font = "600 12px 'Cinzel', Georgia, serif"; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#3a2816';
    g.fillText(step >= 1000 ? `${step / 1000} km` : `${step} m`, sx, sy - 5);
    // osoittimen kohta: koordinaatit ja tunnettu maasto
    if (this.mouse) {
      const w = this.toWorld(this.mouse.x, this.mouse.y);
      this.coord.textContent = `${Math.round(w.x)}, ${Math.round(-w.z)}` + (this.isKnown(w.x, w.z) ? '' : ' · tutkimaton');
    } else this.coord.textContent = '';
    this.unroll(g, W, H);
    this.fx.step();
  }
  // Avautuminen: karttalehti aukeaa keskeltä kahdeksi paperirullaksi, jotka kiertyvät auki reunoille, ja sisältö
  // (maasto, koristeet, merkit) häivytetään tyhjältä pergamentilta esiin heti perään.
  unroll(g, W, H) {
    const t = (performance.now() - (this.openT || 0)) / 1000, T1 = 0.55, F0 = 0.4, F1 = 0.85;
    if (t >= F1 + 0.05) return;
    const fade = Math.min(1, Math.max(0, (t - F0) / (F1 - F0))), cf = fade * fade * (3 - 2 * fade);
    if (cf < 1) {   // tyhjä pergamentti sisällön päälle
      const pw = this.toScreen(0, 0);
      g.save(); g.globalAlpha = 1 - cf;
      g.translate(Math.round(pw.x % 512), Math.round(pw.y % 512)); g.fillStyle = this.paper; g.fillRect(-512, -512, W + 1024, H + 1024);
      g.restore();
      g.save(); g.globalAlpha = 1 - cf; g.imageSmoothingEnabled = false;
      if (this.edge) g.drawImage(this.edge, 0, 0, this.edge.width * this.ep, this.edge.height * this.ep);
      g.restore();
    }
    const u = Math.min(1, t / T1), p = 1 - (1 - u) ** 3, ep = this.ep, R = this.roll;
    const n = Math.max(7, Math.round(18 - 9 * p)), rw = n * ep;   // rulla ohenee, kun paperia aukeaa
    const cx = W / 2, hw = Math.max(rw, (W / 2 + rw) * p);
    g.clearRect(0, 0, Math.max(0, cx - hw), H); g.clearRect(Math.min(W, cx + hw), 0, W, H);
    const ra = u < 1 ? 1 : 1 - Math.min(1, (t - T1) / 0.15);
    if (ra <= 0) return;
    g.save(); g.globalAlpha = ra; g.imageSmoothingEnabled = false;
    for (const sd of [-1, 1]) {
      const ex = cx + sd * hw, x = Math.round(sd < 0 ? ex - rw / 2 : ex - rw / 2);
      // varjo paperille rullan vieressä
      const sh = g.createLinearGradient(ex, 0, ex - sd * 26, 0);
      sh.addColorStop(0, 'rgba(40,22,8,.45)'); sh.addColorStop(1, 'rgba(40,22,8,0)');
      g.fillStyle = sh; g.fillRect(sd < 0 ? ex : ex - 26, 0, 26, H);
      g.drawImage(R, 0, 0, R.width, R.height, x, 0, rw, R.height * ep);
    }
    g.restore();
  }
  label(g, txt, x, y, col) {
    g.font = "600 12px 'Cinzel', Georgia, serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(txt).width + 10;
    g.fillStyle = 'rgba(236, 222, 188, .88)'; g.fillRect(Math.round(x - w / 2), Math.round(y - 8), Math.round(w), 16);
    g.fillStyle = 'rgba(59, 42, 24, .7)'; g.fillRect(Math.round(x - w / 2), Math.round(y + 7), Math.round(w), 1);
    g.fillStyle = col; g.fillText(txt, x, y + 1);
  }
  isKnown(x, z) {
    const cx = Math.floor((x + WORLD_RADIUS) / CELL), cz = Math.floor((z + WORLD_RADIUS) / CELL);
    return cx >= 0 && cz >= 0 && cx < N && cz < N && this.fog[cz * N + cx] > 0;
  }
}
