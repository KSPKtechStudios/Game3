// Rakennusvalikko: selkeät osastot, nimetyt rakennuspalat ja valitun palan tekniset tiedot.
// Käyttää pelin olemassa olevia pikselikuvakkeita ja savun/pronssin käyttöliittymätyyliä.
import { PIECES, BUILD_CATS, pieceIcon } from './building.js';
import { ITEMS } from './inventory.js';
import { Canvas, pixelize } from './hud.js';
import { panel, rule, slot, closeBtn, button, UI_COLORS as C } from './invui.js';
import { MENU_VOL } from './audio.js';

const W = 720, H = 410;
// Asettelu: osastot välilehtinä ylhäällä, palat isoina kuvakeruutuina, oikealla tiedot ja rakennusasetukset.
const GRID = { x0: 24, y0: 78, x1: 466, y1: 374 };
const DET = { x0: 476, y0: 42, x1: 696, y1: 374 };
const TAB = { x0: 24, y0: 42, w: 84.4, gap: 5, h: 30 };
const CLOSE_X = W - 17, CLOSE_Y = 15;
const TILE_W = 100, TILE_H = 116, TILE_GAP = 8, TILE_X = GRID.x0 + 9, TILE_Y = GRID.y0 + 11;
const SET_Y = [254, 280, 306], SET_H = 22;
const BTN = { x0: DET.x0 + 16, y0: 338, x1: DET.x1 - 16, y1: 366 };

const PLACE_TIPS = {
  lattia: 'Ruudun keskelle · tähtää lattian kylkeen jatkaaksesi', kivilattia: 'Ruudun keskelle · kivi kantaa pitkälle ylöspäin',
  portaat: 'Ruudun keskelle · kierto valitsee noususuunnan', pylvas: 'Ruudun kulmaan · hyvä tuki ulokkeille', palkki: 'Ruudun reunalle · sitoo pylväät',
  seina: 'Lähimmälle ruudun reunalle · pinoutuu seinän päälle', ikkuna: 'Lähimmälle ruudun reunalle', ovi: 'Reunalle · kierto vaihtaa aukeamispuolen',
  kiviseina: 'Lähimmälle ruudun reunalle · erittäin kantava pystyyn', katto: 'Seinien yläreunaan', harja: 'Kahden lappeen väliin',
  tyopenkki: 'Vapaa kierto · puolen metrin ruudukko', arkku: 'Vapaa kierto · puolen metrin ruudukko',
  vuode: 'Vapaa kierto · puolen metrin ruudukko', nuotio: 'Maastoon · ei veteen', aita: 'Ruudun reunalle · jatka pihan rajaa',
};
const STAB_TXT = { wood: 'Puu: kantaa 8 palaa ylöspäin, ulokkeena 5', stone: 'Kivi: kantaa 20 palaa ylöspäin, ulokkeena 2' };
const STONE_IDS = ['kivilattia', 'kiviseina'];
const NON_STRUCT = ['tyopenkki', 'arkku', 'vuode', 'nuotio'];

export class BuildUI {
  constructor(game) {
    this.g = game; this.open = false; this.sc = 0; this.sel = 0; this.cat = 0; this.icons = {};
    const root = this.root = document.createElement('div');
    root.id = 'bld'; root.className = 'hidden';
    root.innerHTML = `<div class="panel"><canvas class="bg"></canvas><div class="ttl"></div><div class="close" title="Sulje (Esc)"></div>
      <div class="cats"></div><div class="pieces"></div>
      <div class="det"><canvas class="ic big"></canvas><div class="nm"></div><div class="ds"></div><div class="tip"></div><div class="nt"></div><div class="need"></div></div>
      <div class="sethd"></div><button class="set"></button><button class="set"></button><button class="set"></button><button class="mk"></button><div class="hint"></div></div>`;
    document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.bg = new Canvas(); $('canvas.bg').replaceWith(this.bg.c); this.bg.c.className = 'bg';
    this.panel = $('.panel'); this.ttl = $('.ttl'); this.close = $('.close'); this.cats = $('.cats'); this.pieces = $('.pieces');
    this.det = { ic: $('.det canvas'), nm: $('.det .nm'), ds: $('.det .ds'), tip: $('.det .tip'), nt: $('.det .nt'), need: $('.det .need'), el: $('.det') };
    this.btn = $('button.mk'); this.hint = $('.hint'); this.setHead = $('.sethd');
    this.setBtns = [...root.querySelectorAll('button.set')];
    const B = () => this.g.builds;
    const acts = [() => B().setSnap(!B().snapEnabled), () => B().setStep({ 90: 45, 45: 15, 15: 90 }[B().rotStep]), () => B().setShowStab(!B().showStab)];
    this.setBtns.forEach((el, i) => {
      el.addEventListener('click', () => { acts[i](); this.snd('klikkaus'); this.render(); });
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.snd('naps'); });
    });
    this.close.addEventListener('pointerdown', (e) => { e.preventDefault(); this.g.toggleBuild(false); });
    this.btn.addEventListener('click', () => this.choose());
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
    st.setProperty('--fn', fs(7.6, 12)); st.setProperty('--fb', fs(10.5, 15)); st.setProperty('--fs', fs(6.4, 10.5)); st.setProperty('--ft', fs(10.5, 15));
    this.px = (u) => u * sc + 'px';
    Object.assign(this.panel.style, { width: cw + 'px', height: ch + 'px' });
    this.bg.size(cw, ch); Object.assign(this.bg.c.style, { width: cw + 'px', height: ch + 'px' });
    this.place(this.ttl, 205, 2, 310, 28); this.txt(this.ttl, 'Rakennuspaja', 't', C.tab);
    this.place(this.close, CLOSE_X - 12, CLOSE_Y - 9, 22, 18);
    this.cats.innerHTML = BUILD_CATS.map((n, i) => `<button class="bcat" data-i="${i}" data-f="n">${n}</button>`).join('');
    [...this.cats.children].forEach((el, i) => {
      this.place(el, TAB.x0 + i * (TAB.w + TAB.gap), TAB.y0, TAB.w, TAB.h);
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
      const [x, y] = this.tilePos(i);
      this.place(el, x, y, TILE_W, TILE_H);
      this.iconCv(el.querySelector("canvas"), 52, (TILE_W - 52) / 2, 12);
      this.place(el.querySelector(".bn"), 4, 70, TILE_W - 8, 20);
      this.place(el.querySelector(".bc"), 4, 91, TILE_W - 8, 18);
    });
    this.place(this.det.el, DET.x0 + 12, DET.y0 + 8, DET.x1 - DET.x0 - 24, 200);
    this.iconCv(this.det.ic, 44);
    this.setBtns.forEach((el, i) => this.place(el, DET.x0 + 16, SET_Y[i], DET.x1 - DET.x0 - 32, SET_H));
    this.place(this.setHead, DET.x0 + 16, SET_Y[0] - 17, DET.x1 - DET.x0 - 32, 14);
    this.place(this.btn, BTN.x0, BTN.y0, BTN.x1 - BTN.x0, BTN.y1 - BTN.y0);
    this.place(this.hint, GRID.x0, GRID.y1 + 10, W - GRID.x0 * 2, 15);
    this.paintBg();
  }
  tilePos(i) {
    const local = PIECES.filter((p) => p.cat === PIECES[i].cat).findIndex((p) => p.id === PIECES[i].id);
    return [TILE_X + (local % 4) * (TILE_W + TILE_GAP), TILE_Y + Math.floor(local / 4) * (TILE_H + TILE_GAP)];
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
    for (let i = 0; i < BUILD_CATS.length; i++) run(slot(b, pv, TAB.x0 + i * (TAB.w + TAB.gap), TAB.y0, TAB.w, TAB.h));
    run(panel(b, pv, GRID)); run(panel(b, pv, DET));
    for (const el of this.cards) { const [x, y] = this.tilePos(+el.dataset.i); run(slot(b, pv, x, y, TILE_W, TILE_H)); }
    run(slot(b, pv, DET.x0 + 86, DET.y0 + 12, 48)); run(rule(b, pv, DET.x0 + 15, DET.x1 - 15, DET.y0 + 76, 0, true));
    run(rule(b, pv, DET.x0 + 15, DET.x1 - 15, SET_Y[0] - 22, 0, true));
    for (const y of SET_Y) run(button(b, pv, { x0: DET.x0 + 16, y0: y, x1: DET.x1 - 16, y1: y + SET_H }));
    run(button(b, pv, BTN)); b.flush();
  }
  render() {
    if (!this.open) return;
    const inv = this.g.inv, p = PIECES[this.sel], B = this.g.builds;
    [...this.cats.children].forEach((el, i) => { el.classList.toggle('on', i === this.cat); el.textContent = BUILD_CATS[i]; });
    this.cards.forEach((el, i) => {
      const q = PIECES[i], visible = q.cat === this.cat; el.classList.toggle('off', !visible); el.classList.toggle('sel', i === this.sel);
      if (!visible) return;
      const can = Object.entries(q.cost).every(([k, n]) => inv.count(k) >= n);
      el.classList.toggle('poor', !can);
      this.drawPiece(el.querySelector('canvas'), q.id); this.txt(el.querySelector('.bn'), q.name, 'n', C.text);
      const cost = Object.entries(q.cost).map(([k, n]) => `${n} ${ITEMS[k]?.name || k}`).join(' · ');
      this.txt(el.querySelector('.bc'), cost, 's', can ? C.dim : C.no);
    });
    this.drawPiece(this.det.ic, p.id);
    Object.assign(this.det.ic.style, { position: 'absolute', left: this.px((DET.x1 - DET.x0) / 2 - 22 - 12), top: this.px(4) });
    this.det.nm.style.marginTop = this.px(54); this.det.nm.style.textAlign = 'center'; this.txt(this.det.nm, p.name, 'b', C.text);
    this.det.ds.style.marginTop = this.px(12); this.txt(this.det.ds, p.desc, 'n', C.dim);
    this.det.tip.style.marginTop = this.px(6);
    const stab = NON_STRUCT.includes(p.id) ? 'Ei kantava osa' : STAB_TXT[STONE_IDS.includes(p.id) ? 'stone' : 'wood'];
    this.txt(this.det.tip, `${PLACE_TIPS[p.id] || ''}\n${stab}`, 's', C.head); this.det.tip.style.whiteSpace = 'pre-line';
    this.det.nt.style.marginTop = this.px(8); this.txt(this.det.nt, 'Tarvittavat aineet', 's', C.head); this.det.nt.style.letterSpacing = '.08em';
    this.det.need.innerHTML = Object.entries(p.cost).map(([k, n]) => {
      const have = inv.count(k), ok = have >= n;
      return `<div class="bneed" data-f="n" style="color:${ok ? C.ok : C.no}"><span>${ITEMS[k]?.name || k}</span><b>${have} / ${n}</b></div>`;
    }).join('');
    this.txt(this.setHead, 'Rakennusasetukset', 's', C.head); this.setHead.style.letterSpacing = '.08em';
    const opt = (el, label, val, on) => { el.innerHTML = `<span>${label}</span><b>${val}</b>`; el.dataset.f = 's'; el.classList.toggle('on', on); };
    opt(this.setBtns[0], 'Ruudukkonapsautus', B.snapEnabled ? 'Päällä' : 'Pois', B.snapEnabled);
    opt(this.setBtns[1], 'Kiertoaskel (rulla)', `${B.rotStep}°`, true);
    opt(this.setBtns[2], 'Kantavuusvärit', B.showStab ? 'Näkyvissä' : 'Piilossa', B.showStab);
    this.txt(this.btn, 'Valitse rakennusosa', 't', C.text);
    this.txt(this.hint, 'Vasen asettaa · rulla kiertää · Shift + rulla vaihtaa palaa · Ctrl pohjassa: vapaa sijoitus · X purkaa · tuplaklikkaus valitsee', 's', C.faint);
  }
  choose() {
    const p = PIECES[this.sel]; this.g.buildSel = p.id; this.snd('klikkaus'); this.g.toggleBuild(false);
    this.g.ui.toast(`${p.name} valittu.`, 'myth');
  }
}
