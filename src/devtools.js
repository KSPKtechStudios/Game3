// Kehittäjätyökalut (F2 tai §): aika, pelaaja (kuolemattomuus, lento, nopeus), sää, tuuli, sumu,
// teleporttaus, seidat, hiidet ja suorituskykytiedot.
import { BIOME } from './terrain.js';
import { PRESETS } from './weather.js';
import { ITEMS, WEAPONS } from './inventory.js';
import { FOODS } from './food.js';

const BIOMES = [['Niitty', BIOME.NIITTY], ['Havumetsä', BIOME.HAVU], ['Aarnimetsä', BIOME.AARNI], ['Suo', BIOME.SUO], ['Tunturi', BIOME.TUNTURI], ['Ranta', BIOME.RANTA], ['Koivulehto', BIOME.LEHTO]];

export class DevTools {
  constructor(game) {
    this.g = game;
    this.open = false;
    this.god = false; this.fly = false; this.speed = 1; this.timeScale = 1;
    this.windOverride = null; this.fogMul = 1;
    this.fps = 60; this.frames = 0; this.acc = 0;
    const el = document.createElement('div');
    el.id = 'devtools';
    el.className = 'panel hidden';
    el.innerHTML = `
      <h3>KEHITTÄJÄTYÖKALUT <span class="kbd">F2 / §</span></h3>
      <div class="dv-info" id="dv-info"></div>
      <section><h4>Aika</h4>
        <input type="range" id="dv-time" min="0" max="1" step="0.001">
        <div class="row">
          <button data-t="0.27">Aamu</button><button data-t="0.5">Päivä</button><button data-t="0.73">Ilta</button><button data-t="0.95">Yö</button>
        </div>
        <div class="row">Nopeus:
          <button data-ts="0">⏸</button><button data-ts="1">1×</button><button data-ts="10">10×</button><button data-ts="60">60×</button>
        </div>
      </section>
      <section><h4>Pelaaja</h4>
        <label><input type="checkbox" id="dv-god"> Kuolemattomuus (+ loputon kestävyys)</label>
        <label><input type="checkbox" id="dv-fly"> Lentotila (välilyönti ylös, Ctrl alas)</label>
        <label><input type="checkbox" id="dv-speed"> Nopeus 3×</label>
        <div class="row"><button id="dv-heal">Paranna</button><button id="dv-res">+20 materiaaleja</button></div>
        <div class="row"><select id="dv-item">${Object.keys(ITEMS).map((k) => `<option value="${k}">${ITEMS[k].name}</option>`).join('')}</select>
          <input id="dv-n" type="number" min="1" max="999" value="10" style="width:52px"> <button id="dv-give">Anna</button></div>
        <div class="row"><button id="dv-foods">Kaikki ruoat</button><button id="dv-tools">Kaikki työkalut</button><button id="dv-all">Kaikki esineet</button><button id="dv-empty">Tyhjennä reppu</button></div>
        <div class="row">Nälkä: <button data-h="100">Täysi</button><button data-h="50">50</button><button data-h="20">20</button><button data-h="0">Tyhjä</button><button id="dv-nobuff">Poista bonukset</button></div>
      </section>
      <section><h4>Sää</h4>
        <div class="row" id="dv-weather"><button data-w="auto">Auto</button>${Object.entries(PRESETS).map(([k, p]) => `<button data-w="${k}">${p.name}</button>`).join('')}</div>
        <div class="row">Tuuli: <input type="range" id="dv-wind" min="-0.05" max="1" step="0.01"> <span id="dv-windv">auto</span></div>
        <div class="row"><button id="dv-gust">Puuska nyt</button><button id="dv-windauto">Tuuli auto</button></div>
        <div class="row">Sumu ×<input type="range" id="dv-fog" min="0" max="3" step="0.05" value="1"> <span id="dv-fogv">1.00</span></div>
      </section>
      <section><h4>Maailma</h4>
        <div class="row">${BIOMES.map(([n, b]) => `<button data-b="${b}">${n}</button>`).join('')}</div>
        <div class="row"><button id="dv-spawn">Aloituspaikka</button><button id="dv-seita">Lähin seita</button><button id="dv-awake">Herätä seidat</button></div>
        <div class="row"><button id="dv-hiisi">Kutsu hiisi</button><button id="dv-clear">Poista hiidet</button></div>
        <div class="row"><button id="dv-hirvi">Kutsu hirvi</button><button id="dv-peura">Kutsu peuroja</button><button id="dv-noanim">Poista eläimet</button></div>
      </section>`;
    document.body.appendChild(el);
    this.el = el;
    const $ = (id) => el.querySelector('#' + id);
    this.timeEl = $('dv-time');
    this.timeEl.oninput = () => { game.sky.t = parseFloat(this.timeEl.value); };
    el.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { game.sky.t = parseFloat(b.dataset.t); });
    el.querySelectorAll('[data-ts]').forEach((b) => b.onclick = () => { this.timeScale = parseFloat(b.dataset.ts); this.mark('[data-ts]', b); });
    $('dv-god').onchange = (e) => { this.god = e.target.checked; };
    $('dv-fly').onchange = (e) => { this.fly = e.target.checked; };
    $('dv-speed').onchange = (e) => { this.speed = e.target.checked ? 3 : 1; };
    $('dv-heal').onclick = () => { const p = game.player; p.hp = p.maxHp; p.stamina = p.maxSt; };
    const give = (k, n) => { game.inv.add(k, n ?? ITEMS[k].stack ?? 1); game.ui.inv(game.inv); };
    $('dv-res').onclick = () => { for (const k of Object.keys(ITEMS)) if (ITEMS[k].kind === 'Materiaali') give(k, 20); };
    $('dv-give').onclick = () => give($('dv-item').value, Math.max(1, parseInt($('dv-n').value, 10) || 1));
    $('dv-foods').onclick = () => Object.keys(FOODS).forEach((k) => ITEMS[k] && give(k, 10));
    $('dv-tools').onclick = () => Object.keys(ITEMS).forEach((k) => (WEAPONS[k] || ['jousi', 'vasara', 'soihtu'].includes(k)) && give(k, 1) || (k === 'puunuoli' && give(k, 50)));
    $('dv-all').onclick = () => Object.keys(ITEMS).forEach((k) => give(k, Math.min(10, ITEMS[k].stack || 1)));
    $('dv-empty').onclick = () => { game.inv.slots.fill(null); game.inv.changed?.(); game.ui.inv(game.inv); };
    el.querySelectorAll('[data-h]').forEach((b) => b.onclick = () => { game.player.hunger = parseFloat(b.dataset.h); game.updateFood(0); });
    $('dv-nobuff').onclick = () => { game.player.buffs = []; game.player.slowT = 0; game.updateFood(0); };
    el.querySelectorAll('[data-w]').forEach((b) => b.onclick = () => { game.weather.set(b.dataset.w); this.mark('[data-w]', b); });
    const wind = $('dv-wind');
    wind.oninput = () => { this.windOverride = Math.max(0, parseFloat(wind.value)); $('dv-windv').textContent = this.windOverride.toFixed(2); };
    $('dv-windauto').onclick = () => { this.windOverride = null; $('dv-windv').textContent = 'auto'; };
    $('dv-gust').onclick = () => { this.windOverride = null; $('dv-windv').textContent = 'auto'; game.forceGust(); };
    const fog = $('dv-fog');
    fog.oninput = () => { this.fogMul = parseFloat(fog.value); $('dv-fogv').textContent = this.fogMul.toFixed(2); };
    el.querySelectorAll('[data-b]').forEach((b) => b.onclick = () => this.toBiome(parseInt(b.dataset.b, 10)));
    $('dv-spawn').onclick = () => this.teleport(game.spawnPoint.x, game.spawnPoint.z);
    $('dv-seita').onclick = () => {
      const p = game.player.pos;
      const s = game.world.seitas.filter((x) => !x.awake).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0] || game.world.seitas[0];
      this.teleport(s.x + 4, s.z);
    };
    $('dv-awake').onclick = () => { for (const s of game.world.seitas) if (!s.awake) game.awaken(s); };
    $('dv-hiisi').onclick = () => {
      const p = game.player.pos;
      game.hiisi.spawn(p.x, p.z, []);
      const h = game.hiisi.list[game.hiisi.list.length - 1];
      if (h) { h.pos.x = p.x + Math.sin(game.player.facing) * 10; h.pos.z = p.z + Math.cos(game.player.facing) * 10; }
    };
    $('dv-clear').onclick = () => game.hiisi.clearAll();
    // eläimet 18 m pelaajan eteen (myös niitylle, vaikka ne muuten elävät vain metsissä)
    const animal = (kind) => {
      const p = game.player, x = p.pos.x + Math.sin(p.facing) * 18, z = p.pos.z + Math.cos(p.facing) * 18;
      const A = game.animals, ok = A.okSpot;
      A.okSpot = (qx, qz) => game.world.terrain.height(qx, qz) > 0.6;
      A.spawnHerd(kind, x, z);
      A.okSpot = ok;
    };
    $('dv-hirvi').onclick = () => animal('hirvi');
    $('dv-peura').onclick = () => animal('peura');
    $('dv-noanim').onclick = () => { game.animals.clear(); game.hares?.clear(); };
    el.addEventListener('mousedown', (e) => e.stopPropagation());
  }

  mark(sel, btn) { this.el.querySelectorAll(sel).forEach((b) => b.classList.toggle('on', b === btn)); }

  toggle() {
    this.open = !this.open;
    this.el.classList.toggle('hidden', !this.open);
    if (this.open && document.pointerLockElement) document.exitPointerLock();
    if (!this.open && this.g.state === 'play' && !this.g.input.noLock) this.g.resume();
  }

  teleport(x, z) {
    const g = this.g, p = g.player, T = g.world.terrain;
    p.pos.set(x, Math.max(T.height(x, z), 0) + 0.5, z);
    p.vel.set(0, 0, 0);
    g.world.preload(x, z, 2);
  }

  toBiome(b) {
    const T = this.g.world.terrain, p = this.g.player.pos;
    for (let r = 20; r < 900; r += 10) for (let a = 0; a < 6.28; a += 0.2) {
      const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = T.height(x, z);
      if (h > 0.5 && T.biome(x, z, h) === b && T.normal(x, z).y > 0.9) { this.teleport(x, z); this.g.ui.toast('Teleportattu: ' + BIOMES.find((q) => q[1] === b)[0]); return; }
    }
    this.g.ui.toast('Biomia ei löytynyt läheltä', 'bad');
  }

  update(dt) {
    this.frames++; this.acc += dt;
    if (this.acc >= 0.5) { this.fps = this.frames / this.acc; this.frames = 0; this.acc = 0; }
    if (this.god) { const p = this.g.player; p.hp = p.maxHp; p.stamina = p.maxSt; }
    if (!this.open) return;
    const g = this.g, p = g.player.pos;
    if (document.activeElement !== this.timeEl) this.timeEl.value = g.sky.t.toFixed(3);
    const tris = g.renderStats ? (g.renderStats / 1e6).toFixed(2) + ' M' : '–';
    this.el.querySelector('#dv-info').textContent =
      `${this.fps.toFixed(0)} FPS · kolmiot ${tris} · lohkot ${g.world.chunks.size}\n` +
      `Resoluutio ${g.renderer.domElement.width}×${g.renderer.domElement.height} (näyttö ${Math.round(innerWidth * devicePixelRatio)}×${Math.round(innerHeight * devicePixelRatio)}, dpr ${devicePixelRatio.toFixed(2)})\n` +
      `x ${p.x.toFixed(0)} z ${p.z.toFixed(0)} y ${p.y.toFixed(1)} · ${['Ranta', 'Niitty', 'Havumetsä', 'Suo', 'Tunturi', 'Meri', 'Aarnimetsä'][g.biome]}\n` +
      `Sää: ${PRESETS[g.weather.target].name}${g.weather.mode === 'auto' ? ' (auto)' : ''} · tuuli ${(g.windCtl ? g.windCtl.strength : 0).toFixed(2)} · metsä ${g.sky.forest.toFixed(2)}`;
  }
}
