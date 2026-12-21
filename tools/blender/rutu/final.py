import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
bpy.ops.wm.open_mainfile(filepath=OUT + 'pass5.blend')
TRANSPARENT[0] = True
for n, az, el in (('rear', 0, 8), ('rearL', -38, 14), ('front', -140, 12), ('front2', 150, 12)):
    shoot('final_' + n, az, el, dist=4.3, target=(0, 0.05, 0.62), res=(1254, 1174))
bpy.context.scene.eevee.taa_render_samples = 24
for i in range(36):
    shoot('tt_%02d' % i, i * 10, 12, dist=4.6, target=(0, 0.05, 0.62), res=(480, 450))
