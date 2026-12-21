import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
bpy.ops.import_scene.gltf(filepath=OUT + sys.argv[-1] + '.glb')
for o in bpy.data.objects: print('IMP', o.name, o.type, tuple(round(v, 3) for v in o.matrix_world.translation))
mn = Vector((9, 9, 9)); mx = Vector((-9, -9, -9))
for o in bpy.data.objects:
    if o.type == 'MESH':
        for v in o.bound_box:
            w = o.matrix_world @ Vector(v); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
print('BBOX', tuple(round(v, 3) for v in mn), tuple(round(v, 3) for v in mx))
s = bpy.context.scene
s.view_settings.view_transform = 'Filmic'; s.view_settings.look = 'Medium High Contrast'
s.eevee.use_gtao = True; s.eevee.use_soft_shadows = True; s.eevee.use_bloom = True; s.eevee.bloom_intensity = 0.06; s.eevee.bloom_threshold = 1.2
world_light(0.55)
for n in ('LGT_Key', 'LGT_Fill', 'LGT_Rim'): bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
def area(name, e, loc, size, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = e; l.size = size; l.color = color
    o = bpy.data.objects.new(name, l); o.location = loc
    o.rotation_euler = (Vector((0, 0, 0.6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
area('K', 520, (-3, -3, 4.5), 4, (1, 0.96, 0.9)); area('F', 160, (3.5, 2, 2.5), 4, (0.9, 0.94, 1)); area('R', 380, (0, 4, 3), 3)
TRANSPARENT[0] = True
tag = sys.argv[-1]
for n, az, el in (('rear', 0, 8), ('rearL', -38, 14), ('front', -125, 10), ('hero', -150, 18)):
    shoot(f'{tag}_{n}', az, el, dist=4.3, target=(0, 0.05, 0.62))
