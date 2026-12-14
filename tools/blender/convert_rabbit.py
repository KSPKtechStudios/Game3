"""Jänis valmiista mallista (Sketchfab "Rabbit Rigged", FourthGreen, CC BY 4.0): luuranko ja juoksuanimaatio säilyvät,
verkkoa yksinkertaistetaan (low poly) ja tekstuuri tehdään pikselitaiteeksi (64 px, rajattu paletti).

Ajo:  python tools/blender/convert_rabbit.py <rabbit_rigged.glb>
Tulos: assets/models/janis.glb (lähdetiedostoa ei tallenneta repoon).
"""
import os
import sys

import bpy
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'models')
TEX = 64


def quantize(X, k, seed=1, sat=1.1):
    X = X.astype(np.float64)
    l = X.mean(1, keepdims=True)
    X = np.clip(l + (X - l) * sat, 0, 255)
    rng = np.random.default_rng(seed)
    C = X[rng.choice(len(X), k, replace=False)]
    for _ in range(30):
        a = ((X[:, None] - C[None]) ** 2).sum(-1).argmin(1)
        for j in range(k):
            if (a == j).any():
                C[j] = X[a == j].mean(0)
    return C[a]


def main(src):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    body = max(meshes, key=lambda o: len(o.data.polygons) if o.vertex_groups else -1)
    for o in meshes:
        if o is not body:
            bpy.data.objects.remove(o, do_unlink=True)
    # yksinkertaistus ennen luurankoa (painot säilyvät kärkiryhminä)
    for o in bpy.data.objects:
        if o is not None and o.name in bpy.context.view_layer.objects:
            o.select_set(False)
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    dc = body.modifiers.new('dec', 'DECIMATE')
    dc.ratio = 700 / max(1, sum(len(p.vertices) - 2 for p in body.data.polygons))
    bpy.ops.object.modifier_move_to_index(modifier='dec', index=0)
    bpy.ops.object.modifier_apply(modifier='dec')
    # pikselitekstuuri: alkuperäinen pienennetään alueen keskiarvona ja värit lukitaan paletiksi
    img = None
    for n in body.data.materials[0].node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image:
            img, node = n.image, n
    w, h = img.size
    px = np.array(img.pixels[:], np.float32).reshape(h, w, 4)
    f = w // TEX
    blk = px[:f * TEX, :f * TEX, :3].reshape(TEX, f, TEX, f, 3)
    small = blk.mean((1, 3)) * 255
    lum = blk.mean(-1)
    dark = lum.min((1, 3)) < 0.16                       # silmät ja nenä: tumma yksityiskohta säilyy (keskiarvo haalisti)
    small[dark] = np.array([24, 16, 12])
    q = quantize(small.reshape(-1, 3), 12).reshape(TEX, TEX, 3)
    q[dark] = np.array([24, 16, 12])
    out = bpy.data.images.new('janis_tex', TEX, TEX, alpha=False)
    o4 = np.ones((TEX, TEX, 4), np.float32)
    o4[..., :3] = q / 255
    out.pixels.foreach_set(o4.ravel())
    out.pack()
    node.image = out
    node.interpolation = 'Closest'
    tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'janis.glb'), export_format='GLB', export_skins=True,
                              export_animations=True, export_yup=True)
    print('janis kolmioita', tris, 'kt', os.path.getsize(os.path.join(OUT, 'janis.glb')) // 1024)


if __name__ == '__main__':
    main([a for a in sys.argv[1:] if not a.startswith('-')][0])
