// Päävalikko: GTA:n latausruutujen tapaan elävät taustakuvat (hidas työntözoomi ja liuku, ristihäivytys ~11 s
// välein), kuvan nimi ja mytologiavinkki alareunassa ja vasemmassa reunassa valikko. Logo on
// kiveen hakattua pikselitaidetta; muu teksti on upotettua Cinzel-fonttia (vinkit EB Garamond), ja koristeet
// (riimut, viivat) ovat vektoreita.
import korvenNuotio from '../assets/menu/korven_nuotio.webp';
import sammonRyosto from '../assets/menu/sammon_ryosto.webp';
import kanteleenSoitto from '../assets/menu/kanteleen_soitto.webp';
import ukkoYlijumala from '../assets/menu/ukko_ylijumala.webp';
import vainamoisenLahto from '../assets/menu/vainamoisen_lahto.webp';
import { MENU_VOL } from './audio.js';
import { ACHIEVEMENTS } from './achievements.js';
import cinzel600 from '../assets/fonts/cinzel-latin-600-normal.woff2';
import cinzel700 from '../assets/fonts/cinzel-latin-700-normal.woff2';
import garamondIt from '../assets/fonts/eb-garamond-latin-400-italic.woff2';
import garamond400 from '../assets/fonts/eb-garamond-latin-400-normal.woff2';
import garamond600 from '../assets/fonts/eb-garamond-latin-600-normal.woff2';

// Fontit (SIL OFL 1.1, lisenssit assets/fonts/) upotetaan peliin, joten ne toimivat myös offline.
const FONTS = [['Cinzel', cinzel600, { weight: '600' }], ['Cinzel', cinzel700, { weight: '700' }], ['EB Garamond', garamondIt, { style: 'italic' }],
  ['EB Garamond', garamond400, { weight: '400' }], ['EB Garamond', garamond600, { weight: '600' }]];
const fontsReady = Promise.all(FONTS.map(([n, u, d]) => {
  const f = new FontFace(n, `url(${u}) format("woff2")`, d); document.fonts.add(f); return f.load();
})).catch(() => {});

const FONT = '"Cinzel", "Trajan Pro", "Palatino Linotype", Palatino, Georgia, serif';
const PAL = {
  stone: ['#e2dfd4', '#cfccc0', '#bbb8ab', '#a8a597', '#959284', '#838071', '#706d60', '#5e5b50', '#4c4a41', '#3c3a33'],
  moss: ['#9fb45a', '#7f9a3e', '#62802e', '#4a6524'],
};
const hashp = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };

// Logon kirjainmuoto: teksti piirretään pienellä resoluutiolla ja kynnystetään koviksi pikseleiksi
function textMask(text, size, spacing) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  const font = `700 ${size}px ${FONT}`;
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

// Pikselikoko: kokonaisluku laitepikseleitä, 1-2,2 CSS-pikseliä näytön korkeuden mukaan (puhelimella tarkempi)
function pxDev() { const dpr = window.devicePixelRatio || 1; return Math.max(1, Math.round(dpr * Math.min(2.2, Math.max(1, innerHeight / 360)))); }
function place(cv) {
  const dpr = window.devicePixelRatio || 1, s = pxDev();
  cv.style.width = (cv.width * s / dpr) + 'px';
  cv.style.height = (cv.height * s / dpr) + 'px';
  return cv;
}

// Kiveen hakattu logo: harmaa kivi, lohkeilleet reunat, halkeamat, pilkullinen hakkuujälki, syvä viiste ja
// sammalta kirjainten yläreunoilla. Kaikki satunnaisuus on hajautusfunktiosta, joten logo on aina sama.
function stoneText(text, size) {
  const src = textMask(text.toUpperCase(), size, 0.04);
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
  // kirjainten näkyvä alue (ilman varjon ja reunuksen tilaa), jotta alaotsikko ja viiva voidaan keskittää logoon
  cv.meta = { x0: 3, x1: cw - 4 - shadowLen, inkBot: ch - 4 - shadowLen };
  return cv;
}

// Koristeena maailmanluojalintu: muinaisen suomalaisen kalliomaalauksen tyylinen vesilintu (pitkä kaula, kaareva
// selkä, jalat ja muna alla; Kalevalassa sotka munii maailmanmunan). Oma vektoripiirros käyttäjän esimerkkikuvan
// mukaan, kullattuna. mirror = peilikuva (pää ulospäin oikealla puolella).
let gid = 0;
const BIRD = [
  'M36 82C38 64 56 58 67 68C77 80 79 112 79 150C79 186 81 214 94 225C101 231 110 232 120 232L206 232C214 232 218 229 215 225',
  'M99 222C104 198 124 181 156 181C186 181 206 199 213 224',
  'M110 226C114 207 130 196 152 196C172 196 187 207 190 226L189 262C189 267 186 269 182 269',
  'M122 228C126 218 136 211 150 211C163 211 173 218 177 230L176 266C176 271 172 273 167 273',
];
// Latausnäytön kivilogo (sama kuin päävalikossa), noin frac näytön leveydestä
export function makeLogo(frac = 0.34, aspect = 1.8) {
  const px = pxDev() / (window.devicePixelRatio || 1);
  const probe = textMask('SARAJA', 40, 0.04);
  const tSize = Math.max(20, Math.min(260, Math.round(40 * (Math.min(innerWidth, innerHeight * aspect) * frac / px) / probe.W)));
  return place(stoneText('Saraja', tSize));
}

export function birdSvg(mirror = false) {
  const id = 'lg' + (++gid);
  const flip = mirror ? ' transform="translate(250 0) scale(-1 1)"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="24 50 202 230"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="55" x2="0" y2="275">`
    + '<stop offset="0" stop-color="#ffe9a8"/><stop offset=".55" stop-color="#e0a74e"/><stop offset="1" stop-color="#9a6228"/></linearGradient></defs>'
    + `<g${flip}><g fill="none" stroke="url(#${id})" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">${BIRD.map((d) => `<path d="${d}"/>`).join('')}</g>`
    + `<ellipse cx="150" cy="246" rx="10" ry="6.5" fill="url(#${id})"/></g></svg>`;
}
// koristeviiva: lintu - kaksoislinja - vinoneliö - kaksoislinja - lintu (päät ulospäin; leveys venyy CSS:llä)
function ruleSvg() {
  return `<span class="rn">${birdSvg()}</span><span class="ln"></span><span class="dm"></span><span class="ln"></span><span class="rn">${birdSvg(true)}</span>`;
}

// Painikkeen teksti: viiva - teksti - viiva. Valitussa lyhyet kultaviivat, matala nuotionhehku alhaalta ja
// tekstistä nousevia pieniä kipinöitä (pelkkää CSS:ää).
export function setLabel(el, text) {
  el.dataset.label = text;
  el.setAttribute('aria-label', text);
  el.innerHTML = '<span class="arr"></span><span class="t"></span><span class="arr r"></span><span class="emb"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
  el.querySelector('.t').textContent = text;
}

// Kuvan nimi ja yksi nippelitieto kuvasta (oikea yläkulma, vaihtuu kuvan mukana)
const SLIDES = [
  { src: korvenNuotio, pos: '75% 50%', name: 'Korven nuotio',   // nuotio ja tietäjä oikealla, valikon alla polku
    fact: 'Korpinen leiripaikka, jossa tietäjä lämmittelee ja haukka vahtii eväitä. ”Tuli on hyvä renki, mutta huono isäntä.”' },
  { src: sammonRyosto, pos: '50% 40%', name: 'Sammon ryöstö',
    fact: 'Mukailee Akseli Gallen-Kallelan maalausta Sammon puolustus (1896): Louhi lentää kotkana veneen perään, ja kamppailussa Sampo särkyy mereen.' },
  { src: kanteleenSoitto, pos: '60% 50%', name: 'Kanteleen soitto',   // soittaja oikealla, järvi valikon takana
    fact: 'Kalevalan mukaan Väinämöinen teki ensimmäisen kanteleen suuren hauen leukaluusta. Kun hän soitti, kaikki metsän ja veden eläimet tulivat kuuntelemaan.' },
  { src: ukkoYlijumala, pos: '68% 40%', name: 'Ukko ylijumala',   // kasvot oikealla, salamat valikon takana
    fact: 'Ukko oli muinaisten suomalaisten ylijumala, ukkosen ja sateen haltija. Salaman uskottiin syntyvän, kun hän iski tulta kirveellään tai vasarallaan; ukonvaajoiksi kutsuttiin maasta löytyneitä kivikirveitä.' },
  { src: vainamoisenLahto, pos: '90% 40%', name: 'Väinämöisen lähtö',   // tietäjä oikealla, järvi valikon takana
    fact: 'Kalevalan lopussa Marjatan poika kruunataan Karjalan kuninkaaksi. Väinämöinen lähtee vaskiveneellä pois, mutta jättää kanteleensa ja laulunsa kansalle ja lupaa palata, kun häntä taas tarvitaan.' },
];

const SHOW = 11;   // s / kuva
const FADE = 1.8;  // ristihäivytys

export class Menu {
  // Kuvat sekoitetaan pakaksi: jokainen näytetään kerran ennen toistoa, ja uusi kierros ei ala samalla kuvalla
  // kuin edellinen päättyi.
  draw() {
    if (!this.bag.length) {
      const b = SLIDES.map((_, i) => i);
      for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
      if (b.length > 1 && b[b.length - 1] === this.idx) [b[0], b[b.length - 1]] = [b[b.length - 1], b[0]];
      this.bag = b;
    }
    return this.bag.pop();
  }
  constructor(game) {
    this.g = game;
    this.$ = (id) => document.getElementById(id);
    this.root = this.$('menu');
    this.layers = [...this.root.querySelectorAll('#mbg .slide')];
    this.bag = []; this.idx = this.draw();   // satunnainen järjestys: ensimmäistäkään kuvaa ei tiedä etukäteen
    this.top = 0; this.n = 0; this.timer = null; this.active = false;
    for (const s of SLIDES) { const im = new Image(); im.src = s.src; }   // esilataus
    this.list = 'mmain';
    this.buttons = { mmain: ['btn-play', 'btn-opts', 'btn-ach', 'btn-credits', 'btn-quit'], mplay: ['btn-continue', 'btn-new', 'btn-back'], mach: ['btn-ach-back'] };
    this.labels = { 'btn-play': 'Pelaa', 'btn-opts': 'Asetukset', 'btn-ach': 'Saavutukset', 'btn-ach-back': 'Takaisin', 'btn-credits': 'Tekijät', 'btn-quit': 'Lopeta', 'btn-continue': 'Jatka', 'btn-new': 'Uusi peli', 'btn-back': 'Takaisin', 'btn-bye': 'Takaisin valikkoon' };
    this.$('btn-play').onclick = () => this.show('mplay');
    this.$('btn-back').onclick = () => this.show('mmain');
    this.$('btn-opts').onclick = () => game.ui.toggleSettings(true);
    this.$('btn-quit').onclick = () => this.quit();
    // Kuvastudio ja Tekijät: paikat valmiina, toiminta tulee myöhemmin
    this.$('btn-ach').onclick = () => { this.renderAch(); this.show('mach'); };
    this.$('btn-ach-back').onclick = () => this.show('mmain');
    this.$('btn-ach-reset').onclick = () => { game.ach.reset(); this.renderAch(); game.sfx.uiSound('asetus', MENU_VOL.setting); };
    this.$('btn-credits').onclick = () => this.soon('btn-credits');
    this.$('btn-bye').onclick = () => { this.$('bye').classList.add('hidden'); };
    // Äänet: selaimet sallivat äänen vasta ensimmäisen painalluksen tai näppäimen jälkeen, joten äänikonteksti
    // avataan silloin (ilman maailman ääniä). Hiiri painikkeen päälle tai nuolinäppäin = naps (selausääni),
    // painallus = klikkaus.
    const sfx = game.sfx;
    const wake = () => { if (this.active) { sfx.init(false); sfx.menuMusic(true); } };
    addEventListener('pointerdown', wake, true);
    addEventListener('keydown', wake, true);
    for (const list of Object.values(this.buttons)) for (const id of list) {
      const el = this.$(id);
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.hoverSound(); });
      el.addEventListener('mouseenter', () => this.select(id));
      el.addEventListener('focus', () => this.select(id));
      el.addEventListener('click', () => sfx.uiSound('klikkaus', MENU_VOL.press));
    }
    this.$('btn-bye').addEventListener('click', () => sfx.uiSound('klikkaus', MENU_VOL.press));
    addEventListener('keydown', (e) => this.key(e));
    for (const id in this.labels) setLabel(this.$(id), this.labels[id]);
    this.$('msub').textContent = 'Muinaisten jumalten saari';
    this.$('mrule').innerHTML = ruleSvg();
    this.$('byetitle').textContent = 'Kiitos pelaamisesta';
    addEventListener('resize', () => this.layout());
    this.layout();
    fontsReady.then(() => this.layout());      // logo Cinzelillä heti, kun fontti on ladattu
  }

  layout() {
    const px = pxDev() / (window.devicePixelRatio || 1);     // yhden logopikselin koko CSS-pikseleinä
    // logo noin 44 % leveydestä (vaakapuhelimella korkeus rajoittaa)
    const probe = textMask('SARAJA', 40, 0.04);
    const tSize = Math.max(22, Math.min(110, Math.round(40 * (Math.min(innerWidth, innerHeight * 1.8) * 0.44 / px) / probe.W)));
    const tcv = place(stoneText('Saraja', tSize));
    const t = this.$('mtitle'); t.innerHTML = ''; t.append(tcv);
    // alaotsikko ja koristeviiva keskitetään logon näkyviin kirjaimiin (kankaalla on oikealla varjon tila)
    const m = tcv.meta, lx = m.x0 * px, lw = (m.x1 - m.x0 + 1) * px;
    const c = document.createElement('canvas').getContext('2d'); c.font = `600 100px ${FONT}`;
    const sub = 'MUINAISTEN JUMALTEN SAARI', ls = 0.2;
    const w100 = c.measureText(sub).width + ls * 100 * (sub.length - 1);
    const subfs = lw * 0.94 / w100 * 100;
    this.root.style.setProperty('--subfs', subfs.toFixed(2) + 'px');
    this.root.style.setProperty('--lw', lw + 'px');
    this.root.style.setProperty('--lx', lx + 'px');
    // alaotsikko lähelle logoa: kankaan alareunan tyhjä tila (varjo + reunus) kumotaan, väliin ~0,3 kirjainkorkeutta
    this.root.style.setProperty('--subtop', (-(tcv.height - 1 - m.inkBot) * px + subfs * 0.3).toFixed(1) + 'px');
    this.root.style.setProperty('--px', px + 'px');
  }

  // Saavutuslista: avatut kullattuna avauspäivän kanssa, avaamattomat himmeinä
  renderAch() {
    const box = this.$('achlist'); box.innerHTML = '';
    const ach = this.g.ach;
    for (const a of ACHIEVEMENTS) {
      const got = ach.got[a.id], row = document.createElement('div');
      row.className = 'achrow' + (got ? ' got' : '');
      row.innerHTML = `<span class="ai">${birdSvg()}</span><span class="at"><b></b><i></i></span>`;
      row.querySelector('b').textContent = a.name;
      row.querySelector('i').textContent = got ? `${a.desc} · ${new Date(got).toLocaleDateString('fi-FI')}` : 'Ei vielä avattu.';
      box.append(row);
    }
    const n = ACHIEVEMENTS.filter((a) => ach.got[a.id]).length;
    this.$('achcount').textContent = `${n} / ${ACHIEVEMENTS.length} avattu`;
  }

  // Selausääni: vieno, ja nopeasti peräkkäin ylitetyistä painikkeista soi enintään yksi 90 ms välein
  hoverSound() {
    const t = performance.now();
    if (t - (this.lastHover || 0) < 90) return;
    this.lastHover = t;
    this.g.sfx.uiSound('naps', MENU_VOL.hover);
  }

  // Kuvan nimi ja tieto: häivytetään pois, vaihdetaan ja häivytetään esiin
  caption(name, tip) {
    const box = this.$('mcap');
    box.classList.remove('on');
    clearTimeout(this.capT);
    this.capT = setTimeout(() => {
      this.$('mcap-name').textContent = name;
      this.$('mcap-tip').textContent = tip;
      box.classList.add('on');
    }, 900);
  }

  // Painike, jolla ei vielä ole toimintoa: teksti vaihtuu hetkeksi
  soon(id) {
    const el = this.$(id);
    if (el.dataset.label !== this.labels[id]) return;
    setLabel(el, 'Tulossa pian');
    setTimeout(() => setLabel(el, this.labels[id]), 1600);
  }

  show(list) {
    this.list = list;
    for (const k in this.buttons) this.$(k).classList.toggle('hidden', list !== k);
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
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { this.select(ids[(i + 1) % ids.length]); this.hoverSound(); e.preventDefault(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { this.select(ids[(i - 1 + ids.length) % ids.length]); this.hoverSound(); e.preventDefault(); }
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
    this.g.sfx.menuMusic(v);           // takaisin valikkoon: musiikki jatkuu (jos ääni on jo sallittu)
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
    this.caption(s.name, s.fact);
    this.top = 1 - this.top; this.idx = this.draw(); this.n++;
    this.timer = setTimeout(() => this.next(), SHOW * 1000);
  }
}
