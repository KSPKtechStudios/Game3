// Reppu: 32 paikkaa. Paikat 0–7 ovat pikavalikko (repun alarivi), 8–31 repun kolme riviä.
// Jokainen paikka on null tai { k: esineen tunniste, n: määrä }. Esineet pinoutuvat esinekohtaiseen enimmäismäärään.

export const HOTBAR_N = 8;
export const INV_N = 32;
export const CHEST_N = 24;   // kirstu: kokonainen repullinen (6 × 4)

export const ITEMS = {
  puu: { tag: 'Kaiken rakentamisen alku.', kind: 'Materiaali', name: 'Puu', stack: 50, desc: 'Kuusta, leppää, risuja ja nuorta puuta. Pehmeää ja lahoaa ulkona pian: kelpaa alkuun, polttopuuksi ja työkalujen varsiin.' },
  ydinpuu: { tag: 'Petäjän punainen sydän.', kind: 'Materiaali', name: 'Ydinpuu', stack: 30, desc: 'Vanhan hongan ja kelon pihkainen sydänpuu. Lujaa ja lahoa kestävää: kunnon hirsirakenteisiin. Kova puu vaatii paremman kirveen kuin kivikirveen.' },
  jalopuu: { tag: 'Tiivistä, sitkeää ja kaunista.', kind: 'Materiaali', name: 'Jalopuu', stack: 30, desc: 'Koivusta Höyläpenkillä veistetty tiivis ja luja puu (3 puuta ja 1 tuohi). Hienoihin työkaluihin, huonekaluihin ja koristeisiin; ulkona se lahoaa.' },
  kivi: { tag: 'Kova, raskas ja joka paikassa.', kind: 'Materiaali', name: 'Kivi', stack: 50, desc: 'Louhittua kiveä työkalujen teriin ja nuotiokehään.' },
  mustikka: { tag: 'Siniset sormet ja kevyt askel.', kind: 'Ruoka', name: 'Mustikka', stack: 30, desc: 'Kevyt välipala. Pidentää kestävyyspalkkia +15 neljäksi minuutiksi.' },
  vadelma: { tag: 'Makea palkinto piikkien keskeltä.', kind: 'Ruoka', name: 'Vadelma', stack: 30, desc: 'Villivadelmat koivulehdosta. Pidentää kestävyyspalkkia +15 neljäksi minuutiksi.' },
  lakka: { tag: 'Suon kultaa, harvinaista herkkua.', kind: 'Ruoka', name: 'Lakka', stack: 30, desc: 'Suon kulta. Pidentää kestävyyspalkkia +30 neljäksi minuutiksi.' },
  paisti: { tag: 'Nuotion lämpö vatsan pohjalla.', kind: 'Ruoka', name: 'Paisti', stack: 20, desc: 'Nuotiolla paistettu liha. Täyttää vatsan, pidentää elinvoimapalkkia +30 neljäksi minuutiksi ja sulaa hitaasti.' },
  raakaliha: { tag: 'Ei vielä ruokaa. Tuli tekee siitä sellaista.', kind: 'Materiaali', name: 'Raaka liha', stack: 20, desc: 'Paista nuotiolla (E nuotion vieressä) ennen syömistä.' },
  nahka: { tag: 'Lämmin, sitkeä ja aina tarpeen.', kind: 'Materiaali', name: 'Nahka', stack: 20, desc: 'Saaliseläimen nahka. Jousen jänteisiin ja vaatteisiin.' },
  luu: { tag: 'Mikään saaliista ei mene hukkaan.', kind: 'Materiaali', name: 'Luu', stack: 30, desc: 'Luusta tehdään kärkiä ja työkaluja.' },
  sieni: { tag: 'Tunne sienesi ennen kuin syöt.', kind: 'Ruoka', name: 'Sieni', stack: 30, desc: 'Metsän sieniä. Parantaa heti 15 elinvoimaa.' },
  tuohi: { tag: 'Syttyy märkänäkin.', kind: 'Materiaali', name: 'Tuohi', stack: 40, desc: 'Koivun kuorta. Sytyke, katteet ja soihdut.' },
  pihka: { tag: 'Puun kultainen veri.', kind: 'Materiaali', name: 'Pihka', stack: 30, desc: 'Havupuun pihkaa. Palaa kauan: soihtuihin ja liimaksi.' },
  soihtu: { tag: 'Pieni tuli pitää pimeän loitolla.', kind: 'Työkalu', name: 'Soihtu', stack: 1, desc: 'Tuohella ja pihkalla palava soihtu. Valaisee kädessä yön pimeyttä.' },
  keihas: { tag: 'Pidä peto keihään mitan päässä.', kind: 'Ase', name: 'Keihäs', stack: 1, desc: 'Pitkä varsi ja kivikärki. Ulottuu kauemmas ja puree syvemmälle kuin kirves.' },
  jousi: { tag: 'Hiljainen kuolema kaukaa.', kind: 'Ase', name: 'Jousi', stack: 1, desc: 'Ampuu puunuolia (hiiren vasen, tähtää kameralla). Metsästäjän ase.' },
  kivikirves: { tag: 'Alkukantainen, mutta ajaa asiansa.', kind: 'Työkalu', name: 'Kivikirves', stack: 1, desc: 'Puuvartinen kirves, jonka terä on hiottu kivestä.' },
  nuija: { tag: 'Yksinkertainen kuin kivi, ja yhtä vakuuttava.', kind: 'Ase', name: 'Nuija', stack: 1, desc: 'Raskas puinen nuija, veistetty juurakosta.' },
  vasara: { tag: 'Kivi kepin päässä. Rakentajan paras ystävä.', kind: 'Työkalu', name: 'Vasara', stack: 1, desc: 'Kivinen vasara rakentamiseen.' },
  puunuoli: { tag: 'Suora varsi, terävä pää.', kind: 'Ammus', name: 'Puunuoli', stack: 40, desc: 'Suora varsi ja kivikärki.' },
};

// Aseiden ja työkalujen arvot (main.js käyttää näitä osumissa; tietoruutu näyttää ne).
// dmg = vahinko eläimiin, foe = vahinko hiisiin, reach = ulottuvuus (m), chop/mine = puunkaadon / louhinnan teho
// (iskun vähentämät kestopisteet; ilman axe-merkintää puihin osuu vain pehmeisiin taimiin), t = iskun kesto (s), tier = työkalutaso: kovat puut (honka, kelo) vaativat
// tason 2 kirveen (rautakausi, tulossa). Kivikauden välineet ovat tasoa 1.
export const WEAPONS = {
  _nyrkki: { dmg: 6, foe: 9, reach: 2.4, chop: 1, mine: 1, t: 0.55, tier: 1 },
  kivikirves: { dmg: 14, foe: 25, reach: 2.4, chop: 2, mine: 1, t: 1.25, tier: 1, axe: true },
  nuija: { dmg: 18, foe: 25, reach: 2.4, chop: 1, mine: 1, t: 1.25 },
  keihas: { dmg: 26, foe: 25, reach: 3.3, chop: 1, mine: 1, t: 1.25 },
  soihtu: { dmg: 6, foe: 25, reach: 2.4, chop: 1, mine: 1, t: 1.25 },
  vasara: { dmg: 6, foe: 9, reach: 2.4, chop: 1, mine: 2, t: 0.55 },
};

// Tietoruudun speksit: [nimi, arvo tekstinä, palkin täyttö 0-1 tai null]
export function itemStats(k, foods, arrowDmg) {
  const W = WEAPONS[k], out = [];
  if (W) {
    out.push(['Hyökkäys', String(W.dmg), W.dmg / 30], ['Vahinko hiisiin', String(W.foe), W.foe / 30]);
    out.push(['Ulottuvuus', W.reach.toFixed(1).replace('.', ',') + ' m', W.reach / 3.5]);
    out.push(['Iskunopeus', W.t.toFixed(2).replace('.', ',') + ' s', 0.4 / W.t]);
    out.push(['Puunkaato', '×' + W.chop, W.chop / 2], ['Louhinta', '×' + W.mine, W.mine / 2]);
  } else if (k === 'jousi') {
    out.push(['Hyökkäys', arrowDmg + ' / nuoli', arrowDmg / 30], ['Vahinko hiisiin', '20 / nuoli', 20 / 30], ['Kantama', 'pitkä', 1], ['Ammukset', 'puunuolet', null]);
  } else if (foods[k]) {
    const f = foods[k];
    out.push(['Kylläisyys', '+' + f.fill, f.fill / 40]);
    if (f.st) out.push(['Kestävyysbonus', '+' + f.st + ' (4 min)', f.st / 30]);
    if (f.hp) out.push(['Elinvoimabonus', '+' + f.hp + ' (4 min)', f.hp / 30]);
    if (f.heal) out.push(['Parantaa', '+' + f.heal, f.heal / 30]);
    if (f.slow) out.push(['Sulaa hitaasti', Math.round(f.slow / 60) + ' min', null]);
  }
  if (k === 'soihtu') out.push(['Valo', 'kädessä', null]);
  const it = ITEMS[k];
  if (it.stack > 1) out.push(['Pinoutuu', String(it.stack), null]);
  const uses = RECIPES.filter((r) => r.need[k]).map((r) => ITEMS[r.out].name);
  if (uses.length) out.push(['Käytetään', uses.join(', '), null]);
  return out;
}

// Inventaarion oma pieni valmistus: vain yksinkertaisimmat esineet (työpöytä tulee erikseen)
export const RECIPES = [
  { out: 'kivikirves', n: 1, need: { puu: 3, kivi: 2 } },
  { out: 'nuija', n: 1, need: { puu: 4 } },
  { out: 'vasara', n: 1, need: { puu: 2, kivi: 3 } },
  { out: 'puunuoli', n: 10, need: { puu: 2, kivi: 1 } },
  { out: 'keihas', n: 1, need: { puu: 3, kivi: 2 } },
  { out: 'jousi', n: 1, need: { puu: 6, nahka: 1 } },
  { out: 'soihtu', n: 1, need: { puu: 1, tuohi: 1, pihka: 1 } },
];

export const ANY_WOOD = ['puu', 'jalopuu', 'ydinpuu'];
const ADD_ORDER = Array.from({ length: INV_N }, (_, i) => i);                 // pikavalikko ensin, sitten reppu
const TAKE_ORDER = [...Array.from({ length: INV_N - HOTBAR_N }, (_, i) => INV_N - 1 - i), ...Array.from({ length: HOTBAR_N }, (_, i) => HOTBAR_N - 1 - i)];

export class Inventory {
  constructor() {
    this.slots = new Array(INV_N).fill(null);
    this.found = new Set();   // löydetyt materiaalit ja esineet (Löydöt-sivu, reseptien avautuminen)
    this.ver = 0;   // kasvaa jokaisesta muutoksesta (käyttöliittymä piirtää uudelleen)
    this.ext = null;   // avoimen kirstun paikat: indeksit INV_N.. viittaavat niihin (siirrot, pikasiirto)
  }

  changed() { this.ver++; }
  // Askartelun "puu" = mikä tahansa puu: halvin kuluu ensin (rakennuspalat vaativat oman puulaatunsa: count/remove)
  need(k) { return k === 'puu' ? ANY_WOOD.reduce((n, w) => n + this.count(w), 0) : this.count(k); }
  takeNeed(k, n, slots = this.slots) {
    if (k !== 'puu') return this.remove(k, n, slots);
    for (const w of ANY_WOOD) { const m = Math.min(n, this.countIn(slots, w)); if (m > 0) { this.remove(w, m, slots); n -= m; } }
    return n <= 0;
  }
  count(k) { let n = 0; for (const s of this.slots) if (s && s.k === k) n += s.n; return n; }

  // lisää esineitä; palauttaa määrän, joka ei mahtunut
  add(k, n, slots = this.slots) {
    const max = ITEMS[k]?.stack || 1;
    for (const i of ADD_ORDER) {
      const s = slots[i];
      if (n <= 0) break;
      if (s && s.k === k && s.n < max) { const m = Math.min(n, max - s.n); s.n += m; n -= m; }
    }
    for (const i of ADD_ORDER) {
      if (n <= 0) break;
      if (!slots[i]) { const m = Math.min(n, max); slots[i] = { k, n: m }; n -= m; }
    }
    if (slots === this.slots) { this.found.add(k); this.changed(); }
    return n;
  }

  // resepti on tiedossa, kun kaikki sen aineet on joskus löydetty
  knows(r) { return Object.keys(r.need).every((k) => this.found.has(k)); }

  // poistaa esineitä (repusta ensin, sitten pikavalikosta); palauttaa false jos ei ollut tarpeeksi
  remove(k, n, slots = this.slots) {
    if (this.countIn(slots, k) < n) return false;
    for (const i of TAKE_ORDER) {
      const s = slots[i];
      if (n <= 0) break;
      if (!s || s.k !== k) continue;
      const m = Math.min(n, s.n); s.n -= m; n -= m;
      if (s.n <= 0) slots[i] = null;
    }
    if (slots === this.slots) this.changed();
    return true;
  }
  countIn(slots, k) { let n = 0; for (const s of slots) if (s && s.k === k) n += s.n; return n; }

  // poistaa paikasta i yhden (esim. syöty marja)
  takeAt(i, n = 1) {
    const s = this.slots[i];
    if (!s || s.n < n) return false;
    s.n -= n; if (s.n <= 0) this.slots[i] = null;
    this.changed();
    return true;
  }

  hasAll(need) { return Object.entries(need).every(([k, n]) => this.need(k) >= n); }
  // voiko reseptin valmistaa: aineet riittävät ja tulos mahtuu, kun aineet on ensin otettu
  canCraft(r) {
    if (!this.hasAll(r.need)) return false;
    const sim = this.slots.map((s) => (s ? { ...s } : null));
    for (const [k, n] of Object.entries(r.need)) this.takeNeed(k, n, sim);
    return this.add(r.out, r.n, sim) === 0;
  }
  craft(r) {
    if (!this.canCraft(r)) return -1;
    for (const [k, n] of Object.entries(r.need)) this.takeNeed(k, n);
    const amount = (s) => (s && s.k === r.out ? s.n : 0);
    const before = this.slots.map(amount);
    this.add(r.out, r.n);
    // paikka, johon tulos meni (animaatiota varten)
    return this.slots.findIndex((s, i) => amount(s) > before[i]);
  }

  // siirto paikasta a paikkaan b: tyhjään siirtyy, samaan esineeseen pinoutuu, muuten vaihtaa paikkaa.
  // Palauttaa paikat, joihin tuli muutos.
  at(i) { return i < INV_N ? this.slots[i] : this.ext?.[i - INV_N] ?? null; }
  put(i, v) { if (i < INV_N) this.slots[i] = v; else if (this.ext) this.ext[i - INV_N] = v; }
  move(a, b) {
    if (a === b || (!this.ext && Math.max(a, b) >= INV_N)) return [];
    const A = this.at(a), B = this.at(b);
    if (!A) return [];
    if (B && B.k === A.k) {
      const max = ITEMS[A.k]?.stack || 1, m = Math.min(A.n, max - B.n);
      if (m <= 0) { this.put(a, B); this.put(b, A); }
      else { B.n += m; A.n -= m; if (A.n <= 0) this.put(a, null); }
    } else { this.put(a, B); this.put(b, A); }
    this.changed();
    return [a, b];
  }

  // pikasiirto pikavalikon ja repun välillä (Shift+klikkaus); palauttaa paikat, joihin esine meni
  // kirstu auki: reppu <-> kirstu; muuten pikavalikko <-> reppu
  quick(i) {
    const s = this.at(i);
    if (!s) return [];
    const bagIdx = [...Array(INV_N - HOTBAR_N).keys()].map((x) => x + HOTBAR_N), hbIdx = [...Array(HOTBAR_N).keys()];
    const target = this.ext ? (i >= INV_N ? [...bagIdx, ...hbIdx] : this.ext.map((_, j) => INV_N + j)) : i < HOTBAR_N ? bagIdx : hbIdx;
    const max = ITEMS[s.k]?.stack || 1, hit = [];
    for (const j of target) {
      const t = this.at(j);
      if (s.n <= 0) break;
      if (t && t.k === s.k && t.n < max) { const m = Math.min(s.n, max - t.n); t.n += m; s.n -= m; hit.push(j); }
    }
    for (const j of target) {
      if (s.n <= 0) break;
      if (!this.at(j)) { this.put(j, { k: s.k, n: s.n }); s.n = 0; hit.push(j); }
    }
    if (s.n <= 0) this.put(i, null);
    if (hit.length) this.changed();
    return hit;
  }

  toJSON() { return { slots: this.slots.map((s) => (s ? [s.k, s.n] : 0)), found: [...this.found] }; }
  load(data) {
    this.slots.fill(null);
    this.found = new Set((data && data.found) || []);
    if (data && Array.isArray(data.slots)) {
      // v0.37.0:n risut olivat oma esineensä; nyt risusta saa puuta
      data.slots.forEach((s) => { if (s && s[0] === 'risu') s[0] = 'puu'; });
      data.slots.forEach((s, i) => { if (s && ITEMS[s[0]] && i < INV_N) { this.slots[i] = { k: s[0], n: s[1] }; this.found.add(s[0]); } });
    } else if (data) {
      // vanha tallennus: { puu: 12, kivi: 3, ... } -> pinotaan paikkoihin
      for (const k of ['puu', 'kivi', 'mustikka', 'lakka']) if (data[k] > 0) this.add(k, data[k]);
    }
    this.changed();
  }
}
