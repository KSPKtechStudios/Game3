// Nykyaikainen renderöintiketju (retromallit + moderni valo):
//  1. SSAO           – varjostus syvyyspuskurista (toimii myös alphatestatulle lehvästölle), puolikas resoluutio + sumennus
//  2. Volumetrinen valo – säde kameralta jokaiseen pikseliin, näytteet auringon varjokartasta: oikeat valonsäteet
//                      oksiston läpi kaikista kulmista (Henyey–Greenstein-sironta), puolikas resoluutio + sumennus
//  3. Kokoaminen     – AO, ilmakehän sumu/usva, analyyttinen vesi: SSR-heijastukset, taittuminen, absorptio,
//                      Fresnel, auringon kimallus ja rantavaahto
//  4. DOF            – syväterävyys, tarkennus pelaajaan (golden angle -näytteet, CoC-painotus)
//  5. Bloom, värimäärittely, kromaattinen aberraatio, filmirae, vinjetti, ACES ja SMAA
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { WATER_LEVEL } from './terrain.js';
import { windState } from './materials.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const COMMON = `
  uniform mat4 projInv; uniform mat4 camWorld; uniform vec3 camPos;
  varying vec2 vUv;
  vec3 viewAt(vec2 uv, float z){ vec4 v = projInv * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
  vec3 worldAt(vec2 uv, float z){ return (camWorld * vec4(viewAt(uv, z), 1.0)).xyz; }
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  // Vedenpinnan leikkaus kameran säteellä (vain kun kamera on pinnan yläpuolella)
  float waterT(vec3 ro, vec3 rd){ if (rd.y >= -1e-4 || ro.y <= ${WATER_LEVEL.toFixed(1)}) return 1e9; return (${WATER_LEVEL.toFixed(1)} - ro.y) / rd.y; }
`;

// ---------- SSAO ----------
const AO_FS = COMMON + `
  uniform sampler2D tDepth; uniform mat4 proj; uniform vec2 res; uniform vec3 kernel[12]; uniform float radius;
  vec3 vp(vec2 uv){ return viewAt(uv, textureLod(tDepth, uv, 0.0).x); }
  void main(){
    float z = textureLod(tDepth, vUv, 0.0).x;
    if (z >= 0.99999) { gl_FragColor = vec4(1.0); return; }
    vec3 p = vp(vUv);
    vec2 px = 1.0 / res;
    vec3 r = vp(vUv + vec2(px.x, 0.0)) - p, l = p - vp(vUv - vec2(px.x, 0.0));
    vec3 u = vp(vUv + vec2(0.0, px.y)) - p, d = p - vp(vUv - vec2(0.0, px.y));
    vec3 dx = abs(r.z) < abs(l.z) ? r : l, dy = abs(u.z) < abs(d.z) ? u : d;
    vec3 cr = cross(dx, dy);
    if (dot(cr, cr) < 1e-14) { gl_FragColor = vec4(1.0); return; }
    vec3 n = normalize(cr);
    float a = ign(gl_FragCoord.xy) * 6.2831;
    vec3 rv = vec3(cos(a), sin(a), 0.0);
    vec3 t = normalize(rv - n * dot(rv, n)); vec3 b = cross(n, t);
    mat3 tbn = mat3(t, b, n);
    float rad = radius * (1.0 + -p.z * 0.02);
    float occ = 0.0;
    for (int i = 0; i < 12; i++) {
      vec3 s = p + tbn * kernel[i] * rad;
      vec4 c = proj * vec4(s, 1.0);
      vec2 suv = c.xy / c.w * 0.5 + 0.5;
      float sz = vp(suv).z;
      float range = smoothstep(0.0, 1.0, rad / abs(p.z - sz));
      occ += (sz >= s.z + 0.03 * rad ? 1.0 : 0.0) * range;
    }
    float ao = 1.0 - occ / 12.0;
    ao = mix(ao, 1.0, smoothstep(50.0, 90.0, -p.z));
    gl_FragColor = vec4(vec3(pow(clamp(ao, 0.0, 1.0), 1.6)), 1.0);
  }`;

// ---------- Volumetrinen valo ----------
const VOL_FS = COMMON + `
  #include <packing>
  uniform sampler2D tDepth; uniform sampler2D tShadow; uniform mat4 shadowMatrix;
  uniform vec3 lightDir; uniform vec3 lightColor; uniform float density; uniform float maxDist; uniform float gAniso;
  #define STEPS 40
  float hg(float c, float g){ float g2 = g * g; return (1.0 - g2) / (12.566 * pow(1.0 + g2 - 2.0 * g * c, 1.5)); }
  void main(){
    float z = textureLod(tDepth, vUv, 0.0).x;
    vec3 wp = worldAt(vUv, z);
    vec3 rd = wp - camPos; float L = length(rd); rd /= L;
    if (z >= 0.99999) L = maxDist;
    L = min(min(L, maxDist), waterT(camPos, rd));
    float stepL = L / float(STEPS);
    vec3 pos = camPos + rd * stepL * ign(gl_FragCoord.xy);
    float acc = 0.0;
    for (int i = 0; i < STEPS; i++) {
      vec4 sc = shadowMatrix * vec4(pos, 1.0);
      vec3 s = sc.xyz / sc.w;
      float lit = 1.0;
      if (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && s.z < 1.0)
        lit = step(s.z - 0.0015, unpackRGBAToDepth(textureLod(tShadow, s.xy, 0.0)));
      float hfall = exp(-max(pos.y - camPos.y + 3.0, 0.0) * 0.035);   // tiheämpää maan lähellä
      acc += lit * hfall;
      pos += rd * stepL;
    }
    float c = dot(rd, lightDir);
    float phase = mix(hg(c, gAniso), 0.0796, 0.35);
    gl_FragColor = vec4(clamp(lightColor * acc * stepL * density * phase * 12.566, 0.0, 20.0), 1.0);
  }`;

// Erotettava 9-näytteen gaussinen sumennus (AO / volumetriikka)
// Syvyyttä kunnioittava (bilateraalinen) erotettava sumennus: AO ja volumetrinen valo eivät vuoda
// runkojen ja muiden etualan kohteiden reunojen yli (ei hehkuvia "haloja").
const BLUR_FS = `
  uniform sampler2D tInput; uniform sampler2D tDepth; uniform vec2 dir; uniform float near; uniform float far; varying vec2 vUv;
  float lin(vec2 uv){ float z = textureLod(tDepth, uv, 0.0).x; return near * far / (far - z * (far - near)); }
  void main(){
    float dc = lin(vUv);
    vec4 acc = textureLod(tInput, vUv, 0.0) * 0.227; float wsum = 0.227;
    float offs[2]; offs[0] = 1.3846; offs[1] = 3.2308;
    float wts[2]; wts[0] = 0.3162; wts[1] = 0.0703;
    for (int i = 0; i < 2; i++) for (int s = -1; s <= 1; s += 2) {
      vec2 uv = vUv + dir * offs[i] * float(s);
      float w = wts[i] * exp(-abs(lin(uv) - dc) / (0.04 * dc + 0.05));
      acc += textureLod(tInput, uv, 0.0) * w; wsum += w;
    }
    gl_FragColor = acc / wsum;
  }`;

// ---------- Kokoaminen: AO + sumu + vesi + volumetriikka ----------
const COMP_FS = COMMON + `
  uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D tAO; uniform sampler2D tVol;
  uniform mat4 viewProj; uniform float time; uniform float aoStrength; uniform float ssr;
  uniform sampler2D tRefl; uniform sampler2D tReflDepth; uniform mat4 reflViewProj; uniform mat4 reflProjInv; uniform mat4 reflCamWorld; uniform vec3 reflCamPos; uniform float planar;
  uniform vec3 fogColor; uniform vec3 fogSun; uniform float fogDensity; uniform float mist; uniform float bog; uniform float heat;
  uniform sampler2D waveTex; uniform vec2 waveOrigin; uniform float waveSize; uniform float waveActive; uniform float windAmt; uniform vec2 windDir; uniform vec2 waveDir; uniform vec2 foamOff; uniform vec2 algaeOff;
  uniform sampler2D bogTex; uniform vec2 bogOrigin; uniform float bogSize;
  float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y); }
  // Pikselitaidevaahto: maailmaan kiinnitetty 3,6 cm pikseliruudukko (hieno), kuplat ja läikät kynnystetään
  // vaahdon määrällä. Kaukana, missä pikseli on näyttöpikseliä pienempi, palautetaan pehmeä keskiarvo (ei välkettä).
  float pixFoam(vec2 p, float amt, float dist){
    vec2 c = floor(p * 28.0);
    // kuplaisa, pitsimäinen kuvio: pieni mittakaava hallitsee, isompi vain ryhmittelee
    float v = hash12(floor(c / 8.0) + 17.0) * 0.25 + hash12(floor(c / 3.0) + 3.0) * 0.3 + hash12(c) * 0.45;
    return mix(step(1.0 - amt * 0.75, v), amt * 0.6, smoothstep(10.0, 28.0, dist));
  }
  uniform vec3 lightDir; uniform vec3 lightColor; uniform vec3 skyTop; uniform float sunSpread;
  uniform vec2 halfRes; uniform float near; uniform float far;
  float linZ(vec2 uv){ float z = textureLod(tDepth, uv, 0.0).x; return near * far / (far - z * (far - near)); }
  // Bilateraalinen ylösskaalaus: puolikkaan resoluution AO/valo ei vuoda runkojen reunojen yli
  vec4 upsample(sampler2D t, vec2 uv){
    vec2 p = uv * halfRes - 0.5; vec2 f = fract(p); vec2 base = (floor(p) + 0.5) / halfRes;
    float dc = linZ(uv);
    vec4 acc = vec4(0.0); float ws = 0.0;
    for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
      vec2 o = vec2(float(i), float(j));
      vec2 suv = base + o / halfRes;
      float bw = (i == 0 ? 1.0 - f.x : f.x) * (j == 0 ? 1.0 - f.y : f.y);
      float w = (bw + 1e-3) * exp(-abs(linZ(suv) - dc) / (0.03 * dc + 0.05));
      acc += textureLod(t, suv, 0.0) * w; ws += w;
    }
    return acc / max(ws, 1e-5);
  }
  float distAt(vec2 uv){ float z = textureLod(tDepth, uv, 0.0).x; return z >= 0.99999 ? 1e5 : length(worldAt(uv, z) - camPos); }
  // Tuulen nostamat aallot: komponentit tuulen suunnan ympärillä, syvän veden dispersio w = sqrt(g k)
  // (pitkät aallot kulkevat nopeammin). Voimakkuus tuulen mukaan; lyhyet väreet häivytetään kaukana.
  vec2 waveGrad(vec2 p, float foot, float dist){
    // Aaltojen suunta on kiinteä: jos suunta seuraisi tuulta, vaihe dot(d, p) * k muuttuisi kaukana origosta (p satoja
    // metrejä) satoja radiaaneja sekunnissa tuulen kääntyessä -> pinta väreili levottomasti. Tuuli muuttaa vain voimakkuutta.
    vec2 wd = waveDir;
    float amp = 0.45 + windAmt * 2.4;                                     // tyynellä väreitä, myrskyllä kunnon aallokko
    vec2 g = vec2(0.0);
    // järven tuuliaallokko on lyhyttä (lyhyt pyyhkäisymatka): pisin aalto ~5 m, ei meren 15 m mainingit
    float k = 1.2;
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      float a = (fract(sin(fi * 12.9898) * 43758.5453) - 0.5) * 1.3;      // suunnan hajonta
      vec2 d = vec2(wd.x * cos(a) - wd.y * sin(a), wd.x * sin(a) + wd.y * cos(a));
      // suodatus pikselin jalanjäljen mukaan: aalto, jonka pituus on alle ~3 pikseliä, häivytetään (muuten se
      // laskostuu pikselöityyn kuvaan ja heijastukset/kiilto välkkyvät ruudusta toiseen = "tärinä")
      // lyhyillä aalloilla pienempi jyrkkyys (luonnollinen spektri), ja ne häivytetään jo lähellä
      float s = 0.034 * amp * sqrt(1.2 / k) * 1.35 * (1.0 - smoothstep(0.3, 1.2, k * foot)) * (1.0 - smoothstep(30.0 / k, 140.0 / k, dist));   // ennen 6/k-30/k: pisinkin aalto katosi jo ~25 m päässä -> järvi näytti tyyneltä
      g += d * cos(dot(d, p) * k - time * sqrt(9.81 * k) * 0.55 + fi * 1.7) * s;   // hidastettu: rauhallisempi liike
      k *= 1.45;
    }
    return g;
  }
  // Heijastuksen näyte: pieni ristisumennus (5 näytettä), jotta ohuet rungot eivät välky pikselistä toiseen
  vec3 reflTap(vec2 uv){
    vec2 px = 1.5 / vec2(textureSize(tScene, 0));
    return textureLod(tScene, uv, 0.0).rgb * 0.36
      + (textureLod(tScene, uv + vec2(px.x, 0.0), 0.0).rgb + textureLod(tScene, uv - vec2(px.x, 0.0), 0.0).rgb
       + textureLod(tScene, uv + vec2(0.0, px.y), 0.0).rgb + textureLod(tScene, uv - vec2(0.0, px.y), 0.0).rgb) * 0.16;
  }
  vec3 applyFog(vec3 col, vec3 wp, float dist, vec3 rd){
    vec3 fc = mix(fogColor, fogSun, pow(max(dot(rd, lightDir), 0.0), sunSpread)) * mix(vec3(1.0), vec3(1.07, 1.0, 0.84), heat);   // helteessä lämmin auer
    float fog = (1.0 - exp(-dist * fogDensity * (1.0 + heat * 0.35))) * mix(0.6, 1.0, exp(-max(wp.y, 0.0) * 0.015));
    float wave = 0.75 + 0.25 * sin(wp.x * 0.05 + time * 0.2) * sin(wp.z * 0.04 - time * 0.15);
    float m = (1.0 - exp(-dist * 0.035)) * exp(-max(wp.y - 0.6, 0.0) * 0.38) * mist * wave;
    fog = clamp(fog + m * (1.0 - fog), 0.0, 0.97);
    return mix(col, fc, fog);
  }
  void main(){
    float z = textureLod(tDepth, vUv, 0.0).x;
    // Helle avosuolla (kirkas kesäpäivä, ei puita): taivaanranta väreilee aivan hieman (ei aavikkoa)
    vec2 cuv = vUv;
    if (heat > 0.01) {
      vec3 hp = worldAt(vUv, z); vec3 hd = normalize(hp - camPos);
      float hdist = z >= 0.99999 ? 400.0 : length(hp - camPos);
      float hs = heat * smoothstep(50.0, 160.0, hdist) * (1.0 - smoothstep(0.0, 0.08, abs(hd.y)));   // vain kaukana taivaanrannassa
      cuv += vec2(sin(vUv.y * 300.0 + time * 4.0) * 0.00035, 0.0) * hs;                                 // tuskin havaittava
    }
    vec3 col = textureLod(tScene, cuv, 0.0).rgb;
    bool sky = z >= 0.99999;
    vec3 wp = worldAt(vUv, z);
    vec3 rd = normalize(wp - camPos);
    float dist = sky ? 1e5 : length(wp - camPos);
    if (!sky) col *= mix(1.0, upsample(tAO, vUv).r, aoStrength);

    float tw = waterT(camPos, rd);
    // veden pinnan pikselikoko maailmassa (derivaatat lasketaan yhtenäisessä ohjausvuossa, ennen haaraa);
    // vinosti katsottaessa jalanjälki venyy katseen suuntaan, mikä tulee derivaatoista suoraan
    vec2 Pw = camPos.xz + rd.xz * min(tw, 2000.0);
    float foot = max(length(dFdx(Pw)), length(dFdy(Pw)));
    if (tw < dist) {
      // ---- Vesi ----
      vec3 P = camPos + rd * tw;
      // Valheimin tapaan pinta on sileä ja realistinen; pikseligrafiikkaa on vain vaahdossa ja levässä
      vec2 Pq = P.xz;
      vec2 g = waveGrad(Pq, clamp(foot, 0.002, 5.0), tw) * mix(1.0, 0.6, smoothstep(60.0, 260.0, tw));
      // Myrskyaallokko avovedellä: pitkä (~9 m) aalto tuulen suunnassa, jonka harjoille syntyy vaahtopäitä.
      // Avoimuus arvioidaan veden syvyydestä katseen suunnassa (matalalla rannassa ei aallokkoa).
      float openW = smoothstep(1.2, 4.0, dist - tw);
      float storm = smoothstep(0.38, 0.85, windAmt) * openW;
      const float KS = 0.7;
      float phS = dot(waveDir, Pq) * KS - time * sqrt(9.81 * KS) * 0.62;
      vec2 wd2 = vec2(-waveDir.y, waveDir.x);
      float phS2 = dot(normalize(waveDir + wd2 * 0.45), Pq) * KS * 1.37 - time * sqrt(9.81 * KS * 1.37) * 0.62 + 1.3;
      g += (waveDir * cos(phS) * 0.11 + normalize(waveDir + wd2 * 0.45) * cos(phS2) * 0.06) * storm * (1.0 - smoothstep(0.6, 1.6, KS * foot));
      // Pelaajan ympärillä simuloitu aaltokenttä (waterfx.js): kallistus korkeuskentän keskeiserotuksista
      vec2 wuv = (Pq - waveOrigin) / waveSize; vec2 gw = vec2(0.0); float fm = 0.0;
      if (waveActive > 0.0 && wuv.x > 0.0 && wuv.y > 0.0 && wuv.x < 1.0 && wuv.y < 1.0) {
        float e = 1.0 / 128.0;
        float hl = textureLod(waveTex, wuv - vec2(e, 0.0), 0.0).r, hr = textureLod(waveTex, wuv + vec2(e, 0.0), 0.0).r;
        float hd = textureLod(waveTex, wuv - vec2(0.0, e), 0.0).r, hu = textureLod(waveTex, wuv + vec2(0.0, e), 0.0).r;
        float edge = smoothstep(0.0, 0.12, min(min(wuv.x, wuv.y), min(1.0 - wuv.x, 1.0 - wuv.y)));
        gw = clamp(vec2(hr - hl, hu - hd) / 0.4, vec2(-0.8), vec2(0.8)) * edge * waveActive;
        fm = textureLod(waveTex, wuv, 0.0).g * edge * waveActive;
        g += gw;
      }
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
      float under = dist - tw;
      vec2 ruv = vUv + n.xz * 0.025 * min(under, 1.0);
      vec3 refr = distAt(ruv) > tw ? textureLod(tScene, ruv, 0.0).rgb : col;
      if (sky) under = 60.0;
      // Suomalainen järvivesi: humus ja levä vaimentavat punaista ja sinistä -> matalassa vihertävä, näkyvyys
      // pari metriä. Syvä vesi on tummaa, ja sen värin antaa taivaan heijastus (kirkkaalla säällä syvän sininen).
      // Suolla humusvesi: ruskea, nopeasti läpinäkymätön.
      // suon vesi ruuduittain suokartasta (järvi suon laidalla pysyy järvivetenä); kartan ulkopuolella vanha arvio
      vec2 buv = (P.xz - bogOrigin) / bogSize;
      float bw = (buv.x > 0.0 && buv.y > 0.0 && buv.x < 1.0 && buv.y < 1.0) ? smoothstep(0.35, 0.8, textureLod(bogTex, buv, 0.0).r) : bog;
      // suolla humusvesi: ruskeanvihreä, samea, nopeasti läpinäkymätön (sininen vaimenee eniten)
      vec3 trans = exp(-under * mix(vec3(1.25, 0.55, 1.05), vec3(3.2, 2.9, 4.6), bw));
      vec3 deep = mix(fogColor * vec3(0.05, 0.1, 0.07) + skyTop * vec3(0.01, 0.025, 0.04), (fogColor * 0.5 + lightColor * 0.2) * vec3(0.08, 0.105, 0.04), bw);
      vec3 waterCol = refr * trans + deep * (1.0 - trans);
      // SSR: marssitaan heijastussädettä maailmassa ja verrataan syvyyspuskuriin
      // heijastussäde loivemmalla normaalilla: heijastus väreilee pehmeästi eikä hypi (välkyntä)
      vec3 r = reflect(rd, normalize(vec3(-g.x * 0.5, 1.0, -g.y * 0.5))); r.y = abs(r.y);
      vec3 refl = mix(fogColor, skyTop, clamp(r.y * 2.0, 0.0, 1.0));
      if (planar > 0.5) {
        // Peiliheijastus: maailma piirretty peilikameralla veden alta (vino lähitaso leikkaa vedenalaisen pois).
        // Näkee myös ruudun ulkopuolelle, joten heijastus on oikea kaikista kulmista. Aallot vääristävät näytettä.
        vec4 c = reflViewProj * vec4(P, 1.0);
        vec2 ruv = clamp(c.xy / c.w * 0.5 + 0.5 + vec2(-g.x, -g.y) * 0.32, vec2(0.001), vec2(0.999));
        float rz = textureLod(tReflDepth, ruv, 0.0).x;
        vec3 rc = textureLod(tRefl, ruv, 0.0).rgb;
        if (rz < 0.99999) {
          vec4 vv = reflProjInv * vec4(ruv * 2.0 - 1.0, rz * 2.0 - 1.0, 1.0);
          vec3 rw = (reflCamWorld * vec4(vv.xyz / vv.w, 1.0)).xyz;
          rc = applyFog(rc, rw, length(rw - reflCamPos), r);   // sama ilmakehä kuin suoraan katsottuna (kuljettu matka)
        }
        refl = rc;
      } else if (ssr > 0.5) {
        vec3 q = P; float stepL = 0.35; vec2 lastSky = vec2(-1.0);
        for (int i = 0; i < 30; i++) {
          float st = stepL;
          float qdPrev = length(q - camPos);
          q += r * st; stepL *= 1.2;
          vec4 c = viewProj * vec4(q, 1.0);
          if (c.w <= 0.0) break;
          vec2 suv = c.xy / c.w * 0.5 + 0.5;
          if (suv.x < 0.0 || suv.y < 0.0 || suv.x > 1.0 || suv.y > 1.0) break;
          float sd = distAt(suv), qd = length(q - camPos);
          if (sd > 9e4) { lastSky = suv; continue; }
          // osuma vain, jos säde ylitti pinnan tämän askeleen aikana (edellinen piste pinnan edessä). Pelkkä
          // "säde on syvyyspuskurin takana" hyväksyisi myös säteen, joka kulkee kaukana puiden takaa: silloin
          // vastarannan puut venyivät pitkiksi haamuiksi koko järven yli (askelpituuden mukana kasvanut toleranssi).
          if (qd > sd && sd > qdPrev - 0.4) {
            // tarkennus puolitushaulla: osumakohta ei hypi askelvälin sisällä ruudusta toiseen (välkyntä)
            vec3 qa = q - r * st, qb = q;
            for (int j = 0; j < 5; j++) {
              vec3 qm = (qa + qb) * 0.5; vec4 cm = viewProj * vec4(qm, 1.0);
              vec2 um = cm.xy / cm.w * 0.5 + 0.5;
              if (length(qm - camPos) > distAt(um)) qb = qm; else qa = qm;
            }
            c = viewProj * vec4(qb, 1.0); suv = clamp(c.xy / c.w * 0.5 + 0.5, 0.0, 1.0);
            // varmistus: tarkennettu piste on oikeasti pinnalla. Jos säde vain kulki puun siluetin takaa,
            // puolitushaku päätyy siluetin reunaan säteen ollessa kaukana pinnan takana -> ei osumaa, jatketaan.
            float qdb = length(qb - camPos);
            if (qdb - distAt(suv) > max(0.8, qdb * 0.04)) continue;
            vec2 e = abs(suv * 2.0 - 1.0);
            float fade = 1.0 - smoothstep(0.8, 1.0, max(e.x, e.y));
            refl = mix(refl, reflTap(suv), fade);
            lastSky = vec2(-1.0);
            break;
          }
        }
        if (lastSky.x >= 0.0) refl = reflTap(lastSky);
      }
      float F = 0.02 + 0.98 * pow(1.0 - max(dot(n, -rd), 0.0), 5.0);
      // pehmeä rantaviiva: heijastus ja kiilto häivytetään ensimmäisten senttien matkalla, jottei maastoverkon
      // kolmioiden ja vesitason leikkaus piirry teräväksi viivaksi
      float edgeW = smoothstep(0.0, 0.07, under);
      refl *= mix(vec3(1.0), vec3(0.62, 0.66, 0.5), bw);            // suolla tumma, sameapintainen vesi heijastaa himmeämmin
      col = mix(waterCol, refl, F * edgeW * mix(1.0, 0.6, bw));
      col += lightColor * min(pow(max(dot(r, lightDir), 0.0), 4000.0) * 6.0, 1.6) * edgeW;     // auringon kimallus: terävä, pieni kiekko
      // Valo siroaa aallon läpi (Valheimin turkoosi hehku): auringon puolelta katsottaessa aallonrinteet hehkuvat
      // veden omalla värillä; järvellä vihertävä, suolla ruskea. Voimistuu tuulen ja aaltojen mukana.
      float sss = pow(max(dot(rd, lightDir), 0.0), 3.0) * 0.6 + 0.25;
      vec3 sssCol = mix(vec3(0.05, 0.16, 0.12), vec3(0.08, 0.06, 0.02), bw) * lightColor;
      col += sssCol * sss * clamp(length(g) * 2.5, 0.0, 1.0) * smoothstep(0.3, 1.5, under) * 0.35;
      // aaltojen rinteet: valoa kohti kallistuva puoli heijastaa kirkkaamman taivaan, poispäin tumman -> renkaat erottuvat
      float wl = dot(gw, normalize(lightDir.xz + vec2(1e-4)));
      col *= 1.0 + clamp(wl * 0.45, -0.2, 0.25);
      col += lightColor * pow(max(dot(r, lightDir), 0.0), 40.0) * 0.08 * min(length(gw) * 3.0, 1.0);
      // Vaahto (pikselitaidetta): pelaajan kuohuttama (aaltosimulaatio), rantaviivan kapea vaahto ja tuulella
      // avoveden aallonharjoilla harvakseltaan. Vaahto ajelehtii hitaasti; suolla humusvesi vaahtoaa vähemmän.
      vec2 drift = P.xz + vec2(time * 0.05, time * 0.03);
      float shore = (1.0 - smoothstep(0.0, 0.16, under)) * (0.45 + 0.35 * sin(P.x * 0.9 + time * 0.7) * sin(P.z * 0.8 - time * 0.5));
      // Vaahtopäät (Valheimin tapaan): tuulella aaltojen mukana kulkevia pehmeitä, laikukkaita vaahtolauttoja,
      // reunoilta hienosti pikselöityjä; myrskyllä paljon, tyynellä ei lainkaan
      vec2 wcp = P.xz - foamOff;   // ajelehtiminen kertyy CPU:lla (time * windDir hyppisi tuulen kääntyessä)
      float wcN = vnoise(wcp * 0.22) * 0.55 + vnoise(wcp * 0.8 + 13.0) * 0.3 + vnoise(wcp * 2.6 - 5.0) * 0.15;
      float crest = smoothstep(0.74 - windAmt * 0.35, 0.92, wcN) * smoothstep(0.12, 0.5, windAmt) * smoothstep(0.6, 3.0, under) * (1.0 - bw) * 0.7;
      float famt = clamp(max(max(fm * 1.15, shore * windAmt * 0.8 * (1.0 - bw)), crest), 0.0, 1.0);   // tyynellä eikä suolla rantavaahtoa
      float px = pixFoam(drift, famt, tw);
      vec3 foamCol = (fogColor * 0.55 + lightColor * 0.32 + skyTop * 0.25) * mix(1.0, 0.82, bw);
      col = mix(col, foamCol * mix(1.0, 1.25, fm), px * mix(0.35, 0.9, famt));   // pelaajan kuohu vahvempana ja kirkkaampana
      // Vaahtopäät (pikselitaidetta): myrskyaallon harjalle murtuvia valkoisia harjoja. Jokainen vaahtopää kuuluu
      // tiettyyn aallonharjaan (harjan järjestysnumero säilyy aallon kulkiessa), joten se liikkuu aallon mukana,
      // syntyy, murtuu ja sammuu. Muoto: harjan suuntainen kirkas etureuna, vaaleampi runko ja perään jäävä,
      // rasteroitu ja ohentuva vaahtojuova. Ruudukko on maailmassa ja karkenee etäisyyden mukaan kahden potensseina.
      float capCell = exp2(ceil(log2(max(0.16, foot * 1.2))));
      vec2 cq = (floor(Pq / capCell) + 0.5) * capCell;
      float cph = dot(waveDir, cq) * KS - time * sqrt(9.81 * KS) * 0.62 - 1.5708;   // harja kohdassa 0 (mod 2pi)
      float crestN = floor(cph / 6.2832 + 0.5);
      float dm = (cph - crestN * 6.2832) / KS;               // metrejä harjasta: + edessä (myötätuuleen), - takana
      float along = dot(wd2, cq);
      const float SEG = 3.2;
      float segN = floor(along / SEG);
      vec2 cid = vec2(segN, crestN);
      float hA = hash12(cid + 11.3), hB = hash12(cid + 27.1), hC = hash12(cid + 4.7);
      float wn = smoothstep(0.4, 1.0, windAmt);
      float exists = step(hA, 0.18 + 0.42 * wn);
      float age = fract(time * 0.11 + hB);                    // murtuu (0-0,15), kuohuu, hajoaa juovaksi (~0,6)
      float env = smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.35, 0.6, age));
      float trailEnv = smoothstep(0.05, 0.2, age) * (1.0 - smoothstep(0.5, 0.85, age));
      float c0 = (0.25 + 0.5 * hC) * SEG, halfL = SEG * (0.16 + 0.22 * hash12(cid + 9.9)) * (0.6 + 0.4 * env);
      float ax = (along - segN * SEG - c0) / max(halfL, 1e-3);
      float prof = max(0.0, 1.0 - ax * ax);                   // harjan paksuus pituussuunnassa
      float dith = hash12(floor(cq / capCell) + crestN * 3.7);
      float core = step(-0.12 * prof, dm) * step(dm, 0.16 * prof) * step(0.05, prof) * env;
      float body = step(-0.45 * prof, dm) * step(dm, 0.24 * prof) * step(0.02, prof) * env * step(dith, 0.85);
      float tl = clamp(-dm / (2.4 * sqrt(prof + 0.01)), 0.0, 1.0);
      float trail = step(0.0, -dm) * step(-dm, 2.4) * step(0.01, prof) * step(dith, (1.0 - tl) * 0.55 * trailEnv);
      float capOn = exists * storm * (1.0 - bw);
      // murtuvan harjan etupuolella aallon jyrkkä etupinta: tummempi kaistale (vaahto erottuu päältä)
      float face = step(0.16 * prof, dm) * step(dm, 0.42 * prof) * step(0.05, prof) * env;
      float tone = hash12(floor(cq / (capCell * 2.0)) + crestN);   // kaksi sävyä isommissa pikseleissä
      vec3 fW = foamCol * 1.5 + vec3(0.09), fB = foamCol * 1.18 + vec3(0.02, 0.04, 0.05), fT = foamCol * 0.98 + vec3(0.0, 0.03, 0.04);
      col = mix(col, col * 0.72, face * capOn * 0.8);
      col = mix(col, fT, trail * capOn * 0.7);
      col = mix(col, mix(fB, fW, step(0.6, tone) * 0.6), body * capOn * 0.92);
      col = mix(col, mix(fW, fB, step(0.82, dith) * 0.7), core * capOn);
      // suoveden pinnalla levää ja limaskaa pikselilauttoina (ajelehtii hitaasti tuulen mukana)
      if (bw > 0.01) {
        vec2 ap = P.xz + algaeOff;
        float scumN = vnoise(ap * 0.3) * 0.6 + vnoise(ap * 1.1 + 7.0) * 0.4;
        float scum = smoothstep(0.55, 0.8, scumN) * bw;
        float apx = mix(step(1.0 - scum * 0.8, hash12(floor(ap * 28.0) + 5.0)), scum * 0.8, smoothstep(10.0, 28.0, tw));
        vec3 algae = (fogColor * 0.22 + lightColor * 0.08) * mix(vec3(0.3, 0.42, 0.1), vec3(0.42, 0.46, 0.14), hash12(floor(ap * 28.0) + 41.0));
        col = mix(col, algae, apx * 0.85 * edgeW);
      }
      wp = P; dist = tw; sky = false;
    }
    if (!sky) col = applyFog(col, wp, dist, rd);
    col *= mix(vec3(1.0), vec3(1.05, 1.01, 0.92), heat);   // helteen paahtava, lämmin valo
    vec3 vol = upsample(tVol, vUv).rgb;
    col += vol / (1.0 + 0.6 * vol);   // pehmeä kompressio: sironta ei koskaan puhkaise kuvaa valkoiseksi
    gl_FragColor = vec4(clamp(col, 0.0, 60.0), clamp(dist, 0.0, 6e4));   // rajaus: yksikään virhe ei pääse bloomiin
  }`;

// ---------- Syväterävyys ----------
const DOF_FS = `
  uniform sampler2D tInput; uniform vec2 res; uniform float focus; uniform float maxR; uniform float enabled; varying vec2 vUv;
  float coc(float d){
    float far = smoothstep(focus + 45.0, focus + 220.0, d);
    float near = 1.0 - smoothstep(0.2, max(focus * 0.25, 0.3), d);
    return max(far, near) * maxR;
  }
  void main(){
    vec4 c = textureLod(tInput, vUv, 0.0);
    c.rgb = clamp(c.rgb, 0.0, 60.0);
    if (enabled < 0.5) { gl_FragColor = vec4(c.rgb, 1.0); return; }
    float r0 = coc(c.a);
    if (r0 < 0.5) { gl_FragColor = vec4(c.rgb, 1.0); return; }
    vec3 acc = c.rgb; float w = 1.0;
    for (int i = 1; i < 24; i++) {
      float fi = float(i);
      float rr = sqrt(fi / 24.0) * r0;
      float a = fi * 2.39996;
      vec2 o = vec2(cos(a), sin(a)) * rr / res;
      vec4 s = textureLod(tInput, vUv + o, 0.0);
      float sw = smoothstep(rr - 1.0, rr + 1.0, coc(s.a) + 0.5 * step(s.a, c.a + 0.5) * r0);
      acc += s.rgb * sw; w += sw;
    }
    gl_FragColor = vec4(clamp(acc / w, 0.0, 60.0), 1.0);
  }`;

const GRADE_FS = `
  uniform sampler2D tDiffuse; uniform float night; uniform float forest; uniform float lehto; uniform float time; uniform float grain; uniform float ca;
  varying vec2 vUv;
  void main(){
    vec2 dc = vUv - 0.5;
    vec2 off = dc * ca * 0.0012;
    vec3 c = vec3(textureLod(tDiffuse, vUv + off, 0.0).r, textureLod(tDiffuse, vUv, 0.0).g, textureLod(tDiffuse, vUv - off, 0.0).b);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(c, c * vec3(0.84, 0.98, 1.1), (1.0 - smoothstep(0.0, 0.35, l)) * 0.22);
    c = mix(c, c * vec3(1.1, 1.0, 0.86), smoothstep(0.35, 1.4, l) * 0.16 * (1.0 - night));
    c = mix(vec3(l), c, 1.06 - night * 0.18 - forest * 0.1 + lehto * 0.16);
    c = mix(c, c * vec3(0.92, 1.0, 0.97), forest * 0.4);
    c *= 1.0 - 0.22 * pow(length(dc * vec2(1.1, 1.3)), 2.4);
    float n = fract(sin(dot(vUv * 1000.0 + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    c += n * grain * 0.018 * (0.4 + l);
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }`;

function kernel() {
  const k = [];
  for (let i = 0; i < 12; i++) {
    const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 0.85 + 0.15).normalize();
    const s = i / 12;
    v.multiplyScalar(Math.random() * (0.1 + 0.9 * s * s));
    k.push(v);
  }
  return k;
}

const mk = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o });

// Kaikki omat vaiheet yhtenä composer-passina
class FramePass extends Pass {
  constructor(post) { super(); this.post = post; this.needsSwap = true; }
  render(renderer, writeBuffer) { this.post.buildFrame(renderer, writeBuffer); }
}

export const DEFAULT_GFX = { volumetric: true, ssao: true, ssr: true, dof: false, bloom: true, smaa: true, grain: false };

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    this.gfx = { ...DEFAULT_GFX };
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const W = size.x, H = size.y, hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1);
    this.rtScene = rt(W, H, { depthTexture: new THREE.DepthTexture(W, H) });
    this.rtAO = rt(hw, hh); this.rtAO2 = rt(hw, hh);
    this.rtVol = rt(hw, hh); this.rtVol2 = rt(hw, hh);
    this.rtComp = rt(W, H);
    // peiliheijastus puolella resoluutiolla (vesi sumentaa sen joka tapauksessa)
    this.rtRefl = rt(hw, hh, { depthTexture: new THREE.DepthTexture(hw, hh) });
    this.vcam = new THREE.PerspectiveCamera(); this.vcam.matrixAutoUpdate = false; this.vcam.matrixWorldAutoUpdate = false;
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true;
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
    const cu = () => ({ projInv: { value: new THREE.Matrix4() }, camWorld: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() } });
    const depth = this.rtScene.depthTexture;
    this.aoMat = mk(AO_FS, { ...cu(), tDepth: { value: depth }, proj: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2(hw, hh) }, kernel: { value: kernel() }, radius: { value: 0.45 } });
    this.volMat = mk(VOL_FS, { ...cu(), tDepth: { value: depth }, tShadow: { value: null }, shadowMatrix: { value: new THREE.Matrix4() }, lightDir: { value: new THREE.Vector3() }, lightColor: { value: new THREE.Color() }, density: { value: 0.02 }, maxDist: { value: 90 }, gAniso: { value: 0.55 } });
    this.blurMat = mk(BLUR_FS, { tInput: { value: null }, tDepth: { value: depth }, dir: { value: new THREE.Vector2() }, near: { value: 0.1 }, far: { value: 800 } });
    this.compMat = mk(COMP_FS, {
      ...cu(), tScene: { value: this.rtScene.texture }, tDepth: { value: depth }, tAO: { value: this.white }, tVol: { value: this.black },
      viewProj: { value: new THREE.Matrix4() }, time: { value: 0 }, aoStrength: { value: 0.35 }, ssr: { value: 1 },
      tRefl: { value: this.rtRefl.texture }, tReflDepth: { value: this.rtRefl.depthTexture }, reflViewProj: { value: new THREE.Matrix4() }, reflProjInv: { value: new THREE.Matrix4() }, reflCamWorld: { value: new THREE.Matrix4() }, reflCamPos: { value: new THREE.Vector3() }, planar: { value: 0 },
      fogColor: { value: new THREE.Color() }, fogSun: { value: new THREE.Color() }, fogDensity: { value: 0.005 }, mist: { value: 0.2 }, bog: { value: 0 }, heat: { value: 0 }, bogTex: { value: null }, bogOrigin: { value: new THREE.Vector2(1e9, 1e9) }, bogSize: { value: 384 },
      windAmt: { value: 0 }, windDir: { value: new THREE.Vector2(1, 0) }, waveDir: { value: new THREE.Vector2(0.94, 0.34) }, foamOff: { value: new THREE.Vector2() }, algaeOff: { value: new THREE.Vector2() }, waveTex: { value: null }, waveOrigin: { value: new THREE.Vector2(1e9, 1e9) }, waveSize: { value: 25.6 }, waveActive: { value: 0 },
      lightDir: { value: new THREE.Vector3() }, lightColor: { value: new THREE.Color() }, skyTop: { value: new THREE.Color() }, sunSpread: { value: 5 },
      halfRes: { value: new THREE.Vector2(hw, hh) }, near: { value: 0.1 }, far: { value: 800 },
    });
    this.dofMat = mk(DOF_FS, { tInput: { value: this.rtComp.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 7 }, maxR: { value: 5 }, enabled: { value: 1 } });
    this.quad = new FullScreenQuad(null);

    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new FramePass(this));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.07, 0.35, 1.8);
    this.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, night: { value: 0 }, forest: { value: 0 }, lehto: { value: 0 }, time: { value: 0 }, grain: { value: 1 }, ca: { value: 1 } }, vertexShader: VS, fragmentShader: GRADE_FS });
    this.smaa = new SMAAPass(W, H);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
    this.composer.addPass(this.smaa);
    this.v = new THREE.Vector3();
    this.focus = 7;
  }

  setGfx(g) {
    Object.assign(this.gfx, g);
    this.bloom.enabled = this.gfx.bloom;
    this.smaa.enabled = this.gfx.smaa;
  }

  setSize(w, h) {
    const pr = this.renderer.getPixelRatio();
    const W = Math.floor(w * pr), H = Math.floor(h * pr), hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1);
    this.rtScene.setSize(W, H); this.rtComp.setSize(W, H);
    for (const t of [this.rtAO, this.rtAO2, this.rtVol, this.rtVol2, this.rtRefl]) t.setSize(hw, hh);
    this.aoMat.uniforms.res.value.set(hw, hh);
    this.compMat.uniforms.halfRes.value.set(hw, hh);
    this.dofMat.uniforms.res.value.set(W, H);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
  }

  pass(mat, target) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.quad.render(this.renderer);
  }

  blur(src, tmp, w, h) {
    this.blurMat.uniforms.tInput.value = src.texture; this.blurMat.uniforms.dir.value.set(1.5 / w, 0);
    this.pass(this.blurMat, tmp);
    this.blurMat.uniforms.tInput.value = tmp.texture; this.blurMat.uniforms.dir.value.set(0, 1.5 / h);
    this.pass(this.blurMat, src);
  }

  buildFrame(renderer, writeBuffer) {
    const g = this.gfx, hw = this.rtAO.width, hh = this.rtAO.height;
    if (g.ssao) { this.pass(this.aoMat, this.rtAO); this.blur(this.rtAO, this.rtAO2, hw, hh); this.compMat.uniforms.tAO.value = this.rtAO.texture; }
    else this.compMat.uniforms.tAO.value = this.white;
    if (g.volumetric && this.volMat.uniforms.tShadow.value) {
      this.pass(this.volMat, this.rtVol); this.blur(this.rtVol, this.rtVol2, hw, hh); this.compMat.uniforms.tVol.value = this.rtVol.texture;
    } else this.compMat.uniforms.tVol.value = this.black;
    this.compMat.uniforms.ssr.value = g.ssr ? 1 : 0;
    this.pass(this.compMat, this.rtComp);
    this.dofMat.uniforms.enabled.value = g.dof ? 1 : 0;
    this.pass(this.dofMat, writeBuffer);
  }

  // Näkyykö vettä: säteitä ruudun ruudukosta vedenpintaan; osuma, jos maasto on siinä kohdassa pinnan alla.
  // Peilikuva piirretään vain silloin (lisäpiirto maksaa), muuten vanha SSR jää varalle.
  waterVisible(camera) {
    const T = this.terrain;
    if (!T || camera.position.y <= WATER_LEVEL + 0.05) return false;
    const v = this._wv || (this._wv = new THREE.Vector3());
    for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) {
      v.set(-1 + (i + 0.5) / 4, -1 + (j + 0.5) / 3, 0.5).unproject(camera).sub(camera.position);
      if (v.y >= -1e-4) continue;
      const t = (WATER_LEVEL - camera.position.y) / v.y;
      const x = camera.position.x + v.x * t, z = camera.position.z + v.z * t;
      if (t * v.length() < 700 && T.height(x, z) < WATER_LEVEL - 0.02) return true;
    }
    return false;
  }

  // Peilikamera: kameran maailmamatriisi peilattuna vedenpinnan yli ja paikallinen y käännetty (determinantti +1,
  // joten kolmioiden kierto ja pintojen poisto toimivat). Vino lähitaso (Lengyel) leikkaa kaiken pinnan alapuolisen.
  renderReflection(scene, camera) {
    const vc = this.vcam, W = WATER_LEVEL;
    const R = this._rm || (this._rm = new THREE.Matrix4());
    R.set(1, 0, 0, 0, 0, -1, 0, 2 * W, 0, 0, 1, 0, 0, 0, 0, 1);
    vc.matrixWorld.copy(R).multiply(camera.matrixWorld).multiply(this._fy || (this._fy = new THREE.Matrix4().makeScale(1, -1, 1)));
    vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
    vc.matrixWorld.decompose(vc.position, vc.quaternion, vc.scale);
    vc.near = camera.near; vc.far = camera.far;
    const P = vc.projectionMatrix.copy(camera.projectionMatrix);
    const pl = (this._pl || (this._pl = new THREE.Plane())).set(new THREE.Vector3(0, 1, 0), -(W - 0.02)).applyMatrix4(vc.matrixWorldInverse);
    const cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = P.elements;
    const q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cp.multiplyScalar(2 / cp.dot(q));
    e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    vc.projectionMatrixInverse.copy(P).invert();
    const r = this.renderer, sm = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;                       // varjokartta on jo tältä ruudulta
    r.setRenderTarget(this.rtRefl); r.render(scene, vc);
    r.shadowMap.autoUpdate = sm;
    const cu = this.compMat.uniforms;
    cu.reflViewProj.value.multiplyMatrices(P, vc.matrixWorldInverse);
    cu.reflProjInv.value.copy(vc.projectionMatrixInverse); cu.reflCamWorld.value.copy(vc.matrixWorld); cu.reflCamPos.value.copy(vc.position);
    return 1;
  }

  render(scene, camera, sky) {
    const cam = (u) => { u.projInv.value.copy(camera.projectionMatrixInverse); u.camWorld.value.copy(camera.matrixWorld); u.camPos.value.copy(camera.position); };
    camera.updateMatrixWorld();
    // Valonlähde: aurinko tai kuu (sama varjoa luova DirectionalLight)
    const L = sky.sun;
    const lightDir = this.v.copy(L.position).sub(L.target.position).normalize();
    const lightCol = new THREE.Color().copy(L.color).multiplyScalar(L.intensity);

    this.blurMat.uniforms.near.value = camera.near; this.blurMat.uniforms.far.value = camera.far;
    cam(this.aoMat.uniforms);
    this.aoMat.uniforms.proj.value.copy(camera.projectionMatrix);

    const vu = this.volMat.uniforms;
    cam(vu);
    vu.lightDir.value.copy(lightDir);
    vu.lightColor.value.copy(lightCol).multiplyScalar(sky.sunDir.y > 0 ? 1 : 0.1); // kuu: vain aavistus säteitä
    // Avoimessa maastossa vain häivähdys sirontaa; metsässä latvuston varjot piirtävät säteet näkyviin
    vu.density.value = (0.00014 + sky.forest * 0.0007 + sky.deep * 0.0026) * (1 + sky.mist * 0.3);
    vu.gAniso.value = 0.5 + sky.deep * 0.2;

    const cu = this.compMat.uniforms;
    cam(cu);
    cu.viewProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    cu.time.value = sky.elapsed;
    cu.fogColor.value.copy(sky.fogColor); cu.fogSun.value.copy(sky.fogSun);
    cu.fogDensity.value = sky.fogDensity; cu.mist.value = sky.mist; cu.bog.value = sky.bog || 0; cu.heat.value = sky.heat || 0;
    const wv = this.waves;
    cu.windAmt.value = windState.value.z; cu.windDir.value.set(windState.value.x, windState.value.y);
    const fdt = Math.min(0.1, Math.max(0, sky.elapsed - (this._fT ?? sky.elapsed))); this._fT = sky.elapsed;
    cu.foamOff.value.x = (cu.foamOff.value.x + windState.value.x * 0.45 * fdt) % 1000; cu.foamOff.value.y = (cu.foamOff.value.y + windState.value.y * 0.45 * fdt) % 1000;
    cu.algaeOff.value.x = (cu.algaeOff.value.x + windState.value.x * 0.02 * fdt) % 1000; cu.algaeOff.value.y = (cu.algaeOff.value.y + windState.value.y * 0.02 * fdt) % 1000;
    if (this.bogMap) { cu.bogTex.value = this.bogMap.tex; cu.bogOrigin.value.copy(this.bogMap.origin); cu.bogSize.value = this.bogMap.size; }
    if (wv) { cu.waveTex.value = wv.tex; cu.waveOrigin.value.copy(wv.origin); cu.waveSize.value = wv.size; cu.waveActive.value = wv.active; }
    cu.lightDir.value.copy(lightDir); cu.lightColor.value.copy(lightCol);
    cu.skyTop.value.copy(sky.uniforms.top.value);
    cu.sunSpread.value = sky.sunSpread;
    cu.near.value = camera.near; cu.far.value = camera.far;

    this.dofMat.uniforms.focus.value = this.focus;
    this.dofMat.uniforms.maxR.value = 2.5 * this.renderer.getPixelRatio();
    const gr = this.grade.uniforms;
    gr.night.value = sky.night; gr.forest.value = sky.forest; gr.lehto.value = sky.lehto || 0; gr.time.value = sky.elapsed % 100;
    gr.grain.value = this.gfx.grain ? 1 : 0; gr.ca.value = this.gfx.grain ? 1 : 0;

    this.renderer.setRenderTarget(this.rtScene);
    this.renderer.render(scene, camera);
    this.sceneTris = this.renderer.info.render.triangles;
    cu.planar.value = this.gfx.ssr && this.waterVisible(camera) ? this.renderReflection(scene, camera) : 0;
    // Varjokartta on päivitetty nyt; volumetriikka lukee sen
    vu.tShadow.value = L.shadow.map ? L.shadow.map.texture : null;
    vu.shadowMatrix.value.copy(L.shadow.matrix);
    this.renderer.setRenderTarget(null);
    this.composer.render();
  }
}
