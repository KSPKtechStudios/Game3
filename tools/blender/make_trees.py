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
        if not self.bm.faces:
            self.bm.free()
            return None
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


def tube(b, path, radii, sides, v_scale, u_repeat=1.0, v_off=0.0, u_off=0.0):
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
            u0, u1 = u_off + j / sides * u_repeat, u_off + (j + 1) / sides * u_repeat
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


def naava_card(b, top, rng, ln):
    """Naava (luppo): kolme kapeaa, roikkuvaa rihmanippua, jotka taittuvat kevyesti kolmessa osassa ja kapenevat
    alaspäin (ei leveitä ristikkäisiä levyjä). v = 1 kiinnityskohta."""
    for k in range(3):
        a = rng.uniform(0, math.pi)
        w = ln * rng.uniform(0.08, 0.12)
        off = Vector((rng.uniform(-0.07, 0.07), rng.uniform(-0.07, 0.07), rng.uniform(-0.05, 0.0)))
        L2 = ln * rng.uniform(0.55, 1.0)
        drift = Vector((rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), 0))
        pts = [top + off - UP * L2 * i / 3 + drift * i * i for i in range(4)]
        sv = Vector((math.cos(a), math.sin(a), 0)) * (w / 2)
        for i in range(3):
            s0, s1 = sv * (1 - 0.3 * i / 3), sv * (1 - 0.3 * (i + 1) / 3)
            v0, v1 = 1 - i / 3, 1 - (i + 1) / 3
            b.face([pts[i + 1] - s1, pts[i + 1] + s1, pts[i] + s0, pts[i] - s0], [(0, v1), (1, v1), (1, v0), (0, v0)])


def spruce(name, h, bare, max_len, spacing, per_whorl, seed, lod=False, naava=0):
    rng = random.Random(seed)
    reset()
    tb, fb, nb = Builder(), Builder(), Builder()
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
            if naava and t < 0.7 and rng.random() < naava:
                f = rng.uniform(0.25, 0.6)
                naava_card(nb, c + d * L * f + UP * (-L * droop * f * 0.6 - 0.1), rng, rng.uniform(0.5, 1.1))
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
            tip = c + d * rng.uniform(0.6, 1.7)
            tube(tb, [c, tip], [0.03, 0.008], 3, v_scale=0.5, u_repeat=0.5)
            if naava and rng.random() < 0.2:
                naava_card(nb, c.lerp(tip, 0.6), rng, rng.uniform(0.4, 0.9))
    tb.finish('trunk', 'bark')
    fb.finish('foliage', 'needles')
    nt = nb.tris
    nb.finish('extra', 'naava')
    export(name, tb.tris + fb.tris + nt, lod)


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


def suomanty(name, seed, lod=False):
    """Rämeen kitumänty (~4,5 m): ohut, mutkainen runko, lyhyet ja kiemuraiset oksat, jotka ovat koko
    matkaltaan tiheiden neulastupsujen peitossa (ei paljaita oksia, joiden päässä pikkutupsu). Latvus on
    epäsäännöllinen ja usein hieman litteä; alempana kuivia oksantynkiä."""
    rng = random.Random(seed)
    reset()
    tb, fb = Builder(), Builder()
    h = 4.6
    path = trunk_path(h, 10, 0.9, rng, kink=0.55)
    tube(tb, path, trunk_radii(10, 0.07 + h * 0.012, 1.3), 6 if lod else 8, v_scale=1.0 / h, u_repeat=1.0)
    limbs = 14
    for k in range(limbs):
        t = k / (limbs - 1)
        z = 1.0 + (h - 1.0) * (0.04 + 0.86 * t) + rng.uniform(-0.2, 0.2)
        c = axis_at(path, z)
        a = k * 2.39996 + rng.uniform(-0.5, 0.5)
        L = (0.7 + 1.0 * (1 - t)) * rng.uniform(0.7, 1.15)          # lyhyitä: alimmat ~1,7 m, latvassa ~0,7 m
        rise = rng.uniform(-0.05, 0.35) + 0.25 * t
        lp = limb_path(c, a, L, rise, rng)
        tube(tb, lp, [0.05 * (1 - t * 0.4) + 0.02, 0.035, 0.022, 0.012], 4 if lod else 5, v_scale=0.04, v_off=0.86)
        # tupsuja tiheästi koko oksan matkalta, kärkeä kohti suurempia
        n = 2 if lod else 4
        for i in range(n):
            f = 0.25 + 0.75 * (i + 0.5) / n
            p = lp[0].lerp(lp[-1], f) + UP * (0.12 + rng.uniform(-0.05, 0.12))
            side = Vector((math.cos(a + 1.57), math.sin(a + 1.57), 0)) * rng.uniform(-0.2, 0.2)
            tuft(fb, p + side, (0.55 + 0.25 * f) * rng.uniform(0.85, 1.15), rng, 3)
        tuft(fb, lp[-1] + UP * 0.15, 0.85 * rng.uniform(0.9, 1.15), rng, 4 if not lod else 3)
        if not lod and L > 1.0:                                         # pieni sivuhaara
            base = lp[1].lerp(lp[2], rng.uniform(0.2, 0.8))
            sa = a + rng.choice([-1, 1]) * rng.uniform(0.6, 1.1)
            sp = limb_path(base, sa, L * 0.4, rise + 0.2, rng, 2)
            tube(tb, sp, [0.02, 0.014, 0.008], 4, v_scale=0.04, v_off=0.9)
            tuft(fb, sp[-1] + UP * 0.12, 0.65 * rng.uniform(0.85, 1.1), rng, 3)
    top = path[-1]
    for k in range(4):  # epäsäännöllinen, hieman litteä latva
        off = Vector((rng.uniform(-0.45, 0.45), rng.uniform(-0.45, 0.45), 0))
        tuft(fb, top + UP * (0.1 + k * 0.18) + off, 0.95 - k * 0.1, rng, 4)
    if not lod:
        for k in range(5):  # kuivat oksantyngät rungon alaosassa
            zz = rng.uniform(0.4, 1.3)
            a = rng.uniform(0, math.tau)
            d = Vector((math.cos(a), math.sin(a), rng.uniform(-0.3, 0.1))).normalized()
            c = axis_at(path, zz)
            tube(tb, [c, c + d * rng.uniform(0.2, 0.6)], [0.018, 0.006], 3, v_scale=0.04, v_off=0.45)
    tb.finish('trunk', 'bark')
    fb.finish('foliage', 'needles')
    export(name, tb.tris + fb.tris, lod)


# ---------------- Koivu ----------------
# Rauduskoivu (v3): valkoinen runko, jonka tyvellä tumma, syvään uurteinen kaarna (rungon UV: v = 0..1 koko
# korkeudelta ja u 0..0.5, tekstuurin alaosa tyvikaarnaa; oksat u 0.5..1, harmaampi oksakuori). Pääoksat nousevat jyrkästi, kaartuvat ulos ja niiden kärjet
# nuokkuvat; lehvästö on pyöreitä lehtimöykkyjä (ristikkäiset kortit), joiden alareunasta riippuu varpuja.
# Lehtikortin UV: koko kortti 0..1, v = 1 ylhäällä (möykyn keskipiste kortin keskellä).
BIRCH_BRANCH_U = 0.5   # oksat käyttävät tekstuurin oikeaa puolikasta (oksakuori)


def birch_limb(c, a, L, rise, droop, rng, segs=5):
    """Koivun pääoksa: lähtee jyrkästi ylös, kaartuu ulospäin ja kärki painuu alas."""
    pts = [c]
    dirv = Vector((math.cos(a), math.sin(a), 0))
    side = Vector((-dirv.y, dirv.x, 0))
    wob = rng.uniform(-1, 1)
    for i in range(1, segs + 1):
        t = i / segs
        up = rise * math.sin(t * math.pi * 0.62) - droop * t ** 2.2
        pts.append(c + dirv * (L * t) + UP * (L * up) + side * (wob * L * 0.12 * math.sin(t * 3.0)))
    return pts


def clump(b, center, size, rng, cards=3, flat=0.35):
    """Lehtimöykky: ristikkäiset pystyhkot kortit eri suuntiin + yksi loiva -> pyöreä möykky joka suunnasta."""
    base_yaw = rng.uniform(0, math.pi)
    for k in range(cards):
        yaw = base_yaw + k / cards * math.pi + rng.uniform(-0.25, 0.25)
        d = Vector((math.cos(yaw), math.sin(yaw), 0))
        n = Vector((-d.y, d.x, 0))
        tilt = rng.uniform(-0.3, 0.3) if k < cards - 1 or cards < 3 else flat * rng.choice([-1, 1]) * 2.2
        upv = (UP * math.cos(tilt) + n * math.sin(tilt)).normalized()
        sz = size * rng.uniform(0.85, 1.15)
        hw, hh = d * sz * 0.5, upv * sz * 0.5
        u0 = 0.0 if rng.random() < 0.5 else 0.5   # kaksi möykkymuunnelmaa tekstuurin puolikkaissa
        b.face([center - hw - hh, center + hw - hh, center + hw + hh, center - hw + hh],
               [(u0, 0), (u0 + 0.5, 0), (u0 + 0.5, 1), (u0, 1)])


def birch(name, h, seed, lod=False):
    rng = random.Random(seed)
    reset()
    tb, fb = Builder(), Builder()
    segs = 12
    path = trunk_path(h, segs, 0.32, rng)
    r0 = 0.15 + h * 0.011
    radii = []
    for i in range(segs + 1):
        t = i / segs
        r = r0 * (1 - t * 0.9) + 0.02
        if i == 0:
            r *= 1.35
        elif i == 1:
            r *= 1.08
        radii.append(r)
    # runko: v = korkeus / h (0..1); u kiertää kerran välillä 0..0.5
    sides = 7 if lod else 10
    rings = []
    for i, (p, r) in enumerate(zip(path, radii)):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        a, c = frame(d)
        ring = []
        for j in range(sides + 1):
            ang = j / sides * math.tau
            rr = r * (1 + (0.06 * math.sin(ang * 3 + i) if i < 3 else 0.02 * math.sin(ang * 2 + i * 1.7)))
            ring.append(p + (a * math.cos(ang) + c * math.sin(ang)) * rr)
        rings.append(ring)
    for i in range(segs):
        v0, v1 = path[i].z / h, path[i + 1].z / h
        for j in range(sides):
            u0, u1 = j / sides * 0.5, (j + 1) / sides * 0.5
            tb.face([rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]],
                    [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
    nb = 9 if lod else 15
    tips = []
    for k in range(nb):
        t = k / (nb - 1)
        z = h * (0.34 + 0.58 * t)
        c = axis_at(path, z)
        a = k * 2.39996 + rng.uniform(-0.35, 0.35)
        L = h * (0.36 * (1 - t) ** 0.8 + 0.12) * rng.uniform(0.85, 1.15)
        lp = birch_limb(c, a, L, rise=0.95 - 0.35 * t, droop=0.55 + 0.25 * (1 - t), rng=rng)
        rb = 0.07 * (1 - t * 0.55) + 0.02
        tube(tb, lp, [rb, rb * 0.8, rb * 0.6, rb * 0.45, rb * 0.3, 0.01], 4 if lod else 5, v_scale=0.12, u_repeat=0.5, v_off=rng.random(), u_off=BIRCH_BRANCH_U)
        # sivuhaarat ja lehtimöykyt oksan ulommalle puolelle; alimmilla oksilla möykyt riippuvat enemmän
        n_cl = max(2, int(L / (0.95 if lod else 0.6)))
        for m in range(n_cl):
            f = 0.25 + 0.75 * (m + rng.uniform(0.2, 0.8)) / n_cl
            seg = min(len(lp) - 2, int(f * (len(lp) - 1)))
            q = lp[seg].lerp(lp[seg + 1], f * (len(lp) - 1) - seg)
            dirv = (lp[-1] - lp[0]).normalized()
            side = Vector((-dirv.y, dirv.x, 0)).normalized()
            off = side * rng.uniform(-0.55, 0.55) + UP * rng.uniform(-0.15, 0.35)
            sz = rng.uniform(1.35, 1.85) * (1.2 if lod else 1.0) * (0.85 + 0.3 * (1 - t))
            clump(fb, q + off - UP * sz * 0.12, sz, rng, 2 if lod else 3)
            if not lod and rng.random() < 0.65:
                tube(tb, [q, q + off * 0.85], [0.018, 0.008], 3, v_scale=0.12, u_repeat=0.25, v_off=rng.random(), u_off=BIRCH_BRANCH_U)
        tips.append(lp[-1])
        clump(fb, lp[-1] - UP * 0.25, rng.uniform(1.3, 1.6) * (1.2 if lod else 1.0), rng, 2 if lod else 3)
    # latva: kapea, kärkevä
    top = path[-1]
    for k in range(4 if lod else 6):
        off = Vector((rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6), 0)) * (1 - k / 6)
        clump(fb, top + UP * (-0.6 + k * 0.42) + off, rng.uniform(1.1, 1.5) * (1 - k * 0.07), rng, 2 if lod else 3)
    tb.finish('trunk', 'bark')
    fb.finish('foliage', 'needles')
    export(name, tb.tris + fb.tris, lod)


# ---------------- Marjavarvut ----------------
def sphere_at(b, c, r, rng, seg=6, rings=4, squash=1.0):
    """Pieni UV-pallo (marjat, sienen lakki). UV: u kierto, v napa->napa."""
    pts = []
    for i in range(rings + 1):
        th = i / rings * math.pi
        row = []
        for j in range(seg + 1):
            ph = j / seg * math.tau
            row.append(c + Vector((math.sin(th) * math.cos(ph) * r, math.sin(th) * math.sin(ph) * r, math.cos(th) * r * squash)))
        pts.append(row)
    for i in range(rings):
        for j in range(seg):
            b.face([pts[i][j], pts[i + 1][j], pts[i + 1][j + 1], pts[i][j + 1]],
                   [(j / seg, 1 - i / rings), (j / seg, 1 - (i + 1) / rings), ((j + 1) / seg, 1 - (i + 1) / rings), ((j + 1) / seg, 1 - i / rings)])


def cross_card(b, c, w, h, yaw, tilt=0.0):
    for k in range(2):
        a = yaw + k * math.pi / 2
        s = Vector((math.cos(a), math.sin(a), 0)) * (w / 2)
        lean = Vector((-math.sin(a), math.cos(a), 0)) * math.sin(tilt) * h
        top = c + UP * h * math.cos(tilt) + lean
        b.face([c - s, c + s, top + s, top - s], [(0, 0), (1, 0), (1, 1), (0, 1)])


def mustikka(name, seed):
    """Mustikanvarvikko (~0,45 m): ristikkäisiä varpukortteja + sinisiä marjoja."""
    rng = random.Random(seed)
    reset()
    berries, fol = Builder(), Builder()
    for k in range(16):
        a = rng.uniform(0, math.tau); r = rng.uniform(0, 0.45)
        c = Vector((math.cos(a) * r, math.sin(a) * r, 0))
        cross_card(fol, c, rng.uniform(0.3, 0.42), rng.uniform(0.32, 0.5), rng.uniform(0, math.pi), rng.uniform(-0.25, 0.25))
    for k in range(18):
        a = rng.uniform(0, math.tau); r = rng.uniform(0.05, 0.42)
        sphere_at(berries, Vector((math.cos(a) * r, math.sin(a) * r, rng.uniform(0.1, 0.38))), 0.032, rng, 6, 4)
    berries.finish('trunk', 'berry')
    fol.finish('foliage', 'leaves')
    export(name, berries.tris + fol.tris, False)


def lakka(name, seed):
    """Lakka (hilla, ~0,25 m): 3–4 isoa liuskaista lehteä lähes vaakatasossa ja varren päässä
    pienistä palloista koottu oranssi marja. Muutama kasvi ryhmänä."""
    rng = random.Random(seed)
    reset()
    berry, fol = Builder(), Builder()
    for p in range(4):
        a0 = rng.uniform(0, math.tau); r0 = 0 if p == 0 else rng.uniform(0.3, 0.55)
        base = Vector((math.cos(a0) * r0, math.sin(a0) * r0, 0))
        for k in range(3):
            a = a0 + k / 3 * math.tau + rng.uniform(-0.3, 0.3)
            d = Vector((math.cos(a), math.sin(a), 0))
            s = Vector((-d.y, d.x, 0))
            sz = rng.uniform(0.2, 0.26)
            c = base + d * sz * 0.55 + UP * rng.uniform(0.1, 0.17)
            tilt = UP * rng.uniform(0.02, 0.09)
            q = [c - d * sz / 2 - s * sz / 2 - tilt, c + d * sz / 2 - s * sz / 2 + tilt, c + d * sz / 2 + s * sz / 2 + tilt, c - d * sz / 2 + s * sz / 2 - tilt]
            fol.face(q, [(0, 0), (1, 0), (1, 1), (0, 1)])
            tube(berry, [base, c - d * sz * 0.4], [0.008, 0.006], 3, v_scale=1.0)
        if p < 3:
            top = base + UP * 0.26
            tube(berry, [base, top], [0.009, 0.007], 3, v_scale=1.0)
            for i in range(9):  # karhunvadelman tapaan nystyräinen marja
                o = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.6, 1))).normalized() * 0.03
                sphere_at(berry, top + UP * 0.035 + o, 0.022, rng, 5, 3)
    berry.finish('trunk', 'berry')
    fol.finish('foliage', 'leaves')
    export(name, berry.tris + fol.tris, False)


# ---------------- Aarnimetsän kuolleet puut ja muu elämä ----------------
def kelo(name, h, seed):
    """Kelo: pystyyn kuollut, hopeanharmaa mänty. Kierteinen runko, kuivat kiemuraiset oksat, katkennut latva."""
    rng = random.Random(seed)
    reset()
    tb = Builder()
    path = trunk_path(h, 12, 0.5, rng, kink=0.4)
    rad = trunk_radii(12, 0.1 + h * 0.016, 1.25)
    rad[-1] = rad[-2] * 0.75  # katkennut, tylppä latva
    tube(tb, path, rad, 8, v_scale=0.25, u_repeat=1.0)
    for k in range(14):
        t = rng.uniform(0.25, 0.95)
        c = axis_at(path, t * h)
        a = rng.uniform(0, math.tau)
        L = rng.uniform(0.6, 2.8) * (1.2 - t * 0.5)
        lp = limb_path(c, a, L, rng.uniform(0.1, 0.6), rng, 3)
        tube(tb, lp, [0.06, 0.04, 0.025, 0.01], 4, v_scale=0.25, u_repeat=0.5)
        if L > 1.6:
            sa = a + rng.choice([-1, 1]) * rng.uniform(0.5, 1.0)
            sp = limb_path(lp[2], sa, L * 0.4, 0.5, rng, 2)
            tube(tb, sp, [0.025, 0.015, 0.006], 3, v_scale=0.25, u_repeat=0.3)
    tb.finish('trunk', 'bark')
    export(name, tb.tris, False)


def kanto(name, seed):
    """Kanto (v2): tyvi levenee juurenniskoiksi, jotka sulautuvat runkoon (yksi yhtenäinen pinta, ei irtoputkia);
    katkaisupinta on hieman vino kirveskaato, jonka toiselle reunalle jää repeytynyt säleharja.
    Katkaisupinta on keskimäärin korkeudella 0,6 ja säde 0,33 (world.js STUMP)."""
    rng = random.Random(seed)
    reset()
    side, top, moss = Builder(), Builder(), Builder()
    n, R = 16, 0.33
    lobes = [(k / 5 * math.tau + rng.uniform(-0.35, 0.35), rng.uniform(0.7, 1.15)) for k in range(5)]

    def buttress(a):
        v = 0.0
        for la, w in lobes:
            d = math.atan2(math.sin(a - la), math.cos(a - la))
            v += w * math.exp(-(d / 0.32) ** 2)
        return v
    zs = [-0.12, 0.0, 0.08, 0.2, 0.34, 0.48]
    cut = lambda a: 0.58 + 0.05 * math.cos(a - 0.6)          # vino katkaisu (kirveen kaatolovi)
    jag = [rng.uniform(0, 1) for _ in range(n)]
    rings = []
    for zi, z in enumerate(zs + [None]):
        ring = []
        for j in range(n + 1):
            a = j / n * math.tau
            zz = cut(a) if z is None else z
            f = max(0.0, 1 - (zz + 0.12) / 0.42) ** 1.6          # juurenniskat vain alhaalla
            r = R * (1 + 0.04 * math.sin(a * 3 + 1)) + f * (0.08 + 0.42 * buttress(a))
            r *= 1 + (rng.uniform(-0.02, 0.02) if 0 < j < n else 0)
            ring.append(Vector((math.cos(a) * r, math.sin(a) * r, zz)))
        ring[n] = ring[0].copy()
        rings.append(ring)
    for i in range(len(rings) - 1):
        v0, v1 = i / (len(rings) - 1) * 0.55, (i + 1) / (len(rings) - 1) * 0.55
        for j in range(n):
            u0, u1 = j / n * 1.5, (j + 1) / n * 1.5
            side.face([rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]],
                      [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
    # katkaisupinta: puu (vuosirenkaat) säteelle 0.9, kaarnareuna tekstuurin tummassa ulkokehässä
    rim = rings[-1]
    c = Vector((0, 0, 0.585))
    cuv = lambda p: (0.5 + p.x / (R * 2.25), 0.5 + p.y / (R * 2.25))
    for j in range(n):
        a1, a2 = rim[j], rim[j + 1]
        top.face([c, a1, a2], [cuv(c), cuv(a1), cuv(a2)])
    # säleharja: kaatolovea vastapäisellä puolella repeytyneitä säleitä (kapeita piikkejä)
    for j in range(n):
        a = j / n * math.tau
        if math.cos(a - (0.6 + math.pi)) < 0.35:
            continue
        p1, p2 = rim[j], rim[j + 1]
        inner1, inner2 = p1.lerp(c, 0.22), p2.lerp(c, 0.22)
        hgt = 0.05 + 0.13 * jag[j] * max(0.0, math.cos(a - (0.6 + math.pi)))
        tip = (p1 + p2) * 0.5 + Vector((0, 0, hgt))
        tipi = (inner1 + inner2) * 0.5 + Vector((0, 0, hgt * 0.8))
        top.face([p1, p2, tip], [(0.06, 0.5), (0.1, 0.5), (0.08, 0.6)])          # ulkopinta (tumma kehä)
        top.face([inner2, inner1, tipi], [(0.3, 0.5), (0.34, 0.5), (0.32, 0.56)])  # sisäpinta (vaalea puu)
        top.face([p1, tip, tipi, inner1], [(0.2, 0.5), (0.2, 0.56), (0.24, 0.56), (0.24, 0.5)])
        top.face([tip, p2, inner2, tipi], [(0.2, 0.5), (0.2, 0.56), (0.24, 0.56), (0.24, 0.5)])
    # sammal: juurenniskojen päälle ja kannon pohjoiskylkeen matala "peite" (hieman pinnan ulkopuolella)
    for i in range(0, 3):
        for j in range(n):
            a = (j + 0.5) / n * math.tau
            if buttress(a) < 0.45 and math.cos(a - 1.9) < 0.55:
                continue
            q = [rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]]
            q = [Vector((p.x * 1.035, p.y * 1.035, p.z + 0.006)) for p in q]
            moss.face(q, [(p.x * 1.4, p.y * 1.4 + p.z) for p in q])
    side.finish('trunk', 'bark')
    top.finish('foliage', 'top')
    moss.finish('extra', 'moss')
    export(name, side.tris + top.tris + moss.tris, False)


def maapuu(name, seed):
    """Kaatunut lahopuu (maapuu): 7 m runko X-akselilla (tyvi +X, latva -X), keskilinja korkeudella 0,3,
    säde 0,36 -> 0,27 (world.js LOG). Tyvessä sahaamaton katkeama, latvapäässä repeytynyt murtuma,
    oksantynkiä ja yläpinnalla sammalpeite (oma osa)."""
    rng = random.Random(seed)
    reset()
    bark, wood, moss = Builder(), Builder(), Builder()
    half, ay, r_b, r_t = 3.5, 0.3, 0.36, 0.27
    segs, n = 14, 12
    ph = [rng.uniform(0, 6.28) for _ in range(3)]

    def axis(t):   # t 0 = latva (-X), 1 = tyvi (+X)
        x = -half + t * 2 * half
        return Vector((x, math.sin(t * 2.1 + ph[0]) * 0.08, ay + math.sin(t * 3.3 + ph[1]) * 0.03))

    def rad(t):
        return r_t + (r_b - r_t) * t ** 0.9 + (0.05 * (t - 0.9) / 0.1 if t > 0.9 else 0)

    rings = []
    for i in range(segs + 1):
        t = i / segs
        c = axis(t)
        ring = []
        for j in range(n + 1):
            a = j / n * math.tau
            r = rad(t) * (1 + 0.05 * math.sin(a * 2 + i * 0.9) + 0.03 * math.sin(a * 5 + i * 2.3))
            ring.append(c + Vector((0, math.cos(a) * r, math.sin(a) * r)))
        ring[n] = ring[0].copy()
        rings.append(ring)
    for i in range(segs):
        v0, v1 = i / segs * 1.75, (i + 1) / segs * 1.75
        for j in range(n):
            u0, u1 = j / n * 2, (j + 1) / n * 2
            bark.face([rings[i][j], rings[i + 1][j], rings[i + 1][j + 1], rings[i][j + 1]],
                      [(u0, v0), (u0, v1), (u1, v1), (u1, v0)])
    # tyven pää: vuosirenkaat
    cb = axis(1.0)
    eu = lambda p: (0.5 + (p.y - cb.y) / (r_b * 2.5), 0.5 + (p.z - cb.z) / (r_b * 2.5))
    for j in range(n):
        p1, p2 = rings[-1][j], rings[-1][j + 1]
        wood.face([cb + Vector((0.02, 0, 0)), p2, p1], [eu(cb), eu(p2), eu(p1)])
    # latvan murtuma: repeytyneet säleet ulospäin
    ct = axis(0.0)
    tipv = []
    for j in range(n):
        tipv.append(ct + Vector((-rng.uniform(0.05, 0.32), 0, 0)) + (rings[0][j] - ct) * rng.uniform(0.2, 0.6))
    for j in range(n):
        p1, p2, q1, q2 = rings[0][j], rings[0][j + 1], tipv[j], tipv[(j + 1) % n]
        wood.face([p2, p1, q1, q2], [(0.3, 0.5), (0.34, 0.5), (0.34, 0.56), (0.3, 0.56)])
    for j in range(n):
        wood.face([tipv[(j + 1) % n], tipv[j], ct + Vector((-0.08, 0, 0))], [(0.4, 0.45), (0.44, 0.45), (0.42, 0.5)])
    # oksantyngät: osa ylös, osa sivuille; alapuolella olevat jäävät maan sisään
    for k in range(9):
        t = rng.uniform(0.08, 0.8)
        c = axis(t)
        a = rng.uniform(-0.3, math.pi + 0.3)
        d = Vector((rng.uniform(-0.45, 0.05), math.cos(a), math.sin(a))).normalized()
        L = rng.uniform(0.12, 0.38)
        base = c + d * rad(t) * 0.85
        tube(wood, [base, base + d * L * 0.6, base + d * L], [0.07, 0.05, 0.022], 5, v_scale=0.0, u_repeat=0.0, v_off=0.5, u_off=0.075)
    # sammalpeite: yläpinnan kaistale (n. 140°) suurimmalla osalla runkoa
    for i in range(segs):
        t = i / segs
        if rng.random() < 0.2:
            continue
        for j in range(n):
            a = (j + 0.5) / n * math.tau
            if math.sin(a) < 0.35:
                continue
            q = [rings[i][j], rings[i + 1][j], rings[i + 1][j + 1], rings[i][j + 1]]
            cc = [axis(i / segs), axis((i + 1) / segs), axis((i + 1) / segs), axis(i / segs)]
            q = [cp + (p - cp) * 1.06 for p, cp in zip(q, cc)]
            moss.face(q, [(p.x * 0.7, p.y * 1.3 + p.z) for p in q])
    bark.finish('trunk', 'bark')
    wood.finish('foliage', 'top')
    moss.finish('extra', 'moss')
    export(name, bark.tris + wood.tris + moss.tris, False)


def juurakko(name, seed):
    """Kaatuneen puun pystyyn noussut juurakko: maata ja juuria pystylevynä, runko makaa maassa."""
    rng = random.Random(seed)
    reset()
    roots, soil = Builder(), Builder()
    c = Vector((0, 0, 1.3))
    n = 14
    rim = []
    for i in range(n):
        a = i / n * math.tau
        r = rng.uniform(1.1, 1.6)
        rim.append(c + Vector((math.cos(a) * 0.25, 0, 0)) * 0 + Vector((0, math.cos(a) * r, math.sin(a) * r * 0.85)))
    for side in (-1, 1):
        cc = c + Vector((side * 0.22, 0, 0))
        for i in range(n):
            a, b2 = rim[i] + Vector((side * 0.22, 0, 0)), rim[(i + 1) % n] + Vector((side * 0.22, 0, 0))
            soil.face([cc, a, b2] if side > 0 else [cc, b2, a], [(0.5, 0.5), (0.5 + (a.y) * 0.3, 0.5 + (a.z - c.z) * 0.3), (0.5 + (b2.y) * 0.3, 0.5 + (b2.z - c.z) * 0.3)])
    for i in range(n):  # reuna
        a, b2 = rim[i], rim[(i + 1) % n]
        soil.face([a - Vector((0.22, 0, 0)), b2 - Vector((0.22, 0, 0)), b2 + Vector((0.22, 0, 0)), a + Vector((0.22, 0, 0))], [(0, 0), (1, 0), (1, 0.3), (0, 0.3)])
    for k in range(16):  # juuret sojottavat reunoilta
        a = rng.uniform(0, math.tau)
        p0 = c + Vector((rng.uniform(-0.2, 0.2), math.cos(a) * 0.9, math.sin(a) * 0.8))
        d = Vector((rng.uniform(-0.6, 0.3), math.cos(a), math.sin(a) * 0.8)).normalized()
        L = rng.uniform(0.6, 1.4)
        tube(roots, [p0, p0 + d * L * 0.5 + UP * rng.uniform(-0.2, 0.2), p0 + d * L], [0.07, 0.04, 0.012], 4, v_scale=0.5, u_repeat=0.5)
    # kaatunut runko makaa maassa juurakosta poispäin (+x)
    tube(roots, [c + Vector((0.2, 0, -0.6)), Vector((4, 0.3, 0.45)), Vector((9, 0.8, 0.3))], [0.45, 0.38, 0.26], 8, v_scale=0.3, u_repeat=1.0)
    roots.finish('trunk', 'bark')
    soil.finish('foliage', 'soil')
    export(name, roots.tris + soil.tris, False)


def keko(name, seed):
    """Muurahaiskeko: kupoli, kevyesti epätasainen."""
    rng = random.Random(seed)
    reset()
    b = Builder()
    rings, seg = 6, 14
    pts = []
    for i in range(rings + 1):
        t = i / rings
        r = 1.15 * math.cos(t * math.pi / 2) + 0.02
        z = 0.95 * math.sin(t * math.pi / 2) ** 0.9
        pts.append([Vector((math.cos(j / seg * math.tau) * r * rng.uniform(0.92, 1.05), math.sin(j / seg * math.tau) * r * rng.uniform(0.92, 1.05), z)) for j in range(seg + 1)])
    for i in range(rings):
        for j in range(seg):
            b.face([pts[i][j], pts[i][j + 1], pts[i + 1][j + 1], pts[i + 1][j]],
                   [(j / seg * 3, i / rings * 2), ((j + 1) / seg * 3, i / rings * 2), ((j + 1) / seg * 3, (i + 1) / rings * 2), (j / seg * 3, (i + 1) / rings * 2)])
    b.finish('trunk', 'anthill')
    export(name, b.tris, False)


def sienet(name, seed):
    """Kärpässieniä 1–3: valkoinen jalka, punainen pilkullinen lakki."""
    rng = random.Random(seed)
    reset()
    stems, caps = Builder(), Builder()
    for k in range(3):
        a = rng.uniform(0, math.tau); r = 0 if k == 0 else rng.uniform(0.15, 0.3)
        base = Vector((math.cos(a) * r, math.sin(a) * r, 0))
        hgt = rng.uniform(0.2, 0.3) * (1.0 if k == 0 else 0.75)
        cr = hgt * 0.62
        top = base + UP * hgt + Vector((rng.uniform(-0.02, 0.02), rng.uniform(-0.02, 0.02), 0))
        tube(stems, [base, base + UP * hgt * 0.5, top], [cr * 0.32, cr * 0.24, cr * 0.22], 6, v_scale=1.0)
        sphere_at(caps, top - UP * cr * 0.15, cr, rng, 10, 5, squash=0.6)
    stems.finish('trunk', 'stem')
    caps.finish('foliage', 'cap')
    export(name, stems.tris + caps.tris, False)


def matas(name, seed):
    """Sammalmätäs: matala epätasainen kumpu."""
    rng = random.Random(seed)
    reset()
    b = Builder()
    rings, seg = 4, 12
    pts = []
    for i in range(rings + 1):
        t = i / rings
        r = 1.0 * math.cos(t * math.pi / 2) + 0.01
        z = 0.38 * math.sin(t * math.pi / 2)
        pts.append([Vector((math.cos(j / seg * math.tau) * r * rng.uniform(0.85, 1.1), math.sin(j / seg * math.tau) * r * rng.uniform(0.85, 1.1), z * rng.uniform(0.85, 1.15))) for j in range(seg + 1)])
    for i in range(rings):
        for j in range(seg):
            b.face([pts[i][j], pts[i][j + 1], pts[i + 1][j + 1], pts[i + 1][j]],
                   [(pts[i][j].x, pts[i][j].y), (pts[i][j + 1].x, pts[i][j + 1].y), (pts[i + 1][j + 1].x, pts[i + 1][j + 1].y), (pts[i + 1][j].x, pts[i + 1][j].y)])
    b.finish('trunk', 'moss')
    export(name, b.tris, False)


def spray(b, base, d, L, W, roll, droop=0.08, rows=3):
    """Oksasuihkukortti: tyvi oksassa (v = 0), kärki ulkona (v = 1); kevyesti V:lle taitettu ja kärjestä nuokkuva."""
    side = d.cross(UP)
    side = Vector((1, 0, 0)) if side.length < 1e-4 else side.normalized()
    side = Matrix.Rotation(roll, 3, d) @ side
    nrm = side.cross(d).normalized()
    sp, le, ri = [], [], []
    for i in range(rows + 1):
        t = i / rows
        p = base + d * (L * t) - UP * (L * droop * t * t)
        w = W * (0.35 + 0.65 * math.sin(min(1.0, 0.15 + t) * math.pi * 0.85))
        f = nrm * (w * 0.15)
        sp.append(p); le.append(p - side * (w * 0.5) - f); ri.append(p + side * (w * 0.5) - f)
    for i in range(rows):
        v0, v1 = i / rows, (i + 1) / rows
        b.face([le[i], sp[i], sp[i + 1], le[i + 1]], [(0, v0), (0.5, v0), (0.5, v1), (0, v1)])
        b.face([sp[i], ri[i], ri[i + 1], sp[i + 1]], [(0.5, v0), (1, v0), (1, v1), (0.5, v1)])


def kataja(name, seed):
    """Kataja (~1,5 m): monirunkoinen, epäsäännöllinen pylväs. 3-5 harmaanruskeaa runkoa nousee yhteisestä
    tyvestä (näkyvät alhaalla), niistä lyhyet ylöspäin kaartuvat sivuhaarat, joiden varrella piikikkäät
    oksasuihkut. Tyvellä harvempaa, jotta rungot erottuvat (ei levymäistä möhkälettä ilman runkoa)."""
    rng = random.Random(seed)
    reset()
    tb, fb = Builder(), Builder()
    stems = 4
    for k in range(stems):
        a = k / stems * math.tau + rng.uniform(-0.5, 0.5)
        H = rng.uniform(1.15, 1.65) * (1.0 if k else 1.08)
        lean = rng.uniform(0.06, 0.16)
        o = Vector((math.cos(a), math.sin(a), 0))
        pts = []
        for i in range(6):
            t = i / 5
            wob = Vector((math.cos(a + 1.6), math.sin(a + 1.6), 0)) * math.sin(t * 4.0 + k) * 0.035
            pts.append(o * (0.03 + lean * math.sin(t * 1.4) * H) + wob + UP * (t * H))
        tube(tb, pts, [0.045, 0.036, 0.028, 0.02, 0.013, 0.007], 6, v_scale=0.25, u_repeat=1.0)
        # sivuhaarat ja oksasuihkut
        nb = int(H / 0.13)
        for i in range(nb):
            t = (i + 0.5) / nb
            z = 0.22 + (H - 0.3) * t
            c = axis_at(pts, z)
            ba = a + i * 2.39996 + rng.uniform(-0.4, 0.4)
            rad = (0.3 * (1 - t ** 1.7) + 0.08) * rng.uniform(0.75, 1.1)
            d = Vector((math.cos(ba), math.sin(ba), 0)) * 0.75 + UP * rng.uniform(0.55, 0.95)
            d.normalize()
            tip = c + d * rad
            tube(tb, [c, c.lerp(tip, 0.5) + UP * 0.02, tip], [0.012, 0.008, 0.004], 3, v_scale=0.25, v_off=0.3)
            L = rng.uniform(0.36, 0.5) * (1 - t * 0.35)
            spray(fb, c + d * (rad * 0.15), d, L, L * rng.uniform(0.75, 0.95), rng.uniform(-0.5, 0.5))
            if t > 0.12 and rng.random() < 0.7:      # toinen, pystympi suihku haaran kärjestä
                d2 = (d + UP * 0.6 + Vector((rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), 0))).normalized()
                spray(fb, c.lerp(tip, 0.6), d2, L * 0.85, L * 0.7, rng.uniform(-1.2, 1.2))
        for j in range(2):                            # latvasuihkut
            d = (UP + Vector((rng.uniform(-0.35, 0.35), rng.uniform(-0.35, 0.35), 0))).normalized()
            spray(fb, pts[-2], d, rng.uniform(0.3, 0.4), 0.26, j * 1.57 + rng.uniform(-0.3, 0.3), droop=0.02)
    tb.finish('trunk', 'bark')
    fb.finish('foliage', 'needles')
    export(name, tb.tris + fb.tris, False)


def pensas(name, seed):
    """Lehtipensas (pihlajan/pajun vesoja, ~1,4 m): 6 kaartuvaa vesaa, lehtirypäät vesojen yläosassa."""
    rng = random.Random(seed)
    reset()
    tb, fb = Builder(), Builder()
    for k in range(6):
        a = k / 6 * math.tau + rng.uniform(-0.4, 0.4)
        L = rng.uniform(0.9, 1.5)
        lean = rng.uniform(0.15, 0.45)
        d = Vector((math.cos(a) * lean, math.sin(a) * lean, 1)).normalized()
        base = Vector((math.cos(a) * 0.05, math.sin(a) * 0.05, 0))
        mid = base + d * L * 0.5
        tip = base + d * L + Vector((math.cos(a), math.sin(a), 0)) * L * 0.18 - UP * L * 0.08
        tube(tb, [base, mid, tip], [0.025, 0.016, 0.006], 4, v_scale=0.5, u_repeat=0.5)
        for f in (0.45, 0.62, 0.78, 0.92, 1.0):
            p = base.lerp(mid, min(1, f * 2)) if f < 0.5 else mid.lerp(tip, (f - 0.5) * 2)
            leaf_cluster(fb, p, d, rng.uniform(0.22, 0.32), rng, 3)
    tb.finish('trunk', 'bark')
    fb.finish('foliage', 'leaves')
    export(name, tb.tris + fb.tris, False)


def tupas(name, seed):
    """Saratupas (~0,7 m): matala sammaleinen mätäs, josta kaartuu ulos tiheä kimppu saran lehtiä (kapeat kortit)."""
    rng = random.Random(seed)
    reset()
    base, fol = Builder(), Builder()
    sphere_at(base, Vector((0, 0, -0.04)), 0.32, rng, 8, 4, squash=0.45)
    for k in range(22):
        a = rng.uniform(0, math.tau)
        r = rng.uniform(0.0, 0.18)
        c = Vector((math.cos(a) * r, math.sin(a) * r, 0.04))
        tilt = 0.15 + (r / 0.18) * 0.55 + rng.uniform(-0.1, 0.1)       # ulommat kaartuvat enemmän
        cross_card(fol, c, rng.uniform(0.16, 0.26), rng.uniform(0.45, 0.75), a + math.pi / 2, tilt)
    base.finish('trunk', 'moss')
    fol.finish('foliage', 'sedge')
    export(name, base.tris + fol.tris, False)


def varpu(name, seed):
    """Suovarvikko (~0,35 m): vaivaiskoivu, suopursu ja kanerva -> punaruskea, tiheä varpukimppu."""
    rng = random.Random(seed)
    reset()
    fol = Builder()
    for k in range(18):
        a = rng.uniform(0, math.tau); r = rng.uniform(0, 0.5)
        c = Vector((math.cos(a) * r, math.sin(a) * r, 0))
        cross_card(fol, c, rng.uniform(0.3, 0.45), rng.uniform(0.22, 0.4), rng.uniform(0, math.pi), rng.uniform(-0.3, 0.3))
    fol.finish('foliage', 'leaves')
    export(name, fol.tris, False)


def osmankaami(name, seed):
    """Leveäosmankäämi (Typha, ~1,8 m): tiheä tuppo pitkiä, nauhamaisia sinivihreitä lehtiä, jotka nousevat
    suoraan ylös ja kaartuvat latvasta ulospäin; niiden seassa pyöreät varret, joissa tummanruskea, kapea
    makkaratähkä ja sen yläpuolella ohut kuivunut hedepiikki. Lehdet ovat yhtä korkeita tai korkeampia kuin tähkät."""
    rng = random.Random(seed)
    reset()
    heads, fol, stalks = Builder(), Builder(), Builder()
    for k in range(7):
        a = rng.uniform(0, math.tau); r = math.sqrt(rng.uniform(0, 1)) * 0.28
        base = Vector((math.cos(a) * r, math.sin(a) * r, -0.12))
        hgt = rng.uniform(1.45, 1.95)
        lean = Vector((math.cos(a), math.sin(a), 0)) * rng.uniform(0.02, 0.12)
        top = base + UP * hgt + lean
        tube(stalks, [base, base + UP * hgt * 0.5 + lean * 0.25, top], [0.009, 0.007, 0.005], 4, v_scale=0.5, u_repeat=0.5)
        hl = rng.uniform(0.17, 0.24)                                  # emitähkä
        d = (top - base).normalized()
        h0 = top - d * (hl + 0.14)
        h1 = h0 + d * hl
        tube(heads, [h0 - d * 0.01, h0 + d * 0.02, h1 - d * 0.02, h1 + d * 0.005], [0.012, 0.03, 0.03, 0.012], 6, v_scale=1.0)
        tube(stalks, [h1, top + d * 0.02], [0.004, 0.002], 3, v_scale=0.5, u_repeat=0.5)   # hedepiikki
    for k in range(26):
        a = rng.uniform(0, math.tau); r = math.sqrt(rng.uniform(0, 1)) * 0.3
        base = Vector((math.cos(a) * r, math.sin(a) * r, -0.12))
        out = Vector((math.cos(a + rng.uniform(-0.5, 0.5)), math.sin(a + rng.uniform(-0.5, 0.5)), 0)).normalized()
        L = rng.uniform(1.1, 2.0); w = rng.uniform(0.05, 0.075)
        bend = rng.uniform(0.15, 0.55)                                 # kuinka paljon latva kaartuu
        tw = rng.uniform(-0.6, 0.6)                                    # nauhan kiertyminen
        n = 6
        pts = []
        for i in range(n + 1):
            t = i / n
            pts.append(base + UP * (L * (t - bend * 0.35 * t ** 3)) + out * (L * bend * 0.45 * t ** 2.2))
        ang0 = math.atan2(out.y, out.x) + math.pi / 2
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n
            def side(t):
                ang = ang0 + tw * t
                taper = 1.0 if t < 0.75 else max(0.08, 1 - (t - 0.75) / 0.25)
                return Vector((math.cos(ang), math.sin(ang), 0)) * (w * 0.5 * taper)
            s0, s1 = side(t0), side(t1)
            fol.face([pts[i] - s0, pts[i] + s0, pts[i + 1] + s1, pts[i + 1] - s1], [(0, t0), (1, t0), (1, t1), (0, t1)])
    heads.finish('trunk', 'head')
    fol.finish('foliage', 'leaves')
    stalks.finish('extra', 'stalk')
    export(name, heads.tris + fol.tris + stalks.tris, False)


def ruoko(name, seed):
    """Järviruoko (Phragmites, ~2,4 m): tiheä kimppu ohuita korsia, korrella vuorottain pitkät kapeat lehdet,
    jotka kaartuvat tuulen alle, ja latvassa ruskeanvioletti, nuokkuva röyhy. Suomen järvien yleisin rantakasvi."""
    rng = random.Random(seed)
    reset()
    stalks, fol, heads = Builder(), Builder(), Builder()
    wind = Vector((1, 0.25, 0)).normalized()                      # röyhyt ja lehdet nuokkuvat samaan suuntaan
    for k in range(38):
        a = rng.uniform(0, math.tau); r = math.sqrt(rng.uniform(0, 1)) * 1.05
        base = Vector((math.cos(a) * r, math.sin(a) * r, -0.15))
        hgt = rng.uniform(1.7, 2.7)
        lean = wind * rng.uniform(0.05, 0.25) + Vector((rng.uniform(-0.08, 0.08), rng.uniform(-0.08, 0.08), 0))
        mid = base + UP * hgt * 0.55 + lean * 0.3
        top = base + UP * hgt + lean
        tube(stalks, [base, mid, top], [0.009, 0.007, 0.004], 3, v_scale=0.5, u_repeat=0.5)
        # lehdet: 3-4 korren alaosasta keskivaiheille, kaartuvat ulos ja alas
        for li in range(rng.randint(5, 6)):
            t = rng.uniform(0.12, 0.8)
            p0 = base.lerp(top, t)
            ya = rng.uniform(0, math.tau)
            d = (Vector((math.cos(ya), math.sin(ya), 0)) * 0.6 + wind * 0.5).normalized()
            L = rng.uniform(0.35, 0.55); w = rng.uniform(0.03, 0.045)
            side = d.cross(UP).normalized() * (w / 2)
            p1 = p0 + d * L * 0.5 + UP * L * 0.35
            p2 = p0 + d * L + UP * L * 0.1                          # kärki nuokahtaa
            fol.face([p0 - side, p0 + side, p1 + side, p1 - side], [(0, 0), (1, 0), (1, 0.5), (0, 0.5)])
            fol.face([p1 - side, p1 + side, p2 + side * 0.2, p2 - side * 0.2], [(0, 0.5), (1, 0.5), (1, 1), (0, 1)])
        # röyhy: nuokkuva höyhenmäinen tupsu latvassa
        if rng.random() < 0.3:
            continue                                                 # osa korsista ilman röyhyä (nuoret versot)
        hl = rng.uniform(0.18, 0.26)
        h0 = top - UP * hl * 0.6
        h1 = top + wind * hl * 0.25
        h2 = top + wind * hl * 0.55 - UP * hl * 0.15
        tube(heads, [h0, top, h1, h2], [0.006, 0.026, 0.022, 0.005], 4, v_scale=1.0)
    stalks.finish('trunk', 'stalk')
    fol.finish('foliage', 'leaves')
    heads.finish('extra', 'head')
    export(name, stalks.tris + fol.tris + heads.tris, False)


def export(name, tris, lod):
    fname = name + ('_lod' if lod else '')
    if not lod:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, name + '.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, fname + '.glb'), export_format='GLB',
                              export_apply=True, export_normals=True, export_texcoords=True, export_materials='PLACEHOLDER')
    print(f'MODEL {fname}: {tris} kolmiota')


if __name__ == '__main__':
    import sys
    only = set(a for a in sys.argv[1:] if not a.startswith('-'))   # esim. python make_trees.py koivu kanto lahopuu
    want = lambda n: not only or n in only
    for lod in (False, True):
        if want('kuusi'): spruce('kuusi', h=12, bare=1.2, max_len=2.6, spacing=0.5, per_whorl=5, seed=11, lod=lod)
        if want('taimi'): spruce('taimi', h=2.8, bare=0.15, max_len=1.0, spacing=0.2, per_whorl=5, seed=14, lod=lod)   # kuusentaimi: omat mittasuhteet
        if want('aarnikuusi'): spruce('aarnikuusi', h=26, bare=7.0, max_len=3.4, spacing=0.58, per_whorl=5, seed=12, lod=lod, naava=0.12)
        if want('manty'): pine('manty', h=11, crown_start=5.0, limbs=11, tuft_size=1.5, bend=0.35, seed=21, lod=lod)
        if want('honka'): pine('honka', h=27, crown_start=17.5, limbs=15, tuft_size=1.9, bend=0.7, seed=22, lod=lod)
        if want('koivu'): birch('koivu', h=10, seed=31, lod=lod)
        if want('suomanty'): suomanty('suomanty', 23, lod=lod)   # kitukasvuinen rämemänty (oma malli)
    for n, f, sd in [('mustikka', mustikka, 41), ('lakka', lakka, 42), ('kanto', kanto, 52), ('lahopuu', maapuu, 63),
                     ('juurakko', juurakko, 53), ('keko', keko, 54), ('sienet', sienet, 55), ('matas', matas, 56), ('kataja', kataja, 57),
                     ('pensas', pensas, 58), ('tupas', tupas, 59), ('varpu', varpu, 60), ('osmankaami', osmankaami, 61), ('ruoko', ruoko, 62)]:
        if want(n): f(n, sd)
    if want('kelo'): kelo('kelo', 13, 51)
