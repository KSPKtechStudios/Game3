// HUD ja valikot (DOM-pohjainen käyttöliittymä).
import { setLabel } from './menu.js';
import { MENU_VOL } from './audio.js';
const PI2 = Math.PI * 2;
const wrap = (a) => { while (a > Math.PI) a -= PI2; while (a < -Math.PI) a += PI2; return a; };

const ICONS = {
  puu: ['................', '................', '......####......', '....##6666##....', '...#66555566#...', '...#65566556#...', '...#66555566#...', '...##666666##...', '...#4######4#...', '...#44444444#...', '...#4444444.#...', '...#44.44444#...', '...##444444##...', '....########....', '................', '................'],
  kivi: ['................', '................', '................', '......####......', '....##7777##....', '...#77788777#...', '..#7788887777#..', '..#7777777887#..', '..#7887777777#..', '..#8888777778#..', '...#88888888#...', '....########....', '................', '................', '................', '................'],
  mustikka: ['................', '.........22.....', '........2.......', '.......2........', '.....1111.......', '....1BBBB1......', '...1BBWBBB1.....', '...1BBBBBB1111..', '...1BBBBBB1BB1..', '....1BBBB1BBBB1.', '.....11111BBBB1.', '..........1BB1..', '...........11...', '................', '................', '................'],
  lakka: ['................', '.......22.......', '......2..2......', '.....OOOOOO.....', '....OYOOOOYO....', '...OOOOYOOOOO...', '...OYOOOOOOYO...', '...OOOOYOOOOO...', '...OOYOOOOYOO...', '....OOOOYOOO....', '.....OOOOOO.....', '................', '................', '................', '................', '................'],
};
const PAL = { '#': '#1a120c', 4: '#8a5a32', 5: '#c99a5a', 6: '#a8763e', 7: '#8a8a86', 8: '#5e5c58', 1: '#101a40', B: '#3a4ab0', W: '#a8b8ff', 2: '#3d6a2a', O: '#f0962a', Y: '#ffd070' };

export class UI {
  constructor(game) {
    this.g = game;
    this.$ = (id) => document.getElementById(id);
    this.last = {};
    this.toastBox = this.$('toasts');
    this.buildHotbar();
    this.buildCompass();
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

  buildHotbar() {
    const bar = this.$('hotbar');
    this.slots = {};
    for (const [key, label] of [['puu', 'Puu'], ['kivi', 'Kivi'], ['mustikka', 'Mustikka'], ['lakka', 'Lakka']]) {
      const slot = document.createElement('div');
      slot.className = 'slot';
      const c = document.createElement('canvas');
      c.width = c.height = 16;
      const g = c.getContext('2d');
      ICONS[key].forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); } }));
      const n = document.createElement('span'); n.className = 'count'; n.id = 'inv-' + key; n.textContent = '0';
      const l = document.createElement('span'); l.className = 'label'; l.textContent = label;
      slot.append(c, n, l);
      bar.append(slot);
      this.slots[key] = n;
    }
  }

  buildCompass() {
    const strip = this.$('compass');
    this.dirs = [['P', 0], ['KO', 45], ['I', 90], ['KA', 135], ['E', 180], ['LO', 225], ['L', 270], ['LU', 315]].map(([t, deg]) => {
      const el = document.createElement('span');
      el.className = 'cdir' + (t.length === 1 ? ' main' : '');
      el.textContent = t;
      strip.append(el);
      return { el, a: deg * Math.PI / 180 };
    });
    this.markers = [];
    for (let i = 0; i < 8; i++) {
      const el = document.createElement('span');
      el.className = 'cmark';
      strip.append(el);
      this.markers.push(el);
    }
  }

  showMenu(hasSave) {
    this.$('menu').classList.remove('hidden');
    this.$('hud').classList.add('hidden');
    this.$('btn-continue').style.display = hasSave ? '' : 'none';
    this.g.menu?.setActive(true);
  }
  hideMenu() {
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
    this.set(this.$('hp-fill'), 'width', (Math.max(0, p.hp) / p.maxHp * 100).toFixed(1) + '%');
    this.set(this.$('st-fill'), 'width', (p.stamina / p.maxSt * 100).toFixed(1) + '%');
    this.set(this.$('hp-text'), 'textContent', `${Math.ceil(Math.max(0, p.hp))}/${p.maxHp}`);
  }
  inv(inv) { for (const k in this.slots) this.set(this.slots[k], 'textContent', String(inv[k])); }
  prompt(text) {
    const el = this.$('prompt');
    this.set(el, 'innerHTML', text || '');
    el.style.display = text ? '' : 'none';
  }
  info(text) { this.set(this.$('info'), 'textContent', text); }
  status(text) { this.set(this.$('status'), 'innerHTML', text); }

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

  compass(heading, marks) {
    const place = (el, a) => {
      const d = wrap(a - heading);
      if (Math.abs(d) > Math.PI / 2) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.style.left = (50 + d / (Math.PI / 2) * 50).toFixed(2) + '%';
    };
    for (const d of this.dirs) place(d.el, d.a);
    this.markers.forEach((el, i) => {
      const m = marks[i];
      if (!m) { el.style.display = 'none'; return; }
      place(el, m.bearing);
      el.style.color = m.color;
      el.textContent = m.label;
    });
  }

  hurt() {
    const el = this.$('vignette');
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
  }
}
