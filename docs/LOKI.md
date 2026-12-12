# Työloki

Tähän kirjataan, mitä kussakin sessiossa tehtiin, mitä päätettiin ja miksi.

## 2026-12-12 — Sessio 1: Sarajan perusta

**Päätökset**
- **Moottori: three.js** (WebGL). Valintaperusteet: toimii suoraan selaimessa, kevyt, täysi hallinta
  pikselöintiin ja valaistukseen. Peli niputetaan esbuildilla **yhdeksi HTML-tiedostoksi** (`dist/saraja.html`),
  joten se toimii offline ilman palvelinta.
- **Pikseli- ja HD-tyyli**: 3D-näkymä renderöidään 1/3-resoluutiolla ja skaalataan ylös lähimmän naapurin
  menetelmällä (`image-rendering: pixelated`). Mukana ovat dynaamiset varjot, sumu, verteksivärit ja flat shading.
  Pikselikoon voi vaihtaa näppäimellä P.
- **Kaikki assetit tuotetaan koodissa**: tekstuurit piirretään canvasille ja äänet syntetisoidaan Web Audiolla,
  joten ulkoisia tiedostoja tai lisenssiongelmia ei ole.
- **Repo**: `KSPKtechStudios/Game3`, haara `claude/saraja-peli`. Unreal-tiedostoja ei ollut.

**Tehty**
- Maailma: simplex-kohinaan perustuva saari, viisi biomia, järvet, lohkojen suoratoisto (48 m lohkot, näkösäde 5 lohkoa)
  ja instansoitu kasvillisuus.
- Pelaaja: palikkahahmo (pellavatunika punaisella reunuksella, turkisviitta, kirves). Mukana kävely-, juoksu-, isku-,
  hyppy- ja uintianimaatiot.
- Fysiikka: painovoima, hyppy, kestävyys, uinti ja hukkuminen, rinneliukuma, putoamisvahinko ja ympyrätörmäykset.
- Kamera: kolmannen persoonan kiertokamera, joka ei mene maaston alle eikä jää puiden sisään.
- Mytologia: viisi seitaa (Ukko, Tapio, Ahti, Mielikki, Väinämöinen) säkeineen ja siunauksineen, hiidet
  yöllä, Sampo-voittoehto ja revontulet.
- Resurssit: puunkaato, kivenlouhinta, marjojen poiminta ja syönti, nuotion rakentaminen.
- HUD: elinvoima, kestävyys, tavarat, kompassi seitamerkein, ilmoitukset ja riimuikkuna.
- Tallennus `localStorage`en (15 s välein, tauolla ja sivulta poistuttaessa).

**Testattu**
- Headless Chromiumilla: valikko, pelin aloitus, liikkuminen, seidan herätys, yö, nuotio, hiidet,
  kaato, louhinta, poiminta ja syöminen. Konsolissa ei ollut virheitä.
- Ei vielä testattu oikealla näytönohjaimella eikä mitattu suorituskykyä (FPS).

## 2026-12-12 — Sessio 1, jatko: pelauslinkki
- Peli yhdistettiin `main`-haaraan (fast-forward haarasta `claude/saraja-peli`), koska raw.githack ei toimi
  luotettavasti haaranimillä, joissa on kauttaviiva.
- README:n alkuun lisättiin pelauslinkki: https://raw.githack.com/KSPKtechStudios/game3/main/dist/saraja.html
- **Muista**: aja `npm run build` ja commitoi `dist/saraja.html` jokaisen muutoksen jälkeen, muuten linkki näyttää vanhaa versiota.
