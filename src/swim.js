// Uinti (uusi): raajojen paikat määritellään ratoina (kämmenet ja nilkat vartalon suhteen) ja nivelet ratkaistaan
// käänteiskinematiikalla (kahden luun IK, kyynärpäät ja polvet osoittavat annettuun suuntaan). Näin raajat kulkevat
// luonnollisia reittejä eikä mikään nivel väänny mahdottomasti.
//
// Kaksi liikettä, joiden välillä liu'utaan nopeuden mukaan:
// - Polkeminen paikallaan: vartalo pystyssä, pää pinnan yllä, kädet sutivat vaakatasossa kahdeksikkoa ja jalat polkevat
//   vuorotellen pyörivää "munavatkainpotkua".
// - Rintauinti liikkuessa: vartalo vaakatasossa; kädet: liuku eteen ojennettuina -> ulkoveto -> sisäveto rinnan alle
//   (kyynärpäät korkealla) -> työntö eteen; jalat: kantapäät pakaraa kohti (polvet alas ja hieman erilleen) ->
//   sammakkopotku ulos ja yhteen -> liuku. Vartalo nousee vedossa hengittämään ja syöksyy potkussa eteen.
import * as THREE from 'three';

const _S = new THREE.Vector3(), _E = new THREE.Vector3(), _W = new THREE.Vector3(), _T = new THREE.Vector3(), _P = new THREE.Vector3();
const _d = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _v = new THREE.Vector3(), _o = new THREE.Vector3();
const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _pqi = new THREE.Quaternion();

// avainkehysten lineaarinen-pehmeä interpolointi; arvot vektoreina [f, s, u]
const sst = (x) => x * x * (3 - 2 * x);
function keys(K, t) {
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) {
    const [t0, a] = K[i - 1], [t1, b] = K[i], u = sst((t - t0) / Math.max(1e-6, t1 - t0));
    return Array.isArray(a) ? a.map((x, j) => x + (b[j] - x) * u) : a + (b - a) * u;
  }
  return K[K.length - 1][1];
}

// Rintauinnin radat (osuus raajan pituudesta eteen f, ulos s, ylös u) olkapäästä / lonkasta
const ARM = [[0, [0.92, -0.3, -0.12]], [0.18, [0.84, 0.34, -0.16]], [0.32, [0.6, 0.32, -0.5]], [0.44, [0.36, -0.18, -0.42]],
  [0.56, [0.62, -0.26, -0.16]], [0.66, [0.92, -0.3, -0.12]], [1, [0.92, -0.3, -0.12]]];
const ARM_UP = [[0, 0.2], [0.14, 0.8], [0.44, 1], [0.56, 0.3], [1, 0.2]];               // kyynärpään suunta: korkealla vedossa
const LEG = [[0, [-0.97, -0.04, -0.06]], [0.46, [-0.97, -0.04, -0.06]], [0.6, [-0.44, 0.18, -0.26]], [0.7, [-0.74, 0.44, -0.24]],
  [0.8, [-0.97, -0.04, -0.06]], [1, [-0.97, -0.04, -0.06]]];
const FLEX = [[0, 0], [0.5, 0], [0.58, 1], [0.74, 1], [0.82, 0], [1, 0]];                // jalkaterä koukussa potkussa
export const PITCH = [[0, 1.5], [0.28, 1.42], [0.44, 1.18], [0.56, 1.24], [0.7, 1.52], [1, 1.5]];   // vartalon kallistus pystystä
const HEAVE = [[0, 0], [0.3, 0.02], [0.44, 0.16], [0.56, 0.1], [0.72, -0.02], [1, 0]];
const NECK = [[0, 0.35], [0.3, 0.6], [0.44, 0.95], [0.56, 0.8], [0.72, 0.4], [1, 0.35]];  // pää nousee hengittämään
const SURGE = [[0, 1.25], [0.18, 0.85], [0.44, 1.2], [0.6, 0.45], [0.72, 1.75], [0.86, 1.4], [1, 1.25]];

// vaiheen eteneminen, vartalon kallistus, nousu ja pään asento (kutsutaan ennen IK:ta)
export function swimBody(rp, dt, hs, t) {
  const want = hs > 0.45 ? 1 : 0;
  rp.swStroke = (rp.swStroke || 0) + (want - (rp.swStroke || 0)) * Math.min(1, dt * 2.2);
  const k = rp.swStroke;
  rp.swPh = ((rp.swPh || 0) + dt * (0.35 + 0.42 * k)) % 1;       // noin 0,77 vetoa/s uidessa
  rp.swT = (rp.swT || 0) + dt;
  const ph = rp.swPh;
  return {
    pitch: 0.18 * (1 - k) + keys(PITCH, ph) * k,
    heave: Math.sin(rp.swT * 2.4) * 0.035 * (1 - k) + keys(HEAVE, ph) * k,
    neck: keys(NECK, ph) * k,
  };
}
export function swimSurge(rp) { const k = rp?.swStroke || 0; return 1 + (keys(SURGE, rp?.swPh || 0) - 1) * k; }
// pystyasennossa hartiat ovat pinnalla, vaakatasossa selkä pinnan tasalla
export function swimDepth(rp) { const k = rp?.swStroke || 0; return -1.42 + 0.42 * k; }

// Kahden luun IK maailmassa: a = ylempi luu (olka/reisi), b = alempi (kyynärvarsi/sääri), c = pää (ranne/nilkka)
function rotateWorld(bone, from, to) {
  _q.setFromUnitVectors(from, to);
  bone.parent.getWorldQuaternion(_pq); _pqi.copy(_pq).invert();
  bone.quaternion.premultiply(_pqi.multiply(_q).multiply(_pq));
  bone.updateMatrixWorld(true);
}
export function ik2(a, b, c, target, pole) {
  a.getWorldPosition(_S); b.getWorldPosition(_E); c.getWorldPosition(_W);
  const la = _S.distanceTo(_E), lb = _E.distanceTo(_W);
  _d.copy(target).sub(_S); const dist = Math.min(Math.max(_d.length(), 0.05), (la + lb) * 0.999); _d.normalize();
  const cosA = (la * la + dist * dist - lb * lb) / (2 * la * dist), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _b.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_b.lengthSq() < 1e-8) _b.set(0, 1, 0); _b.normalize();
  _P.copy(_S).addScaledVector(_d, la * cosA).addScaledVector(_b, la * sinA);           // kyynärpään / polven paikka
  rotateWorld(a, _v.copy(_E).sub(_S).normalize(), _o.copy(_P).sub(_S).normalize());
  b.getWorldPosition(_E); c.getWorldPosition(_W);
  _c.copy(_S).addScaledVector(_d, dist);
  rotateWorld(b, _v.copy(_W).sub(_E).normalize(), _o.copy(_c).sub(_E).normalize());
}

// Raajat: kämmenet ja nilkat ratoihinsa (paino w: 0 = muu animaatio, 1 = uinti)
export function swimLimbs(rp, facing, w) {
  if (w < 0.01) return;
  const B = rp.runBones;
  rp.swHand ||= ['_hand_l', '_hand_r'].map((n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; });
  const F = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing)), U = new THREE.Vector3(0, 1, 0);
  const k = rp.swStroke || 0, ph = rp.swPh || 0, t = rp.swT || 0;
  const save = B.map((b) => b && b.quaternion.clone());
  // IK lähtee aina samasta perusasennosta (luiden kierto ei periydy kävelyn askeleesta -> symmetriset raajat)
  for (let i = 0; i < 10; i++) if (B[i] && rp.runBase[i]) B[i].quaternion.copy(rp.runBase[i]);
  rp.model.updateMatrixWorld(true);
  const sh = [B[6], B[8]].map((b) => b.getWorldPosition(new THREE.Vector3()));
  const hp = [B[0], B[3]].map((b) => b.getWorldPosition(new THREE.Vector3()));
  for (let s = 0; s < 2; s++) {
    // käsi
    const up = B[6 + s * 2], lo = B[7 + s * 2], hand = rp.swHand[s];
    if (up && lo && hand) {
      const side = new THREE.Vector3().subVectors(sh[s], sh[1 - s]).setY(0).normalize();
      const L = up.getWorldPosition(_S).distanceTo(lo.getWorldPosition(_E)) + _E.distanceTo(hand.getWorldPosition(_W));
      const st = keys(ARM, ph);
      const w8 = t * 3.4 + s * Math.PI;                                                  // sutiminen kahdeksikkona
      const tr = [0.5 + 0.1 * Math.sin(w8), 0.4 + 0.14 * Math.sin(2 * w8), -0.34 + 0.05 * Math.cos(w8)];   // rinnan korkeudella pinnan alla
      const f = tr[0] + (st[0] - tr[0]) * k, so = tr[1] + (st[1] - tr[1]) * k, u = tr[2] + (st[2] - tr[2]) * k;
      _T.copy(sh[s]).addScaledVector(F, f * L).addScaledVector(side, so * L).addScaledVector(U, u * L);
      const elU = keys(ARM_UP, ph) * k + 0.1 * (1 - k);
      const pole = new THREE.Vector3().copy(side).addScaledVector(U, elU - 0.4 * (1 - k)).addScaledVector(F, -0.35 * (1 - k));
      ik2(up, lo, hand, _T.clone(), pole);
    }
    // jalka
    const th = B[s * 3], sn = B[s * 3 + 1], ft = B[s * 3 + 2];
    if (th && sn && ft) {
      const side = new THREE.Vector3().subVectors(hp[s], hp[1 - s]).setY(0).normalize();
      const L = th.getWorldPosition(_S).distanceTo(sn.getWorldPosition(_E)) + _E.distanceTo(ft.getWorldPosition(_W));
      const st = keys(LEG, ph);
      const eb = t * 4.2 + s * Math.PI;                                                  // polkeminen vuorotellen
      const tr = [0.12 + 0.16 * Math.cos(eb), 0.32 + 0.08 * Math.sin(eb), -0.78 + 0.1 * Math.sin(eb)];
      const f = tr[0] + (st[0] - tr[0]) * k, so = tr[1] + (st[1] - tr[1]) * k, u = tr[2] + (st[2] - tr[2]) * k;
      _T.copy(hp[s]).addScaledVector(F, f * L).addScaledVector(side, so * L).addScaledVector(U, u * L);
      // polvi: rintauinnissa alas ja hieman ulos, polkiessa eteen ja ulos
      const pole = new THREE.Vector3().copy(side).multiplyScalar(0.6).addScaledVector(U, -0.9 * k).addScaledVector(F, 0.9 - 0.5 * k);
      ik2(th, sn, ft, _T.clone(), pole);
    }
  }
  // nilkat: liu'ussa varpaat ojennettuina, potkussa koukussa
  const fl = keys(FLEX, ph) * k;
  for (const ft of [B[2], B[5]]) if (ft) { rp.swAnkle?.(ft, 0.7 * k - 1.1 * fl + 0.25 * (1 - k)); }
  // sekoitus muun animaation kanssa
  B.forEach((b, i) => { if (b) { const r = b.quaternion.clone(); b.quaternion.copy(save[i]).slerp(r, w); } });
}

// Kasvojen pyyhkäisy (vedestä noustessa): oikea kämmen viedään IK:lla kasvojen eteen ja vedetään otsalta leualle.
// sw = pyyhkäisyn edistyminen 0-1, w = paino. Käytetään samaa IK:ta kuin uinnissa, joten käsi osuu kasvoille
// hahmon asennosta riippumatta (ennen nivelkulmat arvattiin ja käsi pyyhki ilmaa kasvojen sivulla).
const _H = new THREE.Vector3(), _R = new THREE.Vector3(), _Lp = new THREE.Vector3();
export function wipeFace(rp, facing, w, sw) {
  if (w < 0.01) return;
  const B = rp.runBones, up = B[8], lo = B[9];
  rp.swHand ||= ['_hand_l', '_hand_r'].map((n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; });
  if (!rp.wfHead) rp.model.traverse((o) => { if (!rp.wfHead && o.isBone && /_head$/.test(o.name)) rp.wfHead = o; });
  const hand = rp.swHand[1], head = rp.wfHead;
  if (!up || !lo || !hand || !head) return;
  const s0 = up.quaternion.clone(), s1 = lo.quaternion.clone(), s2 = hand.quaternion.clone();
  head.getWorldPosition(_H); up.getWorldPosition(_R); B[6].getWorldPosition(_Lp);
  const F = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing)), U = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3().subVectors(_R, _Lp).setY(0).normalize();          // oikealle
  // ranne kasvojen alla ja edessä (kämmen ja sormet kasvoilla); kulkee otsalta leualle ja hieman sivulle
  _T.copy(_H).addScaledVector(F, 0.16).addScaledVector(side, 0.035 - 0.05 * sw).addScaledVector(U, 0.0 - 0.13 * sw);
  // nosto ja lasku: kohde kulkee käden nykyisestä paikasta kasvoille (ei kiertojen sekoitusta, joka heilautti käden ensin
  // eteen ilmaan); sekoituspaino nousee nopeasti täyteen
  hand.getWorldPosition(_W);
  const e = w * w * (3 - 2 * w);
  _T.lerpVectors(_W.addScaledVector(F, 0.12 * Math.sin(e * Math.PI)), _T, e);
  const pole = new THREE.Vector3().copy(side).multiplyScalar(0.7).addScaledVector(U, -1).addScaledVector(F, 0.15);
  ik2(up, lo, hand, _T.clone(), pole);
  w = Math.min(1, w * 5);
  // kämmen kohti kasvoja: sormet ylös ja hieman sisään
  hand.getWorldPosition(_W);
  const fingers = new THREE.Vector3().copy(U).multiplyScalar(0.9).addScaledVector(side, -0.35).addScaledVector(F, -0.15).normalize();
  rp.wfTip ||= hand.children.find((c) => c.isBone) || null;
  if (rp.wfTip) { rp.wfTip.getWorldPosition(_E); rotateWorld(hand, _v.copy(_E).sub(_W).normalize(), fingers); }
  for (const [b, s] of [[up, s0], [lo, s1], [hand, s2]]) { const r = b.quaternion.clone(); b.quaternion.copy(s).slerp(r, w); }
  up.updateMatrixWorld(true);
}
