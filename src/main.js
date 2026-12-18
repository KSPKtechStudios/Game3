// Saraja — pääsilmukka ja pelilogiikka.
import * as THREE from 'three';
import { World, TYPES } from './world.js';
import { WATER_LEVEL, BIOME_NAMES, BIOME } from './terrain.js';
import { Player } from './player.js';
import { HiisiManager } from './hiisi.js';
import { AnimalManager, loadAnimalModels } from './animals.js';
import { HareManager, loadHareModel } from './hares.js';
import { BuildUI } from './buildui.js';
import { Arrows } from './arrows.js';
import { GameMap } from './map.js';
import { BuildSystem } from './builds.js';
import { WetDrips } from './wet.js';
import { FOODS, BASE_HP, BASE_ST, BONUS_T, HUNGER_T, HUNGRY, FOOD_MAX } from './food.js';
import { Sky } from './sky.js';
import { Particles } from './particles.js';
import { Gore } from './gore.js';
import { WaterFX, BogMap } from './waterfx.js';
import { Campfires } from './campfires.js';
import { Sfx, MENU_VOL } from './audio.js';
import { UI } from './ui.js';
import { Input } from './input.js';
import { TouchControls, isTouchDevice } from './touch.js';
import { GODS, INTRO, ITEM_NAMES } from './lore.js';
import { Inventory, ITEMS, WEAPONS } from './inventory.js';

// inventaarion ollessa auki pelaajan ohjaus on vapaa (ukko seisoo paikallaan, maailma jatkaa)
const NULL_INPUT = { down: () => false, consume: () => false, moveX: 0, moveZ: 0, moveMag: 0 };
const LOAD_TIPS = [
  'Nälkäpalkki hupenee hiljalleen. Kylläisenä elinvoima palautuu, nälkäisenä ei, ja tyhjällä vatsalla kestävyyskin kulkee hitaasti.',
  'Marjat pidentävät kestävyyspalkkia ja paisti elinvoimapalkkia muutamaksi minuutiksi. Paisti myös sulaa hitaasti.',
  'Syö ruoka valitsemalla se pikavalikosta tai repussa hiiren oikealla. Täyteen vatsaan ei mahdu.',
  'Metsästä keihäällä tai jousella. Nylje kaatunut eläin (E) ja paista liha nuotiolla.',
  'Kartta (M) piirtyy vasta, kun olet kulkenut siellä. Merkitse tärkeät paikat omilla merkeillä.',
  'Poimi maasta risuja ja pikkukiviä: niistä saa puuta ja kiveä ensimmäiseen kivikirveeseen ja vasaraan.',
  'Pikkukiviä löytyy eniten rantakivikoista, mutta niitä on siellä täällä metsissäkin.',
  'Nuotio (B) pitää hiidet loitolla yön pimeydessä. Siihen tarvitaan viisi puuta ja kolme kiveä.',
  'Seitakivien valopylväät näkyvät kauas. Herätä kaikki viisi seitaa.',
  'Lakka palauttaa elinvoimaa paljon enemmän kuin mustikka. Lakkoja kasvaa soilla.',
  'Reppu aukeaa Tab-näppäimellä. Siellä voit myös valmistaa yksinkertaisia esineitä.',
  'Hiidet heräävät, kun yö laskeutuu. Pysy tulen lähellä.',
  'Juokseminen kuluttaa kestävyyttä. Hengähdä välillä.',
  'Syö marjoja (F), kun elinvoima on vähissä.',
  'Aarnimetsän jättiläiset ovat seisseet satoja vuosia. Niiden kaatamiseen tarvitaan sitkeyttä.',
];
import { Post, DEFAULT_GFX } from './post.js';
import { Grass } from './grass.js';
import { wind, windState, grassPhase, updateTrail, trail, updateTrample, trampleMap } from './materials.js';
import { loadTreeModels } from './models.js';
import { Weather } from './weather.js';
import { DevTools } from './devtools.js';
import { Menu, makeLogo } from './menu.js';
import latausKuva from '../assets/menu/lataus_suo.webp';
import introMp4 from '../assets/video/intro.mp4';
import { Achievements } from './achievements.js';

const SAVE_KEY = 'saraja-save-v1';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.pixelScale = 1;
    this.quality = true;
    const touchDev = isTouchDevice();
    // Mobiilissa oletuksena jälkikäsittely päällä, mutta vain kevyet efektit (vesi aaltoineen, heijastus ja vaahto
    // ovat jälkikäsittelyssä). Raskaat (SSAO, volumetriikka, bloom, SMAA) pois. Täysin kevyt tila valittavissa.
    this.gfxKey = touchDev ? 'saraja-gfx-m' : 'saraja-gfx3';
    try {
      const qs = localStorage.getItem('saraja-quality2');
      this.quality = qs ? qs !== 'kevyt' : true;
    } catch { this.quality = true; }
    this.post = new Post(this.renderer);
    this.gfx = touchDev ? { ...DEFAULT_GFX, volumetric: false, ssao: false, ssr: false, dof: false, bloom: false, smaa: false, grain: false } : { ...DEFAULT_GFX };
    try { Object.assign(this.gfx, JSON.parse(localStorage.getItem(this.gfxKey) || '{}')); } catch { /* oletukset */ }
    this.post.setGfx(this.gfx);
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 800);
    this.camera.layers.enable(1);   // kerros 1 = pienet kasvit (vesiheijastus ei piirrä niitä)
    this.sfx = new Sfx();
    this.openUis = new Set();
    this.ui = new UI(this);
    this.ach = new Achievements(this);
    this.trampleMap = trampleMap;   // testejä ja kehitystyökaluja varten
    this.menu = new Menu(this);
    this.dev = new DevTools(this);
    this.input = new Input(this.canvas, this);
    this.touch = this.input.touch ? new TouchControls(this) : null;
    this.state = 'menu';
    this.paused = false;
    this.camYaw = 0.6; this.camPitch = 0.35; this.camDist = 7; this.curDist = 7;
    this.effects = [];
    document.getElementById('intro').textContent = INTRO;
    addEventListener('resize', () => this.resize());
    addEventListener('beforeunload', () => { if (this.state !== 'menu') this.save(); });
    this.resize();

    const save = this.loadSave();
    this.setupWorld(save ? save.seed : (Math.random() * 1e9) | 0, save);
    this.ui.showMenu(!!save);
    this.clock = new THREE.Clock();
    this.bootFrames = 0;
    this.renderer.setAnimationLoop(() => this.loop());
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    // Näytön todellinen pikselitiheys (enintään 2×): muuten selain venyttää pienemmän kuvan ja se näyttää sumealta
    // (mobiilissa enintään 1,5×: puhelimen 3× tiheys kolminkertaistaisi työn ilman näkyvää hyötyä pienellä näytöllä)
    // resScale: automaattinen piirtotarkkuus (adaptRes), 0,5-1
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.input?.touch ? 1.5 : 2) / this.pixelScale * (this.resScale || 1));
    this.canvas.style.imageRendering = this.pixelScale > 1 || (this.resScale || 1) < 1 ? 'pixelated' : 'auto';
    this.renderer.setSize(w, h);
    if (this.post) this.post.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // Automaattinen piirtotarkkuus: jos kuvat piirtyvät hitaasti (keskiarvo yli 42 ms ~ alle 24 kuvaa/s), tarkkuutta
  // lasketaan 1/8 kerrallaan puoleen asti; kun peli pyörii taas sujuvasti (alle 18 ms noin 8 s), nostetaan takaisin.
  // Estää sen, että raskas näkymä (tiheä lehto, myrsky järvellä) kuormittaa näytönohjaimen niin, että selain jäätyy.
  adaptRes(raw) {
    if (this.state !== 'play' || this.paused || raw <= 0 || raw > 2) { this.resT = 0; return; }
    this.ftAvg = this.ftAvg ? this.ftAvg * 0.94 + raw * 0.06 : raw;
    this.resT = (this.resT || 0) + raw;
    const s = this.resScale || 1;
    if (this.ftAvg > 0.042 && s > 0.5 && this.resT > 2) { this.resScale = Math.max(0.5, s - 0.125); this.resT = 0; this.ftAvg = 0.03; this.resize(); }
    else if (this.ftAvg < 0.018 && s < 1 && this.resT > 8) { this.resScale = Math.min(1, s + 0.125); this.resT = 0; this.resize(); }
    else if (this.ftAvg >= 0.018 && this.ftAvg <= 0.042 && this.resT > 8) this.resT = 2;
  }

  hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } }
  loadSave() {
    try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return d && d.v === 1 ? d : null; } catch { return null; }
  }

  save() {
    if (!this.world) return;
    const p = this.player;
    const data = {
      v: 1, seed: this.world.seed, pos: [p.pos.x, p.pos.y, p.pos.z], hp: p.hp, inv: this.inv.toJSON(),
      removed: [...this.world.removed], fires: this.campfires.list.map((f) => [f.x, f.z]),
      awake: this.world.seitas.filter((s) => s.awake).map((s) => s.god.id),
      t: this.sky.t, day: this.sky.day, respawn: this.respawn, won: this.won,
      hunger: Math.round((p.hunger ?? 100) * 10) / 10, buffs: (p.buffs || []).map((b) => [b.k, Math.round(b.t)]), slowT: Math.round(p.slowT || 0), markers: this.map?.markers || [], builds: this.builds?.toJSON() || [],
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* tallennustila täynnä */ }
  }

  findSpawn(T) {
    for (let r = 0; r < 300; r += 4) {
      for (let a = 0; a < Math.PI * 2; a += 0.5) {
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const h = T.height(x, z);
        if (h > 1.5 && h < 12 && T.normal(x, z).y > 0.9) return { x, z };
      }
    }
    return { x: 0, z: 0 };
  }

  setupWorld(seed, save) {
    if (this.world) this.world.dispose();
    if (this.grass) this.grass.dispose();
    this.scene = new THREE.Scene();
    // Sumu tehdään jälkikäsittelyssä; tavallinen sumu vain matalalla laatutasolla
    this.scene.fog = this.quality ? null : new THREE.Fog(0x9fb4c4, 60, 225);
    this.sky = new Sky(this.scene);
    this.particles = new Particles(this.scene);
    this.gore = null;
    this.waterfx = new WaterFX(this.scene, this.particles, null);
    this.weather = new Weather(this.scene);
    this.sky.weather = this.weather.cur;
    this.debris = new Particles(this.scene, 500, 0.17); // tuulessa lentävät lehdet ja roskat
    this.world = new World(this.scene, seed, new Set(save?.removed || []));
    this.gore?.clear(); this.gore = new Gore(this.scene, this.world.terrain);
    if (this.waterfx) this.waterfx.T = this.world.terrain;
    this.player = new Player(this.scene, this.world);
    this.grass = new Grass(this.scene, this.world);
    this.world.water.visible = !this.quality; // korkealla laadulla vesi piirretään jälkikäsittelyssä (SSR)
    this.hiisi = new HiisiManager(this.scene, this.world, this.particles, this.sfx);
    this.animals = new AnimalManager(this.scene, this.world);
    this.hares = new HareManager(this.scene, this.world);
    this.arrows?.clear(); this.arrows = new Arrows(this.scene, this.world);
    this.map ||= new GameMap(this);
    this.map.load(save?.markers);
    this.builds?.clear(); this.builds = new BuildSystem(this); this.builds.load(save?.builds);
    this.campfires = new Campfires(this.scene, this.world, this.particles);
    this.inv = new Inventory();
    if (this.invOpen) this.toggleInventory(false);
    this.blessed = new Set();
    this.won = false;
    this.biome = 1;
    const T = this.world.terrain;
    const sp = this.findSpawn(T);
    this.spawnPoint = sp;
    this.respawn = { x: sp.x, z: sp.z };
    const p = this.player;
    p.pos.set(sp.x, T.height(sp.x, sp.z), sp.z);
    if (save) {
      p.pos.set(save.pos[0], save.pos[1], save.pos[2]);
      this.inv.load(save.inv);
      (save.fires || []).forEach(([x, z]) => this.campfires.add(x, z));
      for (const s of this.world.seitas) if ((save.awake || []).includes(s.god.id)) { this.world.awakenSeita(s); this.blessed.add(s.god.id); }
      this.sky.t = save.t ?? 0.3;
      this.sky.day = save.day ?? 1;
      if (save.respawn) this.respawn = save.respawn;
      this.won = !!save.won;
      if (this.won) this.sky.auroraBoost = 1;
    }
    this.applyBlessings();
    p.hunger = save?.hunger ?? 100; p.slowT = save?.slowT || 0; p.buffs = (Array.isArray(save?.buffs) ? save.buffs : []).filter((b) => FOODS[b[0]] && b[1] > 0).slice(0, FOOD_MAX).map(([k, t]) => ({ k, t }));
    this.updateFood(0);
    if (save) p.hp = clamp(save.hp ?? p.maxHp, 1, p.maxHp);
    p.facing = this.camYaw + Math.PI;
    p.animate(0, 0, false);
    this.world.preload(p.pos.x, p.pos.z, 2);
    this.saveTimer = 0; this.ukkoTimer = 8; this.songCd = 0;
    this.wasNight = this.sky.isNight;
  }

  start(cont) {
    this.sfx.init();
    if (!cont) {
      try { localStorage.removeItem(SAVE_KEY); } catch { /* ei tallennustilaa */ }
      // Maailman siemen: valikon kentästä (numero tai teksti) tai satunnainen
      const raw = (document.getElementById('seed-input')?.value || '').trim();
      let seed = (Math.random() * 1e9) | 0;
      if (raw) { seed = /^-?\d+$/.test(raw) ? parseInt(raw, 10) | 0 : [...raw].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7); }
      this.setupWorld(seed, null);
    }
    if (this.touch) this.touch.enterFullscreen();
    // uusi maailma: alkuteksti -> latausnäyttö -> herääminen; vanha maailma: suoraan latausnäyttö
    this.state = 'intro';
    const wake = () => { this.state = 'play'; this.input.pressed.clear(); if (!this.touch && navigator.userActivation?.isActive !== false) this.input.requestLock(); };
    if (!cont) { this.ui.hideMenu(); this.playIntro(() => this.showLoading(false, wake)); }
    else this.showLoading(true, wake);
    this.ui.toast(cont ? `Palaat Sarajaan. Päivä ${this.sky.day}.` : `Heräät Sarajan niityltä (siemen ${this.world.seed}). Etsi seitakivien valopylväät.`, 'myth');
    if (!cont) setTimeout(() => this.ui.toast('Kaada puita ja kerää kiviä. Nuotio (B) suojaa yöltä.'), 1500);
    this.welcomeT = 0;   // Tervetuloa-saavutus, kun peliä on pyörinyt 1,5 s (ei seinäkellolla: maailman luonti voi viedä sen ajan)
    this.save();
  }

  // Alkuvideo uuden maailman alussa (maailma latautuu taustalla). Hiiren vasen, napautus tai Esc ohittaa.
  // Lopussa video häivytetään mustaan, hetki pimeyttä, ja maailma häivyttyy esiin kuin heräämisenä.
  playIntro(done) {
    const ov = document.getElementById('introvid'), v = ov.querySelector('video'), hint = ov.querySelector('.skip');
    this.introUrl ||= URL.createObjectURL(new Blob([introMp4], { type: 'video/mp4' }));
    hint.textContent = this.touch ? 'Ohita napauttamalla' : 'Ohita: hiiren vasen tai Esc';
    ov.classList.remove('hidden', 'out', 'hint'); v.style.opacity = '0';
    this.introCover = true;
    let over = false;
    const timers = [];
    const finish = () => {
      if (over) return; over = true;
      removeEventListener('pointerdown', onPtr, true); removeEventListener('keydown', onKey, true);
      v.style.opacity = '0'; ov.classList.remove('hint');
      timers.forEach(clearTimeout);
      setTimeout(() => {   // 1,4 s häivytys + hetki pimeyttä, sitten latausnäyttö pimeän päälle
        v.pause(); done();
        setTimeout(() => { ov.classList.add('hidden'); v.removeAttribute('src'); v.load(); }, 1200);
      }, 2000);
    };
    const onPtr = (e) => { if (e.button === 0) { e.preventDefault(); e.stopPropagation(); finish(); } };
    const onKey = (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } };
    addEventListener('pointerdown', onPtr, true); addEventListener('keydown', onKey, true);
    v.onended = finish;
    v.src = this.introUrl; v.currentTime = 0;
    const p = v.play();
    if (p && p.catch) p.catch(finish);
    timers.push(setTimeout(() => { v.style.opacity = '1'; }, 300), setTimeout(() => ov.classList.add('hint'), 2500), setTimeout(() => ov.classList.remove('hint'), 9000));
  }

  // Latausnäyttö: maailma rakentuu ja piirtyy sen alla (lohkot, varjostimet). Kun lähilohkot ovat valmiina ja vinkki
  // on ehditty lukea, näkymä himmenee pimeäksi, hetki pimeyttä, ja maailma häivyttyy esiin.
  showLoading(fromMenu, done) {
    const el = document.getElementById('loadscr'), tipEl = el.querySelector('.lstip');
    if (!this.lsInit) {
      this.lsInit = true;
      el.querySelector('.lsbg').style.backgroundImage = `url(${latausKuva})`;
      // pyörivä merkki: kansanomainen solmusymboli (neljä toisiinsa kiertyvää silmukkanauhaa, keskellä risti,
      // sivuilla ristit kaarineen). Nauha on kolmijuovainen: leveä pronssi, tumma väli, ohut pronssi keskellä.
      const arm = 'M-13 31L-13-25A12 12 0 0 0-37-25A12 12 0 0 0-25-13L-22-13';
      const knot = [0, 90, 180, 270].map((r) => `<g transform="rotate(${r})">
        <path d="${arm}" stroke="#120c07" stroke-width="13" fill="none"/><path d="${arm}" stroke="#d8ac62" stroke-width="10" fill="none"/>
        <path d="${arm}" stroke="#2a1a0c" stroke-width="5.4" fill="none"/><path d="${arm}" stroke="#e8c27a" stroke-width="2" fill="none"/>
        <path d="M-9-47Q0-43 9-47" stroke="#120c07" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-9-47Q0-43 9-47" stroke="#d8ac62" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <path d="M0-45V-33M-5-38H5" stroke="#120c07" stroke-width="6.5"/><path d="M0-45V-33M-5-38H5" stroke="#d8ac62" stroke-width="3.6"/></g>`).join('');
      // pikselitaidetta: solmu piirretään pieneksi (34 px) kahdeksassa kiertokulmassa (4-kertainen symmetria -> 90° riittää),
      // värit lukitaan viiteen sävyyn ja reunat terävöitetään; kuvat vaihtuvat porrastetusti (ei sumeaa pyöritystä)
      const sp = el.querySelector('.lsspin'), N = 34, FR = 8;
      const PAL = [[18, 12, 7], [216, 172, 98], [42, 26, 12], [232, 194, 122], [224, 180, 106]];
      const frames = [];
      const mk = (i) => new Promise((res) => {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-52 -52 104 104" width="${N}" height="${N}"><g transform="rotate(${(i / FR) * 90})">${knot}<path d="M-6-6L6 6M6-6L-6 6" stroke="#120c07" stroke-width="7.5"/><path d="M-6-6L6 6M6-6L-6 6" stroke="#e0b46a" stroke-width="4.5"/></g></svg>`;
        const im = new Image();
        im.onload = () => {
          const c = document.createElement('canvas'); c.width = c.height = N;
          const x = c.getContext('2d'); x.drawImage(im, 0, 0, N, N);
          const d = x.getImageData(0, 0, N, N), p = d.data;
          for (let k = 0; k < p.length; k += 4) {
            if (p[k + 3] < 110) { p[k + 3] = 0; continue; }
            let bi = 0, bd = 1e9;
            for (let q = 0; q < PAL.length; q++) { const dd = (p[k] - PAL[q][0]) ** 2 + (p[k + 1] - PAL[q][1]) ** 2 + (p[k + 2] - PAL[q][2]) ** 2; if (dd < bd) { bd = dd; bi = q; } }
            p[k] = PAL[bi][0]; p[k + 1] = PAL[bi][1]; p[k + 2] = PAL[bi][2]; p[k + 3] = 255;
          }
          x.putImageData(d, 0, 0); res(c);
        };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
      Promise.all([...Array(FR).keys()].map(mk)).then((fs) => {
        frames.push(...fs);
        const ctx = sp.getContext('2d'); let fi = 0;
        const draw = () => { ctx.clearRect(0, 0, N, N); ctx.drawImage(frames[fi++ % FR], 0, 0); };
        draw(); setInterval(draw, 110);
      });
    }
    const lg = el.querySelector('.lslogo'); lg.innerHTML = ''; lg.append(makeLogo(0.62, 3.2));
    const tips = LOAD_TIPS.slice().sort(() => Math.random() - 0.5);
    let ti = 0;
    const showTip = () => { tipEl.innerHTML = '<b>VINKKI</b>'; tipEl.append(tips[ti++ % tips.length]); };
    showTip();
    const tipTimer = setInterval(() => { tipEl.classList.add('fade'); setTimeout(() => { showTip(); tipEl.classList.remove('fade'); }, 700); }, 6500);
    el.classList.remove('out', 'dark'); void el.offsetWidth; el.classList.add('on');
    this.introCover = true;
    const t0 = performance.now();
    setTimeout(() => {   // latausnäyttö on peittävä: valikko pois ja maailma piirtyy taustalla
      if (fromMenu) this.ui.hideMenu();
      this.introCover = false;
      const poll = setInterval(() => {
        const el2 = performance.now() - t0, ready = !this.world.queue.length;
        if (!((ready && el2 > (fromMenu ? 3800 : 4500)) || el2 > 20000)) return;
        clearInterval(poll);
        el.classList.add('dark');                                   // logo ja kuva himmenevät pimeään
        setTimeout(() => {
          clearInterval(tipTimer);
          done();
          el.classList.add('out'); el.classList.remove('on');        // pimeys väistyy: herääminen
        }, 1200 + 1100);
      }, 200);
    }, 950);
  }

  resume() {
    this.paused = false;
    this.ui.showPause(false);
    if (!this.input.noLock) this.input.requestLock();
  }

  // Onko jokin pelin käyttöliittymä auki (reppu; tulevat arkku, työpöytä yms. lisäävät itsensä openUis-joukkoon).
  // Silloin maailman äänet sumenevat.
  isUiOpen() { return this.invOpen || this.openUis.size > 0; }

  // inventaario auki/kiinni (Tab). Työpöydällä osoitin vapautetaan; peli ei pysähdy.
  // Kartta (M)
  toggleMap(v) {
    const open = v ?? !this.mapOpen;
    if (open && (this.state !== 'play' || this.paused || this.invOpen || this.buildOpen)) return;
    if (open !== this.mapOpen) this.sfx.uiSound(open ? 'reppuAuki' : 'reppuKiinni', (open ? MENU_VOL.bagOpen : MENU_VOL.bagClose) * 0.5);
    this.mapOpen = open;
    this.map.show(open);
    document.body.classList.toggle('inv-open', open);
    if (open) { if (document.pointerLockElement) document.exitPointerLock(); }
    else { this.save(); if (this.state === 'play' && !this.paused && !this.input.noLock) this.input.requestLock(); }
  }

  // Rakennusvalikko: vasara valittuna pikavalikossa ja hiiren vasen (tai B-näppäin vasara kädessä)
  toggleBuild(v) {
    const open = v ?? !this.buildOpen;
    if (open && (this.state !== 'play' || this.paused || this.invOpen)) return;
    this.buildUI ||= new BuildUI(this);
    if (open !== this.buildOpen) this.sfx.uiSound(open ? 'reppuAuki' : 'reppuKiinni', (open ? MENU_VOL.bagOpen : MENU_VOL.bagClose) * 0.6);
    this.buildOpen = open;
    this.buildUI.show(open);
    document.body.classList.toggle('inv-open', open);
    document.body.classList.toggle('bld-open', open);
    if (open) { if (document.pointerLockElement) document.exitPointerLock(); }
    else if (this.state === 'play' && !this.paused && !this.input.noLock) this.input.requestLock();
  }

  // Kirstu aukeaa repun yhteyteen (valmistuspaneelin paikalle); repun sulkeminen sulkee kirstun
  openChest(b) {
    if (this.state !== 'play' || this.paused) return;
    this.ui.invui.setChest(b); this.ui.invui.page = 0;
    if (!this.invOpen) this.toggleInventory(true); else this.ui.invui.setPage(0);
  }
  toggleInventory(v) {
    const open = v ?? !this.invOpen;
    if (open && (this.state !== 'play' || this.paused)) return;
    if (!open && this.ui.invui.chest) { this.ui.invui.setChest(null); this.save(); }
    if (open !== this.invOpen) this.sfx.uiSound(open ? 'reppuAuki' : 'reppuKiinni', open ? MENU_VOL.bagOpen : MENU_VOL.bagClose);
    this.invOpen = open;
    this.ui.invui.show(open);
    document.body.classList.toggle('inv-open', open);
    if (open) { if (document.pointerLockElement) document.exitPointerLock(); }
    else if (this.state === 'play' && !this.paused && !this.input.noLock) this.input.requestLock();
  }

  // Inventaarion näkymä: maailma himmennetään WebGL:ssä (taustahehku hahmon takana ja varjo jalkoihin), ja
  // pelaajan oma malli piirretään keskelle omalla kameralla ja valoilla (kerros 5) himmennyksen päälle.
  renderPreview() {
    const iu = this.ui.invui, m = this.player?.model;
    const R = this.renderer, cr = R.domElement.getBoundingClientRect();
    const pv = this.pv ||= (() => {
      const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
      cam.layers.set(5);
      const rig = new THREE.Group();
      const key = new THREE.DirectionalLight(0xffd8b0, 4.6), fill = new THREE.DirectionalLight(0x9fb2cc, 1.4), rim = new THREE.DirectionalLight(0xffb070, 4.0);
      const hemi = new THREE.HemisphereLight(0xd0d4d8, 0x4a3626, 1.6);
      key.position.set(-2.4, 3.2, 2.6); fill.position.set(3, 1.2, 2); rim.position.set(1.8, 2.2, -3.5);
      for (const l of [key, fill, rim, hemi]) { l.layers.set(5); rig.add(l); if (l.target) rig.add(l.target); }
      const dim = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
        uniforms: { rect: { value: new THREE.Vector4() }, res: { value: new THREE.Vector2() }, show: { value: 1 } },
        vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `uniform vec4 rect; uniform vec2 res; uniform float show;
          void main(){
            vec2 p = gl_FragCoord.xy / res, q = (p - 0.5) * vec2(res.x / res.y, 1.0);
            float a = 0.66 + 0.26 * smoothstep(0.3, 1.0, length(q));
            vec3 col = vec3(0.012, 0.009, 0.007);
            vec2 c = vec2((rect.x + rect.z) * 0.5, mix(rect.y, rect.w, 0.58));
            vec2 d = (p - c) * vec2(res.x / res.y, 1.0);
            float g = exp(-dot(d, d) * 9.0) * show;                       // lämmin hehku hahmon takana
            col += vec3(0.20, 0.085, 0.03) * g; a -= 0.12 * g;
            vec2 f = (p - vec2(c.x, rect.y + (rect.w - rect.y) * 0.03)) * vec2(res.x / res.y * 5.0, 22.0);
            a += 0.3 * exp(-dot(f, f)) * show;                            // varjo jalkoihin
            gl_FragColor = vec4(col, clamp(a, 0.0, 0.94));
          }`,
      }));
      const dimScene = new THREE.Scene(); dimScene.add(dim);
      return { cam, rig, dim, dimScene, ortho: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), col: new THREE.Color() };
    })();
    const r = iu.holeRect();
    const ac = R.autoClear;
    R.setRenderTarget(null); R.autoClear = false;
    const U = pv.dim.material.uniforms;
    U.res.value.set(cr.width * R.getPixelRatio(), cr.height * R.getPixelRatio());
    if (r) U.rect.value.set((r.left - cr.left) / cr.width, (cr.bottom - r.bottom) / cr.height, (r.right - cr.left) / cr.width, (cr.bottom - r.top) / cr.height);
    U.show.value = r ? 1 : 0;
    R.render(pv.dimScene, pv.ortho);
    if (r && m && r.width > 4) {
      if (pv.rig.parent !== this.scene) this.scene.add(pv.rig);
      m.root.traverse((o) => o.layers.enable(5));
      const p = this.player, yaw = p.facing + iu.rot;
      const tx = p.pos.x, ty = m.root.position.y + 0.98, tz = p.pos.z, d = 5.6;
      pv.rig.position.set(tx, ty, tz); pv.rig.rotation.y = yaw; pv.rig.updateMatrixWorld(true);
      pv.cam.position.set(tx + Math.sin(yaw) * d, ty + 0.3, tz + Math.cos(yaw) * d);
      pv.cam.aspect = r.width / r.height; pv.cam.updateProjectionMatrix();
      pv.cam.lookAt(tx, ty - 0.02, tz);
      const x = r.left - cr.left, y = cr.bottom - r.bottom, fog = this.scene.fog;
      this.scene.fog = null;
      R.setScissorTest(true); R.setScissor(x, y, r.width, r.height); R.setViewport(x, y, r.width, r.height);
      R.clear(false, true, false);
      R.render(this.scene, pv.cam);
      R.setScissorTest(false); R.setViewport(0, 0, cr.width, cr.height);
      this.scene.fog = fog;
    }
    R.autoClear = ac;
  }

  onLockChange(locked) {
    if (!locked && (this.invOpen || this.mapOpen || this.buildOpen)) return;   // reppu, kartta tai rakennusvalikko avattiin: ei taukoa
    if (!locked && this.dev && this.dev.open) return; // työkalut auki: ei taukoa
    if (!locked && this.state === 'play' && !this.input.noLock) { this.paused = true; this.ui.showPause(true); this.save(); }
    if (locked) { this.paused = false; this.ui.showPause(false); }
  }

  // ---------- Tuuli ----------
  // Perustuuli + satunnaiset puuskat (illalla ja yöllä useammin ja voimakkaampina). Ohjaa puiden ja ruohon
  // taipumaa (windState), tuulessa lentäviä roskia ja metsän huminaa.
  updateWind(dt) {
    const W = this.windCtl ||= { angle: Math.random() * 6.28, env: 0, phase: 'idle', t: 8, peak: 0, strength: 0.1, debris: 0 };
    const nightish = Math.max(this.sky.night, 1 - Math.min(1, Math.abs(this.sky.sunDir.y) / 0.3));
    W.angle += Math.sin(this.sky.elapsed * 0.05) * dt * 0.03;
    W.t -= dt;
    if (W.phase === 'idle' && W.t <= 0) {
      W.phase = 'rise'; W.t = 3 + Math.random() * 2;
      W.peak = Math.min(1, (0.45 + Math.random() * 0.4) * (0.75 + nightish * 0.4) * (this.weather ? this.weather.cur.gust : 1));
      W.angle += (Math.random() - 0.5) * 0.8;
    } else if (W.phase === 'rise') {
      W.env = Math.min(1, W.env + dt / 3.5);
      if (W.t <= 0) { W.phase = 'hold'; W.t = 4 + Math.random() * 7; }
    } else if (W.phase === 'hold') {
      if (W.t <= 0) W.phase = 'fall';
    } else if (W.phase === 'fall') {
      W.env = Math.max(0, W.env - dt / 5);
      if (W.env <= 0) { W.phase = 'idle'; W.t = ((nightish > 0.5 ? 10 : 22) + Math.random() * (nightish > 0.5 ? 20 : 40)) / (this.weather ? this.weather.cur.gust : 1); }
    }
    const ease = W.env * W.env * (3 - 2 * W.env);
    const base = 0.03 + nightish * 0.05;
    W.strength = Math.min(1, base + (this.weather ? this.weather.cur.wind : 0) + ease * W.peak);
    if (this.dev && this.dev.windOverride !== null) W.strength = this.dev.windOverride;
    const dx = Math.cos(W.angle), dz = Math.sin(W.angle);
    windState.value.set(dx, dz, W.strength, 0);

    // Tuulessa lentävät hiukkaset vain metsässä (määrä metsän tiheyden mukaan):
    //  - pieni pöly/siitepöly: yleisempää, jo kevyessä tuulessa
    //  - kunnon roskat (lehdet, neulaset, kaarna): harvoin, vain kovissa puuskissa
    const forest = this.sky.forest;
    if (this.state === 'play' && forest > 0.15) {
      const misty = this.biome === BIOME.AARNI || this.biome === BIOME.SUO;   // vaalea pöly vain aarnimetsässä ja suolla
      W.dust = misty ? (W.dust || 0) + dt * Math.max(0, W.strength - 0.12) * 10 * forest : 0;
      W.debris += dt * Math.max(0, W.strength - 0.45) * 14 * forest;
      const c = this.camera.position, T = this.world.terrain;
      const spawn = (sys, color, size) => {
        const side = (Math.random() - 0.5) * 30, back = 4 + Math.random() * 22;
        const x = c.x - dx * back - dz * side, z = c.z - dz * back + dx * side;
        const y = T.height(x, z) + 0.3 + Math.random() * 6;
        const sp = (3 + W.strength * 8) * size;
        sys.emit(x, y, z, 1, color, { speed: 0.5, up: 0.4, grav: size > 0.9 ? -0.35 : -0.05, life: 4 + Math.random() * 3, spread: 0.5, vel: [dx * sp, 0.3, dz * sp] });
      };
      // hiukkasmateriaali ei reagoi valoon -> väri ympäristön valon mukaan, ettei yöllä hehku valkoisena
      const light = (0.07 + 0.93 * (1 - this.sky.night)) * (1 - this.sky.deep * 0.45);
      const dustCols = [0xd8d0b0, 0xc8c098, 0xe0d8c0];
      while (W.dust >= 1) { W.dust -= 1; spawn(this.particles, new THREE.Color(dustCols[(Math.random() * 3) | 0]).multiplyScalar(light), 0.8); }
      const cols = [0xb08a3a, 0x8a6a30, 0x6f8a3a, 0xc4a24a, 0x5a4630];
      while (W.debris >= 1) { W.debris -= 1; spawn(this.debris, new THREE.Color(cols[(Math.random() * cols.length) | 0]).multiplyScalar(light), 1); }
    }
    // Humina: hiljainen pohja, metsässä voimakkaampi (aarnimetsässä eniten), puuskassa hieman lisää
    this.sfx.setWind(0.03 + this.sky.forest * 0.1 + this.sky.deep * 0.12 + W.strength * 0.1, W.strength);
  }

  forceGust() {
    const W = this.windCtl;
    if (!W) return;
    W.phase = 'rise'; W.t = 3; W.peak = 0.9; W.angle += (Math.random() - 0.5) * 0.8;
  }

  setQuality(q) {
    this.quality = q;
    this.scene.fog = q ? null : new THREE.Fog(this.sky.fogColor.getHex(), 60, 225);
    this.grass.radius = q ? 46 : 26;
    this.grass.last = null;
    this.world.water.visible = !q;
    this.renderer.toneMappingExposure = 1.05;
    try { localStorage.setItem('saraja-quality2', q ? 'korkea' : 'kevyt'); } catch { /* ei tallennustilaa */ }
    this.ui.qualityLabel(q);
    if (this.state !== 'menu') this.ui.toast(q ? 'Grafiikka: korkea' : 'Grafiikka: kevyt (ei jälkikäsittelyä)');
  }

  setGfx(key, val) {
    this.gfx[key] = val;
    this.post.setGfx(this.gfx);
    try { localStorage.setItem(this.gfxKey, JSON.stringify(this.gfx)); } catch { /* ei tallennustilaa */ }
  }

  applyBlessings() {
    const p = this.player;
    p.blessHp = this.blessed.has('mielikki') ? 30 : 0;
    p.blessSt = this.blessed.has('tapio') ? 30 : 0;
    this.updateFood(0);
    this.ui.blessings(GODS.filter((g) => this.blessed.has(g.id)));
  }

  // ---------- Toiminnot ----------
  resolveSwing(fist = false) {
    const p = this.player;
    const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
    let hitAny = false;
    for (const h of this.hiisi.list) {
      if (h.dead) continue;
      const dx = h.pos.x - p.pos.x, dz = h.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < 2.7 && (dx * fx + dz * fz) / Math.max(d, 0.01) > 0.35) {
        this.hiisi.damage(h, fist ? (this.blessed.has('ukko') ? 14 : 9) : (this.blessed.has('ukko') ? 35 : 25), fx, fz);
        if (h.dead) this.ui.toast('Hiisi hajosi savuksi.', 'good');
        hitAny = true;
      }
    }
    if (hitAny) return;
    // metsästys: lyönti tai keihäs eläimeen tai jänikseen edessä
    const wpn = this.ui.selectedItem(), W = WEAPONS[wpn] || WEAPONS._nyrkki, dmg = W.dmg, reach = W.reach;
    for (const a of this.animals.list) {
      if (a.dead) continue;
      const dx = a.pos.x - p.pos.x, dz = a.pos.z - p.pos.z, d = Math.hypot(dx, dz) - a.S.r * a.s;
      if (d < reach && (dx * fx + dz * fz) / Math.max(Math.hypot(dx, dz), 0.01) > 0.3) { this.animals.damage(a, dmg, p.pos.x, p.pos.z, this); return; }
    }
    for (const h of this.hares.list) {
      if (h.dead) continue;
      const dx = h.pos.x - p.pos.x, dz = h.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < reach && (dx * fx + dz * fz) / Math.max(d, 0.01) > 0.3) { this.hares.damage(h, dmg, p.pos.x, p.pos.z, this); return; }
    }
    const cx = p.pos.x + fx * 1.1, cz = p.pos.z + fz * 1.1;
    let best = null, bd = Infinity;
    for (const it of this.world.nearbyItems(cx, cz, 0.9)) {
      const def = TYPES[it.type];
      if (!def || !def.hp || !def.drop) continue;
      const d = this.world.itemDist(it, cx, cz);   // maapuuta voi lyödä mistä kohtaa tahansa
      if (d > 0.9 + it.r + (it.log ? it.log.rad : 0)) continue;
      if (d < bd) { bd = d; best = it; }
    }
    if (!best) return;
    const def = TYPES[best.type];
    if (W.axe && (def.tier || 1) > (W.tier || 1)) {   // kova puu: kivikauden terä kimpoaa
      this.sfx.stone(); this.particles.emit(best.x, Math.max(best.y, p.pos.y) + 1, best.z, 5, 0xd8d0b8, { speed: 2, up: 2 });
      if (!(this.hardT > performance.now())) { this.hardT = performance.now() + 4000; this.ui.toast(`Terä kimpoaa kovasta ${best.type === 'honka' ? 'hongasta' : 'kelosta'}. Tarvitset paremman kirveen.`, 'bad'); }
      return;
    }
    // kirves kaataa puuta, vasara louhii kiveä; nyrkki ja muut välineet kaatavat vain pehmeät taimet ja suopuut,
    // isoon puuhun ne tekevät naarmun. Koskematon puu toipuu 30 sekunnissa.
    const now = performance.now();
    if (!def.rock && best.hitT && now - best.hitT > 30000) best.hp = def.hp;
    best.hitT = now;
    best.hp -= def.rock ? W.mine : (W.axe || def.soft) ? W.chop : 0.02;
    if (!def.rock && !W.axe && !def.soft && !(this.fistT > now)) { this.fistT = now + 6000; this.ui.toast('Nyrkein ei puuta kaadeta. Tarvitset kirveen; taimia ja risuja saa ilmankin.'); }
    const hy = Math.max(best.y, p.pos.y) + 1;
    if (!def.rock) { this.sfx.chop(); this.particles.emit(best.x, hy, best.z, 8, 0xc9a26b, { speed: 3, up: 3 }); }
    else { this.sfx.stone(); this.particles.emit(best.x, hy - 0.4, best.z, 8, 0x8a8a86, { speed: 3, up: 3 }); }
    if (best.hp <= 0) {
      this.world.removeItem(best);
      const roll = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
      const [k, n, nMax] = def.drop, tier = W.tier || 1;
      const got = { [k]: nMax == null ? n + (Math.random() < 0.5 ? 1 : 0) : roll(n, nMax) };
      for (const [xk, lo, hi, ch, t0 = 0, t1 = 9] of def.extra || []) if (tier >= t0 && tier <= t1 && Math.random() < ch) got[xk] = (got[xk] || 0) + roll(lo, hi);
      for (const [gk, gn] of Object.entries(got)) this.gain(gk, gn);
      // koivusta tuohta, havupuusta joskus pihkaa
      if (def.birch) this.gain('tuohi', 1 + (Math.random() < 0.5 ? 1 : 0));
      else if (def.tree && ['kuusi', 'manty', 'honka', 'aarnikuusi', 'suomanty'].includes(best.type) && Math.random() < 0.55) this.gain('pihka', 1);
      if (def.tree) {
        this.sfx.fell();
        this.particles.emit(best.x, best.y + 4, best.z, 40, TYPES[best.type]?.birch ? 0x74a03c : 0x24452a, { speed: 3, up: 2, spread: 3, life: 1.4, grav: -4 });
      } else {
        this.particles.emit(best.x, best.y + 0.5, best.z, 25, 0x77756f, { speed: 4, up: 4, spread: 1 });
      }
    }
  }

  findFocus() {
    const p = this.player;
    let best = null, bd = Infinity;
    for (const s of this.world.seitas) {
      const d = Math.hypot(s.x - p.pos.x, s.z - p.pos.z);
      if (d < 4.5 && d < bd) { bd = d; best = { kind: 'seita', target: s }; }
    }
    if (best) return best;
    for (const it of this.world.nearbyItems(p.pos.x, p.pos.z, 2.2)) {
      if (!TYPES[it.type]?.pick) continue;
      const d = Math.hypot(it.x - p.pos.x, it.z - p.pos.z);
      if (d < bd) { bd = d; best = { kind: 'pick', target: it }; }
    }
    if (best) return best;
    const bo = this.builds?.focus(p.pos.x, p.pos.z);
    if (bo) return { kind: 'build', target: bo };
    const car = this.animals.carcassNear(p.pos.x, p.pos.z) || this.hares.carcassNear(p.pos.x, p.pos.z);
    if (car) return { kind: 'carcass', target: car };
    const nf = this.campfires.nearest(p.pos.x, p.pos.z);
    if (nf && nf.dist < 3.2 && this.inv.count('raakaliha') && !this.cook) return { kind: 'cook', target: nf };
    const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
    for (const it of this.world.nearbyItems(p.pos.x + fx * 1.1, p.pos.z + fz * 1.1, 0.9)) {
      const def = TYPES[it.type];
      if (def?.drop) return { kind: def.rock ? 'mine' : 'chop', target: it };
    }
    return null;
  }

  interact(focus) {
    if (!focus) return;
    if (focus.kind === 'seita') {
      const s = focus.target;
      if (s.awake) { this.ui.rune(s.god); return; }
      this.awaken(s);
    } else if (focus.kind === 'build') {
      this.builds.use(focus.target);
    } else if (focus.kind === 'carcass') {
      const a = focus.target;
      a.looted = true;
      const loot = a.S ? a.S.loot : { raakaliha: 1, nahka: 1 };
      for (const [k, n] of Object.entries(loot)) this.gain(k, n);
      this.sfx.chop();
      this.particles.emit(a.pos.x, a.pos.y + 0.4, a.pos.z, 12, 0x7a1414, { speed: 2, up: 2, life: 0.7 });
      // nyljetty raato vajoaa pois
      if (a.group) setTimeout(() => { a.group.visible = false; if (a.deadT !== undefined) a.deadT = 1e9; }, 400);
    } else if (focus.kind === 'cook') {
      this.inv.remove('raakaliha', 1);
      this.cook = { t: 0, dur: 6, x: focus.target.x, z: focus.target.z };
      this.sfx.fire();
      this.ui.inv(this.inv);
    } else if (focus.kind === 'pick') {
      const it = focus.target;
      const [k, n] = TYPES[it.type].pick;
      this.world.removeItem(it);
      this.sfx.pick();
      this.gain(k, n);
    }
  }

  awaken(s) {
    this.world.awakenSeita(s);
    this.blessed.add(s.god.id);
    this.applyBlessings();
    this.player.hp = this.player.maxHp;
    this.sfx.kantele(8);
    this.ui.rune(s.god);
    this.particles.emit(s.x, s.y + 2, s.z, 80, 0xffd27a, { speed: 5, up: 6, grav: -2, life: 2, spread: 2 });
    if (s.god.id === 'ukko') { this.sfx.thunder(); this.sky.flash = 1; }
    const count = this.world.seitas.filter((x) => x.awake).length;
    this.ui.toast(`${s.god.name} herää. Seitoja herätetty ${count}/5.`, 'myth');
    if (count === 5 && !this.won) {
      this.won = true;
      this.sky.auroraBoost = 1;
      setTimeout(() => { this.sfx.kantele(14); this.ui.showWin(); if (document.pointerLockElement) document.exitPointerLock(); }, 5000);
    }
    this.save();
  }

  // kerätty tavara reppuun; jos ei mahdu, ylijäämä jää maahan (katoaa)
  gain(k, n) {
    const left = this.inv.add(k, n);
    if (n - left > 0) this.ui.toast(`+${n - left} ${ITEM_NAMES[k]}`, 'good');
    if (left > 0) this.ui.toast('Reppu on täynnä.', 'bad');
  }

  // Ruoka: nälkä hupenee (pelaajan rasituksen mukaan), bonukset pidentävät palkkeja määräajaksi.
  // Enimmäiselinvoima = perustaso + siunaus + elinvoimabonus; enimmäiskestävyys samoin.
  updateFood(dt) {
    const p = this.player;
    if (!p) return;
    if (!Array.isArray(p.buffs)) p.buffs = []; p.hunger ??= 100;
    if (dt > 0) {
      const h0 = p.hunger;
      const slow = p.slowT > 0 ? 0.5 : 1;
      p.hunger = Math.max(0, p.hunger - (100 / HUNGER_T) * (p.hungerMul || 1) * slow * dt);
      if (p.slowT > 0) p.slowT = Math.max(0, p.slowT - dt);
      if (h0 >= HUNGRY && p.hunger < HUNGRY) this.ui.toast('Olet nälkäinen. Elinvoima ei enää palaudu kunnolla.', 'bad');
      if (h0 > 0 && p.hunger <= 0) this.ui.toast('Nälkä heikentää sinua: kestävyys palautuu hitaasti ja kaikki on raskaampaa.', 'bad');
      for (const b of p.buffs) b.t -= dt;
      const gone = p.buffs.filter((b) => b.t <= 0);
      if (gone.length) { p.buffs = p.buffs.filter((b) => b.t > 0); this.ui.toast(`Ruoan vaikutus loppui (${gone.map((b) => ITEMS[b.k].name.toLowerCase()).join(', ')}).`); }
    }
    const mul = this.blessed.has('mielikki') ? 1.25 : 1;
    let hpB = 0, stB = 0;
    for (const b of p.buffs) { hpB += (FOODS[b.k].hp || 0) * mul; stB += FOODS[b.k].st || 0; }   // eri ruoat pinoutuvat
    p.bonusHp = Math.round(hpB); p.bonusSt = Math.round(stB);
    p.maxHp = Math.round(BASE_HP + (p.blessHp || 0) + hpB);
    p.maxSt = Math.round(BASE_ST + (p.blessSt || 0) + stB);
    p.hp = Math.min(p.hp, p.maxHp); p.stamina = Math.min(p.stamina, p.maxSt);
    this.ui.food(p);
  }

  // Syö yksi annos ruokaa k repun paikasta i (tai mistä tahansa). Täyteen vatsaan ei mahdu.
  eatItem(k, i = null) {
    const p = this.player, F = FOODS[k];
    if (!F) { if (k === 'raakaliha') this.ui.toast('Raakaa lihaa ei syödä. Paista se nuotiolla (E nuotion vieressä).', 'bad'); return false; }
    if (!Array.isArray(p.buffs)) p.buffs = []; p.hunger ??= 100;
    const lasting = F.st || F.hp;
    if (lasting && p.buffs.some((b) => b.k === k)) { this.ui.toast(`Olet jo syönyt ${F.name}. Samaa ruokaa ei voi syödä uudelleen ennen kuin sen vaikutus loppuu.`, 'bad'); return false; }
    if (lasting && p.buffs.length >= FOOD_MAX) { this.ui.toast(`Vatsassa on jo ${FOOD_MAX} ruokaa. Odota, että jonkin vaikutus loppuu.`, 'bad'); return false; }
    if (i != null && this.inv.slots[i]?.k === k) this.inv.takeAt(i); else if (!this.inv.remove(k, 1) && !this.inv.count(k)) return false;
    p.hunger = Math.min(100, p.hunger + F.fill);
    const parts = [`+${F.fill} kylläisyyttä`];
    if (lasting) p.buffs.push({ k, t: BONUS_T });
    if (F.st) { parts.push(`kestävyys +${F.st} (${BONUS_T / 60} min)`); }
    if (F.hp) { parts.push(`elinvoima +${Math.round(F.hp * (this.blessed.has('mielikki') ? 1.25 : 1))} (${BONUS_T / 60} min)`); }
    if (F.slow) { p.slowT = F.slow; parts.push('sulaa hitaasti'); }
    this.updateFood(0);
    p.hp = Math.min(p.maxHp, p.hp + (F.heal || 0) + F.fill * 0.25);   // syödessä vähän elinvoimaa heti (sieni enemmän)
    if (F.heal) parts.push(`parantaa ${F.heal}`);
    this.ui.toast(`Söit ${F.name}: ${parts.join(', ')}.`, 'good');
    this.sfx.eat();
    this.ui.inv(this.inv);
    return true;
  }

  // F: valittu ruoka, muuten ravitsevin repussa oleva
  eat() {
    const si = this.ui.sel, s = this.inv.slots[si];
    if (s && FOODS[s.k]) { this.eatItem(s.k, si); return; }
    const best = Object.keys(FOODS).filter((k) => this.inv.count(k)).sort((a, b) => FOODS[b].fill - FOODS[a].fill)[0];
    if (!best) { this.ui.toast(this.inv.count('raakaliha') ? 'Paista liha nuotiolla ennen syömistä.' : 'Sinulla ei ole ruokaa. Poimi marjoja tai metsästä.', 'bad'); return; }
    this.eatItem(best);
  }

  // Jousi: nuoli pelaajan rinnalta kohti kameran keskisäteen pistettä
  shoot() {
    const p = this.player;
    if ((this.bowCd || 0) > 0) return;
    if (!this.inv.count('puunuoli')) { this.ui.toast('Ei nuolia. Valmista puunuolia repussa.', 'bad'); return; }
    this.inv.remove('puunuoli', 1);
    this.bowCd = 0.85;
    const cam = this.camera, dir = new THREE.Vector3(); cam.getWorldDirection(dir);
    const target = cam.position.clone().addScaledVector(dir, 70);
    const from = new THREE.Vector3(p.pos.x, p.pos.y + 1.45, p.pos.z).addScaledVector(new THREE.Vector3(dir.x, 0, dir.z).normalize(), 0.4);
    const d = target.sub(from).normalize();
    p.facing = Math.atan2(d.x, d.z);
    this.arrows.shoot(from, d);
    this.sfx.swish();
    this.ui.inv(this.inv);
  }

  build() {
    const p = this.player;
    const puu = this.inv.count('puu'), kivi = this.inv.count('kivi');
    if (puu < 5 || kivi < 3) { this.ui.toast(`Nuotioon tarvitaan 5 puuta ja 3 kiveä (sinulla ${puu} ja ${kivi}).`, 'bad'); return; }
    const x = p.pos.x + Math.sin(p.facing) * 2.2, z = p.pos.z + Math.cos(p.facing) * 2.2;
    if (this.world.terrain.height(x, z) < 0.3) { this.ui.toast('Et voi sytyttää tulta veteen.', 'bad'); return; }
    this.inv.remove('puu', 5); this.inv.remove('kivi', 3);
    this.campfires.add(x, z);
    this.respawn = { x, z };
    this.sfx.fire();
    this.ui.toast('Nuotio sytytetty. Se lämmittää, karkottaa hiidet ja on nyt lepopaikkasi.', 'good');
    this.save();
  }

  song() {
    if (!this.blessed.has('vainamoinen')) return;
    if (this.songCd > 0) { this.ui.toast(`Ääni lepää vielä ${Math.ceil(this.songCd)} s.`); return; }
    this.songCd = 40;
    this.sfx.kantele(10);
    const p = this.player;
    let n = 0;
    for (const h of this.hiisi.list) {
      if (!h.dead && Math.hypot(h.pos.x - p.pos.x, h.pos.z - p.pos.z) < 20) { this.hiisi.kill(h); n++; }
    }
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2;
      this.particles.emit(p.pos.x + Math.cos(a) * 3, p.pos.y + 1, p.pos.z + Math.sin(a) * 3, 3, 0xffe08a, { speed: 6, up: 1, grav: 0, life: 1.2 });
    }
    this.ui.toast(n ? `Väinämöisen laulu kaikuu: ${n} hiittä vajoaa suohon!` : 'Väinämöisen laulu kaikuu korvessa.', 'myth');
  }

  lightning(x, z) {
    const T = this.world.terrain;
    const y0 = T.height(x, z);
    const pts = [];
    let px = x, pz = z;
    for (let i = 0; i <= 12; i++) {
      const y = y0 + 70 - i * (70 / 12);
      pts.push(new THREE.Vector3(px, y, pz));
      px = x + (Math.random() - 0.5) * 3 * (1 - i / 12); pz = z + (Math.random() - 0.5) * 3 * (1 - i / 12);
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xdfe8ff, fog: false }));
    this.scene.add(line);
    this.effects.push({ obj: line, t: 0.3 });
    this.sky.flash = 1;
    this.sfx.thunder();
    this.particles.emit(x, y0 + 0.5, z, 40, 0xbcd0ff, { speed: 6, up: 5, life: 0.8 });
  }

  die() {
    this.state = 'dead';
    this.player.alive = false;
    this.player.startRagdoll(null);   // kuollessa hahmo lyyhistyy veltoksi nukeksi
    // tappavan pudotuksen sotku ehditään nähdä ennen kuolinruutua
    const splat = this.player.splatted;
    if (splat) setTimeout(() => { if (this.state === 'dead') this.ui.showDeath(true); }, 1600); else this.ui.showDeath(true);
    setTimeout(() => {
      const p = this.player, T = this.world.terrain;
      p.endRagdoll(false);
      p.pos.set(this.respawn.x, T.height(this.respawn.x, this.respawn.z) + 0.5, this.respawn.z);
      p.vel.set(0, 0, 0);
      p.hp = p.maxHp * 0.6; p.stamina = p.maxSt; p.alive = true;
      for (const k of ['mustikka', 'vadelma', 'lakka', 'paisti', 'raakaliha']) { const c = this.inv.count(k); this.inv.remove(k, c - Math.floor(c / 2)); }
      p.buffs = []; p.slowT = 0; p.hunger = Math.max(p.hunger ?? 0, 50); this.updateFood(0); p.hp = p.maxHp * 0.6;
      this.hiisi.clearAll();
      this.ui.showDeath(false);
      this.state = 'play';
      this.ui.toast('Palasit Tuonelan rannalta. Puolet marjoistasi jäi virtaan.', 'bad');
      this.save();
    }, splat ? 5200 : 3500);
  }

  // ---------- Silmukka ----------
  updateGame(dt) {
    const p = this.player, inp = this.input, T = this.world.terrain;
    if (this.mapOpen && (inp.consume('Escape') || inp.consume('KeyM'))) this.toggleMap(false);
    else if (!this.mapOpen && !this.invOpen && !this.buildOpen && inp.consume('KeyM')) this.toggleMap(true);
    else if (this.buildOpen && (inp.consume('Escape') || inp.consume('Tab'))) this.toggleBuild(false);
    else if (!this.mapOpen && (inp.consume('Tab') || (this.invOpen && inp.consume('Escape')))) this.toggleInventory();
    this.map.update(dt, p.pos);
    if (this.mapOpen || this.map.closing) this.map.draw();
    // Vasara: oikea avaa aina rakennusvalikon; vasen avaa sen vain, kun palaa ei ole valittu.
    // Valittua palaa asetetaan vasemmalla ja puretaan X:llä.
    const hammer = !this.invOpen && !this.buildOpen && !this.mapOpen && this.ui.selectedItem() === 'vasara';
    if (hammer && inp.consume('KeyB')) this.toggleBuild(true); // vaihda rakennettavaa palaa avaamatta muuta käyttöliittymää
    if (hammer && (inp.consume('Attack2') || (!this.buildSel && inp.consume('Attack')))) this.toggleBuild(true);
    this.building = this.builds.update(dt, inp, hammer && !this.buildOpen && !p.swimming);
    document.body.classList.toggle('building', !!hammer);
    if (!this.invOpen && !this.buildOpen && !this.mapOpen && this.ui.selectedItem() === 'jousi' && !p.swimming && inp.consume('Attack')) this.shoot();
    this.bowCd = Math.max(0, (this.bowCd || 0) - dt);
    document.body.classList.toggle('bow', this.ui.selectedItem() === 'jousi' && !this.invOpen && !this.buildOpen && !this.mapOpen);
    const open = this.invOpen || this.buildOpen || this.mapOpen, ci = open ? NULL_INPUT : inp;
    p.update(dt, ci, this.camYaw, this);
    this.hiisi.update(dt, p, this.sky.isNight, this.campfires.list, this);
    this.animals.update(dt, p, this.camera, this);
    this.hares.update(dt, p);

    const focus = open ? null : this.findFocus();
    if (open) {
      for (let i = 0; i < 8; i++) if (inp.consume('Digit' + (i + 1))) this.ui.invui.hotkey(i);
      for (const c of ['KeyE', 'KeyB', 'KeyF', 'KeyQ', 'Attack', 'Space']) inp.consume(c);
    } else {
      if (inp.consume('KeyE')) this.interact(focus);
      if (inp.consume('KeyB')) this.build();
      if (inp.consume('KeyF')) this.eat();
      for (let i = 0; i < 8; i++) if (inp.consume('Digit' + (i + 1))) this.ui.selectSlot(i, true);   // pikavalikon paikka (ruoka syödään valitessa)
      if (inp.consume('KeyQ')) this.song();
    }

    let prompt = '';
    if (focus?.kind === 'seita') prompt = focus.target.awake ? `<b>[E]</b> Kuuntele: ${focus.target.god.name}` : `<b>[E]</b> Herätä seita: <span style="color:${hex(focus.target.god.color)}">${focus.target.god.name}</span>`;
    else if (focus?.kind === 'pick') prompt = `<b>[E]</b> Poimi ${{ lakka: 'lakat', mustikka: 'mustikat', vadelma: 'vadelmat', sieni: 'sienet', risu: 'risu', kelorisu: 'risu', pikkukivi: 'kivi' }[focus.target.type]}`;
    else if (focus?.kind === 'build') prompt = `<b>[E]</b> ${this.builds.label(focus.target)}`;
    else if (focus?.kind === 'carcass') prompt = `<b>[E]</b> Nylje: ${focus.target.S ? focus.target.S.name.toLowerCase() : 'jänis'}`;
    else if (focus?.kind === 'cook') prompt = `<b>[E]</b> Paista liha (${this.inv.count('raakaliha')})`;
    else if (this.cook) prompt = `Liha paistuu… ${Math.ceil(this.cook.dur - this.cook.t)} s`;
    else if (focus?.kind === 'chop') prompt = '<b>[Hiiri]</b> Kaada puu';
    else if (focus?.kind === 'mine') prompt = '<b>[Hiiri]</b> Louhi kiveä';
    if (!this.building) this.ui.prompt(prompt);

    // Nuotion lämpö
    const nf = this.campfires.nearest(p.pos.x, p.pos.z);
    const warm = nf && nf.dist < 6;
    if (warm) p.hp = Math.min(p.maxHp, p.hp + 3 * dt);
    if (warm && p.wetT > 0) p.wetT = Math.max(0, p.wetT - 5 * dt);   // tuli kuivattaa nopeasti
    this.updateFood(dt);
    this.arrows.update(dt, this);
    // soihtu kädessä: lämmin lepattava valo ja kipinöitä
    const torch = this.ui.selectedItem() === 'soihtu' && !p.swimming && p.alive;
    if (torch && !this.torchLight) { this.torchLight = new THREE.PointLight(0xffa24a, 0, 16, 1.4); this.scene.add(this.torchLight); }
    if (this.torchLight) {
      const fl = 0.85 + Math.sin(this.sky.elapsed * 13) * 0.08 + Math.sin(this.sky.elapsed * 31) * 0.05;
      this.torchLight.intensity += ((torch ? 7 * fl : 0) - this.torchLight.intensity) * Math.min(1, dt * 8);
      const hx = p.pos.x + Math.sin(p.facing + 0.6) * 0.45, hz = p.pos.z + Math.cos(p.facing + 0.6) * 0.45;
      this.torchLight.position.set(hx, p.pos.y + 1.6, hz);
      if (torch && Math.random() < dt * 14) this.particles.emit(hx, p.pos.y + 1.7, hz, 1, 0xffb050, { speed: 0.3, up: 1.4, grav: 0.4, life: 0.5, spread: 0.05, glow: 1 });
    }
    if (this.cook) {
      this.cook.t += dt;
      if (Math.random() < dt * 6) this.particles.emit(this.cook.x, T.height(this.cook.x, this.cook.z) + 0.7, this.cook.z, 1, 0xd8d0c0, { speed: 0.2, up: 1.2, grav: 0.5, life: 1.2, glow: 0.3 });
      if (this.cook.t >= this.cook.dur) { this.cook = null; this.gain('paisti', 1); this.sfx.pick(); }
    }
    // märästä hahmosta tippuu vettä tukasta, leuasta, sormista ja lahkeista (wet.js)
    (this.wetFx ||= new WetDrips(this.scene)).update(dt, p, this);
    const fx = [];
    if (p.wetT > 0) fx.push({ icon: 'drop', name: 'Märkä', t: p.wetT, tip: 'Kestävyys palautuu hitaammin. Tuli kuivattaa.' });
    if (warm) fx.push({ icon: 'fire', name: 'Tulen lämpö' });
    this.ui.effects(fx);
    const st = [];
    if (warm) st.push('🔥 Tulen lämpö');
    if (p.swimming) st.push(this.blessed.has('ahti') ? '🌊 Ahti kantaa' : '🌊 Uit — kestävyys kuluu');
    if (this.blessed.has('vainamoinen')) st.push(this.songCd > 0 ? `Laulu ${Math.ceil(this.songCd)} s` : 'Laulu valmis [Q]');
    this.ui.status(st.join('<br>'));
    // Näppäinvihjeet oikeassa alakulmassa: vain tilanteeseen sopivat toiminnot
    const K = [];
    const buildTool = !this.invOpen && !this.buildOpen && !this.mapOpen && this.ui.selectedItem() === 'vasara';
    if (buildTool) {
      // valitun palan ohjeet näkyvät rakennus-HUDissa (builds.showHud)
      if (!this.buildSel) { K.push(['Valitse rakennusosa', 'LMB']); K.push(['Rakennusvalikko', 'RMB']); }
    } else {
      K.push([focus?.kind === 'chop' ? 'Kaada' : focus?.kind === 'mine' ? 'Louhi' : 'Lyö', 'LMB']);
      if (!p.swimming) K.push(['Suojaa', 'RMB']);
      if (!p.swimming) K.push([p.sneak ? 'Nouse' : 'Hiivi', 'Ctrl']);
      if (!p.swimming && !p.sneak) K.push(['Juokse', 'Shift']);
      if (Object.keys(FOODS).some((k) => this.inv.count(k))) K.push(['Syö', 'F']);
      if (!warm && this.inv.count('puu') >= 5 && this.inv.count('kivi') >= 3) K.push(['Nuotio', 'B']);
      if (this.blessed.has('vainamoinen') && this.songCd <= 0) K.push(['Laulu', 'Q']);
      K.push(['Reppu', 'Tab']);
    }
    this.ui.keyHints(K);
    this.songCd = Math.max(0, this.songCd - dt);

    // Ukon salama
    if (this.blessed.has('ukko') && this.sky.isNight) {
      this.ukkoTimer -= dt;
      if (this.ukkoTimer <= 0) {
        let target = null, td = 35;
        for (const h of this.hiisi.list) { if (h.dead) continue; const d = Math.hypot(h.pos.x - p.pos.x, h.pos.z - p.pos.z); if (d < td) { td = d; target = h; } }
        if (target) { this.lightning(target.pos.x, target.pos.z); this.hiisi.kill(target); this.ukkoTimer = 12; }
        else this.ukkoTimer = 2;
      }
    }

    // Vuorokausi-ilmoitukset
    if (this.sky.isNight !== this.wasNight) {
      this.wasNight = this.sky.isNight;
      if (this.sky.isNight) { this.ui.toast('Yö laskeutuu. Hiidet heräävät — pysy tulen lähellä.', 'bad'); this.sfx.growl(); }
      else this.ui.toast(`Aurinko nousee. Päivä ${this.sky.day}.`, 'myth');
    }

    if (p.hp <= 0 && p.alive) this.die();

    this.saveTimer += dt;
    if (this.saveTimer > 15) { this.saveTimer = 0; this.save(); }

    // Ilmassa leijuvaa hienoa pölyä päivällä, vain aarnimetsässä ja suolla ja hillitysti
    // (muualla valkoiset leijuvat hiukkaset näyttivät häiritseviltä, ohje 137)
    const misty = this.biome === BIOME.AARNI || this.biome === BIOME.SUO;
    if (misty && !this.sky.isNight && Math.random() < dt * 3) {
      const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 14;
      const x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r, y = T.height(x, z) + 0.4 + Math.random() * 2.5;
      if (y > 0.5) this.particles.emit(x, y, z, 1, 0xd8d0b4, { speed: 0.2, up: 0.1, grav: -0.02, life: 6, spread: 0, glow: 0.7 });
    }
    this.biome = T.biome(p.pos.x, p.pos.z, p.pos.y);
    // Metsän tiheys kameran ympärillä -> sumu, hämärä ja valonsäteet (sky.forest)
    this.forestT = (this.forestT || 0) - dt;
    if (this.forestT <= 0) {
      this.forestT = 0.25;
      let f = 0, deep = 0, bog = 0, leh = 0;
      const c = this.camera.position;
      for (const [ox, oz] of [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14], [10, 10], [-10, -10]]) {
        const b = T.biome(c.x + ox, c.z + oz);
        f += b === BIOME.AARNI ? 1 : b === BIOME.HAVU ? 0.35 : 0;
        deep += b === BIOME.AARNI ? 1 : 0;
        bog += b === BIOME.SUO ? 1 : 0;
        leh += b === BIOME.LEHTO ? 1 : 0;
      }
      this.lehtoTarget = leh / 7;
      this.forestTarget = f / 7;
      this.deepTarget = deep / 7;
      this.bogTarget = bog / 7;
    }
    this.sky.forest += ((this.forestTarget || 0) - this.sky.forest) * Math.min(1, dt * 0.6);
    // Aarnimetsään astuessa näkymä hämärtyy pehmeästi parin sekunnin aikana
    this.sky.deep += ((this.deepTarget || 0) - this.sky.deep) * Math.min(1, dt * 0.45);
    this.sky.bog += ((this.bogTarget || 0) - this.sky.bog) * Math.min(1, dt * 0.5);
    this.sky.lehto += ((this.lehtoTarget || 0) - this.sky.lehto) * Math.min(1, dt * 0.5);
    // Helle avosuolla: kirkas, aurinkoinen päivä ja ympärillä puuton neva -> väreilevä, paahtava tunnelma
    {
      const sy = this.sky.sunDir.y, wc = this.weather ? this.weather.cur : { cloud: 0, rain: 0 };
      const sun = Math.min(1, Math.max(0, (sy - 0.3) / 0.35)), clear = 1 - Math.min(1, Math.max(0, (wc.cloud - 0.25) / 0.35));
      const target = (this.bogTarget || 0) * (1 - (this.forestTarget || 0)) * sun * clear * (1 - Math.min(1, wc.rain * 3));
      this.sky.heat = (this.sky.heat || 0) + (target - (this.sky.heat || 0)) * Math.min(1, dt * 0.3);
    }
    this.renderer.toneMappingExposure = 1.05 - this.sky.deep * 0.34 * (1 - this.sky.night) + this.sky.lehto * 0.1 * (1 - this.sky.night);
    if (this.biome !== this.lastBiome) {
      if (this.biome === BIOME.AARNI && !this.aarniSeen) {
        this.aarniSeen = true;
        this.ui.toast('Astut aarnimetsään. Täällä hämärässä hiidet eivät nuku päivälläkään.', 'myth');
      }
      this.lastBiome = this.biome;
    }
    this.ui.info(`Päivä ${this.sky.day} · ${this.sky.timeName()} · ${BIOME_NAMES[this.biome]}`);
    this.ui.bars(p);
    this.ui.inv(this.inv);

  }

  updateCamera(dt) {
    const inp = this.input;
    if (this.state === 'menu') {
      this.camYaw += dt * 0.04;
      this.camPitch = 0.28; this.camDist = 13;
    } else {
      this.camYaw -= inp.mouseDX * 0.0028;
      this.camPitch = clamp(this.camPitch + inp.mouseDY * 0.0028, -0.25, 1.25);
      this.camDist = clamp(this.camDist + inp.wheel * 0.8, 2.5, 14);
      if (inp.down('ArrowLeft')) this.camYaw += dt * 2;
      if (inp.down('ArrowRight')) this.camYaw -= dt * 2;
      if (inp.down('ArrowUp')) this.camPitch = clamp(this.camPitch + dt, -0.25, 1.25);
      if (inp.down('ArrowDown')) this.camPitch = clamp(this.camPitch - dt, -0.25, 1.25);
    }
    const p = this.player.pos, T = this.world.terrain;
    const tx = p.x, ty = p.y + 1.6, tz = p.z;
    const cp = Math.cos(this.camPitch), sp = Math.sin(this.camPitch);
    const ox = Math.sin(this.camYaw) * cp, oy = sp, oz = Math.cos(this.camYaw) * cp;
    let dist = this.camDist;
    for (let i = 1; i <= 10; i++) {
      const d = this.camDist * i / 10;
      if (T.height(tx + ox * d, tz + oz * d) + 0.4 > ty + oy * d) { dist = Math.max(1.2, d - this.camDist / 10); break; }
    }
    // Ettei kamera jää puun latvuksen sisään
    for (const it of this.world.nearbyItems(tx, tz, this.camDist + 2)) {
      const def = TYPES[it.type];
      if (!def?.tree) continue;
      // Väistetään vain runkoa; lähellä oleva lehvästö häivytetään shaderissa (materials.js cameraFade)
      const fr = it.r * 1.6, px = it.x - tx, pz = it.z - tz, L2 = ox * ox + oz * oz;
      if (L2 < 1e-4) continue;
      const t = (px * ox + pz * oz) / L2;
      if (t < 1 || t > dist) continue;
      const qx = ox * t - px, qz = oz * t - pz;
      if (qx * qx + qz * qz > fr * fr) continue;
      const y = ty + oy * t, s = it.r / def.r;
      if (y < it.y + 1.5 * s || y > it.y + def.top * s) continue;
      dist = Math.max(2, t - fr);
    }
    this.curDist = dist < this.curDist ? dist : this.curDist + (dist - this.curDist) * Math.min(1, dt * 4);
    const cam = this.camera.position;
    cam.set(tx + ox * this.curDist, ty + oy * this.curDist, tz + oz * this.curDist);
    cam.y = Math.max(cam.y, Math.max(T.height(cam.x, cam.z), WATER_LEVEL) + 0.35);
    this.camera.lookAt(tx, ty, tz);
    if (this.camHook) this.camHook(this.camera);   // testit ja kehitystyökalut: vapaa kamera
  }

  loop() {
    // käynnistysruutu pois, kun valikko ja maailma sen takana ovat piirtyneet muutaman kerran (varjostimet käännetty)
    if (this.bootFrames !== -1 && ++this.bootFrames > 4) { this.bootFrames = -1; window.sarajaSplash?.done(); }
    if (this.touch) this.touch.update();
    const rawDt = this.clock.getDelta(), dt = Math.min(rawDt, 0.05);
    this.adaptRes(rawDt);
    const inp = this.input;
    if (inp.consume('KeyP')) { this.pixelScale = this.pixelScale >= 4 ? 1 : this.pixelScale + 1; this.resize(); this.ui.toast(`Pikselikoko: ${this.pixelScale}`); }
    if (inp.consume('KeyN')) this.ui.toast(this.sfx.toggleMute() ? 'Äänet pois (N)' : 'Äänet päällä');   // M avaa kartan
    if (inp.consume('KeyO')) this.ui.toggleSettings();
    if (inp.consume('F2') || inp.consume('Backquote')) this.dev.toggle();
    if (inp.consume('KeyG')) this.setQuality(!this.quality);
    wind.value += dt;
    grassPhase.value = (grassPhase.value + dt * (1.9 + windState.value.z * 2.5)) % 6283.1853;   // 1000 x 2pi
    if (this.sky) this.updateWind(dt);
    this.trail = trail;   // kehitystyökaluille
    if (this.player) updateTrail(this.player.pos.x, this.player.pos.y, this.player.pos.z, this.paused ? 0 : dt, this.player.onGround || this.player.swimming);
    if (this.welcomeT >= 0 && !this.paused && this.player) { this.welcomeT += Math.min(dt, 0.1); if (this.welcomeT > 1.5) { this.welcomeT = -1; this.ach.unlock('tervetuloa'); } }
    if (this.player) updateTrample(this.player.pos.x, this.player.pos.z, this.paused ? 0 : dt, this.player.onGround || this.player.swimming);
    const playing = this.state === 'play' && !this.paused;
    if (this.invOpen && !playing) this.toggleInventory(false);   // kuolema tai tauko sulkee repun
    if (this.buildOpen && !playing) this.toggleBuild(false);
    if (this.mapOpen && !playing) this.toggleMap(false);
    if (playing) this.updateGame(dt);
    else if (this.state === 'dead') { this.player.ragdollTick(dt, this); this.hiisi.update(dt, this.player, this.sky.isNight, this.campfires.list, this); this.animals.update(dt, this.player, this.camera, this); }
    this.sky.fogMul = this.dev.fogMul;
    this.sky.update(this.paused ? 0 : dt * this.dev.timeScale, this.player.pos, this.camera);
    this.weather.update(this.paused ? 0 : dt, this.sky, this.camera.position, windState.value);
    this.sfx.setRain(this.weather.cur.rain);
    this.dev.update(dt);
    this.world.update(this.player.pos.x, this.player.pos.z, this.paused ? 0 : dt);
    this.grass.update(this.player.pos.x, this.player.pos.z);
    this.updateCamera(dt);
    this.particles.update(dt);
    this.gore?.update(this.paused && this.state !== 'dead' ? 0 : dt);
    if (this.state === 'play' && !this.paused) this.waterfx.update(dt, this.player, this.sky);
    this.post.waves = this.waterfx.uniforms;
    this.bogMap ||= new BogMap();
    this.bogMap.update(this.world?.terrain, this.player.pos.x, this.player.pos.z);
    this.post.bogMap = this.bogMap;
    this.post.terrain = this.world?.terrain;
    this.debris.update(dt);
    this.campfires.update(dt, this.player.pos.x, this.player.pos.z, this.sky.night);
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.t -= dt;
      if (e.t <= 0) { this.scene.remove(e.obj); e.obj.geometry.dispose(); this.effects.splice(i, 1); }
    }
    this.post.focus = this.curDist;
    // päävalikon kuvat peittävät 3D-näkymän: piirretään vain harvoin (maailma latautuu taustalla, säästää akkua)
    if (this.state === 'intro' && this.introCover) { inp.endFrame(); return; }   // video peittää: ei piirretä
    if (this.state === 'menu' && (this.menuFrame = (this.menuFrame || 0) + 1) % 30) { inp.endFrame(); return; }
    if (this.quality) {
      try { this.post.render(this.scene, this.camera, this.sky); this.renderStats = this.post.sceneTris; }
      catch (e) {
        // Jos raskas renderöinti kaatuu tällä näytönohjaimella, vaihdetaan kevyeen tilaan eikä jäädä mustaan ruutuun
        reportError('Korkea grafiikka kaatui, vaihdettiin kevyeen tilaan: ' + (e && e.message));
        this.setQuality(false);
      }
    } else { this.renderer.render(this.scene, this.camera); this.renderStats = this.renderer.info.render.triangles; }
    this.sfx.setMuffle(this.isUiOpen());
    if (this.invOpen) { this.ui.invui.frame(dt); this.renderPreview(); }
    else if (this.state === 'play' && !this.invWarm) { this.invWarm = true; setTimeout(() => this.ui.invui.warm(), 1200); }
    inp.endFrame();
  }
}

// Virheet näkyviin ruudulle (helpottaa vianetsintää eri näytönohjaimilla)
function reportError(msg) {
  const box = document.getElementById('errbox');
  if (!box) return;
  box.classList.remove('hidden');
  const line = document.createElement('div');
  line.textContent = String(msg).slice(0, 400);
  box.appendChild(line);
  while (box.children.length > 6) box.removeChild(box.children[1]);
}
addEventListener('error', (e) => reportError(e.message));
addEventListener('unhandledrejection', (e) => reportError(e.reason && e.reason.message ? e.reason.message : e.reason));
const origError = console.error.bind(console);
console.error = (...a) => { origError(...a); reportError(a.map((x) => (x && x.message) || String(x)).join(' ').slice(0, 400)); };

// Puumallit (Blender -> GLB) puretaan ennen maailman luontia
Promise.all([
  loadTreeModels().catch((e) => console.error('Puumallien lataus epäonnistui, käytetään varamalleja', e)),
  loadAnimalModels().catch((e) => console.error('Eläinmallien lataus epäonnistui', e)),
  loadHareModel().catch((e) => console.error('Jäniksen lataus epäonnistui', e)),
])
  .finally(() => { window.__saraja = new Game(); });
