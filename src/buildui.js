// Rakennusvalikko (vasara): samaa tyyliä kuin reppu (invui.js) — savuinen tumma pohja, pronssireunat, hannunvaakuna,
// Cinzel-otsikot. Vasemmalla rakennuspalat ryhmittäin (pikselikuvakkeet), oikealla valitun palan tiedot ja hinta.
import { PIECES, BUILD_CATS, pieceIcon } from './building.js';
import { ITEMS } from './inventory.js';
import { Canvas, pixelize } from './hud.js';
import { panel, rule, slot, closeBtn, button, UI_COLORS as C } from './invui.js';
import { MENU_VOL } from './audio.js';

const W = 480, H = 270;
const LIST = { x0: 40, y0: 30, x1: 300, y1: 240 }, DET = { x0: 310, y0: 30, x1: 440, y1: 240 };
const BTN = { x0: 330, y0: 216, x1: 420, y1: 231 };
const PS = 22, PSTEP = 26, PCOLS = 8, CLOSE_X = W - 16, CLOSE_Y = 11;

export class BuildUI {
  constructor(game) {
    this.g = game; this.open = false; this.sc = 0; this.sel = 0; this.icons = {};
    const root = this.root = document.createElement('div');
    root.id = 'bld'; root.className = 'hidden';
    root.innerHTML = `<div class="panel"><canvas class="bg"></canvas><div class="ttl"></div><div class="close" title="Sulje (Esc)"></div>
      <div class="cats"></div><div class="pieces">${PIECES.map((p, i) => `<div class="slot" data-i="${i}"><canvas class="ic"></canvas></div>`).join('')}</div>
      <div class="det"><canvas class="ic big"></canvas><div class="nm"></div><div class="ds"></div><div class="nt"></div><div class="need"></div></div>
      <button class="mk"></button><div class="hint"></div></div>`;
    document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.bg = new Canvas(); $('canvas.bg').replaceWith(this.bg.c); this.bg.c.className = 'bg';
    this.panel = $('.panel'); this.ttl = $('.ttl'); this.close = $('.close'); this.cats = $('.cats');
    this.slots = [...root.querySelectorAll('.slot')];
    this.det = { ic: $('.det canvas'), nm: $('.det .nm'), ds: $('.det .ds'), nt: $('.det .nt'), need: $('.det .need'), el: $('.det') };
    this.btn = $('button.mk'); this.hint = $('.hint');
    this.slots.forEach((el, i) => {
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.sel !== i) { this.sel = i; this.snd('klikkaus'); this.render(); this.pop(i); } });
      el.addEventListener('dblclick', () => this.choose());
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
  pop(i) { const cv = this.slots[i]?.querySelector('canvas'); if (!cv) return; cv.classList.remove('pop'); void cv.offsetWidth; cv.classList.add('pop'); }

  show(v) {
    this.open = v;
    this.root.classList.toggle('hidden', !v);
    if (v) { this.layout(); this.render(); }
  }

  slotPos(i) {
    const p = PIECES[i];
    let y = LIST.y0 + 8, row = 0;
    for (let c = 0; c < p.cat; c++) y += 13 + Math.ceil(PIECES.filter((q) => q.cat === c).length / PCOLS) * PSTEP;
    const k = PIECES.filter((q, j) => q.cat === p.cat && j < i).length;
    row = Math.floor(k / PCOLS);
    return [LIST.x0 + 10 + (k % PCOLS) * PSTEP, y + 11 + row * PSTEP];
  }
  catY(c) { let y = LIST.y0 + 8; for (let j = 0; j < c; j++) y += 13 + Math.ceil(PIECES.filter((q) => q.cat === j).length / PCOLS) * PSTEP; return y; }

  layout() {
    const cw = Math.floor(Math.min(innerWidth * 0.98, innerHeight * 0.98 * W / H)), sc = cw / W, ch = Math.round(H * sc);
    if (sc === this.sc) return;
    this.sc = sc; this.icons = {};
    const fs = (u, min) => Math.max(min, u * sc).toFixed(1) + 'px', st = this.root.style;
    st.setProperty('--fn', fs(4.3, 10.5)); st.setProperty('--fb', fs(5.2, 11.5)); st.setProperty('--fs', fs(3.4, 9)); st.setProperty('--ft', fs(6.2, 13));
    this.px = (u) => u * sc + 'px';
    Object.assign(this.panel.style, { width: cw + 'px', height: ch + 'px' });
    this.bg.size(cw, ch); Object.assign(this.bg.c.style, { width: cw + 'px', height: ch + 'px' });
    this.place(this.ttl, 140, 1, 200, 16); this.txt(this.ttl, 'Rakentaminen', 't', C.tab);
    this.place(this.close, CLOSE_X - 11, CLOSE_Y - 9, 22, 18);
    this.cats.innerHTML = BUILD_CATS.map((n) => `<div data-f="s">${n}</div>`).join('');
    [...this.cats.children].forEach((el, c) => { this.place(el, LIST.x0 + 10, this.catY(c) + 1, 200, 8); el.style.color = C.head; el.style.letterSpacing = '.14em'; el.style.textTransform = 'uppercase'; });
    this.slots.forEach((el, i) => { const [x, y] = this.slotPos(i); this.place(el, x, y, PS, PS); this.iconCv(el.querySelector('canvas'), 18, 2, 2); el.querySelector('canvas')._k = null; });
    this.place(this.det.el, DET.x0 + 8, DET.y0 + 6, DET.x1 - DET.x0 - 16, BTN.y0 - DET.y0 - 10);
    this.iconCv(this.det.ic, 32);
    this.place(this.btn, BTN.x0, BTN.y0, BTN.x1 - BTN.x0, BTN.y1 - BTN.y0);
    this.place(this.hint, LIST.x0, LIST.y1 + 3, 400, 10);
    this.txt(this.hint, 'Valitse pala ja paina Valitse (tai kaksoisnapsauta) · Esc sulkee', 's', C.faint);
    this.paintBg();
  }

  place(el, x, y, w, h) { Object.assign(el.style, { left: this.px(x), top: this.px(y), width: w != null ? this.px(w) : '', height: h != null ? this.px(h) : '' }); }
  txt(el, s, f = 'n', color = C.text) { el.textContent = s; el.dataset.f = f; el.style.color = color; el.style.textShadow = `0 1px 0 ${C.shadow}, 0 0 2px ${C.shadow}`; }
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
    const b = this.bg, PV = this.sc;
    b.d.fill(0);
    const run = (it) => { while (!it.next().done); };
    run(rule(b, PV, 60, 420, 20, 0, true));
    run(closeBtn(b, PV, CLOSE_X, CLOSE_Y));
    run(panel(b, PV, LIST)); run(panel(b, PV, DET));
    for (let c = 0; c < BUILD_CATS.length; c++) { const y = this.catY(c) + 9.5; run(rule(b, PV, LIST.x0 + 10, LIST.x1 - 10, y)); }
    PIECES.forEach((_, i) => { const [x, y] = this.slotPos(i); run(slot(b, PV, x, y, PS)); });
    run(slot(b, PV, (DET.x0 + DET.x1) / 2 - 19, DET.y0 + 8, 38));
    run(rule(b, PV, DET.x0 + 8, DET.x1 - 8, DET.y0 + 64, 0, true));
    run(button(b, PV, BTN));
    b.flush();
  }

  render() {
    if (!this.open) return;
    const inv = this.g.inv, p = PIECES[this.sel];
    this.slots.forEach((el, i) => { this.drawPiece(el.querySelector('canvas'), PIECES[i].id); el.classList.toggle('sel', i === this.sel); });
    this.drawPiece(this.det.ic, p.id);
    Object.assign(this.det.ic.style, { position: 'absolute', left: this.px((DET.x1 - DET.x0) / 2 - 16 - 8), top: this.px(5) });
    this.det.nm.style.marginTop = this.px(40); this.txt(this.det.nm, p.name, 'b', C.text); this.det.nm.style.textAlign = 'center';
    this.txt(this.det.ds, p.desc, 'n', C.dim); this.det.ds.style.marginTop = this.px(16);
    this.txt(this.det.nt, 'Tarvitaan', 's', C.head); this.det.nt.style.marginTop = this.px(6); this.det.nt.style.letterSpacing = '.14em'; this.det.nt.style.textTransform = 'uppercase';
    const can = Object.entries(p.cost).every(([k, n]) => inv.count(k) >= n);
    this.det.need.innerHTML = Object.entries(p.cost).map(([k, n]) => {
      const have = inv.count(k), ok = have >= n;
      return `<div data-f="n" style="color:${ok ? C.ok : C.no}">${ITEMS[k]?.name || k} <span style="color:${C.dim}">${have} / ${n}</span></div>`;
    }).join('');
    this.btn.disabled = false;
    this.txt(this.btn, 'Valitse', 't', can ? '#f0d8a8' : '#b89a78');
    this.btn.dataset.f = 's';
  }

  choose() {
    const p = PIECES[this.sel];
    this.g.buildSel = p.id;
    this.snd('klikkaus');
    this.g.toggleBuild(false);
    this.g.ui.toast(`Valittu: ${p.name}. Rakenna hiiren vasemmalla (vasara kädessä), R kääntää, X purkaa, oikea avaa valikon.`, 'myth');
  }
}
