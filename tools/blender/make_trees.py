"""Sarajan puumallit Blenderissä (v2).

Ajo:
    pip install bpy && python tools/blender/make_trees.py      # Blender Python-moduulina
    blender -b -P tools/blender/make_trees.py                   # tai Blender-sovelluksella

Tuottaa assets/models/<puu>.glb + <puu>_lod.glb (kaukomalli) sekä muokattavat <puu>.blend-lähteet.
Jokaisessa mallissa kaksi objektia:
  trunk   – runko, oksat ja tyngät (materiaali "bark")
  foliage – oksakortit / neulastupsut (materiaali "needles", alphatestattu pikselitekstuuri)
Tekstuurit tehdään pelissä (src/textures.js); Blenderissä määritellään siluetti, geometria ja UV:t.

UV-sopimukset (pelin tekstuurit olettavat nämä):
  - Kuusen runko: kaarnaruutu toistuu (u 2 kierrosta, v 1 / 4 m).
  - Männyn runko: v = 0..1 koko rungon matkalta (tekstuurissa alhaalla paksu harmaa kaarna, ylhäällä oranssi).
    Oksat käyttävät tekstuurin yläosaa (v ≈ 0.85–1).
  - Oksakortti: v = 0 tyvi, 1 kärki; u = 0..1 poikittain, keskiruoti u = 0.5.
  - Neulastupsu: koko kortti 0..1, tupsun keskipiste kortin keskellä.
"""
import math
import os
import random

import bpy
import bmesh
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'models')
os.makedirs(OUT, exist_ok=True)
UP = Vector((0, 0, 1))  # Blenderissä Z ylös; glTF-vienti kääntää Y-ylös-muotoon


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


class Builder:
    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')
        self.tris = 0

    def face(self, pts, uvs):
        verts = [self.bm.verts.new(p) for p in pts]
        f = self.bm.faces.new(verts)
        for loop, uv in zip(f.loops, uvs):
            loop[self.uv].uv = uv
        self.tris += len(pts) - 2

    def finish(self, name, mat_name):
        me = bpy.data.meshes.new(name)
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        self.bm.to_mesh(me)
        self.bm.free()
        for p in me.polygons:
            p.use_smooth = True
        me.materials.append(bpy.data.materials.get(mat_name) or bpy.data.materials.new(mat_name))
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def frame(d):
    a = d.cross(Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))).normalized()
    return a, d.cross(a).normalized()


def tube(b, path, radii, sides, v_scale, u_repeat=1.0, v_off=0.0):
    """Kartioituva putki polkua pitkin; saumapisteet tuplataan UV:n vuoksi."""
    rings = []
    for i, (p, r) in enumerate(zip(path, radii)):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        a, c = frame(d)
        rings.append([p + (a * math.cos(j / sides * math.tau) + c * math.sin(j / sides * math.tau)) * r for j in range(sides + 1)])
    vs, acc = [v_off], 0.0
    for i in range(1, len(path)):
        acc += (path[i] - path[i - 1]).length
        vs.append(v_off + acc * v_scale)
    for i in range(len(rings) - 1):
        for j in range(sides):
            u0, u1 = j / sides * u_repeat, (j + 1) / sides * u_repeat
            b.face([rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]],
                   [(u0, vs[i]), (u1, vs[i]), (u1, vs[i + 1]), (u0, vs[i + 1])])


def trunk_path(h, segs, bend, rng, kink=0.0):
    ph = [rng.uniform(0, 6.28) for _ in range(4)]
    pts = []
    for i in range(segs + 1):
        t = i / segs
        x = math.sin(t * 2.3 + ph[0]) * bend * t + math.sin(t * 7.1 + ph[1]) * bend * 0.22
        y = math.cos(t * 1.9 + ph[2]) * bend * t + math.sin(t * 5.3 + ph[3]) * bend * 0.22
        if kink and t > 0.55:
            x += (t - 0.55) * kink
        pts.append(Vector((x, y, t * h)))
    return pts


def axis_at(path, z):
    for i in range(len(path) - 1):
        if path[i].z <= z <= path[i + 1].z:
            t = (z - path[i].z) / max(path[i + 1].z - path[i].z, 1e-6)
            return path[i].lerp(path[i + 1], t)
    return path[-1].copy()


def trunk_radii(n, r0, flare=1.45):
    out = []
    for i in range(n + 1):
        t = i / n
        r = r0 * (1 - t * 0.88) + 0.025
        if i == 0:
            r *= flare
        out.append(r)
    return out


# ---------------- Kuusi ----------------
def spruce_branch(b, base, d, L, droop, upturn, roll, rows):
    """Kuusen oksa: roikkuu keskeltä ja kärki kääntyy ylös. Kortti on taitettu (V), jotta sillä on syvyyttä."""
    side = d.cross(UP)
    side = Vector((1, 0, 0)) if side.length < 1e-4 else side.normalized()
    side = Matrix.Rotation(roll, 3, d) @ side
    W = L * 0.95
    spine, left, right = [], [], []
    for i in range(rows + 1):
        t = i / rows
        z = L * (-droop * t + (droop + upturn) * t ** 3)
        p = base + d * (L * t) + UP * z
        w = W * (0.3 + 0.7 * math.sin(min(1.0, t * 1.2 + 0.12) * math.pi * 0.9))
        fold = UP * (w * 0.12)
        spine.append(p)
        left.append(p - side * (w * 0.5) - fold)
        right.append(p + side * (w * 0.5) - fold)
    for i in range(rows):
        v0, v1 = i / rows, (i + 1) / rows
        b.face([left[i], spine[i], spine[i + 1], left[i + 1]], [(0, v0), (0.5, v0), (0.5, v1), (0, v1)])
        b.face([spine[i], right[i], right[i + 1], spine[i + 1]], [(0.5, v0), (1, v0), (1, v1), (0.5, v1)])


def spruce(name, h, bare, max_len, spacing, per_whorl, seed, lod=False):
    rng = random.Random(seed)
    reset()
    tb, fb = Builder(), Builder()
    path = trunk_path(h, 10, h * 0.005, rng)
    tube(tb, path, trunk_radii(10, 0.1 + h * 0.015), 6 if lod else 9, v_scale=0.25, u_repeat=2.0)
    if lod:
        spacing *= 1.9
        per_whorl = max(4, per_whorl - 1)
    z = bare
    while z < h - 0.5:
        t = (z - bare) / max(h - bare, 1e-3)
        L = (max_len * (1 - t) ** 0.9 + 0.4) * rng.uniform(0.88, 1.1) * (1.12 if lod else 1.0)
        n = per_whorl if t < 0.8 else max(3, per_whorl - 1)
        c = axis_at(path, z)
        a0 = rng.uniform(0, math.tau)
        for k in range(n):
            a = a0 + k / n * math.tau + rng.uniform(-0.22, 0.22)
            lift = -0.18 + 0.4 * t + rng.uniform(-0.05, 0.05)
            d = Vector((math.cos(a), math.sin(a), lift)).normalized()
            droop = 0.32 * (1 - t) + 0.06
            spruce_branch(fb, c + d * 0.08, d, L, droop, 0.1 + 0.1 * t, rng.uniform(-0.2, 0.2), 2 if lod else 3)
            if not lod and t < 0.75:
                # alempi täydennyskortti antaa oksalle paksuutta
                d2 = (Matrix.Rotation(rng.uniform(-0.35, 0.35), 3, UP) @ d)
                spruce_branch(fb, c + d2 * 0.1 - UP * 0.18, d2, L * 0.72, droop * 1.3, 0.05, rng.uniform(-0.5, 0.5), 2)
            if not lod and L > 1.3 and k % 2 == 0:
                tube(tb, [c, c + d * L * 0.55 + UP * (-L * droop * 0.25)], [0.04, 0.012], 4, v_scale=0.5, u_repeat=0.5)
        z += spacing * rng.uniform(0.85, 1.15)
    top = axis_at(path, h - 0.5)
    for k in range(3):
        a = k / 3 * math.pi
        spruce_branch(fb, top, Vector((math.cos(a) * 0.15, math.sin(a) * 0.15, 1)).normalized(), 1.2, 0.0, 0.0, a, 1)
    if not lod:
        for k in range(int(bare * 1.4)):  # kuolleet alaoksat
            zz = rng.uniform(1.0, bare + 0.5)
            a = rng.uniform(0, math.tau)
            d = Vector((math.cos(a), math.sin(a), -0.3)).normalized()
            c = axis_at(path, zz)
            tube(tb, [c, c + d * rng.uniform(0.6, 1.7)], [0.03, 0.008], 3, v_scale=0.5, u_repeat=0.5)
    tb.finish('trunk', 'bark')
    fb.finish('foliage', 'needles')
    export(name, tb.tris + fb.tris, lod)


# ---------------- Mänty / honka ----------------
def tuft(b, center, size, rng, cards=3):
    """Neulastupsu: ristikkäiset kortit; kaksi lähes vaakatasossa, yksi pystymmässä -> pyöreä tupsu kaikista suunnista."""
    for k in range(cards):
        yaw = k / cards * math.pi + rng.uniform(-0.35, 0.35)
        tilt = (0.95 if k == cards - 1 else rng.uniform(0.05, 0.45)) * rng.choice([-1, 1])
        d = Vector((math.cos(yaw), math.sin(yaw), 0))
        s = d.cross(UP).normalized()
        s = (s * math.cos(tilt) + UP * math.sin(tilt)).normalized()
        sz = size * rng.uniform(0.85, 1.15)
        c = center
        b.face([c - d * sz / 2 - s * sz / 2, c + d * sz / 2 - s * sz / 2, c + d * sz / 2 + s * sz / 2, c - d * sz / 2 + s * sz / 2],
               [(0, 0), (1, 0), (1, 1), (0, 1)])


def limb_path(c, a, L, rise, rng, segs=3):
    pts = [c]
    dirv = Vector((math.cos(a), math.sin(a), 0))
    for i in range(1, segs + 1):
        t = i / segs
        wob = Vector((math.cos(a + 1.57), math.sin(a + 1.57), 0)) * rng.uniform(-0.3, 0.3) * L * 0.15
        pts.append(c + dirv * (L * t) + UP * (L * rise * (t ** 0.8)) + wob)
    return pts


def pine(name, h, crown_start, limbs, tuft_size, bend, seed, lod=False):
    rng = random.Random(seed)
    reset()
    tb, fb = Builder(), Builder()
    path = trunk_path(h, 12, bend, rng, kink=bend * 0.6)
    tube(tb, path, trunk_radii(12, 0.08 + h * 0.017, 1.35), 6 if lod else 9, v_scale=1.0 / h, u_repeat=1.0)
    step = 1.0 if lod else 0.42
    for k in range(limbs):
        t = k / max(limbs - 1, 1)
        z = crown_start + (h - crown_start) * (0.02 + 0.88 * t) + rng.uniform(-0.3, 0.3)
        c = axis_at(path, z)
        a = k * 2.39996 + rng.uniform(-0.25, 0.25)
        L = (h - crown_start) * (0.5 * (1 - t) + 0.2) * rng.uniform(0.85, 1.2) + 1.0
        rise = 0.2 + 0.45 * t
        lp = limb_path(c, a, L, rise, rng)
        tube(tb, lp, [0.1 * (1 - t * 0.5) + 0.03, 0.065, 0.04, 0.02], 4 if lod else 5, v_scale=0.04, v_off=0.86)
        # tupsuja oksan ulommalla puoliskolla
        dist = L * 0.3
        while dist <= L:
            p = lp[0].lerp(lp[-1], dist / L) + UP * (0.25 + rng.uniform(-0.1, 0.2))
            side = Vector((math.cos(a + 1.57), math.sin(a + 1.57), 0)) * rng.uniform(-0.35, 0.35)
            tuft(fb, p + side, tuft_size * rng.uniform(0.85, 1.15), rng, 4 if not lod else 3)
            dist += step * rng.uniform(0.85, 1.2)
        tuft(fb, lp[-1] + UP * 0.3, tuft_size * 1.1, rng, 3)
        if not lod:
            for sgn in (-1, 1, rng.choice([-1, 1])):  # sivuhaarat, kukin täynnä tupsuja
                base = lp[1].lerp(lp[3], rng.uniform(0.0, 0.7))
                sa = a + sgn * rng.uniform(0.55, 1.1)
                sp = limb_path(base, sa, L * rng.uniform(0.35, 0.5), rise + 0.25, rng, 2)
                tube(tb, sp, [0.035, 0.022, 0.012], 4, v_scale=0.04, v_off=0.9)
                for f in (0.45, 0.75, 1.0):
                    q = sp[0].lerp(sp[-1], f) + UP * 0.28
                    tuft(fb, q, tuft_size * rng.uniform(0.8, 1.05), rng, 3)
    top = path[-1]
    for k in range(5):  # tiheä latva
        tuft(fb, top + UP * (0.2 + k * 0.35) + Vector((rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6), 0)), tuft_size * (1.2 - k * 0.12), rng, 4)
    if not lod:
        for k in range(int(crown_start * 0.6)):  # kuivat oksantyngät
            zz = rng.uniform(2.5, crown_start)
            a = rng.uniform(0, math.tau)
            d = Vector((math.cos(a), math.sin(a), rng.uniform(-0.35, 0.05))).normalized()
            c = axis_at(path, zz)
            tube(tb, [c, c + d * rng.uniform(0.4, 1.3)], [0.028, 0.008], 3, v_scale=0.04, v_off=0.45)
    tb.finish('trunk', 'bark')
    fb.finish('foliage', 'needles')
    export(name, tb.tris + fb.tris, lod)


# ---------------- Koivu ----------------
def leaf_card(b, top, d, length, width, rng):
    """Riippuva lehtikortti (rauduskoivun varvut): yläreuna oksassa, roikkuu alaspäin.
    UV: v = 1 kiinnityskohdassa (ylhäällä), v = 0 kärjessä."""
    side = Vector((-d.y, d.x, 0))
    side = Vector((1, 0, 0)) if side.length < 1e-4 else side.normalized()
    hang = (d * 0.35 - UP).normalized()
    bot = top + hang * length
    sw = side * (width / 2)
    b.face([bot - sw, bot + sw, top + sw, top - sw], [(0, 0), (1, 0), (1, 1), (0, 1)])


def leaf_cluster(b, p, d, size, rng, cards=3):
    """Pieni lehtirypäs: ristikkäiset, eri suuntiin kallistetut pienet kortit -> ilmava, kolmiulotteinen lehvästö
    (ei isoja litteitä levyjä)."""
    for k in range(cards):
        yaw = math.atan2(d.y, d.x) + k / cards * math.pi + rng.uniform(-0.4, 0.4)
        dd = Vector((math.cos(yaw), math.sin(yaw), rng.uniform(-0.6, 0.3))).normalized()
        ln = size * rng.uniform(0.8, 1.2)
        leaf_card(b, p + UP * ln * 0.45 + dd * rng.uniform(-0.15, 0.15), dd, ln, ln * 0.95, rng)


def birch(name, h, seed, lod=False):
    rng = random.Random(seed)
    reset()
    tb, fb = Builder(), Builder()
    path = trunk_path(h, 9, 0.25, rng)
    tube(tb, path, trunk_radii(9, 0.12 + h * 0.012, 1.3), 6 if lod else 8, v_scale=0.25, u_repeat=1.0)
    nb = 7 if lod else 11
    for k in range(nb):
        t = k / (nb - 1)
        z = h * (0.32 + 0.6 * t)
        c = axis_at(path, z)
        a = k * 2.39996 + rng.uniform(-0.3, 0.3)
        L = h * (0.38 * (1 - t) + 0.14) * rng.uniform(0.85, 1.15)
        lp = limb_path(c, a, L, 0.9 - 0.3 * t, rng)
        tube(tb, lp, [0.06 * (1 - t * 0.5) + 0.02, 0.04, 0.025, 0.012], 4, v_scale=0.25, u_repeat=0.5)
        # riippuvat varvut ja lehtiverhot oksan ulommalta osalta
        dist = L * 0.3
        while dist <= L:
            p = lp[0].lerp(lp[-1], dist / L)
            d = (lp[-1] - lp[0]).normalized()
            for s in (-1, 1):
                off = Vector((-d.y, d.x, 0)).normalized() * s * rng.uniform(0.25, 0.8) + UP * rng.uniform(-0.3, 0.4)
                sz = rng.uniform(0.75, 1.1) * (1.25 if lod else 1.0)
                leaf_cluster(fb, p + off, d, sz, rng, 2 if lod else 3)
                if not lod and rng.random() < 0.7:
                    tube(tb, [p, p + off], [0.014, 0.006], 3, v_scale=0.25, u_repeat=0.3)
            dist += (0.8 if lod else 0.42) * rng.uniform(0.8, 1.2)
        leaf_cluster(fb, lp[-1] + UP * 0.2, (lp[-1] - lp[0]).normalized(), 1.1, rng, 4)
    # latva
    top = path[-1]
    for k in range(5):
        leaf_cluster(fb, top + UP * (0.2 + k * 0.3) + Vector((rng.uniform(-0.5, 0.5), rng.uniform(-0.5, 0.5), 0)), Vector((1, 0, 0)), 1.0, rng, 3)
    tb.finish('trunk', 'bark')
    fb.finish('foliage', 'needles')
    export(name, tb.tris + fb.tris, lod)


def export(name, tris, lod):
    fname = name + ('_lod' if lod else '')
    if not lod:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, name + '.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, fname + '.glb'), export_format='GLB',
                              export_apply=True, export_normals=True, export_texcoords=True, export_materials='PLACEHOLDER')
    print(f'MODEL {fname}: {tris} kolmiota')


if __name__ == '__main__':
    for lod in (False, True):
        spruce('kuusi', h=12, bare=1.2, max_len=2.6, spacing=0.5, per_whorl=5, seed=11, lod=lod)
        spruce('aarnikuusi', h=26, bare=7.0, max_len=3.4, spacing=0.58, per_whorl=5, seed=12, lod=lod)
        pine('manty', h=11, crown_start=5.0, limbs=11, tuft_size=1.5, bend=0.35, seed=21, lod=lod)
        pine('honka', h=27, crown_start=17.5, limbs=15, tuft_size=1.9, bend=0.7, seed=22, lod=lod)
        birch('koivu', h=10, seed=31, lod=lod)
