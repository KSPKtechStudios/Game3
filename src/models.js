// Kasvillisuuden ja kivien mallit. Mallit ovat low-poly-geometriaa, jossa on pikseliset tekstuurit,
// pehmeät (lehvästöillä pallomaiset) normaalit sekä verteksiväri sävyvaihtelua varten.
// Puut koostuvat kahdesta ryhmästä: 0 = runko, 1 = lehvästö (eri materiaalit).
import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash2 } from './noise.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import kuusiGlb from '../assets/models/kuusi.glb';
import aarnikuusiGlb from '../assets/models/aarnikuusi.glb';
import mantyGlb from '../assets/models/manty.glb';
import hankaGlb from '../assets/models/honka.glb';
import kuusiLod from '../assets/models/kuusi_lod.glb';
import aarnikuusiLod from '../assets/models/aarnikuusi_lod.glb';
import mantyLod from '../assets/models/manty_lod.glb';
import honkaLod from '../assets/models/honka_lod.glb';
import koivuGlb from '../assets/models/koivu.glb';
import koivuLod from '../assets/models/koivu_lod.glb';
import mustikkaGlb from '../assets/models/mustikka.glb';
import lakkaGlb from '../assets/models/lakka.glb';
import keloGlb from '../assets/models/kelo.glb';
import kantoGlb from '../assets/models/kanto.glb';
import lahopuuGlb from '../assets/models/lahopuu.glb';
import juurakkoGlb from '../assets/models/juurakko.glb';
import kekoGlb from '../assets/models/keko.glb';
import sienetGlb from '../assets/models/sienet.glb';
import matasGlb from '../assets/models/matas.glb';
import katajaGlb from '../assets/models/kataja.glb';
import pensasGlb from '../assets/models/pensas.glb';
import suomantyGlb from '../assets/models/suomanty.glb';
import suomantyLod from '../assets/models/suomanty_lod.glb';
import tupasGlb from '../assets/models/tupas.glb';
import taimiGlb from '../assets/models/taimi.glb';
import taimiLod from '../assets/models/taimi_lod.glb';
import varpuGlb from '../assets/models/varpu.glb';
import osmankaamiGlb from '../assets/models/osmankaami.glb';
import ruokoGlb from '../assets/models/ruoko.glb';
import risuGlb from '../assets/models/risu.glb';
import hieskoivuGlb from '../assets/models/hieskoivu.glb';
import hieskoivuLod from '../assets/models/hieskoivu_lod.glb';
import haarakoivuGlb from '../assets/models/haarakoivu.glb';
import haarakoivuLod from '../assets/models/haarakoivu_lod.glb';
import ohutkoivuGlb from '../assets/models/ohutkoivu.glb';
import ohutkoivuLod from '../assets/models/ohutkoivu_lod.glb';
import tervaleppaGlb from '../assets/models/tervaleppa.glb';
import tervaleppaLod from '../assets/models/tervaleppa_lod.glb';
import vadelmaGlb from '../assets/models/vadelma.glb';
import pajupuskaGlb from '../assets/models/pajupuska.glb';
import horsmaGlb from '../assets/models/horsma.glb';
import pelaajaGlb from '../assets/models/pelaaja.glb';
import pelaajaRpGlb from '../assets/models/pelaaja_rp.glb';

// Blenderissä tehdyt puumallit (tools/blender/make_trees.py -> assets/models/*.glb), upotettu pakettiin
// Olkapäiden skinnauspainojen tasoitus. Fotoskannatun hahmon olkapään iho vaihtuu vartalon luilta olkavarren luulle
// hyvin kapealla vyöhykkeellä. Kun käsi nousee pään yli tai kääntyy eteen, lineaarinen skinnaus painaa tämän vyöhykkeen
// kasaan, ja olkapäähän tulee kulmikas kolo. Painot tasoitetaan latauksessa olkanivelen ympärillä (säde 0,7 x olkavarren
// pituus, vaikutus heikkenee reunaa kohti) naapuriverteksien keskiarvolla, jolloin iho venyy laajemmalta alueelta.
// Saumojen kahdennetut verteksit yhdistetään paikan perusteella, ettei saumaan jää railoa.
function smoothShoulderWeights(mesh) {
  const geo = mesh.geometry, P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, idx = geo.index;
  const bones = mesh.skeleton.bones, bi = (n) => bones.findIndex((b) => b.name.endsWith(n));
  // nivelen paikka painoista: siirtymävyöhykkeen (olkavarren paino 0,2-0,8) verteksien keskipiste, mallin omissa
  // koordinaateissa (luiden paikat ovat GLB:ssä eri mittakaavassa kuin verteksit)
  const joints = [];
  for (const sd of ['l', 'r']) {
    const ua = bi('_upperarm_' + sd), body = [bi('_shoulder_' + sd), bi('_spine_03'), bi('_spine_02')];
    if (ua < 0) continue;
    const c = new THREE.Vector3(), v = new THREE.Vector3(); let n = 0;
    for (let i = 0; i < P.count; i++) {
      let w = 0, wb = 0;
      for (let k = 0; k < 4; k++) { const b = SI.getComponent(i, k), x = SW.getComponent(i, k); if (b === ua) w += x; else if (body.includes(b)) wb += x; }
      if (w > 0.01 && wb > 0.01) { c.add(v.fromBufferAttribute(P, i)); n++; }
    }
    if (n > 3) joints.push({ a: c.multiplyScalar(1 / n), r: 0.2 });
  }
  if (!joints.length || !idx) return 0;
  // verteksit ryhmiksi paikan mukaan (saumat)
  const key = (i) => `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`;
  const gid = new Int32Array(P.count), groups = [], kmap = new Map();
  for (let i = 0; i < P.count; i++) { const k = key(i); let g = kmap.get(k); if (g == null) { g = groups.length; kmap.set(k, g); groups.push([]); } gid[i] = g; groups[g].push(i); }
  // vaikutus ryhmälle: 0 nivelestä kaukana, 1 nivelen kohdalla
  const v = new THREE.Vector3(), infl = new Float32Array(groups.length);
  groups.forEach((g, n) => { v.fromBufferAttribute(P, g[0]); for (const j of joints) { const d = v.distanceTo(j.a); if (d < j.r) infl[n] = Math.max(infl[n], 1 - d / j.r); } });
  const nb = groups.map(() => new Set());
  for (let t = 0; t < idx.count; t += 3) {
    const a = gid[idx.getX(t)], b = gid[idx.getX(t + 1)], c = gid[idx.getX(t + 2)];
    if (!infl[a] && !infl[b] && !infl[c]) continue;
    nb[a].add(b); nb[a].add(c); nb[b].add(a); nb[b].add(c); nb[c].add(a); nb[c].add(b);
  }
  let W = groups.map((g) => { const m = new Map(); for (let k = 0; k < 4; k++) { const w = SW.getComponent(g[0], k); if (w > 0) m.set(SI.getComponent(g[0], k), w); } return m; });
  const act = []; infl.forEach((f, n) => { if (f > 0) act.push(n); });
  for (let it = 0; it < 12; it++) {
    const next = W.slice();
    for (const n of act) {
      const avg = new Map(); let cnt = 0;
      for (const o of nb[n]) { cnt++; for (const [b, w] of W[o]) avg.set(b, (avg.get(b) || 0) + w); }
      if (!cnt) continue;
      const k = 0.7 * Math.min(1, infl[n] * 1.4), m = new Map();
      for (const [b, w] of W[n]) m.set(b, w * (1 - k));
      for (const [b, w] of avg) m.set(b, (m.get(b) || 0) + (w / cnt) * k);
      next[n] = m;
    }
    W = next;
  }
  for (const n of act) {
    const top = [...W[n]].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = top.reduce((a, x) => a + x[1], 0) || 1;
    for (const i of groups[n]) for (let k = 0; k < 4; k++) { SI.setComponent(i, k, top[k] ? top[k][0] : 0); SW.setComponent(i, k, top[k] ? top[k][1] / sum : 0); }
  }
  SI.needsUpdate = SW.needsUpdate = true;
  return act.length;
}

export const treeModels = {};
const GLBS = {
  kuusi: [kuusiGlb, 'spruce'], aarnikuusi: [aarnikuusiGlb, 'spruce'], manty: [mantyGlb, 'pine'], honka: [hankaGlb, 'pine'],
  koivu: [koivuGlb, 'pine'], koivu_lod: [koivuLod, 'pine'], hieskoivu: [hieskoivuGlb, 'pine'], hieskoivu_lod: [hieskoivuLod, 'pine'], haarakoivu: [haarakoivuGlb, 'pine'], haarakoivu_lod: [haarakoivuLod, 'pine'],
  ohutkoivu: [ohutkoivuGlb, 'pine'], ohutkoivu_lod: [ohutkoivuLod, 'pine'], tervaleppa: [tervaleppaGlb, 'pine'], tervaleppa_lod: [tervaleppaLod, 'pine'], vadelma: [vadelmaGlb, 'pine'], pajupuska: [pajupuskaGlb, 'pine'], horsma: [horsmaGlb, 'pine'],
  mustikka: [mustikkaGlb, 'pine'], lakka: [lakkaGlb, 'pine'],
  kelo: [keloGlb, 'solid'], kanto: [kantoGlb, 'solid'], lahopuu: [lahopuuGlb, 'solid'], juurakko: [juurakkoGlb, 'solid'], keko: [kekoGlb, 'solid'],
  sienet: [sienetGlb, 'solid'], matas: [matasGlb, 'solid'], kataja: [katajaGlb, 'pine'], pensas: [pensasGlb, 'pine'],
  suomanty: [suomantyGlb, 'pine'], suomanty_lod: [suomantyLod, 'pine'], tupas: [tupasGlb, 'pine'], taimi: [taimiGlb, 'spruce'], taimi_lod: [taimiLod, 'spruce'], varpu: [varpuGlb, 'pine'], osmankaami: [osmankaamiGlb, 'pine'], ruoko: [ruokoGlb, 'pine'], risu: [risuGlb, 'solid'],
  kuusi_lod: [kuusiLod, 'spruce'], aarnikuusi_lod: [aarnikuusiLod, 'spruce'], manty_lod: [mantyLod, 'pine'], honka_lod: [honkaLod, 'pine'],
};

// Mallien osat, joiden kolmiot on viety väärin päin (pinta osoittaa sisäänpäin). Maapuun kuori ja sammal
// rakennettiin renkaista järjestyksessä, jonka normaali osoittaa rungon keskilinjaa kohti: lähin kylki jäi
// piirtämättä ja takaseinän sisäpinta näkyi, joten maan sisään jäävästä osasta näki rungon läpi.
const FLIP = { lahopuu: ['trunk', 'extra'] };
function flipTris(g) {
  for (const a of Object.values(g.attributes)) {
    const n = a.itemSize, arr = a.array;
    for (let t = 0; t < a.count; t += 3) for (let k = 0; k < n; k++) { const i1 = (t + 1) * n + k, i2 = (t + 2) * n + k, x = arr[i1]; arr[i1] = arr[i2]; arr[i2] = x; }
  }
  const nn = g.attributes.normal;
  if (nn) for (let i = 0; i < nn.array.length; i++) nn.array[i] = -nn.array[i];
  return g;
}
function prepGlbPart(mesh, kind, isFoliage, seed) {
  mesh.updateWorldMatrix(true, false);
  const g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); // glTF:n UV-origo ylhäällä, canvas-tekstuurit alhaalla
  const p = g.attributes.position, n = g.attributes.normal;
  const col = new Float32Array(p.count * 3);
  g.computeBoundingBox();
  const cy = (g.boundingBox.min.y + g.boundingBox.max.y) / 2;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const c = 1 + (hash2(i >> 2, seed, 3) - 0.5) * 0.14;
    col[i * 3] = c; col[i * 3 + 1] = c; col[i * 3 + 2] = c;
    if (isFoliage) {
      // Pehmeä valaistus korteille: normaali rungosta ulospäin (kuusi) tai latvuksen keskeltä (mänty) + ylöspäin
      v.set(p.getX(i), kind === 'pine' ? (p.getY(i) - cy) * 0.8 : 0, p.getZ(i));
      if (v.lengthSq() < 1e-4) v.set(0, 1, 0);
      v.normalize(); v.y += 0.55; v.normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g.index ? g.toNonIndexed() : g;
}

// Pelaajahahmo (tools/blender/make_player.py): nivelhierarkia säilytetään, materiaalit vaihdetaan nimen perusteella
export let playerModel = null;
// Fotoskannattu, karsittu ja pikseliskinillä varustettu hahmo (tools/blender/make_rp_player.py), kävelyanimaatio mukana
export let playerRP = null;

// Poistetaan animaatiosta eteenpäin siirtymä (root motion): x/z-liike miinus lineaarinen kulku, y (keinunta) säilyy
// Saumaton silmukka: klipin alku ja loppu eivät täsmänneet (jalka hyppäsi joka toisella askeleella).
// Jokaisesta raidasta poistetaan alun ja lopun ero lineaarisesti koko klipin matkalle (kvaternioissa ensin
// merkkien jatkuvuus, lopuksi normalisointi).
function makeLoop(clip) {
  for (const t of clip.tracks) {
    const v = t.values, vs = t.getValueSize(), n = v.length / vs;
    if (n < 3) continue;
    const quat = vs === 4;
    if (quat) for (let i = 1; i < n; i++) {
      let d = 0; for (let c = 0; c < 4; c++) d += v[i * 4 + c] * v[(i - 1) * 4 + c];
      if (d < 0) for (let c = 0; c < 4; c++) v[i * 4 + c] *= -1;
    }
    for (let c = 0; c < vs; c++) {
      const diff = v[(n - 1) * vs + c] - v[c];
      for (let i = 0; i < n; i++) v[i * vs + c] -= diff * (i / (n - 1));
    }
    if (quat) for (let i = 0; i < n; i++) {
      const l = Math.hypot(v[i * 4], v[i * 4 + 1], v[i * 4 + 2], v[i * 4 + 3]) || 1;
      for (let c = 0; c < 4; c++) v[i * 4 + c] /= l;
    }
  }
  return clip;
}

function inPlace(clip) {
  // Vain juuri ja lantio saavat sijaintiraidat: muut luut pysyvät mallin (levennetyissä) lepopaikoissaan,
  // animaatio kiertää niitä. Muuten alkuperäiset sijainnit vetäisivät siirretyt käsivarsiluut takaisin ja malli vääntyisi.
  clip.tracks = clip.tracks.filter((t) => !t.name.endsWith('.position') || /(_root|_hip)\.position$/.test(t.name));
  for (const t of clip.tracks) {
    if (!/(_root|_hip)\.position$/.test(t.name)) continue;
    const v = t.values, n = v.length / 3;
    // juuriluun kulku on sen omalla Y-akselilla (riggauksen eteenpäin-suunta): poistetaan kaikilta akseleilta;
    // lantiosta vain vaakasuunta, jotta pystykeinunta säilyy
    const cols = /_root\.position$/.test(t.name) ? [0, 1, 2] : [0, 2];
    for (const c of cols) {
      const a = v[c], b = v[(n - 1) * 3 + c];
      for (let i = 0; i < n; i++) v[i * 3 + c] -= a + (b - a) * (i / (n - 1));
    }
  }
  return clip;
}

export async function loadTreeModels() {
  const loader = new GLTFLoader();
  try {
    const b = pelaajaGlb;
    const g = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      const uv = o.geometry.attributes.uv;
      if (uv) for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    });
    playerModel = g.scene;
  } catch (e) { console.warn('Pelaajamalli ei latautunut, käytetään varamallia', e); }
  try {
    const b = pelaajaRpGlb;
    const g = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
    const mats = [];
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      const map = o.material.map;
      map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; map.needsUpdate = true;
      // sileä varjostus (Valheimin tapaan). Phong ilman kiiltoa näyttää samalta kuin Lambert; märkänä kiilto nostetaan.
      o.material = new THREE.MeshPhongMaterial({ map, specular: 0x000000, shininess: 38 });
      mats.push(o.material);
      if (o.isSkinnedMesh) smoothShoulderWeights(o);
    });
    // Animaation ensimmäinen ruutu on riggauksen T-asento (ei kävelyä): leikataan pois, muuten hahmo välähtää T-asennossa
    const full = g.animations[0];
    const fps = 30, frames = Math.round(full.duration * fps);
    const clip = THREE.AnimationUtils.subclip(full, 'kavely', 2, frames, fps);
    playerRP = { scene: g.scene, clip: makeLoop(inPlace(clip)), mats };
  } catch (e) { console.warn('Fotoskannattu hahmo ei latautunut', e); }
  for (const [name, [bytes, kind]] of Object.entries(GLBS)) {
    const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const gltf = await loader.parseAsync(buf, '');
    // Osat ryhminä järjestyksessä: 0 runko, 1 lehvästö, 2 lisä (esim. naava). Puuttuvat ohitetaan.
    const parts = { trunk: null, foliage: null, extra: null };
    gltf.scene.traverse((o) => { if (o.isMesh) for (const k in parts) if (o.name.startsWith(k)) parts[k] = o; });
    const geos = [];
    for (const k of ['trunk', 'foliage', 'extra']) {
      if (!parts[k]) continue;
      const soft = kind !== 'solid' && k !== 'trunk';   // korteille pehmeät normaalit; kiinteille omat
      const g = prepGlbPart(parts[k], kind, soft, geos.length + 1);
      geos.push(FLIP[name]?.includes(k) ? flipTris(g) : g);
    }
    treeModels[name] = mergeGeometries(geos, true);
  }
  return treeModels;
}

function prep(geo, color, o = {}) {
  const {
    jitter = 0, vary = 0.06, seed = 1, tx = 0, ty = 0, tz = 0, sx = 1, sy = 1, sz = 1, ry = 0, rz = 0,
    smooth = false, sphere = null, uvScale = null, planar = 0, jitterY = 0.6, boxuv = 0, round = false,
  } = o;
  let g = geo;
  g.scale(sx, sy, sz);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(tx, ty, tz);
  let p = g.attributes.position;
  if (jitter) {
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = (Math.round(x * 100) * 7 + Math.round(y * 100) * 13 + Math.round(z * 100) * 31) | 0;
      p.setXYZ(i, x + (hash2(k, 1, seed) - 0.5) * jitter, y + (hash2(k, 2, seed) - 0.5) * jitter * jitterY, z + (hash2(k, 3, seed) - 0.5) * jitter);
    }
  }
  if (round) {   // pyöristetyt kivet: yhteiset kärjet yhdistetään -> sileät normaalit, tahkot jäävät hennoiksi
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    g = mergeVertices(g, 1e-4); g.computeVertexNormals(); g = g.toNonIndexed();
  } else if (smooth && g.index) { g.computeVertexNormals(); g = g.toNonIndexed(); }
  else { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); }
  p = g.attributes.position;
  const nrm = g.attributes.normal;
  if (sphere) {
    const [cx, cy, cz, up = 0.4] = sphere;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i) - cx, p.getY(i) - cy, p.getZ(i) - cz).normalize();
      v.y += up;
      v.normalize();
      nrm.setXYZ(i, v.x, v.y, v.z);
    }
  }
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  const uv = g.attributes.uv;
  if (uvScale) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uvScale[0], uv.getY(i) * uvScale[1]);
  if (planar) for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) * 0.7 + p.getZ(i) * 0.7) * planar, p.getY(i) * planar);
  // laatikkoprojektio tahkoittain: jokainen kolmio saa tekstuurin suoraan omalta pääakseliltaan -> ei venyneitä viiruja
  if (boxuv) {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), cc = new THREE.Vector3();
    for (let f = 0; f < p.count / 3; f++) {
      a.fromBufferAttribute(p, f * 3); b.fromBufferAttribute(p, f * 3 + 1); cc.fromBufferAttribute(p, f * 3 + 2);
      const n = b.clone().sub(a).cross(cc.clone().sub(a));
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      for (let k = 0; k < 3; k++) {
        const i = f * 3 + k, x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (ay >= ax && ay >= az) uv.setXY(i, x * boxuv + 0.37, z * boxuv + 0.11);
        else if (ax >= az) uv.setXY(i, z * boxuv + 0.71, y * boxuv);
        else uv.setXY(i, x * boxuv, y * boxuv + 0.53);
      }
    }
  }
  const c = new THREE.Color(color);
  const cols = new Float32Array(p.count * 3);
  for (let f = 0; f < p.count / 3; f++) {
    const v = 1 + (hash2(f, seed, 99) - 0.5) * vary * 2;
    for (let k = 0; k < 3; k++) {
      const i = (f * 3 + k) * 3;
      cols[i] = c.r * v; cols[i + 1] = c.g * v; cols[i + 2] = c.b * v;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

const two = (a, b) => mergeGeometries([mergeGeometries(a), mergeGeometries(b)], true);

// Kuusi (~12 m): oksakerroksia kartioina, alareunassa roikkuvat neulaset
// Kuolleet oksantyngät rungossa (aarnimetsän vanhat puut)
function stubs(list, n, y0, y1, len, seed) {
  for (let i = 0; i < n; i++) {
    const a = hash2(i, seed, 5) * Math.PI * 2, y = y0 + (y1 - y0) * hash2(i, seed, 6), l = len * (0.5 + hash2(i, seed, 7));
    list.push(prep(new THREE.CylinderGeometry(0.015, 0.05, l, 4), 0xd0c8c0, {
      rz: Math.PI / 2 - 0.35, ry: a, tx: Math.cos(a) * l * 0.45, ty: y - 0.15, tz: -Math.sin(a) * l * 0.45, seed: seed + i, uvScale: [1, 0.3],
    }));
  }
}

// Kuusi: h = korkeus, w = alimman oksakerroksen säde, bare = paljaan rungon pituus
export function makeSpruce({ h = 12, w = 2.5, tiers: N = 14, bare = 1.6, dead = 0 } = {}) {
  const k = h / 12;
  const trunk = [prep(new THREE.CylinderGeometry(0.14 * k, 0.36 * k * 1.1, h, 8, 6), 0xffffff, { ty: h / 2, smooth: true, uvScale: [2, h / 2.4], jitter: 0.05 * k, seed: 1 })];
  if (dead) stubs(trunk, dead, 1.2, bare + 1, 1.6, 300);
  const tiers = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const r = w * Math.pow(1 - t, 0.9) + 0.3, th = r * 1.15 + 0.6, y = bare + t * (h - bare - 1.6) - th * 0.35;
    tiers.push(prep(new THREE.ConeGeometry(r, th, 11, 2, true), 0xffffff, {
      ty: y + th / 2, ry: i * 1.7, jitter: 0.45 + 0.1 * k, jitterY: 1.2, seed: 10 + i, vary: 0.08,
      sphere: [0, y + th * 0.2, 0, 0.55], uvScale: [3, 1],
    }));
  }
  return two(trunk, tiers);
}

// Koivu (~9 m): valkoinen runko, pyöreä ilmava latvus
export function makeBirch() {
  const trunk = [prep(new THREE.CylinderGeometry(0.11, 0.22, 8, 7, 4), 0xffffff, { ty: 4, smooth: true, uvScale: [1, 4], jitter: 0.06, seed: 2 })];
  const crown = [];
  const blobs = [[0, 7.6, 0, 1.6], [0.9, 6.6, 0.4, 1.4], [-0.8, 6.9, -0.5, 1.4], [0.2, 5.6, -0.9, 1.2], [-0.5, 5.4, 0.8, 1.2], [0.6, 8.3, -0.3, 1.0], [-0.2, 4.6, 0.1, 1.0]];
  blobs.forEach(([x, y, z, r], i) => crown.push(prep(new THREE.IcosahedronGeometry(r, 1), 0xffffff, {
    tx: x, ty: y, tz: z, jitter: 0.5, seed: 20 + i, vary: 0.1, sphere: [0, 6.4, 0, 0.3], uvScale: [2, 2],
  })));
  return two(trunk, crown);
}

// Mänty (~11 m): pitkä oranssinruskea runko, latvus ylhäällä
// Honka (~27 m): pitkä paljas runko, kuivia oksantynkiä, rosoinen latvus aivan ylhäällä
export function makeHonka(h = 27) {
  const trunk = [prep(new THREE.CylinderGeometry(0.22, 0.55, h, 8, 8), 0xffffff, { ty: h / 2, smooth: true, uvScale: [2, h / 2], jitter: 0.12, seed: 5 })];
  stubs(trunk, 14, 4, h * 0.75, 1.4, 400);
  const crown = [];
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4, rad = 0.5 + (i % 4) * 0.8 + hash2(i, 9, 1) * 0.6;
    const y = h * 0.78 + hash2(i, 9, 2) * h * 0.2, r = 1.1 + hash2(i, 9, 3) * 0.9;
    crown.push(prep(new THREE.IcosahedronGeometry(r, 1), 0xd8f0c8, {
      tx: Math.cos(a) * rad, ty: y, tz: Math.sin(a) * rad, sy: 0.5, jitter: 0.5, seed: 500 + i, vary: 0.1,
      sphere: [0, h * 0.88, 0, 0.6], uvScale: [3, 2],
    }));
    // oksa latvusmöhkäleeseen
    trunk.push(prep(new THREE.CylinderGeometry(0.04, 0.09, rad + 0.3, 4), 0xffffff, {
      rz: Math.PI / 2 - 0.25, ry: -a, tx: Math.cos(a) * rad * 0.5, ty: y - 0.25, tz: Math.sin(a) * rad * 0.5, seed: 600 + i, uvScale: [1, 0.5],
    }));
  }
  return two(trunk, crown);
}

export function makeLog() {
  return prep(new THREE.CylinderGeometry(0.3, 0.4, 7, 8, 4), 0xffffff, { rz: Math.PI / 2, ty: 0.3, jitter: 0.1, uvScale: [2, 5], smooth: true, seed: 700 });
}

export function makePine() {
  const trunk = [prep(new THREE.CylinderGeometry(0.15, 0.32, 10.5, 7, 4), 0xffffff, { ty: 5.25, smooth: true, uvScale: [2, 5], jitter: 0.1, seed: 3 })];
  const crown = [];
  [[0, 10.4, 0, 1.6], [1.3, 9.4, 0.4, 1.3], [-1.2, 9.7, -0.5, 1.3], [0.3, 8.6, 1.2, 1.1], [-0.4, 8.4, -1.2, 1.0]].forEach(([x, y, z, r], i) =>
    crown.push(prep(new THREE.IcosahedronGeometry(r, 1), 0xd8f0c8, {
      tx: x, ty: y, tz: z, sy: 0.55, jitter: 0.45, seed: 30 + i, vary: 0.1, sphere: [0, 9.4, 0, 0.6], uvScale: [3, 2],
    })));
  return two(trunk, crown);
}

// Lumme (ulpukka): kelluva pyöreä lehti, jossa lovi; muutama lehti ryhmässä, välillä valkoinen kukka
export function makeLilyPads() {
  const parts = [];
  for (const [x, z, r, rot] of [[0, 0, 0.32, 0.4], [0.62, 0.2, 0.24, 2.2], [-0.45, 0.48, 0.27, 4.0], [0.15, -0.6, 0.2, 5.3]]) {
    const g = new THREE.CircleGeometry(r, 12, rot, Math.PI * 2 - 0.45).rotateX(-Math.PI / 2).translate(x, 0, z);
    parts.push(prep(g, 0x4e7a2c, { seed: 90 + parts.length, vary: 0.12 }));
  }
  parts.push(prep(new THREE.IcosahedronGeometry(0.09, 0), 0xf4f0e4, { tx: 0.05, ty: 0.05, tz: 0.04, sy: 0.6, seed: 95 }));
  return mergeGeometries(parts);
}

export function makeRock() {
  return prep(new THREE.IcosahedronGeometry(1, 2), 0xb0aea8, { sy: 0.7, ty: 0.3, jitter: 0.15, seed: 4, vary: 0.03, boxuv: 0.42, round: true });
}

// Rantakivikko: 10–16 veden pyöristämää pientä kiveä noin 1,4 m alueella. Isommat keskellä, pienet reunoilla
// ja väleissä; sävyt vaihtelevat (harmaa, punertava graniitti, tumma, vaalea kvartsi). Kivet ovat litteitä
// ja upotettu osin maahan, joten niiden yli kävellään (isot rantakivet ovat erikseen kiinteitä).
export function makeShoreStones(seed = 0) {
  const cols = [0xd8d4cc, 0xe4e0d8, 0xc4c0b8, 0xe0d0c6, 0xd2c2b8, 0xa8a49e, 0xf2f0ea, 0xbcc0b4];   // lineaarinen kerroin tekstuurille
  const parts = [], placed = [];
  // tiivis kivikko: kivet ladotaan vierekkäin (hylkäysotanta), isot keskelle, pienet väleihin ja reunoille
  for (let i = 0, tries = 0; placed.length < 26 && tries < 400; tries++, i++) {
    const a = hash2(i, seed, 502) * Math.PI * 2, d = Math.sqrt(hash2(i, seed, 503)) * 1.15;
    const r = (0.07 + hash2(i, seed, 504) ** 1.5 * 0.26) * (1.1 - d * 0.35);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (placed.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < (pr + r) * 0.82)) continue;
    placed.push([x, z, r]);
    const flat = 0.5 + hash2(i, seed, 505) * 0.3;
    const col = cols[Math.floor(hash2(i, seed, 506) * cols.length)];
    parts.push(prep(new THREE.IcosahedronGeometry(r, r > 0.12 ? 1 : 0), col, {
      tx: x, tz: z, ty: r * flat * 0.55, sy: flat, sx: 1 + hash2(i, seed, 507) * 0.35,
      ry: hash2(i, seed, 508) * 3, jitter: r * 0.3, seed: 510 + i, vary: 0.05, boxuv: 2.2,
    }));
  }
  return mergeGeometries(parts);
}

// Poimittava pikkukivi: yksi veden ja jään pyöristämä litteähkö kivi (noin 0,2 m), osin maahan painunut
export function makePebble() {
  return prep(new THREE.IcosahedronGeometry(0.1, 1), 0xd0ccc4, { ty: 0.035, sy: 0.6, sx: 1.3, jitter: 0.022, seed: 531, vary: 0.04, boxuv: 2.2 });
}

// Varvikko: lehvästö (ryhmä 0) + marjat (ryhmä 1)
export function makeBush(berryColor) {
  const leaves = [[0, 0.35, 0, 0.55], [0.45, 0.3, 0.2, 0.42], [-0.4, 0.28, -0.25, 0.45]].map(([x, y, z, r], i) =>
    prep(new THREE.IcosahedronGeometry(r, 1), 0x7a9a6a, { tx: x, ty: y, tz: z, sy: 0.7, jitter: 0.2, seed: 40 + i, sphere: [0, 0, 0, 0.5] }));
  const berries = [[0.4, 0.5, 0.3], [-0.35, 0.55, 0.25], [0.1, 0.62, -0.35], [-0.2, 0.42, -0.45], [0.55, 0.35, -0.1], [0.0, 0.66, 0.2], [-0.55, 0.4, 0.05]].map(([x, y, z], i) =>
    prep(new THREE.OctahedronGeometry(0.075, 0), berryColor, { tx: x, ty: y, tz: z, seed: 50 + i, vary: 0.1 }));
  return two(leaves, berries);
}

export function makeSeitaStones() {
  return mergeGeometries([
    prep(new THREE.IcosahedronGeometry(1.4, 1), 0x9c9a94, { ty: 1.0, sy: 0.8, jitter: 0.5, seed: 70, planar: 0.4 }),
    prep(new THREE.IcosahedronGeometry(1.0, 1), 0xa8a69e, { ty: 2.5, sy: 0.9, tx: 0.15, jitter: 0.35, seed: 71, planar: 0.4 }),
    prep(new THREE.IcosahedronGeometry(0.6, 1), 0xb4b0a6, { ty: 3.5, tx: -0.1, jitter: 0.25, seed: 72, planar: 0.4 }),
  ]);
}

export function makeFireStones() {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    parts.push(prep(new THREE.IcosahedronGeometry(0.22, 0), 0x9a9890, { tx: Math.cos(a) * 0.7, tz: Math.sin(a) * 0.7, ty: 0.1, jitter: 0.08, seed: 80 + i, planar: 1.5 }));
  }
  for (let i = 0; i < 3; i++) {
    parts.push(prep(new THREE.CylinderGeometry(0.08, 0.09, 1.1, 6), 0x6a4a32, { rz: Math.PI / 2, ry: i / 3 * Math.PI, ty: 0.15 + i * 0.07, seed: 90 + i, planar: 2 }));
  }
  return mergeGeometries(parts);
}
