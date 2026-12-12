# Unreal-projektin luonti ja kytkentä repoon

_Luotu 2026-12-12_

## 0. Tarvitaan (Windows)
- Unreal Engine 5.x (Epic Games Launcher)
- **Visual Studio 2022** + työkuorma **"Game development with C++"**
  (ja Individual components: uusin Windows SDK, .NET-työkalut).
  Ilman tätä C++-projekti ei käänny.
- **GitHub Desktop** (tai git) + **Git LFS**

## 1. Hae repo koneelle ENNEN projektin luontia
1. GitHub Desktop → File → Clone repository → `KSPKtechStudios/Game3`
   (esim. `C:\Dev\Game3` – lyhyt polku, ei ääkkösiä eikä välilyöntejä).
2. Vaihda haaraan `claude/upbeat-allen-v9uarm` (siellä dokumentit).

## 2. Luo projekti
Unreal Project Browser:
- **Games → Third Person**
- Project Defaults: **C++** (EI Blueprint – C++-koodi on tekstiä, jota Claude voi kirjoittaa)
- Target: Desktop, Quality: Maximum, Starter Content: pois, Raytracing: pois (voi lisätä myöhemmin)
- Sijainti: **repon kansio** (esim. `C:\Dev\`) ja nimi = repon nimi tai oma –
  tärkeintä on että `.uproject` päätyy repon juureen. Nimessä ei ääkkösiä/välilyöntejä.
  - Vinkki: jos Unreal luo alikansion, siirrä sen sisältö repon juureen
    (tai luo projekti väliaikaiseen paikkaan ja kopioi sisältö repoon).

## 3. Tarkista että käynnistyy
- Projekti aukeaa editoriin, Play (Alt+P) → hahmo liikkuu.
- Jos tulee virhe "could not be compiled" → Visual Studion C++-työkuorma puuttuu.

## 4. Commit + push
GitHub Desktopissa näkyvät uudet tiedostot (`.uproject`, `Config/`, `Content/`, `Source/`).
`Binaries/`, `Intermediate/`, `Saved/` jäävät pois `.gitignore`:n ansiosta.
Commit → Push. Sen jälkeen Claude näkee projektin ja voi kirjoittaa C++-koodia.

## Pikselitekstuurien asetukset (jokaiselle tekstuurille)
- Texture Group: **2D Pixels (unfiltered)** (tai Filter: Nearest + Mip Gen: NoMipmaps)
- Compression: **UserInterface2D (RGBA)**
- Tuo tekstuurit kokoina 16/32/64 px.

## Päivittäinen työtapa (Claude tekee muutokset)
1. GitHub Desktop → **Fetch / Pull** (haara `claude/upbeat-allen-v9uarm`).
2. Sulje editori, avaa `game3/game3.uproject` uudelleen.
3. Jos kysyy *"modules are missing or built with a different engine version – rebuild?"* → **Yes**.
4. Editori ajaa `Content/Python/init_unreal.py`:n → tasot/materiaalit syntyvät.
5. Virheet: **Window → Output Log** → kopioi punaiset rivit Claudelle.
