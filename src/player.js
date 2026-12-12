// Pelaajahahmo: palikkamalli, animaatiot ja liikkumisen fysiikka.
import * as THREE from 'three';
import { WATER_LEVEL, WORLD_RADIUS } from './terrain.js';
import { PLAYER_TEX } from './textures.js';
import { playerModel, playerRP } from './models.js';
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
  // Kirves oikeassa kädessä
  const axe = new THREE.Group();
  axe.position.set(0, -0.6, 0.03);
  armR.add(axe);
  M(new THREE.CylinderGeometry(0.025, 0.03, 0.78, 6), mats.wood, 0, 0, 0.25, axe).rotation.x = Math.PI / 2;
  M(new THREE.BoxGeometry(0.04, 0.22, 0.14), mats.iron, 0, 0.08, 0.6, axe);
  M(new THREE.BoxGeometry(0.045, 0.06, 0.1), mats.iron, 0, -0.04, 0.62, axe);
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
  model.scale.setScalar(1.06);   // pidempi, noin 1,98 m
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
  // Kirves oikeaan käteen: asetetaan maailmaan lepoasennossa ja liitetään käden luuhun
  const hand = bone('_hand_r');
  const axe = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x6a4a2c }), iron = new THREE.MeshLambertMaterial({ color: 0xa6acb4 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.78, 6), wood);
  handle.rotation.x = Math.PI / 2; handle.position.z = 0.22; axe.add(handle);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.16), iron);
  head.position.set(0, 0.06, 0.58); axe.add(head);
  for (const m of axe.children) m.castShadow = true;
  if (hand) { hand.getWorldPosition(a); axe.position.copy(a).add(new THREE.Vector3(0, -0.04, 0.02)); model.add(axe); model.updateMatrixWorld(true); hand.attach(axe); }
  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.y = 0.9;
  model.position.y = -0.9;
  inner.add(model);
  root.add(inner);
  return { root, inner, rp: { model, mixer, action, dur, idleT, upR: bone('_upperarm_r'), loR: bone('_lowerarm_r'), head: bone('_head'),
    upL: bone('_upperarm_l'), sp2: bone('_spine_02'), sp3: bone('_spine_03'), neck: bone('_neck'),
    shL: bone('_shoulder_l'), shR: bone('_shoulder_r'), loL: bone('_lowerarm_l'), legs, legBind, legMean, legKind, arms, armMean,
    hip, hipMean, idleW: 1, runW: 0, look: { yaw: 0, pitch: 0, ty: 0, tp: 0, next: 0 } } };
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _ax = new THREE.Vector3();
// Kierretään luuta hahmon omaan sivuttaisakseliin nähden (riippumatta riggauksen luukohtaisista akseleista)
function rotateBoneAboutSide(boneObj, rootObj, angle, ax = 1, ay = 0, az = 0) {
  rootObj.getWorldQuaternion(_q);
  _ax.set(ax, ay, az).applyQuaternion(_q);
  boneObj.parent.getWorldQuaternion(_q2);
  const qWorld = new THREE.Quaternion().setFromAxisAngle(_ax, angle);
  const qLocal = _q2.clone().invert().multiply(qWorld).multiply(_q2);
  boneObj.quaternion.premultiply(qLocal);
}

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
    this.time = 0;
    this.alive = true;
  }

  damage(amount, game) {
    if (!this.alive || game.dev?.god) return;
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

    let ix = (input.down('KeyD') ? 1 : 0) - (input.down('KeyA') ? 1 : 0);
    let iz = (input.down('KeyW') ? 1 : 0) - (input.down('KeyS') ? 1 : 0);
    let analog = 1;
    if (!ix && !iz && input.moveMag > 0) { ix = input.moveX; iz = input.moveZ; analog = 0.3 + 0.7 * input.moveMag; }   // kosketustatti
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    let mx = fx * iz + rx * ix, mz = fz * iz + rz * ix;
    const len = Math.hypot(mx, mz);
    if (len > 0) { mx /= len; mz /= len; }

    const ground = T.height(pos.x, pos.z);
    const depth = WATER_LEVEL - ground;
    this.swimming = depth > 1.3 && pos.y < WATER_LEVEL - 0.6;
    const ahti = game.blessed.has('ahti');

    let speed = 3.6;
    const sprinting = input.down('ShiftLeft') && len > 0 && this.stamina > 0 && !this.swimming;
    if (sprinting) { speed = 8.2; this.stamina -= 18 * dt; this.stDelay = 1; }
    if (this.swimming) {
      speed = ahti ? 6 : 2.8;
      if (!ahti && len > 0) { this.stamina -= 6 * dt; this.stDelay = 1; }
    }
    speed *= analog;
    if (this.swingT >= 0) speed *= 0.5;
    const dev = game.dev;
    if (dev) speed *= dev.speed * (dev.fly ? 2 : 1);

    const accel = this.onGround || this.swimming || dev?.fly ? 10 : 2.5;
    const k = Math.min(1, accel * dt);
    vel.x += (mx * speed - vel.x) * k;
    vel.z += (mz * speed - vel.z) * k;

    // Jyrkät rinteet: liuku alas, ei kiipeämistä
    if (this.onGround && !this.swimming) {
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
      const targetY = WATER_LEVEL - 1.05;
      vel.y += ((targetY - pos.y) * 10 - vel.y * 4) * dt;
      input.consume('Space');
    } else {
      vel.y -= 25 * dt;
      if (input.consume('Space') && this.onGround && this.stamina > 8) {
        vel.y = 8.5; this.stamina -= 8; this.stDelay = 0.8; this.onGround = false;
      }
    }

    // Hyökkäys / kirveen isku
    if (input.consume('Attack') && this.swingT < 0 && !this.swimming) {
      if (this.stamina >= 6) {
        this.swingT = 0; this.hitDone = false;
        this.stamina -= 6; this.stDelay = 1;
        this.facing = Math.atan2(fx, fz);
        game.sfx.swish();
      }
    }
    if (this.swingT >= 0) {
      this.swingT += dt;
      if (!this.hitDone && this.swingT > 0.2) { this.hitDone = true; game.resolveSwing(); }
      if (this.swingT > 0.45) this.swingT = -1;
    }

    pos.addScaledVector(vel, dt);
    this.world.resolveCollisions(pos, 0.4);
    const rr = Math.hypot(pos.x, pos.z), lim = WORLD_RADIUS * 1.05;
    if (rr > lim) { pos.x *= lim / rr; pos.z *= lim / rr; }

    const g2 = T.height(pos.x, pos.z);
    const wasGround = this.onGround;
    if (pos.y <= g2) {
      if (!wasGround && vel.y < -17) this.damage((-vel.y - 17) * 4, game);
      pos.y = g2; vel.y = 0; this.onGround = true;
    } else if (wasGround && vel.y <= 0 && pos.y - g2 < 0.6 && !this.swimming) {
      pos.y = g2; vel.y = 0; this.onGround = true;
    } else {
      this.onGround = false;
    }

    // Kestävyys ja elinvoima
    if (this.stDelay > 0) this.stDelay -= dt;
    else {
      let regen = 22;
      if (game.blessed.has('tapio') && game.biome === 2) regen *= 1.5;
      this.stamina += regen * dt;
    }
    this.stamina = Math.min(this.maxSt, Math.max(0, this.stamina));
    if (this.swimming && this.stamina <= 0) {
      this.hp -= 8 * dt;
      if (Math.random() < dt * 2) game.ui.hurt();
    }
    if (this.lastHurt > 6) this.hp += 0.8 * dt;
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
    const m = this.model;
    m.root.position.copy(this.pos);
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
      const t = this.swingT / 0.45;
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
    // Juoksu on oma asentonsa: etukeno, polvet nousevat, kyynärpäät koukussa, kädet heiluvat sivuilla
    rp.runW += ((sprinting && moving && !this.swimming ? 1 : 0) - rp.runW) * Math.min(1, dt * 4);
    const run = rp.runW;
    const tilt = this.swimming ? 1.3 : 0.07 * run;
    m.inner.rotation.x += (tilt - m.inner.rotation.x) * Math.min(1, dt * 8);
    m.inner.position.y = 0.9 + (this.swimming ? Math.sin(this.time * 2) * 0.05 : 0);
    if (moving) {
      // Klipissä on neljä askelta. Kävellen kierros vastaa 5,0 m:ä (3,6 m/s -> noin 2,9 askelta/s),
      // juosten 10,6 m:ä (8,2 m/s -> noin 3,1 askelta/s, pitkä loikka).
      const dist = 5.0 + 5.6 * run;
      const rate = this.swimming ? 0.3 : Math.min(hs, 9) / dist;
      this.rpTime = (this.rpTime + dt * rate * rp.dur) % rp.dur;
    } else {
      // lepoasentoon lyhintä reittiä syklin sisällä
      let d = rp.idleT - this.rpTime;
      if (d > rp.dur / 2) d -= rp.dur; if (d < -rp.dur / 2) d += rp.dur;
      this.rpTime = (this.rpTime + d * Math.min(1, dt * 4) + rp.dur) % rp.dur;
    }
    rp.idleW += ((moving ? 0 : 1) - rp.idleW) * Math.min(1, dt * 5);
    this.idleTime = moving || this.swingT >= 0 ? 0 : (this.idleTime || 0) + dt;
    // Mixer kirjoittaa luun arvon vain, kun se muuttuu: palautetaan ensin animaation oma asento,
    // muuten alla olevat korjaukset kertautuisivat joka ruudulla paikallaan seistessä
    const bones = rp.bones || (rp.bones = [...new Set([rp.sp2, rp.sp3, rp.neck, rp.head, rp.upL, rp.upR, rp.loR, rp.loL, rp.shL, rp.shR, ...rp.legs, ...rp.arms].filter(Boolean))]);
    if (!rp.base) { rp.base = bones.map((b) => b.quaternion.clone()); rp.hipBase = rp.hip ? rp.hip.position.clone() : null; }
    else { bones.forEach((b, i) => b.quaternion.copy(rp.base[i])); if (rp.hip) rp.hip.position.copy(rp.hipBase); }
    rp.mixer.setTime(this.rpTime);
    bones.forEach((b, i) => rp.base[i].copy(b.quaternion));
    if (rp.hip) rp.hipBase.copy(rp.hip.position);
    const walkW = 1 - rp.idleW, rw = run * walkW;
    // Lantio: syvempi keinunta (paino laskeutuu joka askeleella), juostessa matalampi ja loikkaava
    if (rp.hip) {
      const hp = rp.hip.position, hm = rp.hipMean;
      hp.y = hm.y + (hp.y - hm.y) * (1 + walkW * (0.9 + 1.3 * run)) - 3.5 * rw;
    }
    // Jalat: pidempi askel (kävellen x1,35, juosten reisi x1,85 ja sääri x2,2), paikallaan suorat jalat
    const ex = { thigh: 1 + walkW * (0.35 + 0.5 * run), shin: 1 + walkW * (0.3 + 0.9 * run), foot: 1 + walkW * 0.15, twist: 1 };
    rp.legs.forEach((b, i) => {
      _q.copy(rp.legMean[i]).slerp(b.quaternion, ex[rp.legKind[i]]);
      b.quaternion.copy(_q).slerp(rp.legBind[i], rp.idleW);
    });
    // Kädet: kävellessä hieman laajempi heilahdus, juostessa reilusti
    const ea = [1 + walkW * (0.25 + 0.55 * run), 1 + walkW * (0.25 + 0.55 * run), 1 + walkW * 0.15, 1 + walkW * 0.15];
    rp.arms.forEach((b, i) => { if (b) b.quaternion.copy(_q.copy(rp.armMean[i]).slerp(b.quaternion, ea[i])); });
    m.root.updateMatrixWorld(true);
    if (rw > 0.01) for (const b of rp.legs) if (/lowerleg_[lr]$/.test(b.name)) rotateBoneAboutSide(b, m.root, 0.28 * rw);   // polvet koukussa
    const t = this.time, idle = rp.idleW;
    const breath = Math.sin(t * 2 * Math.PI / 4.2);           // rauhallinen hengitys, noin 4 s
    m.inner.rotation.z = Math.sin(t * 0.45) * 0.008 * idle;   // painonsiirto jalalta toiselle
    // Raskas kävely: ylävartalo keinuu tukijalan päälle lantion sivuliikkeen tahdissa
    const sway = rp.hip ? (rp.hip.position.x - rp.hipMean.x) / 2.4 : 0;
    // Raatajan asento: selkä kumarassa eteenpäin, kaula ja pää kompensoivat (katse eteen)
    m.root.updateMatrixWorld(true);
    if (rp.sp2) {
      rotateBoneAboutSide(rp.sp2, m.root, 0.19 + 0.22 * rw);
      rotateBoneAboutSide(rp.sp2, m.root, 0.045 * sway * walkW * (1 - 0.6 * run), 0, 0, 1); rp.sp2.updateMatrixWorld(true);
    }
    if (rp.sp3) { rotateBoneAboutSide(rp.sp3, m.root, 0.15 + 0.1 * rw - 0.022 * breath * idle); rp.sp3.updateMatrixWorld(true); }
    if (rp.shL) { rotateBoneAboutSide(rp.shL, m.root, 0.03 * breath * idle, 0, 0, 1); rp.shL.updateMatrixWorld(true); }
    if (rp.shR) { rotateBoneAboutSide(rp.shR, m.root, -0.03 * breath * idle, 0, 0, 1); rp.shR.updateMatrixWorld(true); }
    // Katselu: vasta noin 20 s paikallaan olon jälkeen, uusi suunta muutaman sekunnin välein
    const L = rp.look;
    if (this.idleTime > 20) {
      L.next -= dt;
      if (L.next <= 0) {
        const r = Math.random();
        L.ty = r < 0.3 ? 0 : (Math.random() * 2 - 1) * 0.75;
        L.tp = Math.random() < 0.2 ? 0.25 : (Math.random() - 0.6) * 0.2;   // välillä vilkaisu maahan
        L.next = 2.5 + Math.random() * 4;
      }
    } else { L.ty = 0; L.tp = 0; L.next = 1 + Math.random() * 2; }
    const le = Math.min(1, dt * 1.8);
    L.yaw += (L.ty - L.yaw) * le; L.pitch += (L.tp - L.pitch) * le;
    if (rp.neck) {
      rotateBoneAboutSide(rp.neck, m.root, -0.2 - 0.17 * rw + L.pitch * 0.4);
      rotateBoneAboutSide(rp.neck, m.root, L.yaw * 0.4, 0, 1, 0); rp.neck.updateMatrixWorld(true);
    }
    if (rp.head) {
      rotateBoneAboutSide(rp.head, m.root, -0.12 - 0.14 * rw + L.pitch * 0.6 + 0.012 * breath * idle);
      rotateBoneAboutSide(rp.head, m.root, L.yaw * 0.6, 0, 1, 0);
    }
    // Kädet roikkuvat luonnollisesti; kävellessä hieman irti kyljistä. Paikallaan pieni hengityksen tahtinen liike.
    const abd = 0.02 + 0.05 * walkW + 0.24 * rw;          // juostessa kädet sivuilla
    const swayL = (Math.sin(t * 0.9) * 0.03 + breath * 0.012) * idle, swayR = (Math.sin(t * 0.9 + 2.1) * 0.03 + breath * 0.012) * idle;
    if (rp.upL) {
      rotateBoneAboutSide(rp.upL, m.root, abd + 0.012 * breath * idle, 0, 0, 1);
      rotateBoneAboutSide(rp.upL, m.root, swayL); rp.upL.updateMatrixWorld(true);
    }
    if (rp.upR && this.swingT < 0) {
      rotateBoneAboutSide(rp.upR, m.root, -abd - 0.012 * breath * idle, 0, 0, 1);
      rotateBoneAboutSide(rp.upR, m.root, swayR);
    }
    // Kyynärpäät: kävellen lähes suorat, juostessa noin 75 asteen koukussa
    const elb = -0.12 * walkW - 1.2 * rw;
    if (rp.loL) rotateBoneAboutSide(rp.loL, m.root, elb);
    if (rp.loR && this.swingT < 0) rotateBoneAboutSide(rp.loR, m.root, elb);
    if (this.swingT >= 0 && rp.upR) {
      const t = this.swingT / 0.45;
      const up = t < 0.35 ? -(t / 0.35) * 2.7 : -2.7 + Math.pow((t - 0.35) / 0.65, 0.5) * 2.7;
      const elbow = t < 0.35 ? -(t / 0.35) * 0.9 : -0.9 + Math.pow((t - 0.35) / 0.65, 0.5) * 0.9;
      m.root.updateMatrixWorld(true);
      rotateBoneAboutSide(rp.upR, m.root, up);
      rp.upR.updateMatrixWorld(true);
      if (rp.loR) rotateBoneAboutSide(rp.loR, m.root, elbow);
    }
  }
}
