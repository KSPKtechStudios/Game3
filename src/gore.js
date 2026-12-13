import * as THREE from 'three';

// Tappava pudotus (huumoria): veri räjähtää, pisarat lentävät ja roiskivat maahan läiskiksi, suolenpätkiä ja
// sisälmyksiä sinkoutuu ympäriinsä ja ne jäävät maahan, ruumiin alle leviää lammikko. Kaikki häipyy hiljalleen.
const GRAV = 20, KEEP = 60, FADE = 8;   // s näkyvissä, s häivytys

// roiskeläiskän tekstuuri: tiheä keskusta, rosoiset reunat, sormimaiset roiskeet ja irtopisarat
function splatTexture(seed) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  let s = seed * 9301 + 49297; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const blob = (cx, cy, r, a) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(120,4,10,${a})`); g.addColorStop(0.7, `rgba(95,0,6,${a})`); g.addColorStop(1, 'rgba(70,0,4,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  };
  for (let i = 0; i < 9; i++) blob(64 + (rnd() - 0.5) * 34, 64 + (rnd() - 0.5) * 34, 14 + rnd() * 20, 0.95);
  for (let i = 0; i < 14; i++) {   // sormet
    const a = rnd() * Math.PI * 2, L = 30 + rnd() * 30;
    for (let k = 0; k < 6; k++) { const t = k / 6; blob(64 + Math.cos(a) * L * t, 64 + Math.sin(a) * L * t, 6 * (1 - t) + 2, 0.9); }
  }
  for (let i = 0; i < 30; i++) { const a = rnd() * Math.PI * 2, L = 40 + rnd() * 22; blob(64 + Math.cos(a) * L, 64 + Math.sin(a) * L, 1.5 + rnd() * 3.5, 0.9); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Gore {
  constructor(scene, terrain) {
    this.scene = scene; this.T = terrain;
    this.texs = [0, 1, 2, 3].map((i) => splatTexture(i + 1));
    this.items = [];   // { obj, t, kind, ... }
    const n = 90;
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8a0410, roughness: 0.25 }), n);
    this.drops.count = 0; this.drops.frustumCulled = false; scene.add(this.drops);
    this.dp = []; this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3();
    this.gutMat = new THREE.MeshStandardMaterial({ color: 0xc8707a, roughness: 0.3, emissive: 0x220006 });
    this.meatMat = new THREE.MeshStandardMaterial({ color: 0x7c1420, roughness: 0.35 });
  }

  // maaston muotoon taipuva läiskä
  decal(x, z, r, grow = 0) {
    const geo = new THREE.PlaneGeometry(2 * r, 2 * r, 6, 6); geo.rotateX(-Math.PI / 2);
    const a = Math.random() * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const lx = P.getX(i), lz = P.getZ(i), wx = x + lx * ca - lz * sa, wz = z + lx * sa + lz * ca;
      P.setXYZ(i, wx - x, this.T.height(wx, wz) + 0.025, wz - z);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ map: this.texs[(Math.random() * 4) | 0], transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const m = new THREE.Mesh(geo, mat); m.position.set(x, 0, z); m.receiveShadow = true; m.renderOrder = 1;
    if (grow) m.scale.setScalar(0.15);
    this.scene.add(m);
    this.items.push({ obj: m, t: 0, kind: 'decal', grow });
  }

  // sisälmys: mutkitteleva suolenpätkä tai lihanpala, lentää ja jää maahan
  piece(x, y, z, gut) {
    let geo;
    if (gut) {
      const pts = [new THREE.Vector3()]; let d = new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
      for (let i = 0; i < 7; i++) { d.applyAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - 0.5) * 2.2); d.y = (Math.random() - 0.5) * 0.4; pts.push(pts[i].clone().addScaledVector(d, 0.09 + Math.random() * 0.06)); }
      geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.03 + Math.random() * 0.012, 6);
      geo.center();
    } else geo = new THREE.DodecahedronGeometry(0.04 + Math.random() * 0.05, 0);
    const m = new THREE.Mesh(geo, gut ? this.gutMat : this.meatMat);
    m.castShadow = true; m.position.set(x, y, z);
    m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    this.scene.add(m);
    const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 5;
    this.items.push({ obj: m, t: 0, kind: 'piece', v: new THREE.Vector3(Math.cos(a) * sp, 4 + Math.random() * 6, Math.sin(a) * sp),
      w: new THREE.Vector3((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18), rest: false, trail: 0 });
  }

  splat(pos, game) {
    const { x, y, z } = pos;
    // veriräjähdys: sumu (hiukkaset) + lentävät pisarat, jotka roiskuvat maahan läiskiksi
    game.particles?.emit(x, y + 0.2, z, 220, 0x9a0812, { speed: 7, up: 7, grav: -16, life: 0.9, spread: 0.5, glow: 0.85 });
    game.particles?.emit(x, y + 0.2, z, 120, 0x5a0006, { speed: 3.5, up: 3, grav: -10, life: 1.4, spread: 0.7, glow: 0.8 });
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 7;
      this.dp.push({ p: new THREE.Vector3(x, y + 0.2, z), v: new THREE.Vector3(Math.cos(a) * sp, 2 + Math.random() * 8, Math.sin(a) * sp), r: 0.02 + Math.random() * 0.035 });
    }
    if (this.dp.length > 90) this.dp.splice(0, this.dp.length - 90);
    this.decal(x, z, 1.1, 1);                         // lammikko leviää ruumiin alle
    for (let i = 0; i < 5; i++) this.decal(x + (Math.random() - 0.5) * 1.6, z + (Math.random() - 0.5) * 1.6, 0.35 + Math.random() * 0.4);
    for (let i = 0; i < 7; i++) this.piece(x, y + 0.25, z, true);
    for (let i = 0; i < 6; i++) this.piece(x, y + 0.25, z, false);
  }

  clear() {
    for (const it of this.items) { this.scene.remove(it.obj); if (it.kind !== 'head') it.obj.geometry.dispose(); if (it.kind === 'decal') it.obj.material.dispose(); }
    this.items = []; this.dp = []; this.drops.count = 0;
  }

  update(dt) {
    if (!this.items.length && !this.dp.length) return;
    // pisarat
    let n = 0;
    for (let i = this.dp.length - 1; i >= 0; i--) {
      const d = this.dp[i];
      d.v.y -= GRAV * dt; d.p.addScaledVector(d.v, dt);
      const g = this.T.height(d.p.x, d.p.z);
      if (d.p.y < g) { if (this.items.length < 160) this.decal(d.p.x, d.p.z, d.r * 4 + Math.random() * 0.12); this.dp.splice(i, 1); continue; }
    }
    for (const d of this.dp) {
      this._s.setScalar(d.r); this._q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.v.clone().normalize());
      this._s.y = d.r * Math.min(3, 1 + d.v.length() * 0.12);   // venyy lentosuuntaan
      this._m.compose(d.p, this._q, this._s); this.drops.setMatrixAt(n++, this._m);
    }
    this.drops.count = n; this.drops.instanceMatrix.needsUpdate = true;
    // sisälmykset ja läiskät
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i], o = it.obj;
      it.t += dt;
      if (it.kind === 'decal' && it.grow) o.scale.setScalar(Math.min(1, 0.15 + 0.85 * (1 - Math.pow(1 - Math.min(1, it.t / 2.5), 2))));
      if (it.kind === 'piece' && !it.rest) {
        it.v.y -= GRAV * dt; o.position.addScaledVector(it.v, dt);
        o.rotation.x += it.w.x * dt; o.rotation.y += it.w.y * dt; o.rotation.z += it.w.z * dt;
        it.trail += dt;
        if (it.trail > 0.06 && this.items.length < 160) { it.trail = 0; this.dp.push({ p: o.position.clone(), v: it.v.clone().multiplyScalar(0.3), r: 0.015 }); }   // pisaroi lentäessään
        const g = this.T.height(o.position.x, o.position.z) + 0.03;
        if (o.position.y < g) {
          o.position.y = g;
          if (Math.abs(it.v.y) < 2.5) { it.rest = true; o.rotation.x *= 0.15; o.rotation.z *= 0.15; this.decal(o.position.x, o.position.z, 0.18 + Math.random() * 0.12); }
          else { it.v.y *= -0.3; it.v.x *= 0.5; it.v.z *= 0.5; it.w.multiplyScalar(0.5); }   // läsähtää ja pomppaa vähän
        }
      }
      if (it.t > KEEP) {
        const f = Math.max(0, 1 - (it.t - KEEP) / FADE);
        if (it.kind === 'decal') o.material.opacity = f; else if (it.kind === 'head') it.bone.scale.setScalar(Math.max(1e-3, it.s0 * f)); else o.scale.setScalar(Math.max(0.001, f));
        if (f <= 0) { this.scene.remove(o); if (it.kind !== 'head') o.geometry.dispose(); if (it.kind === 'decal') o.material.dispose(); this.items.splice(i, 1); }
      }
    }
  }
}
