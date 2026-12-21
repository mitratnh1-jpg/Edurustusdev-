import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
grey = mat('MAT_Block', (0.55, 0.55, 0.6), 0.6)
dark = mat('MAT_BlockDark', (0.12, 0.12, 0.14), 0.8)
skin = mat('MAT_BlockSkin', hexc('F4CFA6'), 0.6)

def shape_verts(o, fn):
    me = o.data
    bm = bmesh.new(); bm.from_mesh(me)
    for v in bm.verts:
        v.co = Vector(fn(v.co.copy()))
    bm.to_mesh(me); bm.free()

def sub(o, lv=2):
    m = o.modifiers.new('Sub', 'SUBSURF'); m.levels = lv; m.render_levels = lv
    for p in o.data.polygons: p.use_smooth = True

def rbox(name, size, loc, m, fn=None, w=0.07, cname='COL_Kart', lv=2, rot=(0, 0, 0)):
    o = box(name, size, loc, m, cname, rot)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True)
    bm.to_mesh(o.data); bm.free()
    if fn: shape_verts(o, fn)
    bevel(o, w, 3, 30)
    sub(o, lv)
    return o

RY, FY = 0.55, -0.6

def tub(c):
    x, y, z = c
    if y > 0.4:
        t = min(1, (y - 0.4) / 0.65)
        z -= 0.10 * t * t
        x *= 1 - 0.08 * t
    if y < 0.0:
        t = min(1, -y / 1.2)
        x *= 1 - 0.38 * t
        z -= 0.10 * t
    return (x, y, z)
def tub2(c):
    x, y, z = c
    if y > 0.35:
        t = min(1, (y - 0.35) / 0.55)
        z -= 0.08 * t * t
    if y < -0.1:
        t = min(1, (-y - 0.1) / 0.75)
        x *= 1 - 0.35 * t
        z -= 0.12 * t * t
    return (x, y, z)
rbox('SM_Body_Tub', (0.98, 1.75, 0.40), (0, 0.03, 0.42), grey, tub2, w=0.12)
rbox('SM_Cowl', (0.66, 0.42, 0.30), (0, -0.33, 0.66), grey, lambda c: (c[0] * (1 - 0.25 * max(0, c[2] - 0.66) / 0.15), c[1], c[2]), w=0.12)
for sx, nm in ((-1, 'L'), (1, 'R')):
    rbox(f'SM_Sidepod_{nm}', (0.26, 0.75, 0.2), (sx * 0.36, 0.12, 0.62), grey, None, w=0.1)

def nose(c):
    x, y, z = c
    t = (y + 0.5) / 0.5
    x *= 1 - 0.0 * t
    return (x, y, z)
rbox('SM_Nose_Cap', (0.6, 0.35, 0.22), (0, -0.88, 0.30), grey, None, w=0.1)

bpy.ops.mesh.primitive_torus_add(major_radius=0.5, minor_radius=0.085, major_segments=40, minor_segments=12, location=(0, -0.62, 0.2))
sp = bpy.context.active_object
sp.scale = (1.3, 1.0, 1.0)
bpy.ops.object.transform_apply(scale=True)
bm = bmesh.new(); bm.from_mesh(sp.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > -0.62 - 0.2], context='VERTS')
bm.to_mesh(sp.data); bm.free()
finish(sp, 'SM_Front_Bumper', grey, 'COL_Kart')
for p in sp.data.polygons: p.use_smooth = True

def tyre(name, r, wd, loc, m):
    o = cyl(name, r, wd, loc, (0, math.pi / 2, 0), m, 32)
    bm = bmesh.new(); bm.from_mesh(o.data)
    for f in bm.faces:
        if abs(f.normal.x) > 0.9: pass
    bm.to_mesh(o.data); bm.free()
    bevel(o, 0.07, 4, 30)
    for p in o.data.polygons: p.use_smooth = True
    return o
for sx, nm in ((-1, 'L'), (1, 'R')):
    tyre(f'SM_Tire_Rear_{nm}', 0.265, 0.40, (sx * 0.70, RY, 0.265), dark)
    tyre(f'SM_Tire_Front_{nm}', 0.245, 0.30, (sx * 0.66, FY - 0.05, 0.245), dark)
    for yy, rr, ww, tag in ((RY, 0.13, 0.42, 'Rear'), (FY - 0.05, 0.12, 0.32, 'Front')):
        cyl(f'SM_Rim_{tag}_{nm}', rr, ww, (sx * (0.70 if tag == 'Rear' else 0.66), yy, 0.265 if tag == 'Rear' else 0.245), (0, math.pi / 2, 0), dark, 24)

for sx, nm in ((-1, 'L'), (1, 'R')):
    o = cyl(f'SM_Exhaust_{nm}', 0.12, 0.38, (sx * 0.265, 0.95, 0.26), (math.pi / 2, 0, 0), grey, 28)
    bevel(o, 0.02, 2, 30)
    for p in o.data.polygons: p.use_smooth = True
    box(f'SM_Taillight_{nm}', (0.30, 0.06, 0.15), (sx * 0.31, 0.92, 0.45), grey, 'COL_Kart')

w = rbox('SM_Wing_Main', (1.3, 0.34, 0.05), (0, 0.86, 0.94), grey, None, w=0.02, lv=1, rot=(math.radians(-10), 0, 0))
for sx, nm in ((-1, 'L'), (1, 'R')):
    rbox(f'SM_Wing_Plate_{nm}', (0.05, 0.42, 0.30), (sx * 0.67, 0.86, 0.92), grey, None, w=0.02, lv=1)
    st = cyl(f'SM_Wing_Strut_{nm}', 0.025, 0.42, (sx * 0.265, 0.78, 0.76), (math.radians(10), 0, 0), dark, 10)
rbox('SM_Seat', (0.5, 0.28, 0.4), (0, 0.38, 0.66), dark, None, w=0.06)
sw = cyl('SM_Steering', 0.12, 0.03, (0, -0.2, 0.9), (math.radians(65), 0, 0), dark, 24)

cd = 'COL_Driver'
sphere('DR_Head', 0.36, (0, 0.02, 1.32), (1, 0.95, 0.98), skin, 32)
sphere('DR_Hair_Back', 0.39, (0, 0.1, 1.38), (1.0, 0.95, 0.95), dark, 32)
sphere('DR_Hair_Top', 0.30, (0, -0.04, 1.58), (1.0, 1.0, 0.55), dark, 24)
for sx in (-1, 1):
    sphere(f'DR_Ear_{sx}', 0.07, (sx * 0.355, 0.03, 1.29), (0.5, 1, 1), skin, 12)
t = rbox('DR_Torso', (0.48, 0.30, 0.36), (0, 0.28, 0.86), skin, None, w=0.08, cname=cd)
for sx, nm in ((-1, 'L'), (1, 'R')):
    ar = cyl(f'DR_Arm_{nm}', 0.065, 0.55, (sx * 0.25, 0.04, 0.9), (math.radians(80), math.radians(sx * 10), 0), skin, 12, cd)
    for p in ar.data.polygons: p.use_smooth = True
    sphere(f'DR_Hand_{nm}', 0.075, (sx * 0.16, -0.24, 0.92), (1, 1, 0.9), skin, 12)
world_light()
bpy.ops.wm.save_as_mainfile(filepath=OUT + 'pass2.blend')
for n, az, el in (('rear', 0, 8), ('rearL', -38, 14), ('front', -140, 14)):
    shoot('p2_' + n, az, el, dist=4.3, target=(0, 0.05, 0.62))
