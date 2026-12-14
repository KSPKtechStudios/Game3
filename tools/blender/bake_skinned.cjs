// Skinnatun glTF-verkon kärjet siinä asennossa, jossa three.js sen piirtää (solmujen oletusasento), JSONiksi.
// Käyttö: node tools/blender/bake_skinned.cjs <malli.glb> <verkon nimi> <ulos.json>
// Tarvitaan peuralle (convert_animals.py): Blenderin glTF-tuonti rikkoo tämän mallin lepoasennon (jalat IK-luilla).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const [, , file, meshName, out] = process.argv;
  const nm = path.resolve(__dirname, '../../node_modules');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage();
  pg.on('pageerror', (e) => console.log('ERR', e.message));
  await pg.route('http://bake.local/**', (route) => {
    const u = new URL(route.request().url()).pathname;
    if (u === '/') return route.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"three":"/nm/three/build/three.module.js","three/addons/":"/nm/three/examples/jsm/"}}</script>' });
    if (u === '/model.glb') return route.fulfill({ contentType: 'model/gltf-binary', body: fs.readFileSync(file) });
    if (u.startsWith('/nm/')) return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(nm, u.slice(4))) });
    return route.fulfill({ status: 404, body: '' });
  });
  await pg.goto('http://bake.local/');
  const data = await pg.evaluate(async (meshName) => {
    const THREE = await import('three');
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const g = await new GLTFLoader().loadAsync('/model.glb');
    g.scene.updateMatrixWorld(true);
    let m = null;
    g.scene.traverse((o) => { if (o.isSkinnedMesh && o.name === meshName) m = o; });
    const pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv, v = new THREE.Vector3();
    const P = [], U = [];
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld);
      P.push(v.x, v.y, v.z); U.push(uv.getX(i), uv.getY(i));
    }
    return { P, U, I: Array.from(m.geometry.index.array) };
  }, meshName);
  fs.writeFileSync(out, JSON.stringify(data));
  console.log('kärkiä', data.P.length / 3, 'kolmioita', data.I.length / 3);
  await b.close();
})();
