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
const GRAV = 25, H = 1 / 60, ITER = 10, JOINT_DAMP = 0.9;
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
const _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), _e3 = new THREE.Vector3(), _e4 = new THREE.Vector3(), _e5 = new THREE.Vector3();
const _h1 = new THREE.Vector3(), _h2 = new THREE.Vector3(), _h3 = new THREE.Vector3(), _h4 = new THREE.Vector3(), _h5 = new THREE.Vector3();
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _sc = new THREE.Vector3(), _so = new THREE.Vector3(), _sr = new THREE.Vector3(), _sd = new THREE.Vector3(), _sq = new THREE.Quaternion();
const TWIST_MAX = 1.2;   // raajan suurin kierto oman akselinsa ympäri vanhempaan nähden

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
    this.T = opts.terrain; this.off = opts.off || {}; this.water = opts.waterLevel ?? -Infinity;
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
    // Jäykät osat (lantio, rintakehä) pidetään muodossaan muodon sovituksella: ryhmän kierto lepoasennosta
    // haetaan kaikista pisteistä ja seurataan edellisestä kuvasta (ei voi kääntyä peilikuvaksi), ja pisteet
    // vedetään takaisin lepomuotoon. Pelkät etäisyydet eivät riitä: rintakehän pisteet ovat lähes samassa
    // tasossa (olkapäät ja rintaranka melkein suoralla), jolloin kaula pääsi kääntyilemään hartialinjan ympäri.
    this.gq = this.groups.map(() => new THREE.Quaternion());
    this.gr = this.groups.map((g) => { const c = new THREE.Vector3(); g.forEach((i) => c.add(this.x[i])); c.multiplyScalar(1 / g.length); return g.map((i) => this.x[i].clone().sub(c)); });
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
    this.saved = []; model.traverse((o) => { if (o.isBone) this.saved.push([o, o.quaternion.clone(), o.position.clone(), o.scale.clone()]); });
    // törmäyskapselit (raajat eivät mene toistensa eivätkä vartalon läpi): [a, b, säde]
    const cap = (a, b, r) => [I(a), I(b), r];
    const C2 = this.caps = [cap('hip', 'spine_03', 0.13), cap('spine_03', 'neck', 0.12), cap('head', 'head_end', 0.1),
      cap('upperarm_l', 'lowerarm_l', 0.05), cap('lowerarm_l', 'hand_l', 0.042), cap('upperarm_r', 'lowerarm_r', 0.05), cap('lowerarm_r', 'hand_r', 0.042),
      cap('upperleg_l', 'lowerleg_l', 0.065), cap('lowerleg_l', 'foot_l', 0.05), cap('upperleg_r', 'lowerleg_r', 0.065), cap('lowerleg_r', 'foot_r', 0.05)];
    const TORSO = [0, 1], attached = { 3: [1], 5: [1], 7: [0], 9: [0], 2: [1] };   // olkavarsi kiinni rinnassa, reisi lantiossa, pää kaulassa
    this.capPairs = [];
    for (let i = 0; i < C2.length; i++) for (let j = i + 1; j < C2.length; j++) {
      const A = C2[i], B = C2[j];
      if (A[0] === B[0] || A[0] === B[1] || A[1] === B[0] || A[1] === B[1]) continue;   // yhteinen nivel
      if (TORSO.includes(i) && TORSO.includes(j)) continue;
      if ((attached[j] || []).includes(i) || (attached[i] || []).includes(j)) continue;
      this.capPairs.push([i, j]);
    }
    // kiertorajat: rintakehän pisteet lantion kannassa, pään pisteet rinnan kannassa (selkä ja kaula eivät kierry mihin sattuu)
    const F0i = this.F0.map((F) => F.clone().invert());
    const rel = (k, base, g) => [I(k), I(base), g, this.x[I(k)].clone().sub(this.x[I(base)]).applyQuaternion(F0i[g])];
    this.angLim = [[...rel('neck', 'hip', 0), 0.2], [...rel('upperarm_l', 'hip', 0), 0.2], [...rel('upperarm_r', 'hip', 0), 0.2],
      [...rel('head_end', 'neck', 1), 0.12], [...rel('head', 'neck', 1), 0.07]];
    this.acc = 0; this.t = 0; this.groundT = 0; this.restT = 0; this.impact = 0; this.hitV = 0;
    this.lift();
  }
  restore() { for (const [o, q, p, sc] of this.saved) { o.quaternion.copy(q); o.position.copy(p); o.scale.copy(sc); } }
  // tappava isku: nivelrajat pettävät (raajat vääntyvät mihin sattuu), raajat saavat sätkäyksen
  break() {
    this.off = { hinge: 1, cone: 1, ang: 1 };
    for (const c of this.cons) if (c[2] < c[3]) c[2] *= 0.35;   // liikealueiden alarajat löystyvät: raajat taittuvat myttyyn
    const I = this.idx;
    for (const n of ['lowerarm_l', 'hand_l', 'lowerarm_r', 'hand_r', 'lowerleg_l', 'foot_l', 'lowerleg_r', 'foot_r']) {
      _v.set(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5).multiplyScalar(9 * H);
      this.p[I[n]].sub(_v);
    }
    this.restT = 0;
  }
  // pää irtoaa: kaulan rajoitteet pois, pää saa vauhtia ylös ja sivulle
  detachHead() {
    const I = this.idx, H2 = [I.head, I.head_end];
    const inHead = (i) => H2.includes(i);
    this.cons = this.cons.filter(([a, b]) => inHead(a) === inHead(b));
    this.angLim = this.angLim.filter(([k]) => !inHead(k));
    this.capPairs.push([0, 2], [1, 2]);
    const a = Math.random() * Math.PI * 2;
    _v.set(Math.cos(a) * 4.5, 7 + Math.random() * 3, Math.sin(a) * 4.5).multiplyScalar(H);
    for (const i of H2) this.p[i].copy(this.x[i]).sub(_v);
    this.p[I.head_end].x += (Math.random() - 0.5) * 0.04;   // pyörimään
    this.headOff = true; this.restT = 0;
  }
  lift() {   // ei aloiteta maan sisältä
    let d = 0;
    this.x.forEach((x, i) => { d = Math.max(d, this.T.height(x.x, x.z) + this.r[i] - x.y); });
    if (d > 0) { this.x.forEach((x) => { x.y += d; }); this.p.forEach((p) => { p.y += d; }); }
  }
  get pelvis() { return this.x[this.idx.hip]; }
  velOf(i) { return _v.subVectors(this.x[i], this.p[i]).multiplyScalar(1 / H); }
  step(dt) {
    this.acc = Math.min(this.acc + dt, H * 4);
    while (this.acc >= H) {
      this.acc -= H;
      if (this.restT > 0.5) { this.groundT += H; continue; }   // levossa: nukke jää paikalleen (ei pientä tärinää)
      this.sub();
    }
    this.t += dt;
  }
  sub() {
    const X = this.x, P = this.p, n = X.length;
    let contact = false, maxV = 0, hitV = 0;
    const touch = this.touch || (this.touch = new Uint8Array(n)); touch.fill(0);
    for (let i = 0; i < n; i++) {
      const x = X[i], p = P[i];
      let vx = x.x - p.x, vy = x.y - p.y, vz = x.z - p.z;
      let ay = -GRAV, damp = 0.999;
      if (x.y < this.water) { ay += GRAV * 1.15 * Math.min(1, (this.water - x.y) / 0.2); damp = 0.94; }   // kelluu ja hidastuu vedessä
      p.copy(x);
      x.x += vx * damp; x.y += vy * damp + ay * H * H; x.z += vz * damp;
    }
    const I = this.idx;
    for (let it = 0; it < ITER; it++) {
      this.lengths();
      // vartalon kannat tämän kierroksen asennosta
      this.match(0); this.match(1);
      const Fp = this.frame(0, _qa), Fc = this.frame(1, _qb);
      const upP = _e1.subVectors(X[I.spine_03], X[I.hip]).normalize(), fP = _e2.copy(this.fwLocal[0]).applyQuaternion(Fp);
      fP.addScaledVector(upP, -fP.dot(upP)).normalize();
      const upC = _e3.subVectors(X[I.neck], X[I.spine_03]).normalize(), fC = _e4.copy(this.fwLocal[1]).applyQuaternion(Fc);
      fC.addScaledVector(upC, -fC.dot(upC)).normalize();
      // selän ja kaulan kierto- ja taivutusraja
      if (!this.off.ang) for (const [k, base, g, r0, tol] of this.angLim) {
        const tgt = _v.copy(r0).applyQuaternion(g ? Fc : Fp).add(X[base]);
        _w.subVectors(tgt, X[k]); const d = _w.length();
        if (d > tol) { _w.multiplyScalar((d - tol) / d * 0.25); X[k].add(_w); X[base].sub(_w); }
      }
      // lonkka ja olkapää: liikealue kartiona; polvi ja kyynärpää saranoina
      if (!this.off.cone) this.cone(I.hip, I.upperleg_l, I.lowerleg_l, upP, fP, { back: -0.42, up: 0.55, out: 0.72, inn: -0.28 });
      if (!this.off.cone) this.cone(I.hip, I.upperleg_r, I.lowerleg_r, upP, fP, { back: -0.42, up: 0.55, out: 0.72, inn: -0.28 });
      if (!this.off.cone) this.cone(I.spine_03, I.upperarm_l, I.lowerarm_l, upC, fC, { back: -0.7, up: 2, out: 2, inn: -0.5 });
      if (!this.off.cone) this.cone(I.spine_03, I.upperarm_r, I.lowerarm_r, upC, fC, { back: -0.7, up: 2, out: 2, inn: -0.5 });
      _e5.crossVectors(upP, fP);
      if (!this.off.hinge) this.hinge(I.upperleg_l, I.lowerleg_l, I.foot_l, _e5, 2.45, true); if (!this.off.hinge) this.hinge(I.upperleg_r, I.lowerleg_r, I.foot_r, _e5, 2.45, true);
      _e5.crossVectors(fC, upC);
      if (!this.off.hinge) this.hinge(I.upperarm_l, I.lowerarm_l, I.hand_l, _e5, 2.55, false); if (!this.off.hinge) this.hinge(I.upperarm_r, I.lowerarm_r, I.hand_r, _e5, 2.55, false);
      // raajat eivät mene toistensa läpi
      if (!this.off.caps) for (const [i, j] of this.capPairs) this.capsule(this.caps[i], this.caps[j]);
      // luiden pituudet viimeisenä, jotta kulmakorjaukset eivät venytä luita
      this.lengths();
      // maa
      for (let i = 0; i < n; i++) {
        const x = X[i], g = this.T.height(x.x, x.z) + this.r[i];
        if (x.y < g) {
          if (it === 0) { const vy = (x.y - P[i].y) / H; hitV = Math.min(hitV, vy); }
          x.y = g; contact = true; touch[i] = 1;
          if (P[i].y > x.y) P[i].y = x.y;   // ei pomppua
        }
      }
    }
    // kitka kerran askeleessa: maata koskettavien pisteiden vaakanopeus hiipuu
    for (let i = 0; i < n; i++) if (touch[i]) { P[i].x = X[i].x - (X[i].x - P[i].x) * 0.7; P[i].z = X[i].z - (X[i].z - P[i].z) * 0.7; }
    // nivelkitka: raajojen liike koko kehon liikkeeseen nähden vaimenee (lihakset ja nivelet eivät ole kitkattomia);
    // lisäksi suurin nopeus rajataan, jotteivät ristiriitaiset rajoitteet pääse syöttämään liikettä
    const vc = _v.set(0, 0, 0), free = this.headOff ? [this.idx.head, this.idx.head_end] : [];
    for (let i = 0; i < n; i++) if (!free.includes(i)) vc.add(_w.subVectors(X[i], P[i]));
    vc.multiplyScalar(1 / (n - free.length));
    const vmax = 20 * H;
    for (let i = 0; i < n; i++) {
      if (free.includes(i)) continue;   // irronnut pää lentää vapaasti
      const d = _w.subVectors(X[i], P[i]).sub(vc).multiplyScalar(JOINT_DAMP);
      const l = d.length(); if (l > vmax) d.multiplyScalar(vmax / l);   // vain raajojen liike kehoon nähden rajataan (putoamisnopeus ei)
      P[i].subVectors(X[i], d.add(vc));
    }
    for (let i = 0; i < n; i++) maxV = Math.max(maxV, X[i].distanceTo(P[i]) / H);
    if (contact) { if (!this.groundT) this.hitV = Math.min(this.hitV, hitV); this.groundT += H; }
    this.restT = maxV < 0.35 && contact ? this.restT + H : 0;
    this.maxV = maxV;
  }
  // ryhmän asentokanta = kierto lepoasennosta * lepokanta
  frame(g, out) { return out.copy(this.gq[g]).multiply(this.F0[g]); }
  // muodon sovitus (Müller ym. 2016: kierto iteratiivisesti edellisestä arviosta) ja pisteet jäykkään muotoon
  match(g) {
    const X = this.x, G = this.groups[g], R0 = this.gr[g], q = this.gq[g], c = _sc.set(0, 0, 0);
    for (const i of G) c.add(X[i]);
    c.multiplyScalar(1 / G.length);
    for (let it = 0; it < 4; it++) {
      const om = _so.set(0, 0, 0); let den = 0;
      for (let k = 0; k < G.length; k++) {
        const r = _sr.copy(R0[k]).applyQuaternion(q), d = _sd.subVectors(X[G[k]], c);
        om.add(r.cross(d)); den += _sr.copy(R0[k]).applyQuaternion(q).dot(d);
      }
      om.multiplyScalar(1 / (Math.abs(den) + 1e-9));
      const a = om.length(); if (a < 1e-6) break;
      q.premultiply(_sq.setFromAxisAngle(om.multiplyScalar(1 / a), Math.min(a, 1))).normalize();
    }
    for (let k = 0; k < G.length; k++) X[G[k]].copy(R0[k]).applyQuaternion(q).add(c);
  }
  lengths() {
    const X = this.x;
    for (const [a, b, mn, mx] of this.cons) {
      const A = X[a], B = X[b];
      _v.subVectors(B, A); const L = _v.length() || 1e-6;
      const tgt = L < mn ? mn : L > mx ? mx : L;
      if (tgt === L) continue;
      _v.multiplyScalar((L - tgt) / L * 0.5);
      A.add(_v); B.sub(_v);
    }
  }
  // sarana: distaalisegmentti (b->c) proksimaalisen (a->b) suhteen kulmaan [0, max] taivutusakselin ax ympäri.
  // Polvessa myös taso pakotetaan (ei sivuttaista taipumista), kyynärpäässä vain väärään suuntaan taipuminen estetään.
  hinge(a, b, c, ax, max, planar) {
    const A = this.x[a], B = this.x[b], Cc = this.x[c];
    const t = _h1.subVectors(B, A).normalize(), s = _h2.subVectors(Cc, B); const L = s.length() || 1e-6; s.multiplyScalar(1 / L);
    const h = _h3.copy(ax).addScaledVector(t, -ax.dot(t)); const hl = h.length();
    if (hl < 0.3) return;   // akseli kulkee lähes luun suuntaan: ei määritelty
    h.multiplyScalar(1 / hl);
    const side = s.dot(h);
    const sp = _h4.copy(s).addScaledVector(h, -side);
    const bt = _h5.crossVectors(h, t);   // taivutuksen suunta
    let th = Math.atan2(sp.dot(bt), sp.dot(t));
    const ok = th >= 0 && th <= max;
    if (ok && !planar) return;
    th = Math.max(0, Math.min(max, th));
    const k = planar && ok ? 0.3 : 0.5;
    const nd = _h4.copy(t).multiplyScalar(Math.cos(th)).addScaledVector(bt, Math.sin(th));
    if (!planar) nd.addScaledVector(h, side).normalize();
    _v.copy(B).addScaledVector(nd, L).sub(Cc).multiplyScalar(k);
    Cc.addScaledVector(_v, 0.6); B.addScaledVector(_v, -0.4);   // korjaus jaetaan nivelen molemmille puolille
  }
  // kartio: luun suunta (j->k) nivelen kannassa (ylös, eteen, ulos) rajattu: taakse >= back, ylös <= up, ulos <= out, sisään >= inn
  cone(base, j, k, up, fw, L) {
    const J = this.x[j], K = this.x[k];
    const out = _h1.subVectors(J, this.x[base]); out.addScaledVector(up, -out.dot(up)).addScaledVector(fw, -out.dot(fw)).normalize();
    const d = _h2.subVectors(K, J); const len = d.length() || 1e-6; d.multiplyScalar(1 / len);
    let f = d.dot(fw), u = d.dot(up), o = d.dot(out);
    if (f >= L.back && u <= L.up && o <= L.out && o >= L.inn) return;
    f = Math.max(L.back, f); u = Math.min(L.up, u); o = Math.max(L.inn, Math.min(L.out, o));
    const nd = _h3.copy(fw).multiplyScalar(f).addScaledVector(up, u).addScaledVector(out, o).normalize();
    _v.copy(J).addScaledVector(nd, len).sub(K).multiplyScalar(0.5);
    K.addScaledVector(_v, 0.6); J.addScaledVector(_v, -0.4);
  }
  // kapselien välinen törmäys: lähimmät pisteet janoilla erilleen, korjaus jaetaan päätepisteille
  capsule(ca, cb) {
    const X = this.x, A = X[ca[0]], B = X[ca[1]], Cp = X[cb[0]], D = X[cb[1]], R = ca[2] + cb[2];
    const d1 = _h1.subVectors(B, A), d2 = _h2.subVectors(D, Cp), r = _h3.subVectors(A, Cp);
    const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b;
    let s = den > 1e-8 ? Math.max(0, Math.min(1, (b * f - c * e) / den)) : 0;
    let t = (b * s + f) / e;
    if (t < 0) { t = 0; s = Math.max(0, Math.min(1, -c / a)); } else if (t > 1) { t = 1; s = Math.max(0, Math.min(1, (b - c) / a)); }
    const p1 = _h4.copy(A).addScaledVector(d1, s), p2 = _h5.copy(Cp).addScaledVector(d2, t);
    const n = p1.sub(p2); const dist = n.length();
    if (dist >= R || dist < 1e-6) return;
    n.multiplyScalar((R - dist) / dist);
    const w = 1 / ((1 - s) ** 2 + s * s + (1 - t) ** 2 + t * t);
    A.addScaledVector(n, (1 - s) * w); B.addScaledVector(n, s * w);
    Cp.addScaledVector(n, -(1 - t) * w); D.addScaledVector(n, -t * w);
  }
  // luut pisteiden mukaan
  apply() {
    const X = this.x;
    for (const e of this.drive) {
      if (e.g !== undefined) {
        _q.copy(this.gq[e.g]);
        e.D.copy(_q); e.T.copy(_q).multiply(e.Q0);
      } else {
        // Luun suunta tulee hiukkasista, mutta kierto oman akselin ympäri ei. Ennen kierto laskettiin joka kuva
        // lyhimmällä kaarella vanhemmasta, mikä hyppää jopa ~180° kun raaja osoittaa lähes lepoasentoa vastaan
        // (esim. käsi pään yli) -> raajat "sätkivät". Nyt kierto seurataan edellisestä kuvasta pienimmällä
        // kääntöllä, ja oma kierto vanhempaan nähden vedetään hitaasti kohti nollaa (rajattuna ±1,2 rad).
        const par = this.byName[e.par];
        const D = par ? par.D : _q.identity(), d = _w.subVectors(X[e.b], X[e.a]).normalize();
        if (!e.init) { e.init = true; e.D.copy(_q2.setFromUnitVectors(_v.copy(e.d0).applyQuaternion(D), d)).multiply(D); }
        else {
          e.D.premultiply(_q2.setFromUnitVectors(_v.copy(e.d0).applyQuaternion(e.D), d)).normalize();
          const r = _q3.copy(D).invert().multiply(e.D), a = e.d0, vd = r.x * a.x + r.y * a.y + r.z * a.z;
          if (Math.hypot(r.w, vd) > 0.25) {   // kierron erottelu on epävakaa, kun raaja on lähes lepoasennon vastainen
            let th = 2 * Math.atan2(vd, r.w); if (th > Math.PI) th -= 2 * Math.PI; else if (th < -Math.PI) th += 2 * Math.PI;
            const tgt = Math.max(-TWIST_MAX, Math.min(TWIST_MAX, th * 0.92));
            e.D.multiply(_q3.setFromAxisAngle(a, tgt - th));
          }
        }
        e.T.copy(e.D).multiply(e.Q0);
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
    const f = this.fwLocal[0].clone().applyQuaternion(this.frame(0, new THREE.Quaternion()));
    return Math.atan2(f.x, f.z);
  }
}
