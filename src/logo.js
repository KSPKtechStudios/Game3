// Sarajan kivilogo ja pikselikoristeet (joutsenlintu, kaksoisviiva, vinoneliö). Käytössä sekä käynnistysruudussa
// (src/splash.js, joka ladataan ennen varsinaista pelikoodia) että päävalikossa. Kaikki on kokonaislukupikseleitä,
// joiden koko on pxDev() laitepikseliä, joten logo, linnut ja viivat ovat samaa pikselitaidetta.
export const FONT = '"Cinzel", "Trajan Pro", "Palatino Linotype", Palatino, Georgia, serif';
const PAL = {
  stone: ['#e2dfd4', '#cfccc0', '#bbb8ab', '#a8a597', '#959284', '#838071', '#706d60', '#5e5b50', '#4c4a41', '#3c3a33'],
  moss: ['#9fb45a', '#7f9a3e', '#62802e', '#4a6524'],
};
export const hashp = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };

// Logon kirjainmuoto: teksti piirretään pienellä resoluutiolla ja kynnystetään koviksi pikseleiksi
export function textMask(text, size, spacing) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  const font = `700 ${size}px ${FONT}`;
  c.font = font;
  const chars = [...text], ws = chars.map((ch) => c.measureText(ch).width), sp = size * spacing;
  const W = Math.ceil(ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1)) + 4, H = Math.ceil(size * 1.3) + 4;
  cv.width = W; cv.height = H;
  c.font = font; c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
  let x = 2;
  chars.forEach((ch, i) => { c.fillText(ch, x, Math.round(size * 1.02) + 2); x += ws[i] + sp; });
  const d = c.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) m[i] = d[i * 4 + 3] >= 120 ? 1 : 0;
  return { m, W, H };
}

// Pikselikoko: kokonaisluku laitepikseleitä, 1-2,2 CSS-pikseliä näytön korkeuden mukaan (puhelimella tarkempi)
export function pxDev() { const dpr = window.devicePixelRatio || 1; return Math.max(1, Math.round(dpr * Math.min(2.2, Math.max(1, innerHeight / 360)))); }
export function place(cv) {
  const dpr = window.devicePixelRatio || 1, s = pxDev();
  cv.style.width = (cv.width * s / dpr) + 'px';
  cv.style.height = (cv.height * s / dpr) + 'px';
  return cv;
}

// Kiveen hakattu logo: harmaa kivi, lohkeilleet reunat, halkeamat, pilkullinen hakkuujälki, syvä viiste ja
// sammalta kirjainten yläreunoilla. Kaikki satunnaisuus on hajautusfunktiosta, joten logo on aina sama.
export function stoneText(text, size) {
  const src = textMask(text.toUpperCase(), size, 0.04);
  const { W, H } = src, m = src.m.slice();
  const at0 = (x, y) => x >= 0 && y >= 0 && x < W && y < H && src.m[y * W + x];
  // lohkeamat: reunapikseleitä irti pieninä ryhminä
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!at0(x, y)) continue;
    const edge = !at0(x - 1, y) || !at0(x + 1, y) || !at0(x, y - 1) || !at0(x, y + 1);
    if (edge && hashp(Math.floor(x / 2) * 3.1, Math.floor(y / 2) * 7.7) < 0.16) m[y * W + x] = 0;
  }
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x];
  let top = H, bot = 0, left = W, right = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { top = Math.min(top, y); bot = Math.max(bot, y); left = Math.min(left, x); right = Math.max(right, x); }
  // halkeamat: lyhyitä satunnaiskävelyjä kirjainten sisällä
  const crack = new Uint8Array(W * H);
  for (let k = 0; k < Math.round(W / 9); k++) {
    let x = Math.floor(left + hashp(k, 1.3) * (right - left)), y = Math.floor(top + hashp(k, 2.9) * (bot - top));
    for (let i = 0; i < 4 + hashp(k, 5.1) * 7; i++) {
      if (at(x, y)) crack[y * W + x] = 1;
      x += hashp(k, i) < 0.5 ? 1 : 0; y += hashp(k * 3, i) < 0.6 ? 1 : -1;
    }
  }
  const shadowLen = Math.max(3, Math.round(size / 14)), pad = 3 + shadowLen;
  const cw = right - left + 1 + 2 * 3 + shadowLen, ch = bot - top + 1 + 2 * 3 + shadowLen;
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const c = cv.getContext('2d');
  const ox = left - 3, oy = top - 3;
  const A = (x, y) => at(x + ox, y + oy);
  const px = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {   // pudotusvarjo
    if (A(x, y)) continue;
    for (let sl = 1; sl <= shadowLen; sl++) if (A(x - sl, y - sl) || A(x, y - sl)) { px(x, y, `rgba(0,0,0,${(0.78 - sl * 0.08).toFixed(2)})`); break; }
  }
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {   // ääriviiva
    if (A(x, y)) continue;
    if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) px(x, y, '#14120e');
  }
  const P = PAL.stone, N = P.length, span = Math.max(1, bot - top);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    if (!A(x, y)) continue;
    const sy = y + oy;
    let i = Math.floor((sy - top) / (span + 1) * 4) + 2;         // loiva pystyliuku keskisävyissä
    if (!A(x, y - 1)) i -= 3; else if (!A(x, y - 2)) i -= 2;      // viiste: yläpinta valossa
    if (!A(x - 1, y)) i -= 1; else if (!A(x - 2, y)) i -= 1;
    if (!A(x, y + 1)) i += 3; else if (!A(x, y + 2)) i += 1;      // alapinta varjossa
    if (!A(x + 1, y)) i += 2;
    const g = hashp(x * 1.7, y * 2.3);
    if (g < 0.16) i += 1; else if (g > 0.9) i -= 1;              // hakkuujälki
    if (hashp(Math.floor(x / 3), Math.floor(y / 3) + 50) < 0.2) i += 1;   // isompia tummia laikkuja
    let col = P[Math.max(0, Math.min(N - 1, i))];
    if (crack[(y + oy) * W + x + ox]) col = '#2a2823';
    // sammal: yläreunoilla ja niiden alla, laikuittain
    const mossy = hashp(Math.floor(x / 4) + 9, 3.3) < 0.45;
    if (mossy && (!A(x, y - 1) || (!A(x, y - 2) && hashp(x, y) < 0.6))) col = PAL.moss[Math.floor(hashp(x, y * 3) * 3)];
    px(x, y, col);
  }
  // sammalta myös reunan yli (pieniä tupsuja)
  for (let y = 1; y < ch; y++) for (let x = 0; x < cw; x++) if (A(x, y) && !A(x, y - 1) && hashp(Math.floor(x / 4) + 9, 3.3) < 0.45 && hashp(x * 5, y) < 0.35) px(x, y - 1, PAL.moss[3]);
  // kirjainten näkyvä alue (ilman varjon ja reunuksen tilaa), jotta alaotsikko ja viiva voidaan keskittää logoon
  cv.meta = { x0: 3, x1: cw - 4 - shadowLen, inkBot: ch - 4 - shadowLen };
  return cv;
}

// Koristeena maailmanluojalintu: muinaisen suomalaisen kalliomaalauksen tyylinen vesilintu (pitkä kaula, kaareva
// selkä, jalat ja muna alla; Kalevalassa sotka munii maailmanmunan). Oma vektoripiirros käyttäjän esimerkkikuvan
// mukaan, kullattuna. mirror = peilikuva (pää ulospäin oikealla puolella).
let gid = 0;
const BIRD = [
  'M36 82C38 64 56 58 67 68C77 80 79 112 79 150C79 186 81 214 94 225C101 231 110 232 120 232L206 232C214 232 218 229 215 225',
  'M99 222C104 198 124 181 156 181C186 181 206 199 213 224',
  'M110 226C114 207 130 196 152 196C172 196 187 207 190 226L189 262C189 267 186 269 182 269',
  'M122 228C126 218 136 211 150 211C163 211 173 218 177 230L176 266C176 271 172 273 167 273',
];
// Latausnäytön kivilogo (sama kuin päävalikossa), noin frac näytön leveydestä
export function makeLogo(frac = 0.34, aspect = 1.8) {
  const px = pxDev() / (window.devicePixelRatio || 1);
  const probe = textMask('SARAJA', 40, 0.04);
  const tSize = Math.max(20, Math.min(260, Math.round(40 * (Math.min(innerWidth, innerHeight * aspect) * frac / px) / probe.W)));
  return place(stoneText('Saraja', tSize));
}

export function birdSvg(mirror = false) {
  const id = 'lg' + (++gid);
  const flip = mirror ? ' transform="translate(250 0) scale(-1 1)"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="24 50 202 230"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="55" x2="0" y2="275">`
    + '<stop offset="0" stop-color="#ffe9a8"/><stop offset=".55" stop-color="#e0a74e"/><stop offset="1" stop-color="#9a6228"/></linearGradient></defs>'
    + `<g${flip}><g fill="none" stroke="url(#${id})" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">${BIRD.map((d) => `<path d="${d}"/>`).join('')}</g>`
    + `<ellipse cx="150" cy="246" rx="10" ry="6.5" fill="url(#${id})"/></g></svg>`;
}

// --- Pikselikoristeet -------------------------------------------------------------------------------------------
// Kulta kolmena sävynä ylhäältä alas (kuten vektorilinnun liukuväri), korostus ja tumma ääriviiva.
const GOLD = ['#fff0b8', '#ffd98a', '#e9b25a', '#c98a3c', '#9a6228', '#6e4219'];
const OUTLINE = 'rgba(16,10,4,.92)';

// Peitto (0-1) ylinäytteistämällä: piirtofunktio piirtää valkoisella koordinaatistoon, jossa 1 yksikkö = 1 pikseli.
function coverage(w, h, draw, ss = 4) {
  const cv = document.createElement('canvas'); cv.width = w * ss; cv.height = h * ss;
  const c = cv.getContext('2d'); c.scale(ss, ss); c.fillStyle = c.strokeStyle = '#fff'; draw(c);
  const d = c.getImageData(0, 0, w * ss, h * ss).data, out = new Float32Array(w * h);
  for (let y = 0; y < h * ss; y++) for (let x = 0; x < w * ss; x++) out[Math.floor(y / ss) * w + Math.floor(x / ss)] += d[(y * w * ss + x) * 4 + 3] / 255 / (ss * ss);
  return out;
}

// Maski -> kullattu pikselikuva: sävy rivin mukaan, yläreunat valossa, alareunat varjossa, ääriviiva ja 1 px varjo.
function gild(m, w, h, cv, ox = 0, oy = 0, tone = null) {
  const c = cv.getContext('2d');
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x];
  const px = (x, y, col) => { c.fillStyle = col; c.fillRect(x + ox, y + oy, 1, 1); };
  for (let y = 0; y < h + 2; y++) for (let x = -1; x < w + 2; x++) {   // varjo alaoikealle
    if (A(x, y) || !A(x - 1, y - 1)) continue; px(x, y, 'rgba(0,0,0,.55)');
  }
  for (let y = -1; y < h + 1; y++) for (let x = -1; x < w + 1; x++) {
    if (A(x, y)) continue;
    if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) px(x, y, OUTLINE);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!A(x, y)) continue;
    let i = tone ? tone(x, y) : 1 + Math.floor(y / h * 3.2);
    if (!A(x, y - 1)) i -= 1;
    if (!A(x, y + 1)) i += 1;
    if (!A(x - 1, y) && A(x + 1, y) && !A(x, y - 1)) i -= 1;
    px(x, y, GOLD[Math.max(0, Math.min(GOLD.length - 1, i))]);
  }
}

// Joutsenlintu h pikselin korkuisena. Palauttaa { cv, body } (body = selän/rungon rivi, johon viiva liittyy).
const birdCache = new Map();
export function pixelBird(h, mirror = false, grey = false) {
  const key = h + (mirror ? 'm' : '') + (grey ? 'g' : '');
  if (birdCache.has(key)) return birdCache.get(key);
  const s = h / 230, w = Math.ceil(202 * s);
  const sw = Math.max(13, 1.15 / s);     // viiva vähintään ~1,5 pikseliä, ettei lintu katkeile pienenä
  const cov = coverage(w, h, (c) => {
    if (mirror) { c.translate(w, 0); c.scale(-1, 1); }
    c.scale(s, s); c.translate(-24, -50);
    c.lineWidth = sw; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const d of BIRD) c.stroke(new Path2D(d));
    c.beginPath(); c.ellipse(150, 246, 10 + (sw - 13) / 2, 6.5 + (sw - 13) / 2, 0, 0, Math.PI * 2); c.fill();
  });
  const m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) m[i] = cov[i] > 0.42 ? 1 : 0;
  const cv = document.createElement('canvas'); cv.width = w + 3; cv.height = h + 3;
  gild(m, w, h, cv, 1, 1);
  if (grey) {   // avaamaton saavutus: harmaa ja tumma
    const c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height);
    for (let i = 0; i < d.data.length; i += 4) { const g = (d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11) * 0.5; d.data[i] = d.data[i + 1] = d.data[i + 2] = g; }
    c.putImageData(d, 0, 0);
  }
  const r = { cv, body: 1 + Math.round((232 - 50) / 230 * h) };
  birdCache.set(key, r);
  return r;
}

// Kopio kankaasta (välimuistin kuvaa ei saa liittää DOMiin useaan paikkaan)
export function cloneCv(src) { const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); return cv; }

// Koristeviiva pikseleinä: lintu - kaksoislinja - vinoneliö - kaksoislinja - lintu, leveys W pikseliä.
export function pixelRule(W, birdH) {
  const L = pixelBird(birdH, false), R = pixelBird(birdH, true);
  const H = L.cv.height, ly = L.body - 1;   // ylempi linja rungon kohdalla
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const gap = Math.max(2, Math.round(birdH / 7)), x0 = L.cv.width - 2 + gap, x1 = W - R.cv.width + 2 - gap, mid = Math.round(W / 2);
  const dm = Math.max(3, Math.round(birdH / 6));          // vinoneliön säde
  const line = (a, b) => {
    for (let x = a; x < b; x++) {
      c.fillStyle = OUTLINE; c.fillRect(x, ly - 1, 1, 1); c.fillRect(x, ly + 3, 1, 1);
      c.fillStyle = (x + ly) % 9 === 0 ? GOLD[1] : GOLD[2]; c.fillRect(x, ly, 1, 1);
      c.fillStyle = 'rgba(16,10,4,.7)'; c.fillRect(x, ly + 1, 1, 1);
      c.fillStyle = GOLD[4]; c.fillRect(x, ly + 2, 1, 1);
      c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x + 1, ly + 4, 1, 1);
    }
  };
  line(x0, mid - dm - 2); line(mid + dm + 3, x1);
  // vinoneliö: maski ja kultaus valolla vasemmalta ylhäältä
  const n = dm * 2 + 1, m = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) m[y * n + x] = Math.abs(x - dm) + Math.abs(y - dm) <= dm ? 1 : 0;
  gild(m, n, n, cv, mid - dm, ly + 1 - dm, (x, y) => (x + y < n - 1 ? 1 : x + y === n - 1 ? 2 : 4));
  c.drawImage(L.cv, 0, 0); c.drawImage(R.cv, W - R.cv.width, 0);
  return { cv, line: ly };
}

// Painikkeen sivuviiva: kultaa, joka häipyy porrastetusti (järjestetty rasterointi) poispäin tekstistä.
const dashCache = {};
export function pixelDash(len, right) {
  const k = len + (right ? 'r' : 'l');
  if (dashCache[k]) return dashCache[k];
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const cv = document.createElement('canvas'); cv.width = len; cv.height = 3;
  const c = cv.getContext('2d');
  for (let i = 0; i < len; i++) {
    const t = i / (len - 1), x = right ? i : len - 1 - i;     // t = 0 tekstin vieressä
    for (let y = 0; y < 2; y++) {
      if ((1 - t) * 16 <= BY[(x & 3) + ((y & 3) << 2)] && t > 0.25) continue;
      c.fillStyle = y === 0 ? (t < 0.3 ? GOLD[1] : GOLD[2]) : GOLD[4]; c.fillRect(x, y, 1, 1);
      if (y === 1) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x, 2, 1, 1); }
    }
  }
  return (dashCache[k] = cv.toDataURL());
}
