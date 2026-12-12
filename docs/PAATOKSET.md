# Päätökset ja avoimet kysymykset

## Tehdyt päätökset
| Päivä | Päätös | Perustelu |
|---|---|---|
| 2026-12-12 | Teema: muinaissuomalainen mytologia | Käyttäjän toive |
| 2026-12-12 | Tyyli: pikselitekstuurit + moderni valaistus (Valheim-henki) | Käyttäjän toive |
| 2026-12-12 | **Pelimoottori: Unreal Engine 5, C++-projekti (Third Person -pohja)** | Tunnelmagrafiikka (Lumen, volumetrinen sumu, Niagara) on pelin ydin; käyttäjä kokee Unrealin helpoksi, Godot oli hankala. C++ on tekstiä → Claude kirjoittaa logiikan. Riskit: raskas kone, käännösympäristö, Claude ei voi ajaa peliä itse. |
| 2026-12-12 | Binääriassetit Git LFS:llä | Unrealin .uasset/.umap ovat isoja binäärejä. Huom: GitHubin ilmainen LFS-kiintiö on pieni. |
| 2026-12-12 | **Työtapa: Claude tekee myös editorisisällön koodilla** – C++ + editorin Python-skriptit (`Content/Python/`, `init_unreal.py` ajetaan editorin käynnistyessä). Käyttäjä vain pullaa ja käynnistää editorin uudelleen. | Käyttäjän aiempi kokemus kahdesta Unreal-pelistä; käsin tehtävä editorityö minimiin. |
| 2026-12-12 | Testimaasto: proseduraalinen low-poly-maasto (`ATerrainGenerator`, ProceduralMeshComponent, flat shading + vertex-värit) eikä Unrealin Landscape | Low-poly-tyyli, täysin koodilla hallittava, pohja myöhemmälle proseduraaliselle maailmalle. |
| 2026-12-12 | Dokumentaatio suomeksi, koodi englanniksi | Selkeys, alan käytäntö |

## Avoimet kysymykset
- **Työympäristö:** ensimmäinen istunto ajettiin pilvessä → muutokset kulkivat GitHubin kautta. Suositus: jatkossa Claude Code käyttäjän omalla koneella (repo-kansio paikallisesti), jolloin Claude muokkaa tiedostoja suoraan ja voi myös kääntää projektin ja lukea lokit itse. GitHub jää varmuuskopioksi.
- Kuvakulma: kolmas persoona (kuten Valheim) vai jokin muu?
- Yksinpeli vai myös moninpeli (co-op)?
- Maailma: proseduraalisesti generoitu vai käsin tehty?
- Laajuus ja ensimmäisen demon tavoite?

## Historia: moottorivertailu (2026-12-12)
- **Selain (Three.js):** nopein aloittaa, Claude voi testata itse. Optimoituna (chunkit,
  instanssointi, LOD) low-poly pyörii sujuvasti, mutta volumetrinen valo/usva/vesi jää
  selvästi Unrealin alle.
- **Godot 4:** ensin suositeltu (tekstipohjaiset tiedostot), mutta **hylätty** – käyttäjän
  aiempi kokemus: hankala käyttää Clauden kanssa.
- **Unreal 5 → valittu.** Low-poly Blender-mallit + pixel art -tekstuurit toimivat
  (Texture Group 2D Pixels / Filter Nearest, NoMipmaps, UserInterface2D). Paras valmis
  tunnelmagrafiikka. Blueprintit/assetit binäärejä → editorityö käyttäjälle, C++ Claudelle.
- Oikeaa nestesimulaatiota ei tavoitella: vesi tehdään näyttävästi shadereilla + efekteillä.
