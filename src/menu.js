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

import { FONT, textMask, pxDev, place, stoneText, birdSvg, makeLogo, pixelBird, pixelRule, pixelDash, cloneCv } from './logo.js';
export { birdSvg, makeLogo };

// koristeviiva: lintu - kaksoislinja - vinoneliö - kaksoislinja - lintu (päät ulospäin; leveys venyy CSS:llä)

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
    // koristeviiva pikseleinä samaan ruudukkoon logon kanssa (linnut ~4,2 % näytön korkeudesta)
    const birdH = Math.max(13, Math.round(Math.min(42, Math.max(24, innerHeight * 0.042)) / px));
    const rule = pixelRule(Math.round(lw / px), birdH);
    const r = this.$('mrule'); r.innerHTML = ''; r.append(place(rule.cv));
    // painikkeiden sivuviivat: kultaa, joka häipyy porrastetusti
    const fs = Math.min(36, Math.max(17, innerHeight * 0.037)), dn = Math.max(6, Math.round(fs * 0.85 / px));
    const ds = document.documentElement.style; ds.setProperty('--px', px + 'px'); ds.setProperty('--dn', dn);
    ds.setProperty('--dashl', `url(${pixelDash(dn, false)})`);
    ds.setProperty('--dashr', `url(${pixelDash(dn, true)})`);
    if (!this.$('mach').classList.contains('hidden')) this.renderAch();
  }

  // Saavutuslista: avatut kullattuna avauspäivän kanssa, avaamattomat himmeinä
  renderAch() {
    const box = this.$('achlist'); box.innerHTML = '';
    const ach = this.g.ach;
    for (const a of ACHIEVEMENTS) {
      const got = ach.got[a.id], row = document.createElement('div');
      row.className = 'achrow' + (got ? ' got' : '');
      row.innerHTML = '<span class="ai"></span><span class="at"><b></b><i></i></span>';
      row.querySelector('.ai').append(place(cloneCv(pixelBird(Math.round(40 / (pxDev() / (devicePixelRatio || 1))), false, !got).cv)));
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
