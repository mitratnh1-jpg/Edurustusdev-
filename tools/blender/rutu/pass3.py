import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
bpy.ops.wm.open_mainfile(filepath=OUT + 'pass2.blend')
O = bpy.data.objects
grey = bpy.data.materials['MAT_Block']; dark = bpy.data.materials['MAT_BlockDark']
light = mat('MAT_BlockLight', (0.8, 0.8, 0.82), 0.4)

def boolean(o, cutter, op='DIFFERENCE'):
    md = o.modifiers.new('Bool', 'BOOLEAN'); md.operation = op; md.object = cutter; md.solver = 'EXACT'
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_move_to_index(modifier='Bool', index=0)
    bpy.ops.object.modifier_apply(modifier='Bool')
    bpy.data.objects.remove(cutter, do_unlink=True)

def tube(name, pts, r, m, cname='COL_Kart', res=8):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    cu.bevel_depth = r; cu.bevel_resolution = 3; cu.resolution_u = res
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object; o.data.materials.append(m); link(o, cname)
    for p in o.data.polygons: p.use_smooth = True
    return o

for nm in ('L', 'R'):
    ex = O[f'SM_Exhaust_{nm}']
    x, y, z = ex.location
    bpy.data.objects.remove(ex, do_unlink=True)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.12, depth=0.38, vertices=32, end_fill_type='NOTHING', location=(x, y, z), rotation=(math.pi / 2, 0, 0))
    ex = finish(bpy.context.active_object, f'SM_Exhaust_{nm}', grey, 'COL_Kart')
    so = ex.modifiers.new('Solid', 'SOLIDIFY'); so.thickness = 0.022; so.offset = -1
    bevel(ex, 0.006, 2, 30)
    for p in ex.data.polygons: p.use_smooth = True
    cyl(f'SM_Exhaust_Inner_{nm}', 0.098, 0.3, (x, y - 0.04, z), (math.pi / 2, 0, 0), dark, 24)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.12, minor_radius=0.028, location=(x, y + 0.19, z), rotation=(math.pi / 2, 0, 0))
    finish(bpy.context.active_object, f'SM_Exhaust_Tip_{nm}', light, 'COL_Kart')
    cyl(f'SM_Exhaust_Glow_{nm}', 0.097, 0.01, (x, y + 0.115, z), (math.pi / 2, 0, 0), light, 24)
    O[f'SM_Taillight_{nm}'].modifiers.new('B', 'BEVEL').width = 0.025

sx_list = ((-1, 'L'), (1, 'R'))
box('SM_Tail_Panel', (0.26, 0.05, 0.12), (0, 0.925, 0.48), light)
O['SM_Tail_Panel'].modifiers.new('B', 'BEVEL').width = 0.02
p = box('SM_Plate', (0.2, 0.03, 0.13), (0, 0.985, 0.27), light)
p.modifiers.new('B', 'BEVEL').width = 0.015
bpy.ops.object.text_add(location=(0, 1.002, 0.215), rotation=(math.pi / 2, 0, math.pi))
t = bpy.context.active_object; t.data.body = 'R'; t.data.size = 0.13; t.data.align_x = 'CENTER'; t.data.extrude = 0.006
bpy.ops.object.convert(target='MESH'); finish(t, 'SM_Plate_R', dark, 'COL_Kart')
d = box('SM_Diffuser', (0.92, 0.18, 0.07), (0, 0.9, 0.12), dark)
d.modifiers.new('B', 'BEVEL').width = 0.02
for i in range(-2, 3):
    box(f'SM_Diffuser_Fin_{i}', (0.025, 0.16, 0.1), (i * 0.18, 0.97, 0.1), dark)

for sx, nm in sx_list:
    pts = []
    for k in range(60):
        a = k / 59 * 6 * 2 * math.pi
        pts.append((sx * 0.5 + 0.045 * math.cos(a), 0.78 + 0.045 * math.sin(a), 0.18 + 0.2 * k / 59))
    cu = bpy.data.curves.new('sp', 'CURVE'); cu.dimensions = '3D'
    s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
    for q, pt in zip(s.points, pts): q.co = (*pt, 1)
    cu.bevel_depth = 0.01
    o = bpy.data.objects.new(f'SM_Spring_{nm}', cu); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH')
    bpy.context.active_object.data.materials.append(grey); link(bpy.context.active_object, 'COL_Kart')
    bpy.data.objects.remove(O[f'SM_Wing_Strut_{nm}'], do_unlink=True)
    tube(f'SM_Wing_Strut_{nm}', [(sx * 0.265, 0.62, 0.6), (sx * 0.265, 0.62, 0.78), (sx * 0.265, 0.8, 0.93)], 0.028, dark)
    tube(f'SM_Arm_Front_{nm}', [(sx * 0.25, -0.62, 0.28), (sx * 0.55, -0.65, 0.25)], 0.025, dark)
    pl = O[f'SM_Wing_Plate_{nm}']
    for v in pl.data.vertices:
        if v.co.z > 0.92: v.co.y -= 0.12
        if v.co.y < 0.86: v.co.z += 0.03
    yp = box(f'SM_Side_Stripe_{nm}', (0.02, 0.55, 0.07), (sx * 0.493, 0.3, 0.5), light)
    yp.modifiers.new('B', 'BEVEL').width = 0.01

wt = box('SM_Wing_Top', (1.2, 0.18, 0.02), (0, 0.84, 0.975), light, rot=(math.radians(-10), 0, 0))
wt.modifiers.new('B', 'BEVEL').width = 0.008

bpy.data.objects.remove(O['SM_Steering'], do_unlink=True)
bpy.ops.mesh.primitive_torus_add(major_radius=0.13, minor_radius=0.022, location=(0, -0.2, 0.9), rotation=(math.radians(65), 0, 0))
finish(bpy.context.active_object, 'SM_Steering', dark, 'COL_Kart')
cyl('SM_Steering_Hub', 0.04, 0.05, (0, -0.2, 0.9), (math.radians(65), 0, 0), grey, 16)
tube('SM_Steering_Column', [(0, -0.2, 0.9), (0, -0.35, 0.72)], 0.025, dark)

st = O['SM_Seat']
c = box('cut', (0.4, 0.3, 0.4), (0, 0.28, 0.76))
boolean(st, c)
rbox_parts = box('SM_Headrest', (0.36, 0.1, 0.14), (0, 0.5, 0.88), dark)
rbox_parts.modifiers.new('B', 'BEVEL').width = 0.04

for o in [x for x in O if x.name.startswith('SM_Tire_')]:
    md = o.modifiers.new('Sub', 'SUBSURF'); md.levels = 1; md.render_levels = 1
for o in [x for x in O if x.name.startswith('SM_Rim_')]:
    x, y, z = o.location
    for sgn in (-1, 1):
        cyl(o.name.replace('Rim', 'HubCap') + ('a' if sgn < 0 else 'b'), 0.05, 0.03, (x + sgn * (o.dimensions.x / 2 + 0.005), y, z), (0, math.pi / 2, 0), grey, 16)

bpy.ops.wm.save_as_mainfile(filepath=OUT + 'pass3.blend')
for n, az, el in (('rear', 0, 8), ('rearL', -38, 14), ('front', -125, 10)):
    shoot('p3_' + n, az, el, dist=4.3, target=(0, 0.05, 0.62))
