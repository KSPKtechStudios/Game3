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
target = int(sys.argv[5]) if len(sys.argv) > 5 else 2400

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
AZ, AY, DX = 1.523, 0.017, 0.065          # käsivarren akseli (maailma) ja hartioiden levennys per puoli
mw, mwi = mesh.matrix_world, mesh.matrix_world.inverted()
for v in mesh.data.vertices:
    x, y, z = mw @ v.co
    ax, sg = abs(x), (1 if x > 0 else -1)
    ft = sm(0.98, 1.45, z) * (1 - sm(1.56, 1.64, z))          # rintakehä levenee kohti hartioita
    fn = sm(1.50, 1.55, z) * (1 - sm(1.60, 1.66, z))          # niska
    nx = x * (1 + 0.2 * ft) * (1 + 0.15 * fn)
    ny = y * (1 + 0.1 * ft) * (1 + 0.12 * fn)
    nz = z
    wa = sm(0.16, 0.3, ax) * sm(1.28, 1.4, z)                 # käsivarsialue
    if wa > 0:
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
        top = 1.664 + 0.04 * sm(0.022, 0.062, ax) + 0.02 * sm(-0.04, -0.01, y)
        nw = (mw.to_3x3() @ v.normal).normalized()
        d = Vector((0, 0, 0))
        if y < 0.005:
            wb = sm(top + 0.012, top - 0.004, z) * (0.0 if (y < -0.127 and z > 1.652 and ax < 0.02) else 1.0) * sm(1.555, 1.585, z) * (1 - sm(-0.01, 0.005, y))
            d += nw * 0.011 * wb                                       # parran paksuus
            d.z -= 0.014 * wb * sm(1.64, 1.59, z) * sm(-0.03, -0.07, y) # parta roikkuu leuan alle
            wj = sm(1.565, 1.6, z) * (1 - sm(1.66, 1.7, z))
            d.x += x * 0.08 * wj                                       # leveämpi, kulmikkaampi leuka
        wbw = sm(-0.05, -0.075, y) * sm(1.718, 1.73, z) * (1 - sm(1.75, 1.765, z)) * (1 - sm(0.055, 0.07, ax))
        d.y -= 0.008 * wbw                                             # kulmakaari esiin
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
    wv[l.vertex_index] = max(wv[l.vertex_index], 1.0 if msh[py, px] else 0.45 if mje[py, px] else 0.0)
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
smo.factor, smo.iterations, smo.vertex_group = 0.9, 30, 'silotus'
bpy.context.view_layer.objects.active = mesh
while mesh.modifiers[0].name != 'Silotus':
    bpy.ops.object.modifier_move_up(modifier='Silotus')
bpy.ops.object.modifier_apply(modifier='Silotus')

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
    grp.add([v.index], 0.18 if w > 0.3 else 1.0, 'REPLACE')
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
for p_ in mesh.data.polygons: p_.use_smooth = True     # sileä varjostus (Valheimin tapaan), ei särmikkäitä fasetteja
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
