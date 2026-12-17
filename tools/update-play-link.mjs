// Päivittää README:n pelauslinkin osoittamaan nykyiseen committiin (rawcdn.githack.com/<sha>/...).
// Haaraan osoittava raw.githack-linkki jää helposti välimuistiin vanhaksi; commit-linkki on aina oikea.
// Käyttö: commitoi ensin koodi + dist, sitten: node tools/update-play-link.mjs && git commit -am "Päivitä pelauslinkki"
import { execSync } from 'child_process';
import fs from 'fs';

const sha = execSync('git rev-parse HEAD').toString().trim();
const url = `https://rawcdn.githack.com/KSPKtechStudios/Saraja/${sha}/dist/saraja.html`;
const s = fs.readFileSync('README.md', 'utf8')
  .replace(/https:\/\/raw(cdn)?\.githack\.com\/KSPKtechStudios\/(?:game3|Saraja)\/[^/\s)]+\/dist\/saraja\.html/g, url);
fs.writeFileSync('README.md', s);
console.log('Pelauslinkki ->', url);
