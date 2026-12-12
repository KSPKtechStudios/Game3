"""Sijaintikartta pikseliskiniä varten: jokaiselle tekstuurin pikselille sen 3D-sijainti mallin lepoasennossa.

Ajo:  python tools/blender/rp_posmap.py <hahmo.fbx> <ulos.npy> [koko]
Pikseliskin (tools/rp_pixelskin.py) käyttää karttaa maalatakseen parran, kulmat ja silmäkuopat 3D-alueiden mukaan
(kasvojen UV-saari on vino ja pirstaleinen, joten maalaus suoraan UV-tasossa olisi epätarkkaa).
"""
import sys
import bpy
import numpy as np

fbx, out = sys.argv[1], sys.argv[2]
N = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx)
mesh = next(o for o in bpy.data.objects if o.type == 'MESH')
me = mesh.data
me.calc_loop_triangles()
mw = mesh.matrix_world
P = np.array([tuple(mw @ v.co) for v in me.vertices], np.float32)
uvl = me.uv_layers.active.data
pos = np.full((N, N, 3), np.nan, np.float32)
for t in me.loop_triangles:
    uv = np.array([tuple(uvl[l].uv) for l in t.loops], np.float32) * N
    uv[:, 1] = N - uv[:, 1]                       # kuvan rivit ylhäältä alas
    xyz = P[list(t.vertices)]
    x0, y0 = np.floor(uv.min(0)).astype(int); x1, y1 = np.ceil(uv.max(0)).astype(int)
    x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, N - 1), min(y1, N - 1)
    if x1 < x0 or y1 < y0: continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
    (ax, ay), (bx, by), (cx, cy) = uv
    den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(den) < 1e-9: continue
    w0 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / den
    w1 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / den
    w2 = 1 - w0 - w1
    ins = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
    if not ins.any(): continue
    p = w0[..., None] * xyz[0] + w1[..., None] * xyz[1] + w2[..., None] * xyz[2]
    sub = pos[y0:y1 + 1, x0:x1 + 1]
    sub[ins] = p[ins]
np.save(out, pos)
print('POSMAP', out, N, 'täytetty', float(np.isfinite(pos[..., 0]).mean()))
