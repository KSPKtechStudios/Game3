// Jälkikäsittely, joka tuo "Valheim-tunnelman":
//  1) Ilmakehä: etäisyyssumu korkeusvaimennuksella, maanpinnan usva ja auringon sironta sumussa
//  2) Valonsäteet (god rays): säteittäinen sumennus taivaasta auringon suuntaan
//  3) Bloom, värimäärittely (sinertävät varjot, lämpimät valot), vinjetti ja ACES-sävytys
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

const AtmoShader = {
  uniforms: {
    tScene: { value: null }, tDepth: { value: null },
    projInv: { value: new THREE.Matrix4() }, camWorld: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() },
    sunDir: { value: new THREE.Vector3() }, sunScreen: { value: new THREE.Vector2() }, sunVis: { value: 0 },
    rayColor: { value: new THREE.Color() }, fogColor: { value: new THREE.Color() }, fogSun: { value: new THREE.Color() },
    fogDensity: { value: 0.006 }, mist: { value: 0.3 }, aspect: { value: 1 }, time: { value: 0 },
  },
  vertexShader: VS,
  fragmentShader: `
    uniform sampler2D tScene; uniform sampler2D tDepth;
    uniform mat4 projInv; uniform mat4 camWorld; uniform vec3 camPos;
    uniform vec3 sunDir; uniform vec2 sunScreen; uniform float sunVis;
    uniform vec3 rayColor; uniform vec3 fogColor; uniform vec3 fogSun;
    uniform float fogDensity; uniform float mist; uniform float aspect; uniform float time;
    varying vec2 vUv;
    #define SAMPLES 48
    vec3 worldAt(vec2 uv, float z){
      vec4 v = projInv * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
      v /= v.w;
      return (camWorld * v).xyz;
    }
    float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 col = texture2D(tScene, vUv).rgb;
      float z = texture2D(tDepth, vUv).x;
      vec3 wp = worldAt(vUv, z);
      vec3 rd = normalize(wp - camPos);
      float sa = max(dot(rd, sunDir), 0.0);
      vec3 fc = mix(fogColor, fogSun, pow(sa, 5.0));
      if (z < 0.99999) {
        float dist = length(wp - camPos);
        float fog = 1.0 - exp(-dist * fogDensity);
        fog *= mix(0.6, 1.0, exp(-max(wp.y, 0.0) * 0.015));
        // Matala usva notkoissa ja veden yllä, hitaasti aaltoileva
        float wave = 0.75 + 0.25 * sin(wp.x * 0.05 + time * 0.2) * sin(wp.z * 0.04 - time * 0.15);
        float m = (1.0 - exp(-dist * 0.035)) * exp(-max(wp.y - 0.6, 0.0) * 0.38) * mist * wave;
        fog = clamp(fog + m * (1.0 - fog), 0.0, 0.97);
        col = mix(col, fc, fog);
      }
      if (sunVis > 0.0) {
        vec2 delta = (vUv - sunScreen) / float(SAMPLES) * 0.92;
        vec2 uv = vUv - delta * h21(vUv * 731.0 + time); // värinä estää raidoitusta
        float decay = 1.0, acc = 0.0;
        for (int i = 0; i < SAMPLES; i++) {
          uv -= delta;
          if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
          float sky = step(0.99999, texture2D(tDepth, uv).x);
          vec2 dd = (uv - sunScreen) * vec2(aspect, 1.0);
          acc += sky * exp(-dot(dd, dd) * 3.0) * decay;
          decay *= 0.968;
        }
        col += rayColor * (acc / float(SAMPLES)) * sunVis;
      }
      gl_FragColor = vec4(col, 1.0);
    }`,
};

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, night: { value: 0 }, forest: { value: 0 } },
  vertexShader: VS,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float night; uniform float forest; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(c, c * vec3(0.82, 0.98, 1.12), (1.0 - smoothstep(0.0, 0.35, l)) * 0.45);  // sinivihreät varjot
      c = mix(c, c * vec3(1.12, 1.0, 0.84), smoothstep(0.35, 1.4, l) * 0.35 * (1.0 - night)); // lämpimät valot
      c = mix(vec3(l), c, 1.18 - night * 0.25 - forest * 0.22);                              // kylläisyys (metsässä vaimeampi)
      c = mix(c, c * vec3(0.9, 1.0, 0.97), forest * 0.5);                                    // metsän vihertävä hämärä
      vec2 v = vUv - 0.5;
      c *= 1.0 - 0.42 * pow(length(v * vec2(1.1, 1.3)), 2.2);
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
};

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(size.x, size.y) });
    this.composer = new EffectComposer(renderer);
    this.atmo = new ShaderPass(AtmoShader, 'tNone');
    this.atmo.uniforms.tScene.value = this.rt.texture;
    this.atmo.uniforms.tDepth.value = this.rt.depthTexture;
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.32, 0.65, 0.88);
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.atmo);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
    this.v = new THREE.Vector3();
  }

  setSize(w, h) {
    const pr = this.renderer.getPixelRatio();
    this.rt.setSize(Math.floor(w * pr), Math.floor(h * pr));
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
  }

  render(scene, camera, sky) {
    const u = this.atmo.uniforms;
    u.projInv.value.copy(camera.projectionMatrixInverse);
    u.camWorld.value.copy(camera.matrixWorld);
    u.camPos.value.copy(camera.position);
    u.aspect.value = camera.aspect;
    u.time.value = sky.elapsed;
    // Valonlähde säteille: aurinko päivällä, kuu yöllä
    const light = sky.sunDir.y > -0.02 ? sky.sunDir : this.v.copy(sky.sunDir).negate();
    u.sunDir.value.copy(light);
    const p = this.v.copy(light).multiplyScalar(1000).add(camera.position).project(camera);
    u.sunScreen.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
    const fwd = camera.getWorldDirection(new THREE.Vector3());
    const facing = THREE.MathUtils.smoothstep(fwd.dot(light), 0.0, 0.45);
    const onScreen = p.z < 1 ? 1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(p.x), Math.abs(p.y)), 1.1, 1.9) : 0;
    u.sunVis.value = facing * onScreen * THREE.MathUtils.smoothstep(Math.abs(light.y), 0.0, 0.08);
    u.rayColor.value.copy(sky.rayColor);
    u.fogColor.value.copy(sky.fogColor);
    u.fogSun.value.copy(sky.fogSun);
    u.fogDensity.value = sky.fogDensity;
    u.mist.value = sky.mist;
    this.grade.uniforms.night.value = sky.night;
    this.grade.uniforms.forest.value = sky.forest;

    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.composer.render();
  }
}
