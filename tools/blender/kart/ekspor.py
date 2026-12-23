import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from alat import *
import buat

for kart in os.environ.get('KART', ','.join(WARNA)).split(','):
    buat.rakit(kart)
    buat.siluet()
    print('KART', kart, segitiga())
    bpy.ops.export_scene.gltf(filepath=OUT + f'rutu_{kart}.glb', export_format='GLB', export_apply=True, export_lights=False, export_cameras=False)
