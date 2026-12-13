# Suon arvio ja korjauslista

Käyttäjän ehdotus (v0.23): käydään läpi käyttäjän nevakuvat, haetaan tietoa suosta ja tehdään lista siitä, mitä suo
kaipaa. Käyttäjän palaute v0.23:sta: suo ei vakuuta, koska maa näkyy matalan ruohikon alta. Siitä puuttuu petollinen
suofiilis, eikä se tunnu vaikeakulkuiselta. Puita ei saa olla vedessä, koska lammikot ovat aina puuttomia.

## Lähteet
- Käyttäjän kuvat (6 kpl):
  - aamu-usvainen neva ja yksinäinen mänty
  - räme: punaruskeat varvut, kitumännyt, pitkospuut
  - usvainen neva, kitumännyt ja hämähäkinseitit kanervikossa
  - saratuppaat matalassa vedessä ja pökkelöt
  - rimpineva: lampareet ja saravyöt
  - saranevan vihreät, kullanruskeat ja punaiset laikut
- Aapasuon rakenne ([String bog, Wikipedia-peili](https://dic.academic.ru/dic.nsf/enwiki/2209198),
  [Flark](https://origin-production.wikiwand.com/en/Flark)):
  - kapeat jänteet tai kermit (2–3 m leveät, alle 1 m korkeat), kohtisuoraan veden virtaussuuntaan nähden
  - niiden välissä märät painanteet eli rimmet tai kuljut, joissa on vettä ja saraa
- Suotyypit ([Rimpineva, Pohjois-Pohjanmaa](https://www.pohjois-pohjanmaa.fi/wp-content/uploads/2021/09/Rimpineva.pdf)):
  - rimpipinta on saran ja rahkasammalen peittämä märkä pinta
  - mättäät muodostavat pitkiä kapeita kermejä, ja niiden väliin jäävät märkäpintaiset kuljut
- Suolla liikkuminen ([Kaleva: suonsilmä](https://www.kaleva.fi/mita-pitaisi-tehda-jos-tipahtaa-suonsilmaan-asiant/11261212),
  [Yle: upottava suo](https://yle.fi/a/74-20103177)): märällä avosuolla pinta upottaa. Kantavuutta kannattaa kokeilla
  jalalla, ja rimpuilu vain upottaa syvemmälle.

## Mitä suo kaipaa (kierros 1, v0.24.0)

| # | Havainto | Korjaus |
|---|----------|---------|
| 1 | Maa näkyy ruohon alta; kuvissa pinta on kauttaaltaan saran, rahkasammalen ja varpujen peitossa | Sara tiheäksi ja matalaksi koko suolle, myös matalaan veteen (saraa kasvaa vedestä kuten kuvissa) |
| 2 | Lammet ovat satunnaisia läiskiä; aapasuolla on selvä rakenne | Jänne–rimpi-rakenne: kapeat, mutkittelevat jänteet (noin 9 m välein) ja niiden välissä märät rimmet. Märällä suolla rimmet ovat matalaa vettä saran seassa, ja lisäksi on avoimia lampareita; kuivalla suolla rimmet ovat märkää sammalpintaa |
| 3 | Suo ei tunnu vaikeakulkuiselta eikä petolliselta | Rimmessä ja vedessä kahlataan: vauhti hidastuu ja ukko upottaa. Harvinaisissa suonsilmissä upottaa syvälle ja kestävyys kuluu |
| 4 | Puita ja pökkelöitä on vedessä | Puut ja pökkelöt vain kuivalle (jänteet, mättäät, saarekkeet); ympäristö tarkistetaan 2,5 m säteeltä |
| 5 | Suolta puuttuu usva | Suolla maata myötäilevä usva, joka sakenee aamulla ja illalla |
| 6 | Suoveden pitää olla tummaa, ruskean mustaa humusvettä | Suolla vesi tummenee ruskeaksi |
| 7 | Tupasvilla puuttuu (suon tunnusmerkki) | Tupasvillan valkoiset tupsut saran sekaan |

**Tila v0.24.0:** kaikki 7 kohtaa toteutettu.
- Mitattu kahlaus: jänteellä ei upota (vauhti 100 %), rimmessä upottaa 0,20 m (vauhti 56 %), suonsilmässä 0,65 m
  (vauhti 25 %, kestävyys kuluu).
- Rakenne näytteistettynä (siemen 424242, suo-alueella): jänteitä noin 43 %, kuivempaa rimpeä noin 26 %, vetistä
  saran täyttämää rimpeä noin 22 % ja avoimia lampareita noin 9 % (vaihtelee märkyyden mukaan).

Seuraavaksi harkittavaksi:
- pitkospuut
- kahlaamisen äänet (litinä)
- roiskeet
- hämähäkinseitit kanervikossa aamukasteessa (käyttäjän kuva)

## Kierros 2 (v0.24.1)

| # | Havainto | Syy | Korjaus |
|---|----------|-----|---------|
| 8 | Kulmat liian kantikkaita | Maastoverkossa on piste 1,5 m välein, mutta jänteiden reunat olivat noin 1 m:n mittaisia ja mättäissä oli 0,6 m:n kohinaa, joten verkko piirsi ne porrasmaisesti. Lisäksi jyrkät reunat väritettiin kallioksi (harmaa) ja suolammen ranta hiekkatekstuurilla | Jänteet 11 m välein ja loivat reunat (noin 4 m), isommat mättäät, lampareiden loiva reuna, pieni kohina pois. Matalalla suolla ei kallioväriä, ranta tummaa turvetta. Suolla ei rantavaahtoa |
| 9 | Ukko menee ylös ja alas koko ajan | Ukon korkeus luettiin tarkasta maastofunktiosta, jossa on pienempiä töyssyjä kuin näkyvä 1,5 m verkko piirtää | Maan korkeus samasta 1,5 m ruudukosta (bilineaarisesti) kuin näkyvä maa, ja näkyvä pystyliike pehmennetään. Mitattu: 16 m kävely suon poikki, pystysuunta vaihtui kerran |

## Kierros 3 (v0.24.2)

| # | Havainto | Syy | Korjaus |
|---|----------|-----|---------|
| 10 | Suolla ei ole puita juuri ollenkaan | Puu vaati kuivaa maata 2,5 m säteellä joka suuntaan, ja jänne–rimpi-maastossa sellaisia paikkoja on vähän | Avosuolle satunnaisia kitumäntyryhmiä (oma kohina); kuivuustarkistus 1,2 m säteellä ja vain avovesi (alle 0,02 m) estää. Mitattu: 17 kitumäntyä 60 m säteellä märällä suolla |
| 11 | Osmankäämit puuttuvat | — | Blender-malli `osmankaami` (5 vartta ja ruskeat tähkät, 16 lehteä), vedenrajassa ja matalassa vedessä |
| 12 | Tupasvillaa joka puolella | Tasainen 7 %:n todennäköisyys | Vain omilla vyöhykkeillään (laaja kohina, noin kolmannes suosta), ja siellä tiheämmin (enintään 16 %) |

## Kierros 4 (v0.26.0)

| # | Havainto | Syy | Korjaus |
|---|----------|-----|---------|
| 13 | Suolta puuttuvat isot avovetiset lammet (käyttäjän referenssikuvat) | Lampareet olivat vain 0,5 m syviä ja pieniä | Oma laaja kohina: silloin tällöin 1,3 m syvä suolampi, jossa on sara- ja osmankäämiranta ja lumpeita |
| 14 | Suo edelleen kantikas | 1 m verkko | Lähilohkot 0,5 m verkolla |
| 15 | Taskusoiden reunoilla jyrkät muurit | Taskusuo painoi kukkulan maaston suon tasolle kapealla vyöhykkeellä | Taskusuot vain notkoihin (perusmaasto alle 10 m) ja leveämpi siirtymä |

