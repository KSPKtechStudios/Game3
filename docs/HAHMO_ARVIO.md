# Pelaajahahmon arvio ja korjauslista

Käyttäjän ehdotus (v0.17.1): Claude tekee itse havainnot ja listan, ja muutokset tehdään listan pohjalta.
Havainnot on kerätty pelin kuvakaappauksista sekä mallin lähikuvista edestä, sivulta, takaa ja viistosti.
K = käyttäjän havainto, C = Clauden oma havainto.

## Kierros 1 (v0.18.0)

| # | Lähde | Havainto | Syy | Korjaus | Tila |
|---|-------|----------|-----|---------|------|
| 1 | K | Pää on korvien kohdalta koholla, mikä näyttää kamalalta | v0.17.1 siirsi koko pään sivun ulos, ei vain korvaa: skannatut korvat ovat litteinä pään myötäisesti | Siirto pois. Korvalehti tehdään omaksi geometriakseen: korvan pinnat kopioidaan ja käännetään etureunan saranasta 18° irti päästä (kaksipuolinen; 26° törrötti liikaa) | ✔ |
| 2 | K | Kulmakarvat ovat erikoisen muotoiset | Suorakulmainen alue ja hiuskiehkurakuvio: palikkamainen palkki ja sahalaitainen yläreuna | Piirretty muoto: kaari, paksu sisäpää ja ohueksi suippeneva ulkopää, kolme sävyä ja vinot karvapikselit | ✔ |
| 3 | K | Sixpack ja selkä näyttävät kynällä piirretyiltä | Kapeat gaussiset uurteet (5–9 mm) näkyvät viivoina | Vain leveät ja matalakontrastiset muodot (2–4 cm), ei viivoja. Vatsalihakset ovat hento sävyalue, selässä on lapaluiden valot ja rangan leveä painauma | ✔ |
| 4 | K | Jalat liian lähellä toisiaan seistessä | Riggauksen perusasennossa jalat ovat lantion levyisesti, ja paksunnetut reidet koskettavat | Lepoasennossa reisiä käännetään ulos 0,075 rad ja jalkaterät oikaistaan (kävely ennallaan) | ✔ |
| 5 | C | Hiusraja on suora vaakaviiva ja ohimoissa terävät kulmat (kypärämäinen) | Hiusraja oli vakiokorkeudella | Luonnollinen hiusraja: kaari, ohimoilla hieman korkeammalla, pikselin epätasaisuus ja harvoja karvoja rajan alla | ✔ |
| 6 | C | Housujen yläreuna selässä on repaleinen | Farkkujen ja paidan maskien raja oli epätasainen | Vyötärö määritellään korkeuden mukaan: kaikki vyön yläreunan alapuolella on housua. Edessä vyölinja on nyt suora; selässä se aaltoilee yhä, koska paidan silotus siirsi pintaa pystysuunnassa | osittain |
| 7 | C | Rintakarvat näyttävät ihottumalta ja kyynärvarren karvat pisamilta | Irralliset tummat pisteet | Rinnassa hento sävytys ja harvat lyhyet karvat, kyynärvarsissa vielä harvemmin | ✔ |
| 8 | C | Kengissä on vaaleat raidat kuin lenkkareissa | Nauhat oli maalattu vaaleiksi poikkiraidoiksi | Tummat ohuet nauhat ja pohjan reunassa ommeltu rantti | ✔ |
| 9 | C | Polvipaikat näyttävät tarroilta | Liian vaalea ja kontrastinen paikka | Tummempi nahka lähempänä housujen sävyä; ommel näkyy | ✔ |
| 10 | C | Olkapään yläreunassa on pieni terävä kohouma | Käsivarren profiilikorjauksen alku hartialla | Tarkistetaan seuraavalla kierroksella | avoin |
| 11 | C | Parran alaosa on kulmikas laatikko | Parran kopio seuraa leuan kulmikasta muotoa | Tarkistetaan seuraavalla kierroksella | avoin |
| 12 | C | Pään takana niskan sivuilla on ohuita tummia viivoja | Parran reunanauhan pinnat | Tarkistetaan seuraavalla kierroksella | avoin |
| 13 | K | Hypyssä jalat eivät ole tasan, vaan toinen jalka nousee | Hypyn asento oli juoksuhypyn tyylinen (johtava jalka) | Tasajalkahyppy: molemmat polvet koukistuvat yhtä paljon, ja alastulo on symmetrinen | ✔ |
| 14 | K | Kellon patti on kädessä edelleen | v0.13:n korjaus osui väärään kohtaan (0,54–0,72). Kello on vasemmassa ranteessa 0,71–0,76, mikä selvisi tekstuurin ei-ihonvärisistä pikseleistä. Lisäksi tumma hihna oli tulkittu kengäksi ja maalattu nahan väriseksi, ja käsivarren muotokorjaus loppui juuri ennen kelloa | Säteen rajaus oikeaan kohtaan, kengät vain maan lähellä, ranne tasaisella ihonvärillä ja käsivarren muotokorjaus ranteen yli | ✔ |

## Kierros 2 (v0.19.0)

| # | Lähde | Havainto | Syy | Korjaus | Tila |
|---|-------|----------|-----|---------|------|
| 15 | K | Kellon kohdalla on vielä pieni kohouma | Mittauksen mukaan muoto oli jo sileä: säde 3,1–3,2 cm ranteen loppuun asti, sitten kämmen. Kohouma tuli tekstuurista: kellon kohta oli maalattu tasaisella ihonvärillä ilman ympäröivän ihon varjostusta, joten siihen jäi erisävyinen rengas | Ranne saa saman sävyn kuin ympäröivä kyynärvarsi | ✔ |
| 16 | K | Korvien alueet ovat erikoiset | Kopioitu skannattu korva taittui ristiin, koska sen etu- ja takapinta ovat päällekkäin | Korvalehti rakennetaan alusta: korvan muotoinen sileä pinta (7,4 × 4,6 cm), joka kääntyy 24° irti päästä ja jossa on kevyt kuppi. Sille on oma piirretty pikselitaiteen korva tekstuurin vapaassa lohkossa (reuna, sisäharjanne, kuppi, korvakäytävä, tragus, korvanlehti). Skannattu korva litistetään pään pintaan ja maalataan tasaiseksi ihoksi | ✔ |
| 17 | K | Hypyssä jalat nousevat täsmälleen yhtä aikaa; toinen saisi nousta vähän enemmän | Kierroksen 1 korjaus teki asennosta täysin symmetrisen | Toisen polvi nousee enemmän (reisi -0,8 / -0,45), johtava jalka vaihtuu joka hypyllä | ✔ |
| 18 | K | Nännit ovat liian alhaalla | Paikka oli 1,297 m, noin 23 cm hartialinjan alapuolella | 1,33 m. Rintalihasten alareuna ja rintakarvat nostettu samassa suhteessa | ✔ |
| 19 | K | Kävely on vieläkin hieman liian vikkelä | 3,6 m/s ja 2,9 askelta/s | 3,2 m/s ja 2,3 askelta/s. Askelta pidennetään liioittelemalla jalkojen liikettä enemmän (reisi ×1,55, sääri ×1,45), joten jalat eivät liu'u | ✔ |
| 10–12 | C | Olkapään kohouma, parran kulmikas alaosa, niskan viivat; selän vyölinja (#6) | — | Seuraavalle kierrokselle | avoin |

## Kierros 3 (v0.20.0)

| # | Lähde | Havainto | Syy | Korjaus | Tila |
|---|-------|----------|-----|---------|------|
| 20 | K | Hartiat ovat ohuet: leveys on sopiva, mutta niissä ei ole massaa | Olkapää oli litteä ja ohut niskasta käsivarteen | Käsivarret 2 cm ulommas. Hartialihas työntyy olkanivelen ympäriltä ulos joka suuntaan (sivulle 2,0, ylös 1,6, edestä taakse 1,8 cm). Epäkäslihas nostaa 1,7 cm ja syventää 12 %. Rintakehän yläosa hartioiden kohdalta 12 % syvempi. Yläkäsivarsi olkapään alla säteeltään 8,4 cm | ✔ |
| 21 | K | Korvat ovat liian suuret | 7,4 × 4,6 cm | 6,3 × 3,9 cm, kulma pienempi | ✔ |
| 22 | K | Korvan taakse ei mene tukkaa | Koko skannatun korvan alue maalattiin iholle, vaikka uusi korvalehti peittää siitä vain etuosan | Iholla on vain korvalehden alle jäävä alue. Korvan taakse ja ylle tukkaa niskan hiusrajaan asti | ✔ |
| 23 | K | Parrassa näkyy ihoa | Parran 3D-kuori ulottuu reunoilla laajemmalle kuin tekstuurin parta-alue | Tekstuurin partaa kasvatettu 3 px alas ja sivuille | ✔ |
| 6 | C | Selän vyölinja aaltoilee | Kaksi syytä: silotus siirsi paidan pintaa pystysuunnassa, ja farkku- ja paitamaskit sekoittuivat värin perusteella | Kaksivaiheinen ketju: `make_rp_player.py` tekee silotuksen jälkeisen sijaintikartan (`POSMAP_OUT`), ja pikseliskin vetää vyölinjan sen korkeuksilla. Housut leikataan suoraan vyölinjasta | ✔ (yläreunassa pientä epätasaisuutta) |
| 11 | C | Parran alaosa on kulmikas laatikko | Kopio seurasi leuan kulmikasta muotoa | Riippuva alaosa kapenee 28 % (pyöreä, suippeneva) | ✔ |
| 12 | C | Niskan sivuilla on tummia viivoja | Parran reunanauha leuan takareunassa | Parran paksuus häipyy taaksepäin, joten takareunaan ei jää nauhaa | ✔ |
| 10 | C | Olkapään kohouma | Käsivarren profiilin alku hartialla | Hartialihaksen uusi muoto peittää; tarkistetaan | avoin |

## Kierros 4 (v0.20.1)

| # | Lähde | Havainto | Syy | Korjaus | Tila |
|---|-------|----------|-----|---------|------|
| 24 | K | Hartiat ovat nyt liiankin leveät | Käsivarsien siirto 8,5 cm | 7,2 cm | ✔ |
| 25 | K | Kainalon ja hartian kohta on häiritsevän ohut | Käsivarren paksuusprofiili alkoi vasta olkapään ulkopuolelta. Liitoskohta jäi venytetyksi kauloksi, ja olkapään päälle syntyi kuoppa ja kohouma | Profiili alkaa jo olkapään sisäreunasta (säde 8,6 cm), ja vartalon pisteet rajataan pois. Olkapään yläpinnalla paksunnus alkaa vasta myöhemmin, joten linja jatkuu niskasta sulavasti. Hartialihaksen nosto ylöspäin pienennetty (1,6 → 0,6 cm) | ✔ |
| 26 | K | Parta on yhtäkkiä oudosti leuan alla | Kierroksen 3 parran laajennus levisi kaulaan, ja kurkun puolelle ulottuva parta näytti valuvan kaulaa pitkin | Laajennus vain parran 3D-kuoren alueelle; parran alaraja nostettu leuan alle (1,565 → 1,585 m); alaosan kavennus 28 → 12 % | ✔ |
| 27 | K | Hypätessä ukko tärisee tai heiluu ilmassa | Kävelyn ja juoksun rytmi jatkui hypyn alla: lantion keinunta ja juoksun pomppu | Ilmassa kävelyklippi ja juoksusykli pysähtyvät, lantio on keskiasennossa ja pomppu poissa. Mitattu: pään kiihtyvyys ilmassa enintään 1,3 mm/ruutu² (vain alastulon ruudussa piikki, joka kuuluu jouston alkuun) | ✔ |
| 10 | C | Olkapään kohouma | Osa kohdan 25 ongelmaa | Korjattu kohdan 25 yhteydessä | ✔ |

## Kierros 5 (v0.21.0)

| # | Lähde | Havainto | Syy | Korjaus | Tila |
|---|-------|----------|-----|---------|------|
| 28 | K | Hartiat ovat edelleen vähän turhan leveät | Käsivarsien siirto 7,2 cm, rintakehän yläosan levennys 27 %, hartialihaksen sivupullistus 2 cm | 5,0 cm; 22 %; 1 cm | ✔ |
| 29 | K | Kainalon kohta on niin ohut | Kun kädet lasketaan alas, kainalon alueen pisteet seuraavat käsivartta lähes kokonaan (lineaarinen luupainotus), ja kainalo litistyy | Kainalon alapuolen pisteiltä siirretään enintään 55 % käsivarren luupainosta ylimmälle selkänikamalle, joten kainaloon jää täyteläinen poimu. Lisäksi yläkäsivarsi on paksumpi (8,0 / 7,0 cm) | ✔ |
