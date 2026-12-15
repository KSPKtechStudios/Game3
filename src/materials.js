// Jaetut materiaalit: tuulessa heiluva kasvillisuus ja teksturoitu maasto.
import * as THREE from 'three';
import * as TX from './textures.js';

export const wind = { value: 0 };
// Ruohon heilunnan vaihe kerrytetään ruutu kerrallaan (taajuus riippuu tuulesta). Jos vaihe laskettaisiin
// aika x taajuus, puuskan muuttama taajuus kertoisi koko kuluneen ajan -> kasvit vipattavat vimmatusti.
export const grassPhase = { value: 0 };
// Tuulen tila: x,y = tuulen suunta maailmassa (xz), z = voimakkuus 0..1 (puuskat), w = varattu
export const windState = { value: new THREE.Vector4(1, 0, 0.1, 0) };
// Maailman suuntainen taipuma instanssin paikalliseen koordinaatistoon (puut on kierretty satunnaisesti)
const WIND_LOCAL = `
      #ifdef USE_INSTANCING
        vec3 wLocal = normalize(transpose(mat3(instanceMatrix)) * vec3(uWind.x, 0.0, uWind.y));
      #else
        vec3 wLocal = vec3(uWind.x, 0.0, uWind.y);
      #endif`;
// Kasvien tallaus: pelaajan jalkojen jälki. trail[0] = pelaajan nykyinen paikka (pensaat väistävät vain sitä),
// loput ovat kuljetun reitin pisteitä (0,35 m välein), joiden voimakkuus (w) hiipuu -> ruoho nousee ~7 s kuluessa.
export const TRAIL_N = 16;
export const trail = { value: Array.from({ length: TRAIL_N }, () => new THREE.Vector4(0, -1e4, 0, 0)) };

// Ruohon tallauskartta: pelaajan ympärillä 48 x 48 m alue (128 x 128 tekseliä, 0,375 m), johon jalat painavat
// jäljen. R = painauma 0..1, G/B = kaatumissuunta (xz). Painauma pysyy täysillä noin 1,5 s ja hiipuu sitten
// noin 6,5 s:ssa; varjostin pehmentää paluun (smoothstep), joten kasvi nousee rauhassa eikä singahda.
// Kartta on maailmaan ankkuroitu ja siirtyy kokonaisin tekseleinä, kun pelaaja lähestyy reunaa.
const TP_N = 128, TP_SIZE = 48, TP_CELL = TP_SIZE / TP_N, TP_HOLD = 1.25, TP_FADE = 6.5, TP_RATE = 5.5;
// Pensaat ja varvut (alfakanava): leveämpi läsnäolo (1,3 m), taipuu 0,15 s:ssa ja palaa 0,3 s:n jälkeen noin 1,8 s:ssa.
// Ennen pensas taipui vain pelaajan nykyisestä paikasta ja ponnahti pystyyn heti, kun pelaaja astui ohi.
const BP_R = 1.3, BP_HOLD = 0.3, BP_FADE = 1.8, BP_RATE = 7;
const tpP = new Float32Array(TP_N * TP_N), tpA = new Float32Array(TP_N * TP_N), tpD = new Float32Array(TP_N * TP_N * 2);
const tpData = new Uint8Array(TP_N * TP_N * 4);
const trampleTex = new THREE.DataTexture(tpData, TP_N, TP_N, THREE.RGBAFormat);
trampleTex.magFilter = trampleTex.minFilter = THREE.LinearFilter; trampleTex.needsUpdate = true;
export const trampleMap = { tex: { value: trampleTex }, origin: { value: new THREE.Vector2(-1e5, -1e5) }, size: { value: TP_SIZE }, move: { value: 0 } };
let mvLast = null;
let tpLast = null, tpDirX = 0, tpDirZ = 1, tpWrite = 0;
export function updateTrample(x, z, dt, onGround) {
  const o = trampleMap.origin.value;
  // keskitys: siirretään sisältöä kokonaisin tekselein, kun pelaaja on yli 10 m keskeltä
  if (Math.abs(x - (o.x + TP_SIZE / 2)) > 10 || Math.abs(z - (o.y + TP_SIZE / 2)) > 10) {
    const nx = Math.floor((x - TP_SIZE / 2) / TP_CELL) * TP_CELL, nz = Math.floor((z - TP_SIZE / 2) / TP_CELL) * TP_CELL;
    const sx = Math.round((nx - o.x) / TP_CELL), sz = Math.round((nz - o.y) / TP_CELL);
    const P = tpP.slice(), A = tpA.slice(), D = tpD.slice();
    tpP.fill(0); tpA.fill(0); tpD.fill(0);
    for (let j = 0; j < TP_N; j++) {
      const oj = j + sz; if (oj < 0 || oj >= TP_N) continue;
      for (let i = 0; i < TP_N; i++) {
        const oi = i + sx; if (oi < 0 || oi >= TP_N) continue;
        const a = j * TP_N + i, b = oj * TP_N + oi;
        tpP[a] = P[b]; tpA[a] = A[b]; tpD[a * 2] = D[b * 2]; tpD[a * 2 + 1] = D[b * 2 + 1];
      }
    }
    o.set(nx, nz);
  }
  // pelaajan liike (0..1, pehmennetty): heiluminen vain kun kuljetaan kasvien läpi, paikallaan seistessä tyyntyy
  if (dt > 0) {
    const sp = mvLast ? Math.hypot(x - mvLast[0], z - mvLast[1]) / dt : 0;
    mvLast = [x, z];
    const tgt = Math.min(1, Math.max(0, (sp - 0.3) / 1.7));
    trampleMap.move.value += (tgt - trampleMap.move.value) * Math.min(1, dt * (tgt > trampleMap.move.value ? 6 : 1.6));
  }
  // hiipuminen
  const k = dt / TP_FADE, ka = dt / BP_FADE;
  for (let i = 0; i < tpP.length; i++) {
    if (tpP[i] > 0) tpP[i] = Math.max(0, tpP[i] - k);
    if (tpA[i] > 0) tpA[i] = Math.max(0, tpA[i] - ka);
  }
  // jalanjälki: kulkusuunta + sivuttain poispäin keskeltä (paikallaan säteittäin)
  if (tpLast) {
    const mx = x - tpLast[0], mz = z - tpLast[1], ml = Math.hypot(mx, mz);
    if (ml > 0.002) { tpDirX = mx / ml; tpDirZ = mz / ml; tpLast = [x, z]; }
  } else tpLast = [x, z];
  if (onGround) {
    const R = 0.65, moving = tpLast && dt > 0;
    const ci = Math.floor((x - o.x) / TP_CELL), cj = Math.floor((z - o.y) / TP_CELL), rc = Math.ceil(BP_R / TP_CELL) + 1;
    for (let j = cj - rc; j <= cj + rc; j++) for (let i = ci - rc; i <= ci + rc; i++) {
      if (i < 0 || j < 0 || i >= TP_N || j >= TP_N) continue;
      const dx = o.x + (i + 0.5) * TP_CELL - x, dz = o.y + (j + 0.5) * TP_CELL - z, l = Math.hypot(dx, dz);
      const a = j * TP_N + i;
      // pensaiden läsnäolo (laajempi): nousee nopeasti mutta ei hetkessä
      if (l < BP_R) {
        const tb = Math.min(1, Math.max(0, (l - BP_R * 0.5) / (BP_R * 0.5))), vb = (1 + BP_HOLD / BP_FADE) * (1 - tb * tb * (3 - 2 * tb));
        if (vb > tpA[a]) tpA[a] = Math.min(vb, tpA[a] + dt * BP_RATE);
      }
      if (l > R) continue;
      const t = Math.min(1, Math.max(0, (l - R * 0.45) / (R * 0.55))), f = 1 - t * t * (3 - 2 * t);
      const v = (1 + TP_HOLD / TP_FADE) * f;
      if (v <= tpP[a]) continue;
      let ddx = l > 0.02 ? dx / l : 0.7071, ddz = l > 0.02 ? dz / l : 0.7071;
      if (moving) { ddx = tpDirX + ddx * 0.45; ddz = tpDirZ + ddz * 0.45; const n = Math.hypot(ddx, ddz) || 1; ddx /= n; ddz /= n; }
      tpP[a] = Math.min(v, tpP[a] + dt * TP_RATE);   // painuu jalan alla noin 0,2 s:ssa, ei pamahda kerralla
      tpD[a * 2] = ddx; tpD[a * 2 + 1] = ddz;
    }
  }
  // tekstuuri päivitetään 30 kertaa sekunnissa
  tpWrite += dt;
  if (tpWrite < 1 / 30) return;
  tpWrite = 0;
  for (let i = 0; i < tpP.length; i++) {
    const p = Math.min(1, tpP[i]);
    tpData[i * 4] = p * 255;
    tpData[i * 4 + 1] = (tpD[i * 2] * 0.5 + 0.5) * 255;
    tpData[i * 4 + 2] = (tpD[i * 2 + 1] * 0.5 + 0.5) * 255;
    tpData[i * 4 + 3] = Math.min(1, tpA[i]) * 255;
  }
  trampleTex.needsUpdate = true;
}
export function updateTrail(x, y, z, dt, onGround) {
  const T = trail.value;
  for (let i = 1; i < TRAIL_N; i++) T[i].w = Math.max(0, T[i].w - dt / 7);
  T[0].set(x, y, z, 1);
  if (!onGround) return;
  const last = T[1];
  if ((x - last.x) ** 2 + (z - last.z) ** 2 > 0.35 * 0.35 || last.w < 0.9) {
    if (last.w > 0.95 && (x - last.x) ** 2 + (z - last.z) ** 2 < 0.35 * 0.35) return;
    for (let i = TRAIL_N - 1; i > 1; i--) T[i].copy(T[i - 1]);
    T[1].set(x, y, z, 1);
  }
}
// Tallausmuunnos verteksivarjostimeen: koko kasvi kallistuu tyvensä ympäri poispäin jalasta (jäykkä kierto,
// joten kasvi ei veny eikä väänny). Painalluksen voimakkuus lasketaan kasvin tyven etäisyydestä jälkipisteisiin.
// count = montako jälkipistettä (pensaat 1 = vain nykyinen paikka, ruoho koko polku), radius metreinä,
// maxAng = suurin kallistus radiaaneina (ruoho lähes maahan, pensaat vähän), shake = hytkähdys läpi kuljettaessa.
export function bushTrampleGLSL(maxAng, shake, maxS = 0, swayOnly = false) {
  return `
      {
        #ifdef USE_INSTANCING
          mat4 tm = modelMatrix * instanceMatrix;
        #else
          mat4 tm = modelMatrix;
        #endif
        vec3 bw = tm[3].xyz;
        vec2 tuv = (bw.xz - uTrampleOrigin) / uTrampleSize;
        if (tuv.x > 0.0 && tuv.y > 0.0 && tuv.x < 1.0 && tuv.y < 1.0) {
          float pr = smoothstep(0.0, 1.0, texture2D(uTrampleTex, tuv).a) * (1.0 - smoothstep(0.8, 2.0, abs(bw.y - uTrail[0].y)));
          ${maxS ? `pr *= 1.0 - smoothstep(${(maxS * 0.9).toFixed(3)}, ${maxS.toFixed(3)}, length(tm[1].xyz));   // vain pienet yksilöt taipuvat` : ''}
          if (pr > 0.002) {
            vec2 d = bw.xz - uTrail[0].xz; float l = length(d);
            vec2 dir = l > 0.05 ? d / l : normalize(vec2(fract(bw.x * 7.31) - 0.5, fract(bw.z * 5.17) - 0.5) + 1e-4);
            ${swayOnly
              // jäykät korret (järviruoko, osmankäämi): ei kallistu jalan alle, vaan heilahtelee läpi kuljettaessa ja tyyntyy
              ? 'float ang = (sin(uTime * 6.0 + bw.x * 3.0 + bw.z * 2.0) * pr * 0.16 + sin(uTime * 10.0 + bw.z * 4.0) * pr * 0.05) * uTrampleMove;'
              : `float ang = pr * ${maxAng.toFixed(3)} + sin(uTime * 9.0 + bw.x * 3.0 + bw.z * 2.0) * pr * (1.0 - pr) * ${(shake * 2).toFixed(3)} * uTrampleMove;`}
            vec3 k = vec3(dir.y, 0.0, -dir.x);
            vec4 wv = tm * vec4(transformed, 1.0);
            vec3 v = wv.xyz - bw;
            float c = cos(ang), s = sin(ang);
            v = v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
            transformed = (inverse(tm) * vec4(bw + v, 1.0)).xyz;
          }
        }
      }`;
}
export function trampleGLSL(count, radius, maxAng, shake) {
  return `
      {
        #ifdef USE_INSTANCING
          mat4 tm = modelMatrix * instanceMatrix;
        #else
          mat4 tm = modelMatrix;
        #endif
        vec3 bw = tm[3].xyz;
        vec2 dp0 = bw.xz - uTrail[0].xz;
        if (dot(dp0, dp0) < 64.0) {
          float pr = 0.0; vec2 dir = vec2(0.0);
          for (int i = 0; i < ${count}; i++) {
            vec4 t = uTrail[i];
            vec2 d = bw.xz - t.xz; float l = length(d);
            float f = (1.0 - smoothstep(${(radius * 0.4).toFixed(3)}, ${radius.toFixed(3)}, l)) * t.w * (1.0 - smoothstep(0.6, 1.4, abs(bw.y - t.y)));
            if (f > pr) { pr = f; dir = l > 0.03 ? d / l : normalize(vec2(fract(bw.x * 7.31) - 0.5, fract(bw.z * 5.17) - 0.5) + 1e-4); }
          }
          if (pr > 0.0) {
            float ang = pr * ${maxAng.toFixed(3)};
            ${shake ? `ang += sin(uTime * 12.0 + bw.x * 3.0 + bw.z * 2.0) * pr * ${shake.toFixed(3)};` : ''}
            vec3 k = vec3(dir.y, 0.0, -dir.x);                 // akseli: kallistaa ylöspäin osoittavan suunnan kohti dir
            vec4 wv = tm * vec4(transformed, 1.0);
            vec3 v = wv.xyz - bw;
            float c = cos(ang), s = sin(ang);
            v = v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
            transformed = (inverse(tm) * vec4(bw + v, 1.0)).xyz;
          }
        }
      }`;
}

// Ruohon tallaus: jokainen korsi kaatuu OMASTA tyvestään (verteksin oma xz-paikka), ei koko tupsu jäykkänä
// levynä tupsun keskipisteen ympäri. Korren pituus säilyy (vaakasiirtymä h sin a, korkeus h cos a), joten
// mikään ei veny, ja vain jalan alle osuvat korret kaatuvat. Suunta on kulkusuunta (jälkipisteestä seuraavaan), vähän sivuille
// levittäen, joten polulle jää kulkusuuntaan kaatunut ruohokaista eikä ruoho "väistele" pelaajaa.
// Ruohon tallaus tallauskartasta: kasvi kallistuu tyvensä ympäri kartan suuntaan. Painauman paluu pehmennetään
// smoothstepillä, joten kasvi lähtee nousemaan hiljaa ja asettuu pehmeästi.
export function grassTrampleGLSL(maxAng) {
  return `
      {
        mat4 tm = modelMatrix * instanceMatrix;
        vec3 bw = tm[3].xyz;
        vec4 wv = tm * vec4(transformed, 1.0);
        vec2 tuv = (wv.xz - uTrampleOrigin) / uTrampleSize;
        if (tuv.x > 0.0 && tuv.y > 0.0 && tuv.x < 1.0 && tuv.y < 1.0) {
          vec4 tp = texture2D(uTrampleTex, tuv);
          float pr = smoothstep(0.0, 1.0, tp.r);
          float h = max(wv.y - bw.y, 0.0);
          if (pr > 0.002 && h > 0.001) {
            vec2 dir = tp.gb * 2.0 - 1.0;
            dir = dot(dir, dir) > 1e-4 ? normalize(dir) : vec2(0.7071);
            float a = pr * ${maxAng.toFixed(3)};
            wv.xz += dir * (h * sin(a)); wv.y = bw.y + h * cos(a);
            transformed = (inverse(tm) * wv).xyz;
          }
        }
      }`;
}
export const TRAMPLE_UNIFORMS = 'uniform sampler2D uTrampleTex;\nuniform vec2 uTrampleOrigin;\nuniform float uTrampleSize;\nuniform float uTrampleMove;\n';

const TREE_SWAY = 0.0009; // 27 m hongan latva huojuu noin 0,7 m

// Lähellä kameraa oleva kasvillisuus häivytetään ditheröimällä, jottei se peitä näkymää
export function cameraFade(sh, near, far) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    {
      float camD = length(vViewPosition);
      float fadeT = smoothstep(${near.toFixed(2)}, ${far.toFixed(2)}, camD);
      float nz = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      if (fadeT < 1.0 && nz > fadeT) discard;
    }`);
}

// Tuuli: puu taipuu korkeuden neliön mukaan (latva liikkuu eniten), puuskat vaihtelevat ajassa ja paikassa,
// lehdet värisevät. Rungot ja latvukset käyttävät samaa kaavaa, joten ne liikkuvat yhdessä.
// bush = pensaan tapainen kasvi, joka väistää pelaajaa (taipuu poispäin ja hytkähtää kun läpi kävellään)
function windify(mat, sway, flutter, key, bush = 0, bend = null) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind;
    sh.uniforms.uWind = windState;
    sh.uniforms.uTrail = trail;
    sh.uniforms.uTrampleTex = trampleMap.tex; sh.uniforms.uTrampleOrigin = trampleMap.origin; sh.uniforms.uTrampleSize = trampleMap.size; sh.uniforms.uTrampleMove = trampleMap.move;
    sh.vertexShader = 'uniform float uTime;\nuniform vec4 uWind;\nuniform vec4 uTrail[' + TRAIL_N + '];\n' + TRAMPLE_UNIFORMS + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>${WIND_LOCAL}
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
      #else
        vec3 ip = vec3(0.0);
      #endif
      float hgt = max(position.y - 0.4, 0.0);
      // puilla taipuma ~ hgt * max(hgt, 18 m): yli 18-metriset kuten ennen (korkeus toiseen), mutta matalat puut
      // (nuoret ja ohuet koivut) taipuvat suhteessa yhtä paljon eivätkä seiso myrskyssä jäykkinä
      float hgt2 = ${sway < 0.01 ? 'hgt * max(hgt, 18.0)' : 'hgt * hgt'};
      float gust = 0.55 + 0.45 * sin(uTime * 0.21 + ip.x * 0.012) * sin(uTime * 0.13 + ip.z * 0.015 + 1.0);
      float ph = uTime * 0.85 + ip.x * 0.05 + ip.z * 0.04;
      float sw = (sin(ph) + 0.35 * sin(ph * 2.1 + 1.3)) * ${sway.toFixed(5)} * hgt2 * gust * (0.3 + uWind.z * 1.4);  // tyynellä hiljainen huojunta
      transformed.x += sw;
      transformed.z += sw * 0.6;
      // Puuskassa koko puu taipuu tuulen suuntaan; korkeus toiseen -> korkeat puut taipuvat eniten.
      // Puuskan aikana taipuma myös "pumppaa" hieman (puu ei jähmety kallistukseen).
      float lean = ${sway.toFixed(5)} * hgt2 * uWind.z * 4.5 * (0.85 + 0.15 * sin(uTime * 1.7 + ip.x * 0.2));
      transformed += wLocal * lean;
      transformed.y -= lean * lean / max(hgt, 1.0) * 0.5;
      transformed += normal * sin(uTime * 5.0 + position.x * 3.0 + position.z * 3.0 + ip.x) * ${flutter.toFixed(4)} * (0.45 + uWind.z);
      ${bush ? bushTrampleGLSL(bend ? bend.ang || 0 : 0.45, 0.06, bend ? bend.maxS || 0 : 0, !!(bend && bend.swayOnly)) : ''}`);
    // Kaksipuolinen kortti: ei käännetä normaalia takapuolella, muuten takaa katsottu kasvi jää mustaksi
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
  };
  mat.customProgramCacheKey = () => 'wind-' + key;
  return mat;
}

// Sammal pintojen päälle: maailman normaalista (ylöspäin osoittavat pinnat) ja maailman sijainnin pikselöidystä
// kohinasta -> sammal kasvaa kivien ja maapuiden päälle luonnollisin, pikselimäisin reunoin
function mossify(mat, amount, key) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vMossN;\nvarying vec3 vMossP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      mat4 mm = modelMatrix;
      #ifdef USE_INSTANCING
        mm = modelMatrix * instanceMatrix;
      #endif
      vMossN = normalize(mat3(mm) * objectNormal);
      vMossP = (mm * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = 'varying vec3 vMossN;\nvarying vec3 vMossP;\nfloat mossHash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\n' +
      sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 mp = floor(vMossP * 14.0);
      float mn = mossHash(mp) * 0.35 + mossHash(floor(vMossP * 3.0)) * 0.65;
      float m = smoothstep(0.6, 0.85, vMossN.y + (mn - 0.5) * 0.7) * ${amount.toFixed(2)};
      float tone = mossHash(mp + 7.0);
      vec3 mossCol = tone < 0.35 ? vec3(0.13, 0.23, 0.07) : (tone < 0.8 ? vec3(0.2, 0.33, 0.1) : vec3(0.32, 0.45, 0.15));
      diffuseColor.rgb = mix(diffuseColor.rgb, mossCol, step(0.5, m) * 0.92);`);
  };
  mat.customProgramCacheKey = () => 'moss-' + key;
  return mat;
}

// Tyvisammal: osassa puista (instanssin paikasta laskettu satunnaisuus) rungon tyvellä vihreää sammalta,
// eniten varjoisalla puolella; korkeus vaihtelee puittain 0,5–1,6 m. Ketjutetaan olemassa olevan muokkauksen perään.
function baseMoss(mat, share) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.vertexShader = 'varying vec3 vBmP;\nvarying vec3 vBmO;\nvarying vec3 vBmN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      {
        mat4 bmM = modelMatrix;
        #ifdef USE_INSTANCING
          bmM = modelMatrix * instanceMatrix;
        #endif
        vBmP = (bmM * vec4(transformed, 1.0)).xyz; vBmO = bmM[3].xyz; vBmN = normalize(mat3(bmM) * objectNormal);
      }`);
    sh.fragmentShader = 'varying vec3 vBmP;\nvarying vec3 vBmO;\nvarying vec3 vBmN;\nfloat bmHash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\n' +
      sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        // Sammal vain osassa puista ja silloinkin 1-3 pyöreänä rykelmänä juurella (ei tasaista vyötä rungon ympäri)
        vec3 tid = floor(vec3(vBmO.x * 3.1, 1.0, vBmO.z * 2.7));
        float ih = bmHash(tid);
        if (ih < ${share.toFixed(2)}) {
          vec2 dxz = vBmP.xz - vBmO.xz;
          float ang = atan(dxz.y, dxz.x), hgt = vBmP.y - vBmO.y;
          vec3 mp = floor(vBmP * 14.0);                       // pikselikoko ~7 cm
          float edgeN = bmHash(mp) - 0.5;
          float m = 0.0, core = 0.0;
          for (int k = 0; k < 3; k++) {
            float fk = float(k);
            if (k > 0 && bmHash(tid + fk * 5.3) > 0.55) continue;
            float ca = bmHash(tid + fk * 1.7 + 0.3) * 6.2832;
            float aw = 0.45 + bmHash(tid + fk * 2.9) * 0.6;              // kulmaleveys (rad)
            float ch = 0.18 + bmHash(tid + fk * 4.1) * 0.42;             // korkeus (m)
            float da = abs(mod(ang - ca + 3.1416, 6.2832) - 3.1416) / aw;
            float e = length(vec2(da, max(hgt, 0.0) / ch)) + edgeN * 0.45;
            m = max(m, 1.0 - step(1.0, e));
            core = max(core, 1.0 - step(0.55, e));
          }
          float tone = bmHash(mp + 7.0);
          vec3 mossCol = core > 0.5 ? (tone < 0.5 ? vec3(0.13, 0.24, 0.07) : vec3(0.18, 0.31, 0.09))
                                    : (tone < 0.5 ? vec3(0.22, 0.36, 0.1) : vec3(0.3, 0.42, 0.14));
          diffuseColor.rgb = mix(diffuseColor.rgb, mossCol, m * 0.92);
        }
      }`);
  };
  mat.customProgramCacheKey = () => prevKey + '-bmoss';
  return mat;
}

export function makeVegetationMaterials() {
  const lam = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  const needleTex = TX.katajaTexture();   // katajan oksasuihku (läpikuultava, ei levymäinen)
  const spruceBarkTex = TX.spruceBarkTexture(), birchBarkTex = TX.birchBarkTexture();
  const birchLeaf = TX.leafTexture([128, 176, 72], 71);
  const bushLeaf = TX.leafTexture([70, 110, 52], 72);
  const rockTex = TX.terrainRockTexture();
  const pineBarkTex = TX.pineBarkTexture(), spruceCardTex = TX.spruceBranchTexture(), pineTuftTex = TX.pineTuftTexture();
  return {
    bark: baseMoss(windify(lam({ map: spruceBarkTex }), TREE_SWAY, 0, 'bark'), 0.2),
    // pensaiden rungot kallistuvat yhdessä lehvästön kanssa (kataja, pihlajan/pajun vesat): ei irtoavia oksia
    shrubBark: windify(lam({ map: spruceBarkTex }), TREE_SWAY, 0, 'sbark', 0.9),
    pineBark: baseMoss(windify(lam({ map: pineBarkTex }), TREE_SWAY, 0, 'pbark'), 0.15),
    // Suon pienet kitumännyt taittuvat pelaajan alta (eivät törmää): omat materiaalit, joissa tallaus.
    // Vain pienet (pystyskaala < 0,45 eli alle ~2,5 m) taipuvat, isommat pysyvät jäykkinä.
    bogPineBark: windify(lam({ map: pineBarkTex }), TREE_SWAY, 0, 'bpbark', 1, { ang: 0.8, maxS: 0.45 }),
    bogPineTufts: windify(lam({ map: pineTuftTex, alphaTest: 0.5, side: THREE.DoubleSide }), TREE_SWAY, 0.03, 'bptuft', 1, { ang: 0.8, maxS: 0.45 }),
    birchBark: baseMoss(windify(lam({ map: TX.birchTrunkTexture() }), TREE_SWAY * 1.6, 0, 'bbark'), 0.12),   // koivun runko: v koko korkeudelta
    shrubBirchBark: windify(lam({ map: birchBarkTex }), 0.08, 0, 'sbbark', 1.1),   // sama huojunta kuin lehdillä (bushLeaves): vesat ja lehdet liikkuvat yhdessä
    mossBark: mossify(lam({ map: TX.mossyBarkTexture() }), 1.0, 'bark'),
    needles: windify(lam({ map: needleTex, alphaTest: 0.5, side: THREE.DoubleSide }), TREE_SWAY, 0.025, 'needle', 0.9),
    spruceCards: windify(lam({ map: spruceCardTex, alphaTest: 0.5, side: THREE.DoubleSide }), TREE_SWAY, 0.03, 'sprcard'),
    pineTufts: windify(lam({ map: pineTuftTex, alphaTest: 0.5, side: THREE.DoubleSide }), TREE_SWAY, 0.03, 'pinetuft'),
    birchLeaves: windify(lam({ map: TX.birchLeafCardTexture(), alphaTest: 0.5, side: THREE.DoubleSide }), TREE_SWAY * 1.6, 0.05, 'birch'),
    bushLeaves: windify(lam({ map: bushLeaf, alphaTest: 0.5, side: THREE.DoubleSide }), 0.08, 0.02, 'bush', 1.1),
    rock: mossify(lam({ map: TX.boulderTexture() }), 0.6, 'rock'),
    shoreRock: lam({ map: TX.boulderTexture() }),   // rantakivet: veden huuhtomia, ei sammalta
    blueberryLeaves: windify(lam({ map: TX.blueberryTexture(), alphaTest: 0.5, side: THREE.DoubleSide }), 0.12, 0.01, 'blueb', 0.6),
    cloudberryLeaves: windify(lam({ map: TX.cloudberryLeafTexture(), alphaTest: 0.5, side: THREE.DoubleSide }), 0.05, 0.01, 'cloudb'),
    sedge: windify(lam({ map: TX.sedgeTexture(), alphaTest: 0.5, side: THREE.DoubleSide }), 0.16, 0.015, 'sedge', 0.8),
    bogShrub: windify(lam({ map: TX.bogShrubTexture(), alphaTest: 0.5, side: THREE.DoubleSide }), 0.06, 0.008, 'bogshrub', 0.7),
    cattailHead: windify(lam({ color: 0x5c3a1e }), 0.12, 0, 'cattailh', 1.0, { swayOnly: true }),   // sama huojunta kuin varrella
    reedStalk: windify(lam({ color: 0x9c9a5a }), 0.1, 0, 'reedstalk', 1.2, { swayOnly: true }),
    reedLeaf: windify(lam({ color: 0x86964e, side: THREE.DoubleSide }), 0.1, 0.012, 'reedleaf', 1.2, { swayOnly: true }),
    reedHead: windify(lam({ color: 0x8a6a62 }), 0.1, 0, 'reedhead', 1.2, { swayOnly: true }),
    lily: lam({ side: THREE.DoubleSide }),
    cattailStalk: windify(lam({ color: 0x6e7c3a }), 0.12, 0, 'cattail', 1.0, { swayOnly: true }),
    cattailLeaf: windify(lam({ map: TX.cattailLeafTexture(), side: THREE.DoubleSide }), 0.12, 0.012, 'cattaill', 1.0, { swayOnly: true }),
    // marjat kallistuvat samoin kuin varpujen lehdet (muuten marjat jäävät leijumaan, kun varpu väistää)
    berryBlue: windify(lam({ color: 0x2c3c9a }), 0.12, 0, 'berryb', 0.6),
    berryRed: windify(lam({ color: 0xe02a40 }), TREE_SWAY * 1.6, 0, 'berryr'),   // sama huojunta kuin vadelman varsilla ja lehdillä   // kirkas vadelmanpunainen: erottuu lehdistä
    // maitohorsma: vihreä varsi, kapeat lehdet, vaaleanpunainen kukkatähkä; heilahtaa läpi kuljettaessa (ei taitu)
    horsmaStem: windify(lam({ color: 0x5c7c36 }), 0.1, 0, 'hstem', 1, { swayOnly: true }),
    horsmaLeaf: windify(lam({ map: TX.leafTexture([86, 132, 58], 74), alphaTest: 0.5, side: THREE.DoubleSide }), 0.1, 0.03, 'hleaf', 1, { swayOnly: true }),
    horsmaFlower: windify(lam({ color: 0xd2508e }), 0.1, 0, 'hflower', 1, { swayOnly: true }),
    // isot pensaat (vadelma, pajupuska): ei tallausta eikä heilahtelua läpi kuljettaessa, vain tuulessa
    alderBark: baseMoss(windify(lam({ map: TX.alderTrunkTexture() }), TREE_SWAY * 1.6, 0, 'abark'), 0.18),   // tervaleppä: tumma kaarna
    alderLeaves: windify(lam({ map: TX.alderLeafCardTexture(), alphaTest: 0.5, side: THREE.DoubleSide }), TREE_SWAY * 1.6, 0.04, 'alder'),
    twigBark: lam({ map: spruceBarkTex }),   // risut: ei tyvisammalta (makaavat maassa)
    bigShrubBark: windify(lam({ map: spruceBarkTex }), TREE_SWAY, 0, 'bsbark'),
    bigShrubBirchBark: windify(lam({ map: birchBarkTex }), TREE_SWAY * 1.6, 0, 'bsbbark'),
    bigBushLeaves: windify(lam({ map: bushLeaf, alphaTest: 0.5, side: THREE.DoubleSide }), TREE_SWAY * 1.6, 0.02, 'bigbush'),
    berryOrange: windify(lam({ map: TX.cloudberryTexture() }), 0.05, 0, 'berryo'),
    cloudberryStem: windify(lam({ color: 0x6a6a34 }), 0.05, 0, 'cloudbs'),   // sama huojunta kuin marjalla
    keloBark: lam({ map: TX.keloBarkTexture() }),
    naava: windify(lam({ map: TX.naavaTexture(), alphaTest: 0.45, side: THREE.DoubleSide }), TREE_SWAY, 0.06, 'naava'),
    stumpTop: lam({ map: TX.stumpTopTexture() }),
    soil: lam({ map: TX.terrainSoilTexture(), color: 0x8a6a4a }),
    anthill: lam({ map: TX.anthillTexture() }),
    anthillTwig: lam({ color: 0x5a4434 }),
    mushStem: lam({ color: 0xeee6d2 }),
    mushCap: lam({ map: TX.mushroomCapTexture() }),
    moss: lam({ map: TX.mossTexture() }),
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
