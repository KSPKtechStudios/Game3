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

## 2026-12-12 — Sessio 1, jatko: Valheim-tyylinen grafiikka (v0.2.0)
**Lähtökohta:** käyttäjän mukaan peli oli liikaa pikselitaidetta. Tavoitteeksi tuli realistinen ympäristö ja vahva tunnelma
pikselimäisillä tekstuureilla (Valheim-referenssi).

**Päätökset**
- Koko näkymän pikselöinti poistettiin (pikselikoko 1). Pikselimäisyys tulee nyt **tekstuureista**:
  32–64 px tekstuurit, `NearestFilter` ja mipmapit.
- Tunnelma tehdään **jälkikäsittelyllä** (`src/post.js`): syvyyspuskuriin perustuva sumu korkeusvaimennuksella,
  maanpinnan usva, auringon sironta sumussa, valonsäteet (säteittäinen sumennus taivasmaskista), bloom,
  värimäärittely (sinertävät varjot, lämpimät valot), vinjetti ja ACES-sävytys.
- Kevyempi tila näppäimellä **G** heikommille koneille: ei jälkikäsittelyä, tavallinen sumu ja pienempi ruohosäde.

**Tehty**
- Maasto: pehmeät normaalit lohkojen yli saumattomasti, 1,5 m verkko, kolmen tekstuurin sekoitus
  (ruoho, kivi triplanar-projektiona, maa/neulaset) verteksipainoilla, biomiväri verteksiväreinä.
- Ruohikko (`src/grass.js`): ristikkäiset korsikortit 16 m laikkuina noin 46 m säteellä, tuulianimaatio
  ja väri maaston mukaan (suolla korkeampaa kaislaa).
- Puut: kuusi noin 12 m (14 oksakerrosta, roikkuvat neulaset alphatestillä), koivu noin 9 m (tuohitekstuuri, ilmava latvus),
  mänty noin 11 m. Lehvästöissä pallomaiset normaalit pehmeää valoa varten ja tuulessa heiluminen.
- Kivet, seitakivet ja nuotiokivet sai kivitekstuurin. Varvikoissa on lehtitekstuuri.
- Taivas: pilvet, HDR-aurinko (bloom), kirkkaammat revontulet. Varjot: PCF-pehmeät, 140 m alue.
- Pelaaja ja hiisi mallinnettiin uudelleen kapseleista ja palloista pikselitekstuureilla. Hiisi on nyt noin 2,2 m:n
  sammaleinen, pitkäkätinen korven henki, jolla on hehkuvat silmät.
- Ilmassa leijuu siitepölyä päivällä ja tulikärpäsiä yöllä.
- Korjattu: kaksipuoliset ruoho- ja lehvästökortit jäivät mustiksi takaa katsottuna (normaalin kääntö poistettu).

**Testattu**
- Headless Chromium (SwiftShader): päivä, metsä, ilta ja yö kuvattu. Konsolissa ei virheitä.
- **Ei mitattu FPS:ää oikealla näytönohjaimella**, ja jälkikäsittely on raskaampi kuin ennen. Jos peli nykii, paina G.
