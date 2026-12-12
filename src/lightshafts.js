// Valonsäteet (god rays) aarnimetsän latvuston läpi: läpikuultavia, additiivisia valopylväitä, jotka
// laskeutuvat auringon suunnassa maahan. Toisin kuin jälkikäsittelyn säteet, nämä näkyvät mistä kulmasta tahansa.
// Pylväät on sijoitettu kiinteään ruudukkoon (eivät liiku pelaajan mukana) ja vain aarnimetsään.
import * as THREE from 'three';
import { BIOME } from './terrain.js';
import { hash2 } from './noise.js';

const CELL = 7, RADIUS = 46, MAX = 48, LEN = 30;

const VS = `
  varying float vT; varying vec3 vN; varying vec3 vV; varying float vSeed; varying float vDist;
  void main(){
    vT = uv.y;
    vSeed = float(gl_InstanceID) * 0.137;
    mat4 m = modelMatrix * instanceMatrix;
    vec4 wp = m * vec4(position, 1.0);
    vN = normalize(mat3(m) * normal);
    vV = normalize(cameraPosition - wp.xyz);
    vDist = length(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const FS = `
  uniform vec3 color; uniform float time;
  varying float vT; varying vec3 vN; varying vec3 vV; varying float vSeed; varying float vDist;
  void main(){
    float edge = pow(abs(dot(vN, vV)), 1.6);                         // pehmeät reunat
    float along = smoothstep(0.0, 0.06, vT) * smoothstep(1.0, 0.45, vT); // syntyy latvustossa, häviää maahan
    float flick = 0.55 + 0.45 * sin(time * 0.35 + vSeed * 40.0) * sin(time * 0.17 + vSeed * 13.0);
    float dust = 0.85 + 0.15 * sin(vT * 40.0 - time * 0.6 + vSeed * 9.0); // leijuvaa pölyä säteessä
    float nearFade = smoothstep(5.0, 16.0, vDist);                    // ei teräviä kiiloja kameran lähellä
    gl_FragColor = vec4(color * edge * along * flick * dust * nearFade, 1.0);
  }`;

export class LightShafts {
  constructor(scene, world) {
    this.world = world;
    const geo = new THREE.CylinderGeometry(1, 1.25, 1, 12, 1, true);
    geo.translate(0, 0.5, 0);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: FS,
      uniforms: { color: { value: new THREE.Color() }, time: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, MAX);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
    this.spots = [];
    this.lastKey = null;
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0);
  }

  // Valitaan pylväiden paikat pelaajan ympäriltä (aarnimetsän "aukot" latvustossa)
  refresh(px, pz) {
    const T = this.world.terrain, seed = this.world.seed + 4242;
    const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL), R = Math.ceil(RADIUS / CELL);
    const spots = [];
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const gx = cx + i, gz = cz + j;
      if (hash2(gx, gz, seed) > 0.33) continue;
      const x = (gx + hash2(gx, gz, seed + 1)) * CELL, z = (gz + hash2(gx, gz, seed + 2)) * CELL;
      const d = Math.hypot(x - px, z - pz);
      if (d > RADIUS) continue;
      const h = T.height(x, z);
      if (T.biome(x, z, h) !== BIOME.AARNI) continue;
      spots.push({ x, y: h, z, r: 0.7 + hash2(gx, gz, seed + 3) * 1.3, d });
    }
    spots.sort((a, b) => a.d - b.d);
    this.spots = spots.slice(0, MAX);
  }

  update(dt, px, pz, sky) {
    const key = Math.floor(px / CELL) + ',' + Math.floor(pz / CELL);
    if (key !== this.lastKey) { this.lastKey = key; this.refresh(px, pz); }
    const sd = sky.sunDir;
    // Näkyvät vain päivällä, auringon ollessa riittävän korkealla, ja kun pelaaja on aarnimetsässä
    const sunUp = THREE.MathUtils.smoothstep(sd.y, 0.08, 0.3);
    const strength = sunUp * sky.deep;
    this.mat.uniforms.time.value = sky.elapsed;
    this.mat.uniforms.color.value.setRGB(1.0, 0.86 - (1 - sd.y) * 0.15, 0.62 - (1 - sd.y) * 0.2).multiplyScalar(0.42 * strength);
    if (strength < 0.01) { this.mesh.count = 0; return; }
    this.q.setFromUnitVectors(this.up, sd);
    this.spots.forEach((s, i) => {
      this.m4.compose(this.p.set(s.x, s.y - 0.3, s.z), this.q, this.s.set(s.r, LEN / Math.max(sd.y, 0.35), s.r));
      this.mesh.setMatrixAt(i, this.m4);
    });
    this.mesh.count = this.spots.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
