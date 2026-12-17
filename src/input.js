import { isTouchDevice } from './touch.js';

// Näppäimistö ja hiiri (mobiilissa kosketusohjaus, ks. touch.js). Osoittimen lukitus; jos sitä ei saa (esim. iframe), kamera
// käännetään raahaamalla hiiren oikealla painikkeella.
export class Input {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0;
    this.locked = false; this.rmb = false; this.noLock = false;
    this.moveX = 0; this.moveZ = 0; this.moveMag = 0;   // virtuaalitatti (analoginen)
    this.touch = isTouchDevice();
    if (this.touch) this.noLock = true;

    addEventListener('keydown', (e) => {
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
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
    canvas.addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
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

  press(code) { if (!this.keys.has(code)) this.pressed.add(code); this.keys.add(code); }
  release(code) { this.keys.delete(code); }
  down(code) { return this.keys.has(code); }
  consume(code) { if (this.pressed.has(code)) { this.pressed.delete(code); return true; } return false; }
  endFrame() { this.pressed.clear(); this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0; }
}
