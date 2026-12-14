"""Valikon taustakuvien terävöinti (python3 tools/menu_art.py).

Lähdekuvat (assets/menu/lahde/) ovat pikselitaidetta, joka on jo valmiiksi suurennettu (2x ja 4x) ja sen jälkeen
pakattu ja pehmennetty: selain venytti ne vielä 2-3-kertaisiksi, joten tulos oli sumea. Tämä skripti
  1. etsii pikseliruudukon jakson ja vaiheen (gradienttienergia ruudukon reunoilla),
  2. palauttaa alkuperäisen resoluution: lohkon mediaani (pakkauskohina ja reunojen sumeus pois);
     kuva, jossa ei ole säännöllistä ruudukkoa, terävöidään kevyesti täydellä resoluutiolla,
  3. suurentaa lähimmän naapurin menetelmällä niin, että kuva on vähintään 2600 px leveä,
joten selain vain pienentää hieman, ja pikselit pysyvät terävinä myös hitaassa zoomissa.
"""
import os
import shutil
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SRC = os.path.join(ROOT, 'assets', 'menu', 'lahde')
OUT = os.path.join(ROOT, 'assets', 'menu')
# (lähde, kohde, ruudukko px; 1 = täysi resoluutio + kevyt terävöinti; 0 = alkuperäinen sellaisenaan)
# v0.30.8: käyttäjän mukaan terävöinti pilasi kuvat -> molemmat käytetään alkuperäisinä.
JOBS = [('korven_nuotio_lahde.webp', 'korven_nuotio.webp', 0), ('sammon_ryosto_lahde.webp', 'sammon_ryosto.webp', 0),
        ('kanteleen_soitto_lahde.webp', 'kanteleen_soitto.webp', 0),
        ('ukko_ylijumala_lahde.webp', 'ukko_ylijumala.webp', 0),
        ('vainamoisen_lahto_lahde.webp', 'vainamoisen_lahto.webp', 0)]


def phase(gray, p, axis):
    g = np.abs(np.diff(gray, axis=axis)).mean(1 - axis)
    return int(np.argmax([g[o::p].sum() for o in range(p)]))   # reunat osuvat indekseihin o, o+p, ...


for src, dst, p in JOBS:
    if p == 0:
        shutil.copyfile(os.path.join(SRC, src), os.path.join(OUT, dst))
        print(f'{dst}: alkuperäinen sellaisenaan')
        continue
    if p == 1:
        img = Image.open(os.path.join(SRC, src)).convert('RGB').filter(ImageFilter.UnsharpMask(radius=1.4, percent=70, threshold=2))
        w, h = img.size
        k = int(np.ceil(2600 / w))
        img.resize((w * k, h * k), Image.NEAREST).save(os.path.join(OUT, dst), 'WEBP', quality=90, method=6)
        print(f'{dst}: ei ruudukkoa, terävöinti {w}x{h} -> {w * k}x{h * k}, {os.path.getsize(os.path.join(OUT, dst)) // 1024} KB')
        continue
    im = np.asarray(Image.open(os.path.join(SRC, src)).convert('RGB')).astype(np.float32)
    gray = im.mean(2)
    ox, oy = (phase(gray, p, 1) + 1) % p, (phase(gray, p, 0) + 1) % p
    h, w = (im.shape[0] - oy) // p, (im.shape[1] - ox) // p
    blk = im[oy:oy + h * p, ox:ox + w * p].reshape(h, p, w, p, 3).transpose(0, 2, 1, 3, 4).reshape(h, w, p * p, 3)
    small = np.median(blk, axis=2).clip(0, 255).astype(np.uint8)
    k = int(np.ceil(2600 / w))
    big = Image.fromarray(small).resize((w * k, h * k), Image.NEAREST)
    big.save(os.path.join(OUT, dst), 'WEBP', quality=90, method=6)
    print(f'{dst}: ruudukko {p} px (vaihe {ox},{oy}) -> alkuperäinen {w}x{h} -> {w * k}x{h * k}, {os.path.getsize(os.path.join(OUT, dst)) // 1024} KB')
