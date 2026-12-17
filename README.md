# Saraja

### ▶ [PELAA SELAIMESSA](https://rawcdn.githack.com/KSPKtechStudios/Saraja/54900d8744dfcbd82819232c3a289c2f83f54076/dist/saraja.html)

**Saraja** on selaimessa toimiva kolmannen persoonan seikkailu- ja selviytymispeli, joka ammentaa
muinaissuomalaisesta mytologiasta. Grafiikka on Valheimin hengessä: 3D-maailma täydellä resoluutiolla ja pikselimäiset
tekstuurit. Tunnelman luovat valonsäteet, usva, pehmeät varjot, tiheä tuulessa heiluva ruohikko, vuorokausirytmi ja revontulet.

> Pohjolan rajamailla lepää Saraja, saari jonka seitakivissä vanhat jumalat nukkuvat. Sampo on vaiennut,
> ja pimeän tullen hiidet nousevat korvesta. Etsi viisi seitaa, herätä niiden haltijat ja anna Sammon jauhaa jälleen.

## Pelaaminen

**Pelaa heti:** https://rawcdn.githack.com/KSPKtechStudios/Saraja/54900d8744dfcbd82819232c3a289c2f83f54076/dist/saraja.html
(linkki osoittaa aina tiettyyn committiin, joten se ei jää välimuistiin vanhaksi; versionumero näkyy päävalikossa. Jos selain silti näyttää vanhaa, paina Ctrl+F5).

Voit myös ladata tiedoston `dist/saraja.html` ja avata sen selaimessa. Tiedosto on täysin itsenäinen eikä tarvitse verkkoyhteyttä tai
palvelinta. Peli tallentuu automaattisesti selaimen `localStorage`en.

| Näppäin | Toiminto |
|---|---|
| WASD | liiku |
| Shift | juokse (kuluttaa kestävyyttä) |
| Välilyönti | hyppää |
| Hiiri | katso ympärille (osoitin lukittuu klikatessa), vasen painike = kirveen isku |
| Oikea hiiren painike + raahaus | katso ympärille, jos osoittimen lukitus ei ole käytettävissä |
| Rulla | kameran etäisyys |
| E | poimi marjat / herätä seita |
| B | rakenna nuotio (5 puuta + 3 kiveä) |
| F | syö marja (lakka ensin) |
| Q | Väinämöisen laulu (siunauksen jälkeen) |
| G | grafiikka: korkea / kevyt (jos peli nykii) |
| O | grafiikka-asetukset (volumetrinen valo, SSAO, SSR, DOF, bloom, SMAA, filmirae) |
| P | koko näkymän pikselöinti (1–4) |
| M | äänet päälle/pois |
| F2 / § | kehittäjätyökalut (aika, kuolemattomuus, lento, sää, teleporttaus…) |
| Esc | tauko |

## Sisältö

- **Proseduraalinen saari** (säteeltään noin 900 m): biomeina niitty, havumetsä, **aarnimetsä**, suo, ranta ja tunturi, sekä järviä ja meri.
- **Aarnimetsä**: noin 27 m hongat ja jättikuuset huojuvat tuulessa, maassa lahopuita ja saniaisia, ja usva sakenee metsän sisällä.
- **Kasvillisuus**: kuuset, koivut, männyt, kivet, mustikka- ja lakkamättäät sekä heinät ja kaislat.
- **Fysiikka**: painovoima, hyppy, juoksu ja kestävyys, uiminen ja hukkuminen, liukuminen jyrkillä rinteillä, putoamisvahinko sekä törmäykset puihin ja kiviin.
- **Viisi seitakiveä**: Ukko, Tapio, Ahti, Mielikki ja Väinämöinen. Jokainen antaa runosäkeen ja pysyvän siunauksen.
- **Hiidet**: yön olentoja, jotka vaanivat pelaajaa, väistävät nuotioita ja palavat savuksi auringon noustessa.
- **Nuotiot**: valo, lämpö (parantaa), suoja hiisiltä ja uudelleensyntymispaikka.
- **Vuorokausi**: 12 minuutin päivä, tähdet, kuu ja revontulet.
- **Tavoite**: kun kaikki viisi seitaa on herätetty, Sampo herää.

## Kehitys

Puumallit tehdään Blenderillä: `pip install bpy && python tools/blender/make_trees.py` (→ `assets/models/`).

```bash
npm install
npm run build      # -> dist/saraja.html
node tools/update-play-link.mjs   # julkaisun jälkeen: README:n pelauslinkki uusimpaan committiin
```

Lähdekoodi on kansiossa `src/`:

| Tiedosto | Sisältö |
|---|---|
| `main.js` | pääsilmukka, pelilogiikka, kamera, tallennus |
| `world.js` | maastolohkot, kasvillisuus, vesi, seitakivet |
| `terrain.js` | korkeus- ja biomifunktiot |
| `player.js` | pelaajahahmo ja liikefysiikka |
| `hiisi.js` | viholliset |
| `sky.js` | taivas, aurinko, kuu, tähdet, revontulet |
| `campfires.js`, `particles.js` | nuotiot ja hiukkaset |
| `audio.js` | syntetisoidut äänitehosteet (Web Audio) |
| `post.js` | renderöintiketju: SSAO, volumetrinen valo, vesi + SSR, sumu, DOF, bloom, värimäärittely, SMAA |
| `grass.js`, `materials.js` | ruohikko, tuulimateriaalit, maaston tekstuurisekoitus |
| `ui.js`, `index.html` | käyttöliittymä |
| `lore.js` | jumalat, säkeet, tarinatekstit |

Projektin dokumentaatio on kansiossa [`docs/`](docs/): [ohjeloki](docs/OHJEET.md), [työloki](docs/LOKI.md),
[tehtävälista](docs/TODO.md) ja [muutosloki](CHANGELOG.md).

Taustahuminan äänitiedosto (`assets/audio/humina.mp3`, alkuperäinen "ambience wind blowing through trees" / traian1984) on projektin omistajan toimittama.

Peuran malli pohjautuu Sketchfab-malliin "Deer (Non-Commercial)" (tekijä [Nyilonelycompany](https://sketchfab.com/Nyilonelycompany), lisenssi [CC BY-NC 4.0](http://creativecommons.org/licenses/by-nc/4.0/)): verkkoa on yksinkertaistettu, tekstuuri tehty pikselitaiteeksi, luuranko tehty uudelleen ja sarvet lisätty (`tools/blender/convert_animals.py`). Lisenssi sallii vain ei-kaupallisen käytön ja vaatii tekijän mainitsemisen. Hirven malli pohjautuu projektin omistajan toimittamaan low poly -hirveen ("low-poly-moose-anim-test"), jota on muokattu samalla tavalla (silmät maalattu uudelleen).

Jäniksen malli ja juoksuanimaatio pohjautuvat Sketchfab-malliin "Rabbit Rigged" (tekijä [FourthGreen](https://sketchfab.com/FourthGreen), lisenssi [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/)); verkkoa on yksinkertaistettu ja tekstuuri tehty pikselitaiteeksi (`tools/blender/convert_rabbit.py`).

Grafiikkamoottorina on [three.js](https://threejs.org/) (MIT-lisenssi), joka on niputettu `dist/saraja.html`-tiedostoon.
