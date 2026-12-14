// Kokoaa pelin yhdeksi HTML-tiedostoksi (dist/saraja.html), joka toimii ilman nettiä.
import { build } from 'esbuild';
import fs from 'fs';

const r = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife',
  write: false, target: 'es2020', legalComments: 'none', loader: { '.glb': 'binary', '.mp3': 'binary', '.webp': 'dataurl', '.woff2': 'dataurl', '.wav': 'binary', '.mp4': 'binary' },
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync('src/index.html', 'utf8').replace('<!--BUNDLE-->', () => `<script>${js}</script>`);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/saraja.html', html);
console.log(`dist/saraja.html ${(html.length / 1024).toFixed(0)} KB`);
