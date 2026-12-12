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
