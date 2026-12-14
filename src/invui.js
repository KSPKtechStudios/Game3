// Inventaarioikkuna (Tab): vasemmalla reppu (3 riviä + pikavalikko alarivinä), oikealla pieni valmistus.
// Pohja on parkittua nahkaa: ommellut reunat, pronssihelat kulmissa ja tuohinauhat otsikoina. Se piirretään
// proseduraalisesti pikselitaiteena samalla tavalla kuin elinvoimapalkit (hud.js); esineet, tekstit ja
// animaatiot ovat DOM-elementtejä pohjan päällä.
//
// Siirtely: napsautus valitsee esineen (se ponnahtaa ja välkkyy hennosti) ja toinen napsautus vie sen ruutuun
// (tyhjään siirtyy, samaan esineeseen pinoutuu, muuten vaihtaa paikkaa). Painike pohjassa raahaaminen siirtää
// esineen vetämällä. Shift+napsautus on pikasiirto pikavalikon ja repun välillä. Numeronäppäin kursorin ollessa
// ruudun päällä vaihtaa esineen kyseiseen pikavalikon paikkaan.
import { ITEMS, RECIPES, HOTBAR_N } from './inventory.js';
import { clamp, mixc, sstep, hash, fbm, shade, normalOf, Canvas, pixelize, bronzeCol } from './hud.js';

// asettelu yksiköissä (K CSS-pikseliä / yksikkö kuten HUDissa)
const PW = 352, PH = 156;          // koko ikkuna
const LW = 226, RX = 234;          // vasen paneeli 0..LW, oikea RX..PW
const S = 22, STEP = 25, GX = 14.5;
const ROWY = [26, 51, 76], HBY = 109, SEPY = 103.5;
const REC_Y = 25, REC_H = 17;

function slotPos(i) {
  if (i < HOTBAR_N) return [GX + i * STEP, HBY];
  const j = i - HOTBAR_N;
  return [GX + (j % 8) * STEP, ROWY[(j / 8) | 0]];
}

// ---------- pohjan piirto ----------
function roundRectSD(u, v, x0, y0, x1, y1, r) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, qx = Math.abs(u - cx) - (x1 - x0) / 2 + r, qy = Math.abs(v - cy) - (y1 - y0) / 2 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function paintLeather(b, P, x0, y0, x1, y1, seed) {
  const sd = (u, v) => roundRectSD(u, v, x0, y0, x1, y1, 4);
  const roll = (u, v) => sstep(0, 1.8, -sd(u, v));   // pyöristetty reuna
  b.paint(P, x0 - 1, y0 - 1, x1 + 1, y1 + 1, (u, v, e) => {
    const d = -sd(u, v);
    if (d < -e) return null;
    // nahka: laikukas sävy, huokoset ja rypyt
    const mot = fbm(u * 0.08 + seed, v * 0.1, 3), pore = fbm(u * 2.2, v * 2.2, 2);
    const wr = 1 - sstep(0, 0.045, Math.abs(fbm(u * 0.05 + seed * 3, v * 0.16, 3) - 0.5));
    let c = mixc([78, 48, 28], [134, 88, 52], mot);
    c = c.map((x) => x * (0.88 + 0.2 * pore) * (1 - 0.16 * wr));
    c = c.map((x) => x * (0.72 + 0.28 * sstep(0, 9, d)));       // reunat tummempia
    const n = normalOf(roll, u, v, e, 1.2);
    c = shade(c, n[0], n[1], n[2], 0.1, 10, 0.55);
    if (d < 0.6) c = c.map((x) => x * 0.42);
    // ommel: katkoviiva 3,2 yksikön päässä reunasta
    const sd2 = Math.abs(d - 3.3);
    if (sd2 < 0.42) {
      const horiz = Math.min(v - y0, y1 - v) < Math.min(u - x0, x1 - u);
      const along = ((horiz ? u : v) % 2.6 + 2.6) % 2.6;
      if (along < 1.55) c = shade([222, 198, 152], 0, horiz ? (v - y0 < y1 - v ? -1 : 1) * (d - 3.3) : 0, 0.9, 0.15, 12, 0.5);
      else if (along < 1.95) c = c.map((x) => x * 0.45);   // reikä
    }
    // pronssihelat kulmissa: kolmio ja niitti
    for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
      const lu = (u - cx) * sx, lv = (v - cy) * sy;
      if (lu < 0 || lv < 0 || lu + lv > 9.5) continue;
      const hh = (a, bb) => { const q = Math.min(a, bb, 9.5 - a - bb); return sstep(0, 1.2, q); };
      const hn = normalOf((uu, vv) => hh((uu - cx) * sx, (vv - cy) * sy), u, v, e, 1.0);
      let bc = shade(bronzeCol(u, v, 0.6), hn[0], hn[1], hn[2], 0.7, 28);
      const rd = Math.hypot(lu - 2.9, lv - 2.9);
      if (rd < 1.0) { const nz = Math.sqrt(1 - rd * rd); bc = shade(bronzeCol(u, v, 0.8), (lu - 2.9) * sx, (lv - 2.9) * sy, nz, 0.9, 36); }
      if (Math.abs(lu + lv - 9.5) < 0.5) bc = bc.map((x) => x * 0.5);
      return [...bc, 1];
    }
    return [...c, clamp(d / e + 0.5)];
  });
}

function paintBark(b, P, x0, y0, x1, y1) {   // tuohinauha otsikolle: vaalea, vaakasuorat lentisolut, käpertyneet reunat
  b.paint(P, x0 - 1, y0 - 1, x1 + 1, y1 + 1, (u, v, e) => {
    const rag = (fbm(v * 0.9, u * 0.05, 2) - 0.5) * 1.6;
    const dl = u - x0 - rag, dr = x1 - u + rag, dt = v - y0, db = y1 - v, d = Math.min(dl, dr, dt, db);
    if (d < -e) return null;
    let c = mixc([206, 196, 172], [240, 234, 218], fbm(u * 0.4, v * 1.6, 3));
    // lentisolut: harvat, pitkät ja ohuet vaakaviirut
    const cu = Math.floor(u / 7), cv = Math.floor(v / 2.6);
    const mid = Math.abs(u - (x0 + x1) / 2) < (x1 - x0) * 0.3;   // otsikkotekstin kohta pidetään puhtaana
    if (!mid && hash(cu, cv) < 0.45) {
      const lx = u / 7 - cu, ly = v / 2.6 - cv;
      if (Math.abs(ly - 0.5) < 0.12 && lx > 0.1 && lx < 0.25 + hash(cu + 7, cv) * 0.6) c = mixc(c, [92, 74, 60], 0.55);
    }
    const t = (v - y0) / (y1 - y0);
    c = c.map((x) => x * (0.8 + 0.3 * Math.sin(t * Math.PI) - (t > 0.82 ? (t - 0.82) * 1.4 : 0)));   // käpristyneet reunat
    if (d < 0.55) c = c.map((x) => x * 0.5);
    return [...c, clamp(d / e + 0.5)];
  });
}

function paintSlot(b, P, x0, y0, s) {   // ruutu: nahkaan painettu syvennys
  b.paint(P, x0 - 1, y0 - 1, x0 + s + 1, y0 + s + 1, (u, v, e) => {
    const d = -roundRectSD(u, v, x0, y0, x0 + s, y0 + s, 1.4);
    if (d < -0.9) return null;
    if (d < 0) {   // reunus: yläreuna ja vasen tummia, ala ja oikea valoa saavia
      const lit = (u - x0 > s / 2 ? 1 : 0) + (v - y0 > s / 2 ? 1 : 0);
      return lit === 2 ? [176, 128, 84, 0.5] : lit === 0 ? [20, 12, 6, 0.55] : [80, 52, 30, 0.3];
    }
    const top = Math.min(u - x0, v - y0);
    const sh = 0.55 + 0.45 * sstep(0, 2.2, top);
    const c = mixc([30, 20, 12], [46, 31, 19], fbm(u * 0.9, v * 0.9, 2)).map((x) => x * sh);
    return [...c, 0.92];
  });
}

function paintStitchLine(b, P, x0, x1, y) {
  b.paint(P, x0, y - 1, x1, y + 1, (u, v) => {
    if (Math.abs(v - y) > 0.42) return null;
    const along = ((u % 2.6) + 2.6) % 2.6;
    if (along < 1.55) return [...shade([214, 190, 146], 0, (v - y) * 2, 0.9, 0.15, 12, 0.5), 1];
    if (along < 1.95) return [30, 18, 10, 0.6];
    return null;
  });
}

export class InvUI {
  constructor(game) {
    this.g = game;
    this.open = false; this.sel = null; this.press = null; this.drag = null; this.hover = null; this.recipe = 0; this.ver = -1; this.K = 0;
    const root = this.root = document.createElement('div');
    root.id = 'inv';
    root.className = 'hidden';
    root.innerHTML = `<div class="panel"><canvas class="bg"></canvas><div class="slots"></div>
      <div class="ttl" data-x="0" data-w="${LW}">Reppu</div><div class="ttl" data-x="${RX}" data-w="${PW - RX}">Valmistus</div>
      <div class="desc"></div><div class="recs"></div><div class="rname"></div><div class="rneed"></div>
      <button class="craft">Valmista</button><button class="close" title="Sulje (Tab)">✕</button></div>
      <div class="ghost"><canvas></canvas><span class="n"></span></div>`;
    document.body.appendChild(root);
    this.panel = root.querySelector('.panel');
    this.bg = new Canvas(); root.querySelector('canvas.bg').replaceWith(this.bg.c); this.bg.c.className = 'bg';
    this.slotBox = root.querySelector('.slots');
    this.ghost = root.querySelector('.ghost');
    this.slots = [];
    for (let i = 0; i < 32; i++) {
      const el = document.createElement('div');
      el.className = 'slot' + (i < HOTBAR_N ? ' hb' : '');
      el.dataset.i = i;
      el.innerHTML = `<canvas></canvas><span class="n"></span>${i < HOTBAR_N ? `<span class="hk">${i + 1}</span>` : ''}`;
      this.slotBox.appendChild(el);
      this.slots.push({ el, cv: el.querySelector('canvas'), n: el.querySelector('.n'), key: '' });
    }
    this.recBox = root.querySelector('.recs');
    this.recs = RECIPES.map((r, i) => {
      const el = document.createElement('div');
      el.className = 'rec';
      el.innerHTML = `<canvas></canvas><span class="nm">${ITEMS[r.out].name}</span>${r.n > 1 ? `<span class="q">×${r.n}</span>` : ''}`;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.recipe = i; this.render(true); this.g.sfx.tone?.(540, 0.04, 'triangle', 0.08); });
      this.recBox.appendChild(el);
      return { el, cv: el.querySelector('canvas'), r };
    });
    this.desc = root.querySelector('.desc');
    this.rname = root.querySelector('.rname');
    this.rneed = root.querySelector('.rneed');
    this.btn = root.querySelector('.craft');
    this.btn.addEventListener('click', () => this.craft());
    root.querySelector('.close').addEventListener('click', () => this.g.toggleInventory(false));
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    root.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });

    this.slotBox.addEventListener('pointerdown', (e) => this.down(e));
    addEventListener('pointermove', (e) => this.moveP(e));
    addEventListener('pointerup', (e) => this.up(e));
    addEventListener('pointercancel', () => this.endDrag(true));
  }

  get inv() { return this.g.inv; }
  get hud() { return this.g.ui.hud; }

  show(v) {
    this.open = v;
    this.root.classList.toggle('hidden', !v);
    this.endDrag(true);
    this.sel = null; this.hover = null;
    if (v) { this.layout(); this.render(true); }
  }

  // mitoitus HUDin skaalasta; pohja piirretään uudelleen vain kun skaala muuttuu
  layout() {
    const K = this.hud.K, P = this.hud.P;
    if (K === this.K && P === this.P) return;
    this.K = K; this.P = P;
    const px = (u) => u * K + 'px';
    Object.assign(this.panel.style, { width: px(PW), height: px(PH) });
    const b = this.bg;
    b.size(Math.round(PW * K), Math.round(PH * K));
    b.c.style.width = px(PW); b.c.style.height = px(PH);
    paintLeather(b, K, 0, 0, LW, PH, 3);
    paintLeather(b, K, RX, 0, PW, PH, 9);
    paintBark(b, K, 12, 6, LW - 12, 19);
    paintBark(b, K, RX + 12, 6, PW - 12, 19);
    for (let i = 0; i < 32; i++) { const [x, y] = slotPos(i); paintSlot(b, K, x, y, S); }
    paintStitchLine(b, K, GX - 2, LW - GX + 2, SEPY);
    paintStitchLine(b, K, RX + 8, PW - 8, 99);
    pixelize(b.d, b.w, 0, 0, b.w, b.h, true);
    b.flush();
    for (const t of this.root.querySelectorAll('.ttl')) Object.assign(t.style, { left: px(+t.dataset.x), width: px(+t.dataset.w), top: px(6), height: px(13), fontSize: px(6.6), lineHeight: px(13) });
    this.slots.forEach((s, i) => {
      const [x, y] = slotPos(i);
      Object.assign(s.el.style, { left: px(x), top: px(y), width: px(S), height: px(S) });
      s.cv.width = s.cv.height = Math.round(18 * P);
      Object.assign(s.cv.style, { width: px(18), height: px(18), left: px(2), top: px(2) });
      s.n.style.fontSize = px(6); s.key = '';
      const hk = s.el.querySelector('.hk'); if (hk) hk.style.fontSize = px(4.4);
    });
    const gcv = this.ghost.querySelector('canvas');
    gcv.width = gcv.height = Math.round(18 * P);
    Object.assign(gcv.style, { width: px(18), height: px(18) });
    this.ghost.querySelector('.n').style.fontSize = px(6);
    Object.assign(this.desc.style, { left: px(GX), top: px(136), width: px(LW - 2 * GX), height: px(14), fontSize: px(5.6) });
    this.recs.forEach((r, i) => {
      Object.assign(r.el.style, { left: px(RX + 8), top: px(REC_Y + i * REC_H), width: px(PW - RX - 16), height: px(REC_H - 2), fontSize: px(6.4) });
      r.cv.width = r.cv.height = Math.round(13 * P);
      Object.assign(r.cv.style, { width: px(13), height: px(13) });
      const g = r.cv.getContext('2d'); g.clearRect(0, 0, r.cv.width, r.cv.height); g.imageSmoothingEnabled = true;
      g.drawImage(this.hud.icons[r.r.out].c, 0, 0, r.cv.width, r.cv.height);
    });
    Object.assign(this.rname.style, { left: px(RX + 8), top: px(103), width: px(PW - RX - 16), fontSize: px(6.8) });
    Object.assign(this.rneed.style, { left: px(RX + 8), top: px(114), width: px(PW - RX - 16), fontSize: px(5.6) });
    Object.assign(this.btn.style, { left: px(RX + 20), top: px(131), width: px(PW - RX - 40), height: px(16), fontSize: px(6.4) });
    const cl = this.root.querySelector('.close');
    Object.assign(cl.style, { left: px(PW - 4), top: px(-8), width: px(13), height: px(13), fontSize: px(6.5) });
  }

  drawIcon(cv, k) {
    const g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    if (k && this.hud.icons[k]) g.drawImage(this.hud.icons[k].c, 0, 0, cv.width, cv.height);
  }

  // piirtää muuttuneet ruudut ja valmistuspaneelin
  render(force = false) {
    if (!this.open) return;
    this.layout();
    const inv = this.inv;
    if (force || this.ver !== inv.ver) {
      this.ver = inv.ver;
      inv.slots.forEach((s, i) => {
        const S2 = this.slots[i], key = s ? s.k + ':' + s.n : '';
        if (key === S2.key) return;
        if (!s || !S2.key || S2.key.split(':')[0] !== s.k) this.drawIcon(S2.cv, s?.k);
        S2.key = key;
        S2.n.textContent = s && (s.n > 1 || ITEMS[s.k].stack > 1) ? s.n : '';
      });
      this.recs.forEach((R, i) => {
        R.el.classList.toggle('can', inv.canCraft(R.r));
        R.el.classList.toggle('on', i === this.recipe);
      });
      const r = RECIPES[this.recipe];
      this.rname.textContent = ITEMS[r.out].name + (r.n > 1 ? ` ×${r.n}` : '');
      this.rneed.innerHTML = Object.entries(r.need).map(([k, n]) => {
        const have = inv.count(k);
        return `<span class="${have >= n ? 'ok' : 'no'}">${ITEMS[k].name} ${n} <i>(${have})</i></span>`;
      }).join(' ');
      this.btn.disabled = !inv.canCraft(r);
    }
    for (let i = 0; i < 32; i++) {
      const c = this.slots[i].el.classList;
      c.toggle('sel', this.sel === i);
      c.toggle('src', this.drag?.i === i);
      c.toggle('active', i === this.g.ui.sel);
    }
    const di = this.drag ? this.drag.i : this.hover ?? this.sel;
    const it = di != null ? inv.slots[di] : null;
    const txt = it ? `<b>${ITEMS[it.k].name}</b> · ${ITEMS[it.k].desc}`
      : 'Napsauta ja vie · raahaa · Shift+napsautus: pikasiirto · 1–8: pikavalikkoon';
    if (txt !== this.lastDesc) { this.desc.innerHTML = txt; this.lastDesc = txt; this.desc.classList.toggle('hint', !it); }
  }

  pop(i) {
    const cv = this.slots[i]?.cv;
    if (!cv) return;
    cv.classList.remove('pop'); void cv.offsetWidth; cv.classList.add('pop');
  }
  tick(up) { this.g.sfx.tone?.(up ? 620 : 480, 0.05, 'triangle', 0.1); }

  slotFrom(x, y) {
    const el = document.elementFromPoint(x, y)?.closest?.('.slot');
    return el && this.root.contains(el) ? +el.dataset.i : null;
  }

  down(e) {
    if (e.button !== 0 || this.drag) return;
    const i = this.slotFrom(e.clientX, e.clientY);
    if (i == null) return;
    e.preventDefault();
    if (e.shiftKey) {   // pikasiirto
      const hit = this.inv.quick(i);
      if (hit.length) { hit.forEach((j) => this.pop(j)); this.tick(false); }
      this.sel = null; this.render();
      return;
    }
    this.press = { i, x: e.clientX, y: e.clientY, id: e.pointerId };
  }

  moveP(e) {
    if (!this.open) return;
    const h = this.slotFrom(e.clientX, e.clientY);
    if (h !== this.hover) { this.hover = h; this.render(); }
    if (this.press && !this.drag && e.pointerId === this.press.id && Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) > 5 && this.inv.slots[this.press.i]) {
      // raahaus alkaa: esine irtoaa ruudusta ja seuraa osoitinta
      const i = this.press.i, s = this.inv.slots[i];
      this.drag = { i }; this.sel = null;
      this.drawIcon(this.ghost.querySelector('canvas'), s.k);
      this.ghost.querySelector('.n').textContent = s.n > 1 ? s.n : '';
      this.ghost.classList.add('on');
      this.tick(true);
      this.render();
    }
    if (this.drag) Object.assign(this.ghost.style, { left: e.clientX - 9 * this.K + 'px', top: e.clientY - 9 * this.K + 'px' });
  }

  up(e) {
    if (!this.open) return;
    if (this.drag) {
      const j = this.slotFrom(e.clientX, e.clientY), i = this.drag.i;
      this.endDrag(false);
      if (j != null && j !== i) { this.inv.move(i, j); this.pop(j); if (this.inv.slots[i]) this.pop(i); this.tick(false); }
      else this.pop(i);   // pudotus ruudukon ulkopuolelle: esine palaa paikalleen
      this.press = null; this.render();
      return;
    }
    if (!this.press || e.pointerId !== this.press.id) return;
    const i = this.press.i;
    this.press = null;
    this.click(i);
  }

  click(i) {
    const inv = this.inv;
    if (this.sel == null) {
      if (inv.slots[i]) { this.sel = i; this.pop(i); this.tick(true); }
    } else if (this.sel === i) { this.sel = null; this.pop(i); }
    else { const a = this.sel; inv.move(a, i); this.sel = null; this.pop(i); if (inv.slots[a]) this.pop(a); this.tick(false); }
    this.render();
  }

  endDrag(cancel) {
    if (this.drag && cancel) this.pop(this.drag.i);
    this.drag = null;
    this.ghost.classList.remove('on');
  }

  // numeronäppäin inventaarion ollessa auki: kursorin alla oleva esine vaihtaa paikkaa pikavalikon paikan kanssa
  hotkey(n) {
    const i = this.hover ?? this.sel;
    if (i == null || i === n || !this.inv.slots[i]) { this.g.ui.selectSlot(n); this.render(); return; }
    this.inv.move(i, n); this.pop(n); if (this.inv.slots[i]) this.pop(i);
    this.sel = null; this.tick(false); this.render();
  }

  craft() {
    const r = RECIPES[this.recipe], inv = this.inv;
    if (!inv.hasAll(r.need)) { this.g.ui.toast('Aineet eivät riitä.', 'bad'); return; }
    const at = inv.craft(r);
    if (at < 0) { this.g.ui.toast('Reppu on täynnä.', 'bad'); return; }
    this.pop(at);
    this.g.sfx.chop?.();
    this.g.ui.toast(`Valmistit: ${ITEMS[r.out].name}${r.n > 1 ? ' ×' + r.n : ''}`, 'good');
    this.render(true);
  }
}
