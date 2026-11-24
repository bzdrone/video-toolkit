"""Builds Town sweep's 3D models in Blender and exports them as glTF binaries.

Run headless (build.ts does this):
  blender -b --factory-startup --python build_assets.py -- <level.json> <out dir>

Everything is made from code: no external meshes, textures or add-ons.

Coordinates: the game's world units are scaled by S (1 unit = 0.1 m). A world
point (x, y), with y pointing down the screen, becomes Blender (x*S, -y*S, z),
which the glTF exporter turns into Godot (x*S, z, y*S). Vehicles are modelled
facing +X in the 2D art's units, around their centre, then scaled by
UNIT_SCALE * S, matching the 2D video's sprites.
"""

import json
import math
import os
import random
import sys

import bmesh
import bpy

S = 0.1

argv = sys.argv[sys.argv.index("--") + 1 :]
LEVEL_PATH, OUT_DIR = argv[0], argv[1]
with open(LEVEL_PATH, encoding="utf-8") as f:
    LEVEL = json.load(f)
TOWN = LEVEL["town"]
UNIT_SCALE = LEVEL["unitScale"]
os.makedirs(OUT_DIR, exist_ok=True)


# ------------------------------------------------------------------ Materials

_materials = {}


def hex_rgb(h):
    h = h.lstrip("#")
    srgb = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    # Blender's colour inputs are linear.
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]


def mat(color, rough=0.8, metal=0.0, emit=0.0, name=None):
    key = (color, rough, metal, emit)
    if key in _materials:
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
        """Vertical prism over a counter-clockwise polygon of (x, y) points (Blender units)."""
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

    def cylinder_x(self, x0, x1, cy, cz, r, m, seg=12):
        """Cylinder lying along X (barrels, axles)."""
        ring = [(cy + r * math.cos(2 * math.pi * k / seg), cz + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
        for i in range(seg):
            (ay, az), (by, bz) = ring[i], ring[(i + 1) % seg]
            self.face([(x0, ay, az), (x0, by, bz), (x1, by, bz), (x1, ay, az)], m)
        self.face([(x1, y, z) for y, z in ring], m)
        self.face([(x0, y, z) for y, z in reversed(ring)], m)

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

    def blob(self, cx, cy, cz, r, m, squash=1.0, subdiv=2):
        """A low-poly sphere (tree canopies, effects)."""
        tmp = bmesh.new()
        bmesh.ops.create_icosphere(tmp, subdivisions=subdiv, radius=r)
        for v in tmp.verts:
            v.co.z *= squash
        slot = self._slot(m)
        lookup = {}
        for v in tmp.verts:
            lookup[v] = self.bm.verts.new((v.co.x + cx, v.co.y + cy, v.co.z + cz))
        for f in tmp.faces:
            nf = self.bm.faces.new([lookup[v] for v in f.verts])
            nf.material_index = slot
        tmp.free()

    def object(self, name, parent=None, location=(0, 0, 0)):
        me = bpy.data.meshes.new(name)
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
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


def export(root, filename):
    bpy.ops.object.select_all(action="DESELECT")
    stack = [root]
    while stack:
        ob = stack.pop()
        ob.select_set(True)
        stack.extend(ob.children)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT_DIR, filename),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
    )
    print(f"exported {filename}")


def W(x, y):
    """World units to Blender metres (x right, y away from the camera)."""
    return (x * S, -y * S)


# ---------------------------------------------------------------- Palette

ASPHALT = mat("#3a3d44", 0.92)
ASPHALT_LOT = mat("#45484f", 0.9)
SIDEWALK = mat("#b9b3a6", 0.85)
CURB = mat("#8f8a80", 0.85)
GRASS = mat("#6c9f4e", 0.95)
GRASS_FAR = mat("#5d8a45", 0.95)
LOT = mat("#a7a596", 0.9)
PAVING = mat("#ddd0b0", 0.8)
YELLOW_LINE = mat("#e7c241", 0.6)
WHITE_LINE = mat("#ecebe4", 0.6)
GLASS = mat("#2e3c50", 0.15, 0.3)
GLASS_LIT = mat("#ffd890", 0.3, 0.0, 1.5)
TRUNK = mat("#6b4a32", 0.9)
STONE = mat("#c4bcae", 0.8)
WALLS = ["#e8dcc4", "#d9cbb0", "#cfd4d6", "#e2c9a8", "#c9bfae", "#f0e6d2", "#d4c4b4", "#bfc8c2"]
LEAVES = ["#4f8f3f", "#5d9b45", "#3f7a3a", "#6aa84f", "#4a8a4a"]
ROOF_COLORS = ["#b4553f", "#c2703f", "#8a5a44", "#6f7f8f", "#5f6b5a", "#c9a76b", "#9a4a4a", "#7c8c9c", "#b88a5a"]
CAR_COLORS = ["#d8d4cc", "#2f3640", "#c43b32", "#3b6fb6", "#e0b33a", "#6c7a3c", "#a0a4aa"]

ROADS = TOWN["roads"]
RH = TOWN["roadHalf"]
SW = TOWN["sidewalk"]
CX, CY = TOWN["center"]["x"], TOWN["center"]["y"]
RING = TOWN["ring"]
WORLD = TOWN["world"]

# The road grid continues past the map so the 3D view doesn't end at its edge.
EXT_ROADS = [-700, -500, -300, -100] + ROADS + [1100, 1300, 1500, 1700]
# Half-size of the asphalt around the centre: it ends just past the outermost road.
GROUND = 500 + 700 + RH + 2

CURB_H = 1.5  # world units
LOT_H = 1.7


def building_height(b):
    """The 2D art's heights only shaded roofs; in 3D, buildings are 2.6 to 5.4 m."""
    return 26 + b["height"] * 1.0


# ---------------------------------------------------------------- The town

def build_building(t, b, rnd):
    x0, y0, w, h = b["x"], b["y"], b["w"], b["h"]
    x1, y1 = x0 + w, y0 + h
    top = building_height(b)
    wall = mat(WALLS[b["seed"] % len(WALLS)], 0.85)
    trim = mat(shade(WALLS[b["seed"] % len(WALLS)], -0.25), 0.85)
    roof = mat(b["color"], 0.75)
    roof_dark = mat(shade(b["color"], -0.3), 0.8)
    bx0, by0 = W(x0, y1)
    bx1, by1 = W(x1, y0)
    z0, z1 = LOT_H * S, top * S
    t.box(bx0, by0, z0, bx1, by1, z1, wall, top=roof_dark)
    # A darker base course.
    t.box(bx0 - 0.03, by0 - 0.03, z0, bx1 + 0.03, by1 + 0.03, z0 + 0.35, trim)

    # Windows on every wall, a row per floor.
    floors = max(1, int((top - LOT_H - 6) / 12))
    lit_chance = 0.08
    for side in range(4):
        if side in (0, 1):
            length = w
        else:
            length = h
        count = max(1, int((length - 8) / 13))
        spacing = (length - 8) / count
        for fl in range(floors):
            zc = (LOT_H + 9 + fl * 12) * S
            for k in range(count):
                c = 4 + spacing * (k + 0.5)
                g = GLASS_LIT if rnd.random() < lit_chance else GLASS
                ww, wh, d = 5.5 * S / 2, 6.5 * S / 2, 0.06
                if side == 0:  # south wall (facing the camera), y = y1
                    x = (x0 + c) * S
                    y = by0 - d
                    t.face([(x - ww, y, zc - wh), (x + ww, y, zc - wh), (x + ww, y, zc + wh), (x - ww, y, zc + wh)], g)
                elif side == 1:  # north wall
                    x = (x0 + c) * S
                    y = by1 + d
                    t.face([(x + ww, y, zc - wh), (x - ww, y, zc - wh), (x - ww, y, zc + wh), (x + ww, y, zc + wh)], g)
                elif side == 2:  # west wall
                    y = -(y0 + c) * S
                    x = bx0 - d
                    t.face([(x, y + ww, zc - wh), (x, y - ww, zc - wh), (x, y - ww, zc + wh), (x, y + ww, zc + wh)], g)
                else:  # east wall
                    y = -(y0 + c) * S
                    x = bx1 + d
                    t.face([(x, y - ww, zc - wh), (x, y + ww, zc - wh), (x, y + ww, zc + wh), (x, y - ww, zc + wh)], g)
    # A door on the south face.
    dx = (x0 + w * 0.5) * S
    t.face([(dx - 0.3, by0 - 0.05, z0), (dx + 0.3, by0 - 0.05, z0), (dx + 0.3, by0 - 0.05, z0 + 0.75), (dx - 0.3, by0 - 0.05, z0 + 0.75)], trim)

    o = 1.6 * S  # roof overhang
    if b["roof"] == "flat":
        p = 1.2 * S
        t.box(bx0, by0, z1, bx1, by0 + p, z1 + 0.25, roof)
        t.box(bx0, by1 - p, z1, bx1, by1, z1 + 0.25, roof)
        t.box(bx0, by0, z1, bx0 + p, by1, z1 + 0.25, roof)
        t.box(bx1 - p, by0, z1, bx1, by1, z1 + 0.25, roof)
        # Rooftop plant: an air-conditioning box or two.
        for _ in range(1 + int(rnd.random() * 2)):
            ax = bx0 + (bx1 - bx0) * (0.25 + rnd.random() * 0.5)
            ay = by0 + (by1 - by0) * (0.25 + rnd.random() * 0.5)
            t.box(ax - 0.35, ay - 0.3, z1, ax + 0.35, ay + 0.3, z1 + 0.4, mat("#9aa0a6", 0.6, 0.4))
    else:
        rise = min(w, h) * 0.38 * S
        along_x = w >= h
        X0, X1, Y0, Y1 = bx0 - o, bx1 + o, by0 - o, by1 + o
        if along_x:
            ym = (Y0 + Y1) / 2
            inset = (Y1 - Y0) / 2 if b["roof"] == "hip" else 0
            r0, r1 = X0 + inset, X1 - inset
            t.face([(X0, Y0, z1), (X1, Y0, z1), (r1, ym, z1 + rise), (r0, ym, z1 + rise)], roof)
            t.face([(X1, Y1, z1), (X0, Y1, z1), (r0, ym, z1 + rise), (r1, ym, z1 + rise)], roof)
            if b["roof"] == "hip":
                t.face([(X0, Y1, z1), (X0, Y0, z1), (r0, ym, z1 + rise)], roof)
                t.face([(X1, Y0, z1), (X1, Y1, z1), (r1, ym, z1 + rise)], roof)
            else:
                t.face([(bx0, by1, z1), (bx0, by0, z1), (bx0, ym, z1 + rise)], wall)
                t.face([(bx1, by0, z1), (bx1, by1, z1), (bx1, ym, z1 + rise)], wall)
        else:
            xm = (X0 + X1) / 2
            inset = (X1 - X0) / 2 if b["roof"] == "hip" else 0
            r0, r1 = Y0 + inset, Y1 - inset
            t.face([(X1, Y0, z1), (X1, Y1, z1), (xm, r1, z1 + rise), (xm, r0, z1 + rise)], roof)
            t.face([(X0, Y1, z1), (X0, Y0, z1), (xm, r0, z1 + rise), (xm, r1, z1 + rise)], roof)
            if b["roof"] == "hip":
                t.face([(X0, Y0, z1), (X1, Y0, z1), (xm, r0, z1 + rise)], roof)
                t.face([(X1, Y1, z1), (X0, Y1, z1), (xm, r1, z1 + rise)], roof)
            else:
                t.face([(bx0, by0, z1), (bx1, by0, z1), (xm, by0, z1 + rise)], wall)
                t.face([(bx1, by1, z1), (bx0, by1, z1), (xm, by1, z1 + rise)], wall)
        # Undersides of the overhang so it doesn't look paper-thin from below.
        t.face([(X0, Y1, z1), (X1, Y1, z1), (X1, Y0, z1), (X0, Y0, z1)], roof_dark)


def build_tree(t, tr, rnd):
    x, y = W(tr["x"], tr["y"])
    r = tr["r"] * S
    t.cylinder(x, y, 0.22, LOT_H * S, LOT_H * S + 0.9, TRUNK, seg=6)
    leaves = mat(LEAVES[tr["seed"] % len(LEAVES)], 0.9)
    base = LOT_H * S + 0.8 + r * 0.6
    t.blob(x, y, base, r * 0.85, leaves, squash=0.85)
    a = rnd.random() * math.tau
    t.blob(x + math.cos(a) * r * 0.45, y + math.sin(a) * r * 0.45, base + r * 0.35, r * 0.6, leaves, squash=0.9, subdiv=1)


def build_car(t, c, z):
    x, y = W(c["x"], c["y"])
    color = mat(c["color"], 0.35, 0.3)
    # 2D angle 0 = along x; pi/2 = along the screen's y.
    along_x = abs(math.cos(c["angle"])) > 0.5
    L, Wd = 1.4 / 2, 0.68 / 2
    hx, hy = (L, Wd) if along_x else (Wd, L)
    t.box(x - hx, y - hy, z + 0.12, x + hx, y + hy, z + 0.48, color)
    cx, cy = (hx * 0.55, hy * 0.85) if along_x else (hx * 0.85, hy * 0.55)
    t.box(x - cx, y - cy, z + 0.48, x + cx, y + cy, z + 0.78, GLASS, top=color)


def notched(poly_rect, r):
    """A block rectangle with the roundabout cut out of its corner nearest the centre."""
    x0, y0, x1, y1 = poly_rect
    # Corner nearest the centre and the two edges meeting there.
    cxn = x1 if abs(x1 - CX) < abs(x0 - CX) else x0
    cyn = y1 if abs(y1 - CY) < abs(y0 - CY) else y0
    if math.hypot(cxn - CX, cyn - CY) >= r:
        return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    # Walk the rectangle counter-clockwise (in world coordinates: y down), replacing the corner with an arc.
    corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    k = corners.index((cxn, cyn))
    prev, nxt = corners[k - 1], corners[(k + 1) % 4]

    def edge_hit(a, b):
        # Point on segment a-b at distance r from the centre (the one nearer b... a is outside).
        best = None
        for s in range(1, 2001):
            u = s / 2000
            px, py = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
            if math.hypot(px - CX, py - CY) < r:
                best = (px, py)
                break
        return best

    p_in = edge_hit(prev, (cxn, cyn))
    p_out = edge_hit(nxt, (cxn, cyn))
    a0 = math.atan2(p_in[1] - CY, p_in[0] - CX)
    a1 = math.atan2(p_out[1] - CY, p_out[0] - CX)
    da = (a1 - a0 + math.pi) % math.tau - math.pi
    arc = [(CX + r * math.cos(a0 + da * i / 12), CY + r * math.sin(a0 + da * i / 12)) for i in range(13)]
    out = []
    for i in range(4):
        if i == k:
            out.extend(arc)
        else:
            out.append(corners[i])
    return out


def to_blender_poly(pts):
    """World polygon -> Blender polygon, keeping it counter-clockwise (y flips)."""
    poly = [W(x, y) for x, y in pts]
    area = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    return poly if area > 0 else list(reversed(poly))


def inset_rect(x0, y0, x1, y1, d):
    return x0 + d, y0 + d, x1 - d, y1 - d


def build_block(t, b, rnd, filler=False):
    x0, y0, x1, y1 = b["x0"], b["y0"], b["x1"], b["y1"]
    # Edge blocks of the map stop 40 units past it; extend their slabs to the outer road.
    sx0 = -RH - 100 + 2 * RH if x0 == -40 else x0
    sy0 = -RH - 100 + 2 * RH if y0 == -40 else y0
    sx1 = WORLD + 100 - RH if x1 == WORLD + 40 else x1
    sy1 = WORLD + 100 - RH if y1 == WORLD + 40 else y1
    if b["kind"] == "plaza":
        r = RING["outer"] + 1
        t.prism(to_blender_poly(notched((sx0, sy0, sx1, sy1), r)), 0, CURB_H * S, CURB, top=PAVING)
        # A ring of paving stones in a slightly different shade, and trees at the far corners.
        for (tx, ty) in [(sx0 + 30, sy0 + 30), (sx1 - 30, sy0 + 30), (sx0 + 30, sy1 - 30), (sx1 - 30, sy1 - 30)]:
            if math.hypot(tx - CX, ty - CY) > RING["outer"] + 30:
                build_tree(t, {"x": tx, "y": ty, "r": 13, "seed": int(tx * 7 + ty)}, rnd)
        return
    t.prism(to_blender_poly([(sx0, sy0), (sx1, sy0), (sx1, sy1), (sx0, sy1)]), 0, CURB_H * S, CURB, top=SIDEWALK)
    lx0, ly0, lx1, ly1 = inset_rect(sx0, sy0, sx1, sy1, SW)
    top = {"buildings": LOT, "park": GRASS_FAR if filler else GRASS, "parking": ASPHALT_LOT}[b["kind"]]
    if b["kind"] == "buildings":
        # Lawn around the buildings.
        top = GRASS_FAR if filler else mat("#7ea35c", 0.95)
    t.prism(to_blender_poly([(lx0, ly0), (lx1, ly0), (lx1, ly1), (lx0, ly1)]), CURB_H * S, LOT_H * S, CURB, top=top)
    if b["kind"] == "parking":
        horizontal = (x1 - x0) > (y1 - y0)
        pad = SW + 8
        rows = [y0 + pad + 14, y1 - pad - 14] if horizontal else [x0 + pad + 14, x1 - pad - 14]
        z = LOT_H * S + 0.01
        for row in rows:
            lo = (x0 if horizontal else y0) + pad + 10 - 8.5
            hi = (x1 if horizontal else y1) - pad - 10
            s = lo
            while s < hi + 9:
                if horizontal:
                    ax, ay = W(s - 0.4, row - 11)
                    bx_, by_ = W(s + 0.4, row + 11)
                else:
                    ax, ay = W(row - 11, s - 0.4)
                    bx_, by_ = W(row + 11, s + 0.4)
                t.face([(min(ax, bx_), min(ay, by_), z), (max(ax, bx_), min(ay, by_), z), (max(ax, bx_), max(ay, by_), z), (min(ax, bx_), max(ay, by_), z)], WHITE_LINE)
                s += 17
    for bl in b["buildings"]:
        build_building(t, bl, rnd)
    for tr in b["trees"]:
        build_tree(t, tr, rnd)
    for c in b["cars"]:
        build_car(t, c, LOT_H * S)


def filler_block(x0, y0, x1, y1, rnd):
    """Scenery beyond the map: mostly buildings, some parks, made the same way as town.ts."""
    b = {"x0": x0, "y0": y0, "x1": x1, "y1": y1, "kind": "buildings", "buildings": [], "trees": [], "cars": []}
    if rnd.random() < 0.22:
        b["kind"] = "park"
        for _ in range(5 + int(rnd.random() * 5)):
            b["trees"].append({"x": x0 + 22 + rnd.random() * (x1 - x0 - 44), "y": y0 + 22 + rnd.random() * (y1 - y0 - 44), "r": 9 + rnd.random() * 9, "seed": int(rnd.random() * 1e6)})
        return b
    pad = SW + 4
    ax0, ay0, ax1, ay1 = x0 + pad, y0 + pad, x1 - pad, y1 - pad
    cx = ax0 + (ax1 - ax0) * (0.4 + rnd.random() * 0.2)
    cy = ay0 + (ay1 - ay0) * (0.4 + rnd.random() * 0.2)
    for (bx0, bx1) in [(ax0, cx - 5), (cx + 5, ax1)]:
        for (by0, by1) in [(ay0, cy - 5), (cy + 5, ay1)]:
            if rnd.random() < 0.12:
                b["trees"].append({"x": (bx0 + bx1) / 2, "y": (by0 + by1) / 2, "r": 13 + rnd.random() * 6, "seed": int(rnd.random() * 1e6)})
                continue
            inset = 2 + rnd.random() * 6
            roll = rnd.random()
            b["buildings"].append({
                "x": bx0 + inset, "y": by0 + inset, "w": bx1 - bx0 - inset * 2, "h": by1 - by0 - inset * 2,
                "height": 8 + rnd.random() * 22,
                "roof": "flat" if roll < 0.45 else "gable" if roll < 0.8 else "hip",
                "color": ROOF_COLORS[int(rnd.random() * len(ROOF_COLORS))],
                "seed": int(rnd.random() * 1e6),
            })
    return b


def road_markings(t):
    z = 0.012
    lines = EXT_ROADS
    # Centre dashes between junctions, and zebra crossings on each approach.
    for r in lines:
        for k in range(len(lines) - 1):
            a, b = lines[k] + RH + 22, lines[k + 1] - RH - 22
            for axis in (0, 1):
                # Skip the dashes that would cross the roundabout.
                s = a
                while s + 14 <= b:
                    px, py = (r, s + 7) if axis == 0 else (s + 7, r)
                    if math.hypot(px - CX, py - CY) > RING["outer"] + 4:
                        if axis == 0:
                            p0, p1 = W(r - 1.1, s + 14), W(r + 1.1, s)
                        else:
                            p0, p1 = W(s, r + 1.1), W(s + 14, r - 1.1)
                        t.face([(p0[0], p0[1], z), (p1[0], p0[1], z), (p1[0], p1[1], z), (p0[0], p1[1], z)], YELLOW_LINE)
                    s += 24
    for xr in lines:
        for yr in lines:
            if xr == CX and yr == CY:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                # Stripes run along the road, spaced across it.
                for k in range(-4, 5):
                    off = k * 5.6
                    if dx:
                        cx = xr + dx * (RH + 9)
                        p0, p1 = W(cx - 5, yr + off + 1.6), W(cx + 5, yr + off - 1.6)
                    else:
                        cy = yr + dy * (RH + 9)
                        p0, p1 = W(xr + off - 1.6, cy + 5), W(xr + off + 1.6, cy - 5)
                    if (dx and abs(dx * (RH + 9) + xr - CX) < RING["outer"] and abs(yr - CY) < 1) or (
                        dy and abs(dy * (RH + 9) + yr - CY) < RING["outer"] and abs(xr - CX) < 1
                    ):
                        continue
                    t.face([(p0[0], p0[1], z), (p1[0], p0[1], z), (p1[0], p1[1], z), (p0[0], p1[1], z)], WHITE_LINE)
    # Dashed lane line around the roundabout.
    for k in range(28):
        a0 = k / 28 * math.tau
        a1 = a0 + math.tau / 28 * 0.55
        pts = []
        for a, rr in ((a0, RING["r"] - 1.1), (a1, RING["r"] - 1.1), (a1, RING["r"] + 1.1), (a0, RING["r"] + 1.1)):
            pts.append((*W(CX + rr * math.cos(a), CY + rr * math.sin(a)), z))
        t.face(pts, WHITE_LINE)


def build_town():
    rnd = random.Random(4711)
    t = Builder()
    g = GROUND
    # Asphalt under the whole road grid, grass beyond it.
    t.face([(*W(CX - g, CY + g), 0), (*W(CX + g, CY + g), 0), (*W(CX + g, CY - g), 0), (*W(CX - g, CY - g), 0)], ASPHALT)
    far = 6000
    edge = [(-far, -far), (far, -far), (far, far), (-far, far)]
    inner = [(CX - g, CY - g), (CX + g, CY - g), (CX + g, CY + g), (CX - g, CY + g)]
    for i in range(4):
        a, b = edge[i], edge[(i + 1) % 4]
        c, d = inner[(i + 1) % 4], inner[i]
        t.face([(*W(*a), -0.01), (*W(*b), -0.01), (*W(*c), -0.01), (*W(*d), -0.01)][::-1], GRASS_FAR)

    for b in TOWN["blocks"]:
        build_block(t, b, rnd)

    # Filler blocks outside the map.
    spans = [(EXT_ROADS[k] + RH, EXT_ROADS[k + 1] - RH) for k in range(len(EXT_ROADS) - 1)]
    inner_lo, inner_hi = -100 + RH, WORLD + 100 - RH
    for (x0, x1) in spans:
        for (y0, y1) in spans:
            if x0 >= inner_lo and x1 <= inner_hi and y0 >= inner_lo and y1 <= inner_hi:
                continue
            build_block(t, filler_block(x0, y0, x1, y1, rnd), rnd, filler=True)

    # The roundabout's island (the fountain is its own model).
    cx, cy = W(CX, CY)
    t.cylinder(cx, cy, RING["island"] * S, 0, CURB_H * S, CURB, seg=40, top=SIDEWALK)
    t.cylinder(cx, cy, (RING["island"] - 4) * S, CURB_H * S, LOT_H * S, CURB, seg=40, top=GRASS)
    road_markings(t)
    return t.object("Town")


# ---------------------------------------------------------------- Vehicles

def vehicle_root(name):
    root = empty(name)
    return root


def build_player():
    body = "#3b8fe2"
    dark = "#1f4f86"
    root = vehicle_root("Player")
    h = Builder()
    tread = mat("#26282d", 0.9)
    wheel = mat("#4a4d54", 0.6, 0.5)
    for side in (-1, 1):
        y0, y1 = side * 13 - 4.5, side * 13 + 4.5
        h.profile_x([(-23, 1.5), (-20, 0), (20, 0), (23, 1.5), (23, 6), (21, 7.5), (-21, 7.5), (-23, 6)], min(y0, y1), max(y0, y1), tread)
        for x in (-15, -7.5, 0, 7.5, 15):
            yo = side * 13 + side * 4.6
            h.cylinder_y(x, min(yo, yo + side * 0.4), max(yo, yo + side * 0.4), 3.6, 2.8, wheel, seg=10)
        h.box(-22, min(y0, y1) - 0.5, 7.5, 22, max(y0, y1) + 0.5, 8.3, mat(dark, 0.6))
    h.profile_x([(-21, 3), (19, 3), (24, 6.5), (20, 10.5), (-18, 10.5), (-21, 8.5)], -10.5, 10.5, mat(body, 0.45, 0.2))
    h.box(-19, -7, 10.5, -11, 7, 11, mat(dark, 0.7))  # engine deck
    for y in (-8, 8):
        h.box(20.5, y - 1.6, 7, 22.5, y + 1.6, 8.6, mat("#fff6c8", 0.3, 0, 3.0))  # headlights
    hull = h.object("Hull", parent=root)

    tr = Builder()
    tbody = mat(shade(body, 0.04), 0.45, 0.2)
    tr.box(-14, -6.5, 0, -6, 6.5, 4.5, mat(shade(body, -0.12), 0.5, 0.2))
    tr.cylinder(0, 0, 10, 0, 4, tbody, seg=24)
    tr.cylinder(0, 0, 8.6, 4, 5.4, mat(shade(body, 0.12), 0.45, 0.2), seg=24)
    tr.cylinder(-3, 2.5, 3, 5.4, 6.4, mat(dark, 0.6), seg=10)  # hatch
    tr.box(-2, -7, 5.4, 2, -5.5, 8.5, mat("#2b2f36", 0.6))  # antenna base
    turret = tr.object("Turret", parent=hull, location=(0, 0, 10.5))
    bl = Builder()
    bl.cylinder_x(6, 27, 0, 2.6, 2.3, mat(shade(dark, 0.15), 0.5, 0.4))
    bl.cylinder_x(27, 32, 0, 2.6, 3.3, mat(dark, 0.5, 0.4))
    bl.object("Barrel", parent=turret)
    root.scale = (UNIT_SCALE * S,) * 3
    export(root, "player.glb")


def build_enemy_tank():
    body = "#b8423a"
    dark = "#5f1f1b"
    root = vehicle_root("Tank")
    h = Builder()
    tread = mat("#26282d", 0.9)
    for side in (-1, 1):
        y0, y1 = side * 13 - 4.5, side * 13 + 4.5
        h.profile_x([(-23, 1.5), (-20, 0), (20, 0), (23, 1.5), (23, 6), (-23, 6)], min(y0, y1), max(y0, y1), tread)
        h.box(-23, min(y0, y1) - 0.6, 6, 23, max(y0, y1) + 0.6, 7, mat(dark, 0.7))
        for x in (-16, -8, 0, 8, 16):
            yo = side * 13 + side * 4.6
            h.cylinder_y(x, min(yo, yo + side * 0.4), max(yo, yo + side * 0.4), 3.2, 2.4, mat("#3a3d44", 0.6, 0.5), seg=8)
    # Angular hull: a wedge nose.
    top = [(-21, -10), (17, -10), (23, -5), (23, 5), (17, 10), (-21, 10)]
    poly = [(x, -y) for x, y in top][::-1]
    h.prism(poly, 3, 9.5, mat(body, 0.55, 0.15), top=mat(shade(body, 0.08), 0.55, 0.15))
    h.box(-20, -6, 9.5, -13, 6, 10.2, mat(dark, 0.8))
    hull = h.object("Hull", parent=root)
    tr = Builder()
    tpoly = [(x, -y) for x, y in [(-11, -7), (3, -9), (10, -4), (10, 4), (3, 9), (-11, 7)]][::-1]
    tr.prism(tpoly, 0, 4.8, mat(shade(body, -0.06), 0.55, 0.15), top=mat(shade(body, 0.05), 0.55, 0.15))
    tr.cylinder(-3, -2.5, 2.6, 4.8, 5.8, mat(dark, 0.6), seg=8)
    turret = tr.object("Turret", parent=hull, location=(0, 0, 9.5))
    bl = Builder()
    bl.cylinder_x(6, 24, 0, 2.4, 2.1, mat(shade(dark, 0.15), 0.5, 0.4))
    bl.box(23, -3.2, -0.8, 28, 3.2, 5.6, mat(dark, 0.6, 0.3))
    bl.object("Barrel", parent=turret)
    root.scale = (UNIT_SCALE * S,) * 3
    export(root, "tank.glb")


def build_buggy():
    body = "#df5a34"
    dark = "#7a2a16"
    root = vehicle_root("Buggy")
    h = Builder()
    tyre = mat("#1d1e22", 0.95)
    hub = mat("#9aa0a6", 0.4, 0.6)
    for x in (-10, 9):
        for side in (-1, 1):
            y0, y1 = side * 8, side * 12.5
            h.cylinder_y(x, min(y0, y1), max(y0, y1), 4.5, 4.5, tyre, seg=14)
            yo = side * 12.6
            h.cylinder_y(x, min(yo, yo + side * 0.3), max(yo, yo + side * 0.3), 4.5, 2.0, hub, seg=8)
    h.profile_x([(-15, 3.5), (12, 3.5), (16, 5.5), (15, 8), (-14, 8.5), (-15.5, 7)], -8, 8, mat(body, 0.4, 0.25))
    h.box(3, -6.5, 8, 9, 6.5, 8.6, mat("#2a3b4e", 0.2, 0.3))  # bonnet scoop / windscreen base
    h.box(-13, -6.5, 8, -9, 6.5, 9.5, mat(dark, 0.7))  # rear engine
    cage = mat("#2b2b2b", 0.5, 0.6)
    for x in (-7, 3):
        for y in (-7, 7):
            h.box(x - 0.7, y - 0.7, 8, x + 0.7, y + 0.7, 15, cage)
    h.box(-7.7, -7.7, 14.3, 3.7, -6.3, 15.2, cage)
    h.box(-7.7, 6.3, 14.3, 3.7, 7.7, 15.2, cage)
    h.box(-7.7, -7.7, 14.3, -6.3, 7.7, 15.2, cage)
    h.box(2.3, -7.7, 14.3, 3.7, 7.7, 15.2, cage)
    h.box(-6, -5.5, 8.6, -1, 5.5, 10.5, mat("#3a3634", 0.8))  # seats
    hull = h.object("Hull", parent=root)
    tr = Builder()
    tr.cylinder(0, 0, 3.6, 0, 2.2, mat(shade(body, -0.25), 0.5, 0.3), seg=12)
    tr.box(-3, -2.2, 2.2, 4, 2.2, 4.6, mat("#2a2a2a", 0.5, 0.5))
    turret = tr.object("Turret", parent=hull, location=(-2, 0, 15.2))
    bl = Builder()
    bl.cylinder_x(4, 15, 0, 3.4, 1.2, mat("#2a2a2a", 0.4, 0.6), seg=8)
    bl.object("Barrel", parent=turret)
    root.scale = (UNIT_SCALE * S,) * 3
    export(root, "buggy.glb")


# ---------------------------------------------------------------- Items and fountain

def build_items():
    looks = {"rapid": ("#ff9a2e", "#ffd39a"), "triple": ("#b56cff", "#e2c4ff"), "star": ("#ffcf2e", "#fff0a8")}
    for kind, (color, light) in looks.items():
        root = empty(f"Item_{kind}")
        t = Builder()
        icon = mat(light, 0.25, 0.1, 2.2)
        rim = mat(color, 0.3, 0.3, 1.2)
        # Icon in the XZ plane (stands upright in the game), extruded a little in Y.
        if kind == "rapid":
            pts = [(2, -9), (-5, 1), (0, 1), (-2, 9), (5, -1), (0, -1)]
            prof = [(x * 1.25, -y * 1.25) for x, y in pts]
            area = sum(prof[i][0] * prof[(i + 1) % 6][1] - prof[(i + 1) % 6][0] * prof[i][1] for i in range(6))
            if area < 0:
                prof = prof[::-1]
            t.profile_x(prof, -1.6, 1.6, icon)
        elif kind == "triple":
            for x in (-6.5, 0, 6.5):
                t.blob(x, 0, 2 if x else 6, 3.4, icon, subdiv=2)
        else:
            pts = []
            for i in range(10):
                a = i / 10 * math.tau + math.pi / 2
                r = 12 if i % 2 == 0 else 5
                pts.append((math.cos(a) * r, math.sin(a) * r))
            t.profile_x(pts, -2, 2, icon)
        icon_ob = t.object("Icon", parent=root, location=(0, 0, 0))
        base = Builder()
        base.cylinder(0, 0, 13, 0, 1.2, rim, seg=6)
        base.cylinder(0, 0, 10.5, 1.2, 1.6, mat("#1a1d24", 0.4, 0.4), seg=6)
        base.object("Base", parent=root, location=(0, 0, -14))
        root.scale = (S,) * 3
        export(root, f"item_{kind}.glb")


def build_fountain():
    root = empty("Fountain")
    t = Builder()
    stone = mat("#cfc6b4", 0.7)
    t.cylinder(0, 0, 26, 0, 4.5, stone, seg=40)
    t.cylinder(0, 0, 4, 0, 13, stone, seg=16)
    t.cylinder(0, 0, 10, 11, 13, stone, seg=24)
    t.object("Stone", parent=root)
    w = Builder()
    water = mat("#4aa3d8", 0.05, 0.0, 0.25)
    w.cylinder(0, 0, 23.5, 0, 3.8, water, seg=40)
    w.cylinder(0, 0, 8.6, 12.4, 13.4, water, seg=24)
    w.object("Water", parent=root)
    j = Builder()
    jet = mat("#d8f1ff", 0.1, 0.0, 0.8)
    j.cylinder(0, 0, 1.2, 0, 10, jet, seg=10)
    j.blob(0, 0, 10, 2.2, jet, subdiv=1)
    j.object("Jet", parent=root, location=(0, 0, 13))
    root.location = (*W(CX, CY), LOT_H * S)
    root.scale = (S,) * 3
    export(root, "fountain.glb")


# ---------------------------------------------------------------- Main

def clear_scene():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)


clear_scene()
export(build_town(), "town.glb")
for build in (build_player, build_enemy_tank, build_buggy, build_items, build_fountain):
    clear_scene()
    build()
print("done")
