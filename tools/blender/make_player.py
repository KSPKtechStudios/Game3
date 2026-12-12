"""Sarajan pelaajahahmo Blenderissä: rautakautinen muinaissuomalainen (~1,8 m).

Ajo:  python tools/blender/make_player.py   (pip install bpy)   tai   blender -b -P tools/blender/make_player.py
Tuottaa assets/models/pelaaja.glb ja pelaaja.blend.

Rakenne: suhteellisen realistiset muodot, joissa on pieni kantikkuus (10–12 sivua per osa). Jokainen raajan osa on oma objektinsa,
ja objektin origo on nivelen kohdalla. Osat on liitetty hierarkiaksi, joten pelissä riittää kiertää nivelobjekteja:
  torso (lantio)  ├─ head (kaula)
                  ├─ armL_upper (olkapää) └─ armL_lower (kyynärpää) └─ axe? (vain oikea käsi)
                  ├─ armR_upper           └─ armR_lower            └─ axe (kahva kädessä)
                  ├─ legL_upper (lonkka)  └─ legL_lower (polvi)
                  └─ legR_upper           └─ legR_lower
Materiaalien nimet (skin, face, hair, tunic, sleeve, trousers, wraps, leather, fur, iron, wood) vaihdetaan pelissä
pikselitekstuureiksi (src/textures.js). UV: u kiertää (u = 0,5 edessä), v kulkee osan pituussuunnassa.
"""
import math
import os

import bpy
import bmesh
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'models')
SEG = 12


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name):
    return bpy.data.materials.get(name) or bpy.data.materials.new(name)


class Part:
    """Kerää geometrian yhteen objektiin; usea materiaali sallittu."""

    def __init__(self, name, pivot):
        self.name, self.pivot = name, Vector(pivot)
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')
        self.mats = []

    def mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def face(self, pts, uvs, m):
        f = self.bm.faces.new([self.bm.verts.new(p - self.pivot) for p in pts])
        f.material_index = self.mi(m)
        for loop, uv in zip(f.loops, uvs):
            loop[self.uv].uv = uv
        return f

    def loft(self, sections, m, seg=SEG, front_only=False, cap_top=False, cap_bottom=False, v_range=(0.0, 1.0), axis='z'):
        """sections: [(keskipiste Vector, puoliLeveys x, puoliSyvyys y)], ellipsit vaakatasossa.
        u = 0,5 osoittaa eteen (Blenderin -Y = pelin +Z). front_only: vain etupuolisko (parta)."""
        rings = []
        a0, a1 = (math.pi, 2 * math.pi) if front_only else (math.pi / 2, math.pi / 2 + 2 * math.pi)
        for c, wx, wy in sections:
            ring = []
            for j in range(seg + 1):
                th = a0 + (a1 - a0) * j / seg
                if axis == 'y':   # vaakasuora osa (jalkaterä, varsi): ellipsi pystytasossa, u = 0,5 alapinta
                    ring.append(Vector((c.x + math.cos(th) * wx, c.y, c.z + math.sin(th) * wy)))
                else:
                    ring.append(Vector((c.x + math.cos(th) * wx, c.y + math.sin(th) * wy, c.z)))
            rings.append(ring)
        L = [0.0]
        for i in range(1, len(sections)):
            L.append(L[-1] + (sections[i][0] - sections[i - 1][0]).length)
        tot = L[-1] or 1.0
        vs = [v_range[0] + (v_range[1] - v_range[0]) * l / tot for l in L]
        for i in range(len(rings) - 1):
            for j in range(seg):
                u0, u1 = j / seg, (j + 1) / seg
                self.face([rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]],
                          [(u0, vs[i]), (u1, vs[i]), (u1, vs[i + 1]), (u0, vs[i + 1])], m)
        for cap, idx in ((cap_bottom, 0), (cap_top, -1)):
            if cap and not front_only:
                c = sections[idx][0]
                ring = rings[idx][:-1]
                for j in range(seg):
                    a, b = ring[j], ring[(j + 1) % seg]
                    pts = [c, b, a] if idx == 0 else [c, a, b]
                    self.face(pts, [(0.5, vs[idx]), (0.5, vs[idx]), (0.5, vs[idx])], m)

    def box(self, c, sx, sy, sz, m):
        x, y, z = sx / 2, sy / 2, sz / 2
        v = [c + Vector(p) for p in [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]]
        for q in [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]:
            self.face([v[i] for i in q], [(0, 0), (1, 0), (1, 1), (0, 1)], m)

    def finish(self, parent=None):
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for p in me.polygons:
            p.use_smooth = True
        for m in self.mats:
            me.materials.append(mat(m))
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob.location = self.pivot if parent is None else self.pivot - Vector(parent['_pivot'])
        ob['_pivot'] = list(self.pivot)
        if parent is not None:
            ob.parent = parent
        self.obj = ob
        return ob


V = lambda x, y, z: Vector((x, y, z))


def build():
    """Raavas viikinkityyppinen mies: leveät hartiat, paksut käsivarret ja reidet, tuuhea parta."""
    reset()
    # ---------- Vartalo (lantio = origo) ----------
    torso = Part('torso', (0, 0, 0.94))
    # pellavapaita: helma reiden puolivälissä; leveä rintakehä ja hartiat, vahva vyötärö. v = 0 helma, 1 kaulus
    torso.loft([(V(0, 0, 0.70), 0.235, 0.175), (V(0, 0, 0.82), 0.218, 0.16), (V(0, 0, 0.94), 0.2, 0.145),
                (V(0, 0.005, 1.02), 0.19, 0.138), (V(0, -0.005, 1.1), 0.2, 0.145), (V(0, -0.012, 1.22), 0.232, 0.158),
                (V(0, -0.015, 1.32), 0.252, 0.16), (V(0, -0.005, 1.41), 0.262, 0.148), (V(0, 0.005, 1.47), 0.225, 0.12),
                (V(0, 0.008, 1.52), 0.11, 0.09)], 'tunic', cap_bottom=True)
    torso.loft([(V(0, 0.01, 1.5), 0.082, 0.078), (V(0, 0.012, 1.6), 0.07, 0.07)], 'skin', seg=10)            # paksu niska
    torso.loft([(V(0, 0.004, 0.985), 0.198, 0.146), (V(0, 0.004, 1.05), 0.196, 0.145)], 'leather')          # leveä vyö
    torso.box(V(0, -0.15, 1.017), 0.06, 0.012, 0.05, 'iron')                                              # soljen lukko
    torso.box(V(0.16, -0.08, 0.95), 0.11, 0.06, 0.12, 'leather')                                          # laukku
    torso.box(V(-0.18, -0.04, 0.92), 0.04, 0.035, 0.2, 'leather')                                         # puukon tuppi
    torso.box(V(-0.18, -0.04, 1.04), 0.034, 0.032, 0.06, 'wood')                                          # puukon kahva
    # turkisviitta leveillä harteilla + selkäosa
    torso.loft([(V(0, 0.012, 1.3), 0.29, 0.19), (V(0, 0.012, 1.42), 0.3, 0.18), (V(0, 0.012, 1.49), 0.25, 0.15),
                (V(0, 0.012, 1.55), 0.12, 0.1)], 'fur', seg=14)
    torso.loft([(V(0, 0.12, 0.98), 0.25, 0.07), (V(0, 0.13, 1.32), 0.28, 0.08)], 'fur', seg=8)
    torso_ob = torso.finish()

    # ---------- Pää (kaula = origo) ----------
    head = Part('head', (0, 0.012, 1.6))
    k = 1.08   # hieman isompi pää
    def hz(z): return 1.6 + (z - 1.585) * k
    head.loft([(V(0, 0.01, hz(1.585)), 0.06 * k, 0.062 * k), (V(0, 0.0, hz(1.625)), 0.078 * k, 0.088 * k), (V(0, -0.005, hz(1.67)), 0.088 * k, 0.1 * k),
               (V(0, 0.0, hz(1.73)), 0.092 * k, 0.106 * k), (V(0, 0.005, hz(1.79)), 0.09 * k, 0.104 * k), (V(0, 0.01, hz(1.84)), 0.072 * k, 0.086 * k),
               (V(0, 0.012, hz(1.875)), 0.036 * k, 0.046 * k)], 'face', cap_top=True)
    nz = hz(1.755)
    head.face([V(-0.014, -0.106, nz), V(0.014, -0.106, nz), V(0.019, -0.13, nz - 0.055), V(-0.019, -0.13, nz - 0.055)], [(0, 1), (1, 1), (1, 0), (0, 0)], 'skin')
    head.face([V(-0.019, -0.13, nz - 0.055), V(0.019, -0.13, nz - 0.055), V(0.016, -0.108, nz - 0.064), V(-0.016, -0.108, nz - 0.064)], [(0, 1), (1, 1), (1, 0), (0, 0)], 'skin')
    for sx in (-1, 1):
        head.face([V(sx * 0.014, -0.106, nz), V(sx * 0.019, -0.13, nz - 0.055), V(sx * 0.016, -0.108, nz - 0.064)][::sx], [(0, 1), (1, 0), (0, 0)][::sx], 'skin')
        head.face([V(sx * 0.096, 0.0, hz(1.75)), V(sx * 0.11, 0.014, hz(1.755)), V(sx * 0.11, 0.02, hz(1.705)), V(sx * 0.096, 0.01, hz(1.7))][::sx], [(0, 1), (1, 1), (1, 0), (0, 0)][::sx], 'skin')
    # hiukset: kupu + pitkä takatukka hartioille
    head.loft([(V(0, 0.014, hz(1.765)), 0.104, 0.118), (V(0, 0.017, hz(1.82)), 0.101, 0.116), (V(0, 0.017, hz(1.865)), 0.08, 0.096),
               (V(0, 0.017, hz(1.895)), 0.042, 0.054)], 'hair', cap_top=True)
    head.loft([(V(0, 0.09, 1.47), 0.1, 0.045), (V(0, 0.095, 1.6), 0.11, 0.06), (V(0, 0.085, hz(1.77)), 0.1, 0.07)], 'hair', seg=8)
    # tuuhea parta rintaan asti (etupuolisko), lisäksi viikset
    head.loft([(V(0, -0.06, 1.44), 0.05, 0.05), (V(0, -0.05, 1.53), 0.088, 0.085), (V(0, -0.02, hz(1.6)), 0.098, 0.12),
               (V(0, -0.012, hz(1.65)), 0.1, 0.124), (V(0, -0.008, hz(1.685)), 0.097, 0.116)], 'hair', front_only=True, seg=10)
    head.face([V(-0.05, -0.122, nz - 0.07), V(0.05, -0.122, nz - 0.07), V(0.06, -0.118, nz - 0.1), V(-0.06, -0.118, nz - 0.1)], [(0, 1), (1, 1), (1, 0), (0, 0)], 'hair')
    head.finish(torso_ob)

    # ---------- Kädet (paksut, hauis ja kyynärvarsi pullistuvat) ----------
    for side, sx in (('L', -1), ('R', 1)):
        sh = V(sx * 0.275, 0.0, 1.44)
        up = Part(f'arm{side}_upper', sh)
        up.loft([(sh + V(0, 0, 0.04), 0.085, 0.088), (sh + V(sx * 0.012, 0, -0.04), 0.09, 0.09), (sh + V(sx * 0.018, -0.008, -0.14), 0.084, 0.088),
                 (sh + V(sx * 0.02, 0, -0.24), 0.074, 0.074), (sh + V(sx * 0.02, 0, -0.3), 0.066, 0.066)], 'sleeve', seg=10, cap_top=True, v_range=(0, 0.5))
        up_ob = up.finish(torso_ob)
        el = sh + V(sx * 0.02, 0, -0.3)
        lo = Part(f'arm{side}_lower', el)
        lo.loft([(el + V(0, 0, 0.012), 0.066, 0.066), (el + V(0, -0.008, -0.08), 0.07, 0.066), (el + V(0, 0, -0.16), 0.06, 0.055),
                 (el + V(0, 0, -0.25), 0.05, 0.046)], 'sleeve', seg=10, v_range=(0.5, 1.0))
        # nahkainen rannesuoja kyynärvarren alaosassa
        lo.loft([(el + V(0, 0, -0.12), 0.07, 0.066), (el + V(0, 0, -0.24), 0.056, 0.052)], 'leather', seg=10)
        wr = el + V(0, 0, -0.25)
        lo.loft([(wr + V(0, 0, 0.005), 0.046, 0.036), (wr + V(0, -0.006, -0.055), 0.056, 0.032), (wr + V(0, -0.012, -0.11), 0.05, 0.03),
                 (wr + V(0, -0.015, -0.14), 0.032, 0.02)], 'skin', seg=8)
        lo.box(wr + V(-sx * 0.05, -0.025, -0.05), 0.026, 0.028, 0.06, 'skin')     # peukalo
        lo_ob = lo.finish(up_ob)
        if side == 'R':
            g = wr + V(0, -0.012, -0.085)
            axe = Part('axe', g)
            axe.loft([(g + V(0, 0.14, 0), 0.018, 0.02), (g + V(0, -0.6, 0.02), 0.016, 0.018)], 'wood', seg=6, axis='y', cap_top=True, cap_bottom=True)
            axe.box(g + V(0, -0.61, 0.05), 0.034, 0.055, 0.13, 'iron')
            blade = [g + V(-0.013, -0.64, 0.125), g + V(0.013, -0.64, 0.125), g + V(0.009, -0.68, -0.05), g + V(-0.009, -0.68, -0.05)]
            axe.face(blade[::-1], [(0, 1), (1, 1), (1, 0), (0, 0)], 'iron')
            axe.face(blade, [(0, 1), (1, 1), (1, 0), (0, 0)], 'iron')
            axe.box(g + V(0, -0.655, 0.035), 0.022, 0.065, 0.18, 'iron')
            axe.finish(lo_ob)

    # ---------- Jalat (paksut reidet ja pohkeet) ----------
    for side, sx in (('L', -1), ('R', 1)):
        hp = V(sx * 0.115, 0.0, 0.94)
        up = Part(f'leg{side}_upper', hp)
        up.loft([(hp + V(0, 0, 0.04), 0.1, 0.105), (hp + V(sx * 0.006, -0.008, -0.12), 0.1, 0.104), (hp + V(sx * 0.004, -0.012, -0.3), 0.08, 0.084),
                 (hp + V(0, -0.006, -0.43), 0.068, 0.07)], 'trousers', seg=10, cap_top=True, v_range=(0, 0.55))
        up_ob = up.finish(torso_ob)
        kn = hp + V(0, -0.006, -0.43)
        lo = Part(f'leg{side}_lower', kn)
        lo.loft([(kn + V(0, 0, 0.012), 0.068, 0.07), (kn + V(0, 0.016, -0.12), 0.07, 0.076), (kn + V(0, 0.008, -0.28), 0.054, 0.056),
                 (kn + V(0, 0, -0.39), 0.048, 0.05)], 'wraps', seg=10)
        an = kn + V(0, 0, -0.39)
        lo.loft([(an + V(0, 0.05, -0.02), 0.052, 0.045), (an + V(0, 0.012, -0.055), 0.058, 0.055), (an + V(0, -0.07, -0.08), 0.056, 0.034),
                 (an + V(0, -0.16, -0.09), 0.046, 0.025), (an + V(0, -0.2, -0.093), 0.026, 0.014)], 'leather', seg=10, cap_bottom=True, cap_top=True, axis='y')
        lo.finish(up_ob)


if __name__ == '__main__':
    build()
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'pelaaja.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'pelaaja.glb'), export_format='GLB', export_apply=True,
                              export_normals=True, export_texcoords=True, export_materials='EXPORT')  # nimet säilyvät
    tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
    print('MODEL pelaaja: noin', tris, 'monikulmiota')
