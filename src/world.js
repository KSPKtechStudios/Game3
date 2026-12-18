// Maailma: maastolohkot (chunkit), kasvillisuus, vesi ja seitakivet.
import * as THREE from 'three';
import { Terrain, BIOME, smooth, WATER_LEVEL } from './terrain.js';
import { hash2, makeRng } from './noise.js';
import * as M from './models.js';
import { waterNormalTexture, runeTexture } from './textures.js';
import { makeVegetationMaterials, makeTerrainMaterial } from './materials.js';
import { GODS } from './lore.js';

export const CHUNK = 48;
const RES = 1.0;        // maastoverkon pisteväli kauempana (m)
const RES_NEAR = 0.5;   // pelaajan lohkossa ja viereisissä: pehmeät muodot ja värisiirtymät läheltä
const CELL = 3;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
// Kannon ja maapuun mallien mitat (tools/blender/make_trees.py) törmäyksiä varten
const STUMP = { R: 0.33, top: 0.6, step: 0.2 };                       // katkaisupinnan säde ja korkeus mallin tyvestä; askel kannolle
const LOG = { half: 3.5, axisY: 0.3, rad: 0.36, taper: 0.25 };      // puolipituus, keskilinjan korkeus, tyven säde, kapeneminen latvaan

// drop = [esine, vähintään, enintään] (pelkkä määrä: +0–1 satunnaisesti), extra = [[esine, vähintään, enintään,
// todennäköisyys, kirveen vähimmäistaso, enimmäistaso], ...]. Määrät puun koon mukaan: iso kuusi tai mänty ~12,
// aarnikuusi ja honka 15–20, koivu 6–8, tervaleppä 4–5, nuoret ja kitukasvuiset suopuut 1–3. tier = kaatoon vaadittu kirveen taso (kovat puut: 2 = rautakausi).
// hp = kestopisteet (kivikirves 2 / isku): pienet 1–2 iskua, tervaleppä 4, koivu 5, kuusi ja mänty 6, aarnikuusi 9.
// soft = pehmeä taimi tai kitukasvuinen suopuu: kaatuu nyrkilläkin. Muihin nyrkki ja muut kuin kirveet
// tekevät vain naarmun (0,02), ja koskematon puu toipuu 30 s:ssa.
// Puulaadut: männyn sydänpuu (honka, kelo, mänty paremmalla kirveellä) -> ydinpuu; muu -> tavallinen puu.
// Jalopuu veistetään Höyläpenkillä (koivun puu ja tuohi).
export const TYPES = {
  kuusi: { geo: 'spruce', lod: 'spruceLod', mats: ['bark', 'spruceCards'], r: 0.42, hp: 12, drop: ['puu', 10, 13], tree: true, top: 12 },
  koivu: { geo: 'birch', lod: 'birchLod', mats: ['birchBark', 'birchLeaves'], r: 0.28, hp: 10, drop: ['puu', 6, 8], tree: true, top: 9, birch: true },
  // koivun muunnelmat: hieskoivu (oksat ylöspäin, tiheä latvus) ja kaksirunkoinen koivu
  hieskoivu: { geo: 'birchH', lod: 'birchHLod', mats: ['birchBark', 'birchLeaves'], r: 0.26, hp: 8, drop: ['puu', 5, 7], tree: true, top: 8, birch: true },
  haarakoivu: { geo: 'birchK', lod: 'birchKLod', mats: ['birchBark', 'birchLeaves'], r: 0.36, hp: 14, drop: ['puu', 9, 12], tree: true, top: 9, birch: true },
  // Koivulehto: ohut nuori koivu, tervaleppä ja pajupuska rannoilla, villivadelma aluskasvina
  ohutkoivu: { geo: 'ohutkoivu', lod: 'ohutkoivuLod', mats: ['birchBark', 'birchLeaves'], r: 0.14, hp: 4, drop: ['puu', 2, 3], tree: true, top: 8, birch: true },
  tervaleppa: { geo: 'tervaleppa', lod: 'tervaleppaLod', mats: ['alderBark', 'alderLeaves'], r: 0.3, hp: 8, drop: ['puu', 4, 5], tree: true, top: 8, dark: true },
  horsma: { geo: 'horsma', mats: ['horsmaStem', 'horsmaLeaf', 'horsmaFlower'], r: 0, sink: 0, near: 2 },   // maitohorsma: heilahtaa läpi kuljettaessa
  pajupuska: { geo: 'pajupuska', mats: ['bigShrubBirchBark', 'bigBushLeaves'], r: 0, near: 2 },
  vadelma: { geo: 'vadelma', mats: ['bigShrubBark', 'bigBushLeaves', 'berryRed'], r: 0, pick: ['vadelma', 3], near: 2 },
  manty: { geo: 'pine', lod: 'pineLod', mats: ['pineBark', 'pineTufts'], r: 0.36, hp: 12, drop: ['puu', 8, 10], extra: [['puu', 4, 5, 1, 1, 1], ['ydinpuu', 4, 6, 1, 2]], tree: true, top: 11 },
  honka: { geo: 'honka', lod: 'honkaLod', mats: ['pineBark', 'pineTufts'], r: 0.55, hp: 20, drop: ['ydinpuu', 8, 10], extra: [['puu', 6, 8, 1]], tier: 2, tree: true, top: 28 },
  aarnikuusi: { geo: 'bigSpruce', lod: 'bigSpruceLod', mats: ['bark', 'spruceCards', 'naava'], r: 0.6, hp: 18, drop: ['puu', 16, 20], tree: true, top: 26 },
  lahopuu: { geo: 'log', mats: ['mossBark', 'stumpTop', 'moss'], r: 0, hp: 6, drop: ['puu', 2, 3], log: true },
  kivi: { geo: 'rock', mats: ['rock'], r: 0.85, hp: 4, drop: ['kivi', 2], rock: true },
  mustikka: { geo: 'bush', mats: ['berryBlue', 'blueberryLeaves'], r: 0, pick: ['mustikka', 3], near: 2 },
  // Maasta poimittavat: risut ja pikkukivet (pelin alku: niistä ensimmäinen kirves ja vasara)
  risu: { geo: 'risu', mats: ['twigBark'], r: 0, sink: 0.005, pick: ['puu', 1], near: 1 },
  kelorisu: { geo: 'risu', mats: ['keloBark'], r: 0, sink: 0.005, pick: ['puu', 1], near: 1 },   // kuivunut harmaa oksa
  pikkukivi: { geo: 'pebble', mats: ['shoreRock'], r: 0, sink: 0.02, pick: ['kivi', 1], near: 1 },
  lakka: { geo: 'lakka', mats: ['cloudberryStem', 'cloudberryLeaves', 'berryOrange'], r: 0, pick: ['lakka', 2], near: 2 },
  // Aarnimetsän elämää (Blender-mallit)
  taimi: { geo: 'taimi', lod: 'taimiLod', mats: ['bark', 'spruceCards'], r: 0.12, hp: 2, soft: true, drop: ['puu', 1, 1] },
  kelo: { geo: 'kelo', mats: ['keloBark'], r: 0.3, hp: 14, drop: ['ydinpuu', 5, 7], extra: [['puu', 2, 3, 1]], tier: 2, tree: true, top: 13 },
  konkelo: { geo: 'kelo', mats: ['keloBark'], r: 0.3, hp: 10, drop: ['ydinpuu', 4, 5], extra: [['puu', 1, 2, 1]], tier: 2, lean: true },
  kanto: { geo: 'stump', mats: ['mossBark', 'stumpTop', 'moss'], r: 0.4, hp: 6, drop: ['puu', 1, 2] },
  juurakko: { geo: 'rootplate', mats: ['mossBark', 'soil'], r: 1.1 },
  keko: { geo: 'anthill', mats: ['anthill', 'anthillTwig'], r: 0.6, sink: 0.04 },   // helma liukuu maahan
  sieni: { geo: 'mushrooms', mats: ['mushStem', 'mushCap'], r: 0, sink: 0.01, pick: ['sieni', 2], near: 1 },   // jalka näkyviin (ei upoteta maahan)
  matas: { geo: 'mound', mats: ['moss'], r: 0, near: 1 },
  // Metsän aluskasvillisuus: kataja ja lehtipensas (pihlajan/pajun vesoja)
  kataja: { geo: 'kataja', mats: ['shrubBark', 'needles'], r: 0, hp: 4, drop: ['puu', 1, 2], near: 2 },
  pensas: { geo: 'pensas', mats: ['shrubBirchBark', 'bushLeaves'], r: 0, near: 2 },
  // Suo
  suomanty: { geo: 'suomanty', lod: 'suomantyLod', mats: ['bogPineBark', 'bogPineTufts'], r: 0.2, hp: 3, soft: true, drop: ['puu', 1, 1], extra: [['ydinpuu', 1, 1, 0.3, 2]], tree: true, top: 6 },
  tupas: { geo: 'tupas', mats: ['moss', 'sedge'], r: 0, wet: true, sink: 0.05, near: 1 },   // saratuppaat myös matalassa vedessä
  varpu: { geo: 'varpu', mats: ['bogShrub'], r: 0, sink: 0.04, near: 1 },
  lumme: { geo: 'lilypads', mats: ['lily'], r: 0, float: true },
  osmankaami: { geo: 'osmankaami', mats: ['cattailHead', 'cattailLeaf', 'cattailStalk'], r: 0, wet: true, sink: 0, near: 2 },
  ruoko: { geo: 'ruoko', mats: ['reedStalk', 'reedLeaf', 'reedHead'], r: 0, wet: true, deep: true, sink: 0, near: 2 },   // järviruoko: rantavesi 0,8 m asti
  pokkelo: { geo: 'kelo', mats: ['keloBark'], r: 0.12, hp: 3, soft: true, drop: ['puu', 1, 1] },
  // Rantakivikko: pikkukivien ryhmä rantaviivassa (koriste, yli kävellään) ja isommat rantakivet (kiinteät, louhittavat)
  rantakivikko: { geo: 'shoreStones', mats: ['shoreRock'], r: 0, sink: 0.04, near: 1 },
  rantakivi: { geo: 'rock', mats: ['shoreRock'], r: 0.85, hp: 3, drop: ['kivi', 1], rock: true },
};

// Ruoho hoidetaan grass.js:ssä, joten taulukossa on vain esineet
// Jättipuut (honka, aarnikuusi) omassa 8 m ruudukossaan: väljä metsä, rungot eivät kasva toistensa läpi
const GIANT_CELL = 6.5;
const GIANT_P = { [BIOME.AARNI]: 0.82, [BIOME.HAVU]: 0.07 };

const TABLE = {
  [BIOME.NIITTY]: [['koivu', 0.035], ['kuusi', 0.012], ['kivi', 0.01], ['mustikka', 0.012], ['risu', 0.012], ['pikkukivi', 0.02]],
  [BIOME.HAVU]: [['kuusi', 0.15], ['manty', 0.03], ['kanto', 0.012], ['sieni', 0.012], ['matas', 0.02], ['keko', 0.002], ['kelo', 0.006], ['koivu', 0.02], ['kivi', 0.018], ['mustikka', 0.06], ['kataja', 0.014], ['pensas', 0.016], ['risu', 0.03], ['pikkukivi', 0.02]],
  // Aarnimetsä: tiheä, korkea vanha metsä, kaatuneita lahopuita ja sammaleisia kiviä
  [BIOME.AARNI]: [['kuusi', 0.012], ['taimi', 0.01], ['kelo', 0.022], ['konkelo', 0.005], ['kanto', 0.02, ['risu', 0.035], ['pikkukivi', 0.02]],
    ['keko', 0.003], ['sieni', 0.03], ['matas', 0.05], ['koivu', 0.01], ['kivi', 0.025], ['mustikka', 0.08], ['lahopuu', 0.04], ['kataja', 0.01], ['pensas', 0.025]],
  [BIOME.SUO]: [['suomanty', 0.09], ['koivu', 0.025], ['manty', 0.02], ['lakka', 0.05], ['tupas', 0.11], ['varpu', 0.14], ['pokkelo', 0.012], ['matas', 0.02], ['osmankaami', 0.05], ['lumme', 0.05], ['risu', 0.008], ['pikkukivi', 0.004]],
  [BIOME.RANTA]: [['manty', 0.02], ['kivi', 0.03], ['risu', 0.01], ['pikkukivi', 0.05]],
  [BIOME.TUNTURI]: [['kivi', 0.05], ['koivu', 0.015], ['risu', 0.004], ['pikkukivi', 0.03]],
  [BIOME.MERI]: [],
  [BIOME.LEHTO]: [['ohutkoivu', 0.72], ['koivu', 0.05], ['vadelma', 0.03], ['pensas', 0.03], ['risu', 0.02], ['pikkukivi', 0.01], ['sieni', 0.01], ['kanto', 0.006]],
  [BIOME.JARVI]: [],
};

const C = (hex) => new THREE.Color(hex);
const COL = {
  sand: C(0xcdb98a), wetsand: C(0x8a7c5c), grass: C(0x6a9636), grass2: C(0x93ab46), dry: C(0xa8a050),
  forest: C(0x4c5a2c), lehto: C(0x6aa032), lehto2: C(0x88b040), needles: C(0x6e5a38), moss: C(0x6f8236), peat: C(0x5a4630),
  rock: C(0x8a8884), deepMoss: C(0x48662a), lichen: C(0x9a9670), snow: C(0xf0f4f8), under: C(0x5e5442),
  // suo: rahkasammalen vihreä, okra ja ruosteenpunainen, märkä tumma turve lampien reunoilla
  sphGreen: C(0x7a9234), sphOchre: C(0xa88e3e), sphRed: C(0x8e4428), wetPeat: C(0x3e3422), bogIsle: C(0x5a6a2e),
};

// Pinnan väri (palautetaan out-parametrissa) ja tekstuurien sekoituspainot [ruoho, kivi, maa]
export function surface(T, x, z, h, ny, out) {
  const b = T.biome(x, z, h);
  const n1 = T.nDetail(x * 0.045, z * 0.045) * 0.5 + 0.5;
  const n2 = T.nDetail(x * 0.19 + 31, z * 0.19) * 0.5 + 0.5;
  let g = 1, r = 0, s = 0, snow = false;
  if (h < 0.2 && b === BIOME.SUO) {
    out.copy(COL.wetPeat).lerp(COL.sphGreen, smooth(-0.1, 0.2, h) * 0.35); g = 0.8; s = 0.2;   // suolammen ranta: märkä turve, ei vaaleaa hiekkaa
  } else if (h < 0.2) {
    out.copy(COL.under).lerp(COL.wetsand, smooth(-3, 0.2, h)); g = 0; s = 1;
  } else if (b === BIOME.SUO) {
    const n3 = T.nDetail(x * 0.11 - 17, z * 0.11 + 5) * 0.5 + 0.5;
    out.copy(COL.sphGreen).lerp(COL.sphOchre, smooth(0.25, 0.8, n1)).lerp(COL.sphRed, smooth(0.5, 0.9, n3) * 0.8);   // leveät, pehmeät siirtymät
    out.lerp(COL.wetPeat, smooth(0.45, 0.24, h) * 0.8);                       // märkä turve lampien reunoilla
    out.lerp(COL.bogIsle, T.bogIsland(x, z) * 0.7);                             // puusaarekkeet
    g = 0.5; s = 0.5;
  } else if (b === BIOME.RANTA) {
    const t = smooth(0.9, 1.4, h); out.copy(COL.sand).lerp(COL.grass2, t); s = 1 - t; g = t;
  } else if (b === BIOME.TUNTURI) {
    if (h > 46) { out.copy(COL.snow); snow = true; g = 0.3; s = 0.7; }
    else { out.copy(COL.lichen).lerp(COL.rock, n1); r = 0.55; g = 0.45; }
  } else if (b === BIOME.AARNI) {
    out.copy(COL.deepMoss).lerp(COL.needles, smooth(0.5, 0.8, n1) * 0.7).lerp(COL.moss, smooth(0.6, 0.9, n2) * 0.4); g = 0.55; s = 0.45;
  } else if (b === BIOME.LEHTO) {
    out.copy(COL.lehto).lerp(COL.lehto2, smooth(0.35, 0.8, n1) * 0.7).lerp(COL.grass2, smooth(0.65, 0.95, n2) * 0.25); g = 0.7; s = 0.3;
  } else if (b === BIOME.HAVU) {
    out.copy(COL.forest).lerp(COL.needles, smooth(0.35, 0.75, n1)); g = 0.35; s = 0.65;
  } else {
    out.copy(COL.grass).lerp(COL.grass2, n1 * 0.8).lerp(COL.dry, smooth(0.7, 0.95, n2) * 0.5);
  }
  if (h > 0.3 && !(b === BIOME.SUO && h < 1.5)) {   // matalalla suolla jyrkät reunat (lammen rannat) eivät ole kalliota
    const rw = smooth(0.84, 0.66, ny) * (snow ? 0.6 : 1);
    if (rw > 0) { out.lerp(COL.rock, rw); r = r + (1 - r) * rw; g *= 1 - rw; s *= 1 - rw; }
  }
  out.multiplyScalar(0.92 + n2 * 0.14);
  return [g, r, s];
}

export class World {
  constructor(scene, seed, removed = new Set()) {
    this.scene = scene;
    this.seed = seed;
    this.terrain = new Terrain(seed);
    this.removed = removed;
    this.chunks = new Map();
    this.queue = [];
    this.viewRadius = 5;
    this.lastCenter = null;
    this.terrainMat = makeTerrainMaterial();
    this.mats = makeVegetationMaterials();
    this.geos = {
      spruce: M.treeModels.kuusi || M.makeSpruce(), birch: M.treeModels.koivu || M.makeBirch(), birchLod: M.treeModels.koivu_lod || M.makeBirch(),
      birchH: M.treeModels.hieskoivu || M.makeBirch(), birchHLod: M.treeModels.hieskoivu_lod || M.makeBirch(),
      ohutkoivu: M.treeModels.ohutkoivu || M.makeBirch(), ohutkoivuLod: M.treeModels.ohutkoivu_lod || M.makeBirch(),
      tervaleppa: M.treeModels.tervaleppa || M.makeBirch(), tervaleppaLod: M.treeModels.tervaleppa_lod || M.makeBirch(),
      vadelma: M.treeModels.vadelma || M.makeBush(0x3a5a2a), horsma: M.treeModels.horsma || M.makeBush(0xc0508a), pajupuska: M.treeModels.pajupuska || M.makeBush(0x4a6a3a),
      birchK: M.treeModels.haarakoivu || M.makeBirch(), birchKLod: M.treeModels.haarakoivu_lod || M.makeBirch(), pine: M.treeModels.manty || M.makePine(), rock: M.makeRock(), lilypads: M.makeLilyPads(),
      bush: M.treeModels.mustikka || M.makeBush(0x2a3a9a), lakka: M.treeModels.lakka || M.makeBush(0xf09a2a),
      shoreStones: M.makeShoreStones(3), kelo: M.treeModels.kelo || M.makeLog(), log: M.treeModels.lahopuu || M.makeLog(), stump: M.treeModels.kanto || M.makeLog(), rootplate: M.treeModels.juurakko || M.makeRock(),
      anthill: M.treeModels.keko || M.makeRock(), risu: M.treeModels.risu || M.makeLog(), pebble: M.makePebble(), mushrooms: M.treeModels.sienet || M.makeRock(), mound: M.treeModels.matas || M.makeRock(),
      kataja: M.treeModels.kataja || M.makeBush(0x2a3a2a), pensas: M.treeModels.pensas || M.makeBush(0x3a5a2a),
      suomanty: M.treeModels.suomanty || M.makePine(), suomantyLod: M.treeModels.suomanty_lod || M.treeModels.suomanty || M.makePine(),
      taimi: M.treeModels.taimi || M.makeSpruce(), taimiLod: M.treeModels.taimi_lod || M.treeModels.taimi || M.makeSpruce(),
      tupas: M.treeModels.tupas || M.makeBush(0x4a6a2a), osmankaami: M.treeModels.osmankaami || M.makeBush(0x5c3a1e), ruoko: M.treeModels.ruoko || M.makeBush(0x8a8a50), varpu: M.treeModels.varpu || M.makeBush(0x7a3a2a),
      honka: M.treeModels.honka || M.makeHonka(27), honkaLod: M.treeModels.honka_lod || M.treeModels.honka || M.makeHonka(27),
      spruceLod: M.treeModels.kuusi_lod || M.makeSpruce(), pineLod: M.treeModels.manty_lod || M.makePine(),
      bigSpruceLod: M.treeModels.aarnikuusi_lod || M.treeModels.aarnikuusi || M.makeSpruce({ h: 26, w: 3.2, tiers: 22, bare: 7, dead: 10 }), bigSpruce: M.treeModels.aarnikuusi || M.makeSpruce({ h: 26, w: 3.2, tiers: 22, bare: 7, dead: 10 }),
    };
    this.makeWater();
    this.makeSeitas();
  }

  // ---------- Vesi ----------
  makeWater() {
    const tex = waterNormalTexture();
    tex.repeat.set(150, 150);
    this.waterTex = tex;
    this.waterPeriod = 1400 / 150;
    const geo = new THREE.PlaneGeometry(1400, 1400);
    geo.rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
      color: 0x234640, transparent: true, opacity: 0.88, shininess: 140, specular: 0xd8e8f0,
      normalMap: tex, normalScale: new THREE.Vector2(0.5, 0.5),
    }));
    this.water.position.y = WATER_LEVEL;
    this.water.renderOrder = 1;
    this.scene.add(this.water);
  }

  // ---------- Seitakivet ----------
  makeSeitas() {
    const T = this.terrain;
    const rng = makeRng(this.seed * 7 + 13);
    const stones = M.makeSeitaStones();
    this.seitas = [];
    GODS.forEach((god, k) => {
      let best = null;
      for (let tries = 0; tries < 3000 && !best; tries++) {
        const relax = tries / 3000;
        // Iso maailma: seidat 450-1900 m päässä, kukin jumala omaan biomiinsa (Ukko tuntureille, Tapio aarnimetsään,
        // Ahti järven tai meren rannalle, Mielikki niitylle tai havumetsään, Väinämöinen suolle)
        const a = (k / GODS.length) * Math.PI * 2 + (rng() - 0.5) * (0.9 + relax * 2);
        const rad = 450 + rng() * 1450 * (1 - relax * 0.5);
        const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
        const h = T.height(x, z);
        if (h < 1.6 || h > 55) continue;
        const want = { ukko: [BIOME.TUNTURI], tapio: [BIOME.AARNI], ahti: [BIOME.RANTA], mielikki: [BIOME.NIITTY, BIOME.HAVU], vainamoinen: [BIOME.SUO] }[god.id];
        if (want && relax < 0.7 && !want.includes(T.biome(x, z, h))) continue;
        if (T.normal(x, z).y < 0.88 - relax * 0.2) continue;
        best = { x, z, h };
      }
      if (!best) best = { x: 20 + k * 6, z: 20, h: T.height(20 + k * 6, 20) };
      const group = new THREE.Group();
      group.position.set(best.x, best.h - 0.2, best.z);
      const rock = new THREE.Mesh(stones, this.mats.rock);
      rock.castShadow = rock.receiveShadow = true;
      group.add(rock);
      const runeMat = new THREE.MeshBasicMaterial({ map: runeTexture(god.id), transparent: true, color: new THREE.Color(god.color).multiplyScalar(2.5), side: THREE.DoubleSide, fog: false });
      for (let i = 0; i < 4; i++) {
        const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), runeMat);
        const a = i * Math.PI / 2;
        rune.position.set(Math.sin(a) * 1.25, 1.05, Math.cos(a) * 1.25);
        rune.rotation.y = a;
        group.add(rune);
      }
      const beamMat = new THREE.MeshBasicMaterial({ color: god.color, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 160, 6, 1, true), beamMat);
      beam.position.y = 82;
      group.add(beam);
      this.scene.add(group);
      this.seitas.push({ god, x: best.x, y: best.h, z: best.z, r: 1.5, awake: false, group, beam, runeMat, type: 'seita' });
    });
  }

  awakenSeita(s) {
    s.awake = true;
    s.beam.material.color.set(0xffd27a);
    s.beam.material.opacity = 0.45;
    s.runeMat.color.set(0xffd27a).multiplyScalar(3);
  }

  // Jättipuu 8 m ruudussa (deterministinen, laskettavissa mistä tahansa)
  giantAt(ggx, ggz) {
    const T = this.terrain, seed = this.seed + 777;
    const x = (ggx + 0.25 + hash2(ggx, ggz, seed + 1) * 0.5) * GIANT_CELL;
    const z = (ggz + 0.25 + hash2(ggx, ggz, seed + 2) * 0.5) * GIANT_CELL;
    const h = T.height(x, z);
    if (h < 0.5 || T.bogMask(x, z) > 0.3) return null;   // ei jättipuita soilla
    const b = T.biome(x, z, h);
    if (hash2(ggx, ggz, seed) > (GIANT_P[b] || 0)) return null;
    if (T.normal(x, z).y < 0.82) return null;
    return { x, z, h, b, type: hash2(ggx, ggz, seed + 3) < 0.45 ? 'honka' : 'aarnikuusi', id: 'G' + ggx + ':' + ggz, ggx, ggz };
  }

  nearGiant(x, z, d) {
    const gx = Math.floor(x / GIANT_CELL), gz = Math.floor(z / GIANT_CELL);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const g = this.giantAt(gx + i, gz + j);
      if (g && Math.hypot(g.x - x, g.z - z) < d) return true;
    }
    return false;
  }

  // ---------- Lohkot ----------
  key(cx, cz) { return cx + ',' + cz; }

  preload(px, pz, R) {
    const pcx = Math.floor(px / CHUNK), pcz = Math.floor(pz / CHUNK);
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const k = this.key(pcx + dx, pcz + dz);
      if (!this.chunks.has(k)) this.chunks.set(k, this.buildChunk(pcx + dx, pcz + dz));
    }
  }

  update(px, pz, dt) {
    const pcx = Math.floor(px / CHUNK), pcz = Math.floor(pz / CHUNK);
    const center = this.key(pcx, pcz);
    if (center !== this.lastCenter) {
      this.lastCenter = center;
      this.centerC = [pcx, pcz];
      this.resQueue = [];
      for (const ch of this.chunks.values()) {
        if (ch.mesh.userData.res !== this.terrainRes(ch.cx, ch.cz)) this.resQueue.push(ch);   // maaston tarkkuus vaihtuu
        const lo = this.lodFor(ch.cx, ch.cz);
        const cd = this.chunkDist(ch.cx, ch.cz);
        for (const im of ch.inst) {
          if (im.userData.near) { im.visible = cd <= im.userData.near; im.castShadow = cd <= 1; }   // pienet kasvit vain lähilohkoissa
          if (!im.userData.lo) continue;
          const g = lo ? im.userData.lo : im.userData.hi;
          if (im.geometry !== g) { im.geometry = g; im.computeBoundingSphere(); }
        }
      }
      const R = this.viewRadius;
      const need = [];
      for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
        const d2 = dx * dx + dz * dz;
        if (d2 > R * R + 1) continue;
        const k = this.key(pcx + dx, pcz + dz);
        if (!this.chunks.has(k)) need.push([d2, pcx + dx, pcz + dz, k]);
      }
      need.sort((a, b) => a[0] - b[0]);
      this.queue = need;
      const lim = (R + 1.5) * (R + 1.5);
      for (const [k, ch] of this.chunks) {
        const dx = ch.cx - pcx, dz = ch.cz - pcz;
        if (dx * dx + dz * dz > lim) { this.disposeChunk(ch); this.chunks.delete(k); }
      }
    }
    // Maastoverkon tarkkuuden vaihto yksi lohko ruudussa (ei nykäystä)
    if (this.resQueue && this.resQueue.length) {
      const ch = this.resQueue.shift();
      if (this.chunks.get(this.key(ch.cx, ch.cz)) === ch) {
        const m = this.buildTerrainMesh(ch.cx, ch.cz, this.terrainRes(ch.cx, ch.cz));
        this.scene.remove(ch.mesh); ch.mesh.geometry.dispose(); ch.mesh = m;
      }
    }
    let budget = this.queue.length > 20 ? 3 : 2;
    while (budget-- > 0 && this.queue.length) {
      const [, cx, cz, k] = this.queue.shift();
      if (!this.chunks.has(k)) this.chunks.set(k, this.buildChunk(cx, cz));
    }
    // Vesi seuraa pelaajaa tekstuurin jakson verran pyöristettynä, jolloin kuvio pysyy paikallaan
    const P = this.waterPeriod;
    this.water.position.x = Math.round(px / P) * P;
    this.water.position.z = Math.round(pz / P) * P;
    if (dt) { this.waterTex.offset.x += dt * 0.012; this.waterTex.offset.y += dt * 0.007; }
  }

  terrainRes(cx, cz) {
    const c = this.centerC;
    return c && Math.max(Math.abs(cx - c[0]), Math.abs(cz - c[1])) <= 1 ? RES_NEAR : RES;
  }

  buildTerrainMesh(cx, cz, RES) {
    const T = this.terrain;
    const n = CHUNK / RES, W = n + 1, B = W + 2;
    const x0 = cx * CHUNK, z0 = cz * CHUNK;
    // Korkeudet reunuksen kanssa, jotta normaalit jatkuvat saumattomasti lohkosta toiseen
    const H = new Float32Array(B * B);
    for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) H[j * B + i] = T.height(x0 + (i - 1) * RES, z0 + (j - 1) * RES);
    const pos = new Float32Array(W * W * 3), nor = new Float32Array(W * W * 3), col = new Float32Array(W * W * 3), spl = new Float32Array(W * W * 3);
    const c = new THREE.Color();
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, hb = (j + 1) * B + (i + 1);
      const x = x0 + i * RES, z = z0 + j * RES, h = H[hb];
      let nx = H[hb - 1] - H[hb + 1], ny = 2 * RES, nz = H[hb - B] - H[hb + B];
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
      nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz;
      const w = surface(T, x, z, h, ny, c);
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      spl[k * 3] = w[0]; spl[k * 3 + 1] = w[1]; spl[k * 3 + 2] = w[2];
    }
    const idx = new Uint16Array(n * n * 6);
    let ii = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = j * W + i, b2 = a + 1, c2 = a + W, d = c2 + 1;
      if ((i + j) & 1) { idx.set([a, c2, b2, b2, c2, d], ii); } else { idx.set([a, c2, d, a, d, b2], ii); }
      ii += 6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('splat', new THREE.BufferAttribute(spl, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, this.terrainMat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.userData.res = RES;
    this.scene.add(mesh);
    return mesh;
  }

  buildChunk(cx, cz) {
    const T = this.terrain;
    const mesh = this.buildTerrainMesh(cx, cz, this.terrainRes(cx, cz));

    // Kasvillisuus
    const lists = {};
    const items = [];
    const nc = CHUNK / CELL;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const seed = this.seed;
    const pendingLogs = [];
    for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) {
      const gx = cx * nc + i, gz = cz * nc + j;
      const r = hash2(gx, gz, seed);
      const x = gx * CELL + hash2(gx, gz, seed + 1) * CELL;
      const z = gz * CELL + hash2(gx, gz, seed + 2) * CELL;
      const h = T.height(x, z);
      if (h < -1.35) continue;
      const b = T.biome(x, z, h);
      let acc = 0, type = null;
      // Koivulehdon aluskasvillisuus omana kerroksenaan (ei vie paikkaa puilta): horsmaa ja villivadelmaa tiheästi
      if (b === BIOME.LEHTO && h > 0.5) {
        const ru = hash2(gx, gz, seed + 71);
        const ut = ru < 0.3 ? 'horsma' : ru < 0.38 ? 'vadelma' : null;
        const uid = gx + ':' + gz + ':u';
        if (ut && !this.removed.has(uid)) {
          const ux = gx * CELL + hash2(gx, gz, seed + 72) * CELL, uz = gz * CELL + hash2(gx, gz, seed + 73) * CELL, uh = T.height(ux, uz);
          if (uh > 0.5 && T.normal(ux, uz).y > 0.85) {
            const us = ut === 'horsma' ? 0.8 + hash2(gx, gz, seed + 74) * 0.5 : 0.9 + hash2(gx, gz, seed + 74) * 0.7;
            q.setFromAxisAngle(up, hash2(gx, gz, seed + 75) * Math.PI * 2);
            m4.compose(p3.set(ux, uh - 0.05, uz), q, s3.set(us, us * (0.85 + hash2(gx, gz, seed + 76) * 0.3), us));
            const tt = 0.88 + hash2(gx, gz, seed + 77) * 0.24;
            const uit = { type: ut, x: ux, y: uh, z: uz, r: 0, hp: 1, id: uid, alive: true };
            (lists[ut] ||= []).push({ m: m4.clone(), c: new THREE.Color(tt, tt, tt * 0.95), item: uit });
            items.push(uit);
          }
        }
      }
      // Rantakasvillisuus järvien, lampien ja jokien rantavedessä VYÖHYKKEINÄ: laaja kohina valitsee kohdat, joissa
      // kasvusto on (matalat, loivat poukamat), ja niissä kimppuja on tiheästi (jopa 4 / ruutu). Toinen kohina päättää,
      // onko vyöhyke ruovikkoa vai osmankäämikköä; välissä sekakasvustoa. Lumpeet omina lauttoinaan syvemmällä.
      // Muualla ranta on avointa. (Suolla omat sääntönsä.)
      if (b !== BIOME.SUO && b !== BIOME.TUNTURI && b !== BIOME.MERI && h < 0.45 && h > -1.45 && T.bogMask(x, z) < 0.3) {
        const zone = T.nBog(x * 0.028 + 33, z * 0.028 - 71) * 0.75 + T.nBog(x * 0.1 - 5, z * 0.1 + 8) * 0.25;
        const kind = T.nBog(x * 0.018 - 140, z * 0.018 + 60);
        const lily = T.nBog(x * 0.05 + 210, z * 0.05 - 33);
        const dens = Math.min(1, Math.max(0, (zone + 0.05) / 0.4));
        for (let k = 0; k < 4; k++) {
          const sx = gx * CELL + hash2(gx * 4 + k, gz, seed + 31) * CELL, sz = gz * CELL + hash2(gx, gz * 4 + k, seed + 32) * CELL;
          const sh = T.height(sx, sz);
          const rk = hash2(gx * 4 + k, gz * 4 - k, seed + 33);
          let t = null;
          // Rantakivikko: omina vyöhykkeinään avoimilla rannoilla, eniten loivilla (matalilla) rannoilla,
          // vesirajan molemmin puolin (-0,45 .. +0,4 m)
          const stoneZ = T.nBog(x * 0.045 + 77, z * 0.045 - 19) * 0.7 + T.nBog(x * 0.16 - 3, z * 0.16 + 41) * 0.3;
          if (sh > -0.45 && sh < 0.4 && dens < 0.45 && stoneZ > 0.38) {
            const ny = T.normal(sx, sz).y, flatK = Math.min(1, Math.max(0, (ny - 0.9) / 0.08));
            const pk = (stoneZ - 0.38) * 4.5 * (0.35 + 0.65 * flatK) * (1 - dens * 1.6);
            const id = gx + ':' + gz + ':s' + k;
            if (rk < pk && !this.removed.has(id) && ny > 0.8) {
              const big = hash2(gx * 4 + k, gz, seed + 35) < 0.16;
              const t2 = big ? 'rantakivi' : 'rantakivikko';
              const sc = big ? 0.32 + hash2(gx + k, gz, seed + 36) * 0.38 : 0.85 + hash2(gx + k, gz, seed + 36) * 0.6;
              const sy2 = big ? sc * (0.55 + hash2(gx, gz + k, seed + 37) * 0.35) : sc;
              q.setFromAxisAngle(up, hash2(gx + k, gz, seed + 4) * Math.PI * 2);
              m4.compose(p3.set(sx, sh - (big ? 0.15 : TYPES.rantakivikko.sink), sz), q, s3.set(sc, sy2, sc * (big ? 0.85 + hash2(gx, gz, seed + 38) * 0.3 : 1)));
              const tt = 0.85 + hash2(gx + k, gz - k, seed + 6) * 0.3;
              const item = { type: t2, x: sx, y: sh, z: sz, r: big ? TYPES.rantakivi.r * sc : 0, hp: big ? TYPES.rantakivi.hp : 1, id, alive: true };
              if (big) { item.s = sc; item.sy = sy2; }
              (lists[t2] ||= []).push({ m: m4.clone(), c: new THREE.Color(tt, tt * 0.98, tt * 0.95), item });
              items.push(item);
              // osa kivikon pikkukivistä on irrallaan ja poimittavissa (vain kuivalla)
              const pid = id + 'p', pa = hash2(gx * 4 + k, gz, seed + 39) * Math.PI * 2, px = sx + Math.cos(pa) * 1.05, pz = sz + Math.sin(pa) * 1.05, ph = T.height(px, pz);
              if (!big && ph > 0.05 && hash2(gx + k, gz * 4, seed + 40) < 0.45 && !this.removed.has(pid)) {
                const ps = 0.8 + hash2(gx + k, gz, seed + 41) * 0.6;
                q.setFromAxisAngle(up, pa * 3.1);
                m4.compose(p3.set(px, ph - TYPES.pikkukivi.sink * ps, pz), q, s3.set(ps, ps * 0.9, ps));
                const pit = { type: 'pikkukivi', x: px, y: ph, z: pz, r: 0, hp: 1, id: pid, alive: true };
                (lists.pikkukivi ||= []).push({ m: m4.clone(), c: new THREE.Color(tt * 1.05, tt * 1.02, tt), item: pit });
                items.push(pit);
              }
              continue;
            }
          }
          if (sh > -0.8 && sh < 0.12 && rk < dens * (sh < -0.05 && sh > -0.55 ? 1 : 0.55)) {
            const mix = hash2(gx + k, gz - k, seed + 34) * 0.4 - 0.2;
            t = kind + mix > 0 ? 'ruoko' : (sh > -0.4 ? 'osmankaami' : 'ruoko');
          } else if (sh < -0.5 && sh > -1.35 && lily > 0.15 && rk < (lily - 0.15) * 1.6) t = 'lumme';
          if (!t) continue;
          const id = gx + ':' + gz + ':' + k;
          if (this.removed.has(id) || T.normal(sx, sz).y < 0.86) continue;
          const dd = TYPES[t];
          const sc = t === 'lumme' ? 0.7 + rk * 0.8 : 0.75 + hash2(gx, gz + k, seed + 3) * 0.5;
          const sy = t === 'lumme' ? sc : sc * (0.8 + hash2(gx + k, gz, seed + 5) * 0.35);
          q.setFromAxisAngle(up, hash2(gx + k, gz, seed + 4) * Math.PI * 2);
          p3.set(sx, dd.float ? WATER_LEVEL + 0.02 : sh - (dd.sink ?? 0.15), sz);
          s3.set(sc, sy, sc);
          m4.compose(p3, q, s3);
          const tt = 0.88 + hash2(gx, gz, seed + 6) * 0.24;
          const item = { type: t, x: sx, y: sh, z: sz, r: 0, hp: 1, id, alive: true };
          (lists[t] ||= []).push({ m: m4.clone(), c: new THREE.Color(tt, tt, tt * 0.95), item });
          items.push(item);
        }
        continue;
      }
      if (!type) {
        if (h < 0.35 && b !== BIOME.SUO) continue;
        for (const [t, p] of TABLE[b]) { acc += p; if (r < acc) { type = t; break; } }
      }
      if (!type) continue;
      if (type === 'risu' && hash2(gx, gz, seed + 61) < 0.4) type = 'kelorisu';
      if (type === 'koivu') { const v = hash2(gx, gz, seed + 62); type = v < 0.45 ? 'koivu' : v < 0.78 ? 'hieskoivu' : 'haarakoivu'; }
      // koivulehdon rantavyöhyke: tervaleppää ja pajupuskia (matala maa lähellä vesirajaa)
      if (b === BIOME.LEHTO && h < 1.9 && (type === 'ohutkoivu' || type === 'vadelma' || type === 'pensas') && hash2(gx, gz, seed + 63) < 0.75) type = hash2(gx, gz, seed + 64) < 0.4 ? 'tervaleppa' : 'pajupuska';
      let def = TYPES[type];
      if (h < 0.3 && !def.wet && !def.float) continue;       // vedessä vain vesikasvit
      if (def.wet && h < (def.deep ? -0.85 : -0.45)) continue;   // tupaat ja käämit matalassa vedessä, ruoko syvemmälläkin
      if (def.float && (h > -0.35 || h < -1.32)) continue;    // lumpeet suolammissa ja lampareissa
      if (b === BIOME.SUO) {
        // Avosuolla ei kasva täysikokoisia mäntyjä: tavalliset männyt vaihtuvat kitumänniksi, täyskokoiset vain reunoilla
        if (type === 'manty' && T.bogMask(x, z) > 0.6 && T.bogIsland(x, z) < 0.5) type = 'suomanty';
        // Puusto suon reunoilla ja saarekkeilla; avosuolla vain harvoja kitumäntyjä
        // Avosuolla puita vain satunnaisissa kitumäntyryhmissä (oma kohina) ja harvakseltaan; reunoilla ja saarekkeilla enemmän
        const grove = T.nBog(x * 0.03 - 150, z * 0.03 + 80) > 0.45;
        if (def.tree && T.bogMask(x, z) > 0.8 && T.bogIsland(x, z) < 0.5 && !grove && hash2(gx, gz, seed + 21) > 0.1) continue;
        if (def.tree && grove && type !== 'suomanty' && hash2(gx, gz, seed + 22) > 0.3) continue;   // ryhmissä lähinnä kitumäntyjä
        // Puut ja pökkelöt vain kuivalle (jänteet, mättäät, saarekkeet): lammet ja rimmet ovat aina puuttomia
        if (def.tree || type === 'pokkelo' || type === 'varpu') {
          if (h < 0.3) continue;
          let wetNear = false;
          for (const [ox, oz] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (T.height(x + ox, z + oz) < 0.02) { wetNear = true; break; }
          if (wetNear && type !== 'varpu') continue;
        }
        if (type === 'osmankaami' && (h > 0.14 || h < -0.28 || T.nBog(x * 0.035 + 33, z * 0.035 - 71) < 0.15)) continue;   // osmankäämit kasvustoina vedenrajassa
      }
      def = TYPES[type];
      if (!def.rock && T.normal(x, z).y < 0.82) continue;
      // mättäät ja keot vain lähes tasaiselle: rinteessä litteä pohja jää ilmaan toiselta puolelta
      if ((type === 'matas' || type === 'keko') && T.normal(x, z).y < 0.96) continue;
      // Maapuu: 7 m pitkä runko -> sijoitetaan myöhemmin, kun puut ja kivet tiedetään (ei päällekkäin eikä jyrkänteille)
      if (def.log) { if (!this.removed.has(gx + ':' + gz)) pendingLogs.push({ gx, gz, x, z, h }); continue; }
      // Puut vain joka toiseen ruutuun (shakkilauta) ja irti jättipuista -> ei päällekkäisiä runkoja
      if (def.tree && ((type !== 'ohutkoivu' && ((gx + gz) & 1) !== 0) || this.nearGiant(x, z, 3.5))) continue;   // lehdon ohuet koivut tiheästi, muut shakkilaudalle
      const id = gx + ':' + gz;
      if (this.removed.has(id)) continue;
      let s = 0.8 + hash2(gx, gz, seed + 3) * 0.5;
      if (b === BIOME.TUNTURI && TYPES[type].birch) s *= 0.55;
      let sy = s;
      if (type === 'kivi') { s = 0.5 + hash2(gx, gz, seed + 3) * 1.1; sy = s * (0.7 + hash2(gx, gz, seed + 5) * 0.4); }
      const tint = new THREE.Color(1, 1, 1);
      const t = 0.85 + hash2(gx, gz, seed + 6) * 0.3;
      tint.setRGB(t * (0.95 + hash2(gx, gz, seed + 8) * 0.1), t * (0.95 + hash2(gx, gz, seed + 7) * 0.1), t);
      if (type === 'kivi' && (b === BIOME.AARNI || b === BIOME.HAVU)) tint.multiply(new THREE.Color(0.86, 0.94, 0.8)); // sammaloitunut
      if (type === 'sieni' || type === 'keko') tint.setRGB(1, 1, 1);
      if (type === 'honka' || type === 'aarnikuusi') s = 0.85 + hash2(gx, gz, seed + 3) * 0.3;
      if (type === 'taimi') { s = 0.75 + hash2(gx, gz, seed + 3) * 0.7; sy = s; }   // oma taimimalli (2,8 m)
      if (type === 'kelo' || type === 'konkelo') { s = 0.75 + hash2(gx, gz, seed + 3) * 0.4; sy = s; }
      if (type === 'sieni') { s = 0.85 + hash2(gx, gz, seed + 3) * 0.4; sy = s; }
      if (type === 'mustikka') { s = 1.3 + hash2(gx, gz, seed + 3) * 0.4; sy = s; }   // erottuu ruohosta
      if (type === 'lakka') { s = 1.9 + hash2(gx, gz, seed + 3) * 0.5; sy = s; }
      if (type === 'matas') { s = 0.8 + hash2(gx, gz, seed + 3) * 1.0; sy = s * 0.8; }
      if (type === 'ohutkoivu') { s = 0.8 + hash2(gx, gz, seed + 3) * 0.55; sy = s * (0.92 + hash2(gx, gz, seed + 5) * 0.2); }
      if (type === 'tervaleppa') { s = 0.8 + hash2(gx, gz, seed + 3) * 0.5; sy = s; }
      if (type === 'pajupuska') { s = 0.8 + hash2(gx, gz, seed + 3) * 0.7; sy = s * (0.85 + hash2(gx, gz, seed + 5) * 0.3); tint.multiply(new THREE.Color(0.95, 1.08, 0.9)); }
      if (type === 'vadelma') { s = 0.9 + hash2(gx, gz, seed + 3) * 0.7; sy = s * (0.85 + hash2(gx, gz, seed + 5) * 0.3); }
      if (b === BIOME.LEHTO && type === 'koivu' || b === BIOME.LEHTO && (type === 'hieskoivu' || type === 'haarakoivu')) { s *= 1.12; sy = s; }   // lehdon harvat vanhat koivut isompia
      if (type === 'risu' || type === 'kelorisu') { s = 1.25 + hash2(gx, gz, seed + 3) * 0.45; sy = s; }   // kuiva harmaa oksa erottuu ruohosta
      if (type === 'pikkukivi') { s = 1.0 + hash2(gx, gz, seed + 3) * 0.6; sy = s * (0.8 + hash2(gx, gz, seed + 5) * 0.4); if (b === BIOME.AARNI || b === BIOME.HAVU) tint.multiply(new THREE.Color(0.72, 0.74, 0.68)); }
      if (type === 'keko') { s = 0.8 + hash2(gx, gz, seed + 3) * 0.4; sy = s * (0.85 + hash2(gx, gz, seed + 5) * 0.3); }   // 1–1,6 m leveä
      // Kitumänty: 1,5-5 m, avosuon keskellä pienimmät; saarekkeilla ja reunoilla vähän isompia
      if (type === 'suomanty') {
        const open = b === BIOME.SUO ? T.bogMask(x, z) * (1 - T.bogIsland(x, z)) : 0;
        s = (0.35 + hash2(gx, gz, seed + 3) * 0.4) * (1.25 - open * 0.4); sy = s * (0.75 + hash2(gx, gz, seed + 5) * 0.45);
      }
      if (TYPES[type].birch && b === BIOME.SUO && T.bogMask(x, z) > 0.6 && T.bogIsland(x, z) < 0.5) { s *= 0.5; sy = s * 0.9; }   // vaivaiskoivumaiset
      if (type === 'pokkelo') { s = 0.18 + hash2(gx, gz, seed + 3) * 0.14; sy = s; }   // kuollut pystypuu (pökkelö)
      if (type === 'ruoko' || type === 'osmankaami') { s = 0.8 + hash2(gx, gz, seed + 3) * 0.45; sy = s * (0.85 + hash2(gx, gz, seed + 5) * 0.3); }
      if (type === 'tupas' || type === 'varpu') { s = 0.75 + hash2(gx, gz, seed + 3) * 0.6; sy = s * (0.8 + hash2(gx, gz, seed + 5) * 0.4); }
      if (type === 'kataja' || type === 'pensas') { s = 0.7 + hash2(gx, gz, seed + 3) * 0.6; sy = s * (0.85 + hash2(gx, gz, seed + 5) * 0.35); }
      q.setFromAxisAngle(up, hash2(gx, gz, seed + 4) * Math.PI * 2);
      // Konkelo: kuollut puu nojaa vinossa (tuettuna naapuriin)
      if (def.lean) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.55 + hash2(gx, gz, seed + 9) * 0.35));
      p3.set(x, def.float ? WATER_LEVEL + 0.02 : h - (def.tree ? 0.3 : def.sink ?? 0.15), z);
      s3.set(s, sy, s);
      m4.compose(p3, q, s3);
      const item = { type, x, y: h, z, r: (def.r || 0) * s, hp: def.hp || 1, id, alive: true };
      if (def.rock) { item.s = s; item.sy = sy; }                    // kiven kupolipinta (rockSurface)
      if (type === 'kanto') item.cyl = { R: STUMP.R * s, top: p3.y + STUMP.top * sy };   // kanto: kiinteä lieriö, päälle voi hypätä
      // suon aivan pienten kitumäntyjen (alle ~2,5 m) läpi kävellään ja ne taittuvat alta; kaataa ne silti voi.
      // Isot kuusentaimet (2-4 m) ovat kiinteitä.
      if (type === 'suomanty' && sy < 0.45) item.pass = true;
      (lists[type] ||= []).push({ m: m4.clone(), c: tint, item });
      if (item) items.push(item);
    }
    // Jättipuut
    // jättipuuruudut, joiden keskipiste osuu tähän lohkoon (6,5 m ei jaa 48 m tasan)
    const g0x = Math.floor(cx * CHUNK / GIANT_CELL) - 1, g0z = Math.floor(cz * CHUNK / GIANT_CELL) - 1, gn = Math.ceil(CHUNK / GIANT_CELL) + 2;
    for (let j = 0; j < gn; j++) for (let i = 0; i < gn; i++) {
      const g = this.giantAt(g0x + i, g0z + j);
      if (g && (Math.floor(g.x / CHUNK) !== cx || Math.floor(g.z / CHUNK) !== cz)) continue;
      if (!g || this.removed.has(g.id)) continue;
      const def = TYPES[g.type];
      const s = 0.85 + hash2(g.ggx, g.ggz, seed + 13) * 0.3;
      const t = 0.88 + hash2(g.ggx, g.ggz, seed + 14) * 0.24;
      q.setFromAxisAngle(up, hash2(g.ggx, g.ggz, seed + 15) * Math.PI * 2);
      m4.compose(p3.set(g.x, g.h - 0.3, g.z), q, s3.set(s, s, s));
      const item = { type: g.type, x: g.x, y: g.h, z: g.z, r: def.r * s, hp: def.hp, id: g.id, alive: true };
      (lists[g.type] ||= []).push({ m: m4.clone(), c: new THREE.Color(t, t, t), item });
      items.push(item);
    }
    // Maapuut: kallistetaan maaston mukaan; ei jyrkänteille (päiden korkeusero), ei toisten maapuiden, puiden
    // eikä kivien päälle
    const logsOk = [];
    const segDist = (ax, az, bx, bz, px, pz) => {
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
      return Math.hypot(ax + dx * t - px, az + dz * t - pz);
    };
    for (const L of pendingLogs) {
      const { gx, gz, x, z, h } = L;
      const s = 0.8 + hash2(gx, gz, seed + 3) * 0.4;
      const yaw = hash2(gx, gz, seed + 4) * Math.PI * 2;
      const half = 3.5 * s, dx = Math.cos(yaw), dz = -Math.sin(yaw);
      const ax = x - dx * half, az = z - dz * half, bx = x + dx * half, bz = z + dz * half;
      const ha = T.height(ax, az), hb = T.height(bx, bz);
      const hq1 = T.height(x - dx * half * 0.5, z - dz * half * 0.5), hq2 = T.height(x + dx * half * 0.5, z + dz * half * 0.5);
      const hs = [ha, hq1, h, hq2, hb];
      if (Math.max(...hs) - Math.min(...hs) > 1.1 || Math.min(ha, hb) < 0.4) continue;            // jyrkänne tai vesi
      const mid = (ha + hb) / 2, bend = Math.max(Math.abs(hq1 - (ha + mid) / 2), Math.abs(h - mid), Math.abs(hq2 - (hb + mid) / 2));
      if (bend > 0.45) continue;                                                                   // kumpare tai kuoppa alla
      let clash = false;
      for (const it of items) if ((it.r > 0 || TYPES[it.type]?.tree) && segDist(ax, az, bx, bz, it.x, it.z) < Math.max(0.7, it.r + 0.45)) { clash = true; break; }
      for (const o of logsOk) if (!clash && Math.min(segDist(ax, az, bx, bz, o.ax, o.az), segDist(ax, az, bx, bz, o.bx, o.bz),
        segDist(o.ax, o.az, o.bx, o.bz, ax, az), segDist(o.ax, o.az, o.bx, o.bz, bx, bz)) < 1.2) clash = true;
      if (clash) continue;
      logsOk.push({ ax, az, bx, bz });
      const pitch = Math.atan2(hb - ha, half * 2);
      q.setFromAxisAngle(up, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), pitch));
      m4.compose(p3.set(x, mid - 0.18, z), q, s3.set(s, s * (0.9 + hash2(gx, gz, seed + 5) * 0.2), s));
      const t = 0.85 + hash2(gx, gz, seed + 6) * 0.3;
      const item = { type: 'lahopuu', x, y: mid, z, r: 0, hp: TYPES.lahopuu.hp, id: gx + ':' + gz, alive: true };
      // törmäyskapseli: rungon keskilinja tyvestä (A, paksu) latvaan (B) mallin mitoista
      const A = new THREE.Vector3(LOG.half, LOG.axisY, 0).applyMatrix4(m4), B = new THREE.Vector3(-LOG.half, LOG.axisY, 0).applyMatrix4(m4);
      item.log = { ax: A.x, ay: A.y, az: A.z, bx: B.x, by: B.y, bz: B.z, rad: LOG.rad * s, taper: LOG.taper };
      item.qr = LOG.half * s + LOG.rad * s;
      (lists.lahopuu ||= []).push({ m: m4.clone(), c: new THREE.Color(t, t, t), item });
      items.push(item);
    }
    // Kivet eivät saa olla puiden (myös jättipuiden ja maapuiden) sisällä: päällekkäiset kivet poistetaan
    if (lists.kivi) {
      const trees = items.filter((it) => TYPES[it.type]?.tree || it.type === 'taimi' || it.type === 'kataja');
      lists.kivi = lists.kivi.filter((e) => {
        const k = e.item;
        const hit = trees.some((t) => Math.hypot(t.x - k.x, t.z - k.z) < t.r + k.r * 0.85 + 0.35) ||
          logsOk.some((o) => segDist(o.ax, o.az, o.bx, o.bz, k.x, k.z) < k.r * 0.85 + 0.5);
        if (hit) k.alive = false;
        return !hit;
      });
      for (let i = items.length - 1; i >= 0; i--) if (items[i].type === 'kivi' && !items[i].alive) items.splice(i, 1);
    }
    const lodNow = this.lodFor(cx, cz);
    const inst = [];
    for (const type in lists) {
      const arr = lists[type], def = TYPES[type];
      const mats = def.mats.map((m) => this.mats[m]);
      const im = new THREE.InstancedMesh(this.geos[def.geo], mats.length > 1 ? mats : mats[0], arr.length);
      if (def.lod) { im.userData.hi = this.geos[def.geo]; im.userData.lo = this.geos[def.lod]; if (lodNow) im.geometry = im.userData.lo; }
      if (def.near) {
        // pienet kasvit: vain lähilohkoissa, varjo vain lähimmissä (varjokartta oli puolet kuvan hinnasta), ja ne ovat
        // kerroksessa 1, jota vesiheijastuksen kamera ei piirrä (pääkamera piirtää kerrokset 0 ja 1)
        const cd = this.chunkDist(cx, cz);
        im.userData.near = def.near; im.visible = cd <= def.near; im.userData.noShadow = true;
        im.layers.set(1);
      }
      arr.forEach((e, k) => {
        im.setMatrixAt(k, e.m);
        im.setColorAt(k, e.c);
        if (e.item) { e.item.mesh = im; e.item.index = k; }
      });
      im.castShadow = !im.userData.noShadow || this.chunkDist(cx, cz) <= 1;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      this.scene.add(im);
      inst.push(im);
    }
    return { cx, cz, mesh, inst, items };
  }

  // Lohkoetäisyys pelaajan lohkosta (Chebyshev). Pienet kasvit ja maassa olevat esineet (TYPES.near) piirretään vain
  // lähilohkoissa: horsma, ruoko ja vadelma ovat ~1 800-2 000 kolmion malleja, ja koko 240 m:n näkösäteellä niitä oli
  // satoja -> 4-5 miljoonaa kolmiota kuvassa (kolmesti: kuva, varjokartta, vesiheijastus), mikä jumitti näytönohjaimen.
  chunkDist(cx, cz) {
    if (!this.centerC) return 0;
    return Math.max(Math.abs(cx - this.centerC[0]), Math.abs(cz - this.centerC[1]));
  }

  // Kaukaiset lohkot (> 1 lohko pelaajasta) käyttävät kevyitä LOD-puita
  lodFor(cx, cz) {
    if (!this.centerC) return false;
    return Math.max(Math.abs(cx - this.centerC[0]), Math.abs(cz - this.centerC[1])) > 1;
  }

  disposeChunk(ch) {
    this.scene.remove(ch.mesh);
    ch.mesh.geometry.dispose();
    for (const im of ch.inst) { this.scene.remove(im); im.dispose(); }
  }

  dispose() {
    for (const ch of this.chunks.values()) this.disposeChunk(ch);
    this.chunks.clear();
  }

  // ---------- Kyselyt ----------
  nearbyItems(x, z, r) {
    const out = [];
    const c0x = Math.floor((x - r - 2) / CHUNK), c1x = Math.floor((x + r + 2) / CHUNK);
    const c0z = Math.floor((z - r - 2) / CHUNK), c1z = Math.floor((z + r + 2) / CHUNK);
    for (let cz = c0z; cz <= c1z; cz++) for (let cx = c0x; cx <= c1x; cx++) {
      const ch = this.chunks.get(this.key(cx, cz));
      if (!ch) continue;
      for (const it of ch.items) {
        if (!it.alive) continue;
        const dx = it.x - x, dz = it.z - z, rr = r + (it.qr ?? it.r);   // qr: maapuun koko pituus haussa
        if (dx * dx + dz * dz < rr * rr) out.push(it);
      }
    }
    for (const s of this.seitas) {
      const dx = s.x - x, dz = s.z - z, rr = r + s.r;
      if (dx * dx + dz * dz < rr * rr) out.push(s);
    }
    return out;
  }

  // Kiven pinnan korkeus pisteessä (x, z): makeRock on litistetty ikosaedri (säde 1, korkeus 0,3 + 0,7),
  // upotettu 0,15 m maahan ja skaalattu (s, sy). Pinta on kupoli: reunalla matala, keskellä korkein.
  // Jalan säteen verran armoa, jotta reunalle voi astua. Palauttaa -Infinity kiven ulkopuolella.
  rockSurface(it, x, z, foot = 0.25) {
    const R = it.s, d = Math.max(0, Math.hypot(x - it.x, z - it.z) - foot);
    if (d >= R) return -Infinity;
    const u = d / R;
    return it.y - 0.15 + it.sy * (0.3 + 0.7 * Math.sqrt(1 - u * u));
  }

  // Kiinteän esineen pinta pisteessä (x, z): kivi on kupoli, kanto pystylieriö ja maapuu makaava kapseli.
  // Palauttaa { h: pinnan korkeus, nx/nz: vaakasuora ulospäin osoittava suunta, slope: kaltevuus, low: korkeus
  // maasta, out: etäisyys keskilinjasta, jolla ollaan varmasti ulkona } tai null, jos piste ei osu esineeseen.
  // Jalan säteen (foot) verran armoa, jotta reunalle voi astua.
  solidAt(it, x, z, foot = 0.25) {
    if (it.s) {
      const h = this.rockSurface(it, x, z, foot);
      if (h === -Infinity) return null;
      const dx = x - it.x, dz = z - it.z, l = Math.hypot(dx, dz) || 1e-6;
      const u = Math.min(0.999, Math.max(0, l - foot) / it.s);
      return { h, nx: dx / l, nz: dz / l, l, slope: 0.7 * it.sy * u / (it.s * Math.sqrt(1 - u * u)), low: it.sy - 0.15, out: it.s + foot + 0.05 };
    }
    if (it.cyl) {
      const dx = x - it.x, dz = z - it.z, l = Math.hypot(dx, dz) || 1e-6;
      if (l - foot >= it.cyl.R) return null;
      return { h: it.cyl.top, nx: dx / l, nz: dz / l, l, slope: 0, low: it.cyl.top - it.y, out: it.cyl.R + foot + 0.05, flat: true };
    }
    if (it.log) {
      const L = it.log, ex = L.bx - L.ax, ez = L.bz - L.az, l2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((x - L.ax) * ex + (z - L.az) * ez) / l2));
      const cx = L.ax + ex * t, cz = L.az + ez * t, dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1e-6;
      const R = L.rad * (1 - t * L.taper), d = Math.max(0, l - foot);
      if (d >= R) return null;
      const u = Math.min(0.999, d / R), cy = L.ay + (L.by - L.ay) * t;
      return { h: cy + R * Math.sqrt(1 - u * u), nx: dx / l, nz: dz / l, l, slope: u / Math.sqrt(1 - u * u), low: 9, out: R + foot + 0.05, log: true };
    }
    return null;
  }

  // Kiinteät esineet pelaajan kohdalla: korkein pinta, jonka päälle jalat ylettyvät (top), ja tieto, onko jokin
  // esine seinänä (jalat pinnan alapuolella liian jyrkässä tai korkeassa kohdassa).
  // Askel ruutujen välillä on aina pieni, joten pelkkä korkeusraja päästäisi kävelemään minkä tahansa kiven yli.
  // Siksi päälle astutaan vain loivassa kohdassa (kaltevuus < step.slope) tai matalalle kivelle (koko korkeus < step.small).
  // Kanto on pystyseinä: päälle pääsee hyppäämällä, tai astumalla, jos se on alle 0,2 m jalkojen yläpuolella.
  // Maapuun kylki on seinä; yli hypätään tai sen päälle noustaan.
  rocksAt(x, z, feetY, step) {
    let top = -Infinity, wall = null;
    for (const it of this.nearbyItems(x, z, 0.4)) {
      if (!it.s && !it.cyl && !it.log) continue;
      const S = this.solidAt(it, x, z);
      if (!S) continue;
      const h = S.h;
      let ok = feetY >= h - 0.03;                                      // jalat pinnan tasalla tai yläpuolella (hyppy, alas)
      if (!ok && feetY >= h - step.up) ok = S.flat ? feetY >= h - STUMP.step : S.slope < step.slope || S.low < step.small;
      if (ok) top = Math.max(top, h);
      else if (!wall || h > wall.h) wall = { it, h, nx: S.nx, nz: S.nz, l: S.l, out: S.out };
    }
    return { top, wall };
  }

  // Etäisyys esineeseen vaakatasossa (maapuulle etäisyys rungon keskilinjaan)
  itemDist(it, x, z) {
    if (!it.log) return Math.hypot(it.x - x, it.z - z);
    const L = it.log, ex = L.bx - L.ax, ez = L.bz - L.az, l2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - L.ax) * ex + (z - L.az) * ez) / l2));
    return Math.hypot(L.ax + ex * t - x, L.az + ez * t - z);
  }

  resolveCollisions(pos, radius) {
    for (const it of this.nearbyItems(pos.x, pos.z, radius)) {
      if (!it.r || it.pass || it.s || it.cyl || it.log) continue;   // kivet, kannot ja maapuut käsitellään pelaajan liikkeessä (pinnat)
      const dx = pos.x - it.x, dz = pos.z - it.z;
      const d = Math.hypot(dx, dz), min = radius + it.r;
      if (d < min && d > 1e-4) {
        pos.x = it.x + dx / d * min;
        pos.z = it.z + dz / d * min;
      }
    }
  }

  removeItem(it) {
    it.alive = false;
    it.mesh.setMatrixAt(it.index, ZERO);
    it.mesh.instanceMatrix.needsUpdate = true;
    this.removed.add(it.id);
  }
}
