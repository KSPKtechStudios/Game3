# Päätökset ja avoimet kysymykset

## Tehdyt päätökset
| Päivä | Päätös | Perustelu |
|---|---|---|
| 2026-12-12 | Teema: muinaissuomalainen mytologia | Käyttäjän toive |
| 2026-12-12 | Tyyli: pikselitekstuurit + moderni valaistus (Valheim-henki) | Käyttäjän toive |
| 2026-12-12 | Dokumentaatio suomeksi, koodi englanniksi | Selkeys, alan käytäntö |

## Avoimet kysymykset
- **Pelimoottori?** (vertailu 2026-12-12, käyttäjä kysyi selain vs. Unreal)
  - **Selain (Three.js):** nopein aloittaa, Claude voi ajaa ja testata itse, helppo jakaa.
    Heikkous: volumetrinen valo/usva ja vesi pitää rakentaa itse, suorituskyky rajallinen,
    iso open world -survival käy raskaaksi.
  - **Unreal 5:** paras valmis tunnelmagrafiikka (Lumen, volumetrinen sumu, Niagara-efektit,
    vesi). Heikkous: Blueprintit ja assetit ovat binääritiedostoja, joita Claude ei voi
    lukea eikä muokata → käyttäjä tekee editorityön itse. Raskas kone- ja oppimisvaatimus.
    Pikselityyli vaatii työtä (Unreal on viritetty fotorealismiin).
  - **Godot 4 (SUOSITUS):** volumetrinen sumu, valonsäteet, SDFGI/glow ja partikkelit
    valmiina; skenet (.tscn) ja koodi (GDScript) ovat tekstiä → Claude voi kirjoittaa
    lähes kaiken. Ilmainen, kevyt, pikselitekstuurit helppoja (nearest-suodatus).
    Heikkous: grafiikan katto matalampi kuin Unrealissa.
  - Huom: oikea nestesimulaatio on raskas kaikissa moottoreissa; Valheiminkin vesi on
    shader-efekti. Tavoitteena "näyttää elävältä", ei fysiikkasimulaatio.
- Kuvakulma: kolmas persoona (kuten Valheim) vai jokin muu?
- Yksinpeli vai myös moninpeli (co-op)?
- Maailma: proseduraalisesti generoitu vai käsin tehty?
- Laajuus ja ensimmäisen demon tavoite?
