import * as THREE from 'three';

// Ragdoll: luurangon nivelet pistemassoina (Verlet), luiden pituudet ja vartalon jäykät osat etäisyysrajoitteina,
// nivelten liikealue väljinä etäisyysväleinä ja polvien/kyynärpäiden saranarajoitteina. Maasto ja vesi törmäävät.
// Joka ruudulla luut käännetään pisteiden mukaan (luun suunta = nivelestä seuraavaan, kierto periytyy vanhemmalta).

// [nimi, säde]
const PTS = [
  ['hip', 0.13], ['spine_03', 0.14], ['neck', 0.07], ['head', 0.1], ['head_end', 0.1],
  ['upperarm_l', 0.06], ['lowerarm_l', 0.05], ['hand_l', 0.045], ['middle_01_l', 0.03],
  ['upperarm_r', 0.06], ['lowerarm_r', 0.05], ['hand_r', 0.045], ['middle_01_r', 0.03],
  ['upperleg_l', 0.08], ['lowerleg_l', 0.06], ['foot_l', 0.05], ['ball_l', 0.035],
  ['upperleg_r', 0.08], ['lowerleg_r', 0.06], ['foot_r', 0.05], ['ball_r', 0.035],
];
const GROUPS = [['hip', 'upperleg_l', 'upperleg_r', 'spine_03'], ['spine_03', 'neck', 'upperarm_l', 'upperarm_r'], ['head', 'head_end']];
const SEGS = ['upperarm_l lowerarm_l', 'lowerarm_l hand_l', 'hand_l middle_01_l', 'upperarm_r lowerarm_r', 'lowerarm_r hand_r', 'hand_r middle_01_r',
  'upperleg_l lowerleg_l', 'lowerleg_l foot_l', 'foot_l ball_l', 'upperleg_r lowerleg_r', 'lowerleg_r foot_r', 'foot_r ball_r', 'neck head'];
// liikealueet: [a, b, min, max] lepopituuden kertoimina
const RANGES = [
  ['hip', 'neck', 0.86, 1.01], ['upperarm_l', 'upperleg_l', 0.8, 1.06], ['upperarm_r', 'upperleg_r', 0.8, 1.06],   // selkä taipuu vähän, kiertyy vähän
  ['spine_03', 'head', 0.82, 1.02], ['spine_03', 'head_end', 0.8, 1.03],                                         // kaula
  ['upperarm_l', 'hand_l', 0.3, 1.0], ['upperarm_r', 'hand_r', 0.3, 1.0],                                        // kyynärpää
  ['upperleg_l', 'foot_l', 0.4, 1.0], ['upperleg_r', 'foot_r', 0.4, 1.0],                                        // polvi
  ['lowerarm_l', 'middle_01_l', 0.6, 1.0], ['lowerarm_r', 'middle_01_r', 0.6, 1.0],                              // ranne
  ['lowerleg_l', 'ball_l', 0.8, 1.05], ['lowerleg_r', 'ball_r', 0.8, 1.05],                                      // nilkka
  ['upperleg_l', 'upperleg_r', 0.9, 1.0], ['hip', 'lowerleg_l', 0.5, 1.2], ['hip', 'lowerleg_r', 0.5, 1.2],
];
// ohjatut luut hierarkiajärjestyksessä: [luu, suunnan alku, suunnan loppu, kenen kierrosta periytyy] tai ryhmä
const DRIVE = [
  ['hip', 'G0'], ['spine_03', 'G1'],
  ['neck', 'neck', 'head', 'spine_03'], ['head', 'head', 'head_end', 'neck'],
  ['upperarm_l', 'upperarm_l', 'lowerarm_l', 'spine_03'], ['lowerarm_l', 'lowerarm_l', 'hand_l', 'upperarm_l'], ['hand_l', 'hand_l', 'middle_01_l', 'lowerarm_l'],
  ['upperarm_r', 'upperarm_r', 'lowerarm_r', 'spine_03'], ['lowerarm_r', 'lowerarm_r', 'hand_r', 'upperarm_r'], ['hand_r', 'hand_r', 'middle_01_r', 'lowerarm_r'],
  ['upperleg_l', 'upperleg_l', 'lowerleg_l', 'hip'], ['lowerleg_l', 'lowerleg_l', 'foot_l', 'upperleg_l'], ['foot_l', 'foot_l', 'ball_l', 'lowerleg_l'],
  ['upperleg_r', 'upperleg_r', 'lowerleg_r', 'hip'], ['lowerleg_r', 'lowerleg_r', 'foot_r', 'upperleg_r'], ['foot_r', 'foot_r', 'ball_r', 'lowerleg_r'],
];
const GRAV = 20, H = 1 / 60, ITER = 10;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();

// ryhmän (vähintään 3 pistettä) asentokanta: x = 1.->2., y = 0.->3. kohtisuoraksi, z = x × y
function frameQ(P, g, out) {
  const a = P[g[0]], b = P[g[1]], c = P[g[2]], d = P[g[3]];
  const x = new THREE.Vector3().subVectors(c, b).normalize();
  const y = new THREE.Vector3().subVectors(d, a); y.addScaledVector(x, -y.dot(x)).normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  _m.makeBasis(x, y, z);
  return out.setFromRotationMatrix(_m);
}

export class Ragdoll {
  // model = hahmon luurankomalli (rp.model), forward = hahmon eteenpäin-suunta maailmassa
  constructor(model, opts) {
    this.T = opts.terrain; this.water = opts.waterLevel ?? -Infinity;
    const bones = {};
    model.traverse((o) => { if (o.isBone) { const k = o.name.replace(/^.*_walking_/, ''); bones[k] = o; } });
    this.bones = bones;
    model.updateMatrixWorld(true);
    this.idx = {}; this.x = []; this.p = []; this.r = [];
    PTS.forEach(([n, r], i) => {
      this.idx[n] = i;
      const w = bones[n] ? bones[n].getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
      this.x.push(w); this.p.push(w.clone()); this.r.push(r);
    });
    const I = (n) => this.idx[n];
    // pään yläpiste: head_end voi olla aivan pään luun päällä -> siirretään selvästi irti suunnan saamiseksi
    if (this.x[I('head_end')].distanceTo(this.x[I('head')]) < 0.08) this.x[I('head_end')].copy(this.x[I('head')]).add(_v.subVectors(this.x[I('head')], this.x[I('neck')]).normalize().multiplyScalar(0.18));
    // alkunopeus: lineaarinen + kiertonopeus
    const c = this.x[I('hip')].clone();
    this.x.forEach((x, i) => {
      _v.copy(opts.vel || _w.set(0, 0, 0));
      if (opts.omega) _v.add(_w.crossVectors(opts.omega, new THREE.Vector3().subVectors(x, c)));
      this.p[i].copy(x).addScaledVector(_v, -H);
    });
    // rajoitteet
    const C = this.cons = [];
    const add = (a, b, mn, mx) => { const L = this.x[a].distanceTo(this.x[b]); C.push([a, b, L * mn, L * mx]); };
    for (const g of GROUPS) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) add(I(g[i]), I(g[j]), 1, 1);
    for (const s of SEGS) { const [a, b] = s.split(' '); add(I(a), I(b), 1, 1); }
    for (const [a, b, mn, mx] of RANGES) add(I(a), I(b), mn, mx);
    this.groups = GROUPS.slice(0, 2).map((g) => g.map(I));
    // ryhmien ja luiden alkuasennot
    this.F0 = this.groups.map((g) => frameQ(this.x, g, new THREE.Quaternion()));
    const fw = opts.forward.clone().normalize();
    this.fwLocal = this.F0.map((F) => fw.clone().applyQuaternion(F.clone().invert()));
    this.drive = DRIVE.filter((d) => bones[d[0]]).map((d) => {
      const b = bones[d[0]], Q0 = b.getWorldQuaternion(new THREE.Quaternion());
      const e = { bone: b, name: d[0], Q0, T: Q0.clone(), D: new THREE.Quaternion() };
      if (d[1][0] === 'G') e.g = +d[1][1];
      else { e.a = I(d[1]); e.b = I(d[2]); e.par = d[3]; e.d0 = new THREE.Vector3().subVectors(this.x[e.b], this.x[e.a]).normalize(); }
      return e;
    });
    this.byName = {}; this.drive.forEach((e) => { this.byName[e.name] = e; });
    // muiden luiden paikalliset asennot talteen (palautetaan lopuksi)
    this.saved = []; model.traverse((o) => { if (o.isBone) this.saved.push([o, o.quaternion.clone(), o.position.clone()]); });
    this.acc = 0; this.t = 0; this.groundT = 0; this.restT = 0; this.impact = 0; this.hitV = 0;
    this.lift();
  }
  restore() { for (const [o, q, p] of this.saved) { o.quaternion.copy(q); o.position.copy(p); } }
  lift() {   // ei aloiteta maan sisältä
    let d = 0;
    this.x.forEach((x, i) => { d = Math.max(d, this.T.height(x.x, x.z) + this.r[i] - x.y); });
    if (d > 0) { this.x.forEach((x) => { x.y += d; }); this.p.forEach((p) => { p.y += d; }); }
  }
  get pelvis() { return this.x[this.idx.hip]; }
  velOf(i) { return _v.subVectors(this.x[i], this.p[i]).multiplyScalar(1 / H); }
  step(dt) {
    this.acc = Math.min(this.acc + dt, H * 4);
    while (this.acc >= H) { this.acc -= H; this.sub(); }
    this.t += dt;
  }
  sub() {
    const X = this.x, P = this.p, n = X.length;
    let contact = false, maxV = 0, hitV = 0;
    for (let i = 0; i < n; i++) {
      const x = X[i], p = P[i];
      let vx = x.x - p.x, vy = x.y - p.y, vz = x.z - p.z;
      let ay = -GRAV, damp = 0.999;
      if (x.y < this.water) { ay += GRAV * 1.15 * Math.min(1, (this.water - x.y) / 0.2); damp = 0.94; }   // kelluu ja hidastuu vedessä
      p.copy(x);
      x.x += vx * damp; x.y += vy * damp + ay * H * H; x.z += vz * damp;
    }
    // vartalon etusuunnat saranarajoitteita varten
    const I = this.idx;
    const fP = this.fwLocal[0].clone().applyQuaternion(frameQ(X, this.groups[0], new THREE.Quaternion()));
    const fC = this.fwLocal[1].clone().applyQuaternion(frameQ(X, this.groups[1], new THREE.Quaternion()));
    for (let it = 0; it < ITER; it++) {
      for (const [a, b, mn, mx] of this.cons) {
        const A = X[a], B = X[b];
        _v.subVectors(B, A); const L = _v.length() || 1e-6;
        const tgt = L < mn ? mn : L > mx ? mx : L;
        if (tgt === L) continue;
        _v.multiplyScalar((L - tgt) / L * 0.5);
        A.add(_v); B.sub(_v);
      }
      // polvi taipuu vain eteen, kyynärpää vain taakse (ei yliojennusta väärään suuntaan)
      this.hinge(I.upperleg_l, I.lowerleg_l, I.foot_l, fP, 1); this.hinge(I.upperleg_r, I.lowerleg_r, I.foot_r, fP, 1);
      this.hinge(I.upperarm_l, I.lowerarm_l, I.hand_l, fC, -1); this.hinge(I.upperarm_r, I.lowerarm_r, I.hand_r, fC, -1);
      // maa
      for (let i = 0; i < n; i++) {
        const x = X[i], g = this.T.height(x.x, x.z) + this.r[i];
        if (x.y < g) {
          if (it === 0) { const vy = (x.y - P[i].y) / H; hitV = Math.min(hitV, vy); }
          x.y = g; contact = true;
          // kitka: vaakanopeus hiipuu maata vasten
          P[i].x = x.x - (x.x - P[i].x) * 0.55; P[i].z = x.z - (x.z - P[i].z) * 0.55;
          if (P[i].y > x.y) P[i].y = x.y;   // ei pomppua
        }
      }
    }
    for (let i = 0; i < n; i++) maxV = Math.max(maxV, X[i].distanceTo(P[i]) / H);
    if (contact) { if (!this.groundT) this.hitV = Math.min(this.hitV, hitV); this.groundT += H; }
    this.restT = maxV < 0.35 && contact ? this.restT + H : 0;
    this.maxV = maxV;
  }
  hinge(a, b, c, fw, sg) {
    const A = this.x[a], B = this.x[b], Cc = this.x[c];
    _w.addVectors(A, Cc).multiplyScalar(0.5);
    _v.subVectors(B, _w);
    const d = _v.dot(fw) * sg;
    if (d < 0.02) B.addScaledVector(fw, (0.02 - d) * sg * 0.5);
  }
  // luut pisteiden mukaan
  apply() {
    const X = this.x;
    for (const e of this.drive) {
      if (e.g !== undefined) {
        frameQ(X, this.groups[e.g], _q).multiply(_q2.copy(this.F0[e.g]).invert());
        e.D.copy(_q); e.T.copy(_q).multiply(e.Q0);
      } else {
        const par = this.byName[e.par];
        const D = par ? par.D : _q.identity();
        const d0 = _v.copy(e.d0).applyQuaternion(D), d = _w.subVectors(X[e.b], X[e.a]).normalize();
        _q2.setFromUnitVectors(d0, d);
        e.D.copy(_q2).multiply(D); e.T.copy(e.D).multiply(e.Q0);
      }
      const b = e.bone;
      b.parent.updateWorldMatrix(true, false);
      b.parent.getWorldQuaternion(_q2);
      b.quaternion.copy(_q2.invert()).multiply(e.T);
      if (e.name === 'hip') b.position.copy(b.parent.worldToLocal(_v.copy(X[this.idx.hip])));
    }
    this.drive[0].bone.updateMatrixWorld(true);
  }
  // vartalon suunta (vaakatasossa) ylösnousua varten
  facing() {
    const f = this.fwLocal[0].clone().applyQuaternion(frameQ(this.x, this.groups[0], new THREE.Quaternion()));
    return Math.atan2(f.x, f.z);
  }
}
