# CLAUDE.md – ohjeet tekoälyavustajalle

Tämä tiedosto luetaan automaattisesti jokaisen uuden Claude-keskustelun alussa.
Sen tarkoitus on, että uusi chatti tietää heti missä projekti menee.

## Projekti lyhyesti
Seikkailu/survival-peli Valheimin hengessä: "pikseli + hyvä grafiikka" -yhdistelmä
(matalaresoluutioiset tekstuurit, moderni valaistus, sumu, varjot, efektit).
Maailma ja tarina perustuvat **muinaissuomalaiseen mytologiaan**.
Tarkempi visio: `docs/PROJEKTI.md`.

## Lue nämä ensin (tässä järjestyksessä)
1. `docs/PROJEKTI.md` – visio, tyyli ja pelin suunta
2. `TODO.md` – mitä on tekeillä ja mitä seuraavaksi
3. `docs/TYOLOKI.md` – viimeisimmät istunnot (uusin ylimpänä)
4. `docs/PAATOKSET.md` – tehdyt päätökset ja avoimet kysymykset
5. `docs/PYYNNOT.md` – käyttäjän pyynnöt sellaisenaan
6. `CHANGELOG.md` – muutokset versioittain
7. `docs/UNREAL_ASENNUS.md` – Unreal-projektin asetukset ja työnjako

## Kirjanpitosäännöt (PAKOLLISET joka istunnossa)
- **Käyttäjän pyyntö** → kirjaa `docs/PYYNNOT.md`:hen (päivämäärä, pyyntö lyhyesti
  mutta uskollisesti, tila: avoin / tehty / hylätty / muuttunut).
- **Oma työ** → lisää istuntomerkintä `docs/TYOLOKI.md`:n alkuun: mitä tehtiin,
  mitkä tiedostot muuttuivat, mitä jäi kesken, mitä seuraavaksi.
- **Koodi- tai sisältömuutos** → lisää rivi `CHANGELOG.md`:n `[Julkaisematon]`-osioon.
- **Tehtävät** → päivitä `TODO.md` (siirrä tehdyt Valmiit-osioon päivämäärän kanssa).
- **Päätös tai avoin kysymys** → `docs/PAATOKSET.md`.
- Päivitä kirjanpito **ennen committia**, samassa commitissa kuin itse muutos.

## Työtavat
- Kieli: dokumentaatio ja keskustelu suomeksi. Koodi ja tunnisteet englanniksi,
  pelin sisäiset tekstit suomeksi (myöhemmin mahdollisesti käännökset).
- Kysy käyttäjältä ennen isoja suunnanmuutoksia (pelimoottori, taidetyyli, laajuus).
- Pidä muutokset pieninä ja commitoi usein, selkeillä viesteillä.

## Tekninen pohja
- **Unreal Engine 5.8, C++-projekti** kansiossa **`game3/`** (Third Person -pohja).
- **Työtapa: Claude tekee kaiken koodilla** – pelilogiikka C++:lla (`game3/Source/game3/`),
  tasot, materiaalit ja actorit editorin Python-skripteillä (`game3/Content/Python/`;
  `init_unreal.py` ajetaan automaattisesti editorin käynnistyessä). Käyttäjä vain pullaa,
  käynnistää editorin uudelleen ja hyväksyy rebuildin. Älä anna käsin tehtäviä
  editoriohjeita, jos asian voi tehdä koodilla/skriptillä.
- Python-skriptit kirjoitetaan idempotenteiksi (eivät riko mitään, jos ajetaan uudelleen).
- Claude ei voi ajaa Unrealia tässä ympäristössä → koodi testataan käyttäjän koneella.
  Pyydä käyttäjältä käännösvirheet/lokit tekstinä.
- Binääriassetit (.uasset, .umap, .blend, .fbx, .png...) Git LFS:llä (`.gitattributes`).
