import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from karakter import VIEWS, CAM
bpy.ops.wm.open_mainfile(filepath=OUT + 'k2.blend')
O = bpy.data.objects
grey = bpy.data.materials['MAT_Block']; dark = bpy.data.materials['MAT_BlockDark']; light = bpy.data.materials['MAT_BlockLight']
RY, FY = 0.58, -0.6

for sx, nm in ((-1, 'L'), (1, 'R')):
    f = O[f'SM_Fender_{nm}']
    c = box('cut', (0.26, 0.2, 0.12), (sx * 0.38, -0.96, 0.33), None, 'COL_Kart', (math.radians(-15), 0, sx * math.radians(-12)))
    boolean(f, c)
    nose = O['SM_Nose']
    boolean(nose, box('cut', (0.3, 0.12, 0.13), (sx * 0.3, -0.98, 0.29), None, 'COL_Kart', (0, 0, sx * math.radians(-10))))
    rbox(f'SM_Headlight_Frame_{nm}', (0.31, 0.05, 0.14), (sx * 0.3, -0.925, 0.29), dark, None, w=0.02, lv=0, rot=(0, 0, sx * math.radians(-10)))
    rbox(f'SM_Headlight_{nm}', (0.26, 0.04, 0.1), (sx * 0.3, -0.945, 0.295), light, None, w=0.025, lv=1, rot=(0, 0, sx * math.radians(-10)))
    rbox(f'SM_Splitter_Fin_{nm}', (0.04, 0.2, 0.08), (sx * 0.54, -0.98, 0.14), grey, None, w=0.015, lv=0)
    rbox(f'SM_Side_Badge_{nm}', (0.02, 0.32, 0.22), (sx * 0.62, 0.25, 0.4), light, None, w=0.02, lv=1)
    bpy.ops.object.text_add(location=(sx * 0.637, 0.25, 0.31), rotation=(math.pi / 2, 0, sx * math.pi / 2))
    t = bpy.context.active_object; t.data.body = 'R'; t.data.size = 0.22; t.data.align_x = 'CENTER'; t.data.extrude = 0.008
    bpy.ops.object.convert(target='MESH'); finish(t, f'SM_Side_R_{nm}', grey, 'COL_Kart')
    rbox(f'SM_Taillight_{nm}', (0.26, 0.04, 0.1), (sx * 0.28, 0.985, 0.6), light, None, w=0.02, lv=1)
    pl = O[f'SM_Wing_Plate_{nm}']
    c = box('cut', (0.08, 0.1, 0.12), (sx * 0.62, 0.66, 1.06), None)
    boolean(pl, c)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.105, depth=0.3, vertices=32, end_fill_type='NOTHING', location=(sx * 0.13, 0.96, 0.3), rotation=(math.pi / 2, 0, 0))
    ex = finish(bpy.context.active_object, f'SM_Exhaust_{nm}', light, 'COL_Kart')
    so = ex.modifiers.new('Solid', 'SOLIDIFY'); so.thickness = 0.02; so.offset = -1
    bevel(ex, 0.006, 2, 30)
    for p in ex.data.polygons: p.use_smooth = True
    cyl(f'SM_Exhaust_Inner_{nm}', 0.085, 0.2, (sx * 0.13, 0.92, 0.3), (math.pi / 2, 0, 0), dark, 24)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.105, minor_radius=0.018, location=(sx * 0.13, 1.11, 0.3), rotation=(math.pi / 2, 0, 0))
    finish(bpy.context.active_object, f'SM_Exhaust_Tip_{nm}', light, 'COL_Kart')
    for pos, yy, rr, ww, xx in (('Rear', RY, 0.3, 0.38, 0.75), ('Front', FY, 0.28, 0.3, 0.7)):
        tire = O[f'SM_Tire_{pos}_{nm}']
        c = cyl('cut', rr * 0.62, 0.12, (sx * (xx + ww / 2), yy, rr), (0, math.pi / 2, 0), None, 32)
        boolean(tire, c)
        rim = cyl(f'SM_Rim_{pos}_{nm}', rr * 0.62, ww * 0.9, (sx * xx, yy, rr), (0, math.pi / 2, 0), grey, 32)
        bevel(rim, 0.015, 2, 30)
        cyl(f'SM_Rim_Dish_{pos}_{nm}', rr * 0.48, 0.02, (sx * (xx + ww * 0.36), yy, rr), (0, math.pi / 2, 0), dark, 32)
        cyl(f'SM_HubCap_{pos}_{nm}', rr * 0.18, 0.06, (sx * (xx + ww * 0.38), yy, rr), (0, math.pi / 2, 0), dark, 16)

rbox('SM_Taillight_Center', (0.16, 0.04, 0.07), (0, 0.985, 0.6), light, None, w=0.015, lv=1)
rbox('SM_Engine_Block', (0.5, 0.2, 0.2), (0, 0.95, 0.27), grey, None, w=0.03, lv=0)
rbox('SM_Badge_Plate', (0.32, 0.03, 0.3), (0, -0.9, 0.53), light, None, w=0.06, lv=1, rot=(math.radians(-52), 0, 0))
bpy.ops.object.text_add(location=(0, -0.981, 0.495), rotation=(math.radians(38), 0, 0))
t = bpy.context.active_object; t.data.body = 'R'; t.data.size = 0.24; t.data.align_x = 'CENTER'; t.data.extrude = 0.008
t.rotation_euler = (math.radians(38), 0, 0)
bpy.ops.object.convert(target='MESH'); finish(t, 'SM_Nose_R', grey, 'COL_Kart')
rbox('SM_Grille', (0.34, 0.03, 0.06), (0, -0.99, 0.2), dark, None, w=0.01, lv=0)

st = O['SM_Seat']
boolean(st, box('cut', (0.38, 0.3, 0.4), (0, 0.38, 0.78)))
cyl('SM_Steering_Hub', 0.05, 0.05, (0, -0.24, 0.92), (math.radians(40), 0, 0), dark, 16)
tubev('SM_Steering_Column', [(0, -0.24, 0.92), (0, -0.45, 0.72)], 0.03, dark)
for sx in (-1, 1):
    tubev(f'SM_Steering_Spoke_{sx}', [(0, -0.24, 0.92), (sx * 0.19, -0.24, 0.92)], 0.02, dark)
bpy.ops.wm.save_as_mainfile(filepath=OUT + 'k3.blend')
for v, az, el in VIEWS:
    shoot(f'k3_pink_{v}', az, el, **CAM)
