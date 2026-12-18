import { isTouchDevice } from './touch.js';

// Näppäimistö ja hiiri (mobiilissa kosketusohjaus, ks. touch.js). Osoittimen lukitus; jos sitä ei saa (esim. iframe), kamera
// käännetään raahaamalla hiiren oikealla painikkeella.
export class Input {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0; this.wheelRemainder = { camera: 0, build: 0 };
    this.locked = false; this.rmb = false; this.noLock = false;
    this.moveX = 0; this.moveZ = 0; this.moveMag = 0;   // virtuaalitatti (analoginen)
    this.touch = isTouchDevice();
    if (this.touch) this.noLock = true;

    addEventListener('keydown', (e) => {
      if (!this.keys.has(e.code)) {
        if (e.code === 'KeyR' && this.buildActive()) { game.builds?.rotate(1); e.preventDefault(); }
        else this.pressed.add(e.code);
      }
      this.keys.add(e.code);
      if (['Space', 'Tab'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.lmb = false; });
    canvas.addEventListener('mousedown', (e) => {
      game.sfx.init();
      if (e.button === 0 && game.state === 'play') {
        if (!this.locked && !this.noLock) this.requestLock();
        else { this.pressed.add('Attack'); this.lmb = true; }   // pohjassa pidetty: lyönnit toistuvat
      }
      if (e.button === 2) { this.rmb = true; if (game.state === 'play' && (this.locked || this.noLock)) this.pressed.add('Attack2'); }
    });
    addEventListener('mouseup', (e) => { if (e.button === 2) this.rmb = false; if (e.button === 0) this.lmb = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (this.locked || this.rmb) { this.mouseDX += e.movementX || 0; this.mouseDY += e.movementY || 0; }
    });
    // Osoittimen lukitus ja selaimen vierityskohde vaihtelevat selaimittain. Kuuntele
    // koko ikkunaa ja reititä rulla erikseen rakennuskiertoon tai kamerazoomiin.
    window.addEventListener('wheel', (e) => {
      if (game.state !== 'play' || game.buildOpen || game.invOpen || game.mapOpen) return;
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      const buildMode = this.buildActive();
      const lane = buildMode ? 'build' : 'camera';
      this.wheelRemainder[lane] += dy;
      const steps = Math.trunc(this.wheelRemainder[lane] / 80);
      if (!steps) { e.preventDefault(); return; }
      this.wheelRemainder[lane] -= steps * 80;
      if (buildMode) { if (e.shiftKey) game.builds?.cycle(steps); else game.builds?.rotate(steps); }
      else this.wheel = Math.max(-8, Math.min(8, this.wheel + steps));
      e.preventDefault();
    }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      game.onLockChange(this.locked);
    });
    document.addEventListener('pointerlockerror', () => { this.noLock = true; });
  }

  requestLock() {
    try {
      const p = this.canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => { this.noLock = true; });
    } catch { this.noLock = true; }
  }

  press(code) {
    if (!this.keys.has(code)) {
      if (code === 'KeyR' && this.buildActive()) this.game.builds?.rotate(1);
      else this.pressed.add(code);
    }
    this.keys.add(code);
  }
  buildActive() {
    const g = this.game;
    return g.state === 'play' && !g.buildOpen && !g.invOpen && !g.mapOpen && g.buildSel && g.ui?.selectedItem() === 'vasara';
  }
  release(code) { this.keys.delete(code); }
  down(code) { return this.keys.has(code); }
  consume(code) { if (this.pressed.has(code)) { this.pressed.delete(code); return true; } return false; }
  endFrame() { this.pressed.clear(); this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0; }
}
