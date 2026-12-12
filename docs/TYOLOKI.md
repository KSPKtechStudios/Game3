# Työloki

Uusin istunto ylimpänä. Jokaisesta istunnosta: mitä tehtiin, muuttuneet tiedostot,
kesken jääneet asiat ja seuraavat askeleet.

---

## 2026-12-12 – Istunto 1 (jatko 5): testimaasto koodilla
**Tehty**
- Käyttäjän UE 5.8 -projekti on repossa kansiossa `game3/` (Third Person C++ -pohja + Combat/Platforming/SideScrolling-variantit).
- Korjattu käsitys työtavasta: kaikki tehdään koodilla, käyttäjä vain käynnistää editorin uudelleen.
- `ATerrainGenerator` (C++): proseduraalinen low-poly-maasto (Perlin-oktaavit, keskelle tasainen aukio, reunat laskevat veteen, flat shading, vertex-värit: ranta/niitty/kuusikko/kallio/lumi).
- `Content/Python/init_unreal.py` + `world_setup.py`: luo käynnistyksessä tason `/Game/World/Maps/L_TestTerrain` (maasto, vesitaso, matala aurinko + valonsäteet, SkyAtmosphere, SkyLight, volumetriset pilvet, volumetrinen sumu, PostProcess, PlayerStart) ja materiaalit `M_TerrainVertexColor`, `M_WaterSimple`.
- `game3.uproject`: pluginit ProceduralMeshComponent, PythonScriptPlugin, EditorScriptingUtilities. `game3.Build.cs`: ProceduralMeshComponent. `DefaultEngine.ini`: oletus- ja editorikartta → L_TestTerrain.

**Muuttuneet tiedostot**
- Uudet: `game3/Source/game3/World/TerrainGenerator.{h,cpp}`, `game3/Content/Python/{init_unreal,world_setup}.py`
- Muutetut: `game3/game3.uproject`, `game3/Source/game3/game3.Build.cs`, `game3/Config/DefaultEngine.ini`, `.gitignore`, dokumentit

**Kesken / seuraavaksi**
- EI TESTATTU (Claude ei voi kääntää täällä). Käyttäjä: pull → editori auki → rebuild → tarkista Output Log `[world_setup]`-rivit.
- Template-variantit (Variant_*, LevelPrototyping, vanha Lvl_ThirdPerson) voi siivota myöhemmin.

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
