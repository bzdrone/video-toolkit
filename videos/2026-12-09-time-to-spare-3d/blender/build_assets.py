"""Builds Time to Spare's 3D models in Blender, one file per model.

Run headless (build.ts does this):
  blender -b --factory-startup --python build_assets.py -- <scene.json> <out dir> [names]

Everything is made from code: no external meshes, textures, fonts or add-ons
(text uses Blender's built-in font). Each model is built in an empty scene and
saved twice: <name>.glb for Godot and <name>.blend to open in Blender.

Models: the three stages (tarmac, gravel, ice), each one static model of its
ground, road, scenery, crowd and finish gantry, placed where the 2D video
draws them (lib/time-to-spare/world.ts); the rally car; the fuel truck.

Coordinates: the game's world units are scaled by S (0.11 m). A world point
(x, y), with y pointing south, becomes Blender (x*S, -y*S, h*S), which the
glTF exporter turns into Godot (x*S, h*S, y*S). Vehicles are modelled in the
2D art's units, facing +X around their centre with their left side towards
+Y, and their root is scaled by S.

Materials Godot changes are named for it: "paint", "brake", "pod" and
"hazard" on the vehicles, "ground" on each stage's vertex-coloured ground.
"""

import json
import math
import os
import random
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1 :]
SCENE_PATH, OUT_DIR = argv[0], argv[1]
with open(SCENE_PATH, encoding="utf-8") as f:
    SCENE = json.load(f)
S = SCENE["S"]
COL = SCENE["colors"]
STAGES = SCENE["stages"]
os.makedirs(OUT_DIR, exist_ok=True)

# The shared model-building helpers (lib/3d/blender/kit.py).
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "lib", "3d", "blender"))
import kit  # noqa: E402
from kit import Builder, empty, mat, shade, text_object  # noqa: E402


def save(name):
    kit.save(OUT_DIR, name)


clear_scene = kit.clear_scene


# ------------------------------------------------------ World helpers


def W(x, y):
    """World units to Blender metres (x east, y north)."""
    return (x * S, -y * S)


def wpoly(b, pts, h, m):
    """A flat polygon of world points facing up, `h` in metres."""
    poly = [(x * S, -y * S, h) for x, y in pts]
    area = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    b.face(poly if area > 0 else list(reversed(poly)), m)


def wseg(b, x0, y0, x1, y1, width, h, m):
    dx, dy = x1 - x0, y1 - y0
    l = math.hypot(dx, dy) or 1
    nx, ny = -dy / l * width / 2, dx / l * width / 2
    wpoly(b, [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], h, m)


def wdisc(b, cx, cy, rx, ry, h, m, seg=16, angle=0.0):
    ca, sa = math.cos(angle), math.sin(angle)
    pts = []
    for k in range(seg):
        a = 2 * math.pi * k / seg
        u, v = rx * math.cos(a), ry * math.sin(a)
        pts.append((cx + u * ca - v * sa, cy + u * sa + v * ca))
    wpoly(b, pts, h, m)


def beside(p, off):
    """A point `off` to the left of a road sample [x, y, heading], as the 2D `beside` measures it."""
    x, y, hd = p
    return (x + math.sin(hd) * off, y - math.cos(hd) * off)


def samples_between(st, d0, d1):
    """The road's samples (every 6 units) from distance d0 to d1."""
    sm = st["samples"]
    i0 = max(0, int(math.floor(d0 / 6)))
    i1 = min(len(sm) - 1, int(math.ceil(d1 / 6)))
    return sm[i0 : i1 + 1]


def ribbon(b, st, d0, d1, off0, off1, h, m):
    """A strip along the road between two sideways offsets (left positive), `h` in metres."""
    sm = samples_between(st, d0, d1)
    for a, c in zip(sm, sm[1:]):
        a0, a1, c0, c1 = beside(a, off0), beside(a, off1), beside(c, off0), beside(c, off1)
        wpoly(b, [a0, a1, c1, c0], h, m)


def dashes(b, st, d0, d1, off, width, dash, gap, h, m, alt=None):
    """Dashes along the road at an offset; with `alt`, the gaps are drawn in that material."""
    d = d0
    k = 0
    while d < d1:
        e = min(d1, d + dash)
        sm = samples_between(st, d, e)
        if k % 2 == 0 or alt:
            mm = m if k % 2 == 0 else alt
            for a, c in zip(sm, sm[1:]):
                wpoly(b, [beside(a, off - width / 2), beside(a, off + width / 2), beside(c, off + width / 2), beside(c, off - width / 2)], h, mm)
        d = e
        k += 1
        if not alt:
            d += gap
            k += 1


def cone(b, cx, cy, z0, z1, r, m, seg=8, rot=0.0):
    """A cone standing on its base, in metres."""
    ring = [(cx + r * math.cos(rot + 2 * math.pi * k / seg), cy + r * math.sin(rot + 2 * math.pi * k / seg), z0) for k in range(seg)]
    for i in range(seg):
        b.face([ring[i], ring[(i + 1) % seg], (cx, cy, z1)], m)
    b.face(list(reversed(ring)), m)


# ------------------------------------------------------ Ground


def ground(b, st, base, cell=32):
    """The stage's ground as a grid with vertex colours: the base colour, mixed with the 2D video's patches and fields."""
    bd = st["bounds"]
    x0, y0, x1, y1 = bd["x0"], bd["y0"], bd["x1"], bd["y1"]
    nx = int(math.ceil((x1 - x0) / cell))
    ny = int(math.ceil((y1 - y0) / cell))
    rgb = lambda h: [int(h.lstrip("#")[i : i + 2], 16) / 255 for i in (0, 2, 4)]  # noqa: E731
    cols = [[rgb(base) for _ in range(nx + 1)] for _ in range(ny + 1)]
    opacity = {"tarmac": 0.5, "gravel": 0.6, "ice": 0.3}[st["surface"]]

    def mix_in(fill, a, inside, bx0, by0, bx1, by1):
        c = rgb(fill)
        i0, i1 = max(0, int((bx0 - x0) / cell)), min(nx, int((bx1 - x0) / cell) + 1)
        j0, j1 = max(0, int((by0 - y0) / cell)), min(ny, int((by1 - y0) / cell) + 1)
        for j in range(j0, j1 + 1):
            for i in range(i0, i1 + 1):
                px, py = x0 + i * cell, y0 + j * cell
                if inside(px, py):
                    cols[j][i] = [cols[j][i][k] * (1 - a) + c[k] * a for k in range(3)]

    for p in st.get("patches", []):
        mix_in(p["fill"], opacity, lambda px, py, p=p: ((px - p["x"]) / p["rx"]) ** 2 + ((py - p["y"]) / p["ry"]) ** 2 < 1, p["x"] - p["rx"], p["y"] - p["ry"], p["x"] + p["rx"], p["y"] + p["ry"])
    for fl in st.get("fields", []):
        mix_in(fl["fill"], 1.0, lambda px, py, fl=fl: fl["x"] <= px <= fl["x"] + fl["w"] and fl["y"] <= py <= fl["y"] + fl["h"], fl["x"], fl["y"], fl["x"] + fl["w"], fl["y"] + fl["h"])

    me = bpy.data.meshes.new("Ground")
    verts = [((x0 + i * cell) * S, -(y0 + j * cell) * S, 0.0) for j in range(ny + 1) for i in range(nx + 1)]
    faces = []
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + nx + 1, a + nx + 2, a + 1))
    me.from_pydata(verts, [], faces)
    attr = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for j in range(ny + 1):
        for i in range(nx + 1):
            c = cols[j][i]
            attr.data[j * (nx + 1) + i].color = (*kit.hex_rgb("#%02x%02x%02x" % tuple(int(v * 255) for v in c)), 1.0)
    m = mat("#ffffff", 0.95, name="ground")
    me.materials.append(m)
    me.update()
    ob = bpy.data.objects.new("Ground", me)
    bpy.context.scene.collection.objects.link(ob)
    # Field rows: darker furrows across each field.
    for fl in st.get("fields", []):
        rows = mat(shade(fl["fill"], -0.15), 0.95)
        yy = fl["y"] + 10
        while yy < fl["y"] + fl["h"]:
            wpoly(b, [(fl["x"], yy - 2), (fl["x"] + fl["w"], yy - 2), (fl["x"] + fl["w"], yy + 2), (fl["x"], yy + 2)], 0.012, rows)
            yy += 16
    return ob


# ------------------------------------------------------ Scenery

LEAVES = ["#3d6a2c", "#43722f", "#386428"]
LEAF_LIGHT = ["#5b9140", "#4e8238"]
PINE_GREENS = ["#2f5a34", "#2a5230", "#33613a"]
WALLS = ["#e8dcc4", "#d9cbb0", "#cfd4d6", "#e2c9a8", "#c9bfae", "#f0e6d2", "#d4c4b4", "#bfc8c2"]
SNOW = "#f4f8fb"
FLOOR = 30


def tree(b, t):
    """A broadleaf tree, as Wheels Up 3D's."""
    x, y = W(t["x"], t["y"])
    r = t["r"] * S
    pick = random.Random(t["seed"])
    leaves = mat(LEAVES[pick.randrange(3)], 0.9)
    light = mat(LEAF_LIGHT[pick.randrange(2)], 0.9)
    b.cylinder(x, y, max(0.12, r * 0.09), 0, r * 0.9, mat("#6b4a32", 0.9), seg=6)
    b.ellipsoid(x, y, r * 1.35, r * 0.9, r * 0.9, r * 0.75, leaves, subdiv=1)
    a = pick.random() * math.tau
    b.ellipsoid(x + math.cos(a) * r * 0.35, y + math.sin(a) * r * 0.35, r * 1.75, r * 0.55, r * 0.55, r * 0.5, light, subdiv=1)


def pine(b, t, snow=False):
    """A pine: a trunk and three stacked cones, 4 times its 2D radius tall; snow-capped on the ice stage."""
    x, y = W(t["x"], t["y"])
    r = t["r"] * S
    pick = random.Random(t["seed"])
    green = PINE_GREENS[pick.randrange(3)]
    top = r * 4.0
    rot = pick.random() * math.tau
    b.cylinder(x, y, max(0.15, r * 0.1), 0, top * 0.3, mat("#5a4030", 0.9), seg=5)
    tiers = [(0.18, 0.62, 1.0), (0.42, 0.84, 0.74), (0.64, 1.0, 0.48)]
    for k, (z0, z1, rr) in enumerate(tiers):
        m = mat(shade(green, 0.08 * k), 0.9)
        cone(b, x, y, top * z0, top * z1, r * rr, m, seg=7, rot=rot + k)
        if snow:
            # A cap of snow on each tier, sitting on its upper part.
            cone(b, x, y, top * (z0 + (z1 - z0) * 0.42), top * z1 + 0.05, r * rr * 0.6, mat(SNOW, 0.7), seg=7, rot=rot + k + 0.2)


def rock(b, k, snow=False):
    x, y = W(k["x"], k["y"])
    r = k["r"] * S
    pick = random.Random(k["seed"])
    grey = ["#8d8a83", "#7f7c76", "#99958c"][pick.randrange(3)]
    b.ellipsoid(x, y, r * 0.15, r, r * (0.7 + pick.random() * 0.3), r * 0.6, mat(grey, 0.95), subdiv=1)
    if snow:
        b.ellipsoid(x - r * 0.1, y + r * 0.1, r * 0.45, r * 0.7, r * 0.55, r * 0.28, mat(SNOW, 0.7), subdiv=1)


def building(b, bd, rnd):
    """A house from a 2D building record with its 3D height `h3`: walls, windows and a gable or hip roof, as Wheels Up 3D's."""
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
    z0, z1 = 0.0, top * S
    b.box(bx0, by0, z0, bx1, by1, z1, wall, top=roof_dark)
    b.box(bx0 - 0.04, by0 - 0.04, z0, bx1 + 0.04, by1 + 0.04, z0 + 0.4, trim)
    glass = mat("#2e3c50", 0.15, 0.3)
    lit = mat("#ffd890", 0.3, 0.0, 1.2)
    floors = max(1, int((top - 8) / FLOOR))
    for side in range(4):
        length = w if side in (0, 1) else h
        count = max(1, int((length - 10) / 22))
        spacing = (length - 10) / count
        for fl in range(floors):
            zc = (FLOOR * 0.55 + fl * FLOOR) * S
            for k in range(count):
                c = 5 + spacing * (k + 0.5)
                g = lit if rnd.random() < 0.06 else glass
                ww, wh, d = 9 * S / 2, 13 * S / 2, 0.05
                if side == 0:
                    x = (x0 + c) * S
                    yy = by0 - d
                    b.face([(x - ww, yy, zc - wh), (x + ww, yy, zc - wh), (x + ww, yy, zc + wh), (x - ww, yy, zc + wh)], g)
                elif side == 1:
                    x = (x0 + c) * S
                    yy = by1 + d
                    b.face([(x + ww, yy, zc - wh), (x - ww, yy, zc - wh), (x - ww, yy, zc + wh), (x + ww, yy, zc + wh)], g)
                elif side == 2:
                    yy = -(y0 + c) * S
                    x = bx0 - d
                    b.face([(x, yy + ww, zc - wh), (x, yy - ww, zc - wh), (x, yy - ww, zc + wh), (x, yy + ww, zc + wh)], g)
                else:
                    yy = -(y0 + c) * S
                    x = bx1 + d
                    b.face([(x, yy - ww, zc - wh), (x, yy + ww, zc - wh), (x, yy + ww, zc + wh), (x, yy - ww, zc + wh)], g)
    o = 2.0 * S
    if bd["roof"] == "flat":
        p = 1.6 * S
        for (ax0, ay0, ax1, ay1) in ((bx0, by0, bx1, by0 + p), (bx0, by1 - p, bx1, by1), (bx0, by0, bx0 + p, by1), (bx1 - p, by0, bx1, by1)):
            b.box(ax0, ay0, z1, ax1, ay1, z1 + 0.35, roof)
        return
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


def spectator(b, p):
    """A spectator about 1.8 m tall, facing the road: legs, shirt, arms, head and hair."""
    x, y = W(p["x"], p["y"])
    a = -p["face"]  # world heading (y south) to Blender's angle (y north)
    fx, fy = math.cos(a), math.sin(a)
    lx, ly = -fy, fx
    shirt = mat(p["shirt"], 0.85)
    legs = mat("#34405a", 0.85)
    skin = mat("#d9a77c", 0.7)
    hair = mat(p["hair"], 0.85)

    def blk(f0, f1, s0, s1, z0, z1, m):
        pts = [(x + fx * f + lx * s, y + fy * f + ly * s) for f, s in ((f0, s0), (f1, s0), (f1, s1), (f0, s1))]
        b.prism(pts, z0, z1, m, bottom=False)

    blk(-0.12, 0.12, -0.2, 0.2, 0.0, 0.85, legs)
    blk(-0.14, 0.14, -0.26, 0.26, 0.85, 1.45, shirt)
    blk(-0.08, 0.08, -0.36, -0.26, 0.9, 1.42, shirt)
    blk(-0.08, 0.08, 0.26, 0.36, 0.9, 1.42, shirt)
    b.ellipsoid(x, y, 1.62, 0.15, 0.15, 0.17, skin, subdiv=1)
    b.ellipsoid(x - fx * 0.03, y - fy * 0.03, 1.69, 0.155, 0.155, 0.12, hair, subdiv=1)


def crowd(b, st, c):
    """Tape on posts along the road, and the spectators behind it."""
    white = mat("#f4f1e8", 0.6)
    red = mat(COL["kerbRed"], 0.6)
    post = mat("#8d8f94", 0.5, 0.4)
    off = c["side"] * c["tape"]
    sm = samples_between(st, c["d0"], c["d1"])
    for i, (a, n) in enumerate(zip(sm, sm[1:])):
        pa, pn = beside(a, off), beside(n, off)
        ax, ay = W(*pa)
        nx_, ny_ = W(*pn)
        # Tape: a thin band at 1 m, alternating red and white.
        m = red if i % 2 else white
        dx, dy = nx_ - ax, ny_ - ay
        l = math.hypot(dx, dy) or 1
        ox, oy = -dy / l * 0.02, dx / l * 0.02
        b.face([(ax + ox, ay + oy, 0.92), (nx_ + ox, ny_ + oy, 0.92), (nx_ + ox, ny_ + oy, 1.04), (ax + ox, ay + oy, 1.04)], m)
        b.face([(ax - ox, ay - oy, 1.04), (nx_ - ox, ny_ - oy, 1.04), (nx_ - ox, ny_ - oy, 0.92), (ax - ox, ay - oy, 0.92)], m)
        if i % 6 == 0:
            b.cylinder(ax, ay, 0.04, 0, 1.08, post, seg=5)
    for p in c["people"]:
        spectator(b, p)


def gantry(b, st, color):
    """The finish: a chequered line across the road, and a banner on two posts above it saying FINISH."""
    f = st["finish"]
    hd = f["heading"]
    half = st["half"]
    w = half + 16
    dark, light = mat("#1d1d22", 0.7), mat("#f4f1e8", 0.7)
    # The chequered line, two rows of squares across the road.
    for k in range(-int(math.ceil(half / 6)), int(math.ceil(half / 6))):
        for row in (0, 1):
            m = dark if (k + row) % 2 == 0 else light
            c0 = (f["x"] + math.cos(hd) * (-6 + row * 6), f["y"] + math.sin(hd) * (-6 + row * 6))
            pts = []
            for fa, sa in ((0, k * 6), (6, k * 6), (6, (k + 1) * 6), (0, (k + 1) * 6)):
                pts.append((c0[0] + math.cos(hd) * fa + math.sin(hd) * sa, c0[1] + math.sin(hd) * fa - math.cos(hd) * sa))
            wpoly(b, pts, 0.09, m)
    banner = mat(color, 0.6)
    steel = mat("#2b2f37", 0.5, 0.4)
    ends = [beside([f["x"], f["y"], hd], s * w) for s in (-1, 1)]
    for ex, ey in ends:
        bx, by = W(ex, ey)
        b.box(bx - 0.25, by - 0.25, 0, bx + 0.25, by + 0.25, 6.2, steel)
    # The banner: a slab across the road, 1.2 m deep, with chequered ends.
    (ax, ay), (cx, cy) = W(*ends[0]), W(*ends[1])
    dx, dy = cx - ax, cy - ay
    l = math.hypot(dx, dy)
    ux, uy = dx / l, dy / l
    tx, ty = -uy * 0.25, ux * 0.25

    def slab(s0, s1, z0, z1, m):
        p = [(ax + ux * s0 + tx, ay + uy * s0 + ty), (ax + ux * s1 + tx, ay + uy * s1 + ty), (ax + ux * s1 - tx, ay + uy * s1 - ty), (ax + ux * s0 - tx, ay + uy * s0 - ty)]
        b.prism(p, z0, z1, m, bottom=True)

    slab(2.4, l - 2.4, 4.8, 6.2, banner)
    for k in range(4):
        for row in range(2):
            m = dark if (k + row) % 2 == 0 else light
            for s0 in (0.0, l - 4 * 0.6):
                slab(s0 + k * 0.6, s0 + (k + 1) * 0.6, 4.8 + row * 0.7, 5.5 + row * 0.7, m)
    return ends, hd


def finish_text(st, ends, hd, name):
    """FINISH on both faces of the banner."""
    (ax, ay), (cx, cy) = W(*ends[0]), W(*ends[1])
    mx, my = (ax + cx) / 2, (ay + cy) / 2
    a = -hd  # Blender angle of the road's heading
    white = mat("#ffffff", 0.5)
    objs = []
    for k, face in enumerate((-1, 1)):
        ox, oy = math.cos(a) * 0.27 * face, math.sin(a) * 0.27 * face
        # Text lies in its XY plane; standing it up (about X) faces it -Y, then it turns to face along the road, both ways.
        rot = (math.pi / 2, 0, a + face * math.pi / 2)
        objs.append(text_object("FINISH", 1.0, white, f"{name}{k}", location=(mx + ox, my + oy, 5.5), rotation=rot, extrude=0.02))
    return objs


# ------------------------------------------------------ Stages


def build_tarmac():
    st = STAGES["tarmac"]
    b = Builder()
    ground(b, st, COL["grass"])
    L = st["len"]
    half = st["half"]
    ribbon(b, st, 0, L, -(half + 12), half + 12, 0.02, mat(COL["verge"], 0.95))
    ribbon(b, st, 0, L, -half, half, 0.04, mat(COL["marking"], 0.7))
    ribbon(b, st, 0, L, -(half - 4), half - 4, 0.06, mat(COL["asphalt"], 0.85))
    dashes(b, st, 0, L, 0, 3, 22, 16, 0.08, mat(COL["centerLine"], 0.6))
    for k in st["kerbs"]:
        dashes(b, st, k["d"] - 260, k["d"] + 260, k["side"] * (half + 3), 7, 12, 12, 0.1, mat("#f4f1e8", 0.6), alt=mat(COL["kerbRed"], 0.6))
    rnd = random.Random(1)
    for bd in st["houses"]:
        building(b, bd, rnd)
    for t in st["trees"]:
        tree(b, t)
    for c in st["crowds"]:
        crowd(b, st, c)
    ends, hd = gantry(b, st, st["finishColor"])
    b.object("Stage")
    finish_text(st, ends, hd, "Finish")
    save("tarmac")


def build_gravel():
    st = STAGES["gravel"]
    b = Builder()
    ground(b, st, COL["forest"])
    L = st["len"]
    half = st["half"]
    ribbon(b, st, 0, L, -(half + 10), half + 10, 0.02, mat(COL["gravelEdge"], 1.0))
    ribbon(b, st, 0, L, -half, half, 0.04, mat(COL["gravel"], 1.0))
    for off in (-9, 9):
        ribbon(b, st, 0, L, off - 3, off + 3, 0.06, mat(COL["rut"], 1.0))
    for s in st["stones"]:
        if s["r"] > 2.2:
            wdisc(b, s["x"], s["y"], s["r"], s["r"], 0.07, mat(s["fill"], 1.0), seg=5)
    for t in st["pines"]:
        pine(b, t)
    for k in st["rocks"]:
        rock(b, k)
    for c in st["crowds"]:
        crowd(b, st, c)
    ends, hd = gantry(b, st, st["finishColor"])
    b.object("Stage")
    finish_text(st, ends, hd, "Finish")
    save("gravel")


def build_ice():
    st = STAGES["ice"]
    lk = SCENE["lake"]
    b = Builder()
    ground(b, st, COL["snow"])
    L = st["len"]
    half = st["half"]
    # The frozen lake: a snow rim, clear ice, glare and cracks.
    a = lk["angle"]
    wdisc(b, lk["x"], lk["y"], lk["rx"] + 26, lk["ry"] + 26, 0.015, mat(COL["snowShade"], 0.9), seg=48, angle=a)
    wdisc(b, lk["x"], lk["y"], lk["rx"], lk["ry"], 0.03, mat(COL["lake"], 0.12, 0.0), seg=48, angle=a)
    ca, sa = math.cos(a), math.sin(a)
    to_world = lambda u, v: (lk["x"] + u * ca - v * sa, lk["y"] + u * sa + v * ca)  # noqa: E731
    cx, cy = to_world(-lk["rx"] * 0.2, -lk["ry"] * 0.25)
    wdisc(b, cx, cy, lk["rx"] * 0.7, lk["ry"] * 0.5, 0.035, mat(COL["lakeLight"], 0.1), seg=40, angle=a)
    crack = mat(COL["lakeCrack"], 0.5)
    for k in range(7):
        u, v = -lk["rx"] * 0.8 + k * 260, -lk["ry"] * 0.5 + (k % 3) * 120
        for du, dv in ((60 + k * 7, 40 - k * 9), (70, -20 + k * 5), (40, 50)):
            p0, p1 = to_world(u, v), to_world(u + du, v + dv)
            wseg(b, p0[0], p0[1], p1[0], p1[1], 2.5, 0.04, crack)
            u, v = u + du, v + dv
    lake0, lake1 = st["lake0"], st["lake1"]
    for a0, a1 in ((0, lake0), (lake1, L)):
        ribbon(b, st, a0, a1, -(half + 6), half + 6, 0.02, mat(COL["packedDark"], 0.8))
        ribbon(b, st, a0, a1, -half, half, 0.04, mat(COL["packed"], 0.6))
        for off in (-9, 9):
            ribbon(b, st, a0, a1, off - 4.5, off + 4.5, 0.06, mat(COL["glaze"], 0.25))
    ribbon(b, st, lake0, lake1, -(half + 4), half + 4, 0.045, mat("#eaf3f8", 0.5))
    ribbon(b, st, lake0, lake1, -half, half, 0.055, mat(COL["clearIce"], 0.12))
    for off in (-9, 9):
        ribbon(b, st, lake0, lake1, off - 4, off + 4, 0.065, mat(COL["lakeLight"], 0.1))
    for p in st["icePatches"]:
        wdisc(b, p["x"], p["y"], p["rx"], p["ry"], 0.07, mat(COL["clearIce"], 0.12), seg=12, angle=p["heading"])
    # Snowbanks: lumps of ploughed snow either side.
    for p in st["lumps"]:
        x, y = W(p["x"], p["y"])
        r = p["r"] * S
        b.ellipsoid(x, y, r * 0.05, r * 1.15, r * 1.15, r * 0.75, mat(p["fill"], 0.75), subdiv=2)
        if p["highlight"]:
            b.ellipsoid(x - r * 0.3, y + r * 0.35, r * 0.4, r * 0.5, r * 0.5, r * 0.4, mat("#ffffff", 0.7), subdiv=1)
    # Marker poles: red and white bands, 1.5 m.
    red, white = mat(COL["kerbRed"], 0.5), mat("#f4f1e8", 0.5)
    for p in st["poles"]:
        x, y = W(p["x"], p["y"])
        for k in range(5):
            b.cylinder(x, y, 0.045, k * 0.3, (k + 1) * 0.3, red if k % 2 == 0 else white, seg=6)
    for t in st["pines"]:
        pine(b, t, snow=True)
    for k in st["rocks"]:
        rock(b, k, snow=True)
    # The checkpoint: the marshal's hut (3 m), a CP board on a post, and a warning triangle.
    hut = dict(st["hut"])
    hut["h3"] = 27
    building(b, hut, random.Random(2))
    wood = mat("#6b4a32", 0.9)
    bx, by = W(st["board"]["x"], st["board"]["y"])
    b.cylinder(bx, by, 0.06, 0, 1.6, wood, seg=6)
    a = -st["board"]["heading"]
    ux, uy = math.cos(a), math.sin(a)
    pts = [(bx + ux * s - uy * t, by + uy * s + ux * t) for s, t in ((-1.6, -0.06), (1.6, -0.06), (1.6, 0.06), (-1.6, 0.06))]
    b.prism(pts, 1.4, 2.9, mat("#f2c230", 0.6), bottom=True)
    tx, ty = W(st["triangle"]["x"], st["triangle"]["y"])
    b.cylinder(tx, ty, 0.04, 0, 0.7, mat("#8d8f94", 0.5, 0.4), seg=5)
    a = -st["triangle"]["heading"]
    ux, uy = math.cos(a), math.sin(a)
    tri = [(tx - ux * 0.5, ty - uy * 0.5, 0.7), (tx + ux * 0.5, ty + uy * 0.5, 0.7), (tx, ty, 1.55)]
    b.face(tri, mat(COL["kerbRed"], 0.5))
    b.face(list(reversed(tri)), mat(COL["kerbRed"], 0.5))
    # The truck's slide into the bank.
    ts = st["truckSlide"]
    prev = None
    for k in range(21):
        u = k / 20
        px = (1 - u) ** 2 * ts["x0"] + 2 * (1 - u) * u * ts["cx"] + u * u * ts["x1"]
        py = (1 - u) ** 2 * ts["y0"] + 2 * (1 - u) * u * ts["cy"] + u * u * ts["y1"]
        if prev:
            wseg(b, prev[0], prev[1], px, py, 24, 0.075, mat(COL["packedDark"], 0.8))
        prev = (px, py)
    # Snow heaped against the truck's cab.
    tr = SCENE["truck"]
    hx, hy = tr["x"] + math.cos(tr["heading"]) * 44, tr["y"] + math.sin(tr["heading"]) * 44
    sx, sy = W(hx, hy)
    b.ellipsoid(sx, sy, 0, 2.0, 2.0, 1.4, mat(SNOW, 0.75), subdiv=2)
    for c in st["crowds"]:
        crowd(b, st, c)
    ends, hd = gantry(b, st, st["finishColor"])
    b.object("Stage")
    # CP on the board's face towards the road (it stands on the right of the road).
    fa = -st["board"]["heading"] + math.pi
    text_object("CP", 0.9, mat("#1d1d22", 0.6), "CP", location=(bx + math.sin(fa) * 0.08, by - math.cos(fa) * 0.08, 2.15), rotation=(math.pi / 2, 0, fa), extrude=0.02)
    finish_text(st, ends, hd, "Finish")
    save("ice")


# ------------------------------------------------------ Vehicles

TYRE = "#1b1c20"
GLASS = "#25384c"


def vehicle(name):
    root = empty(name)
    root.scale = (S,) * 3
    return root


def build_rally():
    """The rally hatchback (40 by 20 units): a white shell with blue and red stripes, number 7, a lamp pod and four wheels that steer and spin."""
    look = SCENE["rally"]["look"]
    L, Wd = SCENE["rally"]["size"]["len"], SCENE["rally"]["size"]["wid"]
    R = SCENE["rally"]["wheel"]
    root = vehicle("Rally")
    b = Builder()
    paint = mat(look["body"], 0.35, 0.1, name="paint")
    dark = mat(look["dark"], 0.6)
    blue = mat(look["stripeA"], 0.4)
    red = mat(look["stripeB"], 0.4)
    glass = mat(GLASS, 0.1, 0.3)
    black = mat("#202226", 0.7)
    hw = Wd / 2
    # Lower body: a hatchback's side profile, extruded across the car.
    b.profile_x([(-L / 2, 2.4), (L / 2, 2.4), (L / 2 + 0.4, 6.2), (L / 2 - 1.5, 8.6), (8, 9.4), (-L / 2 + 1, 9.8), (-L / 2, 8.6)], -hw + 0.3, hw - 0.3, paint)
    # Flared arches over the wheels, which stand out from the body.
    for x in (-12.5, 12.5):
        for side in (-1, 1):
            y0 = side * (hw - 0.6)
            b.box(x - 5.4, min(y0, y0 + side * 2.4), 7.9, x + 5.4, max(y0, y0 + side * 2.4), 8.7, dark)
    # Cabin and glass, the roof in paint, a spoiler at the back.
    b.profile_x([(-L / 2 + 1.5, 9.6), (7, 9.4), (2, 14.6), (-15.5, 14.8), (-L / 2 + 1.2, 10.4)], -hw + 1.8, hw - 1.8, glass, sides=glass)
    b.box(-15.4, -hw + 2.1, 14.6, 1.8, hw - 2.1, 15.3, paint)
    b.box(-L / 2 - 0.2, -hw + 1.5, 14.0, -L / 2 + 3.2, hw - 1.5, 14.9, black)
    # The stripes: blue and red down both sides and over the bonnet and roof.
    for side in (-1, 1):
        y = side * (hw - 0.25)
        y1 = y + side * 0.15
        b.box(-L / 2 + 1, min(y, y1), 5.2, L / 2 - 1, max(y, y1), 6.2, blue)
        b.box(-L / 2 + 1, min(y, y1), 4.0, L / 2 - 1, max(y, y1), 5.0, red)
    for y0, m in ((-2.6, blue), (0.4, red)):
        b.box(8, y0, 9.0, L / 2 - 1.4, y0 + 2.2, 9.45, m)
        b.box(-15.4, y0, 15.3, 1.8, y0 + 2.2, 15.5, m)
    # Bumpers, mud flaps, door handles.
    b.box(L / 2 - 0.6, -hw + 0.6, 2.2, L / 2 + 0.8, hw - 0.6, 4.4, black)
    b.box(-L / 2 - 0.8, -hw + 0.6, 2.2, -L / 2 + 0.6, hw - 0.6, 4.4, black)
    for side in (-1, 1):
        y = side * (hw - 1.2)
        b.box(-17.6, min(y, y + side * 0.2), 0.8, -16.6, max(y, y + side * 0.2), 4.4, black)
    # Lights: head lamps, the four-lamp pod on the bonnet, tail lamps.
    head = mat("#fff4c4", 0.3, 0.0, 1.5)
    tail = mat("#a3241e", 0.4, 0.0, 0.6, name="brake")
    pod = mat("#fff6d8", 0.3, 0.0, 0.3, name="pod")
    for y in (-hw + 3.5, hw - 3.5):
        b.box(L / 2 - 0.2, y - 2, 5.4, L / 2 + 0.6, y + 2, 7.4, head)
        b.box(-L / 2 - 0.6, y - 2, 5.6, -L / 2 + 0.2, y + 2, 7.6, tail)
    b.box(15.5, -7, 9.0, 17.5, 7, 10.6, black)
    for k in range(4):
        y = -5.4 + k * 3.6
        b.cylinder_x(17.4, 18.2, y, 9.8, 1.3, pod, seg=10)
    b.object("Body", parent=root)
    # The number 7 in white roundels on both doors and the roof.
    white = mat("#ffffff", 0.5)
    ink = mat("#1d1d22", 0.5)
    rb = Builder()
    for side in (-1, 1):
        y0, y1 = side * (hw - 0.4), side * (hw + 0.02)
        rb.cylinder_y(-1.5, min(y0, y1), max(y0, y1), 7.0, 2.6, white, seg=16)
    rb.cylinder(-6.5, 0, 3.4, 15.3, 15.6, white, seg=16)
    rb.object("Roundels", parent=root)
    for side in (-1, 1):
        # Standing text faces -Y; turned half round it faces +Y, the car's left.
        text_object(look["number"], 3.8, ink, f"Number{'L' if side > 0 else 'R'}", parent=root, location=(-1.5, side * (hw + 0.06), 7.0), rotation=(math.pi / 2, 0, math.pi if side > 0 else 0), extrude=0.03)
    text_object(look["number"], 5.0, ink, "RoofNumber", parent=root, location=(-6.5, 0, 15.62), rotation=(0, 0, -math.pi / 2), extrude=0.02)
    # Wheels, each a node Godot can steer and spin, holding one tyre per type
    # (Street, Gravel, Spiked) so it can show the ones fitted.
    for name, x, side in (("WheelFL", 12.5, 1), ("WheelFR", 12.5, -1), ("WheelRL", -12.5, 1), ("WheelRR", -12.5, -1)):
        node = empty(name, parent=root, location=(x, side * (hw - 0.2), R))
        for kind in ("Street", "Gravel", "Spiked"):
            wb = Builder()
            tyre_model(wb, kind, R, side, ink)
            wb.object(f"{name}{kind}", parent=node)
    save("rally")


def radial_block(b, a, da, r0, r1, y0, y1, m):
    """A block on a wheel's tread: from radius r0 to r1 and angle a ± da/2, across y0..y1 (the axle is Y)."""
    pts = []
    for ang in (a - da / 2, a + da / 2):
        for r in (r0, r1):
            pts.append((r * math.cos(ang), r * math.sin(ang)))
    (x0, z0), (x1, z1), (x2, z2), (x3, z3) = pts
    ring = [(x0, z0), (x1, z1), (x3, z3), (x2, z2)]
    for i in range(4):
        (ax, az), (bx, bz) = ring[i], ring[(i + 1) % 4]
        b.face([(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)], m)
    b.face([(px, y0, pz) for px, pz in ring], m)
    b.face([(px, y1, pz) for px, pz in reversed(ring)], m)


def stud(b, a, y, r0, length, base, m, seg=6):
    """A spike standing out of the tread at angle a: a cone from radius r0 outwards."""
    ux, uz = math.cos(a), math.sin(a)  # outwards
    tx, tz = -uz, ux  # along the tread
    ring = []
    for k in range(seg):
        t = 2 * math.pi * k / seg
        u, v = math.cos(t) * base, math.sin(t) * base
        ring.append((ux * r0 + tx * u, y + v, uz * r0 + tz * u))
    tip = (ux * (r0 + length), y, uz * (r0 + length))
    for i in range(seg):
        b.face([ring[i], ring[(i + 1) % seg], tip], m)
    b.face(list(reversed(ring)), m)


def tyre_model(b, kind, R, side, ink):
    """A tyre on a white rim. Street tyres are smooth; gravel tyres have knobbly blocks; spiked tyres
    have rows of steel studs standing well out of the tread (much longer than real ones, so they read
    from the chase camera, as the 2D video's studs do)."""
    tyre = mat(TYRE, 0.95)
    rim = mat("#e9e8e4", 0.4, 0.3)
    steel = mat("#dfe5ea", 0.25, 0.9)
    if kind == "Street":
        b.cylinder_y(0, -1.7, 1.7, 0, R, tyre, seg=16)
    elif kind == "Gravel":
        b.cylinder_y(0, -1.7, 1.7, 0, R - 0.4, tyre, seg=16)
        n = 14
        for k in range(n):
            a = 2 * math.pi * k / n
            for y0, y1, da in ((-1.7, -0.15, 0.0), (0.15, 1.7, math.pi / n)):
                radial_block(b, a + da, 2 * math.pi / n * 0.55, R - 0.45, R + 0.15, y0, y1, tyre)
    else:
        b.cylinder_y(0, -1.7, 1.7, 0, R, tyre, seg=16)
        n = 16
        for k in range(n):
            a = 2 * math.pi * k / n
            for y, da in ((-1.0, 0.0), (1.0, math.pi / n)):
                stud(b, a + da, y, R - 0.05, 0.85, 0.3, steel)
    y = 1.75 * (1 if side > 0 else -1)
    b.cylinder_y(0, min(y, y + side * 0.2), max(y, y + side * 0.2), 0, R * 0.58, rim, seg=10)
    # A dark spoke, so the spin shows.
    b.box(-R * 0.55, min(y, y + side * 0.25), -0.5, R * 0.55, max(y, y + side * 0.25), 0.5, ink)


def build_fuel_truck():
    """The fuel truck, as Wheels Up 3D's, with hazard lights named for Godot."""
    L, Wd = SCENE["truck"]["size"]["len"], SCENE["truck"]["size"]["wid"]
    root = vehicle("FuelTruck")
    b = Builder()
    yellow = mat("#d8b032", 0.5)
    tank = mat("#c9ccd0", 0.3, 0.7)
    glass = mat(GLASS, 0.1, 0.3)
    tyre = mat(TYRE, 0.95)
    hub = mat("#8d8f94", 0.4, 0.6)
    for x in (-30, -20, 28):
        for side in (-1, 1):
            y0, y1 = side * Wd / 2, side * (Wd / 2 - 5)
            b.cylinder_y(x, min(y0, y1), max(y0, y1), 4.8, 4.8, tyre, seg=12)
            yo = side * Wd / 2
            b.cylinder_y(x, min(yo, yo + side * 0.3), max(yo, yo + side * 0.3), 4.8, 2.4, hub, seg=8)
    b.box(-L / 2, -Wd / 2 + 1, 4, L / 2, Wd / 2 - 1, 6, mat("#2b2d30", 0.7))
    b.profile_x([(L / 2 - 20, 6), (L / 2, 6), (L / 2, 14), (L / 2 - 3, 20), (L / 2 - 20, 20)], -Wd / 2, Wd / 2, yellow)
    b.box(L / 2 - 4.5, -Wd / 2 + 2.5, 14, L / 2 - 2.6, Wd / 2 - 2.5, 19, glass)
    b.cylinder_x(-L / 2, L / 2 - 22, 0, 13, Wd / 2 - 1, tank, seg=18)
    for x in (-30, -12, 6):
        b.cylinder_x(x, x + 1.2, 0, 13, Wd / 2 - 0.6, mat("#9a9ea5", 0.4, 0.6), seg=18)
    b.box(-22, -Wd / 2 + 0.2, 11.5, 0, -Wd / 2 + 0.6, 14.5, yellow)
    b.box(-22, Wd / 2 - 0.6, 11.5, 0, Wd / 2 - 0.2, 14.5, yellow)
    hazard = mat("#ffb020", 0.3, 0.0, 0.2, name="hazard")
    for x in (L / 2 + 0.2, -L / 2 - 0.4):
        for y in (-Wd / 2 + 2.5, Wd / 2 - 2.5):
            b.box(x - 0.2, y - 1.6, 7, x + 0.2, y + 1.6, 9.2, hazard)
    b.object("Body", parent=root)
    save("fuel_truck")


# ---------------------------------------------------------------- Main

MODELS = [build_tarmac, build_gravel, build_ice, build_rally, build_fuel_truck]
only = argv[2].split(",") if len(argv) > 2 and argv[2] else None
for build in MODELS:
    if only and build.__name__.replace("build_", "") not in only:
        continue
    clear_scene()
    build()
print("done")
