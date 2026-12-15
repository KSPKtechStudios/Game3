// Lähitaistelu ilman työkalua: nyrkkeilyasento, suorat lyönnit (vasen suora ja oikea suora vuorotellen) ja
// epätoivoinen suojaus (kyynärvarret kasvojen edessä, leuka rintaan, selkä köyryssä, kädet tärisevät).
// Kädet viedään kohteisiinsa kahden luun käänteiskinematiikalla (swim.js: ik2) olkapään ja pään suhteen, joten
// nyrkit ovat oikeasti leuan edessä ja lyönti ojentuu suoraan eteen, eivätkä asennot riipu arvatuista nivelkulmista.
import * as THREE from 'three';
import { ik2 } from './swim.js';

export const PUNCH_T = 0.36;    // yhden lyönnin kesto (s)
export const PUNCH_HIT = 0.12;  // osumahetki: käsi lähes suorana

const _H = new THREE.Vector3(), _SL = new THREE.Vector3(), _SR = new THREE.Vector3(), _T = new THREE.Vector3();
const _F = new THREE.Vector3(), _U = new THREE.Vector3(0, 1, 0), _side = new THREE.Vector3(), _pole = new THREE.Vector3();
const ss = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// Lyönnin ojennus 0-1 ajan mukaan: nopea suora ulos, hetki ojennettuna, palautus suojaan
export function punchExt(t) {
  if (t < 0) return 0;
  if (t < PUNCH_HIT) return ss(t / PUNCH_HIT) ** 0.8;
  if (t < PUNCH_HIT + 0.04) return 1;
  return 1 - ss((t - PUNCH_HIT - 0.04) / (PUNCH_T - PUNCH_HIT - 0.04));
}

function bones(rp) {
  if (!rp.fHand) {
    const f = (n) => { let r = null; rp.model.traverse((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; };
    rp.fHand = [f('_hand_l'), f('_hand_r')];
    rp.fHead = f('_head');
    // sormiketjut nyrkkiä varten: [01, 02, 03] kullekin sormelle, peukalo erikseen
    rp.fFing = ['l', 'r'].map((sd) => ['index', 'middle', 'ring', 'pinky', 'thumb'].map((n) => [1, 2, 3].map((i) => f(`_${n}_0${i}_${sd}`))));
  }
  return rp.fHand[0] && rp.fHand[1] && rp.fHead;
}

// Vartalo ennen käsiä: lyönnissä ylävartalo kiertyy lyövän käden mukana (oikea suora enemmän), suojassa selkä
// köyristyy ja leuka painuu. rot(bone, ang, ax, ay, az) = player.js:n rotateBoneAboutSide hahmon juuren suhteen.
export function fightBody(rp, rot, guardW, blockW, punch, t) {
  const e = punch ? punchExt(punch.t) : 0, sgn = punch ? (punch.side ? -1 : 1) : 0;   // side 1 = oikea käsi
  const tw = e * sgn * (punch?.side ? 0.42 : 0.22);
  if (rp.sp2) { rot(rp.sp2, tw * 0.45, 0, 1, 0); rot(rp.sp2, 0.1 * guardW + 0.22 * blockW + 0.06 * e); rp.sp2.updateMatrixWorld(true); }
  if (rp.sp3) { rot(rp.sp3, tw * 0.55, 0, 1, 0); rot(rp.sp3, 0.18 * blockW); rp.sp3.updateMatrixWorld(true); }
  if (rp.neck) {
    // suojassa leuka rintaan ja pää kääntyy hieman sivuun iskun tieltä; nyrkkeilyasennossa katse eteen (kumoaa kiertoa)
    rot(rp.neck, -tw * 0.7 + Math.sin(t * 1.3) * 0.05 * blockW + 0.22 * blockW, 0, 1, 0);
    rot(rp.neck, 0.12 * guardW * (1 - blockW) + 0.3 * blockW - 0.08 * e); rp.neck.updateMatrixWorld(true);
  }
}

// Kädet: w = kokonaispaino (0 = muu animaatio). guardW = nyrkkeilyasento, blockW = suojaus, punch = { t, side }.
export function fightArms(rp, facing, guardW, blockW, punch, t, flinch) {
  const w = Math.max(guardW, blockW, punch ? 1 : 0);
  if (w < 0.01 || !bones(rp)) return;
  const B = rp.runBones, arms = [[B[6], B[7], rp.fHand[0]], [B[8], B[9], rp.fHand[1]]];
  const save = arms.map((a) => a.map((b) => b.quaternion.clone()));
  rp.fHead.getWorldPosition(_H); B[6].getWorldPosition(_SL); B[8].getWorldPosition(_SR);
  _F.set(Math.sin(facing), 0, Math.cos(facing));
  const sideR = new THREE.Vector3().subVectors(_SR, _SL).setY(0).normalize();
  const ext = punch ? punchExt(punch.t) : 0;
  for (let s = 0; s < 2; s++) {
    const [up, lo, hand] = arms[s];
    if (!up || !lo) continue;
    const sg = s ? 1 : -1;                                   // -1 vasen, +1 oikea
    _side.copy(sideR).multiplyScalar(sg);
    const sh = s ? _SR : _SL;
    // nyrkkeilyasento: nyrkit leuan edessä, vasen hieman edempänä; kyynärpäät alhaalla kylkiä vasten
    const gF = s ? 0.25 : 0.33, gS = 0.12, gU = -0.18;
    // suojaus: kyynärvarret pystyssä kasvojen edessä, nyrkit otsan korkeudella lähes yhdessä; tärinä ja säpsähdys
    const tr = Math.sin(t * 37 + s * 2.1) * 0.008 + Math.sin(t * 23 + s) * 0.006;
    const bF = 0.2 - 0.05 * flinch, bS = 0.06, bU = -0.03 + tr;
    let f = gF + (bF - gF) * blockW, so = gS + (bS - gS) * blockW, u = gU + (bU - gU) * blockW;
    _T.copy(_H).addScaledVector(_F, f).addScaledVector(_side, so).addScaledVector(_U, u);
    // kyynärpää: asennossa alas ja hieman ulos, suojassa eteen rinnan eteen (kyynärvarret pystyyn)
    _pole.copy(_side).multiplyScalar(0.45 - 0.3 * blockW).addScaledVector(_U, -1).addScaledVector(_F, 0.1 + 0.9 * blockW);
    let wa = Math.max(guardW, blockW);
    if (punch && punch.side === s) {
      // suora lyönti: nyrkki olkapään korkeudelta suoraan eteen leuan korkeudelle, kyynärpää ulos-alas
      const reach = up.getWorldPosition(_SL.clone()).distanceTo(lo.getWorldPosition(new THREE.Vector3())) * 1.95 + 0.02;
      const P = new THREE.Vector3().copy(sh).addScaledVector(_F, reach).addScaledVector(_side, -0.12 - 0.08 * s).addScaledVector(_U, 0.04);
      _T.lerp(P, ext);
      _pole.lerp(new THREE.Vector3().copy(_side).addScaledVector(_U, -0.7), ext);
      wa = 1;
    }
    ik2(up, lo, hand, _T.clone(), _pole.clone());
    // nyrkki suoraan kyynärvarren jatkeena (ei velttona roikkuvaa eikä taaksepäin taittunutta rannetta)
    hand.quaternion.copy(save[s][2]);
    if (rp.fFing?.[s]?.[1]?.[0]) {
      lo.updateMatrixWorld(true);
      lo.getWorldPosition(_a); hand.getWorldPosition(_b); rp.fFing[s][1][0].getWorldPosition(_T);
      const want = _b.clone().sub(_a).normalize(), cur = _T.sub(_b).normalize();
      _q.setFromUnitVectors(cur, want);
      hand.getWorldQuaternion(_qp); _qp.premultiply(_q);
      const pq = hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      hand.quaternion.copy(pq.multiply(_qp));
    }
    const k = Math.min(1, wa * w / Math.max(w, 1e-3));
    arms[s].forEach((b, i) => { const r = b.quaternion.clone(); b.quaternion.copy(save[s][i]).slerp(r, k); });
    up.updateMatrixWorld(true);
  }
}

// Nyrkki: sormet koukkuun rystyslinjan (etusormen tyvestä pikkusormen tyveen) ympäri, peukalo sormien päälle.
// Sekoittimen ulkopuoliset sormiluut eivät nollaudu joka kuvassa, joten edellisen kuvan käännös perutaan ensin
// (jos luu on yhä siinä asennossa, johon se jätettiin), ettei käyristys kasaannu.
const _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _ax = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const CURL = [1.35, 1.6, 1.1], TCURL = [0.25, 0.7, 0.8];
export function fists(rp, w) {
  if (!rp.fFing) { if (w < 0.01 || !bones(rp)) return; }
  const S = rp.fFistSave || (rp.fFistSave = new Map());
  for (const [b, v] of S) if (b.quaternion.equals(v.post)) b.quaternion.copy(v.pre);
  if (w < 0.01) { S.clear(); return; }
  for (let h = 0; h < 2; h++) {
    const F = rp.fFing[h], hand = rp.fHand[h];
    if (!F[0][0] || !F[3][0]) continue;
    hand.updateMatrixWorld(true);
    F[0][0].getWorldPosition(_a); F[3][0].getWorldPosition(_b);
    const line = new THREE.Vector3().subVectors(_b, _a).normalize();
    for (let fi = 0; fi < 5; fi++) {
      const chain = F[fi], thumb = fi === 4;
      for (let i = 0; i < 3; i++) {
        const bn = chain[i]; if (!bn) continue;
        if (!S.has(bn)) S.set(bn, { pre: new THREE.Quaternion(), post: new THREE.Quaternion() });
        const sv = S.get(bn); sv.pre.copy(bn.quaternion);
        _ax.copy(line).multiplyScalar(h ? 1 : -1);
        if (thumb) { chain[0].parent.getWorldPosition(_a); F[1][0].getWorldPosition(_b); _ax.subVectors(_b, _a).normalize().multiplyScalar(h ? -1 : 1); }
        bn.parent.getWorldQuaternion(_qp).invert();
        _ax.applyQuaternion(_qp).normalize();
        _q.setFromAxisAngle(_ax, (thumb ? TCURL[i] : CURL[i]) * w);
        bn.quaternion.premultiply(_q);
        bn.updateMatrixWorld(true);
        sv.post.copy(bn.quaternion);
      }
    }
  }
}
