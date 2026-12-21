import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
grey = mat('MAT_Block', (0.55, 0.55, 0.6), 0.6)
tire = mat('MAT_BlockTire', (0.12, 0.12, 0.14), 0.8)
skin = mat('MAT_BlockSkin', hexc('F4CFA6'), 0.6)
RY, FY = 0.675, -0.675
for sx, nm in ((-1, 'L'), (1, 'R')):
    cyl(f'SM_Wheel_Rear_{nm}', 0.265, 0.41, (sx * 0.70, RY, 0.265), (0, math.pi / 2, 0), tire)
    cyl(f'SM_Wheel_Front_{nm}', 0.245, 0.32, (sx * 0.68, FY, 0.25), (0, math.pi / 2, 0), tire)
box('SM_Body_Rear', (1.0, 1.2, 0.40), (0, 0.45, 0.42), grey)
box('SM_Body_Nose', (0.78, 1.3, 0.26), (0, -0.65, 0.33), grey)
box('SM_Splitter', (1.15, 0.22, 0.07), (0, -1.38, 0.17), grey)
box('SM_Seat', (0.5, 0.4, 0.3), (0, 0.35, 0.72), tire)
box('SM_Wing_Main', (1.34, 0.3, 0.05), (0, 0.98, 0.94), grey)
for sx in (-1, 1):
    box('SM_Wing_Strut', (0.05, 0.1, 0.4), (sx * 0.265, 0.92, 0.75), tire)
    box('SM_Wing_Plate', (0.04, 0.3, 0.27), (sx * 0.67, 0.98, 0.85), grey)
box('DR_Torso', (0.5, 0.34, 0.42), (0, 0.32, 0.98), skin, 'COL_Driver')
sphere('DR_Head', 0.36, (0, 0.18, 1.33), (1, 0.95, 1.0), skin)
box('DR_Arms', (0.62, 0.5, 0.12), (0, -0.1, 0.95), skin, 'COL_Driver')
world_light()
bpy.ops.wm.save_as_mainfile(filepath=OUT + 'pass1.blend')
for n, az, el in (('rear', 0, 8), ('rearL', -38, 14), ('front', -140, 14)):
    shoot('p1_' + n, az, el, dist=4.3, target=(0, 0.05, 0.62))
