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

const CELL = 6;                                    // m / kartan solu
const N = Math.ceil(WORLD_RADIUS * 2 / CELL);      // 2000 x 2000 solua
const REVEAL = 62;                                 // näkösäde (m)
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

// ---------- koristeet tuntemattomalle alueelle (k = muste, m = vaalea muste, g = vihreä, b = sininen, r = punainen, w = valkoinen, l = vaalea) ----------
const GLYPHS = {
  kuusi: ['...k...', '..kgk..', '..kgk..', '.kgggk.', '..kgk..', '.kgggk.', 'kgggggk', '.kkmkk.', '...m...'],
  vuori: ['.......k.......', '......kwk......', '.....kwwmk.....', '....kwlwmmk....', '...klwlmmmmk...', '..kllmllmmmmk..', '.kllmlllmmmmmk.', 'klllllllmmmmmmk'],
  aalto: ['..kk...kk..', '.k..k.k..k.', 'k....k....k'],
  tursas: ['....................kk...', '...................kbbk..', '..kkk.......kkk....kbbbrk', '.kbbbk.....kbbbk...kbbkk.', 'kbbkbbk...kbbkbbk..kbbk..', 'kbk.kbk...kbk.kbk.kbbk...', '....kbk...kbk..kbkbbk....', '..kk..kk.kk..kk..kk..kk..', '.k..kk..k..kk..kk..kk..k.'],
  ruoko: ['.k...k.', '.k.k.k.', '.m.k.k.', '.k.m.k.', '..kkk..', '.mmmmm.'],
  koivu: ['..ggg..', '.gglgg.', 'ggglggg', '.ggggg.', '..gwg..', '...w...', '...k...', '..kkk..'],
  heina: ['k.m.k', '.kmk.', '..k..'],
  riimu: ['..kkk..', '.kllmk.', 'kllrlmk', 'klrrlmk', 'kllrlmk', 'klrlrmk', 'kllrlmk', 'kllllmk', 'kkkkkkk'],
};
const GLYPH_COL = { k: '#3b2a18', m: '#7a5f3c', g: '#56683a', b: '#4f6b78', r: '#9a3a22', w: '#eadfc4', l: '#b59a6c', x: '#000' };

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
    this.img = document.createElement('canvas'); this.img.width = this.img.height = N;
    this.ctx = this.img.getContext('2d');
    this.data = this.ctx.createImageData(N, N);
    this.dirty = false;
    this.markers = [];
    this.open = false;
    this.view = { x: 0, z: 0, zoom: 0.5 };   // keskipiste maailmassa, CSS-pikseliä / m
    this.revealT = 0;
    this.queue = [];                          // ladatut mutta vielä piirtämättömät solut
    this.glyphs = Object.fromEntries(Object.entries(GLYPHS).map(([k, r]) => [k, sprite(r, (ch) => GLYPH_COL[ch])]));
    this.deco = new Map();
    this.build();
  }

  // ---------- tallennus: sumu RLE:nä omaan avaimeensa (maailman siemenen mukaan), merkit pelitallennukseen ----------
  key() { return 'saraja-kartta2-' + this.g.world.seed; }
  load(markers) {
    this.markers = Array.isArray(markers) ? markers.filter((m) => m && isFinite(m.x)).map((m) => ({ ...m, type: OLD_TYPES[m.type] || (MARKS[m.type] ? m.type : 'risti') })) : [];
    this.fog.fill(0); this.data.data.fill(0); this.queue = []; this.deco.clear();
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
    this.dirty = true;
  }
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
      while (this.queue.length && performance.now() - t0 < 3) for (let i = 0; i < 200 && this.queue.length; i++) this.paintCell(this.queue.pop());
      this.dirty = true;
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
      this.fog[k] = al; if (first) this.paintCell(k); this.data.data[k * 4 + 3] = al; any = true;
    }
    if (any) { this.dirty = true; this.saveT = (this.saveT || 0) + 1; if (this.saveT > 30) { this.saveT = 0; this.saveFog(); } }
  }

  paintCell(k) {
    const T = this.g.world.terrain, ix = k % N, iz = (k / N) | 0;
    const x = (ix + 0.5) * CELL - WORLD_RADIUS, z = (iz + 0.5) * CELL - WORLD_RADIUS;
    const h = T.height(x, z), hE = T.height(x + CELL, z), hS = T.height(x, z + CELL);
    const bay = (BAYER[(iz & 3) * 4 + (ix & 3)] + 0.5) / 16, rnd = hash2(ix, iz);
    let pal, tone;
    const d = this.data.data, o = k * 4;
    if (h < 0) {
      // vesi: syvyysvyöhykkeet rasteroituina, aallonharjoja
      const dep = -h;
      pal = dep > 6 ? PAL.deep : dep > 2.5 ? PAL.mid : PAL.shallow;
      tone = 1;
      const edge = dep > 6 ? (dep - 6) / 4 : dep > 2.5 ? (dep - 2.5) / 3.5 : dep / 2.5;
      if (edge < 0.3 && bay > edge / 0.3) tone = 2;   // vyöhykkeen reuna vaalenee rasterina
      if (dep > 2 && ((ix + iz * 3) % 11 === 0) && ((iz >> 1) % 3 === 0) && rnd < 0.6) tone = 2;   // aallonharja
    } else {
      const b = T.biome(x, z, h);
      pal = b === BIOME.RANTA ? PAL.sand : b === BIOME.NIITTY ? PAL.niitty : b === BIOME.HAVU ? PAL.havu : b === BIOME.AARNI ? PAL.aarni
        : b === BIOME.SUO ? PAL.suo : b === BIOME.TUNTURI ? (h > 46 ? PAL.snow : PAL.tunturi) : b === BIOME.LEHTO ? PAL.lehto : PAL.niitty;
      // rinnevarjostus luoteesta, kvantisoituna kolmeen sävyyn Bayer-rasterilla
      const sh = Math.max(-1, Math.min(1, ((h - hE) + (h - hS)) * 0.35)) * 0.5 + 0.5;   // 0 = varjo, 1 = valo
      tone = sh * 2 + (bay - 0.5) * 0.9;
      tone = tone < 0.6 ? 0 : tone < 1.45 ? 1 : 2;
      // puut pilkkuina metsissä, mättäät suolla
      if ((b === BIOME.HAVU && rnd < 0.28) || (b === BIOME.AARNI && rnd < 0.45)) tone = 0;
      else if (b === BIOME.LEHTO && rnd < 0.2) tone = ((ix + iz) & 1) ? 0 : 2;
      else if (b === BIOME.SUO && rnd < 0.12) tone = 2;
      else if (b === BIOME.NIITTY && rnd < 0.05) tone = 0;
    }
    const c = pal[tone];
    // musteviivat: rantaviiva ja korkeuskäyrät 8 m välein
    const shore = (h < 0) !== (hE < 0) || (h < 0) !== (hS < 0);
    const contour = h > 0 && (Math.floor(h / 8) !== Math.floor(hE / 8) || Math.floor(h / 8) !== Math.floor(hS / 8));
    const ink = shore ? 0.75 : contour ? 0.22 : 0;
    for (let q = 0; q < 3; q++) d[o + q] = c[q] * (1 - ink) + PAL.ink[q] * ink;
    d[o + 3] = this.fog[k] || 255;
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

  // pergamentti: vaalea, kuituinen ja tahrainen (pikselitasolla, ei sumeutta)
  makePaper() {
    const S = 192, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const fib = Math.sin(x * 0.21 + Math.sin(y * 0.09) * 3) * 0.018 + Math.sin(y * 0.33 + x * 0.02) * 0.012;
      const stain = Math.max(0, Math.sin(x * 0.045 + 1.3) * Math.sin(y * 0.038 + 0.4)) * 0.07;
      const n = 0.95 + hash2(x, y) * 0.05 + fib - stain - (hash2(x + 7, y * 3) < 0.012 ? 0.08 : 0);
      const o = (y * S + x) * 4;
      d[o] = 228 * n; d[o + 1] = 208 * n; d[o + 2] = 164 * n; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const big = document.createElement('canvas'); big.width = big.height = S * 2;
    const bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, S * 2, S * 2);
    return this.c2.createPattern(big, 'repeat');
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
  // Koristeruudukon taso: ruutu (m) valitaan niin, että koristeiden väli ruudulla on noin 70-140 px.
  decoAt(S, i, j) {
    const id = S + '|' + i + '|' + j;
    let d = this.deco.get(id);
    if (d !== undefined) return d;
    const T = this.g.world.terrain, r = hash2(i * 7 + S, j * 13 - S);
    const x = (i + 0.2 + hash2(i, j + S) * 0.6) * S, z = (j + 0.2 + hash2(i + S, j) * 0.6) * S;
    d = null;
    if (Math.hypot(x, z) < WORLD_RADIUS - 40 && r > 0.18) {
      const h = T.height(x, z), b = h < 0 ? -1 : T.biome(x, z, h);
      let kind = null, n = 1;
      if (h < -5) kind = r > 0.9 ? 'tursas' : 'aalto';
      else if (h < 0) kind = 'aalto';
      else if (b === BIOME.TUNTURI) kind = 'vuori';
      else if (b === BIOME.HAVU) { kind = 'kuusi'; n = 2 + (r > 0.6 ? 1 : 0); }
      else if (b === BIOME.AARNI) { kind = 'kuusi'; n = 3 + (r > 0.5 ? 1 : 0); }
      else if (b === BIOME.LEHTO) { kind = 'koivu'; n = 2; }
      else if (b === BIOME.SUO) { kind = 'ruoko'; n = 2; }
      else if (b === BIOME.NIITTY) { kind = 'heina'; n = 3; }
      if (kind) d = { x, z, kind, n, seed: r, snow: kind === 'vuori' && h > 40 };
    }
    this.deco.set(id, d);
    if (this.deco.size > 6000) this.deco.clear();
    return d;
  }
  drawDeco(g, W, H) {
    const z = this.view.zoom, P = this.P;
    let S = 100; while (S * z < 90) S *= 2;
    const w0 = this.toWorld(-60, -60), w1 = this.toWorld(W + 60, H + 60);
    g.imageSmoothingEnabled = false;
    const put = (kind, sx, sy, alpha = 0.82, sc = P) => {
      const s = this.glyphs[kind];
      g.globalAlpha = alpha; g.drawImage(s, Math.round(sx - s.width * sc / 2), Math.round(sy - s.height * sc), s.width * sc, s.height * sc);
    };
    for (let j = Math.floor(w0.z / S); j <= Math.floor(w1.z / S); j++) for (let i = Math.floor(w0.x / S); i <= Math.floor(w1.x / S); i++) {
      const d = this.decoAt(S, i, j);
      if (!d || this.isKnown(d.x, d.z) || this.isKnown(d.x + 30, d.z) || this.isKnown(d.x - 30, d.z)) continue;
      const p = this.toScreen(d.x, d.z);
      if (d.kind === 'tursas') { put('tursas', p.x, p.y, 0.85); continue; }
      if (d.kind === 'vuori') { put('vuori', p.x, p.y); if (d.seed > 0.55) put('vuori', p.x + 9 * P, p.y + 3 * P, 0.7); continue; }
      for (let k = 0; k < d.n; k++) {
        const ox = (hash2(i * 3 + k, j) - 0.5) * 18 * P, oy = (hash2(i, j * 5 + k) - 0.5) * 8 * P;
        put(d.kind, p.x + ox, p.y + oy, 0.78);
      }
    }
    // seitojen riimukivet: vihje noin 60 m tarkkuudella, kunnes seita on löydetty
    for (const s of this.g.world.seitas || []) {
      if (this.isKnown(s.x, s.z)) continue;
      const ox = (hash2(s.x | 0, 1) - 0.5) * 120, oz = (hash2(s.z | 0, 2) - 0.5) * 120, p = this.toScreen(s.x + ox, s.z + oz);
      if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) continue;
      put('riimu', p.x, p.y, 0.9, P + 1);
    }
    g.globalAlpha = 1;
  }

  // ---------- kehys, kompassi ja otsikko (pikselitaiteena, piirretään pienenä ja suurennetaan) ----------
  makeFrame(W, H) {
    const P = this.P, w = Math.ceil(W / P), h = Math.ceil(H / P), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const B = 5;   // kehyksen leveys taidepikseleinä
    const wood = ['#2a1a0e', '#4a2f18', '#6b4524', '#8a5c30'];
    for (let i = 0; i < B; i++) {
      g.fillStyle = wood[i === 0 || i === B - 1 ? 0 : i === 2 ? 3 : 2];
      g.fillRect(i, i, w - 2 * i, 1); g.fillRect(i, h - 1 - i, w - 2 * i, 1); g.fillRect(i, i, 1, h - 2 * i); g.fillRect(w - 1 - i, i, 1, h - 2 * i);
    }
    // puun syyt
    g.fillStyle = wood[1];
    for (let x = B; x < w - B; x += 7) { if (hash2(x, 1) < 0.5) { g.fillRect(x, 2, 3, 1); g.fillRect(x + 2, h - 3, 3, 1); } }
    for (let y = B; y < h - B; y += 7) { if (hash2(1, y) < 0.5) { g.fillRect(2, y, 1, 3); g.fillRect(w - 3, y + 2, 1, 3); } }
    // kulmissa pronssinastat
    for (const [x, y] of [[0, 0], [w - 9, 0], [0, h - 9], [w - 9, h - 9]]) {
      g.fillStyle = '#2a1a0e'; g.fillRect(x, y, 9, 9);
      g.fillStyle = '#8a6a2a'; g.fillRect(x + 1, y + 1, 7, 7);
      g.fillStyle = '#c8a050'; g.fillRect(x + 2, y + 2, 5, 5);
      g.fillStyle = '#f0d690'; g.fillRect(x + 3, y + 3, 2, 2);
      g.fillStyle = '#6a4a1a'; g.fillRect(x + 5, y + 5, 2, 2);
    }
    // sisäreunan tumma viiva (paperin reuna)
    g.fillStyle = 'rgba(40,24,10,.45)'; g.fillRect(B, B, w - 2 * B, 1); g.fillRect(B, B, 1, h - 2 * B);
    // otsikkonauha
    const tw = 74, tx = Math.round(w / 2 - tw / 2), ty = B + 2;
    const rib = (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
    rib(tx - 8, ty + 3, 10, 9, '#5e2416'); rib(tx + tw - 2, ty + 3, 10, 9, '#5e2416');
    g.fillStyle = 'rgba(0,0,0,0)';
    for (let k = 0; k < 4; k++) { g.clearRect(tx - 8, ty + 5 + k, 4 - k, 1); g.clearRect(tx + tw + 8 - 4 + k, ty + 5 + k, 4 - k, 1); }
    rib(tx - 1, ty - 1, tw + 2, 13, '#2a1008'); rib(tx, ty, tw, 11, '#8a3220'); rib(tx, ty, tw, 1, '#b8523a'); rib(tx, ty + 10, tw, 1, '#5e2416');
    rib(tx + 2, ty + 2, tw - 4, 1, '#c8a050'); rib(tx + 2, ty + 8, tw - 4, 1, '#c8a050');
    this.titleBox = { x: (tx + tw / 2) * P, y: (ty + 5.6) * P };
    // kompassiruusu (vasen alakulma)
    const cx = B + 22, cy = h - B - 26, R = 17;
    const star = (r1, r2, n, rot, col) => {
      g.beginPath();
      for (let k = 0; k < n * 2; k++) { const a = rot + k * Math.PI / n, rr = k % 2 ? r2 : r1; g[k ? 'lineTo' : 'moveTo'](cx + Math.sin(a) * rr, cy - Math.cos(a) * rr); }
      g.closePath(); g.fillStyle = col; g.fill();
    };
    g.beginPath(); g.arc(cx, cy, R - 4, 0, Math.PI * 2); g.lineWidth = 1; g.strokeStyle = '#5a4026'; g.stroke();
    star(R - 6, 3, 4, Math.PI / 4, '#9a7a4a');
    star(R, 3.5, 4, 0, '#3b2a18');
    g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx + 3.5, cy - 3.5); g.lineTo(cx, cy); g.closePath(); g.fillStyle = '#9a3a22'; g.fill();
    g.fillStyle = '#e8dcc0'; g.fillRect(cx - 1, cy - 1, 2, 2);
    this.compass = { x: cx * P, y: (cy - R - 5) * P };
    // pikselöinti: alfa kynnystetään, ettei reunoihin jää puolipikseleitä
    const im = g.getImageData(0, 0, w, h), d = im.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 90 ? Math.max(d[i], 115) : 0;
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------- piirto ----------
  draw() {
    if (!this.open) return;
    if (this.dirty) { this.ctx.putImageData(this.data, 0, 0); this.dirty = false; }
    const g = this.c2, dpr = this.dpr, W = innerWidth, H = innerHeight, z = this.view.zoom, P = this.P;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    // pergamentti ja koristeet tuntemattomalle alueelle
    const pw = this.toScreen(0, 0);
    g.save(); g.translate(Math.round(pw.x % 384), Math.round(pw.y % 384)); g.fillStyle = this.paper; g.fillRect(-384, -384, W + 768, H + 768); g.restore();
    this.drawDeco(g, W, H);
    // paljastettu maasto: lähellä pikselit näkyvät terävinä
    const tl = this.toScreen(-WORLD_RADIUS, -WORLD_RADIUS), size = N * CELL * z;
    g.imageSmoothingEnabled = z * CELL < 1.2;
    g.drawImage(this.img, tl.x, tl.y, size, size);
    g.imageSmoothingEnabled = false;
    // maailman reuna (meren raja)
    const wr = WORLD_RADIUS * z, c0 = this.toScreen(0, 0);
    g.beginPath(); g.arc(c0.x, c0.y, wr, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = 'rgba(59,42,24,.5)'; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]);
    // ruudukko (100 m, 500 m tai 1 km)
    const step = z > 0.6 ? 100 : z > 0.12 ? 500 : 1000;
    g.strokeStyle = 'rgba(60, 46, 30, 0.13)'; g.lineWidth = 1; g.beginPath();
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
      const p = this.toScreen(s.x, s.z), gl = this.glyphs.riimu;
      g.drawImage(gl, Math.round(p.x - gl.width * P / 2), Math.round(p.y - gl.height * P / 2), gl.width * P, gl.height * P);
      this.label(g, s.god.name, p.x, p.y + gl.height * P / 2 + 12, '#3b2a18');
    }
    // omat merkit
    const hov = this.mouse ? this.hitMarker(this.mouse.x, this.mouse.y) : null;
    for (const m of this.markers) {
      const p = this.toScreen(m.x, m.z);
      if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) continue;
      drawMark(g, m.type, m.color, p.x, p.y, P + (m === hov ? 1 : 0));
      if (m.name) this.label(g, m.name, p.x, p.y + 6.5 * P + 10, '#2a1e12');
    }
    // pelaaja: pikselinuoli katseen suuntaan
    const pl = this.g.player, pp = this.toScreen(pl.pos.x, pl.pos.z);
    if (!this.arrow) this.arrow = sprite(['....k....', '...kxk...', '...kxk...', '..kxxxk..', '..kxwxk..', '.kxxwxxk.', '.kxxxxxk.', 'kxxkkkxxk', 'kkk...kkk'], (ch) => (ch === 'k' ? '#1c0e06' : ch === 'w' ? '#f0a070' : '#c0321e'));
    g.save(); g.translate(Math.round(pp.x), Math.round(pp.y)); g.rotate(-pl.facing + Math.PI);
    const A = this.arrow, as = P + 1;
    g.drawImage(A, -A.width * as / 2, -A.height * as / 2, A.width * as, A.height * as); g.restore();
    // reunojen tummuma, kehys, otsikko, kompassi
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(60, 36, 14, 0)'); vg.addColorStop(1, 'rgba(60, 36, 14, 0.45)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (!this.frame) this.frame = this.makeFrame(W, H);
    g.drawImage(this.frame, 0, 0, this.frame.width * P, this.frame.height * P);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${Math.round(P * 6.4)}px 'Cinzel', Georgia, serif`;
    g.fillStyle = '#2a1008'; g.fillText('SARAJAN KARTTA', this.titleBox.x, this.titleBox.y + 1);
    g.fillStyle = '#f2dca8'; g.fillText('SARAJAN KARTTA', this.titleBox.x, this.titleBox.y);
    g.font = `700 ${Math.round(P * 5)}px 'Cinzel', Georgia, serif`; g.fillStyle = '#3b2a18'; g.fillText('P', this.compass.x, this.compass.y);
    // mittakaava pikselitankona
    const sl = Math.round(step * z), sx = 8 * P + 48 * P, sy = H - 12 * P;
    for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#e8dcc0' : '#3b2a18'; g.fillRect(Math.round(sx + k * sl / 4), sy, Math.round(sl / 4), P * 1.5); }
    g.strokeStyle = '#3b2a18'; g.lineWidth = 1; g.strokeRect(sx + 0.5, sy + 0.5, sl, P * 1.5);
    g.font = `600 ${Math.round(P * 4.4)}px 'Cinzel', Georgia, serif`; g.textAlign = 'left'; g.fillStyle = '#3b2a18';
    g.fillText(step >= 1000 ? `${step / 1000} km` : `${step} m`, sx, sy - P * 3);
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
