// Rakentaminen (rakennusvalikko): osastot välilehtinä, palat kuvakeruutuina, asetukset työkalurivinä ja oikealla
// valitun palan tekninen kortti: mittapiirros tuohelle (edestä ja ylhäältä, mitat metreinä), kiinnitys, kantavuus
// ja aineet. Alareunassa vaihtuva vanhan kansan rakentamisuskomus. Pikselitaide ja savun/pronssin tyyli kuten
// pelin muissa valikoissa.
import * as THREE from 'three';
import { PIECES, BUILD_CATS, BUILD_LORE, pieceIcon, WOOD, pieceWood } from './building.js';
import { BP } from './builds.js';
import { ITEMS } from './inventory.js';
import { Canvas, pixelize } from './hud.js';
import { panel, rule, slot, closeBtn, button, UI_COLORS as C } from './invui.js';
import { MENU_VOL } from './audio.js';

const W = 720, H = 410;
const TAB = { x0: 24, y0: 40, w: 84.4, gap: 5, h: 28 };
const GRID = { x0: 24, y0: 76, x1: 466, y1: 318 };
const TOOL = { x0: 24, y0: 326, w: 143.3, gap: 6, h: 26 };
const DET = { x0: 476, y0: 40, x1: 696, y1: 374 };
const PLAN = { x0: DET.x0 + 12, y0: 84, w: 196, h: 104 };
const CLOSE_X = W - 17, CLOSE_Y = 15;
const TILE_W = 100, TILE_H = 104, TILE_GAP = 8, TILE_X = GRID.x0 + 9, TILE_Y = GRID.y0 + 10;
const BTN = { x0: DET.x0 + 16, y0: 340, x1: DET.x1 - 16, y1: 366 };

const SNAP_TXT = { floor: 'Ruudun keskelle', wall: 'Ruudun reunalle', post: 'Ruudun kulmaan', item: 'Vapaa · 0,5 m ruudukko' };
const NON_STRUCT = ['tyopenkki', 'arkku', 'vuode', 'nuotio'];
// kantavuus kerroksina / ulokepaloina puulaadun menetyksistä (builds.js computeStab)
const stabOf = (p) => { const w = WOOD[pieceWood(p)]; return { up: Math.floor(1 / w.v + 1e-6), out: Math.floor(1 / w.h + 1e-6), mat: w.name }; };
const fmt = (v) => v.toFixed(1).replace('.', ',');

// Palan mittapiirros: mallin laatikoiden särmät ortografisesti (edestä x–y, ylhäältä x–z)
const DUMMY = new Proxy({}, { get: () => new THREE.MeshBasicMaterial() });
const planCache = {};
function planOf(id) {
  if (planCache[id]) return planCache[id];
  const root = new THREE.Group();
  for (const m of BP[id].make(DUMMY)) root.add(m);
  root.updateMatrixWorld(true);
  const edges = [], lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  root.traverse((m) => {
    if (!m.isMesh) return;
    const g = m.geometry; g.computeBoundingBox(); const b = g.boundingBox;
    const P = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld));
    for (const p of P) { lo.min(p); hi.max(p); }
    for (const [a, c] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) edges.push([P[a], P[c]]);
  });
  return (planCache[id] = { edges, lo, hi });
}

export class BuildUI {
  constructor(game) {
    this.g = game; this.open = false; this.sc = 0; this.sel = 0; this.cat = 0; this.icons = {}; this.lore = 0;
    const root = this.root = document.createElement('div');
    root.id = 'bld'; root.className = 'hidden';
    root.innerHTML = `<div class="panel"><canvas class="bg"></canvas><div class="ttl"></div><div class="close" title="Sulje (Esc)"></div>
      <div class="cats"></div><div class="pieces"></div>
      <div class="det"><div class="nm"></div><div class="sub"></div><div class="pv"><canvas class="plan"></canvas><canvas class="v3d"></canvas><div class="vtog"><button data-m="0">Mittakuva</button><button data-m="1">3D</button></div></div><div class="ds"></div><div class="spec"></div><div class="nt"></div><div class="need"></div></div>
      <button class="set"></button><button class="set"></button><button class="set"></button><button class="mk"></button><div class="hint"></div></div>`;
    document.body.appendChild(root);
    const $ = (q) => root.querySelector(q);
    this.bg = new Canvas(); $('canvas.bg').replaceWith(this.bg.c); this.bg.c.className = 'bg';
    this.panel = $('.panel'); this.ttl = $('.ttl'); this.close = $('.close'); this.cats = $('.cats'); this.pieces = $('.pieces');
    this.det = { el: $('.det'), nm: $('.det .nm'), sub: $('.det .sub'), plan: $('.det .plan'), v3d: $('.det .v3d'), pv: $('.det .pv'), ds: $('.det .ds'), spec: $('.det .spec'), nt: $('.det .nt'), need: $('.det .need') };
    this.btn = $('button.mk'); this.hint = $('.hint');
    // mittakuva / pyörivä 3D-malli (valinta muistetaan)
    this.view = +(localStorage.getItem('saraja-build-view') || 0);
    root.querySelectorAll('.vtog button').forEach((b) => b.addEventListener('click', () => {
      this.view = +b.dataset.m; try { localStorage.setItem('saraja-build-view', this.view); } catch { /* */ }
      this.snd('klikkaus'); this.render();
    }));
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
  show(v) {
    this.open = v; this.root.classList.toggle('hidden', !v);
    if (v) {
      const cur = PIECES.findIndex((p) => p.id === this.g.buildSel);
      if (cur >= 0) { this.sel = cur; this.cat = PIECES[cur].cat; }
      this.lore = Math.floor(Math.random() * BUILD_LORE.length);
      this.layout(); this.render();
    }
  }
  place(el, x, y, w, h) { Object.assign(el.style, { left: this.px(x), top: this.px(y), width: w != null ? this.px(w) : '', height: h != null ? this.px(h) : '' }); }
  txt(el, s, f = 'n', color = C.text) { el.textContent = s; el.dataset.f = f; el.style.color = color; el.style.textShadow = `0 1px 0 ${C.shadow}, 0 0 2px ${C.shadow}`; }

  layout() {
    const cw = Math.floor(Math.min(innerWidth * 0.98, innerHeight * 0.98 * W / H)), sc = cw / W, ch = Math.round(H * sc);
    if (sc === this.sc) return;
    this.sc = sc; this.icons = {};
    const fs = (u, min) => Math.max(min, u * sc).toFixed(1) + 'px', st = this.root.style;
    st.setProperty('--fn', fs(7.4, 12)); st.setProperty('--fb', fs(10.5, 15)); st.setProperty('--fs', fs(6.2, 10.5)); st.setProperty('--ft', fs(11, 16));
    this.px = (u) => u * sc + 'px';
    Object.assign(this.panel.style, { width: cw + 'px', height: ch + 'px' });
    this.bg.size(cw, ch); Object.assign(this.bg.c.style, { width: cw + 'px', height: ch + 'px' });
    this.place(this.ttl, 205, 2, 310, 28); this.txt(this.ttl, 'Rakentaminen', 't', C.tab);
    this.place(this.close, CLOSE_X - 12, CLOSE_Y - 9, 22, 18);
    // osastot: kuvake (osaston ensimmäinen pala) ja nimi
    this.cats.innerHTML = BUILD_CATS.map((n, i) => `<button class="bcat" data-i="${i}"><canvas class="ic"></canvas><span data-f="n">${n}</span></button>`).join('');
    [...this.cats.children].forEach((el, i) => {
      this.place(el, TAB.x0 + i * (TAB.w + TAB.gap), TAB.y0, TAB.w, TAB.h);
      const cv = el.querySelector('canvas'); this.iconCv(cv, 16); this.drawPiece(cv, PIECES.find((p) => p.cat === i).id);
      el.addEventListener('click', () => { if (this.cat !== i) { this.cat = i; this.sel = PIECES.findIndex((p) => p.cat === i); this.snd('klikkaus'); this.render(); } });
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.snd('naps'); });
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
      this.iconCv(el.querySelector('canvas'), 48, (TILE_W - 48) / 2, 9);
      this.place(el.querySelector('.bn'), 4, 62, TILE_W - 8, 18);
      this.place(el.querySelector('.bc'), 4, 81, TILE_W - 8, 16);
    });
    this.setBtns.forEach((el, i) => this.place(el, TOOL.x0 + i * (TOOL.w + TOOL.gap), TOOL.y0, TOOL.w, TOOL.h));
    this.place(this.det.el, DET.x0 + 12, DET.y0 + 6, DET.x1 - DET.x0 - 24, 296);
    const pc = this.det.plan, n = Math.round(PLAN.w * sc * Math.min(2, devicePixelRatio || 1));
    pc.width = n; pc.height = Math.round(n * PLAN.h / PLAN.w);
    Object.assign(pc.style, { width: this.px(PLAN.w), height: this.px(PLAN.h) });
    Object.assign(this.det.pv.style, { width: this.px(PLAN.w), height: this.px(PLAN.h) });
    Object.assign(this.det.v3d.style, { width: this.px(PLAN.w), height: this.px(PLAN.h) });
    this.r3d?.setSize(this.px(PLAN.w).replace('px', '') | 0, this.px(PLAN.h).replace('px', '') | 0, false);
    this.place(this.btn, BTN.x0, BTN.y0, BTN.x1 - BTN.x0, BTN.y1 - BTN.y0);
    this.place(this.hint, GRID.x0, DET.y1 + 9, W - GRID.x0 * 2, 16);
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
    for (const el of this.cards) { if (PIECES[+el.dataset.i].cat !== this.cat) continue; const [x, y] = this.tilePos(+el.dataset.i); run(slot(b, pv, x, y, TILE_W, TILE_H)); }
    this.bgCat = this.cat;
    for (let i = 0; i < 3; i++) { const x = TOOL.x0 + i * (TOOL.w + TOOL.gap); run(button(b, pv, { x0: x, y0: TOOL.y0, x1: x + TOOL.w, y1: TOOL.y0 + TOOL.h })); }
    run(slot(b, pv, PLAN.x0 - 2, PLAN.y0 - 2, PLAN.w + 4, PLAN.h + 4));
    run(rule(b, pv, DET.x0 + 15, DET.x1 - 15, BTN.y0 - 9, 0, true));
    run(button(b, pv, BTN)); b.flush();
  }

  // mittapiirros tuohelle: piirustusruudukko 0,5 m, edestä ja ylhäältä, mittaviivat ja -luvut
  drawPlan(id) {
    const cv = this.det.plan, g = cv.getContext('2d'), w = cv.width, h = cv.height, u = w / PLAN.w;
    if (cv._k === id + w) return;
    cv._k = id + w;
    // tuohipohja: vaalea, vaakasuorat tummat korkkiraot (lenttisellit) ja hento varjo reunoilla
    g.fillStyle = '#e6dcc4'; g.fillRect(0, 0, w, h);
    let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(70,52,34,${0.12 + r() * 0.2})`; g.fillRect(r() * w, r() * h, (4 + r() * 14) * u, (0.6 + r() * 0.6) * u); }
    const vg = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(70,46,24,.35)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    const P = planOf(id), lo = P.lo, hi = P.hi, dx = hi.x - lo.x, dy = hi.y - lo.y, dz = hi.z - lo.z;
    const boxW = 76 * u, boxH = 70 * u, k = Math.min(boxW / Math.max(dx, dz, 0.5), boxH / Math.max(dy, dz, 0.5));
    const views = [
      { cx: 52 * u, cy: 52 * u, a: (p) => p.x, b: (p) => p.y, da: dx, db: dy, la: lo.x, lb: lo.y, name: 'EDESTÄ' },
      { cx: 146 * u, cy: 52 * u, a: (p) => p.x, b: (p) => p.z, da: dx, db: dz, la: lo.x, lb: lo.z, name: 'YLHÄÄLTÄ' },
    ];
    const ink = 'rgba(58,36,20,', font = (q) => `600 ${Math.round(q * u)}px 'EB Garamond', Georgia, serif`;
    for (const V of views) {
      const x0 = V.cx - V.da * k / 2, y1 = V.cy + V.db * k / 2;
      const X = (a) => x0 + (a - V.la) * k, Y = (b) => y1 - (b - V.lb) * k;
      // 0,5 m:n ruudukko
      g.strokeStyle = ink + '.12)'; g.lineWidth = Math.max(1, u * 0.4); g.beginPath();
      for (let q = 0; q <= Math.ceil(V.da / 0.5); q++) { g.moveTo(X(V.la + q * 0.5), Y(V.lb) + 2 * u); g.lineTo(X(V.la + q * 0.5), Y(V.lb + V.db) - 2 * u); }
      for (let q = 0; q <= Math.ceil(V.db / 0.5); q++) { g.moveTo(X(V.la) - 2 * u, Y(V.lb + q * 0.5)); g.lineTo(X(V.la + V.da) + 2 * u, Y(V.lb + q * 0.5)); }
      g.stroke();
      // särmät
      g.strokeStyle = ink + '.9)'; g.lineWidth = Math.max(1, u * 0.7); g.lineCap = 'round'; g.beginPath();
      for (const [p, q] of P.edges) { g.moveTo(X(V.a(p)), Y(V.b(p))); g.lineTo(X(V.a(q)), Y(V.b(q))); }
      g.stroke();
      // mittaviivat: leveys alle, korkeus/syvyys vasemmalle
      g.strokeStyle = ink + '.7)'; g.fillStyle = ink + '.95)'; g.lineWidth = Math.max(1, u * 0.45);
      const ya = Y(V.lb) + 7 * u, xa = X(V.la) - 7 * u;
      const tick = (x1, y1_, x2, y2) => { g.beginPath(); g.moveTo(x1, y1_); g.lineTo(x2, y2); g.stroke(); };
      tick(X(V.la), ya, X(V.la + V.da), ya); tick(X(V.la), ya - 2 * u, X(V.la), ya + 2 * u); tick(X(V.la + V.da), ya - 2 * u, X(V.la + V.da), ya + 2 * u);
      tick(xa, Y(V.lb), xa, Y(V.lb + V.db)); tick(xa - 2 * u, Y(V.lb), xa + 2 * u, Y(V.lb)); tick(xa - 2 * u, Y(V.lb + V.db), xa + 2 * u, Y(V.lb + V.db));
      g.font = font(6.2); g.textAlign = 'center'; g.textBaseline = 'top';
      g.fillText(fmt(V.da) + ' m', (X(V.la) + X(V.la + V.da)) / 2, ya + 1.5 * u);
      g.save(); g.translate(xa - 2 * u, (Y(V.lb) + Y(V.lb + V.db)) / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'bottom'; g.fillText(fmt(V.db) + ' m', 0, 0); g.restore();
      g.font = font(5.4); g.textBaseline = 'top'; g.fillStyle = ink + '.6)'; g.fillText(V.name, V.cx, 3 * u);
    }
  }

  render() {
    if (!this.open) return;
    const inv = this.g.inv, p = PIECES[this.sel], B = this.g.builds;
    if (this.bgCat !== this.cat) this.paintBg();   // ruutujen kehykset vain valitun osaston paloille
    [...this.cats.children].forEach((el, i) => el.classList.toggle('on', i === this.cat));
    this.cards.forEach((el, i) => {
      const q = PIECES[i], visible = q.cat === this.cat; el.classList.toggle('off', !visible); el.classList.toggle('sel', i === this.sel);
      if (!visible) return;
      const can = Object.entries(q.cost).every(([k, n]) => inv.count(k) >= n);
      el.classList.toggle('poor', !can);
      this.drawPiece(el.querySelector('canvas'), q.id); this.txt(el.querySelector('.bn'), q.name, 'n', C.text);
      this.txt(el.querySelector('.bc'), Object.entries(q.cost).map(([k, n]) => `${n} ${ITEMS[k]?.name || k}`).join(' · '), 's', can ? C.dim : C.no);
    });
    // tekninen kortti
    const D = this.det, bp = BP[p.id], struct = !NON_STRUCT.includes(p.id), S = stabOf(p);
    this.txt(D.nm, p.name, 'b', C.text);
    const P = planOf(p.id), dims = `${fmt(P.hi.x - P.lo.x)} × ${fmt(P.hi.z - P.lo.z)} × ${fmt(P.hi.y - P.lo.y)} m`;
    this.txt(D.sub, `${BUILD_CATS[p.cat]}  ·  ${struct ? S.mat : 'Kaluste · ' + S.mat}  ·  ${dims}`, 's', C.faint);
    D.pv.style.marginTop = this.px(5);
    this.drawPlan(p.id);
    D.plan.style.visibility = this.view ? 'hidden' : ''; D.v3d.style.visibility = this.view ? '' : 'hidden';
    D.pv.querySelectorAll('.vtog button').forEach((b) => b.classList.toggle('on', +b.dataset.m === this.view));
    if (this.view) this.start3d(p.id);
    D.ds.style.marginTop = this.px(5); this.txt(D.ds, p.desc, 'n', C.dim); D.ds.style.fontStyle = 'italic';
    const sp = p.spec || {};
    const pips = (v, max = 5) => `<i class="pips">${Array.from({ length: max }, (_, j) => `<u class="${j < v ? 'on' : ''}"></u>`).join('')}</i>`;
    const row = (a, b) => `<div class="srow"><span>${a}</span><b>${b}</b></div>`;
    const kg = (v) => v >= 1000 ? `${fmt(v / 1000)} t` : `${v} kg`;
    D.spec.innerHTML = (struct && sp.kanto ? row('Kantokyky', `${kg(sp.kanto)} ${pips(Math.min(5, Math.ceil(Math.log10(sp.kanto / 30) * 2)))}`) +
        row('Kantaa ylöspäin', `${S.up} kerrosta · ${S.up * 2} m`) + row('Kantaa ulokkeena', `${S.out} palaa · ${S.out * 2} m`) : row('Kantavuus', 'Ei kantava osa')) +
      row('Sään kesto', pips(sp.saa || 0)) + row('Lujuus', pips(sp.luja || 0)) + row('Käyttöikä', sp.ika || '–');
    D.spec.dataset.f = 's'; D.spec.style.marginTop = this.px(5);
    D.nt.style.marginTop = this.px(6); this.txt(D.nt, 'Tarvittavat aineet', 's', C.head);
    D.need.innerHTML = Object.entries(p.cost).map(([k, n]) => {
      const have = inv.count(k), ok = have >= n;
      return `<div class="bneed" data-f="n" style="color:${ok ? '#8fdc6a' : '#ec5f4a'}"><span>${ok ? '✔' : '✘'} ${ITEMS[k]?.name || k}</span><b>[${have}/${n}]</b></div>`;
    }).join('');
    // työkalurivi
    const opt = (el, label, val, on) => { el.innerHTML = `<span>${label}</span><b>${val}</b>`; el.dataset.f = 's'; el.classList.toggle('on', on); };
    opt(this.setBtns[0], 'Ruudukko', B.snapEnabled ? 'Päällä' : 'Pois', B.snapEnabled);
    opt(this.setBtns[1], 'Kiertoaskel', `${B.rotStep}°`, true);
    opt(this.setBtns[2], 'Kantavuusvärit', B.showStab ? 'Näkyvissä' : 'Piilossa', B.showStab);
    this.txt(this.btn, 'Rakenna', 't', C.text);
    this.hint.innerHTML = `<span><span class="ornament"></span>${BUILD_LORE[this.lore % BUILD_LORE.length]}<span class="ornament"></span></span>`;
    this.hint.dataset.f = 's'; this.hint.style.color = C.dim;
  }
  // pyörivä 3D-malli: oma pieni renderöijä (luodaan ensimmäisellä käyttökerralla), pyörii valikon ollessa auki
  start3d(id) {
    const cv = this.det.v3d;
    if (!this.r3d) {
      this.r3d = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
      this.r3d.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      this.r3d.outputColorSpace = THREE.SRGBColorSpace;
      this.s3d = new THREE.Scene();
      this.s3d.add(new THREE.HemisphereLight(0xfff1d6, 0x3a2c1e, 1.6));
      const sun = new THREE.DirectionalLight(0xffe2b0, 2.2); sun.position.set(3, 5, 4); this.s3d.add(sun);
      this.c3d = new THREE.PerspectiveCamera(30, PLAN.w / PLAN.h, 0.1, 100);
    }
    this.r3d.setSize(PLAN.w * this.sc | 0, PLAN.h * this.sc | 0, false);
    if (this.m3dId !== id) {
      if (this.m3d) this.s3d.remove(this.m3d);
      const o = this.g.builds.build(id), box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
      const pivot = new THREE.Group(); o.position.sub(c); pivot.add(o); this.s3d.add(pivot);
      this.m3d = pivot; this.m3dId = id;
      // sovitus: pallosäde näkökenttään (fov 30°) pienellä marginaalilla
      const r = sz.length() / 2, d = r / Math.sin(THREE.MathUtils.degToRad(15)) * 1.05;
      this.c3d.position.set(0, d * 0.22, d * 0.975); this.c3d.lookAt(0, 0, 0);
    }
    if (this.raf) return;
    let last = performance.now();
    const loop = (t) => {
      if (!this.open || !this.view) { this.raf = 0; return; }
      this.m3d.rotation.y += (t - last) / 1000 * 0.7; last = t;
      this.r3d.render(this.s3d, this.c3d);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  choose() {
    const p = PIECES[this.sel]; this.g.buildSel = p.id; this.snd('klikkaus'); this.g.toggleBuild(false);
    this.g.ui.toast(`${p.name} valittu.`, 'myth');
  }
}
