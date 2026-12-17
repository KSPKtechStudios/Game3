// Syöminen (v0.65): nälkä + ruokabonukset.
// - Nälkä 0–100 hupenee noin 20 minuutissa (juoksu/uinti ja taistelu kuluttavat nopeammin, paikallaan olo hitaammin).
//   Kylläisenä elinvoima palautuu, nälkäisenä ei; tyhjällä vatsalla kestävyys palautuu puolella nopeudella ja
//   juoksu sekä iskut vievät 25 % enemmän kestävyyttä. Nälkään ei kuole.
// - Bonuksia on kaksi lajia: kestävyys (marjat) ja elinvoima (paisti). Kumpaakin yksi kerrallaan, uusi korvaa vanhan.
//   Bonus pidentää palkkia: enimmäisarvo nousee eikä palkki näytä vajaalta ilman ruokaa.
// - Paisti sulaa hitaasti: sen jälkeen nälkä kasvaa puolella nopeudella muutaman minuutin.
export const FOODS = {
  mustikka: { fill: 12, st: 15, name: 'mustikoita' },
  vadelma: { fill: 12, st: 15, name: 'vadelmia' },
  lakka: { fill: 18, st: 30, name: 'lakkoja' },
  paisti: { fill: 40, hp: 30, slow: 240, name: 'paistia' },
  sieni: { fill: 10, heal: 15, name: 'sieniä' },
};
export const BASE_HP = 50, BASE_ST = 60;
export const FOOD_MAX = 3;          // enintään 3 eri ruokaa vaikuttaa kerrallaan; samaa ruokaa vain kerran
export const BONUS_T = 240;          // bonuksen kesto (s), täysi koko ajan
export const HUNGER_T = 1200;        // täydestä tyhjään perustahdilla (s)
export const HUNGRY = 25;            // tästä alaspäin "nälkäinen"
// elinvoiman palautuminen (/s) kylläisyyden mukaan: täysi ~1,5, puolikas ~0,8, alle 15 ei lainkaan
export const hpRegen = (h) => 1.5 * Math.max(0, Math.min(1, (h - 15) / 70));
// kestävyyden palautumiskerroin: alle 25 laskee kohti puolta
export const stRegenMul = (h) => 0.5 + 0.5 * Math.max(0, Math.min(1, h / HUNGRY));
