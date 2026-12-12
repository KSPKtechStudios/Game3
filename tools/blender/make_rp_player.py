"""Fotoskannattu pelaajahahmo (Renderpeople "Nathan", animoitu) pelikäyttöön.

Ajo:  python tools/blender/make_rp_player.py <hahmo.fbx> <pikseliskin.png> <maskit.npz> <ulos.glb> [kolmiot]
Lähde-FBX ja alkuperäiset tekstuurit eivät ole repossa (lisenssi). Pikseliskin tehdään ensin: tools/rp_pixelskin.py.

- Mesh karsitaan (Decimate, collapse) noin 1500 kolmioon: selvästi kulmikas, pelin muiden mallien tyyliin.
- Materiaaliksi pikseliskin "Closest"-interpoloinnilla.
- Luuranko ja kävelyanimaatio viedään mukana (GLB, skinned mesh).
"""
import sys
import bpy

fbx, skin, masks, out = sys.argv[1:5]
target = int(sys.argv[5]) if len(sys.argv) > 5 else 3200

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx)
mesh = next(o for o in bpy.data.objects if o.type == 'MESH')
tris = sum(len(p.vertices) - 2 for p in mesh.data.polygons)

# ---------- Vartalon muokkaus raavaammaksi (lepoasennossa, T-asento) ----------
# Leveämpi rintakehä ja hartiat, paksummat käsivarret ja niska. Käsivarsien luut siirretään samassa suhteessa,
# jotta animaatio (luiden kierrot) toimii edelleen oikein. Pituus säädetään pelissä (skaalaus).
from mathutils import Vector
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
def sm(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
AZ, AY, DX = 1.523, 0.017, 0.05           # käsivarren akseli (maailma) ja hartioiden levennys per puoli
mw, mwi = mesh.matrix_world, mesh.matrix_world.inverted()
# Kainalon painotus: kainalon alueen pisteet seurasivat käsivartta lähes kokonaan, joten kädet alas laskettuina kainalo
# litistyi ohueksi. Osa käsivarren painosta siirretään ylimmälle selkänikamalle -> kainaloon jää täyteläinen poimu.
_vg = {g.name.rsplit('_walking_', 1)[-1]: g.index for g in mesh.vertex_groups}
for v in mesh.data.vertices:
    x, y, z = mw @ v.co
    ax, sg = abs(x), (1 if x > 0 else -1)
    side = 'l' if x > 0 else 'r'
    d = ((ax - 0.17) ** 2 + (y - 0.0) ** 2 * 0.6 + (z - 1.43) ** 2) ** 0.5
    f = 0.55 * (1 - sm(0.03, 0.085, d)) * (1 - sm(AZ - 0.01, AZ + 0.03, z))       # vain kainalon alapuoli
    if f <= 0.01: continue
    moved = 0.0
    for g in v.groups:
        if g.group in (_vg.get('upperarm_' + side), _vg.get('upperarm_twist_' + side)):
            dw = g.weight * f; g.weight -= dw; moved += dw
    if moved > 0 and 'spine_03' in _vg:
        mesh.vertex_groups[_vg['spine_03']].add([v.index], moved, 'ADD')
for v in mesh.data.vertices:
    x, y, z = mw @ v.co
    ax, sg = abs(x), (1 if x > 0 else -1)
    ft = sm(0.98, 1.45, z) * (1 - sm(1.56, 1.64, z))          # rintakehä levenee kohti hartioita
    fn = sm(1.50, 1.55, z) * (1 - sm(1.60, 1.66, z))          # niska
    nx = x * (1 + 0.22 * ft) * (1 + 0.18 * fn)
    ny = y * (1 + 0.14 * ft) * (1 + 0.14 * fn)
    nz = z
    # Rintalihakset: eturintakehä pullistuu (keskellä painauma), hartioiden epäkäslihas nostaa niskan ja hartian välin
    if y < -0.02 and ax < 0.2:
        pec = sm(1.18, 1.26, z) * (1 - sm(1.38, 1.46, z)) * (1 - sm(0.13, 0.19, ax)) * sm(0.004, 0.03, ax)
        ny -= 0.016 * pec
    trap = sm(0.05, 0.08, ax) * (1 - sm(0.15, 0.2, ax)) * sm(1.46, 1.52, z) * (1 - sm(1.6, 1.64, z))
    nz += 0.017 * trap                                          # epäkäslihas: massaa niskan ja hartian väliin
    ny *= 1 + 0.12 * trap                                       # ... myös paksuutta edestä taakse
    # Hartiaseudun rintakehä syvemmäksi (yläselkä ja rintakehän yläosa)
    fsh = sm(0.06, 0.12, ax) * (1 - sm(0.22, 0.28, ax)) * sm(1.38, 1.45, z) * (1 - sm(1.56, 1.62, z))
    ny *= 1 + 0.12 * fsh
    # Hartialihas (deltoidi): olkanivelen ympäriltä ulos, eniten ylä- ja ulkosivulta -> leveä, pyöreä hartia
    sj = Vector((sg * 0.205, 0.017, 1.52))
    dv = Vector((x, y, z)) - sj
    dl_ = dv.length
    if dl_ < 0.13 and z > 1.4:
        wdel = max(0.0, 1 - ((dl_ - 0.06) / 0.055) ** 2) * sm(1.4, 1.48, z) * sm(0.1, 0.16, ax)
        odir = dv.normalized()
        nx += sg * max(0.0, odir.x * sg) * 0.01 * wdel           # pyöreä hartialihas (sivulle maltillisesti)
        nz += max(0.0, odir.z) * 0.006 * wdel                   # yläpinta vain vähän (ei kyhmyä olkapään päälle)
        ny += odir.y * 0.018 * wdel
    wa = sm(0.16, 0.3, ax) * sm(1.28, 1.4, z)                 # käsivarsialue
    if wa > 0:
        # Rannekellon patti pois (valokuvamallin oikeassa ranteessa): säde rajataan ranteen normaaliin paksuuteen
        # Kello on vasemmassa ranteessa |x| 0,71-0,76 (tunnistettu tekstuurin ei-ihonvärisistä pikseleistä); säde
        # rajataan ranteen normaaliin paksuuteen (mediaani noin 2,8 cm). Molemmat ranteet varmuuden vuoksi.
        wr = sm(0.685, 0.70, ax) * (1 - sm(0.765, 0.78, ax))
        if wr > 0:
            ry, rz = y - AY, z - AZ
            rr = (ry * ry + rz * rz) ** 0.5
            lim = 0.032
            if rr > lim:
                k_ = 1 + (lim / rr - 1) * wr
                y, z = AY + ry * k_, AZ + rz * k_
                ny, nz = y, z
        thick = 1.0 + 0.32 * (1 - sm(0.6, 0.82, ax))          # olka- ja kyynärvarsi paksummiksi, käsi vähemmän
        nx = nx * (1 - wa) + (x + sg * DX) * wa
        ny = ny * (1 - wa) + ((y - AY) * thick + AY) * wa
        nz = nz * (1 - wa) + ((z - AZ) * thick + AZ) * wa
    v.co = mwi @ Vector((nx, ny, nz))
# Jalat paksummiksi: säteittäinen skaalaus jalan luulinjan (lonkka -> polvi -> nilkka) ympäri.
# Sisäreisien puolella vähemmän, jotta reidet eivät mene toistensa läpi.
HIPJ, KNEE, ANK = 0.944, 0.5, 0.081
def seg(p, a, b):
    ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared)); return a + ab * t
# Kasvot: tuimempi kulmakaari, leveämpi leuka ja partaan volyymia (sama alue kuin pikseliskinin parta)
for v in mesh.data.vertices:
    x, y, z = mw @ v.co
    ax, sg = abs(x), (1 if x > 0 else -1)
    if z < 1.0 and ax < 0.3:
        a_ = Vector((sg * 0.106, 0.0, HIPJ)); k_ = Vector((sg * 0.106, 0.0, KNEE)); f_ = Vector((sg * 0.105, 0.018, ANK))
        p = Vector((x, y, z))
        q = seg(p, a_, k_) if z > KNEE else seg(p, k_, f_)
        f = 1.0 + (0.16 if z > KNEE else 0.15) * sm(0.13, 0.3, z) * (1 - sm(0.9, 1.0, z))
        r = p - q
        fx = f if r.x * sg > 0 else 1.0 + (f - 1.0) * 0.35
        v.co = mwi @ Vector((q.x + r.x * fx, q.y + r.y * f, q.z + r.z))
        continue
    if 1.55 < z < 1.9 and ax < 0.11 and y < 0.06:
        top = 1.664 + 0.028 * sm(0.022, 0.062, ax) + 0.012 * sm(-0.04, -0.01, y)
        nw = (mw.to_3x3() @ v.normal).normalized()
        d = Vector((0, 0, 0))
        if y < 0.005:
            wb = sm(top + 0.012, top - 0.004, z) * (0.0 if (y < -0.127 and z > 1.652 and ax < 0.02) else 1.0) * sm(1.555, 1.585, z) * (1 - sm(-0.01, 0.005, y))
            d += nw * 0.011 * wb                                       # parran paksuus
            d.z -= 0.014 * wb * sm(1.64, 1.59, z) * sm(-0.03, -0.07, y) # parta roikkuu leuan alle
            wj = sm(1.565, 1.6, z) * (1 - sm(1.66, 1.7, z))
            d.x += x * 0.08 * wj                                       # leveämpi, kulmikkaampi leuka
        if ax > 0.066 and 1.664 < z < 1.762 and -0.034 < y < 0.022:   # skannattu korva litteäksi pään pintaan
            d.x += sg * (0.066 - ax) * sm(0.066, 0.072, ax)
        wbw = sm(-0.05, -0.075, y) * sm(1.718, 1.73, z) * (1 - sm(1.75, 1.765, z)) * (1 - sm(0.055, 0.07, ax))
        d.y -= 0.003 * wbw                                             # kulmakaari hieman esiin
        # Silmäkuopat täytetään loivaksi pinnaksi: valokuvamallin hymyilevät, siristävät silmät ja karsinta tekivät
        # niistä syvät raot. Silmä maalataan tälle pinnalle (rp_pixelskin.py).
        for ex_ in (0.031, -0.028):
            dx_, dz_ = x - ex_, z - 1.7195
            we = (1 - sm(0.012, 0.024, abs(dx_))) * (1 - sm(0.007, 0.016, abs(dz_)))
            tgt = -0.1055 + 12 * dx_ * dx_
            if we > 0 and y < -0.07 and y > tgt:
                d.y += (tgt - y) * we
        v.co = mwi @ (Vector((x, y, z)) + d)

bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
aw, awi = arm.matrix_world, arm.matrix_world.inverted()
for eb in arm.data.edit_bones:
    hw = aw @ eb.head
    if abs(hw.x) > 0.15 and hw.z > 1.3:                        # käsivarsiketju (olka-, kyynär-, kämmen-, sormiluut)
        d = Vector(((1 if hw.x > 0 else -1) * DX, 0, 0))
        eb.head = awi @ (aw @ eb.head + d)
        eb.tail = awi @ (aw @ eb.tail + d)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.context.view_layer.objects.active = mesh

# Paidan muoto pois: valokuvatun t-paidan rypyt, helma ja hihansuut näkyivät paljaalla iholla outoina kulmina.
# Paidan alue (pikseliskinin maski UV:n kautta) silotetaan voimakkaasti, housujen laskokset kevyesti.
import numpy as np
mk = np.load(masks)
msh, mje = mk['shirt'], mk['jeans']
MN = msh.shape[0]
uvl = mesh.data.uv_layers.active.data
wv = np.zeros(len(mesh.data.vertices), np.float32)
for l in mesh.data.loops:
    u, vv = uvl[l.index].uv
    px, py = min(MN - 1, max(0, int(u * MN))), min(MN - 1, max(0, int((1 - vv) * MN)))
    wv[l.vertex_index] = max(wv[l.vertex_index], 1.0 if msh[py, px] else 0.15 if mje[py, px] else 0.0)
# painojen pehmennys naapureihin (ei äkillistä rajaa paidan ja ihon välille)
edges = np.array([tuple(e.vertices) for e in mesh.data.edges])
for _ in range(4):
    nb = wv.copy()
    np.maximum.at(nb, edges[:, 0], wv[edges[:, 1]] * 0.8)
    np.maximum.at(nb, edges[:, 1], wv[edges[:, 0]] * 0.8)
    wv = nb
sg_ = mesh.vertex_groups.new(name='silotus')
for i, w in enumerate(wv):
    if w > 0.01: sg_.add([i], float(w), 'REPLACE')
smo = mesh.modifiers.new('Silotus', 'SMOOTH')
smo.factor, smo.iterations, smo.vertex_group = 0.9, 18, 'silotus'
bpy.context.view_layer.objects.active = mesh
while mesh.modifiers[0].name != 'Silotus':
    bpy.ops.object.modifier_move_up(modifier='Silotus')
bpy.ops.object.modifier_apply(modifier='Silotus')
_pts = [mw @ v.co for v in mesh.data.vertices]
_e = [p for p in _pts if abs(p.x) > 0.06 and 1.655 < p.z < 1.775 and -0.04 < p.y < 0.05]
print('KORVA ennen karsintaa', len(_e), 'max|x|', round(max((abs(p.x) for p in _e), default=0), 3))

# Käsivarsien paksuusprofiili: alkuperäisessä mallissa löysä hiha (säde ~5 cm) vaihtui äkisti paljaaseen
# käsivarteen (~3,5 cm), ja silotus kutisti hihaosan. Säde normalisoidaan jokaisessa 1 cm:n viipaleessa tasaisesti
# kapenevaan profiiliin (hartia -> kyynärpää -> kyynärvarren lihas -> ranne); poikkileikkauksen muoto säilyy.
PX = DX - 0.065                                 # profiilin x-arvot seuraavat käsivarsien siirtoa
PROF = [(x_ + PX, r_) for x_, r_ in [(0.215, 0.086), (0.27, 0.084), (0.33, 0.08), (0.40, 0.07), (0.47, 0.051), (0.53, 0.047),
                                     (0.58, 0.051), (0.66, 0.043), (0.73, 0.035), (0.79, 0.032), (0.84, 0.031)]]   # roteva: hartia, hauis, kyynärvarsi
def prof(ax):
    if ax <= PROF[0][0]: return PROF[0][1]
    for (x0, r0), (x1, r1) in zip(PROF, PROF[1:]):
        if ax <= x1: t = (ax - x0) / (x1 - x0); return r0 + (r1 - r0) * t
    return PROF[-1][1]
def arm_profile(tag):
    out = []
    for sg in (1, -1):
        pts = [mw @ v.co for v in mesh.data.vertices]
        row = []
        for x0 in [0.24 + i * 0.03 for i in range(19)]:
            b = [p for p in pts if x0 <= p.x * sg < x0 + 0.03 and 1.38 < p.z < 1.68]
            if len(b) < 4: continue
            cy = sorted(p.y for p in b)[len(b) // 2]; cz = sorted(p.z for p in b)[len(b) // 2]
            rr = sorted(((p.y - cy) ** 2 + (p.z - cz) ** 2) ** 0.5 for p in b)
            row.append(f'{x0:.2f}:{rr[len(rr) // 2] * 100:.1f}')
        out.append(' '.join(row))
    print('PROF', tag, ' | '.join(out))
arm_profile('ennen')
def normalize_arms(own, lim_):
    """Käsivarren säde profiiliin; own = osuus poikkileikkauksen omasta vaihtelusta, lim_ = sen raja."""
    mw_, mwi_ = mesh.matrix_world, mesh.matrix_world.inverted()
    verts = mesh.data.vertices
    for sg in (1, -1):
        # Viipaleiden mediaanit (keskipiste ja säde) 1 cm:n välein, sitten tasoitus +-3 cm: kerroin muuttuu
        # pehmeästi pitkin kättä (aiempi viipalekohtainen kerroin teki kyhmyjä)
        pts = [(v, mw_ @ v.co) for v in verts]
        pts = [(v, p) for v, p in pts if p.x * sg > 0.19 + PX and 1.38 < p.z < 1.7]
        bins = {}
        for v, p in pts: bins.setdefault(int(p.x * sg * 100), []).append(p)
        raw = {}
        # Keskipisteenä käsivarren luulinja (T-asennossa suora); harvassa verkossa viipaleen oma mediaani
        # arvioitui väärin ja työnsi pisteitä kyhmyiksi. Säteen mediaani +-2 cm:n ikkunasta.
        for key in bins:
            lst = [p for k2 in range(key - 2, key + 3) for p in bins.get(k2, [])]
            rs = sorted(((p.y - AY) ** 2 + (p.z - AZ) ** 2) ** 0.5 for p in lst)
            raw[key] = (AY, AZ, rs[len(rs) // 2])
        keys = sorted(raw)
        sm_ = {}
        for key in keys:
            acc = [0.0, 0.0, 0.0]; wsum = 0.0
            for k2 in range(key - 3, key + 4):
                if k2 in raw:
                    w2 = 1.0 / (1 + abs(k2 - key))
                    for j in range(3): acc[j] += raw[k2][j] * w2
                    wsum += w2
            sm_[key] = [a_ / wsum for a_ in acc]
        def at(ax):
            f = ax * 100 - 0.5
            k0 = max(keys[0], min(keys[-1], int(f)))
            k1 = min(keys[-1], k0 + 1)
            a0 = sm_.get(k0) or sm_[min(keys, key=lambda kk: abs(kk - k0))]
            a1 = sm_.get(k1) or a0
            t = max(0.0, min(1.0, f - k0))
            return [a0[j] + (a1[j] - a0[j]) * t for j in range(3)]
        for v, p in pts:
            ax = p.x * sg
            # alkaa jo olkapään sisäreunasta (täyttää hartian ja käsivarren välisen kuopan / ohuen kainalon), mutta vain
            # käsivarren pisteille: vartalon pisteet (kaukana käsivarren akselista) rajataan pois
            rr_ = ((p.y - AY) ** 2 + (p.z - AZ) ** 2) ** 0.5
            w = sm(0.205 + PX, 0.25 + PX, ax) * (1 - sm(0.81 + PX, 0.85 + PX, ax)) * (1 - sm(0.1, 0.13, rr_) * (1 - sm(0.28 + PX, 0.32 + PX, ax)))
            # olkapään yläpinta jatkuu sulavasti niskasta: alkupäässä paksunnus vain kainaloon ja etu-/takasivuille
            topw = sm(AZ + 0.005, AZ + 0.035, p.z)
            w *= 1 - topw * (1 - sm(0.245 + PX, 0.30 + PX, ax))
            if w <= 0: continue
            cy, cz, med = at(ax)
            # Uusi säde = profiili x (vain 30 % poikkileikkauksen omasta vaihtelusta): hihansuun reunus ja kankaan
            # laskokset eivät jää kyhmyiksi
            r0 = ((p.y - cy) ** 2 + (p.z - cz) ** 2) ** 0.5
            if r0 < 1e-5: continue
            rn = prof(ax) * min(1 + lim_, max(1 - lim_, 1 + own * (r0 / max(med, 1e-4) - 1)))
            k_ = 1 + (rn / r0 - 1) * w
            v.co = mwi_ @ Vector((p.x, cy + (p.y - cy) * k_, cz + (p.z - cz) * k_))

normalize_arms(0.3, 0.12)
# Valinnainen: sijaintikartta silotuksen jälkeen (pikseliskin vetää vyölinjan tämän mukaan suoraksi)
import os
if os.environ.get('POSMAP_OUT'):
    me_ = mesh.data
    me_.calc_loop_triangles()
    NP = 1024
    Pv = np.array([tuple(mw @ v.co) for v in me_.vertices], np.float32)
    pm = np.full((NP, NP, 3), np.nan, np.float32)
    uvd = me_.uv_layers.active.data
    for t_ in me_.loop_triangles:
        uv_ = np.array([tuple(uvd[l].uv) for l in t_.loops], np.float32) * NP
        uv_[:, 1] = NP - uv_[:, 1]
        xyz = Pv[list(t_.vertices)]
        x0, y0 = np.floor(uv_.min(0)).astype(int); x1, y1 = np.ceil(uv_.max(0)).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, NP - 1), min(y1, NP - 1)
        if x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        (ax_, ay_), (bx_, by_), (cx_, cy_) = uv_
        den = (by_ - cy_) * (ax_ - cx_) + (cx_ - bx_) * (ay_ - cy_)
        if abs(den) < 1e-9: continue
        w0 = ((by_ - cy_) * (gx - cx_) + (cx_ - bx_) * (gy - cy_)) / den
        w1 = ((cy_ - ay_) * (gx - cx_) + (ax_ - cx_) * (gy - cy_)) / den
        w2 = 1 - w0 - w1
        ins = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
        if not ins.any(): continue
        pp = w0[..., None] * xyz[0] + w1[..., None] * xyz[1] + w2[..., None] * xyz[2]
        sub = pm[y0:y1 + 1, x0:x1 + 1]; sub[ins] = pp[ins]
    np.save(os.environ['POSMAP_OUT'], pm)
    print('POSMAP_OUT', os.environ['POSMAP_OUT'])
    sys.exit(0)
arm_profile('jälkeen')

# Karsinta (ennen armature-muokkainta, jotta painot säilyvät)
bpy.context.view_layer.objects.active = mesh
dec = mesh.modifiers.new('Decimate', 'DECIMATE')
dec.decimate_type = 'COLLAPSE'
dec.ratio = min(1.0, target / tris)
dec.use_collapse_triangulate = True
dec.use_symmetry = True          # symmetrinen karsinta: tasaisempi, tarkoituksellisen näköinen muoto
dec.symmetry_axis = 'X'
# Karsinnan voimakkuus vertex-ryhmällä: vartalo 1,0, pää (pää-, leuka-, silmä-, kaulaluiden painot) 0,3
#  -> päätä karsitaan vähemmän, jotta kasvot eivät vääristy
grp = mesh.vertex_groups.new(name='karsinta')
names = [vg.name for vg in mesh.vertex_groups if any(k in vg.name for k in ('_head', '_jaw', '_eye', '_neck', '_mouth', '_eyebrow', '_eyelid'))]
idx = {mesh.vertex_groups[n].index for n in names}
for v in mesh.data.vertices:
    w = max((g.weight for g in v.groups if g.group in idx), default=0.0)
    pw = mw @ v.co
    arm_w = 0.4 if (abs(pw.x) > 0.25 and pw.z > 1.35) else 1.0                       # käsivarsiin enemmän pisteitä
    grp.add([v.index], 0.07 if w > 0.3 else arm_w, 'REPLACE')   # pää selvästi tarkempi (kasvot, korvat)
dec.vertex_group = grp.name
dec.vertex_group_factor = 1.0
while mesh.modifiers[0].name != 'Decimate':
    bpy.ops.object.modifier_move_up(modifier='Decimate')
# Haetaan karsintasuhde, jolla kokonaismäärä osuu tavoitteeseen (pään suojaus jättää päähän enemmän kolmioita)
def count(ratio):
    dec.ratio = ratio
    for m_ in mesh.modifiers:
        m_.show_viewport = (m_.name == 'Decimate')
    dg = bpy.context.evaluated_depsgraph_get()
    ev = mesh.evaluated_get(dg)
    me = ev.to_mesh()
    n = sum(len(p.vertices) - 2 for p in me.polygons)
    ev.to_mesh_clear()
    for m_ in mesh.modifiers:
        m_.show_viewport = True
    return n
lo, hi = 0.001, 1.0
for _ in range(18):
    mid = (lo + hi) / 2
    if count(mid) > target: hi = mid
    else: lo = mid
dec.ratio = lo
bpy.ops.object.modifier_apply(modifier='Decimate')
# Karsinta siirtelee pisteitä: käsivarsi taas profiiliin, nyt lähes pyöreäksi (ei kyhmyjä harvassa verkossa)
normalize_arms(0.12, 0.05)
arm_profile('karsinnan jälkeen')
def ear_report(tag):
    pts = [mw @ v.co for v in mesh.data.vertices]
    e = [p for p in pts if abs(p.x) > 0.06 and 1.655 < p.z < 1.775 and -0.04 < p.y < 0.05]
    print('KORVA', tag, len(e), 'max|x|', round(max((abs(p.x) for p in e), default=0), 3))
ear_report('karsinnan jälkeen')
def wrist_report(tag):
    pts = [mw @ v.co for v in mesh.data.vertices]
    for sg in (1, -1):
        row = []
        for k in range(72, 90):
            b = [((p.y - AY) ** 2 + (p.z - AZ) ** 2) ** 0.5 for p in pts if k <= p.x * sg * 100 < k + 1 and 1.38 < p.z < 1.68]
            if b: b.sort(); row.append(f'{k}:{b[len(b) // 2] * 100:.1f}/{b[-1] * 100:.1f}')
        print('RANNE', tag, sg, ' '.join(row))
wrist_report('valmis')
for p_ in mesh.data.polygons: p_.use_smooth = True     # sileä varjostus (Valheimin tapaan), ei särmikkäitä fasetteja

# ---------- Kolmiulotteinen parta ----------
# Partasvyöhykkeen pinnat kopioidaan, kopio työnnetään ulospäin (paksuus kasvaa kohti leukaa) ja leuan alta venytetään
# kahdeksi riippuvaksi tupsuksi. Reunat suljetaan nauhalla kasvoihin. Kopio perii UV:t (partatekstuuri) ja luupainot.
import bmesh
from math import cos
bm = bmesh.new(); bm.from_mesh(mesh.data)
bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
def wpos(vv): return mw @ vv.co
def top_of(ax, y): return 1.664 + 0.028 * sm(0.022, 0.062, ax) + 0.012 * sm(-0.04, -0.01, y)
def in_beard(p):
    ax = abs(p.x)
    if not (ax < 0.1 and p.y < 0.005 and 1.555 < p.z < 1.75): return False
    if p.y < -0.127 and p.z > 1.652 and ax < 0.02: return False                     # nenä
    if ax > 0.066 and p.z > 1.66 and p.y > -0.035: return False                     # korvat
    low = 1.585 if p.y < -0.04 else 1.6                                            # parta ei valu kurkulle
    return low - 0.005 < p.z < top_of(ax, p.y) + 0.004
bfaces = [f for f in bm.faces if all(in_beard(wpos(vv)) for vv in f.verts)]
ret = bmesh.ops.duplicate(bm, geom=bfaces)
vmap = {o_: n_ for o_, n_ in ret['vert_map'].items() if isinstance(o_, bmesh.types.BMVert)}
new_faces = [g_ for g_ in ret['geom'] if isinstance(g_, bmesh.types.BMFace)]
bm.normal_update()
r3 = mw.to_3x3()
for ov, nv in vmap.items():
    p = wpos(ov)
    ax = abs(p.x)
    nrm = (r3 @ ov.normal).normalized()
    tp = top_of(ax, p.y)
    fade = sm(tp + 0.002, tp - 0.016, p.z)                                         # ohenee yläreunaa kohti
    chin = sm(1.66, 1.6, p.z) * sm(-0.02, -0.07, p.y)
    t = (0.004 + 0.005 * chin) * fade * sm(0.004, -0.022, p.y)               # ohenee taaksepäin (ei reunaa niskassa)
    t *= 1 - 0.75 * sm(0.048, 0.064, ax) * sm(1.655, 1.675, p.z)                      # pulisonki ohut korvan edessä
    if abs(p.z - 1.64) < 0.014 and ax < 0.032 and p.y < -0.085: t = 0.003 * fade      # viikset ohuemmat
    q = p + nrm * t
    hang = sm(1.625, 1.575, p.z) * sm(-0.01, -0.06, p.y)                            # leuan alla riippuva osa
    clump = 0.7 + 0.3 * cos(p.x * 95)                                               # kaksi tupsua
    q.z -= 0.02 * hang * clump
    q.y += 0.004 * hang                                                             # riippuu alas, ei eteen
    q.x *= 1 - 0.12 * hang                                                          # alaosa kapenee hieman (ei laatikkoa)
    nv.co = mwi @ q
# Reunanauha: avoimet reunat kopion ja alkuperäisen välille
bset = set(new_faces)
center = Vector((0, -0.01, 1.68))
for f in new_faces:
    for e in f.edges:
        if sum(1 for lf in e.link_faces if lf in bset) != 1: continue
        inv = {nv_: ov_ for ov_, nv_ in vmap.items()}
        a_, b_ = e.verts
        if a_ not in inv or b_ not in inv: continue
        mid = (wpos(a_) + wpos(b_)) / 2
        if abs(mid.x) < 0.046 and abs(mid.z - 1.637) < 0.02 and mid.y < -0.075: continue   # suun aukko: ei nauhaa
        try:
            rf = bm.faces.new((a_, b_, inv[b_], inv[a_]))
        except ValueError:
            continue
        rf.smooth = True
        c_ = sum((wpos(vv) for vv in rf.verts), Vector()) / 4
        rf.normal_update()
        if (r3 @ rf.normal).dot(c_ - center) < 0: rf.normal_flip()
        uvl_ = bm.loops.layers.uv.active
        for lp in rf.loops:                                                         # nauhan UV: kopion UV:t
            src_v = lp.vert if lp.vert in inv else vmap.get(lp.vert, lp.vert)
            lf_ = next((l2 for l2 in src_v.link_loops if l2.face in bset), None)
            if lf_: lp[uvl_].uv = lf_[uvl_].uv
# ---------- Korvalehdet ----------
# Skannattu korva on litteä ja sen etu- ja takapinta ovat päällekkäin, joten kopiointi taittui ristiin. Korvalehti
# rakennetaan siksi alusta: korvan muotoinen pinta (neliöruudukko kuvattuna ellipsiksi), joka kääntyy etureunan
# pystysaranasta irti päästä, kevyt kuppi. Etupuolen UV:t osoittavat pikseliskinin piirrettyyn korvalohkoon,
# takapuoli on tasaista ihoa. Luupaino: pää.
from math import sin as _sin, cos as _cos, sqrt as _sqrt
import json as _json
ear_blk = _json.load(open(skin.rsplit('.', 1)[0] + '.ear.json'))
S_, R0, C0, BW, BH = ear_blk['size'], ear_blk['row'], ear_blk['col'], ear_blk['w'], ear_blk['h']
uvl_b = bm.loops.layers.uv.active
dl = bm.verts.layers.deform.verify()
head_vg = next(vg.index for vg in mesh.vertex_groups if vg.name.endswith('_head'))
ANG = 0.36
NU, NV = 5, 8
nfaces = 0
for sgx in (1, -1):
    grid = {}
    for i in range(NU + 1):
        for j in range(NV + 1):
            gx, gy = i / NU * 2 - 1, j / NV * 2 - 1
            ex, ey = gx * _sqrt(1 - gy * gy / 2), gy * _sqrt(1 - gx * gx / 2)          # neliö -> ympyrä
            u, v = 0.52 + 0.47 * ex, 0.54 + 0.47 * ey
            if v < 0.4: u = 0.52 + (u - 0.52) * (1 - (0.4 - v) * 0.8)               # korvanlehti kapenee
            yb = u * 0.039
            z = 1.682 + v * 0.063                                                    # noin 6,3 x 3,9 cm
            hz = sm(0.0, 0.2, v) * (1 - sm(0.85, 1.0, v))
            a_ = ANG * (0.5 + 0.5 * hz)
            cup = 0.004 * _sin(3.14159 * u) * _sin(3.14159 * v)
            q = Vector((sgx * (0.069 + yb * _sin(a_) + cup), -0.03 + yb * _cos(a_), z))
            vv = bm.verts.new(mwi @ q)
            vb = bm.verts.new(mwi @ (q - Vector((sgx * 0.0015, 0, 0))))            # takapinta 1,5 mm sisempänä
            vv[dl][head_vg] = 1.0; vb[dl][head_vg] = 1.0
            grid[(i, j)] = (vv, u, v, vb)
    for i in range(NU):
        for j in range(NV):
            ids = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            if sgx < 0: ids = ids[::-1]
            vs = [grid[k][0] for k in ids]
            f = bm.faces.new(vs); f.smooth = True
            for l, k in zip(f.loops, ids):
                _, u, v, _b = grid[k]
                l[uvl_b].uv = ((C0 + 0.5 + u * (BW - 1)) / S_, 1 - (R0 + 0.5 + (1 - v) * (BH - 1)) / S_)
            fb = bm.faces.new([grid[k][3] for k in ids][::-1]); fb.smooth = True
            for l in fb.loops:
                l[uvl_b].uv = ((C0 + BW - 1.5) / S_, 1 - (R0 + 1.5) / S_)
            nfaces += 2
bm.normal_update()
print('KORVALEHDET', nfaces, 'pintaa')
bm.to_mesh(mesh.data); bm.free()
print('PARTA', len(bfaces), 'pintaa kopioitu')
after = sum(len(p.vertices) - 2 for p in mesh.data.polygons)

# Pikseliskin-materiaali
m = bpy.data.materials.new('pelaaja_pikseli')
m.use_nodes = True
nt = m.node_tree
bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
bsdf.inputs['Roughness'].default_value = 1.0
tex = nt.nodes.new('ShaderNodeTexImage')
tex.image = bpy.data.images.load(skin)
tex.interpolation = 'Closest'
nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
mesh.data.materials.clear()
mesh.data.materials.append(m)

bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_skins=True,
                          export_apply=False, export_normals=True, export_texcoords=True, export_materials='EXPORT')
print(f'MODEL pelaaja_rp: {tris} -> {after} kolmiota, {len(bpy.data.actions)} animaatio(ta)')
