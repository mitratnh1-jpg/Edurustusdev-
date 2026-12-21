import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from karakter import nama
C = nama()
bpy.ops.wm.open_mainfile(filepath=OUT + f'k5_{C}.blend')
TRANSPARENT[0] = True
for v, az, el in (('front', 180, 10), ('f34', 145, 16), ('rear', -35, 20), ('side', 90, 8)):
    shoot(f'final_{C}_{v}', az, el, dist=6.6, target=(0, 0.0, 0.95), lens=80, res=(1000, 1000))
bpy.context.scene.eevee.taa_render_samples = 24
for i in range(36):
    shoot(f'tt_{C}_%02d' % i, i * 10, 12, dist=7.0, target=(0, 0.0, 0.95), lens=80, res=(440, 440))
