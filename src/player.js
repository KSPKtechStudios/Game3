// Pelaajahahmo: palikkamalli, animaatiot ja liikkumisen fysiikka.
import * as THREE from 'three';
import { WATER_LEVEL, WORLD_RADIUS, smooth } from './terrain.js';
import { PLAYER_TEX } from './textures.js';
import { playerModel, playerRP } from './models.js';
import { wetU, wetify } from './wet.js';
import { hpRegen, stRegenMul } from './food.js';
import { swimBody, swimLimbs, swimSurge, swimDepth, wipeFace } from './swim.js';
import { fightBody, fightArms, fists, bones, punchDrive, twistSplit, PUNCH_T, PUNCH_HIT, PUNCH_RATE } from './fight.js';
import { makeAxe, attachTool, restoreTools, swingBody, swingArms, swingDrive, swingDip, swingPhase, SWING_T, SWING_HIT } from './axe.js';
// Kirves on raskas työkalu: heilautus 1,5 s / 1,2 = 1,25 s, ja yksi isku vie 8 kestävyyttä (nyrkki 3).
const SWING_RATE = 1.2, SWING_ST = 18, PUNCH_ST = 7;   // kestävyyden hinta: kirveen huitaisu raskas, nyrkkilyönti kohtalainen

// Pikavalikon esineet, joilla lyödään heilauttamalla (muuten nyrkit); vasara ja jousi ovat omia toimintojaan
import { makeClub } from './club.js';
const HELD_MODELS = { kivikirves: makeAxe, nuija: makeClub };
const SWING_ITEMS = ['kivikirves', 'nuija', 'keihas', 'soihtu'];
import { Ragdoll } from './ragdoll.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { tunicTexture, pantsTexture, furTexture, leatherTexture, skinTexture, hairTexture, barkTexture } from './textures.js';

const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// Pelaaja: pyöreähköt muodot (kapselit, pallot) ja pikseliset vaatetekstuurit
function buildModel() {
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  const mats = {
    tunic: lam({ map: tunicTexture() }), pants: lam({ map: pantsTexture() }), fur: lam({ map: furTexture() }),
    skin: lam({ map: skinTexture() }), hair: lam({ map: hairTexture() }), leather: lam({ map: leatherTexture() }),
    wood: lam({ map: barkTexture([120, 86, 56], 44) }), iron: lam({ color: 0xa8aeb6 }), eye: lam({ color: 0x1a2430 }),
  };
  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.y = 0.9;
  root.add(inner);
  const M = (geo, m, x, y, z, parent = inner) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 10);
  M(cap(0.2, 0.4), mats.tunic, 0, 0.3, 0).scale.set(1.25, 1, 0.78);
  M(new THREE.CylinderGeometry(0.25, 0.3, 0.28, 12), mats.tunic, 0, -0.02, 0);
  M(new THREE.CylinderGeometry(0.255, 0.26, 0.07, 12), mats.leather, 0, 0.1, 0);
  M(new THREE.SphereGeometry(0.3, 12, 8), mats.fur, 0, 0.56, -0.03).scale.set(1.25, 0.45, 0.85);
  // Pää
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0.01);
  inner.add(head);
  M(new THREE.SphereGeometry(0.16, 14, 10), mats.skin, 0, 0, 0, head).scale.set(1, 1.08, 1);
  M(new THREE.SphereGeometry(0.172, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.hair, 0, 0.012, -0.012, head).rotation.x = -0.25;
  M(new THREE.CapsuleGeometry(0.06, 0.14, 2, 6), mats.hair, 0, -0.1, -0.13, head); // niskatukka
  M(new THREE.ConeGeometry(0.11, 0.24, 8), mats.hair, 0, -0.15, 0.08, head).rotation.x = Math.PI + 0.35; // parta
  M(new THREE.BoxGeometry(0.04, 0.05, 0.05), mats.skin, 0, -0.01, 0.16, head);
  M(new THREE.BoxGeometry(0.03, 0.025, 0.02), mats.eye, -0.055, 0.03, 0.145, head);
  M(new THREE.BoxGeometry(0.03, 0.025, 0.02), mats.eye, 0.055, 0.03, 0.145, head);
  const pivot = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); inner.add(g); return g; };
  const armL = pivot(-0.32, 0.52, 0), armR = pivot(0.32, 0.52, 0);
  for (const a of [armL, armR]) {
    M(cap(0.075, 0.22), mats.tunic, 0, -0.15, 0, a);
    M(cap(0.068, 0.2), mats.leather, 0, -0.4, 0, a);
    M(new THREE.SphereGeometry(0.07, 8, 6), mats.skin, 0, -0.58, 0, a);
  }
  // (Kirves poistettu: työkalut tehdään uudelleen omana järjestelmänään)
  const legL = pivot(-0.12, -0.08, 0), legR = pivot(0.12, -0.08, 0);
  for (const l of [legL, legR]) {
    M(cap(0.095, 0.44), mats.pants, 0, -0.33, 0, l);
    M(cap(0.1, 0.1), mats.leather, 0, -0.7, 0.04, l).rotation.x = Math.PI / 2;
  }
  return { root, inner, armL, armR, legL, legR };
}

// Blender-hahmo: kloonataan nivelhierarkia ja vaihdetaan materiaalit pikselitekstuureiksi
function buildBlenderModel() {
  const mats = {};
  for (const k in PLAYER_TEX) mats[k] = new THREE.MeshLambertMaterial({ map: PLAYER_TEX[k]() });
  const model = playerModel.clone(true);
  model.traverse((o) => {
    if (!o.isMesh) return;
    const pick = (m) => mats[m.name] || mats.skin;
    o.material = Array.isArray(o.material) ? o.material.map(pick) : pick(o.material);
    o.castShadow = true;
  });
  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.y = 0.9;               // uinnin kallistus ja keinunta lantion ympäri
  model.position.y = -0.9;
  inner.add(model);
  root.add(inner);
  const n = (name) => model.getObjectByName(name);
  return {
    root, inner, head: n('head'),
    armL: n('armL_upper'), armR: n('armR_upper'), foreL: n('armL_lower'), foreR: n('armR_lower'),
    legL: n('legL_upper'), legR: n('legR_upper'), shinL: n('legL_lower'), shinR: n('legR_lower'),
  };
}

// Fotoskannattu hahmo: luurankoanimaatio (kävely) + proseduraalinen kirveen isku luiden päälle
function buildRPModel() {
  const model = SkeletonUtils.clone(playerRP.scene);
  model.scale.setScalar(1.07);   // pidempi, noin 1,98 m
  model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const bone = (suffix) => { let f = null; model.traverse((o) => { if (o.isBone && o.name.endsWith(suffix)) f = o; }); return f; };
  // Jalkojen luut: lepoasennossa (riggauksen perusasento) jalat ovat suorina lantion levyisessä haara-asennossa
  const legNames = ['_upperleg_l', '_lowerleg_l', '_foot_l', '_ball_l', '_upperleg_r', '_lowerleg_r', '_foot_r', '_ball_r',
    '_upperleg_twist_l', '_lowerleg_twist_l', '_upperleg_twist_r', '_lowerleg_twist_r'];
  const legs = legNames.map(bone).filter(Boolean);
  const legBind = legs.map((b) => b.quaternion.clone());
  const mixer = new THREE.AnimationMixer(model);
  const action = mixer.clipAction(playerRP.clip);
  action.play();
  const dur = playerRP.clip.duration;
  // Jalkojen ja käsien keskiasento kävelysyklin yli: askelta ja käsien heilahdusta suurennetaan liioittelemalla
  // poikkeamaa tästä (raskas, pitkä askel; juoksussa vielä enemmän). Lantion keskikorkeus keinunnan vahvistamiseen.
  const legKind = legNames.filter((n) => bone(n)).map((n) => /twist/.test(n) ? 'twist' : /upperleg/.test(n) ? 'thigh' : /lowerleg/.test(n) ? 'shin' : 'foot');
  const arms = ['_upperarm_l', '_upperarm_r', '_lowerarm_l', '_lowerarm_r'].map(bone);
  const hip = bone('_hip');
  const avg = [...legs, ...arms].map(() => new THREE.Quaternion(0, 0, 0, 0));
  const hipMean = new THREE.Vector3();
  for (let i = 0; i < 48; i++) {
    mixer.setTime(i / 48 * dur);
    [...legs, ...arms].forEach((b, k) => { const q = b.quaternion, m = avg[k], sgn = (m.x * q.x + m.y * q.y + m.z * q.z + m.w * q.w) < 0 && i > 0 ? -1 : 1;
      m.set(m.x + q.x * sgn, m.y + q.y * sgn, m.z + q.z * sgn, m.w + q.w * sgn); });
    if (hip) hipMean.add(hip.position);
  }
  avg.forEach((m) => m.normalize());
  hipMean.multiplyScalar(1 / 48);
  const legMean = avg.slice(0, legs.length), armMean = avg.slice(legs.length);
  // Lepoasento: kävelyn kohta, jossa jalat ovat lähimpänä toisiaan
  const fl = bone('_foot_l'), fr = bone('_foot_r'), a = new THREE.Vector3(), b = new THREE.Vector3();
  let idleT = 0, best = Infinity;
  for (let i = 0; i < 46; i++) {
    const t = i / 46 * dur; mixer.setTime(t); model.updateMatrixWorld(true);
    const dd = fl && fr ? fl.getWorldPosition(a).distanceTo(fr.getWorldPosition(b)) : 0;
    if (dd < best) { best = dd; idleT = t; }
  }
  mixer.setTime(idleT); model.updateMatrixWorld(true);
  // Lepoasento kaikille luille (kävelyn lepokohta, jalat suorina): pysähtyessä koko asento liukuu tähän pehmeästi
  const all = [];
  let legDims = { L1: 0.47, L2: 0.47, H0: 1.0, ank: 0.08 };
  model.traverse((o) => { if (o.isBone) all.push(o); });
  const idleQ = all.map((bb) => bb.quaternion.clone());
  legs.forEach((bb, k) => { idleQ[all.indexOf(bb)] = legBind[k].clone(); });
  // Seisoma-asento leveämmäksi: reidet hieman ulos (paksut reidet koskettivat toisiaan), jalkaterät oikaistaan
  {
    const save = all.map((bb) => bb.quaternion.clone());
    all.forEach((bb, i) => bb.quaternion.copy(idleQ[i]));
    model.updateMatrixWorld(true);
    // jalan mitat käänteiskinematiikkaa varten (seisoma-asennossa jalat suorina, malli maan tasolla)
    {
      const ul = bone('_upperleg_l'), ll = bone('_lowerleg_l'), ft = bone('_foot_l');
      if (ul && ll && ft) {
        const pu = ul.getWorldPosition(new THREE.Vector3()), pl = ll.getWorldPosition(new THREE.Vector3()), pf = ft.getWorldPosition(new THREE.Vector3());
        legDims = { L1: pu.distanceTo(pl), L2: pl.distanceTo(pf), H0: pu.y, ank: pf.y };
      }
    }
    for (const [th, ft, sg] of [['_upperleg_l', '_foot_l', 1], ['_upperleg_r', '_foot_r', -1]]) {
      const t = bone(th), f = bone(ft);
      if (t) rotateBoneAboutSide(t, model, 0.075 * sg, 0, 0, 1);
      if (f) rotateBoneAboutSide(f, model, -0.075 * sg, 0, 0, 1);
    }
    all.forEach((bb, i) => { idleQ[i] = bb.quaternion.clone(); bb.quaternion.copy(save[i]); });
  }
  const idleHip = hip ? hip.position.clone() : null;
  // Juoksun luut: [reisi, sääri, jalkaterä] molemmille puolille, olka- ja kyynärvarret, ylin selkänikama
  const runBones = ['_upperleg_l', '_lowerleg_l', '_foot_l', '_upperleg_r', '_lowerleg_r', '_foot_r',
    '_upperarm_l', '_lowerarm_l', '_upperarm_r', '_lowerarm_r', '_spine_03'].map(bone);
  const runBase = runBones.map((bb) => { const li = legs.indexOf(bb); return li >= 0 ? legBind[li].clone() : idleQ[all.indexOf(bb)].clone(); });
  // (Kirves poistettu kädestä: työkalut tehdään uudelleen omana järjestelmänään)
  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.y = 0.9;
  model.position.y = -0.9;
  inner.add(model);
  root.add(inner);
  return { root, inner, rp: { model, mixer, action, dur, idleT, upR: bone('_upperarm_r'), loR: bone('_lowerarm_r'), head: bone('_head'),
    upL: bone('_upperarm_l'), sp2: bone('_spine_02'), sp3: bone('_spine_03'), neck: bone('_neck'),
    shL: bone('_shoulder_l'), shR: bone('_shoulder_r'), eyeL: bone('_eye_l'), eyeR: bone('_eye_r'), lidL: bone('_eyelid_l'), lidR: bone('_eyelid_r'), loL: bone('_lowerarm_l'), footR: bone('_foot_r'), legs, legBind, legMean, legKind, arms, armMean,
    hip, hipMean, leg: legDims, idleW: 1, runW: 0, all, idleQ, idleHip, runBones, runBase, runPhase: 0, walkRate: 0, bounce: 0, look: { yaw: 0, pitch: 0, ty: 0, tp: 0, next: 0 } } };
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _ax = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _m4 = new THREE.Matrix4(), _m4b = new THREE.Matrix4(), _red = new THREE.Color(0x8a0a10);
// Kierretään luuta hahmon omaan sivuttaisakseliin nähden (riippumatta riggauksen luukohtaisista akseleista)
function rotateBoneAboutSide(boneObj, rootObj, angle, ax = 1, ay = 0, az = 0) {
  rootObj.getWorldQuaternion(_q);
  _ax.set(ax, ay, az).applyQuaternion(_q);
  boneObj.parent.getWorldQuaternion(_q2);
  const qWorld = new THREE.Quaternion().setFromAxisAngle(_ax, angle);
  const qLocal = _q2.clone().invert().multiply(qWorld).multiply(_q2);
  boneObj.quaternion.premultiply(qLocal);
}

// Juoksusykli (vaihe 0..1 = kaksi askelta, vasen jalka; oikea puolen syklin jäljessä). Kulmat radiaaneina hahmon
// sivuttaisakselin ympäri: negatiivinen = eteen. 0 = kantaisku, 0-0,35 tukivaihe, 0,35 ponnistus, sitten lentovaihe
// ja jalan heilautus eteen polvi korkealla. Jalkaterän kulma annetaan maahan nähden (kantapää alas iskussa, varvas ponnistuksessa).
const RUN_THIGH = [[0, -0.55], [0.15, -0.1], [0.35, 0.45], [0.5, 0.15], [0.65, -0.45], [0.85, -0.9]];
const RUN_KNEE = [[0, 0.25], [0.15, 0.62], [0.35, 0.4], [0.5, 1.45], [0.65, 1.9], [0.85, 0.95]];
// Nilkka sääreen nähden (+ = varpaat alas, 0 = jalkaterä kohtisuorassa sääreen). Ennen jalkaterän kulma annettiin
// maahan nähden, jolloin heilahduksessa (sääri vaakana takana) varpaat vääntyivät ~50° kohti säärtä (mahdoton nilkka).
// Kantaisku lähes neutraali, tukivaiheessa jalkaterä maassa (sääri kallistuu yli), ponnistuksessa varpaat ojentuvat,
// heilahduksessa rento ja ennen maahantuloa neutraali.
const RUN_ANKLE = [[0, 0.1], [0.15, -0.5], [0.28, -0.35], [0.4, 0.45], [0.5, 0.35], [0.65, 0.15], [0.8, 0], [0.92, -0.05]];
const clampA = (x, m) => (x < -m ? -m : x > m ? m : x);
let EYELID = 0.6;   // luomen sulkeutumiskulma (rad)
export const setEyelid = (v) => { EYELID = v; };
const sstep01 = (x) => { const k = x < 0 ? 0 : x > 1 ? 1 : x; return k * k * (3 - 2 * k); };
function keyAt(keys, t) {   // avainkohdat [aika, arvo], pehmeä siirtymä välillä
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return a + (b - a) * sstep01((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
function cyc(keys, p) {   // jaksollinen Catmull-Rom: sulava liike ilman pysähdyksiä avainkohdissa
  const n = keys.length;
  let i = n - 1;
  for (let k = 0; k < n; k++) if (keys[k][0] <= p) i = k;
  const j = (i + 1) % n, t0 = keys[i][0], t1 = j === 0 ? 1 : keys[j][0];
  const t = (p - t0 + (p < t0 ? 1 : 0)) / ((t1 - t0 + 1) % 1 || 1);
  const a = keys[(i - 1 + n) % n][1], b = keys[i][1], c = keys[j][1], d = keys[(j + 1) % n][1];
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
}

// Juoksuasento: jalat ja kädet rakennetaan lepoasennosta proseduraalisesti ja sekoitetaan kävelyyn painolla w
function applyRun(rp, root, w, ph) {
  const B = rp.runBones, walkQ = B.map((b) => b && b.quaternion.clone());
  const rot = (i, ang, ax = 1, ay = 0, az = 0) => { if (B[i]) rotateBoneAboutSide(B[i], root, ang, ax, ay, az); };
  const reset = (i) => { if (B[i]) B[i].quaternion.copy(rp.runBase[i]); };
  for (let side = 0; side < 2; side++) {
    const p = (ph + side * 0.5) % 1, o = side * 3;
    const th = cyc(RUN_THIGH, p), kn = cyc(RUN_KNEE, p), ft = cyc(RUN_ANKLE, p);
    reset(o); rot(o, th); reset(o + 1); rot(o + 1, kn); reset(o + 2); rot(o + 2, ft);
  }
  // Kädet: vastakkain jalkojen kanssa, kyynärpäät koukussa, lähellä kylkiä; eteen tullessa koukistuu lisää (vauhdin otto)
  for (let side = 0; side < 2; side++) {
    const sg = side === 0 ? 1 : -1, o = 6 + side * 2;
    const c = Math.cos(2 * Math.PI * (ph + side * 0.5 - 0.85));
    const arm = 0.85 * Math.sign(c) * Math.pow(Math.abs(c), 0.6);         // + = taakse; terävä, nopea heilahdus ääripäiden välillä
    const fwd = Math.pow(Math.max(0, -c), 1.3);   // kyynärpään lisäkoukistus pehmeästi (terävöitetystä heilahduksesta se nytkähti)
    reset(o); rot(o, (0.1 - 0.12 * fwd) * sg, 0, 0, 1); rot(o, arm - 0.1);   // lähellä kylkiä, eteen tullessa kohti keskilinjaa
    reset(o + 1); rot(o + 1, -1.35 - 0.4 * fwd);
  }
  if (B[10]) { B[10].quaternion.copy(walkQ[10]); rot(10, 0.13 * Math.cos(2 * Math.PI * (ph - 0.85)), 0, 1, 0); }   // hartiat kiertyvät lantiota vastaan
  B.forEach((b, i) => { if (b) { const r = b.quaternion.clone(); b.quaternion.copy(walkQ[i]).slerp(r, w); } });
  // Pystyliike: matalimmillaan tukivaiheen keskellä, korkeimmillaan lentovaiheessa (molemmat jalat ilmassa)
  rp.bounce = -0.02 + 0.04 * Math.cos(4 * Math.PI * (ph - 0.43));
}

// Vapaa asento juoksun luille (jalkaterän kulma maahan nähden = sääri (reisi + polvi) + nilkka; + = varpaat alas): P = { leg: [[reisi, polvi, jalkaterä maahan nähden] x2], arm: [[sivulle, eteen(-), kyynärpää] x2],
// spine }; sekoitetaan nykyiseen asentoon painolla w. Jalat ja kädet rakennetaan lepoasennosta.
const AB_AXIS = [0, 0, 1];
const GUARD_HOLD = 0.3;   // s: nyrkkeilyasento pysyy iskun jälkeen vain hetken ja häipyy sitten
const STANCE_AB = 0.12, STANCE_DIP = 0.06;
const FIGHT_AB = 0.1, FIGHT_DIP = 0.055;   // lyödessä (nyrkit ja kirves): jalat hieman haarassa ja polvet joustossa   // suojan haara-asento: reiden sivukulma (rad) ja polvijousto (m)
function applyPose(rp, root, w, P) {
  const B = rp.runBones, cur = B.map((b) => b && b.quaternion.clone());
  const rot = (i, ang, ax = 1, ay = 0, az = 0) => { if (B[i]) rotateBoneAboutSide(B[i], root, ang, ax, ay, az); };
  const reset = (i) => { if (B[i]) B[i].quaternion.copy(rp.runBase[i]); };
  for (let side = 0; side < 2; side++) {
    const [th, kn, fa, lab] = P.leg[side], o = side * 3;
    reset(o);
    if (lab) { const ax = P.abAxis || AB_AXIS; rot(o, lab * (side === 0 ? 1 : -1), ax[0], ax[1], ax[2]); }   // reisi sivulle (uinnin potku)
    rot(o, th); reset(o + 1); rot(o + 1, kn); reset(o + 2); rot(o + 2, fa - th - kn);
  }
  for (let side = 0; side < 2 && P.arm; side++) {
    const [ab, fw, el, elIn] = P.arm[side], sg = side === 0 ? 1 : -1, o = 6 + side * 2;
    const ax = P.abAxis || AB_AXIS;
    reset(o); rot(o, ab * sg, ax[0], ax[1], ax[2]); rot(o, fw); reset(o + 1); rot(o + 1, el);
    if (elIn) rot(o + 1, elIn * sg, ax[0], ax[1], ax[2]);   // kyynärvarsi kääntyy sisäänpäin rintakehän tasossa (uinnin sisävetö)
  }
  if (B[10]) { B[10].quaternion.copy(cur[10]); rot(10, P.spine || 0); }
  B.forEach((b, i) => { if (b) { const r = b.quaternion.clone(); b.quaternion.copy(cur[i]).slerp(r, w); } });
}
function mixPose(a, b, t) {
  const m = (x, y) => Array.isArray(x) ? x.map((v, i) => m(v, y[i])) : x + (y - x) * t;
  return { leg: m(a.leg, b.leg), arm: m(a.arm, b.arm), spine: m(a.spine, b.spine) };
}
// Hyppy: jalat yhdessä, toinen polvi nousee hieman enemmän (vuorotellen), kädet ylös eteen; laskeutuessa jalat
// ojentuvat alas kohti maata ja kädet levenevät tasapainoksi; alastulossa polvet joustavat ja selkä taipuu eteen.
const JUMP_RISE = { leg: [[-0.85, 1.55, 0.85], [-0.5, 1.05, 0.7]], arm: [[0.18, -1.35, -0.65], [0.18, -1.35, -0.65]], spine: 0.04 };
const JUMP_FALL = { leg: [[-0.38, 0.6, 0.32], [-0.25, 0.42, 0.27]], arm: [[0.42, -0.75, -0.5], [0.42, -0.75, -0.5]], spine: 0.1 };
// Ponnistus: kyykky ennen hyppyä (kädet heilahtavat taakse, selkä painuu eteen) ja irtoaminen (jalat ojentuvat
// suoriksi, nilkat ponnistavat, kädet nousevat voimalla ylös)
const JUMP_PREP = { leg: [[-0.95, 1.65, 0.05], [-0.95, 1.65, 0.05]], arm: [[0.2, 0.75, -0.35], [0.2, 0.75, -0.35]], spine: 0.42 };
const JUMP_TAKEOFF = { leg: [[0.12, 0.12, 0.84], [0.02, 0.2, 0.82]], arm: [[0.14, -1.7, -0.5], [0.14, -1.7, -0.5]], spine: -0.08 };
const JUMP_PREP_T = 0.22, JUMP_PUSH_T = 0.2, JUMP_DIP = 0.3;   // kyykky, ponnistus (lantio nousee kiihtyen), kyykyn syvyys
// Juoksuloikka: ei pysähdytä kyykkyyn, vaan ponnistetaan askeleesta. Etujalan polvi nousee, takajalka ojentuu taakse,
// kädet vastakkain kuin juostessa (loikka keskellä juoksua, ei tasajalkaa).
const RUN_JUMP_T = 0.12, RUN_JUMP_DIP = 0.1;
// Harppaus juoksusta (ensimmäinen jalka = etujalka, käsi vastakkain): asento [reisi, polvi, jalkaterä], [sivulle, eteen(-), kyynärpää]
// 1. ponnistus: takajalka ojentuu suoraksi taakse varpaat ojossa, etupolvi nousee korkealle, vastakkainen käsi lyö
//    eteen-ylös ja toinen heilahtaa kauas taakse, vartalo nojaa eteen
const LEAP = { leg: [[-1.45, 1.75, 0.4], [0.8, 0.05, 1.45]], arm: [[0.25, 1.05, -0.45], [0.2, -1.95, -0.75]], spine: 0.24 };
// 2. lento: iso haara-asento, etujalka avautuu eteen, takajalan kantapää nousee kohti pakaraa
const LEAP_SPLIT = { leg: [[-1.2, 0.55, -0.5], [0.6, 1.55, 2.45]], arm: [[0.45, 0.75, -0.55], [0.4, -1.55, -0.8]], spine: 0.17 };
// 3. kurotus: etujalka ojentuu kohti maata, takapolvi heilahtaa koukussa eteen alle, kädet kääntyvät
const LEAP_REACH = { leg: [[-0.8, 0.22, -0.63], [-0.1, 1.95, 2.1]], arm: [[0.4, 0.2, -0.8], [0.4, -0.7, -0.9]], spine: 0.12 };
// 4. alastulo = juoksusyklin vaihe 0 (etujalka maahan, takajalka koukussa tulossa eteen), josta juoksu jatkuu suoraan
// (kädet täsmälleen juoksusyklin vaiheen 0 asennossa: etujalan puoleinen käsi takana, toinen edessä)
const LEAP_LAND = { leg: [[-0.55, 0.25, -0.2], [0.15, 1.45, 1.95]], arm: [[0.1, 0.52, -1.35], [0.04, -0.72, -1.55]], spine: 0.1 };
// Hiipiminen (vaaniva kyykkykävely, vrt. "fox walk" ja animaatioiden hiiviskelysykli): lantio matalalla ja polvet
// syvästi koukussa koko ajan (eivät koskaan suoristu), vartalo taittuu vyötäröltä eteen mutta pää on pystyssä ja
// katse eteenpäin. Tukijalka pysyy paikallaan maassa (jalkaterän paikka lasketaan, kulmat käänteiskinematiikalla).
// Askeleessa jalka nousee nopeasti ja polvi korkealle, mutta laskeutuu hitaasti ja varovasti päkiä edellä.
// Kädet koukussa vyötärön korkeudella hieman edessä ja sivuilla (tasapaino), liikkuvat vain vähän.
const SNEAK_DIP = 0.27, SNEAK_STRIDE = 0.74, SNEAK_DUTY = 0.64, SNEAK_LIFT = 0.2;   // m, m, tukivaiheen osuus, m
const SNEAK_LEAN = 0.42;   // rad: koko vartalo kallistuu lantiosta eteen (jalkojen kulmat lasketaan maailmassa ja kompensoidaan)
const SNEAK_CYCLE = SNEAK_STRIDE / SNEAK_DUTY;                                       // m kuljettu / kierros
// jalkaterän paikka lantion suhteen -> [reisi, polvi] (sagittaalitasossa)
function legIK(L, z, y, hipH) {
  const dz = z, dy = hipH - (L.ank + y), D = Math.min(L.L1 + L.L2 - 1e-3, Math.hypot(dz, dy));
  const a = Math.atan2(dz, dy);
  const b = Math.acos(Math.max(-1, Math.min(1, (L.L1 * L.L1 + D * D - L.L2 * L.L2) / (2 * L.L1 * D))));
  const k = Math.acos(Math.max(-1, Math.min(1, (L.L1 * L.L1 + L.L2 * L.L2 - D * D) / (2 * L.L1 * L.L2))));
  return [-(a + b), Math.PI - k];
}
function sneakPose(ph, amp, L, dip, lean = SNEAK_LEAN) {
  const hipH = L.H0 - dip;
  const leg = [0, 1].map((sd) => {
    const p = (ph + sd * 0.5) % 1, S = SNEAK_STRIDE * amp;
    let z, y, fa;
    if (p < SNEAK_DUTY) {                                 // tukivaihe: jalka paikallaan maassa, lantio kulkee yli
      const u = p / SNEAK_DUTY;
      z = S * (0.5 - u); y = 0;
      fa = u < 0.12 ? 0.3 * (1 - u / 0.12) : u > 0.8 ? 0.45 * (u - 0.8) / 0.2 : 0;   // päkiältä kantapäälle, lopussa kanta nousee
    } else {                                              // heilahdus: nopea nosto, hidas varovainen lasku
      const u = (p - SNEAK_DUTY) / (1 - SNEAK_DUTY);
      const e = 1 - Math.pow(1 - u, 2.2);
      z = S * (e - 0.5);
      y = SNEAK_LIFT * amp * (u < 0.3 ? Math.sin(Math.PI / 2 * u / 0.3) : Math.pow(Math.cos(Math.PI / 2 * (u - 0.3) / 0.7), 1.6));
      fa = 0.45 - 0.15 * u;                               // varpaat alaspäin, päkiä koskettaa ensin
    }
    const [th, kn] = legIK(L, z + 0.04, y, hipH);
    return [th - lean, kn, fa - lean];   // kallistettu vartalo: kulmat lantion kannassa
  });
  const arm = [0, 1].map((sd) => {
    const c = Math.sin(2 * Math.PI * (ph + sd * 0.5));
    return [0.32, -0.42 + 0.1 * c * amp, -1.2];
  });
  return { leg, arm, spine: 0.14 };
}
// Polviseisonta (hiipiessä paikallaan): takajalan polvi maassa, reisi lähes pystyssä ja sääri taakse hieman nousten,
// varpaat koukussa maata vasten; etujalka edessä jalkaterä maassa (käänteiskinematiikalla). Vartalo lähes
// pystyssä, etupuolen kyynärvarsi lepää polven päällä, toinen käsi reidellä. Katse eteen.
const KNEEL_LEAN = 0.12;
function kneelDip(L) { return L.H0 - (L.L1 * Math.cos(0.08) + 0.075); }   // polven keskikohta ~7,5 cm maasta
function kneelPose(L, lean, side = 0) {
  const hipH = L.H0 - kneelDip(L);
  const [th, kn] = legIK(L, 0.44, 0, hipH);
  const P = {
    leg: [[th - lean, kn, -lean], [0.08 - lean, 1.8, 0.7 - lean]],
    arm: [[0.1, -0.8, -0.6], [0.14, -0.25, -0.55]], spine: 0.1,
  };
  if (side) { P.leg.reverse(); P.arm.reverse(); }   // vasen polvi maassa (peilikuva)
  return P;
}
// Uinti: src/swim.js (radat ja käänteiskinematiikka)
// Putoaminen: korkeammalta pudotessa kädet huitovat ja jalat polkevat (yritys tulla alas jaloilleen);
// todella korkealta raajat sekoilevat ja vartalo alkaa pyöriä
function fallPose(t, chaos) {
  const arm = [0, 1].map((sd) => {
    const s = sd * Math.PI;
    return chaos ? [1.15 + 0.5 * Math.sin(6.3 * t + sd * 1.7), -1.5 + 1.6 * Math.sin(11 * t + sd * 2.1), -0.4 - 0.5 * Math.max(0, Math.sin(7.7 * t + sd))]
      : [0.85 + 0.25 * Math.sin(6.5 * t + s), -1.25 + 1.05 * Math.sin(9 * t + s), -0.45];
  });
  const leg = [0, 1].map((sd) => {
    const s = sd * Math.PI;
    const L = chaos ? [-0.6 + 0.9 * Math.sin(8.7 * t + sd * 2.6), 0.8 + 0.7 * Math.sin(5.1 * t + sd)]
      : [-0.45 + 0.45 * Math.sin(7 * t + s), 0.65 + 0.4 * Math.sin(7 * t + s + 1)];
    return [L[0], L[1], L[0] + L[1] + 0.2 + 0.25 * Math.sin(6 * t + sd)];   // nilkka rento sääreen nähden
  });
  return { leg, arm, spine: chaos ? 0.15 * Math.sin(4.3 * t) : 0.08 };
}
const LIE = { leg: [[-0.25, 0.35, 0.3], [-0.08, 0.15, 0.3]], arm: [[1.2, -0.25, -0.35], [0.95, -0.45, -0.5]], spine: 0 };
const FALL_FLAIL = 2.8, FALL_TUMBLE = 13;   // m: tästä korkeudesta huitominen, tästä sekoilu ja pyöriminen + maahan tömähdys
const KNOCK_LIE = 1.3, KNOCK_UP = 0.75;     // s maassa makaamista ja ylösnousua
const HEAD_OFF = 0.35;                       // tappavassa pudotuksessa pää irtoaa joka ~kolmannella kerralla
const RAG_AFTER = 0.7;                       // s huitomista ennen kuin pitkä pudotus muuttuu ragdolliksi
const LEAP_KEYS = [[0, LEAP], [0.3, LEAP_SPLIT], [0.72, LEAP_REACH], [1, LEAP_LAND]];
const LEAP_FLIGHT = 0.66;   // s, loikan lentoaika (4,6 m/s ylös, painovoima 12/20)
const ROCK_STEP = { up: 0.35, slope: 1.0, small: 0.5 };   // askel kiven loivalle osalle (m), suurin kävelykaltevuus, matala kivi   // s kyykyssä ennen irtoamista
const LAND = { leg: [[-0.75, 1.35, 0], [-0.75, 1.35, 0]], arm: [[0.3, -0.45, -0.6], [0.3, -0.45, -0.6]], spine: 0.32 };

export class Player {
  constructor(scene, world) {
    this.world = world;
    this.model = playerRP ? buildRPModel() : playerModel ? buildBlenderModel() : buildModel();
    this.rpTime = this.model.rp ? this.model.rp.idleT : 0;
    scene.add(this.model.root);
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.facing = 0;
    this.onGround = false;
    this.swimming = false;
    this.maxHp = 100; this.hp = 100;
    this.maxSt = 100; this.stamina = 100;
    this.stDelay = 0;
    this.lastHurt = 99;
    this.swingT = -1;
    this.hitDone = false;
    this.walkPhase = 0;
    this.jumpPrep = -1;
    this.time = 0;
    this.alive = true;
  }

  setSneak(v) {
    this.sneak = v;
    document.body.classList.toggle('sneaking', v);
  }

  // Ragdoll: kuollessa ja todella korkealta pudotessa (huitomisen jälkeen) hahmo muuttuu veltoksi nukeksi
  startRagdoll(omega) {
    const m = this.model;
    if (!m.rp || this.rag) return;
    m.root.updateMatrixWorld(true);
    const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(m.inner.getWorldQuaternion(new THREE.Quaternion()));
    this.rag = new Ragdoll(m.rp.model, { terrain: this.world.terrain, waterLevel: WATER_LEVEL, vel: this.vel.clone(), omega, forward: fw });
    if (this.sneak) this.setSneak(false);
    this.jumpPrep = -1; this.knockT = 0; this.getup = null;
  }

  ragdollTick(dt, game) {
    const R = this.rag, m = this.model;
    if (!R) return;
    R.step(dt);
    // isku maahan: sama pudotusvahinko kuin jaloilleen tullessa
    if (R.groundT > 0 && !R.hitDone) {
      R.hitDone = true;
      if (R.hitV < -17) {
        const was = this.hp;
        this.damage((-R.hitV - 17) * 5, game);   // nuken isku on kovempi kuin jaloilleen tullessa (tappava noin 27 m:stä)
        if (was > 0 && this.hp <= 0) this.splat(game);
      }
    }
    // irronneen pään paikka ja kaulasta suihkuava veri
    if (this.headObj && R.headOff) {
      const hb = this.headObj.bone, I = R.idx;
      this.headObj.root.updateMatrixWorld(true);
      _m4.compose(R.x[I.head], R.byName.head.T, _v3.setScalar(this.headObj.s));
      _m4.premultiply(_m4b.copy(this.headObj.root.matrixWorld).invert());
      _m4.decompose(hb.position, hb.quaternion, hb.scale);
      // muun vartalon kutistuspiste pään sisään (muuten kaulan sekapainotetut verteksit venyivät kauas)
      const top = this.headObj.top; top.parent.updateWorldMatrix(true, false);
      top.position.copy(top.parent.worldToLocal(_v3.copy(R.x[I.head])));   // vanhemman (armatuurin) koordinaatistossa
      const hx = R.x[I.head];
      if (!this.headObj.landed && hx.y < this.world.terrain.height(hx.x, hx.z) + 0.16) { this.headObj.landed = true; game.gore?.decal(hx.x, hx.z, 0.4); }   // pää mätkähtää maahan
      if (R.t - this.headObj.t0 < 3.5 && game.particles) {
        const nk = R.x[I.neck], dir = _v3.subVectors(nk, R.x[I.spine_03]).normalize().multiplyScalar(4.5);
        game.particles.emit(nk.x, nk.y, nk.z, 5, 0x9a0812, { speed: 0.8, up: 1, grav: -14, life: 0.7, spread: 0.05, glow: 0.85, vel: [dir.x, dir.y, dir.z] });
      }
    }
    const pv = R.pelvis, g = this.world.terrain.height(pv.x, pv.z);
    this.pos.set(pv.x, Math.max(g, pv.y - 0.95), pv.z); this.vel.set(0, 0, 0); this.visY = this.pos.y;
    m.root.position.copy(this.pos); m.root.updateMatrixWorld(true);
    R.apply();
    if (R.headOff && R.byName.head) { R.byName.head.bone.scale.setScalar(1e-3); }   // pää on irti: ruumiista jää vain kaulan tynkä
    // elossa: maassa makaamisen jälkeen ylös
    if (this.alive && R.groundT > 1.3 && (R.restT > 0.3 || R.groundT > 3.5)) this.endRagdoll(true);
  }

  // Tappava pudotus: raajat vääntyvät myttyyn, veri räjähtää, sisälmyksiä lentää ja välillä pää irtoaa
  splat(game) {
    const R = this.rag, m = this.model;
    this.splatted = true;
    R.break();
    game.gore?.splat(R.pelvis, game);
    game.sfx?.splat?.();
    // verinen ukko
    this.tinted = [];
    m.rp.model.traverse((o) => { if (o.isMesh && o.material) for (const mt of [].concat(o.material)) if (mt.color && !this.tinted.some((t) => t[0] === mt)) { this.tinted.push([mt, mt.color.clone()]); mt.color.lerp(_red, 0.5); } });
    if (Math.random() < HEAD_OFF) this.cutHead(game);
  }

  cutHead(game) {
    const R = this.rag, m = this.model;
    R.detachHead();
    // irtopää: kopio hahmosta, josta näkyy vain pää (muut luut kutistettu pisteeksi), pään luu suoraan kopion juureen
    const c = SkeletonUtils.clone(m.rp.model);
    let head = null, top = null;
    c.traverse((o) => { if (o.isBone && /_head$/.test(o.name)) head = o; if (o.isBone && !top) top = o; });
    if (!head || !top) return;
    const root = new THREE.Group(); root.add(c); game.scene.add(root);
    c.position.set(0, 0, 0); c.updateMatrixWorld(true);
    c.add(head);   // irti kaulasta
    top.scale.setScalar(1e-4);
    c.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; } });
    // luun todellinen maailmamittakaava (riggauksen armatuurilla on oma mittakaavansa)
    const ws = R.byName.head.bone.getWorldScale(new THREE.Vector3()).x;
    this.headObj = { root: c, bone: head, top, s: ws, t0: R.t };
    game.gore?.items.push({ obj: root, t: -20, kind: 'head', bone: head, s0: head.scale.x });
  }

  endRagdoll(getUp) {
    const R = this.rag, m = this.model, rp = m.rp;
    if (!R) return;
    this.rag = null; rp.spin = null; rp.lie0 = null; rp.fallW = 0; rp.airW = 0; rp.fallT = 0;
    this.fallMode = 0; this.jumped = false; this.vel.set(0, 0, 0);
    m.inner.rotation.set(0, 0, 0); m.inner.position.y = 0.9;
    if (this.tinted) { for (const [mt, col] of this.tinted) mt.color.copy(col); this.tinted = null; }
    this.headObj = null; this.splatted = false;
    if (!getUp) { R.restore(); this.getup = null; return; }
    // Ylösnousu: hahmo kääntyy niin, että nousu on lyhin kierto makuuasennosta pystyyn (selältä noustaan jalkojen
    // suuntaan, mahalta pään suuntaan); asento liukuu ragdollin asennosta kyykyn kautta seisomaan.
    const hipE = R.byName.hip, hipW = hipE.T.clone(), hipP = R.pelvis.clone();
    const I = R.idx, up = new THREE.Vector3().subVectors(R.x[I.neck], R.x[I.hip]).normalize();
    const fw = R.fwLocal[0].clone().applyQuaternion(hipE.D.clone().multiply(R.F0[0]));
    fw.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, 1, 0)));
    this.facing = Math.atan2(fw.x, fw.z);
    m.root.rotation.y = this.facing; m.root.position.copy(this.pos); m.root.updateMatrixWorld(true);
    const hip = hipE.bone;
    hip.parent.updateWorldMatrix(true, false);
    hip.quaternion.copy(hip.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hipW));
    hip.position.copy(hip.parent.worldToLocal(hipP));
    this.getup = { t: 0, dur: 1.15, q: R.drive.map((e) => [e.bone, e.bone.quaternion.clone()]), hp: hip.position.clone(), hip };
    this.knockT = this.knockDur = this.getup.dur; this.onGround = true;
  }

  startPunch(fx, fz, game) {
    if (this.stamina < PUNCH_ST * this.weak()) return;
    this.punch = { t: 0, side: Math.random() < 0.5 ? 0 : 1, hit: false };   // kumpi käsi iskee: 50/50
    this.stamina -= PUNCH_ST * this.weak(); this.stDelay = 1; this.fightT = PUNCH_T / PUNCH_RATE + GUARD_HOLD;
    this.swingDir = Math.atan2(fx, fz);
    if (this.sneak) this.setSneak(false);
    game.sfx.swish();
  }

  // tyhjällä vatsalla juoksu ja iskut vievät 25 % enemmän kestävyyttä
  weak() { return (this.hunger ?? 100) <= 0 ? 1.25 : 1; }

  // from = hyökkääjän paikka: suojassa edestä tuleva isku vaimenee neljännekseen ja vie kestävyyttä; hahmo säpsähtää
  damage(amount, game, from = null) {
    if (!this.alive || game.dev?.god) return;
    if (this.blocking && from) {
      const dx = from.x - this.pos.x, dz = from.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
      if ((dx * Math.sin(this.facing) + dz * Math.cos(this.facing)) / d > 0.1) {
        amount *= 0.25;
        this.stamina -= 14; this.stDelay = 1.2;
        if (this.model?.rp) this.model.rp.flinch = 1;
        if (this.stamina <= 0) { this.stamina = 0; this.blockBreak = 1.4; game.ui.toast('Suoja murtui!', 'bad'); }
      }
    }
    this.hp -= amount;
    this.lastHurt = 0;
    game.sfx.hurt();
    game.ui.hurt();
  }

  update(dt, input, camYaw, game) {
    const T = this.world.terrain;
    const pos = this.pos, vel = this.vel;
    this.time += dt;
    this.lastHurt += dt;
    if (this.rag) { this.ragdollTick(dt, game); return; }

    let ix = (input.down('KeyD') ? 1 : 0) - (input.down('KeyA') ? 1 : 0);
    let iz = (input.down('KeyW') ? 1 : 0) - (input.down('KeyS') ? 1 : 0);
    let analog = 1;
    if (!ix && !iz && input.moveMag > 0) { ix = input.moveX; iz = input.moveZ; analog = 0.3 + 0.7 * input.moveMag; }   // kosketustatti
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    let mx = fx * iz + rx * ix, mz = fz * iz + rz * ix;
    if (this.knockT > 0) { mx = 0; mz = 0; }
    const len = Math.hypot(mx, mz);
    this.moving = len > 0.05;
    if (len > 0) { mx /= len; mz /= len; }

    // pitkästä pudotuksesta maassa makaaminen: ei liikettä ennen kuin ukko on noussut ylös
    if (this.knockT > 0) { this.knockT -= dt; input.consume('Space'); input.consume('Attack'); }
    // Hiipiminen: Ctrl (tai C, kosketuksella HIIVI) kytkee päälle ja pois
    if (input.consume('ControlLeft') || input.consume('ControlRight') || (!game.dev?.fly && input.consume('KeyC')) || input.consume('Sneak')) this.setSneak(!this.sneak);

    const ground = T.height(pos.x, pos.z);
    const depth = WATER_LEVEL - ground;
    // Veteen hypätessä tai pudotessa hahmo ehtii ensin vajota hetken (ei ala heti uida): uinti alkaa vasta ~0,5 s päästä
    const inWater = depth > 1.3 && pos.y < WATER_LEVEL - 0.6;
    if (inWater && !this.swimming && !(this.dive > 0) && !this.divedIn && vel.y < -2) { this.dive = 0.5; this.divedIn = true; }
    if (!inWater) { this.divedIn = false; this.dive = 0; }
    if (this.dive > 0) this.dive -= dt;
    const wasSwim = this.swimming;
    this.swimming = inWater && !(this.dive > 0);
    // Märkyys: vedessä (uiden tai syvällä kahlaten) märkä 3 min; vedestä noustessa hahmo pudistaa päätään ja
    // pyyhkäisee kasvojaan
    // Kahlatessa jalat kastuvat vesirajaan asti (2 min); yli vyötärön (~0,95 m) koko hahmo on märkä kuten uidessa.
    const wd = WATER_LEVEL - pos.y;
    if (this.swimming || wd > 0.95) this.wetT = 180;
    else if (this.wetT > 0) this.wetT = Math.max(0, this.wetT - dt);
    if (wd > 0.04 && !this.swimming && !game.dev?.fly) { this.legWetT = 120; this.wetLine = Math.max(this.wetLine || 0, Math.min(1.1, wd + 0.05)); }
    else if (this.legWetT > 0 && (this.legWetT -= dt) <= 0) { this.legWetT = 0; this.wetLine = 0; }
    if (wasSwim && !this.swimming && !inWater) this.shakeDue = 0.6;
    if (this.shakeDue > 0 && (this.shakeDue -= dt) <= 0 && this.model?.rp) this.model.rp.act = { type: 'shake', t: 0, dur: 2.6, force: true };
    const ahti = game.blessed.has('ahti');

    let speed = 3.2;
    // Suojaus: hiiren oikea pohjassa (kosketuksella SUOJAA), ei vasara kädessä (silloin oikea avaa rakentamisen).
    // Kestävyyden loputtua suoja murtuu hetkeksi.
    const held = this.heldItem = game.ui.selectedItem();
    this.unarmed = !SWING_ITEMS.includes(held) && held !== 'jousi' && held !== 'vasara';
    if (this.blockBreak > 0) this.blockBreak -= dt;
    this.blocking = !!((input.rmb && (input.locked || input.noLock)) || input.down('Block')) && held !== 'vasara' && !this.swimming && this.alive
      && !(this.knockT > 0) && !(this.blockBreak > 0) && this.stamina > 0 && !game.invOpen && !game.buildOpen && !game.mapOpen
      && this.swingT < 0;   // heilautus viedään loppuun ennen suojaa
    const sprinting = input.down('ShiftLeft') && len > 0 && this.stamina > 0 && !this.swimming && !this.blocking;
    this.sprinting = sprinting;
    if (sprinting && !this.punch) this.fightT = 0;   // juostessa kädet laskeutuvat asennosta
    if (sprinting) { speed = 6.2; this.stamina -= 18 * this.weak() * dt; this.stDelay = 1; if (this.sneak) this.setSneak(false); }
    if (this.swimming && this.sneak) this.setSneak(false);
    if (this.sneak) speed = 1.0;                  // hiipiessä hiljaa ja hitaasti (noin 1,7 askelta/s)
    if (this.swimming) {
      // Rintauinnin vauhti sykkii vedon mukana: potkun jälkeen nopein liuku, joka hidastuu; käsien sisäveto antaa
      // toisen työnnön; jalkojen palautuksessa (polvet koukkuun) vauhti melkein pysähtyy. Ei tasaista liukumista.
      speed = (ahti ? 5 : 2.3) * swimSurge(this.model?.rp);
      if (!ahti && len > 0) { this.stamina -= 6 * this.weak() * dt; this.stDelay = 1; }
    }
    speed *= analog * (this.bogSlow ?? 1);   // suolla rimmessä kahlataan hitaasti
    if (this.swingT >= 0) speed *= 0.5;
    if (this.punch) speed *= 0.6;
    if (this.blocking) speed *= 0.4;   // suojassa hiivitään eteenpäin
    if (this.dive > 0) speed *= 0.3;
    const dev = game.dev;
    if (dev) speed *= dev.speed * (dev.fly ? 2 : 1);

    const accel = this.swimming ? 5 : this.onGround || dev?.fly ? 10 : 2.5;   // vedessä vauhti hiipuu pehmeästi (vastus)
    const k = Math.min(1, accel * dt);
    vel.x += (mx * speed - vel.x) * k;
    vel.z += (mz * speed - vel.z) * k;

    // Jyrkät rinteet: liuku alas, ei kiipeämistä
    if (this.onGround && !this.swimming && !this.onRock) {
      const n = T.normal(pos.x, pos.z);
      if (n.y < 0.64) {
        const hl = Math.hypot(n.x, n.z) || 1;
        const dx = n.x / hl, dz = n.z / hl;
        const along = vel.x * dx + vel.z * dz;
        if (along < 0) { vel.x -= dx * along; vel.z -= dz * along; }
        vel.x += dx * 14 * dt; vel.z += dz * 14 * dt;
      }
    }

    if (dev?.fly) {
      // Lentotila: ei painovoimaa, välilyönti ylös, Ctrl alas
      const v = (input.down('Space') ? 1 : 0) - (input.down('ControlLeft') || input.down('KeyC') ? 1 : 0);
      vel.y += (v * 9 * dev.speed - vel.y) * Math.min(1, dt * 8);
      this.swimming = false;
      input.consume('Space');
    } else if (this.swimming) {
      const targetY = WATER_LEVEL + (this.model?.rp ? swimDepth(this.model.rp) : -1.05);   // polkiessa hartiat pinnalla, uidessa selkä
      vel.y += ((targetY - pos.y) * 10 - vel.y * 4) * dt;
      input.consume('Space');
    } else {
      // nousussa loivempi painovoima: hyppy kohoaa ja kaartuu eikä lähde "kuin tykin suusta"; laskussa normaali
      vel.y -= (this.jumped ? (vel.y > 0 ? 12 : 20) : 25) * dt;
      if (this.dive > 0) vel.y *= Math.max(0, 1 - 7 * dt);   // vesi jarruttaa putoamista
      // Hyppy paikaltaan tai kävellen: kyykky, sitten ponnistus, jossa lantio nousee kiihtyen jalkojen vielä ollessa
      // maassa, ja vasta sitten irtoaminen. Juostessa loikka suoraan askeleesta. Noin 1 m korkea.
      if (input.consume('Space') && this.onGround && this.stamina > 8 && this.jumpPrep < 0 && !(this.jumpWait > 0)) {
        this.stamina -= 8; this.stDelay = 0.8; if (this.sneak) this.setSneak(false);
        const hsp = Math.hypot(vel.x, vel.z);
        this.runJump = hsp > 4.6;
        this.jumpWait = 0;
        if (this.runJump && this.model.rp) {
          // Juostessa ponnistetaan vasta, kun tukijalka on askeleen loppupuolella (vaihe ~0,32): muuten jalat joutuivat
          // heilahtamaan hetkessä väärästä vaiheesta ponnistusasentoon. Odotus on enintään ~0,2 s.
          const q = (this.model.rp.runPhase || 0) % 0.5;
          this.jumpWait = Math.min(0.2, Math.max(0, 0.32 - q) / Math.max(0.5, hsp / 3.8)) + 1e-4;
        } else this.jumpPrep = 0;
      }
      if (this.jumpWait > 0 && (this.jumpWait -= dt) <= 0) {
        this.jumpWait = 0; this.jumpPrep = 0;
        if (this.model.rp) this.jumpLead = (this.model.rp.runPhase || 0) % 1 < 0.5;   // tukivaiheessa oleva jalka ponnistaa, toinen nousee etujalaksi
      }
      if (this.jumpPrep >= 0) {
        const tot = this.runJump ? RUN_JUMP_T : JUMP_PREP_T + JUMP_PUSH_T;
        if (!this.onGround) this.jumpPrep = -1;                       // putosi reunalta kesken kyykyn
        else if ((this.jumpPrep += dt) >= tot) {
          vel.y = this.runJump ? 4.6 : 4.9; this.onGround = false; this.jumpPrep = -1;
          this.jumped = true; this.airT = 0; if (!this.runJump) this.jumpLead = !this.jumpLead;
          if (this.runJump) {
            vel.x *= 1.12; vel.z *= 1.12;   // harppaus kantaa juoksua pidemmälle
            // juoksusykli odottaa lennon ajan alastulon vaiheessa (etujalka maahan): vaihe vaihdetaan nyt, kun loikan asento
            // peittää sen kokonaan, eikä vasta maahan osuessa (silloin hyppäys näkyi häivytyksen alta nykäisynä)
            if (this.model.rp) this.model.rp.runPhase = this.jumpLead ? 0.5 : 0;
          }
        }
      }
    }

    // Nyrkit (ei heilautettavaa työkalua kädessä): nopea suora, käsi arvotaan joka iskulle. Kesken lyönnin painallus ei
    // jonota uutta. Suojassa ei lyödä. Hahmo kääntyy kameran suuntaan lyönnin alussa nopeasti.
    // Aloitettu lyönti viedään loppuun, vaikka esine vaihtuisi kesken (ei nykäystä); uidessa ja kaatuessa se katkeaa.
    // Hiiren vasen pohjassa: iskut toistuvat perätysten (ei kombo), kunnes kestävyys loppuu. Kun kestävyys loppuu,
    // nappi pitää päästää ylös ennen seuraavaa sarjaa, ettei hahmo huitaise aina heti kun kestävyyttä palautuu.
    const atkHeld = !!(input.lmb || (input.down && input.down('Attack')));
    if (!atkHeld) this.atkTired = false;
    const atkWant = (input.consume('Attack') || atkHeld) && !this.atkTired;
    if (this.unarmed && !this.swimming && this.swingT < 0 && !this.blocking && !this.punch && atkWant) {
      if (this.stamina >= PUNCH_ST * this.weak()) this.startPunch(fx, fz, game); else this.atkTired = true;
    }
    if (this.punch && (this.swimming || this.knockT > 0 || !this.alive)) this.punch = null;
    {
      if (this.punch) {
        const P = this.punch;
        P.t += dt * PUNCH_RATE;
        this.facing = wrapAngle(this.facing + wrapAngle(this.swingDir - this.facing) * Math.min(1, dt * 20));
        if (!P.hit && P.t >= PUNCH_HIT) { P.hit = true; game.resolveSwing(true); }
        if (P.t >= PUNCH_T) this.punch = null;
      }
    }
    if (this.fightT > 0) this.fightT -= dt;

    // Hyökkäys / kirveen isku
    if (!this.unarmed && this.swingT < 0 && !this.swimming && !this.blocking && !this.punch && SWING_ITEMS.includes(this.heldItem) && atkWant) {
      if (this.stamina < SWING_ST * this.weak()) this.atkTired = true;
      else {
        this.swingT = 0; this.hitDone = false; this.turnHold = 0; this.turnV = 0;
        this.swingMir = Math.random() < 0.5;   // vaihtelua: isku oikean tai vasemman olan yli
        this.stamina -= SWING_ST * this.weak(); this.stDelay = 1.3;
        this.swingDir = Math.atan2(fx, fz);   // käännytään lyöntisuuntaan nostovaiheen aikana (ei hetkessä)
        game.sfx.swish();
      }
    }
    if (this.swingT >= 0) {
      // Kääntyminen lyöntisuuntaan: nopea mutta näkyvä (enintään ~19 rad/s, loppua kohti pehmenevä), ehtii
      // perille ennen osumaa (0,2 s). Isossa käännöksessä vartalo ja pää johtavat liikettä (animaatiossa).
      // Isossa käännöksessä ensin pyörähdetään (pehmeästi kiihtyen ja hidastuen, noin 0,15-0,25 s), ja lyönnin
      // nosto alkaa vasta, kun suunta on lähellä: ei hetkellistä kääntymistä.
      const dA = wrapAngle(this.swingDir - this.facing);
      this.turnV = this.turnV || 0;
      const want = Math.max(-13, Math.min(13, dA * 14));
      this.turnV += (want - this.turnV) * Math.min(1, dt * 22);
      const step = Math.abs(this.turnV * dt) > Math.abs(dA) ? dA : this.turnV * dt;
      this.facing = wrapAngle(this.facing + step);
      this.swingTurn = dA - step;                 // jäljellä oleva käännös: ylävartalo kiertyy sitä kohti
      const turning = Math.abs(dA - step) > 0.45 && this.swingT < 0.04 && (this.turnHold = (this.turnHold || 0) + dt) < 0.35;
      if (!turning) {
        if (this.swingT + dt * SWING_RATE > SWING_HIT && this.swingT <= SWING_HIT) this.facing = this.swingDir;   // osumahetkellä suunta täsmälleen
        this.swingT += dt * SWING_RATE;
      }
      if (!this.hitDone && this.swingT > SWING_HIT) { this.hitDone = true; game.resolveSwing(); }
      if (this.swingT > SWING_T || this.swimming || this.knockT > 0) this.swingT = -1;
    }

    const px = pos.x, pz = pos.z, py = pos.y;
    pos.addScaledVector(vel, dt);
    this.world.resolveCollisions(pos, 0.4);
    // Kivet: kupolin loivalle osalle voi astua ja päälle hypätä; jyrkkä kylki on seinä, jota pitkin liu'utaan
    let rock = this.world.rocksAt(pos.x, pos.z, Math.max(pos.y, py), ROCK_STEP);
    if (rock.wall) {
      const W = rock.wall, nx = W.nx, nz = W.nz;
      const dx = pos.x - px, dz = pos.z - pz, inw = dx * nx + dz * nz;
      if (inw < 0) { pos.x -= nx * inw; pos.z -= nz * inw; }   // poistetaan esinettä kohti menevä osa (liu'utaan pitkin)
      rock = this.world.rocksAt(pos.x, pos.z, Math.max(pos.y, py), ROCK_STEP);
      if (rock.wall) {
        if (!this.world.rocksAt(px, pz, Math.max(pos.y, py), ROCK_STEP).wall) { pos.x = px; pos.z = pz; }
        else { const k = W.out - W.l + 0.02; pos.x += nx * k; pos.z += nz * k; }   // jumissa esineen sisällä: ulos lähintä tietä
        rock = this.world.rocksAt(pos.x, pos.z, Math.max(pos.y, py), ROCK_STEP);
      }
    }
    this.onRock = rock.top > -Infinity;
    const rr = Math.hypot(pos.x, pos.z), lim = WORLD_RADIUS * 1.05;
    if (rr > lim) { pos.x *= lim / rr; pos.z *= lim / rr; }

    // Maan korkeus samasta 0,5 m ruudukosta (lähilohkojen tarkkuus) kuin näkyvä maastoverkko (bilineaarinen): tarkka funktio sisältää
    // pienempiä töyssyjä kuin verkko piirtää, mikä nosti ja laski ukkoa koko ajan
    const R = 0.5, gx0 = Math.floor(pos.x / R) * R, gz0 = Math.floor(pos.z / R) * R, tx = (pos.x - gx0) / R, tz = (pos.z - gz0) / R;
    const h00 = T.height(gx0, gz0), h10 = T.height(gx0 + R, gz0), h01 = T.height(gx0, gz0 + R), h11 = T.height(gx0 + R, gz0 + R);
    const btop = game.builds ? game.builds.collide(pos, Math.max(pos.y, py), 0.4) : -Infinity;   // rakennukset: lattiat, portaat, seinät
    const g2 = Math.max((h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz, rock.top, btop);
    const wasGround = this.onGround;
    if (pos.y <= g2) {
      if (!wasGround && vel.y < -17) this.damage((-vel.y - 17) * 4, game);
      if (!wasGround && this.fallMode === 2 && this.alive) { this.knockT = KNOCK_LIE + KNOCK_UP; this.knockDur = this.knockT; }   // tömähdys maahan
      if (!wasGround && this.fallMode === 1) this.landBig = true;
      if (!wasGround && (this.jumped || this.airT > 0.25)) {   // laskeutuminen: polvet joustavat iskun mukaan
        this.landT = 0; this.landAmt = Math.min(1, Math.max(this.landBig ? 0.9 : 0.35, -vel.y / 9)); this.landBig = false;
        // harppauksen jälkeen juoksu jatkuu siitä vaiheesta, johon lento päättyi (etujalka maahan), ilman kyykkyä
        if (this.jumped && this.runJump && this.model.rp) this.landAmt *= 0.25;
      }
      this.jumped = false;
      pos.y = g2; vel.y = 0; this.onGround = true;
    } else if (wasGround && vel.y <= 0 && pos.y - g2 < 0.6 && !this.swimming) {
      pos.y = g2; vel.y = 0; this.onGround = true;
    } else {
      this.onGround = false;
    }
    this.airT = this.onGround ? 0 : (this.airT || 0) + dt;
    // pudotuksen korkeus: korkein kohta ilmassa olon aikana; vedessä ja maassa nollautuu
    if (this.onGround || this.swimming || dev?.fly) { this.fallTop = pos.y; this.fallMode = 0; }
    else {
      this.fallTop = Math.max(this.fallTop ?? pos.y, pos.y);
      const fd = this.fallTop - pos.y;
      if (vel.y < -6 && fd > FALL_TUMBLE) this.fallMode = 2;
      else if (vel.y < -6 && fd > FALL_FLAIL && !this.fallMode) this.fallMode = 1;
      // todella pitkä pudotus: hetken huitomisen jälkeen hahmo menee veltoksi (pyörimisliike jatkuu nukessa)
      const rp = this.model.rp;
      if (rp && this.fallMode === 2 && (rp.fallT || 0) > RAG_AFTER) {
        let om = null;
        if (rp.spin) {
          const k = Math.min(1, rp.fallT / 0.7), q = this.model.root.quaternion;
          om = new THREE.Vector3(1, 0, 0).applyQuaternion(q).multiplyScalar(rp.spin.x * k).addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(q), rp.spin.z * k);
        }
        this.startRagdoll(om);
      }
    }
    // Suo: rimmessä ja matalassa vedessä pinta upottaa (kahlaus hidastaa); harvinaisissa suonsilmissä upottaa syvälle
    // ja rimpuilu kuluttaa kestävyyttä. Kuivalla jänteellä ja mättäällä kulku on normaalia.
    let sinkT = 0;
    this.bogSlow = 1;
    if (this.onGround && !this.swimming && T.bogMask(pos.x, pos.z) > 0.5) {
      const wetness = smooth(0.2, -0.08, g2);
      const eye = T.bogEye(pos.x, pos.z) * smooth(0.12, -0.02, g2);
      sinkT = wetness * 0.2 + eye * 0.45;
      this.bogSlow = 1 - wetness * 0.45 - eye * 0.3;
      if (eye > 0.3 && Math.hypot(vel.x, vel.z) > 0.5) { this.stamina -= 7 * eye * dt; this.stDelay = 0.6; }
      if (eye > 0.5 && !this.eyeWarned) { this.eyeWarned = true; game.ui.toast('Suonsilmä! Pinta upottaa – hyppää kovalle maalle.', 'bad'); }
      if (eye < 0.1) this.eyeWarned = false;
    }
    this.sink = (this.sink || 0) + (sinkT - (this.sink || 0)) * Math.min(1, dt * 3);
    if (this.landT !== undefined) this.landT += dt;

    // Kestävyys ja elinvoima
    if (this.stDelay > 0) this.stDelay -= dt;
    else {
      let regen = 18;
      if (this.blocking) regen *= 0.5;
      regen *= stRegenMul(this.hunger ?? 100);   // nälkäisenä hitaammin, tyhjällä vatsalla puolella nopeudella   // suojassa kestävyys ei kulu (vain osumat vievät), mutta palautuu hitaammin
      if (this.wetT > 0) regen *= 0.85;   // märkänä epämukava olo: kestävyys palautuu hieman hitaammin
      if (game.blessed.has('tapio') && game.biome === 2) regen *= 1.5;
      this.stamina += regen * dt;
    }
    this.stamina = Math.min(this.maxSt, Math.max(0, this.stamina));
    // Hukkuminen: elinvoimaa lähtee tasaisin iskuin (5 pistettä sekunnin välein), ei jatkuvasti valuen
    if (this.swimming && this.stamina <= 0) {
      this.drownT = (this.drownT ?? 0.6) + dt;
      if (this.drownT >= 1) { this.drownT = 0; this.damage(5, game); }
    } else this.drownT = 0.6;
    if (this.lastHurt > 6) this.hp += hpRegen(this.hunger ?? 100) * dt;   // kylläisenä paranee, nälkäisenä ei
    // nälän kulutus: juoksu ja uinti 1,6×, taistelu 1,3×, paikallaan 0,6×
    this.hungerMul = this.sprinting || (this.swimming && this.moving) ? 1.6 : (this.swingT >= 0 || this.punch || this.blocking) ? 1.3 : this.moving ? 1 : 0.6;
    // märkä iho ja vaatteet kiiltävät (heikkenee kuivuessa)
    if (playerRP?.mats) { wetify(playerRP.mats); wetU.uWet.value = Math.min(1, (this.wetT || 0) / 60); wetU.uWT.value = this.time; wetU.uLegW.value = Math.min(1, (this.legWetT || 0) / 40); wetU.uLine.value = this.wetLine || 0; wetU.uFeet.value = this.pos.y; }   // märkä pinta: norot, pisarat, tummuus
    this.hp = Math.min(this.maxHp, this.hp);

    // Suunta ja animaatio
    const hs = Math.hypot(vel.x, vel.z);
    if (this.swingT < 0 && len > 0 && hs > 0.3) {
      const target = Math.atan2(vel.x, vel.z);
      this.facing += wrapAngle(target - this.facing) * Math.min(1, dt * 12);
    }
    this.animate(dt, hs, sprinting);
  }

  animate(dt, hs, sprinting) {
    this.animDt = dt;
    const m = this.model;
    m.root.position.copy(this.pos);
    // pehmeä pystyliike maassa (ei nykäyksiä pienissä korkeuseroissa); ilmassa ja vedessä suoraan
    if (this.visY === undefined || !this.onGround || this.swimming) this.visY = this.pos.y;
    else this.visY += (this.pos.y - this.visY) * Math.min(1, (this.animDt || 0.016) * 18);
    m.root.position.y = this.visY - (this.sink || 0);             // suohon upottaminen
    m.root.rotation.y = this.facing;
    if (m.rp) { this.animateRP(dt, hs, sprinting); return; }
    this.walkPhase += dt * hs * 2.2;
    const amp = Math.min(1, hs / 5) * 0.75;
    const s = Math.sin(this.walkPhase);
    const ease = Math.min(1, dt * 10);
    if (this.swimming) {
      m.inner.rotation.x += (1.3 - m.inner.rotation.x) * ease;
      m.inner.position.y = 0.9 + Math.sin(this.time * 2) * 0.05;
      const sw = Math.sin(this.time * 5);
      m.armL.rotation.x = -1.6 + sw * 1.2; m.armR.rotation.x = -1.6 - sw * 1.2;
      m.legL.rotation.x = sw * 0.5; m.legR.rotation.x = -sw * 0.5;
      if (m.shinL) { m.shinL.rotation.x = 0.3 + Math.max(0, sw) * 0.5; m.shinR.rotation.x = 0.3 + Math.max(0, -sw) * 0.5; m.foreL.rotation.x = -0.3; m.foreR.rotation.x = -0.3; }
      return;
    }
    m.inner.rotation.x += ((sprinting ? 0.18 : 0) - m.inner.rotation.x) * ease;
    m.inner.position.y = 0.9 + Math.abs(s) * 0.06 * amp;
    if (!this.onGround) {
      m.legL.rotation.x = -0.5; m.legR.rotation.x = 0.3;
    } else {
      m.legL.rotation.x = s * amp; m.legR.rotation.x = -s * amp;
    }
    m.armL.rotation.x = -s * amp * 0.8;
    let foreR = -0.25;
    if (this.swingT >= 0) {
      const t = Math.min(1, this.swingT / SWING_T);
      m.armR.rotation.x = t < 0.35 ? -0.3 - (t / 0.35) * 2.6 : -2.9 + Math.pow((t - 0.35) / 0.65, 0.5) * 2.5;
      foreR = t < 0.35 ? -0.25 - (t / 0.35) * 0.9 : -1.15 + Math.pow((t - 0.35) / 0.65, 0.5) * 1.0; // kyynärpää koukistuu nostossa
    } else {
      m.armR.rotation.x = s * amp * 0.8 - 0.15;
    }
    // Nivelet: polvi koukistuu, kun jalka liikkuu taaksepäin; kyynärpäät hieman koukussa
    if (m.shinL) {
      const air = !this.onGround;
      m.shinL.rotation.x = air ? 0.9 : Math.max(0, -Math.sin(this.walkPhase - 0.5)) * amp * 1.6 + 0.05;
      m.shinR.rotation.x = air ? 0.4 : Math.max(0, Math.sin(this.walkPhase - 0.5)) * amp * 1.6 + 0.05;
      m.foreL.rotation.x = -0.2 - Math.max(0, s) * amp * 0.6;
      m.foreR.rotation.x = foreR;
      if (m.head) m.head.rotation.x = -m.inner.rotation.x * 0.6;   // katse pysyy eteenpäin juostessa
    }
  }

  // Fotoskannattu hahmo: kävelyanimaation vaihe seuraa liikettä; paikallaan seistään suorin jaloin,
  // hengitetään ja käsiä liikutellaan hieman. Pitkään paikallaan oltua ukko alkaa katsella ympärilleen.
  animateRP(dt, hs, sprinting) {
    const m = this.model, rp = m.rp;
    const moving = hs > 0.3 || this.swimming;
    rp.runW += ((sprinting && moving && !this.swimming ? 1 : 0) - rp.runW) * Math.min(1, dt * 5);
    const run = rp.runW;
    // hiipiessä paikallaan laskeudutaan polvelle (hetken viiveellä), liikkeelle lähtiessä noustaan nopeasti
    // paikallaanolo sietää maahan tarttumisen värinää (onGround vaihteli ruuduittain -> ajastin nollautui eikä
    // polvelle koskaan laskeuduttu, ja asento jäi siihen askeleeseen, jossa pysähdyttiin = alempi jalka vaihteli)
    const still = this.sneak && !this.swimming && (this.onGround || (this.airT || 0) < 0.25) && hs < 0.3;
    rp.stillT = still ? (rp.stillT || 0) + dt : 0;
    if (rp.stillT > 0 && rp.stillT - dt <= 0.25 && rp.stillT > 0.25 && (rp.kneelW || 0) < 0.05) rp.kneelSide = Math.random() < 0.5 ? 1 : 0;   // polvi arvotaan joka kerta
    rp.kneelW = (rp.kneelW || 0) + ((rp.stillT > 0.25 ? 1 : 0) - (rp.kneelW || 0)) * Math.min(1, dt * (rp.stillT > 0.25 ? 3.2 : 9));
    const sLean = SNEAK_LEAN + (KNEEL_LEAN - SNEAK_LEAN) * rp.kneelW;
    const SB = this.swimming ? swimBody(rp, dt, hs, this.time) : null;
    if (SB) rp.swNeck = SB.neck;
    m.inner.rotation.x += ((SB ? SB.pitch : 0.05 * run + sLean * (rp.sneakW || 0)) - m.inner.rotation.x) * Math.min(1, dt * 8);
    rp.sneakW = (rp.sneakW || 0) + ((this.sneak && !this.swimming ? 1 : 0) - (rp.sneakW || 0)) * Math.min(1, dt * 7);
    rp.swimW = (rp.swimW || 0) + ((this.swimming ? 1 : 0) - (rp.swimW || 0)) * Math.min(1, dt * 5);
    // Kävelyklipin tahti: kierros (neljä askelta) vastaa 5,6 m:ä (3,2 m/s -> noin 2,3 askelta/s, rauhallinen ja raskas). Pysähtyessä klippi hidastuu (ei kelausta taaksepäin),
    // ja koko asento liukuu lepoasentoon.
    if (moving) rp.walkRate = this.swimming ? 0.3 : Math.min(hs, 9) / 5.6;
    else rp.walkRate *= Math.max(0, 1 - dt * 5);
    // Ilmassa kävelyn ja juoksun rytmi pysähtyy (muuten lantio keinui ja juoksun pomppu jatkui hypyn alla = tärinä)
    const grounded = this.onGround || this.swimming;
    if (grounded) this.rpTime = (this.rpTime + dt * rp.walkRate * rp.dur) % rp.dur;
    // Juoksusykli: kaksi askelta 3,8 m:llä (6,2 m/s -> noin 3,3 askelta/s)
    if (moving && grounded) rp.runPhase = (rp.runPhase + dt * hs / 3.8) % 1;
    if (grounded && hs > 0.1) rp.sneakPh = ((rp.sneakPh || 0) + dt * hs / SNEAK_CYCLE) % 1;
    rp.idleW += ((moving ? 0 : 1) - rp.idleW) * Math.min(1, dt * 3.5);
    const iw = rp.idleW * rp.idleW * (3 - 2 * rp.idleW);
    this.idleTime = moving || this.swingT >= 0 || !this.onGround || this.punch || this.blocking || this.fightT > 0 ? 0 : (this.idleTime || 0) + dt;
    // Mixer kirjoittaa luun arvon vain, kun se muuttuu: palautetaan ensin animaation oma asento kaikille luille,
    // muuten alla olevat korjaukset kertautuisivat joka ruudulla paikallaan seistessä
    const B = rp.all;
    if (!rp.base) { rp.base = B.map((b) => b.quaternion.clone()); rp.hipBase = rp.hip ? rp.hip.position.clone() : null; }
    else { B.forEach((b, i) => b.quaternion.copy(rp.base[i])); if (rp.hip) rp.hip.position.copy(rp.hipBase); }
    rp.mixer.setTime(this.rpTime);
    B.forEach((b, i) => rp.base[i].copy(b.quaternion));
    if (rp.hip) rp.hipBase.copy(rp.hip.position);
    const walkW = 1 - iw, rw = run * walkW;
    // Lantio: syvempi keinunta (paino laskeutuu joka askeleella); juoksussa pystyliike tulee juoksusyklistä
    if (rp.hip) {
      const hp = rp.hip.position, hm = rp.hipMean;
      hp.y = hm.y + (hp.y - hm.y) * (1 + 0.9 * walkW);
      hp.lerp(hm, Math.max(run, rp.airW || 0));
    }
    // Kävely: pidempi askel ja laajempi käsien heilahdus (poikkeama syklin keskiasennosta x1,25-1,35)
    const ex = { thigh: 1 + 0.55 * walkW, shin: 1 + 0.45 * walkW, foot: 1 + 0.2 * walkW, twist: 1 };   // pitkä askel, ei liukumista
    rp.legs.forEach((b, i) => b.quaternion.copy(_q.copy(rp.legMean[i]).slerp(b.quaternion, ex[rp.legKind[i]])));
    const ea = [1 + 0.25 * walkW, 1 + 0.25 * walkW, 1 + 0.15 * walkW, 1 + 0.15 * walkW];
    rp.arms.forEach((b, i) => { if (b) b.quaternion.copy(_q.copy(rp.armMean[i]).slerp(b.quaternion, ea[i])); });
    m.root.updateMatrixWorld(true);
    if (run > 0.01) applyRun(rp, m.root, run, rp.runPhase); else rp.bounce = 0;
    // Paikallaan: koko asento lepoasentoon (pehmeä käyrä, ei nykäisyä)
    if (iw > 0.001) {
      B.forEach((b, i) => b.quaternion.slerp(rp.idleQ[i], iw));
      if (rp.hip) rp.hip.position.lerp(rp.idleHip, iw);
    }
    // Hyppy ja alastulo
    const inAir = !this.onGround && !this.swimming && (this.jumped || this.airT > 0.15);
    rp.airW = this.jumped && inAir ? 1 : (rp.airW || 0) + ((inAir ? 1 : 0) - (rp.airW || 0)) * Math.min(1, dt * (inAir ? 28 : 18));   // hypyssä asento jatkuu ponnistuksesta suoraan
    let dip = 0;
    if (rp.sneakW > 0.01) {
      let P = sneakPose(rp.sneakPh || 0, Math.min(1, hs / 0.9), rp.leg, SNEAK_DIP, sLean), d = SNEAK_DIP;
      if (rp.kneelW > 0.01) { const k = rp.kneelW * rp.kneelW * (3 - 2 * rp.kneelW); P = mixPose(P, kneelPose(rp.leg, sLean, rp.kneelSide || 0), k); d += (kneelDip(rp.leg) - SNEAK_DIP) * k; }
      applyPose(rp, m.root, rp.sneakW, P); dip = d * rp.sneakW;
    }
    // Putoaminen korkealta: huitominen tai sekoilu
    const falling = !this.onGround && !this.swimming && this.fallMode > 0;
    rp.fallW = (rp.fallW || 0) + ((falling ? 1 : 0) - (rp.fallW || 0)) * Math.min(1, dt * (falling ? 5 : 14));
    if (!falling && this.onGround) rp.fallT = 0; else if (falling) rp.fallT = (rp.fallT || 0) + dt;
    // Ponnistus: kyykky (paino laskeutuu, kädet taakse), sitten ojentuminen maassa: lantio nousee kiihtyen
    // (korkeus ~ u², joten nopeus kasvaa tasaisesti irtoamisnopeuteen) ja kädet heilahtavat ylös
    const jp = this.jumpPrep;
    if (jp >= 0) {
      let P, w, dp;
      if (this.runJump) {
        const u = Math.min(1, jp / RUN_JUMP_T);
        // kopio: alla oleva reverse() ei saa kääntää jaettua vakiota (käänsi asennon joka ruudulla = raajat heiluivat)
        P = mixPose(LEAP, LEAP, 0); w = u * u * (3 - 2 * u); dp = RUN_JUMP_DIP * Math.sin(Math.PI * u);
        if (this.jumpLead) { P.leg.reverse(); P.arm.reverse(); }
      } else if (jp < JUMP_PREP_T) {
        const u = jp / JUMP_PREP_T, e = u * u * (3 - 2 * u);
        P = JUMP_PREP; w = e; dp = JUMP_DIP * e;
      } else {
        const u = Math.min(1, (jp - JUMP_PREP_T) / JUMP_PUSH_T);
        P = mixPose(JUMP_PREP, JUMP_TAKEOFF, u * u); w = 1; dp = JUMP_DIP * (1 - u * u);
        if (this.jumpLead) P.leg.reverse();
      }
      applyPose(rp, m.root, w, P); dip = dp; rp.prepW = w;
    } else if (rp.prepW > 0.01 && !this.jumped) {          // kyykky keskeytyi: palataan pehmeästi
      rp.prepW *= Math.max(0, 1 - dt * 12); applyPose(rp, m.root, rp.prepW, JUMP_PREP); dip = JUMP_DIP * rp.prepW;
    } else rp.prepW = 0;
    if (rp.airW > 0.01) {
      let P;
      if (!this.jumped && !inAir && rp.airP) P = rp.airP;   // alastulon jälkeen viimeinen ilma-asento häivytetään (ei vaihtoa toiseen asentoon = ei nykäisyä)
      else if (this.runJump && this.jumped) {
        // loikka: lennon aikana jalat ja kädet liikkuvat läpi koko liikkeen (ponnistus -> saksaus -> alastulo)
        const p = Math.min(1, this.airT / LEAP_FLIGHT), sm = (x) => x * x * (3 - 2 * x);
        let ki = 0; while (ki < LEAP_KEYS.length - 2 && p > LEAP_KEYS[ki + 1][0]) ki++;
        const [t0, A] = LEAP_KEYS[ki], [t1, B] = LEAP_KEYS[ki + 1];
        P = mixPose(A, B, sm(Math.min(1, (p - t0) / (t1 - t0))));
        if (this.jumpLead) { P.leg.reverse(); P.arm.reverse(); }
      } else {
        const f = Math.max(-1, Math.min(1, this.vel.y / 4.9));
        P = mixPose(JUMP_FALL, JUMP_RISE, (f + 1) / 2);
        // irtoaminen: ensin jalat suorina ja kädet korkealla, sitten polvet nousevat
        if (this.jumped) { const k = Math.min(1, this.airT / 0.4); P = mixPose(JUMP_TAKEOFF, P, k * k * (3 - 2 * k)); }
        if (this.jumpLead) P.leg.reverse();
      }
      if (this.jumped) rp.airP = P; else if (inAir) rp.airP = null;
      applyPose(rp, m.root, rp.airW, P);
    } else rp.airP = null;
    if (rp.fallW > 0.01) applyPose(rp, m.root, rp.fallW, fallPose(rp.fallT || 0, this.fallMode === 2));
    // Maassa makaaminen pitkän pudotuksen jälkeen ja ylösnousu kyykyn kautta
    let lieW = 0, upU = 0;
    if (this.getup) {
      const u = Math.min(1, this.getup.t / this.getup.dur);
      applyPose(rp, m.root, Math.sin(Math.PI * Math.min(1, u * 1.3)) * 0.95, JUMP_PREP);   // nousu kyykyn kautta
    } else if (this.knockT > 0) {
      const el = this.knockDur - this.knockT;
      if (el < KNOCK_LIE) lieW = 1; else { upU = Math.min(1, (el - KNOCK_LIE) / KNOCK_UP); lieW = 1 - upU * upU * (3 - 2 * upU); }
      applyPose(rp, m.root, lieW, LIE);
      if (upU > 0) applyPose(rp, m.root, Math.sin(Math.PI * upU) * 0.9, JUMP_PREP);
    }
    if (this.landT !== undefined && this.landT < 0.45 && this.onGround) {
      const t = this.landT, lw = this.landAmt * (t < 0.07 ? t / 0.07 : Math.pow(1 - (t - 0.07) / 0.38, 2));
      if (lw > 0.01) { applyPose(rp, m.root, lw, LAND); dip = 0.15 * lw; }
      rp.landW = Math.max(0, lw);
    } else rp.landW = 0;
    // Suojassa tukeva asento paikallaan: jalat leveämmälle (reidet sivuille), vasen jalka hieman edessä, polvet joustossa
    // Jalkojen taisteluasennot vain, kun jalat ovat vapaina: ei hypyssä (ponnistus, ilma, alastulo), putoamisessa,
    // hiipiessä, uidessa eikä kaatuneena. Paino on liukuva (ei maakosketuksen totuusarvoa -> ei hyppäystä asentoon).
    const legFree = (1 - (rp.airW || 0)) * (1 - (rp.prepW || 0)) * (1 - (rp.fallW || 0)) * (1 - (rp.landW || 0)) * (1 - (rp.sneakW || 0)) * (1 - (rp.swimW || 0)) * (this.knockT > 0 || this.getup ? 0 : 1);
    // Jalat nyrkkeilyssä ja kirveen heilautuksessa: asennossa polvet hieman koukussa (tasaisesti, ei heilahdusta).
    // Iskussa paino siirtyy eteen: vartalo liukuu eteen jalkaterien pysyessä maassa, ja lyövän puolen kantapää nousee
    // ja jalkaterä kiertyy päkiän varassa. Kirveen vauhdinotossa paino käy ensin takana.
    let fgw = (rp.guardW || 0) * (1 - (rp.blockW || 0)), drv = 0, ps = -1, amp = 0.07;
    if (this.punch) { drv = Math.max(0, punchDrive(this.punch.t)); ps = this.punch.side; fgw = Math.max(fgw, Math.min(1, this.punch.t / 0.08)); }
    if (this.swingT >= 0) { const sp = swingPhase(this.swingT); fgw = Math.max(fgw, sp.w); drv = swingDrive(this.swingT); ps = -1; amp = 0.08; }   // kahden käden isku: jalat maassa
    fgw *= iw * legFree;
    const shift = amp * drv * fgw;
    m.inner.position.z = shift;
    if (fgw > 0.01) {
      // raskas, tukeva asento: jalat hieman haarassa (reidet sivuille), vasen jalka aavistuksen edessä, polvet joustossa
      const L = rp.leg, hipH = L.H0 - FIGHT_DIP;
      const leg = [0, 1].map((sd) => {
        const heel = sd === ps ? Math.max(0, drv) : 0;
        const [th, kn] = legIK(L, -shift / Math.max(fgw, 0.01) + (sd ? -0.05 : 0.06), 0.04 * heel, hipH);
        return [th, kn, 0.45 * heel, FIGHT_AB];
      });
      applyPose(rp, m.root, fgw, { leg });
      if (rp.runBones[2]) rotateBoneAboutSide(rp.runBones[2], m.root, -FIGHT_AB * fgw, 0, 0, 1);
      if (rp.runBones[5]) rotateBoneAboutSide(rp.runBones[5], m.root, FIGHT_AB * fgw, 0, 0, 1);
      // kantapään kierto ulospäin (päkiä paikallaan)
      if (ps >= 0 && drv > 0.01) { const fb = rp.runBones[ps ? 5 : 2]; if (fb) rotateBoneAboutSide(fb, m.root, (ps ? -1 : 1) * 0.35 * drv * fgw, 0, 1, 0); }
      dip += FIGHT_DIP * fgw;
    }
    if (this.swingT >= 0) dip += swingDip(this.swingT) * iw * legFree;   // polvet notkahtavat iskussa
    const stW = (rp.blockW || 0) * iw * legFree;
    if (stW > 0.01) {
      const L = rp.leg, hipH = L.H0 - STANCE_DIP;
      const [t1, k1] = legIK(L, 0.11, 0, hipH), [t2, k2] = legIK(L, -0.09, 0, hipH);
      applyPose(rp, m.root, stW, { leg: [[t1, k1, 0, STANCE_AB], [t2, k2, 0, STANCE_AB]] });
      // jalkaterät takaisin maan suuntaisiksi (reiden sivukallistus kumotaan nilkasta)
      if (rp.runBones[2]) rotateBoneAboutSide(rp.runBones[2], m.root, -STANCE_AB * stW, 0, 0, 1);
      if (rp.runBones[5]) rotateBoneAboutSide(rp.runBones[5], m.root, STANCE_AB * stW, 0, 0, 1);
      dip += STANCE_DIP * stW;
    }
    m.inner.position.y = 0.9 + (this.swimming ? Math.sin(this.time * 2) * 0.05 : rp.bounce * rw * (1 - (rp.airW || 0))) - dip;
    const t = this.time, idle = iw;
    const breath = Math.sin(t * 2 * Math.PI / 4.2);           // rauhallinen hengitys, noin 4 s
    m.inner.rotation.z = Math.sin(t * 0.45) * 0.008 * idle;   // painonsiirto jalalta toiselle
    // rintauinnissa vartalo ei kierry sivuttain (se kuului kroolaukseen ja teki käsistä epäsymmetriset);
    // sisävedossa hartiat nousevat hieman vedestä ja liu'ussa painuvat
    m.inner.rotation.y = 0;
    if (rp.swimW > 0.01 && SB) m.inner.position.y += SB.heave * rp.swimW;   // uidessa nousu hengittämään ja syöksy
    // korkealta pudotessa vartalo alkaa pyöriä (satunnaiseen suuntaan, kiihtyen): kyljelleen, pää alaspäin...
    if (this.fallMode === 2 && !this.onGround) {
      if (!rp.spin) rp.spin = { x: (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 1.6), z: (Math.random() - 0.5) * 2.4, ax: m.inner.rotation.x, az: 0 };
      const k = Math.min(1, (rp.fallT || 0) / 0.7);
      rp.spin.ax += rp.spin.x * k * dt; rp.spin.az += rp.spin.z * k * dt;
      m.inner.rotation.x = rp.spin.ax; m.inner.rotation.z = rp.spin.az;
    } else if (this.knockT > 0 && !this.getup) {
      // tömähdys selälleen: pyörimiskulmasta lähin vastaava asento, sitten makuulle ja ylös
      const el = this.knockDur - this.knockT, wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
      if (rp.spin) { rp.lie0 = [-1.45 + wrap(rp.spin.ax + 1.45), wrap(rp.spin.az)]; rp.spin = null; }
      const l0 = rp.lie0 || [m.inner.rotation.x, 0], k = Math.min(1, el / 0.12);
      m.inner.rotation.x = (l0[0] + (-1.45 - l0[0]) * k) * lieW;
      m.inner.rotation.z = l0[1] * (1 - k) * lieW;
      m.inner.position.y = 0.9 - 0.72 * lieW - 0.25 * Math.sin(Math.PI * upU);
    } else { rp.spin = null; rp.lie0 = null; }
    // Raskas kävely: ylävartalo keinuu tukijalan päälle lantion sivuliikkeen tahdissa
    const sway = rp.hip ? (rp.hip.position.x - rp.hipMean.x) / 2.4 : 0;
    // Raatajan asento: selkä kumarassa eteenpäin, kaula ja pää kompensoivat (katse eteen)
    m.root.updateMatrixWorld(true);
    if (rp.sp2) {
      rotateBoneAboutSide(rp.sp2, m.root, 0.09 + 0.24 * rw + 0.14 * (rp.sneakW || 0));   // hiipiessä vyötäröltä eteen
      rotateBoneAboutSide(rp.sp2, m.root, 0.045 * sway * walkW * (1 - 0.6 * run), 0, 0, 1); rp.sp2.updateMatrixWorld(true);
    }
    if (rp.sp3) { rotateBoneAboutSide(rp.sp3, m.root, 0.07 + 0.1 * rw - 0.022 * breath * idle); rp.sp3.updateMatrixWorld(true); }
    if (rp.shL) { rotateBoneAboutSide(rp.shL, m.root, 0.03 * breath * idle, 0, 0, 1); rp.shL.updateMatrixWorld(true); }
    if (rp.shR) { rotateBoneAboutSide(rp.shR, m.root, -0.03 * breath * idle, 0, 0, 1); rp.shR.updateMatrixWorld(true); }
    // Joutilaana: katse harhailee (pienet nopeat siirtymät ja hento pään keinunta), välillä hahmo vilkuilee
    // kummastuneena ympärilleen tai rapsuttaa käsivarttaan. Mikä tahansa tekeminen keskeyttää.
    const L = rp.look;
    const calm = this.idleTime > 1.5 && this.onGround && !this.swimming && (rp.sneakW || 0) < 0.1 && !this.getup && !(this.knockT > 0) && this.swingT < 0;
    if (calm) {
      L.next -= dt;
      if (L.next <= 0) {
        const big = this.idleTime > 6 && Math.random() < 0.22;   // välillä pidempi vilkaisu sivulle tai maahan
        L.ty = big ? (Math.random() * 2 - 1) * 0.7 : L.ty * 0.4 + (Math.random() - 0.5) * 0.36;
        L.tp = big && Math.random() < 0.3 ? 0.25 : (Math.random() - 0.55) * 0.14;
        L.fast = !big;
        L.next = big ? 2.2 + Math.random() * 3 : 0.5 + Math.random() * 2.2;
      }
      rp.actCd = (rp.actCd ?? 7 + Math.random() * 5) - dt;
      if (!rp.act && rp.actCd <= 0 && this.idleTime > 5) {
        // vuorottelu: sama liike ei toistu peräkkäin, ja rapsutus tulee vähintään joka toisella kerralla
        // (ennen puhdas arpa: pitkä tympääntyminen saattoi toistua monesti ja rapsutus jäädä näkemättä)
        const prev = rp.lastAct;
        const opts = prev === 'scratch' ? ['look', 'bored'] : ['scratch'];
        const type = opts[(Math.random() * opts.length) | 0];
        rp.lastAct = type;
        const side = Math.random() < 0.5 ? 1 : -1;
        rp.act = type === 'look' ? { type, t: 0, dur: 4.4, side } : type === 'scratch' ? { type, t: 0, dur: 5.2 } : { type, t: 0, dur: 10.5, side };
        rp.actCd = 10 + Math.random() * 10;
      }
    } else {
      L.ty = 0; L.tp = 0; L.next = 0.6 + Math.random(); rp.actCd = null;
      if (rp.act && rp.act.out === undefined && !rp.act.force) rp.act.out = 0;   // liikkeelle lähtiessä joutilas asento häivytetään (ei hetkessä)
    }
    const le = Math.min(1, dt * (L.fast ? 7 : 2.2));
    L.yaw += (L.ty - L.yaw) * le; L.pitch += (L.tp - L.pitch) * le;
    // pään hento keinunta ja toiminnot: [kierto, nyökkäys, kallistus]
    rp.calmW = (rp.calmW || 0) + ((calm ? 1 : 0) - (rp.calmW || 0)) * Math.min(1, dt * 1.5);
    let aY = (Math.sin(t * 0.37) * 0.035 + Math.sin(t * 0.83 + 1) * 0.015) * rp.calmW;
    let aP = Math.sin(t * 0.29 + 2) * 0.02 * rp.calmW, aR = Math.sin(t * 0.21) * 0.03 * rp.calmW, scr = 0, bor = 0, sky = 0, wipe = 0;
    const A = rp.act;
    if (A) {
      A.t += dt;
      let fo = 1;
      if (A.out !== undefined) { A.out += dt; fo = 1 - sstep01(A.out / 0.4); }   // häivytys 0,4 s
      const e = sstep01(A.t / 0.5) * sstep01((A.dur - A.t) / 0.7) * fo;
      if (A.type === 'shake') {   // vedestä noustessa: pää pudistuu nopeasti, sitten käsi pyyhkäisee kasvoja
        const sh = keyAt([[0, 0], [0.2, 1], [0.85, 1], [1.15, 0]], A.t);
        aY += Math.sin(A.t * 19) * 0.36 * sh * (1 - A.t * 0.45); aR += Math.sin(A.t * 19 + 1.2) * 0.1 * sh; aP += 0.12 * sh;   // noin 3 heilautusta/s
        L.ty = 0; L.tp = 0;
        wipe = keyAt([[0, 0], [0.95, 0], [1.35, 1], [2.1, 1], [2.55, 0]], A.t);
        aP += 0.18 * wipe;
      } else if (A.type === 'look') {   // kummastunut vilkuilu: sivulle, toiselle sivulle pää kallellaan, takaisin
        const k = keyAt([[0, 0], [0.7, 0.8], [1.5, 0.8], [2.4, -0.85], [3.3, -0.85], [4.0, 0]], A.t) * A.side;
        aY += k * e; aP += -0.07 * e * Math.abs(k); aR += keyAt([[0, 0], [2.2, 0], [2.7, 0.16], [3.3, 0.16], [3.9, 0]], A.t) * A.side * e;
        L.ty = 0; L.tp = 0;
      } else if (A.type === 'bored') {   // tympääntyminen: kädet puuskaan, jalka naputtaa, katse pälyilee taivaalle
        bor = sstep01(A.t / 1.1) * sstep01((A.dur - A.t) / 1.0) * fo;
        // katse nousee hitaasti taivaalle, viipyy, laskee; huokauksen jälkeen pää painuu hetkeksi; lopuksi lyhyt vilkaisu ylös
        sky = keyAt([[0, 0], [2.6, 0], [4.0, -0.5], [5.0, -0.46], [6.0, 0], [6.3, 0.09], [7.2, 0.06], [7.7, 0], [8.7, -0.3], [9.1, -0.3], [9.9, 0]], A.t) * bor;
        aP += sky; aR += sky * -0.16 * A.side + keyAt([[0, 0], [1.2, 0.05], [6.2, 0.05], [7.0, -0.07], [9.5, -0.04], [10.5, 0]], A.t) * A.side * bor;
        aY += keyAt([[0, 0], [2.6, 0], [4.0, 0.18], [5.0, 0.26], [6.0, 0.04], [7.7, 0.02], [8.7, -0.22], [9.1, -0.25], [9.9, 0]], A.t) * A.side * bor;
        L.ty *= 1 - bor; L.tp *= 1 - bor;
      } else {   // käsivarren rapsutus: katse vasempaan kyynärvarteen
        scr = e; aY += 0.32 * e; aP += 0.38 * e; L.ty *= 1 - e; L.tp *= 1 - e;
      }
      if (A.t >= A.dur || (A.out !== undefined && A.out > 0.4)) rp.act = null;
    }
    if (rp.sp3 && Math.abs(aY) > 0.05) { rotateBoneAboutSide(rp.sp3, m.root, aY * 0.18, 0, 1, 0); rp.sp3.updateMatrixWorld(true); }
    if (rp.neck) {
      rotateBoneAboutSide(rp.neck, m.root, -0.1 - 0.17 * rw + L.pitch * 0.4 - (rp.swNeck || 0) * (rp.swimW || 0) - (0.3 - 0.22 * (rp.kneelW || 0)) * (rp.sneakW || 0));   // uidessa pää nousee, katse eteen
      rotateBoneAboutSide(rp.neck, m.root, (L.yaw + aY) * 0.4, 0, 1, 0);
      rotateBoneAboutSide(rp.neck, m.root, aP * 0.4); rp.neck.updateMatrixWorld(true);
    }
    if (rp.head) {
      rotateBoneAboutSide(rp.head, m.root, -0.06 - 0.14 * rw + L.pitch * 0.6 + 0.012 * breath * idle - (0.12 - 0.08 * (rp.kneelW || 0)) * (rp.sneakW || 0));
      rotateBoneAboutSide(rp.head, m.root, (L.yaw + aY) * 0.6, 0, 1, 0);
      rotateBoneAboutSide(rp.head, m.root, aP * 0.6);
      if (Math.abs(aR) > 1e-4) rotateBoneAboutSide(rp.head, m.root, aR, 0, 0, 1);
    }
    // silmät: nopeat katseen hypähdykset (katse johtaa, pää seuraa perässä) ja räpäytykset
    const E = rp.eyes ||= { y: 0, p: 0, ty: 0, tp: 0, next: 0, blink: 3 };
    E.next -= dt;
    if (E.next <= 0) {
      E.ty = clampA((Math.random() - 0.5) * 0.45 * rp.calmW + (L.ty - L.yaw) * 0.7, 0.4);
      E.tp = clampA((Math.random() - 0.5) * 0.18 * rp.calmW + (L.tp - L.pitch) * 0.5 + (scr ? 0.25 : 0) + sky * 0.5, 0.3);
      E.next = 0.3 + Math.random() * 1.9;
    }
    const ek = Math.min(1, dt * 30);
    E.y += (E.ty - E.y) * ek; E.p += (E.tp - E.p) * ek;
    for (const eb of [rp.eyeL, rp.eyeR]) if (eb) { rotateBoneAboutSide(eb, m.root, E.y, 0, 1, 0); rotateBoneAboutSide(eb, m.root, E.p); }
    E.blink -= dt;
    if (E.blink < 0) {
      const bl = Math.sin(Math.min(1, -E.blink / 0.17) * Math.PI);
      for (const lb of [rp.lidL, rp.lidR]) if (lb) rotateBoneAboutSide(lb, m.root, bl * EYELID);
      if (E.blink < -0.17) E.blink = 1.8 + Math.random() * 4.5 - (Math.random() < 0.15 ? 1.6 : 0);
    }
    // Kädet roikkuvat luonnollisesti; kävellessä hieman irti kyljistä. Paikallaan pieni hengityksen tahtinen liike.
    const abd = (0.02 + 0.05 * walkW) * (1 - run);       // juoksun kädet tulevat juoksusyklistä
    const swayL = (Math.sin(t * 0.9) * 0.03 + breath * 0.012) * idle, swayR = (Math.sin(t * 0.9 + 2.1) * 0.03 + breath * 0.012) * idle;
    if (rp.upL) {
      rotateBoneAboutSide(rp.upL, m.root, abd + 0.012 * breath * idle, 0, 0, 1);
      rotateBoneAboutSide(rp.upL, m.root, swayL); rp.upL.updateMatrixWorld(true);
    }
    if (rp.upR && this.swingT < 0) {
      rotateBoneAboutSide(rp.upR, m.root, -abd - 0.012 * breath * idle, 0, 0, 1);
      rotateBoneAboutSide(rp.upR, m.root, swayR);
    }
    // Kyynärpäät: kävellen lähes suorat (juoksussa koukistus tulee juoksusyklistä)
    const elb = -0.12 * walkW * (1 - run);
    if (rp.loL) rotateBoneAboutSide(rp.loL, m.root, elb);
    if (rp.loR && this.swingT < 0) rotateBoneAboutSide(rp.loR, m.root, elb);
    // rapsutus: vasen kyynärvarsi vatsan eteen, oikea käsi hieroo sitä
    // kasvojen pyyhkäisy (oikea käsi nousee kasvoille ja pyyhkäisee sivulle)
    // (IK swim.js:ssä, tehdään animaation lopuksi)
    rp.wipeW = wipe > 0.001 && rp.act ? wipe : 0;
    rp.wipeS = rp.wipeW ? Math.min(1, Math.max(0, (rp.act.t - 1.35) / 0.75)) : 0;
    if (scr > 0.001) {
      const rub = Math.sin(rp.act.t * 9) * 0.55 * sstep01((rp.act.t - 0.6) / 0.3) * sstep01((rp.act.dur - 0.9 - rp.act.t) / 0.3);   // pieni, siisti raapiminen (sormet käsivarrella)
      if (rp.upL) { rotateBoneAboutSide(rp.upL, m.root, -0.18 * scr); rotateBoneAboutSide(rp.upL, m.root, -0.12 * scr, 0, 1, 0); }
      if (rp.loL) { rotateBoneAboutSide(rp.loL, m.root, -1.35 * scr); rotateBoneAboutSide(rp.loL, m.root, -0.35 * scr, 0, 1, 0); }
      if (rp.upR) { rotateBoneAboutSide(rp.upR, m.root, (-0.42 + rub * 0.06) * scr); rotateBoneAboutSide(rp.upR, m.root, (0.45 + rub * 0.1) * scr, 0, 1, 0); }
      if (rp.loR) { rotateBoneAboutSide(rp.loR, m.root, -1.2 * scr); rotateBoneAboutSide(rp.loR, m.root, (1.2 + rub * 0.12) * scr, 0, 1, 0); }
    }
    // Tympääntyminen: kädet puuskassa (vasen kyynärvarsi alla, oikea päällä ja edempänä, kädet vastakkaisilla
    // olkavarsilla), paino vasemmalla jalalla (lantio kallistuu, selkä kaartuu vastakkaiseen suuntaan), oikea jalka
    // rennosti polvesta koukussa naputtaa päkiällä kahdessa jaksossa ja koko vartalo hytkyy tahdissa. Välissä huokaus.
    if (bor > 0.001) {
      const P = [-0.3, 0.04, 0, -1.16, -1.2, -0.36, -0.04, 0, -1.22, 1.28];
      const at = rp.act.t;
      const sigh = keyAt([[0, 0], [5.6, 0], [6.2, 1], [6.5, 1], [7.3, -0.25], [7.8, 0]], at) * bor;
      const burst = sstep01((at - 1.3) / 0.4) * sstep01((4.2 - at) / 0.4) + sstep01((at - 7.2) / 0.4) * sstep01((9.6 - at) / 0.4);
      const tap = Math.pow(Math.max(0, Math.sin(at * 2 * Math.PI * 1.7)), 0.8) * burst * bor;
      const [thR, shnR, ftR] = [rp.runBones[3], rp.runBones[4], rp.runBones[5]];
      // rento oikea jalka: polvi hieman koukussa ja eteen, kantapää maassa
      if (thR) { rotateBoneAboutSide(thR, m.root, (-0.12 - 0.008 * tap) * bor); rotateBoneAboutSide(thR, m.root, -0.05 * bor, 0, 0, 1); thR.updateMatrixWorld(true); }
      if (shnR) { rotateBoneAboutSide(shnR, m.root, (0.2 + 0.008 * tap) * bor); shnR.updateMatrixWorld(true); }
      if (ftR) rotateBoneAboutSide(ftR, m.root, -0.08 * bor - 0.17 * tap);
      m.inner.rotation.z += 0.022 * bor;                          // paino vasemmalle jalalle
      m.inner.position.y -= 0.006 * bor + 0.0015 * tap;            // painon laskeutuminen ja hytkyntä
      if (rp.sp2) { rotateBoneAboutSide(rp.sp2, m.root, (-0.045 + 0.006 * tap) * bor, 0, 0, 1); rotateBoneAboutSide(rp.sp2, m.root, -0.02 * sigh); rp.sp2.updateMatrixWorld(true); }
      if (rp.sp3) { rotateBoneAboutSide(rp.sp3, m.root, -0.04 * sigh); rp.sp3.updateMatrixWorld(true); }
      if (rp.shL) { rotateBoneAboutSide(rp.shL, m.root, 0.13 * sigh, 0, 0, 1); rp.shL.updateMatrixWorld(true); }
      if (rp.shR) { rotateBoneAboutSide(rp.shR, m.root, -0.13 * sigh, 0, 0, 1); rp.shR.updateMatrixWorld(true); }
      if (rp.upL) { rotateBoneAboutSide(rp.upL, m.root, P[0] * bor); rotateBoneAboutSide(rp.upL, m.root, P[1] * bor, 0, 0, 1); rotateBoneAboutSide(rp.upL, m.root, P[2] * bor, 0, 1, 0); rp.upL.updateMatrixWorld(true); }
      if (rp.loL) { rotateBoneAboutSide(rp.loL, m.root, P[3] * bor); rotateBoneAboutSide(rp.loL, m.root, P[4] * bor, 0, 1, 0); }
      if (rp.upR) { rotateBoneAboutSide(rp.upR, m.root, P[5] * bor); rotateBoneAboutSide(rp.upR, m.root, P[6] * bor, 0, 0, 1); rotateBoneAboutSide(rp.upR, m.root, P[7] * bor, 0, 1, 0); rp.upR.updateMatrixWorld(true); }
      if (rp.loR) { rotateBoneAboutSide(rp.loR, m.root, P[8] * bor); rotateBoneAboutSide(rp.loR, m.root, P[9] * bor, 0, 1, 0); }
    }
    // Lyöntiin kääntyessä ylävartalo ja pää johtavat: selkä ja kaula kiertyvät jäljellä olevaa käännöstä kohti
    rp.twist = (rp.twist || 0) + ((this.swingT >= 0 ? Math.max(-1.1, Math.min(1.1, this.swingTurn || 0)) : 0) - (rp.twist || 0)) * Math.min(1, dt * 22);
    if (Math.abs(rp.twist) > 1e-3) {
      m.root.updateMatrixWorld(true);
      for (const [b, k] of [[rp.sp2, 0.3], [rp.sp3, 0.35], [rp.neck, 0.35]]) {
        if (!b) continue;
        rotateBoneAboutSide(b, m.root, rp.twist * k, 0, 1, 0);
        b.updateMatrixWorld(true);
      }
    }
    // ragdollista ylösnousu: animaation asento sekoittuu nuken viimeisestä asennosta
    if (this.getup) {
      const G = this.getup;
      G.t += dt;
      const u = Math.min(1, G.t / G.dur), e = u * u * (3 - 2 * u);
      for (const [b, q] of G.q) { _q.copy(b.quaternion); b.quaternion.copy(q).slerp(_q, e); }
      G.hip.position.lerpVectors(G.hp, _v3.copy(G.hip.position), e);
      if (u >= 1) this.getup = null;
    }
    // Uinti: kämmenet ja nilkat ratoihinsa käänteiskinematiikalla (src/swim.js), viimeisenä muiden asentojen päälle
    if ((rp.swimW || 0) > 0.01) {
      rp.swAnkle ||= (b, ang) => { rotateBoneAboutSide(b, m.root, ang); b.updateMatrixWorld(true); };
      m.root.updateMatrixWorld(true);
      swimLimbs(rp, this.facing, rp.swimW);
    }
    if (rp.wipeW > 0.001) { m.root.updateMatrixWorld(true); wipeFace(rp, this.facing, rp.wipeW, rp.wipeS); }
    // Lähitaistelu nyrkein (src/fight.js): nyrkkeilyasento lyönnin jälkeen hetken, suojaus nopeasti kädet kasvoille
    const fighting = this.unarmed && !this.swimming && this.alive && !(this.knockT > 0) && this.swingT < 0;
    // Painot ajastettuina ja pehmeästi (smoothstep): liike alkaa ja päättyy levosta. Eksponentiaalinen lähestyminen
    // heitti käden ensimmäisessä kuvassa 25 cm (nykäys suojan alussa).
    const ramp = (p, on, up, down) => Math.min(1, Math.max(0, (p || 0) + (on ? dt / up : -dt / down)));
    const sm = (x) => x * x * (3 - 2 * x);
    rp.guardP = ramp(rp.guardP, fighting && (this.fightT > 0 || this.punch), 0.3, 0.6);   // asento häipyy iskun jälkeen
    rp.blockP = ramp(rp.blockP, this.blocking, 0.27, 0.4);
    rp.guardW = sm(rp.guardP); rp.blockW = sm(rp.blockP);
    // Taisteluhengitys: syvempi ja tiheämpi kuin levossa, kiihtyy kun kestävyys on vähissä (rinta ja hartiat nousevat,
    // kädet seuraavat hartioita)
    const exert = 1 - this.stamina / this.maxSt;
    rp.fBreathPh = ((rp.fBreathPh || 0) + dt * 2 * Math.PI / (2.6 - 1.2 * exert)) % (2 * Math.PI);
    rp.fBreath = Math.sin(rp.fBreathPh) * (0.8 + 0.4 * exert);
    rp.flinch = Math.max(0, (rp.flinch || 0) - dt * 3.5);
    // uimaan mentäessä taisteluasennot häipyvät uinnin alle (ei hyppäystä vedenrajassa)
    const dry = 1 - (rp.swimW || 0);
    const P = this.punch && !this.swimming ? this.punch : null;
    const rot = (b, a, x, y, z) => rotateBoneAboutSide(b, m.root, a, x, y, z);
    if (dry > 0.01 && (rp.guardW > 0.01 || rp.blockW > 0.01 || P)) {
      m.root.updateMatrixWorld(true);
      rp.fFacing = this.facing;
      fightBody(rp, rot, rp.guardW * (1 - rp.blockW) * dry, rp.blockW * dry, P, this.time);
      m.root.updateMatrixWorld(true);
      fightArms(rp, this.facing, rp.guardW * dry, rp.blockW * dry, P, this.time, rp.flinch);   // paino max(asento, suoja): ei notkahdusta siirtymässä
    }
    // Kirveen (ja muiden varrellisten) heilautus: vartalo, oikea käsi kaarella ja vasen tasapainona (src/axe.js)
    if (this.swingT >= 0 && dry > 0.01) {
      m.root.updateMatrixWorld(true);
      swingBody(rp, rot, this.swingT, this.swingMir, this.facing);
      m.root.updateMatrixWorld(true);
      bones(rp);   // käsien ja pään luut haetaan kerran
      swingArms(rp, this.facing, this.swingT, rp.fHand?.[1], rp.fHand?.[0], this.swingMir);
    } else restoreTools(rp);   // keskeytynyt peilattu isku: kirves takaisin oikeaan käteen
    // Esine kädessä: kirves näkyy oikeassa kädessä, ja oikea käsi puristaa vartta
    const held = this.heldItem;
    const tool = SWING_ITEMS.includes(held) && !this.swimming;
    rp.holdP = ramp(rp.holdP, tool, 0.15, 0.2);
    const mk = HELD_MODELS[held];
    if (mk && !rp.tools?.[held]) { let h = null; rp.model.traverse((o) => { if (!h && o.isBone && o.name.endsWith('_hand_r')) h = o; }); if (h) attachTool(rp, h, held, mk); }
    if (rp.tools) for (const k in rp.tools) rp.tools[k].visible = k === held && !this.swimming;
    const fw = Math.max(rp.guardW, rp.blockW * 0.85) * dry;
    const sw = this.swingT >= 0 && !this.swimming ? swingPhase(this.swingT).wL : 0;   // heilautuksessa myös vasen puristaa vartta (päästää irti palautuksessa)
    fists(rp, [Math.max(fw, sw), Math.max(fw, sm(rp.holdP) * 0.9)]);
    // olkapään iho ei kierry ohueksi, kun käsiä ohjataan IK:lla (nyrkkeily, suoja, heilautus)
    twistSplit(rp, Math.max(sw, (rp.guardW || 0) * dry, (rp.blockW || 0) * dry, this.punch ? 1 : 0));
  }
}
