// Säätilat: selkeä, pilvinen, usva, tuulinen, sade, myrsky. Automaattitilassa sää vaihtuu itsestään
// muutaman minuutin välein, ja muutokset liukuvat pehmeästi. Sky, tuuli ja sade lukevat arvot `cur`-oliosta.
import * as THREE from 'three';

export const PRESETS = {
  selkea: { name: 'Selkeä', fog: 0.75, mist: 0, cloud: 0.15, wind: 0.0, gust: 1.0, rain: 0 },
  pilvi: { name: 'Pilvinen', fog: 1.1, mist: 0.04, cloud: 0.8, wind: 0.04, gust: 1.0, rain: 0 },
  usva: { name: 'Usva', fog: 3.2, mist: 0.45, cloud: 0.55, wind: 0.0, gust: 0.4, rain: 0 },
  tuuli: { name: 'Tuulinen', fog: 0.9, mist: 0, cloud: 0.45, wind: 0.16, gust: 1.6, rain: 0 },
  sade: { name: 'Sade', fog: 1.7, mist: 0.12, cloud: 0.95, wind: 0.1, gust: 1.2, rain: 0.6 },
  myrsky: { name: 'Myrsky', fog: 1.9, mist: 0.1, cloud: 1.0, wind: 0.32, gust: 2.2, rain: 1 },
};
const AUTO_WEIGHTS = [['selkea', 34], ['pilvi', 26], ['usva', 10], ['tuuli', 12], ['sade', 12], ['myrsky', 6]];

// Sade: viivapisarat kameran ympärillä, tuuli kallistaa niitä
class Rain {
  constructor(scene, n = 2600) {
    this.n = n;
    this.pos = new Float32Array(n * 6);
    this.drops = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { this.drops[i * 3] = (Math.random() - 0.5) * 50; this.drops[i * 3 + 1] = Math.random() * 30; this.drops[i * 3 + 2] = (Math.random() - 0.5) * 50; }
    const geo = new THREE.BufferGeometry();
    this.attr = new THREE.BufferAttribute(this.pos, 3);
    geo.setAttribute('position', this.attr);
    this.mat = new THREE.LineBasicMaterial({ color: 0x9aa8b4, transparent: true, opacity: 0, depthWrite: false });
    this.lines = new THREE.LineSegments(geo, this.mat);
    this.lines.frustumCulled = false;
    scene.add(this.lines);
  }

  update(dt, cam, amount, light, wind) {
    this.lines.visible = amount > 0.02;
    if (!this.lines.visible) return;
    const count = Math.floor(this.n * Math.min(1, amount));
    this.mat.opacity = 0.35 + amount * 0.25;
    this.mat.color.setRGB(0.6, 0.66, 0.72).multiplyScalar(0.25 + light * 0.75);
    const fall = 16 + amount * 6, wx = wind.x * wind.z * 9, wz = wind.y * wind.z * 9;
    for (let i = 0; i < this.n; i++) {
      const j = i * 3, k = i * 6;
      if (i >= count) { this.pos[k + 1] = this.pos[k + 4] = -9999; continue; }
      this.drops[j] += wx * dt; this.drops[j + 1] -= fall * dt; this.drops[j + 2] += wz * dt;
      if (this.drops[j + 1] < -4) { this.drops[j + 1] += 34; this.drops[j] = cam.x + (Math.random() - 0.5) * 50; this.drops[j + 2] = cam.z + (Math.random() - 0.5) * 50; }
      // pidetään pisarat kameran ympärillä (kääritään 50 m laatikkoon)
      const x = cam.x + ((((this.drops[j] - cam.x + 25) % 50) + 50) % 50) - 25;
      const z = cam.z + ((((this.drops[j + 2] - cam.z + 25) % 50) + 50) % 50) - 25;
      const y = cam.y + this.drops[j + 1] - 12;
      const len = 0.55 + amount * 0.3;
      this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z;
      this.pos[k + 3] = x - wx * 0.035; this.pos[k + 4] = y + len; this.pos[k + 5] = z - wz * 0.035;
    }
    this.attr.needsUpdate = true;
  }
}

export class Weather {
  constructor(scene) {
    this.mode = 'auto';
    this.target = 'selkea';
    this.cur = { ...PRESETS.selkea };
    this.timer = 200 + Math.random() * 200;
    this.rain = new Rain(scene);
  }

  set(mode) {
    this.mode = mode;
    if (mode !== 'auto') this.target = mode;
    else this.timer = 1;
  }

  pickAuto(sky) {
    const morning = sky.t > 0.2 && sky.t < 0.36;
    let total = 0;
    const list = AUTO_WEIGHTS.map(([k, w]) => { const ww = k === 'usva' ? w * (morning || sky.isNight ? 2 : 0.3) : w; total += ww; return [k, ww]; });
    let r = Math.random() * total;
    for (const [k, w] of list) { r -= w; if (r <= 0) return k; }
    return 'selkea';
  }

  update(dt, sky, cam, wind) {
    if (this.mode === 'auto') {
      this.timer -= dt;
      if (this.timer <= 0) { this.target = this.pickAuto(sky); this.timer = 150 + Math.random() * 260; }
    }
    const tgt = PRESETS[this.target];
    const k = Math.min(1, dt / (this.mode === 'auto' ? 25 : 2.5));
    for (const key of ['fog', 'mist', 'cloud', 'wind', 'gust', 'rain']) this.cur[key] += (tgt[key] - this.cur[key]) * k;
    const light = (1 - sky.night) * (1 - this.cur.cloud * 0.4);
    this.rain.update(dt, cam, this.cur.rain, light, wind);
  }
}
