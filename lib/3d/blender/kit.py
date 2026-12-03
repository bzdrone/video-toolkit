"""Shared helpers for building a 3D video's models in Blender from code.

A video's blender/build_assets.py puts this folder on sys.path and imports it:

    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "lib", "3d", "blender"))
    import kit

- Materials: `hex_rgb`, `shade`, and `mat`, a cached Principled material
  in a hex colour (named so Godot can find it, with `name=`).
- `Builder`: collects faces into one mesh (prisms, boxes, cylinders, profiles,
  blobs, ellipsoids, lofts) with a material slot per material, then makes it
  an object.
- `empty`, `text_object` (Blender's built-in font, as a mesh).
- `save`: one model as <name>.glb for Godot and <name>.blend to open in Blender.
- `clear_scene`: empties the scene between models.

Coordinates are Blender's: z up. The glTF exporter turns Blender (x, y, z)
into Godot (x, z, -y).
"""

import math
import os

import bmesh
import bpy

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
    """Collects faces into one bmesh with a material slot per material.

    Subclass it for a video's own shapes. `merge_distance` is how close
    vertices are merged when the object is made, and `recalc_normals` turns
    every face outwards first (so faces can be given in either winding).
    """

    merge_distance = 1e-5
    recalc_normals = True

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
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=self.merge_distance)
        if self.recalc_normals:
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


# ------------------------------------------------------------- Saving


def save(out_dir, name, **gltf):
    """Exports the scene (one model) as <name>.glb and saves it as <name>.blend. `gltf` adds exporter options."""
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(out_dir, name + ".glb"),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        **gltf,
    )
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out_dir, name + ".blend"), compress=True)
    print(f"saved {name}")


def clear_scene(meshes=True, materials=True):
    """Removes every object and, unless told not to, every mesh, curve and material, so each model's names stay exact."""
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    if meshes:
        for coll in (bpy.data.meshes, bpy.data.curves):
            for item in list(coll):
                coll.remove(item)
    if materials:
        for item in list(bpy.data.materials):
            bpy.data.materials.remove(item)
        _materials.clear()
