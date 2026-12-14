"""Valmiista eläinmalleista pelin eläimet: peura (Sketchfab-peura) ja hirvi (low-poly-hirvi).

Ajo:  python tools/blender/convert_animals.py <peuran glb> <hirven fbx> <hirven tekstuuri>
Lähdetiedostoja ei tallenneta repoon (lisenssit, koko); tuloksena assets/models/peura.glb ja hirvi.glb.

Vaiheet
1. Verkko lepoasentoon (vanha luuranko ja ohjaimet pois), käännetään katsomaan -Y-suuntaan, maa z = 0, ja
   skaalataan pelin mittoihin (säkäkorkeus).
2. Tahallinen yksinkertaistus (decimate): kulmikas low poly -ulkonäkö, joka sopii pelin tyyliin.
3. Uusi luuranko make_animals.py:n mallista (lantio, selkä, rinta, kaula, pää, häntä, jalkojen neljä nivelväliä).
   Nivelpisteet etsitään verkosta: jalan keskilinja korkeusviipaleittain, selkä- ja kaularanka poikkileikkausten
   keskeltä. Painot etäisyydestä luihin (sama kuin omissa eläimissä), sarvet jäykästi päähän.
4. Pikselitekstuuri: alkuperäinen tekstuuri pienennetään 128 px:iin ja värit lukitaan rajattuun palettiin.
   Hirven vihaiset vaaleat silmät maalataan tummiksi, luonnollisiksi eläimen silmiksi.
5. Peuralle tehdään sarvet (make_animals.deer_antlers). Hirven sarvet erotetaan verkosta värin perusteella.
   Sarvet ovat omana verkkonaan 'antlers', jotta pelissä ne voi piilottaa naarailta.
"""
import math
import os
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_animals as MA   # noqa: E402


def _activate(ob):
    for o in bpy.data.objects:
        if o is not None and o.name in bpy.context.view_layer.objects:
            o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


MA.activate = _activate   # make_animals.activate kävi läpi poistettuja objekteja (None)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'models')
TEXW = 128             # pikselitekstuurin koko


def clean_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def static_mesh(ob, frame=None):
    """Irrotetaan luurangosta: verkko lepoasentoon maailman koordinaatteihin. frame: otetaan verkko luurangon
    asennosta annetussa ruudussa (peuran lepoasento on tuonnissa rikki, mutta animaation 1. ruutu on seisova)."""
    if frame is not None:
        bpy.context.scene.frame_set(frame)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        ob.modifiers.clear()
        ob.data = me
    for m in list(ob.modifiers):
        ob.modifiers.remove(m)
    mw = ob.matrix_world.copy()
    ob.parent = None
    ob.matrix_world = mw
    MA.activate(ob)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for vg in list(ob.vertex_groups):
        ob.vertex_groups.remove(vg)
    for o in list(bpy.context.scene.objects):
        if o is not ob:
            bpy.data.objects.remove(o, do_unlink=True)
    return ob


def verts(ob):
    return np.array([v.co[:] for v in ob.data.vertices], np.float64)


def orient(ob, back_height):
    """Pystyakseli z, eteenpäin -y, maa 0, keskelle; skaalaus niin, että selän korkeus = back_height."""
    P = verts(ob)
    ext = P.max(0) - P.min(0)
    up = 2   # glTF- ja FBX-tuonnin jälkeen Blenderissä pystyakseli on z
    horiz = [0, 1]
    long_ax = horiz[int(np.argmax([ext[0], ext[1]]))]
    side_ax = horiz[1 - horiz.index(long_ax)]
    z = P[:, up]
    zmin, zmax = z.min(), z.max()
    top = P[z > zmin + (zmax - zmin) * 0.8]
    mid = (P[:, long_ax].max() + P[:, long_ax].min()) / 2
    front_sign = 1 if top[:, long_ax].mean() > mid else -1      # pää on korkeimmalla
    R = Matrix.Identity(4)
    if long_ax == 0:   # pitkä akseli x -> y
        R = Matrix.Rotation(-math.pi / 2 * front_sign, 4, 'Z') @ R
        # x = +front -> -y
    else:
        if front_sign > 0:
            R = Matrix.Rotation(math.pi, 4, 'Z')
    ob.data.transform(R)
    P = verts(ob)
    c = Vector(((P[:, 0].max() + P[:, 0].min()) / 2, (P[:, 1].max() + P[:, 1].min()) / 2, P[:, 2].min()))
    ob.data.transform(Matrix.Translation(-c))
    P = verts(ob)
    ymin, ymax = P[:, 1].min(), P[:, 1].max()
    L = ymax - ymin
    sl = P[(P[:, 1] > ymin + L * 0.45) & (P[:, 1] < ymin + L * 0.7)]   # selän keskiosa (ei pää/kaula)
    back = sl[:, 2].max()
    s = back_height / back
    ob.data.transform(Matrix.Scale(s, 4))
    ob.data.update()
    return s


def slice_center(P, mask):
    Q = P[mask]
    if len(Q) < 3:
        return None
    return Q.mean(0)


def landmarks(ob, H, kind):
    """Nivelpisteet N (x, y, z, r1, r2) samoilla nimillä kuin make_animals.deer_nodes."""
    P = verts(ob)
    ymin, ymax = P[:, 1].min(), P[:, 1].max()
    L = ymax - ymin
    N = {}
    # Jalat: alin osa (z < 0,35 H) jaetaan neljään neljännekseen; sarakkeen paikka sorkan läheltä
    low = P[P[:, 2] < 0.3 * H]
    ymid_low = (low[:, 1].max() + low[:, 1].min()) / 2
    cols = {}
    for sd, sx in (('L', 1), ('R', -1)):
        for fb, cond in (('f', low[:, 1] < ymid_low), ('b', low[:, 1] >= ymid_low)):
            Q = low[cond & (low[:, 0] * sx > 0)]
            cols[fb + sd] = Q.mean(0)
    leg_r = {}
    def leg_point(key, z, sx, fb, rad):
        c = cols[fb + ('L' if sx > 0 else 'R')]
        band = 0.03 * H
        m = (np.abs(P[:, 2] - z) < band) & (P[:, 0] * sx > 0.02 * H) & (np.abs(P[:, 1] - c[1]) < 0.16 * H)
        q = slice_center(P, m)
        if q is None or z > 0.62 * H:
            q = np.array([c[0], c[1], z])
        x = q[0] if z < 0.62 * H else c[0] * 0.95
        N[key] = (x, q[1], z, rad, rad)
    F = {'fs': (0.82, 0.11), 'fe': (0.59, 0.08), 'fk': (0.34, 0.05), 'ff': (0.092, 0.04), 'fh': (0.026, 0.04)}
    Bk = {'bs': (0.80, 0.14), 'bk': (0.58, 0.11), 'bh': (0.38, 0.05), 'bf': (0.092, 0.04), 'bt': (0.026, 0.04)}
    for sd, sx in (('L', 1), ('R', -1)):
        for k, (f, r) in F.items():
            leg_point(k + sd, f * H, sx, 'f', r * H / 0.98)
        for k, (f, r) in Bk.items():
            leg_point(k + sd, f * H, sx, 'b', r * H / 0.98)
    # kinner taaempana kuin polvi: otetaan verkosta (keskilinja), sorkat hieman eteen
    yF = (N['feL'][1] + N['feR'][1]) / 2
    yB = (N['bsL'][1] + N['bsR'][1]) / 2
    def body_center(y, zlo):
        m = (np.abs(P[:, 1] - y) < 0.03 * H) & (P[:, 2] > zlo) & (np.abs(P[:, 0]) < 0.5 * H)
        if m.sum() < 3:
            return np.array([0, y, 0.8 * H]), 0.3 * H
        zs = P[m][:, 2]
        return np.array([0, y, (zs.max() + zs.min()) / 2]), zs.max() - zs.min()
    def spine_pt(key, y, zlo=0.5):
        c, h = body_center(y, zlo * H)
        N[key] = (0, y, c[2], h * 0.45, h * 0.5)
    spine_pt('hip', yB)
    spine_pt('rump', yB + (ymax - yB) * 0.45)
    spine_pt('mid', yB + (yF - yB) * 0.5)
    spine_pt('chest', yF + (yB - yF) * 0.12)
    spine_pt('wither', yF - 0.06 * H)
    # häntä: taaimmainen kärki
    up = P[P[:, 2] > 0.6 * H]
    t = up[np.argmax(up[:, 1])]
    N['tail'] = (0, t[1], t[2], 0.04 * H, 0.04 * H)
    # pää ja kaula: kaulan keskilinja viipaleittain säästä turpaan (sarvet ja korvat pois: vain |x| pieni)
    body_front = P[(P[:, 1] < yF - 0.05 * H) & (P[:, 2] > 0.55 * H) & (np.abs(P[:, 0]) < 0.12 * H)]
    nose = body_front[np.argmin(body_front[:, 1])]
    N['nose'] = (0, nose[1], nose[2], 0.045 * H, 0.045 * H)
    head_len = 0.30 * H if kind == 'peura' else 0.42 * H
    ys = nose[1] + head_len
    m = (np.abs(P[:, 1] - ys) < 0.03 * H) & (np.abs(P[:, 0]) < 0.12 * H) & (P[:, 2] > 0.6 * H)
    zs = P[m][:, 2]
    zsk = (zs.max() + zs.min()) / 2 if len(zs) else nose[2] + 0.1 * H
    N['skull'] = (0, ys, zsk, 0.1 * H, 0.1 * H)
    w = np.array(N['wither'][:3]); s = np.array(N['skull'][:3])
    for key, f in (('neck1', 0.35), ('neck2', 0.72)):
        y = w[1] + (s[1] - w[1]) * f
        m = (np.abs(P[:, 1] - y) < 0.03 * H) & (np.abs(P[:, 0]) < 0.15 * H) & (P[:, 2] > w[2] - 0.25 * H)
        zz = P[m][:, 2]
        zc = (zz.max() + zz.min()) / 2 if len(zz) else w[2] + (s[2] - w[2]) * f
        r = (zz.max() - zz.min()) * 0.45 if len(zz) else 0.12 * H
        N[key] = (0, y, zc, r, r)
    for k in ('snout', 'muzzle', 'bell1', 'bell2'):
        N[k] = N['skull']
    return N


def image_np(img):
    """Blender-kuva -> (h, w, 3) 0..1, rivi 0 = UV v = 0 (alareuna)."""
    w, h = img.size
    return np.array(img.pixels[:], np.float32).reshape(h, w, 4)[..., :3].copy()


def mesh_from_arrays(name, P, U, I):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(p) for p in P], [], [tuple(int(i) for i in t) for t in I])
    uvl = me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        for li in poly.loop_indices:
            uvl.data[li].uv = tuple(U[me.loops[li].vertex_index])
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def mesh_arrays(ob):
    """Verkon kolmiot ja kulmakohtaiset UV:t (lähdemallin näytteenottoon)."""
    me = ob.data
    me.calc_loop_triangles()
    uvl = me.uv_layers.active.data
    P = np.array([v.co[:] for v in me.vertices], np.float64)
    T = np.array([t.vertices[:] for t in me.loop_triangles], np.int64)
    TU = np.array([[uvl[l].uv[:] for l in t.loops] for t in me.loop_triangles], np.float64)
    return P, T, TU


def quantize(X, k, seed=1, sat=1.12):
    """K-means paletti (k väriä): rajattu pikselitaiteen paletti; hieman lisää kylläisyyttä."""
    X = X.astype(np.float64)
    l = X.mean(1, keepdims=True)
    X = np.clip(l + (X - l) * sat, 0, 255)
    rng = np.random.default_rng(seed)
    C = X[rng.choice(len(X), min(k, len(X)), replace=False)]
    for _ in range(30):
        d = ((X[:, None] - C[None]) ** 2).sum(-1)
        a = d.argmin(1)
        for j in range(len(C)):
            if (a == j).any():
                C[j] = X[a == j].mean(0)
    return C[a]


def make_image(name, rgb):
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=False)
    px = np.ones((h, w, 4), np.float32)
    px[..., :3] = rgb[::-1] / 255.0
    img.pixels.foreach_set(px.ravel())
    img.pack()
    return img


def bake_texture(ob, src, n, eye_fn=None, antler_cols=((90, 68, 46), (222, 206, 172)), k=18):
    """Pikselitekstuuri: jokaiselle uuden UV-kartan pikselille 3D-paikka (make_animals.texel_maps), siitä lähin
    kohta alkuperäisen mallin pinnalla (BVH) ja sen UV:sta väri alkuperäisestä tekstuurista (pikselin kokoisen alueen
    keskiarvo, ei UV-saarten välistä mustaa taustaa). Sarvet (peura) maalataan tyvestä kärkeen tummasta vaaleaan.
    Lopuksi vartalon värit rajattuun palettiin ja saarten reunoja täytetään (ei saumoja)."""
    from mathutils.bvhtree import BVHTree
    SP, ST, STU, simg = src
    tree = BVHTree.FromPolygons([tuple(p) for p in SP], [tuple(int(i) for i in t) for t in ST])
    pos, nor, prt = MA.texel_maps(ob, n)
    sh, sw = simg.shape[:2]
    rad = max(1, sw // n // 2)
    out = np.full((n, n, 3), np.nan)
    body = []
    if (prt == 2).any():
        za = pos[prt == 2][:, 2]
        z0, z1 = np.nanmin(za), np.nanmax(za)
    for y in range(n):
        for x in range(n):
            p = pos[y, x]
            if np.isnan(p[0]):
                continue
            if prt[y, x] == 2 and antler_cols:
                t = (p[2] - z0) / max(1e-6, z1 - z0)
                c = np.array(antler_cols[0]) * (1 - t) + np.array(antler_cols[1]) * t
                out[y, x] = np.round(c / 14) * 14
                continue
            loc, _, fi, _ = tree.find_nearest(Vector(p))
            if fi is None:
                continue
            a, b, c = SP[ST[fi]]
            v0, v1, v2 = b - a, c - a, np.array(loc[:]) - a
            d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1
            den = (d00 * d11 - d01 * d01) or 1e-12
            wb = (d11 * d20 - d01 * d21) / den
            wc = (d00 * d21 - d01 * d20) / den
            uv = STU[fi][0] * (1 - wb - wc) + STU[fi][1] * wb + STU[fi][2] * wc
            if eye_fn is not None:
                e = eye_fn(uv)
                if e is not None:
                    out[y, x] = e
                    continue
            px, py = int(uv[0] % 1 * sw), int(uv[1] % 1 * sh)
            win = simg[max(0, py - rad):py + rad + 1, max(0, px - rad):px + rad + 1].reshape(-1, 3)
            br = win.sum(1)
            win = win[br > 0.08] if (br > 0.08).any() else win
            out[y, x] = win.mean(0) * 255
            body.append((y, x))
    if body:
        ys, xs = np.array(body).T
        out[ys, xs] = quantize(out[ys, xs], k)
    filled = ~np.isnan(out[..., 0])
    for _ in range(4):
        acc = np.zeros((n, n, 3)); cnt = np.zeros((n, n))
        o0 = np.nan_to_num(out)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sf = np.roll(filled, (dy, dx), (0, 1)); so = np.roll(o0, (dy, dx), (0, 1))
            acc += so * sf[..., None]; cnt += sf
        m = ~filled & (cnt > 0)
        out[m] = acc[m] / cnt[m][:, None]
        filled = filled | m
    out[~filled] = np.nanmean(out[filled], 0)
    return np.clip(out, 0, 255)


def uv_project(ob):
    MA.activate(ob)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT')


def finish(species, ob, N, rgb):
    """Luuranko, painot, materiaali ja vienti (sama rakenne kuin make_animals.build). ob: vartalo ja sarvet
    samassa verkossa, ryhmät P_body ja P_antler."""
    img = make_image(species + '_tex', rgb)
    mat = MA.material(species, img)
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    ob.name = species
    MA.activate(ob)
    bpy.ops.object.shade_smooth()
    arm = MA.make_armature(species + '_rig', N, {})
    MA.activate(ob)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_NAME')
    # painot vain vartalolle; sarvet jäykästi päähän
    g = ob.vertex_groups['P_body']
    ga = ob.vertex_groups.get('P_antler')
    if ga:
        ids = [v.index for v in ob.data.vertices if any(x.group == ga.index for x in v.groups)]
        g.remove(ids)
    MA.distance_weights(ob, N)
    if ga:
        MA.rigid_weights(ob, 'P_antler', 'head')
        MA.activate(ob)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='DESELECT')
        bpy.ops.object.mode_set(mode='OBJECT')
        for v in ob.data.vertices:
            v.select = any(x.group == ga.index for x in v.groups)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.separate(type='SELECTED')
        bpy.ops.object.mode_set(mode='OBJECT')
        for o in bpy.context.scene.objects:
            if o.type == 'MESH' and o is not ob:
                o.name = 'antlers'
    ob.name = 'body'
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH':
            for vg in list(o.vertex_groups):
                if vg.name.startswith('P_'):
                    o.vertex_groups.remove(vg)
    tris = sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == 'MESH')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, species + '.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, species + '.glb'), export_format='GLB', export_skins=True,
                              export_animations=False, export_yup=True, export_apply=False)
    print(species, 'monikulmioita', tris, 'kt', os.path.getsize(os.path.join(OUT, species + '.glb')) // 1024)
    print(species, 'N', {k: tuple(round(x, 3) for x in v[:3]) for k, v in N.items()})
    from PIL import Image
    Image.fromarray(rgb.astype(np.uint8)).resize((rgb.shape[1] * 4, rgb.shape[0] * 4), Image.NEAREST).save(f'/tmp/{species}_tex.png')


def decimate(ob, target_tris):
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    dc = ob.modifiers.new('dec', 'DECIMATE')
    dc.ratio = min(1.0, target_tris / tris)
    MA.apply_mods(ob)


def prepare(ob, H):
    """Lähdeverkko pelin suuntaan ja kokoon; kopio jää alkuperäisen tarkkuuden näytteenottoa varten."""
    orient(ob, H)
    src = ob.copy()
    src.data = ob.data.copy()
    bpy.context.scene.collection.objects.link(src)
    return src


def build_peura(baked_json, tex_png):
    """baked_json: peuran verkko siinä asennossa, jossa three.js sen piirtää (tools/blender/bake_skinned.cjs):
    Blenderin glTF-tuonnissa tämän mallin lepoasento hajoaa (jalat IK-luilla)."""
    import json
    clean_scene()
    d = json.load(open(baked_json))
    P = np.array(d['P']).reshape(-1, 3)
    P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)                    # glTF (y ylös) -> Blender (z ylös)
    U = np.array(d['U']).reshape(-1, 2)
    U[:, 1] = 1 - U[:, 1]                                            # glTF:n v ylhäältä, Blenderin alhaalta
    I = np.array(d['I']).reshape(-1, 3)
    ob = mesh_from_arrays('peura', P, U, I)
    bm = bmesh.new()                       # three.js-verkossa kärjet on jaettu UV-saumoista: hitsataan yhteen
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.to_mesh(ob.data)
    bm.free()
    H = 0.98
    src = prepare(ob, H)
    timg = bpy.data.images.load(tex_png)
    SP, ST, STU = mesh_arrays(src)
    decimate(ob, 1150)
    N = landmarks(ob, H, 'peura')
    MA.tag(ob, 'P_body')
    an = MA.deer_antlers(N)
    sk = Vector(N['skull'][:3])
    an.data.transform(Matrix.Translation(sk) @ Matrix.Scale(0.56, 4) @ Matrix.Translation(-sk))
    for vg in list(an.vertex_groups):
        an.vertex_groups.remove(vg)
    MA.tag(an, 'P_antler')
    bpy.data.objects.remove(src, do_unlink=True)
    ob = MA.join([ob, an])
    uv_project(ob)
    rgb = bake_texture(ob, (SP, ST, STU, image_np(timg)), TEXW, k=18)
    finish('peura', ob, N, rgb)


def build_hirvi(src_fbx, tex):
    clean_scene()
    bpy.ops.import_scene.fbx(filepath=src_fbx)
    body = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
    timg = bpy.data.images.load(tex)
    ob = static_mesh(body)
    H = 1.64
    src = prepare(ob, H)
    SP, ST, STU = mesh_arrays(src)
    full = image_np(timg)
    h, w = full.shape[:2]
    # sarvet tunnistetaan alkuperäisen tekstuurin väristä (vaalea luunvärinen); koko sarvi valitaan liitettynä
    MA.activate(ob)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='DESELECT')
    bpy.ops.object.mode_set(mode='OBJECT')
    me = ob.data
    uvl = me.uv_layers.active.data
    for p in me.polygons:
        u = sum(uvl[li].uv[0] for li in p.loop_indices) / len(p.loop_indices)
        v = sum(uvl[li].uv[1] for li in p.loop_indices) / len(p.loop_indices)
        c = full[min(h - 1, int(v * h)), min(w - 1, int(u * w))]
        p.select = bool(c[0] > 0.55 and c[1] > 0.5 and c[2] > 0.3 and c[1] > c[2] * 1.15)
    print('hirvi: sarvitahkoja', sum(p.select for p in me.polygons), '/', len(me.polygons))
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_linked(delimit={'UV'})       # sarven UV-saari kokonaan (varjoisat kohdat mukaan)
    bpy.ops.mesh.separate(type='SELECTED')
    bpy.ops.object.mode_set(mode='OBJECT')
    an = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o not in (ob, src)][0]
    decimate(ob, 1100)
    decimate(an, 320)
    N = landmarks(ob, H, 'hirvi')
    MA.tag(ob, 'P_body')
    MA.tag(an, 'P_antler')
    bpy.data.objects.remove(src, do_unlink=True)
    ob = MA.join([ob, an])
    uv_project(ob)

    def eye(uv):
        """Vaaleat, vihaisen näköiset silmämunat tummiksi (hirven silmä on tumma), pieni heijastus."""
        for cx in (0.45, 0.585):
            dx, dy = uv[0] - cx, (1 - uv[1]) - 0.905
            if math.hypot(dx, dy) < 0.085:
                return np.array([120, 104, 96]) if (dx < -0.01 and dy < -0.01 and math.hypot(dx, dy) < 0.03) else np.array([30, 22, 18])
        return None
    rgb = bake_texture(ob, (SP, ST, STU, full), TEXW, eye_fn=eye, antler_cols=None, k=16)
    finish('hirvi', ob, N, rgb)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('-')]
    deer_json, deer_tex, moose, mtex = args[:4]
    only = set(args[4:])
    if not only or 'peura' in only:
        build_peura(deer_json, deer_tex)
    if not only or 'hirvi' in only:
        build_hirvi(moose, mtex)
