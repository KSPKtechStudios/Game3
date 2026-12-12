"""Pikseliskin fotoskannatulle hahmomallille (Renderpeople "Nathan").

Ajo: python3 tools/rp_pixelskin.py <tex-kansio> <ulostulo.png> [sijaintikartta.npy] [koko] [värit]
Sijaintikartta tehdään Blenderillä: tools/blender/rp_posmap.py (kasvojen parta, kulmat ja silmäkuopat).
Lähdetiedostot (FBX, tekstuurit) EIVÄT ole repossa lisenssisyistä; ne annetaan polkuna.

Vaiheet:
 1. Uudelleenväritys aikakauteen sopivaksi:
    - paita (mask01) -> pellava
    - farkut (mask02) -> villahousut
    - kengät (iso tumma alue) -> nahka; tavaramerkkimäiset raidat häviävät
    - tummat hiukset ja parta -> vaaleat
 2. UV-saarten ulkopuoli täytetään saarten väreillä (ei tummia saumoja pienennettäessä).
 3. Valheim-tyylinen pikselöinti: vaatteissa isot pikselit, iho sileä; 128x128, 24 väriä.
"""
import sys
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
args = sys.argv[3:]
posmap = args.pop(0) if args and args[0].endswith('.npy') else None
N = 1024
pre = src.rstrip('/') + '/rp_nathan_animated_003_'
dif = np.asarray(Image.open(pre + 'dif.jpg').convert('RGB').resize((N, N), Image.BOX)).astype(np.float32) / 255
shirt = np.asarray(Image.open(pre + 'mask01.jpg').convert('L').resize((N, N), Image.BOX)) > 128
jeans = np.asarray(Image.open(pre + 'mask02.jpg').convert('L').resize((N, N), Image.BOX)) > 128

r, g, b = dif[..., 0], dif[..., 1], dif[..., 2]
mx, mn = dif.max(-1), dif.min(-1)
v = mx
s = (mx - mn) / (mx + 1e-6)
d = mx - mn + 1e-6
h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
lum = dif @ np.array([0.3, 0.59, 0.11], np.float32)


def grow(m, n):   # dilataatio n pikseliä (max-suodin siirroilla)
    o = m.copy()
    for _ in range(n):
        o = o | np.roll(o, 1, 0) | np.roll(o, -1, 0) | np.roll(o, 1, 1) | np.roll(o, -1, 1)
    return o


def shrink(m, n):
    return ~grow(~m, n)


# Maskit ovat hieman saaria pienemmät: kasvatetaan värin perusteella (vaaleansininen paita, sininen farkku)
shirt = shirt | (grow(shirt, 10) & (h > 185) & (h < 235) & (s < 0.4) & (v > 0.45))
jeans = jeans | (grow(jeans, 10) & ~shirt & (h > 195) & (h < 235) & (s > 0.15) & (v > 0.18) & (v < 0.75))
bg = (~shirt) & (~jeans) & (h > 200) & (h < 245) & (s > 0.2) & (v > 0.1) & (v < 0.42)
rest = ~shirt & ~jeans & ~bg
dark = rest & (v < 0.2) & (s < 0.2)      # kengät ovat lähes harmaan mustia; hiukset ruskeampia
shoes = grow(shrink(dark, 3), 16) & rest            # isot tummat alueet = kengät (pupillit yms. karsiutuvat)
shoes = shoes | (grow(shoes, 14) & rest & (s < 0.18) & (v > 0.5))   # kenkien valkoiset raidat ja reunat nahaksi
hair = rest & ~shoes & (h > 5) & (h < 50) & (s > 0.18) & (v < 0.38)

o = dif.copy()
# Iho sileäksi (valokuvan läiskät pois) ja tummat partasänget/kulmat selkeäksi ruskeaksi
skin = rest & ~shoes & ~hair & (h < 45) & (s > 0.18) & (v > 0.32)
if skin.any():
    from PIL import ImageFilter as _F
    sm = np.asarray(Image.fromarray((dif * 255).astype(np.uint8)).filter(_F.GaussianBlur(6))).astype(np.float32) / 255
    o[skin] = sm[skin] * 0.7 + dif[skin] * 0.3
beard = rest & ~shoes & ~skin & grow(skin, 4) & (v < 0.45)
o[beard] = np.array([0.42, 0.28, 0.17], np.float32) * np.clip(0.8 + lum[beard], 0.8, 1.2)[:, None]
# Paita -> paljas iho (paidan laskokset pehmeänä varjostuksena), farkut -> alkukantaiset nahkahousut
skin0 = rest & (h < 40) & (s > 0.2) & (v > 0.45) & ~grow(jeans, 2)
skin_col = (dif[skin0].mean(0) if skin0.any() else np.array([0.82, 0.6, 0.46], np.float32)) * 0.4 + np.array([0.88, 0.66, 0.5], np.float32) * 0.6   # lämmin, vaalea iho
from PIL import ImageFilter as _F0
lumb = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(_F0.GaussianBlur(10))).astype(np.float32) / 255
o[shirt] = skin_col * np.clip(0.88 + (lumb[shirt] - lumb[shirt].mean()) * 0.9, 0.72, 1.12)[:, None]
# Kasvojen ja käsien iho samaan sävyyn kuin vartalo (valokuvan rusketus teki päästä tumman), muodot varjostuksena
if skin.any():
    o[skin] = skin_col * np.clip(0.95 + (lumb[skin] - lumb[skin].mean()) * 1.1, 0.7, 1.15)[:, None]
hide = np.array([0.30, 0.24, 0.18], np.float32)   # tumma harmaanruskea nahka erottuu ihosta
o[jeans] = hide * np.clip(lum[jeans] / 0.33, 0.55, 1.35)[:, None]
lea = np.array([0.36, 0.22, 0.12], np.float32)
o[shoes] = lea * (0.85 + 0.2 * np.clip(lum[shoes], 0, 1))[:, None]   # tasainen nahka: raidat häviävät
blond = np.array([0.74, 0.56, 0.28], np.float32)
o[hair] = blond * np.clip(0.55 + lum[hair] * 2.2, 0.5, 1.25)[:, None]

# 1b. Valheim-tyyliset kasvot: tuuhea parta ja viikset (peittää hymyn), paksut kulmat ja syvät silmäkuopat.
#     Alueet määritetään 3D-sijainnin mukaan (x sivulle, y taakse, z ylös; kasvot -y-suuntaan).
beardm = np.zeros(bg.shape, bool)
if posmap:
    P = np.load(posmap)
    if P.shape[0] != N:
        P = np.stack([np.asarray(Image.fromarray(P[..., i]).resize((N, N), Image.NEAREST)) for i in range(3)], -1)
    ok = np.isfinite(P[..., 0]) & ~bg
    X, Y, Z = (np.nan_to_num(P[..., i], nan=9.0) for i in range(3))
    ax_ = np.abs(X)
    def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
    headm = ok & (ax_ < 0.11) & (Z > 1.55) & (Z < 1.9)
    top = 1.664 + 0.04 * ss(0.022, 0.062, ax_) + 0.02 * ss(-0.04, -0.01, Y)      # viikset nenän alla, poskiparta ja pulisongit
    low = np.where(Y < -0.04, 1.565, 1.6)                                          # parta roikkuu leuan alle
    nose = (Y < -0.127) & (Z > 1.652) & (ax_ < 0.02)
    beardm = headm & (Y < 0.005) & (Z < top) & (Z > low) & ~nose
    rng0 = np.random.default_rng(3)
    tuft = np.asarray(Image.fromarray((rng0.random((N // 12, N // 12)) * 255).astype(np.uint8)).resize((N, N), Image.BILINEAR)) / 255
    bcol = np.array([0.34, 0.21, 0.1], np.float32)   # tumma ruskea, erottuu selvästi ihosta
    o[beardm] = bcol * (0.72 + 0.4 * tuft[beardm])[:, None] * np.clip(0.75 + lum[beardm], 0.85, 1.1)[:, None]
    lips = beardm & ((h < 18) | (h > 340)) & (s > 0.3) & (Z > 1.615) & (Z < 1.65) & (ax_ < 0.028)
    o[lips] = bcol * 0.7                                                           # suu jää tummaksi raoksi parran keskelle
    arch = 1.73 + 0.008 * (1 - ss(0.0, 0.05, np.abs(ax_ - 0.035)))
    brow = headm & (Y < -0.055) & (ax_ > 0.008) & (ax_ < 0.064) & (Z > arch - 0.006) & (Z < arch + 0.016)
    o[brow] = np.array([0.32, 0.2, 0.1], np.float32) * (0.8 + 0.3 * tuft[brow])[:, None]
    sock = headm & (Y < -0.06) & (ax_ > 0.01) & (ax_ < 0.06) & (Z > 1.69) & (Z < arch - 0.006) & ~brow
    o[sock] *= (0.62 + 0.2 * ss(1.69, 1.705, Z[sock]))[:, None]                      # kulmien varjo: tuimempi katse
    beardm = beardm & ~lips

# 2. Täytetään tausta saarten väreillä (reunat eivät tummu pienennettäessä)
known = ~bg
o[bg] = 0
for _ in range(40):
    acc = np.zeros_like(o); cnt = np.zeros(known.shape, np.float32)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        k = np.roll(known, (dy, dx), (0, 1))
        acc += np.roll(o, (dy, dx), (0, 1)) * k[..., None]
        cnt += k
    fill = (~known) & (cnt > 0)
    o[fill] = acc[fill] / cnt[fill][:, None]
    known = known | fill

# 3. Pikselöinti Valheimin tapaan:
#    - vaatteet: isot, selvästi erottuvat pikselit (noin kolme kertaa karkeampi ruudukko) ja kevyt kudosvaihtelu
#    - iho ja kasvot: tasainen, sileä sävy (vähän yksityiskohtia), jotta valaistus tekee muodot
from PIL import ImageFilter
SIZE = int(args[0]) if len(args) > 0 else 128
COLORS = int(args[1]) if len(args) > 1 else 24
BLOCK = 3
full = Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8))
fine = np.asarray(full.resize((SIZE, SIZE), Image.BOX).filter(ImageFilter.GaussianBlur(0.45))).astype(np.float32)
coarse = np.asarray(full.resize((SIZE // BLOCK, SIZE // BLOCK), Image.BOX).resize((SIZE, SIZE), Image.NEAREST)).astype(np.float32)
rng = np.random.default_rng(7)
weave = rng.uniform(0.9, 1.08, (SIZE // BLOCK + 1, SIZE // BLOCK + 1)).repeat(BLOCK, 0).repeat(BLOCK, 1)[:SIZE, :SIZE]
cloth = np.asarray(Image.fromarray(((jeans | shoes | beardm) * 255).astype(np.uint8)).resize((SIZE, SIZE), Image.NEAREST)) > 127   # paljas iho sileänä
outp = np.where(cloth[..., None], coarse * weave[..., None], fine)
img = Image.fromarray(np.clip(outp, 0, 255).astype(np.uint8))
img = img.quantize(colors=COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
img.save(out)
print('pikseliskin', out, img.size, 'paita', shirt.mean().round(3), 'housut', jeans.mean().round(3), 'kengät', shoes.mean().round(3), 'hiukset', hair.mean().round(3), 'parta', beardm.mean().round(4))
