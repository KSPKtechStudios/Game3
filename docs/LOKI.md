# Työloki

Tähän kirjataan, mitä kussakin sessiossa tehtiin, mitä päätettiin ja miksi.

## 2026-12-17 — Rakennustilan hiiriohjaus (v0.67.0)
- Jatkettiin haarassa `claude/gallant-knuth-qv8irj`.
- `BuildSystem.update`: hiiren rulla kiertää valittua rakennuspalaa 90° per pykälä; R säilyy vaihtoehtoisena kiertokomentona.
- `main.js`: ilman valittua palaa vasen tai oikea avaa rakennusvalikon; palan valinnan jälkeen vasen asettaa ja oikea purkaa tähtätyn rakennuspalan.
- B avaa rakennusvalikon uudelleen myös valinnan jälkeen, joten eri rakennuspalojen välillä voi vaihtaa suoraan.
- Buildin commit `fd8778db6cb840d11d948713d458da3cd7240b7e` puskettiin Claude-haaraan. `tools/update-play-link.mjs` päivittää README:n linkin nyt Saraja-repoon ja linkittää tähän build-committiin; sama linkki asetetaan README:n molempiin kohtiin.
- Purku palauttaa palan kaikki rakennusaineet reppuun, päivittää käyttöliittymän, näyttää palautusviestin ja tallentaa rakennustilan.
- Rakennusohje kertoo ohjaimet haamun kohdalla. Uusia materiaaleja tai assetteja ei lisätty.
- Tarkistus: `npm run build`; lisäksi tarkistetaan, että `dist/saraja.html` sisältää uuden 0.67.0-version.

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

## 2026-12-12 — Sessio 1, jatko: aarnimetsä (v0.3.0)
**Tavoite:** salaperäinen, usvainen ja korkea vanha metsä (Valheimin Black Forest ja käyttäjän valokuvat suomalaisesta aarnimetsästä).

**Tehty**
- Uusi biomi **Aarnimetsä** (`BIOME.AARNI`): oma kohinakenttä `nForest`, joka on lisätty viimeisenä, jotta vanhat siemenet tuottavat
  saman maaston. Biomi muodostaa laikkuja havumetsän sisään (ei aloitusniityn lähelle).
- Uudet puut:
  - **honka** noin 27 m: pitkä paljas runko, kuivia oksantynkiä ja rosoinen latvus ylhäällä
  - **aarnikuusi** noin 26 m: 24 oksakerrosta, 4,5 m paljas tyvi ja kuolleita alaoksia
  - kummastakin saa 5 puuta
- **Lahopuut** (sammaloitunut kaarna, pilkottavissa) ja sammaloituneet kivet. Aluskasvillisuutena matala mustikkavarvikko ja **saniaiset**.
- **Tuuli**: puu taipuu korkeuden neliön mukaan (latva liikkuu eniten), ja puuskat vaihtelevat ajan ja paikan mukaan. Rungot käyttävät
  samaa kaavaa kuin latvukset, joten puu huojuu yhtenä kappaleena. Hongan latva liikkuu noin 0,7 m.
- **Metsän tunnelma**: kameran ympäristön metsätiheys (`sky.forest`) sakeuttaa usvaa ja sumua, viilentää ja tummentaa sumun väriä,
  vähentää taivasvaloa noin 38 % ja vaimentaa värikylläisyyttä. Valonsäteet voimistuvat latvuston aukoissa.
- **Tarina**: aarnimetsän hämärässä hiidet liikkuvat myös päivällä (enintään 2 kerrallaan) eivätkä pala auringossa. Ensimmäisellä
  käynnillä tulee ilmoitus.
- **Kamera**: väistää vain runkoja. Lähellä oleva lehvästö, rungot ja ruoho häivytetään ditheröimällä (`cameraFade`),
  joten kamera ei hypi pelaajan selkään tiheässä metsässä.

**Testattu**
- Headless Chromium: aarnimetsä päivällä ja illalla. Konsolissa ei virheitä.
- **Ei mitattu FPS:ää oikealla koneella.** Aarnimetsä on tiheä, ja jos se nykii, G-näppäin auttaa.

## 2026-12-12 — Sessio 1, jatko: aarnimetsän valo ja valopylväät (v0.3.1)
- Uusi kerroin **`sky.deep`** (0..1), joka reagoi vain aarnimetsään. Se seuraa kohdearvoa hitaasti (noin 2 s), joten
  aarnimetsään astuessa näkymä **hämärtyy pehmeästi**:
  - valotus laskee 1,05:stä noin 0,73:een (vain päivällä)
  - taivasvalo vähenee jopa 45 %
  - suora auringonvalo vähenee 25 %
- Usvaa vähennettiin edellisestä versiosta, jotta se jää kevyeksi. Hämärä tulee nyt valosta eikä paksusta sumusta.
- **Valopylväät** (`src/lightshafts.js`): enintään 48 additiivista läpikuultavaa kartiopylvästä kiinteässä 7 m ruudukossa,
  vain aarnimetsässä.
  - Pylväät osoittavat auringon suuntaan, joten ne ovat aamulla ja illalla pitkiä ja vinoja.
  - Ne syntyvät latvustossa ja häviävät maahan.
  - Niissä on pehmeät reunat, hidas hehkunvaihtelu (oksat ja pilvet auringon edessä) ja pölyn välke.
  - Ne häivytetään kameran lähellä, ja ne näkyvät vain päivällä, kun aurinko on riittävän korkealla.
- Testattu headless Chromiumilla aamulla ja aamupäivällä. Konsolissa ei virheitä.

## 2026-12-12 — Sessio 1, jatko: moderni renderöinti ja Blender-puut (v0.4.0)
**Renderöintiketju uusittiin** (`src/post.js`). Kaikki vaiheet on kirjoitettu omina shadereina, koska valmiit SSAO/GTAO-passit
piirtävät normaalit uudelleen ilman alphatestiä, jolloin lehvästökortit näkyisivät umpinaisina laattoina.
1. **SSAO** syvyyspuskurista: normaalit rekonstruoidaan syvyyseroista, 12 näytettä pallonpuoliskossa, puolikas resoluutio ja gaussinen sumennus.
2. **Volumetrinen valo**: säde kameralta pikseliin, 40 askelta, jokaisessa vertailu auringon varjokarttaan (RGBA-pakattu syvyys)
   ja Henyey–Greenstein-sironta. Valonsäteet syntyvät nyt aidosti oksiston varjoista. Tiheys riippuu metsästä
   (avoimessa maastossa vain häivähdys). Tulos kompressoidaan pehmeästi, jotta kuva ei puhkea valkoiseksi.
3. **Vesi** piirretään analyyttisesti jälkikäsittelyssä:
   - säteen ja vedenpinnan leikkaus sekä aaltojen normaalit (5 siniaaltoa)
   - **SSR-heijastukset** maailmaavaruuden marssilla ja taivaan heijastus
   - taittuminen, syvyyden mukainen absorptio, Fresnel, auringon kimallus ja rantavaahto
   - vanha Phong-vesitaso on käytössä vain kevyessä tilassa
4. **DOF**: tarkennus pelaajaan, golden angle -näytteet ja CoC-painotus.
5. Bloom, värimäärittely, hienovarainen kromaattinen aberraatio ja filmirae, vinjetti, ACES ja **SMAA**.
6. Varjokartta on nyt 4096². Ditheröinti käyttää IGN-kohinaa Bayer-kuvion sijaan, joten se näkyy vähemmän kuviona.
7. **Grafiikka-asetukset** (O tai taukovalikko): jokaisen efektin voi kytkeä pois, ja valinnat tallentuvat (`saraja-gfx`).
- Vanhat geometriset valopylväät (`lightshafts.js`) poistettiin.

**Aarnimetsä:** nuoria matalia kuusia on noin neljännes aiemmasta (0,05 → 0,012), ja jättikuusten alin oksakerros on 7 m:ssä.

**Blender-puut** (`tools/blender/make_trees.py`, Blender 5.3 bpy):
- **kuusi** (12 m) ja **aarnikuusi** (26 m): kiemurtava kartioituva runko ja oksakiehkurat, joissa on taitetut ja riippuvat
  oksakortit (uusi pikselitekstuuri `spruceBranchTexture`). Vanhoissa kuusissa on kuolleita alaoksia.
- **mänty** (11 m) ja **honka** (27 m): kiemurteleva runko, kultainen kulma -jakoiset latvaoksat sivuhaaroineen ja
  neulastupsut (`pineTuftTexture`) oksien päissä. Paljaassa rungossa on kuivia tynkiä.
- Lähteet `assets/models/*.blend`, pelissä `*.glb` (30–90 kt), jotka upotetaan esbuildilla pakettiin (offline säilyy).
  Lataus tapahtuu GLTFLoaderilla ennen maailman luontia, ja jos lataus epäonnistuu, käytetään vanhoja proseduraalisia malleja.

**Testattu:** headless Chromium: aarnimetsä, havumetsä, ranta ja vesi sekä asetusvalikon kaikki valinnat pois ja takaisin päälle.
Konsolissa ei virheitä. **FPS:ää ei ole vielä mitattu oikealla koneella**, ja ketju on raskas. Raskaimmat ovat volumetriikka ja SSAO.

## 2026-12-12 — Sessio 1, jatko: efektien hillintä (v0.4.1)
Käyttäjän mukaan efektejä oli liikaa. Muutokset:
- Filmirae ja kromaattinen aberraatio ovat oletuksena pois (saa O-valikosta), ja ne ovat päälläkin puolet heikompia.
- DOF pehmentää vain hyvin kaukaista taustaa (yli 45 m tarkennuksesta, max 2,5 px), ja lähisumennus on lähes pois.
- Bloom 0.3 → 0.16 (kynnys 1.0), SSAO 0.9 → 0.6, vinjetti 0.4 → 0.22, värimäärittely ja kylläisyys noin puolet aiemmasta.
- Volumetrisen valon tiheys noin puolet aiemmasta.
- Sumu ja usva noin 30–50 % kevyempiä, myös metsässä. Aarnimetsän hämärtyminen 0,32 → 0,22.
- Asetusten tallennusavain on nyt `saraja-gfx2`, jotta uudet oletukset tulevat voimaan myös vanhoille tallennuksille.

## 2026-12-12 — Sessio 1, jatko: Blender-puut v2, pikselitekstuurit, väljempi metsä (v0.5.0)
**Vanha versio näkyi käyttäjällä:** `raw.githack.com/.../main/...` tarjosi yhä v0.1:tä (välimuistin ikä noin 2 h).
- README:n linkki on nyt commitiin sidottu `rawcdn.githack.com/<sha>/...`, ja sen päivittää `tools/update-play-link.mjs`.
- Päävalikossa näkyy versionumero.

**Puut Blenderissä v2** (`tools/blender/make_trees.py`):
- Kuusi: oksat roikkuvat keskeltä ja kärki kääntyy ylös (kuusen tyypillinen muoto). Lisäksi alempi täydennyskortti antaa paksuutta,
  oksarangat näkyvät alhaalta ja tyvi levenee.
- Mänty ja honka: kultaisen kulman mukaan jakautuvat kiemurtelevat latvaoksat sivuhaaroineen, neulastupsuja oksia pitkin 0,75 m välein
  (3 ristikkäistä korttia per tupsu) ja runko, jossa on kevyt mutka.
- **LOD-mallit** (`*_lod.glb`, 4–6 kertaa kevyemmät): yli 1 lohkon päässä olevat puut vaihdetaan automaattisesti.
- Kolmiot: kuusi 2422 / LOD 468, aarnikuusi 3778 / 660, mänty 1094 / 456, honka 1532 / 586.

**Pikselitekstuurit** (rajattu paletti, piirretyt muodot eikä kohinaa, 128 px):
- `spruceBranchTexture`: keskiranka, vuorottelevat sivuversot ja pikkuversot, neulaset vinoina vetoina, varjo- ja valopuoli,
  vaalea uusi kasvu kärjissä.
- `pineTuftTexture`: säteittäiset versot, pitkät sinivihreät neulasparit, takaosa tummempi.
- `spruceBarkTexture`: harmaanruskeat suomut porrastetuissa riveissä.
- `pineBarkTexture` (64x512, koko rungon korkeus): tyvellä paksu laattakaarna uurteineen, ylhäällä oranssi hilseilevä kaarna.

**Väljempi metsä:**
- Jättipuut (honka, aarnikuusi) ovat omassa 8 m ruudukossaan (jitter 20–80 %), joten rungot eivät mene päällekkäin.
- Tavalliset puut kasvavat vain shakkilautaruutuihin eivätkä yli 4,5 m:n päähän jättipuusta.

**Testattu:** headless Chromium: aarnimetsä, havumetsä ja lähikuva. Konsolissa ei virheitä.

## 2026-12-12 — Sessio 1, jatko: musta ruutu oikealla näytönohjaimella (v0.5.1)
**Oire:** käyttäjällä näkyi vain mustaa. Täällä headless-testissä (SwiftShader) kaikki toimi, koska ohjelmistorenderöinti
käsittelee alla olevat tapaukset eri tavalla kuin oikea GPU.

**Todennäköiset syyt (kaikki tulivat mukaan v0.4:n jälkikäsittelyssä):**
1. `texture2D` silmukoissa, joissa on `break` (volumetriikka, SSAO, SSR, DOF). Windowsin Chrome kääntää GLSL:n
   DirectX-muotoon (ANGLE). Implisiittiset gradientit dynaamisessa silmukassa voivat kaataa shaderin käännöksen, ja silloin vaihe piirtää mustaa.
2. Väärinpäin oleva `smoothstep(edge0 > edge1)` DOF:ssa: GLSL:n mukaan tulos on määrittelemätön (voi olla NaN).
3. SSAO:ssa `normalize(cross(...))` nollavektorille antaa NaN:n.
Bloom levittää yhdenkin NaN-pikselin koko kuvaan, joten koko ruutu muuttuu mustaksi.

**Korjaukset:**
- Kaikki jälkikäsittelyn tekstuurihaut ovat nyt `textureLod(..., 0.0)` (18 kpl). Väärät smoothstepit on korjattu (myös taivaan revontulissa),
  ja SSAO:n nollanormaali on suojattu.
- Jokaisen vaiheen tulos rajataan (clamp), joten mikään yksittäinen virhe ei pääse bloomiin.
- **Virheet näkyvät ruudulla** (punainen laatikko vasemmassa yläkulmassa: shader-virheet, JS-virheet).
- Jos korkean laadun renderöinti heittää poikkeuksen, peli **vaihtaa automaattisesti kevyeen tilaan**.
- Päävalikossa on **Grafiikka: korkea/kevyt** -valinta, joka tallentuu (`saraja-quality`).
- **Opetus:** SwiftShader-testi ei riitä GPU-shadereille. Vältä implisiittisiä gradientteja silmukoissa ja määrittelemättömiä GLSL-funktioita.

## 2026-12-12 — Sessio 1, jatko: tuuheammat männyt, Blender-koivu, tiheämpi aarnimetsä (v0.6.0)
- **Männyt ja hongat (Blender):** tupsuja 0,42 m välein, 4 korttia per tupsu, kolme sivuhaaraa per oksa (kussakin 3 tupsua) ja tiheä latva.
  Tupsutekstuurissa 16 versoa (aiemmin 9) ja pidemmät neulaset. Kolmioita: mänty 2376 / LOD 724, honka 3554 / LOD 1018.
- **Koivu (Blender, uusi):** 11 latvaoksaa, rauduskoivun riippuvat lehtiverhot (kortit roikkuvat oksista) ja ohuet varvut.
  Uusi `birchLeafCardTexture`, jossa 18 riippuvaa varpua ja vuorottelevat kolmiolehdet. 1016 / LOD 382 kolmiota.
- **Kuusen kaarna:** uusi `spruceBarkTexture`, jossa jitteröity solukuvio (pienet epäsäännölliset hilseet), osa rajoista rakoja
  ja yläreunassa valo. Tiilirivit poistettu.
- **Aarnimetsä:** jättipuuruutu 6,5 m (aiemmin 8 m), todennäköisyys 0,82 ja vähimmäisväli noin 3,3 m. Hämärä palautettu (valotus −34 %,
  taivasvalo −50 %), mutta **sumu ja volumetrinen sironta selvästi pienemmiksi**, jotta kuva ei ole sumea.
- **Sumun värit Valheimin tapaan:** auringon suunnassa lämmin kultainen hehku (leviää metsässä laajemmalle, `sunSpread`),
  varjon puolella sinivihreä.
- **DOF oletuksena pois** (sumensi kuvaa). Asetusavain on nyt `saraja-gfx3`.
- **Suorituskyky:** aarnimetsässä näkösäteellä noin 1,6 M kolmiota puissa (lähellä 0,9 M täysmalleina, kaukana 0,74 M LOD-malleina) ja
  0,25 M maastossa. Kohtuullinen nykyiselle GPU:lle. Headless SwiftShader on hidas (ruutu yli 30 s), joten testeissä pitkä aikakatkaisu.

## 2026-12-12 — Sessio 1, jatko: puhtaampi kuva ja koivun lehvästö (v0.6.1)
- **Halot runkojen ympärillä:** volumetrinen valo ja SSAO lasketaan puolella resoluutiolla, ja tavallinen gaussinen sumennus
  vuoti tummien runkojen reunojen yli. Nyt **bilateraalinen (syvyyttä kunnioittava) sumennus**: näytteiden paino putoaa, kun
  lineaarinen syvyys eroaa.
- **Bloom:** 0.07, säde 0.35, kynnys 1.8 (aiemmin 0.16 / 0.5 / 1.0), joten vain todella kirkkaat kohdat (aurinko, tuli) hehkuvat.
- **Usva:** perussumu 0,0019, maanpinnan usva 0,02, auringon puoleinen metsähehku heikompi ja volumetrinen tiheys noin 2/3 aiemmasta.
- **Kameran häivytys** lehvästölle 1,0–2,8 m (aiemmin 1,6–4,2), joten pistekuviota näkyy vähemmän.
- **Koivu (Blender):** isot riippuvat lehtiverhot vaihdettiin pieniin lehtiryppäisiin (3 ristikkäistä, eri suuntiin kallistettua
  korttia, 0,75–1,1 m) 0,42 m välein oksia pitkin. Tuloksena ilmava ja kolmiulotteinen latvus. 1912 / LOD 546 kolmiota.

## 2026-12-12 — Sessio 1, jatko: tuuli, humina, yön korjaukset (v0.7.0)
**Tuulijärjestelmä** (`Game.updateWind`, `windState` materials.js:ssä):
- Perustuuli on heikko (0,06; yöllä ja hämärässä +0,1). Puuskien kulku on lepo → nousu 3–5 s → huippu 4–11 s → lasku noin 5 s.
  Väli on päivällä 22–62 s ja yöllä tai hämärässä 10–30 s, ja yöllä puuskat ovat voimakkaampia. Suunta vaeltaa hitaasti ja kääntyy
  jokaisessa puuskassa.
- Puut: maailman suuntainen taipuma muunnetaan instanssin paikalliseen koordinaatistoon (`transpose(mat3(instanceMatrix))`),
  koska puut on kierretty satunnaisesti. Taipuma kasvaa korkeuden neliönä (27 m hongan latva noin 2,7 m), ja puu "pumppaa" kevyesti
  puuskan aikana. Rungot ja latvukset käyttävät samaa kaavaa.
- Ruoho ja saniaiset kaatuvat tuulen suuntaan aaltoillen, ja huojunta nopeutuu.
- **Roskat:** oma hiukkasjärjestelmä (isompi koko 0,17), jossa lehtiä, neulasia ja kaarnaa. Ne syntyvät tuulen yläpuolelta kameran ympäriltä
  ja lentävät tuulen mukana, kun puuskan voimakkuus on yli 0,25. Täydessä puuskassa ilmassa on noin 320 kerrallaan.
- **Humina:** `assets/audio/humina.mp3` on käyttäjän toimittama ääni ("traian1984 – ambience wind blowing through trees"), muunnettu
  monoksi 96 kbps:llä, normalisoitu ja tehty saumattomaksi 87 s silmukaksi (3 s ristihäivytys ffmpegillä). Voimakkuus on
  0,03 + metsä·0,10 + aarni·0,12 + puuska·0,10, kerrottuna päävoimakkuudella 0,5. Aarnimetsässä se kuuluu selvästi mutta hiljaa.
  Synteettinen tuulikohina voimistuu puuskassa.

**Yön korjaukset:**
- **Raidat:** puolikkaan resoluution volumetriikka ja AO venytettiin bilineaarisesti, ja taivaan valo vuoti runkojen reunoille
  sinertävinä viiruina. Nyt koostamisessa on **bilateraalinen ylösskaalaus** (4 näytettä, painotus syvyyseron mukaan).
- **Pikselimössö:** kameran lähellä oleva ditheröintihäivytys poistettiin puilta ja ruoholta (pistekuvio ilman TAA:ta).
- **Kuunvalon säteet** ovat 10 % auringon tasosta.

## 2026-12-12 — Sessio 1, jatko: hillitymmät tuulihiukkaset (v0.7.1)
- Hiukkaset ovat **vain metsässä**, ja niiden määrä kasvaa metsän tiheyden (`sky.forest`) mukaan. Avoimessa maastossa ei ole mitään.
- Kaksi tasoa:
  - **pieni pöly/siitepöly** (vaalea, pieni, `particles`): kun tuulen voimakkuus on yli 0,12, nopeus noin 28/s × (voimakkuus − 0,12) × metsä
  - **kunnon roskat** (lehdet, neulaset, kaarna, `debris`): vain kun voimakkuus on yli 0,45, nopeus 14/s × (voimakkuus − 0,45) × metsä
- Mitattu 6 s simuloinnilla:
  - niitty, kova puuska: 0 / 0
  - metsä, kevyt tuuli: 22 pölyä / 0 roskaa
  - metsä, kova puuska: 105 pölyä / 34 roskaa (aiemmin noin 320 roskaa)

## 2026-12-12 — Sessio 1, jatko: rauhallisempi tuuli, yön täplät (v0.7.2)
- **Perushuojunta:** puiden heilunta tyynellä on 0,3 entisestä (1,0). Puuskassa se kasvaa (0,3 + 1,4 × voimakkuus).
  Lehtien värinä on 0,45 + voimakkuus, ruohon perusheilunta 0,35 entisestä, ja perustuuli 0,03 (+0,05 yöllä), aiemmin 0,06 (+0,1).
  Myrskyn tuntu syntyy nyt vain puuskissa.
- **Yön valkoiset täplät:** `PointsMaterial` ei reagoi valoon, joten vaaleat pölyhiukkaset hehkuivat yöllä valkoisina.
  Nyt pöly- ja roskahiukkasten väri kerrotaan ympäristön valolla (yöllä noin 7 %, aarnimetsässä vielä tummempi).
- **Tähdet:** pieniä teräviä pisteitä satunnaisessa kohdassa solua (320 solua/rad). Aiemmin ne olivat isoja koko solun kokoisia ruutuja.

## 2026-12-12 — Sessio 1, jatko: kehittäjätyökalut, säätilat, marjavarvut, aarnimetsän elämä (v0.8.0)
**Kehittäjätyökalut** (`src/devtools.js`, F2 tai §):
- info: FPS, kolmiot (pääkohtauksen renderöinnistä), lohkot, sijainti, biomi, sää, tuuli ja metsätiheys
- aika: liukusäädin, aamu, päivä, ilta ja yö, nopeus ⏸ / 1× / 10× / 60× (`sky.update(dt * timeScale)`)
- pelaaja: kuolemattomuus (ei vahinkoa, täysi kestävyys), lentotila (välilyönti/Ctrl), nopeus 3×, parannus, +20 kaikkea
- sää: esiasetukset + auto, tuulen käsisäätö / auto, "puuska nyt", sumukerroin 0–3×
- maailma: teleporttaus kuhunkin biomiin, aloituspaikkaan ja lähimmälle seidalle, kaikkien seitojen herätys, hiiden kutsu ja hiisien poisto
- Paneelin ollessa auki osoitinlukitus vapautetaan eikä peli mene tauolle.

**Säätilat** (`src/weather.js`): selkeä, pilvinen, usva, tuulinen, sade ja myrsky.
- Autotila vaihtaa sään 2,5–7 min välein painotetusti (usva todennäköisempi aamuisin ja öisin). Siirtymät liukuvat (auto 25 s, käsin 2,5 s).
- Vaikutukset: sumu × ja usva +, pilvisyys (taivaan pilvipeite, harmaampi taivas ja sumu, aurinko −60 %, valonsäteet himmenevät),
  perustuuli ja puuskakerroin.
- Sade on viivapisaroita, jotka kääritään maailmankoordinaateissa kameran ympärille, tuuli kallistaa niitä ja niiden väri seuraa valoa.
  Sateen ääni on suodatettua kohinaa.

**Marjavarvut (Blender):**
- Mustikka: 16 ristikkäistä varpukorttia (`blueberryTexture`, varret ja soikeat lehdet) ja 18 sinistä marjapalloa.
- Lakka: neljä kasvia, kukin kolmella lähes vaakatasoisella liuskalehdellä (`cloudberryLeafTexture`), sekä nystyräiset oranssit marjat
  (9 pientä palloa) varren päässä.
- Pelissä varvut on skaalattu isommiksi (mustikka noin 1,5×, lakka noin 2×), jotta ne erottuvat ruohosta.

**Aarnimetsän elämä (Blender + uudet pikselitekstuurit):**
- **Naava** roikkuu aarnikuusten oksilta ja kuolleista alaoksista (uusi kolmas materiaaliryhmä, heiluu tuulessa).
- **Kelo**: hopeanharmaa pystyyn kuollut mänty, kierteinen runko, kuivat kiemuraiset oksat ja katkennut latva (`keloBarkTexture`). Siitä saa 4 puuta.
- **Konkelo**: kelo, joka nojaa 30–50° kulmassa.
- **Kanto**: juurenniskat ja vuosirenkainen katkaisupinta (`stumpTopTexture`).
- **Juurakko**: kaatuneen puun pystyyn noussut maa-juurilevy ja maassa makaava runko.
- **Muurahaiskeko** (`anthillTexture`), **kärpässienet** (`mushroomCapTexture`) ja **sammalmättäät** (`mossTexture`).
- **Taimet**: harvakseltaan nuoria kuusia (kuusimalli 0,22–0,47×).
- Osa näistä on myös havumetsässä harvemmin. Mallien lataaja tukee nyt 1–3 materiaaliryhmää (trunk / foliage / extra).

## 2026-12-12 — Sessio 1, jatko: terävämpi kuva, miedommat säteet (v0.8.1)
- Volumetristen auringonsäteiden tiheys on noin 65 % aiemmasta.
- **Puuroutuminen**, kolme syytä:
  1. SSAO puolikkaalla resoluutiolla teki tiheän ruohon ja saniaisten alle tummaa sotkua. Nyt säde 0,45 (0,7) ja voimakkuus 0,35 (0,6).
  2. SMAA ja puolikkaan resoluution efektit pehmensivät kuvaa. Viimeiseksi vaiheeksi lisättiin **kontrastiadaptiivinen terävöitys**
     (CAS-tyylinen, vähemmän terävöitystä jo valmiiksi kontrastisissa kohdissa).
  3. Maaston tekstuurit sumenivat viistossa kulmassa. **Anisotrooppinen suodatus** on nyt 16 (oli 4), ja three rajaa sen laitteen maksimiin.

## 2026-12-12 — Sessio 1, jatko: sumeuden juurisyy (v0.8.2)
- **Terävöitys poistettu.** Käyttäjä huomautti aivan oikein, että se peitti vian eikä korjannut sitä.
- **Juurisyy:** renderöinnin pikselisuhde oli rajattu `min(devicePixelRatio, 1.5)`:een, ja kankaalla oli `image-rendering: pixelated`.
  Näytöillä, joiden skaalaus on yli 150 % (tai selaimen zoomaus käytössä), kuva piirrettiin pienempänä ja venytettiin epätasaisesti
  lähimmän naapurin menetelmällä, mikä näytti puurolta. Headless-testeissä dpr = 1, joten vika ei näkynyt.
- **Korjaus:** pikselisuhde on nyt `min(devicePixelRatio, 2)`, ja `pixelated` on käytössä vain P-pikselitilassa. Tarkistettu dpr 1 / 1,25 / 2:
  kankaan koko on CSS-koko × dpr.
- Kehittäjätyökalujen infossa näkyy renderöintiresoluutio, näytön resoluutio ja dpr.
- **Opetus:** korjaa juurisyy, älä lisää kompensoivaa efektiä. Testaa myös korkealla dpr:llä.

## 2026-12-12 — Sessio 1, jatko: pelaajahahmo Blenderissä (v0.9.0)
- **Malli** `tools/blender/make_player.py` → `assets/models/pelaaja.glb` / `.blend` (noin 940 monikulmiota): raavas rautakautinen mies, noin 1,85 m.
  - leveät hartiat (puolileveys 0,26 m), rintakehä, paksu niska, pullistuvat hauis ja kyynärvarret, nahkaiset rannesuojat ja isot kädet
  - paksut reidet ja pohkeet, säärikääreet ja nahkakengät
  - pellavapaita, jossa nauhakoristeet helmassa, kauluksessa ja hihansuissa
  - leveä vyö, jossa solki, laukku ja puukko
  - turkisviitta harteilla ja selässä, pitkät vaaleat hiukset hartioille, tuuhea parta rintaan ja viikset
  - partakirves oikeassa kädessä
- **Rakenne:** osat ovat elliptisistä poikkileikkauksista loftattuja (10–14 sivua, pieni kantikkuus). Jokaisen raajan osan origo on
  nivelessä, ja osat on liitetty hierarkiaksi: torso → head, arm*_upper → arm*_lower → axe, leg*_upper → leg*_lower.
  Materiaalien nimet viedään GLB:hen (`export_materials='EXPORT'`) ja vaihdetaan pelissä pikselitekstuureiksi.
- **Pikselitekstuurit** (`PLAYER_TEX` textures.js:ssä):
  - kasvot 32×16 (silmät, kulmat, posket)
  - pellava 32×32 (kudos, punainen ja sininen nauhakuvio helmassa ja kauluksessa)
  - hiha 16×32 (hihansuun nauha)
  - housut, säärikääreet (vinoraidat), nahka, turkis, hiukset, rauta ja puu, kukin 8–16 px
- **Animaatio:**
  - polvet koukistuvat kävelyssä, kun jalka on takana, ja ilmassa
  - kyynärpäät ovat hieman koukussa, ja oikea kyynärpää koukistuu kirveen noston aikana
  - pää pysyy suorassa juostessa
  - uinnissa polvet ja kyynärpäät mukana
- **Testaus:** Blenderin oma renderöijä ei toimi kontissa ilman GPU:ta, joten mallia esikatseltiin three.js-katselimella (edestä, takaa ja poseerattuna)
  ja pelissä. Konsolissa ei virheitä.

## 2026-12-12 — Sessio 1, jatko: fotoskannattu pelaajahahmo Valheim / low-poly-tyyliin (v0.10.0)
**Lähde:** käyttäjän lataama Renderpeople "rp_nathan_animated_003_walking" (FBX, 21 506 kolmiota, 88 luuta, kävelyanimaatio
69 ruutua @ 30 fps, 8K-tekstuurit). **Alkuperäiset tiedostot eivät ole repossa.** Renderpeoplen ehdot tyypillisesti kieltävät
mallitiedostojen jakamisen. Repossa on vain pelikäyttöön muokattu johdannainen `assets/models/pelaaja_rp.glb`. Käyttäjää on pyydetty
tarkistamaan, saako sen julkaista julkisessa repossa ja verkkopelissä.

**Pikseliskin** (`tools/rp_pixelskin.py`, numpy + PIL):
1. Uudelleenväritys aikakauteen sopivaksi maskien (mask01 = paita, mask02 = farkut) ja väriluokittelun avulla:
   - paita → pellava, farkut → villahousut
   - tennarit → tasainen nahka (raidat katoavat)
   - iho tasoitetaan (valokuvan läiskät pois)
   - partasänki ja kulmat → selkeä ruskea
   Maskeja kasvatetaan värin perusteella, ja UV-saarten ulkopuoli täytetään saumattomuuden vuoksi.
2. Valheim-tyyli: vaatteet karkeassa ruudukossa (kolmen pikselin lohkot, kevyt kudosvaihtelu), iho sileämpi, 128×128 ja 24 väriä.

**Malli** (`tools/blender/make_rp_player.py`):
- Decimate-karsinta 21 506 → 1 800 kolmioon. Karsintasuhde haetaan puolitushaulla.
- Vertex-ryhmällä pää karsitaan kevyemmin (paino 0,3, vartalo 1,0), jotta kasvot pysyvät ehjinä.
- Materiaali on pikseliskin (Closest), ja luuranko ja animaatio viedään GLB:hen.

**Pelissä** (`player.js`, `models.js`):
- Pinnoissa tasainen varjostus (`flatShading`): veistetty low-poly-ilme.
- Kävelyanimaatiosta poistetaan eteenpäin siirtymä: root/hip x/z-liikkeestä vähennetään lineaarinen kulku, ja pystykeinunta säilyy.
- Animaation vaihe seuraa liikenopeutta (askelpituus noin 3,2 m/sykli).
- Paikallaan liu'utaan lepoasentoon. Se on kävelyn kohta, jossa jalat ovat lähimpänä toisiaan, ja se haetaan latauksessa.
- Kirveen isku lisätään luurankoanimaation päälle kiertämällä oikean olkavarren ja kyynärvarren luita hahmon sivuttaisakselin ympäri
  (riippumatta riggauksen luiden omista akseleista).
- Kirves on liitetty käden luuhun.
- Blender-viikinkimalli (v0.9.0) jää varamalliksi.

## v0.10.1 — Hahmon animaatiokorjaukset ja raatajan olemus

**Animaatiobugit** (käyttäjän video):
1. Kävelyleikkeen ensimmäinen ruutu oli T-asento, joka välähti joka syklillä. Leike aloitetaan nyt ruudusta 2 (`subclip`).
   Tarkistettu: käsien suurin väli syklin aikana on 0,72 m (T-asennossa noin 1,9 m).
2. Juuriluun kulku eteenpäin on riggauksessa luun omalla Y-akselilla, ei x/z:lla. Hahmo siirtyi siksi 1,4–2,9 m irti omasta
   paikastaan ja näytti kumartuvan käsiään kurottaen. Juuriluun sijainti lukitaan nyt kaikilta akseleilta. Lantiosta poistetaan
   vain vaakasiirtymä, joten pystykeinunta säilyy. Muiden luiden sijaintiraidat poistetaan, koska käsivarsien luita siirrettiin.
3. three.js:n AnimationMixer kirjoittaa luun arvon vain, kun arvo muuttuu. Paikallaan seistessä ryhtikorjaukset kertautuivat
   joka ruudulla, ja kädet kiersivät pään yli. Korjattujen luiden animaatioasento palautetaan nyt ennen jokaista ruutua.

**Olemus:**
- Blenderissä (`make_rp_player.py`, ennen karsintaa): rintakehä +20 % leveyttä ja +10 % syvyyttä, kaula paksumpi, olkapäät ja
  käsivarret 6,5 cm ulommas (myös luut), olkavarret paksummat.
- Pelissä: selkä kumaraan (kaksi selkänikamaa), kaula ja pää kompensoivat katseen eteen, kädet hieman irti kyljistä.
  Hahmon skaala 1,06 (hieman pidempi).
- Pikseliskin: paita → paljas iho (mitattu ihonsävy ja lämmin perussävy, varjostus säilyy), farkut → tumma nahkahousu
  (karkea kangasruudukko), tennarit → nahka.

## v0.10.2 — Tuimemmat kasvot, lepoanimaatio ja rauhallisempi kävely

**Kasvot** (Valheim-tyyli):
- Uusi `tools/blender/rp_posmap.py` tekee sijaintikartan: jokaiselle tekstuurin pikselille sen 3D-paikka mallissa.
  Kasvojen UV-saari on vino ja pirstaleinen, joten parta, kulmat ja silmäkuopat maalataan 3D-alueiden mukaan.
- Pikseliskin: tumma, tuuhea parta ja viikset peittävät valokuvan hymyn, paksut kulmat ja varjostetut silmäkuopat.
  Kasvojen iho on samaa sävyä kuin vartalo (valokuvan rusketus teki päästä tummemman). Parta pikselöidään vaatteiden tapaan isoin pikselein.
- Malli: kulmakaari 8 mm esiin, leuka noin 8 % leveämpi ja partaan volyymia (1 cm ulos, leuan alla roikkuu).

**Vartalo:** reidet +16 % ja pohkeet +15 % paksummat jalan luulinjan ympäri (sisäreisissä vähemmän).

**Animaatio:**
- Kävely oli liian vikkelä: klipissä on neljä askelta noin 2,9 m:n matkalla, ja 4,6 m/s vauhdissa ukko otti 5,75 askelta
  sekunnissa. Nyt perusvauhti on 4,2 m/s ja yksi klipin kierros vastaa 5,8 m:ä, eli noin 2,9 askelta/s. Askelta pidennetään
  liioittelemalla jalkojen luiden poikkeamaa syklin keskiasennosta (kävellen ×1,3, juostessa ×1,55), joten liukuminen on vähäistä.
  Juostessa tahti ei enää nouse loputtomiin.
- Kädet: levitys pois paikallaan (0,02 rad), kävellessä vain hieman irti kyljistä.
- Lepoasento: jalat suoristuvat riggauksen perusasentoon (lantion levyinen haara-asento) eivätkä jää kävelyn välivaiheeseen.
- Lepoanimaatio: hengitys noin 4 s välein (rintakehä ja hartiat), kevyt käsien heilunta ja painonsiirto.
  20 s paikallaan olon jälkeen pää kääntyy satunnaiseen suuntaan 2,5–6,5 s välein (kaula 40 %, pää 60 %), ja välillä katse laskee maahan.

## v0.11.0 — Mobiiliohjaus

- `src/touch.js`: laite tunnistetaan automaattisesti (karkea osoitin eli sormi, tai kosketus ilman hiirtä).
  Pakotus onnistuu osoitteella `?mobiili=1` / `?mobiili=0`.
- Vasen puoli: virtuaalitatti ilmestyy peukalon kohdalle. Liike on analoginen: pieni veto kävelee hitaasti.
- Oikea puoli: raahaus kääntää kameraa, ja kahden sormen nipistys zoomaa.
- Painikkeet: LYÖ (pito lyö toistuvasti), HYPPY, E, NUOTIO, SYÖ, LAULU, JUOKSU (kytkin) ja tauko (II).
  Tauolta jatketaan napauttamalla.
- Mobiilissa grafiikka on oletuksena kevyt (vaihdettavissa valikosta), pikselitiheys enintään 1,5×.
  Pelin alkaessa pyydetään koko näyttö ja vaakasuunta (iPhonen Safari ei tue tätä).
- HUD tiivistyy: palkit ja ilmoitukset ylös, pienempi pikapalkki. Pystyasennossa näytetään kehotus kääntää puhelin.
- Testattu Playwrightin Pixel 7 -emuloinnilla: liike, kameran kääntö, isku, tauko ja jatko. Tietokoneversio on ennallaan.

## v0.12.0 — Uusi pikselitekstuuri, siistimpi malli, raskas kävely ja oma juoksu

**Miksi kulmat näyttivät oudoilta:** vartalossa oli yhä valokuvatun t-paidan muoto: rypyt, helma ja hihansuut näkyivät
paljaalla iholla terävinä reunoina. Lisäksi tasainen (flat) varjostus korosti jokaista karsinnan vinoa kolmiota.
- `make_rp_player.py`: paidan alue (pikseliskinin maski UV:n kautta) silotetaan (Smooth, 30 kierrosta), ja housujen
  laskokset silotetaan kevyesti. Karsinta on symmetrinen (X-akseli), ja kolmioita on 2 400 (oli 1 800). Päätä karsitaan
  vähemmän (paino 0,18), ja varjostus on sileä.

**Pikseliskin v2** (`tools/rp_pixelskin.py`, 256 × 256):
- Valokuvasta otetaan vain alueet ja voimakkaasti sumennettu muotovarjostus. Kaikki värit ja yksityiskohdat maalataan
  3D-sijainnin (sijaintikartta) perusteella rajatuilla paleteilla, ja varjostus on porrastettu sävyportaiksi.
- Kasvot: selkeät silmät (valkuainen, harmaansininen iiris, pupilli), paksut kulmat tummalla alareunalla, syvät silmäkuopat,
  ruskea parta ja viikset säikeineen ja ääriviivoineen, suun viiva. Hiukset ovat ruskeat, säikeet taaksepäin.
- Housut: villa harvalla kudoksella, sivusaumat ja pistot, polvipaikat ommelreunoin, nahkavyö ja pronssisolki, säärisiteet
  (villanauhakierre ja ristiin kulkevat nahkanauhat). Kengissä pohja ja nauhat.
- Housujen sävyt ovat vaaleammat, koska pelin valaistus tummentaa niitä.
- Työjärjestys: `rp_posmap.py` → `rp_pixelskin.py` (tekee myös maskit.npz) → `make_rp_player.py`.

**Animaatio:**
- Kävely on raskaampi:
  - perusvauhti 3,6 m/s, ja klipin kierros vastaa 5,0 m:ä
  - lantion keinunta lähes kaksinkertainen, joten paino laskeutuu joka askeleella
  - ylävartalo keinuu tukijalan päälle lantion sivuliikkeen tahdissa
  - käsien heilahdus on laajempi ja kyynärpäät hieman koukussa
- Juoksu on oma asentonsa, ja kävelystä siirrytään siihen pehmeästi:
  - selkä etukenossa ja katse eteenpäin, lantio matalampi ja loikkaava
  - reiden heilahdus ×1,85 ja säären ×2,2: polvi nousee ja kantapää potkaisee taakse
  - polvet ovat koukussa
  - kyynärpäät ovat noin 75° koukussa ja kädet heiluvat sivuilla
  - askel on pitkä: kierros vastaa 10,6 m:ä, eli 8,2 m/s vauhdissa noin 3,1 askelta/s

## v0.13.0 — 3D-parta, ihon yksityiskohdat, sujuva pysähdys ja oikea juoksu

**Malli** (`make_rp_player.py`):
- Kolmiulotteinen parta: partavyöhykkeen pinnat kopioidaan karsinnan jälkeen, kopio työnnetään ulos (6–14 mm,
  paksuus kasvaa kohti leukaa, ohenee yläreunaa kohti) ja leuan alta venytetään kahdeksi riippuvaksi tupsuksi
  (3,4 cm). Avoimet reunat suljetaan nauhalla kasvoihin, paitsi suun aukossa. Kopio perii luupainot, joten parta
  liikkuu pään mukana. Kolmioita on yhteensä noin 3 300.
- Rannekellon patti: oikean ranteen kohdalla (|x| 0,54–0,72 T-asennossa) säde rajataan 3,6 cm:iin. Kellon kohdalla
  säde oli 6,4 cm, kun ranne on muuten noin 3,3 cm.

**Pikseliskin:** nännipihat ja nännit, napa, harva rintakarvoitus, vatsakarvat navan alla, kyynärvarsien karvat ja
hento ihon sävyvaihtelu. Partaa on vaalennettu, ja sen ääriviiva on pehmeämpi, koska muoto tulee nyt geometriasta.

**Animaatio:**
- **Nykimisen syyt:**
  1. Kävelyklipin alku ja loppu eivät täsmänneet, joten jalka hyppäsi joka toisella askeleella. Silmukan saumassa
     jalka liikkui 0,14 m ruudussa, kun normaali on 0,05 m. `makeLoop` poistaa alun ja lopun eron lineaarisesti kaikista
     raidoista, ja nyt sauma on 0,049 m.
  2. Pysähtyessä klippiä kelattiin lyhintä reittiä lepokohtaan, joskus taaksepäin. Nyt klippi vain hidastuu, ja koko
     asento (kaikki luut ja lantio) liukuu pehmeällä käyrällä valmiiksi laskettuun lepoasentoon.
  Mitattuna pysähdyksessä jalan suurin liike on 0,065 m ruudussa, eikä piikkejä ole.
- **Juoksu on kokonaan oma proseduraalinen syklinsä**, ei nopeutettu kävely:
  - jalat: avainkohdat reidelle, polvelle ja jalkaterälle (kantaisku, tukivaihe, ponnistus, lentovaihe, polvi korkealla)
    jaksollisella Catmull-Rom-käyrällä
  - lentovaihe: lantio nousee ja molemmat jalat irtoavat maasta (alempi jalka 13–24 cm, seistessä 8–9 cm)
  - kädet: vastakkain jalkojen kanssa, sivuilla (0,3 rad), kyynärpäät 75–100° koukussa ja koukistuvat lisää eteen
    tullessa (vauhdin otto). Hartiat kiertyvät lantiota vastaan.
  - vauhti 8,2 → 6,2 m/s, noin 2,9 askelta/s
- Katselu alkaa 10 s paikallaan olon jälkeen.

## v0.14.0 — Käsivarsien profiili, tarkempi pikselitaide (tukka ja parta), juoksun kädet

**Olkavarret:** alkuperäisen mallin löysä hiha (säde noin 5 cm) vaihtui äkisti paljaaseen käsivarteen (noin 3,5 cm),
ja paidan silotus kutisti hihaosan. Mitattu profiili ennen korjausta: 0,33–0,36 m kohdalla 4,5 cm, sitten 6,4 cm.
`make_rp_player.py` normalisoi nyt jokaisen 1 cm:n viipaleen säteen tasaisesti kapenevaan profiiliin (hartia 6,4 →
kyynärpää 4,3 → kyynärvarren lihas 4,6 → ranne 3,3 cm). Poikkileikkauksen muoto säilyy.

**Pikseliskin 512 × 512** (oli 256):
- Tukka, parta, viikset ja kulmat maalataan hiuskiehkuroina (`locks`). Jokainen kiehkura on oma nauhansa, jossa on
  varjoreunat, valokeskusta, pituussuunnassa aaltoileva valo ja 1,5 pikselin suortuvat. Kiehkurat kaartuvat, ja ne
  porrastetaan viisisävyiseen palettiin.
- Kasvusuunnat: tukka säteittäin päälaelta (taakse kammattu) tummalla hiusrajalla; parta alaspäin ja kasvojen ympäri;
  leuan alla kohti kurkkua (riippuvat tupsut); viikset suusta ulospäin; kulmat ulospäin.
- Ensimmäisessä versiossa suortuvat olivat pikseliä kapeampia ja muuttuivat shakkiruuduksi. Nyt ne ovat noin 1,5 pikseliä.
- Kasvot: pehmeämpi muotovarjostus, iiriksessä kaksi sävyä ja valopiste, yläluomen ripsiviiva, silmänaluset,
  sieraimet ja nenänvarren varjo.

**Juoksu:** kädet tuotiin kylkien lähelle (sivulle 0,1 rad, oli 0,3), ja eteen tullessa ne kulkevat kohti keskilinjaa.
Heilahdus on laajempi (0,85 rad) ja terävämpi: käsi viipyy ääripäissä ja kulkee nopeasti keskikohdan läpi. Tahti on
nopeampi: kaksi askelta 3,8 m:llä, eli noin 3,3 askelta/s.

## v0.15.0 — Sileät ja rotevat käsivarret, korvat, hillitympi parta, lihaksikkaampi vartalo

- **Käsivarsien kyhmyt:** v0.14:n viipalekohtainen kerroin hyppi vierekkäisten 1 cm:n viipaleiden välillä. Lisäksi
  hihansuun reunus säilyi suhteellisena muotona. Nyt viipaleiden keskipisteet ja säteet tasoitetaan ±3 cm:n matkalta
  ja interpoloidaan. Uusi säde on profiili kertaa 30 % poikkileikkauksen omasta vaihtelusta (rajattu ±12 %:iin), joten
  reunukset ja laskokset eivät jää kyhmyiksi.
- **Roteva profiili:** hartia 7,0, hauis 6,4–5,8, kyynärpää 4,6, kyynärvarsi 5,0, ranne 3,5 cm.
- **Vartalo:** rintakehä +27 % leveyttä ja +14 % syvyyttä, paksumpi niska, rintalihakset pullistuvat 1,6 cm (keskellä
  painauma), epäkäslihas nostaa niskan ja hartian välin 1,2 cm. Paidan silotusta kevennettiin (18 kierrosta), joten volyymi
  säilyy. Skaala 1,07.
- **Lihasten varjot tekstuurissa** (hennot): rintalihasten alareuna, vatsalihasten ruudut ja keskiviiva.
- **Korvat:** ne jäivät tukan ja parran alle. Korva-alue (pään sivut, z 1,665–1,76) on nyt ihoa, ja korvalehden
  sisäpuolella on varjo. Korvat on rajattu myös pois partageometriasta.
- **Kasvojen kulmikkuus:** päätä karsitaan paljon vähemmän (paino 0,07), ja kolmioita on yhteensä noin 4 200.
- **Parta hillitymmäksi:** paksuus 4–9 mm (oli 6–14), tupsut 2 cm (oli 3,4), ja poskiparta on matalampi.
  Huulet ja hymyn hampaat peitetään tummalla, ja suun ympärillä ei ole reunanauhaa (vaaleat juovat pois).
- **Etukyyry noin puolet pienempi:** selkä 0,09 + 0,07, kaula -0,1, pää -0,06.

## v0.16.0 — Käsivarsien kyhmyjen todellinen syy, hennot lihakset, selkä ja housujen tausta

**Kyhmyjen syy (mitattu ja kuvattu rautalankamallina):**
- Karsinnan jälkeen käsivarressa on vain muutama piste 1 cm:n viipaletta kohden.
- Profiilikorjaus arvioi viipaleen keskipisteen pisteiden mediaanista, ja harvassa verkossa arvio oli väärä. Pisteet
  työnnettiin väärästä keskipisteestä ulos, ja syntyi kyhmyjä.
- Lisäksi karsinta siirteli pisteitä profiilikorjauksen jälkeen.

**Korjaus:**
- Keskipisteenä on käsivarren luulinja (T-asennossa suora, y 0,017, z 1,523), ja säteen mediaani lasketaan ±2 cm:n ikkunasta.
- Profiili ajetaan kahdesti: ennen karsintaa (30 % omaa muotoa) ja karsinnan jälkeen lähes pyöreäksi (12 %, ±5 %).
- Käsivarsille jätetään karsinnassa enemmän pisteitä (paino 0,4).

**Lihakset:** sävy lasketaan jatkuvana kenttänä (gaussiset kummut ja uurteet) ja porrastetaan kolmeen tasoon
(0,94 / 0,97 / 1,025), joten pinnassa on pehmeät sävyportaat eikä piirrettyjä viivoja. Vatsalihasten uurteet ovat hennot
ja häipyvät reunoilta, ja ylimmissä kummuissa on valo.

**Selkä:** selkärangan uurre ja ylempien nikamien kummut, lapaluiden vino sisäreuna, lapaluun pinnan valo ja alakulman
varjo sekä pitkät selkälihakset.

**Housut:**
- epätasainen villa (vaaleammat ja tummemmat nypyt)
- istuimen ja polvien kulumat sekä nahkainen istuinpaikka ommelreunoin
- takasauma pistoineen
- polvitaipeiden ja haarojen rypyt
- geometriassa alkuperäiset kankaan laskokset (housujen silotus 0,45 → 0,15)

**Kasvot:** parran ja nenän välinen vaalea rako on peitetty.

## v0.17.0 — Selkeät silmät ja hyppyanimaatio

**Silmät:**
- Syy: valokuvamallin hymyilevät, siristävät silmät, karsinnan kaventama luomirako, silmäkuoppien tummennus ja
  8 mm eteen nostettu kulmakaari. Silmämunaa ei näkynyt lainkaan, vain tummat raot.
- Mallissa (`make_rp_player.py`) silmäkuopat täytetään loivaksi pinnaksi (y = -0,1055 + 12·dx², pehmeä reuna), ja
  kulmakaarta nostetaan enää 3 mm.
- Pikseliskinissä mantelin muotoinen silmä maalataan suoraan pintaan: valkuainen, punertavat silmäkulmat, sinertävä
  kaksisävyinen iiris, pupilli, valopiste ja tumma ripsireuna. Yläluomella on ohut poimu ja alla hento varjo.
  Silmäkuoppaa ei enää tummenneta.

**Hyppy:**
- Fysiikka: lähtönopeus 8,5 → 6,4 m/s, joten korkeus on noin 0,85 m ja ilma-aika noin 0,5 s (mitattu oikealla
  päivityskoodilla).
- Animaatio (`applyPose` ja asennot `JUMP_RISE`, `JUMP_FALL`, `LAND` tiedostossa `player.js`):
  - noustessa johtava jalka nousee polvi ylhäällä, toinen jalka on koukussa ja kädet nousevat eteen ylös
  - pystynopeus sekoittaa asennon laskeutumisasentoon: jalat ojentuvat kohti maata ja kädet levenevät tasapainoksi
  - johtava jalka vaihtuu joka hypyllä
  - alastulossa polvet joustavat, lantio laskee enintään 15 cm ja selkä taipuu eteen; joustoa on iskun voiman mukaan
    (35–100 %), ja se palautuu 0,45 sekunnissa
  - sama ilma-asento tulee, kun putoaa reunalta yli 0,15 s

## v0.17.1 — Korvat esiin

- Korvan muoto oli tallessa myös karsinnan jälkeen (79 pistettä). Leuan levennys ja poskiparran pulisonki kuitenkin
  nostivat sen ympäristöä, ja ihonvärisenä korva sulautui päähän.
- Malli: korvaa siirretään sivulle 9–27 mm, eniten takareunasta, joten korvalehti kääntyy irti päästä ja erottuu
  siluetissa. Pulisonkiparta on korvan edessä 75 % ohuempi.
- Tekstuuri: korvalehden reuna on vaalea, kuppi tumma ja korvan ja pään välissä on ääriviiva. Korva-alue on rajattu
  valokuvan perusteella (iho y < 0,024; sen takana alkaa tukka).

## v0.18.0 — Arviokierros 1 (docs/HAHMO_ARVIO.md)

Ensimmäinen kierros uudella toimintatavalla: käyttäjän ja Clauden havainnot listattiin syineen ja korjauksineen
tiedostoon `docs/HAHMO_ARVIO.md`. Korjattiin 13 kohtaa, yksi korjattiin osittain ja kolme jäi avoimiksi.
Keskeisimmät:
- **Korvalehdet omana geometrianaan:** korvan pinnat kopioidaan ja käännetään etureunan saranasta 18° irti päästä
  (kaksipuolinen). Pään muoto ei muutu.
- **Rannekello:** paikka tunnistettiin tekstuurin väreistä (vasen ranne, 0,71–0,76 m). Muoto, väri ja käsivarren
  profiili korjattiin.
- **Lihakset:** vain leveät, matalakontrastiset muodot, ei viivoja.
- **Kulmakarvat:** piirretty muoto (kaari, suippeneva ulkopää). **Hiusraja** on luonnollinen.
- **Asennot:** seisoma-asento on leveämpi, ja hyppy on tasajalkainen.

## v0.19.0 — Arviokierros 2

Kohdat 15–19 on kirjattu tiedostoon `docs/HAHMO_ARVIO.md`. Tekniset huomiot:
- Korvalehti on oma ruudukkonsa (5 × 8, neliö kuvattuna ympyräksi), ja sillä on etu- ja takapinta. Luupaino on päässä.
  UV:t osoittavat pikseliskinin vapaaseen 24 × 40 px:n lohkoon, jonka `rp_pixelskin.py` hakee käyttämättömältä
  alueelta (4 px marginaali) ja jonka paikka välitetään tiedostolla `<skin>.ear.json`.
- Ranteen sävy otetaan viereisen kyynärvarren mediaanista.
- Kävely: 3,2 m/s, klipin kierros 5,6 m, reisi ×1,55, sääri ×1,45, jalkaterä ×1,2.

## v0.20.0 — Arviokierros 3

Kohdat 20–23 ja Clauden omat kohdat 6, 11 ja 12 on kirjattu tiedostoon `docs/HAHMO_ARVIO.md`.

**Uusi työjärjestys** (vyölinjan takia):
1. `rp_posmap.py`
2. `rp_pixelskin.py`
3. `POSMAP_OUT=final.npy make_rp_player.py` (pysähtyy silotuksen jälkeen ja tallentaa sijaintikartan)
4. `rp_pixelskin.py … final.npy`
5. `make_rp_player.py`

**Bugi:** hartiakoodissa muuttujanimi `out` ylikirjoitti tiedostonimen, ja vienti kaatui. Muuttuja on nimetty
uudelleen (`odir`).

## v0.20.1 — Arviokierros 4

Kohdat 24–27 on kirjattu tiedostoon `docs/HAHMO_ARVIO.md`. Käsivarren profiilin x-arvot seuraavat nyt
käsivarsien siirtoa (`PX = DX - 0.065`), joten hartioiden leveyttä voi säätää yhdestä luvusta.

## v0.21.0 — Maailma: kasvien tärinä, saniaiset, kivet ja maapuut; hartiakierros 5

**Kasvien tärinä:**
- Syy: ruohon ja saniaisten heilunnan vaihe laskettiin `uTime * (1.9 + tuuli * 2.5)`. Kun puuska muuttaa tuulen
  voimakkuutta, taajuus kertoo koko kuluneen peliajan. Esimerkiksi 1 000 s pelin jälkeen vaihe hyppää satoja
  radiaaneja sekunnissa, ja kasvit vipattavat vimmatusti.
- Korjaus: vaihe kerrytetään suorittimella ruutu kerrallaan (`grassPhase += dt * taajuus`, kääritään 1 000 · 2π:hin)
  ja välitetään varjostimelle (`uPhase`).

**Saniaiset:**
- Malli: 9 eripituista lehteä (0,75–1,2 m). Lehti nousee kaarena, levittäytyy ulospäin ja taipuu kärjestä; pinta on
  vaakatasossa, joten lehdykät näkyvät sivuille. Aiemmin malli oli 7 lähes pystysuoraa levyä.
- Tekstuuri 64 × 128: keskiruoti, 22 vuorottaista lehdykkäparia, liuskat, kärkeä ja tyveä kohti suippeneva muoto,
  valo- ja varjoreuna.

**Kivet ja maapuut:**
- Juurakot (kaatuneet puut, joissa juurimätäs) on poistettu aarnimetsästä.
- Uudet tekstuurit: siirtolohkare (`boulderTexture`: graniitin pilkut, halkeamat valoreunoineen, jäkälä) ja lahopuu
  (64 × 128: kaarnalevyt, pystyhalkeamat, sammaltuppaat, lahonnut puu, jäkäläpilkut).
- `mossify`-varjostin: sammal kasvaa ylöspäin osoittaville pinnoille (maailman normaali) pikselöidyn kohinan mukaan,
  kolmella sävyllä.
- Maapuiden sijoittelu tehdään jälkikäteen, kun puut, kivet ja jättipuut tiedetään:
  - runko kallistetaan päiden korkeuseron mukaan
  - hylätään, jos maasto rungon alla vaihtelee yli 1,1 m (jyrkänne), alla on kumpare tai kuoppa (yli 0,45 m) tai
    pää on vedessä
  - hylätään, jos runko osuu puuhun, kiveen tai kantoon (janan etäisyys) tai toiseen maapuuhun (alle 1,2 m)
  - aarnimetsän maapuiden todennäköisyys nostettu 2,8 → 4 %, koska osa hylätään

**Hartiat (kierros 5):** hartiat ovat kapeammat, ja kainalon luupainotus korjattu (`docs/HAHMO_ARVIO.md`).

## v0.22.0 — Naava, metsän aluskasvillisuus, saniaiset, kivet, hartiat

- **Naava** (`make_trees.py`):
  - määrä aarnikuusen oksissa 35 → 12 % ja kuolleissa alaoksissa 60 → 20 %
  - kortti on nyt kolme kapeaa rihmanippua (leveys 8–12 % pituudesta), jotka taittuvat kevyesti kolmessa osassa ja
    kapenevat alaspäin; aiemmin kaksi leveää ristikkäistä levyä (44 % pituudesta)
- **Uudet pensaat** (`make_trees.py` → `kataja.glb`, `pensas.glb`):
  - kataja: epäsäännöllinen 1,6 m pylväs, 34 neulastupsua
  - lehtipensas: 6 kaartuvaa vesaa, lehtirypäät yläosassa
  - satunnainen koko; havumetsään ja aarnimetsään
- **Metsän pohja:**
  - ruohon tiheys havumetsässä 0,28 → 0,13 ja aarnimetsässä 0,85 → 0,3, joten maaperä näkyy
  - mustikkaa ja sammalmättäitä lisää
  - saniaiset arvotaan ruohosta riippumatta (ennen ruohon harvennus olisi harventanut myös saniaisia)
- **Saniaiset:** kirkkaampi vihreä (0x96c452), koko 0,85–1,45, aarnimetsässä hieman tiheämmässä.
- **Kivitekstuuri** 128 × 128: porrastetut lohkeamapinnat, isot halkeamat valoreunoineen, hiushalkeamat, maasälpä,
  kiille ja kvartsi pikseleinä, jäkäläruusukkeet.
- **Hartiat:** käsivarsien siirto 5,0 → 4,0 cm, rintakehän yläosan levennys 22 → 19 %.

## v0.23.0 — Suo, saniaiset harvemmiksi, sienen jalka

**Suo** (`terrain.js`, `world.js`, `grass.js`, `make_trees.py`):
- Maasto (`bogHeight`, uusi kohina `nBog`, joka lisättiin viimeiseksi, joten muut maastot pysyvät ennallaan):
  - suo on veden pinnan tasalla (0,26 m), ja siinä on mättäitä (0–0,45 m)
  - lammet ovat painanteita (-0,34 m), joihin saaren vesitaso näkyy heijastuksineen
- Muunnelmat: `bogWet` (laaja kohina) säätää lampien kynnystä, joten syntyy märkä rimpineva (paljon lampia) tai
  kuivempi mätäsneva (turvetta ja mättäitä).
- Puusaarekkeet (`bogIsland`): kohoumat (+0,85 m), joilla kasvaa puita ja joiden pohjaväri on metsäisempi.
- Puusto suon reunoilla (`bogMask` < 0,8) ja saarekkeilla; avosuolla vain 12 % puista (yksittäisiä kitumäntyjä).
- Uudet Blender-mallit:
  - `suomanty` (kitukasvuinen rämemänty, 5,5 m, pienet tupsut, vahva mutka, LOD)
  - `tupas` (saratupas: sammalmätäs ja 22 kaartuvaa saranlehteä)
  - `varpu` (suovarvikko)
- Pökkelöt: kelomalli 18–32 % koossa märimmillä paikoilla, myös lammissa.
- Uudet pikselitekstuurit:
  - `sedgeTexture`: saran lehdet, vihreä → kellertävä kärki, kuolleita ruskeita lehtiä
  - `bogShrubTexture`: vaivaiskoivun punaruskeat lehdet, suopursu ja kanervan kukinnot
- Pohja: rahkasammalen vihreä, okra ja ruosteenpunainen laikuittain, märkä tumma turve lampien reunoilla
  (ei hiekkarantaa).
- Sara (ruohokortit) laikuittain vihreää, kullankeltaista tai ruosteenpunaista; matalaa ja harvaa (tiheys 0,4).
- Veden rantavaahto kapeampi ja hennompi (`post.js`), joten suolammissa ei ole valkoisia reunuksia.

**Muut:**
- Saniaiset: havumetsässä 0,06 → 0,03 ja aarnimetsässä 0,16 → 0,07.
- Sienen jalka: sieniä upotettiin maahan 15 cm (kuten muita esineitä), joten 14–24 cm:n jalka katosi. Nyt upotus
  on 1 cm, ja jalat ovat 20–30 cm.

## v0.24.0 — Suon arviokierros 1, taimet, kivet ja puut, aarnimetsän usva

**Suo** (`docs/SUO_ARVIO.md`): taustalla käyttäjän kuvat ja tiedonhaku (aapasuon jänteet ja rimmet,
rimpinevan kuvaus, suonsilmät).
- Maasto (`bogStrings`, `bogHeight`):
  - jänteet: kapeat ja mutkittelevat, 9 m välein, suunta kääntyy hitaasti
  - rimmet: märällä suolla 0,16–0,26 m vettä, josta sara kasvaa; kuivalla suolla märkää sammalpintaa
  - lampareet märillä alueilla
  - puusaarekkeet
- Sara on tiheä (0,9) ja matala, ja se kasvaa myös vedestä (korsi pitenee veden syvyyden mukaan), joten maa ei näy.
- Tupasvilla: uusi pikselitekstuuri ja oma instanssiryhmä (7 % saran kohdista).
- Kahlaus (`player.js`): rimmessä upottaa 20 cm ja vauhti on 56 %; suonsilmissä (`bogEye`) upottaa 65 cm, vauhti
  on 25 %, kestävyys kuluu ja tulee varoitus.
- Puut, pökkelöt ja varvikko vain kuivalle (vähintään 0,4 m); puilla ei vettä 2,5 m säteellä.
- Suon usva (`sky.bog`): maata myötäilevä, sakeampi aamulla ja illalla.
- Humusvesi: suolla vesi muuttuu ruskeaksi ja nopeasti läpinäkymättömäksi (`post.js`).

**Muut:**
- **Kuusentaimi:** oma Blender-malli (2,8 m, oksia lähes tyvestä, 0,2 m kerrosväli). Ennen taimi oli 12-metrinen
  kuusi kutistettuna noin 3 metriin, joten runko oli liian ohut ja oksakortit näyttivät litteiltä mustilta levyiltä.
- **Kivet puiden sisällä:** kivet tarkistetaan puita (myös jättipuita), katajia ja maapuita vasten, ja päällekkäiset
  poistetaan.
- **Aarnimetsän usva:** sumu 0,0008 → 0,0016 ja maanpintausva 0,04 → 0,11.

## v0.24.1 — Suon kantikkuus ja pomppiminen

Kohdat 8–9 on kirjattu tiedostoon `docs/SUO_ARVIO.md`.

## v0.24.2 — Suon puuryhmät ja osmankäämit

Kohdat 10–11 on kirjattu tiedostoon `docs/SUO_ARVIO.md`.

## v0.25.0 — Pehmeämpi maasto ja vesiefektit

- **Kuutiomaisuus:** maaston väri ja tekstuurisekoitus lasketaan verkon pisteisiin. Kun pisteitä oli 1,5 m välein,
  suon nopeasti vaihtuvat väriläiskät piirtyivät kolmioina ja ruutuina. Nyt pisteitä on 1 m välein (kolmioita
  noin 2,3-kertaisesti), ja suon värisiirtymät ovat leveämpiä. Pelaajan maataso seuraa samaa 1 m ruudukkoa.
- **Vesiefektit** (`waterfx.js`), toimivat kaikessa vedessä (yhteinen vesitaso):
  - askeleet vedessä: loiskahdus (hiukkaset, määrä ja korkeus syvyyden mukaan) ja laajeneva aaltorengas, noin
    2,5 kertaa sekunnissa kävellen ja tiheämmin juosten
  - paikallaan seistessä hiljaisia renkaita silloin tällöin
  - hyppy vedestä: roiskahdus ja rengas ponnistuskohtaan
  - alastulo veteen: iso roiskahdus ja kaksi rengasta
  - renkaat laajenevat hidastuen ja häipyvät; yöllä himmeämmät

## v0.26.0 — Vesifysiikka, uusi maailmangeneraattori ja suolammet

- **Vesifysiikka** (`waterfx.js`): erilliset aaltorengasmeshit poistettiin. Pelaajan ympärillä (26 × 26 m, 0,2 m
  ruudut, seuraa pelaajaa) simuloidaan vaimennettua aaltoyhtälöä korkeuskenttänä.
  - Aaltonopeus on matalan veden fysiikan mukainen, c = √(g · syvyys), ruuduittain: 0,6–2,8 m/s.
  - Kuiva maa toimii heijastavana reunana, joten aallot kimpoavat rannoista ja interferoivat.
  - Liike vedessä työntää pintaa jatkuvasti. Kun kävelee aaltoja nopeammin, syntyy luonnostaan V-muotoinen vanava.
    Askeleet, hyppy vedestä ja alastulo antavat lisäsysäyksen.
  - Vesivarjostin lukee kentän kallistuksen: heijastus, taittuminen, Fresnel ja kimallus taipuvat aaltojen mukana.
  - Ensimmäinen versio liikkui liian nopeasti (11 m/s). Aallot hajosivat ennen kuin ne ehti nähdä, joten niiden
    näkyvyys todennettiin pakotetulla rengaskuviolla.
- **Tiheämpi maasto:** pelaajan lähellä olevat lohkot rakennetaan 0,5 m verkolla ja kauempana olevat 1 m verkolla.
  Lohkot vaihtavat tarkkuutta liikkuessa, yksi lohko per ruutu.
- **Maailmangeneraattori uusiksi** (`terrain.js`):
  - Siemen: valikossa on siemenkenttä (numero tai teksti). Sama siemen tuottaa aina saman maailman.
  - Koko: säde 6 km, eli halkaisija 12 km.
  - Biomialueet: Voronoi-solut noin 850 m välein, ja rajoja on vääristetty kohinalla, joten ne mutkittelevat.
    - Jokaisella solulla on yksi päbiomi: niitty, havumetsä, aarnimetsä, suo, tunturi tai järvi.
    - Kauempana keskustasta on enemmän tuntureita ja aarnimetsää.
    - Aloitusalue on aina niitty.
  - Rajat ovat pehmeät (noin 170 m), ja kaikki lähisolut painotetaan jatkuvasti. Alun perin sekoitettiin vain kahta
    lähintä solua, jolloin kolmen solun risteyksiin tuli jopa 35 m maastoportaita. Mittaus löysi ne, ja ne on korjattu.
  - Taskut: metsien ja niittyjen sisällä on pieniä suolaikkuja ja lampia omista kohinoistaan.
    - Ne syntyvät vain luontaisiin notkoihin, eivät tuntureille.
    - Rantavyöhyke on leveä, joten jyrkkiä reunamuureja ei synny. Jyrkkien kohtien osuus suo- ja järvireunoilla
      laski 6,9 %:sta 1,4 %:iin.
  - Uusi biomi Järvi (isot järvet omissa soluissaan).
  - Seidat sijoitetaan 450–1900 m päähän jumalan mieluisimpaan biomiin: Tapio aarnimetsään, Väinämöinen suolle jne.
  - Biomijakauma siemenellä 424242: havumetsä 33 %, tunturi 16 %, suo 16 %, aarnimetsä 15 %, niitty 15 %, järvi 3 %
    ja ranta 2 %.
- **Tulikärpäset pois:** öisin ei enää hiukkasvaloja, ja siitepöly näkyy vain päivällä.
- **Suolammet:** isoilla soilla on silloin tällöin syvempi (1,3 m) avovetinen lampi.
  - Ranta on saraa ja osmankäämiä, ja vedessä kelluu lumpeita (oma lehtimalli).
  - Suon humusveden ruskea sävy ja vaahdottomuus pysyvät.

## v0.26.1 — Hillitymmät aallot

- Aaltojen sysäykset noin 40 % pienemmiksi (vanava, askeleet, hyppy, alastulo).
- Aaltojen vaikutus valoon (rinteiden kirkastus ja tummennus) noin puoleen, kallistuksen yläraja 1,5 → 0,8 ja
  aaltojen kimallus puoleen.

## v0.27.0 — Vesipisarat ja sopivan kokoiset biomit

- **Biomien koko, punninta:**
  - Pelaaja kävelee 3,2 m/s ja juoksee 6,2 m/s, mutta kestävyys riittää vain noin 5,5 s juoksuun, joten
    käytännön vauhti on lähellä kävelyä.
  - Vanhoilla 850 m soluilla (vierekkäiset saman biomin solut yhdistyivät 1–2 km alueiksi) biomin halki meni
    5–10 min.
  - Tavoite: tyypillinen biomi noin 300–500 m eli kävellen 1,5–3 min. Pienimmät 150–200 m, harvinaiset
    jättialueet noin 1 km. Seuraava biomi on siis aina näköpiirissä tai parin minuutin päässä, mutta isot
    metsät ja suot tuntuvat yhä laajoilta.
  - Toteutus: solut 460 m välein, ja jokaisella solulla on paino (painotettu Voronoi). Painon jakauma on vino:
    enimmäkseen keskikokoisia, joskus jättialue. Lisäksi sijoittelu on vaihtelevampaa, rajojen mutkittelua on
    hillitty ja pehmeä raja on noin 110 m.
  - Mitattu (satunnaiset suorat biomin läpi): mediaani 350 → 290 m, pisimmät 10 % 1050 → 710 m.
  - Maailma on yhä 12 km leveä, joten biomeja on nyt noin kolminkertaisesti.
- **Maaston jyrkkyys pienemmillä biomeilla:**
  - Ongelmat: järvien rannat kapenivat, ja liian voimakas rajojen mutkittelu teki tuntureiden juurelle
    pystyseinämiä.
  - Korjaukset: järviseudun perusmaasto loivennetaan, järven ranta on leveämpi, rajojen mutkittelu on
    hillitympää ja tunturi nousee loivasti (paino toiseen potenssiin).
  - Tulos: suo- ja järvireunojen jyrkät kohdat 1,07 % (ennen 1,4 %). Koko maaston kaltevuusjakauma on ennallaan.
- **Vesipisarat** (`waterfx.js`, oma pistejärjestelmä):
  - Pisarat ovat pyöreitä ja erikokoisia, ja isoissa on kiilto. Väri seuraa taivaan ja auringon valoa, joten
    yöllä pisarat ovat tummat.
  - Ilmanvastus hidastaa pieniä pisaroita enemmän kuin isoja.
  - Veteen osuva pisara tekee pintaan oman pikku sysäyksen, josta lähtee väreitä.
  - Kävely: kumpikin jalka vuorollaan potkaisee pisaraviuhkan eteen ja sivulle.
  - Juoksu ja eteneminen: säärien edestä jatkuvaa roisketta, joka kasvaa nopeuden ja syvyyden mukaan.
  - Alastulo: kruunu, matala sivuroiske ja hetken päästä keskeltä nouseva pisarasuihku.
  - Ponnistus vedestä: pisararengas.
  - Kun nousee syvästä vedestä, vartalosta valuu vettä noin kahden sekunnin ajan.
  - Uidessa käsivedoista pieniä renkaita.
- **Aallot säilyttävät veden määrän:** jokainen sysäys tekee keskelle kuopan ja ympärille yhtä suuren kohouman.
  Liikkuessa keulan edessä vesi nousee ja takana laskee. Ennen pelkkä painaminen kerrytti pelaajan ympärille
  pysyvän kuopan.

## v0.28.0 — Joet, pikkulammet, ruovikot ja vaahto

- **Joet** (`terrain.river`):
  - Joen keskilinja on kohinan nollakohta, joka muodostaa pitkiä mutkittelevia linjoja. Etäisyys keskilinjaan
    lasketaan metreinä |n| / |∇n|, jolloin leveys pysyy oikeana. Kaltevuudelle on alaraja, ettei arvio
    heittele kohinan huipuilla.
  - Leveys 2–18 m, ja meanderit tulevat pienestä vääristyksestä.
  - Uoma on keskeltä syvin (noin 1–1,9 m). Rannalla on matala penger, ja jokilaakson seinät ovat korkeintaan
    0,25 kaltevuudella, joten kaivuu ei tee rotkoja.
  - Joki kapenee puroksi ja loppuu ylängöllä (perusmaasto yli 15–26 m), tuntureilla ja aloitusalueella. Osalla
    linjoista ei ole jokea lainkaan, mikä näyttää lähteiltä ja latvapuroilta.
  - Joet yhdistävät järviä ja kulkevat soiden läpi.
- **Pikkulammet** (20–60 m) metsissä ja niityillä notkojen pohjalla:
  - Pohja on 1,9 m syvä, ja rannat nousevat noin 0,17 kaltevuudella.
  - Ensimmäisessä versiossa kaivuu katkesi kohinan kynnyksessä, mikä teki 4 m portaita. Ne löytyivät
    mittaamalla korkeushyppyjä 0,3 m välein. Nyt siirtymä on jatkuva: hyppyjä soiden ulkopuolella 270 → 2.
  - Metsälampien ja jokien rannat ovat ruohoa ja metsää, ei hiekkaa. Isoilla järvillä hiekkarannat säilyvät.
- **Lisää järviä:** taskujärvien kynnystä on laskettu ja ne sallitaan hiukan korkeammalle maastoon.
- **Rantakasvillisuus** kaikkien järvien, lampien ja jokien rantavedessä, laikuittain (oma kohina):
  - Järviruoko (uusi Blender-malli `ruoko`, 38 kortta, lehdet nuokkuvat tuulen alle, ruskeanvioletti röyhy,
    osa korsista ilman röyhyä) kasvaa 0,8 m syvyyteen asti.
  - Osmankäämi kasvaa vedenrajassa.
  - Lumpeet kasvavat suojaisessa syvemmässä vedessä.
  - Osmankäämin tähkä huojuu nyt varren mukana.
- **Vaahto** (pikselitaidetta):
  - Aaltosimulaation rinnalla on vaahtokenttä. Vaahtoa syntyy rajusta pystyliikkeestä (pyörteet), askelista,
    alastulosta, ponnistuksesta ja isojen pisaroiden osumista.
  - Vaahto leviää hiukan ja hajoaa noin 2 sekunnissa.
  - Varjostin piirtää sen maailmaan kiinnitetyllä 6,25 cm pikseliruudukolla kuplaisana, pitsimäisenä kuviona,
    joka ajelehtii hitaasti.
  - Rantaviivan kapea vaahto ja tuulella avoveden aallonharjojen harva vaahto käyttävät samaa pikselityyliä.
  - Suolla humusvesi vaahtoaa vähemmän.
  - Ensimmäinen versio peitti pelaajan perässä kuin lumikinos, joten määriä on hillitty reilusti.

## v0.29.0 — Luonnolliset vesistöt, vesi mobiiliin ja kasvustovyöhykkeet

- **Mobiilin vesi:**
  - Syy: mobiilissa oli oletuksena kevyt grafiikka ilman jälkikäsittelyä. Koko vesivarjostin (aallot,
    aaltosimulaatio, heijastus, vaahto) puuttui, ja vesi oli tasainen sinivihreä taso.
  - Nyt mobiilissa jälkikäsittely on oletuksena päällä, mutta vain kevyin asetuksin: SSAO, volumetriikka, SSR,
    bloom, SMAA ja filmirae ovat pois. Asetukset tallentuvat omalla avaimellaan.
  - Täysin kevyt tila on yhä valittavissa.
- **Vesistöt uusiksi luonnon logiikalla:**
  - Aiemmin lammet ja järvet kaivettiin maastoon, joten korkeassa maastossa niiden ympärille jäi pudotus ja
    seinämä.
  - Nyt maastossa on laajoja alankoja (järviseutuja) ja loivia, jäätikön muovaamia painanteita, jotka lasketaan
    perusmaastosta (järvikokoiset 7,5 m, lampikokoiset 3,8 m).
  - Vesi täyttää painanteen vain, jos se ulottuu vedenpinnan alle. Järvet ja lammet syntyvät siis itsestään
    alaville paikoille. Ylempänä sama painanne on kuiva notko, jossa suokin voi syntyä.
  - Kaikki vesi on samalla tasolla, joten vierekkäiset vedet yhdistyvät matalan kannaksen yli.
  - Rantavyöhykettä on 3,4-kertaisesti, ja jyrkkiä rantoja on suhteessa vähemmän (4,4 %, ennen 6,9 %).
  - Joet: voimakkuus lasketaan perusmaastosta, joten kerroin on tasainen laakson poikki. Ennen se riippui
    painanteesta, mikä jyrkensi jokivarsia. Joki häivytetään latvoilla sekoittamalla eikä nostamalla.
    Jokivarsien jyrkät kohdat: 1,9 % → 1,1 %.
  - Hiekkarannat: meren rannat, osa isojen järvien rannoista ja satunnaiset poukamat. Muuten rannat ovat ruohoa
    ja metsää.
- **Vesi:**
  - Tuulen aallot: seitsemän komponenttia tuulen suunnan ympärillä ja syvän veden dispersio (pitkät aallot
    kulkevat nopeammin). Voimakkuus kasvaa tuulen mukaan, ja lyhyet väreet häivytetään kaukana.
  - Aaltosimulaatio käynnistyy jo 5–10 m päässä vedestä, joten aallot näkyvät myös rannalta katsottuna ja veteen
    hypätessä.
  - Pehmeä rantaviiva: heijastus ja kiilto häivytetään ensimmäisten 7 cm syvyydellä, jotta maastoverkon ja
    vesitason leikkaus ei piirry teräväksi monikulmioviivaksi. Tämä oli suurin syy suon "terävyyteen".
  - Rantavaahto vain tuulella eikä suolla. Tyynellä vedellä ei ole rantavaahtoa, ja vaahto piirsi valkoiset
    monikulmioääriviivat jokaisen suolammikon ympärille.
  - Aallonharjojen vaahto on vain hienoja pilkkuja. Isot valkoiset neliöt (mobiilikuva) on poistettu.
- **Suon jänteet** ovat pyöreämpiä (loivempi profiili), joten levymäisiä teräviä reunoja ei synny.
- **Vesikasvit vyöhykkeinä:**
  - Laaja kohina valitsee rantavedestä kasvustokohdat (matalat, loivat poukamat), ja niissä on jopa neljä
    kimppua 3 m ruutua kohden.
  - Toinen kohina päättää, onko kyse ruovikosta vai osmankäämiköstä (välissä sekakasvustoa).
  - Lumpeet kasvavat omina lauttoinaan 0,5–1,35 m syvyydessä. Muualla ranta on avointa.
  - Mitattu metsäjärven ääreltä 70 m säteeltä: 136 ruokoa, 30 osmankäämiä ja 67 lummetta.
- **Suon vesimäärä:** kuvan suo on märkää rimpinevaa. Vesi on tarkoituksella matalaa (10–30 cm), jotta sitä voi
  kahlata. Jänteet ja mättäät nousevat siitä. Suolla vettä on noin 28 % pinta-alasta, ja syvempiä suolampia on
  erikseen.

## v0.30.0 — Suon vesi, kitumännyt, uudet osmankäämit, pikselivesi ja tallautuvat kasvit

- **Suon vesimäärä:** mittasin suon ytimestä (bogMask > 0,8): vettä oli 26 % pinta-alasta. Märkyyskohina painottui
  keskiarvoihin, ja kuivan mätäsnevan rimmet olivat 14 cm vedenpinnan yläpuolella. Muutokset:
  - Märkyys painottuu märkään päähän, ja kuivemmankin suon rimpien alimmat kohdat ovat vedessä.
  - Märällä suolla jänteet ovat kapeampia ja rimmet leveämpiä (jänteen leveys riippuu märkyydestä).
  - Avolampareita on enemmän, ja puusaarekkeita on vähemmän (24 % → 19 %).
  - Tulos: vettä 44 % (yli 25 cm syvää 23 %). Märimmillä suon osilla vettä on yli puolet, kuivilla noin viidennes.
- **Suon vesi oli kirkkaan sinistä:** humusveden väri oli koko näkymän yhteinen säätö, joka seurasi pelaajan
  ympäristöä hitaasti, ja matalassa rimpivedessä taivaan sininen heijastus hallitsi. Nyt suokartta (bogMask
  4 m ruuduin 384 m alueelta, lasketaan taustalla muutama rivi kerrallaan) kertoo jälkikäsittelylle pikseli
  kerrallaan, onko vesi suovettä:
  - ruskeanvihreä ja samea (sininen vaimenee eniten)
  - heijastus himmeämpi ja vihertävä
  - pinnalla pikselilevää ja limaskaa lauttoina, jotka ajelehtivat tuulen mukana
  - suon laidalla oleva järvi pysyy järvivetenä.
- **Kitumännyt:** suolle kasvoi myös tavallisia mäntyjä (16 m), ja kitumännyn mittakaava oli 0,6–1,7.
  - Nyt avosuolla tavallinen mänty vaihtuu kitumänniksi, kitumännyt ovat 1,5–5 m (pienimmät avosuon keskellä)
    ja koivut vaivaiskoivumaisia.
  - Jättipuita ei kasva soille.
- **Osmankäämi uusiksi (Blender):** vanha malli oli viisi paksua tähkää ja ristikortteja, jotka näyttivät tolpilta.
  - Uudessa mallissa on 26 nauhamaista lehteä, jotka nousevat suoraan ja kaartuvat latvasta ulos kiertyen.
  - Lehdellä on oma pikselitekstuuri: sinivihreä, vaalea keskiraita ja kellastuva kärki.
  - Seitsemän vartta: kapea tummanruskea tähkä ja ohut hedepiikki.
  - Suolla osmankäämit kasvavat kasvustoina.
- **Vesi (Valheimin tapaan):**
  - Lähellä (alle 45 m) aaltojen kallistus lasketaan maailmaan kiinnitetyn 10 cm ruudukon keskeltä. Heijastus,
    kimallus ja aallot piirtyvät pikseleinä, ja pintaan lisätään hienoa, tuulen mukana liukuvaa pikselikohinaa.
  - Kaukana pinta on jatkuva, jottei synny välkettä.
  - Järvivesi on suomalaista: punainen ja sininen vaimenevat (humus, levä), joten matala vesi on vihertävää ja
    näkyvyys on pari metriä. Syvä vesi on tummaa, ja sen värin antaa taivaan heijastus (kirkkaalla säällä syvän
    sininen, pilvisellä harmaa).
  - Auringon kimallus hajoaa yksittäisiksi välkkyviksi pikseleiksi, ja sen kirkkaus on rajattu. Ensimmäinen
    versio piirsi lähelle yhtenäisen valkoisen pikselimöykyn.
- **Tallautuvat kasvit:** pelaajan jäljessä kulkee 16 pisteen polku (0,35 m välein), jonka voimakkuus hiipuu
  7 sekunnissa. Ruohon, saniaisten ja tupasvillan verteksivarjostin taivuttaa kasvia poispäin jalasta ja painaa sen
  alas korkeuden mukaan, joten jälkeen jää lyttääntynyt polku, joka nousee hiljalleen.
  - Pensaat, varvut, mustikka, lakka, kataja, ruovikot ja käämit väistävät pelaajaa ja hytkähtävät, kun niiden
    läpi kävelee, mutta eivät jää lyttyyn.
  - Puut eivät reagoi.
- **Testattu** (swiftshader, tietokone ja Pixel 7 -emulointi):
  - järvi lähellä, kaukana ja kahlatessa
  - märkä ja kuivempi suo
  - osmankäämin ja ruovikon lähikuvat
  - tallausjälki ylhäältä ennen ja jälkeen.
  - Virheitä ei tullut. Matkan varrella löytyi `patch`-sanan käyttö GLSL:ssä (varattu sana) ja korjattiin.

## v0.30.1 — Valheimin tapainen vesi: sileä pinta, hienot pikselit vaahdossa

- **Pinnan pikselöinti poistettu:** 10 cm ruudukkoon lukitut aaltonormaalit ja pintakohina tekivät vedestä
  raskaan näköisen. Pinta on taas sileä ja realistinen kuten Valheimissa: heijastus, Fresnel ja aallot ilman
  pikseliportaita.
- **Hienompi pikselitaide:** vaahdon ja levän pikseli on nyt 3,6 cm (ennen vaahto 6,25 cm ja levä 10 cm).
  Kaukana, missä pikseli on näyttöpikseliä pienempi, käytetään pehmeää keskiarvoa, jottei pinta välky.
- **Vaahtopäät:** tuulella aallokon mukana kulkevia, laikukkaita vaahtolauttoja (kolmen mittakaavan kohina),
  joiden reunat on piirretty hienoina pikseleinä. Myrskyllä niitä on paljon, tyynellä ei lainkaan, eikä suolla.
- **Aallokko tuulen mukaan:** tyynellä vain väreitä, myrskyllä kunnon aallokko (amplitudikerroin 0,45 +
  2,4 × tuuli, ennen 0,55 + 1,4 × tuuli).
- **Sironta aaltojen läpi:** auringon puolelta katsottaessa aallonrinteet hehkuvat veden omalla värillä
  (järvellä vihertävä, suolla ruskea), Valheimin turkoosin hehkun tapaan.
- **Auringon kimallus:** terävä, pieni kiekko eikä iso valkoinen läikkä.

## v0.30.2 — Suon jänteet korjattu, uusi kitumänty

- **Raitainen suo oli virhe:** jänteiden suunta käännettiin kohinalla koordinaattien origon ympäri. Kaukana
  origosta (kymmeniä tai satoja metrejä) pienikin kulman vaihtelu kerrottui etäisyydellä, joten jänteiden väli
  oli 11 metrin sijaan vain 1–2 m, ja jänteiden reunat olivat jyrkkiä (rinteen mediaani 44°). Nyt:
  - Jänteet seuraavat hitaasti kaartuvan virtauspotentiaalin tasa-arvokäyriä (kahden matalataajuisen kohinan
    summa), kuten aapasuolla rinteen korkeuskäyriä. Kaltevuuden mediaani on ~0,9, joten jänteitä on noin 11 m
    välein, ja paikoin harvemmin.
  - Liian tiheät kohdat häivytetään, ja jänteet katkeilevat pätkiksi (oma kohina).
  - Jänteet ovat matalampia (0,36 m rimpien yläpuolella, ennen 0,42 m).
  - Avosuon kaltevuus: mediaani 0,04 (ennen 0,97), p99 0,58 (ennen 3,1).
  - Suon vesiosuus kasvoi samalla 53 %:iin, märillä osilla noin kaksi kolmasosaa.
- **Puuston määrä:** käyttäjä totesi tarkemmin katsottuaan, että vähäpuustoisuus oli vain suotyyppiä (nevalla oli
  puita), joten puuston säännöt pidettiin ennallaan.
- **Kitumänty uusiksi (Blender, oma funktio):** vanha malli oli tavallinen mäntygeneraattori pienillä arvoilla:
  pitkät paljaat oksat ja pienet tupsut päissä. Uudessa mallissa:
  - ohut, mutkainen 4,6 m runko
  - 14 lyhyttä ja kiemuraista oksaa, jotka ovat koko matkaltaan tiheiden neulastupsujen peitossa (kärkeä kohti
    isompia)
  - pienet sivuhaarat, epäsäännöllinen ja hieman litteä latva sekä kuivat oksantyngät rungon alaosassa
  - 1288 kolmiota, LOD-mallissa 740.

## v0.30.3 — Rauhallisemmat aallot, kasvit kaatuvat oikein

- **Liian nopeat aallot:** tuuliaallot olivat meren mainingit: pisin aalto 15 m ja nopeus ~4,8 m/s. Järven
  tuuliaallokko on lyhyttä, koska pyyhkäisymatka on lyhyt. Nyt:
  - pisin aalto on ~5 m (k 0,42 → 1,2) ja komponenttien väli kerroin 1,45
  - liike on hidastettu 0,55-kertaiseksi dispersiosta
  - vaahtopäät ajelehtivat hitaammin (1,1 → 0,45 m/s).
- **Venyvät kasvit:** tallaus siirsi jokaista kärkipistettä erikseen poispäin jalasta sen mukaan, kuinka lähellä
  kärki oli. Jalan lähellä olevat kärjet väistivät ja kauempana olevat eivät, joten kasvi venyi. Nyt koko kasvi
  kallistuu jäykkänä kiertona tyvensä ympäri poispäin jalasta, joten se kaatuu tai taittuu eikä veny. Painalluksen
  voimakkuus lasketaan tyven etäisyydestä jälkeen.
  - Ruoho kaatuu lähes maahan (enintään 71°), saniainen ja tupasvilla vähemmän.
  - Pensaat ja ruovikot kallistuvat 26° ja hytkähtävät.

## v0.30.4 — Pensaat kallistuvat kokonaisina, helle avosuolla

- **"Pikkukuusi bugissa":** kuvan kasvi oli kataja. Tallauksessa (v0.30.0) pensaiden lehvästö väisti pelaajaa,
  mutta katajan ja pihlajapensaan runko käytti puiden yhteistä kuorimateriaalia, joka ei kallistunut. Oksat
  irtosivat rungosta ja näkyivät litteinä tummina levyinä ilman runkoa. Samasta syystä mustikan ja lakan marjat
  jäivät leijumaan.
  - Pensaille on nyt omat runkomateriaalit (`shrubBark`, `shrubBirchBark`), joilla on sama kallistus kuin
    lehvästöllä. Marjoilla on samat kallistusasetukset kuin varpujen lehdillä.
  - Kasvi kallistuu nyt kokonaisena. Tekstuurit jaetaan materiaalien kesken.
- **Helle avosuolla:** kirkkaana päivänä puuttomalla nevalla `sky.heat` nousee hitaasti. Sen määräävät suon osuus
  kameran ympärillä, metsän puute, auringon korkeus, pilvisyys ja sade. Vaikutukset:
  - lämmin, hieman kellertävä valo (enintään +5 % punaista, −8 % sinistä)
  - lämmin ja hieman sakeampi auer
  - aivan pieni väreily vain kaukana taivaanrannassa (yli 50 m, katse lähes vaakatasossa), jotta ei tule
    Sahara-tunnelmaa.

## v0.30.5 — Uusi kataja, ruoho kaatuu korsittain, vakaampi vesi

- **"Pikkukuusi ilman runkoa" (ohje 71):** kasvi oli taas kataja. Korjattava oli malli itse, ei materiaali:
  - Lehvästö oli 34 kohdan ristikkäisiä 0,3–0,5 m neliökortteja.
  - Kortit käyttivät neulastekstuuria, joka on lähes kokonaan läpinäkymätön, joten kortit näkyivät tummina
    levyinä.
  - Runko oli vain 0,5 m tynkä, joka jäi korttien sisään.

  Uusi `kataja` (make_trees.py):
  - neljä harmaanruskeaa runkoa yhteisestä tyvestä
  - lyhyet ylöspäin kaartuvat sivuhaarat
  - haarojen varrella V:lle taitetut oksasuihkukortit (`spray`)
  - tyvellä harvempaa, joten rungot näkyvät

  Uusi `katajaTexture` (64 × 64) on läpikuultava, piikikäs ja harmaanvihreä oksasuihku: tiheät neulasviirut
  ääriviivan sisällä, harvoja aukkoja ja muutama sinimusta marja.
- **Ruohon tallaus (ohje 70):** v0.30.3:n jäykkä kierto käänsi koko ruohotupsun (kolme ristikkäistä, noin metrin
  korttia) levynä tupsun keskipisteen ympäri. Jalkojen alle tuli vihreä "tähti".
  - Uusi `grassTrampleGLSL`: jokainen kortin verteksi kaatuu omasta tyvestään (h sin a, h cos a). Pituus säilyy,
    ja vain jalan alle osuvat korret kaatuvat.
  - Suunta on kulkusuunta jälkipisteiden keskeiserotuksesta, hieman sivuille levittäen. Paikallaan seistessä
    korret kaatuvat säteittäin.
  - Saniaiset eivät enää taitu lainkaan. Myöskään lakka ei reagoi. Mustikka, sarat ja ruovikko kallistuvat
    edelleen vähän.
- **Veden tärinä (ohje 70):** videoruutujen erotuskuvissa välkkyi rannan heijastusvyö ja auringon kimallus.
  Syy oli, että lyhyet tuuliaallot (aallonpituus jopa 0,6 m) laskostuivat pikselöityyn kuvaan. Vinosti
  katsottaessa pikselin jalanjälki vedessä on kymmeniä senttejä, joten normaali vaihteli satunnaisesti
  pikselistä ja ruudusta toiseen.
  - Aaltokomponentit suodatetaan nyt pikselin todellisen jalanjäljen mukaan (`dFdx`/`dFdy` pinnan
    xz-paikasta): alle noin 3 pikselin aallot häivytetään.
  - SSR-osuma tarkennetaan puolitushaulla (5 askelta), joten heijastus ei hypi askelvälin sisällä.

## v0.30.6 — Uusi päävalikko, välkkyvä vesi korjattu

- **Vesi välkkyi enemmän (ohje 72):** v0.30.5 oli virhe. Mittasin ruutujen välisen eron täsmälleen 1/60 s
  askelin (`clock.getDelta` korvattu testissä).
  - Tulokset järvellä:

    | Versio | Keskiero | Isot muutokset |
    |---|---|---|
    | v0.30.4 | 2,75 | 0,96 % |
    | v0.30.5 | 5,1 | 2,1 % |
    | v0.30.6 | 2,15 | 0,64 % |

  - v0.30.5:n syy: pikselijalanjälkeen perustuva suodatus jätti lyhyitä aaltoja enemmän näkyviin kuin vanha
    etäisyyshäivytys.
  - Erotuskuvasta näkyi, että välke tulee puiden heijastuksista: ohuet rungot hyppivät pikselistä toiseen.
  - Korjaukset:
    - etäisyyshäivytys ja jalanjälkisuodatus yhdessä
    - lyhyillä aalloilla luonnollisesti pienempi jyrkkyys (√(1,2/k))
    - heijastussäde puolet loivemmalla normaalilla
    - heijastusnäyte 5 näytteen ristisumennuksella (`reflTap`)
- **Päävalikko (ohjeet 73–76):** uusi `src/menu.js`.
  - Taustakuvat:
    - `assets/menu/korven_nuotio.webp` ja `sammon_ryosto.webp` (käyttäjän kuvat), upotettu dataurl-muodossa.
    - Kuva vaihtuu 80 s välein 3,2 s ristihäivytyksellä.
    - Koko näyttöajan hyvin hidas Ken Burns -zoomi (1,02 ↔ 1,10, vuorotellen sisään ja ulos) ja pieni
      satunnainen panorointi.
  - Valikko on vasemmassa reunassa: SARAJA, alaotsikko, koristeviiva sekä Pelaa, Asetukset ja Lopeta.
    - Pelaa avaa: Jatka (jos tallennus), Uusi peli, siemenkenttä, Takaisin.
    - Asetukset avaa grafiikka-asetukset. Laatupainike on siirretty sinne.
    - Lopeta yrittää sulkea ikkunan. Selain sallii sen vain skriptin avaamalle ikkunalle, joten muuten näytetään
      hyvästelyruutu.
    - Näppäimistöohjaus: nuolet / W S, Enter, Esc.
  - Pikselitaide:
    - Ensimmäinen 5 × 7 -bittikarttafontti oli käyttäjän mielestä liian karkea, joten se korvattiin.
    - Teksti piirretään serif-kirjaimistolla pienellä resoluutiolla ja kynnystetään koviksi pikseleiksi.
    - Teksti sävytetään käsin: metallinen paletti heijastusraidalla, viisteet, taottu tekstuuri, ääriviiva ja
      pudotusvarjo.
    - Skaalaus on kokonaisluku laitepikseleitä (1–2,2 CSS-pikseliä näytön korkeuden mukaan).
    - Valintanuoli ja koristeviiva on tehty samalla sävytyksellä.
  - 3D-maailma piirretään valikon aikana vain joka 30. ruutu (se on kuvien alla), mikä säästää akkua.

## v0.30.7 — Terävämmät valikkokuvat, GTA-tahti

- **Miksi kuvat olivat sumeita:** taajuusanalyysi (gradientin FFT) paljasti, että lähdekuvat ovat jo valmiiksi
  suurennettua pikselitaidetta:
  - korven nuotio on aidosti 746 × 320 px 2× suurennettuna
  - Sammon ryöstössä on epäsäännöllinen ruudukko ja pehmeät reunat
  - lisäksi chatin webp-pakkaus pehmentää molempia

  Selain venytti kuvat vielä 2–3-kertaisiksi bilineaarisesti, joten tulos oli suttuinen.
- **`tools/menu_art.py`** (lähteet `assets/menu/lahde/`):
  - Nuotiokuva palautetaan alkuperäiseen 2 px ruudukkoon:
    - ruudukon vaihe haetaan gradienttienergiasta
    - lohkon mediaani poistaa pakkauskohinan
    - kuva suurennetaan lähimmän naapurin menetelmällä 2984 × 1280 px:iin
  - Sammon ryöstöstä 4 px ruudukko söi yksityiskohtia (kasvot), joten se pidetään täydellä resoluutiolla:
    kevyt UnsharpMask ja 2× lähin naapuri (3344 × 1882 px).
  - Selain nyt vain pienentää kuvaa, joten pikselit pysyvät terävinä myös zoomissa.
- **Tahti:** GTA V:n latausruutujen tarkkaa ajoitusta ei löytynyt lähteistä. Nyt kuva näkyy 11 s ja vaihtuu
  1,8 s ristihäivytyksellä.
  - Zoomi 1,02 ↔ 1,08 ja panorointi ±1,2 %, tasaisella nopeudella koko näyttöajan, myös häivytyksen läpi.

## v0.30.8 — Valikkokuvat alkuperäisiksi

- Käyttäjän mukaan v0.30.7:n terävöinti (ruudukon palautus ja UnsharpMask) pilasi kuvat. Molemmat taustakuvat
  ovat taas alkuperäisiä sellaisenaan (`tools/menu_art.py`: tila 0 = kopio).
- 11 s vaihtoväli ja tasainen zoomi pysyvät.
- Parempi laatu vaatisi isommat alkuperäiset kuvatiedostot.

## v0.30.9 — Valikon uusi ilme, GTA-zoomi

- **Zoomi:** mittauksen mukaan animaatio toimi, mutta liike oli liian pieni (1,02 ↔ 1,08, liuku ±1,2 %) ja joka toinen
  kuva zoomasi ulospäin.
  - Nyt jokainen kuva työntyy aina sisään 1,04 → 1,17 ja liukuu 2,6 % satunnaiseen suuntaan tasaisella nopeudella.
  - Mitattu: 960 px:n ruudulla siirtymää kertyy noin 25 px.
- **Ilme (käyttäjän valinnat, ohje 80):**
  - Logo `stoneText()`:
    - harmaa kivipaletti
    - lohkeilleet reunapikselit
    - halkeamat satunnaiskävelyinä
    - hakkuujälki ja tummat laikut
    - syvä viiste ja pitkä varjo
    - sammalta yläreunoilla, osin reunan yli
    - kaikki satunnaisuus hajautusfunktiosta, joten logo on joka kerta sama
  - Koristeviiva: odal-riimut päissä, kaksoislinja ja keskellä vinoneliö.
  - Valinta:
    - kultainen teksti ja algiz-riimut molemmin puolin
    - riimut piirretään viivoina versaalien korkuisiksi ja kynnystetään pikseleiksi
    - takana pehmeä, hitaasti lepattava soihtuhehku (CSS, `torch`-animaatio)
    - tavallinen ja kultainen teksti ovat päällekkäin gridissä, joten mikään ei hypi
  - Matala pikselisumu (`PixelFog`):
    - pieniresoluutioinen kangas ruudun alimmassa 42 %:ssa
    - kaksi eri tahtiin ajelehtivaa arvokohinakerrosta
    - neljä peittävyysporrasta Bayer-rasteroinnilla
    - 15 fps ja vain valikon ollessa auki
  - Kuvan nimi (pikselikirjaimin) ja mytologiavinkki oikeassa alakulmassa:
    - vaihtuvat kuvan mukana häivyttäen
    - vinkkejä 9 (seidat, nuotio, Väinämöisen laulu, Louhi, Ukko, Tapio, Sampo, Tuonela, marjat)
- **Uudet kohdat:** Kuvastudio ja Tekijät päävalikossa. Toimintoa ei vielä ole: painettaessa teksti vaihtuu
  1,6 s ajaksi muotoon "Tulossa pian".

## v0.30.10 — Valikon tekstit fontilla, isompi logo, pehmeä usva

Käyttäjän palaute v0.30.9:stä (ohje 81):

- **Fontit:** kaikki tekstit paitsi logo ovat nyt oikeaa fonttia, eivät pikselitaidetta.
  - Cinzel 600/700 (latin): painikkeet, alaotsikko, kuvan nimi, hyvästelyruutu, versio.
  - EB Garamond kursiivi: vinkit, hyvästelyteksti ja siemenkenttä.
  - Molemmat ovat SIL OFL 1.1 -lisenssillä (`@fontsource`-paketeista; lisenssit `assets/fonts/`).
  - Upotetaan `dataurl`-loaderilla ja ladataan FontFace-rajapinnalla, joten ne toimivat offline.
  - Fontit ovat yhteensä 55 kt.
  - Aiemmin logo piirtyi laitteen omalla serif-fontilla (eri näköinen eri laitteilla). Nyt sekin piirretään
    Cinzelillä, ja valikko asetellaan uudelleen fonttien latauduttua.
- **Riimut ja koristeviiva** ovat vektoreita (SVG, kultaliuku), jotta ne sopivat fonttitekstin rinnalle.
  - Algiz valitun kohdan sivuilla.
  - Odal-riimut koristeviivan päissä.
  - Kaksoislinja ja vinoneliö keskellä.
- **Logo:**
  - noin 44 % ruudun leveydestä (ennen 32 %)
  - kirjainväli 0,04 (ennen 0,1)
  - vasemman reunan tummennus ulottuu pidemmälle, jotta logo erottuu kuvan päältä
- **Usva:** rasteroitu pikselisumu korvattu pehmeällä usvalla.
  - 96 × 28 kangas venytetään pehmeästi ja sumennetaan.
  - Alimmat 36 % ruudusta, hitaampi ajelehtiminen.
- **Alaotsikko ja koristeviiva** mitoitetaan logon levyisiksi.
- **Korjattu kesken työn:** koodia siirrettäessä taustakuvien ja vinkkien listat putosivat pois, ja peli kaatui
  käynnistyksessä. Havaittiin testissä ennen julkaisua.

## v0.30.11 — Valikon usva pois

- Käyttäjän mukaan usva ei ollut hieno (ohje 82).
  - Edellinen, rasteroitu pikselisumu ei myöskään miellyttänyt (ohje 81).
  - Molemmat olivat kuvan päälle liimattu tasainen kerros, joka ei liity kuvan omaan valoon eikä syvyyteen, joten
    usva poistettiin kokonaan (`Fog`-luokka, `#mfog`-kangas ja tyylit).
- Taustakuvien omat usvat ja reunojen tummennus jäävät. Jos usvaa halutaan myöhemmin, se kannattaa tehdä kuvan osaksi,
  esimerkiksi taustakuvaan maalattuna tai kerroksina, joilla on oma liikkeensä.

## v0.30.12 — Valikon äänet

- **Lähteet:** käyttäjän nauhoitukset `naps1.mp3` (1,06 s) ja `selaa.mp3` (0,67 s), 48 kHz mono.
  - Analyysi 2 ms ikkunoin: naps-isku 150 ms kohdalla (huippu −17 dB) ja vaimenee noin 50 ms:ssa.
  - Selaa on hyvin hiljainen: huippu −41 dB, isku 191 ms kohdalla.
  - Kohinapohja −65…−70 dB, painottuu alle 500 Hz:iin (huminaa).
- **Leikkaus:**
  - Molemmista otettiin vain varsinainen ääni:
    - naps 147,5–235 ms (88 ms)
    - selaa 188,5–242 ms (54 ms)
  - 1,5 ms häivytys alkuun ja pehmeä eksponentiaalinen häivytys loppuun.
  - Naps sai lisäksi 120 Hz ylipäästön huminalle. Selaa ei saanut, koska sen oma sisältö on samalla
    100–500 Hz:n alueella kuin kohina.
  - Huippu normalisoitiin −1 dB:iin. Iskun aikana kohina peittyy, ja hiljaiset kohinaiset osat jäivät pois.
- **Tiedostot:** `assets/audio/valikko_naps.wav` (8 kt) ja `valikko_selaa.wav` (5 kt).
  - WAV eikä MP3, koska MP3-purku lisää alkuun hiljaisuutta, mikä viivästäisi ääntä.
  - Upotetaan `binary`-loaderilla.
- **Toteutus:**
  - `Sfx.init(world)`: valikko avaa äänikontekstin ilman maailman ääniä. Tuuli, humina ja sade käynnistyvät
    vasta pelin alkaessa, kuten ennenkin.
  - `uiSound()` soittaa purkupuskurin.
  - Painallus (myös Enter) soittaa napsin (voimakkuus 0,85).
  - Hiiren vienti painikkeen päälle soittaa selaa-äänen joka kerta (0,55).
  - Nuolinäppäin soittaa saman selausäänen.
  - Kosketusnäytöllä hover-ääntä ei soiteta, koska napautus soittaa jo napsin.
- **Selaimen rajoitus:** ääni sallitaan vasta ensimmäisen painalluksen tai näppäimen jälkeen, joten hiiren vienti
  ennen ensimmäistä klikkausta on vielä äänetön.
- **Testattu:** Playwrightissa (laskettu käynnistyneet äänipuskurit).
  - Hover ennen elettä: ei ääntä.
  - Nuoli: selaa. Hover: selaa jokaisella ylitetyllä painikkeella. Klikkaus: naps.
  - Maailman äänet vasta Uusi pelin jälkeen.

## v0.30.13 — Valikon äänet toisin päin

- Käyttäjän tarkennus (ohje 84): napsahdus on selausääni.
  - Hiiren vienti painikkeen päälle ja nuolinäppäimet soittavat nyt `valikko_naps.wav`-tiedoston (voimakkuus 0,5,
    koska ääni toistuu usein).
  - Painallus soittaa `valikko_selaa.wav`-tiedoston (0,9).
- Testattu Playwrightissa: hover ja nuolet 87 ms (naps), klikkaus 53 ms (selaa).

## v0.30.14 — Valikon äänet uudelleen, placeholder-menumusiikki

- **Miksi äänet eivät kuulostaneet omilta:**
  - v0.30.12 normalisoi molempien huipun −1 dB:iin.
    - Selaa-tiedoston alkuperäinen huippu oli −41 dB, joten vahvistus oli +40 dB ja kohina nousi −68:sta noin
      −28 dB:iin. Ääni oli käytännössä kohinapurske.
    - Naps vahvistettiin +16 dB.
  - Rajaus oli lisäksi tiukka ja häivytys jyrkkä, joten luonnollinen häntä katkesi.
- **Uusi käsittely:**
  - Kohinanpoisto spektrivähennyksellä:
    - STFT 1024/256
    - kohinaprofiili hiljaisista osista (90. persentiili)
    - ylivähennys 2, lattia 0,03
    - vahvistus tasoitettu ajassa ja taajuudessa, ettei synny piippauksia
  - Kohina laski noin 30 dB.
  - Rajaus äänen koko pituudelta (naps 117 ms, selaa 66 ms): 2 ms häivytys alkuun ja kosinihäivytys hännän loppuun.
  - Taso 30 ms RMS −16 dBFS, mutta huippu enintään −1 dBFS. Naps rajautui huippuun (+16,9 dB), selaa +42,3 dB.
  - Selaan kohinapohja on nyt noin −58 dBFS (ennen noin −28).
- **Menumusiikki:**
  - `menubeta.mp3` (3:08, alkuperäinen −15,8 LUFS, huippu −2,2 dBFS) pakattu 96 kbps:iin
    (`assets/audio/valikko_musiikki.mp3`, 2,3 Mt).
  - Soitetaan `<audio>`-elementistä silmukkana äänikontekstin kautta: voimakkuus ja mykistys toimivat, eikä koko
    kappaletta pureta muistiin (noin 70 Mt).
  - Alkaa 2,5 s häivytyksellä ensimmäisestä painalluksesta tai näppäimestä valikossa; selain ei salli aiemmin.
  - Häipyy 1,5 s:ssa pelin alkaessa ja jatkaa samasta kohdasta, kun palataan valikkoon.
- **Tasot (`MENU_VOL`, master 0,5 päälle):** musiikki 0,35, hover 0,7, painallus 0,85.
  - Mitattu selaimen lähdöstä Playwrightissa (AnalyserNode masterin perässä):

    | Ääni | Huippu | RMS |
    |---|---|---|
    | Musiikki | −25…−28 dBFS | −35…−38 dBFS |
    | Hover | −10,4 dBFS | |
    | Painallus | −12,1 dBFS | 150 ms ikkunassa −29 dBFS |

  - Napsahdukset ovat noin 14 dB musiikin huippuja korkeammalla, eikä mikään käy lähellä täyttä tasoa.
- **Pelitiedosto:** kasvoi 5,9 → 8,8 Mt musiikin takia. Lopullisen musiikin voi pakata pienemmäksi.

## v0.30.15 — Uusi klikkausääni, hiljaisemmat klikkaukset

- **Painallusääni:** käyttäjän antama `freesound_community-ui-click-43196.mp3` ("UI Click", Freesound community
  Pixabayssa; Pixabayn lisenssi sallii käytön ilman mainintaa).
  - Lähde 0,55 s, 24 kHz stereo ja puhdas (kohinapohja noin −96 dB).
  - Siinä on kaksiosainen klik–klak (painallus 208 ms, vapautus 342 ms kohdalla), joka pidettiin kokonaan.
  - Leikattu 203–445 ms (242 ms), mono, 48 kHz, 2 ms häivytys alkuun ja kosinihäivytys loppuun.
  - Taso: 30 ms RMS −16 dBFS (+7 dB, huippu −3,7).
  - `assets/audio/valikko_klikkaus.wav` korvaa `valikko_selaa.wav`:n, joka poistettiin.
- **Voimakkuus:** klikkaukset olivat käyttäjän mukaan lujia, joten `MENU_VOL` laskettiin noin 6 dB
  (hover 0,7 → 0,35, painallus 0,85 → 0,42). Musiikki pysyi 0,35:ssä.
  - Mitattu selaimen lähdöstä:

    | Ääni | Huippu | RMS |
    |---|---|---|
    | Hover | −16,3 dBFS | |
    | Painallus | −15,8 dBFS | |
    | Musiikki | −25…−27 dBFS | noin −35 dBFS |

  - Klikkaukset ovat yhä noin 10 dB musiikin huippujen yläpuolella.

## v0.30.16 — Maailmanluojalintu riimujen tilalle, vieno hover, asetusääni

- **Lintu (ohje 87):** riimut (algiz valinnan sivuilla, odal koristeviivan päissä) korvattu vesilinnulla.
  - Tyyli on muinaisen suomalaisen kalliomaalauksen: pitkä kaula, koukkunokka, kaareva kolmiraitainen selkä,
    jalat ja muna alla. Kalevalassa sotka munii maailmanmunan.
  - Piirretty omana vektorina (`birdSvg()`, 4 viivapolkua ja muna) käyttäjän esimerkkikuvan mukaan; ennen
    käyttöönottoa verrattu kuvaan rinnakkain.
  - Kultaliuku käyttäjäkoordinaateissa, jotta sävy on yhtenäinen koko linnussa.
  - Peilattu niin, että päät osoittavat ulospäin.
  - Koko: valinnassa 1,4 em, koristeviivassa 24–42 px.
- **Hover (ohje 88):** voimakkuus 0,35 → 0,13 (−8,6 dB), huippu noin −24 dBFS.
  - Hiirtä nopeasti liikuteltaessa soi enintään yksi selausääni 90 ms välein (`Menu.hoverSound()`).
- **Asetusääni (ohje 89):** "Minimalist Button Hover" (lesiakower, Pixabayn lisenssi).
  - Lähde puhdas, 0,74 s, josta varsinainen ääni noin 100 ms.
  - Leikattu 12–150 ms, häivytykset, 30 ms RMS −16 dBFS (+12,1 dB, huippu −7,8).
  - `assets/audio/asetus.wav`, voimakkuus 0,45.
  - Soi, kun grafiikka-asetuksen ruksi muuttuu tai laatupainiketta painetaan, valikossa ja pelin aikana.
  - Testattu Playwrightissa: ruksi ja laatupainike soittavat 138 ms äänen.

## v0.30.17 — Valikon hienosäätö: keskitys, viivat valinnassa, hehkun häivytys

- **Keskitys:** alaotsikko ja koristeviiva olivat logon kankaan levyisiä, ja kankaassa on oikealla varjon tila.
  Lisäksi kirjainväli lisäsi tyhjää viimeisen kirjaimen perään, joten ne näyttivät olevan sivussa.
  - `stoneText()` palauttaa kirjainten näkyvän alueen (`cv.meta`).
  - Alaotsikko ja viiva sijoitetaan sen mukaan (`--lx`, `--lw`), teksti keskitetään, ja kirjainvälin häntä
    tasataan `padding-left: .2em`:llä.
- **Lähemmäs logoa:** kankaan alareunan tyhjä tila (varjo ja reunus) kumotaan negatiivisella marginaalilla
  (`--subtop`), ja väliin jää noin 0,3 kirjainkorkeutta. Rivikorkeus on 1, ja viivan yläväli on pienempi.
- **Linnut viivalla:** linnun runko on piirroksen alaosassa, joten keskitetty kuva näytti roikkuvan. Nyt
  `translateY(-19 %)` vie rungon viivan kohdalle.
- **Valinta:** linnut poistettu painikkeista, tilalle lyhyet kultaviivat molemmin puolin.
  - Viivat häivyttyvät tekstiä kohti (0,85 em, 2 px).
  - Ne kasvavat ja häivyttyvät esiin 0,45 s:ssa.
- **Hehkun häivytys:** lepatusanimaatio ohjasi ennen opacitya ja ohitti siirtymän, joten hehku hyppäsi.
  - Nyt lepatus on transformilla ja `filter: brightness`illä, ja animaatio pyörii jatkuvasti.
  - Opacity häivyttyy 0,5 s:ssa.
  - Mitattu: vanha valinta 1 → 0,37 → 0 ja uusi 0 → 0,63 → 1 (200 / 600 ms).
  - Myös tekstin väri ja hehku vaihtuvat 0,4 s:n siirtymällä.

## v0.30.18 — Kuvatekstit oikeaan yläkulmaan, nuotionhehku ja kipinät

- **Kuvatekstit (ohje 91):** pelivinkkien tilalla yksi nippelitieto kuvasta (`SLIDES[].fact`).
  - Teksti on pienenä ja hillittynä oikeassa yläkulmassa: nimi 10–14 px kultaisella Cinzelillä, tieto
    11–15 px EB Garamond -kursiivilla, peittävyys 0,88 ja leveys enintään 30 vw.
  - Sammon ryöstö: "Mukailee Akseli Gallen-Kallelan maalausta Sammon puolustus (1896): Louhi lentää kotkana
    veneen perään, ja kamppailussa Sampo särkyy mereen."
    - Käyttäjä mainitsi vuoden 1905, mutta maalaus Sammon puolustus on vuodelta 1896. Kerrottu käyttäjälle.
  - Korven nuotio: "Korpinen leiripaikka, jossa tietäjä lämmittelee ja haukka vahtii eväitä. ”Tuli on hyvä renki,
    mutta huono isäntä.”"
- **Hehku (ohje 92):** iso pehmeä oranssi pallo tekstin takana näytti geneeriseltä.
  - Tilalla on matala nuotionhehku tekstin alla: litteä ellipsi, joka häipyy ennen laatikon reunaa, eikä se valu
    viereisille riveille. Se lepattaa pystysuunnassa alhaalta päin.
  - Tekstin oma oranssi hehku on hillitympi.
  - **Kipinät:** valitusta tekstistä nousee kuusi pientä 2 px hiillosta eri tahtiin (2,3–3,4 s): ne kohoavat
    noin 2 em heiluen, pienenevät ja sammuvat. Pelkkää CSS:ää. Häivyttyvät esiin ja pois valinnan mukana, ja
    `prefers-reduced-motion` piilottaa ne.

## v0.30.19 — Saavutukset, kompassi pois, heijastus, tallaus, hyppy, kivet ja taimet

- **Saavutukset (ohje 93):** valikon Kuvastudio vaihtui Saavutukset-sivuun (`src/achievements.js`).
  - Avatut saavutukset tallentuvat selaimeen (`localStorage`, avain `saraja-saavutukset`). Sivulla on lista
    (avatut kultaisina, avauspäivä näkyvissä), laskuri "n / N avattu" ja Nollaa-painike.
  - Ensimmäinen saavutus on "Tervetuloa Sarajaan": "Synnyit maailmaan. Mitään et vielä osaa, mutta hengität jo
    erinomaisesti."
  - Ilmoitus liukuu ruudun yläreunaan 5,2 sekunniksi, ja käyttäjän ääni soi (trimmattu alku, häivytys lopussa,
    huippu −1 dBFS).
  - Laukaisu tapahtuu, kun peliä on pyörinyt 1,5 s peliaikaa. Seinäkelloon sidottu ajastin ehti hitaalla
    laitteella kulua maailman luonnin aikana, ja ilmoitus meni ohi ennen ensimmäistä ruutua.
  - Kompassi poistettiin; paikan nimi siirtyi sen paikalle ja piiloutuu ilmoituksen ajaksi.
- **Veden heijastus (ohje 94):** SSR hyväksyi osuman aina, kun säde oli syvyyspuskurin takana, ja toleranssi kasvoi
  askelpituuden mukana. Puiden takaa kulkeva säde osui siksi puuhun, ja vastarannan puut venyivät haamuiksi järven
  yli.
  - Osumaksi hyväksytään nyt vain pinnan ylitys tämän askeleen aikana (edellinen piste pinnan edessä).
  - Puolitushaun jälkeen tarkistetaan, että löydetty piste on oikeasti pinnalla. Siluetin reunaan päätynyt haku
    hylätään, ja säde jatkaa matkaa.
- **Tallaus (ohje 95):** ruohon tallaus luki ennen pelaajan viimeisimpiä paikkoja, joten kasvi ponnahti pystyyn
  heti, kun jälki vaihtui.
  - Nyt pelaajan ympärillä on 48 m × 48 m tallauskartta (128², tekstuuri), johon jalanjälki leimataan.
  - Jälki pysyy täysin painuneena 1,25 s ja hiipuu sitten 6,5 s:ssa pehmeällä käyrällä. Taipumissuunta
    (kulkusuunta ja sivulle keskeltä poispäin) tallentuu karttaan, joten kasvi nousee samaa reittiä kuin painui.
- **Hyppy (ohje 96):**
  - Välilyönnistä alkaa 0,13 s kyykky: polvet koukkuun, lantio laskee 24 cm, selkä eteen ja kädet heilahtavat
    taakse.
  - Irtoamisessa jalat ojentuvat suoriksi ja nilkat ponnistavat, ja kädet nousevat voimalla ylös. Noin 0,25 s
    kuluttua polvet nousevat ja kädet laskevat eteen; laskussa kädet levenevät tasapainoksi.
  - Lähtönopeus 7,0 m/s (oli 6,4), joten hyppy on noin 1 m korkea.
- **Kivet (ohje 96):** kivellä oli vain sylinterin muotoinen törmäys eikä pintaa. Kiven yli liukui, mutta päälle ei
  voinut laskeutua.
  - Nyt kivellä on kupolipinta, joka vastaa mallia (litistetty ikosaedri, skaalat s ja sy).
  - Päälle laskeudutaan aina, kun jalat ovat pinnan tasalla tai yläpuolella. Kävellen pääsee loivalle osalle
    (kaltevuus alle 45°) ja matalien, alle 0,5 m korkeiden kivien päälle.
  - Jyrkkä kylki on seinä, jota pitkin liu'utaan sivuun. Isot kivet vaativat siis hypyn.
  - Testattu: 1,3 m korkean kiven laelle hypättiin ja sen yli jatkettiin.
- **Taimet (ohje 96):** taimet ja pienet kitumännyt (sy < 0,45) eivät enää törmää. Kaataa niitä voi edelleen.
- **Valikon kuva (ohje 97):** kolmas dia "Metsänhaltijan kuusikko", käytetty alkuperäisenä.
  - Nippelitieto: "Kansanuskon mukaan metsänväki saattoi viedä kulkijan metsänpeittoon: oma koti ei näkynyt,
    vaikka sen vieressä seisoi. Apu löytyi, kun käänsi vaatteensa nurin."
  - Kuvatekstin taakse lisättiin hento tumma varjo, koska teksti hukkui kirkkaan kuvan päälle.

## v0.30.20 — Peiliheijastus, kiihtyvä ponnistus, juoksuloikka, pehmeä tallaus, vaahto

- **Veden heijastus (ohje 98):** kuvasin järven yhdeksästä kulmasta. Kun heijastussäde karkasi ruudun sivureunasta,
  heijastukseen syntyi vino, venynyt haamuvyöhyke puiden runkoja. Tämä on ruutuavaruuden heijastuksen (SSR)
  perusrajoitus: se ei näe mitään ruudun ulkopuolelta, eikä paikkaus poista virhettä kaikista kulmista.
  - Järven pinta on aina tasainen (WATER_LEVEL), joten tilalle tuli peiliheijastus. Maailma piirretään puolella
    resoluutiolla peilikameralla veden alta.
  - Peilikamera on kameran maailmamatriisi peilattuna pinnan yli, ja sen paikallinen y on käännetty
    (determinantti +1, joten pintojen poisto toimii).
  - Vino lähitaso (Lengyel) leikkaa pois kaiken pinnan alapuolisen, kuten järven pohjan.
  - Kokoamisvaiheessa vedenpinnan piste projisoidaan peilikameralla, ja näytettä vääristetään aaltojen
    kallistuksella. Heijastuneen kohteen maailmapiste saadaan peilikuvan syvyydestä, ja sille lasketaan sama sumu
    ja usva kuin suoraan katsottuna (kuljettu matka).
  - Peilikuva piirretään vain, kun vettä näkyy: 8 × 6 säteen ruudukko osuu vedenpintaan kohdassa, jossa maasto on
    pinnan alla. Varjokartta käytetään samalta ruudulta, eikä sitä lasketa uudelleen.
  - Muuten SSR jää varalle. Kevyessä tilassa (mobiili) kumpaakaan ei käytetä.
  - Tulos: haamuvyöhyke hävisi. Puut heijastuvat ruudun reunaan asti, ja pilvetkin näkyvät vedessä.
- **Hyppy (ohje 98):** vauhti tuli liian äkkiä, koska lantio hyppäsi kyykystä suoraan 7 m/s nousuun.
  - Kyykky kestää nyt 0,15 s ja syvenee 27 cm:iin. Sen jälkeen tulee 0,13 s ponnistus jalat maassa: lantio nousee
    kiihtyen (korkeus ~ u², joten nopeus kasvaa tasaisesti noin 4 m/s:iin), ja asento ojentuu kohti irtoamista.
  - Irtoamisnopeus on 5,7 m/s. Nousussa painovoima on 16 (laskussa 25), joten hyppy kaartuu noin 1 m korkeaksi.
- **Juoksuloikka (ohje 98):** yli 4,6 m/s vauhdissa ei pysähdytä kyykkyyn.
  - 0,08 s:n askelponnistuksen jälkeen ukko loikkaa: etujalan polvi nousee eteen, takajalka ojentuu taakse ja
    kädet ovat vastakkain kuin juostessa.
  - Ponnistava jalka valitaan juoksusyklin vaiheesta. Laskussa jalat tulevat alle alastuloa varten.
  - Lähtönopeus on 5,2 m/s, ja loikka kantaa noin 3,5 m.
- **Kasvit (ohje 98):**
  - Ruohon painauma nousi kartassa hetkessä täyteen. Nyt se kasvaa 5,5/s, joten korsi painuu jalan alla noin
    0,2 s:ssa.
  - Pensaat, varvut, sarat ja ruo'ot taipuivat vain pelaajan nykyisestä paikasta ja ponnahtivat pystyyn heti,
    kun pelaaja astui ohi. Nyt ne lukevat tallauskartan alfakanavaa: 1,3 m:n läsnäolo, joka nousee 0,15 s:ssa,
    pysyy 0,3 s ja palaa noin 1,8 s:ssa. Hytkähdys tulee vain taipumisen ja palautumisen aikana.
- **Pikkupuut (ohje 99):** taimilla ja kitumännyillä on omat materiaalit, joissa on sama tallaus ja 0,8–0,85 rad
  taittuma. Kitumännyistä taipuvat vain pienet (pystyskaala < 0,45). Testattu: taimi kallistuu pelaajan alta.
- **Vaahto (ohje 98):**
  - Hajoaminen on osin tasaista (0,984 / askel − 0,0016), joten ohut vaahto katoaa kokonaan 2–3 s:ssa eikä jää
    kellumaan himmeäksi vanaksi.
  - Askeleen vaahtoa on 0,30–0,55 (oli 0,16–0,30), veteen hypätessä 0,95 ja vedestä ponnistaessa 0,45.
  - Pelaajan kuohu piirretään kirkkaampana (enintään 1,25×) ja peittävämpänä (enintään 0,9).

## v0.30.21 — Vain suon pikkukitumännyt taittuvat

- **Ohje 100:** v0.30.19–20 teki myös 2–4 m korkeista kuusentaimista (`taimi`) läpi kuljettavia ja taittuvia.
  Käyttäjä tarkoitti vain suon aivan pieniä kitukasvuisia mäntyjä.
  - Taimet palautettiin: törmäys ja tavalliset kuusimateriaalit takaisin, `sapling*`-materiaalit poistettiin.
  - Kitumänty on läpi kuljettava ja taittuu, jos pystyskaala on alle 0,45. Malli on 5,5 m, joten raja on noin
    2,5 m. Isommat ovat kiinteitä ja jäykkiä.
  - Testattu suolla: pieni kitumänty taittuu ukon alta, viereinen isompi pysyy pystyssä.

## v0.30.22 — Rauhallisempi hyppy, elävä juoksuloikka

- **Paikaltaan hyppy (ohje 101):** se oli yhä liian nopea ja räjähtävä.
  - Kyykky kestää 0,22 s (oli 0,15 s) ja on 30 cm syvä. Ponnistus kestää 0,2 s (oli 0,13 s), joten lantion
    nopeus irtoamishetkellä on noin 3 m/s.
  - Lähtönopeus on 4,9 m/s (oli 5,7 m/s). Hypyssä painovoima on nousussa 12 ja laskussa 20 (oli 16 ja 25), joten
    korkeus on edelleen noin 1 m mutta kaari leijuvampi: nousu 0,41 s, koko lento noin 0,7 s.
  - Kädet laskeutuvat irtoamisasennosta 0,4 s:ssa (oli 0,3 s).
- **Juoksuloikka (ohje 101):** asento oli jäykkä koko lennon.
  - Nyt lento kulkee kolmen avainasennon läpi lentoajan mukaan (0,66 s): ponnistus (etupolvi ylhäällä, takajalka
    ojennettu), saksaus (takajalka koukistuu ja tulee alle, etujalka ojentuu) ja alastulo (etujalka kohti maata).
  - Kädet heilahtavat vastakkain koko ajan.
  - Lähtönopeus on 4,6 m/s, ja loikka on noin 0,9 m korkea.

## v0.30.23 — Juoksuloikka oikeaksi harppaukseksi

- **Ohje 102:** juoksuloikan liike oli liian pieni ja kankea. Uusi malli seuraa oikeaa harppausta kovasta
  juoksusta. Lento kulkee neljän avainasennon läpi lentoajan (0,66 s) mukaan:
  1. **Ponnistus:** tukijalka (se, joka on painalluksen hetkellä juoksusyklin tukivaiheessa) ojentuu suoraksi
     taakse, ja varpaat ojentuvat (reisi +0,8, polvi 0,05). Etupolvi nousee korkealle (reisi −1,45, polvi 1,75).
     Vastakkainen käsi lyö eteen-ylös (−1,95), toinen käsi heilahtaa taakse (+1,05), ja vartalo nojaa eteen.
  2. **Haara-asento (30 %):** etujalka avautuu eteen, ja takajalan kantapää nousee kohti pakaraa.
  3. **Kurotus (72 %):** etujalka ojentuu kohti maata, ja takapolvi heilahtaa koukussa eteen alle. Kädet kääntyvät.
  4. **Alastulo:** asento vastaa juoksusyklin vaihetta 0. Laskeutuessa juoksun vaihe asetetaan siihen, joten
     juoksu jatkuu suoraan oikeasta askeleesta. Alastulon kyykky on vain neljännes.
- Ponnistusjalan valinta oli väärin päin, ja se korjattiin.
- Ponnistus kestää 0,1 s ja liukuu juoksuasennosta suoraan ponnistusasentoon. Vaakavauhti kasvaa 12 %.
- Tarkistettu kuvista kuudesta lennon kohdasta.

## v0.30.24 — Hiipiminen, kroolaus, putoamiset, loikan ajoitus, uusi klikkaus

- **Juoksuloikan heilahdus (ohje 103):** jos välilyönti osui askeleen väärään vaiheeseen, jalat joutuivat 0,1 s:ssa
  kääntymään vastakkaisesta asennosta ponnistukseen.
  - Nyt ponnistusta odotetaan, kunnes tukijalka on askeleen loppupuolella (juoksusyklin vaihe ~0,32). Odotus on
    enintään 0,2 s, ja juoksu jatkuu luonnollisena odotuksen ajan.
  - Sen jälkeen ponnistusasentoon liu'utaan 0,12 s:ssa.
- **Hitaan hypyn kädet (ohje 103):** irtoamisessa ja nousussa kädet ovat kapeammalla (loitonnus 0,14–0,18, oli
  0,4–0,45) ja matalammalla (−1,35…−1,7, oli −1,75…−2,15). Laskussa leveys on 0,42 (oli 0,95).
- **Hiipiminen (ohje 103):** Ctrl tai C kytkee päälle ja pois. Mobiilissa on HIIVI-painike, joka korostuu
  päällä ollessa. Huom: Ctrl+W sulkee selaimen välilehden, joten Ctrl:ta ei kannata pitää pohjassa.
  - Nopeus on 1,45 m/s. Lantio laskee 30 cm, selkä on 0,36 rad eteenpäin, kädet hieman edessä ja pää nostettuna.
  - Oma askelsykli (1,5 m / kierros): reidet heilahtavat koukussa, ja nouseva jalka koukistuu lisää.
  - Juoksu, hyppy ja uinti lopettavat hiipimisen.
- **Kroolaus (ohje 103):** vartalo on vaakatasossa kuten ennenkin, mutta raajat kroolaavat. Käsi kiertää täyden
  kierroksen: veto veden alla pään yli reiteen kyynärpää koukistuen, ja palautus ilman kautta sivulta korkealla
  kyynärpäällä. Kädet ovat vastavaiheessa.
  - Loitonnus tehdään vartalon rintakehän suuntaisen akselin ympäri, koska vartalo on kallistettu.
  - Vartalo kiertyy pituusakselinsa ympäri vetävän käden puolelle (±0,38 rad). Pää nousee, ja katse on eteen.
  - Jalat potkivat kuuden lyönnin potkua nilkat ojennettuina.
  - Tahti on 0,32 + 0,28 × nopeus kierrosta sekunnissa, ja paikallaan vettä polkiessa tahti on hidas.
- **Putoaminen (ohje 103):** pudotuksen korkeus mitataan ilmassa olon korkeimmasta kohdasta.
  - Alle 2,8 m: ei mitään erityistä.
  - 2,8–13 m (kun putoamisnopeus on yli 6 m/s): kädet huitovat ympyrää ja jalat polkevat, kun ukko yrittää
    tulla jaloilleen. Alastulon kyykky on syvä.
  - Yli 13 m: raajat sekoilevat eri tahdeissa, ja vartalo alkaa pyöriä satunnaiseen suuntaan kiihtyen (0,7 s):
    kyljelleen, pää alaspäin ja niin edelleen.
  - Maahan osuessa pyörimiskulmasta valitaan lähin vastaava asento, ja ukko tömähtää selälleen (0,12 s). Hän
    makaa 1,3 s ja nousee kyykyn kautta ylös 0,75 s:ssa. Liikkua ei voi ennen kuin ukko on pystyssä.
  - Vahinko tulee nopeudesta kuten ennen (yli 17 m/s).
  - Testattu: 26 m pudotuksesta huitominen alkoi noin 3 m:n kohdalla ja sekoilu noin 13 m:n kohdalla, minkä
    jälkeen ukko tömähti selälleen ja jäi makaamaan.
- **Klikkausääni (ohje 104):** käyttäjän "Soft plastic click 4".
  - Alun 113 ms hiljaisuus trimmattiin (4 ms esivara, 2 ms häivytys sisään). Jälkisointi jätettiin noin −76 dB:iin
    asti, ja loppuun tuli 80 ms häivytys. Kesto on 0,335 s.
  - Tasoa nostettiin +16,6 dB, jotta voimakkain 30 ms RMS on sama kuin edellisellä painallusäänellä (−15,6 dBFS,
    mitoitettu musiikkiin nähden). Huippu on −2,7 dBFS.

## v0.30.25 — Loikan heiluntabugi korjattu, kumarainen hiiviskely, ragdoll
- **Juoksuloikan heilunta (ohje 105):** v0.30.24:n askelajoitus ei ollut oikea syy. Juoksuloikan ponnistuksessa
  asento otettiin suoraan jaetusta `LEAP`-vakiosta, ja kun etujalka oli vasen (`jumpLead`), sen jalka- ja
  käsitaulukot käännettiin `reverse()`-kutsulla *paikallaan*. Vakio kääntyi siis joka ruudulla edestakaisin, ja
  raajat vaihtoivat puolta 60 kertaa sekunnissa koko ponnistuksen ajan (vika tuli v0.30.23:ssa).
  - Korjaus: asennosta tehdään kopio ennen kääntämistä. Muut `reverse()`-kutsut kohdistuvat jo `mixPose`-kopioihin.
  - Testattu: neljä peräkkäistä ruutua samassa ponnistusvaiheessa antavat saman reisiluun asennon.
- **Hiiviskely (ohje 106):** kuvan mukainen kumarainen hiipiminen.
  - Koko vartalo kallistuu lantiosta 0,32 rad eteen, yläselkä köyristyy lisää ja pää painuu. Reisiin on lisätty
    sama kompensaatio, jotta jalat pysyvät alla ja jalkaterät maan suuntaisina.
  - Olkavarret ovat eteen ja kyynärpäät tiukasti koukussa (1,95 rad), joten kädet ovat rinnan edessä. Ne heiluvat
    vain vähän askeleen tahdissa.
  - Polvet ovat syvemmällä koukussa ja askel on pidempi ja matalampi.
- **Ragdoll (ohje 106):** uusi moduuli `src/ragdoll.js`.
  - Nivelet (21 pistettä: lantio, rinta, kaula, pää, olka-, kyynär- ja rannenivelet, sormien tyvi, lonkat,
    polvet, nilkat ja päkiät) simuloidaan Verlet-integroinnilla 60 Hz:n askelin, ja rajoitteita ratkaistaan
    10 kierrosta.
  - Lantio ja rintakehä ovat jäykkiä kappaleita. Selkä taipuu ja kiertyy rajatusti etäisyysvälien avulla,
    samoin kaula, kyynärpäät, polvet, ranteet ja nilkat. Polvi taipuu vain eteen ja kyynärpää vain taakse.
  - Maaston kanssa on törmäys ja kitka (ei pomppua). Vedessä nukke kelluu ja hidastuu.
  - Luut käännetään pisteiden mukaan: luun suunta on nivelestä seuraavaan, kierto periytyy vanhemmalta, ja
    lantio ja rinta saavat koko asentonsa jäykän kappaleen kannasta.
  - **Kuolema:** hahmo lyyhistyy nukeksi omalla nopeudellaan ja jää maahan herätykseen asti.
  - **Pitkä pudotus:** kun yli 13 m:n pudotuksessa on huidottu 1,1 s, hahmo muuttuu nukeksi, ja pyörimisliike
    jatkuu kulmanopeutena. Iskun vahinko lasketaan nuken lantion nopeudesta samalla kaavalla kuin ennen.
    Nukke makaa vähintään 1,3 s, kunnes se on pysähtynyt (tai enintään 3,5 s). Sen jälkeen hahmo nousee
    1,15 s:ssa: suunta valitaan niin, että nousu on lyhin kierto (selältä jalkojen suuntaan, mahalta pään
    suuntaan), ja asento liukuu nuken asennosta kyykyn kautta seisomaan.
  - Testattu: 32 m pudotuksesta huitominen, ragdoll ilmassa, makaaminen, ylösnousu ja seisominen. Kuolemassa
    nukke lyyhistyy, ja herätyksessä luut palautuvat normaaliksi. Virheitä ei tullut.

## v0.30.26 — Juoksuhypyn nykäisyt pois, vaaniva hiiviskely, vakaa ragdoll, tappavan pudotuksen sotku, uudet valikkokuvat
- **Juoksuhyppy (ohje 107):** mitattiin pelin omalla päivityksellä (Shift+W, välilyönti kahdeksassa eri askelvaiheessa)
  jokaisen luun kääntymä ruutua kohden. Löytyi kolme hyppäystä:
  - Alastulon hetkellä ilma-asennon häivytys vaihtoi loikan asennosta paikaltaan hypyn asentoon. Olkavarsi kääntyi
    yhdessä ruudussa 1,5 rad. Nyt viimeinen ilma-asento jäädytetään ja häivytetään.
  - Juoksusyklin vaihe hypättiin alastulokohtaan vasta maahan osuessa, jolloin hyppäys näkyi häivytyksen alta.
    Nyt vaihe vaihdetaan ponnistuksessa, kun loikan asento peittää sen kokonaan.
  - Loikan alastuloasennon kädet olivat väärin päin juoksusykliin nähden, joten kädet vaihtoivat puolta lennon
    lopussa ja heilahtivat takaisin maassa. Kädet asetettiin juoksusyklin vaiheen 0 asentoon.
  - Lisäksi juoksun kyynärpään lisäkoukistus laskettiin terävöitetystä heilahduksesta, mikä nytkähti
    nollakohdassa. Nyt se lasketaan pehmeästi.
  - Tulos: suurin luun kääntymä alastulossa on 0,35 rad/ruutu, mikä on samaa luokkaa kuin tavallisessa
    juoksuaskeleessa (ennen 1,5).
- **Hiiviskely (ohje 107), uusi toteutus.** Lähteinä hiiviskelyn ja jäljityksen oppaat ("fox walk", polvet
  syvästi koukussa ja paino niiden varassa, vartalo taittuu vyötäröltä) sekä animaatio-ohjeet (polvet eivät
  koskaan suoristu, jalka nousee nopeasti ja laskeutuu hitaasti, päkiä koskettaa ensin).
  - Koko vartalo kallistuu lantiosta 0,42 rad eteen, ja selkä taittuu vielä vähän. Pää on pystyssä ja katse
    eteenpäin.
  - Jalat lasketaan käänteiskinematiikalla jalkaterän paikasta, joten tukijalka pysyy paikallaan maassa eikä
    liu'u. Jalan mitat otetaan mallista.
  - Tukivaihe kestää 64 % syklistä. Jalka laskeutuu päkiältä kantapäälle, ja lopussa kanta nousee.
  - Heilahdusvaiheessa jalka nousee nopeasti 20 cm ja polvi korkealle, sitten se laskeutuu hitaasti varpaat
    alaspäin.
  - Askel on 0,62 m, ja lantio on 27 cm alempana kuin seistessä. Nopeus on 1,2 m/s.
  - Kädet ovat koukussa vyötärön korkeudella edessä ja vähän sivuilla, ja ne liikkuvat vain vähän.
  - Edellisen version kumara asento ei kallistanut lantiota, joten vartalo jäi lähes pystyyn ja pää kenosi
    taaksepäin. Se näkyi filminauhalla, ja sen perusteella asento tehtiin uudelleen.
- **Ragdoll (ohje 107).**
  - **Läpimeno:** lisättiin kapselitörmäykset. Vartalossa on kaksi kapselia, päässä yksi ja kussakin raajan
    osassa omansa. Jokaista paria vastaan, jolla ei ole yhteistä niveltä, haetaan janojen lähimmät pisteet, ja
    korjaus jaetaan päätepisteille.
  - **Oudot suunnat:** lisättiin oikeat nivelrajat.
    - Polvi on sarana, joka taipuu tasossaan 0–2,45 rad.
    - Kyynärpää taipuu 0–2,55 rad vain oikeaan suuntaan.
    - Lonkalla on kartioraja: taakse enintään noin 25°, sivulle noin 46°, sisään 16°.
    - Olkapäällä on raja taakse ja ristiin rinnan yli.
    - Selällä ja kaulalla on kierto- ja taivutusraja: rintakehän ja pään pisteet pysyvät lantion tai rinnan
      kannassa toleranssin sisällä.
  - Uudet rajoitteet aluksi syöttivät nukkeen energiaa: kuolemassa nopeudet olivat sekunteja 20–30 m/s, ja
    nukke riehui. Rajoitteita kokeiltiin yksi kerrallaan pois päältä, ja korjauksiksi tuli:
    - kulmakorjaukset jaetaan nivelen molemmille puolille ja pehmennetään
    - luiden pituudet ratkaistaan viimeisenä
    - kitka lasketaan kerran askelta kohden eikä joka kierroksella
    - nivelkitka: raajojen nopeus koko kehon nopeuteen nähden vaimenee 10 % ruudussa
    - raajojen suhteellinen nopeus rajataan 20 m/s:iin
    - pysähtynyt nukke jäädytetään, jottei pieni tärinä jatku.
  - Nyt kuollut nukke asettuu noin 0,5 s:ssa. Pudotuksessa se kierähtää ja jää makaamaan.
  - Nuken painovoima on 25, sama kuin pelaajalla. Huitomisaika ennen ragdollia lyheni 0,7 s:iin, joten noin 20 m
    pudotus riittää.
- **Tappava pudotus (ohjeet 110–112).** Nuken iskun vahinko on (nopeus − 17) × 5, joten tappava korkeus on
  noin 27 m. Uusi moduuli `src/gore.js`.
  - Nivelrajat pettävät, ja liikealueiden alarajat löystyvät, joten raajat taittuvat myttyyn. Raajat saavat
    sätkäyksen.
  - Veriräjähdys: 340 hiukkasta ja 70 lentävää pisaraa, jotka venyvät lentosuuntaan ja roiskuvat maahan
    läiskiksi.
  - Ruumiin alle leviää 2,5 s:ssa lammikko, jonka ympärillä on roiskeita. Läiskät taipuvat maaston muotoon, ja
    niiden tekstuuri piirretään canvasille (sormimaiset roiskeet, irtopisarat).
  - Seitsemän suolenpätkää (mutkittelevia putkia) ja kuusi lihanpalaa sinkoutuu ympäriinsä. Ne pyörivät,
    pisaroivat lentäessään, läsähtävät, pomppaavat vähän ja jäävät maahan omaan läiskäänsä.
  - Ukon iho ja vaatteet punertuvat. Pudotukselle on oma "läts"-ääni.
  - **Pää irtoaa noin joka kolmannella kerralla.** Pää on kopio hahmosta, josta näkyy vain pää: muut luut on
    kutistettu pisteeksi pään sisään, ja pään luu on liitetty suoraan kopion juureen. Pää lentää omana
    kappaleenaan ja mätkähtää läiskään. Ruumiista jää kaulan tynkä, josta suihkuaa verta 3,5 s.
  - Kuolinruutu tulee 1,6 s viiveellä ja herätys 5,2 s:ssa, jotta sotkun ehtii nähdä. Sotku häipyy minuutissa.
    Herätyksessä luut, pää ja värit palautuvat.
  - Testattu: 45 m pudotus sekä tavallisena että pään irrotessa (filminauhat ja lähikuva irtopäästä).
    Herätyksen jälkeen tila on normaali, eikä virheitä tullut.
- **Valikkokuvat (ohjeet 108–109).**
  - Metsänhaltijan (maahisen) dia korvattiin "Kanteleen soitto" -kuvalla. Nippelitieto: Väinämöisen
    ensimmäinen kantele hauen leukaluusta.
  - Uusi neljäs dia on "Ukko ylijumala". Nippelitieto: ukkosen ja sateen haltija; ukonvaajat ovat maasta
    löytyneitä kivikirveitä.


## v0.30.27 — Ragdollin sätkintä ja pään venyminen korjattu, polviseisonta, jalkaterät, satunnaiset valikkokuvat
- **Ragdollin sätkintä (ohje 113).** Mittaus: luiden kääntymä ruutua kohden 25 m pudotuksessa.
  - Ennen keskiarvo oli 0,61 rad/ruutu ja piikit lähes π: rinnan kehys kääntyili maassa 2–3 ruudun välein
    1,7–2,1 rad.
  - Syy 1: rintakehän ryhmä (rintaranka, kaula, olkapäät) on lähes litteä ja olkapäät melkein suoralla, joten
    etäisyysrajoitteet eivät estäneet kaulaa kiertymästä hartialinjan ympäri.
  - Syy 2: kehyksen akselit (olkapää−kaula ja olkapää−rintaranka) olivat lähes vastakkaiset (pistetulo −0,99),
    joten pienikin värähdys käänsi kehyksen.
  - Korjaus: muodon sovitus (Müller ym.). Ryhmän kierto lepoasennosta haetaan iteratiivisesti kaikista
    pisteistä edellisen ruudun arviosta, eikä se voi kääntyä peilikuvaksi. Pisteet vedetään jäykkään muotoon, ja
    lantion ja rinnan kehykset sekä luut saadaan tästä kierrosta.
  - Raajojen kierto oman akselinsa ympäri seuraa edellisestä ruudusta pienimmällä käännöllä. Ennen se laskettiin
    lyhimmällä kaarella vanhemmasta, mikä hyppäsi esimerkiksi käsien ollessa pään yli. Kierto vanhempaan nähden
    vaimenee kohti nollaa (enintään ±1,2 rad).
  - Jälkeen: keskiarvo 0,105 rad/ruutu. Maassa nukke rauhoittuu noin 0,5 s:ssa (pisteiden liike noin 1 mm/ruutu).
- **Pään venyminen (ohje 113).** Irtopään kopiossa muut luut kutistetaan pään sisään, mutta niiden juuren paikka
  laskettiin kopion juuren koordinaatistossa eikä armatuurin, jonka mittakaava on 0,01. Piste osui jopa 100×
  väärään paikkaan, ja pään verkko venyi sinne.
- **Jalkaterät (ohje 113).** Mittaus: nilkan kulma säären ja jalkaterän välillä (neutraali 66°).
  - Juoksun heilahduksessa kulma oli 112–118°, koska jalkaterän kulma oli määritelty maahan nähden. Kun sääri
    on vaakana takana, varpaat vääntyivät kohti säärtä.
  - Juoksu käyttää nyt nilkkataulukkoa (RUN_ANKLE) säären suhteen, ja hypyn, loikan, uinnin ja putoamisen
    asennot laskettiin uudelleen. Juoksussa kulma on nyt 38–97°.
- **Polviseisonta (ohje 113, kuva 34).**
  - Kun hiipiessä seisoo paikallaan 0,25 s, ukko laskeutuu polvelle.
  - Takareisi on lähes pystyssä, ja polvi on noin 8 cm maasta. Sääri nousee taakse 18°, ja varpaat ovat
    koukussa maata vasten (päkiä 4 cm maasta).
  - Etujalka on käänteiskinematiikalla 44 cm edessä jalkaterä maassa.
  - Vartalo nousee lähes pystyyn (kallistus 0,42 → 0,12), etukäsi on polven päällä ja kaulan kompensaatio
    pienenee.
  - Liikkeelle lähtiessä ukko nousee nopeasti (painon muutos ×9/s).
  - Huomio: jalkaterän luussa (nilkka → päkiä) on valmiiksi noin 23° kallistus alaspäin.
- **Valikko (ohje 114).**
  - Uusi dia "Väinämöisen lähtö". Nippelitieto: Kalevalan loppu, jossa Väinämöinen lähtee vaskiveneellä ja
    jättää kanteleensa kansalle.
  - Diat sekoitetaan pakaksi (Fisher–Yates). Ensimmäinen kuva on satunnainen, ja jokainen nähdään kerran
    kierroksessa. Uusi kierros ei ala samalla kuvalla, johon edellinen päättyi.

## 2026-12-14 — Eläimet: hirvi ja peura (v0.31.0, ohje 115)
- **Lajivalinta.** "Peura" toteutettiin **metsäpeurana** (Rangifer tarandus fennicus). Se on Suomen alkuperäinen
  metsäpeura, sopii muinaiseen Suomeen ja kuuluu kansanrunouteen, toisin kuin myöhemmin tuodut valkohäntäpeurat.
  Ulkonäössä on haarautuvat sarvet ja kulmapiikin lapio, vaalea kaula ja harja, valkoinen peräpeili sekä sorkkanauhat.
- **Mallinnus (Blender 5.3, bpy, `tools/blender/make_animals.py`).**
  - Vartalo tehtiin skin-modifierilla solmuverkosta, jossa jokaisella solmulla on oma leveys ja korkeus. Sen
    päälle tulivat subsurf 2 ja decimate 0,45. Polygoneja on hirvellä noin 3800 ja peuralla noin 2700.
  - Hirven lapiosarvi on parametrinen kupera pinta (solidify), jossa on tylpät reunapiikit. Peuran sarvi on
    kaareva runko, neljä piikkiä ja litteä kulmalapio.
  - Luuranko: lantio, selkä, rinta, kaula ×2, pää, häntä, korvat ja jokaisessa jalassa neljä luuta.
  - Blenderin heat-painotus epäonnistui (90 % vertekseistä jäi ilman painoja), joten tilalle kirjoitettiin oma
    etäisyyspainotus: janaetäisyys luun paksuudella jaettuna, potenssi −4 ja kolme lähintä luuta. Korvat ja
    sarvet painotettiin jäykiksi.
  - Tekstuuri (256 px) maalattiin numpylla tekselikohtaisesta 3D-paikka- ja normaalikartasta. Käytössä ovat
    aluesäännöt (kyttyrä, sukat, kuono, peräpeili jne.), virtaava karvakohina ja rajattu paletti.
    Suodatuksena Nearest, jotta jälki pysyy pikselitaiteena.
- **Animaatio (`src/animals.js`).**
  - Askellus on proseduraalinen: kolme askellajia vaiheineen (käynti, ravi, laukka), jotka sekoitetaan nopeuden
    mukaan. Jokaiselle jalalle lasketaan olka- tai lonkkakulma, polvi tai kinner ja sorkka.
  - Päälle tulevat keinunta, selän jousto laukassa, laidunnus (pää maahan), korvien värähtely ja kuulostelu sekä
    häntä pystyyn paossa.
  - Tarkistettiin erillisellä katselimella sivukuvasarjoina: hirven käynti 1,25 m/s ja ravi 5,5 m/s, peuran
    laukka 10 m/s.
- **Havaitseminen.**
  - Kuuloetäisyys riippuu pelaajan nopeudesta: juoksu (yli 5 m/s) 42 m, kävely (yli 2,6 m/s) 30 m, hidas liike
    19 m, hiipiminen 6 m ja paikallaan hiipiminen 2,5 m.
  - Näkö on 2,1 radiaanin kartio pään suuntaan. Laidunnus heikentää sitä 45 % ja yö 45 %, ja hiipiminen kertoo
    sen 0,42:lla (paikallaan 0,28).
  - Tietoisuus (0–1,2) kasvaa sitä nopeammin, mitä lähempänä pelaaja on, ja ylittäessään 1 eläin on "nähnyt"
    pelaajan. Lähellä oleva lauman jäsen hälyttää muut.
  - Simulaatiossa pelaaja lähestyi laiduntavaa eläintä 60 m:stä:

    | Tapa | Hirvi edestä | Hirvi takaa | Peura edestä | Peura takaa |
    |---|---|---|---|---|
    | Juoksu | 23 m | 23 m | 31 m | 31 m |
    | Kävely | 19 m | 19 m | 26 m | 25 m |
    | Hiipiminen | 6,4 m | 2,7 m | 8,0 m | 4,0 m |
- **Esiintyminen.**
  - Eläimiä syntyy vain havu- ja aarnimetsään, ei aloitusalueelle eikä veteen. Ne syntyvät 70–130 m:n päähän
    2,5 s välein, ja niitä on enintään 9. Yli 200 m:n päässä olevat poistetaan.
  - Eläimet väistävät vettä ja jyrkänteitä, kiertävät kiviä ja tönivät pelaajaa.
- **Kehittäjävalikko.** F2 → "Kutsu hirvi", "Kutsu peuroja" ja "Poista eläimet". Kutsutut eläimet ilmestyvät
  18 m pelaajan eteen biomista riippumatta.

## 2026-12-14 — Koivu, kanto, maapuu ja rantakivikot (v0.31.1, ohje 116)
- **Koivu (Blender, `make_trees.py` → `birch`).**
  - Runko on 12-osainen ja 10-kulmainen, ja sen UV kattaa koko korkeuden (v 0..1, u 0..0,5).
  - Uusi tekstuuri `birchTrunkTexture` (64×256):
    - Vasen puolisko on runko: tyvellä 10–23 % korkeudesta tummaa uurteista kaarnaa (repaleinen raja kohinasta),
      ja sen yllä valkoista tuohta, jossa on lentisellejä, mustia oksanarpikolmioita ja vaaleanpunertavia
      kuoriutuvia suikaleita.
    - Oikea puolisko on harmaampi oksakuori.
  - 15 pääoksaa kultaisen kulman välein. Ne nousevat ensin jyrkästi (sin-kaari) ja painuvat sitten kärjestä
    (−t²·²).
  - Lehvästö on lehtimöykkyjä: kolme ristikkäistä korttia, joista yksi on loiva. Uusi `birchLeafCardTexture`
    (256×128, kaksi muunnelmaa) koostuu ympyröiden unionista. Siinä on noin 900 lehtiehdokasta, jotka
    harvenevat reunoja kohti, ja yhdeksän riippuvaa varpua. Lehdet piirretään valaistusjärjestyksessä:
    tummat ensin, vaaleat päälle.
  - Kolmioita on 1848, kaukomallissa 692.
- **Kanto (`kanto`).** Yksi yhtenäinen pinta, jossa viisi juurenniskaa (gaussiset lohkot) sulautuu runkoon.
  Katkaisupinta on vino (0,53–0,63 m) ja toisella reunalla on säleharja. Sammal on omana osanaan
  (`moss`-materiaali). Uusi katkaisupintatekstuuri.
- **Maapuu (`lahopuu`, uusi glb).** 7 m runko, tyvi +X ja latva −X, säde 0,36 → 0,27. Mallissa on yhdeksän
  oksantynkää, yläpinnan sammalkaistale, tyven vuosirenkaat ja latvan repeytynyt murtuma. Aiemmin
  maapuu oli lieriö (`makeLog`).
- **Törmäykset (`world.js` `solidAt`, `rocksAt`).** Kiven kupolipinta yleistettiin kiinteiksi esineiksi:
  - Kanto on pystylieriö (säde 0,33·s, yläpinta mallin mitoista). Sen päälle voi astua vain, jos se on alle
    0,2 m jalkojen yläpuolella.
  - Maapuu on kapseli tyvestä latvaan (kapenee 25 %). Kylki on seinä (kaltevuus > 1) ja yläpinta kävely-
    pintaa. Hakusäteenä toimii `qr`, joka on rungon puolipituus.
  - Seinää pitkin liu'utaan sen normaalin mukaan (maapuulla kohtisuoraan runkoa vastaan).
  - Testit pelissä:
    - Kantoa (yläpinta 0,40 m maasta) päin kävely pysähtyy 0,64 m:n päähän keskeltä. Hypyllä noustaan
      päälle (0,41 m) ja kävellään toiselta puolelta alas.
    - Maapuuta (yläpinta 0,66 m) päin kävely pysähtyy 0,64 m:n päähän keskilinjasta. Hyppy (1,04 m) vie
      yli, ja yläpinnalle voi laskeutua.
  - Eläimet kiertävät kannot ja astuvat maapuiden yli.
- **Rantakivikko.**
  - Rantavyöhykkeellä on oma kohina, joka valitsee kivikkokohdat. Kivikoita tulee vain sinne, missä ei ole
    ruovikkoa (tiheys < 0,45), korkeudelle −0,45…+0,4 m. Todennäköisyys kasvaa rannan loivuuden mukaan
    (normaali y 0,9 → 0,98).
  - `rantakivikko` on koriste, jonka yli kävellään. Siinä on 26 tiiviisti ladottua kiveä hylkäysotannalla
    1,15 m säteellä: isot keskellä, pienet väleissä, kahdeksan sävyä ja litteät muodot.
  - Noin 16 % kohdista saa ison `rantakiven` (s 0,32–0,7). Se on kupolitörmäyksellinen ja louhittava, ja
    sen materiaalissa ei ole sammalta.
  - Huomio: verteksivärit ovat lineaarisia, joten tummat heksasävyt (#9a…) tummensivat kivet lähes mustiksi
    tekstuuriin kerrottuna. Sävyt nostettiin #d8d4cc-tasolle.

## 2026-12-14 — Kirves pois (v0.31.2, ohje 117)
- Kirves poistettiin kummastakin hahmomallista (`player.js`: fotoskannattu hahmo ja palikkavaramalli).
  Iskuanimaatio ja lyönnin toiminta säilyivät ennallaan. Tarkistettu kuvakaappauksella levossa ja iskussa,
  eikä konsolissa ollut virheitä.
- Käyttöliittymään ei koskettu, koska uusi inventaario ja elinvoimapalkit tulevat seuraavaksi (ohje 117).

## 2026-12-14 — Kääntyminen lyöntiin (v0.31.3, ohje 118)
- Ennen lyönti asetti `facing`-kulman kameran suuntaan hetkessä. Nyt lyönti tallentaa tavoitesuunnan
  (`swingDir`), ja iskun aikana suunta kääntyy sitä kohti.
  - Nopeus on verrannollinen jäljellä olevaan kulmaan (×20/s) ja enintään 19 rad/s.
  - Osumahetkellä (0,2 s) suunta asetetaan täsmälleen tavoitteeseen.
- Jäljellä oleva käännös (`swingTurn`) kiertää selkää (0,3 ja 0,35) ja kaulaa (0,35) pystyakselin ympäri,
  enintään ±1,1 rad, joten ylävartalo ja pää johtavat liikettä.
- Mittaus kiinteällä 1/60 s askeleella, 150°:n käännös: 0,32 → 0,95 → 1,58 → 2,13 → 2,39 → 2,51 → 2,60 rad.
  Käännös kestää noin 12 ruutua (0,2 s), eikä osumahetkellä ole näkyvää hyppäystä (0,06 rad).

## 2026-12-14 — Uusi GUI (v0.32.0, ohjeet 118–119)
- Uusi moduuli `src/hud.js` (`PixelHud`). Vanhat CSS-palkit ja hotbar poistettiin (`index.html`, `ui.js`).
- Ensimmäinen versio piirsi 3×5-pikselifontilla ja 2× skaalauksella. Käyttäjän mielestä se oli liian
  matalaresoluutioinen (ohje 119), joten renderöijä kirjoitettiin uudelleen:
  - Kaikki piirretään proseduraalisesti pikseli kerrallaan näytön CSS-tarkkuudella. K on pikseliä per
    suunnitteluyksikkö: työpöydällä 2, yli 2200 px leveällä näytöllä 3 ja kosketusnäytöllä 1,5–2.
  - Pinnoille lasketaan korkeuskenttä, siitä normaali ja Lambert- ja Blinn-valaistus valolla vasemmalta ylhäältä.
  - Materiaalit: pronssi (fbm-kulumaa ja patinaa painaumissa), tervattu mänty (syyt, lustot ja oksankohdat)
    sekä lautanauha (säieteksti).
  - Soljen symbolit ovat etäisyyskenttiä: tursaansydän janoista ja kulmasilmukoista, hirvi monikulmiosta
    ja jalkakapseleista.
  - Neste piirretään putkena, jossa on pyöreyden sävy, aaltoileva kohina, kiiltoaalto, meniski, kuplat
    (kestävyys) ja lasin heijastus.
  - Ikonit (puu, kivi, mustikka, lakka) ovat 16-yksikköisiä valaistuja muotoja.
  - Tekstit (numerot ja määrät) piirretään Cinzel-fontilla ja tummalla ääriviivalla.
- Staattinen pohja (kehykset, soljet ja kierukkanauha) piirretään vain kun skaala muuttuu. Täytöt piirretään
  enintään 30 kertaa sekunnissa: noin 0,6–0,9 ms per piirto. Pikavalikko piirretään vain muutoksen sattuessa
  (noin 2,5 ms).
- Kosketus: `#touch`-kerros on HUDin päällä, joten pikavalikon napautus tarkistetaan sen `pointerdown`-
  käsittelijässä (`hud.slotAt`). Testattu: napautus ruutuun 5 valitsi indeksin 4.
- Tarkistettu kuvakaappauksin työpöydällä (1280×720), mobiilissa (844×390) sekä osuman ja matalan
  elinvoiman tilassa. Konsolissa ei ollut virheitä.

## 2026-12-14 — HUD:n hionta (v0.32.1, ohje 120)
- Kestävyysrivi sai saman geometrian kuin elinvoimarivi (r 11, x 20–140, korkeus 15). Kierukkanauha
  siirtyi sen alle.
- Tarkkuus: erotettiin CSS-koko K ja piirtotarkkuus P = K · min(2, devicePixelRatio), enintään 4. Kun
  devicePixelRatio on 1, kuva on ennallaan. Tarkalla näytöllä yksityiskohdat ovat todellisia laitepikseleitä.
- Neste piirretään nyt suoraan pikselipuskuriin ilman funktiokutsua per pikseli.
  - Pinnan kohina luetaan valmiiksi lasketusta, x-suunnassa jaksollisesta fbm-taulukosta (`pfbm`).
    Taulukko on 48 yksikköä leveä, ja sitä vieritetään kahdella nopeudella.
  - Ensimmäinen yritys korvasi kohinan siniaalloilla, mutta niistä tuli toistuva palmikkokuvio, joten
    palattiin kohinaan.
  - Täytön piirto vie nyt noin 0,3 ms (ennen 0,75 ms).
- Pikavalikko:
  - Narut poistettiin. Ruutujen pohja on läpikuultava (alfa noin 0,36–0,46), ja reunan paksuus on 0,85
    yksikköä (valittu: pronssi, 1,1).
  - Ikonit ovat 18 yksikköä 22 yksikön ruudussa, ja niissä on canvas-varjo.
- Tarkistettu kuvakaappauksin, kun devicePixelRatio on 1 ja 2 (1280×720) sekä mobiilissa 3 (844×390).
  Kosketusvalinta toimii yhä, eikä konsolissa ollut virheitä.

## 2026-12-14 — Palkkeihin lisää pikselitaidetta (v0.32.2, ohje 121)
- Palkeille oma piirtotarkkuus `PV = K` (taidepikseli = CSS-pikseli). Pikavalikko käyttää yhä tarkkuutta
  `P = K · dpr`.
- Uusi `pixelize()`:
  - Porrastaa värit 22 sävyn välein 4×4-Bayer-rasterilla.
  - Kovat reunat: alfa < 128 → 0, muuten 255.
  - Ajetaan pohjalle kerran ja täyttöalueille joka piirrolla. Lisäkustannus on mitätön (täyttö yhteensä
    noin 0,37 ms).
  - Soljen varjo rasteroidaan suoraan Bayer-kynnyksellä, joten se ei muutu kovareunaiseksi mustaksi
    läikäksi.
- Kokeiltiin myös kaksinkertaista taidepikseliä (`PV = K/2`). Teksti "64 / 100" hajosi ja soljen symbolit
  menettivät muotonsa (sama ongelma kuin ohjeessa 119), joten se hylättiin.
- Tarkistettu kuvakaappauksin, kun devicePixelRatio on 1 ja 2 sekä mobiilissa 3. Konsolissa ei ollut virheitä.

## 2026-12-14 — Inventaario ja valmistus (v0.33.0, ohjeet 122–123)
- `src/inventory.js` (uusi):
  - `Inventory` ja sen paikat `slots[32]`: 0–7 on pikavalikko, 8–31 reppu. Paikka on joko `{k, n}` tai null.
  - Pinokoot tulevat `ITEMS`-taulukosta. Lisäys täyttää ensin vajaat pinot ja sitten tyhjät paikat
    pikavalikosta alkaen. Poisto ottaa ensin repusta ja vasta sitten pikavalikosta.
  - Muut metodit: `move` (siirto, pinoutus tai vaihto), `quick` (Shift-pikasiirto), `takeAt`.
  - `canCraft` simuloi valmistuksen kopiolla: aineet otetaan ensin ja tarkistetaan, mahtuuko tulos.
  - `RECIPES` sisältää neljä reseptiä puusta ja kivestä.
  - Tallennusmuoto on `{slots:[[k,n]|0]}`. Vanha `{puu,kivi,...}`-muoto muunnetaan latauksessa.
- `src/invui.js` (uusi):
  - Pohja piirretään canvasille samalla pikselitaidetekniikalla kuin palkit (`hud.js` vie nyt
    apufunktionsa). Pohja koostuu nahasta (fbm-laikut, huokoset, rypyt ja pyöristetty reuna), ommelkatkoviivoista,
    pronssiheloista niitteineen, tuohinauhoista ja ruutujen syvennyksistä.
  - Esineet, numerot, reseptit ja nappi ovat DOM-elementtejä pohjan päällä. Animaatiot tehdään CSS:llä:
    `invPop` 0,28 s ylitysliikkeellä ja `invFlick` 1,15 s kirkkaus ja hehku.
  - Osoitinlogiikka: painallus ja irrotus alle 5 px:n liikkeellä on napsautus, eli valinta tai vienti.
    Pidempi liike aloittaa raahauksen haamukuvalla. Pudotus ruudukon ulkopuolelle palauttaa esineen.
    Sama logiikka toimii kosketuksella.
- `main.js`:
  - `toggleInventory`: avattaessa osoitinlukko vapautetaan, eikä `onLockChange` silloin tauota peliä.
    Suljettaessa lukko pyydetään takaisin.
  - Pelaaja päivitetään `NULL_INPUT`-syötteellä, eli ukko seisoo, mutta hiidet, eläimet ja aika jatkuvat.
  - Kuolema tai tauko sulkee repun.
  - Keräys tapahtuu `gain()`-metodin kautta, ja täysi reppu ilmoitetaan.
  - Syöminen, nuotio ja kuoleman marjamenetys käyttävät `count`/`remove`-metodeja.
- Palkit: `PV = K · 0,8` (kosketusnäytöllä 0,85). Fontti on 7,2 yksikköä, kuitenkin vähintään 9 px.
- Uudet ikonit `hud.js`:ään: kivikirves, nuija, vasara ja puunuoli. Niissä on varren putkivarjostus,
  kivipäiden fasetit ja sidonnat.
- Testattu Playwrightilla työpöydällä:
  - Napsautussiirto, raahaus (myös haamukuva ja himmennetty lähde), Shift-pikasiirto ja valmistus toimivat.
    Kivikirveen valmistus vähensi 3 puuta ja 2 kiveä.
  - Tab avaa ja sulkee ikkunan.
- Testattu mobiilissa (844×390, devicePixelRatio 2): REPPU-nappi avaa, napautus ja napautus siirtää ja ✕ sulkee.
- Konsolissa ei ollut virheitä.

## 2026-12-14 — Iso inventaarioikkuna, hahmon esikatselu ja joutilaat liikkeet (v0.34.0, ohjeet 124–127)
- Palaute: inventaario oli liian pieni ja siinä oli "AI slop" -henkeä. Itsekritiikkinä tunnistettiin
  koristeet ilman tehtävää (ommel joka reunalla, metallikulmat), kultaliukuvärit ja hehkut, tasainen
  marmorinahka sekä puuttuva hierarkia.
- Ensimmäinen uusi rakenne oli vuota mäntykehyksessä. Siinä oli nahkanauhoitus ja tuohilaput sekä varustepaikat
  siluetteineen hahmon ympärillä. Käyttäjän mielestä varustepaikat olivat liian Minecraft-kopio, eikä nahka
  ja puu sopineet Kalevala-tyyliin (ohje 127).
- Lopullinen ratkaisu on pelkkä tummunut puu: vaakalankut tapitettu kehykseen ja jiiratut kulmat. Ainoa
  koriste on kolmiolovikoristelu kehyksessä. Se on muinaissuomalaisen puukäsityön tunnusmerkki: kolmiot
  vuorottelevat, ja kullakin on kolme viistopintaa, joiden normaalit lasketaan lähimmästä reunasta.
- Hahmo seisoo kaarisyvennyksessä. Aukko on kaaren SDF:llä maskattu läpinäkyvä alue canvasissa, ja
  esikatselu piirretään sen suorakulmaiseen rajaukseen.
- Ensimmäinen versio tehtiin omalla pikselifontilla ja 2 px:n taidepikseleillä. Käyttäjä koki sen liian
  Minecraftiksi (ohje 126), joten pohja maalataan nyt näytön tarkkuudella ilman rasterointia ja tekstit
  ovat DOM-tekstiä: otsikot Cinzel ja leipäteksti EB Garamond. `src/pixfont.js` jäi käyttämättä, joten se
  poistettiin.
- Esikatselu:
  - Malli on kerroksilla 0 ja 5. Esikatselukameran kerros on 5, joten myös valot (kolme suunnattua ja
    puolipallovalo) suodattuvat kerroksen mukaan, eikä aurinko tai varjokartta vaikuta.
  - Sumu poistetaan piirron ajaksi.
  - Aukon reunassa on pehmeä varjo, joka maalataan canvasin alfaan.
- Joutilaat liikkeet (`player.js`):
  - Riggauksessa on silmä- ja luomiluut. Silmät hyppäävät 0,3–2,2 s välein ja johtavat pään katsetta, ja
    luomet räpsähtävät 2–6 s välein.
  - Toiminnot alkavat 5 s joutilaisuuden jälkeen 10–20 s välein: kummastunut vilkuilu (avainkohdat:
    sivulle, toiselle sivulle pää kallellaan, takaisin) tai rapsutus (vasen kyynärvarsi eteen, oikea
    käsi hieroo).
- Suorituskyky: täyden tarkkuuden pohja on noin 1,2 M pikseliä (swiftshaderilla noin 2 s). Siksi se
  valmistellaan 6 ms:n paloissa pelin alussa.

## 2026-12-14 — Gladiator-tyylinen inventaario, tumma + pronssi (v0.35.0, ohje 128)

- Käyttäjä koki v0.34:n tumman puuikkunan mobiilipelimäiseksi ja halusi saman hennon pikselitaiteen kuin
  palkeissa. Kysymyksiin valittiin Gladiator-asettelu ja tumma + pronssi -materiaali.
- Mitoitus: koko näkymä on 480 × 270 yksikköä. Skaalaus `sc` valitaan niin, että näkymä täyttää ruudun.
  Taidepikseli on yksi CSS-pikseli (`PV = sc`), ja Bayer-rasterointi (`pixelize`, alfa säilyy) porrastaa
  värit kuten palkeissa.
- Paneelit:
  - Savuinen pohja (alfa 0,84, fbm-kerrokset) ja 1 px:n pronssireuna (`bronzeCol`) tummien
    erotinviivojen välissä.
  - Kulmissa vinoneliö, kaksi vartta ja varsien päissä pienet vinoneliöt.
  - Pohja maalataan generaattoreina, joten taustavalmistelu pilkkoo työn 6 ms:n paloihin.
- Himmennys ja hahmo: `renderPreview` piirtää WebGL:llä koko ruudun shaderineliön. Siinä ovat
  himmennys, vinjetti (peittävyys 0,66–0,92), lämmin hehku hahmon takana ja varjo jalkoihin. Sen päälle hahmo piirretään
  syvyyspuskurin tyhjennyksen jälkeen omalla kameralla ja omilla valoilla (kerros 5).
- Testissä löytyneet viat ja korjaukset:
  - Yleinen `.panel`-tyyli (tausta ja puureuna) vuoti inventaarion juurielementtiin ja teki ruudun
    reunaan kehyksen. Se nollataan `#inv .panel` -säännöllä.
  - Pelin HUD näkyi repun läpi: päivä-teksti meni mobiilissa välilehtien päälle, ja palkit ja
    näppäinohjeet menivät paneelien päälle. `body.inv-open` piilottaa nyt ne ja kosketusnapit.
  - Esinetietojen tyhjä kuvakeruutu peitti ohjetekstin. Nimi ja laji ovat nyt laatikossa, jonka
    vähimmäiskorkeus on kuvakkeen korkeus.
  - Mobiilissa fonttien alarajat olivat liian suuria (12–13 px), ja korttien teksti valui yli. Alarajat
    ovat nyt 9–11,5 px, ja seitakortit ovat 180 yksikköä korkeita.
  - Kun `.panel`-vuoto korjattiin, selvisi, että shaderin himmennys oli liian heikko (keskellä alfa noin
    0,3). Mitattu ruudun keskikirkkaus: ilman himmennystä 79, nyt 34.

## 2026-12-14 — Kehys hahmolle (v0.35.1, ohje 129)

- `panel()` sai `fill`-parametrin. Ilman täyttöä piirretään vain reuna ja kulmakoristeet. Ylä- ja
  alareunan keskellä on pieni vinoneliö, ja sisäreunalla on alfavarjo (0,42 → 0 noin 9 yksikössä), joten
  sisus jää läpinäkyväksi.
- Näkymän alue `VIEW` on nyt {156, 30, 324, 236}, samalla korkeudella kuin sivupaneelit. Hahmo
  piirretään tämän suorakulmion sisään.
- Testissä löytyi vika: `layout()` muuttaa canvasin kokoa, mikä tyhjentää sen, mutta pohjaa ei maalattu
  uudelleen, joten ikkunan koon muutos repun ollessa auki pyyhki pohjan. Korjattu: `layout()` maalaa
  nykyisen sivun, kun reppu on auki.

## 2026-12-14 — Kalevalaista pikselitaidetta ja isompi sulkemisnappi (v0.35.2, ohje 130)

- Käyttäjän toive oli vähän lisää pikselitaidetta, mutta hillitysti. Siksi koristeita on vain kolmessa
  kohdassa:
  - Hannunvaakuna on pikselisprite (13 × 13; pienillä ruuduilla 7 × 7), ja `rule(..., knot)` piirtää sen
    viivan keskelle.
    - Viiva katkeaa merkin kohdalla. Merkissä on tumma 1 pikselin reunus ja pieni varjo oikealle alas,
      ja yläosa on kirkkaampi kuin valo ylhäältä.
    - Kun `PV > 2.4`, merkin yksi pikseli on 2 CSS-pikseliä, koska 13 px:n merkki hukkui 1600 px:n
      näkymässä.
  - Rombiketju on rombien ääriviivoja 6 px:n välein paneelin alareunassa. Ketju keskitetään ja rajataan
    kokonaisiin rombeihin, jottei päihin jää katkenneita rombeja.
  - Sulkemisnappi (`closeBtn`) on maalattu vinoneliö, säde `max(9, 4·PV)` px. DOM-elementti on
    läpinäkyvä 22 × 18 yksikön osuma-alue. Vanha ×-merkki oli Cinzel-fontin glyfi, joka oli
    otsikkokoossakin vain muutaman pikselin kokoinen.
- Tarkistus mobiilikuvasta: iso merkki osui ensin VALMISTUS-otsikon alareunaan. Pieni versio korjasi tämän.

## 2026-12-14 — Pienemmät palkit, kudottu tekstuuri ja repun äänet (v0.36.0, ohjeet 131–133)

- Palkit:
  - `PV = K·0.6` (kosketusnäytöllä 0,66), ennen 0,8 / 0,85. Mitattu leveys: tietokone 227 → 170 px,
    puhelin 181 → 141 px.
  - Hehkun lähteet poistettiin: liikkuva kiiltoaalto (`sh`-raita) ja lasin kiiltoviiru (0,34 + 0,12 →
    0,08). Lisäksi nesteen sylinterivalaistus on hieman tummempi ja meniski hennompi.
  - DOM-numero `span.hpnum` poistettiin.
- Kudottu tekstuuri:
  - Toimikassidos: `(X + Y) mod 4`, lanka 1 tai 2 px. Jokaisella loimi- ja kudelangalla on oma sävynsä
    (`hash`).
  - Sävyero lisätään eikä kerrota, koska tumma pohja (arvot 10–31) hukkui Bayer-rasterointiin, kun ero
    oli kerroin.
  - Raanuraidat ovat 7–14 lankariviä alareunasta: punamulta ja okra, sekoitus 0,6.
- Äänet:
  - Maailman äänille tehtiin väylä `worldF` (alipäästösuodin) → `worldG` → master. `tone`- ja
    `noise`-äänet menevät `this.out`-väylään. Käyttöliittymä soittaa `asUi(fn)`:llä ohi suotimen.
  - `setMuffle(on)` liu'uttaa suotimen 20 kHz ↔ 520 Hz ja vahvistuksen 1 ↔ 0,55 (aikavakio 0,09 s / 0,18 s).
  - `main.isUiOpen()` = reppu auki tai `openUis`-joukossa jotain. Tulevat arkku ja työpöytä lisäävät
    itsensä joukkoon.
  - Testi: repun ollessa auki suotimen taajuus on 520 Hz, ja suljettaessa se palaa 20 kHz:iin.
- Repun äänitiedostot:
  - Käyttäjän ääni leikattiin kahtia `ffmpeg`:llä: rapina 0,10–0,82 s → `reppu_auki.mp3` (huippu
    −16,5 dBFS) ja vetoketju 0,84–1,45 s → `reppu_kiinni.mp3` (huippu −8,4 dBFS). Molemmat ovat monoja,
    96 kbit/s, ja päissä on lyhyet häivytykset.
  - Voimakkuudet 0,67 / 0,42 masterin 0,5 kanssa antavat huipuiksi noin −26 / −22 dBFS. Valikon
    klikkauksen huippu on noin −16 dBFS.
  - Repun leijutus- ja painallusäänet ovat `naps` ja `klikkaus` päävalikon voimakkuuksilla. `naps` soi
    enintään 90 ms välein, ja vain jos ruudussa on esine.

## 2026-12-14 — Näppäinvihjeet tilanteen mukaan, tiedotteet pois (v0.36.1, ohjeet 134–136)

- Ohjetta 131 ("pientä tekstiä palkin takana") tulkittiin väärin elinvoiman numeroksi. Käyttäjä tarkoitti
  palkkien yläpuolelle tulleita tiedotteita (`#toasts`) ja tilariviä (`#status`). Numero palautettiin
  (fontti vähintään 10 px pienemmissä palkeissa). Tiedotteet ja tilarivi piilotetaan CSS:llä, mutta
  `ui.toast()` jää paikalleen, jotta kutsujia ei tarvitse muuttaa.
- Kokeilin ensin tiedotteiden siirtämistä ylös keskelle. Käyttäjä sanoi, ettei niitä tarvita, joten
  siirto peruttiin.
- Näppäinvihjeet (`ui.keyHints`):
  - `main.js` kokoaa joka ruutu listan `[toiminto, näppäin]` tilanteen mukaan (kohde, hiiviminen, uinti,
    marjat, nuotion aineet, laulu). DOM päivitetään vain, kun lista muuttuu, ja uusi rivi saa
    `khIn`-animaation.
  - Hiiren vasen on pieni SVG-hiiri, jonka vasen puoli on täytetty.
  - Hiiren oikealla ei ole pelissä toimintoa (se kääntää kameraa vapaalla osoittimella), joten
    "Torju"-riviä ei tehty.
  - Kosketusnäytöllä vihjeet ovat piilossa kuten ennenkin: siellä ovat napit.

## 2026-12-14 — Alkuvideo, latausnäyttö, risut ja pikkukivet, lakka ja keko, tympääntyminen (v0.37.0, ohjeet 137–141)

- Hiukkaset: siitepöly (`main.js`) ja tuulen pöly (`updateWind`) vain biomeissa AARNI ja SUO.
- Valikon äänet: `MENU_VOL.hover` 0,07 ja `press` 0,24.
- Lakka (`make_trees.py lakka`, 1783 kolmiota):
  - 3 marjallista ja 1 lehtikasvi
  - varsi 5-kulmainen putki, lehti 3×3-ruudukko koko tekstuurin yli, kupera ja ruodillinen
  - marja on ydin ja 18 pientä luumarjaa, alla 5 verholehteä
  - Uudet tekstuurit `cloudberryLeafTexture` (munuaismainen, 5 liuskaa, sahalaita, ryppyjä, kellastuvat reunat) ja `cloudberryTexture`.
  - Varren materiaali on oma `cloudberryStem`; aiemmin varsi käytti marjan oranssia.
- Keko (`make_trees.py keko`, 1432 kolmiota):
  - profiili `z=H*(1-t²)^1.7`, jossa reuna liukuu maahan; aiempi helma näytti lierihatulta
  - 7 kumpua ja 34 risua omana materiaalinaan
  - Mittakaava 0,8–1,2, aiemmin isompi. Tekstuurissa on hillitymmät neulaset.
- Mättäät ja keot syntyvät vain, kun maan normaali y ≥ 0,96.
- Tympääntyminen (`player.js`):
  - kolmas `rp.act`-toiminto (`bored`, 7,6 s, todennäköisyys noin 1/3)
  - Kädet puuskaan: olkavarret eteen ja kyynärvarret koukkuun vaakaan ja ristiin. Kulmat haettiin kuvakaappauksista edestä ja sivulta, kunnes kyynärvarret eivät enää menneet rintakehän sisään.
  - Oikea jalkaterä naputtaa (2,3 Hz) kahdessa jaksossa.
  - Pää ja silmät nousevat taivaalle kahdesti; paino on vasemmalla jalalla.
- Risut ja pikkukivet:
  - `risu` on Blender-malli (176 kolmiota): makaava kuiva oksa, jossa on 4 sivuhaaraa.
  - `pikkukivi` on proseduraalinen litteä kivi `makePebble`.
  - Molemmilla on `pick`, joten ne käyttävät marjojen poimintaa (E).
  - Rantakivikon vierelle syntyy 45 %:n todennäköisyydellä irtokivi.
  - Uusi esine `risu`, jolla on oma ikoni. Kirveen ja vasaran resepteissä puu vaihtui risuiksi.
- Alkuvideo (`assets/video/intro.mp4`):
  - Käyttäjän video (1080p, 60 s, 23,7 Mt, ei ääntä) koodattiin uudelleen: `setpts=PTS/1.3`, 24 fps, x264 crf 29. Tulos on 46 s ja 1,7 Mt.
  - Video upotetaan binäärinä ja toistetaan blob-URL:lla.
  - Ohitus tarttuu `pointerdown`- ja `keydown`-tapahtumiin capture-vaiheessa, joten Esc ei avaa muuta.
  - Pelin piirto ohitetaan, kun video peittää ruudun.
  - Osoitin lukitaan heräämisen jälkeen vain, jos käyttäjän ele on vielä voimassa (`navigator.userActivation`). Muuten epäonnistunut lukitus asettaisi `noLock`-tilan pysyvästi.
  - Valikossa oli jo elementti `#intro`, joten video on `#introvid`.
- Latausnäyttö (`#loadscr`):
  - Logo on sama kivilogo kuin valikossa (`makeLogo`).
  - Valmis, kun lohkojono `world.queue` on tyhjä ja aikaa on kulunut vähintään 3,8 s (jatka) tai 4,5 s (uusi). Yläraja on 20 s.
  - Maailma piirtyy latausnäytön alla, joten varjostimet kääntyvät valmiiksi.

## 2026-12-14 — Isompi logo latausnäyttöön, risusta puuta (v0.37.1, ohje 142)

- `makeLogo(frac, aspect)`:
  - Latausnäytöllä `frac` 0,62 ja `aspect` 3,2. Leveyttä rajoittaa siis lähinnä ruudun leveys, myös vaakapuhelimessa.
  - Kirjainkoon yläraja nostettiin 96:sta 260:een.
- Risun `pick` on `['puu', 1]`. Esine `risu`, sen ikoni ja lore-nimi poistettiin, ja reseptit palasivat puuhun.
- `Inventory.load` muuttaa tallennuksen `risu`-paikat puuksi.

## 2026-12-14 — Latausnäytön logo alemmas (v0.37.2, ohje 143)

- `#loadscr .lslogo` `top` 4vh → 11vh. Logo on nyt pilvien kohdalla, eikä se peitä puiden latvoja.

## 2026-12-14 — Latausmerkki, salama, ruksi, kaislat, koivumuunnelmat, tympääntyminen, lohkareet, tyvisammal (v0.38.0, ohjeet 144–145)

- Latausmerkki on SVG:
  - Yksi käsivarsi on polku `M-13 31L-13-25A12 12 0 0 0-37-25A12 12 0 0 0-25-13`, kierrettynä neljästi 90°.
  - Nauha piirretään neljällä vedolla (musta reuna 13, pronssi 10, tumma väli 5,4, vaalea keskiviiva 2), jolloin nauhaan tulee kolme juovaa.
  - Pyörii 7 s:n kierroksella (`linear`), ei enää askelittain.
- Kestävyyden merkki on `boltSDF` (7-kulmainen salama). Hirven polygoni poistettiin.
- Repun `closeBtn` piirtää vain X:n, sen ääriviivan ja varjon. Kehys ja vinoneliö poistettiin.
- `bushTrampleGLSL(..., swayOnly)`: kallistuskulma on vain värähtelyä `sin(t·6)·pr·0,16`, joten kasvi heiluu ja tyyntyy tallauskartan haalistuessa. Käytössä ruoko- ja osmankäämimateriaaleissa.
- Katajan törmäyssäde r = 0. Kaato toimii edelleen, koska kohde haetaan läheisistä esineistä eikä törmäyksistä.
- Koivut (`make_trees.py`):
  - `birch(style)` jakaa rungon ja oksat funktioon `birch_stem`.
  - `hies`: oksat `rise` 1,25 ja `droop` 0,12, latvus alkaa 24 %:sta, möykkyjä enemmän ja ne ovat isompia.
  - `haara`: kaksi runkoa (0,82 h, kallistukset −0,10 ja +0,16).
  - Rauduskoivun malli on tavuilleen ennallaan (sama rng-järjestys).
  - Maailmassa `koivu` vaihtuu syntyessä: 45 % rauduskoivu, 33 % hieskoivu, 22 % kaksirunkoinen. Koivujen erikoissäännöt (tunturi, suo, lehtiroiske) käyttävät lippua `birch`.
- Tympääntyminen: puuskan kulmat haettiin kuvakaappauksista. Kyynärvarret ovat eri korkeuksilla (vasen −1,16, oikea −1,22 ja olkavarsi −0,36), joten ne eivät leikkaa toisiaan.
- Lohkare:
  - `prep({ boxuv, round })`: `boxuv` antaa jokaiselle kolmiolle UV:n oman pääakselinsa tasolta.
  - `round` yhdistää kärjet (`mergeVertices`) sileiksi normaaleiksi.
  - Kivi on `Icosahedron(1, 2)`, jitter 0,15. Vanha vino tasoprojektio venytti tekstuurin viiruiksi pystyillä tahkoilla.
  - Metsäkiven sävytys ja sammal ovat hillitymmät (0,75 → 0,6).
- Tyvisammal (`baseMoss`): ketjutetaan `windify`n perään.
  - Instanssin paikasta lasketaan hajautusarvo, joka valitsee noin 25–35 % puista.
  - Sammal peittää rungon tyven puukohtaiseen korkeuteen asti. Rajaa rikkoo pikselöity kohina, ja varjoisalla puolella sammal ulottuu korkeammalle.


## 2026-12-14 — Koivulehto ja hillitympi naputus (v0.39.0)
- `BIOME.LEHTO` = 8. `terrain.lehtoMask`: `nPocket`-kohina (laikut ~100 m) kertaa `depression`-pehmeä porras (painanteet = järvien tuntuma); vain h < 9 ja ei tunturia.
  Biomi tunnistetaan `biome()`:ssa suon, rannan ja tunturin jälkeen.
- Uudet Blender-mallit (`make_trees.py`): `ohutkoivu` (birch style 'nuori': ohut runko, oksat vain latvassa), `tervaleppa` (style 'hies', tumma kuori), `vadelma`, `pajupuska`.
  `pensas`-rakentaja kutsuu puuttuvaa `leaf_cluster`-funktiota, joten sitä ei voi ajaa uudelleen ennen korjausta (käytä `clump`ia).
- Koivulehdossa h < 1.9: 75 % ohutkoivuista, vadelmista ja pensaista vaihtuu tervaleppään (40 %) tai pajupuskaan (60 %).
- Uusi esine `vadelma`; punainen marjamateriaali `berryRed`; ruokaravinto 18.
- Naputus: `player.js` ~rivit 1070–1077, amplitudit pienennetty.
- Mitattu: lehtoa noin 4 % maasta (15 m ruudukko, 1500 m säde); lehto näkyi ja toimi kuvassa.
- v0.39.1: `ohutkoivu` ohittaa puiden shakkilautasäännön (world.js ~490) ja TABLE-todennäköisyys 0.72 -> tiheä nuori koivikko.
- v0.39.2: uinti: speed 1.6 (player.js ~557), swimPh-nopeus 0.16+hs*0.14, potku ph*2. Animaatiota ei katsottu liikkeessä (vain luvut muutettu).
- v0.39.3: `swimPose` kirjoitettu uusiksi rintauinniksi (avainkehykset SW_FW/SW_AB/SW_EL/SW_TH/SW_KN, player.js ~rivi 338). Kuvattu takaa järvessä: kädet sivuille kyynärpäät koukussa, jalat potkivat. Uintinopeus 2.3.\n
## 2026-12-14 — Uudet eläinmallit, rintauinti, rauhallisempi vesi (v0.40.0)
- `tools/blender/convert_animals.py`: valmiista malleista pelin peura ja hirvi. Lähteitä ei viedä repoon.
  - Peura: Blenderin glTF-tuonti rikkoo lepoasennon (jalkojen alaosat on painotettu IK-luihin, lepoasennossa kärkiä 80 m päässä).
    Siksi verkko otetaan siitä asennosta, jossa three.js sen piirtää: `node tools/blender/bake_skinned.cjs deer.glb Object_87 peura.json`.
  - Verkko käännetään -Y-suuntaan, skaalataan säkäkorkeuteen (peura 0,98, hirvi 1,64), hitsataan (three.js:n UV-saumat) ja yksinkertaistetaan (decimate).
  - Nivelpisteet (make_animals.bone_list-nimet) etsitään verkosta: jalan keskilinja korkeusviipaleista, selkä ja kaula poikkileikkauksista.
    Painot `make_animals.distance_weights`, sarvet jäykästi päähän ja omana verkkonaan (`antlers`).
  - Pikselitekstuuri: uusi UV (smart project), jokaiselle 128 px:n tekselille lähin kohta alkuperäisestä pinnasta (BVH) ja sen UV:sta
    väri; mustaa taustaa UV-saarten välistä ei oteta. Värit k-meansilla 16-18 sävyyn. Hirven silmät maalataan tummiksi
    (alkuperäisen tekstuurin silmäkiekot UV (0,45/0,585, 0,905), säde 0,085).
- Uinti: `swimPose` rintauinniksi, kyynärvarren sisäänkääntö rintakehän tasossa (applyPose arm[3]). Symmetria mitattu
  kyynärpää- ja kämmenpisteistä: liu'ussa kädet x ±0,16 (yhdessä), sisävedossa kyynärpäät ±0,43 ja kädet ±0,26.
  Vanha `inner.rotation.y`-kierto (kroolaus) poistettu: se teki käsistä epäsymmetriset.
- Veteen hyppy: `dive` 0,5 s, jos veteen tullaan vel.y < -2; nopeus ja putoaminen hidastuvat.
- Vesi: aaltojen amplitudi 0.45+2.4w -> 0.3+1.4w, nopeus 0.55 -> 0.3, suuntahajonta 1.3 -> 0.8, heijastuksen vääristymä 0.32 -> 0.2.
- Latausmerkki: SVG piirretään 64 px:n canvasiin 8 kulmassa, värit lukitaan 5 sävyyn, `image-rendering: pixelated`.

## 2026-12-14 — Veden väreilyn perussyy, eläinten käytös, lehdon kasvit (v0.41.0)
- Vesi: `waveDir` on kiinteä uniform (post.js); ennen aaltojen suunta = tuulen suunta (`W.angle` kääntyy jatkuvasti ja puuskissa ±0,4 rad).
  Vaiheen muutosnopeus = |p| * k * dθ/dt, esim. 670 m * 11 * 0,03 rad/s ≈ 220 rad/s -> väreily. Vaahto/levä: `foamOff`/`algaeOff` kertyvät CPU:lla.
- Tallaus: `trampleMap.move` (pelaajan pehmennetty nopeus 0..1) kertoo sway-only- ja ravistusheilahduksen; paikallaan seistessä tyyntyy.
- Säikähdys `startle`-tila (animals.js), loikka `a.leap` (peuralla `S.bound`), `S.stride`/`S.lift` askelpituuteen ja jalan nostoon.
  Testattu tilasiirtymät: startle -> flee noin 0,8 s. Loikkaa ja hirven ravia ei nähty kuvana (testiselain liian hidas).
- Syöminen: `pickTarget` valitsee 60 %:lla ruokakohteen (EAT-tyypit) 16 m säteeltä, `eatAt` kääntää kohti; animaatiossa bite/chew-jaksot.
  Peuran mukana tullutta syömisanimaatiota ei voi käyttää suoraan (eri luuranko), joten liike tehtiin vastaavana proseduraalisesti.
- Lehto: `lehtoMask` laaja kohina (0,0042) ja järvikokoisten painanteiden kohina (ei lampien pientä kohinaa), h < 12. Mitattu 13 % maasta.

## 2026-12-14 — Jänis, aallot takaisin, vadelmat (v0.42.0)
- `src/hares.js` (HareManager): enintään 5 jänistä 30–60 m päähän lehtoon (niitylle 15 %), poisto yli 110 m. Tilat sit/nibble/hop/freeze/flee.
  Paikallaan animaatio pysäytetään alkuasentoon (kyyristynyt), nyhtäessä aika heiluu 0–0,08 s. Malli: `node`-vapaa Blender-muunnos `tools/blender/convert_rabbit.py`.
- Aallot: amplitudi 0.45+2.4w, nopeus 0.55, hajonta 1.3, heijastuksen vääristymä 0.32 (kuten ennen v0.40), suunta `waveDir` kiinteä.
- Vadelma: marjat 11 pientä palloa per marja, 70 % todennäköisyys kahdessa kohdassa vesaa; 3 212 kolmiota.

## 2026-12-14 — Märkyys, potku, kyykky, lyöntikäännös (v0.43.0)
- Märkyys: `player.wetT` (s), tilavaikutukset `ui.effects()` -> `#effects` (vasen yläkulma, pikselikuvakkeet `fxIcon` ui.js:ssä).
  Kiilto: pelaajan RP-materiaalit MeshPhong (specular 0 = sama kuin Lambert), märkänä specular 0..0,32.
  Kylmyysjärjestelmää pelissä ei vielä ole: märkyys hidastaa vain kestävyyden palautumista (15 %).
- Uinnin potku: `applyPose` jalalle 4. arvo = reiden loitonnus rintakehän akselin ympäri (SW_LAB), jalkaterän koukistus SW_FLEX.
- Kyykky: `still` sietää onGround-värinää (airT < 0,25 ja hs < 0,3). Testi simuloidulla ajalla (player.update 1/60 s) -> kneelW 1, oikea polvi alas.

## 2026-12-14 — Rakennusvalikko (v0.44.0)
- `src/building.js`: PIECES (id, ryhmä, nimi, hinta, kuvaus) ja `pieceIcon(id)` 16 x 16 pikselikuvakkeet (hud.js:n woodCol ja muodot).
- `src/buildui.js`: BuildUI käyttää invui.js:n piirtäjiä (panel, rule, slot, closeBtn, button; viety invui.js:n lopussa).
  Avautuu `game.toggleBuild()`; vasara valittuna `Attack` kulutetaan ennen pelaajan päivitystä. Valinta talletetaan `game.buildSel`.
- Seuraava vaihe: palan asettaminen (haamu, kohdistus ruudukkoon/liitoskohtiin, kustannus, purku).

## 2026-12-14 — Syöminen, metsästys, kartta (v0.45.0)
- `src/food.js` (FOODS, BASE_HP 40, BASE_ST 60, foodFactor), `main.updateFood/eatItem/eat`; `ui.foodSlots` (#food), `ui.selectSlot(i, true)` syö.
  Tallennus `food: [[k, t]]`. Testattu: perustaso 40/60, 3 ruokaa -> 110/96, täysi vatsa estää, alle 30 % korvautuu.
- Metsästys: `AnimalManager.damage/kill/animateDead/carcassNear`, `HareManager.damage/carcassNear`; `main.resolveSwing` aseen mukaan;
  `src/arrows.js` (nopeus 36 m/s, painovoima, 3 alivaihetta/ruutu). Testattu: keihäs 26/lyönti, peura kaatui, nylkeminen 3+1+1, nuoli -30.
- Paistaminen `this.cook` (6 s) nuotiolla. Testattu: raaka liha -> paisti.
- `src/map.js` (GameMap): 12 m solut, 1000 x 1000, sumu Uint8 (alfa = reunan häivytys), RLE + base64 localStorageen
  `saraja-kartta-<siemen>`; solun väri lasketaan paljastettaessa (korkeus, biomi, rinne). Merkit pelitallennukseen.

## 2026-12-14 — Rakentaminen maailmaan, uudet materiaalit (v0.46.0)
- `src/builds.js` (BuildSystem): BP-palat (make + törmäyslaatikot paikallisesti), `snap` ruudukkoon, `aim` (säde vs. laatikko + maasto 0,25 m askelin),
  `collide` pelaajalle (päälle astuminen <= 0,55 m, seinästä ulos lyhintä tietä), ovi (`leaf`-laatikko vain suljettuna). Tallennus `builds`.
  Testattu: asetus haamun kautta (puu 40 -> 38), lattia kantaa, seinä työntää 0,46 m, suljettu ovi työntää, avoin ei.
- `input.js`: hiiren oikea -> `Attack2`. Pelaajan maapinta = max(maasto, kivet, rakennukset).
- Tuohi/pihka `resolveSwing`ssa puun kaatuessa; sieni `TYPES.sieni.pick`; soihtu PointLight pelaajan kädessä.
- Ei vielä: arkun säilytys, työpenkin valmistus, katon päällä kävely (katoilla ei törmäystä).
- v0.46.1: `src/wet.js`: `wetify` pelaajan Phong-materiaaleihin (norot, helmet, tummuus, kiilto vain märkänä), `WetDrips` (420 pisaraa, luiden kohdista, oma pyöreä pistevarjostin, roiske maahan).
- v0.46.2: uinnin kuvatesti kuivalla maalla (swimming pakotettu, animate korvattu kiinteällä vaiheella): SW_PITCH (vartalon kallistus vaiheen mukaan), SW_FW -2.9, SW_TH -0.8 palautuksessa, SW_NEW lyhyempi liuku, targetY -1.18.
- v0.46.3: vanha uinti (SW_*-taulukot, swimPose) poistettu kokonaan. Uusi `src/swim.js`: käsien ja nilkkojen kohteet radoista
  (olka/lonkka-kehys F, sivu, ylös), kahden luun IK maailmassa napavektoreilla, raajat nollataan `runBase`-asentoon ennen IK:ta
  (muuten kävelyklipin kierto tekee jaloista epäsymmetriset). Kaksi tilaa nopeuden mukaan sekoitettuna (`swStroke`): polkeminen
  pystyssä (sculling + munanvatkain, syvyys -1,42) ja rintauinti (syvyys -1,0). Uintinopeus vaihtelee vedon mukaan (`swimSurge`).
  Tarkistettu kuvasarjoista maalla (ylhäältä, sivulta) ja vedessä (sivulta, edestä, takaa).

## 2026-12-15 — Käynnistysruutu, pikselikoristeet, vesi ja tuuli (v0.47.0)
- `src/splash.js` omana pienenä esbuild-nippuna sivun alussa (`<!--SPLASH-->`, build.mjs): näkyy, kun 14 Mt:n pelikoodi vielä latautuu.
  Hehku = viistoetäisyysmuunnos logon pikseleistä + soikea kajo, Bayer-rasterointi EMBER-sävyihin; lepatus ja kipinät CSS-animaatioina
  (transform/opacity, steps), jotta ne liikkuvat myös pelikoodin kääntämisen aikana. `main.loop` kutsuu `sarajaSplash.done()` 5 ruudun jälkeen.
- `src/logo.js`: kivilogo siirretty menu.js:stä; uudet `pixelBird` (Path2D-ylinäytteistys -> maski -> kultaus), `pixelRule`, `pixelDash`.
  Valikon koristeviiva, painikkeiden sivuviivat, kipinät ja saavutusten joutsenet samassa pikselikoossa (`--px`) kuin logo.
- Märkyys vesirajaan: `wetU.uLegW/uLine/uFeet`, varjostimessa `wv = max(uWet, uLegW * (korkeus < raja))`. Kahlatessa raja = veden syvyys + 5 cm
  (2 min), yli 0,95 m koko hahmo märkä. Mitattu kuvaeroista: raja 0,6 -> vain sääret, 1,25 -> housut ja vatsa. Norot 3-4 kertaa hitaammat.
- Kasvojen pyyhkäisy: `wipeFace` (swim.js) IK:lla; kohde kulkee käden paikasta kasvoille (ennen nivelkulmat arvattu -> käsi ilmassa).
- Aallot: `waveGrad`in etäisyyshäivytys 6/k-30/k -> 30/k-140/k (pisin aalto katosi ~25 m:ssä). Myrskyaallokko KS = 0,7 (~9 m) + toinen komponentti,
  vaahtopäät harjan järjestysnumeroon sidottuina (kulkevat aallon mukana), ruudukko maailmassa kahden potensseina.
- Puut: taipuma `hgt * max(hgt, 18)` (ennen hgt²) puilla -> 8 m koivun latva ~0,9 m myrskyssä (ennen ~0,4 m).
- Vuorokausi 1200 s; yö `smooth(0.22, -0.32, sd.y)` (ennen 0,12..-0,18 ~ 35 s), aurinko himmenee 0,35:een asti.
- v0.47.1 jäätymisen mittaus: JS-profiili (minimoimaton koonti) -> JS alle 2 %, muisti vakaa (keko 90-120 Mt). Kuvassa 1 713 piirtokutsua ja
  7,6 M kolmiota; puut/kasvit pois 1244 -> 174 ms/kuva (ohjelmistorenderöijä), varjot pois -> 679. Suurimmat: horsma 975 x 1 988 = 1,9 M, ruoko 1,2 M,
  vadelma 0,56 M (ei LOD-mallia, koko 240 m:n säteellä). Korjaus: `TYPES.near` (1-2 lohkoa), varjo vain lähimmissä lohkoissa, kerros 1 (vesiheijastus ei piirrä).
  Tulos 4,5 M kolmiota, 1 026 kutsua, 965 ms. Lisäksi `adaptRes`: piirtotarkkuus 0,5-1 kuva-ajan mukaan.
- v0.48.0 nyrkkitaistelu (`src/fight.js`):
  - Kädet asetetaan kahden luun IK:lla (`ik2`, nyt exportattu swim.js:stä) pään luun ja olkapään suhteen. Pään luu on silmien alapuolella (+0,07 m silmiin, -0,04 m leukaan).
  - Asento: ranne pään luusta eteen 0,33 (vasen) / 0,25 (oikea), sivulle 0,12, alas 0,18. Suoja: eteen 0,20, sivulle 0,06, alas 0,03, ja kyynärpään napa eteen-alas.
  - Lyönti: kohde lerpataan olkapää + F * (olkavarsi * 1,95) -suuntaan `punchExt(t)`:n mukaan. Lyönti kestää 0,36 s ja osuu 0,12 s kohdalla.
  - Ranne suoristetaan kyynärvarren jatkeeksi (käsi -> keskisormen tyvi = kyynärvarren suunta).
  - Nyrkki: sormiluut käännetään rystyslinjan ympäri. Sekoitin ei nollaa sormiluita, joten edellisen kuvan käännös perutaan ensin, jos luu on yhä jätetyssä asennossa.
  - `player.damage(amount, game, from)`: suojassa ja hyökkääjä edessä (dot > 0,1) -> vahinko x 0,25 ja kestävyys -14. Kestävyyden loputtua suoja murtuu 1,4 s:ksi.
  - Testattu: lyöntien vuorottelu 0,1; isku edestä 3 / takaa 12; suojassa ei lyöntiä; kuvat asennosta, suorista ja suojasta edestä ja sivulta.
- v0.48.1 suojaus ja nivelet:
  - `armIK` (fight.js) korvaa `ik2`:n. Olkavarsi ja kyynärvarsi palautetaan ensin `runBase`en. Kyynärpää asetetaan napasuuntaan, sitten olkavartta kierretään oman akselinsa ympäri niin, että sarana osuu taivutustason normaaliin `cross(napa, suunta)`. Sarana on olkavarren paikallinen -Z: mitattu perusasennosta (taivutus 16–19°), sama molemmille käsille.
  - Ennen IK lähti animoidusta asennosta, joten kierto vaihteli -> tärinä ja vääntyminen.
  - Tärinätermi poistettu: käsi liikkuu pään suhteen 0,26 cm 12 kuvan aikana.
  - Nyrkin taivutuksen etumerkki oli väärä. Mitattu sormenpäiden puoli kämmentason normaalin suhteen: perusasennossa peukalon puolella, vanhassa nyrkissä vastakkaisella puolella. Peukalon etumerkki säilyi (kärki 2 cm etusormesta).
  - Suojan kohteet hartioiden keskipisteestä M: kyynärpää M + eteen 0,21 + sivulle 0,065 - ylös 0,16; ranne kyynärpää + ylös 0,25 + eteen 0,05.
- v0.48.2:
  - `PUNCH_T` 0,26 s, `PUNCH_HIT` 0,08 s, pito 0,03 s.
  - `startPunch` arpoo käden: 1000 iskussa vasen/oikea 502/498. Jono ja vuorottelu poistettu.
  - Suojassa `sp2` 0,04 (ennen 0,12), `sp3` 0 (ennen 0,08), niskan kääntö 0 ja leuka 0,06 (ennen 0,25).
  - Kyynärpää eteen 0,25 (ennen 0,21) ja sivulle 0,085 (ennen 0,065).
- v0.48.3:
  - Nykäyksen mittaus 1/60 s askeleella: ensimmäisessä kuvassa ranne liikkui 25 cm ja kyynärvarsi 39°. Syy oli eksponentiaalinen lähestyminen `dt * 16`, jossa nopeus on suurin heti alussa.
  - Nyt `guardP` ja `blockP` ovat lineaarisia ajastimia, ja painot lasketaan niistä smoothstepillä (suoja ylös 0,2 s, alas 0,3 s; asento 0,22 s / 0,45 s). Rannenopeus kulkee 2 -> 11 -> 0 cm/kuva.
  - Lyövän käden IK-paino on `max(asento, 1,5 * ojennus)`.
  - Haara-asento `applyPose`lla, jossa käsiosa voi nyt puuttua: `legIK` jalkaterät +0,11 / -0,09 m, polvijousto 0,06 m, reidet sivuille 0,12 rad ja nilkoista takaisin. Paino `blockW * idle`.
  - Hengitys `rp.fBreath`: jakso `2,6 - 1,2 * rasitus` s. `sp3` -0,065, hartiat ±0,11 rad, niska kompensoi. Käden korkeus vaihtelee 3,9 cm.
- v0.48.4: `PUNCH_T` 0,44, `PUNCH_HIT` 0,15 ja pito 0,05. Suoja 0,36 / 0,5 s, asento 0,3 / 0,6 s, `GUARD_HOLD` 0,3 s (ennen `fightT` 3 s). Mitattu 1/60 s askelin: osuma t = 0,150 s. Asento on täysi 0,3-0,75 s ja häviää 1,3 s kohdalla iskun alusta.
- v0.48.5:
  - Tökkäyksen mittaus 1/60 s askelin: suojasta luovuttaessa rannenopeus 4,6 -> 0,5 -> 3,7 cm/kuva, eli kaksi liikettä, koska suoja piti asentoa 0,3 s. Lisäksi IK-paino oli `max(asento * (1 - suoja), suoja)`, joka on 0,5 kesken siirtymän.
  - Nyt suoja ei pidä asentoa, ja IK-paino on `max(asento, suoja)`. Rannenopeus kulkee 0,8 -> 4,6 -> 0 cm/kuva noin 0,5 s:ssa.
  - Lyönnin `punchDrive(t)`: -0,28 (0-0,06 s) -> 1 (0,16-0,22 s) -> -0,14 (0,37 s) -> 0.
  - Kierto 0,62 rad (`sp2` 45 %, `sp3` 55 %), nojaus 0,17 ja rinta 0,05.
  - Lyövän käden solisluu kiertyy 0,24 rad pystyakselin ympäri. Kiertosuunta mitataan kerran: kumpi vie olkavarren eteen.
  - Polvijousto `legIK` 0,03 m `drive`-painolla. Niska kumoaa kierron ja nojauksen.
- v0.48.6:
  - Suoja 0,27 / 0,4 s.
  - Lyönnin jalat: `m.inner.position.z = 0,07 * drive`, ja jalkaterät `legIK`lla -siirtymän verran taakse, jolloin ne pysyvät maassa. Mitattu: jalkaterä liikkuu 0,1 cm, pää 12 cm eteen.
  - Lyövän puolen nilkka nousee 4 cm, jalkaterän kulma 0,45 ja kierto 0,35 rad. Polvet koukussa 0,025 m asennon painolla (ei `drive`n mukaan).

- v0.49.0 kivikirves ja yhdistelmät:
  - `src/axe.js`: malli on oikean käden luun lapsi (`GRIP`, `AXE_BASIS`, skaala `1 / käden maailmaskaala`). Litteä varjostus, ei-indeksoitu geometria: 7-tahkoinen mutkitteleva risu, oksantynkä, 15 kärjen kupera kivi kierrettynä 0,14 rad, kolme vinoa narukierrosta ja kaksi ristinarua. Tekstuuri 64 x 64 px ilman satunnaiskohinaa (kiinteä hajautusfunktio harvoille pilkuille).
  - Heilautus `SWING_T` 0,8 s, osuma 0,39 s: vauhdinotto 0-0,27, isku 0,27-0,39 (kaari `0,5 * x^2,1`), läpiveto 0,5 asti, palautus 0,8 asti.
  - Yhdistelmätesti (1/60 s, 12 tilannetta, suurin luun kulmamuutos kuvaa kohden ja piikit yli 2,2 x naapurit): löytyi heilautuksen vauhdinotossa 151° hyppy. Ranne lerpattiin suoraa viivaa olan läheltä, etäisyys olasta laski 0,15 m:iin ja kyynärpää taittui 151°. Nyt suunta pyöritetään kahdessa vaiheessa (sivulle, sitten olan yli) ja säde muutetaan erikseen: suurin muutos 28°/kuva, taivutus enintään 102°.
  - Jalkojen paino `legFree = (1-airW)(1-prepW)(1-fallW)(1-landW)(1-sneakW)(1-swimW)`, ei `onGround`-totuusarvoa, joten tilanvaihdot eivät napsahda.
- v0.49.1:
  - Maapuu (`lahopuu.glb`): kuoren 336 ja sammaleen 88 kolmion normaali osoitti rungon keskilinjaa kohti, koska `make_trees.py:maapuu` kokoaa renkaan sivut järjestyksessä, jonka ristitulo osoittaa sisään. FrontSide-materiaalilla lähin kylki jäi piirtämättä, ja takaseinän sisäpinnasta maan alle jäävä osa näytti reiältä. `models.js FLIP` kääntää näiden osien kiertosuunnan ja normaalit latauksessa: nyt 0/336 ja 0/88 sisäänpäin. Jos GLB tehdään uudelleen, korjaa kiertosuunta skriptiin ja poista FLIP-rivi.
  - Kahden käden heilautus: kahvan keskikohta ja varren suunta avainasennoista hartioiden keskipisteen ja vartaloakseleiden suhteen. Keskikohta kiertää hartioiden ympäri (suunta pallointerpolaationa, säde lineaarisesti). Lineaarisessa versiossa oikea kyynärpää taittui iskussa 59° -> 95° -> 18° kolmessa kuvassa, nyt 59 -> 43 -> 33 -> 7°.
  - Oikea käsi suunnataan kirveen kannalta (terä `cross(sivu, varsi)`, kiinteä etumerkki). Ranne = ote - `GRIP` maailmassa.
  - Vasemman käden akselit mitataan sormien luista: sormet `middle_01`, rystyslinja `pinky_01 -> index_01`. Sormet samaan suuntaan kuin oikealla, etusormi terää kohti, kämmenet vastakkain.
- v0.49.2:
  - Kyynärpään napasuunta `-0,7 H ± 0,35 sivu - 0,4 U`. Vasaraotteessa peukalon puoli osoittaa terää kohti, joten kyynärpää on varren vastakkaisella puolella. Ennen napa oli kiinteä sivulle, ja kun käden asento tuli kirveestä, ranne vääntyi.
  - Ajoitus 1,5 s: nosto 0,6 s, pito 0,72 asti, isku 0,2 s (`0,35 x² + 0,65 smoothstep`), osuma 0,92, puraisu 0,25 s neliöllisellä hidastuksella.
  - Mitattu 1/60 s askelin: suurin kyynärvarren muutos 25°/kuva (ennen 55°).
  - Kyynärpää ei enää lukitu suoraksi: osuma 52° ja puraisu 52 -> 28° (ennen 7°). Osuman ja puraisun avainasennot tuotiin hartioista 0,44-0,47 m päähän.
- v0.49.3 olkapää:
  - Rigissä `upperarm_twist` on olkavarren puolivälissä (14 yks.), joten olkapään juuren verteksit seuraavat suoraan `upperarm`-luuta. Kun `armIK` kiertää olkavartta sen akselin (paikallinen X) ympäri, koko kierto osui olkapään juureen.
  - `twistSplit` (fight.js) mittaa kierron `runBase`sta swing-twist-hajotelmalla. 55 % kierrosta poistetaan olkavarresta ja lisätään lapsiluille (kyynärvarsi ja kiertoluu) esikertolaskuna saman akselin ympäri. Lapset ovat X-akselilla, joten niiden paikka ja maailma-asento eivät muutu.
  - Kiertoluut ja solisluut ovat kävelyklipin raidoilla, joten mixer palauttaa ne joka kuva eikä korjaus kasaannu.
  - `clavicle` (fight.js): nosto 0,34 rad eteenpäin-akselin ympäri ja työntö 0,2 rad pystyakselin ympäri. Etumerkit mitataan kerran siitä, kumpi kierto vie olkavarren ylös ja eteen. Kutsutaan heilautuksessa ennen IK:ta: nosto kahvan keskikohdan korkeudesta, työntö sen etäisyydestä eteen.
- v0.49.4:
  - **Olkapään sauma.** RP-mallin iho on metreissä, mutta luiden latausajan maailmapaikat ovat eri mittakaavassa ja akseleissa, joten etäisyydet lasketaan painoista.
    - Mallissa vain noin 15 verteksiä jakaa painon `upperarm`- ja `shoulder`/`spine`-luiden kesken, joten sauma on jyrkkä.
    - `smoothShoulderWeights` (models.js) etsii nivelen keskipisteeksi niiden verteksien keskiarvon, joilla on painoa sekä olkavarressa että vartaloluussa (> 0,01).
    - Säteellä 0,2 m painoja tasoitetaan 12 kierrosta naapuriverteksien keskiarvolla (0,7 × vaikutus). Verteksit yhdistetään ensin paikan mukaan, jotta UV-saumat eivät repeä. Lopuksi neljä suurinta painoa normitetaan.
  - **`placeArm`** (axe.js):
    - Kyynärpää sijoitetaan rystysten suunnasta ranteen kyynärpoikkeaman verran käännettynä.
    - Kämmenen kierto kyynärvarren akselin ympäri jaetaan: 80 % kyynärvarteen ja 15 % kiertoluuhun.
    - Ranne rajataan 0,95 rad päähän animaation lepoasennosta. Mitattu ranne enintään 58° (ennen 140-150°).
  - **Kyynärpäiden suunta.** Iskusta eteenpäin (`low`) kyynärpään napa liukuu kohti suuntaa `-0,85 U - 0,3 FB ± 0,35 sivu`.
  - **Napasuunnan kääntymisnopeus** rajattu 9 rad/s. Alaslyönnissä oikea käsi suoristui (taivutus 88° -> 16°), ja napa kääntyi kuvassa. Tämä pyöräytti olkavartta 154°/kuva. Nyt suurin muutos on 35°/kuva kaikissa kirvesyhdistelmissä.
  - `twistSplit`: k 0,7, häivytys ±180° rajan lähellä. `clavicle`: nosto 0,75, työntö 0,35.
- v0.50.0:
  - `itemicons.js`: oma pieni `WebGLRenderer` (alfa, `preserveDrawingBuffer`).
    - Malli käännetään kameran tasoon ja sovitetaan rajauslaatikosta ortokameraan.
    - Renderöidään n/2 px koossa (18-48), lisätään 1 px tumma ääriviiva ja suurennetaan lähimmän naapurin menetelmällä. Välimuisti avaimella `k|n`.
    - Esineet ilman mallia (ei yhtään nyt) käyttävät edelleen `iconPainter`ia.
  - `WEAPONS` (inventory.js) on ainoa lähde vahingolle, ulottuvuudelle ja `chop`/`mine`-teholle. main.js käyttää sitä osumissa, ja tietoruutu näyttää samat arvot.
  - Käsimallit `attachTool` (axe.js) ja `HELD_MODELS` (player.js): kirves ja nuija samalla otteella.
- v0.51.0 eläimet:
  - **`los()`:** näkölinjaa näytteistetään 2,5 metrin välein. Maasto alle 0,15 m näkölinjan alapuolella katkaisee näkölinjan. Rungot kertovat näkyvyyden 0,42:lla, kivet (alle 1,1 m korkeudella) 0,2:lla ja `COVER`-pensaat (tyyppikohtainen korkeus) 0,5:llä. Tulos lasketaan välimuistiin 0,2–0,3 s välein eläintä kohti.
  - **Liikekerroin:** paikallaan 0,14, hiipien 0,38 + 0,2 × nopeus, kävellen 0,72, juosten 1. Kyyry × 0,75.
  - **Haju:** `windState` (main.js `updateWind`). `align` on pelaajasta eläimeen osoittavan vektorin ja tuulen suunnan kosini. Haju = 7 m + `smell` × kerroin, kun `align` > 0,55.
  - **Uhan paikka:** paikka `a.tx`/`a.tz` päivittyy vain havaittaessa. Pako lähtee tästä paikasta eikä pelaajan todellisesta sijainnista.
  - **Pakoetäisyys (FID):** `fleeDist` × (0,45 + 0,55 × min(1, nopeus / 3,2)) + lähestyessä nopeus × 4,5 (vastaa noin 4,5 s aikaa törmäykseen).
  - **Pakosuunta:** 16 ehdokasta ±150° alueelta. Pisteytys: poispäin uhasta × 2,2, jatkuvuus × 0,8 ja puut 5, 10 ja 16 m päässä (suojaa, mutta ei ryteikköä). Vesi −3 ja jyrkänne −2.
  - **Este-tunnustelu:** kaksi etäisyyttä (½ ja 1 × (1,2 + 0,55 × nopeus)). Rungot tarkistetaan janan etäisyytenä. Kokeillaan poikkeamia ±0,35…3 rad, paetessa ei kohti uhkaa.
  - **Jumiutuminen:** jos 0,8 s aikana eläin etenee alle 30 % odotetusta matkasta, se kääntyy 1,4–2,2 rad sivuun 1,2 sekunnin ajaksi.
  - **Simulaatiomittaukset (`anisim.cjs`):**
    - peura: juokseva pelaaja havaitaan ja pako alkaa noin 28 m päästä, kävelijän noin 21 m päästä ja vastatuuleen hiipivän vasta 8 m päästä;
    - peura: myötätuulessa pako alkaa jo 49 m päästä;
    - peura ei reagoi paikallaan seisovaan pelaajaan 20 m päässä;
    - tiheikössä 8 pakoa, yksi jumi, joka purkautui.
- v0.52.0 kartta:
  - N = 2000 (6 m). Sumu tallennetaan avaimelle `saraja-kartta2-<siemen>`. Vanha `saraja-kartta-` (12 m) puretaan 2 × 2 soluiksi.
  - Ladatut solut piirretään jonosta noin 3 ms kuvaa kohden, lähimmät ensin.
  - `paintCell`: sävy 0/1/2 rinteestä + Bayer 4×4. Vesi kolmena syvyysvyöhykkeenä (> 6, > 2,5, < 2,5 m). Muste: ranta 0,75, korkeuskäyrä 8 m välein 0,22.
  - Koristeruudukko 100 × 2^k m niin, että väli ruudulla on vähintään 90 px. Paikka ja koriste tulevat hajautuksesta (pysyvät paikallaan), ja koriste valitaan korkeudesta ja biomista. Välimuisti `deco`, enintään 6000 ruutua.
  - Riimukiven paikka on seidan paikka ± 60 m.
  - Kehys ja kompassi piirretään taidepikseleinä (P = min(W, H) / 320) ja suurennetaan lähimmän naapurin menetelmällä.
  - Merkkien vanhat tyypit muunnetaan: `ympyra` -> `pallo` ja `talo` -> `koti`.
- v0.53.0 kartta:
  - Sumu pysyy 6 m (N = 2000), piirto on 3 m.
    - `paintCell` laskee 3 × 3 korkeutta ja kirjoittaa neljä pikseliä ruutuun (`TILE` 500, 8 × 8 ruutua, luodaan laiskasti).
    - Alfa päivittyy `setAlpha`-funktiolla kaikkiin neljään pikseliin.
  - `mapart.js`: kynä vapisee kiinteällä näennäissatunnaisuudella, ja `hatch` viivoittaa leikkauksen sisään.
    - Aiheet: `serpent`, `whale`, `ship`, `waves`, `spruce`, `birch`, `mountain`, `reeds`, `grass`, `rune`, `elk`.
    - Kolme muunnelmaa, jotka esipiirretään dpr-tarkkuudella. Piirto `multiply`-sekoituksella, alfa 0,66 (aallot ja heinä 0,42).
  - Koristeruudukko vähintään 90 px. Merikoristeita myös maailman reunan takana (+1,8 km).
    - Syvä vesi: käärme 10 %, valas 8 %, laiva 8 %, muuten aallot.
    - Metsä: hirvi 10 %.

## v0.54.0 — kartta repun tyyliin
- `GameMap.resize()` asettelee kartan repun tapaan 480 x 270 yksikön ruudukkoon (`sc = cw / 480`):
  - karttalehti `MV` (10, 26)–(352, 262); merkkipaneeli `SP` (360, 26)–(470, 262);
  - alle 700 px leveällä ruudulla ei sivupaneelia: luettelo kelluu ja avautuu ☰-napista (luokka `narrow`).
- Kehykset piirretään kerran asettelua kohden `hud.Canvas`-kankaalle (`.mbg`) invui.js:n generaattoreilla, ajettuna synkronisesti:
  - `panel(..., MV, true, false)` ilman täyttöä;
  - `panel(SP)`;
  - `rule(..., knot = true)`;
  - `closeBtn`.
- Kartta-canvas `.mc` on vain karttalehden kokoinen. `this.R = {x, y, w, h}` korvaa `innerWidth`- ja `innerHeight`-arvot: osoittimen koordinaatit vähennetään `R.x`- ja `R.y`-arvoista, ja `toWorld`/`toScreen` laskevat keskipisteen `R.w / 2`- ja `R.h / 2`-arvoista. Vektorikehys `drawFrame` poistettu.
- `cellColor`:
  - liukuva sävy `lerp3(pal, t)`, kun `t = 0,5 + rinne · 0,42 + kohina · 0,16`; latvukset −0,22 tai −0,06;
  - kvantisointi 9 askeleen porrastuksella ja Bayer-matriisilla (±4,5);
  - rantaviiva 0,62, korkeuskäyrät 0,14.
  - Vesi: matalan ja syvän paletin sekoitus syvyyden mukaan sekä siniaaltokuvio ±3,5 %.
- Zoomaus rajattu 0,04–1,5.
- Merkit `GLYPHS`-vektoriviivoina [-1, 1]-ruudussa, kun `R = px · 4,6`:
  - varjoviiva alfalla 0,5, päälle `mute(color)` alfalla 0,88: väri sekoitetaan 35 % musteeseen (44, 32, 20);
  - liian tumma väri nostetaan arvoon (92, 78, 62).
  - Entiset tyyppiavaimet säilyvät, joten tallennukset toimivat.
- mapart.js `tursas` [84 x 54]:
  - kupolipää viivoituksella ja kaksi silmää kulmakarvoineen;
  - neljä S-kaarista lonkeroa, joiden kärjessä on kiertyvä spiraali ja varressa imukuppipisteet.
  - Syvä vesi: tursas yli 0,93, käärme yli 0,88, valas yli 0,82, laiva yli 0,74.

## v0.54.1 — pelaajan neula kartalla
- Pikselisprite `this.arrow` korvattu vektorineulalla `draw()`-funktiossa:
  - mitat `L = 19·S`, `T = 8·S`, `Wd = 6,5·S`, kun `S = 1 + min(0,5; zoom · 0,25)`;
  - puolikkaat `#a3321c` ja `#d98a5c`, ääriviiva `#2a170a`;
  - keskellä pronssiniitti `#c8944e`.
- Näkökeila: radiaaligradientti ±0,42 rad, 46·S, alfa 0,22.
- Sykäys: 1,6 s jakso, säde 9 → 25·S.

## v0.55.0 — kartan tunnelma ja paperirulla
- Uusi `mapui.js`:
  - `buttonArt`: pronssireunainen savulaatta ja 7 x 7 merkki (`in`, `out`, `me`, `list`);
  - `burntEdge`: kärventyneet reunat ja ruostetäplät, piirretään `ep`-kertaisena;
  - `ribbon`: otsikkonauha (pääskynpyrstöpäät ja taitteet);
  - `scrollRoll`: paperirulla puunuppeineen;
  - `swatch`: selitteen maastoruutu;
  - `Embers`: kipinät ja pöly kankaalla `.mfx`, joka on koko ruudun kokoinen ja `pointer-events:none`.
- Taidepikseli `ep = max(2, round(sc · 0,66))` CSS-pikseliä.
- `GameMap.unroll()` piirretään `draw()`-funktion lopussa:
  - rullat avautuvat 0,55 s (ease-out-kuutio), ja rullan leveys kapenee 18 → 9 taidepikseliä;
  - sisältö häivytetään 0,4–0,85 s välillä peittämällä se tyhjällä pergamentilla ja reunakuvalla, jonka alfa on `1 − smoothstep`;
  - avaamattoman osan alue tyhjennetään `clearRect`-kutsulla, jolloin kehyksen läpi näkyy himmennetty maailma.
- Sivupaneelin uudet osiot piirretään `bg`-kankaalle aina avattaessa (`sidePanel`):
  - `rule`-viivat y = 129, 152 ja 183;
  - `bar` ja sen täyttö;
  - viisi `stone`-kiveä (vienti lisätty `invui.js`:ään);
  - `explored` lasketaan joka toisesta solusta saaren ympyrän sisältä.
- Kynttilänvalo: vinjetin alfa 0,42 ± 0,035 ja `screen`-valokeila 0,09 ± 0,02, kolmen siniaallon lepatus.

## v0.56.0 — kartta kevyemmäksi, sulkemisanimaatio, pelaajan siluetti
- Sivupaneeli, merkkiluettelo (`renderList`), `stats()`, `sidePanel()`, otsikko `.mttl` ja nauha poistettu, samoin `mapui.js`:n `ribbon` ja `swatch`. Karttalehti on nyt `MV = (10, 26)–(470, 262)`.
- Koristeista piirretään ruudut, joilla `r > 0,45` (ennen 0,15).
- Sulkeminen:
  - `show(false)` asettaa `closing`-aikaleiman ja luokan `.closing` (CSS `mapOut`), ja piilotus tehdään vasta `CLOSE_T = 0,3 s` jälkeen;
  - `main.js` piirtää kartan myös, kun `map.closing` on asetettu;
  - `unroll()` laskee sulkiessa `cf = 1 − smoothstep(tc / 0,3)`, rullien alfan `smoothstep(tc / 0,18)` ja avautuman `p = 1 − q²`, kun `q = (tc − 0,12) / 0,88`.
- `drawPlayer()`:
  - kiekko `Rd = 14·S`; `PLAYER_BUST` on 13 x 14 pikseliä, pikselikoko `max(2, round(1,5·S))`, ja siluetti rajataan kiekon sisään;
  - keila on radiaaligradientti ±0,5 rad ja `66·S` pitkä, ja sen sisällä on kirkkaampi ydin ±0,175 rad.

## v0.57.0 — kartta pelkistetyksi, kirveeniskun venymät ja lyönnin tahti
- Kartta:
  - poistettu `decoAt`, `drawDeco`, seitojen riimuvihjeet, suuntaviivat, ruudukko ja reunan katkoviiva;
  - `art()` on jäljellä vain löydetyn seidan riimukiveä varten;
  - `drawPlayer` on nyt nuoli: kärki `10·S`, puolileveys `7·S`, lovi `2,5·S`, kun `S = 1 + min(0,4; zoom · 0,2)`.
- Kirveeniskun mittaus (luiden paikallinen kierto lepoasentoon nähden, testiselain):
  - Ennen: `lowerarm_r` kiertyi −82…+96° ja vaihtoi suuntaa iskun aikana. Ranteen taivutus oli 54–61° eli rajalla koko ajan. Käsivarret olivat osumassa täysin suorina (kahvan keskikohta 0,55 m hartioista, eli koko käden ulottuma).
  - `placeArm`: kyynärvarteen `LO_TW = 0,35`, kiertoluuhun `MID_TW = 0,3`, ja ranteen rajan vertailuasennossa on kierto `(1 − LO_TW)·θ`. `WRIST_MAX` 0,95 → 0,6 rad.
  - Avainasennot: osuma `c` (0,4; −0,34; 0) → (0,35; −0,29; 0) ja puraisu (0,33; −0,44; −0,02) → (0,3; −0,36; −0,02).
  - `clavicle`: nosto · 0,6 / 0,5 ja eteentyöntö · 0,45.
  - Jälkeen: kyynärpään kierto −38…+11°.
- Lyönti: `PUNCH_RATE = 0,85` (`P.t += dt · 0,85`, ja `fightT` jaetaan sillä).

## v0.58.0 — vino puunhakkuuisku ja sileät 3D-kuvakkeet
- Kirveenisku (`axe.js`):
  - Syy pään läpi meneviin käsiin: nostoasennon `c` oli (−0,02; 0,36; 0,17), eli suoraan pään yläpuolella, ja noston kaari kulki kasvojen edestä.
  - Uudet avainasennot (`c` ja `h` [eteen, ylös, oikealle]):
    - valmius (0,3; −0,26; 0,06) / (0,45; 0,85; 0,25);
    - nosto (0,14; 0,05; 0,27) / (−0,55; 0,55; 0,62);
    - puoliväli (0,3; −0,05; 0,23) / (0,05; 0,35; 0,94);
    - osuma (0,42; −0,38; −0,02) / (0,85; 0; −0,52);
    - puraisu (0,4; −0,44; −0,08) / (0,62; −0,12; −0,78).
  - Terän suunta: iskutason normaali `N = h(nosto) × h(osuma)`, ja terä on `N × varsi`. Tämä korvaa sivuakseliin perustuvan terän ja sen etumerkin käännön.
  - `swingPhase`:
    - nosto: lean −0,06 ja coil 0,45;
    - isku: lean −0,09 → 0,24 ja coil 0,49 → −0,3;
    - puraisu: coil −0,35.
  - `WRIST_MAX` 0,6 → 0,75.
  - Mitattu kirveen varsi osumassa (eteen, ylös, oikealle): ennen (0,5; 0,84; 0,21) eli ylös kasvoja kohti, jälkeen (0,87; 0,45; −0,21).
  - Kädet ovat osumassa 0,45 m pään alapuolella (ennen 0,3 m).
- Kuvakkeet:
  - `itemicons.js` renderöi koolla `min(512, 3n)` (`antialias`, `premultipliedAlpha: false`) ja pienentää puolittaen `imageSmoothingQuality = 'high'`. Puolikas tarkkuus, lähin naapuri -suurennus, alfan kynnystys ja musta ääriviiva on poistettu.
  - `invui.iconCv` käyttää `devicePixelRatio`-arvoa (enintään 3).
  - CSS `#inv canvas.ic` on `image-rendering: auto`.

## v0.59.0 — kirveenisku mittausten pohjalta
- Mittaustyökalu (testiselain):
  - Hahmon skinnatun verkon vartalopisteet ja normaalit lasketaan jokaisessa kuvassa (luut hip, spine_01–03, neck, head, jaw, upperleg).
  - Käsivarsien ja kirveen näytepisteiden tunkeutuma lasketaan 8 lähimmän pisteen normaaleista. Olkavarren säde on 5 cm, kyynärvarren 4,2 cm.
  - Lisäksi mitataan kyynärpään ja ranteen kulmat, ranteen raja-arvon ylitys, kyynärvarren kierto, varren ja terän suunta sekä vartalon kierto.
- Löydökset ennen korjausta:
  - Vasen käsivarsi upposi nostossa rintaan 19 cm (kyynärpää rintakehän keskellä).
  - Oikea kyynärpää taittui 20°:een.
  - Vasen ranne oli koko ajan rajalla.
  - `swingBody` käänsi rintaa väärään suuntaan: coil +0,49 tarkoitti 32° vasemmalle.
  - Iskutaso oli 60° kallellaan, ja puolivälin asento oli 0,48 tason ulkopuolella.
  - Oikean käden kiertotarve osumassa oli 115–155°, ja ranteen jäännöskulma 80–100°.
- Korjaukset (`axe.js`):
  - `swingBody`: `tw = −coil`.
  - Vartalon malli `TORSO`:
    - elliptinen sylinteri lantion luusta kaulan luuhun (puolisyvyys 0,10–0,16, puolileveys 0,12–0,20);
    - poikkileikkauksen kierto liukuu lantion suunnasta rinnan suuntaan;
    - pää on ellipsoidi (0,13 / 0,15 / 0,10).
  - `makeHull` ja `hullPen` laskevat tunkeutuman, ja kahvan keskikohta työnnetään ulos, jos ote osuisi vartaloon.
  - `swivel`: kyynärpään kiertokulman kustannus 10° välein. Kustannus koostuu tunkeutumasta² · 2500, ranteen taivutuksesta yli 25° · 2,2, poikkeamasta luontevasta suunnasta (alas ja ulos) · 0,6 ja kyynärpään noususta olkapään tasolle · 10.
  - `placeArm` ratkaisee käsivarren oikeasti jokaiselle ehdokkaalle, joka on enintään 1,2 parhaasta, ja lisää kyynärvarren todellisen kierron (`twistOf`): `max(0, |θ| − 1)² · 3 + 0,12·|θ|`. Lisäksi muutos edelliseen kuvaan maksaa 0,8 · (1 − cos), ja valinta hienosäädetään paraabelilla.
  - Vasemman käden kierto varren ympäri: rystyset poispäin vasemmasta olkapäästä, enintään ±1,2 rad.
  - Avainasennot 45° iskutasossa: nosto 135°, puoliväli 80°, osuma −10° ja puraisu −25°. Osuman `c` on (0,30; −0,28; −0,10) ja puraisun (0,27; −0,34; −0,15).
  - Kyynärpoikkeama `dev` on enintään 0,55 rad (ennen 0,9).
- Tulos 0,02 s välein koko heilautuksen ajan:
  - tunkeutuma enintään 5,0 cm (oikea) ja 4,1 cm (vasen), molemmat olkavarren kosketus rintaan;
  - oikea kyynärpää nostossa 52° ja osumassa 136–173°;
  - kyynärvarren kierto osumassa noin 60°;
  - varsi osumassa (0,96; 0,08; −0,26) eteen ja vasemmalle vaakasuoraan;
  - ei yksittäisiä kyynärpään hyppyjä.

## 0.60.0 — ranne ja peilattu kirveenisku
- Mittaus ennen (0.59): oikean ranteen kyynärpoikkeama nostossa 32–40°, vasen käsi irtosi varresta osumassa, palautuksen slerp vei ristissä olevan oikean käden vartalon läpi (tunkeutuma 18 cm, varsi pyörähti 1,34 s kohdalla).
- Korjaukset (`axe.js`):
  - Avainasennot: nosto 155° iskutasossa (h −0,83; 0,39; 0,39), osuma −22°, puraisu −35°, uusi lepoavain (`fixed`, ei peilata).
  - `bendCost` (rajat: kyynär 0,44, värttinä −0,21, koukistus 0,7, ojennus −0,6) ja `residualCost` ehdokkaiden kustannukseen `placeArm`issa.
  - Otteen korjaus: enintään 2 kierrosta, jotta nyrkki pysyy varressa.
  - Alemman käden vapaa kierto ψ haetaan oikealla IK:lla (−1,4…1,4, hienosäätö ±0,1), muutosnopeus enintään 6 rad/s.
  - Palautus IK:lla lepoavaimeen, oikealla ja vasemmalla omat painot (wR, wL).
  - `clampWrist`: lopullinen ranne rajataan anatomisiin rajoihin (kyynär 30°, värttinä 15°, ojennus 45°, koukistus 57°) pienimmällä kierrolla.
  - Peilaus: `swingMir` arvotaan iskun alussa; `swingBody` kääntää kierron, `pose` peilaa sivukoordinaatin. Peilatussa iskussa vasen käsi kantaa kirvestä SW_SWAP–BITE, vaihto sekoitetaan 0,1 s aikana (`placeTools`), ja oikea käsi liukuu 0,12 alemmas varressa.
- Tulos 0,05 s välein:
  - normaali isku: ranteen poikkeama enintään 30°, ojennus enintään 43°, tunkeutuma enintään 4,8 cm;
  - peilattu isku: ranteen poikkeama enintään 30°, ojennus enintään 43°, tunkeutuma enintään 5,8 cm (olkavarsi rintaa vasten palautuksessa);
  - lähikuvissa molemmat kädet varressa koko iskun ajan.

## 0.61.0 — kädet solmussa osumassa
- Mittaus ennen (0,9 s): vasen ranne pään suhteen [0,05 eteen; −0,42; −0,24], vasen kyynärpää 77° ja sivulla −0,40; oikea kyynärpää 124° olkapään korkeudella (−0,22 vs. −0,19). Oikean kyynärvarren ja varren välinen kulma 36°, eli ranteen olisi pitänyt taipua noin 54°. `clampWrist` (30°) kallisti varren ylös tai IK valitsi kyynärpään ylös.
- Korjaukset (`axe.js`):
  - `GRIP_TILT = 0,3`: työkalun akselit `tf`/`tk` käden akseleista; kiinnitys (`AXE_BASIS`), `handQ`, `placeTools` ja alemman käden ote käyttävät niitä. Ranteen mittaukset käyttävät edelleen anatomisia akseleita.
  - Osuma c (0,42; −0,33; 0,03), puraisu c (0,40; −0,38; −0,01).
  - Kätten väli `gap` 0,12 → 0,07 välillä p 1,5…1,95; myös peilatun iskun otteen liukuma ja kirveen siirto käyttävät sitä.
  - Kierto osumassa −0,3 → −0,15, puraisussa −0,2, palautuksen alussa −0,2.
  - `swivel`: kyynärpää olkapään tasolla `hi · 30` (ennen 10).
- Tulos 0,05 s välein:
  - normaali isku osumassa (0,95–1,15 s): kyynärpäät 173° / 147–154°, varsi (0,97; 0,02; −0,25) eli lähes vaakasuoraan eteen;
  - peilattu isku: kyynärpäät 119–124° / 173°;
  - kirves ei osu vartaloon kertaakaan; ranteen poikkeama enintään 30°;
  - kuvissa molemmat käsivarret ojentuvat eteen ja kohtaavat varressa.

## 0.62.0 — pohjassa pidetty isku ja nopeampi heilautus
- `input.js`: `lmb` = hiiren vasen pohjassa (asetetaan, kun lukitus on päällä; nollataan mouseupissa ja blurissa).
- `player.js`:
  - `atkHeld = input.lmb || input.down('Attack')` (kosketus), `atkWant = (consume || atkHeld) && !atkTired`.
  - Jos kestävyys ei riitä iskuun, asetetaan `atkTired`; se nollautuu vasta, kun nappi päästetään ylös.
  - Heilautus vaatii `SWING_ITEMS`-esineen, joten jousi ja vasara eivät käynnistä heilautusta pidosta.
  - `SWING_RATE = 1,2`: animaation aika kulkee nopeammin, joten mitatut asennot säilyvät ennallaan.
  - `SWING_ST = 8`.
- `inventory.js`: työkalujen iskunopeus (tietoruutu) 1,25 s.
- Testi (headless):
  - kirves, kestävyys 17: kaksi iskua perätysten, jonka jälkeen kestävyys ei riittänyt;
  - nyrkit: viisi lyöntiä, kestävyys 17 → 2.

## 0.63.0 — peilattu isku
- Mittaus ennen (peilattu, 1,05–1,2 s): oikea (alempi) kyynärpää olkapään tasolla, ranne −38°.
  - Olkalinja: oikea olka −0,07 eteen, vasen −0,03; tavallisessa iskussa oikea +0,01 ja vasen −0,11.
  - Kyynärvarren kierto alas suunnatulla kyynärpäällä: oikea 2,07 rad, kun tavallisen iskun vasemmalla 1,32 rad.
- Korjaukset (`axe.js`):
  - `swingBody(…, facing)`: peilatussa iskussa mitataan olkalinjan kulma a0 ennen kiertoa, ja kiertoon lisätään −2·a0 (rajattu ±0,25 rad).
  - Kirvestä kantaa aina oikea käsi; käden vaihdot ja `SW_SWAP` poistettu.
    - Peilatussa iskussa oikean käden ote on välin `gap` verran alempana, ja vasen on ylempänä (`gap·(2·mw − 1)`).
    - Oikean käden kierto varren ympäri (`rollSearch`, luonteva kyynärpää) kompensoidaan kirveen kiinnityksessä (`placeTools` roll).
    - `corr` pitää kirveen iskun asennossa, vaikka ranteen raja kääntäisi kättä.
  - Kierron haku: kyynärvarren kierron kustannus mukaan, hakualue ±3 rad.
  - `swivel`: `hi2 = low · max(0, E.y − S.y + 0,2) · 12`.
  - Osuman `h` on (0,9; −0,2; −0,38) ja puraisun (0,84; −0,3; −0,45).
- Tulos 0,05 s välein:
  - peilattu isku: ranne enintään 26° sivulle ja −26° ylös, kyynärpäät osumassa 123° / 173°, oikea kyynärpää alhaalla ja ulkona;
  - tavallinen isku: ranteet rajoissa, varsi osumassa (0,78; 0,18; −0,6);
  - kirves ei osu vartaloon kummassakaan iskussa.

### v0.64.0 — kestävyyden tasapaino ja raskaampi lyöntiasento
- `player.js`: `SWING_ST` 8 → 18, uusi `PUNCH_ST` = 7 (ennen kovakoodattu 3). Palautumisen viive: kirves 1 → 1,3 s, lyönti 0,8 → 1 s. Palautuminen 22 → 18/s.
- Suojan jatkuva `stDelay ≥ 0,5` poistettu; suojassa palautuminen kerrotaan 0,5:llä. Osuma suojaan vie edelleen 14.
- Jalat lyönnissä ja iskussa (`fgw`-asento): `FIGHT_AB` = 0,1 rad reiden sivukulma (nilkka kumoaa, kuten suoja-asennossa), `FIGHT_DIP` = 0,055 m (ennen 0,025), porrastus vasen +0,06 / oikea −0,05 m.
- Ruoka (`main.js` `updateFood`): `maxSt = BASE_ST (60) + siunaukset + Σ F.st · foodFactor`, 3 paikkaa, sama ruoka voi olla useassa paikassa. Toimii, ei muutoksia.

### v0.65.0 — ruoka- ja elinvoimasysteemin uudistus
- `food.js`:
  - `FOODS` = { fill, st | hp | heal, slow }.
  - `BASE_HP` 50, `BASE_ST` 60, `BONUS_T` 240 s, `HUNGER_T` 1200 s, `HUNGRY` 25.
  - `hpRegen(h) = 1,5 · clamp((h − 15) / 70)`, `stRegenMul(h) = 0,5 + 0,5 · clamp(h / 25)`.
- `main.js`:
  - `updateFood`: nälkä −100/1200 · `hungerMul` · (paisti ? 0,5 : 1) / s; bonusten ajastus; `maxHp`/`maxSt` = pohja + siunaus + bonus.
  - `eatItem`: ei syödä, jos nälkä ≥ 97; heti-parannus `heal + fill · 0,25`.
  - Tallennus: `hunger`, `buffs`, `slowT` (vanha `food` ohitetaan).
  - Kuollessa bonukset nollataan ja nälkä on vähintään 50.
- `player.js`:
  - `hungerMul`: juoksu tai uinti 1,6, taistelu tai suoja 1,3, liike 1, paikallaan 0,6.
  - `weak()` = 1,25 tyhjällä vatsalla; kerroin sprinttiin, uintiin, lyöntiin ja kirveeseen.
  - Vanha `foodRegen` ja tasainen 0,8/s on korvattu `hpRegen`illa.
- `hud.js`:
  - `ROWS.fd` (ohuempi rivi, ruisreikäleipäsolki); kierukkanauha siirretty nälkäpalkin alle.
  - Palkin pituus on `rowLen(max) = 20 + FR + max · 1,4 + CAP`. Näytetty maksimi liukuu (dt · 4), ja pohja rakennetaan uudelleen, kun pituus muuttuu yli 0,4 yksikköä.
  - Kankaan leveys `VW` = 230.
  - `bonusAnchor(key)` antaa bonuskuvakkeiden paikat.
- `ui.js`: `bonusIcons(p)` korvaa `foodSlots`in. `#food` on poistettu, ja tilalle tuli CSS `#vitals .bonus`.
- Testi (`hud.cjs`): lakka nostaa maxSt:n 60 → 90, paisti maxHp:n 50 → 80, nälkä 40 → 58 → 98; sieni hylätään täydellä vatsalla. Kuvissa palkit pitenevät, ja kuvakkeet ovat palkkien perässä.

### v0.65.1 — yhtenäiset palkit, bonusosa palkin sisällä
- `hud.js`:
  - `ROWS.fd` on samankokoinen kuin muut (r 11, korkeus 15, x 20–140). `VW` 142, `VH` 71.
  - `rowLen` ja palkin pituuden muutos on poistettu.
  - `bonusZone(R, b, f)` piirtää bonusosan putken pikseleihin ennen `pixelize`a: kultainen lovi kohdassa b = pohja/maksimi, kultaiset reunaviivat ylä- ja alalaidassa ja kultainen hohde tyhjässä osassa.
  - Maksimi liukuu yhä (dt · 4), joten lovi liikkuu pehmeästi.
  - `BONUS_ICON` = 17 yksikköä kaikille kuvakkeille.
- `main.js` laskee `bonusHp` ja `bonusSt`, ja `ui.bars` välittää niistä pohjan `vitalsUpdate`lle.

### v0.65.2 — devtools
- `devtools.js`: esineen anto (`select` + määrä), kaikki ruoat, työkalut ja esineet, repun tyhjennys, nälän asetus ja bonusten poisto. Vanha `dv-res` iteroi `Inventory`-olion kenttiä, nyt se lisää `kind === Materiaali` -esineet. Testattu selaimessa.

### v0.66.0 — 3 ruokaa kerrallaan
- `p.buffs` on nyt taulukko [{k, t}], ja `FOOD_MAX` = 3. Bonukset summataan. Sama `k` hylätään, kun se on aktiivinen, eikä 4. ruokaa voi syödä. Sieni ei vie paikkaa.
- `ui.bonusIcons` asettaa 3 kuvaketta rivissä oman palkin perään. Tallennus on muodossa `buffs: [[k, t]]`.
- Testattu: kaksi lakkaa hylätään, lakka + mustikka antaa maxSt 105, neljäs ruoka hylätään.

### v0.66.1
- `eatItem`: ehto `hunger >= 97` poistettu, ja täyttö rajataan arvoon 100. Testattu: uudessa pelissä (nälkä 100) lakka, mustikka, paisti ja sieni onnistuvat; toinen lakka ja neljäs ruoka hylätään.
## 2026-12-17 — Rakennustilan käyttöliittymän ja sijoituspalautteen overhaul (v0.68.0)
- Käyttäjän pyyntö 219: panosta rakennuselementtiin, älä muuta muuta aihetta tai tee uusia materiaaleja; tee työkalusta selkeä ja hyvin toimiva. Vasen sijoittaa, rulla kiertää ja oikea avaa valikon, koska se on varattava valikon käyttöön. Aiempi rullakierto ei toiminut.
- `src/buildui.js`: rakennusvalikko järjestettiin osastoihin, nimettyihin palakortteihin ja tekniseen tietopaneeliin. Kuvakkeet käyttävät nykyisiä rakennuskuvia; materiaalit ja mallit pysyivät ennallaan.
- `src/index.html`: rakennusvalikon korttien ja osastojen pronssikehykset, valinta- ja hover-tilat sekä versio 0.68.0.
- `src/builds.js`: haamupaikan HUD-palaute kertoo, onko ruutu vapaa, jo käytössä vai estyykö rakentaminen aineiden puutteen vuoksi. Korvaava rakennusosa ei voi enää mennä samaan rakennusruutuun. Oikea hiiri ei pura; X purkaa.
- Nuotio käyttää haamussa olemassa olevaa kivikehämallia. Nuotion voi myös purkaa X:llä; materiaalit palautuvat ja herätyspaikka vaihtuu aloituspaikkaan, jos se oli purettu nuotio.
- `src/input.js`: ikkunatason rullakuuntelu normalisoi vierityksen ja käyttää erillisiä kertymiä rakennuskiertoon ja kamera-zoomaukseen. Rullaa ei nollata, jos yhden askelen raja ei vielä täyty.
- `src/main.js`: oikea hiiri avaa aina rakennusvalikon vasemman hiiren avatessa sen vain, jos rakennusosaa ei ole valittu.
- Tarkistus: JavaScriptin `node --check` kaikille muokatuille lähdemoduuleille ja `npm run build`; build loi `dist/saraja.html`.
## 2026-12-17 — Rakennuskierto, ruudukkoasetus ja kantavuus (v0.69.0)
- Käyttäjän pyyntö 220: korjaa toimimaton hiiren rulla ja R, tuo napsautuksen asetus näkyviin ja toteuta rakenteiden tuenta/kuormitus niin, että liian korkea seinäpino ei pysy pystyssä.
- `src/input.js`: R, rulla ja kosketuksen KÄÄNNÄ ohittavat frame-pohjaisen pressed-jonon ja kutsuvat yhteistä `BuildSystem.rotate`-metodia. Rullakertymät säilyvät laitekohtaisesti, eikä kamera zoomaa rakennustilassa.
- `src/builds.js`: lisättiin ruudukkonapsautuksen päälle/pois (vapaa vaakasuuntainen sijoitus), rakennuskappaleiden tukiketjun tarkistus, materiaalikohtaiset korkeusrajat, yläpuolisen kuorman vaikutus ja kahden tuen vaatimus katoille sekä korotetuille lattioille. Estetty sijoitus näkyy punaisena. Tukiosan poistaminen romahduttaa siitä riippuvat epävakaat osat ja palauttaa materiaalit.
- `src/buildui.js` ja `src/index.html`: ruudukkonapsautuksen painike sekä suunta- ja kantavuuspalautteet; versio 0.69.0. Uusia materiaaleja tai assetteja ei lisätty.
- Tarkistus: lähdekoodin syntaksitarkistus, rakenteellisen tuennan simulaatio ja `npm run build`.

### v0.70.0 — rakentamisen uudistus (Codexin v0.67–0.69 päälle)
- `builds.js`:
  - Kierto tallennetaan asteina; tallennuksen 7. kenttä on 1, ja vanhat tallennukset muunnetaan (`rot · 90`).
  - `boxesOf` laskee vinon kierron ympäröivän laatikon.
  - `snap` käyttää osuman normaalia (`aim` palauttaa `n`):
    - kyselypiste `P + n · 0,08`;
    - yläpinta: y = P.y; alapinta: y = P.y − korkeus;
    - sivupinta: sama laji → `hit.y`, lattian reuna → lattian yläpinta, muuten lähempi taso;
    - seinä valitsee lähimmän ruudun reunan (`rot` 0/90 + 180, jos oma kierto ≥ 180);
    - maaston osuma tarkennetaan puolitushaulla.
  - Kantavuus (`computeStab`): maadoitettu pala (maasto ≥ y − 0,35 jossain kohtaa jalanjälkeä) = 1. Arvo levitetään Dijkstralla, suurin arvo ensin. Liitos `link`: 'v' (yläpinta ≈ alapinta ja vaakapäällekkäisyys), muuten 'h'. LOSS: puu 0,125 / 0,2, kivi 0,05 / 0,4. Pala ≤ 0 → romahtaa.
  - `stabAt` laskee haamun arvon naapureista.
  - `occupied`: päällekkäisyys yli 30 % pienemmän palan tilavuudesta (katoille ympäröivä laatikko).
  - Kantavuusvärit: emissiiviset materiaalikopiot (`tintMat`, välimuistissa); `applyTint` vaihtaa ne, kun vasara on kädessä.
  - Animaatiot: asetus 0,2 s:n ponnahdus; romahdus = putoaminen 0,9 s, kierto ja pölypilvi.
  - Asetukset tallentuvat avaimeen `localStorage['saraja-build']`.
  - `showHud` päivittää rakennus-HUDia (`#bhud`).
- `input.js`: Shift + rulla → `builds.cycle`.
- `main.js`: näppäinvihjeet piilotetaan, kun pala on valittu (HUD näyttää ne).
- `buildui.js`: uusi asettelu (välilehdet, 4 × 2 kuvakeruutua, tiedot ja asetukset).
- Testi (`bt.cjs`), kaikki odotetusti:
  - lattia maastoon, lattian kylkeen viereen, seinät lattian reunoille, seinä seinän päälle, lattia seinän yläreunaan;
  - ulokkeen kantavuus 0,625 → 0,425 → 0,225 → 0,025 → ei tukea;
  - alemman seinän purku romahduttaa 5 palaa.

### v0.71.0 — Rakentaminen-valikko
- `buildui.js` kirjoitettu uusiksi:
  - Asettelu: välilehdet (TAB), palaruudukko 4 × 2 (GRID), työkalurivi (TOOL) ja tekninen kortti (DET).
  - Mittapiirros `planOf(id)`: mallin laatikoiden 8 kulmaa (`geometry.boundingBox`, `matrixWorld`) ja 12 särmää projisoidaan ortografisesti edestä (x–y) ja ylhäältä (x–z). Piirto tuohipohjalle (lenttisellit, vinjetti) laitteen tarkkuudella; mittaviivat ja -luvut.
  - Ruutujen kehykset piirretään vain valitun osaston paloille (`bgCat`).
- `building.js`: uudet nimet ja kuvaukset, `BUILD_CATS` (Sisusta, Piha) ja `BUILD_LORE` (8 uskomusta).

### v0.72.0 — 3D-esikatselu ja speksit
- `building.js`: jokaisella palalla on `desc` ja `spec { kanto (kg), saa 1–5, luja 1–5, ika }`. Kantamattomilla osilla ei ole `kanto`-arvoa.
- `buildui.js`:
  - Mittakuva/3D-valitsin, joka tallentuu `localStorage`-avaimeen `saraja-build-view`.
  - 3D-näkymällä on oma `WebGLRenderer` v3d-canvasilla. Pala tehdään `builds.build(id)`-kutsulla pivotin keskelle, ja kamera sovitetaan laatikon koon mukaan. rAF-silmukka pyörittää palaa nopeudella 0,7 rad/s vain, kun valikko on auki ja 3D valittuna.
  - Spekseissä kantaa ylöspäin ja ulokkeena tulevat `BP`-arvoista.
  - Aineet näytetään vihreänä tai punaisena muodossa [on/tarve] ✔/✘-merkillä.

### v0.73.0 — Puulaadut
- Tutkimus (EN 350 ja Rakentajain kalenteri / Luke / Svenskt Trä):
  - Männyn sydänpuu kuuluu luokkaan 3–4. Se on kotimaisista puista ainoa luontaisesti lahoa ja hyönteisiä kestävä.
  - Kuusi kuuluu luokkaan 4, ja koivu, leppä ja haapa luokkaan 5 (ei kestävä).
  - Koivu on silti lujaa ja sitkeää, joten se sopii työkaluihin ja huonekaluihin.
- `inventory.js`:
  - Uudet esineet `ydinpuu` ja `jalopuu`.
  - `ANY_WOOD`, `need(k)` ja `takeNeed(k, n, slots)`: reseptin `puu` hyväksyy minkä tahansa puulaadun (järjestys puu → jalopuu → ydinpuu). `hasAll`, `canCraft`, `craft` ja `invui renderNeed` käyttävät niitä.
- `world.js`: `TYPES[x].extra = [[esine, määrä, todennäköisyys]]` lisäsaaliiksi; `main.js` jakaa ne kaadettaessa.
  - Honka: ydinpuu 3 (+1 satunnaisesti) ja puu 2.
  - Kelo: ydinpuu 3–4 ja puu 1.
  - Konkelo: ydinpuu 2–3.
  - Mänty: puu 2–3 ja ydinpuu 50 %.
  - Suomänty: ydinpuu 30 %.
  - Koivu: jalopuu 50 %; hieskoivu 35 %; haarakoivu 1 + 50 %.
- `building.js`:
  - `WOOD` (nimi, v/h-menetys, sävy), `pieceWood(p)` (kallein puulaatu kustannuksista) ja `woodTone`.
  - Johdetut palat `base`-kentällä: honkapylvas, honkaorsi, honkaseina.
  - Ikonit sävytetään puulaadun mukaan.
- `builds.js`:
  - `BP[id].wood` ja johdannaiset luodaan PIECESistä.
  - `mat(id)` palauttaa `WOOD`-arvon.
  - `matsFor(w)` tekee puulaadulle omat lankku- ja hirsitekstuurit (`makeMats(wood)` ja `TONE`).
- `buildui.js`: kantavuus kerroksina ja paloina lasketaan `WOOD`-arvoista (floor(1/v), floor(1/h)); alarivillä näkyy puulaatu.
- `hud.js` ja `itemicons.js`: puulaatujen kuvakkeet.
- Testi `wood.cjs`:
  - Kirves syntyi jalopuusta ja ydinpuusta ilman tavallista puuta.
  - Kantavuus 9 pylvään pinossa: tavallinen 1,00 → 0,02 → 0 (9. pylväs ei pysy), honka 1,00 → 0,36.

### v0.74.0 — Työkalutasot ja puiden lukitus
- `inventory.js`: `WEAPONS[x].tier`; kivikauden välineet ovat tasoa 1.
- `world.js`:
  - `TYPES[x].tier`: honka, kelo ja konkelo ovat tasoa 2.
  - `extra`-alkiossa on valinnainen vähimmäis- ja enimmäistaso: mänty antaa tasolla 1 lisäpuuta (50 %) ja tasolla 2+ ydinpuuta (50 %).
  - Koivujen jalopuusaalis poistettiin.
- `main.js resolveSwing`: liian kova puu kimmottaa iskun (kivi-ääni, kipinät, ilmoitus enintään 4 s välein) eikä vähennä kestoa.
- `builds.js`: Höyläpenkin `use` → `carve()`: 3 puuta ja 1 tuohi antavat 1 jalopuun. Toimintokehote: "Veistä jalopuuta (3 puuta + tuohi)".
- Testi `tier.cjs`:
  - honka ja kelo eivät kaadu kivikirveellä (kesto säilyy, ilmoitus näkyy);
  - mänty antaa 3–4 puuta ilman ydinpuuta;
  - Höyläpenkki veisti 7 puusta ja 2 tuohesta 2 jalopuuta ja antoi sitten puutosilmoituksen.

### v0.75.0 — Puun määrät koon mukaan
- `world.js`: `drop = [esine, vähintään, enintään]` (vanha muoto `[esine, n]` antaa n–n+1, kivet). `extra = [esine, vähintään, enintään, todennäköisyys, taso0, taso1]`.
- `main.js`: saaliit kerätään esineittäin yhteen ennen `gain`-kutsua.
- Testi `tier.cjs`: mänty 13, kuusi 11, koivu 6, tervaleppä 4; honka kimpoaa edelleen.

### v0.76.0 — Puiden kestopisteet ja nyrkki
- `world.js`:
  - Uudet `hp`-arvot (kivikirves 2 / isku).
  - `soft: true` taimelle, suomännylle ja pokkelolle (suokelo).
- `inventory.js`: `WEAPONS.kivikirves.axe = true`.
- `main.js resolveSwing`:
  - Isku vahingoittaa vain, jos väline on kirves tai puu on pehmeä; muuten puu ottaa 0,02 vahinkoa.
  - `it.hitT`: yli 30 s koskematon puu palautuu täyteen kestoon.
  - Ilmoitus enintään 6 s välein.
  - Tason tarkistus (kimpoaminen) vain kirveelle.
- Testi `tier.cjs`:
  - nyrkki: kuusi 12 → 11,8 kymmenestä iskusta, taimi kaatui 2 iskulla;
  - kivikirves: kuusi 6, koivu 5, tervaleppä 4 ja suomänty 2 iskua;
  - honka nyrkillä vain naarmu.

### v0.76.1
- `world.js`: taimen `hp` 2 → 3 (kivikirves 2 iskua, nyrkki 3).

### v0.77.0 — Kirstu
- `inventory.js`:
  - `CHEST_N = 24`.
  - `ext`: avoimen kirstun paikat; indeksit INV_N.. osoittavat niihin (`at`, `put`).
  - `move` toimii säiliöiden välillä.
  - `quick`: kirstu auki → reppu ↔ kirstu (kirstusta repun paikkoihin, sitten pikavalikkoon).
- `invui.js`:
  - Kirstutila (`setChest`, `placeMode`): välilehdet, hahmo, tiedot ja valmistus piilotetaan.
  - Paneelit KL (kirstu 8 × 3) ja KR (reppu 6 × 4 + pikavalikko 8). `pageKey` sisältää tilan.
  - Painikkeet ja `chestAll(0 | 1)`.
  - `holeRect` ei piirrä hahmoa kirstutilassa.
- `builds.js`:
  - `b.items` arkulle.
  - Tallennuksen 8. kenttä on sisältö.
  - `use` → `g.openChest(b)`.
  - Täyden kirstun purku estetään.
- `main.js`: `openChest`; repun sulkeminen sulkee kirstun ja tallentaa.
- Testi `chest.cjs`:
  - Talleta samat: puu 80 → kirstuun.
  - Pikasiirto kivi → kirstuun ja raahaus kirstusta reppuun.
  - Tallennus/lataus säilyttää sisällön ja Ota kaikki tyhjentää kirstun.
  - Suljettu kirstu palauttaa tavallisen repun.

### v0.78.0 — Kirstu päällekkäin ja pinon jakaminen
- `invui.js`:
  - Kirstutilan paneelit KT (kirstu 8 × 3) ja KB (reppu 8 × 3 + pikavalikko).
  - Laskurit ovat otsikkorivillä, ja Ota kaikki on pieni nappi (CB) yläkulmassa.
  - Käsi (`hand`): `takeToHand`, `dropHand` (vasen kaikki / oikea yksi / vaihto) ja `returnHand` (sulku tai kirstun vaihto palauttaa lähtöruutuun, sitten reppuun ja kirstuun).
  - Määrävalitsin `.qty` (`openQty` / `qtyTake`).
  - `setChest` palauttaa käden ennen `ext`-vaihtoa.
- Testi `chest2.cjs` (oikeat hiiritapahtumat):
  - oikea kirstun 10 puun päällä → käteen 5, vasen tyhjään → 5;
  - Ctrl 13/50 → käteen 13, oikea → 1 kirstuun;
  - sulku palauttaa 12 lähtöruutuun.
