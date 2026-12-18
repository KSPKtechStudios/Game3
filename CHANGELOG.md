# Muutosloki

Muoto mukailee [Keep a Changelog](https://keepachangelog.com/fi/1.1.0/) -käytäntöä.

## [0.78.0] — 2026-12-18
### Muutettu
- **Kirstun ikkunassa kirstu ja reppu ovat päällekkäin:** ylhäällä kirstu (8 × 3), alla reppu (8 × 3) ja pikavalikko.
- Isot "Ota kaikki"- ja "Talleta samat" -napit poistettiin. Pikasiirto hoituu Shift+napsautuksella, ja kirstun oikeassa yläkulmassa on pieni **Ota kaikki** -nappi.
### Lisätty
- **Pinon jakaminen** (kirstussa ja repussa):
  - **Hiiren oikea** ottaa puolet pinosta käteen.
  - **Ctrl + vasen** avaa määrävalitsimen (liukusäädin ja Ota).
  - Kädessä oleva pino pudotetaan vasemmalla. Oikea pudottaa yhden kerrallaan, ja eri esineen päällä vasen vaihtaa paikkaa.
  - Ikkunan sulkeminen palauttaa käden sisällön.
  - Repussa hiiren oikea syö ruoan kuten ennenkin. Muiden esineiden päällä se jakaa pinon.

## [0.77.0] — 2026-12-18
### Lisätty
- **Kirstun säilytys.** Kirstu avautuu E:llä omaan ikkunaansa repun tyyliin:
  - vasemmalla **Kirstu: 24 paikkaa** (8 × 3), eli kokonainen repullinen tavaraa (reppu 24 + pikavalikko 8);
  - oikealla oma reppu ja pikavalikko.
  - Tavaraa siirretään raahaamalla, napsauttamalla tai Shift+napsautuksella. Numeronäppäimet vievät pikavalikkoon.
  - **Ota kaikki** siirtää kirstun sisällön reppuun.
  - **Talleta samat** vie kirstuun repun tavarat, joita kirstussa jo on (pikavalikko jää koskematta).
  - Sisältö tallentuu peliin. Täyttä kirstua ei voi purkaa: "Tyhjennä kirstu ennen purkamista."

## [0.76.1] — 2026-12-18
### Muutettu
- Taimi kestää enemmän: kivikirveellä se kaatuu kahdella iskulla, nyrkillä kolmella.

## [0.76.0] — 2026-12-18
### Muutettu
- **Puilla on järkevät kestopisteet.** Kivikirveellä kaatamiseen tarvitaan:
  - taimi 1, kitukasvuinen suomänty ja suokelo 2;
  - nuori koivu ja kataja 2, lahopuu ja kanto 3;
  - tervaleppä ja hieskoivu 4, koivu 5;
  - kuusi ja mänty 6, haarakoivu 7, aarnikuusi 9 iskua.
  - Paremman kirveen puut: konkelo 5, kelo 7 ja honka 10 iskua.
- **Nyrkein ei kaadeta puuta.** Poikkeuksena ovat taimet ja pienet suopuut (suomänty, suokelo), jotka kaatuvat nyrkilläkin parista kolmesta iskusta.
  - Isoon puuhun nyrkki (ja muut välineet kuin kirves) tekee vain naarmun.
  - Koskematon puu toipuu 30 sekunnissa, joten sitä ei saa käytännössä koskaan kaatumaan.
  - Ilmoitus: "Nyrkein ei puuta kaadeta. Tarvitset kirveen; taimia ja risuja saa ilmankin."
- Alkupelissä puuta saa ennen kirvestä siis vain risuista maasta ja hakkaamalla taimia nyrkein.

## [0.75.0] — 2026-12-18
### Muutettu
- **Puista saa paljon enemmän puuta**, ja määrä riippuu puun koosta:
  - Aarnikuusi 16–20, iso kuusi 10–13 ja iso mänty 12–15 (paremmalla kirveellä 4–6 ydinpuuta ja 8–10 puuta).
  - Honka 8–10 ydinpuuta ja 6–8 puuta. Kelo 5–7 ydinpuuta ja 2–3 puuta, konkelo 4–5 ydinpuuta ja 1–2 puuta (molemmat paremmalla kirveellä).
  - Haarakoivu 9–12, koivu 6–8 ja hieskoivu 5–7.
  - Tervaleppä 4–5, nuori koivu 2–3, lahopuu 2–3, kanto ja kataja 1–2.
  - Taimi ja kitukasvuinen suomänty 1.
- Saman puun saaliit lasketaan yhteen yhdeksi ilmoitukseksi (esim. "+14 puuta").

## [0.74.0] — 2026-12-18
### Muutettu
- **Kirveillä on taso.** Kivikirves ja nyrkki ovat tasoa 1.
  - Kova honka, kelo ja konkelo vaativat tason 2 kirveen, joka tulee rautakaudella. Kivikirveen terä kimpoaa ("Terä kimpoaa kovasta hongasta. Tarvitset paremman kirveen."), joten ydinpuuta ei saa enää alkupelissä.
  - Mänty antaa kivikirveellä vain tavallista puuta (2–4). Paremmalla kirveellä siitä saa joskus ydinpuuta. Suomännyn ydinpuu vaatii samoin paremman kirveen.
- **Jalopuuta ei enää saa kaatamalla.** Se veistetään **Höyläpenkillä**: E penkin vieressä, 3 puuta ja 1 tuohi antavat 1 jalopuun. Tuohi kertoo, että puu on koivua.
- **Höyläpenkki** tehdään taas pelkästä puusta (10), joten se on alkupelin ensimmäinen etappi. Kirstu vaatii yhä jalopuuta.
- Haarakoivusta saa nyt 3–4 puuta.

## [0.73.0] — 2026-12-18
### Lisätty
- **Puulaadut.** Kaikki puu ei ole enää samaa. Laadut perustuvat todellisten puulajien lahonkestävyyteen (EN 350):
  - **Puu:** kuusi, tervaleppä, taimet, risut, lahopuu, nuoret puut ja suurin osa tavallisesta männystä. Pehmeää, lahoaa ulkona pian ja kantaa vähiten. Hyvää alkuun, polttopuuksi ja varsiin.
  - **Ydinpuu:** männyn pihkainen sydänpuu, kotimaisista puista ainoa luontaisesti lahoa kestävä. Sitä saa vanhasta hongasta (3–4) ja kelosta tai konkelosta (2–4). Tavallisesta männystä saa joskus yhden, suomännystä harvemmin.
  - **Jalopuu:** täysikasvuisen koivun tiivis, luja ja sitkeä puu. Sitä käytetään hienoihin työkaluihin, huonekaluihin ja koristeisiin, mutta ulkona se lahoaa. Haarakoivusta saa aina, koivusta usein ja hieskoivusta joskus.
- Uudet ydinpuupalat käyttävät samaa mallia punertavana:
  - **Honkapylväs** (2 ydinpuuta): kantaa 12 kerrosta ylöspäin ja 6 palaa ulokkeena; tavallinen pylväs kantaa 7 ja 4.
  - **Honkaorsi** (1 ydinpuu).
  - **Honkahirsiseinä** (3 ydinpuuta).
- Puulaaduilla on omat kuvakkeet: punainen ydinpuuhalko ja valkokuorinen koivuhalko.
### Muutettu
- Rakennuspala vaatii oman puulaatunsa. Puulaatu ratkaisee palan kantavuuden ja näkyy teknisessä kortissa.
- **Höyläpenkki** vaatii nyt 4 jalopuuta ja 6 puuta, **Kirstu** 3 jalopuuta ja 5 puuta. Ne ovat vaaleaa koivua.
- Tavallisesta puusta tehdyt rakenteet kantavat vähemmän kuin ennen: 7 kerrosta ylöspäin ja 4 palaa ulokkeena (ennen 8 ja 5).
- Askartelussa (kirves, vasara, jousi, nuolet, soihtu…) kelpaa mikä puu vain. Tavallinen puu kuluu ensin.
- Lahoaminen ja tervaus tulevat myöhemmin. Sään kesto ja käyttöikä ovat vielä tietoa.

## [0.72.0] — 2026-12-18
### Lisätty
- Rakentaminen-valikon teknisessä kortissa on pieni valitsin **Mittakuva / 3D**. 3D-näkymässä valittu pala pyörii hitaasti. Valinta muistetaan.
- Jokaisella palalla on oma kuvaus, esimerkiksi tukipylväs: "Puupylväs, joka ajaa asiansa. Turha kuitenkaan odottaa pitkää käyttöikää."
- Palojen speksit:
  - **kantokyky** kiloina ja pykälinä;
  - **kantaa ylöspäin** (kerroksia ja metrejä) ja **kantaa ulokkeena** (paloja ja metrejä);
  - **sään kesto**, **lujuus** ja **käyttöikä**.
  - Kantamattomissa osissa lukee "Ei kantava osa".
  - Sään kesto ja käyttöikä ovat toistaiseksi vain tietoa. Kuluminen ja tervaus tulevat myöhemmin.
### Muutettu
- Tarvittavat aineet näkyvät selvästi: vihreä ✔ ja [52/2], kun ainetta on tarpeeksi, punainen ✘, kun ei ole.

## [0.71.0] — 2026-12-18
### Muutettu
- Rakennusvalikko on uudistettu "insinöörimäiseksi" pelin muiden valikoiden tyyliin:
  - Valikon nimi on nyt **Rakentaminen**.
  - Osastot ovat välilehtinä kuvakkeineen: Perustus, Seinät, Katto, Sisusta ja Piha.
  - **Tekninen kortti** valitulle palalle:
    - mittapiirros tuohelle edestä ja ylhäältä, mittaviivat ja mitat metreinä sekä 0,5 m:n piirustusruudukko;
    - taulukossa mitat, kiinnitys (ruudun keskelle, reunalle, kulmaan tai vapaa) sekä kantavuus ylöspäin ja ulokkeena pykälämittareina;
    - tarvittavat aineet.
  - Rakennusasetukset (ruudukko, kiertoaskel, kantavuusvärit) ovat työkalurivinä palojen alla.
  - Alareunassa vaihtuu vanhan kansan rakentamisuskomus, esimerkiksi "Nurkkakiven alle pantiin hopearaha, jotta talon onni pysyisi."
  - Valikko avautuu viimeksi valitun palan kohdalta, ja painikkeessa lukee "Rakenna".
- Palojen nimet ja kuvaukset on muutettu perinteisemmiksi: Lankkulattia, Kiveys, Orsi, Akkunaseinä, Lankkuovi, Kivimuuri, Turvekatto, Harjahirsi, Höyläpenkki, Kirstu ja Laveri.

## [0.70.0] — 2026-12-18
### Muutettu
- Rakentamisen tuntuma ja fysiikka on tehty uusiksi:
  - **Napsautus lukee tähdätyn pinnan:**
    - Tähtää palan yläpintaan, niin uusi pala menee sen päälle (esim. seinä seinän päälle tai lattia seinien päälle).
    - Tähtää palan kylkeen, niin uusi pala menee viereen samaan tasoon (esim. lattiaa jatketaan reunasta).
    - Seinän kylkeen tähdätty lattia nousee seinän yläreunan tasoon.
  - Seinä valitsee itse lähimmän ruudun reunan kumpaan tahansa suuntaan. Kierto vaihtaa vain puolta, esimerkiksi oven aukeamissuunnan.
  - Haamu liukuu pehmeästi napsautuskohdasta toiseen. Asetettu pala ponnahtaa paikalleen.
  - **Asetukset (rakennusvalikko, muistetaan):**
    - ruudukkonapsautus päälle tai pois;
    - kiertoaskel 90°, 45° tai 15° (rakenneosat ruudukossa aina 90°);
    - kantavuusvärit näkyvissä tai piilossa.
  - **Ohjaus:**
    - Ctrl pohjassa: vapaa sijoitus ilman ruudukkoa.
    - Shift + rulla: seuraava tai edellinen pala samasta osastosta.
  - **Kantavuus Valheimin tapaan:**
    - Maahan tukeutuva pala kantaa 100 %, ja jokainen liitos heikentää tukea.
    - Puu kantaa 8 palaa ylöspäin ja 5 palaa ulokkeena. Kivi kantaa 20 palaa ylöspäin mutta vain 2 ulokkeena.
    - Tuettomaksi jäävää palaa ei voi asettaa.
    - Kun vasara on kädessä, palat ja haamu värjäytyvät: sininen on vahva, vihreä hyvä, keltainen heikko ja punainen lähes romahtava.
    - Kun tuki puretaan, tuettomat palat putoavat ja hajoavat pölypilveen, ja niiden aineet palautuvat.
  - **Päällekkäisyys:** samaan paikkaan ei voi asettaa palaa toisen sisään. Nurkkaliitokset ja seinän pään pylväät sallitaan.
  - **Rakennus-HUD oikeassa alakulmassa:** valittu pala, kierto, napsautustila, kantavuuspalkki, hinta (sekä se, paljonko aineita on mukana), estävä syy ja ohjaimet.
  - **Rakennusvalikko:**
    - Osastot ovat välilehtinä ylhäällä, ja palat isoina kuvakeruutuina.
    - Sijoitusvinkki ja kantavuustiedot näkyvät valitun palan kohdalla.
    - Rakennusasetukset ovat omana osionaan.
    - Ruutu harmaantuu, jos aineet eivät riitä.

## [0.69.0] — 2026-12-17
### Korjattu
- Rakennuskierto käsitellään suoraan näppäin- ja rullatapahtumasta, joten se ei katoa pelisilmukan input-nollauksessa. R ja kosketusohjauksen kääntöpainike käyttävät samaa kiertoa.
### Lisätty
- Rakennusvalikossa on näkyvä ruudukkonapsautuksen päälle/pois-asetus; pois päältä palat voi sijoittaa ilman vaakasuuntaista ruudukkoa.
- Rakennusosille lasketaan kantava tukiketju ja rajallinen kuormitus: puurungon korkeusraja on 8 m, kivituen 14 m, ja kuorma pienentää tukien kapasiteettia. Katto ja korotettu lattia vaativat vähintään kaksi kantavaa tukea.
- Ylikuormitettu tai tuettomaksi jäävä osa näkyy punaisena eikä sitä voi asettaa. Tuen purkaminen romahduttaa siitä riippuvat osat ja palauttaa niiden aineet.
- Rakennushaamu ja HUD näyttävät suunnan, kantavuustilan ja sijoituksen estävän syyn.

## [0.68.0] — 2026-12-17
### Muutettu
- Rakennusvalikko uudistettiin työpajamaiseksi näkymäksi: viisi osastoa, nimetyt rakennuspalat, kuvakkeet, hinta ja varastossa oleva määrä näkyvät valinnan yhteydessä.
- Valitun osan tietopaneeli näyttää kuvauksen, sijoitusruudukon ja rakentamiseen tarvittavat aineet.
- Rakennusruutu ilmaisee, onko sijoitus vapaa, jo käytössä tai estyykö se aineiden puutteen vuoksi. Samassa rakennusruudussa ei voi enää korvata yhtä rakennusosaa toisella.
- Hiiren oikea avaa rakennusvalikon. Vasen sijoittaa, X purkaa, ja rulla kiertää 90 astetta askelta kohti; kamerazoom ja rakennuskierto keräävät rullan liikkeen erikseen.
- Peli näkyy versiona 0.68.0.

## [0.67.0] — 2026-12-17
### Muutettu
- Rakennustilassa hiiren rulla kääntää valittua palaa 90° kerrallaan; R-näppäin toimii varavaihtoehtona.
- Hiiren vasen asettaa haamuna näkyvän palan ja oikea purkaa tähtätyn rakennuspalan. Purkaessa aineet palautuvat, ja valikko avautuu oikealla tai vasemmalla vain, kun rakennuspalaa ei ole valittu.
- B avaa rakennusvalikon myös palan valinnan jälkeen, joten rakennustyökalua ei tarvitse nollata palan vaihtamiseksi.
- Rakennustilan ohje näyttää suoraan hiiren, kierron ja palanvaihdon komennot.
- Pelauslinkki osoittaa nyt tämän Saraja-repon versionoituun buildiin eikä vanhaan Game3-osoitteeseen.

## [0.66.1] — 2026-12-17
### Muutettu
- Täysi nälkäpalkki ei enää estä syömistä. Syödä voi aina, kun jokin kolmesta ruokapaikasta on vapaana, myös keskellä taistelua. Ylimääräinen kylläisyys menee hukkaan. Nälkäpalkki toimii muuten ennallaan.

## [0.66.0] — 2026-12-17
### Muutettu
- Vatsassa voi olla enintään 3 eri ruokaa kerrallaan:
  - Eri ruokien bonukset pinoutuvat. Esimerkiksi lakka, mustikka ja vadelma yhdessä pidentävät kestävyyspalkkia +60.
  - Samaa ruokaa voi syödä vain kerran, kunnes sen vaikutus loppuu.
  - Kun 3 ruokaa on vaikuttamassa, uutta ei voi syödä ennen kuin jonkin vaikutus loppuu.
  - Sieni (heti-parannus) ei vie ruokapaikkaa.
- Jokaisella ruoalla on oma kuvake sen palkin perässä, jota se pidentää. Kuvakkeet ovat rivissä, ja niissä on oma aikakehä.

## [0.65.2] — 2026-12-17
### Lisätty
- Kehittäjätyökaluihin (F2) testausapuja:
  - Esineen valinta, määrä ja Anna-painike.
  - Painikkeet: Kaikki ruoat, Kaikki työkalut, Kaikki esineet, Tyhjennä reppu.
  - Nälän asetus (täysi / 50 / 20 / tyhjä) ja ruokabonusten poisto.
- Korjattu: "+20 materiaaleja" lisää taas materiaalit reppuun.

## [0.65.1] — 2026-12-17
### Muutettu
- HUDin palkit ovat taas yhtenäiset:
  - Kaikki kolme palkkia (elinvoima, kestävyys, nälkä) ovat aina saman mittaisia ja paksuisia, ja niiden pyöreät soljet ovat samankokoisia. Bonuskuvakkeet ovat keskenään samankokoisia.
  - Ruokabonus ei enää pidennä palkkia. Se näkyy palkin loppuosana: kultareunainen bonusosa, jonka alussa on kultainen lovi. Ilman ruokaa palkki on täynnä. Syödessä bonusosa avautuu pehmeästi ja täyttyy palautumisen myötä. Kun bonus loppuu, osa sulkeutuu.

## [0.65.0] — 2026-12-17
### Muutettu
- Ruoka- ja elinvoimasysteemi on tehty uusiksi (suunniteltu yhdessä):
  - **Nälkäpalkki:** uusi kolmas palkki kestävyyden alla, ruisreikäleipäsolki päädyssä.
    - Asteikko on 0–100. Palkki hupenee noin 20 minuutissa: juoksu ja uinti kuluttavat 1,6×, taistelu 1,3× ja paikallaan olo 0,6× nopeudella.
    - Syöminen täyttää palkkia: mustikka ja vadelma +12, lakka +18, sieni +10, paisti +40. Täyteen vatsaan ei mahdu.
  - **Elinvoima:** pohja on 50 ja kestävyyden pohja 60. Ilman ruokaa palkit ovat täynnä.
  - **Ruokabonukset pidentävät palkkia fyysisesti.** Bonus kestää 4 minuuttia, ja kumpaakin lajia on kerrallaan yksi (uusi korvaa vanhan):
    - Marjat pidentävät kestävyyspalkkia: mustikka ja vadelma +15, lakka +30.
    - Paisti pidentää elinvoimapalkkia +30 (Mielikin siunauksella +37). Lisäksi se sulaa hitaasti: nälkä kasvaa sen jälkeen 4 minuuttia puolella nopeudella.
    - Sieni parantaa heti 15.
    - Bonuksen kuvake näkyy sen palkin perässä, jota se pidentää. Ohut kehä kertoo jäljellä olevan ajan.
  - **Paraneminen:** elinvoima palautuu, kun sinuun ei ole osuttu 6 sekuntiin. Täydellä vatsalla noin 1,5/s, puolella noin 0,8/s, alle 15 % ei lainkaan. Syöminen antaa lisäksi pienen heti-parannuksen.
  - **Nälkäisenä heikkous:**
    - Alle 25 %: nälkäpalkki sykkii, ja tulee ilmoitus.
    - Tyhjällä vatsalla kestävyys palautuu puolella nopeudella, ja juoksu, uinti ja iskut vievät 25 % enemmän kestävyyttä.
    - Nälkään ei kuole.
- Vanhat kolme ruokapaikkaa ja niiden irrallinen kuvakerivi on poistettu.

## [0.64.0] — 2026-12-17
### Muutettu
- Kestävyys kuluu nyt toiminnan raskauden mukaan:
  - Kirveen huitaisu vie 18 (ennen 8). Ilman ruokaa jaksaa noin 3–4 iskua putkeen, täysillä marjavatsoilla noin 6–7.
  - Nyrkkilyönti vie 7 (ennen 3), eli noin 8 lyöntiä putkeen ilman ruokaa.
  - Suojaaminen ei vie kestävyyttä, vain siihen osuvat iskut (14 kpl). Suojassa kestävyys palautuu puolella nopeudella; ennen se ei palautunut lainkaan.
  - Kestävyys palautuu 18/s (ennen 22/s). Kirveen iskun jälkeen palautuminen alkaa 1,3 s, lyönnin jälkeen 1 s kuluttua.
- Lyödessä (nyrkit ja kirves) ukko seisoo raskaammin: jalat hieman haarassa, vasen jalka aavistuksen edessä ja polvet joustossa, eivät tikkusuorina.

### Tarkistettu
- Ruokajärjestelmä toimii: jokainen syöty ruoka (enintään 3 kerrallaan) nostaa enimmäiskestävyyttä perustason 60 päälle, esim. kolme lakkaa +60 → 120. Vaikutus hiipuu ruoan loppupuoliskolla.

## [0.63.0] — 2026-12-17
### Korjattu
- Kun ukko lyö vasemman olan yli (isku vasemmalta oikealle), käsi ei enää väänny mutkalle. Isku on nyt oikean olan iskun peilikuva:
  - Kirves pysyy koko ajan oikeassa kädessä. Ennen se vaihtoi kättä kahdesti (oikeasta vasempaan ja takaisin), ja vaihdoissa oikean käden kierto lukittiin kirveeseen: puraisussa oikea olkavarsi nousi vaakaan kasvojen eteen, ja ranne taittui 38°. Nyt oikea käsi on peilatussa iskussa alempana varressa ja saa kiertyä varren ympäri luontevaan asentoon. Kirves pysyy silti iskun asennossa.
  - Vartalon kierto peilataan kunnolla. Kirves oikeassa kädessä hartialinja on valmiiksi hieman vinossa, joten peilatussa osumassa vasen olka oli vain 4 cm edempänä, kun tavallisessa iskussa oikea on 12 cm edempänä. Nyt vasen olka on 13 cm edempänä.
  - Iskun loppuosassa olkavarsi ei nouse vaakaan, kun alempana olevan kyynärpään voi laskea alas ja ulos.
  - Osuman ja puraisun avainasennoissa varsi osoittaa loivemmin alas, joten kirves ei peilatussa iskussa sukella maahan.
- Käden kierron haku varren ympäri ottaa huomioon myös kyynärvarren kierron.

### Lisätty
- Kansio `assets/brand/`: Sarajan virallinen banneri, pelin ikoni (työpöytäikoni tulevaa asennettavaa sovellusta varten), kivilogo PNG:nä, latausnäytön solmuikoni pikselitaiteena, PNG:nä ja SVG:nä sekä fonttitiedot (`LUEMINUT.md`).

## [0.62.0] — 2026-12-17
### Lisätty
- Kun hiiren vasenta pitää pohjassa, iskut toistuvat perätysten niin kauan kuin kestävyyttä riittää. Toimii nyrkeillä ja kaikilla heilautettavilla työkaluilla (kirves, nuija, keihäs, soihtu). Iskut eivät muodosta komboa, vaan jokainen on tavallinen isku. Kun kestävyys loppuu, nappi pitää päästää ylös ennen seuraavaa iskusarjaa. Kosketusohjauksessa pohjassa pito toimi jo ennestään.

### Muutettu
- Kirveen ja muiden työkalujen heilautus on 20 % nopeampi: 1,5 s → 1,25 s. Kirves on silti raskas puunhakkuutyökalu. Se käy taisteluunkin, mutta se on hidas ja vie iskua kohden 8 kestävyyttä (ennen 6, nyrkki 3). Täydellä kestävyydellä kirveellä jaksaa noin 12 iskua putkeen.

## [0.61.0] — 2026-12-17
### Korjattu
- Kädet eivät enää mene solmuun kirveeniskussa:
  - Kirveen varsi oli kädessä tasan kohtisuorassa kyynärvarteen nähden. Oikeassa vasaraotteessa varsi kulkee vinosti kämmenen poikki etusormen tyvestä kämmenen ulkosyrjälle, joten nyt varsi on kallistettu 17° sormien suuntaan. Ennen ranteen olisi pitänyt taipua osumassa noin 54° sivulle, mikä on mahdotonta. Ranteen raja esti sen, ja käsivarret kiertyivät solmuun.
  - Osumassa ote on 15 cm kauempana edessä, joten molemmat käsivarret ojentuvat kohti vartta kuten oikeassa hakkuussa. Ennen vasen käsi oli lantion vieressä ja vasen kyynärpää 77° koukussa sivulle, ja oikea kyynärpää nousi olkapään korkeudelle.
  - Ylempi käsi liukuu iskussa alemman viereen (kätten väli 12 cm → 7 cm).
  - Rinta kiertyy osumassa vähemmän vasemmalle, joten vasen olkapää ei jää taakse ja molemmat kädet ylettyvät eteen.
  - Kyynärpää olkapään tasolla tai sen yläpuolella on kolme kertaa kalliimpi vaihtoehto käsivarren ratkaisussa.

## [0.60.0] — 2026-12-17
### Lisätty
- Kirveenisku tulee nyt satunnaisesti joko oikean tai vasemman olan yli (50/50 joka iskulla). Peilatussa iskussa ylempi käsi liukuu varressa ja kirves siirtyy pehmeästi kädestä toiseen, ilman nykäystä.

### Korjattu
- Ranne ei enää taitu luonnottomasti:
  - Ranteella on nyt anatomiset rajat suunnittain: sivutaivutus pikkusormen puolelle enintään 30° ja peukalon puolelle 15°, ojennus 45° ja koukistus 57°. Ennen ylemmän käden ranne taittui osumassa 35–41° sivulle.
  - Nostoasento on käännetty olan yli lähes vaakatasoon (155°), joten ranne on nostossa lähes suorana (sivutaivutus noin 13°, ennen 32–40°).
  - Alempi käsi valitsee otteensa kierron oikealla käsivarren ratkaisulla niin, että ranne taipuu mahdollisimman vähän.
  - Molemmat nyrkit pysyvät varressa koko iskun ajan; ennen vasen käsi irtosi osumassa varresta.
  - Iskun jälkeinen palautus kulkee käsivarsien ratkaisun kautta lepoasentoon, joten ristissä ollut oikea käsi ei enää kulje vartalon läpi eikä varsi pyörähdä.

## [0.59.0] — 2026-12-16
### Korjattu
- Kirveenisku on rakennettu uudelleen mittausten pohjalta. Kädet eivät enää mene vartalon tai pään läpi, ja nivelet taipuvat luonnollisesti:
  - Vartalon kierto oli väärin päin: nostossa rinta kääntyi 32° vasemmalle, vaikka sen piti kääntyä oikealle. Siksi kädet päätyivät kasvojen eteen. Nyt rinta kiertyy nostossa oikealle ja iskussa vasemmalle.
  - Nostossa vasen kyynärpää oli rintakehän sisällä, ja käsivarsi upposi vartaloon jopa 19 cm. Käsivarret ratkaistaan nyt vartalon muodon mukaan (pää, kaula, rinta, vatsa ja lantio mitattu hahmon mallista), ja kyynärpää valitaan niin, ettei olka- tai kyynärvarsi mene vartalon läpi. Jäljellä on enintään noin 5 cm kosketus, kun olkavarsi painuu rintaa vasten.
  - Kyynärvarsi joutui osumassa kiertymään jopa 155°, mikä on ihmiselle mahdotonta (raja noin 80°). Nyt kierto tulee olkapäästä kuten oikeasti, ja kyynärvarsi kiertyy noin 60°.
  - Kirves kulkee yhdessä tasaisessa, 45° kallistetussa iskutasossa: oikean olan takaa ylhäältä eteen vasemmalle. Ennen taso oli lähes pystysuora ja puolivälin asento oli sen ulkopuolella, joten kirves kulki mutkitellen. Osumassa varsi osoittaa vaakasuoraan runkoa kohti, ja terä osuu vasemmalle alaviistoon.
  - Vasen käsi saa kiertyä varren ympäri vapaasti, joten ranne ei taitu sen takia, että käsi olisi pakotettu oikean käden peilikuvaksi.
  - Ranteen sivutaivutus on enintään noin 30° (ennen 52°).
  - Kyynärpää ei nykäise asennosta toiseen: valintaa hienosäädetään kulmien välissä, ja suunnan muutoksella on pieni kustannus.

## [0.58.0] — 2026-12-16
### Muutettu
- Kirveenisku on suunniteltu kokonaan uudelleen vinoksi puunhakkuuiskuksi:
  - Kirves nousee oikean olan taakse pään sivulle, ei enää pään yli. Kädet pysyvät koko liikkeen ajan pään edessä tai sivulla ja hartioiden alapuolella, joten ne eivät enää kulje pään läpi.
  - Isku tulee ylhäältä oikealta vinosti alas eteen ja vasemmalle rungon korkeudelle. Osumassa kädet ovat edessä vyötärön korkeudella, ja varsi osoittaa eteen.
  - Vartalo kiertyy nostossa oikealle ja iskussa vasemmalle, ja terä on koko ajan iskun suuntaan, eikä se voi kääntyä toisin päin kesken liikkeen.
  - Ranteella on hieman enemmän liikkumavaraa (noin 43°), jotta varsi pysyy iskussa linjassa käsivarsien kanssa eikä käänny ylös kasvoja kohti.
- Repun ja pikavalikon esinekuvakkeet ovat nyt sileitä 3D-renderöintejä esineiden omista malleista:
  - Malli renderöidään reunanpehmennyksellä kolminkertaisella tarkkuudella ja pienennetään laadukkaasti.
  - Kuvake piirretään näytön todellisella pikselitiheydellä.
  - Pikselöinti ja musta ääriviiva on poistettu.

## [0.57.0] — 2026-12-16
### Muutettu
- Kartta:
  - Pergamentilta on poistettu kaikki koristepiirrokset (merieläimet, puut, vuoret yms.), seitojen riimuvihjeet, tuuliruusun suuntaviivat, ruudukko ja maailman reunan katkoviiva. Tuuliruusu ja mittakaava jäivät.
  - Pelaajan merkki on pieni, perinteinen navigointinuoli katseen suuntaan: punaruskea täyttö, vaalea reunus ja tumma ääriviiva.
- Nyrkkilyönti on noin 15 % hitaampi (koko lyönti 0,52 s, ennen 0,44 s), ja nyrkkeilyasento pysyy sen mukaisesti hieman pidempään.
### Korjattu
- Kirveeniskussa ranteet ja olkapäät eivät enää veny:
  - Kyynärvarren kierto jaetaan tasaisesti kyynärpäästä ranteeseen (35 % kyynärvarteen, keskivarteen yhteensä 65 %, loput käteen). Ennen 80 % meni kyynärpäähän, ja iho kiertyi siinä jopa 95°.
  - Ranteen taivutus on enintään noin 35° (ennen 54°, ja raja oli käytössä lähes koko iskun ajan).
  - Osumassa ja puraisussa kädet ovat lähempänä vartaloa. Kädet eivät enää ojennu täysin suoriksi ristiin, mikä venytti hartioita, vaan kyynärpäät jäävät hieman koukkuun.
  - Olkapäiden nosto ja eteentyöntö iskussa on maltillisempi.

## [0.56.0] — 2026-12-16
### Muutettu
- Karttaikkuna on yksinkertaisempi:
  - Oikean reunan sivupaneeli on poistettu (merkkiluettelo, Tutkittu, Seidat ja Selite), ja karttalehti vie nyt koko leveyden. Merkit näkyvät kartalla nimineen, ja niitä muokataan napsauttamalla kuten ennenkin.
  - Otsikko "Kartta" ja SARAJA-nauha on poistettu.
- Pergamentin piirroksia on noin kolmannes vähemmän.
- Pelaajan merkki on pikselitaiteinen pään ja hartioiden siluetti (tukka, punertava parta) vaalealla, pronssireunaisella kiekolla. Kiekon takana hehkuu Google Mapsin tapaan lämmin valokeila siihen suuntaan, johon pelaaja katsoo. Ympärillä on hento hehku ja hidas sykäys.
### Lisätty
- Sulkemisanimaatio (0,3 s): kartan sisältö häipyy, ja lehti kelautuu kiihtyen takaisin keskelle kahdeksi rullaksi, samalla kun ikkuna himmenee. Kun kartta on sulkeutumassa, M avaa sen heti uudelleen.

## [0.55.1] — 2026-12-16
### Korjattu
- Kartan avaaminen (M) ei enää laita peliä tauolle. Kartta vapauttaa hiiren osoittimen, ja peli luuli sitä tauon pyynnöksi. Sama korjaus koskee rakennusvalikkoa.

## [0.55.0] — 2026-12-16
### Lisätty
- Kartta aukeaa vanhana paperirullana: kun painat M, karttalehti avautuu keskeltä kahdeksi pergamenttirullaksi, jotka kiertyvät auki kohti kehyksen reunoja (noin 0,55 s). Heti perään kartan sisältö häivytetään tyhjältä pergamentilta esiin nopeasti mutta pehmeästi. Rullat ovat pikselitaidetta, ja niiden päissä on tervatut puunupit.
- Sivupaneelissa on merkkiluettelon alla uusia osioita:
  - Tutkittu: pronssinen palkki ja prosenttiluku siitä, kuinka suuren osan saaresta olet nähnyt.
  - Seidat: viisi seitakiveä, joista herätetyissä on punamultainen hahmo, sekä luku herätetyistä.
  - Selite: maastojen pikselitaiteiset ruudut nimineen (havumetsä, aarnimetsä, lehto, niitty, suo, tunturi, ranta ja vesi).
- Tunnelma:
  - Karttalehden reunat ovat kärventyneet ja tummuneet pikseleittäin, ja paperissa on harvakseltaan ruostetäpliä.
  - Kartan yllä lepattaa hiljaa lämmin kynttilänvalo.
  - Ruudun alareunasta nousee hehkuvia kipinöitä ja ilmassa leijuu pölyä.
  - Taustan alareunassa on hento tulen hehku.
- Kartan vasemmassa yläkulmassa on pergamenttinauha, jossa lukee SARAJA.
### Muutettu
- Zoomaus- ja keskityspainikkeet ovat pikselitaiteisia pronssilaattoja kuten repussa. Ne syttyvät hieman, kun osoitin on niiden päällä.
- Karttamerkin muokkausikkunalla on sama savupaneeli ja pronssikehys kuin repulla.

## [0.54.1] — 2026-12-16
### Muutettu
- Pelaajan merkki kartalla on nyt kaiverretun kompassineulan näköinen, kuten tuuliruusun sakara: toinen puoli tumman punamullan värinen, toinen vaaleampi, ja keskellä pronssinen niitti. Edessä on hento näkökeila katseen suuntaan, ja ympärillä laajenee hidas sykäys, josta oman paikan löytää helposti. Neula kasvaa hieman lähelle zoomattaessa.

## [0.54.0] — 2026-12-16
### Muutettu
- Kartta on nyt samaa tyyliä kuin reppu ja valikko. Taustalla on himmennetty maailma, karttalehti on pronssikehyksessä kulmakoristein, ylhäällä on otsikko, hannunvaakunaviiva ja pronssinen sulkemisnappi, ja merkkiluettelolla on oma tumma paneelinsa. Napit, luettelo ja merkin muokkaus ovat tummaa savua ja pronssia, kirjasimina Cinzel ja EB Garamond.
- Maasto on maalauksellisempi: liukuva rinnevalo ja hento kohina, ja vain hienovarainen pikselirasteri, joka näkyy lähelle zoomattaessa. Vedessä on syvyyden mukaan liukuva sävy ja hento aaltokuvio. Suurin zoomaus on rajattu (1,5 px/m), jotta pikselit pysyvät pieninä.
- Karttamerkit ovat himmeitä, kaiverrettuja riimuja ja symboleita entisten pikselikuvien sijaan:
  - othala (koti), gebo (risti), aurinkopyörä, kolmio, hagal (tähti), tiwaz (suunta), thurisaz (vaara), algiz (puu), kenaz (tuli) ja uruz (luola).
  - Väri sekoitetaan musteeseen, ettei merkki hypi silmille.
- Uusi merikoriste: tursas. Kupolipäinen merihirviö nousee aalloista kiertyvine lonkeroineen, siellä täällä syvällä merellä.
- Kapealla ruudulla merkkiluettelo avautuu ☰-napista kartan päälle. Kompassi pienenee matalalla ruudulla.

## [0.53.0] — 2026-12-16
### Muutettu
- Kartan maasto on taas kaksi kertaa tarkempi: 3 m pikselit (ennen 6 m). Kartta piirretään 500 x 500 px ruutuina, jotka luodaan vasta, kun alueelta on tutkittu jotain.
- Tuntemattoman alueen koristeet piirretään nyt kaiverrustyyliin vanhojen merikarttojen (Carta Marina) tapaan: seepiamusteella, ohuilla vapailla viivoilla ja varjostettuina viivoituksella, himmeästi paperiin painuneina. Aiheet vastaavat edelleen sitä, mitä kohdassa oikeasti on:
  - merellä aaltokiehkuroita, merikäärmeitä, valaita ja laivoja, myös maailman reunan takana;
  - metsissä kuusikoita ja välillä hirvi, lehdoissa lehtipuita, tuntureilla viivoitettuja (lumihuippuisia) vuoria, soilla ruokoja ja niityillä heinää;
  - löytämättömän seidan lähellä riimukivi.
- Kompassi on kaiverrettu 32-sakarainen tuuliruusu, josta suuntaviivat kulkevat kartan poikki. Kehyksenä on asteikkoreuna kulmaruusukkein, otsikkona kääröpaperikartussi. Paperi on pehmeää, vanhentunutta pergamenttia. Painikkeet, merkkiluettelo ja merkin muokkaus ovat samaa paperia ja mustetta.

## [0.52.0] — 2026-12-16
### Muutettu
- Kartta uusittu:
  - Tarkkuus kaksinkertaistui (6 m solut, ennen 12 m). Maasto on nyt pikselitaidetta: biomikohtaiset paletit, rasteroitu rinnevarjostus, puupilkut metsissä, veden syvyysvyöhykkeet ja aallonharjat, musteinen rantaviiva ja korkeuskäyrät. Jo tutkittu alue siirtyy uuteen karttaan.
  - Tutkimaton alue on pergamenttia, jolle on piirretty muinaisten karttojen tapaan koristeita. Ne vastaavat sitä, mitä kohdassa oikeasti on: merellä aaltoja ja välillä tursas, havu- ja aarnimetsissä kuusia, lehdoissa koivuja, tuntureilla (lumihuippuisia) vuoria, soilla ruokoja ja niityillä heinätupsuja. Löytämättömän seidan lähellä on riimukivi. Koriste katoaa, kun alue tutkitaan.
  - Uusi ulkoasu: puukehys pronssinastoineen, otsikkonauha, kompassiruusu, pikselimittakaava, osoittimen koordinaatit ja tyylitellyt painikkeet. Löydetyt seidat näkyvät kartalla riimukivinä nimineen.
  - Karttamerkit: 10 pikselikuvaa (koti, risti, pallo, kolmio, tähti, lippu, vaara, puu, nuotio, luola), 10 valmista väriä ja oma värivalitsin. Merkkiluettelo etäisyyksineen sivussa: napsautus keskittää kartan merkkiin. Uusi merkki muistaa edellisen muodon ja värin.

## [0.51.0] — 2026-12-16
### Muutettu
- Hirven ja peuran havaitseminen:
  - Näkö: eläimet huomaavat liikkeen. Paikallaan seisova pelaaja on lähes näkymätön, hiipijä vaikea huomata, kävelijä ja juoksija helppo.
  - Näköesteet: mäet katkaisevat näkölinjan kokonaan, puunrungot ja kivet peittävät osittain, ja pensaat ja taimikko piilottavat kyyryssä hiipivän.
  - Kuulo: askelten ääni riippuu nopeudesta. Hidas hiipiminen kuuluu vain muutaman metrin päähän, juoksu kymmenien metrien päähän ja uinnin loiskinta kauas.
  - Haju: kun eläin on pelaajasta tuulen alapuolella, se haistaa pelaajan jopa 50–70 metrin päästä. Vastatuuleen voi hiipiä lähelle.
  - Pakoetäisyys kasvaa, kun pelaaja lähestyy nopeasti, ja pienenee hiivittäessä hitaasti.
- Pakeneminen:
  - Lyhyt ryntäys (1,5–2,5 s), jonka jälkeen tasainen vauhti: peura laukkaa ja loikkii noin 5 m/s, hirvi ravaa noin 4 m/s. Ennen huippunopeudet olivat 8,4 ja 6,6 m/s koko paon ajan.
  - Pakosuunta suunnitellaan uudelleen noin sekunnin välein: poispäin uhasta, kohti suojaavaa metsää, vettä ja jyrkänteitä vältellen. Peura mutkittelee.
  - Peura pysähtyy 40–110 metrin ja hirvi 70–170 metrin jälkeen katsomaan taakse, kylki uhkaan päin. Jos pelaaja yhä lähestyy, pako jatkuu.
  - Haistettuaan pelaajan hirvi poistuu usein vain ravaten.
### Korjattu
- Eläimet eivät enää jää jumiin esteisiin: eteenpäin tunnustellaan puunrungot, kivet, vesi ja jyrkät kohdat. Jos eläin ei silti etene, se kääntyy selvästi sivuun.

## [0.50.0] — 2026-12-16
### Lisätty
- Nuijalle oma low poly -malli ja 64 x 64 px pikselitekstuuri. Nuija on veistetty juurakosta: muhkurainen nuppi oksankyhmyineen ja lyöntijälkineen, nahkasuikale kahvassa ja naru nupin juuressa. Nuija näkyy nyt kädessä.
- Esineiden kuvakkeet renderöidään 3D-malleista (inventaario, pikavalikko, ruokapaikat ja löydöt). Kirves ja nuija käyttävät pelin omia malleja, muut esineet yksinkertaisia low poly -malleja. Renderöinti tehdään puolella resoluutiolla ja ääriviivalla, joten kuvakkeet sopivat pikselityyliin.
- Tietoruutu: kun osoitin on esineen päällä, näkyy nimi, lyhyt luonnehdinta ja speksit palkkeineen:
  - aseet ja työkalut: hyökkäys, vahinko hiisiin, ulottuvuus, iskunopeus, puunkaato, louhinta;
  - ruoat: elinvoima, kestävyys, kesto;
  - materiaalit: pinon koko ja mihin niitä käytetään.
### Muutettu
- Tehokkuus on nyt oikea pelimekaniikka: kivikirves kaataa puut kaksinkertaisella teholla ja vasara louhii kiveä kaksinkertaisella teholla.

## [0.49.4] — 2026-12-16
### Korjattu
- Olkapään kolo: ukon mallissa olkavarren ja hartian välinen iho oli sidottu luihin jyrkällä saumalla, joten käden noustessa sauma painui kuopalle. Ihon luupainot tasoitetaan latauksessa olkanivelen ympäriltä, ja hartia pysyy pyöreänä.
- Ranteet eivät enää käänny kieroon kirveeniskussa: kämmenen kierto jaetaan kyynärvarrelle, ja ranteeseen jää enintään noin 55° taivutus (ennen jopa 150°).
- Iskussa ja osumassa kyynärpäät osoittavat alas lantiota kohti eivätkä ylös tai sivuille, ja olkapäät kohoavat ja työntyvät eteen enemmän.
- Alaslyönnissä oikea olkavarsi saattoi pyörähtää yhdessä kuvassa noin 150°. Nyt suurin muutos on 35°/kuva.

## [0.49.3] — 2026-12-16
### Korjattu
- Olkapää ja kainalo eivät enää ohene eivätkä taitu, kun käsi kääntyy eteen tai ylös (kirveenisku, nyrkkeily, suoja):
  - Olkavarren kierrosta noin puolet siirretään olkavarren kiertoluulle ja kyynärvarrelle, joten olkapään iho ei kierry kuin karkkipaperi. Käden asento ei muutu.
  - Kirveeniskussa olkapäät kohoavat käsien noustessa pään korkeudelle ja työntyvät eteen, kun kädet ovat edessä.

## [0.49.2] — 2026-12-15
### Muutettu
- Kirveenisku on hitaampi ja pehmeämpi: koko liike kestää 1,5 s (ennen 1,1 s), nosto 0,6 s ja osuma tulee 0,92 s kohdalla. Isku kiihtyy, mutta osumassa ei ole äkkipysähdystä: terä hidastuu tasaisesti, kun se painuu kohteeseen.
- Käsien asennot:
  - Ylhäällä kirves on oikean olan yli, ja kyynärpäät osoittavat eteen (ennen kädet pään takana ja kyynärpäät levällään sivuille).
  - Kyynärpään suunta lasketaan kirveen varresta, kuten vasaraotteessa, joten ranteet eivät enää väänny.
  - Osumassa ja sen jälkeen kyynärpäissä on pieni koukku eikä täysin lukittua kättä.

## [0.49.1] — 2026-12-15
### Muutettu
- Kirvestä käytetään nyt kahdella kädellä, ja isku on raskas. Oikea käsi on varressa ylempänä ja vasen nupin lähellä. Kirves nousee hitaasti pään yli taakse, ja ylhäällä on hetken pito. Sitten isku putoaa pään yli alas eteen: vartalo nojaa iskuun, polvet notkahtavat ja terä puree kohteeseen ennen palautusta. Koko heilautus kestää 1,1 s (ennen 0,8 s), ja osuma tulee 0,64 s kohdalla (ennen 0,39 s).

### Korjattu
- Maapuiden (kaatuneiden lahopuiden) läpi näki: rungon kuoren ja sammaleen pinnat osoittivat sisäänpäin, joten kameran puoleinen kylki jäi piirtämättä.

## [0.49.0] — 2026-12-15
### Lisätty
- Kivikirveelle oma low poly -malli ja 64 x 64 px pikselitaidetekstuuri. Kirves on karkea, nopeasti kyhätty ensimmäinen työkalu: paksu, vähän vino risu kuorineen ja katkaistun oksan tynkineen, halkaistuun yläpäähän vinoon lyöty luonnonkivi, jonka terä on lohkottu muutamalla iskulla, sekä kuitunarua epätasaisin kierroksin ja ristiin kiven yli. Kahvan kohdalta kuori on kulunut pois.
- Raaka heilautus koko vartalolla: kirves nousee olan yli taakse, vartalo kiertyy ja isku tulee alas eteen piiskamaisesti. Ranne suoristuu juuri ennen osumaa, paino siirtyy etujalalle, ja vasen käsi vetää lantiolle. Läpiveto jatkaa alas vasemmalle. Sama heilautus koskee nuijaa, keihästä ja soihtua, mutta vain kirveellä on vielä oma malli.

### Korjattu
- Animaatioyhdistelmät: lyönti, suoja ja heilautus eivät käynnisty päällekkäin. Ilmassa, uidessa, hiipiessä ja laskeutuessa jalka-asennot häivytetään pehmeästi eivätkä katkea kerralla. Kesken lyönnin vaihdettu esine ei katkaise lyöntiä, ja uinti tai kaatuminen keskeyttää lyönnin ja heilautuksen siististi.
- Heilautuksen vauhdinotossa kyynärvarsi kääntyi yhdessä kuvassa 151°. Ranne kiertää nyt olan ympäri.

## [0.48.6] — 2026-12-15
### Muutettu
- Suoja nousee 0,27 sekunnissa (ennen 0,36 s) ja laskee 0,4 sekunnissa (ennen 0,5 s).
- Jalat lyönnissä:
  - Polvien hetkellinen notkahdus on poistettu.
  - Nyrkkeilyasennossa polvet ovat koko ajan tasaisesti hieman koukussa.
  - Iskussa paino siirtyy eteen: vartalo liikkuu iskuun noin 7 cm jalkaterien pysyessä paikallaan. Lyövän puolen kantapää nousee ja jalkaterä kiertyy päkiän varassa, kuin isku lähtisi maasta asti.

## [0.48.5] — 2026-12-15
### Korjattu
- Suojasta luopuessa kädet laskevat yhtenä pehmeänä liikkeenä alas. Aiemmin ne pysähtyivät hetkeksi nyrkkeilyasentoon ennen laskua, ja käsien paino notkahti kesken siirtymän, mikä näkyi tökkäyksenä.

### Muutettu
- Lyönnissä on nyt vartalon voima:
  - Ensin tulee pieni vastakierto ja nojaus taakse, eli vauhdinotto.
  - Sitten lantio ja rintakehä kiertyvät iskuun ennen kättä, ja lyövä olkapää työntyy eteen.
  - Ylävartalo nojaa iskuun, ja polvet joustavat.
  - Palautuksessa on pieni ylijousto ennen asentoa. Katse pysyy kohteessa.

## [0.48.4] — 2026-12-15
### Muutettu
- Lyönti on rauhallisempi: koko isku kestää 0,44 s (ennen 0,26 s), osuma tulee 0,15 s kohdalla, ja käsi pysyy ojennettuna hetken ennen palautusta.
- Suoja nousee 0,36 sekunnissa (ennen 0,2 s) ja laskee 0,5 sekunnissa (ennen 0,3 s).
- Nyrkkeilyasento jää iskun tai suojan jälkeen vain 0,3 sekunniksi ja häipyy sitten 0,6 sekunnissa. Aiemmin se pysyi 3 sekuntia.

## [0.48.3] — 2026-12-15
### Korjattu
- Suojan alun nykäys: kädet nousevat nyt pehmeästi noin 0,2 sekunnissa. Aiemmin käsi hyppäsi heti ensimmäisessä kuvassa 25 cm. Sama koskee nyrkkeilyasennon alkua ja levosta lähtevää lyöntiä.

### Lisätty
- Suojassa paikallaan ollessa ukko seisoo tukevasti: jalat leveämmällä, vasen jalka hieman edessä, polvet joustossa ja hartiat lantion päällä.
- Taisteluhengitys nyrkkeilyasennossa ja suojassa: rinta nousee ja hartiat kohoavat, ja kädet liikkuvat mukana noin 4 cm. Rytmi on noin 2,6 s, ja se kiihtyy ja syvenee, kun kestävyys on vähissä.

## [0.48.2] — 2026-12-15
### Muutettu
- Nyrkkilyönti:
  - Lyönti on nopeampi: kesto 0,26 s (ennen 0,36 s), ja osuma tulee 0,08 s kohdalla (ennen 0,12 s).
  - Yksi painallus antaa yhden iskun. Iskevä käsi arvotaan joka kerta 50/50. Lyönnit eivät enää vuorottele käsien välillä, eikä kesken lyönnin painettu isku jää jonoon.
- Suojaus on jykevämpi:
  - Ryhti pysyy pystyssä, eikä pää käänny sivuun tai painu rintaan.
  - Kädet tuodaan pidemmälle eteen ja hieman leveämmälle kasvojen eteen.

## [0.48.1] — 2026-12-15
### Korjattu
- Suojaus:
  - Kädet eivät enää mene ristiin kasvojen eteen. Kyynärvarret nousevat pystyyn rinnakkain kasvojen eteen, kyynärpäät ovat rinnan edessä ja nyrkit otsalla. Aiemmin nyrkit nousivat pään päälle.
  - Käsien jatkuva tärinä on poistettu. Selän köyristys ja pään kääntö ovat maltillisempia.
- Nivelet eivät enää väänny mahdottomiin suuntiin:
  - Sormet taipuivat nyrkissä väärin päin, kämmenselän puolelle. Nyt ne taipuvat kämmentä kohti, ja peukalo asettuu sormien päälle.
  - Käsivarret lähtevät joka kuvassa samasta perusasennosta. Olkavarsi kierretään niin, että kyynärpää taipuu vain luonnolliseen suuntaansa. Aiemmin kierto periytyi kävelyn käsienheilutuksesta ja vaihteli kuvasta toiseen.

## [0.48.0] — 2026-12-15
### Lisätty
- Nyrkkitaistelu, kun kädessä ei ole heilautettavaa työkalua:
  - Hiiren vasen lyö nyrkkeilytyylisen suoran. Nopeasti peräkkäin painettuna kädet vuorottelevat (vasen suora, oikea suora), ja kesken lyönnin painettu seuraava lyönti jää jonoon.
  - Lyödessä ylävartalo kiertyy lyövän käden mukana ja hahmo kääntyy kameran suuntaan. Lyönnin jälkeen hahmo pitää muutaman sekunnin nyrkkeilyasentoa: nyrkit leuan edessä ja vasen hieman edempänä.
  - Lyönti vie 3 kestävyyttä. Hiisi ottaa nyrkistä 9 vahinkoa (Ukon siunauksella 14).
- Suojaus: hiiren oikea pohjassa (kosketuksella uusi SUOJAA-painike):
  - Ukko nostaa kyynärvarret kasvojen eteen nyrkit otsan korkeudella, painaa leuan rintaan, köyristää selkänsä, kääntää päätä iskun tieltä, ja kädet tärisevät.
  - Edestä tuleva isku vaimenee neljännekseen ja vie 14 kestävyyttä, ja hahmo säpsähtää. Takaa tuleva isku osuu täysillä.
  - Kun kestävyys loppuu, suoja murtuu hetkeksi.
  - Suojassa liikutaan hitaasti eikä voi juosta tai lyödä. Vasara kädessä hiiren oikea avaa yhä rakennusvalikon.
- Näppäinvihjeisiin "Suojaa" hiiren oikealla.

## [0.47.1] — 2026-12-15
### Korjattu
- Pelin ja selaimen jäätyminen. Mittauksen mukaan yhdessä kuvassa piirrettiin 1 713 piirtokutsua ja 7,6 miljoonaa kolmiota.
  - **Syy:** pienet kasvit (horsma, ruoko, vadelma, osmankäämi ym.) ovat noin 2 000 kolmion malleja, eikä niillä ollut kevyttä kaukomallia. Ne piirrettiin koko 240 metrin näkösäteellä, kolmesti: kuvaan, varjokarttaan ja vesiheijastukseen. Lehtobiomin tiheät horsmikot yksinään olivat noin 1,9 miljoonaa kolmiota.
  - **Korjaus:** pienet kasvit ja maassa olevat esineet piirretään vain lähialueella (noin 50–150 m), varjo lasketaan vain lähimmille, eikä niitä piirretä vesiheijastukseen. Samassa näkymässä kolmioita on nyt 4,5 miljoonaa ja piirtokutsuja 1 026.
- Automaattinen piirtotarkkuus: jos kuvat alkavat piirtyä hitaasti (alle noin 24 kuvaa sekunnissa), tarkkuus laskee vaiheittain enintään puoleen. Kun peli pyörii taas sujuvasti, tarkkuus nousee takaisin. Raskas näkymä ei siksi enää voi jumittaa koko selainta.

## [0.47.0] — 2026-12-15
### Lisätty
- Käynnistysruutu: kun peli avataan, latauksen ajan näkyy musta ruutu ja keskellä suuri Sarajan kivilogo. Nimen takana hehkuu pikselitaiteinen hiillos (porrastetut sävyt, lepattaa hiljaa), ja kirjainten takaa nousee yksittäisiä pikselikipinöitä, jotka sammuvat keltaisesta oranssiin. Ruutu häivytetään valikon päältä, kun valikko on valmis (vähintään noin 2,5 s).
- Myrskyssä isommilla vesillä vaahtopäitä: pitkä myrskyaallokko, jonka harjoille syntyy pieniä pikselitaiteisia vaahtopäitä. Jokaisessa vaahtopäässä on kirkas etureuna, kaksisävyinen runko, tumma aallon etupinta harjan alla ja perään jäävä ohentuva vaahtojuova. Ne kulkevat aallon mukana, syntyvät, murtuvat ja sammuvat. Matalassa rannassa ja suolla vaahtopäitä ei ole.

### Muutettu
- Valikon joutsenet, koristeviiva, vinoneliö, painikkeiden sivuviivat ja kipinät sekä saavutusten joutsenet ovat nyt pikseleitä samassa pikselikoossa kuin logo. Aiemmin ne olivat sileitä vektoreita.
- Märkyys:
  - Kahlatessa jalat ja housut kastuvat vesirajaan asti.
  - Yli vyötärön ulottuvassa vedessä koko ukko kastuu kuten uidessa.
  - Kahlauksen jälkeen vettä tippuu vain lahkeista ja jaloista.
  - Märältä iholta valuvat vesinorot liikkuvat 3–4 kertaa hitaammin, ja pisaroita tippuu vähemmän.
- Vedestä noustessa ukko pyyhkii nyt oikeasti kasvojaan. Käsi nousee rinnan ohi kasvoille, pyyhkäisee otsalta silmien ja nenän yli leualle ja laskee alas. Aiemmin käsi pyyhki ilmaa kasvojen sivulla.
- Järvi aaltoilee taas tuulella myös kauempaa katsottuna. Aallot häivytettiin aiemmin jo noin 25 metrin päässä, joten järvi näytti rannalta tyyneltä.
- Pienet puut, kuten nuoret ja ohuet koivut, taipuvat myrskyssä selvästi (8-metrisen latva noin 0,9 m, ennen noin 0,4 m). Suurten puiden taipuma on ennallaan.
- Vuorokausi kestää 20 minuuttia: päivä 10 min ja yö 10 min. Ilta ja aamu ovat pitkiä ja pehmeitä. Aiemmin päivästä yöhön vaihduttiin noin puolessa minuutissa, mikä näytti portaittaiselta.

## [0.46.3] — 2026-12-15
### Muutettu
- Uinti tehty kokonaan uudelleen; vanha uintianimaatio on poistettu:
  - Kädet ja jalat kulkevat ennalta määriteltyjä ratoja olkapään ja lantion suhteen, ja kyynärpäät ja polvet asettuvat käänteiskinematiikalla (IK). Raajat eivät siksi enää harppo tai nouse vedestä oudosti.
  - Paikallaan pelaaja polkee vettä pystyasennossa: pää vedenpinnan yllä, kädet melovat rinnan korkeudella pinnan alla ja jalat polkevat vuorotellen.
  - Liikkeessä uinti on rintauintia:
    - Kädet: liuku kädet yhdessä eteen, veto ulos, sisäveto kasvojen alle ja ojennus eteen.
    - Jalat: sammakkopotku symmetrisesti, polvet leveällä ja kantapäät pakaraa kohti, sitten potku ulos ja jalat yhteen.
    - Pää nousee hengittämään vedon aikana, ja selkä pysyy pinnan tasalla.
  - Vauhti vaihtelee vedon mukaan: potku ja veto kiihdyttävät, palautus hidastaa. Pelkkää tasaista liukumista ei enää ole.
  - Siirtyminen polkemisesta rintauintiin ja takaisin on pehmeä.

## [0.46.2] — 2026-12-15
### Muutettu
- Rintauinti uusiksi kokonaisen syklin kuvasarjoista (sivulta, ylhäältä ja edestä, myös kuivalla maalla, jotta koko keho näkyy):
  - Vartalon kallistus aaltoilee vedon mukana: liu'ussa lähes vaakatasossa (87°), sisävedossa hartiat ja pää nousevat hengitykseen (66°), potkussa vartalo syöksyy taas eteen vaakaan. Ennen kallistus oli koko ajan sama 75°, jolloin eteen ojennetut kädet osoittivat ylöspäin ja nousivat vedestä.
  - Kädet pysyvät veden alla: liu'ussa ojennettuina eteen hieman alaspäin.
  - Jalkojen palautuksessa lonkka koukistuu ja polvet painuvat alas (kantapäät pakaraa kohti pinnan alla); ennen reidet pysyivät vartalon linjassa ja sääret nousivat pystyyn vedestä.
  - Liuku lyhyempi (noin viidennes syklistä, ennen puolet), joten uinti on aktiivista vetoa eikä liukumista.
  - Uintisyvyys 13 cm alemmas: selkä pinnan tasalla eikä koholla.

## [0.46.1] — 2026-12-15
### Muutettu
- Märkyys näkyy vetenä eikä pelkkänä kiiltona:
  - Hahmosta tihkuu ja tippuu vesipisaroita oikeista kohdista (takaraivo ja tukka, leuka, sormet, kyynärpäät, lahkeet, vyötärö). Pisarat ovat pyöreitä, läpikuultavia ja valoa heijastavia, ne lähtevät liikkeen mukana ja roiskahtavat maahan osuessaan. Heti vedestä noustua vettä valuu runsaasti (ensimmäiset 15 s), sitten tihkuen ja harvenevasti kolmen minuutin aikana.
  - Iholla ja vaatteissa valuu alas mutkittelevia vesinoroja ja kiiltäviä vesihelmiä (pikselöityinä kuten tekstuurit); märkä iho, tukka ja vaatteet tummuvat. Kiilto on hillitty ja tulee lähinnä noroista ja helmistä, ei koko pinnasta.

## [0.46.0] — 2026-12-14
### Lisätty
- **Rakentaminen maailmaan**: vasara kädessä ja pala valittuna haamu näkyy kameran keskisäteen osumakohdassa (vihreä = voi rakentaa, punainen = aineet eivät riitä tai paikalla on jo sama pala). Hiiren vasen rakentaa ja kuluttaa aineet, R kääntää 90°, X purkaa tähdätyn palan (aineet takaisin), hiiren oikea avaa rakennusvalikon. Kosketuksella vasara kädessä KÄÄNNÄ-, PURA- ja PALAT-painikkeet.
  - Kohdistus 2 m:n ruudukkoon: lattiat, portaat ja katot ruutujen keskelle, seinät, ikkunat, ovet ja aidat ruutujen reunoille, pylväät kulmiin, kalusteet 0,5 m:n välein. Pala nousee lattian tai alemman seinän päälle (seinät pinoutuvat), katto asettuu seinien yläreunaan.
  - Palojen päällä kävellään ja portaat nousevat; seinien läpi ei pääse. Ovi avautuu ja sulkeutuu E:llä. Makuulava (E) on herätyspaikka. Nuotio-pala sytyttää oikean nuotion.
  - Pikselitekstuurit: lankut, hirret, kivi, turvekatto, olki ja villa. Rakennukset tallentuvat.
- **Tuohi** koivuista ja **pihka** havupuista (kaadettaessa), **sienet** poimittavissa (E) ja syötävissä (+8/+8, 4 min).
- **Soihtu** (puu, tuohi, pihka): kädessä lämmin lepattava valo ja kipinöitä.
- Kuvakkeet: sieni, tuohi, pihka, soihtu.
### Muutettu
- Ruokapaikat ovat pyöreitä ja läpikuultavampia; jäljellä oleva aika näkyy kehänä ympärillä (punertaa loppuvaiheessa).
- Vasaralla hiiren vasen avaa valikon vain, jos palaa ei ole valittu; muuten se rakentaa.

## [0.45.0] — 2026-12-14
### Lisätty
- **Syöminen**: kolme ruokapaikkaa elinvoimapalkin yläpuolella (pikselikuvake ja hiipuva palkki, punertaa loppuvaiheessa). Ruoka nostaa enimmäiselinvoimaa ja -kestävyyttä määräajaksi: vaikutus on täysi puoleen väliin ja hiipuu sitten noin kolmannekseen. Samaa ruokaa saa syödä useaan paikkaan. Ilman ruokaa perustaso 40 elinvoimaa ja 60 kestävyyttä (Mielikin ja Tapion siunaukset +30). Täysi vatsa myös palauttaa elinvoimaa nopeammin. Syöminen: valitse ruoka pikavalikosta (numero tai napautus), hiiren oikea repussa tai F. Kun kaikki paikat ovat täynnä, syödä voi vasta, kun jokin ruoka on hiipunut alle 30 %:iin (se korvataan).
  - Mustikka +10/+16 (5 min), vadelma +12/+14 (6 min), lakka +16/+20 (8 min), paisti +30/+10 (15 min).
  - Kuollessa ruoat menetetään.
- **Metsästys**: peura (45 elinvoimaa), hirvi (90) ja jänis (8) voidaan kaataa. Osuma saa eläimen pakenemaan heti ja hälyttää lauman; kaatunut eläin kaatuu kyljelleen. Nylkeminen (E raadon vieressä): peura 3 raakaa lihaa, nahka ja luu; hirvi 5 lihaa, 2 nahkaa, 2 luuta; jänis liha ja nahka. Raadot katoavat 6 min kuluttua.
  - Uudet aseet repun valmistuksessa: **keihäs** (3 puuta, 2 kiveä; vahingko 26, ulottuu 3,3 m) ja **jousi** (6 puuta, 1 nahka). Jousi ampuu puunuolia hiiren vasemmalla kameran keskeltä (tähtäyspiste ruudun keskellä), nuolet kaartuvat painovoiman mukaan ja jäävät maahan pystyyn.
  - Kivikirves 14, nuija 18, paljain käsin 6 vahinkoa.
- **Paistaminen**: nuotion vieressä E paistaa yhden raa'an lihan paistiksi (6 s, savua).
- **Kartta (M)**: vanhaa paperia hämärän peitossa; kartta piirtyy kuljettaessa noin 60 m:n säteeltä (reuna häipyy). Maasto biomien väreinä, rinnevarjostus ja rantaviivat. Zoomaus (rulla, nipistys, painikkeet), siirto vetämällä, keskitys itseen. Omat merkit: oikea napsautus, kaksoisnapsautus tai pitkä painallus -> nimi, viisi muotoa (risti, ympyrä, kolmio, talo, tähti) ja viisi väriä; merkkiä napsauttamalla muokkaus tai poisto. Myös nuotiot näkyvät. Paljastettu alue tallentuu maailmakohtaisesti. Kosketuksella oma KARTTA-painike.
- Uudet esinekuvakkeet: raaka liha, paisti, nahka, luu, keihäs, jousi.
### Muutettu
- Äänten mykistys M -> N (M avaa kartan).

## [0.44.0] — 2026-12-14
### Lisätty
- Rakennusvalikko: kun vasara on valittuna pikavalikossa, hiiren vasen (tai kosketuksella LYÖ) avaa rakennusvalikon lyönnin sijaan. Tyyli sama kuin repussa (savuinen pohja, pronssireunat, hannunvaakuna, Cinzel-otsikot). Vasemmalla kaikki rakennuspalat ryhmittäin pikselikuvakkeina: Perustus (puulattia, kivilattia, portaat, tukipylväs, hirsipalkki), Seinät (hirsiseinä, ikkunaseinä, puuovi, kiviseinä), Katto (tuohikatto, kattoharja), Kalusteet (työpenkki, arkku, makuulava) ja Pihalle (nuotio, riukuaita). Oikealla valitun palan kuva, kuvaus ja tarvittavat aineet (riittävät vihreällä, puuttuvat punaisella, oma määrä / tarve). Valitse-painike (tai kaksoisnapsautus) valitsee palan; Esc tai Tab sulkee. Palan asettaminen maailmaan tulee seuraavaksi.

## [0.43.1] — 2026-12-14
### Muutettu
- Kyykyssä polvi arvotaan joka kerta (vasen tai oikea).
- Tilavaikutukset (Märkä, Tulen lämpö) oikeassa ylänurkassa; siunaukset siirtyvät niiden alle.
- Uinti aktiivisemmaksi: vedot seuraavat toisiaan noin 0,8 kertaa sekunnissa, liuku on lyhyt (noin 0,4 s) ja vauhti sykkii vahvemmin (potkun ja vedon työntö, palautuksessa hidastus); hartiat nousevat sisävedossa enemmän.
- Vedestä noustessa pään pudistus rauhallisempi (noin 3 heilautusta sekunnissa, ennen 7).

## [0.43.0] — 2026-12-14
### Lisätty
- Märkyys: vedessä (uiden tai syvällä kahlaten) pelaaja kastuu 3 minuutiksi. Vasempaan ylänurkkaan tulee tilavaikutus "Märkä" pikselitaiteisella sinisellä pisaralla ja jäljellä olevalla ajalla (myös nuotion lämpö näkyy siellä liekkikuvakkeella). Märkänä kestävyys palautuu 15 % hitaammin, nuotiolla kuivuu viisi kertaa nopeammin. Hahmosta valuu pisaroita (tiheämmin heti vedestä noustua) ja iho ja vaatteet kiiltävät (kiilto hiipuu kuivuessa).
- Vedestä noustessa hahmo pudistaa päätään nopeasti (vedet tukasta) ja pyyhkäisee kasvojaan kädellä.
### Muutettu
- Rintauinnin potku: palautuksessa polvet koukistuvat ja erkanevat (reidet kääntyvät sivulle, lonkka koukistuu vain vähän), jalkaterät koukistuvat, ja potkussa jalat kaartuvat ulos ja taakse ja puristuvat yhteen. Ennen reidet heilahtivat vain eteen-taakse, mikä näytti askelilta. Mitattu: polvien väli 0,23 m liu'ussa, 0,48 m palautuksessa, jalkaterät 0,73 m potkun leveimmässä kohdassa.
- Lyönti toiseen suuntaan: hahmo pyörähtää ensin pehmeästi kiihtyen ja hidastaen (enintään 13 rad/s), ja lyönnin nosto alkaa vasta, kun suunta on lähellä. Ei hetkellistä kääntymistä.
- Raapiminen pieni ja siisti (ennen käsi heilui rajusti).
- Joutilaat liikkeet häivytetään 0,4 s:ssa, kun lähdetään liikkeelle (ennen kädet hyppäsivät puuskasta sivuille hetkessä).
- Kyykky: hahmo laskeutuu paikallaan aina oikealle polvelleen. Ennen paikallaanolon ajastin nollautui maahan tarttumisen värinästä, polvelle ei laskeuduttu, ja hahmo jäi siihen askeleeseen, jossa pysähtyi (alempi jalka vaihteli). Tarkistettu viidellä eri pysähdyksellä.
- Hiipiminen hitaampaa ja rauhallisempaa: 1,0 m/s ja pidempi askel (noin 1,7 askelta/s, ennen 2,5).

## [0.42.1] — 2026-12-14
### Lisätty
- Valmistus-painikkeessa kuuluu kaksi päällekkäistä ääntä (rasahdus ja sahaus, 2 s, sama kesto kuin valmistuksella), hiljennettyinä noin -24 dBFS:n huippuihin (lähteet -10/-11 dBFS). Vanha kirvesääni valmistuksen lopussa poistettu, jotta äänet eivät kasaannu.

## [0.42.0] — 2026-12-14
### Lisätty
- Jänis koivulehdoissa (harvoin niityillä): Sketchfab "Rabbit Rigged" (FourthGreen, CC BY 4.0) yksinkertaistettuna (noin 700 kolmiota) ja pikselitekstuurilla (64 px, 12 sävyä; silmät ja nenä säilyvät tummina). Mallin oma juoksuanimaatio. Jänis istuu, nyhtää ja loikkii muutaman hypyn; pelaajan tullessa lähelle (juosten kauempaa, hiipien tuskin lainkaan) se jähmettyy hetkeksi ja pinkaisee siksakaten pakoon.
### Muutettu
- Aallot palautettu entiselle voimakkuudelle (v0.40:n hillintä ja kiinteä suunta yhdessä tekivät pinnasta lähes peilityynen). Väreilyn perussyyn korjaus (kiinteä aaltojen suunta) pysyy.
- Vadelmia vähemmän (aluskasvikerroksessa 18 % -> 8 % ruuduista) ja marjat vadelman näköisiä: jokainen marja on rypäs pieniä nystyjä (luumarjat) kartion muodossa, ei sileä pallo.

## [0.41.0] — 2026-12-14
### Lisätty
- Maitohorsma (Blender-malli) ja villivadelma koivulehdon omana aluskasvikerroksenaan (ei vie paikkaa puilta); horsma heilahtaa läpi kuljettaessa.
- Esineen valmistus kestää 2 s (napissa edistymispalkki); repun sulkeminen keskeyttää.
- Peura ja hirvi syövät: kävelevät usein pensaan, varvikon, horsman tai puun juurelle, kääntyvät sitä kohti ja nyppivät pää maassa (nykäyksiä ja kiskaisuja), välillä pää nousee ja ne märehtivät.
- Säikähdys: eläin nostaa ensin pään pystyyn ja jähmettyy hetkeksi (peura 0,5–1 s, hirvi 0,8–1,4 s), sitten pakenee. Peura loikkaa paetessaan välillä korkealle (etujalat alle, takajalat taakse).
### Muutettu
- Veden väreily korjattu perussyystä: aaltojen suunta seurasi tuulen suuntaa, joka kääntyy jatkuvasti (ja puuskissa hypäten). Koska aallon vaihe lasketaan maailman koordinaateista (satoja metrejä), pienikin suunnan muutos siirsi aaltoja satoja kierroksia sekunnissa. Nyt aaltojen suunta on kiinteä ja tuuli muuttaa vain voimakkuutta; vaahdon ja levän ajelehtiminen kertyy tasaisesti.
- Kasvit eivät enää heilu, kun pelaaja seisoo paikallaan niiden keskellä: heilahtelu vain liikkuessa ja tyyntyy pysähtyessä.
- Isot pensaat (vadelma, pajupuska) eivät taitu eivätkä heilahtele läpi kuljettaessa, vain tuulessa.
- Pensaiden oksat ja lehdet huojuvat tuulessa yhdessä (ennen lehtien huojunta oli 55-kertainen oksiin nähden).
- Rintauinnin vauhti sykkii vedon mukana (potkun jälkeen nopea liuku, joka hiipuu; sisäveto työntää; jalkojen palautuksessa lähes pysähtyy), vedessä vastus hidastaa pehmeästi.
- Tyvisammal: vain osassa puista (kuusi 20 %, mänty 15 %, koivu 12 %) ja silloinkin 1–3 pyöreänä, pikselöitynä rykelmänä juurella. Risuissa ei sammalta.
- Latausmerkki karkeampaa pikselitaidetta (34 px).
- Hukkuminen vie elinvoimaa tasaisin iskuin (5 pistettä sekunnin välein) eikä luku valu jatkuvasti.
- Hirvi suurempi (koko 1,25–1,42) ja raskaampi: hitaampi käynti pitkin askelin, pakoon raskas ravi jalat korkealla. Peura hitaampi (käynti 0,9, pako 8,4 m/s) pidemmin askelin.
- Koivulehtoja enemmän ja isompina (noin 13 % maasta, laikut jopa 100–150 m), saniaiset tiheämpiä ja isompia, vadelmissa enemmän ja kirkkaampia marjoja.
- Tervalepällä oma tumma, pohjalta uurteinen kaarna ja tummat pyöreät lehdet.
- Repussa siirretyn esineen ponnahdus ja kultainen välähdys selvästi näkyvämpiä.
- Joutilaat liikkeet vuorottelevat: rapsutus tulee vähintään joka toisella kerralla, sama liike ei toistu peräkkäin; rapsutus pidempi ja selvempi.

## [0.40.0] — 2026-12-14
### Muutettu
- Peuralla ja hirvellä on uudet mallit valmiista malleista (peura: Sketchfab "Deer (Non-Commercial)", CC BY-NC 4.0; hirvi: low poly -hirvi). Molemmat on tarkoituksella yksinkertaistettu (peura 34 000 → noin 1 150 kolmiota, hirvi noin 2 000 → 1 100) ja tekstuuri on tehty pikselitaiteeksi (128 px, rajattu paletti), jotta ne sopivat pelin tyyliin. Peuralle on tehty sarvet, ja hirven vihaiset silmät on maalattu tummiksi eläimen silmiksi. Luuranko on tehty uudelleen pelin oman eläinanimaation mukaiseksi (käynti, ravi, laukka, laidunnus, katse).
- Uinti on oikeaa rintauintia: liu'ussa kädet yhdessä suorana edessä, ulkovedossa kädet kaartuvat leveälle, sisävedossa kyynärpäät jäävät leveälle ja kädet kääntyvät leuan alle (hartiat nousevat), palautuksessa kädet ojentuvat eteen ja jalat vetävät polvet koukkuun ja potkaisevat. Vartalo ei enää kierry sivulta toiselle (kroolauksen jäänne, joka teki käsistä epäsymmetriset).
- Veteen hypätessä tai pudotessa hahmo vajoaa ensin hetken (noin 0,5 s, vesi jarruttaa) ennen kuin alkaa uida.
- Vesi on rauhallisempi: aallot hitaampia ja matalampia, suunnat yhtenäisempiä ja heijastuksen vääristymä pienempi (heijastukset eivät enää väreile levottomasti).
- Latausnäytön pyörivä solmusymboli on pikselitaidetta: 64 px:n kuvat kahdeksassa kiertokulmassa, viisi sävyä ja terävät reunat, vaihtuvat porrastetusti.

## [0.39.3] — 2026-12-14
### Muutettu
- Uinti on rintauintia (korvaa luonnottomalta näyttäneen kroolauksen): kädet ojennetaan eteen, vedetään sivuille ja rintaa vasten kyynärpäät koukussa ja työnnetään takaisin; jalat vetävät polvet koukkuun ja potkaisevat. Molemmat kädet liikkuvat symmetrisesti.
- Uintinopeus 1,6 → 2,3 m/s (Ahdin siunauksella 5), käsivetojen tahti noin 0,4 sykliä/s.

## [0.39.2] — 2026-12-14
### Muutettu
- Uinti on hitaampaa: nopeus 2,8 → 1,6 m/s (Ahdin siunauksella 6 → 4). Uinti-animaatio on noin puolet hitaampi: käsivedot 1,1 → 0,4 kierrosta/s ja potku 6 → 4 lyöntiä/kierros.

## [0.39.1] — 2026-12-14
### Muutettu
- Koivulehdon ohuet koivut kasvavat tiheämmin: ne eivät enää noudata muiden puiden shakkilautaruudukkoa (väli noin 2–3 m), arvontatodennäköisyys 0,5 → 0,72.

## [0.39.0] — 2026-12-14
### Lisätty
- Uusi biomi **Koivulehto** (`BIOME.LEHTO`): pieniä (50–150 m) laikkuja järvien ja lampien painanteiden tuntumassa.
  - ohut nuori koivu (uusi malli), joukossa harvakseltaan vanhoja koivuja
  - tiheä saniaismatto ja kirkas, rehevä ruoho; aluskasvina villivadelma (marjat poimittavissa, 18 elinvoimaa)
  - rantavyöhykkeellä tervaleppää (uusi malli) ja pajupuskia (uusi malli)
  - päivällä kirkkaampi, lämpimämpi ja värikkäämpi valo (`sky.lehto`: aurinko, hemisfääri, sumun väri, kylläisyys)
  - biomi löytyy kehittäjätyökalun teleporttivalikosta
### Muutettu
- Tylsyysanimaation jalan naputus on paljon pienempi ja hitaampi (jalkaterän nousu noin kolmasosa).

## [0.38.0] — 2026-12-14
### Lisätty
- Koivuille kaksi uutta muunnelmaa (Blender), jotka jakautuvat satunnaisesti rauduskoivun kanssa:
  - hieskoivu: oksat ylöspäin, tiheä pyöreä latvus, ei riippuvia oksankärkiä
  - kaksirunkoinen koivu: toinen runko samasta tyvestä vinossa
- Osassa kuusista, männyistä ja koivuista on tyvellä vihreää sammalta, eniten varjoisalla puolella. Sammaleen korkeus vaihtelee puittain (0,5–1,6 m).
### Muutettu
- Latausmerkki on nyt pronssinen kansanomainen solmusymboli (neljä toisiinsa kiertyvää silmukkanauhaa, keskellä risti, sivuilla ristit kaarineen), joka pyörii hitaasti ja tasaisesti.
- Repun sulkemisnappi on pelkkä pronssinen X ilman kehystä. Se on myös hieman suurempi.
- Kestävyyspalkin merkkinä on hirven sijaan salama.
- Järviruoko ja osmankäämi eivät enää kallistu pelaajan alle. Ne vain heilahtelevat, kun niiden läpi kävelee, ja tyyntyvät.
- Katajan läpi voi kävellä.
- Tympääntymisanimaatio uusittiin:
  - paino vasemmalla jalalla (lantio kallistuu, selkä kaartuu vastakkaiseen suuntaan)
  - naputtava jalka rennosti polvesta koukussa, vartalo hytkyy naputuksen tahdissa
  - välissä huokaus: hartiat nousevat ja laskevat, pää painuu hetkeksi
  - Katse nousee taivaalle hitaasti (1,4 s), ja lopussa on lyhyt vilkaisu toiselle puolelle.
  - Kädet puuskassa eivät enää mene toistensa läpi: vasen kyynärvarsi on alla, oikea päällä.
  - Kesto 10,5 s.
- Risuista noin 60 % on puunruskeita ja 40 % kuivuneita harmaita.
- Kivenlohkareet:
  - Tekstuuri ei enää veny viiruiksi, koska jokainen tahko saa oman projektionsa.
  - Muoto on pyöreämpi ja tiheämpi, ja graniittitekstuuri on rauhallisempi (hienojakoinen rae, ohuet halkeamat, pienet jäkäläläikät).
  - Metsäkivissä on vähemmän sammalta.

## [0.37.2] — 2026-12-14
### Muutettu
- Latausnäytön logo on alempana (yläreunasta 11 % ruudun korkeudesta, ennen 4 %).

## [0.37.1] — 2026-12-14
### Muutettu
- Latausnäytön Saraja-logo on noin kaksi kertaa suurempi (noin 60 % ruudun leveydestä).
- Risusta saa nyt puuta. Erillinen risu-esine on poistettu, ja kivikirves ja vasara tehdään taas puusta ja kivestä (3 + 2 ja 2 + 3). Vanhan tallennuksen risut muuttuvat puuksi.

## [0.37.0] — 2026-12-14
### Lisätty
- Alkuvideo uuden maailman alussa:
  - Video on nopeutettu 1,3-kertaiseksi (60 s → 46 s).
  - Sen voi ohittaa hiiren vasemmalla, napautuksella tai Escillä.
  - Lopuksi kuva häivytetään pimeään ennen latausnäyttöä.
- Latausnäyttö uutta maailmaa luotaessa (alkuvideon jälkeen) ja tallennettuun maailmaan palattaessa:
  - taustalla suomaisema, ylhäällä kivinen Saraja-logo
  - oikeassa alakulmassa pyörivä pronssinen latausmerkki
  - alhaalla keskellä vaihtuvia vinkkejä
  - Kun lähiympäristö on valmis, näkymä himmenee pimeäksi, hetki pimeyttä, ja maailma häivyttyy esiin kuin herätessä.
- Maasta poimittavat risut ja pikkukivet (E):
  - Risuja on metsissä, niityillä ja vähän muuallakin.
  - Pikkukiviä on kaikkialla, eniten rannoilla ja tuntureilla. Osa rantakivikoiden kivistä on irrallaan ja poimittavissa.
  - Risu on uusi materiaali, ja pikkukivestä saa kiveä.
- Kivikirves ja vasara tehdään nyt risuista ja kivistä (kirves 3 risua + 2 kiveä, vasara 2 risua + 3 kiveä), joten pelin pääsee aloittamaan ilman työkaluja.
- Hahmolle toinen joutilas toiminto, tympääntyminen: kädet puuskaan, oikea jalka naputtaa päkiällä ja katse pälyilee kahdesti taivaalle. Toiminto näkyy pelissä ja repun 3D-hahmossa.
### Muutettu
- Lakka uusittiin Blenderissä:
  - vihreät varret, pyöreät liuskaiset lehdet ruodeissaan
  - meripihkanväriset nuppumaiset marjat verholehtineen
- Muurahaiskeko uusittiin:
  - pienempi (1–1,6 m leveä), matala kupoli, jonka reuna liukuu maahan
  - pinnalla risuja, uusi neulastekstuuri
- Mättäät ja keot syntyvät vain lähes tasaiselle maalle (eivät enää rinteisiin).
- Valkoiset leijuvat hiukkaset (siitepöly ja tuulessa lentävä pöly) on poistettu muualta kuin aarnimetsästä ja suolta.
- Valikon ja repun hover- ja klikkausäänet ovat hiljaisempia (0,13 → 0,07 ja 0,42 → 0,24).

## [0.36.1] — 2026-12-14
### Korjattu
- Elinvoiman määrä (esim. 74 / 100) näkyy taas palkissa. Se poistettiin v0.36.0:ssa väärinkäsityksen takia.
### Muutettu
- Tiedotteet (esim. "+3 Puu", "Reppu on täynnä") ja palkkien yläpuolen tilarivi on poistettu. Tila jää tuleville tilavaikutuksille.
- Näppäinohjeet uusittiin:
  - Alalaidan koko pelin näppäinlista on poistettu.
  - Oikeassa alakulmassa näkyvät vain tilanteeseen sopivat toiminnot, ja näppäin on tummassa pronssireunaisessa laatikossa:
    - aina: Lyö (hiiren vasen), Hiivi tai Nouse (Ctrl), Juokse (Shift) ja Reppu (Tab)
    - puun tai kiven luona Lyö vaihtuu sanoiksi Kaada tai Louhi
    - Syö (F), kun elinvoima ei ole täynnä ja repussa on marjoja
    - Nuotio (B), kun aineet riittävät eikä lähellä ole tulta
    - Laulu (Q), kun Väinämöisen laulu on valmis.
  - Uusi rivi liukuu esiin.

## [0.36.0] — 2026-12-14
### Lisätty
- Kun reppu on auki, maailman äänet sumenevat kuin seinän takaa (alipäästö ja hiljaisemmat), ja ne palaavat, kun reppu suljetaan. Sama tapahtuu tulevaisuudessa muissakin käyttöliittymissä (arkku, työpöytä…). Käyttöliittymän omat äänet kuuluvat sumentamattomina.
- Repun äänet:
  - Avatessa kuuluu hiljainen pussin rapina, sulkiessa vetoketju (käyttäjän antama ääni, hillityllä voimakkuudella).
  - Hiiren vienti esineen, välilehden, reseptin tai Valmista-napin päälle naksahtaa ja painallus klikkaa samoilla äänillä kuin päävalikossa.
- Repun paneeleissa on kudotun villakankaan tekstuuri (toimikassidos), ja alareunassa on haaleat raanuraidat punamullan ja okran sävyissä.
### Muutettu
- Elinvoima- ja kestävyyspalkit ovat noin 25 % pienemmät. Nesteen liikkuva kiiltoaalto ja voimakas lasin kiilto on poistettu, joten hehkua ei enää ole. Numerot (100 / 100) palkin perästä on poistettu; tila jää tuleville tilavaikutuksille.
- Esineen valinnan ja raahauksen efektit ovat hillitympiä:
  - ponnahdus 0,95 → 1,04 (ennen 0,78 → 1,14)
  - välkkyminen kirkkaus 1,1 ja jakso 1,8 s (ennen 1,3 ja 1,1 s)
  - raahattava esine suurenee vain 4 %
  - valitun ruudun reuna on himmeämpi.

## [0.35.2] — 2026-12-14
### Lisätty
- Repun paneeleissa on nyt hillittyä kalevalaista pikselitaidetta:
  - Pronssinen hannunvaakuna (⌘) välilehtirivin viivan keskellä sekä Valmistus- ja Reppu-otsikoiden alla. Isolla näytöllä merkki piirretään 2 px:n pikseleillä, puhelimessa pienempänä 7 × 7 -versiona, jottei se osu otsikkoon.
  - Paneelien alareunassa kulkee hento pronssinen rombiketju kulmakoristeiden välissä.
### Muutettu
- Sulkemisnappi on nyt kunnollisen kokoinen: pronssireunainen vinoneliö, jonka sisällä on X. Napin osuma-alue on isompi, ja hiiren alla se hehkuu.

## [0.35.1] — 2026-12-14
### Lisätty
- Repun hahmolla on nyt ohut pronssikehys: kulmissa samat korumaiset koristeet kuin paneeleissa, ylä- ja alareunan keskellä pieni vinoneliö ja reunoilla hento sisävarjo. Sisus on läpinäkyvä, joten hahmo näkyy yhä vapaana maailman edessä.
- Elinvoima ja kestävyys näkyvät kehyksen alareunassa.
### Korjattu
- Jos ikkunan koko muuttui repun ollessa auki (esim. puhelinta käännettäessä), repun pohja katosi. Nyt se maalataan uudelleen.

## [0.35.0] — 2026-12-14
### Muutettu
- Inventaario on uusittu kokonaan (Gladiator-tyyli, tumma + pronssi):
  - Ei ikkunaa: koko ruutu, ja pelimaailma himmenee taustalle. Hahmo seisoo isona ja vapaana keskellä, ja sen takana on lämmin hehku ja jalkojen alla varjo.
  - Valmistus on vasemmalla, reppu oikealla ja pikavalikko alhaalla.
  - Välilehdet ovat tekstirivi ylhäällä. Valitun alla on paksumpi pronssiviiva.
  - Paneelit ovat pikselitaidetta samaan tapaan kuin elinvoimapalkit: yksi taidepikseli on yksi näytön pikseli, ja värit on porrastettu rasterilla. Pohja on lähes mustaa, läpikuultavaa savua. Reunassa kulkee ohut pronssilista, ja kulmissa on pienet kalevalakorujen tapaiset pronssikoristeet.
  - Tekstit ovat yhä oikeaa fonttia: otsikot Cinzel, leipäteksti EB Garamond.
  - Kun reppu on auki, pelin oma HUD (päivä, palkit, näppäinohjeet ja kosketusnapit) piilotetaan.
- Seidat-sivun kortit ovat korkeampia, joten loitsun säkeet mahtuvat.

## [0.34.0] — 2026-12-14
### Lisätty
- Inventaarioikkuna on nyt iso (noin 85 % ruudun korkeudesta) ja siinä on välilehdet: Reppu, Taidot, Löydöt ja Seidat.
  - Ulkoasu: tummunut, savustettu puu. Kenttä on vaakalankuista, jotka on tapitettu kehykseen. Jiiratussa kehyksessä kulkee kolmiolovikoristelu. Välilehdet ovat kehyksestä nousevia lautoja, ja valittu on edessä.
  - Reppu-sivu:
    - Vasemmalla pelaajahahmo 3D:nä kaarevassa, puuhun kaiverretussa syvennyksessä. Hahmoa voi pyörittää vetämällä hiirellä tai sormella, ja siitä näkee tulevat varusteet.
    - Hahmon alla näkyvät elinvoima ja kestävyys.
    - Keskellä reppu ja pikavalikko, alla valitun esineen iso kuvake, nimi, laji, määrä ja kuvaus.
    - Oikealla valmistus: vain tunnetut reseptit. Valitun reseptin aineet näkyvät kuvakkeineen ja määrineen (repussa/tarvitaan), ja Valmista on korotettu lauta.
  - Taidot: sivupohja kahdeksalle taidolle (puunkaato, louhinta, keräily, juoksu, uinti, hiipiminen, hyppääminen ja runonlaulu). Tasot tulevat myöhemmin.
  - Löydöt: löydetyt esineet ja aineet (löytämättömät varjoina) sekä reseptit. Resepti avautuu, kun sen kaikki aineet on löydetty.
  - Seidat: viisi seitaa ja niiden haltijat. Herätetyissä seitakivissä on punamultamaalaus, haltijan siunaus ja loitsun säkeet.
- Hahmon joutilaat liikkeet:
  - Silmät hyppivät katseesta toiseen ja räpsyvät, ja pää seuraa katsetta hennosti keinuen.
  - Välillä hahmo vilkuilee kummastuneena ympärilleen pää kallellaan.
  - Välillä hahmo rapsuttaa käsivarttaan.
  - Kaikki keskeytyy heti, kun hahmo liikkuu tai lyö.
### Muutettu
- Inventaariossa ei enää ole pikselitaidetta eikä pikselifonttia. Pohja maalataan näytön tarkkuudella, otsikot ovat Cinzeliä kuten päävalikossa ja leipäteksti EB Garamondia (upotettu, SIL OFL).
- Elinvoimapalkin numerot ovat nyt terävää tekstiä myös tarkoilla näytöillä. Palkkien pohja on ennallaan.
- Tekniikka:
  - Hahmon esikatselu: pelaajan malli piirretään pääkuvan jälkeen omalla kameralla ja omilla valoilla kerroksella 5 vuodan läpinäkyvään aukkoon (scissor/viewport).
  - Ikkunan pohja valmistellaan taustalla pelin alussa pieninä paloina, jotta avaaminen ei nyki.
  - Repun tallennus muistaa löydöt (`found`).

## [0.33.0] — 2026-12-14
### Lisätty
- Inventaario eli reppu (Tab, mobiilissa REPPU-nappi).
  - Reppu ja pikavalikko:
    - Repussa on 4×8 ruutua, joista alarivi on pikavalikko.
    - Esineet pinoutuvat: puu ja kivi 50, marjat 30, nuolet 40, työkalut 1.
    - Kerätty tavara menee ensin pikavalikkoon ja sitten reppuun. Kun reppu on täynnä, siitä kerrotaan.
  - Ulkoasu:
    - Pohja on parkittua nahkaa. Siinä on ommellut reunat, pronssihelat kulmissa, tuohinauhat otsikoina ja ruudut nahkaan painettuina syvennyksinä.
    - Pohja on piirretty pikselitaiteena kuten elinvoimapalkit.
  - Siirtely:
    - Napsauta esinettä ja sitten ruutua: esine siirtyy, pinoutuu tai vaihtaa paikkaa.
    - Hiiren painike pohjassa esineen voi raahata.
    - Shift+napsautus siirtää esineen pikavalikon ja repun välillä.
    - Numeronäppäin vaihtaa kursorin alla olevan esineen kyseiseen pikavalikon paikkaan.
    - Otettu ja laskettu esine ponnahtaa pehmeästi, ja valittu tai raahattava esine välkkyy hennosti.
    - Kursorin alla olevasta esineestä näytetään nimi ja kuvaus.
  - Valmistus (oikealla) on reseptilista, jossa tehtävissä olevat reseptit näkyvät kirkkaina. Valittu resepti näyttää tarvittavat aineet ja niiden määrän repussa, ja Valmista-nappi tekee esineen. Tämä pieni valmistus ei korvaa tulevaa työpöytää.
- Uudet esineet ja ikonit (toistaiseksi vain esineitä, ilman toimintoa):
  - kivikirves (3 puuta ja 2 kiveä)
  - nuija (4 puuta)
  - vasara (2 puuta ja 3 kiveä)
  - puunuolet ×10 (2 puuta ja 1 kivi)
- Peli jatkuu inventaarion ollessa auki, ja ukko seisoo paikallaan. Esc, Tab tai ✕ sulkee ikkunan.
### Muutettu
- Elinvoima- ja kestävyyspalkit ovat 20 % pienemmät (kosketusnäytöllä 15 %).
- Vanhat tallennukset muunnetaan automaattisesti: aiemmat puut, kivet ja marjat pinotaan reppuun.

## [0.32.2] — 2026-12-14
### Muutettu
- Elinvoima- ja kestävyyspalkit ovat taas selvemmin pikselitaidetta. Sävyt porrastuvat 4×4-rasteroinnilla, reunat ovat kovat ja soljen varjo on rasteroitu. Tarkoilla näytöillä palkkeja ei enää piirretä laitteen tarkkuudella, vaan yksi taidepikseli on yksi CSS-pikseli, jonka selain suurentaa teräväreunaisena. Pikavalikko piirretään yhä täydellä tarkkuudella, jotta esineet erottuvat.

## [0.32.1] — 2026-12-14
### Muutettu
- Elinvoima- ja kestävyyspalkki ovat nyt samankokoiset.
- Palkkien viimeistelyä:
  - Kehyksen pystypaloissa puun syyt kulkevat pystysuoraan, ja kulmissa on jiiriliitokset.
  - Nesteen pinta liikkuu luonnollisemmin, ja lasissa on kiiltoviiru.
  - Kehys luo varjon putken yläreunaan, ja soljet luovat pehmeän varjon kehyksen päälle.
  - Lautanauhapäädyssä näkyy kudos.
- Tarkan näytön laitteilla (esim. puhelimet ja Retina-näytöt) HUD piirretään laitteen omalla pikselitarkkuudella, enintään kaksinkertaisena.
- Pikavalikko on selkeämpi, jotta esineet erottuvat:
  - Narusidokset ja ruutujen väliset narut poistettiin. Pohja on tasainen ja reuna ohut.
  - Ikonit ovat suuremmat ja saavat varjon.
  - Valittu ruutu on pronssireunainen ja hehkuu lämpimästi.

## [0.32.0] — 2026-12-14
### Muutettu
- Uusi käyttöliittymä: elinvoima- ja kestävyyspalkit vasemmalla alhaalla ja pikavalikko (8 ruutua) alhaalla keskellä. Kaikki on piirretty "realistisena" pikselitaiteena näytön tarkkuudella: valaistu metalli, puun syyt ja kiiltävä neste.
  - Palkit ovat tervattua mäntykehystä. Päädyssä on lautanauhan vinoneliökuvio, ja putkessa on lasimainen nestetäyttö.
  - Palkkien alussa on pronssisoljet emaliupotuksin: elinvoimalla tursaansydän ⌘, kestävyydellä kalliomaalausten hirvi. Kestävyyspalkin alla kulkee pronssikierukkanauha (rautakautisten pukujen koriste).
  - Osuma jättää vaalean jäljen, joka hiipuu hetken viiveellä. Kun elinvoima on alle neljänneksen, tursaansydän hehkuu sykkien.
  - Pikavalikko on kevyt: läpikuultavat ruudut, ohut puureuna, narusidokset kulmissa ja naru ruutujen välissä. Valittu ruutu on pronssireunainen, ja esineen nimi näkyy hetken valinnan jälkeen.
### Lisätty
- Pikavalikon ruudun voi valita näppäimillä 1–8 tai kosketusnäytöllä napauttamalla. Syö-toiminto syö ensin valitun marjan.

## [0.31.3] — 2026-12-14
### Muutettu
- Lyödessä ukko kääntyy lyöntisuuntaan iskun nostovaiheen aikana sen sijaan, että suunta vaihtuisi hetkessä. Ylävartalo ja pää johtavat käännöstä, ja suunta on perillä täsmälleen osumahetkellä.

## [0.31.2] — 2026-12-14
### Poistettu
- Kirves poistettiin ukon kädestä, koska työkalut tehdään uudelleen omana järjestelmänään. Lyönti (puiden kaato ja kivien louhinta) toimii toistaiseksi tyhjällä kädellä.

## [0.31.1] — 2026-12-14
### Lisätty
- Rantakivikot: veden pyöristämiä pieniä kiviä tiiviinä ryhminä vesirajan molemmin puolin, eniten loivilla ja matalilla rannoilla, ei ruovikoissa. Joukossa on isompia rantakiviä, joiden päälle voi astua ja jotka voi louhia.
- Kannoilla ja kaatuneilla puilla (maapuilla) on törmäys. Kanto on kiinteä lieriö ja maapuu makaava runko. Niihin ei kävellä läpi, niiden yli pääsee hyppäämällä ja niiden päällä voi seistä. Hyvin matalalle kannolle voi astua.
### Muutettu
- Koivu tehtiin Blenderissä uudelleen.
  - Rauduskoivun runko on valkoinen, ja tuohessa on vaakasuoria lentisellejä, mustia oksanarpia ja kuoriutuvia suikaleita. Tyvellä on tumma, uurteinen kaarna, joka nousee repaleisina kielinä tuoheen.
  - Pääoksat nousevat jyrkästi, kaartuvat ulos ja nuokkuvat kärjistä. Oksat ovat harmaampia kuin runko.
  - Lehvästö koostuu pyöreistä lehtimöykyistä, joissa on pieniä kolmiomaisia lehtiä ja riippuvia varpuja.
- Kanto tehtiin uudelleen: juurenniskat sulautuvat runkoon, katkaisupinta on vino kirveskaato, ja reunaan jää repeytynyt säleharja. Juurilla on sammalta. Uudessa katkaisupinnassa on sydänpuu, vuosirenkaat, kuivumishalkeamat ja kaarnakehä.
- Maapuu on nyt Blender-malli (aiemmin pelkkä lieriö): siinä on oksantynkiä, sammalpeite, tyven vuosirenkaat ja latvan repeytynyt murtuma. Maapuuta voi lyödä mistä kohtaa tahansa.

## [0.31.0] — 2026-12-14
### Lisätty
- Eläimet: hirvi ja metsäpeura. Ne elävät vain metsäbiomeissa (havumetsä ja aarnimetsä). Hirvet kulkevat yksin, peurat 2–4 eläimen laumoissa.
- Mallit on tehty Blenderillä skriptistä (`tools/blender/make_animals.py`). Niissä on luuranko ja käsin maalatun näköiset pikselitekstuurit.
  - Hirvellä on lapiosarvet, kyttyrä, kaulaparta ja vaaleat "sukat".
  - Peuralla on haarasarvet, vaalea kaula ja harja, valkoinen peräpeili sekä valkoiset nauhat sorkkien yllä.
- Eläimet laiduntavat, katselevat ympärilleen ja vaeltavat. Ne kävelevät, ravaavat (hirvi) ja laukkaavat (peura), ja niiden askellus on laskettu proseduraalisesti.
- Lähellä katsottuna eläimen päälle ilmestyy nimikyltti. Kun eläin alkaa epäillä, nimen alle tulee puoliksi avoin silmä. Kun se on havainnut pelaajan, silmä aukeaa oranssina ja hehkuu.
- Havaitseminen perustuu kuuloon ja näkökenttään: juoksu kuuluu kauas, laiduntava eläin näkee huonommin, ja yöllä näkyvyys heikkenee. Säikähtänyt eläin pakenee, ja peuralauma pakenee yhdessä.
- Hiipimällä pääsee lähelle: kävellen eläin huomaa pelaajan 19–25 m:n päästä, hiipien edestä 6–8 m:n ja takaa 3–4 m:n päästä.
- Kehittäjävalikkoon (F2) painikkeet "Kutsu hirvi", "Kutsu peuroja" ja "Poista eläimet".

## [0.30.27] — 2026-12-13
### Lisätty
- Hiipiessä paikallaan ukko laskeutuu toisen polven varaan: takapolvi maassa varpaat koukussa, etujalka edessä jalkaterä maassa, kyynärvarsi etupolven päällä ja katse eteen. Liikkeelle lähtiessä hän nousee nopeasti takaisin vaanimaan.
- Valikkoon viides kuva: Väinämöisen lähtö.
### Muutettu
- Valikon kuvat näytetään satunnaisessa järjestyksessä, joten ensimmäistä kuvaa ei voi tietää etukäteen. Jokainen kuva näytetään kerran ennen kuin mikään toistuu.
### Korjattu
- Ragdoll sätki: rintakehän pisteet olivat lähes samassa tasossa, joten kaula kääntyili hartialinjan ympäri, ja vartalon asento hyppi 2–3 ruudun välein jopa 120°. Lantio ja rintakehä pidetään nyt jäykkinä muodon sovituksella, ja raajojen kierto seuraa edellistä ruutua.
- Irronnut pää venyi joskus valtavaksi, koska pään kopion piilotettujen luiden paikka laskettiin väärässä koordinaatistossa.
- Juoksussa ja hypyissä jalkaterät vääntyivät: nilkka taipui heilahduksessa noin 50° yli luonnollisen liikealueen. Jalkaterän kulma lasketaan nyt nilkasta sääreen nähden (myös uinnissa ja putoamisessa).

## [0.30.26] — 2026-12-13
### Lisätty
- Tappava pudotus (noin 27 m): raajat vääntyvät myttyyn, veri räjähtää ja roiskuu maahan, ruumiin alle leviää lammikko, suolenpätkiä ja lihanpaloja lentää ympäriinsä, ja ukko punertuu. Noin joka kolmannella kerralla pää irtoaa ja lentää omille teilleen, ja kaulasta suihkuaa verta.
- Valikkoon neljäs kuva: Ukko ylijumala.
### Muutettu
- Hiiviskely tehtiin uudelleen vaanivaksi kyykkykävelyksi. Vartalo kallistuu lantiosta eteen ja pää on pystyssä. Tukijalka pysyy maassa käänteiskinematiikalla. Jalka nousee nopeasti ja laskeutuu hitaasti päkiä edellä, ja kädet ovat koukussa vyötärön edessä.
- Ragdollilla on kapselitörmäykset (raajat eivät mene toistensa läpi) ja oikeat nivelrajat: polvi- ja kyynärpääsaranat, lonkan ja olkapään kartiot sekä selän ja kaulan kierto. Nivelkitka pitää nuken rauhallisena.
- Ragdoll alkaa jo noin 20 m pudotuksesta.
- Valikon metsänhaltijakuva vaihdettu kanteleensoittajaan.
### Korjattu
- Juoksuhypyn alastulossa jalat ja kädet nykäisivät: asento vaihtui kesken häivytyksen, juoksun vaihe hyppäsi, ja loikan lopussa kädet olivat väärin päin.

## [0.30.25] — 2026-12-13
### Lisätty
- Ragdoll-fysiikka: kuollessa hahmo lyyhistyy veltoksi nukeksi. Todella pitkässä pudotuksessa hahmo huitoo ensin hetken, muuttuu sitten nukeksi, tömähtää maahan ja nousee nuken asennosta kyykyn kautta ylös.
### Muutettu
- Hiipiminen on kumarainen: vartalo on eteen kallistuneena, kädet koukussa rinnan edessä, polvet syvällä koukussa ja askel matala.
### Korjattu
- Juoksuloikan ponnistuksessa raajat heiluivat rajusti, kun askel ei osunut kohdalleen. Syy oli, että jaettu asentovakio käännettiin joka ruudulla edestakaisin.

## [0.30.24] — 2026-12-13
### Lisätty
- Hiipiminen: Ctrl (tai C) kytkee kyykkykävelyn päälle ja pois; mobiilissa HIIVI-painike.
- Uinti kroolauksena: kädet kiertävät vuorotellen pään yli, vartalo kiertyy vedon puolelle, jalat potkivat ja pää on koholla.
- Putoamisanimaatiot: noin 3 m pudotuksesta kädet huitovat ja jalat polkevat; yli 13 m pudotuksesta raajat sekoilevat, vartalo alkaa pyöriä, ja ukko tömähtää selälleen ja nousee kyykyn kautta ylös.
### Muutettu
- Juoksuloikka odottaa enintään 0,2 s, että tukijalka on askeleen lopussa, joten jalat eivät heilahda hetkessä väärästä vaiheesta.
- Paikaltaan hypyssä kädet kapeammalla ja matalammalla.
- Valikon painallusääni vaihdettu käyttäjän valitsemaan "Soft plastic click 4" -ääneen.

## [0.30.23] — 2026-12-13
### Muutettu
- Juoksuloikka on oikea harppaus. Ponnistuksessa takajalka ojentuu suoraksi ja etupolvi nousee korkealle, ja kädet lyövät vastakkain. Lennossa jalat ovat isossa haara-asennossa ja takajalan kantapää nousee kohti pakaraa. Lopuksi etujalka kurottaa maahan ja takapolvi heilahtaa eteen.
- Harppaus kantaa 12 % pidemmälle, ja juoksu jatkuu alastulosta suoraan oikeasta askeleesta ilman kyykkyä.

## [0.30.22] — 2026-12-13
### Muutettu
- Paikaltaan hyppy rauhallisemmaksi: pidempi kyykky (0,22 s) ja ponnistus (0,2 s), pienempi lähtönopeus ja leijuvampi kaari (sama noin 1 m korkeus).
- Juoksuloikassa jalat ja kädet liikkuvat koko lennon: jalat saksaavat ja kädet heilahtavat vastakkain alastuloa kohti.

## [0.30.21] — 2026-12-13
### Korjattu
- Isot kuusentaimet ovat taas kiinteitä eivätkä taivu; läpi kuljettavia ja alta taittuvia ovat vain suon pienet kitumännyt (alle ~2,5 m).

## [0.30.20] — 2026-12-13
### Muutettu
- Veden heijastus on nyt peiliheijastus: maailma piirretään peilikameralla veden alta, joten heijastus on oikea kaikista kuvakulmista (ei venyviä haamuja ruudun reunoilla). Piirretään vain, kun vettä näkyy.
- Hyppy kiihtyy ponnistuksessa: kyykyn jälkeen lantio nousee kiihtyen ennen irtoamista, ja nousu kaartuu loivemmin.
- Juostessa hypätään loikkana keskeltä askelta: etupolvi nousee, takajalka ojentuu, kädet vastakkain.
- Ruoho painuu jalan alla pehmeästi; pensaat, varvut ja kasvit eivät enää ponnahda pystyyn heti ohi kuljettua.
- Taimet ja pienet kitumännyt taittuvat pelaajan alla.
- Vaahto hajoaa nopeammin eikä jää kellumaan; pelaajan kuohu (kahlaus, uinti, hyppy veteen) on voimakkaampaa ja kirkkaampaa.

## [0.30.19] — 2026-12-13
### Lisätty
- Saavutukset: valikon Kuvastudio vaihtui Saavutukset-sivuun (lista, nollaus). Ensimmäinen saavutus "Tervetuloa Sarajaan" avautuu maailmaan syntyessä: ilmoitus liukuu ruudun yläreunaan ja soi oma ääni.
- Valikkoon kolmas kuva: Metsänhaltijan kuusikko.
- Kivien päälle voi hypätä ja niiden yli voi loikata; matalien kivien päälle voi astua.
### Muutettu
- Hyppy: lyhyt kyykky ennen ponnistusta, jalat ojentuvat voimalla ja kädet nousevat; hyppy noin 1 m (oli 0,8 m).
- Tallattu ruoho pysyy hetken painuneena ja nousee pehmeästi noin 7 sekunnissa (ei enää singahda takaisin).
- Aivan pienten taimien ja kitumäntyjen läpi pääsee kävelemään.
- Valikon kuvatekstin taakse hento varjo (luettava kirkkaankin kuvan päällä).
### Poistettu
- Kompassi ruudun yläreunasta.
### Korjattu
- Veden heijastus: vastarannan puut eivät enää veny haamuiksi järven yli, kun heijastussäde kulkee puiden takaa.

## [0.30.18] — 2026-12-13
### Muutettu
- Kuvan nimi ja nippelitieto (pelivinkkien sijaan) pienenä oikeassa yläkulmassa.
- Valinnan hehku matalaksi nuotionhehkuksi, ja tekstistä nousee pieniä kipinöitä.

## [0.30.17] — 2026-12-13
### Muutettu
- Valikko: alaotsikko ja koristeviiva keskitetty logoon ja nostettu lähemmäs sitä, linnut viivan tasolle, valinnassa lyhyet viivat lintujen sijaan, hehku häivyttyy pehmeästi.

## [0.30.16] — 2026-12-13
### Muutettu
- Valikon riimut korvattu muinaisen kalliomaalauksen tyylisellä maailmanluojalinnulla.
- Hover-ääni vienommaksi, eikä se toistu liian tiheään hiirtä heilutellessa.
### Lisätty
- Ääni asetusten muuttamiseen.

## [0.30.15] — 2026-12-13
### Muutettu
- Valikon painallusääni vaihdettu käyttäjän valitsemaan UI-klikkaukseen; klikkausäänet noin puolta hiljaisempia.

## [0.30.14] — 2026-12-13
### Lisätty
- Valikkoon placeholder-musiikki (alkaa ensimmäisestä painalluksesta, häipyy pelin alkaessa).
### Korjattu
- Valikon äänet kuulostivat vääriltä ja kohinaisilta: liiallinen vahvistus poistettu, kohinanpoisto ja luonnollinen häntä. Tasot mitoitettu musiikkiin nähden.

## [0.30.13] — 2026-12-13
### Muutettu
- Valikon äänet toisin päin: napsahdus kuuluu selatessa (hiiri painikkeen päälle, nuolet), toinen ääni painettaessa.

## [0.30.12] — 2026-12-13
### Lisätty
- Valikon äänet: painallus napsahtaa, hiiren vienti painikkeen päälle (ja nuolinäppäin) soittaa selausäänen. Äänet leikattu kohinasta.

## [0.30.11] — 2026-12-13
### Poistettu
- Valikon usvaefekti.

## [0.30.10] — 2026-12-13
### Muutettu
- Valikon tekstit upotetulla fontilla (Cinzel, vinkit EB Garamond), logo ainoana pikselitaiteena ja isompana.
- Riimut ja koristeviiva vektoreina, pikselisumun tilalla pehmeä usva.

## [0.30.9] — 2026-12-13
### Lisätty
- Valikkoon Kuvastudio ja Tekijät (toiminto tulossa).
- Valikon uusi ilme: kiveen hakattu sammaloitunut logo, riimukoristeet, valinnassa soihtuhehku ja riimut, matala pikselisumu, kuvan nimi ja mytologiavinkki.
### Muutettu
- Taustakuvien zoomi GTA:n tapaan selvä: aina hidas työntö sisään (1,04 → 1,17) ja liuku.

## [0.30.8] — 2026-12-13
### Muutettu
- Valikon taustakuvat palautettu alkuperäisiksi (terävöinti poistettu).

## [0.30.7] — 2026-12-13
### Korjattu
- Valikon taustakuvat sumeita: pikseliruudukko palautettu ja kuvat terävöity, joten selain vain pienentää niitä.
### Muutettu
- Kuvat vaihtuvat GTA:n tapaan noin 11 sekunnin välein, ja zoomi on tasainen ja kevyt.

## [0.30.6] — 2026-12-13
### Lisätty
- Uusi päävalikko: elävät taustakuvat (hidas zoomi, häivytys), Valheim-henkinen tarkka pikselitaide vasemmassa reunassa (Pelaa, Asetukset, Lopeta).
### Korjattu
- Veden välke (v0.30.5:ssä paheni): heijastukset pehmeämpiä ja vakaampia, lyhyet aallot hillitympiä.

## [0.30.5] — 2026-12-13
### Korjattu
- Veden tärinä: liian lyhyet aallot suodatetaan pikselikoon mukaan, ja heijastuksen osumakohta tarkennetaan.
- Ruoho kaatuu tallatessa korsi kerrallaan kulkusuuntaan; tupsu ei enää käänny levynä. Saniaiset eivät taitu.
### Muutettu
- Uusi katajamalli ja -tekstuuri: monirunkoinen, näkyvä tyvi, läpikuultavat piikikkäät oksasuihkut.

## [0.30.4] — 2026-12-13
### Korjattu
- Kataja ja pensaat hajosivat litteiksi levyiksi, kun pelaaja oli lähellä (runko ei kallistunut lehvästön mukana); marjat leijuivat.
### Lisätty
- Hillitty helle avosuolla kirkkaana päivänä: lämmin valo ja auer, aivan pieni väreily taivaanrannassa.

## [0.30.3] — 2026-12-13
### Korjattu
- Tuuliaallot liian nopeita: järven aallokko lyhyempää ja rauhallisempaa.
- Tallatut kasvit venyivät: nyt kasvi kaatuu tyvestään kokonaisena poispäin jalasta.

## [0.30.2] — 2026-12-13
### Korjattu
- Suon jänteet olivat kaukana origosta 1–2 m välein teräviä raitoja: nyt kaartuvia, katkeilevia ja loivia, noin 11 m välein.
### Muutettu
- Uusi kitumäntymalli: lyhyet kiemuraiset oksat neulasten peitossa koko matkalta, epäsäännöllinen latva.

## [0.30.1] — 2026-12-13
### Muutettu
- Veden pinta taas sileä ja realistinen (Valheimin tapaan); pikselöidyt aallot poistettu.
- Vaahdon ja levän pikselit hienommiksi (3,6 cm), kaukana pehmeä keskiarvo.
- Tuulella ja myrskyllä vaahtopäät pikselilauttoina, aallokko voimistuu tuulen mukana, valo siroaa aaltojen läpi.
- Auringon kimallus terävä ja pieni.

## [0.30.0] — 2026-12-13
### Lisätty
- Kasvit lyttääntyvät pelaajan jaloissa ja nousevat hiljalleen; pensaat, varvut, ruovikot ja käämit väistävät ja hytkähtävät läpi kävellessä.
- Uusi osmankäämimalli: nauhamaiset kaartuvat lehdet, kapeat tähkät ja hedepiikit.
- Suoveden pinnalle pikselilevää ja limaskaa.
### Muutettu
- Vesi Valheimin tapaan pikselöidyllä pinnalla (aallot, heijastus ja kimallus 10 cm pikseleinä lähellä).
- Järvivesi: matalassa vihertävä ja samea (näkyvyys pari metriä), syvällä tumma ja taivaan värinen.
- Suon vesi on ruskeanvihreää humusvettä pikseli kerrallaan (suokartta), ei enää kirkkaan sinistä.
- Suolla enemmän vettä (44 % pinta-alasta, ennen 26 %): leveämmät rimmet märällä suolla, pienemmät puusaarekkeet.
- Suon männyt ovat pieniä kitumäntyjä (1,5–5 m); täysikokoiset männyt ja jättipuut vain suon reunoilla.
- Suon osmankäämit kasvustoina.

## [0.29.0] — 2026-12-13
### Muutettu
- Järvet ja lammet syntyvät luonnostaan alaville paikoille (alangot ja jäätikön painanteet): ei pudotuksia eikä eri korkeuksilla olevia vierekkäisiä vesiä; vettä enemmän.
- Mobiilissa jälkikäsittely kevyin asetuksin oletuksena: sama vesi aaltoineen kuin tietokoneella.
- Tuulen aallot (tuulen suunta ja voimakkuus, syvän veden dispersio); aaltosimulaatio käynnistyy jo veden lähellä.
- Vesikasvit tiheinä vyöhykkeinä (ruovikot, osmankäämiköt, lummelautat).
### Korjattu
- Suon terävät reunat (pehmeä rantaviiva, pyöreämmät jänteet) ja rantavaahdon valkoiset monikulmioviivat.
- Jyrkät jokivarret ja isot valkoiset vaahtoneliöt.

## [0.28.0] — 2026-12-13
### Lisätty
- Joet ja purot jokilaaksoineen, pikkulammet metsiin ja niityille, lisää järviä.
- Järviruoko-ruovikot, osmankäämit ja lumpeet kaikkien vesistöjen rannoille.
- Pikselitaidevaahto: kahlatessa, hypätessä ja roiskeista; rantaviivalla ja tuulella aallonharjoilla.
### Korjattu
- Pikkulampien reunan maastoporras.

## [0.27.0] — 2026-12-13
### Lisätty
- Vesipisarat: pisaraviuhkat askelista, roiske juostessa, alastulon kruunu ja keskisuihku, vartalosta valuva vesi; veteen putoavat pisarat tekevät väreitä.
### Muutettu
- Biomit pienemmiksi ja kooltaan vaihtelevammiksi (tyypillisesti 300–500 m, kävellen noin 2 min halki).
- Aallot säilyttävät veden määrän (keulaaalto edessä, vana takana).

## [0.26.1] — 2026-12-13
### Muutettu
- Vesiaallot hillitymmiksi (pienemmät sysäykset, miedompi valon ja heijastuksen taipuminen).

## [0.26.0] — 2026-12-13
### Lisätty
- Siemenellä generoitavat maailmat (siemenkenttä valikossa) ja 12 km halkaisijan maailma.
- Laajat biomialueet ja niiden sisällä pieniä suo- ja lampitaskuja; uusi Järvi-biomi.
- Suolammet: avovetiset lammet suon keskellä, sararannat ja lumpeet.
### Muutettu
- Vesi: aaltorenkaat korvattu oikealla aaltosimulaatiolla (vanava, heijastuminen rannoista, syvyyden mukainen nopeus).
- Maasto 0,5 m verkolla pelaajan lähellä.
### Poistettu
- Tulikärpäset.

## [0.25.0] — 2026-12-12
### Lisätty
- Vesiefektit: loiskahdukset askelista, roiskahdukset hypyistä ja alastuloista, laajenevat aaltorenkaat.
### Muutettu
- Maasto pehmeämmäksi: tiheämpi maastoverkko (1 m) ja pehmeämmät suon värisiirtymät.

## [0.24.3] — 2026-12-12
### Muutettu
- Tupasvilla kasvaa vyöhykkeittäin eikä tasaisesti joka puolella.

## [0.24.2] — 2026-12-12
### Lisätty
- Osmankäämit suolammikoiden reunoille.
### Korjattu
- Suolle taas puita: satunnaisia kitumäntyryhmiä avosuolla.

## [0.24.1] — 2026-12-12
### Korjattu
- Suon kulmikkaat porrasreunat (loivemmat muodot, ei kallioväriä eikä vaahtoa lammen rannoilla).
- Ukon jatkuva ylös–alas-pomppiminen (korkeus luetaan samasta ruudukosta kuin näkyvä maa).

## [0.24.0] — 2026-12-12
### Lisätty
- Suolle jänne–rimpi-rakenne, tiheä sara myös vedessä, tupasvilla, suon usva ja tumma humusvesi.
- Kahlaus: rimpi hidastaa ja upottaa; suonsilmät upottavat syvälle ja kuluttavat kestävyyttä.
- Oma kuusentaimimalli.
### Korjattu
- Suolla ei puita eikä pökkelöitä vedessä.
- Kivet eivät synny puunrunkojen sisään.
- Taimien puuttuva runko ja mustat levyt.
### Muutettu
- Aarnimetsässä sakeampi usva.

## [0.23.0] — 2026-12-12
### Lisätty
- Suo uudistettu: lammet, mättäät, märkä ja kuivempi muunnelma, puusaarekkeet, kitumännyt reunoilla,
  saratuppaat, punaruskea varvikko, pökkelöt, rahkasammalen värit ja kirjava sara.
### Korjattu
- Sienen jalka näkyy (sieniä ei enää upoteta maahan).
### Muutettu
- Saniaisia noin puolet vähemmän.
- Rantavaahto hennompi.

## [0.22.0] — 2026-12-12
### Lisätty
- Kataja ja lehtipensas metsien aluskasvillisuudeksi.
### Muutettu
- Naavaa vähemmän ja ohuina rihmanippuina (ei leveitä levyjä).
- Metsän pohja: vähemmän ruohoa, enemmän mustikkaa, sammalmättäitä ja pensaita; kirkkaammat, isommat saniaiset.
- Tarkempi kivitekstuuri (128 px).
- Hartiat hieman kapeammat.

## [0.21.0] — 2026-12-12
### Korjattu
- Kasvien ajoittainen vimmainen tärinä (heilunnan vaihe hyppäsi puuskissa).
- Maapuut eivät enää synny päällekkäin, puiden tai kivien läpi eivätkä jyrkänteille; ne myötäilevät maastoa.
- Kainalo ei litisty kädet alhaalla.
### Muutettu
- Saniaiset: uusi kaartuva malli ja yksityiskohtainen lehtitekstuuri.
- Kivet ja lahopuut: uudet pikselitekstuurit ja pintojen päälle kasvava sammal.
- Hartiat kapeammat.
### Poistettu
- Juurimättäälliset kaatuneet puut.

## [0.20.1] — 2026-12-12
### Korjattu
- Kainalon ja hartian liitos ei enää ohut; olkapään yläpinta sulava.
- Parta ei valu kaulalle leuan alle.
- Tärinä hypyssä (kävelyn rytmi jatkui ilmassa).
### Muutettu
- Hartiat hieman kapeammat.

## [0.20.0] — 2026-12-12
### Muutettu
- Rotevat hartiat: hartialihakset, epäkäslihas, syvempi yläselkä ja paksumpi yläkäsivarsi.
- Pienemmät korvat, tukka korvien takana, parran alaosa pyöreämpi.
### Korjattu
- Iho näkyi parran reunoilla; tummat viivat niskassa; selän vyölinja suoraksi.

## [0.19.0] — 2026-12-12
### Korjattu
- Korvat: uudet korvalehdet omalla piirretyllä pikselitekstuurilla.
- Ranteen erisävyinen rengas (kellon kohta).
### Muutettu
- Hypyssä toinen polvi nousee enemmän (vuorotellen).
- Nännit ja rintalihasten raja ylemmäs.
- Kävely rauhallisemmaksi: 3,2 m/s, noin 2,3 askelta/s, pidempi askel.

## [0.18.0] — 2026-12-12
### Korjattu
- Korvat omina korvalehtinään (pää ei enää koholla), rannekellon patti ja tumma hihna pois.
- Hyppy tasajaloin.
### Muutettu
- Kulmakarvat piirrettyinä muotoina, luonnollinen hiusraja, hennot leveät lihasvarjot ilman viivoja.
- Leveämpi seisoma-asento; suora vyölinja edessä; siistimmät kengät, polvipaikat ja rintakarvat.
- Uusi `docs/HAHMO_ARVIO.md`: havainnot, syyt ja korjaukset listana.

## [0.17.1] — 2026-12-12
### Korjattu
- Korvat eivät enää ole upoksissa: korvalehti kääntyy irti päästä, ohuempi pulisonki, korvan varjostus.

## [0.17.0] — 2026-12-12
### Lisätty
- Hyppyanimaatio: ponnistus polvi ylhäällä, ilma-asento pystynopeuden mukaan, joustava alastulo.
### Muutettu
- Hyppy matalammaksi: noin 0,85 m (oli 1,45 m).
- Silmät: selkeä pikselitaiteen silmä (iiris, pupilli, valopiste), silmäkuopat eivät enää syviä.

## [0.16.0] — 2026-12-12
### Korjattu
- Käsivarsien kyhmyt (todellinen syy: väärin arvioitu keskipiste harvassa verkossa).
### Muutettu
- Hennommat, pehmeäreunaiset lihasvarjot; selkään selkäranka ja lapaluut.
- Housuihin takasauma, istuinpaikka, kulumat, rypyt ja epätasainen villa; kankaan laskokset geometriassa.

## [0.15.0] — 2026-12-12
### Korjattu
- Käsivarsien kyhmyt: tasaisesti kapenevat, sileät käsivarret.
- Korvat näkyvät taas; suupielien vaaleat juovat pois.
### Muutettu
- Rotevampi ja lihaksikkaampi vartalo (leveämpi rintakehä, rintalihakset, hartiat, paksummat käsivarret, hennot lihasvarjot).
- Tarkemmat kasvot (enemmän kolmioita päässä), hillitympi parta, pienempi etukyyry.

## [0.14.0] — 2026-12-12
### Korjattu
- Olkavarret: ei enää ohutta kohtaa ja äkillistä paksunemista (tasaisesti kapeneva profiili).
### Muutettu
- Tekstuuri 512 px: tukka, parta, viikset ja kulmat yksityiskohtaisina pikselitaiteen hiuskiehkuroina; tarkemmat silmät ja kasvot.
- Juoksussa kädet lähellä kylkiä, nopeampi ja terävämpi heilahdus, tiheämpi askellus.

## [0.13.0] — 2026-12-12
### Lisätty
- Kolmiulotteinen parta (kaksi riippuvaa tupsua).
- Ihoon nännit, napa, hento karvoitus ja sävyvaihtelu.
### Korjattu
- Nykiminen kävellessä (kävelyklipin sauma) ja pysähtyessä (asento liukuu nyt pehmeästi lepoon).
- Oikean ranteen patti (alkuperäisen mallin rannekello).
### Muutettu
- Juoksu on oma animaationsa: lentovaihe, polvet ylhäällä, kädet pumppaavat sivuilla. Juoksuvauhti 8,2 → 6,2 m/s.
- Ympärille katselu alkaa 10 s paikallaan olon jälkeen (oli 20 s).

## [0.12.0] — 2026-12-12
### Lisätty
- Oma juoksuanimaatio: etukeno, korkeat polvet, koukistetut kyynärpäät, kädet heiluvat sivuilla.
- Housuihin pikselitaiteen yksityiskohdat: saumat ja pistot, polvipaikat, vyö ja pronssisolki, säärisiteet.
### Muutettu
- Pikselitekstuuri tehty uudelleen (256 px): selkeät kasvot, silmät, kulmat ja parta; puhtaat sävyportaat valokuvakohinan sijaan.
- Mallista poistettu valokuvatun paidan rypyt ja reunat; sileä varjostus, symmetrinen karsinta.
- Kävely raskaammaksi: hitaampi tahti, syvempi lantion keinunta, ylävartalon keinunta. Perusvauhti 4,2 → 3,6 m/s.

## [0.11.0] — 2026-12-12
### Lisätty
- Mobiiliohjaus: automaattinen laitetunnistus, virtuaalitatti, kameran kääntö raahaamalla, nipistyszoomaus
  ja painikkeet (lyö, hyppy, toiminto, nuotio, syö, laulu, juoksu, tauko). Mobiilissa oletuksena kevyt grafiikka.

## [0.10.2] — 2026-12-12
### Lisätty
- Lepoanimaatio: hengitys, käsien hento liike ja painonsiirto; pitkään paikallaan ollessa ukko katselee ympärilleen.
### Muutettu
- Kasvot Valheim-tyyliin: tuuhea parta, paksut kulmat, syvemmät silmäkuopat, leveämpi leuka.
- Kävely rauhallisemmaksi ja askel pidemmäksi; perusliikkumisnopeus 4,6 → 4,2 m/s.
- Kädet roikkuvat paikallaan luonnollisesti, jalat suorina lepoasennossa; paksummat reidet ja pohkeet.

## [0.10.1] — 2026-12-12
### Korjattu
- Kävelyanimaation T-asennon välähdys ja hahmon siirtymä irti paikaltaan (juuriluun kulku).
- Paikallaan seistessä kädet kiersivät pään yli (asentokorjaukset kertautuivat).
### Muutettu
- Raatajan olemus: leveämmät hartiat ja paksummat käsivarret, kevyt etukyyry, hieman pidempi.
- Perusvaatetus: paljas yläruumis ja alkukantaiset nahkahousut.

## [0.10.0] — 2026-12-12
### Muutettu
- Pelaajahahmo fotoskannatusta mallista: karsittu noin 1 800 kolmioon, Valheim-tyylinen pikseliskin, tasainen low-poly-varjostus, luurankoanimaatio (kävely) + kirveen isku.

## [0.9.0] — 2026-12-12
### Lisätty
- Uusi pelaajahahmo Blenderissä: raavas viikinkityyppinen mies, nivelet (polvet, kyynärpäät), pikselitekstuurit.

## [0.8.2] — 2026-12-12
### Korjattu
- Sumea kuva skaalatuilla näytöillä: renderöinti näytön todellisella pikselitiheydellä (max 2×), ei pixelated-venytystä.
### Poistettu
- Terävöitysefekti (peitti vian, ei korjannut).

## [0.8.1] — 2026-12-12
### Korjattu
- Kuvan puuroutuminen: kevyempi SSAO, terävöitys viimeisenä vaiheena, anisotrooppinen suodatus 16.
### Muutettu
- Auringonsäteet noin kolmanneksen miedommat.

## [0.8.0] — 2026-12-12
### Lisätty
- Kehittäjätyökalut (F2 / §): aika, kuolemattomuus, lento, nopeus, sää, tuuli, sumu, teleporttaus, seidat, hiidet, FPS ja kolmiot.
- Säätilat: selkeä, pilvinen, usva, tuulinen, sade, myrsky + automaattinen vaihtelu; sade ja sateen ääni.
- Aarnimetsään naava, kelot, konkelot, kannot, juurakot, muurahaiskeot, kärpässienet, sammalmättäät ja kuusentaimet.
### Muutettu
- Mustikka- ja lakkavarvut mallinnettu uudelleen Blenderissä uusin pikselitekstuurein.

## [0.7.2] — 2026-12-12
### Korjattu
- Kasvit eivät enää heilu jatkuvasti kuin myrskyssä; voimakas liike vain puuskissa.
- Yöllä hehkuvat valkoiset hiukkaset (väri ympäristön valon mukaan); tähdet teräviksi pisteiksi.

## [0.7.1] — 2026-12-12
### Muutettu
- Tuulihiukkaset vain metsissä; pientä pölyä useammin, kunnon roskia harvoin (noin kymmenesosa entisestä).

## [0.7.0] — 2026-12-12
### Lisätty
- Tuuli: puuskat (yöllä useammin ja voimakkaammin), joissa puut taipuvat tuulen suuntaan, ruoho kaatuu ja roskat lentävät.
- Metsän humina taustalle (voimistuu metsässä ja puuskissa, hillitty voimakkuus).
### Korjattu
- Yön raidat runkojen reunoilla (bilateraalinen ylösskaalaus), pikselimössö lähellä kameraa, liian voimakkaat kuunsäteet.

## [0.6.1] — 2026-12-12
### Korjattu
- Hehkuvat halot runkojen ympärillä (bilateraalinen sumennus); bloomia ja usvaa vähemmän.
### Muutettu
- Koivun lehvästö pienistä ristikkäisistä lehtiryppäistä isojen litteiden levyjen sijaan.

## [0.6.0] — 2026-12-12
### Muutettu
- Männyt ja hongat paljon tuuheammiksi; uusi Blender-koivu riippuvine lehtiverhoineen; uusi hilseinen kuusen kaarna.
- Aarnimetsä tiheämmäksi ja hämärämmäksi, mutta vähemmän sumua; lämmin/sinivihreä suuntautuva usva; DOF oletuksena pois.

## [0.5.1] — 2026-12-12
### Korjattu
- Musta ruutu oikeilla näytönohjaimilla: jälkikäsittelyn shaderit DirectX/ANGLE-yhteensopiviksi (textureLod),
  NaN-lähteet korjattu ja tulokset rajattu.
### Lisätty
- Virheilmoitukset ruudulle, automaattinen siirtyminen kevyeen tilaan virheessä, laatuvalinta päävalikossa.

## [0.5.0] — 2026-12-12
### Muutettu
- Kuuset, aarnikuuset, männyt ja hongat mallinnettu uudelleen Blenderissä (oikeat oksamuodot, tupsut) + LOD-mallit.
- Uudet pikselitaidetekstuurit: kuusenoksa, männyn neulastupsu, kuusen ja männyn kaarna.
- Väljempi metsä: jättipuut omassa ruudukossaan, puille minimietäisyys.
### Korjattu
- Pelauslinkki osoittaa committiin (githackin välimuisti näytti vanhaa versiota); versionumero valikossa.

## [0.4.1] — 2026-12-12
### Muutettu
- Efektit hillitymmiksi: filmirae ja kromaattinen aberraatio oletuksena pois, kevyempi DOF, bloom, SSAO, sumu ja värimäärittely.

## [0.4.0] — 2026-12-12
### Lisätty
- Nykyaikainen renderöinti: volumetrinen valo varjokartasta (aidot valonsäteet), SSAO, SSR-vesiheijastukset,
  analyyttinen vesi (taittuminen, absorptio, Fresnel, kimallus, vaahto), DOF, SMAA, filmirae, 4096² varjokartta.
- Grafiikka-asetukset (O): efektit voi kytkeä päälle ja pois.
- Blenderillä tehdyt kuuset, aarnikuuset, männyt ja hongat (`tools/blender/make_trees.py`, `assets/models/`).
### Muutettu
- Aarnimetsässä vähemmän matalia kuusia; jättikuusten oksisto alkaa 7 m:stä.
### Poistettu
- Geometriset valopylväät (korvattu volumetrisellä valolla).

## [0.3.1] — 2026-12-12
### Lisätty
- Valopylväät (god rays) latvuston läpi aarnimetsässä; seuraavat auringon suuntaa.
### Muutettu
- Aarnimetsään astuessa näkymä hämärtyy pehmeästi (valotus, taivasvalo, auringonvalo); usva on kevyempää.

## [0.3.0] — 2026-12-12
### Lisätty
- Aarnimetsä-biomi: noin 27 m hongat ja noin 26 m aarnikuuset, lahopuut, saniaiset, mustikkavarvikko ja sammaleiset kivet.
- Metsän tiheyteen reagoiva usva, hämärä ja värimäärittely; voimakkaammat valonsäteet latvuston läpi.
- Hiidet liikkuvat aarnimetsässä myös päivällä.
### Muutettu
- Tuuli: koko puu (runko ja latvus) huojuu korkeuden mukaan, puuskittain.
- Kamera: lähellä oleva kasvillisuus häivytetään ditheröimällä, eikä kamera enää hyppää pelaajan selkään.

## [0.2.0] — 2026-12-12
### Muutettu
- Grafiikka Valheim-tyyliseksi: täysi resoluutio, pikselimäiset tekstuurit, jälkikäsittely
  (sumu, usva, valonsäteet, bloom, värimäärittely, ACES), pehmeät varjot.
- Maasto pehmeästi varjostettu ja teksturoitu (ruoho/kivi/maa).
- Puut korkeammiksi ja teksturoiduiksi, tuulessa heiluva lehvästö.
- Pelaajan ja hiiden mallit uusittu.
### Lisätty
- Tiheä tuulessa heiluva ruohikko, pilvet, siitepöly ja tulikärpäset.
- Näppäin G: kevyt grafiikkatila.

## [0.1.1] — 2026-12-12
### Lisätty
- Pelauslinkki (raw.githack) README:hen; peli `main`-haarassa.
### Korjattu
- Upotettu käyttö: oma vahvistuspainike `confirm()`-ikkunan tilalle, `localStorage`-virheiden käsittely.

## [0.1.0] — 2026-12-12
### Lisätty
- Sarajan ensimmäinen pelattava versio (three.js, offline-yksitiedostoversio `dist/saraja.html`).
- Proseduraalinen saari: niitty, havumetsä, suo, ranta, tunturi, järvet ja meri.
- Kolmannen persoonan pelaajahahmo animaatioineen sekä liikefysiikka (hyppy, juoksu, uinti, rinteet).
- Viisi seitakiveä jumalineen ja siunauksineen: Ukko, Tapio, Ahti, Mielikki ja Väinämöinen.
- Hiidet (yövihollinen), nuotiot, puunkaato, kivenlouhinta, marjat.
- Vuorokausirytmi, tähdet, kuu, revontulet ja dynaamiset varjot.
- HUD, kompassi, riimuikkuna, valikot ja automaattitallennus.
- Projektin dokumentaatio (`docs/`).
