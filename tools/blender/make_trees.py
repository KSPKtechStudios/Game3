"""Sarajan puumallit Blenderissä.

Ajetaan Blenderin Python-moduulilla (pip install bpy) tai Blenderin komentoriviltä:
    python tools/blender/make_trees.py            # bpy-moduuli
    blender -b -P tools/blender/make_trees.py     # Blender-sovellus

Tuottaa assets/models/*.glb (pelissä käytetyt) ja *.blend (muokattava lähde).
Jokaisessa mallissa on kaksi objektia:
  trunk   – runko ja oksat (materiaali "bark", kaarnatekstuuri)
  foliage – oksakortit / neulastupsut (materiaali "needles", alphatestattu pikselitekstuuri)
Tekstuurit tehdään pelissä (src/textures.js), joten Blenderissä tarvitaan vain geometria ja UV:t.
Tyyli: suhteellisen realistinen siluetti, pieni kantikkuus (vähän segmenttejä).
"""
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'models')
os.makedirs(OUT, exist_ok=True)

UP = Vector((0, 0, 1))  # Blenderissä Z on ylös; glTF-vienti kääntää Y-ylös-muotoon


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    return m


class Builder:
    """Kerää kolmioita/nelikulmioita UV-koordinaatteineen ja luo niistä Blender-objektin."""

    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')

    def face(self, pts, uvs):
        verts = [self.bm.verts.new(p) for p in pts]
        f = self.bm.faces.new(verts)
        for loop, uv in zip(f.loops, uvs):
            loop[self.uv].uv = uv
        return f

    def finish(self, name, mat_name, smooth=True):
        me = bpy.data.meshes.new(name)
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        self.bm.to_mesh(me)
        self.bm.free()
        for p in me.polygons:
            p.use_smooth = smooth
        me.materials.append(material(mat_name))
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def tube(b, path, radii, sides, v_scale=0.5, u_repeat=2.0):
    """Kartioituva putki polkua pitkin (runko, oksat). Saumakohdan pisteet tuplataan UV:n vuoksi."""
    rings = []
    for i, (p, r) in enumerate(zip(path, radii)):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        a = d.cross(Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))).normalized()
        c = d.cross(a).normalized()
        ring = []
        for j in range(sides + 1):
            t = j / sides * math.tau
            ring.append(p + (a * math.cos(t) + c * math.sin(t)) * r)
        rings.append(ring)
    length = 0.0
    vs = [0.0]
    for i in range(1, len(path)):
        length += (path[i] - path[i - 1]).length
        vs.append(length * v_scale)
    for i in range(len(rings) - 1):
        for j in range(sides):
            u0, u1 = j / sides * u_repeat, (j + 1) / sides * u_repeat
            b.face([rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]],
                   [(u0, vs[i]), (u1, vs[i]), (u1, vs[i + 1]), (u0, vs[i + 1])])


def trunk_path(h, segs, bend, rng):
    pts = []
    ph1, ph2 = rng.uniform(0, 6.28), rng.uniform(0, 6.28)
    for i in range(segs + 1):
        t = i / segs
        x = math.sin(t * 2.3 + ph1) * bend * t + math.sin(t * 7.1 + ph2) * bend * 0.25
        y = math.cos(t * 1.9 + ph2) * bend * t + math.sin(t * 5.3 + ph1) * bend * 0.25
        pts.append(Vector((x, y, t * h)))
    return pts


def axis_at(path, z):
    """Rungon keskipiste korkeudella z."""
    for i in range(len(path) - 1):
        if path[i].z <= z <= path[i + 1].z:
            t = (z - path[i].z) / max(path[i + 1].z - path[i].z, 1e-6)
            return path[i].lerp(path[i + 1], t)
    return path[-1].copy()


def branch_card(b, base, direction, length, width, droop, roll, rows=2):
    """Taitettu oksakortti: keskiruoti pitkin oksaa, reunat hieman alempana (V-muoto),
    ja kärki roikkuu alas (droop). UV: v = 0 tyvessä, 1 kärjessä; u = 0..1 poikittain."""
    side = direction.cross(UP)
    if side.length < 1e-4:
        side = Vector((1, 0, 0))
    side.normalize()
    side = Matrix.Rotation(roll, 3, direction) @ side
    fold = direction.cross(side).normalized() * (width * 0.18)
    spine, left, right = [], [], []
    for i in range(rows + 1):
        t = i / rows
        p = base + direction * (length * t) - UP * (droop * length * t * t)
        w = width * (0.35 + 0.65 * math.sin(min(1.0, t * 1.3 + 0.15) * math.pi * 0.9))
        spine.append(p)
        left.append(p - side * (w * 0.5) - fold)
        right.append(p + side * (w * 0.5) - fold)
    for i in range(rows):
        v0, v1 = i / rows, (i + 1) / rows
        b.face([left[i], spine[i], spine[i + 1], left[i + 1]], [(0, v0), (0.5, v0), (0.5, v1), (0, v1)])
        b.face([spine[i], right[i], right[i + 1], spine[i + 1]], [(0.5, v0), (1, v0), (1, v1), (0.5, v1)])


def tuft(b, center, size, rng, cards=5):
    """Männyn neulastupsu: tähtimäisesti ristikkäisiä, enimmäkseen vaakatasoisia kortteja."""
    for k in range(cards):
        yaw = k / cards * math.pi + rng.uniform(-0.3, 0.3)
        tilt = rng.uniform(0.15, 0.6) if k % 2 else rng.uniform(-0.2, 0.25)
        d = Vector((math.cos(yaw), math.sin(yaw), 0))
        s = d.cross(UP).normalized()
        s = (s * math.cos(tilt) + UP * math.sin(tilt)).normalized()
        sz = size * rng.uniform(0.8, 1.15)
        p0 = center - d * sz * 0.5 - s * sz * 0.5
        p1 = center + d * sz * 0.5 - s * sz * 0.5
        p2 = center + d * sz * 0.5 + s * sz * 0.5
        p3 = center - d * sz * 0.5 + s * sz * 0.5
        b.face([p0, p1, p2, p3], [(0, 0), (1, 0), (1, 1), (0, 1)])


# ---------------- Kuusi ----------------
def spruce(name, h, bare, max_len, spacing, per_whorl, seed):
    rng = random.Random(seed)
    reset()
    trunk_b = Builder()
    path = trunk_path(h, 10, h * 0.006, rng)
    r0 = 0.11 + h * 0.014
    radii = [r0 * (1.35 if i == 0 else 1.0) * (1 - (i / 10) * 0.9) + 0.03 for i in range(11)]
    tube(trunk_b, path, radii, 8, v_scale=0.42)
    fol = Builder()
    z = bare
    whorl = 0
    while z < h - 0.4:
        t = (z - bare) / max(h - bare, 1e-3)
        L = (max_len * (1 - t) ** 0.95 + 0.35) * rng.uniform(0.85, 1.12)
        n = per_whorl if t < 0.85 else max(3, per_whorl - 1)
        c = axis_at(path, z)
        a0 = rng.uniform(0, math.tau)
        for k in range(n):
            a = a0 + k / n * math.tau + rng.uniform(-0.25, 0.25)
            lift = 0.25 * t - 0.1 + rng.uniform(-0.05, 0.08)   # alaoksat laskevat, latva nousee
            d = Vector((math.cos(a), math.sin(a), lift)).normalized()
            branch_card(fol, c + d * 0.05, d, L, L * 0.9, droop=0.28 * (1 - t) + 0.05, roll=rng.uniform(-0.25, 0.25))
            # kuiva oksantynkä/runko-oksa kortin alla (näkyy alhaalta katsottaessa)
            if L > 1.2 and k % 2 == 0:
                tube(trunk_b, [c, c + d * L * 0.6 - UP * 0.1], [0.035, 0.012], 4, v_scale=1.0, u_repeat=0.5)
        z += spacing * rng.uniform(0.85, 1.15)
        whorl += 1
    # latvakärki
    top = axis_at(path, h - 0.4)
    branch_card(fol, top, UP, 1.1, 0.5, 0.0, 0.0, rows=1)
    branch_card(fol, top, UP, 1.1, 0.5, 0.0, math.pi / 2, rows=1)
    # kuolleet alaoksat vanhoissa kuusissa
    for k in range(int(bare * 1.6)):
        zz = rng.uniform(1.2, bare)
        a = rng.uniform(0, math.tau)
        d = Vector((math.cos(a), math.sin(a), -0.25)).normalized()
        c = axis_at(path, zz)
        tube(trunk_b, [c, c + d * rng.uniform(0.6, 1.8)], [0.03, 0.008], 3, v_scale=1.0, u_repeat=0.5)
    trunk_b.finish('trunk', 'bark')
    fol.finish('foliage', 'needles')
    export(name)


# ---------------- Mänty / honka ----------------
def pine(name, h, crown_start, limbs, tuft_size, bend, seed):
    rng = random.Random(seed)
    reset()
    trunk_b = Builder()
    path = trunk_path(h, 12, bend, rng)
    r0 = 0.1 + h * 0.016
    radii = [r0 * (1.3 if i == 0 else 1.0) * (1 - (i / 12) * 0.85) + 0.03 for i in range(13)]
    tube(trunk_b, path, radii, 8, v_scale=0.42)
    fol = Builder()
    for k in range(limbs):
        t = k / max(limbs - 1, 1)
        z = crown_start + (h - crown_start) * (0.05 + 0.9 * t) + rng.uniform(-0.4, 0.4)
        c = axis_at(path, z)
        a = k * 2.399 + rng.uniform(-0.3, 0.3)
        L = (h - crown_start) * (0.55 * (1 - t) + 0.18) * rng.uniform(0.8, 1.2) + 0.8
        rise = 0.25 + 0.4 * t
        mid = c + Vector((math.cos(a), math.sin(a), 0)) * (L * 0.55) + UP * (L * rise * 0.35)
        end = c + Vector((math.cos(a + rng.uniform(-0.3, 0.3)), math.sin(a + rng.uniform(-0.3, 0.3)), 0)) * L + UP * (L * rise)
        tube(trunk_b, [c, mid, end], [0.09 * (1 - t * 0.5) + 0.03, 0.05, 0.02], 5, v_scale=0.8, u_repeat=1.0)
        tuft(fol, end + UP * 0.15, tuft_size * rng.uniform(0.9, 1.2), rng, cards=6)
        tuft(fol, mid + UP * 0.35, tuft_size * rng.uniform(0.6, 0.85), rng, cards=4)
        # sivuhaara
        sa = a + rng.choice([-1, 1]) * rng.uniform(0.6, 1.1)
        side = mid + Vector((math.cos(sa), math.sin(sa), 0.35)).normalized() * L * 0.4
        tube(trunk_b, [mid, side], [0.035, 0.015], 4, v_scale=0.8, u_repeat=0.5)
        tuft(fol, side + UP * 0.1, tuft_size * rng.uniform(0.7, 0.95), rng, cards=5)
    tuft(fol, path[-1] + UP * 0.2, tuft_size * 0.9, rng, cards=6)
    # kuivat oksantyngät paljaassa rungossa
    for k in range(int(crown_start * 0.8)):
        zz = rng.uniform(2.5, crown_start)
        a = rng.uniform(0, math.tau)
        d = Vector((math.cos(a), math.sin(a), rng.uniform(-0.3, 0.1))).normalized()
        c = axis_at(path, zz)
        tube(trunk_b, [c, c + d * rng.uniform(0.4, 1.4)], [0.03, 0.008], 3, v_scale=1.0, u_repeat=0.5)
    trunk_b.finish('trunk', 'bark')
    fol.finish('foliage', 'needles')
    export(name)


def export(name):
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, name + '.blend'))
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT, name + '.glb'), export_format='GLB',
        export_apply=True, export_normals=True, export_texcoords=True, export_materials='PLACEHOLDER',
    )
    print('wrote', name)


if __name__ == '__main__':
    spruce('kuusi', h=12, bare=1.4, max_len=2.8, spacing=0.55, per_whorl=5, seed=11)
    spruce('aarnikuusi', h=26, bare=7.0, max_len=3.6, spacing=0.62, per_whorl=5, seed=12)
    pine('manty', h=11, crown_start=6.0, limbs=7, tuft_size=1.9, bend=0.35, seed=21)
    pine('honka', h=27, crown_start=19.0, limbs=9, tuft_size=2.3, bend=0.7, seed=22)
