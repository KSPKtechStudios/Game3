"""Fotoskannattu pelaajahahmo (Renderpeople "Nathan", animoitu) pelikäyttöön.

Ajo:  python tools/blender/make_rp_player.py <hahmo.fbx> <pikseliskin.png> <ulos.glb> [kolmiot]
Lähde-FBX ja alkuperäiset tekstuurit eivät ole repossa (lisenssi). Pikseliskin tehdään ensin: tools/rp_pixelskin.py.

- Mesh karsitaan (Decimate, collapse) noin 1500 kolmioon: selvästi kulmikas, pelin muiden mallien tyyliin.
- Materiaaliksi pikseliskin "Closest"-interpoloinnilla.
- Luuranko ja kävelyanimaatio viedään mukana (GLB, skinned mesh).
"""
import sys
import bpy

fbx, skin, out = sys.argv[1], sys.argv[2], sys.argv[3]
target = int(sys.argv[4]) if len(sys.argv) > 4 else 1800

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

# Karsinta (ennen armature-muokkainta, jotta painot säilyvät)
bpy.context.view_layer.objects.active = mesh
dec = mesh.modifiers.new('Decimate', 'DECIMATE')
dec.decimate_type = 'COLLAPSE'
dec.ratio = min(1.0, target / tris)
dec.use_collapse_triangulate = True
# Karsinnan voimakkuus vertex-ryhmällä: vartalo 1,0, pää (pää-, leuka-, silmä-, kaulaluiden painot) 0,3
#  -> päätä karsitaan vähemmän, jotta kasvot eivät vääristy
grp = mesh.vertex_groups.new(name='karsinta')
names = [vg.name for vg in mesh.vertex_groups if any(k in vg.name for k in ('_head', '_jaw', '_eye', '_neck', '_mouth', '_eyebrow', '_eyelid'))]
idx = {mesh.vertex_groups[n].index for n in names}
for v in mesh.data.vertices:
    w = max((g.weight for g in v.groups if g.group in idx), default=0.0)
    grp.add([v.index], 0.3 if w > 0.3 else 1.0, 'REPLACE')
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
