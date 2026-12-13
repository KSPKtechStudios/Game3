// Päävalikko: GTA:n latausruutujen tapaan elävät taustakuvat (hidas työntözoomi ja liuku, ristihäivytys ~11 s
// välein), kuvan nimi ja mytologiavinkki alareunassa, matala pikselisumu ja vasemmassa reunassa Valheim-henkinen
// tarkka pikselitaidevalikko: kiveen hakattu logo, riimukoristeet, valinnassa soihtuhehku ja riimut sivuilla.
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
  stone: ['#e2dfd4', '#cfccc0', '#bbb8ab', '#a8a597', '#959284', '#838071', '#706d60', '#5e5b50', '#4c4a41', '#3c3a33'],
  moss: ['#9fb45a', '#7f9a3e', '#62802e', '#4a6524'],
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

// Kiveen hakattu logo: harmaa kivi, lohkeilleet reunat, halkeamat, pilkullinen hakkuujälki, syvä viiste ja
// sammalta kirjainten yläreunoilla. Kaikki satunnaisuus on hajautusfunktiosta, joten logo on aina sama.
function stoneText(text, size) {
  const src = textMask(text.toUpperCase(), size, 0.1);
  const { W, H } = src, m = src.m.slice();
  const at0 = (x, y) => x >= 0 && y >= 0 && x < W && y < H && src.m[y * W + x];
  // lohkeamat: reunapikseleitä irti pieninä ryhminä
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!at0(x, y)) continue;
    const edge = !at0(x - 1, y) || !at0(x + 1, y) || !at0(x, y - 1) || !at0(x, y + 1);
    if (edge && hashp(Math.floor(x / 2) * 3.1, Math.floor(y / 2) * 7.7) < 0.16) m[y * W + x] = 0;
  }
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x];
  let top = H, bot = 0, left = W, right = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { top = Math.min(top, y); bot = Math.max(bot, y); left = Math.min(left, x); right = Math.max(right, x); }
  // halkeamat: lyhyitä satunnaiskävelyjä kirjainten sisällä
  const crack = new Uint8Array(W * H);
  for (let k = 0; k < Math.round(W / 9); k++) {
    let x = Math.floor(left + hashp(k, 1.3) * (right - left)), y = Math.floor(top + hashp(k, 2.9) * (bot - top));
    for (let i = 0; i < 4 + hashp(k, 5.1) * 7; i++) {
      if (at(x, y)) crack[y * W + x] = 1;
      x += hashp(k, i) < 0.5 ? 1 : 0; y += hashp(k * 3, i) < 0.6 ? 1 : -1;
    }
  }
  const shadowLen = Math.max(3, Math.round(size / 14)), pad = 3 + shadowLen;
  const cw = right - left + 1 + 2 * 3 + shadowLen, ch = bot - top + 1 + 2 * 3 + shadowLen;
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const c = cv.getContext('2d');
  const ox = left - 3, oy = top - 3;
  const A = (x, y) => at(x + ox, y + oy);
  const px = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {   // pudotusvarjo
    if (A(x, y)) continue;
    for (let sl = 1; sl <= shadowLen; sl++) if (A(x - sl, y - sl) || A(x, y - sl)) { px(x, y, `rgba(0,0,0,${(0.78 - sl * 0.08).toFixed(2)})`); break; }
  }
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {   // ääriviiva
    if (A(x, y)) continue;
    if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) px(x, y, '#14120e');
  }
  const P = PAL.stone, N = P.length, span = Math.max(1, bot - top);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    if (!A(x, y)) continue;
    const sy = y + oy;
    let i = Math.floor((sy - top) / (span + 1) * 4) + 2;         // loiva pystyliuku keskisävyissä
    if (!A(x, y - 1)) i -= 3; else if (!A(x, y - 2)) i -= 2;      // viiste: yläpinta valossa
    if (!A(x - 1, y)) i -= 1; else if (!A(x - 2, y)) i -= 1;
    if (!A(x, y + 1)) i += 3; else if (!A(x, y + 2)) i += 1;      // alapinta varjossa
    if (!A(x + 1, y)) i += 2;
    const g = hashp(x * 1.7, y * 2.3);
    if (g < 0.16) i += 1; else if (g > 0.9) i -= 1;              // hakkuujälki
    if (hashp(Math.floor(x / 3), Math.floor(y / 3) + 50) < 0.2) i += 1;   // isompia tummia laikkuja
    let col = P[Math.max(0, Math.min(N - 1, i))];
    if (crack[(y + oy) * W + x + ox]) col = '#2a2823';
    // sammal: yläreunoilla ja niiden alla, laikuittain
    const mossy = hashp(Math.floor(x / 4) + 9, 3.3) < 0.45;
    if (mossy && (!A(x, y - 1) || (!A(x, y - 2) && hashp(x, y) < 0.6))) col = PAL.moss[Math.floor(hashp(x, y * 3) * 3)];
    px(x, y, col);
  }
  // sammalta myös reunan yli (pieniä tupsuja)
  for (let y = 1; y < ch; y++) for (let x = 0; x < cw; x++) if (A(x, y) && !A(x, y - 1) && hashp(Math.floor(x / 4) + 9, 3.3) < 0.45 && hashp(x * 5, y) < 0.35) px(x, y - 1, PAL.moss[3]);
  return cv;
}

// Odal-riimu (vanhempi futhark) 7 x 9 -bittikarttana koristeviivan päihin
const RUNES = {
  othala: ['...#...', '..#.#..', '.#...#.', '#.....#', '.#...#.', '..#.#..', '.#.#.#.', '#.....#', '#.....#'],
};
// Painikkeiden riimut piirretään viivoina tekstin versaalien korkuisiksi ja kynnystetään pikseleiksi
const RUNE_PATHS = {
  algiz: [[0.5, 0, 0.5, 1], [0.5, 0.42, 0.06, 0], [0.5, 0.42, 0.94, 0]],
  othala: [[0.5, 0, 0.1, 0.36], [0.5, 0, 0.9, 0.36], [0.1, 0.36, 0.78, 1], [0.9, 0.36, 0.22, 1]],
};
function runeCanvas(name, H, pal = PAL.gold) {
  const W = Math.round(H * 0.62), lw = Math.max(2, Math.round(H / 7.5)), pad = lw;
  const cv = document.createElement('canvas'); cv.width = W + pad * 2; cv.height = H + pad * 2;
  const c = cv.getContext('2d'); c.strokeStyle = '#fff'; c.lineWidth = lw; c.lineCap = 'square';
  for (const [x0, y0, x1, y1] of RUNE_PATHS[name]) { c.beginPath(); c.moveTo(pad + x0 * W, pad + y0 * H); c.lineTo(pad + x1 * W, pad + y1 * H); c.stroke(); }
  const d = c.getImageData(0, 0, cv.width, cv.height).data, m = new Uint8Array(cv.width * cv.height);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] >= 120 ? 1 : 0;
  return shade({ m, W: cv.width, H: cv.height }, { pal, shadowLen: 1, grain: 0, bevel: true });
}
// Koristeviiva: riimu - ohut kaksoislinja - vinoneliö - kaksoislinja - riimu
function ruleCanvas(W) {
  const H = 9, m = new Uint8Array(W * H), c = Math.floor(W / 2);
  const rl = RUNES.othala, rr = RUNES.othala;
  rl.forEach((r, y) => { for (let x = 0; x < 7; x++) if (r[x] === '#') m[y * W + x] = 1; });
  rr.forEach((r, y) => { for (let x = 0; x < 7; x++) if (r[x] === '#') m[y * W + W - 7 + x] = 1; });
  for (let x = 10; x < W - 10; x++) { m[4 * W + x] = 1; if (Math.abs(x - c) > 6 && (x % 3)) m[6 * W + x] = 1; }
  for (let y = 0; y < H; y++) { const r = 4 - Math.abs(y - 4); for (let x = c - r; x <= c + r; x++) m[y * W + x] = 1; }
  return shade({ m, W, H }, { pal: PAL.gold, shadowLen: 1, grain: 0, bevel: false });
}

// Painikkeen teksti: tavallinen ja korostettu versio (hover / näppäimistövalinta)
export function setPixelLabel(el, text) {
  el.dataset.label = text;
  el.setAttribute('aria-label', text);
  el.innerHTML = '';
  const cap = Math.round(btnSize * 0.74);
  const rl = place(runeCanvas('algiz', cap)); rl.className = 'arr';
  const n = place(artText(text, btnSize, STYLE.btn)); n.className = 'n';
  const h = place(artText(text, btnSize, STYLE.hot)); h.className = 'h';
  const rr = place(runeCanvas('algiz', cap)); rr.className = 'arr r';
  el.append(rl, n, h, rr);
}

const SLIDES = [
  { src: korvenNuotio, pos: '75% 50%', name: 'Korven nuotio' },   // nuotio ja tietäjä oikealla, valikon alla polku
  { src: sammonRyosto, pos: '50% 40%', name: 'Sammon ryöstö' },
];
const TIPS = [
  'Seitakivien valopylväät näkyvät kauas korven yli. Herätä viisi seitaa, niin Sampo herää.',
  'Nuotio (B) suojaa yöltä: hiidet eivät uskalla tulen valoon.',
  'Väinämöisen laulu (Q) karkottaa lähellä vaanivat hiidet hetkeksi.',
  'Louhi, Pohjolan emäntä, muuttui suureksi kotkaksi ja lensi Sammon ryöstäjien perään.',
  'Ukko, ylijumala, jyrisee ukkosessa. Myrskyssä kannattaa hakeutua suojaan.',
  'Tapio, metsän kuningas, antaa korven antimia sille, joka kunnioittaa salon rauhaa.',
  'Kalevalan Sampo jauhoi jauhoja, suolaa ja rahaa: yhden purnullisen joka päivä.',
  'Tuonen virta erottaa elävien maan Manalasta. Tuonen tytti saattaa sinut takaisin rannalle.',
  'Mustikat ja lakat palauttavat voimia (F). Suolla lakka kypsyy mättäillä.',
];
// GTA V:n latausruutujen tahti: kuva näkyy noin 10-12 s ja liukuu koko ajan hitaasti, vaihto pehmeällä häivytyksellä
// Matala pikselisumu: pieniresoluutioinen kangas ruudun alaosassa, arvokohinaa kahdessa eri tahtiin
// ajelehtivassa kerroksessa, porrastettu neljään peittävyyteen Bayer-rasteroinnilla. Piirretään 15 kertaa
// sekunnissa ja vain valikon ollessa auki, joten kuorma on mitätön.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
class PixelFog {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.t = Math.random() * 100; }
  resize() {
    const px = pxDev() * 2;                         // sumupikseli = kaksi tekstipikseliä
    const dpr = window.devicePixelRatio || 1;
    this.w = Math.ceil(innerWidth * dpr / px); this.h = Math.ceil(innerHeight * 0.42 * dpr / px);
    this.cv.width = this.w; this.cv.height = this.h;
    this.cv.style.width = this.w * px / dpr + 'px'; this.cv.style.height = this.h * px / dpr + 'px';
    this.img = this.c.createImageData(this.w, this.h);
    if (!this.timer) this.draw();
  }
  run(v) {
    clearInterval(this.timer); this.timer = 0;
    if (v) { this.timer = setInterval(() => { this.t += 1 / 15; this.draw(); }, 1000 / 15); }
  }
  noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hashp(xi, yi), b = hashp(xi + 1, yi), c = hashp(xi, yi + 1), d = hashp(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  draw() {
    if (!this.img) return;
    const { w, h, t } = this, D = this.img.data, sc = 1 / 22;
    for (let y = 0; y < h; y++) {
      const fall = Math.pow(y / h, 1.6);                // tiheämpää alhaalla, haihtuu ylös
      for (let x = 0; x < w; x++) {
        const n = this.noise(x * sc + t * 0.22, y * sc * 2.2 + 3) * 0.6 + this.noise(x * sc * 2.3 - t * 0.12 + 40, y * sc * 4 + t * 0.03) * 0.4;
        let a = (n * 1.25 - 0.35) * fall * 0.62 + fall * 0.08;
        a = Math.max(0, Math.min(0.62, a));
        // neljä porrasta + rasterointi
        const q = a / 0.155, lo = Math.floor(q), lvl = (q - lo) > BAYER[(y & 3) * 4 + (x & 3)] ? lo + 1 : lo;
        const i = (y * w + x) * 4;
        D[i] = 172 + lvl * 8; D[i + 1] = 182 + lvl * 7; D[i + 2] = 192 + lvl * 6; D[i + 3] = lvl * 0.155 * 255;
      }
    }
    this.c.putImageData(this.img, 0, 0);
  }
}

const SHOW = 11;   // s / kuva
const FADE = 1.8;  // ristihäivytys

export class Menu {
  constructor(game) {
    this.g = game;
    this.$ = (id) => document.getElementById(id);
    this.root = this.$('menu');
    this.layers = [...this.root.querySelectorAll('#mbg .slide')];
    this.fog = new PixelFog(this.$('mfog'));
    this.idx = Math.random() < 0.5 ? 0 : 1;
    this.top = 0; this.n = 0; this.timer = null; this.active = false;
    for (const s of SLIDES) { const im = new Image(); im.src = s.src; }   // esilataus
    this.list = 'mmain';
    this.buttons = { mmain: ['btn-play', 'btn-opts', 'btn-studio', 'btn-credits', 'btn-quit'], mplay: ['btn-continue', 'btn-new', 'btn-back'] };
    this.labels = { 'btn-play': 'Pelaa', 'btn-opts': 'Asetukset', 'btn-studio': 'Kuvastudio', 'btn-credits': 'Tekijät', 'btn-quit': 'Lopeta', 'btn-continue': 'Jatka', 'btn-new': 'Uusi peli', 'btn-back': 'Takaisin', 'btn-bye': 'Takaisin valikkoon' };
    this.$('btn-play').onclick = () => this.show('mplay');
    this.$('btn-back').onclick = () => this.show('mmain');
    this.$('btn-opts').onclick = () => game.ui.toggleSettings(true);
    this.$('btn-quit').onclick = () => this.quit();
    // Kuvastudio ja Tekijät: paikat valmiina, toiminta tulee myöhemmin
    this.$('btn-studio').onclick = () => this.soon('btn-studio');
    this.$('btn-credits').onclick = () => this.soon('btn-credits');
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
    const tcv = place(stoneText('Saraja', tSize));
    const t = this.$('mtitle'); t.innerHTML = ''; t.append(tcv);
    const s = this.$('msub'); s.innerHTML = ''; s.append(place(artText('Muinaisten jumalten saari', Math.max(12, Math.round(tSize * 0.3)), STYLE.sub)));
    const r = this.$('mrule'); r.innerHTML = ''; r.append(place(ruleCanvas(tcv.width - 4)));
    const b = this.$('byetitle'); b.innerHTML = ''; b.append(place(artText('Kiitos pelaamisesta', Math.round(tSize * 0.45), STYLE.hot)));
    for (const id in this.labels) { const el = this.$(id); if (el) setPixelLabel(el, el.dataset.label || this.labels[id]); }
    this.drawCap();
    this.root.style.setProperty('--px', px + 'px');
    this.fog?.resize();
  }

  // Kuvan nimi (pikselikirjaimin) ja vinkki: häivytetään pois, vaihdetaan ja häivytetään esiin
  caption(name, tip) {
    const box = this.$('mcap');
    box.classList.remove('on');
    clearTimeout(this.capT);
    this.capT = setTimeout(() => {
      this.capName = name; this.drawCap();
      this.$('mcap-tip').textContent = tip;
      box.classList.add('on');
    }, 900);
  }

  drawCap() {
    const cn = this.$('mcap-name'); cn.innerHTML = '';
    if (this.capName) cn.append(place(artText(this.capName, Math.max(11, Math.round(btnSize * 0.62)), STYLE.sub)));
  }

  // Painike, jolla ei vielä ole toimintoa: teksti vaihtuu hetkeksi
  soon(id) {
    const el = this.$(id);
    if (el.dataset.label !== this.labels[id]) return;
    setPixelLabel(el, 'Tulossa pian');
    setTimeout(() => setPixelLabel(el, this.labels[id]), 1600);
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
    this.fog?.run(v);
    if (v) { this.show('mmain'); this.layers.forEach((l) => { l.style.opacity = 0; l.getAnimations().forEach((a) => a.cancel()); }); this.next(true); }
    else this.layers.forEach((l) => l.getAnimations().forEach((a) => a.cancel()));
  }

  // Seuraava kuva: päällimmäinen kerros häivytetään esiin, ja kuva "elää" koko näyttöajan: hidas työntözoomi
  // ja liuku satunnaiseen suuntaan, kuten GTA:n latausruuduissa. Kuvan nimi ja vinkki vaihtuvat samalla.
  next(first = false) {
    if (!this.active) return;
    const s = SLIDES[this.idx];
    const el = this.layers[this.top], prev = this.layers[1 - this.top];
    el.style.backgroundImage = `url(${s.src})`;
    el.style.backgroundPosition = s.pos;
    el.style.zIndex = 2; prev.style.zIndex = 1;
    // GTA:n tapaan aina hidas työntö sisään ja selvä liuku yhteen suuntaan
    const a = Math.random() * Math.PI * 2, d = 2.6;
    const z0 = 1.04, z1 = 1.17;
    const p0 = `translate(${(Math.cos(a) * d).toFixed(2)}%, ${(Math.sin(a) * d * 0.6).toFixed(2)}%)`;
    const p1 = `translate(${(-Math.cos(a) * d).toFixed(2)}%, ${(-Math.sin(a) * d * 0.6).toFixed(2)}%)`;
    const T = (SHOW + FADE * 2) * 1000, fl = s.flip ? ' scaleX(-1)' : '';
    el.getAnimations().forEach((x) => x.cancel());
    el.animate([{ transform: `scale(${z0}) ${p0}${fl}` }, { transform: `scale(${z1}) ${p1}${fl}` }], { duration: T, easing: 'linear', fill: 'forwards' });
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: (first ? 2.2 : FADE) * 1000, easing: 'ease-in-out', fill: 'forwards' });
    if (!first) prev.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE * 1000, delay: FADE * 600, easing: 'ease-in', fill: 'forwards' });
    this.caption(s.name, TIPS[(this.tip = ((this.tip ?? Math.floor(Math.random() * TIPS.length)) + 1) % TIPS.length)]);
    this.top = 1 - this.top; this.idx = (this.idx + 1) % SLIDES.length; this.n++;
    this.timer = setTimeout(() => this.next(), SHOW * 1000);
  }
}
