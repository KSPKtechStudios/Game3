"""Pikseliskin fotoskannatulle hahmomallille (Renderpeople "Nathan"), versio 2: puhdas pikselitaide.

Ajo: python3 tools/rp_pixelskin.py <tex-kansio> <sijaintikartta.npy> <ulos.png> <maskit.npz> [silotettu-sijaintikartta.npy]
 - sijaintikartta tehdään Blenderillä: tools/blender/rp_posmap.py (jokaisen tekstuuripikselin 3D-paikka)
 - maskit.npz (paita, housut) menee mallin tekoon: paidan rypyt ja helmat silotetaan pois (make_rp_player.py)
Lähdetiedostot (FBX, tekstuurit) EIVÄT ole repossa lisenssisyistä; ne annetaan polkuna.

Valokuvasta käytetään vain kaksi asiaa: mikä alue on mitäkin (paita, farkut, kengät, iho) ja muotojen
pehmeä varjostus. Kaikki värit ja yksityiskohdat maalataan 3D-sijainnin perusteella rajatuilla paleteilla:
 - iho: lämmin perussävy, varjostus porrastettuna (pikselitaiteen sävyportaat)
 - kasvot: selkeät silmät, paksut kulmat, tuuhea parta ja viikset säikeineen, suun viiva
 - hiukset: ruskeat, säikeet taaksepäin
 - housut: villa, sivusaumat pistoineen, vyö ja pronssisolki, polvipaikat, säärissä kääreet ristinauhoineen
 - kengät: nahka, pohja ja nauhat
Koordinaatit (Blender, metreinä): x sivulle (+ = hahmon vasen), y taakse (kasvot -y), z ylös.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, posmap_path, out, masks_out = sys.argv[1:5]
SIZE = 512
posmap_final = sys.argv[5] if len(sys.argv) > 5 else None   # make_rp_player.py:n silotuksen jälkeinen sijaintikartta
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


def grow(m, n):
    o = m.copy()
    for _ in range(n):
        o = o | np.roll(o, 1, 0) | np.roll(o, -1, 0) | np.roll(o, 1, 1) | np.roll(o, -1, 1)
    return o


def shrink(m, n):
    return ~grow(~m, n)


# ---------- 1. Alueet valokuvasta ----------
shirt = shirt | (grow(shirt, 10) & (h > 185) & (h < 235) & (s < 0.4) & (v > 0.45))
jeans = jeans | (grow(jeans, 10) & ~shirt & (h > 195) & (h < 235) & (s > 0.15) & (v > 0.18) & (v < 0.75))
bg = (~shirt) & (~jeans) & (h > 200) & (h < 245) & (s > 0.2) & (v > 0.1) & (v < 0.42)
rest = ~shirt & ~jeans & ~bg
dark = rest & (v < 0.2) & (s < 0.2)
shoes = grow(shrink(dark, 3), 16) & rest
shoes = shoes | (grow(shoes, 14) & rest & (s < 0.18) & (v > 0.5))
P = np.load(posmap_path)
known = np.isfinite(P[..., 0]) & ~bg
np.savez_compressed(masks_out, shirt=shirt & known, jeans=jeans & known)


def blur(a, rad):
    return np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(rad))).astype(np.float32) / 255


lumb = blur(lum, 7)   # vain muodot, ei valokuvan kuvioita

# ---------- 2. Pienennys lopulliseen kokoon ----------
k = N // SIZE


def down_mask(m):   # enemmistö k x k -lohkossa
    return m.reshape(SIZE, k, SIZE, k).mean((1, 3)) > 0.5


def down_val(a):
    return a.reshape(SIZE, k, SIZE, k).mean((1, 3))


with np.errstate(invalid='ignore'):
    import warnings
    warnings.simplefilter('ignore')
    Ps = np.nanmean(P.reshape(SIZE, k, SIZE, k, 3), axis=(1, 3))
valid = np.isfinite(Ps[..., 0]) & ~down_mask(bg)
X, Y, Z = (np.nan_to_num(Ps[..., i], nan=9.0) for i in range(3))
AX = np.abs(X)
SG = np.where(X > 0, 1.0, -1.0)
SH, JE, SO = down_mask(shirt), down_mask(jeans), down_mask(shoes)
SO = SO & (np.nan_to_num(Ps[..., 2], nan=9.0) < 0.35)   # kengät vain maan lähellä (rannekellon tumma hihna tulkittiin kengäksi)
# Vyötärö korkeuden mukaan (maskien raja oli repaleinen): kaikki vyön yläreunan alapuolella on housua
_z0 = np.nan_to_num(Ps[..., 2], nan=9.0)
if posmap_final:   # vyölinja lopullisen (silotetun) muodon korkeuden mukaan -> suora myös selässä
    with np.errstate(invalid='ignore'):
        _pf = np.nanmean(np.load(posmap_final).reshape(SIZE, k, SIZE, k, 3), axis=(1, 3))
    _z0 = np.where(np.isfinite(_pf[..., 2]), _pf[..., 2], _z0)
ZMAX0 = float(np.percentile(_z0[JE & (_z0 < 1.3)], 99.5))
_waist = SH & (_z0 < ZMAX0 - 0.03) & (_z0 > 0.8)   # vain selvästi vyön alle roikkuva paidan helma; yläreuna = housujen oma reuna & (np.abs(np.nan_to_num(Ps[..., 0], nan=9.0)) < 0.25)
JE = JE | _waist
SH = SH & ~_waist
# Housujen yläreuna suoraksi: farkku- ja paitamaskit sekoittuivat värin perusteella (vaaleansininen/sininen), mikä
# teki reunasta sahalaitaisen; kaikki vyölinjan yläpuolella oleva vartalo on ihoa
_trim = JE & (_z0 > ZMAX0 - 0.004) & (_z0 < 1.3) & (np.abs(np.nan_to_num(Ps[..., 0], nan=9.0)) < 0.25)
JE = JE & ~_trim
SH = SH | _trim
if posmap_final:   # vartalon ja housujen korkeus lopullisesta muodosta (silotus siirsi paidan pintaa pystysuunnassa)
    Z = np.where((SH | JE) & np.isfinite(_pf[..., 2]) & (Z < 1.45), np.nan_to_num(_pf[..., 2], nan=9.0), Z)
L = down_val(lumb)
LF = down_val(blur(lum, 16))   # kasvoille vielä pehmeämpi muotovarjostus (ei valokuvan läiskiä)
rng = np.random.default_rng(11)
noise = rng.uniform(-1, 1, (SIZE, SIZE)).astype(np.float32)


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def shade(m, levels=(0.84, 0.92, 0.99, 1.04), src_=None):
    """Porrastettu varjostus alueen omasta kirkkaudesta (pikselitaiteen sävyportaat)."""
    l = (L if src_ is None else src_)[m]
    if l.size == 0:
        return np.ones(0, np.float32)
    lo, hi = np.percentile(l, 8), np.percentile(l, 92)
    t = np.clip((l - lo) / (hi - lo + 1e-6), 0, 0.999)
    return np.array(levels, np.float32)[(t * len(levels)).astype(int)]


o = np.zeros((SIZE, SIZE, 3), np.float32)


def paint(mask, col, sh=None, jit=0.025):
    m = mask & valid
    c = np.array(col, np.float32)
    f = sh(m) if callable(sh) else np.ones(int(m.sum()), np.float32)
    o[m] = c * (f * (1 + jit * noise[m]))[:, None]


head = valid & (AX < 0.11) & (Z > 1.55) & (Z < 1.92) & ~SH

# ---------- 3. Iho ----------
SKIN = (0.86, 0.63, 0.47)
SKIN_ARR = np.array(SKIN, np.float32)
paint(valid & ~JE & ~SO, SKIN, shade)

# Ihon elävyys: hento laaja-alainen sävyvaihtelu (punertavammat ja kalpeammat kohdat)
lowf = np.asarray(Image.fromarray((rng.random((SIZE // 16, SIZE // 16)) * 255).astype(np.uint8)).resize((SIZE, SIZE), Image.BICUBIC)).astype(np.float32) / 255
skin_m = valid & ~JE & ~SO
o[skin_m] *= (1 + (lowf[skin_m] - 0.5) * 0.07)[:, None]
o[skin_m, 0] *= 1 + (lowf[skin_m] - 0.5) * 0.04
# Lihakset (hennot, pehmeäreunaiset): sävy lasketaan jatkuvana kenttänä ja porrastetaan kolmeen tasoon
# (varjo / perus / valo), jolloin reunat ovat siistit pikselitaiteen sävyportaat eivätkä viivoja.
tor = SH & valid & (AX < 0.22) & (Z > 0.95) & (Z < 1.56)
front_t = tor & (Y < -0.03)
back_t = tor & (Y > 0.03)
mus = np.zeros((SIZE, SIZE), np.float32)
def gauss(d, w): return np.exp(-(d / w) ** 2)
# Vain leveitä, matalakontrastisia muotoja (2-4 cm): ei kapeita uurteita, jotka näyttivät kynällä piirretyiltä
pecl = 1.285 - 0.05 * (AX / 0.14) ** 2
mus += np.where(front_t & (AX < 0.16), -0.6 * gauss(Z - (pecl - 0.012), 0.022) + 0.45 * gauss(Z - (pecl + 0.04), 0.035), 0)
mus += np.where(front_t, -0.35 * gauss(AX, 0.018) * ss(1.02, 1.08, Z) * ss(1.3, 1.24, Z), 0)       # keskilinjan hento painauma
mus += np.where(front_t, 0.3 * gauss(AX - 0.032, 0.02) * gauss(Z - 1.14, 0.05), 0)                   # vatsalihasten kummut
mus += np.where(front_t, -0.45 * gauss(AX - 0.085, 0.022) * gauss(Z - 1.1, 0.08), 0)                 # kyljet
mus += np.where(back_t, -0.45 * gauss(AX, 0.014) * ss(1.0, 1.1, Z), 0)                               # selkärangan painauma
for sx in (1, -1):
    bx = X * sx
    mus += np.where(back_t & (bx > 0), 0.5 * gauss(bx - 0.095, 0.035) * gauss(Z - 1.41, 0.05), 0)    # lapaluiden valo
    mus += np.where(back_t & (bx > 0), -0.35 * gauss(bx - 0.05, 0.02) * gauss(Z - 1.4, 0.06), 0)     # lapaluiden ja rangan väli
    mus += np.where(back_t & (bx > 0), 0.3 * gauss(bx - 0.035, 0.02) * gauss(Z - 1.15, 0.09), 0)     # pitkät selkälihakset
lvl = np.where(mus < -0.28, 0.965, np.where(mus > 0.25, 1.02, 1.0))
o[tor] *= lvl[tor][:, None]

# Rinta: nännipihat ja nännit, napa (paidan alueen 3D-paikka vastaa rintakehän pintaa)
torso = SH & valid & (AX < 0.2) & (Z > 0.95) & (Z < 1.5)
for nx_ in (0.092, -0.092):
    rn = np.sqrt((X - nx_) ** 2 + (Z - 1.33) ** 2)
    front = torso & (Y < -0.06)
    paint(front & (rn < 0.0125), (0.7, 0.48, 0.39), None, 0.02)
    paint(front & (rn < 0.0055), (0.6, 0.38, 0.31), None, 0.0)
paint(torso & (Y < -0.06) & (AX < 0.008) & (np.abs(Z - 1.075) < 0.007), (0.52, 0.34, 0.26), None, 0.0)
# Karvoitus: harvat tummat pikselit rintakehän keskellä, navan alla (vatsakarvat) ja kyynärvarsissa
HAIRY = np.array((0.5, 0.34, 0.22), np.float32)
dots = rng.random((SIZE, SIZE))
chest_a = torso & (Y < -0.05) & (AX < 0.07) & (Z > 1.25) & (Z < 1.41)
o[chest_a & valid] *= (1 - 0.035 * (1 - ss(0.03, 0.07, AX[chest_a & valid])))[:, None]          # hento tummuus
short = (np.roll(dots, 1, 0) < 0.04) | (dots < 0.04)                                                   # lyhyet 2 px karvat
chest = chest_a & short & (AX < 0.055)
trail = torso & (Y < -0.05) & (AX < 0.01) & (Z > 0.99) & (Z < 1.15) & short
fore = valid & ~JE & ~SO & (AX > 0.42) & (AX < 0.66) & (Z > 1.45) & (dots < 0.012)
for mm in (chest, trail, fore):
    o[mm & valid] = o[mm & valid] * 0.78 + HAIRY * 0.22

# Rannekellon kohta (vasen ranne |x| 0,70-0,78): tasainen iho ilman valokuvan tummaa hihnaa
wrist = valid & ~JE & ~SO & (AX > 0.69) & (AX < 0.785) & (Z > 1.4) & (Z < 1.66)
nb_ = valid & ~JE & ~SO & (AX > 0.62) & (AX < 0.69) & (Z > 1.4) & (Z < 1.66)
wf = float(np.median((o[nb_] / SKIN_ARR).mean(-1))) if nb_.any() else 0.97
paint(wrist, SKIN_ARR * wf, None, 0.015)              # sama sävy kuin ympäröivä kyynärvarsi (ei erottuvaa rengasta)
# ---------- 4. Kasvot, tukka ja parta ----------
# Kasvojen iho: pehmeämpi varjostus ja tasaiset sävyportaat
face_skin = head & ~SH
paint(face_skin, SKIN, lambda m: shade(m, (0.88, 0.93, 0.97, 1.0, 1.03), LF), 0.012)
o[skin_m & head] *= (1 + (lowf[skin_m & head] - 0.5) * 0.07)[:, None]

# Hiuspaletti: viisi sävyä tummasta varjosta lämpimään valoreunaan (tukka ja parta samaa sävyä)
PAL = np.array([(0.19, 0.11, 0.06), (0.3, 0.18, 0.09), (0.43, 0.27, 0.13), (0.57, 0.37, 0.19), (0.71, 0.5, 0.27)], np.float32)
hrng = np.random.default_rng(5)
LOCK_PH = hrng.uniform(0, 2 * np.pi, 4096)


def locks(mask, u, v, width, seg, bias=0.0, dark=0):
    """Hiuskiehkurat pikselitaiteena. u = poikittain kasvusuuntaan (m), v = kasvusuuntaan (m).
    Jokainen kiehkura on oma nauhansa: reunoilla varjo, keskellä valo, joka aaltoilee pituussuunnassa;
    sisällä ohuet tummat suortuvat. Tulos porrastetaan viiteen paletin sävyyn."""
    m = mask & valid
    if not m.any():
        return
    uu, vv = u[m], v[m]
    li0 = np.floor(uu / width).astype(int)
    uu = uu + 0.25 * width * np.sin(vv / seg * 2.1 + LOCK_PH[li0 % 4096])           # kiehkurat kaartuvat
    li = np.floor(uu / width).astype(int)
    a = uu / width - li                                                               # 0..1 kiehkuran poikki
    ph = LOCK_PH[li % 4096]
    across = 1 - np.abs(a - 0.45) * 2.0                                               # keskeltä vaalea
    along = 0.5 + 0.5 * np.sin(vv / seg * 2 * np.pi + ph)                              # valo aaltoilee
    val = 0.15 + 0.55 * across * (0.55 + 0.45 * along) + bias
    strand = (np.floor((uu / width) * 3) % 2 == 1) & (across < 0.85)    # suortuva ~1,5 pikseliä (ei shakkiruutua)
    val = val - 0.12 * strand
    idx = np.clip((val * 5).astype(int) - dark, 0, 4)
    o[m] = PAL[idx]


# Parta: kasvaa alaspäin, kiehkurat kiertävät kasvojen ympäri; viikset ulospäin suun yläpuolelta
top = 1.664 + 0.028 * ss(0.022, 0.062, AX) + 0.012 * ss(-0.04, -0.01, Y)
low = np.where(Y < -0.04, 1.585, 1.6)   # parta ei valu kurkulle
nose = (Y < -0.127) & (Z > 1.652) & (AX < 0.02)
photo_skin = down_mask((h < 45) & (s > 0.15) & (v > 0.3))
# Korvan kohta päässä: vain uuden korvalehden alle jäävä alue on ihoa (korvalehti 6,3 x 3,9 cm, etureuna y -0,03);
# skannatun korvan muu alue (korvan takana ja yllä) kuuluu tukkaan
ear = head & (AX > 0.055) & (Z > 1.676) & (Z < 1.75) & (Y > -0.036) & (Y < 0.009)
beard = head & (Y < 0.005) & (Z < top) & (Z > low) & ~nose & ~ear
# Parran 3D-kuori ulottuu reunoilla tekstuurin partaa laajemmalle: parta kasvaa 3 px alas ja sivuille (ei ihoa parrassa)
beard = beard | (grow(beard, 3) & head & ((Z < 1.645) | (AX > 0.05)) & ~nose & ~ear & (Y < 0.01) & (Z > low - 0.006))   # ei kaulalle parran alle
mst = beard & (Z > 1.634) & (AX < 0.036) & (Y < -0.085)
ub = np.arctan2(X, -(Y + 0.01)) * 0.085 * (0.75 + 0.25 * ss(1.58, 1.66, Z))            # kapenee kohti leukaa
vb = -Z + 1.2 * np.maximum(0, Y + 0.085) * (Z < 1.61)     # leuan alla kasvusuunta kohti kurkkua (riippuva tupsu)
ub = np.where(Z < 1.6, X * 1.1, ub)
locks(beard & ~mst, ub, vb, 0.014, 0.03)
locks(mst, Z - 0.004 * np.sin(AX * 90), AX, 0.008, 0.016, 0.05)
paint(head & ~beard & ~nose & (AX < 0.046) & (np.abs(Z - 1.639) < 0.02) & (Y < -0.07), PAL[1], None, 0.0)   # huulet ja hampaat piiloon
paint(beard & (AX < 0.02) & (np.abs(Z - 1.6335) < 0.0028) & (Y < -0.09), (0.16, 0.09, 0.06), None, 0.0)   # suu: tumma rako
edge_b = beard & ~(np.roll(beard, 1, 0) & np.roll(beard, -1, 0) & np.roll(beard, 1, 1) & np.roll(beard, -1, 1))
o[edge_b & (Z > top - 0.01) & valid] = o[edge_b & (Z > top - 0.01) & valid] * 0.5 + SKIN_ARR * 0.5 * 0.8   # pehmeä yläraja

# Kulmat: kiehkurat ulospäin, tumma alareuna
# Kulmakarvat piirrettynä muotona: kaari, paksu sisäpää, ohueksi suippeneva ulkopää; kolme sävyä ja vinot karvat
tb = np.clip((AX - 0.011) / 0.05, 0, 1)
arch = 1.7335 + 0.0055 * np.sin(np.pi * np.clip(tb * 1.15, 0, 1)) - 0.002 * tb
thick = 0.0105 - 0.0058 * tb
brow = head & (Y < -0.07) & (AX > 0.011) & (AX < 0.061) & (np.abs(Z - arch) < thick / 2)
paint(brow, PAL[1], None, 0.0)
paint(brow & ((np.floor(AX * 700) + np.floor(Z * 500)) % 3 == 0), PAL[2], None, 0.0)
paint(brow & (Z < arch - thick / 2 + 0.0016), PAL[0], None, 0.0)

# Silmät: valkuainen, iiris, pupilli ja valopiste; yläluomen tumma ripsiviiva ja kulmien varjo
eyes = np.zeros_like(valid)
for ex in (0.031, -0.028):
    # Selkeä pikselitaiteen silmä suoraan kasvojen pintaan (mantelin muoto): valkuainen, iiris, pupilli, valopiste,
    # tumma ripsireuna ylhäällä ja ohut luomen varjo. Silmäkuoppaa ei tummenneta (ei syvällä olevaa ilmettä).
    ez = 1.7195
    dx, dz = X - ex, Z - ez
    half = 0.0052 * np.clip(1 - (dx / 0.0155) ** 2, 0, 1) ** 0.6
    alm = head & (Y < -0.08) & (np.abs(dx) < 0.0155) & (np.abs(dz) < half)
    paint(alm, (0.88, 0.85, 0.8), None, 0.0)
    paint(alm & (np.abs(dx) > 0.011), (0.74, 0.62, 0.56), None, 0.0)                      # silmäkulmat
    ir = np.sqrt((dx + 0.0005) ** 2 + dz ** 2)
    paint(alm & (ir < 0.0047), (0.32, 0.43, 0.5), None, 0.0)
    paint(alm & (ir < 0.0047) & (dz > 0.0015), (0.23, 0.32, 0.38), None, 0.0)
    paint(alm & (ir < 0.0021), (0.05, 0.05, 0.06), None, 0.0)
    paint(alm & (np.abs(dx - 0.0015) < 0.001) & (np.abs(dz - 0.0015) < 0.001), (0.97, 0.95, 0.9), None, 0.0)
    paint(alm & (dz > half - 0.0016), (0.2, 0.12, 0.08), None, 0.0)                         # ripsireuna
    eyes |= alm
    lidl = head & ~alm & (Y < -0.08) & (np.abs(dx) < 0.016) & (dz > 0) & (dz < half + 0.0035)
    o[lidl & valid] *= 0.9                                                                  # yläluomen poimu
    under = head & ~alm & (Y < -0.08) & (np.abs(dx) < 0.013) & (dz < -half) & (dz > -half - 0.0025)
    o[under & valid] *= 0.95
# Korvat: iho, korvalehden sisäpuolella varjo
paint(ear, SKIN, lambda m: shade(m, (0.9, 0.95, 1.0), LF), 0.01)   # korvan kohta päässä: tasaista ihoa
# Nenä: sieraimet ja nenänvarren varjo
for nx_ in (0.0105, -0.0105):
    paint(head & (np.abs(X - nx_) < 0.004) & (np.abs(Z - 1.6655) < 0.0028) & (Y < -0.105), (0.42, 0.26, 0.2), None, 0.0)
o[head & valid & (np.abs(AX - 0.016) < 0.0035) & (Z > 1.672) & (Z < 1.71) & (Y < -0.1)] *= 0.9

# Tukka: kiehkurat säteittäin päälaelta (taakse kammattu), tumma hiusraja; korvat jäävät näkyviin
hn = np.asarray(Image.fromarray((hrng.random((SIZE // 2, SIZE // 2)) * 255).astype(np.uint8)).resize((SIZE, SIZE), Image.NEAREST)) / 255.0
hline_f = 1.803 - 0.004 * np.cos(np.clip(AX / 0.045, 0, 1) * np.pi) + 0.006 * ss(0.03, 0.05, AX) - 0.03 * ss(0.05, 0.068, AX)
hline = np.where(Y < -0.05, hline_f + (hn - 0.5) * 0.003, 1.785)
hairm = head & ~ear & ~beard & ~brow & ~eyes & ((Z > hline) | (Y > 0.02) & (Z > 1.67) | (Y > -0.035) & (Z > 1.755) & (AX > 0.055) | (Y > 0.009) & (Z > 1.662) & (AX > 0.045))
stray = head & ~hairm & ~brow & ~eyes & (Y < -0.05) & (Z > hline - 0.004) & (Z <= hline) & (hn > 0.75)   # harvat karvat rajan alla
cx_, cy_, cz_ = 0.0, 0.035, 1.87
phi = np.arctan2(X - cx_, -(Y - cy_))
dist = np.sqrt((X - cx_) ** 2 + (Y - cy_) ** 2 + (Z - cz_) ** 2)
theta = np.arccos(np.clip((Z - cz_) / np.maximum(dist, 1e-6) * -1, -1, 1))
locks(hairm, phi * np.maximum(np.sin(theta), 0.25) * 0.1, dist, 0.014, 0.035)
edge_h = hairm & ~(np.roll(hairm, 1, 0) & np.roll(hairm, -1, 0) & np.roll(hairm, 1, 1) & np.roll(hairm, -1, 1))
paint(edge_h & (Z < 1.83), PAL[2], None, 0.0)
paint(stray, PAL[2], None, 0.0)

# ---------- 5. Housut ----------
WOOL = np.array((0.5, 0.39, 0.27), np.float32)   # pelin valaistuksessa tummuu, joten pohjasävy on vaalea
pants = JE & valid
paint(pants, WOOL, lambda m: shade(m, (0.72, 0.84, 0.95, 1.03)), 0.04)
o[pants & ((np.floor(X * 400) + np.floor(Z * 400)) % 2 == 0)] *= 0.94     # kudos
th = np.arctan2(-Y, (X - SG * 0.106) * SG)          # kulma säären ympäri: 0 ulkosivu, >0 edessä
paint(pants & (Z < 0.98) & (np.abs(th) < 0.16), WOOL * 0.62, None, 0.0)                       # sivusauma
paint(pants & (Z < 0.98) & (np.abs(th - 0.24) < 0.08) & ((Z * 160).astype(int) % 2 == 0), (0.66, 0.56, 0.4), None, 0.0)
kz = np.abs(Z - 0.52)
patch = pants & (kz < 0.065) & (th > 0.75) & (th < 2.35)                                     # polvipaikat
pedge = patch & ((kz > 0.05) | (th < 0.88) | (th > 2.22))
paint(patch, (0.44, 0.32, 0.21), lambda m: shade(m, (0.85, 0.95, 1.02)), 0.03)   # tummempi nahka, ei tarramainen
paint(pedge & ((np.floor(Z * 220) + np.floor(th * 30)) % 2 == 0), (0.74, 0.62, 0.44), None, 0.0)
# Housujen elävyys: epätasainen villa (nypyt ja vaaleammat langat), kuluneet kohdat, rypyt, takasauma, istuinpaikka
slub = np.asarray(Image.fromarray((rng.random((SIZE // 3, SIZE // 3)) * 255).astype(np.uint8)).resize((SIZE, SIZE), Image.NEAREST)) / 255.0
o[pants & (slub > 0.86)] *= 1.08
o[pants & (slub < 0.1)] *= 0.92
back_p = pants & (Y > 0.02)
seat = back_p & (Z > 0.8) & (Z < 0.98) & (np.abs(AX - 0.075) < 0.06)
wear = gauss(np.sqrt((AX - 0.075) ** 2 + (Z - 0.88) ** 2), 0.05)
o[seat & (wear > 0.5)] *= 1.06                                                        # istuin kulunut vaaleaksi
o[pants & (Y < -0.02) & (gauss(Z - 0.52, 0.05) * gauss(th - 1.55, 0.6) > 0.5) & ~patch] *= 1.05   # polvien kulumat
# istuinpaikka toiseen pakaraan: nahkaa, ommeltu reuna
sp = back_p & (X > 0.035) & (X < 0.125) & (Z > 0.84) & (Z < 0.93)
paint(sp, (0.6, 0.44, 0.28), lambda m: shade(m, (0.88, 0.97, 1.04)), 0.03)
spe = sp & ((X < 0.042) | (X > 0.118) | (Z < 0.847) | (Z > 0.923))
paint(spe & ((np.floor(X * 260) + np.floor(Z * 260)) % 2 == 0), (0.74, 0.62, 0.44), None, 0.0)
# takasauma keskellä pistoineen
paint(back_p & (AX < 0.004) & (Z > 0.82) & (Z < 0.98), WOOL * 0.6, None, 0.0)
paint(back_p & (np.abs(AX - 0.008) < 0.0025) & (Z > 0.82) & (Z < 0.98) & ((Z * 180).astype(int) % 2 == 0), (0.66, 0.56, 0.4), None, 0.0)
# rypyt: polvitaipeet ja haarojen vinot laskokset
for zc in (0.5, 0.535, 0.565):
    o[back_p & (np.abs(Z - zc - 0.01 * np.sin(th * 3)) < 0.0035) & (np.abs(th + 1.55) < 0.8)] *= 0.86
for k_ in range(4):
    d_ = np.abs((Z - 0.86) + (AX - 0.02) * (0.6 + 0.25 * k_)) 
    o[pants & (Y < -0.02) & (d_ < 0.003) & (AX < 0.09) & (Z > 0.8) & (Z < 0.92)] *= 0.88
pz = pants & (Z < 1.3)
zmax = float(np.percentile(Z[pz], 99.5)) if pz.any() else 1.02
belt = pants & (Z > zmax - 0.05) & (Z < 1.3)                                                 # vyö
paint(belt, (0.25, 0.15, 0.08), None, 0.03)
paint(belt & (Z > zmax - 0.012), (0.36, 0.23, 0.12), None, 0.0)
paint(belt & (Z < zmax - 0.042), (0.17, 0.1, 0.06), None, 0.0)
buckle = belt & (AX < 0.03) & (Y < -0.06) & (Z > zmax - 0.046) & (Z < zmax - 0.004)          # pronssisolki
paint(buckle, (0.76, 0.56, 0.24), None, 0.0)
paint(buckle & (AX < 0.016) & (Z > zmax - 0.034) & (Z < zmax - 0.016), (0.25, 0.15, 0.08), None, 0.0)
wrap = pants & (Z > 0.11) & (Z < 0.42)                                                       # säärisiteet
paint(wrap, (0.68, 0.6, 0.45), lambda m: shade(m, (0.8, 0.93, 1.04)), 0.03)
paint(wrap & ((Z * 46 + th / np.pi * 0.9) % 1.0 < 0.22), (0.38, 0.32, 0.23), None, 0.0)
cr, cr2 = (Z * 11 + th / np.pi) % 1.0, (Z * 11 - th / np.pi) % 1.0
paint(wrap & ((np.abs(cr - 0.5) < 0.06) | (np.abs(cr2 - 0.5) < 0.06)) & (Z > 0.13), (0.24, 0.14, 0.08), None, 0.0)

# ---------- 6. Kengät ----------
boots = SO & valid
paint(boots, (0.46, 0.29, 0.16), lambda m: shade(m, (0.76, 0.9, 1.02)), 0.03)
paint(boots & (Z < 0.022), (0.17, 0.11, 0.07), None, 0.0)
lz = (Z * 110 + np.abs(X - SG * 0.106) * 60) % 1.0
paint(boots & (Y < -0.03) & (Z > 0.05) & (np.abs(X - SG * 0.106) < 0.022) & (lz < 0.2), (0.2, 0.12, 0.07), None, 0.0)   # tummat nauhat
paint(boots & (Z > 0.022) & (Z < 0.028) & ((np.floor(np.arctan2(Y, X - SG * 0.106) * 30)) % 2 == 0), (0.62, 0.5, 0.34), None, 0.0)  # ommeltu rantti

# ---------- 7. Taustan täyttö (saarten reunat eivät tummu) ----------
kn = valid.copy()
o[~kn] = 0
for _ in range(24):
    acc = np.zeros_like(o)
    cnt = np.zeros(kn.shape, np.float32)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        kk = np.roll(kn, (dy, dx), (0, 1))
        acc += np.roll(o, (dy, dx), (0, 1)) * kk[..., None]
        cnt += kk
    fill = (~kn) & (cnt > 0)
    o[fill] = acc[fill] / cnt[fill][:, None]
    kn = kn | fill
o[~kn] = SKIN

# ---------- 8. Korvalehti omaan lohkoonsa ----------
# Mallin korvalehti (make_rp_player.py) saa UV:t tähän lohkoon: piirretty korva (reuna, sisäharjanne, kuppi,
# korvakäytävä, tragus, korvanlehti). Lohko haetaan tekstuurin käyttämättömältä alueelta reilun marginaalin päästä.
import json
BW, BH = 24, 40
used = grow(valid, 4)
ii = np.cumsum(np.cumsum(used.astype(np.int32), 0), 1)
def free(r, c):
    a_ = ii[r + BH - 1, c + BW - 1] - (ii[r - 1, c + BW - 1] if r else 0) - (ii[r + BH - 1, c - 1] if c else 0) + (ii[r - 1, c - 1] if r and c else 0)
    return a_ == 0
spot = next(((r, c) for r in range(8, SIZE - BH - 8, 4) for c in range(8, SIZE - BW - 8, 4) if free(r, c)), None)
assert spot, 'korvalle ei löytynyt vapaata lohkoa'
R0, C0 = spot
uu, vv = np.meshgrid((np.arange(BW) + 0.5) / BW, 1 - (np.arange(BH) + 0.5) / BH)   # u etu->taka, v ala->ylä
EAR = np.array((0.87, 0.62, 0.48), np.float32)
blk = np.tile(SKIN_ARR, (BH, BW, 1))
eu, ev = (uu - 0.52) / 0.46, (vv - 0.54) / 0.47
ev = np.where(vv < 0.4, ev * (1 + (0.4 - vv) * 0.8), ev)                     # korvanlehti kapenee
dd = np.sqrt(eu ** 2 + ev ** 2)
shape = dd < 1.0
back = (uu > 0.3) | (vv > 0.62)
blk[shape] = EAR
blk[shape & (dd > 0.8) & back] = EAR * 1.06                                  # kierukan reuna (valo)
blk[shape & (dd > 0.72) & (dd <= 0.8) & back] = EAR * 0.8                     # reunan sisäpuolen varjo
blk[shape & (dd > 0.5) & (dd <= 0.62) & back & (vv > 0.35)] = EAR * 1.02      # sisäharjanne
cu, cv = (uu - 0.42) / 0.26, (vv - 0.47) / 0.2
cd = np.sqrt(cu ** 2 + cv ** 2)
blk[shape & (cd < 1.0)] = EAR * 0.72                                          # kuppi
blk[shape & (cd < 0.45) & (uu < 0.42)] = EAR * 0.5                            # korvakäytävä
blk[shape & (np.abs(uu - 0.18) < 0.07) & (np.abs(vv - 0.47) < 0.07)] = EAR * 0.96   # tragus
blk[shape & (vv < 0.24)] = np.array((0.88, 0.61, 0.48), np.float32)              # korvanlehti
edge_e = shape & ~(np.roll(shape, 1, 0) & np.roll(shape, -1, 0) & np.roll(shape, 1, 1) & np.roll(shape, -1, 1))
blk[edge_e] *= 0.85
blk[~shape] = SKIN_ARR * 0.95
o[R0:R0 + BH, C0:C0 + BW] = blk
json.dump({'size': SIZE, 'row': int(R0), 'col': int(C0), 'w': BW, 'h': BH}, open(out.rsplit('.', 1)[0] + '.ear.json', 'w'))

img = Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8))
img.save(out)
print('pikseliskin v2', out, img.size, 'housut', round(float(pants.mean()), 3), 'parta', round(float(beard.mean()), 4),
      'hiukset', round(float(hairm.mean()), 4), 'vyön yläreuna z', round(zmax, 3))
