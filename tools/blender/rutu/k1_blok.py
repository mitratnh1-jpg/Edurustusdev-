import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from karakter import VIEWS, CAM
reset()
grey = mat('MAT_Block', (0.55, 0.55, 0.6), 0.6)
dark = mat('MAT_BlockDark', (0.12, 0.12, 0.14), 0.8)
skin = mat('MAT_BlockSkin', hexc('F6CFA8'), 0.6)
RY, FY = 0.6, -0.62
for sx, nm in ((-1, 'L'), (1, 'R')):
    cyl(f'SM_Tire_Rear_{nm}', 0.3, 0.38, (sx * 0.74, RY, 0.3), (0, math.pi / 2, 0), dark)
    cyl(f'SM_Tire_Front_{nm}', 0.27, 0.3, (sx * 0.7, FY, 0.27), (0, math.pi / 2, 0), dark)
box('SM_Tub', (0.95, 1.45, 0.4), (0, 0.22, 0.35), grey)
box('SM_Nose', (0.9, 0.65, 0.3), (0, -0.82, 0.3), grey)
box('SM_Spine', (0.32, 0.5, 0.35), (0, -0.45, 0.55), grey)
box('SM_Splitter', (1.25, 0.18, 0.06), (0, -1.15, 0.12), grey)
for sx, nm in ((-1, 'L'), (1, 'R')):
    box(f'SM_Sidepod_{nm}', (0.2, 1.0, 0.36), (sx * 0.52, 0.25, 0.32), grey)
    box(f'SM_Wing_Plate_{nm}', (0.13, 0.36, 0.24), (sx * 0.62, 0.92, 1.08), grey)
box('SM_Wing_Main', (1.2, 0.3, 0.06), (0, 0.92, 1.06), grey)
box('SM_Seat', (0.5, 0.25, 0.45), (0, 0.42, 0.65), dark)
cd = 'COL_Driver'
sphere('DR_Head', 0.45, (0, 0.12, 1.42), (1, 0.95, 0.98), skin)
box('DR_Torso', (0.46, 0.28, 0.42), (0, 0.24, 0.82), skin, cd)
box('DR_Legs', (0.36, 0.55, 0.16), (0, -0.05, 0.55), skin, cd)
world_light()
bpy.ops.wm.save_as_mainfile(filepath=OUT + 'k1.blend')
for v, az, el in VIEWS:
    shoot(f'k1_pink_{v}', az, el, **CAM)
