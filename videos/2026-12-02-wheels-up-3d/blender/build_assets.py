"""Builds Wheels Up's 3D models in Blender, one file per model.

Run headless (build.ts does this):
  blender -b --factory-startup --python build_assets.py -- <scene.json> <out dir>

Everything is made from code: no external meshes, textures, fonts or add-ons
(text uses Blender's built-in font). Each model is built in an empty scene and
saved twice: <name>.glb for Godot and <name>.blend to open in Blender.

Coordinates: the game's world units are scaled by S (about 0.11 m). A world
point (x, y), with y pointing south, becomes Blender (x*S, -y*S, h*S), which
the glTF exporter turns into Godot (x*S, h*S, y*S). Vehicles are modelled in
the 2D art's units, facing +X around their centre, with their left side
towards +Y, and their root is scaled by S.

Materials that Godot changes per frame are named for it: "paint" (a sedan's
colour), "brake", "bar_l" and "bar_r" (light bars), "flame", "nav_l",
"nav_r", "dome".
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
COL = SCENE["colors"]
LOOKS = SCENE["looks"]
SIZES = SCENE["sizes"]
CITY = SCENE["city"]
BASE = SCENE["base"]
COAST = SCENE["coast"]
os.makedirs(OUT_DIR, exist_ok=True)


# ------------------------------------------------------------------ Materials

_materials = {}


def hex_rgb(h):
    h = h.lstrip("#")
    srgb = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    # Blender's colour inputs are linear.
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]


def mat(color, rough=0.8, metal=0.0, emit=0.0, name=None, alpha=1.0):
    key = (color, rough, metal, emit, name, alpha)
    if key in _materials and _materials[key].name in bpy.data.materials:
        return _materials[key]
    m = bpy.data.materials.new(name or f"m_{color.lstrip('#')}_{int(rough * 10)}{int(metal * 10)}{int(emit)}")
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    rgb = hex_rgb(color)
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if emit > 0:
        p.inputs["Emission"].default_value = (*rgb, 1)
        p.inputs["Emission Strength"].default_value = emit
    if alpha < 1.0:
        p.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND"
    _materials[key] = m
    return m


def shade(color, amount):
    """Lighter (amount > 0) or darker (amount < 0) version of a hex colour."""
    h = color.lstrip("#")
    rgb = [int(h[i : i + 2], 16) for i in (0, 2, 4)]
    if amount >= 0:
        rgb = [c + (255 - c) * amount for c in rgb]
    else:
        rgb = [c * (1 + amount) for c in rgb]
    return "#" + "".join(f"{max(0, min(255, round(c))):02x}" for c in rgb)


# ----------------------------------------------------------- Mesh building


class Builder:
    """Collects faces into one bmesh with a material slot per material."""

    def __init__(self):
        self.bm = bmesh.new()
        self.mats = []

    def _slot(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def face(self, pts, m):
        verts = [self.bm.verts.new(p) for p in pts]
        f = self.bm.faces.new(verts)
        f.material_index = self._slot(m)
        return f

    def prism(self, poly, z0, z1, m, top=None, bottom=False):
        """Vertical prism over a counter-clockwise polygon of (x, y) points."""
        n = len(poly)
        for i in range(n):
            (ax, ay), (bx, by) = poly[i], poly[(i + 1) % n]
            self.face([(ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1)], m)
        self.face([(x, y, z1) for x, y in poly], top or m)
        if bottom:
            self.face([(x, y, z0) for x, y in reversed(poly)], m)

    def box(self, x0, y0, z0, x1, y1, z1, m, top=None, bottom=False):
        self.prism([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1, m, top, bottom)

    def cylinder(self, cx, cy, r, z0, z1, m, seg=16, top=None, bottom=False):
        poly = [(cx + r * math.cos(2 * math.pi * k / seg), cy + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        self.prism(poly, z0, z1, m, top, bottom)

    def cylinder_x(self, x0, x1, cy, cz, r, m, seg=12, r1=None):
        """Cylinder (or cone, with r1) lying along X."""
        r1 = r if r1 is None else r1
        ring0 = [(cy + r * math.cos(2 * math.pi * k / seg), cz + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        ring1 = [(cy + r1 * math.cos(2 * math.pi * k / seg), cz + r1 * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        for i in range(seg):
            j = (i + 1) % seg
            self.face([(x0, ring0[i][0], ring0[i][1]), (x0, ring0[j][0], ring0[j][1]), (x1, ring1[j][0], ring1[j][1]), (x1, ring1[i][0], ring1[i][1])], m)
        if r1 > 0:
            self.face([(x1, y, z) for y, z in ring1], m)
        self.face([(x0, y, z) for y, z in reversed(ring0)], m)

    def cylinder_y(self, cx, y0, y1, cz, r, m, seg=12):
        """Cylinder lying along Y (wheels)."""
        ring = [(cx + r * math.cos(2 * math.pi * k / seg), cz + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        for i in range(seg):
            (ax, az), (bx, bz) = ring[i], ring[(i + 1) % seg]
            self.face([(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)][::-1], m)
        self.face([(x, y1, z) for x, z in reversed(ring)], m)
        self.face([(x, y0, z) for x, z in ring], m)

    def profile_x(self, profile, y0, y1, m, sides=None):
        """Extrudes a side profile (x, z points, counter-clockwise seen from -Y) across Y."""
        n = len(profile)
        for i in range(n):
            (ax, az), (bx, bz) = profile[i], profile[(i + 1) % n]
            self.face([(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)][::-1], m)
        self.face([(x, y0, z) for x, z in profile], sides or m)
        self.face([(x, y1, z) for x, z in reversed(profile)], sides or m)

    def ellipsoid(self, cx, cy, cz, rx, ry, rz, m, subdiv=2, upper=False):
        """A low-poly ellipsoid (tree canopies, the canopy bubble, helmets). `upper` keeps the top half."""
        tmp = bmesh.new()
        bmesh.ops.create_icosphere(tmp, subdivisions=subdiv, radius=1.0)
        slot = self._slot(m)
        lookup = {}
        for v in tmp.verts:
            z = max(0.0, v.co.z) if upper else v.co.z
            lookup[v] = self.bm.verts.new((v.co.x * rx + cx, v.co.y * ry + cy, z * rz + cz))
        for f in tmp.faces:
            nf = self.bm.faces.new([lookup[v] for v in f.verts])
            nf.material_index = slot
        tmp.free()

    def loft_x(self, stations, m, seg=14, close_front=True, close_back=True):
        """A body of revolution-like hull along X: stations of (x, ry, rz, cz)."""
        rings = []
        for x, ry, rz, cz in stations:
            rings.append([(x, ry * math.cos(2 * math.pi * k / seg), cz + rz * math.sin(2 * math.pi * k / seg)) for k in range(seg)])
        for a, b in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                self.face([a[i], a[j], b[j], b[i]], m)
        if close_back:
            self.face(list(reversed(rings[-1])), m)
        if close_front:
            self.face(rings[0], m)

    def object(self, name, parent=None, location=(0, 0, 0)):
        me = bpy.data.meshes.new(name)
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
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


def text_object(text, size, m, name, parent=None, location=(0, 0, 0), rotation=(0, 0, 0), extrude=0.0):
    """Text in Blender's built-in font, converted to a mesh."""
    cu = bpy.data.curves.new(name, type="FONT")
    cu.body = text
    cu.size = size
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.extrude = extrude
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = location
    ob.rotation_euler = rotation
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.ops.object.convert(target="MESH")
    ob = bpy.context.view_layer.objects.active
    ob.data.materials.clear()
    ob.data.materials.append(m)
    if parent:
        ob.parent = parent
        ob.matrix_parent_inverse.identity()
    return ob


def save(name):
    """Exports the scene (one model) as <name>.glb and saves it as <name>.blend."""
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT_DIR, name + ".glb"),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
    )
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT_DIR, name + ".blend"), compress=True)
    print(f"saved {name}")


def clear_scene():
    """Removes every object, mesh, curve and material, so each model's material names stay exact."""
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.curves, bpy.data.materials):
        for item in list(coll):
            coll.remove(item)
    _materials.clear()


# ------------------------------------------------------ World helpers (metres)


def W(x, y):
    """World units to Blender metres (x east, y north)."""
    return (x * S, -y * S)


def wbox(b, x0, y0, x1, y1, h0, h1, m, top=None):
    """A box over a world rectangle, between heights h0 and h1 (world units)."""
    b.box(x0 * S, -y1 * S, h0 * S, x1 * S, -y0 * S, h1 * S, m, top)


def wquad(b, x0, y0, x1, y1, h, m):
    """A flat rectangle facing up at height h."""
    bx0, bx1 = x0 * S, x1 * S
    ya, yb = -y1 * S, -y0 * S
    b.face([(bx0, ya, h * S), (bx1, ya, h * S), (bx1, yb, h * S), (bx0, yb, h * S)], m)


def wpoly(b, pts, h, m):
    """A flat polygon of world points facing up."""
    poly = [(x * S, -y * S, h * S) for x, y in pts]
    area = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    b.face(poly if area > 0 else list(reversed(poly)), m)


def wseg(b, x0, y0, x1, y1, width, h, m):
    """A flat strip from (x0, y0) to (x1, y1), `width` wide."""
    dx, dy = x1 - x0, y1 - y0
    l = math.hypot(dx, dy) or 1
    nx, ny = -dy / l * width / 2, dx / l * width / 2
    wpoly(b, [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], h, m)


def wdashes(b, x0, y0, x1, y1, width, dash, gap, h, m):
    l = math.hypot(x1 - x0, y1 - y0)
    s = 0.0
    while s < l:
        e = min(l, s + dash)
        u0, u1 = s / l, e / l
        wseg(b, x0 + (x1 - x0) * u0, y0 + (y1 - y0) * u0, x0 + (x1 - x0) * u1, y0 + (y1 - y0) * u1, width, h, m)
        s += dash + gap


def wdisc(b, cx, cy, rx, ry, h, m, seg=16):
    wpoly(b, [(cx + rx * math.cos(2 * math.pi * k / seg), cy + ry * math.sin(2 * math.pi * k / seg)) for k in range(seg)], h, m)


# Heights, in world units. The ground sits a little below the roads.
GROUND_H = -0.6
ROAD_H = 0.0
MARK_H = 0.12
KERB_H = 1.5
LOT_H = 1.7
FLOOR = 30  # storey height, world units (3.3 m)

LEAVES = ["#3d6a2c", "#43722f", "#386428"]
LEAF_LIGHT = ["#5b9140", "#4e8238"]
WALLS = ["#e8dcc4", "#d9cbb0", "#cfd4d6", "#e2c9a8", "#c9bfae", "#f0e6d2", "#d4c4b4", "#bfc8c2"]


def tree(b, t, base, rnd, bush=False):
    """A tree (or a lower, rounder bush) from a 2D tree record."""
    x, y = W(t["x"], t["y"])
    r = t["r"] * S
    pick = random.Random(t["seed"])
    leaves = mat(LEAVES[pick.randrange(3)], 0.9)
    light = mat(LEAF_LIGHT[pick.randrange(2)], 0.9)
    z0 = base * S
    if bush:
        b.ellipsoid(x, y, z0 + r * 0.45, r * 0.95, r * 0.95, r * 0.55, leaves, subdiv=1)
        return
    b.cylinder(x, y, max(0.12, r * 0.09), z0, z0 + r * 0.9, mat("#6b4a32", 0.9), seg=6)
    b.ellipsoid(x, y, z0 + r * 1.35, r * 0.9, r * 0.9, r * 0.75, leaves, subdiv=1)
    a = pick.random() * math.tau
    b.ellipsoid(x + math.cos(a) * r * 0.35, y + math.sin(a) * r * 0.35, z0 + r * 1.75, r * 0.55, r * 0.55, r * 0.5, light, subdiv=1)


def building(b, bd, base, rnd, door_side=None):
    """A building from a 2D building record, with its 3D height `h3`, windows and roof."""
    x0, y0, w, h = bd["x"], bd["y"], bd["w"], bd["h"]
    x1, y1 = x0 + w, y0 + h
    top = bd["h3"]
    wall_c = WALLS[bd["seed"] % len(WALLS)]
    wall = mat(wall_c, 0.85)
    trim = mat(shade(wall_c, -0.25), 0.85)
    roof = mat(bd["color"], 0.75)
    roof_dark = mat(shade(bd["color"], -0.3), 0.8)
    bx0, by0 = W(x0, y1)
    bx1, by1 = W(x1, y0)
    z0, z1 = base * S, top * S
    b.box(bx0, by0, z0, bx1, by1, z1, wall, top=roof_dark)
    b.box(bx0 - 0.04, by0 - 0.04, z0, bx1 + 0.04, by1 + 0.04, z0 + 0.4, trim)
    # Windows: a row per storey on every wall.
    glass = mat("#2e3c50", 0.15, 0.3)
    lit = mat("#ffd890", 0.3, 0.0, 1.2)
    floors = max(1, int((top - base - 8) / FLOOR))
    for side in range(4):
        length = w if side in (0, 1) else h
        count = max(1, int((length - 10) / 22))
        spacing = (length - 10) / count
        for fl in range(floors):
            zc = (base + FLOOR * 0.55 + fl * FLOOR) * S
            for k in range(count):
                c = 5 + spacing * (k + 0.5)
                g = lit if rnd.random() < 0.06 else glass
                ww, wh, d = 9 * S / 2, 13 * S / 2, 0.05
                if side == 0:  # south wall
                    x = (x0 + c) * S
                    yy = by0 - d
                    b.face([(x - ww, yy, zc - wh), (x + ww, yy, zc - wh), (x + ww, yy, zc + wh), (x - ww, yy, zc + wh)], g)
                elif side == 1:  # north wall
                    x = (x0 + c) * S
                    yy = by1 + d
                    b.face([(x + ww, yy, zc - wh), (x - ww, yy, zc - wh), (x - ww, yy, zc + wh), (x + ww, yy, zc + wh)], g)
                elif side == 2:  # west wall
                    yy = -(y0 + c) * S
                    x = bx0 - d
                    b.face([(x, yy + ww, zc - wh), (x, yy - ww, zc - wh), (x, yy - ww, zc + wh), (x, yy + ww, zc + wh)], g)
                else:  # east wall
                    yy = -(y0 + c) * S
                    x = bx1 + d
                    b.face([(x, yy - ww, zc - wh), (x, yy + ww, zc - wh), (x, yy + ww, zc + wh), (x, yy - ww, zc + wh)], g)
    o = 2.0 * S
    if bd["roof"] == "flat":
        p = 1.6 * S
        for (ax0, ay0, ax1, ay1) in ((bx0, by0, bx1, by0 + p), (bx0, by1 - p, bx1, by1), (bx0, by0, bx0 + p, by1), (bx1 - p, by0, bx1, by1)):
            b.box(ax0, ay0, z1, ax1, ay1, z1 + 0.35, roof)
        for _ in range(1 + int(rnd.random() * 3)):
            ax = bx0 + (bx1 - bx0) * (0.2 + rnd.random() * 0.6)
            ay = by0 + (by1 - by0) * (0.2 + rnd.random() * 0.6)
            b.box(ax - 0.6, ay - 0.5, z1, ax + 0.6, ay + 0.5, z1 + 0.7, mat("#d6d6d2", 0.6, 0.3))
    else:
        rise = min(w, h) * 0.38 * S
        along_x = w >= h
        X0, X1, Y0, Y1 = bx0 - o, bx1 + o, by0 - o, by1 + o
        light = mat(shade(bd["color"], 0.12), 0.75)
        if along_x:
            ym = (Y0 + Y1) / 2
            inset = (Y1 - Y0) / 2 if bd["roof"] == "hip" else 0
            r0, r1 = X0 + inset, X1 - inset
            b.face([(X0, Y0, z1), (X1, Y0, z1), (r1, ym, z1 + rise), (r0, ym, z1 + rise)], roof)
            b.face([(X1, Y1, z1), (X0, Y1, z1), (r0, ym, z1 + rise), (r1, ym, z1 + rise)], light)
            if bd["roof"] == "hip":
                b.face([(X0, Y1, z1), (X0, Y0, z1), (r0, ym, z1 + rise)], light)
                b.face([(X1, Y0, z1), (X1, Y1, z1), (r1, ym, z1 + rise)], roof)
            else:
                b.face([(bx0, by1, z1), (bx0, by0, z1), (bx0, ym, z1 + rise)], wall)
                b.face([(bx1, by0, z1), (bx1, by1, z1), (bx1, ym, z1 + rise)], wall)
        else:
            xm = (X0 + X1) / 2
            inset = (X1 - X0) / 2 if bd["roof"] == "hip" else 0
            r0, r1 = Y0 + inset, Y1 - inset
            b.face([(X1, Y0, z1), (X1, Y1, z1), (xm, r1, z1 + rise), (xm, r0, z1 + rise)], roof)
            b.face([(X0, Y1, z1), (X0, Y0, z1), (xm, r0, z1 + rise), (xm, r1, z1 + rise)], light)
            if bd["roof"] == "hip":
                b.face([(X0, Y0, z1), (X1, Y0, z1), (xm, r0, z1 + rise)], roof)
                b.face([(X1, Y1, z1), (X0, Y1, z1), (xm, r1, z1 + rise)], light)
            else:
                b.face([(bx0, by0, z1), (bx1, by0, z1), (xm, by0, z1 + rise)], wall)
                b.face([(bx1, by1, z1), (bx0, by1, z1), (xm, by1, z1 + rise)], wall)
        b.face([(X0, Y1, z1), (X1, Y1, z1), (X1, Y0, z1), (X0, Y0, z1)], roof_dark)
    if door_side == "north":
        # A big hangar door facing the apron.
        d = mat("#3d4339", 0.7, 0.2)
        b.face([(bx1 - 2.2, by1 + 0.06, z0), (bx0 + 2.2, by1 + 0.06, z0), (bx0 + 2.2, by1 + 0.06, z0 + (z1 - z0) * 0.8), (bx1 - 2.2, by1 + 0.06, z0 + (z1 - z0) * 0.8)], d)


def parked_car(b, c, base):
    """A parked car, as the 2D parking lots' sedans (42 by 19)."""
    x, y = W(c["x"], c["y"])
    color = mat(c["color"], 0.35, 0.3)
    along_x = abs(math.cos(c["angle"])) > 0.5
    L, Wd = 42 * S / 2, 19 * S / 2
    hx, hy = (L, Wd) if along_x else (Wd, L)
    z = base * S
    b.box(x - hx, y - hy, z + 0.15, x + hx, y + hy, z + 0.75, color)
    cx, cy = (hx * 0.5, hy * 0.85) if along_x else (hx * 0.85, hy * 0.5)
    b.box(x - cx, y - cy, z + 0.75, x + cx, y + cy, z + 1.25, mat("#2a3542", 0.2, 0.3), top=color)


# ------------------------------------------------------------------- The city


def build_city():
    rnd = random.Random(90210)
    t = Builder()
    asphalt = mat(COL["asphalt"], 0.92)
    sidewalk = mat(COL["sidewalk"], 0.85)
    kerb = mat(COL["kerb"], 0.85)
    marking = mat(COL["marking"], 0.6)
    centre = mat(COL["centerLine"], 0.6)
    rect = CITY["rect"]
    rh = CITY["roadHalf"]
    sw = CITY["sidewalk"]
    # Asphalt under the whole city; the blocks sit on top as raised kerbs.
    wquad(t, rect["x0"], rect["y0"], rect["x1"], rect["y1"], ROAD_H, asphalt)
    for blk in CITY["blocks"]:
        x0, y0, x1, y1 = blk["x0"], blk["y0"], blk["x1"], blk["y1"]
        wbox(t, x0, y0, x1, y1, ROAD_H, KERB_H, kerb, top=sidewalk)
        lot = {"parking": mat(COL["asphaltLight"], 0.9), "park": mat(COL["lawn"], 0.95), "buildings": mat(COL["grass"], 0.95)}[blk["kind"]]
        wbox(t, x0 + sw, y0 + sw, x1 - sw, y1 - sw, KERB_H, LOT_H, kerb, top=lot)
        if blk["kind"] == "park":
            # A footpath across the park.
            path = mat("#d9cfb6", 0.85)
            lx0, ly0, lx1, ly1 = x0 + sw, y0 + sw, x1 - sw, y1 - sw
            pts = []
            for k in range(13):
                u = k / 12
                # The 2D park's curved path: a quadratic from the left to the right edge.
                px = (1 - u) ** 2 * lx0 + 2 * (1 - u) * u * (lx0 + lx1) / 2 + u * u * lx1
                py = (1 - u) ** 2 * (ly0 + (ly1 - ly0) * 0.4) + 2 * (1 - u) * u * (ly0 + (ly1 - ly0) * 0.1) + u * u * (ly0 + (ly1 - ly0) * 0.6)
                pts.append((px, py))
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                wseg(t, ax, ay, bx, by, 10, LOT_H + 0.05, path)
        if blk["kind"] == "parking":
            row = y0 + sw + 40
            while row < y1 - sw - 20:
                wdashes(t, x0 + sw + 10, row - 24, x1 - sw - 10, row - 24, 26, 2, 26, LOT_H + 0.05, marking)
                row += 80
            for c in blk["cars"]:
                parked_car(t, c, LOT_H)
        for bd in blk["buildings"]:
            building(t, bd, LOT_H, rnd)
        for tr in blk["trees"]:
            tree(t, tr, LOT_H, rnd)
    # Centre lines between junctions and zebra crossings on every approach.
    xs, ys = CITY["streetX"], CITY["streetY"]
    stops = [rect["x0"]] + xs + [rect["x1"]]
    for y in ys:
        for k in range(len(stops) - 1):
            a = stops[k] + (0 if k == 0 else rh + 26)
            bb = stops[k + 1] - (0 if k == len(stops) - 2 else rh + 26)
            if bb > a:
                wdashes(t, a, y, bb, y, 3, 22, 16, MARK_H, centre)
    ystops = [rect["y0"]] + ys + [rect["y1"]]
    for x in xs:
        for k in range(len(ystops) - 1):
            a = ystops[k] + (0 if k == 0 else rh + 26)
            bb = ystops[k + 1] - (0 if k == len(ystops) - 2 else rh + 26)
            if bb > a:
                wdashes(t, x, a, x, bb, 3, 22, 16, MARK_H, centre)
    for x in xs:
        for y in ys:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                cx, cy = x + dx * (rh + 12), y + dy * (rh + 12)
                if dx:
                    wdashes(t, cx, y - rh + 4, cx, y + rh - 4, 14, 6, 6, MARK_H, marking)
                else:
                    wdashes(t, x - rh + 4, cy, x + rh - 4, cy, 14, 6, 6, MARK_H, marking)
    t.object("City")
    save("city")


# ------------------------------------------------------------- The countryside


def build_country():
    t = Builder()
    scrub = mat(COL["scrub"], 0.95)
    sand = mat(COL["sand"], 0.9)
    sea = mat(COL["sea"], 0.25, 0.0)
    deep = mat(COL["seaDeep"], 0.25)
    rect = CITY["rect"]
    beach, sea_y = COAST["beachY"], COAST["seaY"]
    far = 70000
    # The ground to the horizon, with a hole where the city's asphalt is.
    wquad(t, -far, -far, far, rect["y0"], GROUND_H, scrub)
    wquad(t, -far, rect["y1"], far, beach, GROUND_H, scrub)
    wquad(t, -far, rect["y0"], rect["x0"], rect["y1"], GROUND_H, scrub)
    wquad(t, rect["x1"], rect["y0"], far, rect["y1"], GROUND_H, scrub)
    wquad(t, -far, beach, far, sea_y + 2, GROUND_H, sand)
    wquad(t, -far, sea_y, far, sea_y + 60, -1.2, sea)
    wquad(t, -far, sea_y + 60, far, far, -1.2, deep)
    # Surf lines.
    wdashes(t, -12000, sea_y + 4, 16000, sea_y + 4, 5, 70, 40, -1.1, mat("#eaf6ff", 0.5))
    wdashes(t, -12000, sea_y + 22, 16000, sea_y + 22, 3, 40, 90, -1.1, mat("#cfe9f7", 0.5))
    # Dry patches in the scrub, as the 2D art's.
    r = random.Random(5150)
    dark = mat(COL["scrubDark"], 0.95)
    light = mat(COL["scrubLight"], 0.95)
    for _ in range(900):
        x = -9000 + r.random() * 21000
        y = -5000 + r.random() * (beach - -5000)
        rx = 60 + r.random() * 160
        ry = rx * (0.4 + r.random() * 0.4)
        if rect["x0"] - rx < x < rect["x1"] + rx and rect["y0"] - ry < y < rect["y1"] + ry:
            continue
        wdisc(t, x, y, rx, ry, GROUND_H + 0.2, dark if r.random() < 0.5 else light)
    # Fields, with furrows.
    for fd in SCENE["fields"]:
        fill = COL["fields"][fd["tone"]]
        wquad(t, fd["x0"], fd["y0"], fd["x1"], fd["y1"], GROUND_H + 0.3, mat(fill, 0.95))
        furrow = mat(shade(fill, -0.15), 0.95)
        if fd["rows"] == "h":
            y = fd["y0"] + 12
            while y < fd["y1"]:
                wquad(t, fd["x0"], y - 2, fd["x1"], y + 2, GROUND_H + 0.4, furrow)
                y += 18
        else:
            x = fd["x0"] + 12
            while x < fd["x1"]:
                wquad(t, x - 2, fd["y0"], x + 2, fd["y1"], GROUND_H + 0.4, furrow)
                x += 18
    # Scrub bushes and lone trees: every fourth one a tree.
    for k, s in enumerate(SCENE["scrub"]):
        tree(t, s, GROUND_H, r, bush=(k % 4 != 0))
    # The harbour: piers on posts, with boats moored alongside (as the 2D art's).
    deck = mat("#8a6c4c", 0.85)
    post = mat("#5a4532", 0.9)
    hulls = ["#e8e4da", "#d24a3a", "#2f5d8a", "#f0c24a"]
    for k in range(4):
        x = -2600 + k * 260
        wbox(t, x - 12, sea_y - 10, x + 12, sea_y + 250, 3, 5, deck)
        for py in range(int(sea_y), int(sea_y + 250), 40):
            for dx in (-10, 10):
                t.cylinder(*W(x + dx, py), 0.25, -1.5 * S, 3 * S, post, seg=6)
        for s in range(3):
            by = sea_y + 60 + s * 70
            side = 1 if s % 2 == 0 else -1
            bx = x + side * 38
            pick = random.Random(k * 10 + s + 99)
            hull = mat(hulls[pick.randrange(4)], 0.5)
            # The boats point south, as in the 2D art.
            wbox(t, bx - 11, by - 34, bx + 11, by + 22, -1.2, 5, hull, top=mat("#f4f1ea", 0.7))
            wpoly(t, [(bx - 11, by + 22), (bx + 11, by + 22), (bx, by + 40)], 5, mat("#f4f1ea", 0.7))
            wbox(t, bx - 7, by - 22, bx + 7, by + 2, 5, 13, mat("#f4f1ea", 0.6), top=mat("#2c3e52", 0.3))
    t.object("Country")
    save("country")


# ------------------------------------------------------------------- The base


def build_base():
    rnd = random.Random(7)
    t = Builder()
    fence = BASE["fence"]
    gate = BASE["gate"]
    apron = BASE["apron"]
    rw = BASE["runway"]
    tw = BASE["taxiway"]
    rh = CITY["roadHalf"]
    road_y = CITY["baseRoadY"]
    asphalt = mat(COL["asphalt"], 0.92)
    concrete = mat(COL["concrete"], 0.85)
    line = mat(COL["concreteLine"], 0.85)
    marking = mat(COL["marking"], 0.6)
    taxi = mat(COL["taxiLine"], 0.6)
    grass = mat(COL["baseGrass"], 0.95)
    # Mown grass inside the fence, with stripes.
    wquad(t, fence["x0"], fence["y0"], fence["x1"], fence["y1"], GROUND_H + 0.35, grass)
    stripe = mat(shade(COL["baseGrass"], -0.05), 0.95)
    x = fence["x0"]
    while x < fence["x1"]:
        wquad(t, x, fence["y0"], x + 60, fence["y1"], GROUND_H + 0.4, stripe)
        x += 120
    # The road out of town, through the scrub to the gate, and on to the apron.
    rect = CITY["rect"]
    wquad(t, rect["x1"], road_y - rh, apron["x0"] + 10, road_y + rh, ROAD_H, asphalt)
    wdashes(t, rect["x1"] + 20, road_y, gate["x"] - 120, road_y, 3, 22, 16, MARK_H, mat(COL["centerLine"], 0.6))
    for dy in (-rh, rh):
        wseg(t, rect["x1"], road_y + dy, gate["x"] - 70, road_y + dy, 3, MARK_H, mat("#d9d3c4", 0.7))
    wquad(t, gate["x"] - 120, gate["y"] - 72, gate["x"] + 120, gate["y"] + 72, ROAD_H + 0.02, asphalt)
    wdashes(t, gate["x"] + 140, road_y, apron["x0"] - 20, road_y, 3, 22, 16, MARK_H, marking)
    # A road down to the barracks and the MP post.
    wquad(t, 2620, -560, 3560, -500, ROAD_H + 0.01, asphalt)
    # Stop line and SLOW before the gate.
    wseg(t, gate["x"] - 150, gate["y"] + 4, gate["x"] - 150, gate["y"] + rh + 18, 8, MARK_H, marking)
    text_object("SLOW", 30 * S, marking, "Slow", location=(*W(gate["x"] - 240, gate["y"] + CITY["lane"]), (MARK_H + 0.05) * S), rotation=(0, 0, -math.pi / 2))
    # The apron's concrete slabs.
    wquad(t, apron["x0"], apron["y0"], apron["x1"], apron["y1"], ROAD_H + 0.03, concrete)
    x = apron["x0"] + 70
    while x < apron["x1"]:
        wseg(t, x, apron["y0"], x, apron["y1"], 1.5, MARK_H, line)
        x += 70
    y = apron["y0"] + 70
    while y < apron["y1"]:
        wseg(t, apron["x0"], y, apron["x1"], y, 1.5, MARK_H, line)
        y += 70
    # The taxiway, its centre line and the jet's stand.
    jp = BASE["jetPark"]
    wquad(t, tw["x"] - tw["half"], rw["y"] + rw["half"] - 4, tw["x"] + tw["half"], apron["y0"] + 4, ROAD_H + 0.02, concrete)
    wseg(t, tw["x"], rw["y"] + rw["half"] - 60, tw["x"], jp["y"] + 70, 4, MARK_H + 0.02, taxi)
    wseg(t, jp["x"] - 30, jp["y"] - 70, jp["x"] + 30, jp["y"] - 70, 5, MARK_H + 0.02, taxi)
    for k in range(24):
        a0 = k / 24 * math.tau
        a1 = a0 + math.tau / 24 * 0.55
        wseg(t, jp["x"] + 90 * math.cos(a0), jp["y"] + 90 * math.sin(a0), jp["x"] + 90 * math.cos(a1), jp["y"] + 90 * math.sin(a1), 3, MARK_H + 0.02, taxi)
    # The runway: shoulders, asphalt, centre dashes, edge lines, threshold stripes and numbers.
    x0, x1 = rw["x0"], rw["x1"]
    ry0, ry1 = rw["y"] - rw["half"], rw["y"] + rw["half"]
    wquad(t, x0 - 30, ry0 - 24, x1 + 30, ry1 + 24, ROAD_H - 0.05, mat("#b0ab93", 0.9))
    wquad(t, x0, ry0, x1, ry1, ROAD_H + 0.01, mat(COL["runway"], 0.9))
    wdashes(t, x0 + 260, rw["y"], x1 - 260, rw["y"], 5, 60, 40, MARK_H, marking)
    wseg(t, x0, ry0 + 6, x1, ry0 + 6, 4, MARK_H, marking)
    wseg(t, x0, ry1 - 6, x1, ry1 - 6, 4, MARK_H, marking)
    for xe, d in ((x0, 1), (x1, -1)):
        for k in range(8):
            yy = ry0 + 16 + k * 16 + (10 if k >= 4 else 0)
            xa = xe + 20 if d > 0 else xe - 120
            wquad(t, xa, yy, xa + 100, yy + 9, MARK_H, marking)
        # Numbers read from the approach end: "09" at the west end, "27" at the east.
        text_object("09" if d > 0 else "27", 60 * S, marking, "Num09" if d > 0 else "Num27", location=(*W(xe + d * 190, rw["y"]), (MARK_H + 0.05) * S), rotation=(0, 0, -math.pi / 2 if d > 0 else math.pi / 2))
    lamp = mat("#fff1b0", 0.4, 0.0, 2.0)
    x = x0
    while x <= x1:
        for yy in (ry0 - 12, ry1 + 12):
            t.cylinder(*W(x, yy), 3.5 * S, 0, 2.5 * S, lamp, seg=6)
        x += 120
    # Buildings: hangars (doors to the apron), the MP post and barracks.
    for bd in BASE["buildings"]:
        building(t, bd, ROAD_H, rnd, door_side="north" if bd["seed"] in BASE["hangars"] else None)
    # The control tower: a shaft with a glass cab.
    tower = BASE["tower"]
    s2 = tower["size"] / 2
    th = tower["height"] * 1.4
    wbox(t, tower["x"] - s2, tower["y"] - s2, tower["x"] + s2, tower["y"] + s2, ROAD_H, th - 30, mat("#d8d4c8", 0.8))
    wbox(t, tower["x"] - s2 - 8, tower["y"] - s2 - 8, tower["x"] + s2 + 8, tower["y"] + s2 + 8, th - 30, th - 26, mat("#40566b", 0.7))
    wbox(t, tower["x"] - s2 - 4, tower["y"] - s2 - 4, tower["x"] + s2 + 4, tower["y"] + s2 + 4, th - 26, th - 6, mat("#8ab3cf", 0.1, 0.3))
    wbox(t, tower["x"] - s2 - 8, tower["y"] - s2 - 8, tower["x"] + s2 + 8, tower["y"] + s2 + 8, th - 6, th, mat("#40566b", 0.7))
    t.cylinder(*W(tower["x"], tower["y"]), 0.3, th * S, (th + 18) * S, mat("#999999", 0.5, 0.5), seg=6)
    # The fence: posts, three wires and a faint mesh, with a gap at the gate.
    post = mat("#7d7f80", 0.6, 0.4)
    wire = mat(COL["fence"], 0.5, 0.5)
    mesh = mat(COL["fence"], 0.6, 0.3, alpha=0.22, name="fence_mesh")
    gap = gate["gap"] / 2 + 20
    sides = [
        (fence["x0"], fence["y0"], fence["x1"], fence["y0"]),
        (fence["x1"], fence["y0"], fence["x1"], fence["y1"]),
        (fence["x0"], fence["y1"], fence["x1"], fence["y1"]),
        (fence["x0"], fence["y0"], fence["x0"], gate["y"] - gap),
        (fence["x0"], gate["y"] + gap, fence["x0"], fence["y1"]),
    ]
    fh = 22  # world units, about 2.4 m
    for (ax, ay, bx, by) in sides:
        l = math.hypot(bx - ax, by - ay)
        n = max(1, int(l / 60))
        for k in range(n + 1):
            px, py = ax + (bx - ax) * k / n, ay + (by - ay) * k / n
            wbox(t, px - 0.8, py - 0.8, px + 0.8, py + 0.8, GROUND_H, fh, post)
        for zh in (6, 14, fh):
            wbox(t, min(ax, bx) - 0.3, min(ay, by) - 0.3, max(ax, bx) + 0.3, max(ay, by) + 0.3, zh - 0.3, zh, wire)
        # The mesh as a vertical sheet, both sides.
        p0, p1 = W(ax, ay), W(bx, by)
        t.face([(p0[0], p0[1], 0), (p1[0], p1[1], 0), (p1[0], p1[1], fh * S), (p0[0], p0[1], fh * S)], mesh)
        t.face([(p1[0], p1[1], 0), (p0[0], p0[1], 0), (p0[0], p0[1], fh * S), (p1[0], p1[1], fh * S)], mesh)
    # The gate: the booth island between the lanes, bollards, the guard hut, and signs.
    gx, gy = gate["x"], gate["y"]
    wbox(t, gx - 46, gy - 12, gx + 46, gy + 12, ROAD_H, KERB_H, mat(COL["kerb"], 0.85), top=mat(COL["sidewalk"], 0.85))
    for dx in (-40, -28, 28, 40):
        t.cylinder(*W(gx + dx, gy), 2.6 * S, KERB_H * S, 11 * S, mat("#e8c33a", 0.5), seg=8)
    building(t, {"x": gx - 18, "y": gy - 10, "w": 26, "h": 20, "h3": 30, "roof": "flat", "color": "#c7c2b2", "seed": 81}, KERB_H, rnd)
    # The pivot posts for the two booms.
    for py in (gy - 12, gy + 12):
        t.cylinder(*W(gx + (10 if py < gy else 0), py), 3.5 * S, KERB_H * S, 12 * S, mat("#555555", 0.5, 0.4), seg=10)
    red = mat("#c8342c", 0.6)
    white = mat("#ffffff", 0.6)
    for dy in (-1, 1):
        sy = gy + dy * 110
        sx = gx - 60
        # Two posts and a board facing west, towards the road in.
        for oy in (-36, 36):
            t.cylinder(*W(sx, sy + oy), 0.12, GROUND_H * S, 30 * S, mat("#7d7f80", 0.6, 0.4), seg=6)
        wbox(t, sx - 1.5, sy - 44, sx + 1.5, sy + 44, 14, 46, red)
        text_object("RESTRICTED", 11 * S, white, f"Sign{dy}a", location=(*W(sx - 1.7, sy), 36 * S), rotation=(math.pi / 2, 0, -math.pi / 2))
        text_object("HALBERD FIELD", 8 * S, white, f"Sign{dy}b", location=(*W(sx - 1.7, sy), 23 * S), rotation=(math.pi / 2, 0, -math.pi / 2))
    # Posts for the beacons; the beacon heads are their own model.
    for bc in BASE["beacons"]:
        t.cylinder(*W(bc["x"], bc["y"]), 1.2 * S, GROUND_H * S, 30 * S, mat("#3a3a3a", 0.6, 0.3), seg=8)
    ob = t.object("Base")
    # Join the text meshes into the base so it stays one model.
    texts = [o for o in bpy.data.objects if o.name.startswith(("Slow", "Num", "Sign"))]
    bpy.ops.object.select_all(action="DESELECT")
    for o in texts:
        o.select_set(True)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.join()
    save("base")


# ---------------------------------------------------------------- Vehicles

TYRE = "#1b1c20"
GLASS = "#25384c"


def wheels(b, xs, half_w, r, width, seg=12):
    tyre = mat(TYRE, 0.95)
    hub = mat("#8d8f94", 0.4, 0.6)
    for x in xs:
        for side in (-1, 1):
            y0, y1 = side * half_w, side * (half_w - width)
            b.cylinder_y(x, min(y0, y1), max(y0, y1), r, r, tyre, seg=seg)
            yo = side * half_w
            b.cylinder_y(x, min(yo, yo + side * 0.3), max(yo, yo + side * 0.3), r, r * 0.5, hub, seg=8)


def vehicle(name):
    root = empty(name)
    root.scale = (S,) * 3
    return root


def lamps(b, len_, wid, z, brake_name="brake"):
    head = mat("#fff4c4", 0.3, 0.0, 2.0)
    tail = mat("#a3241e", 0.4, 0.0, 0.6, name=brake_name)
    for y in (-wid / 2 + 3.5, wid / 2 - 3.5):
        b.box(len_ / 2 - 0.4, y - 2, z, len_ / 2 + 0.3, y + 2, z + 2.2, head)
        b.box(-len_ / 2 - 0.3, y - 2, z, -len_ / 2 + 0.4, y + 2, z + 2, tail)


def build_muscle():
    look = LOOKS["muscle"]
    L, Wd = SIZES["muscle"]["len"], SIZES["muscle"]["wid"]
    root = vehicle("Muscle")
    b = Builder()
    body = mat(look["body"], 0.35, 0.2, name="body")
    dark = mat(look["dark"], 0.5)
    stripe = mat(look["stripe"], 0.4)
    glass = mat(GLASS, 0.1, 0.3)
    wheels(b, (-14, 14), Wd / 2, 4.6, 4.2)
    # A long bonnet and short deck: side profile extruded across the car.
    b.profile_x([(-23, 3), (23, 3), (23.5, 7.5), (22, 9.5), (6, 10.5), (-18, 10.5), (-23, 9.5)], -Wd / 2 + 0.4, Wd / 2 - 0.4, body)
    # Cabin and glass.
    b.profile_x([(-12, 10.4), (8, 10.4), (2, 15.2), (-9, 15.2), (-13, 10.4)], -Wd / 2 + 2.2, Wd / 2 - 2.2, glass, sides=glass)
    b.box(-8.6, -Wd / 2 + 2.6, 15.1, 1.6, Wd / 2 - 2.6, 15.6, body)
    # Twin racing stripes over the bonnet, roof and deck.
    for y in (-3.2, 1.2):
        b.box(-23.1, y, 10.45, 22.2, y + 2, 10.7, stripe)
        b.box(-8.6, y, 15.6, 1.6, y + 2, 15.8, stripe)
    # Bonnet scoop, bumpers, exhausts.
    b.box(10, -3, 10.5, 18, 3, 12, dark)
    b.box(23, -Wd / 2 + 1, 2.8, 24, Wd / 2 - 1, 5.5, mat("#c8ccd0", 0.3, 0.8))
    b.box(-24, -Wd / 2 + 1, 2.8, -23, Wd / 2 - 1, 5.5, mat("#c8ccd0", 0.3, 0.8))
    for y in (-6, 4):
        b.cylinder_x(-25.5, -23, y + 1, 3.5, 1.1, mat("#8d8f94", 0.4, 0.7), seg=8)
    lamps(b, L, Wd, 6.5)
    b.object("Body", parent=root)
    # The driver's door (left side, +Y), hinged at its front edge, so it can swing open.
    d = Builder()
    d.box(-14, -0.5, 3.4, 0, 0.3, 10.3, body)
    d.box(-13, -0.4, 10.3, -1, 0.2, 14.4, glass)
    d.object("Door", parent=root, location=(2 + 14, Wd / 2 - 0.2, 0))
    save("muscle")


def build_sedan():
    L, Wd = SIZES["sedan"]["len"], SIZES["sedan"]["wid"]
    root = vehicle("Sedan")
    b = Builder()
    paint = mat("#8aa0b8", 0.4, 0.2, name="paint")
    glass = mat(GLASS, 0.1, 0.3)
    wheels(b, (-13, 13), Wd / 2, 4, 3.6)
    b.profile_x([(-21, 3.5), (21, 3.5), (21.3, 8), (19, 9.5), (-19, 9.5), (-21.3, 8)], -Wd / 2 + 0.3, Wd / 2 - 0.3, paint)
    b.profile_x([(-12, 9.4), (9, 9.4), (4, 15), (-9, 15), (-13, 9.4)], -Wd / 2 + 1.8, Wd / 2 - 1.8, glass, sides=glass)
    b.box(-8.6, -Wd / 2 + 2.2, 14.9, 3.6, Wd / 2 - 2.2, 15.5, paint)
    lamps(b, L, Wd, 6)
    b.object("Body", parent=root)
    save("sedan")


def light_bar(b, x, z, wid, colors):
    """A roof light bar: dark base, two halves that Godot lights in turn."""
    half = wid / 2 - 2
    b.box(x - 2.8, -half - 0.6, z, x + 2.8, half + 0.6, z + 1, mat("#2a2c31", 0.5))
    # bar_l on the left (+Y), bar_r on the right.
    b.box(x - 2.2, 0.6, z + 1, x + 2.2, half, z + 3, mat(colors[0], 0.3, 0.0, 0.4, name="bar_l"))
    b.box(x - 2.2, -half, z + 1, x + 2.2, -0.6, z + 3, mat(colors[1], 0.3, 0.0, 0.4, name="bar_r"))


def build_police():
    L, Wd = SIZES["police"]["len"], SIZES["police"]["wid"]
    root = vehicle("Police")
    b = Builder()
    navy = mat("#22324f", 0.4, 0.2)
    white = mat("#eef0f2", 0.4, 0.1)
    glass = mat(GLASS, 0.1, 0.3)
    wheels(b, (-13.5, 13.5), Wd / 2, 4.2, 3.8)
    prof = [(-22, 3.5), (22, 3.5), (22.3, 8), (20, 9.8), (-20, 9.8), (-22.3, 8)]
    b.profile_x(prof, -Wd / 2 + 0.3, Wd / 2 - 0.3, navy)
    # White doors: a band across the middle.
    b.box(-10, -Wd / 2 + 0.1, 3.6, 8, Wd / 2 - 0.1, 9.6, white)
    b.profile_x([(-12, 9.7), (9, 9.7), (4, 15.3), (-9, 15.3), (-13, 9.7)], -Wd / 2 + 1.8, Wd / 2 - 1.8, glass, sides=glass)
    b.box(-8.6, -Wd / 2 + 2.2, 15.2, 3.6, Wd / 2 - 2.2, 15.8, white)
    b.box(22, -Wd / 2 + 3, 3.4, 23.5, Wd / 2 - 3, 7, mat("#26282c", 0.6))  # push bar
    lamps(b, L, Wd, 6.2)
    light_bar(b, -2.5, 15.8, Wd, LOOKS["policeLights"])
    b.object("Body", parent=root)
    save("police")


def build_jeep():
    L, Wd = SIZES["jeep"]["len"], SIZES["jeep"]["wid"]
    look = LOOKS["jeep"]
    root = vehicle("Jeep")
    b = Builder()
    body = mat(look["body"], 0.75)
    dark = mat(look["dark"], 0.8)
    seat = mat("#3b3226", 0.9)
    wheels(b, (-11.5, 11.5), Wd / 2 + 0.8, 4.8, 4.2)
    # An open tub with a flat bonnet.
    b.box(-19, -Wd / 2 + 0.5, 4, 19, Wd / 2 - 0.5, 8, body)
    b.box(4, -Wd / 2 + 0.5, 8, 19, Wd / 2 - 0.5, 11.5, body)
    b.box(-19, -Wd / 2 + 0.5, 8, -17.5, Wd / 2 - 0.5, 12, body)
    for y in (-Wd / 2 + 0.5, Wd / 2 - 2):
        b.box(-19, y, 8, 4, y + 1.5, 12, body)
    b.box(19, -Wd / 2 + 1.5, 4.5, 20, Wd / 2 - 1.5, 11, mat("#1e2416", 0.8))  # grille
    # Seats, a windscreen frame and a roll bar.
    for y in (-6, 2):
        b.box(-3, y, 8, 2, y + 5, 10.5, seat)
        b.box(-3, y, 10.5, -2, y + 5, 15, seat)
    b.box(-12, -6.5, 8, -6, 6.5, 10.5, seat)
    b.box(3.5, -Wd / 2 + 1, 11.5, 4.3, Wd / 2 - 1, 17, mat("#9fb4c4", 0.1, 0.2, alpha=0.5, name="jeep_glass"))
    for y in (-Wd / 2 + 1, Wd / 2 - 2):
        b.box(-9, y, 8, -8, y + 1, 20, dark)
    b.box(-9, -Wd / 2 + 1, 19, -8, Wd / 2 - 1, 20, dark)
    # Spare wheel on the back.
    b.cylinder_x(-21.5, -19, 0, 9, 4, mat(TYRE, 0.95), seg=12)
    lamps(b, L, Wd, 7)
    light_bar(b, -8.5, 20, Wd, LOOKS["mpLights"])
    b.object("Body", parent=root)
    # "MP" on the bonnet, reading from the front.
    text_object("MP", 7, mat("#f2efe2", 0.6), "Badge", parent=root, location=(12, 0, 11.55), rotation=(0, 0, math.pi / 2))
    save("jeep")


def build_fuel_truck():
    L, Wd = SIZES["fuel"]["len"], SIZES["fuel"]["wid"]
    root = vehicle("FuelTruck")
    b = Builder()
    yellow = mat("#d8b032", 0.5)
    tank = mat("#c9ccd0", 0.3, 0.7)
    glass = mat(GLASS, 0.1, 0.3)
    wheels(b, (-30, -20, 28), Wd / 2, 4.8, 5)
    b.box(-L / 2, -Wd / 2 + 1, 4, L / 2, Wd / 2 - 1, 6, mat("#2b2d30", 0.7))  # chassis
    # The cab at the front.
    b.profile_x([(L / 2 - 20, 6), (L / 2, 6), (L / 2, 14), (L / 2 - 3, 20), (L / 2 - 20, 20)], -Wd / 2, Wd / 2, yellow)
    b.box(L / 2 - 4.5, -Wd / 2 + 2.5, 14, L / 2 - 2.6, Wd / 2 - 2.5, 19, glass)
    # The tank: a cylinder with bands and a yellow stripe.
    b.cylinder_x(-L / 2, L / 2 - 22, 0, 13, Wd / 2 - 1, tank, seg=18)
    for x in (-30, -12, 6):
        b.cylinder_x(x, x + 1.2, 0, 13, Wd / 2 - 0.6, mat("#9a9ea5", 0.4, 0.6), seg=18)
    b.box(-22, -Wd / 2 + 0.2, 11.5, 0, -Wd / 2 + 0.6, 14.5, yellow)
    b.box(-22, Wd / 2 - 0.6, 11.5, 0, Wd / 2 - 0.2, 14.5, yellow)
    lamps(b, L, Wd, 7)
    b.object("Body", parent=root)
    save("fuel_truck")


def build_jet():
    look = LOOKS["jet"]
    root = vehicle("Jet")
    body = mat(look["body"], 0.45, 0.35)
    dark = mat(look["dark"], 0.5, 0.3)
    light = mat(look["light"], 0.45, 0.3)
    panel = mat(look["panel"], 0.5, 0.3)
    radome = mat(look["radome"], 0.5, 0.2)
    zc = 13  # fuselage centre height with the gear down
    b = Builder()
    # Fuselage: stations of (x, half width, half height, centre height).
    b.loft_x(
        [
            (60, 0.4, 0.4, zc + 0.5),
            (56, 2.6, 2.4, zc + 0.6),
            (48, 4.6, 4.2, zc + 0.8),
            (38, 6.0, 5.4, zc + 1.0),
            (24, 8.6, 5.8, zc + 0.8),
            (12, 10.5, 5.6, zc + 0.4),
            (-10, 10.0, 5.2, zc),
            (-36, 9.0, 5.0, zc),
            (-52, 6.6, 4.4, zc),
            (-58, 5.4, 4.0, zc),
        ],
        body,
        seg=16,
    )
    # Radome over the nose.
    b.loft_x([(60.5, 0.2, 0.2, zc + 0.5), (56, 2.8, 2.6, zc + 0.6), (52, 3.9, 3.6, zc + 0.7)], radome, seg=16, close_front=True, close_back=False)
    # Wings: the 2D planform (leading edge from the intakes out to the tips), a thin slab.
    for side in (-1, 1):
        wing = [(14, 10), (-12, 39), (-22, 39), (-16, 11)]
        poly = [(x, side * y) for x, y in wing]
        if side < 0:
            poly = poly[::-1]
        b.prism(poly, zc - 1.2, zc - 0.2, body, top=light if side > 0 else body)
        tail = [(-40, 9), (-52, 26), (-60, 26), (-56, 7)]
        poly = [(x, side * y) for x, y in tail]
        if side < 0:
            poly = poly[::-1]
        b.prism(poly, zc - 0.8, zc + 0.1, body)
        # Twin fins: a swept side profile, extruded thin.
        b.profile_x([(-34, zc + 3), (-58, zc + 3), (-58, zc + 21), (-51, zc + 23)], side * 8 - 0.5, side * 8 + 0.5, dark)
        # Intakes beside the cockpit.
        b.box(4, side * 9 - 2.5, zc - 4, 22, side * 9 + 2.5, zc + 1.5, panel)
        b.box(21.6, side * 9 - 2, zc - 3.4, 22.2, side * 9 + 2, zc + 1, mat("#1b1e22", 0.6))
        # Wing chevrons.
        b.box(-6, side * 18 - 2, zc - 0.15, -2, side * 22 + 2, zc, mat("#d6dde4", 0.5))
    # Spine and nozzle.
    b.box(-52, -3.5, zc + 4.2, 16, 3.5, zc + 5.6, panel)
    b.cylinder_x(-62, -57, 0, zc, 5, mat("#3a3d42", 0.5, 0.6), seg=16, r1=4.6)
    b.cylinder_x(-62.2, -61.8, 0, zc, 4.2, mat("#141414", 0.9), seg=16)
    # Cockpit tub.
    b.ellipsoid(30, 0, zc + 5.0, 11, 4.4, 2.4, mat("#1f2429", 0.8))
    b.object("Body", parent=root)
    # The pilot (shown once the driver is aboard) and the canopy, which slides back.
    p = Builder()
    p.ellipsoid(30, 0, zc + 8.2, 2.8, 2.8, 2.8, mat("#e6e3da", 0.4), subdiv=2)
    p.box(26.5, -2.2, zc + 7.2, 28, 2.2, zc + 9.2, mat("#30343a", 0.4))
    p.object("Pilot", parent=root)
    c = Builder()
    c.ellipsoid(30, 0, zc + 5.6, 12.5, 5.2, 5.4, mat(look["canopy"], 0.08, 0.2, alpha=0.6, name="canopy_glass"), subdiv=3, upper=True)
    c.object("Canopy", parent=root)
    # Landing gear: struts and wheels, retracted by Godot after takeoff.
    g = Builder()
    strut = mat("#9aa0a6", 0.4, 0.6)
    tyre = mat(TYRE, 0.95)
    g.box(42, -0.7, 3, 43.4, 0.7, zc - 3, strut)
    g.cylinder_y(42.7, -1.6, 1.6, 3, 3, tyre, seg=10)
    for side in (-1, 1):
        g.box(-10, side * 9 - 0.7, 3.5, -8.6, side * 9 + 0.7, zc - 3, strut)
        g.cylinder_y(-9.3, min(side * 8, side * 11), max(side * 8, side * 11), 3.5, 3.5, tyre, seg=10)
    g.object("Gear", parent=root)
    # The afterburner flame: an unshaded cone along -X, scaled by Godot.
    fl = Builder()
    fl.cylinder_x(0, -40, 0, 0, 4.2, mat("#ffb45a", 0.5, 0.0, 4.0, name="flame"), seg=14, r1=0.0)
    fl.object("Flame", parent=root, location=(-62, 0, zc))
    # Nav lights: red on the left wingtip (+Y), green on the right.
    for name, y, col in (("NavL", 39, "#ff4040"), ("NavR", -39, "#40ff70")):
        n = Builder()
        n.ellipsoid(0, 0, 0, 1.4, 1.4, 1.4, mat(col, 0.3, 0.0, 1.0, name=name.lower().replace("nav", "nav_")), subdiv=1)
        n.object(name, parent=root, location=(-17, y, zc - 0.5))
    save("jet")


def build_person():
    """The driver: a person about 1.9 m tall, in pieces that swing as they run."""
    root = vehicle("Person")
    shirt = mat("#e9e4d4", 0.8)
    jeans = mat("#34405a", 0.8)
    skin = mat("#d9a77c", 0.7)
    hair = mat("#2a1d14", 0.8)
    shoe = mat("#2a2a2e", 0.8)
    t = Builder()
    t.box(-1.6, -3.0, 9.0, 1.6, 3.0, 15.2, shirt)
    t.box(-1.5, -2.8, 8.4, 1.5, 2.8, 9.4, jeans)
    t.object("Torso", parent=root)
    h = Builder()
    h.ellipsoid(0.2, 0, 17.0, 1.7, 1.6, 1.9, skin, subdiv=2)
    h.ellipsoid(-0.3, 0, 17.6, 1.8, 1.7, 1.5, hair, subdiv=2)
    h.object("Head", parent=root)
    for name, y in (("LegL", 1.4), ("LegR", -1.4)):
        l = Builder()
        l.box(-1.0, -1.0, -8.6, 1.0, 1.0, 0, jeans)
        l.box(-1.0, -1.0, -9.2, 2.2, 1.0, -8.2, shoe)
        l.object(name, parent=root, location=(0, y, 9.2))
    for name, y in (("ArmL", 3.6), ("ArmR", -3.6)):
        a = Builder()
        a.box(-0.8, -0.8, -5.6, 0.8, 0.8, 0, shirt)
        a.box(-0.7, -0.7, -7.2, 0.7, 0.7, -5.6, skin)
        a.object(name, parent=root, location=(0, y, 14.8))
    save("person")


def build_boom():
    """The gate's barrier arm, red and white, from a pivot at the origin along +X, in two pieces that break apart."""
    root = vehicle("Boom")
    red = mat("#d23a2e", 0.5)
    white = mat("#f3f1ea", 0.5)
    for name, x0, x1 in (("Stub", 0, 20), ("Tip", 20, 56)):
        b = Builder()
        mid = (x0 + x1) / 2
        x = x0
        k = 0
        while x < x1 - 0.01:
            e = min(x1, x + 7)
            b.box(x - mid, -1.3, -1.3, e - mid, 1.3, 1.3, red if k % 2 else white)
            x = e
            k += 1
        b.object(name, parent=root, location=(mid, 0, 11))
    save("boom")


def build_beacon():
    root = vehicle("Beacon")
    b = Builder()
    b.cylinder(0, 0, 3, 0, 1.2, mat("#3a3a3a", 0.6, 0.3), seg=12)
    b.object("Base", parent=root)
    d = Builder()
    d.ellipsoid(0, 0, 1.2, 2.6, 2.6, 3.0, mat("#ff5a4a", 0.3, 0.0, 0.5, name="dome"), subdiv=2, upper=True)
    d.object("Dome", parent=root)
    save("beacon")


# ---------------------------------------------------------------- Main

MODELS = [build_city, build_country, build_base, build_muscle, build_sedan, build_police, build_jeep, build_fuel_truck, build_jet, build_person, build_boom, build_beacon]
only = argv[2].split(",") if len(argv) > 2 and argv[2] else None
for build in MODELS:
    if only and build.__name__.replace("build_", "") not in only:
        continue
    clear_scene()
    build()
print("done")
