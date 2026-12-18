// Rakennuspalat (vasaran rakennusvalikko). Kuvakkeet ovat 16 x 16 pikselitaidetta samalla tekniikalla kuin
// esineiden kuvakkeet (hud.js iconPainter): fn(u, v, e) -> [r, g, b, alfa] tai null.
import { clamp, mixc, fbm, woodCol } from './hud.js';

export const BUILD_CATS = ['Perustus', 'Seinät', 'Katto', 'Sisusta', 'Piha'];
// Puulaadut (v0.73): palan puulaatu = sen kalleimman puuaineen laatu (kivi, jos ei puuta).
//   v/h = kantavuuden menetys liitosta kohden pysty- ja sivusuunnassa (ks. builds.js), tint = materiaalin sävy.
//   Pohjana todelliset puulajit (EN 350 -lahonkestävyys): männyn sydänpuu on kotimaisista ainoa luontaisesti
//   lahoa kestävä; kuusi kestää heikosti; koivu ja leppä lahoavat ulkona nopeasti, mutta koivu on lujaa ja sitkeää.
export const WOOD = {
  puu: { name: 'Puu', v: 0.14, h: 0.24, tint: null },
  ydinpuu: { name: 'Ydinpuu', v: 0.08, h: 0.15, tint: [0.98, 0.7, 0.52] },   // punertava, pihkainen männyn sydänpuu
  jalopuu: { name: 'Jalopuu', v: 0.1, h: 0.18, tint: [1, 1, 1, 0.6] },          // vaalea, tiivis koivu
  kivi: { name: 'Kivi', v: 0.05, h: 0.4, tint: null },
};
// sävy: [r, g, b] kertoimina, tai neljäs arvo > 0 = sekoitus vaaleaan koivunväriin (jalopuu)
export const woodTone = (c, t) => t[3] ? c.slice(0, 3).map((x, i) => x + ([238, 216, 176][i] - x) * t[3]) : c.slice(0, 3).map((x, i) => Math.min(255, x * t[i]));
export function pieceWood(p) {
  const c = p?.cost || {};
  return c.ydinpuu ? 'ydinpuu' : c.jalopuu ? 'jalopuu' : c.puu ? 'puu' : c.kivi ? 'kivi' : 'puu';
}
// desc: luonnehdinta rakennusvalikon tekniseen korttiin.
// spec: kanto = kantokyky (kg), saa = sään kesto 1–5, luja = lujuus iskuja vastaan 1–5, ika = käyttöikä.
//   (Sään kesto ja käyttöikä ovat vielä tietoa; kuluminen ja tervaus tulevat myöhemmin.)
export const PIECES = [
  { id: 'lattia', cat: 0, name: 'Lankkulattia', cost: { puu: 2 }, desc: 'Lankkulattia, jolla kelpaa tanssia. Pidä kuivana, niin kestää.', spec: { kanto: 300, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'kivilattia', cat: 0, name: 'Kiveys', cost: { kivi: 3 }, desc: 'Ei lahoa, ei pala eikä narise. Kylmä se on paljaille jaloille.', spec: { kanto: 1500, saa: 5, luja: 4, ika: 'Vuosisatoja' } },
  { id: 'portaat', cat: 0, name: 'Portaat', cost: { puu: 3 }, desc: 'Veistetyt askelmat kerrokselta toiselle. Narisevat, mutta kantavat.', spec: { kanto: 250, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'pylvas', cat: 0, name: 'Tukipylväs', cost: { puu: 2 }, desc: 'Puupylväs, joka ajaa asiansa. Turha kuitenkaan odottaa pitkää käyttöikää.', spec: { kanto: 600, saa: 2, luja: 2, ika: 'Lyhyt' } },
  { id: 'palkki', cat: 0, name: 'Orsi', cost: { puu: 1 }, desc: 'Orsi sitoo pylväät yhteen. Hyvä paikka myös kuivattaa kalaa.', spec: { kanto: 400, saa: 2, luja: 2, ika: 'Lyhyt' } },
  { id: 'honkapylvas', base: 'pylvas', cat: 0, name: 'Honkapylväs', cost: { ydinpuu: 2 }, desc: 'Vanhan petäjän pihkainen sydänpuu. Tämä pylväs seisoo vielä, kun rakentaja ei.', spec: { kanto: 1500, saa: 4, luja: 4, ika: 'Pitkä' } },
  { id: 'honkaorsi', base: 'palkki', cat: 0, name: 'Honkaorsi', cost: { ydinpuu: 1 }, desc: 'Hidaskasvuisesta hongasta veistetty orsi. Ei notku, ei narise.', spec: { kanto: 1000, saa: 4, luja: 4, ika: 'Pitkä' } },
  { id: 'seina', cat: 1, name: 'Hirsiseinä', cost: { puu: 2 }, desc: 'Nurkista salvottu hirsikerta. Raot tilkitään sammaleella, ja tuuli jää ulos. Alimmat kerrat lahoavat ensin.', spec: { kanto: 500, saa: 2, luja: 3, ika: 'Kohtalainen' } },
  { id: 'honkaseina', base: 'seina', cat: 1, name: 'Honkahirsiseinä', cost: { ydinpuu: 3 }, desc: 'Kelohongista salvottu seinä. Tällaisia aittoja seisoo vieläkin.', spec: { kanto: 1200, saa: 4, luja: 4, ika: 'Satoja vuosia' } },
  { id: 'ikkuna', cat: 1, name: 'Akkunaseinä', cost: { puu: 2 }, desc: 'Luukullinen akkuna päästää valon sisään ja savun ulos.', spec: { kanto: 350, saa: 2, luja: 2, ika: 'Kohtalainen' } },
  { id: 'ovi', cat: 1, name: 'Lankkuovi', cost: { puu: 4 }, desc: 'Saranoitu lankkuovi. Kynnyksen yli ei paha pääse.', spec: { kanto: 200, saa: 3, luja: 2, ika: 'Kohtalainen' } },
  { id: 'kiviseina', cat: 1, name: 'Kivimuuri', cost: { kivi: 4 }, desc: 'Raskas latoa, mutta seisoo vielä lastenlastenkin aikaan.', spec: { kanto: 2000, saa: 5, luja: 5, ika: 'Vuosisatoja' } },
  { id: 'katto', cat: 2, name: 'Turvekatto', cost: { puu: 2 }, desc: 'Tuohi ja turve pitävät sateen ulkona ja lämmön sisällä.', spec: { kanto: 120, saa: 4, luja: 1, ika: 'Kohtalainen' } },
  { id: 'harja', cat: 2, name: 'Harjahirsi', cost: { puu: 2 }, desc: 'Kun harjahirsi nousee, on aika juoda harjakaiset.', spec: { kanto: 150, saa: 4, luja: 1, ika: 'Kohtalainen' } },
  { id: 'tyopenkki', cat: 3, name: 'Höyläpenkki', cost: { puu: 10 }, desc: 'Puusepän penkki. Täällä koivusta veistetään jalopuuta (E), ja myöhemmin se avaa uudet työkalut.', spec: { saa: 1, luja: 3, ika: 'Pitkä' } },
  { id: 'arkku', cat: 3, name: 'Kirstu', cost: { jalopuu: 3, puu: 5 }, desc: 'Raudoitettu jalopuukirstu tavaroiden säilytykseen. Visainen kansi on isännän ylpeys.', spec: { saa: 2, luja: 3, ika: 'Pitkä' } },
  { id: 'vuode', cat: 3, name: 'Laveri', cost: { puu: 8 }, desc: 'Olkipatja puulavalla. Täältä herätään, kun Tuoni päästää takaisin.', spec: { saa: 1, luja: 2, ika: 'Kohtalainen' } },
  { id: 'nuotio', cat: 4, name: 'Nuotio', cost: { puu: 5, kivi: 3 }, desc: 'Kivikehä ja tuli: lämpöä, valoa ja suoja hiisiltä.', spec: { saa: 3, luja: 4, ika: 'Pitkä' } },
  { id: 'aita', cat: 4, name: 'Riukuaita', cost: { puu: 1 }, desc: 'Vinoista riu\'uista punottu. Pitää lehmät sisällä, hiisiä ei.', spec: { kanto: 50, saa: 2, luja: 1, ika: 'Lyhyt' } },
];
// Vanhan kansan rakentamisuskomuksia (vaihtuvat rakennusvalikon alareunassa)
export const BUILD_LORE = [
  'Nurkkakiven alle pantiin hopearaha, jotta talon onni pysyisi.',
  'Talon haltija asettuu taloon, kun ensimmäinen tuli sytytetään liesiin.',
  'Hirret kaadettiin talvella vanhalla kuulla: silloin puu ei halkeile eikä lahoa.',
  'Kynnyksen alle haudattiin teräsesine, ettei paha pääse sisään.',
  'Uuteen tupaan vietiin ensin leipä, suola ja kissa.',
  'Ukkosen kaatamaa puuta ei pantu seinään, ettei salama löytäisi taloa.',
  'Harjannostajaisissa juotiin harjakaiset, jotta talo seisoisi pystyssä.',
  'Oma tupa, oma lupa.',
];
const edge = (sd, e) => clamp(0.5 - sd / e);
const plank = (u, v, vertical, seed = 1) => woodCol(vertical ? v * 4 : u * 4, vertical ? u * 1.2 : v * 1.2, seed).map((x) => x * 1.35);
const stone = (u, v, seed = 0) => {
  const c = mixc([92, 90, 84], [156, 150, 138], fbm(u * 0.9 + seed, v * 0.9, 3));
  return fbm(u * 0.6 + 7 + seed, v * 0.6, 2) > 0.64 ? mixc(c, [120, 128, 92], 0.4) : c;
};
const dark = (c, k) => c.map((x) => x * k);

// Kuvakkeiden piirtäjät: suorat muodot, 1 px tumma ääriviiva, valo ylävasemmalta
export function pieceIcon(id) {
  const P = PIECES.find((q) => q.id === id), tint = WOOD[pieceWood(P)]?.tint;
  const f = rawIcon(P?.base || id);
  if (!tint) return f;
  return (u, v, e) => { const c = f(u, v, e); return c && c[3] > 0 && !(c[0] < 20 && c[1] < 14) ? [...woodTone(c, tint), c[3]] : c; };
}
function rawIcon(id) {
  const box = (u, v, x0, y0, x1, y1) => u >= x0 && u < x1 && v >= y0 && v < y1;
  const outline = (inside, u, v, e, fill) => {
    if (inside(u, v)) return [...fill(u, v), 1];
    for (const [dx, dy] of [[e, 0], [-e, 0], [0, e], [0, -e]]) if (inside(u + dx * 1.01, v + dy * 1.01)) return [16, 10, 6, 1];
    return null;
  };
  switch (id) {
    case 'lattia': return (u, v, e) => outline((x, y) => box(x, y, 1.5, 4, 14.5, 13), u, v, e, (x, y) => {
      const row = Math.floor((y - 4) / 3); let c = plank(x + row * 3.7, y, false, row + 2);
      if ((y - 4) % 3 < 0.6) c = dark(c, 0.45); if (y < 5) c = dark(c, 1.15); return c; });
    case 'kivilattia': return (u, v, e) => outline((x, y) => box(x, y, 1.5, 4, 14.5, 13), u, v, e, (x, y) => {
      const r = Math.floor((y - 4) / 3), cx = (x + (r % 2) * 2) % 4.4, ry = (y - 4) % 3; let c = stone(x, y, r);
      if (cx < 0.6 || ry < 0.6) c = dark(c, 0.4); else if (ry < 1.2) c = dark(c, 1.15); return c; });
    case 'portaat': return (u, v, e) => outline((x, y) => x > 1.5 && x < 14.5 && y < 14 && y > 14 - Math.ceil((x - 1.5) / 3.25) * 3, u, v, e, (x, y) => {
      const step = Math.ceil((x - 1.5) / 3.25), top = 14 - step * 3; let c = plank(x, y, false, step);
      if (y - top < 0.9) c = dark(c, 1.25); if ((x - 1.5) % 3.25 < 0.55) c = dark(c, 0.5); return c; });
    case 'pylvas': return (u, v, e) => outline((x, y) => box(x, y, 5.5, 1.5, 10.5, 15), u, v, e, (x, y) => {
      const q = (x - 8) / 2.5; let c = woodCol(y * 2, x * 2, 3).map((k) => k * (1.5 - 0.6 * q * q - 0.25 * q)); return y < 2.6 ? mixc(c, [196, 150, 98], 0.6) : c; });
    case 'palkki': return (u, v, e) => outline((x, y) => box(x, y, 1, 5.5, 15, 10.5), u, v, e, (x, y) => {
      const q = (y - 8) / 2.5; let c = woodCol(x * 2, y * 2, 4).map((k) => k * (1.5 - 0.6 * q * q - 0.25 * q)); return x > 13.6 ? mixc(c, [196, 150, 98], 0.6) : c; });
    case 'seina': case 'ikkuna': return (u, v, e) => outline((x, y) => box(x, y, 1.5, 1.5, 14.5, 14.5) && !(id === 'ikkuna' && box(x, y, 5.5, 4.5, 10.5, 9.5)), u, v, e, (x, y) => {
      const row = Math.floor((y - 1.5) / 2.6), ry = (y - 1.5) % 2.6, q = (ry / 2.6 - 0.5) * 2;
      let c = woodCol(x * 3, y * 3, row).map((k) => k * (1.45 - 0.5 * q * q - 0.2 * q));
      if (x < 2.6 || x > 13.4) c = mixc(c, [190, 144, 92], 0.5);   // hirrenpäät nurkissa
      return c; });
    case 'ovi': return (u, v, e) => outline((x, y) => box(x, y, 3.5, 1.5, 12.5, 15), u, v, e, (x, y) => {
      let c = plank(x, y, true, Math.floor((x - 3.5) / 3)); if ((x - 3.5) % 3 < 0.55) c = dark(c, 0.5);
      const z = Math.abs((y - 3.5) - (x - 3.5) * 1.1);
      if (box(x, y, 3.5, 3, 12.5, 4.2) || box(x, y, 3.5, 11.6, 12.5, 12.8) || (y > 3.5 && y < 12 && z < 0.8)) c = dark(plank(y, x, false, 9), 0.85);
      if (Math.hypot(x - 10.6, y - 8.4) < 0.8) c = [70, 66, 60]; return c; });
    case 'kiviseina': return (u, v, e) => outline((x, y) => box(x, y, 1.5, 1.5, 14.5, 14.5), u, v, e, (x, y) => {
      const r = Math.floor((y - 1.5) / 2.6), cx = (x + (r % 2) * 2.2) % 4.4, ry = (y - 1.5) % 2.6; let c = stone(x, y, r * 3);
      if (cx < 0.55 || ry < 0.55) c = dark(c, 0.38); else if (ry < 1.1) c = dark(c, 1.18); return c; });
    case 'katto': return (u, v, e) => outline((x, y) => y < 14 && y > 14 - (x - 1) * 0.85 && x > 1 && x < 15 && y > 2, u, v, e, (x, y) => {
      const d = (x - 1) * 0.85 - (14 - y), row = Math.floor(d / 2.2);
      let c = mixc([116, 86, 58], [164, 122, 78], fbm(x * 0.8, y * 0.8 + row, 2)); if (d % 2.2 < 0.5) c = dark(c, 0.5);
      if (d < 1) c = mixc([70, 92, 44], [104, 128, 58], fbm(x, y, 2)); return c; });
    case 'harja': return (u, v, e) => outline((x, y) => y < 13 && y > 3 + Math.abs(x - 8) * 1.1 && x > 1 && x < 15, u, v, e, (x, y) => {
      let c = mixc([116, 86, 58], [164, 122, 78], fbm(x * 0.8, y * 0.8, 2)); const ridge = y - (3 + Math.abs(x - 8) * 1.1);
      if (ridge < 1.6) c = woodCol(x * 3, y * 3, 6).map((k) => k * 1.4); else if (Math.floor(ridge / 2.2) % 2 === 0 && ridge % 2.2 < 0.5) c = dark(c, 0.5); return c; });
    case 'tyopenkki': return (u, v, e) => outline((x, y) => box(x, y, 1, 5, 15, 7.5) || box(x, y, 2.5, 7.5, 4.5, 14.5) || box(x, y, 11.5, 7.5, 13.5, 14.5) || box(x, y, 2.5, 10.5, 13.5, 11.8) || box(x, y, 9, 2.5, 13, 5), u, v, e, (x, y) => {
      if (y < 5) return box(x, y, 9, 2.5, 13, 3.4) ? [190, 192, 196] : [96, 74, 52];   // höylä
      const c = plank(x, y, y > 7.5 && !(y > 10.5 && y < 11.8), 5); return y < 5.9 ? dark(c, 1.25) : c; });
    case 'arkku': return (u, v, e) => outline((x, y) => box(x, y, 2, 4.5, 14, 14) || (y >= 2.6 && y < 4.5 && x > 2 + (4.5 - y) * 0.6 && x < 14 - (4.5 - y) * 0.6), u, v, e, (x, y) => {
      let c = plank(x, y, false, Math.floor(y / 3)); if (y < 4.5) c = dark(c, 1.2);
      if (box(x, y, 2, 5.6, 14, 6.6) || box(x, y, 4, 2.5, 5, 14) || box(x, y, 11, 2.5, 12, 14)) c = mixc([70, 68, 64], [128, 124, 116], fbm(x, y, 2));
      if (box(x, y, 7.4, 6.6, 8.6, 8.4)) c = [168, 132, 62]; return c; });
    case 'vuode': return (u, v, e) => outline((x, y) => box(x, y, 1, 8, 15, 12) || box(x, y, 1, 12, 2.5, 14.5) || box(x, y, 13.5, 12, 15, 14.5) || box(x, y, 1.5, 5.5, 14.5, 8) || box(x, y, 2, 4, 6, 5.5), u, v, e, (x, y) => {
      if (y < 8) return y < 5.5 ? mixc([196, 186, 150], [230, 222, 192], fbm(x, y, 2)) : mixc([150, 112, 60], [208, 172, 96], fbm(x * 1.5, y * 3, 2));   // tyyny ja olkipatja
      return plank(x, y, false, 7); });
    case 'nuotio': return (u, v, e) => {
      const ring = [[3, 12.5], [5.5, 13.6], [8, 14], [10.5, 13.6], [13, 12.5], [12, 11], [4, 11]];
      for (const [cx, cy] of ring) { const d = Math.hypot((u - cx) / 1.7, (v - cy) / 1.2); if (d < 1) return [...stone(u, v, cx).map((k) => k * (1.2 - 0.4 * (v - cy + 1.2) / 2.4)), 1]; if (d < 1.25) return [16, 10, 6, 1]; }
      const fl = (v - 3) / 9, w = Math.max(0, 3.2 * Math.sin(Math.PI * Math.min(1, Math.max(0, fl))) * (0.7 + 0.3 * Math.sin(v * 1.7)));
      if (Math.abs(u - 8) < w && v > 3 && v < 12) { const t = Math.abs(u - 8) / Math.max(w, 0.1); return [...mixc([255, 236, 140], [220, 84, 24], clamp(t * 0.8 + (1 - fl) * 0.5)), 1]; }
      return null; };
    case 'aita': return (u, v, e) => outline((x, y) => box(x, y, 1, 6, 15, 7.4) || box(x, y, 1, 10, 15, 11.4) || [2.5, 7.5, 12.5].some((px) => box(x, y, px, 3.2 + Math.abs(x - px - 0.75) * 1.2, px + 1.5, 14.5)), u, v, e, (x, y) => woodCol(x * 3, y * 3, 2).map((k) => k * 1.3));
    default: return () => null;
  }
}
