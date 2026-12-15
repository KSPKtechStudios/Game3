// Saavutukset: avataan kerran (tallessa selaimessa), avautuessa ruudun yläreunaan liukuu ilmoitus ja soi ääni.
import { pixelBird, cloneCv, place, pxDev } from './logo.js';

export const ACHIEVEMENTS = [
  { id: 'tervetuloa', name: 'Tervetuloa Sarajaan', desc: 'Synnyit maailmaan. Mitään et vielä osaa, mutta hengität jo erinomaisesti.' },
];
const KEY = 'saraja-saavutukset';
const SHOW_MS = 5200;

export class Achievements {
  constructor(game) {
    this.g = game;
    try { this.got = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { this.got = {}; }
    this.queue = [];
    this.el = document.getElementById('ach');
    // pikselijoutsen samassa pikselikoossa kuin valikon koristeet
    const icon = () => { const ic = this.el.querySelector('.ach-icon'); ic.innerHTML = ''; ic.append(place(cloneCv(pixelBird(Math.round(44 / (pxDev() / (devicePixelRatio || 1)))).cv))); };
    icon(); addEventListener('resize', icon);
  }
  has(id) { return !!this.got[id]; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.got)); } catch { /* ei tallennustilaa */ } }
  reset() { this.got = {}; this.save(); }

  unlock(id) {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a || this.has(id)) return false;
    this.got[id] = Date.now();
    this.save();
    this.queue.push(a);
    if (!this.busy) this.next();
    return true;
  }

  // Ilmoitukset yksi kerrallaan: liukuu alas, pysyy hetken ja nousee pois
  next() {
    const a = this.queue.shift();
    if (!a) { this.busy = false; return; }
    this.busy = true;
    this.el.querySelector('.ach-name').textContent = a.name;
    this.el.querySelector('.ach-desc').textContent = a.desc;
    this.el.classList.remove('hidden', 'out');
    void this.el.offsetWidth;
    this.el.classList.add('in');
    document.body.classList.add('ach-on');
    this.g.sfx.uiSound('saavutus', this.g.sfx.ACH_VOL);
    setTimeout(() => {
      this.el.classList.replace('in', 'out');
      document.body.classList.remove('ach-on');
      setTimeout(() => { this.el.classList.add('hidden'); this.next(); }, 700);
    }, SHOW_MS);
  }
}
