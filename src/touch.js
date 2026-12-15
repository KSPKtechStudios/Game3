// Kosketusohjaus mobiililaitteille. Laite tunnistetaan automaattisesti (karkea osoitin = sormi);
// pakotus osoitteella ?mobiili=1 tai ?mobiili=0.
//  - vasen puoli: virtuaalitatti ilmestyy sinne, mihin peukalo osuu (liikkuminen, analoginen nopeus)
//  - oikea puoli: raahaus kääntää kameraa, kahden sormen nipistys zoomaa
//  - painikkeet: isku, hyppy, toiminto (E), nuotio (B), syö (F), laulu (Q), juoksu ja hiipiminen (päälle/pois), tauko

export function isTouchDevice() {
  try {
    const q = new URLSearchParams(location.search).get('mobiili');
    if (q === '1') return true;
    if (q === '0') return false;
  } catch { /* ei osoitetta (esim. upotettu) */ }
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const fine = typeof matchMedia === 'function' && matchMedia('(any-pointer: fine)').matches;
  return coarse || ((navigator.maxTouchPoints || 0) > 0 && !fine);
}

const BUTTONS = [
  // [tunniste, teksti, näppäinkoodi, luokka]
  ['attack', 'LYÖ', 'Attack', 'big'],
  ['jump', 'HYPPY', 'Space', 'mid'],
  ['block', 'SUOJAA', 'Block', ''],   // pito = kädet kasvoille
  ['use', 'E', 'KeyE', ''],
  ['fire', 'NUOTIO', 'KeyB', ''],
  ['eat', 'SYÖ', 'KeyF', ''],
  ['song', 'LAULU', 'KeyQ', ''],
  ['run', 'JUOKSU', 'ShiftLeft', 'toggle'],
  ['sneak', 'HIIVI', 'Sneak', ''],
  ['inv', 'REPPU', 'Tab', ''],
  ['map', 'KARTTA', 'KeyM', ''],
  ['brot', 'KÄÄNNÄ', 'KeyR', 'bld'],
  ['bdel', 'PURA', 'KeyX', 'bld'],
  ['bmenu', 'PALAT', 'Attack2', 'bld'],   // kytkin pelaajan puolella (body.sneaking korostaa)
];

export class TouchControls {
  constructor(game) {
    this.game = game;
    const inp = game.input;
    document.body.classList.add('touch');
    const root = this.root = document.createElement('div');
    root.id = 'touch';
    root.className = 'hidden';
    root.innerHTML = `<div id="t-stick" class="hidden"><div id="t-knob"></div></div>
      <button id="t-pause" class="t-btn">II</button>
      <div id="t-buttons">${BUTTONS.map(([id, txt, , cls]) => `<button id="t-${id}" class="t-btn ${cls}">${txt}</button>`).join('')}</div>
      <div id="t-rotate">Käännä puhelin vaakatasoon</div>`;
    document.body.appendChild(root);
    const stick = root.querySelector('#t-stick'), knob = root.querySelector('#t-knob');
    const R = 56;   // tatin säde (px)
    let move = null;                     // { id, x0, y0 }
    const looks = new Map();             // pointerId -> { x, y }
    let pinch = 0;

    const setMove = (dx, dy) => {
      const d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
      knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      const m = Math.min(1, d / R);
      const dead = 0.15;
      if (m < dead) { inp.moveX = 0; inp.moveZ = 0; inp.moveMag = 0; return; }
      inp.moveX = dx / d; inp.moveZ = -dy / d;
      inp.moveMag = (m - dead) / (1 - dead);
    };

    root.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.t-btn')) return;
      e.preventDefault();
      // pikavalikon ruudun napautus valitsee sen (kosketuskerros on HUDin päällä)
      const slot = game.ui?.hud?.slotAt(e.clientX, e.clientY);
      if (slot != null) { game.ui.selectSlot(slot, true); return; }
      game.sfx.init();
      root.setPointerCapture?.(e.pointerId);
      if (!move && e.clientX < innerWidth * 0.42) {
        move = { id: e.pointerId, x0: e.clientX, y0: e.clientY };
        stick.style.left = `${e.clientX - R}px`; stick.style.top = `${e.clientY - R}px`;
        stick.classList.remove('hidden');
        setMove(0, 0);
      } else {
        looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (looks.size === 2) pinch = this.pinchDist(looks);
      }
    });
    root.addEventListener('pointermove', (e) => {
      if (move && e.pointerId === move.id) { setMove(e.clientX - move.x0, e.clientY - move.y0); return; }
      const l = looks.get(e.pointerId);
      if (!l) return;
      if (looks.size === 1) {
        inp.mouseDX += (e.clientX - l.x) * 1.6;
        inp.mouseDY += (e.clientY - l.y) * 1.6;
      }
      l.x = e.clientX; l.y = e.clientY;
      if (looks.size === 2) {
        const d = this.pinchDist(looks);
        if (Math.abs(d - pinch) > 40) { inp.wheel += d < pinch ? 1 : -1; pinch = d; }
      }
    });
    const up = (e) => {
      if (move && e.pointerId === move.id) { move = null; stick.classList.add('hidden'); setMove(0, 0); }
      looks.delete(e.pointerId);
    };
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);

    // Painikkeet: pito = näppäin pohjassa; juoksu kytkin
    for (const [id, , code, cls] of BUTTONS) {
      const b = root.querySelector(`#t-${id}`);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        game.sfx.init();
        if (cls === 'toggle') {
          const on = !inp.keys.has(code);
          if (on) inp.keys.add(code); else inp.keys.delete(code);
          b.classList.toggle('on', on);
          return;
        }
        inp.press(code);
        b.classList.add('on');
      });
      const rel = (e) => { if (cls === 'toggle') return; e.preventDefault(); inp.release(code); b.classList.remove('on'); };
      b.addEventListener('pointerup', rel);
      b.addEventListener('pointercancel', rel);
      b.addEventListener('pointerleave', rel);
    }
    root.querySelector('#t-pause').addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      game.paused = true; game.ui.showPause(true); game.save();
    });
    // Estetään selaimen omat eleet (vieritys, zoomaus, tuplanapautus)
    for (const ev of ['touchstart', 'touchmove', 'touchend']) root.addEventListener(ev, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
  }

  pinchDist(m) { const [a, b] = [...m.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }

  // Koko näyttö ja vaakasuunta pelin alkaessa (ei tuettu kaikkialla, esim. iPhonen Safari)
  enterFullscreen() {
    try {
      const el = document.documentElement;
      const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.();
      Promise.resolve(p).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    } catch { /* ei tuettu */ }
  }

  // Näytetään vain pelatessa (ei valikoissa, tauolla eikä työkalujen ollessa auki)
  update() {
    const g = this.game;
    const show = g.state === 'play' && !g.paused && !(g.dev && g.dev.open);
    if (show && g.input.keys.has('Attack')) g.input.pressed.add('Attack');   // pidä pohjassa = lyö toistuvasti
    if (show !== this.shown) {
      this.shown = show;
      this.root.classList.toggle('hidden', !show);
      if (!show) { const inp = g.input; inp.moveX = inp.moveZ = inp.moveMag = 0; }
    }
  }
}
