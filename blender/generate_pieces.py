# Big Bang Chess Revival — Low-poly piece workshop
# Run with Blender 3.6 LTS or newer:
#   blender --background --python blender/generate_pieces.py
# Or open this file in Blender's Scripting workspace and press Run Script.
#
# Output:
#   blender/output/BigBangChess_Pieces.blend
#   blender/output/BigBangChess_Pieces.glb
#
# Design rules:
# - One named, editable mesh object per chess piece type and faction.
# - Rotational pieces use explicit low-sided profile rings.
# - Flat-shaded faces; no subdivision or hidden high-poly modifiers.
# - Consistent origin at the center of the base, Z-up, metric scale.
# - Sun and Moon use separate material slots; geometry silhouettes are shared.

import bpy
import math
import os
from mathutils import Vector

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "output")
SIDES = 12
BEVEL = 0.025

def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials):
        for block in list(datablocks):
            if block.users == 0:
                datablocks.remove(block)

def material(name, color, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1.0)
    mat.use_nodes = True
    bs = mat.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*color, 1.0)
    bs.inputs["Metallic"].default_value = metallic
    bs.inputs["Roughness"].default_value = roughness
    return mat

SUN = material("SUN • warm ivory / brushed gold", (0.83, 0.68, 0.43), 0.38, 0.29)
MOON = material("MOON • blue slate / silver", (0.31, 0.37, 0.57), 0.48, 0.31)
ACCENT_SUN = material("SUN • pale gold accent", (0.98, 0.77, 0.43), 0.55, 0.24)
ACCENT_MOON = material("MOON • lunar silver accent", (0.68, 0.75, 0.98), 0.52, 0.25)

def lathe_mesh(name, profile, mat, sides=SIDES):
    # profile is a list of (radius, height). The first and last points
    # lie on the axis, creating capped, watertight rotational solids.
    verts, faces = [], []
    rings = []
    for radius, z in profile:
        if radius == 0:
            rings.append([len(verts)])
            verts.append((0, 0, z))
        else:
            ring = []
            for i in range(sides):
                angle = (2 * math.pi * i) / sides
                ring.append(len(verts))
                verts.append((radius * math.cos(angle), radius * math.sin(angle), z))
            rings.append(ring)
    for a, b in zip(rings[:-1], rings[1:]):
        if len(a) == 1 and len(b) > 1:
            for i in range(sides):
                faces.append((a[0], b[(i + 1) % sides], b[i]))
        elif len(a) > 1 and len(b) == 1:
            for i in range(sides):
                faces.append((a[i], a[(i + 1) % sides], b[0]))
        else:
            for i in range(sides):
                j = (i + 1) % sides
                faces.append((a[i], a[j], b[j], b[i]))
    mesh = bpy.data.meshes.new(name + " • mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    mesh.validate(clean_customdata=True)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for poly in mesh.polygons:
        poly.use_smooth = False
    return obj

def join_parts(name, parts, faction):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    obj.data.name = name + " • clean low-poly mesh"
    obj["piece_type"] = name.split("_")[0]
    obj["faction"] = faction
    obj["radial_sides"] = SIDES
    obj["design_note"] = "Low-poly editable mesh; flat shaded; origin at base center."
    # Recalculate normals and merge only coincident vertices; do not decimate.
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0001)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    return obj

def add_lathe_part(name, profile, mat, z_offset=0):
    obj = lathe_mesh(name, profile, mat)
    obj.location.z = z_offset
    return obj

def add_uv_part(name, location, scale, mat, segments=12, rings=6):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj

def add_cube_part(name, location, scale, mat, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new("small edge bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 1
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    return obj

def build_piece(kind, faction, body, accent):
    parts = []
    base = [(0, .02), (.31, .02), (.34, .08), (.29, .14), (.20, .21)]
    if kind == "PAWN":
        parts.append(add_lathe_part("pawn body", base + [(.13,.29),(.12,.48),(.19,.54),(.17,.58),(0,.58)], body))
        parts.append(add_uv_part("pawn head", (0,0,.72), (.145,.145,.145), body))
    elif kind == "ROOK":
        profile = base + [(.20,.30),(.20,.72),(.29,.76),(.29,.86),(.22,.86),(.22,.96),(.30,.96),(.30,1.06),(0,1.06)]
        parts.append(add_lathe_part("rook tower", profile, body))
    elif kind == "BISHOP":
        profile = base + [(.15,.31),(.13,.62),(.21,.73),(.18,.82),(.12,.88),(0,.88)]
        parts.append(add_lathe_part("bishop mitre", profile, body))
        parts.append(add_uv_part("bishop crown", (0,0,.97), (.09,.09,.11), accent))
        # A diagonal inset is deliberately a separate, editable accent mesh.
        slash = add_cube_part("bishop diagonal", (0,0,.88), (.055,.055,.28), accent, .012)
        slash.rotation_euler[1] = math.radians(42)
        parts.append(slash)
    elif kind == "QUEEN":
        profile = base + [(.15,.34),(.14,.68),(.23,.78),(.24,.88),(.16,.94),(.13,1.02),(0,1.02)]
        parts.append(add_lathe_part("queen crown body", profile, body))
        for i in range(5):
            a = 2*math.pi*i/5
            parts.append(add_uv_part("queen crown point", (.20*math.cos(a),.20*math.sin(a),1.10), (.065,.065,.065), accent, 10, 5))
        parts.append(add_uv_part("queen center jewel", (0,0,1.14), (.075,.075,.075), accent, 10, 5))
    elif kind == "KING":
        profile = base + [(.16,.34),(.15,.72),(.24,.82),(.23,.92),(.14,.98),(0,.98)]
        parts.append(add_lathe_part("king crown body", profile, body))
        parts.append(add_cube_part("king cross stem", (0,0,1.12), (.065,.065,.30), accent, .008))
        parts.append(add_cube_part("king cross bar", (0,0,1.17), (.29,.065,.055), accent, .008))
    elif kind == "KNIGHT":
        # Recognizable horse-head silhouette made from a small number of
        # editable, flat-shaded components. Front points toward -Y.
        parts.append(add_lathe_part("knight plinth", base + [(.15,.31),(.14,.48),(.20,.54),(0,.54)], body))
        neck = add_cube_part("horse neck", (0,-.025,.77), (.25,.34,.48), body, .035)
        neck.rotation_euler[0] = math.radians(-12)
        parts.append(neck)
        head = add_cube_part("horse head", (0,-.12,.99), (.30,.32,.34), body, .035)
        head.rotation_euler[0] = math.radians(-10)
        parts.append(head)
        muzzle = add_cube_part("horse muzzle", (0,-.31,.91), (.20,.18,.13), accent, .025)
        parts.append(muzzle)
        for x in (-.095,.095):
            ear = add_cube_part("horse ear", (x,-.08,1.22), (.075,.09,.22), body, .012)
            ear.rotation_euler[1] = math.radians(-12 if x < 0 else 12)
            parts.append(ear)
    return join_parts(kind + "_" + faction, parts, faction)

def add_collection():
    collection = bpy.data.collections.new("CHESS PIECES • EDITABLE SOURCE")
    bpy.context.scene.collection.children.link(collection)
    for obj in list(bpy.context.scene.objects):
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        collection.objects.link(obj)

def main():
    clear_scene()
    objects = []
    for faction, body, accent in (("SUN",SUN,ACCENT_SUN),("MOON",MOON,ACCENT_MOON)):
        for kind in ("KING","QUEEN","ROOK","BISHOP","KNIGHT","PAWN"):
            objects.append(build_piece(kind, faction, body, accent))
    # Arrange the source objects in a compact gallery so every silhouette is visible.
    # Each mesh keeps its own base-centered origin; only the object transform is offset.
    for index, obj in enumerate(objects):
        obj.location.x = (index % 6 - 2.5) * 2.25
        obj.location.y = (index // 6 - 0.5) * 2.5
    add_collection()
    # Helpful scene metadata for Blender artists and downstream exporters.
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene["asset_pack"] = "Big Bang Chess Revival — Sun & Moon low-poly set"
    scene["piece_count"] = 12
    scene["design"] = "Six distinct silhouettes per faction; 12 radial sides; flat shading."
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "BigBangChess_Pieces.blend"))
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "BigBangChess_Pieces.glb"), export_format="GLB", use_selection=True, export_apply=True)
    print("Created 12 editable low-poly chess meshes and exported GLB to", OUT)

if __name__ == "__main__":
    main()
