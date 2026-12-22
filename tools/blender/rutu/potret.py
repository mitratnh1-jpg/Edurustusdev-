import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from karakter import nama
C = nama()
HIJAU = {'body': '7cc242', 'fender': '7cc242', 'sidepod': '7cc242', 'tail': '7cc242', 'wing': '7cc242', 'spine': 'e2479c',
         'band': 'e2479c', 'plate_band': 'e2479c', 'rim': 'f2c230', 'letter': '4c9a1c'}
bpy.ops.wm.open_mainfile(filepath=OUT + f'k5_{C}.blend')
akhir = C
if os.environ.get('RUTU_HIJAU'):
    akhir = 'hijau'
    for k, v in HIJAU.items():
        bpy.data.materials[f'MAT_{C}_{k}'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*hexc(v), 1)
TRANSPARENT[0] = True
bpy.context.scene.eevee.taa_render_samples = 32
shoot(f'potret_{akhir}', 168, 8, dist=6.0, target=(0, 0.1, 1.12), lens=80, res=(320, 320))
