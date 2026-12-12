# Työloki

Uusin istunto ylimpänä. Jokaisesta istunnosta: mitä tehtiin, muuttuneet tiedostot,
kesken jääneet asiat ja seuraavat askeleet.

---

## 2026-12-12 – Istunto 1 (jatko 4): push puuttuu
**Tehty**
- Tarkistettu GitHub: projektia ei näy missään haarassa (main = Initial commit, Clauden haarassa vain dokumentit). Ei käyttäjän koneen yhteyttä (Remote Control -kansioita ei ole).
- Annettu käsiohjeet: uusi taso + Landscape-maasto testiradan tilalle.

**Seuraavaksi**
- Selvitä miksi push ei näy (haara, Push origin -nappi, LFS, eri repo).
- Kun projekti repossa: C++-pohja (mahd. proseduraalinen maasto myöhemmin).

## 2026-12-12 – Istunto 1 (jatko 3): Unreal valittu
**Tehty**
- Päätös: Unreal 5 + C++. Lisätty `.gitignore` (Unreal) ja `.gitattributes` (Git LFS).
- Kirjoitettu `docs/UNREAL_ASENNUS.md`: projektin luonti, kytkentä repoon, pikselitekstuurien asetukset.

**Seuraavaksi**
- Käyttäjä luo projektin repoon ja pushaa → Claude tarkistaa rakenteen ja aloittaa C++-koodin.

## 2026-12-12 – Istunto 1 (jatko 2): Unreal vs selain
**Tehty**
- Vastattu: low-poly + pixel-tekstuurit onnistuvat Unrealissa; selaimen nopeus; suositus Unreal 5.
- Päivitetty `docs/PAATOKSET.md`, `docs/PYYNNOT.md`, `TODO.md`.

**Seuraavaksi**
- Vahvistus Unrealista → UE5 C++ -projektin runko + ohjeet editorityöhön.

## 2026-12-12 – Istunto 1 (jatko): moottorivertailu
**Tehty**
- Vertailtu selain / Unreal / Godot käyttäjän tyylitoiveen pohjalta, suositeltu Godot 4:ää.
- Päivitetty `docs/PAATOKSET.md`, `docs/PYYNNOT.md`.

**Seuraavaksi**
- Käyttäjän päätös moottorista → projektin runko.

## 2026-12-12 – Istunto 1: projektin aloitus
**Tehty**
- Luotu kirjanpitorakenne, jotta työ jatkuu saumattomasti myös uudessa chatissa.
- Kirjattu pelin alustava visio ja mytologinen ideapankki.

**Muuttuneet tiedostot**
- Uudet: `CLAUDE.md`, `TODO.md`, `CHANGELOG.md`, `docs/PROJEKTI.md`,
  `docs/MYTOLOGIA.md`, `docs/TYOLOKI.md`, `docs/PYYNNOT.md`, `docs/PAATOKSET.md`
- Muutettu: `README.md`

**Kesken / seuraavaksi**
- Pelimoottorin valinta ja vision tarkentaminen käyttäjän kanssa.
