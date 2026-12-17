// Rakennusvalikko: selkeät osastot, nimetyt rakennuspalat ja valitun palan tekniset tiedot.
// Käyttää pelin olemassa olevia pikselikuvakkeita ja savun/pronssin käyttöliittymätyyliä.
import { PIECES, BUILD_CATS, pieceIcon } from './building.js';
import { ITEMS } from './inventory.js';
import { Canvas, pixelize } from './hud.js';
import { panel, rule, slot, closeBtn, button, UI_COLORS as C } from './invui.js';
import { MENU_VOL } from './audio.js';

const W = 720, H = 410;
const NAV = { x0: 24, y0: 48, x1: 150, y1: 374 };
const LIST = { x0: 160, y0: 48, x1: 466, y1: 374 };
const DET = { x0: 476, y0: 48, x1: 696, y1: 374 };
const CLOSE_X = W - 17, CLOSE_Y = 15;
const CAT_H = 43, CARD_W = 143, CARD_H = 54, CARD_GAP_X = 8, CARD_GAP_Y = 8;
const CARD_X = LIST.x0 + 9, CARD_Y = LIST.y0 + 34;
const BTN = { x0: DET.x0 + 20, y0: 337, x1: DET.x1 - 20, y1: 363 };

const PLACE_TIPS = {
  lattia: '2 × 2 m ruuturistikko · lattaisin alaspäin', kivilattia: '2 × 2 m ruuturistikko · kiviperustus',
  portaat: '2 m leveä · suunta määräytyy kierrosta', pylvas: 'Kulmaristikko · 2 m korkea', palkki: 'Reunaruudukko · käännä linjaan',
  seina: 'Reunaruudukko · 2 × 2 m', ikkuna: 'Reunaruudukko · 2 × 2 m', ovi: 'Reunaruudukko · 2 × 2 m',
  kiviseina: 'Reunaruudukko · 2 × 2 m', katto: '2 × 2 m · tue seinien päälle', harja: '2 m · katon harjalle',
  tyopenkki: 'Vapaa sijoitus · puolen metrin ruudukko', arkku: 'Vapaa sijoitus · puolen metrin ruudukko',
  vuode: 'Vapaa sijoitus · puolen metrin ruudukko', nuotio: 'Maastoon · pidä suojaan sateelta', aita: 'Reunaruudukko · jatka pihan rajaa',
};
const ENGINEERING = {
  lattia: 'Puurungon tukiraja 8 m', kivilattia: 'Kivituki 14 m', portaat: 'Tukeudu maahan tai lattiaan',
  pylvas: 'Puurungon tukiraja 8 m', palkki: 'Ylikuorma laskee kantavuutta', seina: 'Puurungon tukiraja 8 m',
  ikkuna: 'Puurungon tukiraja 8 m', ovi: 'Puurungon tukiraja 8 m', kiviseina: 'Kivirungon tukiraja 14 m',
  katto: 'Vaatii kaksi kantavaa tukea', harja: 'Vaatii kaksi kantavaa tukea', aita: 'Puurungon tukiraja 8 m',
};

export class BuildUI {
  constructor(game) {
    this.g = game; this.open = false; this.sc = 0; this.sel = 0; this.cat = 0; this.icons = {};
    const root = this.root = document.createElement('div');
    root.id = 'bld'; root.className = 'hidden';
    root.innerHTML = `<div class="panel"><canvas class="bg"></canvas><div class="ttl"></div><div class="close" title="Sulje (Esc)"></div>
      <div class="cats"></div><div class="pieces"></div>
      <div class="det"><canvas class="ic big"></canvas><div class="nm"></div><div class="ds"></div><div class="tip"></div><div class="nt"></div><div class="need"></div></div>
      <button class="snap"></button><button class="mk"></button><div class="hint"></div></div>`;
    document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.bg = new Canvas(); $('canvas.bg').replaceWith(this.bg.c); this.bg.c.className = 'bg';
    this.panel = $('.panel'); this.ttl = $('.ttl'); this.close = $('.close'); this.cats = $('.cats'); this.pieces = $('.pieces');
    this.det = { ic: $('.det canvas'), nm: $('.det .nm'), ds: $('.det .ds'), tip: $('.det .tip'), nt: $('.det .nt'), need: $('.det .need'), el: $('.det') };
    this.btn = $('button.mk'); this.snapBtn = $('button.snap'); this.hint = $('.hint');
    this.close.addEventListener('pointerdown', (e) => { e.preventDefault(); this.g.toggleBuild(false); });
    this.btn.addEventListener('click', () => this.choose());
    this.snapBtn.addEventListener('click', () => { this.g.builds.snapEnabled = !this.g.builds.snapEnabled; this.snd('klikkaus'); this.render(); });
    this.btn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.snd('naps'); });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  snd(name) {
    const t = performance.now();
    if (name === 'naps') { if (t - (this.lastNaps || 0) < 90) return; this.lastNaps = t; }
    this.g.sfx.uiSound(name, name === 'naps' ? MENU_VOL.hover : MENU_VOL.press);
  }
  show(v) { this.open = v; this.root.classList.toggle('hidden', !v); if (v) { this.layout(); this.render(); } }
  place(el, x, y, w, h) { Object.assign(el.style, { left: this.px(x), top: this.px(y), width: w != null ? this.px(w) : '', height: h != null ? this.px(h) : '' }); }
  txt(el, s, f = 'n', color = C.text) { el.textContent = s; el.dataset.f = f; el.style.color = color; el.style.textShadow = `0 1px 0 ${C.shadow}, 0 0 2px ${C.shadow}`; }

  layout() {
    const cw = Math.floor(Math.min(innerWidth * 0.98, innerHeight * 0.98 * W / H)), sc = cw / W, ch = Math.round(H * sc);
    if (sc === this.sc) return;
    this.sc = sc; this.icons = {};
    const fs = (u, min) => Math.max(min, u * sc).toFixed(1) + 'px', st = this.root.style;
    st.setProperty('--fn', fs(6.6, 11)); st.setProperty('--fb', fs(9.2, 14)); st.setProperty('--fs', fs(5.2, 9.5)); st.setProperty('--ft', fs(10, 15));
    this.px = (u) => u * sc + 'px';
    Object.assign(this.panel.style, { width: cw + 'px', height: ch + 'px' });
    this.bg.size(cw, ch); Object.assign(this.bg.c.style, { width: cw + 'px', height: ch + 'px' });
    this.place(this.ttl, 205, 2, 310, 28); this.txt(this.ttl, 'Rakennuspaja', 't', C.tab);
    this.place(this.close, CLOSE_X - 12, CLOSE_Y - 9, 22, 18);
    this.cats.innerHTML = BUILD_CATS.map((n, i) => `<button class="bcat" data-i="${i}" data-f="s">${n}</button>`).join('');
    [...this.cats.children].forEach((el, i) => {
      this.place(el, NAV.x0 + 8, NAV.y0 + 10 + i * CAT_H, NAV.x1 - NAV.x0 - 16, 34);
      el.addEventListener('click', () => { if (this.cat !== i) { this.cat = i; this.sel = PIECES.findIndex((p) => p.cat === i); this.snd('klikkaus'); this.render(); } });
    });
    this.pieces.innerHTML = '';
    this.cards = PIECES.map((p, i) => {
      const el = document.createElement('button'); el.className = 'bcard'; el.dataset.i = i;
      el.innerHTML = '<canvas class="ic"></canvas><span class="bn" data-f="n"></span><span class="bc" data-f="s"></span>';
      el.addEventListener('click', () => { if (this.sel !== i) { this.sel = i; this.cat = p.cat; this.snd('klikkaus'); this.render(); } });
      el.addEventListener('dblclick', () => { this.sel = i; this.cat = p.cat; this.choose(); });
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.snd('naps'); });
      this.pieces.appendChild(el); return el;
    });
    this.cards.forEach((el, i) => {
      const local = PIECES.filter((p) => p.cat === PIECES[i].cat).findIndex((p) => p.id === PIECES[i].id);
      this.place(el, CARD_X + (local % 2) * (CARD_W + CARD_GAP_X), CARD_Y + Math.floor(local / 2) * (CARD_H + CARD_GAP_Y), CARD_W, CARD_H);
      this.iconCv(el.querySelector('canvas'), 25, 6, 14);
      this.place(el.querySelector('.bn'), 38, 9, CARD_W - 43, 21);
      this.place(el.querySelector('.bc'), 38, 30, CARD_W - 43, 16);
    });
    this.place(this.det.el, DET.x0 + 12, DET.y0 + 10, DET.x1 - DET.x0 - 24, 276);
    this.iconCv(this.det.ic, 44);
    this.place(this.btn, BTN.x0, BTN.y0, BTN.x1 - BTN.x0, BTN.y1 - BTN.y0);
    this.place(this.snapBtn, DET.x0 + 20, 299, DET.x1 - DET.x0 - 40, 26);
    this.place(this.hint, NAV.x0, NAV.y1 + 8, W - NAV.x0 * 2, 15);
    this.paintBg();
  }

  iconCv(cv, u, x, y) {
    const n = Math.max(8, Math.round(u * this.sc)); cv.width = cv.height = n;
    Object.assign(cv.style, { width: n + 'px', height: n + 'px' });
    if (x != null) Object.assign(cv.style, { left: this.px(x), top: this.px(y) });
  }
  drawPiece(cv, id) {
    if (cv._k === id + cv.width) return;
    cv._k = id + cv.width;
    const n = cv.width, key = id + n;
    if (!this.icons[key]) { const c = new Canvas(); c.size(n, n); c.paint(n / 16, 0, 0, 16, 16, pieceIcon(id)); pixelize(c.d, n, 0, 0, n, n, true); c.flush(); this.icons[key] = c.c; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, n, n); g.drawImage(this.icons[key], 0, 0);
  }
  paintBg() {
    const b = this.bg, pv = this.sc; b.d.fill(0);
    const run = (it) => { while (!it.next().done); };
    run(rule(b, pv, 68, 652, 29, 0, true)); run(closeBtn(b, pv, CLOSE_X, CLOSE_Y));
    run(panel(b, pv, NAV)); run(panel(b, pv, LIST)); run(panel(b, pv, DET));
    run(rule(b, pv, NAV.x0 + 9, NAV.x1 - 9, NAV.y0 + 34));
    for (let i = 0; i < BUILD_CATS.length; i++) run(slot(b, pv, NAV.x0 + 8, NAV.y0 + 10 + i * CAT_H, NAV.x1 - NAV.x0 - 16, 34));
    for (const el of this.cards) { const i = +el.dataset.i, local = PIECES.filter((p) => p.cat === PIECES[i].cat).findIndex((p) => p.id === PIECES[i].id); run(slot(b, pv, CARD_X + (local % 2) * (CARD_W + CARD_GAP_X), CARD_Y + Math.floor(local / 2) * (CARD_H + CARD_GAP_Y), CARD_W, CARD_H)); }
    run(slot(b, pv, DET.x0 + 86, DET.y0 + 13, 48)); run(rule(b, pv, DET.x0 + 15, DET.x1 - 15, DET.y0 + 77, 0, true));
    run(button(b, pv, { x0: DET.x0 + 20, y0: 299, x1: DET.x1 - 20, y1: 325 }));
    run(button(b, pv, BTN)); b.flush();
  }
  render() {
    if (!this.open) return;
    const inv = this.g.inv, p = PIECES[this.sel];
    [...this.cats.children].forEach((el, i) => { el.classList.toggle('on', i === this.cat); const n = PIECES.filter((q) => q.cat === i).length; el.textContent = `${BUILD_CATS[i]}  ·  ${n}`; });
    this.cards.forEach((el, i) => {
      const q = PIECES[i], visible = q.cat === this.cat; el.classList.toggle('off', !visible); el.classList.toggle('sel', i === this.sel);
      if (!visible) return;
      this.drawPiece(el.querySelector('canvas'), q.id); this.txt(el.querySelector('.bn'), q.name, 'n', C.text);
      const cost = Object.entries(q.cost).map(([k, n]) => `${n} ${ITEMS[k]?.name || k}`).join('  ·  ');
      this.txt(el.querySelector('.bc'), cost, 's', Object.entries(q.cost).every(([k, n]) => inv.count(k) >= n) ? C.dim : C.no);
    });
    this.drawPiece(this.det.ic, p.id);
    Object.assign(this.det.ic.style, { position: 'absolute', left: this.px((DET.x1 - DET.x0) / 2 - 22 - 12), top: this.px(3) });
    this.det.nm.style.marginTop = this.px(55); this.det.nm.style.textAlign = 'center'; this.txt(this.det.nm, p.name, 'b', C.text);
    this.det.ds.style.marginTop = this.px(11); this.txt(this.det.ds, p.desc, 'n', C.dim);
    this.det.tip.style.marginTop = this.px(9); this.txt(this.det.tip, `${PLACE_TIPS[p.id] || 'Kohdista ruudukkoon'} · ${ENGINEERING[p.id] || 'Ei kantava rakennusosa'}`, 's', C.head);
    this.det.nt.style.marginTop = this.px(15); this.txt(this.det.nt, 'Tarvittavat aineet  ·  mukana', 's', C.head); this.det.nt.style.letterSpacing = '.08em';
    this.det.need.innerHTML = Object.entries(p.cost).map(([k, n]) => {
      const have = inv.count(k), ok = have >= n;
      return `<div class="bneed" data-f="n" style="color:${ok ? C.ok : C.no}"><span>${ITEMS[k]?.name || k}</span><b>${have} / ${n}</b></div>`;
    }).join('');
    this.txt(this.snapBtn, `Ruudukkonapsautus  ·  ${this.g.builds.snapEnabled ? 'PÄÄLLÄ' : 'POIS'}`, 's', this.g.builds.snapEnabled ? C.head : C.dim);
    this.txt(this.btn, 'Valitse rakennusosa', 't', C.text);
    this.txt(this.hint, 'Ruudukko muuttaa siirtotarkkuutta; kierto 90° kerrallaan. Sijoituksen kantavuus näkyy haamun ohjeessa.', 's', C.faint);
  }
  choose() {
    const p = PIECES[this.sel]; this.g.buildSel = p.id; this.snd('klikkaus'); this.g.toggleBuild(false);
    this.g.ui.toast(`${p.name} valittu · vasen asettaa · rulla/R kiertää · X purkaa · oikea avaa rakennusvalikon`, 'myth');
  }
}
