// Päävalikko: GTA:n latausruutujen tapaan hitaasti elävät taustakuvat (Ken Burns -zoomi ja panorointi,
// ristihäivytys minuutin parin välein) ja vasemmassa reunassa terävä pikselitaidevalikko. Teksti piirretään
// omalla 5 x 7 -bittikarttafontilla ja skaalataan kokonaisluvulla laitepikseleihin, joten jokainen pikseli on terävä.
import korvenNuotio from '../assets/menu/korven_nuotio.webp';
import sammonRyosto from '../assets/menu/sammon_ryosto.webp';

// ---------- Tarkka pikseliteksti ----------
// Teksti piirretään pienellä resoluutiolla serif-kirjaimistolla, kynnystetään koviksi pikseleiksi ja sävytetään
// käsin kuin pikselitaide: metallinen väriliuku heijastusraidalla, viisteet (yläreuna valossa, alareuna varjossa),
// hienovarainen taottu tekstuuri, 1 px ääriviiva ja pudotusvarjo. Lopuksi kokonaislukuskaalaus laitepikseleihin
// (~2 CSS-pikseliä / pikseli), joten tulos on terävää ja yksityiskohtaista, ei karkeaa 90-luvun fonttia.
const FONT = '"Cinzel", "Trajan Pro", "Palatino Linotype", "Book Antiqua", Palatino, Georgia, "DejaVu Serif", serif';
const PAL = {
  gold: ['#fff7da', '#ffeaaa', '#fbd884', '#f2c262', '#dea24a', '#b8772e', '#c88c3c', '#dcaa58', '#c88d3e', '#a06630', '#7a4724'],
  bone: ['#fbf4e2', '#f1e6cc', '#e6d7b6', '#dac8a2', '#c8b28a', '#a48c68', '#b49c76', '#c6ae86', '#b09872', '#8e7656', '#6c5840'],
  silver: ['#eef3f6', '#dfe7ee', '#ccd8e2', '#b8c8d6', '#a2b4c4', '#7e90a2', '#8ea2b4', '#a2b4c4', '#8a9cae', '#6e8092', '#56687a'],
};
const hashp = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };

function textMask(text, size, spacing) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  const font = `bold ${size}px ${FONT}`;
  c.font = font;
  const chars = [...text], ws = chars.map((ch) => c.measureText(ch).width), sp = size * spacing;
  const W = Math.ceil(ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1)) + 4, H = Math.ceil(size * 1.3) + 4;
  cv.width = W; cv.height = H;
  c.font = font; c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
  let x = 2;
  chars.forEach((ch, i) => { c.fillText(ch, x, Math.round(size * 1.02) + 2); x += ws[i] + sp; });
  const d = c.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) m[i] = d[i * 4 + 3] >= 120 ? 1 : 0;
  return { m, W, H };
}

// Sävytetään maski pikselitaiteeksi. pal = paletti ylhäältä alas; grain = tekstuurin määrä.
function shade({ m, W, H }, { pal, outline = '#0d0704', shadow = 'rgba(0,0,0,.72)', shadowLen = 2, grain = 0.12, bevel = true }) {
  let top = H, bot = 0, left = W, right = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { top = Math.min(top, y); bot = Math.max(bot, y); left = Math.min(left, x); right = Math.max(right, x); }
  if (bot < top) { top = 0; bot = H - 1; left = 0; right = W - 1; }
  const pad = 1 + shadowLen;
  const cw = right - left + 1 + 2 + pad, ch = bot - top + 1 + 2 + pad;
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const c = cv.getContext('2d');
  const at = (x, y) => { const sx = x - 1 + left, sy = y - 1 + top; return sx >= 0 && sy >= 0 && sx < W && sy < H && m[sy * W + sx]; };
  const px = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
  if (shadow) for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    if (at(x, y)) continue;
    for (let s = 1; s <= shadowLen; s++) if (at(x - (s > 1 ? 1 : 0), y - s) || at(x - s, y - s)) { px(x, y, shadow); break; }
  }
  if (outline) for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    if (at(x, y)) continue;
    if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) px(x, y, outline);
  }
  const N = pal.length, span = Math.max(1, bot - top);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    if (!at(x, y)) continue;
    let i = Math.min(N - 1, Math.floor((y - 1) / (span + 1) * N));
    if (bevel) {
      if (!at(x, y - 1)) i = Math.max(0, i - 3);                 // yläreuna valossa
      else if (!at(x, y - 2)) i = Math.max(0, i - 1);
      if (!at(x, y + 1)) i = Math.min(N - 1, i + 2);             // alareuna varjossa
      if (!at(x - 1, y)) i = Math.max(0, i - 1);                 // vasen reuna kevyesti valossa
      if (!at(x + 1, y)) i = Math.min(N - 1, i + 1);
    }
    if (grain && hashp(x, y) < grain) i = Math.min(N - 1, i + 1);   // taottu pinta
    px(x, y, pal[i]);
  }
  return cv;
}

export function artText(text, size, style) {
  return shade(textMask(text.toUpperCase(), size, style.spacing ?? 0.1), style);
}

// Pikselikoko: kokonaisluku laitepikseleitä, 1-2,2 CSS-pikseliä näytön korkeuden mukaan (puhelimella tarkempi)
function pxDev() { const dpr = window.devicePixelRatio || 1; return Math.max(1, Math.round(dpr * Math.min(2.2, Math.max(1, innerHeight / 360)))); }
function place(cv) {
  const dpr = window.devicePixelRatio || 1, s = pxDev();
  cv.style.width = (cv.width * s / dpr) + 'px';
  cv.style.height = (cv.height * s / dpr) + 'px';
  return cv;
}

const STYLE = {
  title: { pal: PAL.gold, spacing: 0.08, grain: 0.14, shadowLen: 3 },
  sub: { pal: PAL.silver, spacing: 0.16, grain: 0, shadowLen: 1, bevel: false },
  btn: { pal: PAL.bone, spacing: 0.14, grain: 0.06, shadowLen: 2 },
  hot: { pal: PAL.gold, spacing: 0.14, grain: 0.06, shadowLen: 2 },
};
let btnSize = 15;

// Valintanuoli: pieni keihäänkärki samalla sävytyksellä
function arrowCanvas(h) {
  const W = Math.round(h * 0.7), H = h, m = new Uint8Array(W * H), c = (H - 1) / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.abs(y - c) <= (W - 1 - x) * (c / (W - 1)) + 0.2) m[y * W + x] = 1;
  return shade({ m, W, H }, { pal: PAL.gold, shadowLen: 1, grain: 0 });
}
// Koristeviiva: kaksoislinja, jonka keskellä vinoneliö ja päissä pisteet
function ruleCanvas(W) {
  const H = 7, m = new Uint8Array(W * H), c = Math.floor(W / 2);
  for (let x = 0; x < W; x++) { if (x > 2 && x < W - 3) m[3 * W + x] = 1; }
  for (let y = 0; y < H; y++) { const r = 3 - Math.abs(y - 3); for (let x = c - r; x <= c + r; x++) m[y * W + x] = 1; }
  for (const e of [0, W - 1]) { m[2 * W + e] = m[3 * W + e] = m[4 * W + e] = 1; }
  return shade({ m, W, H }, { pal: PAL.gold, shadowLen: 1, grain: 0 });
}

// Painikkeen teksti: tavallinen ja korostettu versio (hover / näppäimistövalinta)
export function setPixelLabel(el, text) {
  el.dataset.label = text;
  el.setAttribute('aria-label', text);
  el.innerHTML = '';
  const ar = place(arrowCanvas(Math.round(btnSize * 0.8))); ar.className = 'arr';
  const n = place(artText(text, btnSize, STYLE.btn)); n.className = 'n';
  const h = place(artText(text, btnSize, STYLE.hot)); h.className = 'h';
  el.append(ar, n, h);
}

const SLIDES = [
  { src: korvenNuotio, pos: '75% 50%' },   // nuotio ja tietäjä oikealla, valikon alla polku
  { src: sammonRyosto, pos: '50% 40%' },
];
// GTA V:n latausruutujen tahti: kuva näkyy noin 10-12 s ja liukuu koko ajan hitaasti, vaihto pehmeällä häivytyksellä
const SHOW = 11;   // s / kuva
const FADE = 1.8;  // ristihäivytys

export class Menu {
  constructor(game) {
    this.g = game;
    this.$ = (id) => document.getElementById(id);
    this.root = this.$('menu');
    this.layers = [...this.root.querySelectorAll('#mbg .slide')];
    this.idx = Math.random() < 0.5 ? 0 : 1;
    this.top = 0; this.n = 0; this.timer = null; this.active = false;
    for (const s of SLIDES) { const im = new Image(); im.src = s.src; }   // esilataus
    this.list = 'mmain';
    this.buttons = { mmain: ['btn-play', 'btn-opts', 'btn-quit'], mplay: ['btn-continue', 'btn-new', 'btn-back'] };
    this.labels = { 'btn-play': 'Pelaa', 'btn-opts': 'Asetukset', 'btn-quit': 'Lopeta', 'btn-continue': 'Jatka', 'btn-new': 'Uusi peli', 'btn-back': 'Takaisin', 'btn-bye': 'Takaisin valikkoon' };
    this.$('btn-play').onclick = () => this.show('mplay');
    this.$('btn-back').onclick = () => this.show('mmain');
    this.$('btn-opts').onclick = () => game.ui.toggleSettings(true);
    this.$('btn-quit').onclick = () => this.quit();
    this.$('btn-bye').onclick = () => { this.$('bye').classList.add('hidden'); };
    for (const list of Object.values(this.buttons)) for (const id of list) {
      const el = this.$(id);
      el.addEventListener('mouseenter', () => this.select(id));
      el.addEventListener('focus', () => this.select(id));
    }
    addEventListener('keydown', (e) => this.key(e));
    addEventListener('resize', () => this.layout());
    this.layout();
  }

  layout() {
    const px = pxDev() / (window.devicePixelRatio || 1);     // yhden pikselin koko CSS-pikseleinä
    // otsikko noin 32 % leveydestä, painikkeiden versaalit noin 3,4 % korkeudesta
    const probe = textMask('SARAJA', 40, STYLE.title.spacing);
    const tSize = Math.max(22, Math.min(72, Math.round(40 * (Math.min(innerWidth, innerHeight * 1.8) * 0.32 / px) / probe.W)));
    btnSize = Math.max(10, Math.min(26, Math.round(innerHeight * 0.034 / px / 0.72)));
    const tcv = place(artText('Saraja', tSize, STYLE.title));
    const t = this.$('mtitle'); t.innerHTML = ''; t.append(tcv);
    const s = this.$('msub'); s.innerHTML = ''; s.append(place(artText('Muinaisten jumalten saari', Math.max(12, Math.round(tSize * 0.3)), STYLE.sub)));
    const r = this.$('mrule'); r.innerHTML = ''; r.append(place(ruleCanvas(tcv.width - 4)));
    const b = this.$('byetitle'); b.innerHTML = ''; b.append(place(artText('Kiitos pelaamisesta', Math.round(tSize * 0.45), STYLE.hot)));
    for (const id in this.labels) { const el = this.$(id); if (el) setPixelLabel(el, el.dataset.label || this.labels[id]); }
    this.root.style.setProperty('--px', px + 'px');
  }


  show(list) {
    this.list = list;
    this.$('mmain').classList.toggle('hidden', list !== 'mmain');
    this.$('mplay').classList.toggle('hidden', list !== 'mplay');
    const first = this.buttons[list].find((id) => this.$(id).style.display !== 'none');
    this.select(first);
  }
  select(id) {
    for (const list of Object.values(this.buttons)) for (const b of list) this.$(b).classList.toggle('sel', b === id);
    this.sel = id;
  }
  key(e) {
    if (!this.active || !this.$('settings').classList.contains('hidden') || document.activeElement?.id === 'seed-input') return;
    const ids = this.buttons[this.list].filter((id) => this.$(id).style.display !== 'none');
    let i = ids.indexOf(this.sel);
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { this.select(ids[(i + 1) % ids.length]); e.preventDefault(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { this.select(ids[(i - 1 + ids.length) % ids.length]); e.preventDefault(); }
    else if ((e.code === 'Enter' || e.code === 'Space') && this.sel) { this.$(this.sel).click(); e.preventDefault(); }
    else if (e.code === 'Escape' && this.list !== 'mmain') this.show('mmain');
  }

  quit() {
    try { window.close(); } catch { /* selain ei salli */ }
    // selain sallii sulkea vain skriptin avaaman ikkunan: muuten hyvästelyruutu
    setTimeout(() => { if (!window.closed) this.$('bye').classList.remove('hidden'); }, 150);
  }

  setActive(v) {
    if (v === this.active) return;
    this.active = v;
    clearTimeout(this.timer);
    if (v) { this.show('mmain'); this.layers.forEach((l) => { l.style.opacity = 0; l.getAnimations().forEach((a) => a.cancel()); }); this.next(true); }
    else this.layers.forEach((l) => l.getAnimations().forEach((a) => a.cancel()));
  }

  // Seuraava kuva: päällimmäinen kerros häivytetään esiin, ja kuva "elää" koko näyttöajan: hyvin hidas zoomi
  // ja panorointi (vuorotellen sisään ja ulos, satunnainen suunta), kuten GTA:n latausruuduissa.
  next(first = false) {
    if (!this.active) return;
    const s = SLIDES[this.idx];
    const el = this.layers[this.top], prev = this.layers[1 - this.top];
    el.style.backgroundImage = `url(${s.src})`;
    el.style.backgroundPosition = s.pos;
    el.style.zIndex = 2; prev.style.zIndex = 1;
    const zin = this.n % 2 === 0;
    const a = Math.random() * Math.PI * 2, d = 1.2;
    const z0 = zin ? 1.02 : 1.08, z1 = zin ? 1.08 : 1.02;
    const p0 = `translate(${(Math.cos(a) * d).toFixed(2)}%, ${(Math.sin(a) * d * 0.6).toFixed(2)}%)`;
    const p1 = `translate(${(-Math.cos(a) * d).toFixed(2)}%, ${(-Math.sin(a) * d * 0.6).toFixed(2)}%)`;
    const T = (SHOW + FADE * 2) * 1000, fl = s.flip ? ' scaleX(-1)' : '';
    el.getAnimations().forEach((x) => x.cancel());
    el.animate([{ transform: `scale(${z0}) ${p0}${fl}` }, { transform: `scale(${z1}) ${p1}${fl}` }], { duration: T, easing: 'linear', fill: 'forwards' });
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: (first ? 2.2 : FADE) * 1000, easing: 'ease-in-out', fill: 'forwards' });
    if (!first) prev.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE * 1000, delay: FADE * 600, easing: 'ease-in', fill: 'forwards' });
    this.top = 1 - this.top; this.idx = (this.idx + 1) % SLIDES.length; this.n++;
    this.timer = setTimeout(() => this.next(), SHOW * 1000);
  }
}
