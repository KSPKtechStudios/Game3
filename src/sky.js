// Taivas: vuorokausirytmi, aurinko/kuu, tähdet ja revontulet.
import * as THREE from 'three';
import { smooth } from './terrain.js';

const VERT = `
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w * 0.9999;
}`;

const FRAG = `
uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir;
uniform float night; uniform float time; uniform float aurora; uniform float cloud;
varying vec3 vDir;
float hash(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  float a=hash(vec3(i,0.0)), b=hash(vec3(i+vec2(1,0),0.0)), c=hash(vec3(i+vec2(0,1),0.0)), d=hash(vec3(i+vec2(1,1),0.0));
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
void main(){
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(hor, top, pow(h, 0.55));
  if (d.y < 0.0) col = mix(hor, hor*0.55, min(-d.y*3.0, 1.0));
  float s = max(dot(d, sunDir), 0.0);
  col = mix(col, vec3(dot(col, vec3(0.3, 0.4, 0.3))) * 0.92, cloud * 0.55);   // pilvisellä harmaampi taivas
  float sunVis = 1.0 - cloud * 0.85;
  col += vec3(1.0,0.75,0.45) * pow(s, 8.0) * 0.6 * (1.0-night) * sunVis;
  col += vec3(1.0,0.9,0.7) * pow(s, 64.0) * 1.5 * (1.0-night) * sunVis;
  col += vec3(1.0,0.96,0.85) * smoothstep(0.9975, 0.999, s) * 12.0 * (1.0-night) * sunVis;
  // Pilvet
  if (d.y > 0.0) {
    vec2 cuv = d.xz / (d.y + 0.12) * 0.9 + vec2(time * 0.004, time * 0.0015);
    float c = vnoise(cuv * 1.5) * 0.5 + vnoise(cuv * 3.1) * 0.3 + vnoise(cuv * 6.7) * 0.2;
    c = smoothstep(0.48 - cloud * 0.4, 0.78 - cloud * 0.3, c) * smoothstep(0.0, 0.18, d.y);
    vec3 cc = mix(hor * 1.15, vec3(1.0, 0.98, 0.95), 0.55 * (1.0 - night)) * (1.0 - night * 0.85) * (1.0 - cloud * 0.45);
    cc += vec3(1.0, 0.7, 0.4) * pow(s, 4.0) * 0.8 * (1.0 - night);
    col = mix(col, cc, c * 0.75);
  }
  float m = max(dot(d, -sunDir), 0.0);
  col += vec3(0.85,0.9,1.0) * smoothstep(0.9988, 0.9994, m) * night;
  // Tähdet: pieniä teräviä pisteitä solun sisällä (ei isoja sumeita ruutuja)
  vec3 sc = d * 320.0; vec3 cell = floor(sc); float hs = hash(cell);
  vec3 fp = fract(sc) - 0.5 - (vec3(hash(cell + 1.7), hash(cell + 3.1), hash(cell + 5.3)) - 0.5) * 0.5;
  float st = step(0.9972, hs) * (1.0 - smoothstep(0.05, 0.2, length(fp)));
  col += vec3(st) * night * smoothstep(0.0, 0.25, d.y) * (0.75 + 0.25 * sin(time * 2.0 + hs * 40.0));
  if (aurora > 0.0 && d.y > 0.03) {
    vec2 uv = d.xz / (d.y + 0.25) * 1.4;
    float w = vnoise(uv*1.3 + vec2(time*0.04, 0.0))*4.0;
    float a = sin(uv.x*1.7 + uv.y*0.6 + time*0.08 + w);
    a = smoothstep(0.55, 1.0, a) * smoothstep(0.03, 0.3, d.y) * (1.0 - smoothstep(0.45, 0.95, d.y));
    float curtain = 0.6 + 0.4*vnoise(vec2(uv.x*8.0, time*0.3));
    col += vec3(0.15, 1.0, 0.55) * a * curtain * aurora * 0.55;
    col += vec3(0.55, 0.15, 0.85) * a * a * aurora * 0.25;
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const DAY_TOP = new THREE.Color(0x4f86c6), DAY_HOR = new THREE.Color(0xc4d6df);
const DUSK_TOP = new THREE.Color(0x3a4a80), DUSK_HOR = new THREE.Color(0xf0905a);
const NIGHT_TOP = new THREE.Color(0x02040c), NIGHT_HOR = new THREE.Color(0x0b1424);

export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.t = 0.3;
    this.day = 1;
    this.dayLength = 1200;   // vuorokausi 20 min: aurinko taivaalla 10 min (t 0,25-0,75), yö 10 min
    this.flash = 0;
    this.auroraBoost = 0;
    this.elapsed = 0;
    this.uniforms = {
      top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() },
      night: { value: 0 }, time: { value: 0 }, aurora: { value: 0 }, cloud: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, fog: false });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), mat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -1;
    scene.add(this.dome);

    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -65; sc.right = sc.top = 65; sc.near = 1; sc.far = 360;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.06;
    this.sun.shadow.radius = 3;
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x4a4030, 1);
    scene.add(this.hemi);
    this.sunDir = new THREE.Vector3();
    this.fogColor = new THREE.Color(); this.fogSun = new THREE.Color(); this.rayColor = new THREE.Color();
    this.fogDensity = 0.006; this.mist = 0.3;
    this.sunSpread = 5;
    this.forest = 0; // 0..1, kuinka tiheää metsää kameran ympärillä on (havu + aarni)
    this.deep = 0;   // 0..1, kuinka syvällä aarnimetsässä ollaan (vain aarni) -> hämärä ja valopylväät
    this.lehto = 0;  // 0..1, koivulehdon osuus kameran ympärillä -> kirkas, lämmin ja värikäs kesävalo
    this.bog = 0;    // 0..1, suon osuus kameran ympärillä -> matala usva ja tumma humusvesi
    this.isNight = false;
    this.night = 0;
    this.update(0, new THREE.Vector3(), null);
  }

  timeName() {
    const t = this.t;
    if (t < 0.22) return 'Yö';
    if (t < 0.32) return 'Aamu';
    if (t < 0.45) return 'Aamupäivä';
    if (t < 0.58) return 'Keskipäivä';
    if (t < 0.7) return 'Iltapäivä';
    if (t < 0.8) return 'Ilta';
    return 'Yö';
  }

  update(dt, center, camera) {
    const prev = this.t;
    this.t += dt / this.dayLength;
    if (this.t >= 1) this.t -= 1;
    if (prev < 0.25 && this.t >= 0.25) this.day++;
    this.elapsed += dt;

    const ang = (this.t - 0.25) * Math.PI * 2;
    const sd = this.sunDir.set(Math.cos(ang), Math.sin(ang), 0.35).normalize();
    // Siirtymät pitkiä ja pehmeitä: hämärä alkaa jo auringon ollessa matalalla ja syvenee yöksi vasta
    // horisontin alla (noin 2 min kumpaankin suuntaan). Ennen koko vaihto kesti ~35 s ja näytti portaittaiselta.
    const night = smooth(0.22, -0.32, sd.y);
    this.night = night;
    this.isNight = sd.y < -0.08;
    const dusk = (1 - smooth(0, 0.55, Math.abs(sd.y))) * (1 - night * 0.6);

    const top = this.uniforms.top.value.copy(DAY_TOP).lerp(NIGHT_TOP, night).lerp(DUSK_TOP, dusk * 0.6);
    const hor = this.uniforms.hor.value.copy(DAY_HOR).lerp(NIGHT_HOR, night).lerp(DUSK_HOR, dusk * 0.7);
    this.uniforms.sunDir.value.copy(sd);
    this.uniforms.night.value = night;
    this.uniforms.time.value = this.elapsed;
    this.uniforms.aurora.value = night * (0.5 + 0.5 * this.auroraBoost);
    // Sumu: horisontin väri, sinertävä varjopuolella; auringon puolella lämmin hehku
    this.fogColor.copy(hor).lerp(new THREE.Color(0.32, 0.45, 0.55), 0.35 * (1 - night)).lerp(top, 0.1);
    this.fogSun.setRGB(1.0, 0.78 - dusk * 0.2, 0.5 - dusk * 0.25).multiplyScalar((1 - night) * 1.3).lerp(this.fogColor, night);
    this.fogDensity = 0.0019 + night * 0.0025 + dusk * 0.0012;
    this.mist = 0.02 + dusk * 0.18 + night * 0.1;
    if (sd.y > 0) this.rayColor.setRGB(1.0, 0.82 - dusk * 0.2, 0.55 - dusk * 0.25).multiplyScalar(2.6);
    else this.rayColor.setRGB(0.35, 0.45, 0.75).multiplyScalar(0.5 * night);
    // Metsän sisällä: sakeampi, viileämpi ja tummempi usva; voimakkaammat valonsäteet latvuston aukoista
    const F = this.forest, day = 1 - night;
    // Valheim-tyyli: varjon puolella sinivihreä usva, auringon suunnassa lämmin kultainen hehku
    this.fogColor.lerp(new THREE.Color(0.13, 0.25, 0.3).multiplyScalar(0.4 + 0.6 * day), F * 0.6);
    this.fogSun.lerp(new THREE.Color(1.0, 0.62, 0.32).multiplyScalar(1.05 * day), F * 0.6 * (1 - night));
    this.sunSpread = 5 - F * 3.2;   // metsässä auringon hehku leviää laajemmalle
    // Usva vain kevyesti: aarnimetsä hämärtyy valosta, ei paksusta sumusta
    const D = this.deep;
    this.fogDensity += F * 0.0008 + D * 0.0016;          // aarnimetsä: salaperäisempi, sakeampi usva
    this.mist += F * 0.03 + D * 0.11;
    // Suo: maata myötäilevä usva, sakeimmillaan aamulla ja illalla
    const B = this.bog;
    this.fogDensity += B * 0.0005;
    this.mist += B * (0.09 + dusk * 0.3);
    // Koivulehto: kirkas, lämmin ja vihreä kesätunnelma (valoa tulee maahan asti, ei sinistä metsäusvaa)
    const L = this.lehto * day;
    this.fogColor.lerp(new THREE.Color(0.62, 0.78, 0.6), L * 0.45);
    this.fogSun.lerp(new THREE.Color(1.0, 0.86, 0.5).multiplyScalar(1.3), L * 0.6);
    // Sää ja kehittäjätyökalujen sumukerroin
    const W = this.weather || { fog: 1, mist: 0, cloud: 0 };
    this.fogDensity *= W.fog * (this.fogMul ?? 1);
    this.mist = (this.mist + W.mist) * Math.min(2, this.fogMul ?? 1);
    this.uniforms.cloud.value = W.cloud;
    const fl = this.fogColor.r * 0.3 + this.fogColor.g * 0.4 + this.fogColor.b * 0.3;
    this.fogColor.lerp(new THREE.Color(fl, fl * 1.02, fl * 1.06), W.cloud * 0.5);
    this.fogSun.lerp(this.fogColor, W.cloud * 0.7);
    this.rayColor.multiplyScalar(1 - W.cloud * 0.8);
    this.rayColor.multiplyScalar(1 + F * 0.8 + D * 1.2);
    if (this.scene.fog) this.scene.fog.color.copy(this.fogColor);

    const cx = Math.round(center.x / 2) * 2, cz = Math.round(center.z / 2) * 2;
    if (sd.y > 0) {
      this.sun.position.set(cx + sd.x * 170, center.y + sd.y * 170, cz + sd.z * 170);
      this.sun.color.setRGB(1, 0.92 - dusk * 0.25, 0.8 - dusk * 0.4);
      this.sun.intensity = 3.2 * smooth(0, 0.35, sd.y) * (1 - this.deep * 0.25) * (1 - W.cloud * 0.6) * (1 + this.lehto * 0.22);
      if (this.lehto > 0) this.sun.color.r = Math.min(1, this.sun.color.r), this.sun.color.b *= 1 - this.lehto * 0.12;
    } else {
      this.sun.position.set(cx - sd.x * 170, center.y - sd.y * 170, cz - sd.z * 170);
      this.sun.color.setRGB(0.55, 0.65, 1.0);
      this.sun.intensity = 0.6 * smooth(0.04, 0.4, -sd.y);
    }
    this.sun.target.position.set(cx, center.y, cz);
    this.flash = Math.max(0, this.flash - dt * 4);
    this.hemi.intensity = (1.0 - night * 0.62) * (1 - this.forest * 0.2 - this.deep * 0.5) * (1 - W.cloud * 0.2) * (1 + this.lehto * 0.18) + this.flash * 3;
    this.hemi.color.setRGB(0.75, 0.84, 1.0).lerp(new THREE.Color(0.3, 0.4, 0.75), night);
    this.hemi.groundColor.setRGB(0.3, 0.26, 0.18).lerp(new THREE.Color(0.05, 0.06, 0.1), night);
    if (camera) this.dome.position.copy(camera.position);
  }
}
