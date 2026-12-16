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
const MARK_NAMES = { koti: 'Koti', risti: 'Risti', pallo: 'Pallo', kolmio: 'Kolmio', tahti: 'Tähti', lippu: 'Lippu', kallo: 'Vaara', puu: 'Puu', nuotio: 'Nuotio', luola: 'Luola' };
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
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

function sprite(rows, col) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length)), c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = col(ch); g.fillRect(x, y, 1, 1); } }));
  return c;
}
const _markCache = new Map();
function markSprite(type, color) {
  const id = type + color;
  if (!_markCache.has(id)) _markCache.set(id, sprite(MARKS[type] || MARKS.risti, (ch) => (ch === 'k' ? '#1c140c' : ch === 'w' ? 'rgba(255,250,235,.85)' : color)));
  return _markCache.get(id);
}
// merkki pikselitaiteena (koko = taidepikselin koko CSS-pikseleinä)
export function drawMark(g, type, color, x, y, px = 2) {
  const s = markSprite(type, color);
  g.imageSmoothingEnabled = false;
  g.globalAlpha = 0.35; g.drawImage(s, Math.round(x - s.width * px / 2 + px), Math.round(y - s.height * px / 2 + px), s.width * px, s.height * px);
  g.globalAlpha = 1; g.filter = 'none';
  g.drawImage(s, Math.round(x - s.width * px / 2), Math.round(y - s.height * px / 2), s.width * px, s.height * px);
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
  cellColor(T, x, z, h, hE, hS, ix, iz) {
    const bay = (BAYER[(iz & 3) * 4 + (ix & 3)] + 0.5) / 16, rnd = hash2(ix, iz);
    let pal, tone;
    if (h < 0) {
      // vesi: syvyysvyöhykkeet rasteroituina, aallonharjoja
      const dep = -h;
      pal = dep > 6 ? PAL.deep : dep > 2.5 ? PAL.mid : PAL.shallow;
      tone = 1;
      const edge = dep > 6 ? (dep - 6) / 4 : dep > 2.5 ? (dep - 2.5) / 3.5 : dep / 2.5;
      if (edge < 0.3 && bay > edge / 0.3) tone = 2;
      if (dep > 2 && ((ix + iz * 3) % 13 === 0) && ((iz >> 1) % 4 === 0) && rnd < 0.6) tone = 2;   // aallonharja
    } else {
      const b = T.biome(x, z, h);
      pal = b === BIOME.RANTA ? PAL.sand : b === BIOME.NIITTY ? PAL.niitty : b === BIOME.HAVU ? PAL.havu : b === BIOME.AARNI ? PAL.aarni
        : b === BIOME.SUO ? PAL.suo : b === BIOME.TUNTURI ? (h > 46 ? PAL.snow : PAL.tunturi) : b === BIOME.LEHTO ? PAL.lehto : PAL.niitty;
      const sh = Math.max(-1, Math.min(1, ((h - hE) + (h - hS)) * 0.6)) * 0.5 + 0.5;   // 0 = varjo, 1 = valo
      tone = sh * 2 + (bay - 0.5) * 0.9;
      tone = tone < 0.6 ? 0 : tone < 1.45 ? 1 : 2;
      // puut: latvus (tumma) ja sen valopuoli, mättäät suolla
      const tr = hash2(ix >> 1, iz >> 1);
      if ((b === BIOME.HAVU && tr < 0.3) || (b === BIOME.AARNI && tr < 0.5)) tone = (ix & 1) && !(iz & 1) ? 1 : 0;
      else if (b === BIOME.LEHTO && tr < 0.22) tone = (ix & 1) ? 0 : 2;
      else if (b === BIOME.SUO && rnd < 0.1) tone = 2;
      else if (b === BIOME.NIITTY && rnd < 0.04) tone = 0;
    }
    const c = pal[tone];
    const shore = (h < 0) !== (hE < 0) || (h < 0) !== (hS < 0);
    const contour = h > 0 && (Math.floor(h / 8) !== Math.floor(hE / 8) || Math.floor(h / 8) !== Math.floor(hS / 8));
    const ink = shore ? 0.75 : contour ? 0.22 : 0;
    return [0, 1, 2].map((q) => c[q] * (1 - ink) + PAL.ink[q] * ink);
  }

  // ---------- käyttöliittymä ----------
  build() {
    const root = this.root = document.createElement('div');
    root.id = 'map'; root.className = 'hidden';
    root.innerHTML = `<canvas class="mc"></canvas>
      <div class="mbtns"><button data-a="in" title="Lähemmäs">+</button><button data-a="out" title="Kauemmas">−</button><button data-a="me" title="Keskitä itseesi">◎</button><button data-a="list" title="Merkit">☰</button><button data-a="close" title="Sulje (M)">✕</button></div>
      <div class="mlist"><div class="mlh">Merkit</div><div class="mli"></div></div>
      <div class="mcoord"></div>
      <div class="mhint">Vedä: siirrä · rulla: zoomaa · oikea napsautus tai kaksoisnapsautus: uusi merkki · napsauta merkkiä: muokkaa</div>
      <div class="mpop hidden"><div class="mph">Karttamerkki</div><input class="mname" maxlength="24" placeholder="Merkin nimi">
        <div class="mtypes">${MARK_TYPES.map((t) => `<button data-t="${t}" title="${MARK_NAMES[t]}"><canvas></canvas></button>`).join('')}</div>
        <div class="mcols">${MARK_COLORS.map((c) => `<button data-c="${c}" style="background:${c}"></button>`).join('')}<label class="mcustom" title="Oma väri"><input type="color" value="#c0392b"><span>+</span></label></div>
        <div class="macts"><button data-x="save">Tallenna</button><button data-x="del">Poista</button><button data-x="cancel">Peru</button></div></div>`;
    document.body.appendChild(root);
    this.cv = root.querySelector('.mc'); this.c2 = this.cv.getContext('2d');
    this.pop = root.querySelector('.mpop');
    this.list = root.querySelector('.mlist'); this.listItems = root.querySelector('.mli');
    this.coord = root.querySelector('.mcoord');
    this.paper = this.makePaper();
    if (matchMedia('(pointer: coarse)').matches) this.list.classList.add('hidden');
    root.querySelectorAll('.mbtns button').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.a;
      if (a === 'in') this.zoomAt(innerWidth / 2, innerHeight / 2, 1.5);
      if (a === 'out') this.zoomAt(innerWidth / 2, innerHeight / 2, 1 / 1.5);
      if (a === 'me') { const p = this.g.player.pos; this.view.x = p.x; this.view.z = p.z; }
      if (a === 'list') this.list.classList.toggle('hidden');
      if (a === 'close') this.g.toggleMap(false);
      this.g.sfx.uiSound('klikkaus', 0.18);
    }));
    // panorointi ja zoomaus (hiiri ja kosketus)
    const pts = new Map();
    let last = null, pinch = null, moved = 0, longT = null;
    this.cv.addEventListener('pointerdown', (e) => {
      if (!this.pop.classList.contains('hidden')) return;
      this.cv.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      if (e.button === 2) { this.markerAt(e.clientX, e.clientY); return; }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.view.zoom }; clearTimeout(longT); }
      else {
        last = { x: e.clientX, y: e.clientY };
        if (e.pointerType !== 'mouse') longT = setTimeout(() => { if (moved < 8) this.markerAt(e.clientX, e.clientY); }, 650);
      }
    });
    this.cv.addEventListener('pointermove', (e) => {
      this.mouse = { x: e.clientX, y: e.clientY };
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        this.view.zoom = Math.min(6, Math.max(0.04, pinch.z * d / Math.max(10, pinch.d)));
        return;
      }
      if (!last) return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y; moved += Math.abs(dx) + Math.abs(dy);
      this.view.x -= dx / this.view.zoom; this.view.z -= dy / this.view.zoom;
      last = { x: e.clientX, y: e.clientY };
    });
    const up = (e) => {
      pts.delete(e.pointerId); clearTimeout(longT);
      if (pts.size < 2) pinch = null;
      if (pts.size === 0) {
        if (last && moved < 6 && e.button === 0) { const m = this.hitMarker(e.clientX, e.clientY); if (m) this.edit(m); }
        last = null;
      }
    };
    this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
    this.cv.addEventListener('pointerleave', () => { this.mouse = null; });
    this.cv.addEventListener('dblclick', (e) => { if (!this.hitMarker(e.clientX, e.clientY)) this.markerAt(e.clientX, e.clientY); });
    this.cv.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.18 : 1 / 1.18); }, { passive: false });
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
    if (v) { const p = this.g.player.pos; this.view.x = p.x; this.view.z = p.z; this.resize(); this.renderList(); this.draw(); }
    else this.saveFog();
  }
  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.dpr = dpr;
    this.cv.width = innerWidth * dpr; this.cv.height = innerHeight * dpr;
    Object.assign(this.cv.style, { width: innerWidth + 'px', height: innerHeight + 'px' });
    this.P = Math.max(2, Math.round(Math.min(innerWidth, innerHeight) / 320));   // taidepikselin koko
    this.frame = null;
  }
  zoomAt(sx, sy, f) {
    const w = this.toWorld(sx, sy);
    this.view.zoom = Math.min(6, Math.max(0.04, this.view.zoom * f));
    const w2 = this.toWorld(sx, sy);
    this.view.x += w.x - w2.x; this.view.z += w.z - w2.z;
  }
  toWorld(sx, sy) { return { x: this.view.x + (sx - innerWidth / 2) / this.view.zoom, z: this.view.z + (sy - innerHeight / 2) / this.view.zoom }; }
  toScreen(x, z) { return { x: innerWidth / 2 + (x - this.view.x) * this.view.zoom, y: innerHeight / 2 + (z - this.view.z) * this.view.zoom }; }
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
    setTimeout(() => inp.focus(), 30);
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
      if (h < -5) kind = q > 0.9 ? 'serpent' : q > 0.82 ? 'whale' : q > 0.74 ? 'ship' : 'waves';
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

  // ---------- kehys: kaiverrettu asteikkoreuna, kulmaruusukkeet ja otsikkokartussi ----------
  drawFrame(g, W, H) {
    const B = 16, ink = '#3a2816';
    g.save();
    g.fillStyle = 'rgba(214,190,140,.96)';
    g.fillRect(0, 0, W, B); g.fillRect(0, H - B, W, B); g.fillRect(0, 0, B, H); g.fillRect(W - B, 0, B, H);
    g.strokeStyle = ink;
    g.lineWidth = 2.2; g.strokeRect(2.5, 2.5, W - 5, H - 5);
    g.lineWidth = 1; g.strokeRect(B - 0.5, B - 0.5, W - 2 * B + 1, H - 2 * B + 1);
    g.lineWidth = 0.7; g.strokeRect(7.5, 7.5, W - 15, H - 15);
    // asteikko: vuorottain mustat ja vaaleat lohkot ulommassa kaistassa
    g.fillStyle = ink;
    const seg = 34;
    for (let x = B, k = 0; x < W - B; x += seg, k++) if (k % 2) { g.fillRect(x, 3.5, Math.min(seg, W - B - x), 4); g.fillRect(x, H - 7.5, Math.min(seg, W - B - x), 4); }
    for (let y = B, k = 0; y < H - B; y += seg, k++) if (k % 2) { g.fillRect(3.5, y, 4, Math.min(seg, H - B - y)); g.fillRect(W - 7.5, y, 4, Math.min(seg, H - B - y)); }
    // kulmaruusukkeet
    for (const [x, y] of [[B / 2, B / 2], [W - B / 2, B / 2], [B / 2, H - B / 2], [W - B / 2, H - B / 2]]) {
      g.fillStyle = '#e4cf9e'; g.fillRect(x - B / 2 + 1, y - B / 2 + 1, B - 2, B - 2);
      g.strokeRect(x - B / 2 + 1.5, y - B / 2 + 1.5, B - 3, B - 3);
      g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.stroke();
      g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (k % 2 ? 3 : 6), y + Math.sin(a) * (k % 2 ? 3 : 6)); } g.stroke();
    }
    // otsikkokartussi: kääröpaperi kiertyvine päineen
    const tw = 300, th = 38, tx = W / 2 - tw / 2, ty = B + 6;
    const roll = (x, dir) => {
      g.fillStyle = '#e0c994'; g.beginPath(); g.ellipse(x, ty + th / 2, 9, th / 2 + 3, 0, 0, 7); g.fill(); g.lineWidth = 1.2; g.stroke();
      g.beginPath(); g.ellipse(x + dir * 2, ty + th / 2, 4, th / 2 - 4, 0, 0, 7); g.lineWidth = 0.8; g.stroke();
    };
    roll(tx - 4, -1); roll(tx + tw + 4, 1);
    const pg = g.createLinearGradient(0, ty, 0, ty + th); pg.addColorStop(0, '#ecdbb0'); pg.addColorStop(1, '#d6bd88');
    g.fillStyle = pg; g.fillRect(tx, ty, tw, th);
    g.lineWidth = 1.3; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + tw, ty); g.moveTo(tx, ty + th); g.lineTo(tx + tw, ty + th); g.stroke();
    g.lineWidth = 0.6; g.strokeRect(tx + 6.5, ty + 4.5, tw - 13, th - 9);
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = "700 21px 'Cinzel', Georgia, serif"; g.fillText('SARAJAN  KARTTA', W / 2, ty + th / 2 + 1);
    for (const sd of [-1, 1]) { const x = W / 2 + sd * 118; g.beginPath(); g.moveTo(x - 7, ty + th / 2); g.lineTo(x, ty + th / 2 - 4); g.lineTo(x + 7, ty + th / 2); g.lineTo(x, ty + th / 2 + 4); g.closePath(); g.fill(); }
    g.restore();
  }

  // ---------- piirto ----------
  draw() {
    if (!this.open) return;
    for (const T of this.tiles) if (T && T.dirty) { T.ctx.putImageData(T.data, 0, 0); T.dirty = false; }
    const g = this.c2, dpr = this.dpr, W = innerWidth, H = innerHeight, z = this.view.zoom, P = this.P;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.artScale = 1.25;
    // pergamentti ja koristeet tuntemattomalle alueelle
    const pw = this.toScreen(0, 0);
    g.save(); g.translate(Math.round(pw.x % 512), Math.round(pw.y % 512)); g.fillStyle = this.paper; g.fillRect(-512, -512, W + 1024, H + 1024); g.restore();
    // suuntaviivat tuuliruususta yli kartan (kuten vanhoissa merikartoissa)
    const rc = { x: 96, y: H - 104 };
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
    // pelaaja: pikselinuoli katseen suuntaan
    const pl = this.g.player, pp = this.toScreen(pl.pos.x, pl.pos.z);
    if (!this.arrow) this.arrow = sprite(['....k....', '...kxk...', '...kxk...', '..kxxxk..', '..kxwxk..', '.kxxwxxk.', '.kxxxxxk.', 'kxxkkkxxk', 'kkk...kkk'], (ch) => (ch === 'k' ? '#1c0e06' : ch === 'w' ? '#f0a070' : '#c0321e'));
    g.imageSmoothingEnabled = false;
    g.save(); g.translate(Math.round(pp.x), Math.round(pp.y)); g.rotate(-pl.facing + Math.PI);
    const A = this.arrow, as = P + 1;
    g.drawImage(A, -A.width * as / 2, -A.height * as / 2, A.width * as, A.height * as); g.restore();
    g.imageSmoothingEnabled = true;
    // reunojen vanhentuma, tuuliruusu, kehys
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(90, 58, 24, 0)'); vg.addColorStop(1, 'rgba(90, 58, 24, 0.38)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.9; compassRose(g, rc.x, rc.y, 52); g.globalAlpha = 1;
    this.drawFrame(g, W, H);
    // mittakaava: kaiverrettu tanko
    const sl = Math.round(step * z), sx = 170, sy = H - 34;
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
