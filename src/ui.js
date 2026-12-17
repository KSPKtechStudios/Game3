import { FOODS, BONUS_T } from './food.js';
import { ITEMS } from './inventory.js';
const ITEMS_NAME = (k) => ITEMS[k]?.name || k;
// HUD ja valikot (DOM-pohjainen käyttöliittymä).
import { setLabel } from './menu.js';
import { MENU_VOL } from './audio.js';
import { PixelHud, HOTBAR_N } from './hud.js';
import { InvUI } from './invui.js';
const PI2 = Math.PI * 2;
const wrap = (a) => { while (a > Math.PI) a -= PI2; while (a < -Math.PI) a += PI2; return a; };

export class UI {
  constructor(game) {
    this.g = game;
    this.$ = (id) => document.getElementById(id);
    this.last = {};
    this.toastBox = this.$('toasts');
    this.hud = new PixelHud();
    this.invui = new InvUI(game);
    this.sel = 0;
    this.lastT = performance.now();
    this.$('btn-continue').onclick = () => game.start(true);
    const btnNew = this.$('btn-new');
    btnNew.onclick = () => {
      // Kaksivaiheinen vahvistus (confirm() ei toimi kaikissa upotuksissa)
      if (game.hasSave() && !btnNew.dataset.armed) {
        btnNew.dataset.armed = '1';
        setLabel(btnNew, 'Korvaa tallennus?');
        setTimeout(() => { delete btnNew.dataset.armed; setLabel(btnNew, 'Uusi peli'); }, 4000);
        return;
      }
      game.start(false);
    };
    this.$('pause').onclick = () => game.resume();
    this.$('btn-win').onclick = () => { this.$('win').classList.add('hidden'); game.resume(); };
    this.runeTimer = null;
    this.$('btn-settings').onclick = (e) => { e.stopPropagation(); this.toggleSettings(true); };
    this.$('btn-settings-close').onclick = () => this.toggleSettings(false);
    this.$('btn-quality').onclick = () => game.setQuality(!game.quality);
    this.qualityLabel(game.quality);
    const names = { volumetric: 'Volumetrinen valo (god rays)', ssao: 'Ympäristön varjostus (SSAO)', ssr: 'Heijastukset vedessä (SSR)',
      dof: 'Syväterävyys (DOF)', bloom: 'Hehku (bloom)', smaa: 'Reunanpehmennys (SMAA)', grain: 'Filmirae ja linssivirhe' };
    this.$('gfx-list').innerHTML = Object.keys(names).map((k) => `<label>${names[k]}<input type="checkbox" data-k="${k}"></label>`).join('');
    this.$('gfx-list').querySelectorAll('input').forEach((el) => {
      el.checked = !!game.gfx[el.dataset.k];
      el.onchange = () => game.setGfx(el.dataset.k, el.checked);
    });
    // asetuksen muutoksesta oma ääni (valikossa ja pelin aikana)
    const setSnd = () => game.sfx.uiSound('asetus', MENU_VOL.setting);
    this.$('gfx-list').addEventListener('change', setSnd);
    this.$('btn-quality').addEventListener('click', setSnd);
  }

  set(el, prop, val) {
    const key = el.id + prop;
    if (this.last[key] === val) return;
    this.last[key] = val;
    if (prop === 'width') el.style.width = val; else el[prop] = val;
  }

  showMenu(hasSave) {
    this.$('menu').classList.remove('hidden');
    this.$('hud').classList.add('hidden');
    this.$('btn-continue').style.display = hasSave ? '' : 'none';
    this.g.menu?.setActive(true);
  }
  hideMenu() {
    this.hud.scale();
    this.$('menu').classList.add('hidden');
    this.$('hud').classList.remove('hidden');
    this.g.menu?.setActive(false);
  }
  qualityLabel(q) {
    const b = this.$('btn-quality');
    if (b) b.textContent = 'Grafiikka: ' + (q ? 'korkea' : 'kevyt');
  }
  toggleSettings(v) {
    const el = this.$('settings');
    const show = v ?? el.classList.contains('hidden');
    el.classList.toggle('hidden', !show);
    if (show && document.pointerLockElement) document.exitPointerLock();
  }
  showPause(v) { this.$('pause').classList.toggle('hidden', !v); }
  showDeath(v) { this.$('death').classList.toggle('hidden', !v); }
  showWin() { this.$('win').classList.remove('hidden'); }

  bars(p) {
    const now = performance.now(), dt = Math.min(0.1, (now - this.lastT) / 1000);
    this.lastT = now;
    this.hud.vitalsUpdate(p.hp, p.maxHp, p.stamina, p.maxSt, p.hunger ?? 100, dt, p.maxHp - (p.bonusHp || 0), p.maxSt - (p.bonusSt || 0));
    this.bonusIcons(p);
  }
  // pikavalikko = repun paikat 0–7
  inv(inv) {
    const items = inv.slots.slice(0, HOTBAR_N).map((s) => (s ? { key: s.k, count: s.n } : null));
    this.hud.hotbarUpdate(items, this.sel);
    if (this.invui.open) this.invui.render();
  }
  // user: pelaaja valitsi itse (numeronäppäin tai napautus) -> ruoka syödään saman tien
  selectSlot(i, user = false) {
    if (!(i >= 0 && i < HOTBAR_N)) return;
    this.sel = i;
    const k = this.g.inv.slots[i]?.k;
    if (user && k && FOODS[k]) this.g.eatItem(k, i);
  }
  // Ruokabonukset: kuvake sen palkin perässä, jota bonus pidentää (kestävyys tai elinvoima); kehä = jäljellä oleva aika
  food(p) { this.foodP = p; }
  bonusIcons(p) {
    const v = this.$('vitals');
    if (!v || !this.hud.bonusAnchor) return;
    this.bonusEl ||= [];
    const list = Array.isArray(p.buffs) ? p.buffs : [], n = { hp: 0, st: 0 };
    for (let i = 0; i < 3; i++) {
      const b = list[i];
      let el = this.bonusEl[i];
      if (!el) {
        el = this.bonusEl[i] = document.createElement('div'); el.className = 'bonus';
        el.innerHTML = '<i></i><canvas width="28" height="28"></canvas>'; v.appendChild(el);
      }
      el.style.display = b ? '' : 'none';
      if (!b) continue;
      const sd = FOODS[b.k].hp ? 'hp' : 'st', A = this.hud.bonusAnchor(sd), sz = Math.round(A.s + 4), x = A.x + n[sd]++ * (sz + 3);
      const pos = `${x.toFixed(0)}|${A.y.toFixed(0)}|${sz}`;
      if (el._pos !== pos) { el._pos = pos; Object.assign(el.style, { left: x.toFixed(0) + 'px', top: A.y.toFixed(0) + 'px', width: sz + 'px', height: sz + 'px' }); }
      const cv = el.querySelector('canvas');
      if (cv._k !== b.k) { cv._k = b.k; const g = cv.getContext('2d'); g.clearRect(0, 0, 28, 28); g.drawImage(this.invui.iconImg(b.k, 28), 0, 0); }
      const r = Math.max(0, b.t / BONUS_T);
      el.querySelector('i').style.setProperty('--p', (r * 100).toFixed(1));
      el.classList.toggle('low', r < 0.15);
      el.title = `${ITEMS_NAME(b.k)}: ${Math.ceil(b.t / 60)} min jäljellä`;
    }
  }
  selectedItem() { return this.g.inv.slots[this.sel]?.k || null; }
  prompt(text) {
    const el = this.$('prompt');
    this.set(el, 'innerHTML', text || '');
    el.style.display = text ? '' : 'none';
  }
  info(text) { this.set(this.$('info'), 'textContent', text); }
  // Näppäinvihjeet: [[toiminto, näppäin]]. Uudet rivit ponnahtavat esiin; DOM päivitetään vain muuttuessa.
  keyHints(list) {
    const key = list.map((r) => r.join(':')).join('|');
    if (key === this.hintKey) return;
    const before = new Set((this.hintKey || '').split('|')), first = this.hintKey == null;
    this.hintKey = key;
    const kbd = (k) => k === 'LMB' || k === 'RMB'
      ? `<kbd class="mouse" title="Hiiren ${k === 'LMB' ? 'vasen' : 'oikea'}"><svg viewBox="0 0 10 14" width="10" height="14"><rect x=".7" y=".7" width="8.6" height="12.6" rx="4.3" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="${k === 'LMB' ? 'M5 .7v5.6H.7V5A4.3 4.3 0 0 1 5 .7z' : 'M5 .7v5.6h4.3V5A4.3 4.3 0 0 0 5 .7z'}" fill="currentColor"/></svg></kbd>`
      : `<kbd>${k}</kbd>`;
    this.$('help').innerHTML = list.map((r) => `<div class="kh${first || before.has(r.join(':')) ? '' : ' new'}"><span>${r[0]}</span>${kbd(r[1])}</div>`).join('');
  }

  status(text) { this.set(this.$('status'), 'innerHTML', text); }
  // Tilavaikutukset vasemmassa ylänurkassa: pikselikuvake, nimi ja jäljellä oleva aika
  effects(list) {
    const el = this.$('effects');
    if (!el) return;
    const key = list.map((e) => e.icon + (e.t ? Math.ceil(e.t) : '')).join('|');
    if (el._k === key) return;
    el._k = key;
    el.innerHTML = list.map((e) => `<div class="fx" title="${e.tip || ''}"><img src="${fxIcon(e.icon)}"><span>${e.name}${e.t ? ` <i>${Math.floor(e.t / 60)}:${String(Math.ceil(e.t) % 60).padStart(2, '0')}</i>` : ''}</span></div>`).join('');
    // siunausten luettelo (samassa oikeassa yläkulmassa) siirtyy vaikutusten alle
    const bl = this.$('blessings');
    if (bl) bl.style.top = list.length ? (16 + el.offsetHeight + 8) + 'px' : '';
  }

  toast(text, cls = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + cls;
    el.textContent = text;
    this.toastBox.prepend(el);
    setTimeout(() => el.classList.add('fade'), 4200);
    setTimeout(() => el.remove(), 5000);
    while (this.toastBox.children.length > 6) this.toastBox.lastChild.remove();
  }

  rune(god) {
    const el = this.$('rune');
    const hex = '#' + god.color.toString(16).padStart(6, '0');
    el.querySelector('h2').textContent = god.name;
    el.querySelector('h2').style.color = hex;
    el.querySelector('.title').textContent = god.title;
    el.querySelector('pre').textContent = god.verse.join('\n');
    el.querySelector('.bless').textContent = god.blessing;
    el.classList.remove('hidden', 'fade');
    clearTimeout(this.runeTimer);
    this.runeTimer = setTimeout(() => { el.classList.add('fade'); setTimeout(() => el.classList.add('hidden'), 900); }, 9000);
  }

  blessings(gods) {
    const html = gods.map((g) => `<span class="chip" style="border-color:#${g.color.toString(16).padStart(6, '0')}">${g.name}</span>`).join('');
    this.set(this.$('blessings'), 'innerHTML', html);
  }

  hurt() {
    const el = this.$('vignette');
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
  }
}

// Pikselikuvakkeet tilavaikutuksille (12 x 14, piirretään kerran)
const FX_ICONS = {};
function fxIcon(name) {
  if (FX_ICONS[name]) return FX_ICONS[name];
  const D = {
    drop: ['.....11.....', '....1221....', '....1221....', '...122331..', '...1223331.', '..12233331.', '..12233331.', '.1223333331', '.1243333331', '.1244333331', '.1224333331', '..12233331.', '...122221..', '....1111...'],
    fire: ['.....1......', '....121.....', '....1221....', '...12321..1.', '..1233321.1.', '..12334321.1', '.123344321..', '.1233443211.', '.12334443321', '.12334443321', '..123444321.', '..12333321..', '...122221...', '....1111....'],
  }[name];
  const pal = name === 'drop' ? { 1: '#0e2238', 2: '#2f6fa8', 3: '#5aa6e0', 4: '#d8f0ff' } : { 1: '#3a1206', 2: '#b8380e', 3: '#f08a1e', 4: '#ffe27a' };
  const c = document.createElement('canvas'); c.width = 12; c.height = 14;
  const x = c.getContext('2d');
  D.forEach((row, y) => [...row].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, y, 1, 1); } }));
  return (FX_ICONS[name] = c.toDataURL());
}

