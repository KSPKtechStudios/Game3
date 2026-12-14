// Syöminen: kolme ruokapaikkaa. Jokainen ruoka nostaa enimmäiselinvoimaa ja -kestävyyttä määräajaksi; vaikutus
// pysyy täytenä puoleen väliin ja hiipuu sitten (loppuvaiheessa noin kolmannes). Samaa ruokaa saa syödä useaan paikkaan.
// Ilman ruokaa jää vain perustaso.
export const FOODS = {
  mustikka: { hp: 10, st: 16, dur: 300, name: 'mustikoita' },
  vadelma: { hp: 12, st: 14, dur: 360, name: 'vadelmia' },
  lakka: { hp: 16, st: 20, dur: 480, name: 'lakkoja' },
  paisti: { hp: 30, st: 10, dur: 900, name: 'paistia' },
  sieni: { hp: 8, st: 8, dur: 240, name: 'sieniä' },
};
export const BASE_HP = 40, BASE_ST = 60, FOOD_SLOTS = 3;
export const foodFactor = (f) => { const r = f.t / f.dur; return r > 0.5 ? 1 : 0.35 + 1.3 * r; };
