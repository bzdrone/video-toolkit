"""Builds Command Seat 3D's models in Blender and exports them as glTF binaries.

Run headless (build.ts does this):
  blender -b --factory-startup --python build_assets.py -- <scene.json> <out dir>

Every model is built on its own in an empty scene and saved twice: as
<name>.glb for Godot and <name>.blend to open in Blender. Godot assembles them
(the base from its parts, units on the terrain). No external meshes, textures
or add-ons.

Materials are named after the 2D video's poster palette ("pal_teal",
"glow_amber"); Godot replaces each with its toon shader in that colour.

Coordinates: vehicles are modelled in the 2D art's units, facing +X, with the
2D art's y (to the vehicle's right) as Blender -Y, and z up. Their root is
scaled by UNIT_SCALE * S, as in the 2D video. The base, pad, beacon and
markers are scaled by S only. Blender (X, Y, Z) becomes Godot (X, Z, -Y), so a
world point (x, y, h) is Blender (x, -y, h) * S.
"""

import json
import math
import os
import random
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1 :]
SCENE_PATH, OUT_DIR = argv[0], argv[1]
with open(SCENE_PATH, encoding="utf-8") as f:
    SCENE = json.load(f)
S = SCENE["S"]
UNIT_SCALE = SCENE["unitScale"]
PAL = SCENE["palette"]
os.makedirs(OUT_DIR, exist_ok=True)


# ------------------------------------------------------------------ Materials

def hex_lin(h):
    h = h.lstrip("#")
    srgb = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]


def mat(key, glow=False):
    """A material named after a palette colour; Godot shades it from the name."""
    name = ("glow_" if glow else "pal_") + key
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    rgb = hex_lin(PAL[key])
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Roughness"].default_value = 0.8
    if glow:
        p.inputs["Emission"].default_value = (*rgb, 1)
        p.inputs["Emission Strength"].default_value = 1.0
    return m


# ----------------------------------------------------------- Mesh building

def A(x, y):
    """2D art point (x forward, y to the right) to Blender (x, -y)."""
    return (x, -y)


def ccw(poly):
    area = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    return poly if area > 0 else list(reversed(poly))


def rounded_rect(x0, y0, x1, y1, r, seg=5):
    """Counter-clockwise rounded rectangle in Blender XY, the same vertex count for any size."""
    r = max(0.01, min(r, (x1 - x0) / 2 - 0.01, (y1 - y0) / 2 - 0.01))
    pts = []
    for (cx, cy, a0) in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def inset(poly, d):
    """Moves each vertex of a convex counter-clockwise polygon inwards by about d."""
    n = len(poly)
    cx = sum(p[0] for p in poly) / n
    cy = sum(p[1] for p in poly) / n
    out = []
    for i in range(n):
        (ax, ay), (bx, by), (px, py) = poly[i - 1], poly[(i + 1) % n], poly[i]
        # Average of the two edge normals.
        n1 = (py - ay, -(px - ax))
        n2 = (by - py, -(bx - px))
        l1 = math.hypot(*n1) or 1
        l2 = math.hypot(*n2) or 1
        nx = n1[0] / l1 + n2[0] / l2
        ny = n1[1] / l1 + n2[1] / l2
        ln = math.hypot(nx, ny) or 1
        nx, ny = nx / ln, ny / ln
        # Normals point outwards for a CCW polygon; step inwards.
        q = (px - nx * d, py - ny * d)
        # Don't cross the centre on thin shapes.
        if math.hypot(q[0] - cx, q[1] - cy) > math.hypot(px - cx, py - cy):
            q = (px + nx * d, py + ny * d)
        out.append(q)
    return out


class Builder:
    """Collects faces into one bmesh with a material slot per material."""

    def __init__(self):
        self.bm = bmesh.new()
        self.mats = []

    def _slot(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def face(self, pts, m, smooth=False):
        verts = [self.bm.verts.new(p) for p in pts]
        f = self.bm.faces.new(verts)
        f.material_index = self._slot(m)
        f.smooth = smooth
        return f

    def loft(self, a, za, b, zb, m, smooth=False):
        """Side faces between two polygons with the same vertex count."""
        n = len(a)
        for i in range(n):
            j = (i + 1) % n
            self.face([(*a[i], za), (*a[j], za), (*b[j], zb), (*b[i], zb)], m, smooth)

    def prism(self, poly, z0, z1, m, top=None, bevel=0.0, bottom=False):
        """A vertical prism over a CCW polygon, its top edge chamfered by `bevel`."""
        poly = ccw(poly)
        zt = z1 - bevel
        self.loft(poly, z0, poly, zt, m)
        cap = poly
        if bevel > 0:
            cap = inset(poly, bevel)
            self.loft(poly, zt, cap, z1, m)
        self.face([(x, y, z1) for x, y in cap], top or m)
        if bottom:
            self.face([(x, y, z0) for x, y in reversed(poly)], m)

    def rbox(self, x0, y0, x1, y1, r, z0, z1, m, top=None, bevel=0.0):
        """Rounded box in 2D art coordinates (y to the right)."""
        bx0, by1 = A(x0, y0)
        bx1, by0 = A(x1, y1)
        self.prism(rounded_rect(bx0, by0, bx1, by1, r), z0, z1, m, top, bevel)

    def poly(self, art_pts, z0, z1, m, top=None, bevel=0.0):
        """Prism over a polygon in 2D art coordinates."""
        self.prism([A(x, y) for x, y in art_pts], z0, z1, m, top, bevel)

    def cylinder(self, x, y, r, z0, z1, m, seg=20, top=None, bevel=0.0):
        bx, by = A(x, y)
        pts = [(bx + r * math.cos(2 * math.pi * k / seg), by + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        self.prism(pts, z0, z1, m, top, bevel)

    def dome(self, x, y, z, rx, ry, h, m, seg=24, rings=6, smooth=True):
        """Half ellipsoid standing on z."""
        bx, by = A(x, y)
        prev = None
        for k in range(rings + 1):
            phi = (math.pi / 2) * k / rings
            c, s = math.cos(phi), math.sin(phi)
            if k == rings:
                ring = None
            else:
                ring = [(bx + rx * c * math.cos(2 * math.pi * i / seg), by + ry * c * math.sin(2 * math.pi * i / seg)) for i in range(seg)]
            zz = z + h * s
            if prev is not None:
                pring, pz = prev
                if ring is None:
                    for i in range(seg):
                        j = (i + 1) % seg
                        self.face([(*pring[i], pz), (*pring[j], pz), (bx, by, zz)], m, smooth)
                else:
                    self.loft(pring, pz, ring, zz, m, smooth)
            prev = (ring, zz)

    def cylinder_x(self, x0, x1, y, z, r, m, seg=14):
        """A cylinder lying along X (barrels)."""
        _, cy = A(0, y)
        ring = [(cy + r * math.cos(2 * math.pi * k / seg), z + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        for i in range(seg):
            (ay, az), (by_, bz) = ring[i], ring[(i + 1) % seg]
            self.face([(x0, ay, az), (x0, by_, bz), (x1, by_, bz), (x1, ay, az)], m)
        self.face([(x1, yy, zz) for yy, zz in ring], m)
        self.face([(x0, yy, zz) for yy, zz in reversed(ring)], m)

    def cylinder_y(self, x, y0, y1, z, r, m, seg=16):
        """A cylinder lying across the vehicle (wheels), from art y0 to y1."""
        _, b0 = A(0, y0)
        _, b1 = A(0, y1)
        lo, hi = min(b0, b1), max(b0, b1)
        ring = [(x + r * math.cos(2 * math.pi * k / seg), z + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        for i in range(seg):
            (ax, az), (bx, bz) = ring[i], ring[(i + 1) % seg]
            self.face([(ax, lo, az), (bx, lo, bz), (bx, hi, bz), (ax, hi, az)][::-1], m)
        self.face([(xx, hi, zz) for xx, zz in reversed(ring)], m)
        self.face([(xx, lo, zz) for xx, zz in ring], m)

    def profile_y(self, profile, y0, y1, m):
        """Extrudes a side profile (x, z points, counter-clockwise seen from the vehicle's left) across art y0..y1."""
        _, b0 = A(0, y0)
        _, b1 = A(0, y1)
        lo, hi = min(b0, b1), max(b0, b1)
        n = len(profile)
        for i in range(n):
            (ax, az), (bx, bz) = profile[i], profile[(i + 1) % n]
            self.face([(ax, lo, az), (bx, lo, bz), (bx, hi, bz), (ax, hi, az)][::-1], m)
        self.face([(x, lo, z) for x, z in profile], m)
        self.face([(x, hi, z) for x, z in reversed(profile)], m)

    def blob(self, cx, cy, cz, r, m, squash=1.0, subdiv=1, jitter=0.0, rnd=None, smooth=False):
        tmp = bmesh.new()
        bmesh.ops.create_icosphere(tmp, subdivisions=subdiv, radius=r)
        for v in tmp.verts:
            if jitter and rnd:
                k = 1 + (rnd.random() - 0.5) * 2 * jitter
                v.co *= k
            v.co.z *= squash
        slot = self._slot(m)
        lookup = {v: self.bm.verts.new((v.co.x + cx, v.co.y + cy, v.co.z + cz)) for v in tmp.verts}
        for f in tmp.faces:
            nf = self.bm.faces.new([lookup[v] for v in f.verts])
            nf.material_index = slot
            nf.smooth = smooth
        tmp.free()

    def object(self, name, parent=None, location=(0, 0, 0)):
        me = bpy.data.meshes.new(name)
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-4)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob.location = location
        if parent:
            ob.parent = parent
        return ob


def empty(name, parent=None, location=(0, 0, 0)):
    ob = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = location
    if parent:
        ob.parent = parent
    return ob


def clear_scene():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for me in list(bpy.data.meshes):
        bpy.data.meshes.remove(me)


def save(name):
    """Exports the scene (one model) as <name>.glb and saves it as <name>.blend."""
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT_DIR, name + ".glb"),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_colors=True,
    )
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT_DIR, name + ".blend"), compress=True)
    print(f"saved {name}")


MODELS = []


def model(fn):
    """Registers a model builder; each runs in an empty scene and saves one model."""
    MODELS.append(fn)
    return fn


def vehicle(name):
    root = empty(name)
    root.scale = (UNIT_SCALE * S,) * 3
    return root


def treads(b, x0, x1, y_in, y_out, h, odo_marks=True):
    """A pair of tracks: rounded side profiles with road wheels on the outside."""
    r = h * 0.45
    # Stadium profile: rounded ends.
    seg = 6
    pts = []
    for k in range(seg + 1):
        a = math.radians(-90 + 180 * k / seg)
        pts.append((x1 - r + r * math.cos(a), r + r * math.sin(a)))
    for k in range(seg + 1):
        a = math.radians(90 + 180 * k / seg)
        pts.append((x0 + r + r * math.cos(a), r + r * math.sin(a)))
    # Flatten the top a little higher than the radius for a chunky track.
    pts = [(x, z * (h / (2 * r))) for x, z in pts]
    for side in (-1, 1):
        b.profile_y(pts, side * y_in, side * y_out, mat("ink"))
        n = 5
        for k in range(n):
            x = x0 + r + (x1 - x0 - 2 * r) * k / (n - 1)
            yo = side * y_out
            b.cylinder_y(x, yo, yo + side * 1.5, h * 0.5, h * 0.3, mat("navyLight"), seg=12)


# ---------------------------------------------------------------- Vehicles

@model
def player():
    root = vehicle("Player")
    h = Builder()
    treads(h, -70, 70, 26, 52, 30)
    h.rbox(-62, -40, 62, 40, 26, 16, 46, mat("teal"), bevel=6)
    h.rbox(14, -34, 28, 34, 3, 46, 47.5, mat("cream"))
    # The player's marker: an amber chevron on the rear deck.
    h.poly([(-52, -18), (-34, 0), (-52, 18), (-44, 18), (-26, 0), (-44, -18)][::-1], 46, 48, mat("amber"))
    for y in (-24, 24):
        h.cylinder(54, y, 6, 40, 49, mat("amberLight", glow=True), seg=10)
    hull = h.object("Hull", parent=root)
    t = Builder()
    t.cylinder(0, 0, 30, 0, 6, mat("cream"), seg=28)
    t.dome(0, 0, 6, 30, 30, 20, mat("cream"), seg=28)
    t.cylinder(-8, -6, 10, 14, 25, mat("navy"), seg=14, bevel=2)
    t.cylinder(-10, -8, 3.5, 25, 26.5, mat("tealLight", glow=True), seg=8)
    turret = t.object("Turret", parent=hull, location=(0, 0, 46))
    b = Builder()
    b.cylinder_x(10, 76, 0, 0, 7, mat("navy"))
    b.rbox(72, -11, 88, 11, 3, -9, 9, mat("navy"), bevel=2)
    b.object("Barrel", parent=turret, location=(0, 0, 12))
    save("player")


@model
def scout():
    root = vehicle("Scout")
    h = Builder()
    for x in (-28, 28):
        for y in (-1, 1):
            h.cylinder_y(x, y * 28, y * 44, 13, 13, mat("ink"), seg=14)
            h.cylinder_y(x, y * 44, y * 45.5, 13, 6, mat("navyLight"), seg=10)
    # The body: SCOUT_BODY from the 2D art, sampled.
    body = []
    for k in range(7):  # nose curve, from (18,-28) via (52,-22),(52,0) .. (18,28)
        u = k / 6
        if u <= 0.5:
            s = u * 2
            p0, p1, p2 = (18, -28), (52, -22), (52, 0)
        else:
            s = (u - 0.5) * 2
            p0, p1, p2 = (52, 0), (52, 22), (18, 28)
        body.append(((1 - s) ** 2 * p0[0] + 2 * (1 - s) * s * p1[0] + s * s * p2[0], (1 - s) ** 2 * p0[1] + 2 * (1 - s) * s * p1[1] + s * s * p2[1]))
    body += [(-42, 26), (-50, 13), (-52, 0), (-50, -13), (-42, -26)]
    h.poly(body, 12, 34, mat("teal"), bevel=5)
    h.dome(26, 0, 34, 15, 17, 13, mat("amberLight"), seg=18, rings=4)
    hull = h.object("Hull", parent=root)
    d = Builder()
    d.cylinder(0, 0, 3, 0, 16, mat("ink"), seg=8)
    d.cylinder(0, 0, 15, 16, 19, mat("cream"), seg=18)
    d.rbox(-2, -15, 2, 15, 1, 19, 21, mat("ink"))
    d.cylinder(0, 0, 4, 19, 22, mat("red"), seg=8)
    d.object("Dish", parent=hull, location=(-22, 0, 34))
    t = Builder()
    t.cylinder(0, 0, 9, 0, 6, mat("navy"), seg=12)
    turret = t.object("Turret", parent=hull, location=(4, 0, 34))
    b = Builder()
    b.cylinder_x(8, 64, 0, 0, 4, mat("navy"), seg=10)
    b.object("Barrel", parent=turret, location=(0, 0, 4))
    save("scout")


@model
def tank():
    root = vehicle("Tank")
    h = Builder()
    treads(h, -78, 78, 30, 58, 32)
    h.rbox(-70, -42, 70, 42, 18, 16, 42, mat("tealDark"), bevel=5)
    h.rbox(-60, -32, 60, 32, 12, 42, 45, mat("teal"))
    hull = h.object("Hull", parent=root)
    t = Builder()
    t.rbox(-32, -30, 32, 30, 18, 0, 22, mat("tealLight"), bevel=6)
    t.rbox(-24, -20, -6, 20, 6, 22, 24, mat("cream"))
    turret = t.object("Turret", parent=hull, location=(0, 0, 45))
    b = Builder()
    b.cylinder_x(14, 94, 0, 0, 9, mat("navy"))
    b.rbox(90, -12, 106, 12, 3, -11, 11, mat("navy"), bevel=2)
    b.object("Barrel", parent=turret, location=(0, 0, 11))
    save("tank")


@model
def harvester():
    root = vehicle("Harvester")
    h = Builder()
    for x in (-52, -8, 36):
        for y in (-1, 1):
            h.cylinder_y(x, y * 42, y * 56, 15, 15, mat("ink"), seg=16)
            h.cylinder_y(x, y * 56, y * 57.5, 15, 7, mat("navyLight"), seg=10)
    h.rbox(-74, -44, 58, 44, 16, 14, 44, mat("cream"), bevel=4)
    for (y0, y1) in ((-45, -43), (43, 45)):
        h.rbox(-70, y0, 54, y1, 0.5, 22, 32, mat("teal"))
    # The hopper: an open tray.
    for (x0, y0, x1, y1) in ((-64, -28, 14, -24), (-64, 24, 14, 28), (-64, -28, -60, 28), (10, -28, 14, 28)):
        h.rbox(x0, y0, x1, y1, 0.5, 44, 60, mat("navy"))
    h.rbox(-60, -24, 10, 24, 0.5, 44, 46, mat("navyDeep"))
    # The cab.
    h.rbox(34, -36, 80, 36, 14, 14, 66, mat("teal"), bevel=5)
    h.rbox(79, -24, 81.5, 24, 1, 44, 58, mat("amberLight", glow=True))
    hull = h.object("Hull", parent=root)
    o = Builder()
    o.rbox(-59, -23, 9, 23, 6, 0, 12, mat("amber"), bevel=4)
    o.object("Ore", parent=hull, location=(0, 0, 46))
    sc = Builder()
    sc.rbox(0, -42, 18, 42, 5, 4, 30, mat("amber"), bevel=3)
    for y in (-30, -15, 0, 15, 30):
        sc.poly([(18, y - 5), (28, y), (18, y + 5)], 4, 12, mat("cream"))
    sc.object("Scoop", parent=hull, location=(82, 0, 0))
    save("harvester")


ENEMY_HULL = [(-66, -40), (38, -40), (68, -14), (68, 14), (38, 40), (-66, 40)]


@model
def enemy():
    root = vehicle("Enemy")
    h = Builder()
    treads(h, -72, 64, 28, 54, 30)
    h.poly(ENEMY_HULL, 16, 42, mat("red"), bevel=5)
    h.poly([(44, -22), (60, -8), (60, 8), (44, 22)], 37, 44, mat("redDark"))
    hull = h.object("Hull", parent=root)
    t = Builder()
    t.poly([(-30, -18), (-14, -32), (18, -32), (32, -14), (32, 14), (18, 32), (-14, 32), (-30, 18)], 0, 18, mat("redDark"), bevel=5)
    # The rival bloc's mark: a cream triangle.
    t.poly([(-14, -14), (14, 0), (-14, 14)], 18, 19.5, mat("cream"))
    turret = t.object("Turret", parent=hull, location=(0, 0, 42))
    b = Builder()
    for y in (-10, 10):
        b.cylinder_x(16, 94, y, 0, 5, mat("ink"), seg=10)
    b.object("Barrel", parent=turret, location=(0, 0, 9))
    save("enemy")


# ---------------------------------------------------------------- The base

def scaled(name):
    root = empty(name)
    root.scale = (S,) * 3
    return root


@model
def base_factory():
    """The factory, centred on the base; its door faces east (+x)."""
    root = scaled("Factory")
    b = Builder()
    b.rbox(-160, -120, 160, 120, 34, 0, 120, mat("navy"), bevel=10)
    b.rbox(-138, -98, 112, 98, 22, 120, 124, mat("teal"))
    for y in (-70, -10, 50):
        b.rbox(-138, y - 16, 112, y - 2, 0.5, 124, 125, mat("tealDark"))
    # The player's bloc emblem: a circle with an orbit.
    b.cylinder(-14, 0, 50, 124, 128, mat("cream"), seg=32)
    b.cylinder(-14, 0, 22, 128, 131, mat("teal"), seg=24)
    ring_o, ring_i = [], []
    for k in range(40):
        a = 2 * math.pi * k / 40
        for (rx, ry, lst) in ((46, 16, ring_o), (40, 11, ring_i)):
            x, y = rx * math.cos(a), ry * math.sin(a)
            c, s = math.cos(math.radians(-25)), math.sin(math.radians(-25))
            lst.append(A(-14 + x * c - y * s, x * s + y * c))
    for k in range(40):
        j = (k + 1) % 40
        b.face([(*ring_o[k], 131.5), (*ring_o[j], 131.5), (*ring_i[j], 131.5), (*ring_i[k], 131.5)], mat("ink"))
    b.cylinder(26, -18, 6, 128, 132, mat("amber"), seg=10)
    # The doorway on the east wall: a dark opening in an ink frame.
    b.rbox(158, -66, 166, 66, 1, 0, 104, mat("ink"))
    b.rbox(158, -58, 168, 58, 0.5, 0, 96, mat("navyDeep"))
    b.object("Body", parent=root)
    save("base_factory")


@model
def base_door():
    """One sliding door panel, 60 wide; Godot squeezes it towards its outer edge as the door opens."""
    root = scaled("Door")
    b = Builder()
    b.rbox(0, 0, 6, 58, 0.5, 0, 94, mat("amber"))
    for z in (20, 46, 72):
        b.rbox(6, 4, 7, 54, 0.3, z, z + 4, mat("ink"))
    b.object("Panel", parent=root)
    save("base_door")


@model
def base_dome():
    """The big cream dome (r 78 in the 2D art)."""
    root = scaled("Dome")
    b = Builder()
    b.cylinder(0, 0, 80, 0, 14, mat("creamDark"), seg=36)
    b.dome(0, 0, 14, 78, 78, 70, mat("cream"), seg=36, rings=9)
    b.object("Shell", parent=root)
    save("base_dome")


@model
def base_greenhouse():
    """The smaller glass dome (r 62)."""
    root = scaled("Greenhouse")
    b = Builder()
    b.cylinder(0, 0, 64, 0, 12, mat("creamDark"), seg=32)
    b.dome(0, 0, 12, 62, 62, 52, mat("tealLight"), seg=32, rings=8)
    b.object("Glass", parent=root)
    save("base_greenhouse")


@model
def base_tube():
    """A walkway tube along +x, one unit long (scaled along x by Godot), radius 18."""
    root = scaled("Tube")
    b = Builder()
    b.cylinder_x(0, 1, 0, 18, 18, mat("creamDark"), seg=16)
    b.object("Tube", parent=root)
    save("base_tube")


@model
def base_mast():
    """The radio mast, with a dish that turns."""
    root = scaled("Mast")
    b = Builder()
    b.cylinder(0, 0, 16, 0, 10, mat("navy"), seg=12)
    b.cylinder(0, 0, 9, 10, 230, mat("cream"), seg=12)
    b.object("Pole", parent=root)
    d = Builder()
    d.dome(0, 0, -6, 36, 14, 10, mat("creamLight"), seg=20, rings=3, smooth=False)
    d.cylinder(0, 0, 5, 0, 8, mat("red"), seg=8)
    d.object("Dish", parent=root, location=(0, 0, 236))
    save("base_mast")


@model
def base_lamp():
    """The beacon light on the dome: Godot blinks it red on the beat."""
    root = scaled("Lamp")
    b = Builder()
    b.cylinder(0, 0, 7, 0, 6, mat("ink"), seg=10)
    b.blob(0, 0, 12, 9, mat("red", glow=True), subdiv=2, smooth=True)
    b.object("Light", parent=root)
    save("base_lamp")


@model
def pad():
    """The landing pad the player's vehicle drops onto."""
    root = scaled("Pad")
    b = Builder()
    b.cylinder(0, 0, 130, -4, 4, mat("creamDark"), seg=48, bevel=2)
    for k in range(16):
        a0 = 2 * math.pi * k / 16
        a1 = a0 + 2 * math.pi / 16 * 0.62
        pts = []
        for i in range(5):
            a = a0 + (a1 - a0) * i / 4
            pts.append((99 * math.cos(a), 99 * math.sin(a)))
        for i in range(4, -1, -1):
            a = a0 + (a1 - a0) * i / 4
            pts.append((109 * math.cos(a), 109 * math.sin(a)))
        b.prism(pts, 4, 5, mat("amber"))
    b.object("Pad", parent=root)
    save("pad")


@model
def beacon():
    """The beacon planted on the ridge: base, mast, flag and lamp (Godot raises the mast and waves the flag)."""
    root = scaled("Beacon")
    b = Builder()
    b.cylinder(0, 0, 44, 0, 10, mat("navy"), seg=28, bevel=2)
    b.cylinder(0, 0, 30, 10, 14, mat("teal"), seg=24)
    b.object("Base", parent=root)
    m = Builder()
    m.cylinder(0, 0, 6, 0, 176, mat("cream"), seg=10)
    mast = m.object("Mast", parent=root, location=(0, 0, 14))
    f = Builder()
    f.face([(6, 0.8, 106), (120, 0.8, 112), (120, 0.8, 168), (6, 0.8, 172)][::-1], mat("teal"))
    f.face([(6, -0.8, 106), (120, -0.8, 112), (120, -0.8, 168), (6, -0.8, 172)], mat("teal"))
    for yy, flip in ((1.2, True), (-1.2, False)):
        ring = [(62 + 17 * math.cos(2 * math.pi * k / 20), yy, 140 + 17 * math.sin(2 * math.pi * k / 20)) for k in range(20)]
        f.face(ring[::-1] if flip else ring, mat("cream"))
    f.object("Flag", parent=mast)
    l = Builder()
    l.blob(0, 0, 0, 10, mat("amber", glow=True), subdiv=2, smooth=True)
    l.object("Lamp", parent=mast, location=(0, 0, 184))
    save("beacon")


@model
def marker():
    """The destination pin dropped where an order sends a unit."""
    root = scaled("Marker")
    b = Builder()
    seg = 16
    cone = [(22 * math.cos(2 * math.pi * k / seg), 22 * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
    for k in range(seg):
        j = (k + 1) % seg
        b.face([(0, 0, 0), (*cone[j], 48), (*cone[k], 48)][::-1], mat("amber"))
    b.dome(0, 0, 48, 22, 22, 22, mat("amber"), seg=seg, rings=4)
    b.blob(0, 0, 50, 9, mat("white"), subdiv=1)
    b.object("Pin", parent=root)
    save("marker")


@model
def crystal():
    """An ore crystal, one unit across; Godot scales it by the 2D crystal's size."""
    root = scaled("Crystal")
    b = Builder()
    n = 6
    ring = [(0.32 * math.cos(2 * math.pi * k / n), 0.32 * math.sin(2 * math.pi * k / n)) for k in range(n)]
    for k in range(n):
        j = (k + 1) % n
        m = mat("amberLight") if k in (0, 1) else mat("amber")
        b.face([(0, 0, 1.25), (*ring[k], 0.45), (*ring[j], 0.45)], m)
        b.face([(0, 0, -0.2), (*ring[j], 0.45), (*ring[k], 0.45)], mat("amber"))
    b.object("Crystal", parent=root)
    save("crystal")


@model
def rocks():
    """Four boulders, one unit in radius."""
    for v in range(4):
        clear_scene()
        root = scaled(f"Rock{v}")
        rnd = random.Random(91 + v)
        b = Builder()
        b.blob(0, 0, 0.15, 1.0, mat("creamDark"), squash=0.6 + 0.1 * v, subdiv=1, jitter=0.25, rnd=rnd)
        b.object("Rock", parent=root)
        save(f"rock_{v}")


# ---------------------------------------------------------------- The ground

TONE_COLOR = {0: (0, 0, 0), 1: (1, 0, 0), 2: (0, 1, 0), 3: (0, 0, 1)}


@model
def terrain():
    """The lunar plain: the height grid from the scene, with tones in the vertex colours."""
    g = SCENE["grid"]
    nx, ny, step = g["nx"], g["ny"], g["step"]
    hs, tones = g["h"], g["tone"]
    verts, cols = [], []
    edge = 10
    for j in range(ny):
        for i in range(nx):
            k = j * nx + i
            # Taper to flat at the grid's edge so it meets the outer plain.
            t = min(i, j, nx - 1 - i, ny - 1 - j) / edge
            t = max(0.0, min(1.0, t))
            h = hs[k] * (t * t * (3 - 2 * t))
            x = g["x0"] + i * step
            y = g["y0"] + j * step
            verts.append((x * S, -y * S, h * S))
            cols.append(TONE_COLOR[tones[k]])
    faces = []
    for j in range(ny - 1):
        for i in range(nx - 1):
            a = j * nx + i
            # Counter-clockwise seen from above in Blender (y flipped).
            faces.append((a, a + nx, a + nx + 1, a + 1))
    me = bpy.data.meshes.new("Terrain")
    me.from_pydata(verts, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    attr = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for k, c in enumerate(cols):
        attr.data[k].color = (*c, 1.0)
    me.materials.append(mat("cream"))
    me.validate()
    me.update()
    ob = bpy.data.objects.new("Terrain", me)
    bpy.context.scene.collection.objects.link(ob)
    # Flat plain beyond the grid, out to the mountains.
    far = 40000
    x0, y0 = g["x0"], g["y0"]
    x1, y1 = x0 + (nx - 1) * step, y0 + (ny - 1) * step
    b = Builder()
    outer = [(-far, -far), (far, -far), (far, far), (-far, far)]
    inner = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    for i in range(4):
        a, c = outer[i], outer[(i + 1) % 4]
        d, e = inner[(i + 1) % 4], inner[i]
        pts = [(a[0] * S, -a[1] * S, 0), (c[0] * S, -c[1] * S, 0), (d[0] * S, -d[1] * S, 0), (e[0] * S, -e[1] * S, 0)]
        b.face(pts, mat("cream"))
    plain = b.object("Plain")
    for p in plain.data.polygons:
        p.use_smooth = True
    # Normals up everywhere.
    for o in (ob, plain):
        bm = bmesh.new()
        bm.from_mesh(o.data)
        for f in bm.faces:
            if f.normal.z < 0:
                f.normal_flip()
        bm.to_mesh(o.data)
        bm.free()
    save("terrain")


@model
def horizon():
    """Two rings of jagged mountain ranges far out on the plain, the farther one taller."""
    root = empty("Horizon")
    rnd = random.Random(7)
    cx, cy = 1000, -800
    for (name, radius, depth, lo, hi, n, key) in (("Near", 16000, 2600, 180, 900, 220, "creamDark"), ("Far", 23000, 3000, 500, 1700, 260, "dust")):
        b = Builder()
        # A jagged crest line: random peaks, joined by straight slopes.
        crest = []
        for k in range(n):
            u = rnd.random()
            crest.append(lo + (hi - lo) * (u ** 2.2) * (0.5 + 0.5 * math.sin(k * 0.21 + rnd.random())))
        m = mat(key)
        for k in range(n):
            j = (k + 1) % n
            pts = []
            for (kk, h) in ((k, crest[k]), (j, crest[j])):
                a = 2 * math.pi * kk / n
                ca, sa = math.cos(a), math.sin(a)
                # Each crest point sits a little in front of or behind the ring, so the slopes face different ways.
                off = (rnd.random() - 0.5) * depth * 0.3
                front = (cx + ca * (radius - depth / 2), cy + sa * (radius - depth / 2))
                top = (cx + ca * (radius + off), cy + sa * (radius + off))
                back = (cx + ca * (radius + depth / 2), cy + sa * (radius + depth / 2))
                pts.append((front, top, back, h))
            (f0, t0, b0, h0), (f1, t1, b1, h1) = pts
            P = lambda p, z: (p[0] * S, -p[1] * S, z * S)
            b.face([P(f0, -20), P(f1, -20), P(t1, h1), P(t0, h0)], m)
            b.face([P(t0, h0), P(t1, h1), P(b1, -20), P(b0, -20)], m)
        o = b.object(name, parent=root)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        for f in bm.faces:
            if f.normal.z < 0:
                f.normal_flip()
        bm.to_mesh(o.data)
        bm.free()
    save("horizon")


# ---------------------------------------------------------------- Main

only = os.environ.get("ONLY_MODELS")
for build in MODELS:
    if only and build.__name__ not in only.split(","):
        continue
    clear_scene()
    build()
print("done")
