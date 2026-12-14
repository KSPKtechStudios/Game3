// Kartta (M): vanhaa paperia, jonka hämärä peittää. Kartta piirtyy sitä mukaa kuin pelaaja kulkee (näkösäde noin 60 m):
// maasto vesiväreinä (biomit, vesi, rinnevarjostus) ja rantaviivat musteella. Zoomaus (rulla, nipistys, painikkeet),
// panorointi vetämällä. Omat karttamerkit: oikea napsautus / kaksoisnapsautus / pitkä painallus -> merkki, jolle
// valitaan muoto, väri ja nimi; merkkiä napsauttamalla sitä voi muokata tai sen voi poistaa.
import { BIOME, WORLD_RADIUS } from './terrain.js';

const CELL = 12;                                   // m / kartan solu
const N = Math.ceil(WORLD_RADIUS * 2 / CELL);      // 1000 x 1000 solua
const REVEAL = 62;                                 // näkösäde (m)
export const MARK_TYPES = ['risti', 'ympyra', 'kolmio', 'talo', 'tahti'];
export const MARK_COLORS = ['#a83a24', '#c08a2a', '#2f5f8a', '#3f6e34', '#2a221a'];
const MARK_NAMES = { risti: 'Risti', ympyra: 'Ympyrä', kolmio: 'Kolmio', talo: 'Talo', tahti: 'Tähti' };

const PAL = {
  deep: [96, 124, 132], water: [132, 158, 154], sand: [214, 196, 150], niitty: [190, 186, 118], havu: [132, 146, 94],
  aarni: [104, 120, 76], suo: [164, 152, 96], tunturi: [178, 166, 142], snow: [234, 228, 212], lehto: [164, 180, 108], ink: [62, 50, 36],
};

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
    this.build();
  }

  // ---------- tallennus: sumu RLE:nä omaan avaimeensa (maailman siemenen mukaan), merkit pelitallennukseen ----------
  key() { return 'saraja-kartta-' + this.g.world.seed; }
  load(markers) {
    this.markers = Array.isArray(markers) ? markers.filter((m) => m && isFinite(m.x)) : [];
    this.fog.fill(0); this.data.data.fill(0);
    try {
      const s = localStorage.getItem(this.key());
      if (s) {
        const b = atob(s); let i = 0, o = 0;
        while (i + 2 < b.length && o < this.fog.length) {
          const v = b.charCodeAt(i), n = b.charCodeAt(i + 1) | (b.charCodeAt(i + 2) << 8); i += 3;
          this.fog.fill(v, o, Math.min(this.fog.length, o + n));
          if (v) for (let k = 0; k < n && o + k < this.fog.length; k++) this.paintCell(o + k);
          o += n;
        }
      }
    } catch { /* vanha tai rikkinäinen kartta */ }
    this.dirty = true;
  }
  saveFog() {
    const f = this.fog; let s = '', i = 0;
    while (i < f.length) {
      const v = f[i]; let n = 1;
      while (i + n < f.length && f[i + n] === v && n < 65535) n++;
      s += String.fromCharCode(v, n & 255, n >> 8); i += n;
    }
    try { localStorage.setItem(this.key(), btoa(s)); } catch { /* tila täynnä */ }
  }

  // ---------- paljastaminen ja solujen värit ----------
  update(dt, pos) {
    this.revealT -= dt;
    if (this.revealT > 0) return;
    this.revealT = 0.3;
    const cx = Math.floor((pos.x + WORLD_RADIUS) / CELL), cz = Math.floor((pos.z + WORLD_RADIUS) / CELL), r = Math.ceil(REVEAL / CELL);
    let any = false;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const x = cx + i, z = cz + j;
      const dd = Math.sqrt(i * i + j * j);
      if (x < 0 || z < 0 || x >= N || z >= N || dd > r) continue;
      const k = z * N + x, al = Math.round(Math.max(0.3, Math.min(1, (r - dd) / 1.6)) * 255);   // reuna häipyy hämärään
      if (this.fog[k] >= al) continue;
      const first = !this.fog[k];
      this.fog[k] = al; if (first) this.paintCell(k); this.data.data[k * 4 + 3] = al; any = true;
    }
    if (any) { this.dirty = true; this.saveT = (this.saveT || 0) + 1; if (this.saveT > 30) { this.saveT = 0; this.saveFog(); } }
  }

  paintCell(k) {
    const T = this.g.world.terrain, x = (k % N + 0.5) * CELL - WORLD_RADIUS, z = ((k / N) | 0) + 0.5;
    const wz = z * CELL - WORLD_RADIUS;
    const h = T.height(x, wz), hE = T.height(x + CELL, wz), hS = T.height(x, wz + CELL);
    let c;
    if (h < 0) c = h < -2.5 ? PAL.deep : PAL.water;
    else {
      const b = T.biome(x, wz, h);
      c = b === BIOME.RANTA ? PAL.sand : b === BIOME.NIITTY ? PAL.niitty : b === BIOME.HAVU ? PAL.havu : b === BIOME.AARNI ? PAL.aarni
        : b === BIOME.SUO ? PAL.suo : b === BIOME.TUNTURI ? (h > 46 ? PAL.snow : PAL.tunturi) : b === BIOME.LEHTO ? PAL.lehto : PAL.niitty;
    }
    // rantaviiva musteella, rinnevarjostus luoteesta
    const shore = (h < 0) !== (hE < 0) || (h < 0) !== (hS < 0);
    const shade = h < 0 ? 1 : Math.max(0.72, Math.min(1.18, 1 + ((h - hE) + (h - hS)) * 0.06));
    const n = 0.94 + ((Math.sin(x * 0.131 + wz * 0.017) * 43758.5453) % 1 + 1) % 1 * 0.1;   // paperin syy
    const d = this.data.data, o = k * 4;
    const ink = shore ? 0.5 : 0;   // rantaviiva: ohut musteen tummennus (ei mustia lohkoja)
    for (let q = 0; q < 3; q++) d[o + q] = c[q] * shade * n * (1 - ink) + PAL.ink[q] * ink;
    d[o + 3] = this.fog[k] || 255;
  }

  // ---------- käyttöliittymä ----------
  build() {
    const root = this.root = document.createElement('div');
    root.id = 'map'; root.className = 'hidden';
    root.innerHTML = `<canvas class="mc"></canvas><div class="mtitle">Sarajan kartta</div>
      <div class="mbtns"><button data-a="in" title="Lähemmäs">+</button><button data-a="out" title="Kauemmas">−</button><button data-a="me" title="Keskitä itseesi">◎</button><button data-a="close" title="Sulje (M)">✕</button></div>
      <div class="mhint">Vedä: siirrä · rulla: zoomaa · oikea napsautus tai kaksoisnapsautus: uusi merkki · napsauta merkkiä: muokkaa</div>
      <div class="mpop hidden"><input class="mname" maxlength="24" placeholder="Merkin nimi">
        <div class="mtypes">${MARK_TYPES.map((t) => `<button data-t="${t}" title="${MARK_NAMES[t]}"><canvas width="22" height="22"></canvas></button>`).join('')}</div>
        <div class="mcols">${MARK_COLORS.map((c) => `<button data-c="${c}" style="background:${c}"></button>`).join('')}</div>
        <div class="macts"><button data-x="save">Tallenna</button><button data-x="del">Poista</button><button data-x="cancel">Peru</button></div></div>`;
    document.body.appendChild(root);
    this.cv = root.querySelector('.mc'); this.c2 = this.cv.getContext('2d');
    this.pop = root.querySelector('.mpop');
    this.paper = this.makePaper();
    root.querySelectorAll('.mbtns button').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.a;
      if (a === 'in') this.zoomAt(innerWidth / 2, innerHeight / 2, 1.5);
      if (a === 'out') this.zoomAt(innerWidth / 2, innerHeight / 2, 1 / 1.5);
      if (a === 'me') { const p = this.g.player.pos; this.view.x = p.x; this.view.z = p.z; }
      if (a === 'close') this.g.toggleMap(false);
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
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        this.view.zoom = Math.min(4, Math.max(0.04, pinch.z * d / Math.max(10, pinch.d)));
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
    this.cv.addEventListener('dblclick', (e) => { if (!this.hitMarker(e.clientX, e.clientY)) this.markerAt(e.clientX, e.clientY); });
    this.cv.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.18 : 1 / 1.18); }, { passive: false });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    // merkin muokkaus
    this.pop.querySelectorAll('.mtypes button').forEach((b) => b.addEventListener('click', () => { this.cur.type = b.dataset.t; this.syncPop(); }));
    this.pop.querySelectorAll('.mcols button').forEach((b) => b.addEventListener('click', () => { this.cur.color = b.dataset.c; this.syncPop(); }));
    this.pop.querySelector('.mname').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') this.popAct('save'); if (e.key === 'Escape') this.popAct('cancel'); });
    this.pop.querySelectorAll('.macts button').forEach((b) => b.addEventListener('click', () => this.popAct(b.dataset.x)));
  }

  makePaper() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), im = g.createImageData(256, 256), d = im.data;
    let s = 12345; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const n = 0.9 + rnd() * 0.1 + Math.sin(x * 0.07 + Math.sin(y * 0.05) * 2) * 0.02 + Math.sin(y * 0.11 + x * 0.013) * 0.015;
      const o = (y * 256 + x) * 4;
      d[o] = 216 * n; d[o + 1] = 198 * n; d[o + 2] = 160 * n; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return this.c2.createPattern(c, 'repeat');
  }

  show(v) {
    this.open = v;
    this.root.classList.toggle('hidden', !v);
    this.pop.classList.add('hidden');
    if (v) { const p = this.g.player.pos; this.view.x = p.x; this.view.z = p.z; this.resize(); this.draw(); }
    else this.saveFog();
  }
  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.dpr = dpr;
    this.cv.width = innerWidth * dpr; this.cv.height = innerHeight * dpr;
    Object.assign(this.cv.style, { width: innerWidth + 'px', height: innerHeight + 'px' });
  }
  zoomAt(sx, sy, f) {
    const w = this.toWorld(sx, sy);
    this.view.zoom = Math.min(4, Math.max(0.04, this.view.zoom * f));
    const w2 = this.toWorld(sx, sy);
    this.view.x += w.x - w2.x; this.view.z += w.z - w2.z;
  }
  toWorld(sx, sy) { return { x: this.view.x + (sx - innerWidth / 2) / this.view.zoom, z: this.view.z + (sy - innerHeight / 2) / this.view.zoom }; }
  toScreen(x, z) { return { x: innerWidth / 2 + (x - this.view.x) * this.view.zoom, y: innerHeight / 2 + (z - this.view.z) * this.view.zoom }; }
  hitMarker(sx, sy) {
    let best = null, bd = 16;
    for (const m of this.markers) { const p = this.toScreen(m.x, m.z), d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; best = m; } }
    return best;
  }
  markerAt(sx, sy) {
    const w = this.toWorld(sx, sy);
    this.edit({ x: w.x, z: w.z, type: 'risti', color: MARK_COLORS[0], name: '', isNew: true });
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
      const cv = b.querySelector('canvas'), g = cv.getContext('2d'); g.clearRect(0, 0, 22, 22);
      drawMark(g, b.dataset.t, this.cur.color, 11, 11, 8);
    });
    this.pop.querySelectorAll('.mcols button').forEach((b) => b.classList.toggle('on', b.dataset.c === this.cur.color));
  }
  popAct(a) {
    const name = this.pop.querySelector('.mname').value.trim();
    if (a === 'save') {
      const m = { x: this.cur.x, z: this.cur.z, type: this.cur.type, color: this.cur.color, name };
      if (this.curRef) Object.assign(this.curRef, m); else this.markers.push(m);
      this.g.sfx.uiSound('klikkaus', 0.24);
    } else if (a === 'del' && this.curRef) this.markers = this.markers.filter((x) => x !== this.curRef);
    this.pop.classList.add('hidden');
    this.g.save();
  }

  // ---------- piirto ----------
  draw() {
    if (!this.open) return;
    if (this.dirty) { this.ctx.putImageData(this.data, 0, 0); this.dirty = false; }
    const g = this.c2, dpr = this.dpr, W = innerWidth, H = innerHeight, z = this.view.zoom;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // paperi ja hämärä (tuntematon alue tummempaa, savuista paperia)
    g.fillStyle = this.paper; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(52, 38, 24, 0.62)'; g.fillRect(0, 0, W, H);
    // paljastettu maasto
    const tl = this.toScreen(-WORLD_RADIUS, -WORLD_RADIUS), size = N * CELL * z;
    g.imageSmoothingEnabled = z * CELL < 3;
    g.drawImage(this.img, tl.x, tl.y, size, size);
    g.imageSmoothingEnabled = true;
    // ruudukko (100 m tai 1 km)
    const step = z > 0.6 ? 100 : z > 0.12 ? 500 : 1000;
    g.strokeStyle = 'rgba(60, 46, 30, 0.16)'; g.lineWidth = 1; g.beginPath();
    const w0 = this.toWorld(0, 0), w1 = this.toWorld(W, H);
    for (let x = Math.ceil(w0.x / step) * step; x < w1.x; x += step) { const s = this.toScreen(x, 0).x; g.moveTo(s, 0); g.lineTo(s, H); }
    for (let q = Math.ceil(w0.z / step) * step; q < w1.z; q += step) { const s = this.toScreen(0, q).y; g.moveTo(0, s); g.lineTo(W, s); }
    g.stroke();
    // nuotiot
    for (const f of this.g.campfires.list) {
      if (!this.isKnown(f.x, f.z)) continue;
      const p = this.toScreen(f.x, f.z); drawFire(g, p.x, p.y);
    }
    // omat merkit
    g.font = "600 12px 'Cinzel', Georgia, serif"; g.textAlign = 'center';
    for (const m of this.markers) {
      const p = this.toScreen(m.x, m.z);
      if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) continue;
      drawMark(g, m.type, m.color, p.x, p.y, 8);
      if (m.name) { g.lineWidth = 3; g.strokeStyle = 'rgba(230, 214, 176, .85)'; g.strokeText(m.name, p.x, p.y + 22); g.fillStyle = '#2a1e12'; g.fillText(m.name, p.x, p.y + 22); }
    }
    // pelaaja: nuoli katseen suuntaan
    const pl = this.g.player, pp = this.toScreen(pl.pos.x, pl.pos.z), a = pl.facing;
    g.save(); g.translate(pp.x, pp.y); g.rotate(-a + Math.PI);
    g.beginPath(); g.moveTo(0, -11); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath();
    g.fillStyle = '#b8321e'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#2a1a0e'; g.stroke(); g.restore();
    // reunojen poltettu tummuma ja mittakaava
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.38, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(40, 26, 12, 0)'); vg.addColorStop(1, 'rgba(40, 26, 12, 0.55)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    const sl = step * z;
    g.fillStyle = '#2a1e12'; g.fillRect(24, H - 34, sl, 3);
    g.font = "600 11px 'Cinzel', Georgia, serif"; g.textAlign = 'left'; g.fillText(step >= 1000 ? `${step / 1000} km` : `${step} m`, 24, H - 40);
  }
  isKnown(x, z) {
    const cx = Math.floor((x + WORLD_RADIUS) / CELL), cz = Math.floor((z + WORLD_RADIUS) / CELL);
    return cx >= 0 && cz >= 0 && cx < N && cz < N && this.fog[cz * N + cx] > 0;
  }
}

function drawFire(g, x, y) {
  g.beginPath(); g.moveTo(x, y - 9); g.quadraticCurveTo(x + 7, y - 1, x, y + 5); g.quadraticCurveTo(x - 7, y - 1, x, y - 9);
  g.fillStyle = '#d8742a'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#3a1c0c'; g.stroke();
}

// merkit musteella: tumma ääriviiva, värillinen täyttö
export function drawMark(g, type, color, x, y, r) {
  g.save(); g.translate(x, y); g.beginPath();
  if (type === 'risti') { const w = r * 0.38; g.moveTo(-r, -r + w); g.lineTo(-r + w, -r); g.lineTo(0, -w); g.lineTo(r - w, -r); g.lineTo(r, -r + w); g.lineTo(w, 0); g.lineTo(r, r - w); g.lineTo(r - w, r); g.lineTo(0, w); g.lineTo(-r + w, r); g.lineTo(-r, r - w); g.lineTo(-w, 0); g.closePath(); }
  else if (type === 'ympyra') g.arc(0, 0, r * 0.85, 0, Math.PI * 2);
  else if (type === 'kolmio') { g.moveTo(0, -r); g.lineTo(r, r * 0.8); g.lineTo(-r, r * 0.8); g.closePath(); }
  else if (type === 'talo') { g.moveTo(0, -r); g.lineTo(r, -r * 0.1); g.lineTo(r * 0.75, -r * 0.1); g.lineTo(r * 0.75, r); g.lineTo(-r * 0.75, r); g.lineTo(-r * 0.75, -r * 0.1); g.lineTo(-r, -r * 0.1); g.closePath(); }
  else { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); }
  g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = '#1c140c'; g.stroke();
  g.restore();
}
