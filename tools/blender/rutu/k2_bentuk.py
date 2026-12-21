import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from karakter import VIEWS, CAM
reset()
grey = mat('MAT_Block', (0.55, 0.55, 0.6), 0.6)
dark = mat('MAT_BlockDark', (0.12, 0.12, 0.14), 0.8)
skin = mat('MAT_BlockSkin', hexc('F6CFA8'), 0.6)
white = mat('MAT_BlockLight', (0.85, 0.85, 0.87), 0.5)
RY, FY = 0.58, -0.6

def lerp(a, b, t): return a + (b - a) * max(0, min(1, t))

def tub(c):
    x, y, z = c
    if y > 0.6:
        z += 0.12 * (z - 0.2) / 0.34 * lerp(0, 1, (y - 0.6) / 0.4)
    return (x, y, z)
rbox('SM_Tub', (0.92, 1.3, 0.34), (0, 0.2, 0.37), grey, tub, w=0.06)

def nose(c):
    x, y, z = c
    t = (-y - 0.45) / 0.5
    x *= lerp(1.0, 0.86, t)
    return (x, y, z)
rbox('SM_Nose', (0.98, 0.52, 0.26), (0, -0.71, 0.24), grey, nose, w=0.05)

def spine(c):
    x, y, z = c
    t = (y + 0.97) / 0.67
    top = lerp(0.5, 0.8, t)
    if z > 0.4: z = 0.4 + (z - 0.4) / 0.2 * (top - 0.4)
    return (x, y, z)
rbox('SM_Spine', (0.44, 0.67, 0.4), (0, -0.635, 0.4), grey, spine, w=0.05)

for sx, nm in ((-1, 'L'), (1, 'R')):
    def pod(c, sx=sx):
        x, y, z = c
        t = (-y - 0.5) / 0.45
        if z > 0.3: z = 0.3 + (z - 0.3) * lerp(1.0, 0.55, t)
        if y < -0.8: x = x * 0.96
        return (x, y, z)
    rbox(f'SM_Fender_{nm}', (0.3, 0.45, 0.32), (sx * 0.36, -0.73, 0.36), grey, pod, w=0.05)
    def side(c):
        x, y, z = c
        t = (0.7 - y) / 1.0
        if z > 0.35: z = 0.35 + (z - 0.35) * lerp(1.0, 0.6, t)
        return (x, y, z)
    rbox(f'SM_Sidepod_{nm}', (0.22, 1.0, 0.42), (sx * 0.5, 0.2, 0.33), grey, side, w=0.05)
    rbox(f'SM_Wing_Plate_{nm}', (0.13, 0.42, 0.28), (sx * 0.62, 0.88, 1.06), grey,
         lambda c: (c[0], c[1] + (0.08 if c[2] < 1.05 else 0), c[2] + (0.05 if c[1] > 0.95 else 0)), w=0.03, lv=1)
    rbox(f'SM_Wing_Strut_{nm}', (0.05, 0.14, 0.42), (sx * 0.2, 0.86, 0.86), dark, None, w=0.015, lv=0)

rbox('SM_Splitter', (1.1, 0.24, 0.06), (0, -0.98, 0.1), grey, lambda c: (c[0], c[1] + 0.06 * (abs(c[0]) / 0.55) ** 2, c[2]), w=0.02, lv=1)
rbox('SM_Tail', (0.92, 0.24, 0.5), (0, 0.86, 0.5), grey, None, w=0.05)
rbox('SM_Wing_Main', (1.14, 0.38, 0.09), (0, 0.88, 1.06), grey, None, w=0.02, lv=1, rot=(math.radians(-8), 0, 0))
rbox('SM_Seat', (0.46, 0.24, 0.5), (0, 0.48, 0.66), dark, None, w=0.06)

def tyre(name, r, wd, loc):
    o = cyl(name, r, wd, loc, (0, math.pi / 2, 0), dark, 32)
    bevel(o, 0.08, 4, 30)
    for p in o.data.polygons: p.use_smooth = True
for sx, nm in ((-1, 'L'), (1, 'R')):
    tyre(f'SM_Tire_Rear_{nm}', 0.3, 0.38, (sx * 0.75, RY, 0.3))
    tyre(f'SM_Tire_Front_{nm}', 0.28, 0.3, (sx * 0.7, FY, 0.28))
bpy.ops.mesh.primitive_torus_add(major_radius=0.2, minor_radius=0.03, location=(0, -0.24, 0.92), rotation=(math.radians(40), 0, 0))
finish(bpy.context.active_object, 'SM_Steering', dark, 'COL_Kart')

cd = 'COL_Driver'
sphere('DR_Head', 0.45, (0, 0.14, 1.44), (1, 0.95, 0.97), skin, 32)
rbox('DR_Torso', (0.46, 0.28, 0.42), (0, 0.27, 0.8), white, None, w=0.1, cname=cd)
for sx, nm in ((-1, 'L'), (1, 'R')):
    tubev(f'DR_Thigh_{nm}', [(sx * 0.12, 0.3, 0.52), (sx * 0.13, -0.15, 0.6)], 0.1, white, cd)
    tubev(f'DR_Arm_{nm}', [(sx * 0.25, 0.25, 0.97), (sx * 0.31, 0.02, 0.8), (sx * 0.17, -0.25, 0.92)], 0.06, skin, cd)
world_light()
bpy.ops.wm.save_as_mainfile(filepath=OUT + 'k2.blend')
for v, az, el in VIEWS:
    shoot(f'k2_pink_{v}', az, el, **CAM)
