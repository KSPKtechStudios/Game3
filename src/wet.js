// Märkyys näkyviin: (1) iholla ja vaatteissa valuu vesinoroja ja kiiltäviä pisaroita, märkä pinta tummuu
// (pelaajan materiaalien varjostinlisäys), ja (2) hahmosta tihkuu ja tippuu vesipisaroita tukasta, leuasta, sormista,
// kyynärpäistä ja housunlahkeista. Pisarat ovat pyöreitä, läpikuultavia ja valoa heijastavia, ja ne roiskahtavat
// maahan osuessaan. Heti vedestä noustua vettä valuu runsaasti, sitten tihkuen ja harvenevasti.
import * as THREE from 'three';

// uWet = koko hahmon märkyys (uinti, kahlaus yli vyötärön); uLegW/uLine = kahlatessa kastuneet jalat vesirajaan (uLine m
// jalkapohjista, uFeet = jalkapohjien korkeus maailmassa) asti
export const wetU = { uWet: { value: 0 }, uWT: { value: 0 }, uLegW: { value: 0 }, uLine: { value: 0 }, uFeet: { value: 0 } };

// pelaajan Phong-materiaaleihin: tumma märkä pinta, valuvat norot ja pisarat (kiilto vain märkänä)
export function wetify(mats) {
  for (const m of mats) {
    if (m.userData.wet) continue;
    m.userData.wet = true;
    m.specular.setRGB(0.42, 0.45, 0.48);
    m.shininess = 80;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, wetU);
      sh.vertexShader = 'varying vec3 vWetP; varying float vWetY;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vWetP = (modelMatrix * vec4(transformed, 1.0)).xyz - modelMatrix[3].xyz; vWetY = (modelMatrix * vec4(transformed, 1.0)).y;`);
      sh.fragmentShader = 'uniform float uWet; uniform float uWT; uniform float uLegW; uniform float uLine; uniform float uFeet; varying vec3 vWetP; varying float vWetY;\nfloat wHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n' +
        sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float water = 0.0;
        // kahlatessa märkää vain vesirajaan asti (raja hieman rosoinen, kuin kangas olisi imenyt vettä)
        float wLine = uLine + (wHash(floor(vWetP.xz * 40.0)) - 0.5) * 0.04;
        float wv = max(uWet, uLegW * (1.0 - smoothstep(wLine - 0.03, wLine + 0.03, floor((vWetY - uFeet) * 72.0) / 72.0)));
        if (wv > 0.001) {
          vec3 wp = floor(vWetP * 72.0) / 72.0;                       // pikselöity kuten tekstuurit
          float u = (wp.x + wp.z) * 26.0, col = floor(u), h1 = wHash(vec2(col, 3.1));
          // norot: kapeita pystyjuovia, joissa vesi valuu alas (pätkissä); harvenevat kuivuessa
          float h2 = wHash(vec2(col, 9.7));
          float wob = sin(wp.y * 9.0 + h2 * 6.3) * 0.18;                // norot mutkittelevat hieman
          float fy = fract(wp.y * (0.55 + h2 * 0.5) + uWT * (0.05 + h1 * 0.08) + h1 * 7.0);
          float run = smoothstep(0.0, 0.04, fy) * (1.0 - smoothstep(0.04, 0.55 + h2 * 0.3, fy));
          float streak = run * step(1.0 - 0.52 * wv, h1) * (1.0 - smoothstep(0.08, 0.3, abs(fract(u + wob) - 0.5)));
          // pisarat: pieniä pyöreitä helmiä
          vec2 bq = vec2((wp.x - wp.z) * 30.0, wp.y * 30.0 + floor(uWT * 0.15) * 0.37);
          float hb = wHash(floor(bq)), bead = step(1.0 - 0.14 * wv, hb) * (1.0 - smoothstep(0.16, 0.3, length(fract(bq) - 0.5)));
          water = max(streak, bead) * min(1.0, wv * 1.6);
          diffuseColor.rgb *= 1.0 - wv * 0.32;                       // märkä tummuu
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.55 + vec3(0.1, 0.12, 0.13), water * 0.65);   // vesikalvo: tummempi, viileä heijastus
        }`).replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
        specularStrength *= wv * 0.1 + water * 1.1;`);
    };
    m.customProgramCacheKey = () => 'wetskin';
    m.needsUpdate = true;
  }
}

const N = 420;
export class WetDrips {
  constructor(scene) {
    this.pos = new Float32Array(N * 3); this.vel = new Float32Array(N * 3); this.life = new Float32Array(N); this.sz = new Float32Array(N);
    for (let i = 0; i < N; i++) this.pos[i * 3 + 1] = -9999;
    const g = new THREE.BufferGeometry();
    this.pa = new THREE.BufferAttribute(this.pos, 3); this.sa = new THREE.BufferAttribute(this.sz, 1);
    g.setAttribute('position', this.pa); g.setAttribute('size', this.sa);
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { scale: { value: 400 } },
      vertexShader: `attribute float size; uniform float scale; varying float vA;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = max(1.5, size * scale / -mv.z); vA = size > 0.0 ? 1.0 : 0.0; }`,
      fragmentShader: `varying float vA;
        void main(){ vec2 q = gl_PointCoord - 0.5; q.y *= 0.8; float d = length(q); if (d > 0.5 || vA < 0.5) discard;
          float hl = 1.0 - smoothstep(0.0, 0.16, length(q - vec2(-0.14, -0.16)));
          vec3 c = mix(vec3(0.62, 0.76, 0.86), vec3(1.0), hl);
          gl_FragColor = vec4(c, (0.55 + 0.4 * hl) * (1.0 - smoothstep(0.38, 0.5, d))); }`,
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false;
    scene.add(this.points);
    this.i = 0; this.acc = 0; this.v = new THREE.Vector3();
  }

  drop(x, y, z, vx, vy, vz, s) {
    const i = this.i++ % N, j = i * 3;
    this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z;
    this.vel[j] = vx; this.vel[j + 1] = vy; this.vel[j + 2] = vz;
    this.life[i] = 2.5; this.sz[i] = s;
  }

  update(dt, player, game) {
    if (dt <= 0) return;
    const rp = player.model?.rp, w = (player.wetT || 0) / 180;
    this.mat.uniforms.scale.value = innerHeight * 0.9;
    // lähteet: tukka (takaraivo), leuka, sormet, kyynärpäät, lahkeet ja vyötärö; painot ~ kuinka paljon sieltä tippuu
    const legs = !(w > 0) && (player.legWetT || 0) > 0;             // kahlattu: tippuu vain lahkeista ja jaloista
    if ((w > 0 || legs) && !player.swimming && rp?.model) {
      const fresh = legs ? 0 : Math.max(0, (player.wetT - 165) / 15);           // ensimmäiset 15 s: vettä valuu runsaasti
      const rate = legs ? 3 * Math.min(1, player.legWetT / 40) : 4 + 26 * w * w + 45 * fresh;
      this.acc += dt * rate;
      const B = this.bones ||= ['_head', '_jaw', '_hand_l', '_hand_r', '_lowerarm_l', '_lowerarm_r', '_lowerleg_l', '_lowerleg_r', '_foot_l', '_foot_r', '_spine_01']
        .map((n) => { let b = null; rp.model.traverse((o) => { if (!b && o.isBone && o.name.endsWith(n)) b = o; }); return b; });
      const W = legs ? [0, 0, 0, 0, 0, 0, 0.3, 0.3, 0.2, 0.2, 0] : [0.2, 0.12, 0.14, 0.14, 0.06, 0.06, 0.05, 0.05, 0.08, 0.08, 0.04];
      const pv = player.vel;
      while (this.acc >= 1) {
        this.acc -= 1;
        let r = Math.random(), k = 0;
        for (; k < W.length - 1; k++) { r -= W[k]; if (r <= 0) break; }
        const b = B[k]; if (!b) continue;
        b.getWorldPosition(this.v);
        let ox = (Math.random() - 0.5) * 0.08, oy = 0, oz = (Math.random() - 0.5) * 0.08;
        if (k === 0) { ox -= Math.sin(player.facing) * 0.08; oz -= Math.cos(player.facing) * 0.08; oy = -0.04; }   // takaraivo / niska
        if (k === 1) { ox += Math.sin(player.facing) * 0.06; oz += Math.cos(player.facing) * 0.06; oy = -0.05; }   // leuka
        if (k >= 6 && k <= 7) oy = -0.12;                                                                         // lahkeen suu
        this.drop(this.v.x + ox, this.v.y + oy, this.v.z + oz, pv.x * 0.85, -0.2 - Math.random() * 0.4, pv.z * 0.85, 0.022 + Math.random() * 0.018 + fresh * 0.01);
      }
    }
    const T = game.world.terrain;
    for (let i = 0; i < N; i++) {
      if (this.life[i] <= 0) continue;
      const j = i * 3;
      this.life[i] -= dt;
      this.vel[j + 1] -= 9.8 * dt;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      const g = Math.max(T.height(this.pos[j], this.pos[j + 2]), 0);
      if (this.pos[j + 1] <= g || this.life[i] <= 0) {
        if (this.pos[j + 1] <= g && Math.random() < 0.6) game.particles.emit(this.pos[j], g + 0.02, this.pos[j + 2], 2, 0xcfe4f0, { speed: 0.6, up: 0.9, grav: -9, life: 0.18, spread: 0.02, glow: 0.9 });   // roiske
        this.life[i] = 0; this.sz[i] = 0; this.pos[j + 1] = -9999;
      }
    }
    this.pa.needsUpdate = true; this.sa.needsUpdate = true;
  }
}
