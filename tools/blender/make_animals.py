"""Sarajan eläimet Blenderissä: hirvi ja peura (metsäpeura).

Ajo:  python tools/blender/make_animals.py   (pip install bpy)   tai   blender -b -P tools/blender/make_animals.py
Tuottaa assets/models/hirvi.glb, peura.glb ja niiden .blend-lähteet.

Rakenne
- Vartalo tehdään skin-modifierilla luurankopisteistä: jokaisella pisteellä on sijainti ja poikkileikkauksen säteet
  (leveys, korkeus). Kaksi kertaa subdivision, joten pinta on sileä ja eläimellinen (lapa, kyttyrä, kinner).
- Korvat ovat litistettyjä kartioputkia, ja sarvet putkia (peura) tai taivutettu lapio, jossa on piikit (hirvi).
- Luuranko on samoista pisteistä: lantio > selkä > rinta > kaula1 > kaula2 > pää (+ korvat), häntä, jalkojen
  neljä nivelväliä (olka/reisi, kyynär/sääri, välijalka, vuohinen-sorkka). Painot Blenderin lämpöpainoilla,
  korvat ja sarvet jäykästi omaan luuhunsa.
- Pikselitekstuuri (128 px) maalataan 3D-sijainnin mukaan: jokaiselle tekstuurin pikselille lasketaan sen paikka
  ja normaali mallissa, ja väri tulee alueesta (sääret, vatsa, turpa, harja, silmät, sorkat) ja karvan suuntaisesta
  juovakohinasta. Värit kvantisoidaan muutamaan sävyyn (pikselitaiteen rajattu paletti).
- Sarvet erotetaan omaksi verkokseen (sama tekstuuri), joten pelissä ne voi piilottaa (naaraat, vasat).
Mallit katsovat -Y-suuntaan (glTF:ssä +Z = pelin eteenpäin), maa on z = 0.
"""
import math
import os

import bpy
import bmesh
import numpy as np
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'models')
TEX = 256


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def link(ob):
    bpy.context.collection.objects.link(ob)
    return ob


def activate(ob):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def apply_mods(ob):
    activate(ob)
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


# ---------------------------------------------------------------- geometria

def skin_body(name, nodes, edges, root, sub=2):
    """nodes: nimi -> (x, y, z, sivusäde, korkeussäde). Palauttaa sileän verkon."""
    names = list(nodes)
    ix = {n: i for i, n in enumerate(names)}
    me = bpy.data.meshes.new(name)
    me.from_pydata([nodes[n][:3] for n in names], [(ix[a], ix[b]) for a, b in edges], [])
    ob = link(bpy.data.objects.new(name, me))
    sk = ob.modifiers.new('skin', 'SKIN')
    sk.branch_smoothing = 0.5
    sv = me.skin_vertices[0].data
    for n in names:
        sv[ix[n]].radius = nodes[n][3:5]
    sv[ix[root]].use_root = True
    ss = ob.modifiers.new('sub', 'SUBSURF')
    ss.levels = sub
    ss.render_levels = sub
    apply_mods(ob)
    return ob


def tube(name, pts, radii, ring=8, flat=1.0, side=(1, 0, 0), cap=True):
    """Putki pisteiden läpi; säteet pisteittäin. flat < 1 litistää poikkileikkauksen sivuvektorin suunnassa."""
    bm = bmesh.new()
    P = [Vector(p) for p in pts]
    rings = []
    sv = Vector(side)
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        a = (sv - t * sv.dot(t))
        if a.length < 1e-4:
            a = t.orthogonal()
        a.normalize()
        b = t.cross(a).normalized()
        r = radii[i]
        rings.append([bm.verts.new(p + a * math.cos(2 * math.pi * k / ring) * r * flat + b * math.sin(2 * math.pi * k / ring) * r)
                      for k in range(ring)])
    for i in range(len(rings) - 1):
        for k in range(ring):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % ring], rings[i + 1][(k + 1) % ring], rings[i + 1][k]))
    if cap:
        bm.faces.new(list(reversed(rings[0])))
        if radii[-1] > 1e-4:
            bm.faces.new(rings[-1])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return link(bpy.data.objects.new(name, me))


def bezier(p0, p1, p2, n):
    p0, p1, p2 = Vector(p0), Vector(p1), Vector(p2)
    return [tuple((1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2) for t in (i / (n - 1) for i in range(n))]


def mirror_x(ob):
    c = ob.copy()
    c.data = ob.data.copy()
    link(c)
    for v in c.data.vertices:
        v.co.x = -v.co.x
    c.data.flip_normals()
    return c


def tag(ob, group):
    vg = ob.vertex_groups.new(name=group)
    vg.add(list(range(len(ob.data.vertices))), 1.0, 'REPLACE')
    return ob


def join(obs):
    activate(obs[0])
    for o in obs[1:]:
        o.select_set(True)
    bpy.ops.object.join()
    return obs[0]


def ear(name, base, tip, w, flat):
    pts = bezier(base, ((base[0] + tip[0]) / 2 + 0.02 * np.sign(base[0]), (base[1] + tip[1]) / 2 + 0.01, (base[2] + tip[2]) / 2 + 0.02), tip, 6)
    r = [w * f for f in (0.55, 0.95, 1.0, 0.85, 0.5, 0.0)]
    # litteä korva: sivuvektori kohti korvan tasoa (eteenpäin)
    return tube(name, pts, r, ring=8, flat=flat, side=(0, -1, 0))


# ---------------------------------------------------------------- lajit

def moose_nodes(s=1.0):
    N = {
        'tail': (0, 1.00, 1.48, 0.05, 0.06), 'rump': (0, 0.86, 1.52, 0.23, 0.25), 'hip': (0, 0.64, 1.48, 0.31, 0.35),
        'mid': (0, 0.18, 1.44, 0.37, 0.41), 'chest': (0, -0.28, 1.45, 0.36, 0.50), 'wither': (0, -0.52, 1.64, 0.24, 0.44),
        'neck1': (0, -0.80, 1.68, 0.20, 0.30), 'neck2': (0, -1.00, 1.77, 0.17, 0.23),
        'skull': (0, -1.17, 1.78, 0.155, 0.17), 'snout': (0, -1.40, 1.66, 0.125, 0.145), 'muzzle': (0, -1.60, 1.53, 0.145, 0.16),
        'nose': (0, -1.70, 1.45, 0.11, 0.11),
        'bell1': (0, -1.10, 1.60, 0.02, 0.06), 'bell2': (0, -1.08, 1.46, 0.018, 0.045),
    }
    for sx, sd in ((1, 'L'), (-1, 'R')):
        x = 0.20 * sx
        N['fs' + sd] = (x, -0.42, 1.32, 0.15, 0.22)   # lapa
        N['fe' + sd] = (x * 1.05, -0.38, 1.00, 0.11, 0.13)   # kyynärpää
        N['fk' + sd] = (x, -0.40, 0.58, 0.06, 0.07)   # polvi (ranne)
        N['ff' + sd] = (x, -0.42, 0.15, 0.048, 0.052)   # vuohinen
        N['fh' + sd] = (x, -0.50, 0.035, 0.06, 0.05)   # sorkka
        x = 0.21 * sx
        N['bs' + sd] = (x, 0.68, 1.26, 0.19, 0.30)    # lonkka ja reisi
        N['bk' + sd] = (x * 1.05, 0.44, 0.96, 0.14, 0.17)    # polvi
        N['bh' + sd] = (x * 0.95, 0.76, 0.64, 0.06, 0.08)   # kinner
        N['bf' + sd] = (x * 0.95, 0.71, 0.15, 0.048, 0.052)
        N['bt' + sd] = (x * 0.95, 0.64, 0.035, 0.06, 0.05)
    N = {k: (v[0] * s, v[1] * s, v[2] * s, v[3] * s, v[4] * s) for k, v in N.items()}
    E = [('tail', 'rump'), ('rump', 'hip'), ('hip', 'mid'), ('mid', 'chest'), ('chest', 'wither'), ('wither', 'neck1'),
         ('neck1', 'neck2'), ('neck2', 'skull'), ('skull', 'snout'), ('snout', 'muzzle'), ('muzzle', 'nose'),
         ('neck2', 'bell1'), ('bell1', 'bell2')]
    for sd in 'LR':
        E += [('chest', 'fs' + sd), ('fs' + sd, 'fe' + sd), ('fe' + sd, 'fk' + sd), ('fk' + sd, 'ff' + sd), ('ff' + sd, 'fh' + sd),
              ('hip', 'bs' + sd), ('bs' + sd, 'bk' + sd), ('bk' + sd, 'bh' + sd), ('bh' + sd, 'bf' + sd), ('bf' + sd, 'bt' + sd)]
    return N, E


def deer_nodes(s=1.0):
    N = {
        'tail': (0, 0.78, 0.86, 0.035, 0.04), 'rump': (0, 0.66, 0.93, 0.16, 0.18), 'hip': (0, 0.50, 0.93, 0.20, 0.23),
        'mid': (0, 0.12, 0.88, 0.235, 0.27), 'chest': (0, -0.26, 0.90, 0.215, 0.30), 'wither': (0, -0.42, 0.98, 0.17, 0.25),
        'neck1': (0, -0.58, 1.05, 0.14, 0.22), 'neck2': (0, -0.72, 1.17, 0.11, 0.14),
        'skull': (0, -0.84, 1.22, 0.095, 0.10), 'snout': (0, -0.98, 1.15, 0.07, 0.075), 'muzzle': (0, -1.07, 1.10, 0.06, 0.065),
        'nose': (0, -1.12, 1.07, 0.045, 0.045),
        'bell1': (0, -0.60, 0.96, 0.10, 0.09), 'bell2': (0, -0.58, 0.90, 0.07, 0.06),   # kaulan alla roikkuva harja
    }
    for sx, sd in ((1, 'L'), (-1, 'R')):
        x = 0.125 * sx
        N['fs' + sd] = (x, -0.29, 0.80, 0.11, 0.15)
        N['fe' + sd] = (x, -0.26, 0.58, 0.08, 0.085)
        N['fk' + sd] = (x * 0.95, -0.27, 0.33, 0.05, 0.052)
        N['ff' + sd] = (x * 0.95, -0.28, 0.09, 0.04, 0.042)
        N['fh' + sd] = (x * 0.95, -0.34, 0.025, 0.055, 0.038)
        x = 0.13 * sx
        N['bs' + sd] = (x, 0.50, 0.78, 0.14, 0.19)
        N['bk' + sd] = (x, 0.36, 0.57, 0.11, 0.11)
        N['bh' + sd] = (x * 0.92, 0.58, 0.37, 0.05, 0.058)
        N['bf' + sd] = (x * 0.92, 0.54, 0.09, 0.04, 0.042)
        N['bt' + sd] = (x * 0.92, 0.48, 0.025, 0.055, 0.038)
    N = {k: (v[0] * s, v[1] * s, v[2] * s, v[3] * s, v[4] * s) for k, v in N.items()}
    E = [('tail', 'rump'), ('rump', 'hip'), ('hip', 'mid'), ('mid', 'chest'), ('chest', 'wither'), ('wither', 'neck1'),
         ('neck1', 'neck2'), ('neck2', 'skull'), ('skull', 'snout'), ('snout', 'muzzle'), ('muzzle', 'nose'),
         ('neck1', 'bell1'), ('bell1', 'bell2')]
    for sd in 'LR':
        E += [('chest', 'fs' + sd), ('fs' + sd, 'fe' + sd), ('fe' + sd, 'fk' + sd), ('fk' + sd, 'ff' + sd), ('ff' + sd, 'fh' + sd),
              ('hip', 'bs' + sd), ('bs' + sd, 'bk' + sd), ('bk' + sd, 'bh' + sd), ('bh' + sd, 'bf' + sd), ('bf' + sd, 'bt' + sd)]
    return N, E


def moose_antlers(N):
    """Lapiosarvet: lyhyt varsi kallon sivulta, siitä ulos ja ylös kaartuva leveä kupera lapio, reunassa tylpät piikit."""
    sx0, sy0, sz0 = N['skull'][:3]
    yc, zc = sy0 + 0.06, sz0 + 0.16
    def P(u, v):
        w = 0.14 + 0.32 * math.sin(min(u * 1.5, 1) * math.pi / 2) - 0.08 * max(0, u - 0.8) / 0.2
        x = 0.22 + u * 0.50
        y = yc + (v - 0.5) * w + 0.05 * u
        z = zc + 0.05 + u * 0.16 + 0.10 * ((v - 0.5) * 2) ** 2 * u - 0.03 * math.sin(u * math.pi)
        return Vector((x, y, z))
    bm = bmesh.new()
    nu, nv = 8, 6
    grid = [[bm.verts.new(P(i / (nu - 1), j / (nv - 1))) for j in range(nv)] for i in range(nu)]
    for i in range(nu - 1):
        for j in range(nv - 1):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    me = bpy.data.meshes.new('palm')
    bm.to_mesh(me)
    bm.free()
    palm = link(bpy.data.objects.new('palm', me))
    so = palm.modifiers.new('solid', 'SOLIDIFY')
    so.thickness = 0.05
    so.offset = 0
    sb = palm.modifiers.new('sub', 'SUBSURF')
    sb.levels = 1
    apply_mods(palm)
    parts = [palm]
    parts.append(tube('beam', bezier((0.07, sy0 + 0.04, sz0 + 0.10), (0.14, sy0 + 0.06, sz0 + 0.17), (0.25, yc, zc + 0.06), 5),
                      [0.055, 0.052, 0.05, 0.05, 0.05], ring=8))
    rng = np.random.default_rng(3)
    rim = [(1.0, j / 4) for j in range(5)] + [(0.5 + 0.5 * k / 3, 0.0) for k in range(3)] + [(0.65 + 0.35 * k / 2, 1.0) for k in range(2)]
    ctr = P(0.4, 0.5)
    for u, v in rim:
        p = P(u, v)
        d = (p - ctr)
        d.z = 0
        d = d.normalized() * 0.6 + Vector((0, 0, 0.8))
        d.normalize()
        L = 0.05 + 0.05 * rng.random()
        parts.append(tube('tine', [tuple(p - d * 0.02), tuple(p + d * L * 0.5), tuple(p + d * L)], [0.032, 0.024, 0.012], ring=6))
    a = join(parts)
    b = mirror_x(a)
    return join([a, b])


def deer_antlers(N):
    """Metsäpeuran sarvet: pitkät taakse ja ylös kaartuvat haarat, latvassa haarakkeita, edessä lapiomainen otsapiikki."""
    sx0, sy0, sz0 = N['skull'][:3]
    parts = []
    b0 = (0.045, sy0 + 0.02, sz0 + 0.08)
    beam = [b0, (0.09, sy0 + 0.13, sz0 + 0.24), (0.17, sy0 + 0.20, sz0 + 0.42), (0.22, sy0 + 0.14, sz0 + 0.60),
            (0.20, sy0 + 0.00, sz0 + 0.72), (0.15, sy0 - 0.10, sz0 + 0.76)]
    # sileä kaari pisteiden kautta
    pts = []
    for i in range(len(beam) - 1):
        a, b = Vector(beam[i]), Vector(beam[i + 1])
        for k in range(3):
            pts.append(tuple(a.lerp(b, k / 3)))
    pts.append(beam[-1])
    n = len(pts)
    parts.append(tube('beam', pts, [0.034 * (1 - 0.6 * i / (n - 1)) for i in range(n - 1)] + [0.005], ring=7))
    # latvahaarat
    for (pi, d, L) in ((9, (0.05, -0.3, 0.6), 0.16), (12, (0.25, -0.15, 0.5), 0.14), (14, (-0.1, -0.35, 0.4), 0.12),
                       (6, (0.3, 0.3, 0.3), 0.10)):
        p = Vector(pts[pi])
        dv = Vector(d).normalized()
        parts.append(tube('tine', [tuple(p), tuple(p + dv * L * 0.5 + Vector((0, 0, 0.02))), tuple(p + dv * L)], [0.018, 0.013, 0.003], ring=6))
    # otsapiikki (lapio) eteen kasvojen ylle
    p = Vector(pts[1])
    sh = [tuple(p), tuple(p + Vector((-0.01, -0.06, 0.05))), tuple(p + Vector((-0.025, -0.13, 0.06))), tuple(p + Vector((-0.03, -0.18, 0.03)))]
    parts.append(tube('brow', sh, [0.016, 0.022, 0.03, 0.01], ring=8, flat=0.35, side=(1, 0, 0)))
    a = join(parts)
    b = mirror_x(a)
    return join([a, b])


# ---------------------------------------------------------------- luuranko ja painot

def bone_list(N):
    """[nimi, alku, loppu, vanhempi]"""
    B = [('pelvis', 'hip', 'mid', None), ('spine', 'mid', 'chest', 'pelvis'), ('chest', 'chest', 'wither', 'spine'),
         ('neck1', 'wither', 'neck1', 'chest'), ('neck2', 'neck1', 'neck2', 'neck1'), ('head', 'skull', 'nose', 'neck2'),
         ('tail', 'rump', 'tail', 'pelvis')]
    for sd in 'LR':
        B += [('fu.' + sd, 'fs' + sd, 'fe' + sd, 'chest'), ('fl.' + sd, 'fe' + sd, 'fk' + sd, 'fu.' + sd),
              ('fc.' + sd, 'fk' + sd, 'ff' + sd, 'fl.' + sd), ('fh.' + sd, 'ff' + sd, 'fh' + sd, 'fc.' + sd),
              ('bu.' + sd, 'bs' + sd, 'bk' + sd, 'pelvis'), ('bl.' + sd, 'bk' + sd, 'bh' + sd, 'bu.' + sd),
              ('bc.' + sd, 'bh' + sd, 'bf' + sd, 'bl.' + sd), ('bh.' + sd, 'bf' + sd, 'bt' + sd, 'bc.' + sd)]
    return B


def make_armature(name, N, ears):
    arm = bpy.data.armatures.new(name)
    ob = link(bpy.data.objects.new(name, arm))
    activate(ob)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.edit_bones
    P = lambda k: Vector(N[k][:3])
    for bn, a, b, par in bone_list(N):
        e = eb.new(bn)
        e.head, e.tail = P(a), P(b)
        e.roll = 0
        if par:
            e.parent = eb[par]
    for sd, (base, tip) in ears.items():
        e = eb.new('ear.' + sd)
        e.head, e.tail = Vector(base), Vector(tip)
        e.parent = eb['head']
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def distance_weights(ob, N, part_group='P_body'):
    """Painot luiden etäisyydestä: etäisyys janaan jaettuna luun paksuudella (skin-säde), neljäs potenssi,
    kolme vahvinta luuta normalisoituna. Lämpöpainot eivät ratkea tälle verkolle (korvat ja sarvet leikkaavat runkoa)."""
    g = ob.vertex_groups[part_group].index
    vids = [v.index for v in ob.data.vertices if any(x.group == g for x in v.groups)]
    P = np.array([ob.data.vertices[i].co[:] for i in vids], np.float32)
    bones = bone_list(N)
    W = np.zeros((len(P), len(bones)), np.float32)
    for k, (bn, a, b, par) in enumerate(bones):
        A, B = np.array(N[a][:3], np.float32), np.array(N[b][:3], np.float32)
        ab = B - A
        t = np.clip(((P - A) @ ab) / max(ab @ ab, 1e-9), 0, 1)
        d = np.linalg.norm(P - (A + t[:, None] * ab), axis=1)
        r = 0.5 * (min(N[a][3], N[a][4]) + min(N[b][3], N[b][4]))
        if bn == 'head':
            r = 0.5 * (min(N['skull'][3], N['skull'][4]) + min(N['nose'][3], N['nose'][4]))
        W[:, k] = (np.maximum(d / max(r, 0.02), 0.05)) ** -4
    top = np.argsort(-W, axis=1)[:, :3]
    groups = {bn: (ob.vertex_groups.get(bn) or ob.vertex_groups.new(name=bn)) for bn, *_ in bones}
    for row, vi in enumerate(vids):
        ks = top[row]
        w = W[row, ks]
        w = w / w.sum()
        for k, wk in zip(ks, w):
            if wk > 0.02:
                groups[bones[k][0]].add([vi], float(wk), 'REPLACE')


def rigid_weights(ob, part_group, bone):
    g = ob.vertex_groups.get(part_group)
    if not g:
        return
    gi = g.index
    vids = [v.index for v in ob.data.vertices if any(x.group == gi and x.weight > 0.5 for x in v.groups)]
    for vg in ob.vertex_groups:
        if vg.name.startswith('P_'):
            continue
        vg.remove(vids)
    tgt = ob.vertex_groups.get(bone) or ob.vertex_groups.new(name=bone)
    tgt.add(vids, 1.0, 'REPLACE')


# ---------------------------------------------------------------- tekstuuri

def texel_maps(ob, n):
    """Jokaiselle tekstuurin pikselille: 3D-paikka, normaali ja osa (0 vartalo, 1 korva, 2 sarvi)."""
    me = ob.data
    me.calc_loop_triangles()
    uvl = me.uv_layers.active.data
    P = np.array([v.co[:] for v in me.vertices], np.float32)
    Nn = np.array([v.normal[:] for v in me.vertices], np.float32)
    part = np.zeros(len(P), np.float32)
    for gname, val in (('P_ear', 1), ('P_antler', 2)):
        g = ob.vertex_groups.get(gname)
        if g:
            for v in me.vertices:
                if any(x.group == g.index for x in v.groups):
                    part[v.index] = val
    pos = np.full((n, n, 3), np.nan, np.float32)
    nor = np.zeros((n, n, 3), np.float32)
    prt = np.zeros((n, n), np.float32)
    for t in me.loop_triangles:
        uv = np.array([tuple(uvl[l].uv) for l in t.loops], np.float32) * n
        uv[:, 1] = n - uv[:, 1]
        vi = list(t.vertices)
        x0, y0 = np.floor(uv.min(0)).astype(int)
        x1, y1 = np.ceil(uv.max(0)).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, n - 1), min(y1, n - 1)
        if x1 < x0 or y1 < y0:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        (ax, ay), (bx, by), (cx, cy) = uv
        den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(den) < 1e-9:
            continue
        w0 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / den
        w1 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / den
        w2 = 1 - w0 - w1
        ins = (w0 >= -0.03) & (w1 >= -0.03) & (w2 >= -0.03)
        if not ins.any():
            continue
        W = np.stack([w0, w1, w2], -1)[..., None]
        p = (W * P[vi][None, None]).sum(2)
        q = (W * Nn[vi][None, None]).sum(2)
        sp, sn, sr = pos[y0:y1 + 1, x0:x1 + 1], nor[y0:y1 + 1, x0:x1 + 1], prt[y0:y1 + 1, x0:x1 + 1]
        sp[ins] = p[ins]
        sn[ins] = q[ins]
        sr[ins] = part[vi].max()
    l = np.linalg.norm(nor, axis=-1, keepdims=True)
    nor = nor / np.maximum(l, 1e-6)
    return pos, nor, prt


def hash3(ix, iy, iz, seed):
    h = (ix * 374761393 + iy * 668265263 + iz * 1274126177 + seed * 2654435761) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFF) / 65535.0


def vnoise(p, scale, seed):
    """Arvokohina 3D (trilineaarinen); p (..., 3), scale (3,)"""
    q = p * np.array(scale, np.float32)
    i = np.floor(q).astype(np.int64)
    f = q - i
    f = f * f * (3 - 2 * f)
    acc = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                acc = acc + w * hash3(i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz, seed)
    return acc


def hexc(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def ramp(cols, v):
    """Rajattu paletti: v (0..1) valitsee sävyn suoraan (ei liukuvärejä)."""
    C = np.stack([hexc(c) for c in cols])
    k = np.clip((v * len(cols)).astype(int), 0, len(cols) - 1)
    return C[k]


def paint(species, pos, nor, prt, N):
    n = pos.shape[0]
    ok = np.isfinite(pos[..., 0])
    p = np.nan_to_num(pos)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    ax = np.abs(x)
    nz = nor[..., 2]
    # karvan juovat: pitkänomainen kohina karvan suunnassa (alaspäin kyljissä), pieni pilkku päälle
    streak = vnoise(p, (45, 45, 9), 1) * 0.6 + vnoise(p, (90, 90, 20), 2) * 0.4
    big = vnoise(p, (5, 5, 5), 3)
    v = 0.45 + (streak - 0.5) * 0.30 + (big - 0.5) * 0.10 + nz * 0.22
    out = np.zeros((n, n, 3), np.float32)
    region = np.zeros((n, n), np.int32)
    g = lambda k: N[k][:3]
    if species == 'hirvi':
        knee_f, hock = g('fkL')[2], g('bhL')[2]
        frontleg = (ax > 0.08) & (y < -0.2) & (y > -0.75) & (z < 1.0)
        backleg = (ax > 0.08) & (y > 0.3) & (z < 1.0)
        lower = (frontleg & (z < knee_f + 0.08)) | (backleg & (z < hock + 0.10))
        hoof = z < 0.075
        head = y < g('neck2')[1] - 0.05
        muzzle = y < g('muzzle')[1] + 0.06
        nosetip = (y < g('nose')[1] + 0.05) & (z < g('nose')[2] + 0.05)
        hump = (nz > 0.55) & (y < 0.3) & (y > -1.2) & ~head
        belly = (nz < -0.35) & ~head & ~lower
        out[:] = ramp(['#2a1f17', '#352719', '#3f2e1f', '#4b3725', '#5a432d'], v)
        out[hump] = ramp(['#1c1511', '#241a13', '#2d2118', '#382a1d'], v[hump])
        out[belly] = ramp(['#221a14', '#2a2018', '#33271d'], v[belly])
        hd = head & ~muzzle
        out[hd] = ramp(['#2e2219', '#3a2b1f', '#463424', '#54402c'], v[hd])
        mz = muzzle & ~nosetip
        out[mz] = ramp(['#3d3127', '#4b3d31', '#5a4a3c', '#685748'], v[mz])
        out[nosetip] = ramp(['#1d1713', '#2a221c'], v[nosetip])
        lw = lower & ~hoof
        out[lw] = ramp(['#8a7c69', '#9c8e7a', '#ada08b', '#bdb19c', '#cbc0ab'], v[lw] + 0.1)
        # ylempi sääri: liukuma vaaleaan pikselikuviona (rajattu kahteen sävyyn)
        mid = (frontleg & (z >= knee_f + 0.08) & (z < knee_f + 0.25)) | (backleg & (z >= hock + 0.10) & (z < hock + 0.26))
        t = np.where(frontleg, (z - knee_f - 0.08) / 0.17, (z - hock - 0.10) / 0.16)
        dth = (vnoise(p, (90, 90, 90), 7) > t)
        sel = mid & dth
        out[sel] = ramp(['#8a7c69', '#9c8e7a', '#ada08b'], v[sel])
        out[hoof] = ramp(['#1b1816', '#26221f', '#302b27'], v[hoof])
        eye = (0.105, -1.30, 1.76)
        ear_c = '#3a2b1f'
    else:
        knee_f, hock = g('fkL')[2], g('bhL')[2]
        frontleg = (ax > 0.05) & (y < -0.12) & (y > -0.45) & (z < 0.62)
        backleg = (ax > 0.05) & (y > 0.25) & (z < 0.62)
        leg = (frontleg & (z < 0.6)) | (backleg & (z < 0.62))
        hoof = z < 0.05
        band = (z >= 0.05) & (z < 0.10) & (frontleg | backleg)   # valkoinen rengas sorkan yllä
        head = y < g('neck2')[1] - 0.03
        muzzle = y < g('muzzle')[1] + 0.05
        mane = (y < -0.40) & (y > -0.80) & (z < 1.02) & ~head & (nz < 0.4) & (ax < 0.12)
        neck_light = (y < -0.42) & ~head & (z > 0.9)
        belly = (nz < -0.45) & ~head & ~leg
        rump = (y > 0.72) & (nz < 0.3) & (ax < 0.08) & (z < 0.95)
        flank = (nz > -0.2) & (nz < 0.3) & (y > -0.25) & (y < 0.55) & (z < 0.82) & (z > 0.66) & ~leg   # vaalea kylkijuova
        out[:] = ramp(['#3c342c', '#4a4036', '#584d41', '#665a4c'], v)
        out[neck_light] = ramp(['#a29988', '#b6ad9b', '#c7bfae'], v[neck_light] * 0.5 + 0.3)
        out[flank] = ramp(['#5d5345', '#6b6050', '#786c5b'], v[flank])
        out[belly] = ramp(['#b9b2a4', '#cbc5b8', '#dad5ca'], v[belly])
        out[mane] = ramp(['#c9c2b3', '#d9d3c6', '#e6e2d8', '#f0ede6'], v[mane])
        out[rump] = ramp(['#cfc9bc', '#ded9ce', '#ebe8df'], v[rump])
        out[leg] = ramp(['#2d2722', '#38302a', '#433a32'], v[leg])
        out[band] = ramp(['#cfc9bc', '#e3dfd6'], v[band])
        out[hoof] = ramp(['#1b1816', '#2a2521'], v[hoof])
        hd = head & ~muzzle
        out[hd] = ramp(['#3b332b', '#483f35', '#564b40'], v[hd])
        mz = muzzle
        out[mz] = ramp(['#75695b', '#8a7e6e', '#9c917f'], v[mz])
        nose = (y < g('nose')[1] + 0.03)
        out[nose] = ramp(['#2a2420', '#3a332d'], v[nose])
        eye = (0.074, -0.915, 1.21)
        ear_c = '#4a4036'
    # silmät: tumma pilkku ja pieni kiilto
    for sx in (1, -1):
        e = np.array([sx * eye[0], eye[1], eye[2]], np.float32)
        d = np.linalg.norm(p - e, axis=-1)
        out[(d < (0.032 if species == 'hirvi' else 0.024)) & (prt == 0)] = hexc('#0d0a08')
        hl = np.linalg.norm(p - (e + np.array([0, -0.012, 0.012])), axis=-1) < 0.009
        out[hl & (prt == 0)] = hexc('#8a8278')
    # korvat ja sarvet
    earm = prt == 1
    out[earm] = ramp([ear_c, ear_c, '#2a211a'], 1 - np.clip((z[earm] - z[earm].min()) / max(1e-3, np.ptp(z[earm])), 0, 1) * 0.4 + (streak[earm] - 0.5) * 0.3)
    inner = earm & (nor[..., 1] < -0.3)
    out[inner] = ramp(['#6b5d4f', '#7d6e5e'], v[inner])
    ant = prt == 2
    if species == 'hirvi':
        av = (vnoise(p, (40, 40, 40), 11) - 0.5) * 0.35 + 0.5 + nz * 0.12 + np.clip(ax - 0.3, 0, 0.5) * 0.4
        out[ant] = ramp(['#7a684f', '#8f7b5f', '#a48f71', '#b8a585', '#cbba99'], av[ant])
    else:
        av = (vnoise(p, (50, 50, 50), 12) - 0.5) * 0.5 + 0.4 + (z - 1.2) * 0.4
        out[ant] = ramp(['#4e4236', '#655748', '#7d6d5a', '#97866f'], av[ant])
    out[~ok] = 0
    # reunojen täyttö (nearest-suodatus ja mipmap eivät tuo mustaa saumaa)
    filled = ok.copy()
    for _ in range(6):
        sh = [np.roll(np.roll(out, dy, 0), dx, 1) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        fm = [np.roll(np.roll(filled, dy, 0), dx, 1) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        for s, f in zip(sh, fm):
            m = ~filled & f
            out[m] = s[m]
            filled = filled | m
    return out


def make_image(name, rgb):
    n = rgb.shape[0]
    img = bpy.data.images.new(name, n, n, alpha=False)
    px = np.ones((n, n, 4), np.float32)
    px[..., :3] = rgb[::-1] / 255.0   # Blenderin kuvat alhaalta ylös
    img.pixels.foreach_set(px.ravel())
    img.pack()
    return img


def material(name, img):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    tex.interpolation = 'Closest'
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 1.0
    return m


# ---------------------------------------------------------------- kokoonpano

def build(species):
    reset()
    if species == 'hirvi':
        N, E = moose_nodes()
        earsd = {'L': ((0.09, -1.05, 1.86), (0.29, -0.97, 1.97)), 'R': ((-0.09, -1.05, 1.86), (-0.29, -0.97, 1.97))}
        ear_w, ear_flat = 0.075, 0.35
        antlers = moose_antlers
    else:
        N, E = deer_nodes()
        earsd = {'L': ((0.06, -0.78, 1.30), (0.17, -0.72, 1.36)), 'R': ((-0.06, -0.78, 1.30), (-0.17, -0.72, 1.36))}
        ear_w, ear_flat = 0.04, 0.4
        antlers = deer_antlers
    body = skin_body('body', N, E, 'hip')
    dc = body.modifiers.new('dec', 'DECIMATE')
    dc.ratio = 0.45
    apply_mods(body)
    tag(body, 'P_body')
    parts = [body]
    for sd, (b, t) in earsd.items():
        e = ear('ear' + sd, b, t, ear_w, ear_flat)
        sb = e.modifiers.new('sub', 'SUBSURF')
        sb.levels = 1
        apply_mods(e)
        tag(e, 'P_ear')
        tag(e, 'P_ear' + sd)
        parts.append(e)
    an = antlers(N)
    tag(an, 'P_antler')
    parts.append(an)
    ob = join(parts)
    ob.name = species
    activate(ob)
    bpy.ops.object.shade_smooth()
    # UV
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.03)
    bpy.ops.object.mode_set(mode='OBJECT')
    # tekstuuri 3D-paikan mukaan
    pos, nor, prt = texel_maps(ob, TEX)
    rgb = paint(species, pos, nor, prt, N)
    img = make_image(species + '_tex', rgb)
    ob.data.materials.append(material(species, img))
    # luuranko ja painot
    arm = make_armature(species + '_rig', N, earsd)
    activate(ob)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_NAME')
    distance_weights(ob, N)
    rigid_weights(ob, 'P_antler', 'head')
    rigid_weights(ob, 'P_earL', 'ear.L')
    rigid_weights(ob, 'P_earR', 'ear.R')
    # sarvet omaksi verkokseen (piilotettavissa pelissä)
    activate(ob)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='DESELECT')
    bpy.ops.object.mode_set(mode='OBJECT')
    gi = ob.vertex_groups['P_antler'].index
    for v in ob.data.vertices:
        v.select = any(x.group == gi for x in v.groups)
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
    from PIL import Image
    Image.fromarray(rgb.astype(np.uint8)).resize((TEX * 4, TEX * 4), Image.NEAREST).save(os.path.join('/tmp', species + '_tex.png'))


if __name__ == '__main__':
    for sp in ('hirvi', 'peura'):
        build(sp)
