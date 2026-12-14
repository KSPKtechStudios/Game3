// Jousen nuolet: lentävät painovoiman kaarella, osuvat eläimiin, jäniksiin ja hiisiin; maahan osuessaan jäävät
// pystyyn hetkeksi. Tähtäys kameran keskeltä (pelaajan rinnalta kohti kameran säteen pistettä).
import * as THREE from 'three';

const SPEED = 36, GRAV = 9.8, LIFE_STUCK = 25, DMG = 30;
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1);

export class Arrows {
  constructor(scene, world) {
    this.scene = scene; this.T = world.terrain; this.list = [];
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.78, 5).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x9a6e44 }));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 4).rotateX(Math.PI / 2).translate(0, 0, 0.43), new THREE.MeshLambertMaterial({ color: 0x77736c }));
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.14).rotateY(Math.PI / 2).translate(0, 0.02, -0.33), new THREE.MeshLambertMaterial({ color: 0xb04a30, side: THREE.DoubleSide }));
    const fl2 = fl.clone(); fl2.rotation.z = Math.PI / 2;
    g.add(shaft, tip, fl, fl2);
    this.proto = g;
  }

  shoot(from, dir) {
    const m = this.proto.clone();
    m.position.copy(from);
    this.scene.add(m);
    this.list.push({ m, pos: from.clone(), vel: dir.clone().normalize().multiplyScalar(SPEED), stuck: false, t: 0 });
  }

  update(dt, game) {
    if (dt <= 0) return;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i];
      a.t += dt;
      if (a.stuck) { if (a.t > LIFE_STUCK) { this.scene.remove(a.m); this.list.splice(i, 1); } continue; }
      if (a.t > 6) { this.scene.remove(a.m); this.list.splice(i, 1); continue; }
      a.vel.y -= GRAV * dt;
      const steps = 3;
      let hit = false;
      for (let s = 0; s < steps && !hit; s++) {
        a.pos.addScaledVector(a.vel, dt / steps);
        hit = this.collide(a, game);
      }
      if (hit === 'gone') { this.scene.remove(a.m); this.list.splice(i, 1); continue; }
      a.m.position.copy(a.pos);
      _d.copy(a.vel).normalize();
      a.m.quaternion.setFromUnitVectors(_z, _d);
    }
  }

  collide(a, game) {
    const p = a.pos;
    // eläimet: pallo rungon kohdalla
    for (const an of game.animals.list) {
      if (an.dead) continue;
      const r = an.S.r * an.s * 1.5, cy = an.pos.y + an.S.legLen * an.s * 1.15;
      if ((p.x - an.pos.x) ** 2 + (p.y - cy) ** 2 + (p.z - an.pos.z) ** 2 < r * r) { game.animals.damage(an, DMG, p.x - a.vel.x, p.z - a.vel.z, game); return 'gone'; }
    }
    for (const h of game.hares.list) {
      if (h.dead) continue;
      if ((p.x - h.pos.x) ** 2 + (p.y - h.pos.y - 0.2) ** 2 + (p.z - h.pos.z) ** 2 < 0.35 * 0.35) { game.hares.damage(h, DMG, p.x - a.vel.x, p.z - a.vel.z, game); return 'gone'; }
    }
    for (const h of game.hiisi.list) {
      if (h.dead) continue;
      if ((p.x - h.pos.x) ** 2 + (p.y - h.pos.y - 1) ** 2 + (p.z - h.pos.z) ** 2 < 0.7 * 0.7) {
        const l = Math.hypot(a.vel.x, a.vel.z) || 1;
        game.hiisi.damage(h, 20, a.vel.x / l, a.vel.z / l);
        return 'gone';
      }
    }
    // maa tai vesi: nuoli jää pystyyn maahan, vedessä uppoaa
    const g = this.T.height(p.x, p.z);
    if (p.y <= Math.max(g, 0)) {
      if (g < 0) return 'gone';
      p.y = g + 0.05; a.stuck = true; a.t = 0;
      game.sfx?.chop?.();
      return true;
    }
    // puut
    for (const it of game.world.nearbyItems(p.x, p.z, 0.1)) {
      if (it.r > 0.1 && it.type && Math.hypot(it.x - p.x, it.z - p.z) < it.r && p.y < it.y + 8) { a.stuck = true; a.t = 0; return true; }
    }
    return false;
  }

  clear() { for (const a of this.list) this.scene.remove(a.m); this.list = []; }
}
