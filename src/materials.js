// Jaetut materiaalit: tuulessa heiluva kasvillisuus ja teksturoitu maasto.
import * as THREE from 'three';
import * as TX from './textures.js';

export const wind = { value: 0 };

// Tuuli: koko kasvi heiluu korkeuden mukaan, lehdet värisevät
function windify(mat, sway, flutter, key) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
      #else
        vec3 ip = vec3(0.0);
      #endif
      float hgt = max(position.y - 0.3, 0.0);
      float ph = uTime * 1.2 + ip.x * 0.11 + ip.z * 0.07;
      float sw = (sin(ph) + 0.4 * sin(ph * 2.3 + 1.7)) * ${sway.toFixed(4)} * hgt;
      transformed.x += sw;
      transformed.z += sw * 0.5;
      transformed += normal * sin(uTime * 5.0 + position.x * 3.0 + position.z * 3.0 + ip.x) * ${flutter.toFixed(4)};`);
    // Kaksipuolinen kortti: ei käännetä normaalia takapuolella, muuten takaa katsottu kasvi jää mustaksi
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
  };
  mat.customProgramCacheKey = () => 'wind-' + key;
  return mat;
}

export function makeVegetationMaterials() {
  const lam = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  const needleTex = TX.needleTexture();
  const birchLeaf = TX.leafTexture([128, 176, 72], 71);
  const bushLeaf = TX.leafTexture([70, 110, 52], 72);
  const rockTex = TX.terrainRockTexture();
  return {
    bark: lam({ map: TX.barkTexture([96, 68, 48], 41) }),
    pineBark: lam({ map: TX.barkTexture([150, 92, 56], 43) }),
    birchBark: lam({ map: TX.birchBarkTexture() }),
    needles: windify(lam({ map: needleTex, alphaTest: 0.5, side: THREE.DoubleSide }), 0.006, 0.02, 'needle'),
    birchLeaves: windify(lam({ map: birchLeaf, alphaTest: 0.5, side: THREE.DoubleSide }), 0.008, 0.05, 'birch'),
    bushLeaves: windify(lam({ map: bushLeaf, alphaTest: 0.5, side: THREE.DoubleSide }), 0.03, 0.02, 'bush'),
    rock: lam({ map: rockTex }),
    solid: lam({}),
  };
}

// Maasto: verteksiväri (biomi) x sekoitetut pikselitekstuurit (ruoho / kivi / maa).
// Kivitekstuuri projisoidaan kolmesta suunnasta (triplanar), jotta jyrkänteet eivät veny.
export function makeTerrainMaterial() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const tex = { tGrass: TX.terrainGrassTexture(), tRock: TX.terrainRockTexture(), tSoil: TX.terrainSoilTexture() };
  mat.onBeforeCompile = (sh) => {
    for (const k in tex) sh.uniforms[k] = { value: tex[k] };
    sh.vertexShader = 'attribute vec3 splat;\nvarying vec3 vSplat;\nvarying vec3 vWPos;\nvarying vec3 vWNrm;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vSplat = splat; vWPos = (modelMatrix * vec4(position, 1.0)).xyz; vWNrm = normal;`);
    sh.fragmentShader = 'uniform sampler2D tGrass;\nuniform sampler2D tRock;\nuniform sampler2D tSoil;\nvarying vec3 vSplat;\nvarying vec3 vWPos;\nvarying vec3 vWNrm;\n' +
      sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 tuv = vWPos.xz * 0.4;
        vec3 tg = texture2D(tGrass, tuv).rgb;
        vec3 ts = texture2D(tSoil, tuv * 0.9 + 0.37).rgb;
        vec3 an = abs(normalize(vWNrm)); an = pow(an, vec3(4.0)); an /= (an.x + an.y + an.z);
        vec3 tr = texture2D(tRock, vWPos.zy * 0.3).rgb * an.x + texture2D(tRock, vWPos.xz * 0.3).rgb * an.y + texture2D(tRock, vWPos.xy * 0.3).rgb * an.z;
        vec3 w = vSplat / max(vSplat.x + vSplat.y + vSplat.z, 0.001);
        diffuseColor.rgb *= (tg * w.x + tr * w.y + ts * w.z) * 1.65;`);
  };
  mat.customProgramCacheKey = () => 'terrain';
  return mat;
}
