import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import Euler
bpy.ops.wm.open_mainfile(filepath=OUT + 'pass3.blend')
O = bpy.data.objects
skin = bpy.data.materials['MAT_BlockSkin']; dark = bpy.data.materials['MAT_BlockDark']; light = bpy.data.materials['MAT_BlockLight']
hairm = mat('MAT_BlockHair', hexc('5A3A25'), 0.6)
for n in [o.name for o in O if o.name.startswith('DR_')]:
    bpy.data.objects.remove(O[n], do_unlink=True)
CD = 'COL_Driver'
HC = Vector((0, 0.02, 1.33))

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=md.name)
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = name; o.data.name = name
    return o

def remesh(o, vs, smooth_iter=8, fac=0.6):
    md = o.modifiers.new('R', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = vs
    md2 = o.modifiers.new('S', 'CORRECTIVE_SMOOTH'); md2.iterations = smooth_iter; md2.factor = fac; md2.use_only_smooth = True
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier='R'); bpy.ops.object.modifier_apply(modifier='S')
    for p in o.data.polygons: p.use_smooth = True

def cone(name, r1, r2, d, loc, rot, m):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=d, vertices=16, location=loc, rotation=rot)
    return finish(bpy.context.active_object, name, m, CD)

def tubev(name, pts, r, m):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object; o.data.materials.append(m); link(o, CD); return o

h = sphere('DR_Head', 0.35, HC, (1.02, 0.96, 0.97), skin, 48)
cheek = sphere('h2', 0.27, HC + Vector((0, -0.08, -0.1)), (1.05, 0.9, 0.8), skin, 32)
nose = sphere('h3', 0.03, HC + Vector((0, -0.335, -0.05)), (1, 0.8, 1), skin, 12)
ears = [sphere(f'h4{s}', 0.07, HC + Vector((s * 0.35, 0.02, -0.03)), (0.55, 0.9, 1.1), skin, 16) for s in (-1, 1)]
neck = cyl('h5', 0.09, 0.2, HC + Vector((0, 0.05, -0.36)), (0, 0, 0), skin, 16, CD)
head = join([h, cheek, nose, neck] + ears, 'DR_Head')
remesh(head, 0.012)

def ray(x, z):
    ok, loc, nor, _ = head.ray_cast(Vector((x, -2, z)) - head.location, Vector((0, 1, 0)))
    return loc + head.location, nor
iris = mat('MAT_BlockIris', hexc('5A3420'), 0.3)
for s in (-1, 1):
    nm = "L" if s < 0 else "R"
    p, n = ray(s * 0.135, HC.z - 0.03)
    q = Euler((0, 0, 0)).to_quaternion()
    rot = n.to_track_quat('-Y', 'Z').to_euler()
    for nmx, r, sc, mm, off in ((f'DR_Eye_White_{nm}', 0.072, (0.82, 0.3, 1.05), light, 0.0), (f'DR_Eye_Iris_{nm}', 0.06, (0.72, 0.3, 0.95), iris, 0.008), (f'DR_Eye_Pupil_{nm}', 0.032, (0.7, 0.3, 0.9), dark, 0.014)):
        e = sphere(nmx, r, (0, 0, 0), sc, mm, 24)
        e.rotation_euler = rot
        e.location = p - n * off * -1 + Vector((0, 0, -0.005 if 'Iris' in nmx else 0))
    hl = sphere(f'DR_Eye_Hi_{nm}', 0.018, (0, 0, 0), (1, 0.4, 1), light, 10)
    hl.rotation_euler = rot; hl.location = p + n * 0.018 + Vector((0.02, 0, 0.025))
    tubev(f'DR_Brow_{nm}', [p + Vector((-0.06, 0.0, 0.1)), p + Vector((0, -0.01, 0.12)), p + Vector((0.06, 0.0, 0.1))], 0.013, hairm)
pm, _ = ray(0, HC.z - 0.17)
tubev('DR_Mouth', [pm + Vector((-0.035, 0.0, 0.008)), pm + Vector((0, -0.006, -0.004)), pm + Vector((0.035, 0.0, 0.008))], 0.008, dark)

cap = sphere('hc', 0.375, HC + Vector((0, 0.035, 0.04)), (1.04, 1.0, 1.0), hairm, 48)
cut = box('cut', (1.2, 0.6, 0.6), HC + Vector((0, -0.42, -0.14)), None, CD)
md = cap.modifiers.new('B', 'BOOLEAN'); md.object = cut; md.operation = 'DIFFERENCE'; md.solver = 'EXACT'
bpy.context.view_layer.objects.active = cap; bpy.ops.object.modifier_apply(modifier='B'); bpy.data.objects.remove(cut, do_unlink=True)
parts = [cap]
def lock(name, pts, r0):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for i, (bp, p) in enumerate(zip(sp.bezier_points, pts)):
        bp.co = HC + Vector(p); bp.handle_left_type = bp.handle_right_type = 'AUTO'
        bp.radius = max(0.02, 1 - i / (len(pts) - 1)) ** 0.8
    cu.bevel_depth = r0; cu.bevel_resolution = 4; cu.resolution_u = 12; cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); o = bpy.context.active_object; o.data.materials.append(hairm); link(o, CD)
    parts.append(o)
L = [
 [(0, 0.0, 0.33), (0.0, 0.08, 0.46), (0.02, 0.22, 0.5)], 
 [(-0.1, 0.02, 0.32), (-0.14, 0.1, 0.44), (-0.2, 0.2, 0.46)],
 [(0.1, 0.02, 0.32), (0.15, 0.08, 0.43), (0.25, 0.14, 0.44)],
 [(0, 0.2, 0.25), (0, 0.33, 0.3), (0.0, 0.45, 0.26)],
 [(-0.18, 0.18, 0.2), (-0.26, 0.3, 0.22), (-0.36, 0.38, 0.2)],
 [(0.18, 0.18, 0.2), (0.27, 0.28, 0.2), (0.38, 0.32, 0.14)],
 [(-0.3, 0.05, 0.18), (-0.38, 0.06, 0.24), (-0.47, 0.05, 0.3)],
 [(0.3, 0.05, 0.18), (0.38, 0.08, 0.2), (0.46, 0.1, 0.22)],
 [(0, 0.3, 0.0), (0, 0.37, -0.15), (0.0, 0.32, -0.3)],
 [(-0.18, 0.27, 0.0), (-0.22, 0.32, -0.14), (-0.2, 0.28, -0.27)],
 [(0.18, 0.27, 0.0), (0.22, 0.32, -0.14), (0.2, 0.28, -0.27)],
 [(-0.31, 0.05, 0.05), (-0.36, 0.0, -0.08), (-0.33, -0.06, -0.2)],
 [(0.31, 0.05, 0.05), (0.36, 0.0, -0.08), (0.33, -0.06, -0.2)],
 [(-0.2, -0.24, 0.25), (-0.22, -0.34, 0.12), (-0.2, -0.36, -0.02)],
 [(-0.06, -0.27, 0.27), (-0.02, -0.38, 0.13), (0.06, -0.39, 0.0)],
 [(0.08, -0.26, 0.27), (0.14, -0.36, 0.14), (0.22, -0.37, 0.04)],
 [(0.22, -0.22, 0.24), (0.28, -0.3, 0.12), (0.33, -0.3, 0.0)],
]
for i, pts in enumerate(L):
    lock(f'lk{i}', pts, 0.13 if i < 8 else 0.11)
hair = join(parts, 'DR_Hair')
remesh(hair, 0.009, 10, 0.55)
tx = bpy.data.textures.new('strand', 'STUCCI'); tx.noise_scale = 0.08
dm = hair.modifiers.new('D', 'DISPLACE'); dm.texture = tx; dm.strength = 0.003; dm.texture_coords = 'GLOBAL'
bpy.context.view_layer.objects.active = hair; bpy.ops.object.modifier_apply(modifier='D')

tor = rbox_t = box('t', (0.46, 0.28, 0.34), (0, 0.27, 0.86), light, CD)
md = tor.modifiers.new('B', 'BEVEL'); md.width = 0.1; md.segments = 4
sh = [sphere(f'sh{s}', 0.1, (s * 0.24, 0.24, 0.98), (1, 1, 1), light, 16) for s in (-1, 1)]
arms = []
for s in (-1, 1):
    arms.append(tubev(f'a{s}', [(s * 0.25, 0.24, 0.97), (s * 0.31, 0.05, 0.84), (s * 0.2, -0.17, 0.92)], 0.065, light))
body = join([tor] + sh + arms, 'DR_Jacket')
remesh(body, 0.014)
for s, nm in ((-1, 'L'), (1, 'R')):
    g = sphere(f'DR_Glove_{nm}', 0.08, (s * 0.15, -0.22, 0.93), (1.05, 1.0, 0.85), light, 32)
    for p in g.data.polygons: p.use_smooth = True
bpy.ops.mesh.primitive_torus_add(major_radius=0.13, minor_radius=0.045, location=HC + Vector((0, 0.07, -0.33)), rotation=(math.radians(-12), 0, 0))
col_ = finish(bpy.context.active_object, 'DR_Collar', dark, CD); col_.scale = (1.25, 1.1, 0.8)
bpy.ops.object.transform_apply(scale=True)
for p in col_.data.polygons: p.use_smooth = True
tie = cone('DR_Scarf', 0.06, 0.0, 0.14, HC + Vector((0, -0.08, -0.45)), (math.radians(180), 0, 0), dark)

bpy.ops.wm.save_as_mainfile(filepath=OUT + 'pass4.blend')
for n, az, el in (('rear', 0, 8), ('rearL', -38, 14), ('front', -125, 10)):
    shoot('p4_' + n, az, el, dist=4.3, target=(0, 0.05, 0.62))
shoot('p4_face', 180, 5, dist=1.8, target=(0, 0, 1.2))
