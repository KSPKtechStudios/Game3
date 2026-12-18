# Ohjeloki — käyttäjän pyynnöt ja ohjeet

Kaikki käyttäjän antamat ohjeet kirjataan tähän aikajärjestyksessä, jotta seuraava työsessio näkee,
mitä on pyydetty. Uusimmat merkinnät ovat alimpana.

## 2026-12-12 — Sessio 1

1. **Pelin luominen**: Tee Valheimin kaltainen seikkailu- ja selviytymispeli.
   - Teema: **muinaissuomalainen mytologia**.
   - Grafiikka: **pikseligrafiikan ja hyvän grafiikan yhdistelmä** (kuten Valheim).
   - Kuvakulma: **kolmas persoona**.
   - Nimi: **Saraja**.
   - Alusta: **selain**, pelattava paikallisesti/offline.
2. **Dokumentointi**: Pidä lokeja, muutoslokia ja tehtävälistoja, joista näkee
   - mitä ohjeita käyttäjä on antanut,
   - mitä on tehty ja muokattu,
   - kokonaiskuvan edistymisestä seuraavia sessioita varten.
3. **Ensimmäiset työvaiheet** (käyttäjän järjestys): maailman generointi, hahmon liikkumisen fysiikka,
   pelaajahahmon malli ja muinaissuomalaiset mytologiaelementit.
4. **Repositorio**: Kloonaa `KSPKtechStudios/Game3` ja vie peli sinne. Kaikki Unreal-tiedostot saa poistaa.
   *Huom:* kloonatussa repossa oli vain `README.md`, eikä siinä ollut Unreal-tiedostoja poistettavaksi.
5. **Pelauslinkki GitHubiin**: Peli pitää saada pelattavaksi raw.githackin kautta, ja pelauslinkin pitää näkyä GitHubissa.
   → Peli vietiin `main`-haaraan, ja linkki lisättiin README:n alkuun.
6. **Grafiikan suunta** (referenssikuva Valheimista): tavoitteena on Valheim-tyylinen, melko realistinen
   ympäristö ja muhkea tunnelma, jossa tekstuurit ovat pikselimäisiä. Edellinen versio oli liian pikselitaidetta.
   Tekstuurien ei tarvitse olla huippulaatuisia eikä 4K.
7. **Salaperäinen ja usvainen aarnimetsä**: haluttiin Valheimin Black Forestin kaltainen tunnelma, jossa on hyvin
   korkeita mäntyjä ja kuusia, jotka huojuvat tuulessa. Referensseinä oli kolme valokuvaa suomalaisesta aarnimetsästä:
   pitkärunkoisia honkia, tummaa kuusikkoa ja pitkospuut, sammal- ja mustikkapohja, saniaisia sekä lahopuita.
8. **Aarnimetsän valo**: valoa vähemmän. Kun astuu aarnimetsään, näytön pitää hämärtyä ja ilman muuttua aivan kevyesti
   usvaiseksi. Auringonvalon pitää tulla kevyinä valonsäteinä (god rays) oksiston välistä maahan. Tämä on
   "viimeinen mukava tunnelmanluoja".
9. **Nykyaikainen grafiikka**: geometriset valopylväät näyttivät liian pikselisiltä. Ideana on, että tekstuurit ja mallit
   ovat vähän retroja, mutta grafiikan pitää olla aivan nykypäivää: heijastukset, varjot, god rays, bloom, SSAO, DOF ja niin edelleen.
10. **Selkeämpi näkyvyys latvuston alla**: aarnimetsän matalia kuusia vähemmän.
11. **Paremmat puumallit Blenderillä**: männyt ja osin kuusetkin olivat surkean näköisiä. Mallit tehdään Blenderillä:
    ei 4K-malleja, vaan suhteellisen realistisia, joissa saa olla pientä kantikkuutta. Tekstuurit luovat lopullisen vaikutelman.
    *Huom:* käyttäjän Blender MCP on auki käyttäjän omalla koneella, eikä pilvi-istunto tavoita sitä. Siksi Blender (5.3) asennettiin
    Python-moduulina (`pip install bpy`) ja mallit tehtiin skriptillä `tools/blender/make_trees.py`.
12. **Efektejä liikaa**: v0.4.0:n efektit olivat yhdessä liian voimakkaita. Ne pitää hillitä.
13. **Huonolaatuiset säteet näkyvät edelleen, puut liian lähekkäin; tee männyt ja kuuset kunnolla Blenderissä ja anna niille
    paremmat, tarkemmat ja siistit pikselitekstuurit.**
    *Huom:* käyttäjän kuvakaappauksissa näkyi vanha versio (v0.1–v0.3). Syy oli raw.githackin välimuisti: haaralinkki tarjosi
    yhä ensimmäistä versiota. Korjattu commit-linkillä ja versionumerolla valikossa.
14. **Peli on bugissa, näkyy vain mustaa** (v0.5.0 käyttäjän koneella, oikea näytönohjain).
15. **Palaute v0.5.1:stä:** männyissä liian vähän havuja, kuusen rungon tekstuuri kamala, koivun lehvästöön oksia,
    aarnimetsästä puuttuu pimeä tunnelma (liian vähän puita) ja sumu tekee koko paikasta sumean.
16. **Referenssit:** Valheimin mäntymetsä, jossa korkeat tummat rungot, korkea latvus, auringon suunnassa lämmin oranssi usva
    ja varjon puolella sinivihreä.
17. **Vähemmän bloomia ja outoa usvaa; koivun lehdet ovat tasaisia levyjä, tee paremmiksi.**
18. **Tuuli:** puut huojuvat pienesti, mutta silloin tällöin (etenkin illalla ja yöllä, kun tuuli voimistuu) kaikki, varsinkin
    korkeat puut, taipuvat yhteen suuntaan. Ilmassa lentää pieniä tuulipartikkeleita eli roskaa tuulen mukana. Aarnimetsään
    taustahumina (käyttäjän toimittama mp3), joka ei saa kuulua liian lujaa.
19. **Yöllä näkyy raitoja**, **pikselimössöä** lähellä kameraa ja **kuun säteet ovat överit** (auringolle sopii laskiessa).
20. **Pölyä ja roskaa liikaa**, ja niitä pitäisi olla vain metsissä. Pieniä partikkeleita saa näkyä useammin, kunnon roskia harvemmin.
21. **Kasvit heiluvat liikaa**, ja näyttää kuin olisi jatkuva myrsky. **Yötaivaalla näkyy raitoja** (valkoisia täpliä).
22. **Kehittäjätyökalut** (aika, kuolemattomuus, säätilat yms.), **paremmat marjapuskien mallit ja tekstuurit** sekä
    **lisää elämää aarnimetsään**: harvakseltaan nuoria kuusia, konkeloita ja kelopuita. Vapauksia saa ottaa.
23. **Auringonsäteitä hieman vähemmän.** **Kuva puuroutuu** (myös pelissä, ei vain kuvakaappauksessa).
24. **Ota terävöitys pois**, ei huulipunaa sialle: korjaa sumeuden varsinainen syy, älä peitä sitä efektillä.
25. **Pelaajahahmo Blenderissä**: muodoiltaan melko oikean näköinen, pieni kantikkuus ei haittaa, ja tekstuureista pikselisempiä.
    Kädet olivat liian kapeat ja tikkumaiset, joten suunnaksi otettiin **raavas viikinkityyppinen ukko**.
    *Huom:* käyttäjän Blender MCP on käyttäjän koneella. Remote Control on päällä (kone "Sampan_kone"), mutta kone ei tarjoa kansioita
    pilvi-istunnoille (syy epävarma: sovelluksen päivitys, komentojen esto tai kansion sijainti). Hahmo tehtiin siksi pilven Blenderillä.
26. **Fotoskannattu hahmo pohjaksi** (käyttäjän toimittama Renderpeople "Nathan", animoitu kävely): tee siitä pikseliskin ja
    "huononna" mallia paikoitellen. Malli oli liian korkealaatuinen, joten siitä haluttiin karkeampi. Referensseinä Valheimin hahmo
    (isot pikselit vaatteissa, sileä iho) ja Poly Pizzan low-poly-hahmo (tasainen, veistetty varjostus).
27. **Animaatio bugissa** (käyttäjän video: T-asento välähti kävelyssä, hahmo vääntyi). **Hahmon olemus ei sovi pelin henkeen**:
    leveämmät hartiat, vähän karpaasimainen etukyyry, hieman pidempi. Perusvaatetus ilman haarniskaa: **paljas iho ja
    alkukantaiset housut**, ettei ukon tarvitse olla alasti.
28. **Kasvot Valheim-tyyliin tuimemmiksi.** Hahmon kustomointi (tukka yms.) tehdään myöhemmin. **Kädet eivät saa olla
    koko ajan levällään**: paikallaan ne roikkuvat kuin tavallisella ihmisellä. **Jalat hieman ohuet.** **Kävely aivan liian
    vikkelä.** **Pieni lepoanimaatio**: hento hengitys ja käsien liike näkyvät koko ajan, pään kääntely vasta noin 20 s
    paikallaan olon jälkeen (tai muu sopiva aika).
29. **Laitteen tunnistus, jotta peliä voi testata mobiilissa.**
30. **Naama on erikoinen ja epäselkeä**, ja olemuksessa on **outoja, luonnottomia kulmia**. **Paremmat tekstuurit**, esim.
    pikselitaiteena hienoja yksityiskohtia housuihin. Sen jälkeen animaatiot: kävely on liian vikkelä, siihen kaivataan
    **raskautta ja painoa**. **Juoksu kokonaan omaksi**: hieman etukenossa juokseva ukko, kädet heiluvat vähän sivuilla.
31. **Parta outo**, sen saisi olla kolmiulotteinen. Kroppaan **nännit ja pienet tekstuurin vaihtelut** (karvoja jossain).
    **Käteen jäänyt patti** (alkuperäisen mallin rannekello). **Kävelystä pysähtyessä ärsyttävä nykiminen.**
    **Juoksu naurettava**: liian nopea, ja se näyttää nopealta kävelyltä. Oikeassa juoksussa jalat käyvät ilmassa ja
    käsillä otetaan vauhtia. Lepoanimaation katselu saa alkaa jo **10 s** paikallaan olon jälkeen.
32. **Olkavarret oudot** etenkin liikkuessa: luonnottoman ohuet ja sitten yhtäkkiä paksut. **Juostessa kädet liikkuvat
    liian leveällä ja hitaasti.** **Tarkemmat tekstuurit** (parempi ja tarkempi pikselitaide); etenkin **parta ja naama
    ovat sekavia**. Tukka ja parta saavat olla pikselisiä, mutta yksityiskohtaisia ("high quality"), koska ne huomaa.
33. **Kädet pilalla, täynnä "kasvaimia".** **Naamassa jotain outoa** (kantikkuus?), ja **korvat puuttuvat**. **Parta
    turhankin tuuhea.** **Etukyyryä hillittävä.** Ukko saisi olla **rotevampi ja lihaksikkaampi**, nyt aika ohut luikku.
34. **Kädet edelleen kyhmyiset.** **Sixpack erottuu liian hyvin**: hennompi ja laadukkaampi. **Selkään tekstuuria**:
    lapaluut ja selkäranka saavat erottua vähän. **Peppu liian sileä**: housuihin tekstuuria ja pientä epätasaisuutta.
35. **Naama hämärän mallinen**: silmät ovat syvällä ja erikoisesti. **Hyppyanimaatio**: ei liian korkea hyppy, vaan
    sopiva perus videopelin hyppy, ja hyvä animaatio.
36. **Korvat oudosti upoksissa.**
37. **Toimintatapa:** Claude tekee itse havainnot ja listan, ja muutokset tehdään listan pohjalta (`docs/HAHMO_ARVIO.md`).
    Käyttäjän havainnot: korvien kohdalta koko pää on koholla; kulmakarvat ovat erikoisen muotoiset; sixpack ja selkä
    näyttävät kynällä piirretyiltä; jalat ovat seistessä liian lähellä toisiaan. Työn aikana lisäksi: hypyssä jalat eivät
    ole tasan (toinen jalka nousee), ja kellon patti on kädessä edelleen.
38. Kierros 2: kellon kohdalla on vielä pieni kohouma, korvien alueet ovat erikoiset, hypyssä toisen jalan pitäisi nousta
    vähän enemmän, ja nännit ovat liian alhaalla. Lisäksi kävely on vieläkin hieman liian vikkelä.
39. Kierros 3: hartiat ovat aika ohuet (leveys sopiva, mutta niissä ei ole massaa), korvat ovat liian suuret, korvan
    taakse ei mene tukkaa ja parrassa näkyy ihoa. Tämän jälkeen korjataan Clauden omat havainnot.
40. Kierros 4: kainalon ja hartian kohta on edelleen outo ja häiritsevän ohut, ja hartioita saa kaventaa vähän (nyt
    liiankin leveät). Työn aikana lisäksi: parta on yhtäkkiä oudosti leuan alla, ja hypätessä pelaaja tärisee tai heiluu
    ilmassa.
41. Kierros 5: hartiat ovat edelleen vähän turhan leveät, ja kainalon kohta on liian ohut.
42. **Maailma:**
    - kaatuneet puut, joissa on juurimätäs kiinni, pois (käyttäjä ei pidä niistä)
    - kiville ja sammaloituneille puunrungoille paremmat tekstuurit
    - rungot eivät saa syntyä päällekkäin eivätkä valtaville jyrkänteille
    - kasvit saavat välillä "hepulin" ja tärisevät ja heiluvat vimmatusti; korjattava
    - saniaisille paremmat tekstuurit ja mallit, koska nykyinen suora on aika urpo
43. **Naava** on puissa oudon näköistä: sitä on liikaa, ja se on rumaa kantikasta "levyä". **Saniaiset erottuvammiksi.**
    Metsään satunnaisesti **enemmän puskia**, koska maaperä on liian "nurmikkomainen". **Hartioita vielä pikkuisen
    kapeammiksi.** **Kiven tekstuurit tarkemmiksi.**
44. **Saniaisia vähemmän**, koska nyt kasvaa oikeastaan vain niitä. **Sienestä puuttuu jalka** (pelkkä lakki).
45. **Suobiomi** (nimeltään vain "Suo"), kaksi muunnelmaa: vetisempi suo ja kuivempi. Käyttäjän referenssikuvat:
    nevasuo, aamu-usva, rämemännyt, punaruskea varvikko, saratuppaat, lammikot ja pökkelöt. Osassa soista on enemmän
    lammikoita, osa on käytännössä turvetta ja mätästä. Puusto on yleensä reunoilla ja keskellä on aavempaa ja vettä,
    mutta keskelläkin voi olla puustovyöhykkeitä (entisiä saaria). Mallit Blenderillä, laadukasta pikselitaidetta.
46. **Kuuset metsässä bugissa** (ei runkoa). **Kivet syntyvät puunrunkojen sisään.** **Aarnimetsään oletuksena
    vähän enemmän usvaa** (salaperäinen tunnelma). **Suo:** puita ei saa olla vedessä, koska lammikot ovat aina
    puuttomia. Suo ei vakuuta: maa näkyy matalan ruohikon alta, eikä siinä ole petollista suofiilistä eikä
    vaikeakulkuisuutta.
    Sopimus: Claude käy läpi nevakuvat, hakee tietoa suosta ja tekee listan siitä, mitä suo kaipaa (`docs/SUO_ARVIO.md`).
47. Suolla kulmat ovat liian kantikkaita, ja ukko "bugaa" välillä niin, että se menee ylös ja alas koko ajan.
48. Suolla ei ole oikeastaan puita ollenkaan; satunnaisia ryhmiä pieniä kitukasvuisia puita. Osmankäämejä tms.
49. Valkoisia tupasvilloja ei tarvitse olla joka puolella, vaan nekin ovat aika vyöhykekohtaisia.
50. **Maaston generoituminen edelleen kuutioista**, saisiko pehmeämmäksi.
51. **Vesiefekti** (järvi, joki, suo, mikä tahansa vesi): kun pelaaja kävelee vedessä, vesi loiskahtaa vähän; hypyssä
    tarvittaessa pieni roiskahdus; kohdasta lähtee pieniä aaltoja.
52. **Realistiset, kunnon vesifysiikat**, ei epärealistisia aaltorenkaita. Suon maastoa vielä tiheämmäksi (liian
    kantikasta).
53. **Maailmangenerointi uusiksi Valheim- tai Minecraft-tyyliin:** (1) maailmat generoidaan siemenellä, (2) maailmat
    ovat valtavan kokoisia, (3) biomit ovat isompia, jotta niitä voi tutkia; koot vaihtelevat, mutta pääosin ne ovat
    sopivan suurehkoja, (4) biomien sisällä voi olla pieniä paloja muita biomeja, esim. mänty- tai aarniometsän
    keskellä pieni suo tai järvi.
54. Tulikärpäset pois, niitä ei esiinny Suomessa.
55. Suobiomeissa silloin tällöin keskellä suhteellisen puhdasvetisiä suolampia (referenssikuvat: vihreä sararanta ja
    lumpeet), vaihtelua suohon.
56. Vesiaallot tällä hetkellä vähän turhankin voimakkaat.
57. Paranna ja lisää roiskepartikkeleita. Kartta tuntuu liian suurelta: biomin päästä päähän kävely kestää liian kauan.
    Biomien on hyvä olla suuria (ja niiden koko vaihtelee), mutta nyt hieman liikaa. Claude punnitsee pelaajan
    kävely- ja juoksunopeuden perusteella, minkä kokoiset biomit sopivat open world -seikkailuun: ei kymmenen
    minuutin kävelyä seuraavaan biomiin, mutta ei niin pieniä, että suuren ja loputtoman maailman tunnelma katoaa.
58. Lisää järviä, jokia ja pikkulampia (ne ovat Suomessa tosi yleisiä). Järven rannoille osmankäämiä tms. ruokoja.
59. Vaahto: kun pelaaja kahlaa tai hyppää veteen, syntyy vähän vaahtoa kuten oikeasti, ja vaahto on pikselitaidetta.
    Sitä voi tulla myös järven aalloissa vähän.
60. (Mobiilikuvat) Miksi järvien ja lampien vesi on erilaista kuin suolla: huonon näköistä, ilman aaltofysiikkaa;
    aallot myös lampiin. Lammet generoituvat matalammalle, jolloin syntyy ruma pudotus. Vesistöjen generoinnin pitää
    olla realistinen ja looginen kuten oikeassa elämässä (ei kahta lampea vierekkäin eri korkeudella). Yksittäinen
    osmankäämi keskellä rantaa näyttää oudolta: vesikasvit ryppäinä/vyöhykkeinä rantavedessä, enemmän matalissa kohdissa.
61. (Mobiilikuva suolta) Onko tämä vain suon tyyppi vai virhe, kun vettä on aika vähän? Maasto on edelleen "terävää".
62. Suolla ei ole paljon vettä: onko tarkoitus vai vain tyyppi? Suolla kasvavat männyt ovat usein jättikokoisia; niiden
    pitää olla pieniä ja kitukasvuisia. Osmankäämit näyttävät erikoisilta "tolpilta": paremmat mallit. Vesi on liian
    sinistä ja puhdasta: Valheim-tyylinen vesi, joka heijastaa ja on realistinen mutta jossa on pikselitekstuureja;
    järvessä väri taivaan mukaan (kirkkaana päivänä syvän sininen, rannalla kahlatessa vihreään taittuva).
    Kasvit lyttääntyvät, kun niiden päältä kävelee, ja pusikot reagoivat vähän, kun niiden läpi menee.
63. Miksi suon vesi on kirkkaan sinistä, eikö sen pitänyt olla vihertävää "sontaa"?
64. (Valheimin vesikuvat) Levä ja vaahto ovat liian isopikselisiä: tarkempaa pixel artia. Vesi on mahdottoman
    raskasta, kun se on niin pienipikselistä. Mallia Valheimin vedestä: hyvä blendi realistista vettä, mutta
    esim. myrskyllä ja aalloissa sopivasti pikseligrafiikkaa.
65. (Kuva suolta) Suolla on kitukasvuisia mäntyjä ja pikkukoivuja aika vähän. Miksi suon rakenne on niin terävä
    ja super raitainen, eikö sitä voisi hieman pehmentää? (Tarkennus: puiden määrä taisi olla vain suotyyppi,
    nevalla oli puita.)
66. (Kuva kitumännystä) Männyt näyttävät hölmöiltä, kun neulaset ovat pieninä tuppoina oksien päissä.
67. Tuulessa järvien ym. aallot ovat aivan liian nopeita. Kun kasvin päälle astuu, taittuminen ei toimi oikein:
    kasvi ei kaadu tai taitu vaan väistelee pelaajaa ja venyy aivan erikoisiin muotoihin.
68. (Kuva) Taas pikkukuusi bugissa: litteät tummat levyt ilman runkoa.
69. Pieni twiikki, ei överiksi: nevalla selkeällä säällä päivällä vähän "paahtava" fiilis, koska siellä ei ole puita;
    kuten oikeasti turvesuolla on kesällä valtavan kuuma. Tietynlaista "aavikkomaista" kuumuuden tuntua.
    Tarkennus: ei ehkä väreilyä, tai jos tekee, niin aivan pieni, ettei tule Sahara-tunnelma.
70. (Kaksi videota) Kasvin taittuminen on vieläkin ihan outoa, eikä ihan kaiken (esim. saniaisten) tarvitse edes
    taittua jalkojen alla. Lisäksi vesi tärisee oudosti.
71. (Kuva, kesken työn) Taas puuttuu runko pikkuisesta kuusityypistä.
72. Vesi välkkyy nyt vain kaksi kertaa kauheammin.
73. Tee nopeasti hieno, retrotyylinen mutta tarkka pixel art -päävalikko: Pelaa, Asetukset ja Lopeta. Alkuun kaksi
    kuvaa (korven nuotio, Sammon ryöstö), jotka vaihtuvat minuutin parin välein häivytyksellä. GTA:n
    latausruutujen tapaan kuvat "elävät": aivan hidas ja kevyt zoomi.
74. Painikkeet oikealle puolelle. (Tarkennus ohjeella 75.)
75. Menu nimenomaan vasempaan reunaan.
76. Ei noin low quality 90-luvun pixel artia, vaan Valheim-tyylistä laadukasta ja hieman tarkempaa pixel artia.
77. Valikon kuvat ovat jostain syystä aika huonolaatuisia: miksi, ja voiko niitä parantaa? Kuvien vaihteluvälin
    pitää olla lyhyempi. Katso, miten monen sekunnin välein kuvat vaihtuvat GTA:ssa, koska se on mukava malli.
78. Ei, se menee pilalle tolla terävyysefektillä.
79. Ok, mietin noita kuvia myöhemmin paremmiksi. Missä on se GTA-tyyppinen hidas zoomi? Se olisi mukava. Haluan
    hienomman ja ammattimaisemman valikon, ja siihen tulee uudet kohdat Tekijät ja Kuvastudio (niillä ei tarvitse
    vielä olla toimintoa). Kysele uutta ilmettä toteuttaessa mielipiteitä. Tyyliksi Valheim-inspiroitunut tarkka
    pixel art / low poly -suunta.
80. Vastaukset valikon ilmeestä: pohjana vapaa teksti ja riimukoristeet (ei paneelia), logo kiveen hakattu, valinnan
    korostuksena hehku ja riimut sivuilla, tunnelmaan matala sumu sekä kuvan nimi ja vinkki. Tavoitteena rauhallinen,
    mutta mytologialle tyypillinen "eeppinen" tunnelma.
81. Mielipiteet v0.30.9:stä: pikselisumu ei ehkä ole hyvä; logo isommaksi; kaikki tekstit paitsi logo eivät olekaan
    itse tehtyä pixel artia, vaan jollain sopivalla fontilla. Valikkoon seuraavaksi Tekijät-sivu ja Kuvastudio.
82. Tuo usvaefekti ei ole hieno.
83. (Liitteenä naps1.mp3 ja selaa.mp3.) Kun menussa painaa nappulaa, kuuluu naps1, ja kun hiirellä hoveraa jonkun
    nappulan yli, kuuluu aina selaa. Niissä on pientä kohinaa taustalla, mutta ei kovaa; sen voi yrittää leikata.
84. Eiku se napsahdus on se selaus.
85. (Liitteenä menubeta.mp3.) Kuka tässä nyt huijaa, kun nuo eivät kuulosta ollenkaan niiltä ääniltä, jotka annoin, vai
    ovatko ne niin kovalla? Laita ne kuntoon. Nyt on tällainen (luultavasti ei lopullinen) placeholder-menumusiikki.
    Musiikki hiljemmalle tai klikkaukset kovemmalle: kriteerit ovat, että klikkaukset ja hover-ääni erottuvat
    joukosta ja ettei mikään (musiikki tai napsahdukset) tule liian lujaa.
86. (Liitteenä freesound_community-ui-click-43196.mp3.) Voisiko tuo olla se klikkausääni ennemmin? Ja klikkausäänet
    tulevat minusta aika lujaa, vähän pienemmälle.
87. (Kuva: muinainen suomalainen piirros maailmanluojalinnusta.) Menussa noiden ihme riimujen tilalle voisi laittaa
    vaikka tällaisen kuvan.
88. Hover-ääni on vielä vähän liian lujalla. Se saa olla aika vieno, koska se kuuluu paljon, jos hiirtä liikuttelee
    voimakkaasti.
89. (Liitteenä lesiakower-minimalist-button-hover-sound-effect-399749.mp3.) Tossa myös ääni, joka voisi kuulua
    vaikka kun asetuksista muuttaa asetuksia.
90. (Kuvakaappaus.) Viivan kohdalla joutsenet saisivat olla vähän ylempänä, keskellä viivaa. Joutsenia ei tarvita
    painiketekstien päihin, vaan ainoastaan hehku ja lyhyet viivat päissä riittävät. Hehku tarvitsee häivytyksen.
    Pitkän viivan ja tekstin "Muinaisten jumalten saari" (joka ei ole täysin keskellä) voisi siirtää vähän ylemmäs,
    lähemmäs logoa.
91. Kuvien selitykset saisivat olla pienemmällä tekstillä, etteivät ne pompppaa silmille; hyvä paikka olisi oikea
    yläkulma. Pelivinkkejä ei tarvita, vaan yksi nippelitieto kuvasta. Esimerkiksi Sammon ryöstössä, että se
    perustuu Akseli Gallen-Kallelan 1905 maalaamaan tauluun (loput saa keksiä). Toisessa kuvassa vaikka "korpinen
    leiripaikka" ja jotain hauskaa kuvasta tai jokin lausahdus.
92. Onko painikkeiden hehku ehkä hieman liian AI-tyypillinen? Saisiko siihen jonkin kivan pienen twiikin?
93. (Liitteenä äänitehoste.) Laitetaan Kuvastudion tilalle "Saavutukset", mutta niitä ei vielä ole. Tehdään
    testiksi huumorilla saavutus: kun maailmaan syntyy, saa Tervetuloa-saavutuksen, joka tulee näytön yläreunaan
    (turhan kompassihärdellin saa muutenkin poistaa). Siitä lähtee tämä ääni.
94. (Kuvakaappaus järvestä.) Veden heijastus on edelleen tietyssä kulmassa erikoinen.
95. Kun kasvin tallaa, se singahtaa niin äkkiä takaisin, että se näyttää vähän typerältä.
96. Hyppyanimaatio on aika eloton: ukon pitäisi nostaa käsiä ja ponnahtaa oikealla voimalla, eikä suorilta jaloilta
    kevyesti muka hypätä. Lisäksi ukko ei jostain syystä pääse loikkaamaan kivien päälle tai niiden yli. Aivan
    pienten puuntaimien läpi pitää myös päästä kävelemään.
97. (Kuva: metsänhaltija vanhassa kuusikossa.) Uusi kuva valikkoon.
98. Veden heijastuksissa on tietyissä kuvakulmissa edelleen ongelmia. Hypätessä ponnahdus on asiallinen, mutta se
    kerää vauhdin aivan liian äkkiä: liike lähtee heti kuin tykin suusta. Kasvit pamahtavat edelleen tosi
    erikoisesti, kun niiden yli menee. Juostessa hyppyanimaation pitäisi olla erilainen, koska eihän kukaan
    juostessa pysähdy hyppäämään tasajalkaa: sen pitää olla keskenjuoksun pomppu. Valkoinen vaahto jää liian
    pitkäksi aikaa kellumaan veden pinnalle. Kun pelaaja hyppää veteen, kahlaa tai ui, vaahto voisi olla hieman
    voimakkaampaa.
99. Pikkupuidenkin pitää taittua pelaajan alla.
100. Ei noin suuret taimet, vaan ne suon aivan pikkuiset kitukasvuiset!
101. Paikaltaan pomppu on vieläkin liian nopea ja räjähtävä. Juostessa pomppu taas on sellainen, ettei hahmon jalat
     ja kädet liiku yhtään: se on liian kankea.
102. Hitaampi tasajalkapomppu on nyt ihan ok, mutta juoksuhypyssä on puutteita, kun se ei liiku paljon yhtään.
     Mieti itse, miten ihminen kovaa juostessaan oikeasti harppaa.
103. Muuten toimiva, mutta silloin kun askeleet eivät satu kohdilleen, juoksuhyppy heilahtaa oudosti tosi nopeasti.
     Hitaassa loikassa kädet menevät liian leveälle ja ehkä hieman liian korkealle. Samalla kyykky- eli
     hiipimistila, jota vaihdetaan Ctrl-näppäimellä. Uudet animaatiot: uiminen (kroolaus) ja putoaminen.
     Pienistä pudotuksista ei käy mitään. Vähän korkeammalta ukko heiluttelee käsiä ja jalkoja, kun pyrkii
     laskeutumaan suoraan. Todella korkeista pudotuksista (esim. vuorelta) se sekoilee jaloillaan ja huitoo
     käsillään, alkaa lopulta pudota eri asennoissa (kyljellään, pää alaspäin yms.) ja tömähtää maahan.
104. (Liitteenä Soft_plastic_click_4.mp3.) Taas uusi klikkausääni menuun. Tämä on nyt se oikea, tämä sopii.
105. Ainakin heti huomaan, että se bugi on edelleen läsnä: juostessa ja pomppiessa ukko heiluttaa käsiä ja
     jalkoja julmetusti, jos juoksuaskel ei sovi kohdalleen.
106. (Liitteenä kuva kumaraisesta hiiviskelystä: vartalo eteen, kädet koukussa rinnan edessä.) Kyykyssä hiipiminen
     on huono, sen pitäisi olla tällaista. Kun pelaaja kuolee tai esimerkiksi putoaa, voisiko siihen tulla
     ragdoll-fysiikat? Se olisi putoamiseenkin aika loistava: kun ukko on aikansa heilutellut käsiään ja
     jalkojaan, se muuttuisi ragdolliksi.
107. Juostessa ja pomppiessa ukon jalat vääntyvät aivan miten sattuu, ja kyykyssä hiipiminen ei ole kyllä
     vakuuttava. Mieti nyt itse taas ja hae vaikka netistä tietoa, jos et tiedä, kuinka ihminen hiippailee tai
     vaanii. Ragdoll ei oikein toimi, koska se menee aivan erikoisiin suuntiin ja kaikki raajat menevät vain
     toistensa läpi.
108. (Liitteenä kuva: harmaahiuksinen kanteleensoittaja järven rannalla auringonlaskussa.) Korvaa se menun
     maahiskuva tällä.
109. (Liitteenä kuva: Ukko ylijumala salamoiden keskellä.) Siinä on sitten menuun Ukko ylijumalastakin.
110. Pitäisikö tehdä vielä oikein sellainen graafinen, että kun pelaaja tippuu, ukolta voi vääntyä raajat aivan
     myttyyn, ja kauhea veriläiskä.
111. Ja jotain suolia lentäisi siihen maahan, ja se veri räjähtäisi. Tee niin graafinen kuin pystyt, tämä on ihan
     vain huumoria, aka läppäjuttu.
112. Pääkin voi silloin tällöin irrota.
113. Se sätkii vieläkin ilmassa, ja joskus pudotessa pää tai jokin muu on bugissa ja venyy valtavasti.
     Hiiviskely menee nyt, mutta paikallaan kyykyn pitäisi olla sellainen asento, jossa toinen polvi on maassa.
     (Liitteenä kuvat: nainen polvi maassa ja käsi etupolven päällä, sekä mies syvässä kyykyssä.) Lisäksi
     juoksuhypyssä jalkapohjat vääntyvät oudosti.
114. (Liitteenä kuva: Väinämöinen kallion laella katsomassa taivaalle loistavaa ristiä järven yllä.) Menuun.
     Vielä yksi juttu: päävalikon kuvat saisivat mennä aina satunnaisessa järjestyksessä, niin ettei koskaan
     tiedä, mikä on tällä kertaa ensimmäisenä.
115. Koska olet tehnyt nuo, mennään sen verran asioiden edelle, että tehdään jo valmiiksi pari eläintäkin.
     Ne esiintyvät metsäbiomeissa (koska joskus myöhemmin poistetaan tuo niitty, spoileri alert), ja ne ovat
     hirvi ja peura. Niiden 3D-mallien pitäisi olla suhteellisen laadukkaat, ja tekstuurien siistit ja
     pikselitaidehenkiset, eli koeta Blenderillä työstää ne siistiksi. Kun pelaaja menee tarpeeksi lähelle ja
     katsoo eläintä, sen päälle tulee kyltti, jossa lukee eläimen nimi. Jos eläin havaitsee pelaajan, nimen alle
     tulee silmän symboli, joka kertoo, että sinut on nähty. Hiipimällä pääsee lähemmäksi ilman, että eläimet
     säikähtävät.
116. Koivut kaipaisivat vähän laadukkaampia malleja ja tekstuureja, samoin kannot. (Kannot ja kaatuneet puut
     muuten tarvitsevat hitboxin, ja niiden yli pitää päästä hyppimään.) Rannoilla voisi olla pieniä kivikoita,
     etenkin matalilla rannoilla: rantakivikko.
117. Ja toinen juttu: nyt tuo typerä kirves pois ukon kädestä, koska työkalut tehdään pian aivan uusiksi, samoin
     tuo käyttöliittymä. Seuraavassa promptauksessa näiden jälkeen tuleekin uusi inventaario ja healthbarit.
118. No joo, ensiksi katsopa tuota, että jos ukko katsoo johonkin suuntaan mutta lyöt johonkin toiseen suuntaan,
     ukko vain teleporttaa siihen suuntaan. Sen pitäisi olla siisti niin, että se oikeasti kääntyy lyömään.
     Kun olet toteuttanut sen, sitten GUI, ja kysele minulta, millaisia tehdään. Sanon jo nyt, että hotbarin ja
     health barien pitää olla autenttisia pixelart- tai lowpoly-juttuja, mutta kuitenkin sopivasti
     yksityiskohtaisia ja hienoja.
119. Vastaukset GUI-kysymyksiin: palkit tyyliin A (puukehys ja nestetäyttö), mutta vähemmän viikinkimäisiksi ja
     enemmän muinaissuomalaisiksi. Hotbar yksinkertainen, ettei se vie näkyvyyttä: läpikuultava ja ohut puu- tai
     naruviimeistely reunoissa, alas keskelle. Mittareiksi pelkät elinvoima ja kestävyys (ruoka ym. myöhemmin).
     Ensimmäisen version jälkeen: suunta on oikea ja näyttää siistiltä, mutta pikselitaide on liian
     matalaresoluutioista. Kaivataan Valheim-tyyppistä "realistista" pikselitaidetta, laadukkaampaa ja silmiä
     hivelevämpää. Uusi inventaario tulee seuraavaksi.
120. Elinvoima- ja kestävyyspalkki ovat siistejä ja saavat jäädä tuollaisiksi, mutta niiden pitäisi olla
     samankokoiset ja vielä hieman laadukkaammat. Hotbariin vähemmän yksityiskohtia, koska pelkään, etteivät
     työkalut ja esineet muuten erotu kunnolla. Onko siinä liikaa "kaaosta"?
121. Okei, ehkä palkeissa voisi silti olla vähän enemmän pikseleitä sittenkin.
122. Pitäisikö palkkeja hieman pienentää? Sitten tehdään myös inventaario, joka aukeaa Tabista. Vähän
     Minecraftin tyyliin: kun sen avaa, vasemmalla on reppu ja oikealla pieni valmistusvalikko. Se ei korvaa
     työpöytää, vaan inventaariossa voi valmistaa vain yksinkertaisimpia esineitä, esimerkiksi kivikirveen,
     nuijan, puunuolia ja vasaran. Esineitä lisätään myöhemmin lisää. Nyt suunnitellaan vain inventaario eli
     reppu, ja kysele taas minulta.
123. Vastaukset: palkit noin 20 % pienemmiksi. Reppu 4×8 ruutua, hotbar alarivinä. Valmistus reseptilistana.
     Ulkoasu tuohta ja nahkaa. Siirtely on molempien yhdistelmä: kun esinettä napsauttaa ja sitten toista
     ruutua, sen voi siirtää ja paikat vaihtuvat, ja kun hiiren vasenta pitää pohjassa, esineitä voi raahata
     Minecraftin tyyliin. Shift+klikkaus on pikasiirto. Kun esineen ottaa tai pudottaa ruutuun, siinä on
     mukava pieni ja pehmeä ponnahdusanimaatio, ja esine välkkyy hennosti, kun se on valittuna tai sitä
     viedään, jotta pelaaja näkee sen olevan valittuna. Valmistetut esineet ovat toistaiseksi vain esineitä.
     Raaka-aineina vain nykyiset puu ja kivi. Peli jatkuu inventaarion ollessa auki, ja ukko pysähtyy.
124. Minusta inventaario on liian pieni näytön kokoon nähden, ja siinä voisi olla enemmän asiaa. Samaan
     ikkunaan voisi ylös tulevaisuutta ajatellen laittaa taitosivun, josta näkee pelihahmon taitojen tason, ja
     vaikka löydetyt materiaalit ja avatut reseptit. Ulkoasun suunta on aika hyvä, mutta siinä on vielä
     AI slop -henkeä, josta huomaa, että se on tehty tekoälyllä nopeasti. Vastaukset kysymyksiin: hahmo +
     reppu + valmistus (noin 85 % ruudun korkeudesta, välilehdet ylhäällä), välilehdet Taidot, Löydöt sekä
     Seidat ja siunaukset, Taidot toistaiseksi pelkkä sivupohja, tyyli hillitty ja käsityömäinen.
125. Pelaajahahmoa voi pyöritellä hiirellä, jotta näkee varustetut haarniskat yms. Lisäksi hauskoja
     idle-animaatioita: kun pelaajalle ei tee mitään, se tuijottelee, liikuttelee silmiä ja vienosti päätä,
     ja välillä kummastuneena vähän tiirailee ympärilleen ja rapsuttaa vaikka kättään.
126. Onko käyttöliittymä nyt taas liian pikselitaidetta? Tulee vähän liikaa Minecraft-fiilis. Fonttikin
     saisi olla kunnon fontti eikä Minecraftin pikselikirjaimia. Menussa oli ihan hyvä fontti.
127. Armorijuttu on nyt jotenkin liikaa Minecraft-kopio, eikä nahka + puu oikein säväytä. Joku pelkkä
     tummahtava puu voisi olla. Tuo ei jotenkin sovi muinaissuomalaiseen Kalevala-tyyliin.
128. Inventaarion pitää olla samalla tavalla vähän pikselitaidemainen kuin elinvoimapalkit, ja nyt ilme
     on ihan kauhean mobiilipelimäinen. Referensseinä Gladiatorin ja Valheimin inventaariot, kielteisenä
     esimerkkinä mobiilipeli, sekä Gallen-Kallelan Kullervo, Ekmanin Väinämöinen, kalevalakoru
     (tursaansydän), Ukonvasara ja kalliomaalaukset. Valinnat: Gladiator-tyyli (koko ruutu, ei
     ikkunakehystä, välilehdet tekstirivinä pronssiviivalla, hahmo vapaana keskellä, valmistus
     vasemmalla, reppu oikealla, pikavalikko alhaalla) ja tumma + pronssi (lähes musta savuinen pohja,
     ohut pronssireuna, pienet korumaiset pronssikulmat). Fontit pysyvät oikeina fontteina.
129. Hahmon ympärillä voisi kyllä olla joku pieni kehys.
130. Palkit ja inventaarion käyttöliittymä ovat nyt aika hyvät, mutta vielä hieman liian simppelit, kun
     on pelkkää savulasia. Niihin vielä ihan pikkuisen kalevalaista pikselitaidetta, ei liikaa ettei mene
     pilalle, vaan hyvän maun rajoissa. Lisäksi nurkan ruksi, josta poistutaan, on mahdottoman pieni.
131. Elinvoima- ja kestävyyspalkki tuntuvat vieläkin turhan suurilta, eikä niiden ihme hehkumisefekti
     miellytä. Palkin takana oleva pieni teksti pois, sinne tulee myöhemmin efektejä tms. Inventaario on
     savulasina ja pienellä pikselitaiteella ihan mukava, mutta kaipaa vähän enemmän tekstuuria, jotta
     tulisi kotoisa olo. Kun inventaario tai tulevaisuudessa mikä tahansa käyttöliittymä (arkku,
     työpöytä yms.) on auki, taustan äänet sumenevat vähän. Esineitä raahatessa välkkymis- ja
     pomppuefekti on turhan erottuva ja räikeä: niiden pitää olla aika pieniä, juuri sen verran, että
     ymmärtää liikuttavansa esinettä.
132. Kun repussa viedään hiiri asioiden päälle ja painetaan asioita, samat äänet kuin menussa.
133. (Ääni liitteenä.) Kun inventaario avautuu, kuuluu äänen ensimmäinen, hiljaisempi rapina, ja kun se
     suljetaan, jälkimmäinen, kovempi vetoketjuääni. Ei liian kovalle.
134. Miksei elinvoiman määrä yhtäkkiä enää lue palkissa? Tekstillä tarkoitin niitä ilmoituksia, jotka
     tulivat palkkien taakse.
135. Ohjeet tehdään uusiksi: alhaalta pois kaikki, missä lukee yhdellä kertaa koko pelin kontrollit.
     Sen sijaan oikeassa alanurkassa lukee pienellä vain tarpeelliset ja tilanteen mukaan, esim. "Lyö
     (hiiren vasen), hiivi (Ctrl/C)". Näppäin korostetaan tummalla laatikolla, jotta sen näkee heti
     eikä tarvitse miettiä.
136. Tiedotteita ei tarvita.
137. Mitä ovat maailmassa leijailevat valkoiset hiukkaset? Ne pois. Ainoa paikka, jossa niitä saa olla, on
     aarnimetsä ja suo, mutta sielläkin hillitysti. Lisäksi valikon klikkaus- ja hover-ääniä saa vähän
     hiljentää valikossa ja inventaariossa, koska ne hyökkäävät päälle.
138. Lakan malli ja tekstuuri kaipaavat päivitystä; tällä hetkellä kasvin varsikin on oranssi.
     Muurahaiskeot ovat liian isoja, ja niiden mallin voisi tehdä Blenderissä hienommaksi, samoin
     tekstuurit. Mättäät spawnaavat usein rinteeseen ja näyttävät erikoisilta. Ukolle sekä inventaarion
     3D-malliin että peliin toinen idle-animaatio: naputtaa jalkaa, kädet puuskassa ja pälyilee taivaalle,
     ikään kuin tympääntymisen merkiksi.
139. Maasta löytyy satunnaisesti poimittavia risuja ja oksia, ja osa pienemmistä kivenmurikoista (esim.
     rantakivikossa) on myös poimittavia. Pikkukiviä on satunnaisesti metsässäkin ja kaikkialla
     maailmassa. Niitä poimimalla pääsee alkuun: kun pelaaja syntyy, risuista ja kivistä saa tehtyä
     ensimmäisen kirveen ja vasaran.
140. (Video liitteenä.) Alkuvideo tulee aina ensimmäisen kerran, kun ladataan itsensä maailmaan. Sitä
     nopeutetaan vähän, se on turhan hidas. Sen voi ohittaa hiiren vasemmalla tai Escillä. Lopussa on
     pehmeä häivytys, ja hetki pimeyttä ennen kuin pelaaja herää.
141. (Kuva liitteenä.) Kuva on latausnäyttö, joka tulee alkutekstien jälkeen uutta maailmaa luodessa;
     vanhaan maailmaan mentäessä tulee vain se. Ylhäällä on Saraja-pelin logo, nurkassa pyörii
     latausikoni ja alhaalla keskellä on latausnäytön vinkkejä.
142. Saraja-logo saa olla latauskuvassa paljon suurempi, nyt se on pieni kuin kärpäsen paska. Risusta saa
     muuten vain puuta; erillistä risu-esinettä ei tarvita.
143. Vähän alemmaksi logoa (latausnäytössä).
144. (Kuva liitteenä.) Latausikoni on aika kauhea. Se voisi olla ennemmin jokin pyörivä symboli, esim. liitetyn
     kuvan kaltainen. Inventaarion sulkemisruksi pelkäksi ruksiksi ilman ihmeen reunoja. Staminapalkin
     peuran tilalle jotain järkevämpää, mikä sopii oikeasti staminaan, esim. salaman tyyppinen. Suuret
     kaislat ovat typeriä, kun ne taipuvat pelaajan alla: niiden ei tarvitse taipua ollenkaan, pelkkä
     heilumisanimaatio riittää, kun niiden läpi kävellään. Koivuista muutama eri variantti, nyt jokainen
     näyttää identtiseltä riippuvalta rauduskoivulta. Tylsyysanimaatio on tosi huono: jalka vain liikkuu,
     vaikka mikään muu ei, kädet puuskassa menevät toistensa läpi ja ukko katsoo niin nopeasti ylös, että
     sitä saa twiikata paremmaksi. Risut voivat olla myös puunvärisiä, osa saa olla kuihtuneita harmaita.
     Kivenlohkareiden tekstuureja voisi vielä parannella, ne ovat jotenkin niin omituisia. Joissakin
     puissa voi satunnaisesti olla rungossa lähellä juurta vihreää sammalta, ei kaikissa.
145. Katajapensaasta ei pääse kävelemään läpi, korjaa se.
146. Jalan naputus tylsyysanimaatiossa on edelleen liian agressiivinen: liikkeen saa olla pieni, eikä jalanpään tarvitse nousta niin korkealle.
147. Uusi biomi koivulehto: pieni, järvien lähellä; ohutta ja nuorta koivua, siellä täällä vanhoja; paljon valoa maahan, joten
     vaikeakulkuinen, maa saniaisia ja putkia (villivadelma); rannassa pajupuskia ja tervaleppää; päivällä kirkas, värikäs ja lämmin
     seesteinen vihreä kesätunnelma.
148. Koivulehdon metsikön pitäisi olla tiheämpää (vertailukuvat: ohuita koivuja tiheässä).
149. Pelaaja ui aivan liian nopeasti, ja uinti-animaatio on karmea ja liian nopea.
150. Uinti on nyt aivan liian hidas, ja koko kroolausanimaatio on luonnoton ja erikoinen: kädet taipuvat miten sattuu.
151. Vesi väreilee edelleen niin, etteivät aallot jotenkin pelaa. Latausnäytön pyörivästä ristineliöstä pikselitaidetta,
     jotta se sopii tyyliin. Uinti ei edelleenkään näytä oikealta rintauinnilta: katso netistä, miten rintauinti toimii, ja tee
     siitä oikean näköinen. Kun pelaaja hyppää nopeasti veteen järven reunalta, hahmo ei saa alkaa uida samalla sekunnilla,
     vaan sen pitää jäädä pikkuisen tuokion veteen pudottuaan ja vasta sitten alkaa uida.
152. Peuralle animaatiopaketti ja malli (Sketchfab-peura): sille pitää tehdä sarvet, ja kuten ihmisellekin, mallia pitää
     "huonontaa" low poly -muotoon ja tehdä sille hyvä pikselitaide.
153. Hirvi (low poly -hirvi): tätäkin mallia pitää vähän tahallaan huonontaa ja tehdä pikselitaide, lisäksi ottaa pois
     ne ihan erikoiset vihaiset silmät.
154. Kasvit jäävät koko ajan heilumaan, kun pelaaja on niiden päällä. Rintauinti ei edelleenkään ole oikeanlainen: hahmo
     ikään kuin liukuu eteenpäin. Aallot väreilevät edelleen, aaltofysiikassa täytyy olla jokin perustavanlaatuinen ongelma.
     Isojen vadelma- ja pajupuskien ei tarvitse taittua eikä heilua, kun niiden läpi tallotaan. Puiden vihreä sammal on
     huonolaatuista, eikä sitä tarvita noin paljon: vain satunnaisesti puun juurelle ryppäinä. Latausnäytön neliösymboli on
     vieläkin liian tarkkaa pikselitaidetta. Kun pelaaja kuolee tai hukkuu, elinvoiman luku ei saa valua silmissä alas, vaan
     esimerkiksi hukkuessa ja vihollisten lyödessä lähtee aina tietty määrä kerralla, esim. 5 pistettä. Hirvien
     kävelyanimaatio on huono ja liian nopea; hirvi on suuri ja massiivinen, sen poisjuoksu on raskasta jolkotusta ja jalat
     nousevat korkealle. Hirvet ovat liian pieniä. Peuratkin ovat turhan vikkeliä; peurat juoksevat ja välillä loikkivat pois,
     ja säikähtäessään ne nostavat ensin pään pystyyn ja jähmettyvät hetkeksi.
155. Esineiden valmistus kestää hetken, pari sekuntia, ettei niitä voi spämmiä valtavia määriä.
156. Koivulehtoja on maailmassa liian vähän ja ne ovat liian pieniä. Saniaisia ja horsmia ei ole tarpeeksi, vadelmat eivät
     erotu pensaasta tarpeeksi eikä niitä ole tarpeeksi.
157. Tervaleppä kaipaa paremmat tekstuurit. Jos peurassa tuli mukana syömisanimaatio, hyödynnä sitä: ne syövät usein maata,
     puskia tai puunjuuria.
158. Tuulessa pensaille käy niin, että oksat jäävät pystyyn mutta lehdet taipuvat, ei hyvä.
159. Kun esineitä vetää repussa, pientä välkettä ja ponnahdusta ei oikeastaan näe; efektit saavat olla voimakkaammat.
160. Miksei ukko enää rapsuta kättä? Jostain syystä tulee vain se tylsistynyt animaatio; kumpaakin tarvitaan.
161. Jänis (Sketchfab Rabbit Rigged, juoksuanimaatio valmiina) esim. lehtobiomiin: mallin huononnus ja pikselitaide.
162. Kun koitit korjata aaltoja, nyt aaltoja ei ole enää ollenkaan. Vadelmia on vähän överisti: saa olla vähemmän, ja tee niistä enemmän vadelman näköisiä, ettei ole vain punaisia pyöreitä palloja.
163. Valmistuspainikkeeseen kaksi ääntä (rasahdus ja sahaus) päällekkäin, mutta jonkin verran hiljemmalle, koska ne tulevat aika lujaa.
164. 1) Uintianimaatio ei edelleenkään ole oikeanlainen: jalat eivät potki, vaan hahmo ottaa ihme harppauksia vedessä.
     2) Kun pelaaja lyö eri suuntaan kuin katsoo, se vain yhtäkkiä katsoo sinne: tarvitaan pehmeä mutta nopea kääntyminen.
     3) Raapimisanimaatio on aivan liian raju: pitää vain pikkuisen sievästi raapia käsivartta.
     4) Kun idle-animaatiosta lähdetään liikkeelle, tarvitaan pieni häivytys (kädet puuskassa -> silmänräpäyksessä sivulla).
     5) Kyykyssä alhaalla oleva polvi vaihtuu satunnaisesti.
     6) Hiippaillessa askeleet saisivat olla vähän hitaampia.
     7) Vedestä tullessa efekti "MÄRKÄ" (efektit ylänurkassa) ja pikselitaiteinen sininen pisarasymboli; kestää esim. 3 min;
        pelaajalle tulee nopeammin kylmä ja olo on epämukavampi, mikä heikentää staminaa aivan vähän.
     8) Märkänä hahmosta valuu vesipisaroita ja se on hieman kiiltävämpi.
     9) Vedestä noustessa märkänä hahmo heilauttaa päätä nopeasti (vedet tukasta) ja pyyhkäisee kasvojaan.
165. Polvelle laskeutuminen satunnaisesti vasemmalle tai oikealle. Märkyysefekti näkyy vasemmassa yläreunassa, vaikka pitäisi olla oikeassa. Uinti on vieläkin ihmeen liukumista eikä aktiivista uimista. Vedestä noustessa pään heilutus on liian nopea. Sen jälkeen: vasaraa pystyy käyttämään ja siitä aukeaa rakennusvalikko, joka on tyylitelty samalla lailla kuin reppu; siellä näkyvät kaikki rakennuspalat.
166. Mieti, mitä pelistä nyt puuttuu: ainakin syömisjärjestelmä, esineet puuttuvat tyystin ja rakentaminen. Syöminen voisi toimia niin, että elinvoimapalkin päällä on 3 tai 4 paikkaa ruoalle, ja niihin saa syödä samaa tai eri ruokaa.
167. Aloita syömisestä ja metsästyksestä; 3 ruokapaikkaa riittää; ruoka syödään joko repusta hiiren oikealla tai pelkästään pikavalikosta valitsemalla. Sen jälkeen M avaa kartan: paperipohja hämärän peitossa, joka avautuu kuljettaessa; zoomaus sisään ja ulos; muutama erilainen ja erivärinen karttamerkki, jotka voi nimetä. Tee kaikki kerralla, testaan huomenna.
168. Ruokaruudut voisivat olla vähän läpinäkyvämpiä ja ympyrän mallisia. Lisäile peliin erilaisia asioita, joita tarvittaisiin.
169. Ukolle pitää tihkua vettä, kun se on märkänä, ja muutenkin parannella märkyysefektiä: on typerää, että se vain kiiltää eikä siinä näy mitään vettä.
170. Uiminen ei ole yhtään oikean näköinen.
171. Ei tuo uiminen ole yhtään oikeanlainen. Poista se kokonaan ja lähde tekemään aivan uutta.
172. Kun pelin käynnistää, ennen valikkoa pitäisi olla latauksen ajan pelkkä musta näyttö, jonka keskellä on suurena Sarajan logo, ja nimen takana pientä pikselitaiteista hehkua ja vienoja kipinöitä. Valikossa joutsensymbolit ja viivat eivät ole pikselimäisiä, vaikka kaikki muu on: korjaa ristiriita.
173. Pelaajan pitää olla märkä jo kahlatessa vedessä, joka on yli vyötärön, ei vain uidessa.
174. Märältä ukolta valuu vettä liian nopeasti alas.
175. Järvi ei aaltoile tuulellakaan; kovalla myräkällä isommissa vesistöissä pitäisi olla pieniä pikselitaiteisia vaahtopäitä. Isot puut taipuvat tuulessa, mutta pienemmät koivut eivät reagoi myrskytuuleen mitenkään.
176. Vedestä noustessa ukko pyyhkii kasvojaan jostain ilmasta eikä läheltäkään kasvoja: käden paikkaa pitää muuttaa.
177. Vuorokausi 20 min (päivä 10 min, yö 10 min), ja ilta ja aamu pehmeiksi: nyt aika vaihtuu karkeasti vaiheittain.
178. Vaahtopäät voisivat olla vähän laadukkaamman näköisiä.
179. Koko peli ja koko selain jäätyy: pelissä on varmaan jokin bugi, joka kuormittaa aivan mahdottomasti. Aja pienet testit.
180. Sen jälkeen tee ukolle kunnon lyönti- ja puolustusliikkeet, jotta päästään kehittämään itse pelattavuutta: ilman työkalua nyrkeillä lyöminen on vähän nyrkkeilytyyppistä, ja puolustuksessa kaveri nostaa kädet kasvojen eteen ja yrittää epätoivoisesti suojautua millä pystyy.
181. Blokatessa kädet jäävät erikoisesti ristiin eteen. Muutenkin blokkausasento on luonnoton, kädet tärisevät koko ajan ja nivelet venyvät mahdottomiin suuntiin.
182. Lyönnin pitää olla nopea liike, eikä se saa lyödä vuorotellen kummallakin kädellä. Isku tulee kerran toisella kädellä, ja on 50/50, kummalla kädellä ukko päättää tirvaista vihollista tai asiaa. Suojaus on muuten oikean näköinen, mutta siitä pitää tehdä jykevämpi ja vähemmän nynnymäinen: pää ei saa olla kenossa eikä ukko saa suojautua taaksepäin, vaan hän tuo kädet vähän eteen suojaksi.
183. Suojatessa kädet tekevät alussa nopeasti jonkin ihmeen räpsyvän liikkeen. Puolustaessa jalkojen pitää olla vähän leveämmällä ja tukevasti, ja hengityksen pitää olla huomattavissa.
184. Lyömisen ja suojaamisen animaatiot ovat aivan liian vikkeliä, ja nyrkkeilyasento on päällä liian pitkään. Sen saa jäädä vain hetkeksi iskun jälkeen ja häivyttyä sitten pois.
185. Kun puolustusasennon laittaa pois, animaatio tökkää vähän johonkin. Lyömisanimaatio ja -liike ovat muuten hyviä, mutta kropan pitäisi joustaa enemmän, jotta näyttää, että ukko oikeasti lyö voimalla.
186. Blokkausanimaatio saa olla hitusen vikkelämpi. Lyödessä polvien jousto näyttää nyt hölmöltä, kun polvi vain vähän heilahtaa: tee ne nyt kunnolla.
187. Kirveelle laadukas mutta low poly 3D-malli ja hieno pikselitaidetekstuuri sekä oikea, raaka heilautusanimaatio. Lisäksi kaikki animaatioyhdistelmät (esimerkiksi hyppy ja lyönti, hyppy ja puolustus) pitää miettiä läpi ja tehdä sulaviksi, etteivät liikkeet mene bugiin tai ole epäloogisia. Tarkennukset: tekstuuri siistimmäksi ja tarkemmaksi; terä ei saa olla mukulakiveä; pelin ensimmäinen kirves ei voi olla noin siisti, vaan sen pitää olla karkea, nopeasti paksummasta risusta ja kivestä kyhätty: kivi lyöty puun väliin ja narua ympäri.
188. Joistakin kaatuneista puunrungoista näkee läpi. Kirvesanimaatio on omituinen ja liian kevyt: kirvestä käytetään kahdella kädellä.
189. Kirveeniskussa kädet ovat aivan erikoisesti taittuneena, ja muutenkin animaatio on aivan liian vikkelä ja terävä.
190. Animaatio on tosi hyvä, mutta (johtunee ukon mallista) olkapää- ja kainaloalue menee aina niin ohueksi, kun käsi kääntyy eteenpäin: se taittuu siitä erikoisesti läpi.
191. Olkapäät menevät edelleen tosi ohuiksi, ja niissä on edelleen kolo. Kirveeniskun liikerata on muuten ok, mutta kädet taipuvat luonnottomiin asentoihin ja ranteet menevät jotenkin kieroon.
192. Alkukantaiselle nuijalle hieno mutta simppeli 3D-malli tyylikkäällä pikselitaiteella. Inventaariossa ja pikavalikossa EI saa olla piirrettyjä pikselikuvia esineistä, vaan renderöinti esineen oikeasta 3D-mallista. Kun hiiri menee esineen päälle, sivussa järkevässä paikassa lukee esineen nimi, lyhyt tieto (esim. kivikirves: "Alkukantainen, mutta ajaa asiansa") ja kaikki speksit: hyökkäysvoima, kestävyys, tehokkuus ja niin edelleen.
193. Eläimet juoksevat pakoon aivan liian lujaa ja suoraa viivaa ja jäävät jumiin esteisiin. Säikkymiseen ei vaikuta mitenkään hiipimisen nopeus tai esteiden takana piilossa oleminen. Koodaa eläimille kunnon käyttäytymismekanismit, jotta ne toimivat luontaisesti: ota aluksi netistä selvää hirven ja peuran käyttäytymisestä.
194. Kartasta tarkempi (pikselinen kyllä, mutta tarkempi) ja koko kartan käyttöliittymä uusiksi tyylikkäämmäksi. Löytämätön alue paperipohjalle, ja tyhjällä pohjalla on hienoja efektejä kuten muinaisissa kartoissa: pikselitaidepiirroksia, esim. merillä tursaita, maalla kuusia ja riimuja. Koristeiden pitää korreloida sen kanssa, mitä siellä oikeasti on, jotta ne antavat pelaajalle vihiä. Lisää karttamerkkejä (esim. kodin symboli, ruksi, erivärisiä palloja), merkin värin voi valita, ja oma nimi säilyy.
195. Kartta voisi olla vielä kaksi kertaa tarkempi. Pergamentin merkinnät eivät saa olla noin pikselitaidetta ja liian selkeitä: symbolien pitää olla hienoja ja teemaan sopivia, ei välttämättä pikselitaidetta. Sama kompassille. Mallina vanha kartta (Carta Marina), jossa on ihmeellisiä hirviöitä ja pieniä merkkejä.
196. Kartta on jäänyt liikaa jumiin 90-luvun pikselitaideteemaan. Kartasta pitää tehdä menun tai repun kaltainen: tosi laadukas ja hieno, mutta maustettu sopivalla määrällä pikselitaidetta. Karttamerkit voisivat olla geneerisiä muinaissuomalaisia tai skandinaavisia riimuja ja symboleita, himmeinä, etteivät ne hypi liikaa silmille. Siellä täällä hieno piirros tursaasta.
197. Pelaajan kuvake kartalla ei saa olla tuollainen pikselikasa: keksi siihen jotain fiksua.
198. Kartta-ikkuna hienomman näköiseksi samaa siistiä tyyliä kuin valikossa ja repussa: pikselitaidetta ja hienoja, tunnelmallisia elementtejä. Lisäksi aina kun M:llä avaa kartan, se aukeaa vanhasta paperirullasta, ja sitten itse sisältö häivytetään kartalle pikaisesti mutta pehmeästi.
199. Kun painaa M, peli menee pauselle: mikä ongelma?
200. Kartasta pois: koko oikeanpuoleinen ikkuna (siinä ei ole mitään hyödyllistä, merkit näkyvät kartalla) ja teksti "Sarajan kartta". Pergamentin piirroksia saa hieman keventää. Kartan sulkemiseen nopea, napakka animaatio (esim. menee alas tai kääritään takaisin), ettei se ole töksähtävä. Pelaajan ikoni hienommaksi: esim. hieman pikselinen pelaajan yläkropan tai pään siluetti, jossa on Google Mapsin tyyliin hehkuva alue siihen suuntaan, johon pelaaja katsoo.
201. Pelaajan ikoni on ruma: tee vain pieni perusosoitin. Kaikki merkinnät ja piirrokset pois pergamentilta. Korjaa kirveellä hakkaamisen animaatio, kun ranteet ja olkapäät venyvät aivan erikoisesti lyödessä. Nyrkkeilyn animaatiota saa hidastaa vähän, se on aavistuksen liian nopea.
202. Miksi kädet menevät heti pään läpi ja taittuvat miten sattuu? Tee nyt kunnon kirveenhakkuuanimaatiot. Ja miksei repussa ja pikavalikossa ole kirveellä ja esineillä ikonina 3D-renderöityä mallia, kun halusin niin? Nehän näyttävät pikselitaiteelta, ei näin.
203. Animaatio on luonnoton, ja kädet taipuvat oudosti sekä lävistävät kehon. Nyt tarkkuutta, oikeasti.
204. Nyt alkaa olla oikein. Ainoa enää, että käsi tai ranne taittuu jotenkin luonnottomasti. Vaihtelun vuoksi kirveellä hakatessa puoli saisi vaihtua satunnaisesti, eli huitaiseeko ukko vasemmalta vai oikealta olalta, ettei se ole niin tympeän näköinen.
205. Vieläkin kädet menevät aivan solmuun lyödessä, miksi?
206. Kirveen huitaisua voisi hieman nopeuttaa. Kirves on nimenomaan puunhakkuutyökalu: se soveltuu taisteluunkin, mutta on hidas. Kaikkiin työkaluihin ja nyrkkiin: kun hiiren vasenta pitää pohjassa, lyöntejä tulee perätysten niin kauan kuin kestävyys riittää (ei kombotusta, vain lyöntiliike perätysten). Joillekin aseille tulee myöhemmin kombotus.
207. Kun hahmo lyö vasemmalta oikealle, käsi vääntyy luonnottomasti aivan mutkalle, vaikka oikeanpuoleisessa iskussa kaikki toimii hyvin. Korjaa se.
208. Sarajan logoteksti PNG-muodossa promoja varten.
209. Latausnäytössä pyörivä ikoni kuvana perusasennossa, ja mikä fontti pelissä on käytössä.
210. Pane muistiin ja Sarajan GitHubiin: leveämpi kuva on Sarajan virallinen banneri, ja neliönmuotoinen on pelin ikoni työpöydälle, kun pelistä joskus tehdään asennettava sovellus.
211. Kirveen käyttö ja nyrkkeily kuluttavat liian vähän kestävyyttä, se riittää lähes ikuisesti. Punnitse, paljonko mikäkin vie: esim. suojaaminen ei vie, ennen kuin joku lyö sinua, nyrkkeily vie jonkin verran ja kirveellä huitominen paljon. Kirveellä lyödessä ja nyrkkeillessä ukko saisi olla vähän "raskaampi": jalat aavistuksen leveämmässä asennossa ja polvet hieman joustossa, etteivät jalat ole aina tikkusuorina. Tarkista myös, että ruokasysteemi toimii niin, että mitä enemmän syö, sitä enemmän kestävyyttä tulee kaiken kaikkiaan.
212. Saako ruokaikonit vähän fiksummin palkkien päälle? Muutenkin ruoka- ja elinvoimasysteemi ei tunnu luontevalta: reworkataan se Valheimin tai Minecraftin tyyliin (tai miten vastaavissa peleissä on toteutettu). Tehdään yhdessä: kysele minulta hyväksyntää ja sitä, miten haluan asiat, mutta saat itsekin ideoida. (Codex tekee samaan aikaan muutoksia repoon, älä säikähdä.)
    - Valinnat: yhdistelmämalli (nälkäpalkki + ruokabonukset), nälkäisenä heikkous (ei kuolemaa), paraneminen kylläisyydestä, nälkäpalkki pikseleinä, tyhjenee noin 20 minuutissa.
    - Elinvoima ilman ruokaa 50, ja palkki on silloin täynnä. Ruoka pidentää palkkia fyysisesti eikä jätä sitä vajaaksi; sama kestävyydelle.
    - Marjat antavat kestävyysbonuksen, paisti elinvoimabonuksen, ja sieni parantaa heti.
    - Kolmas bonus ("nälkä ei tule niin helposti") on paistin ominaisuus: paisti sulaa hitaasti. Märkyys poistuu nuotion valossa (lisätään myöhemmin).
213. On typerää, että palkit ovat nyt eri mittaisia. Uusi nälkäpalkki on ohuempi kuin muut, ja pyöreät ikonit ovat aivan erikokoisia. Ratkaistaan palkkihomma niin, etteivät ne ole eri mittaisia.
    - Valinta: bonusosa palkin sisällä. Palkit ovat aina saman mittaisia, ja ruokabonus näkyy palkin lopussa kultareunaisena osana, jonka alussa on lovi.
214. Laajenna devtoolseja niin, että saan kaikki esineet ja ruoat itselleni yms., niin testaaminen helpottuu.
215. Enintään 3 ruoka-ainetta voi vaikuttaa samaan aikaan. Saman tyypin ruokia (esim. lakka, mustikka ja vadelma) voi syödä, mutta samaa ruokaa vain kerran.
216. Taistelussa, kun elinvoima on vähissä ja tarvitset kestävyyttä, täysi vatsa ei saa estää syömistä. Nälkäpalkki pidetään, mutta syödä voi aina, kun ruokapaikka on vapaana.
217. Tee vasarasta kunnollinen, rakentajaystävällinen rakennustila Valheimin hirsirakennustyylillä ja pelin nykyisellä GUI-tyylillä. Hiiren rulla kiertää palaa, vasen asettaa ja oikea purkaa. Keskity rakennustilan toimivuuteen; älä muuta muuta aihetta, lisää uusia materiaaleja tai tee uusia assetteja.
218. Päivitä README:n pelauslinkki osoittamaan ajantasaiseen Saraja-repon buildiin, ei vanhaan versioon. Jatkossa anna buildin jälkeen toimiva, suoraan testattava pelilinkki.
219. Tee rakennustilasta odotettu kunnollinen overhaul ja keskity rakennuselementtiin. Älä muuta aiheen ulkopuolisia asioita tai tee uusia materiaaleja tai muita uusia pelimateriaaleja. Uudista rakennusvalikon UI pelin nykyiseen tyyliin sopivaksi ja tee rakentamisesta selkeää sekä rakentajaystävällistä. Hiiren rulla kiertää rakennuspalaa, vasen hiiren painike asettaa, oikea hiiren painike avaa rakennusvalikon eikä pura. Purkamiseen tarvitaan muu toimiva komento. Korjaa aiempi tilanne, jossa rullakierto ei toiminut.
220. Rakennuskierto ei edelleenkään toimi rullasta eikä R-kirjaimesta; korjaa se niin, että rulla kiertää varmasti. Lisää näkyvät napsautusasetukset. Rakenna myös oikea rakennustekniikka: tuenta, kantavuus ja kuormitus, niin että esimerkiksi liian korkea seinäpino ei jää seisomaan. Keskity rakennusjärjestelmään.
217. Tee koko rakennus-GUI tosi fiksuksi: rakennusfysiikat ja hienoudet (rullasta kierto, vasemmalla asetus) ja napsautusasetukset. Älä tee vielä uusia paloja, vaan tee rakennusfysiikat ja tuntuma hyviksi ja valmiiksi. Pitäisikö olla Valheimin tyyliin niin, että ilman tukia rakennettu ei kestä? (Codexin edellinen versio ei ollut toimiva.)
218. Rakennus-UI siistimmäksi ja "insinöörimäisemmäksi", koska rakentamiseen halutaan panostaa paljon. Sama henki kuin pelin muissa käyttöliittymissä, mutta enemmän suomalaista kansanuskoa eikä sloppia. Nimet paremmiksi, esim. koko jutun nimeksi "Rakentaminen" eikä "Rakennuspaja".
219. Mittakuvien kohdalle pieni valitsin, jolla saa näkyviin joko mittakuvat tai pyörivän 3D-mallin valitusta rakennuspalasta. Jokaiselle asialle speksit ja kuvaus, esim. perus puupylväs: "puupylväs, joka ajaa asiansa. Turha kuitenkaan odottaa pitkää käyttöikää". Speksit siitä, paljonko pala kantaa painoa (vaikuttaa suoraan siihen, miten erikoisia ja korkeita rakennelmia sillä voi tehdä), sään kesto ja vielä jotain. Tarvittavat materiaalit vihreällä tai punaisella sen mukaan, onko materiaalia tarpeeksi, esim. "puu [52/2]".
    - Myöhemmin (ei vielä): puuosat voi tervata, mikä pidentää niiden elinkaarta.
220. Pohja eri puutyypeille (tekstuurit ja mallit saavat vielä olla yksinkertaisia). Perus- ja eu-kestävät puut ovat "paskapuuta", joka ei kestä kauaa; tervalla kyllästämällä lahoamista voi ehkä vähän estää. Oikein vanhoista petäjistä saa kunnon tukevaa puuta, josta tulevaisuudessa tehdään kunnon hirsiseiniä ja muita rakenteita. Tervaleppä, risut sekä kuusen, koivun ja männyn taimet antavat alkupelin pehmeää ja märkänevää puuta. Selvitä netistä puulajien todellinen kestävyys; entä koivu, eikö sen puu ole aika hyvää?
    - Valinnat: kolme laatua: Puu (perus, lyhyt elinkaari, ei kanna suuria rakennelmia eikä näytä erikoiselta), Ydinpuu (kestävä, kunnon hirsirakenteet) ja Jalopuu (hienoihin työkaluihin, huonekaluihin, koristeellisiin puuosiin ja seiniin). Palat vaativat tietyn puun. Askartelussa mikä puu vain käy. Lahoaminen tehdään myöhemmin tervauksen kanssa.
221. Missä järjestyksessä hommat tehdään? Parempia puutyyppejä ei varmaan saisi olla heti alkupelissä, mutta parempia työkaluja ei vielä ole. Ehdotettu järjestys:
    1. työkalutasot ja puiden lukitus;
    2. rautakausi: suomalmi, hiilimiilu, ahjo, rautakirves ja puukko;
    3. hirsirakentaminen ydinpuusta;
    4. lahoaminen ja tervanpoltto;
    5. tekstuurit ja mallit.
    - "Tee 1 heti."
222. Kelopuilla ei ole omaa puutyyppiä, vaan kelot antavat kaadettaessa ydinpuuta (näin oli jo).
223. Yhdestä puusta pitää saada enemmän materiaalia. Suuresta hongasta ja kuusesta saa paljon puuta, pienistä puista aika vähän, mutta puun hankkiminen ei saa mennä hankalaksi. Esim. isosta männystä 15 puupalaa, tervalepästä 4 tai 5 vaihdellen, kitukasvuisesta suopuusta yksi. Kun kaataa koivun tai männyn, ydin- tai jalopuun lisäksi saa muutaman palan tavallista puuta.
224. Puu ei saa hävitä kahdesta iskusta, vaan jokaiselle puulle järkevä kestävyys. Pienimmät suopuut kaatuvat kivikirveellä parista iskusta, muita saa hakata useaan kertaan. Pelkillä nyrkeillä ei voi hakata puuta, paitsi taimia ja pieniä suopuita: alkupelissä puuta saa ennen kirvestä vain keräämällä risuja ja hakkaamalla taimia nyrkein. Isoja puita voi nyrkittää, mutta vahinko on niin pieni, ettei niitä käytännössä saa kaatumaan.
225. Taimen kestoa ylös, niin että siihenkin menee kivikirveellä 2 iskua. Ideoita, mitä vielä tehtäisiin.
226. Arkulle käyttöliittymä samaan tyyliin kuin muut ikkunat ja fiksu paikkamäärä, jotta siitä on hyötyä.
    - "Ei siihen yhteyteen, vaan oma ikkuna, kun avaa kirstun!"
227. Kirstunäkymässä reppu- ja kirstuikkunat päällekkäin. Talleta kaikki- ja Ota kaikki -nappeja ei tarvita, kun pikasiirto hoituu Shiftillä. Hiiren oikea ottaa automaattisesti puolet, ja Ctrl + hiiren vasen on manuaalinen: saa valita, montako kappaletta ottaa. Ota kaikki -toiminnolle kuitenkin oma pieni nappi jossain nurkassa.
