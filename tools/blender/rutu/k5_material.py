import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from karakter import VIEWS, CAM, WARNA, nama
C = nama(); W = WARNA[C]
bpy.ops.wm.open_mainfile(filepath=OUT + f'k4_{C}.blend')
O = bpy.data.objects
M = {k: mat(f'MAT_{C}_{k}', hexc(v), 0.35) for k, v in W.items()}
M['tire'] = mat('MAT_Tire', hexc('2A2A30'), 0.85)
M['dark'] = mat('MAT_Trim_Black', hexc('1E1E24'), 0.5)
M['chrome'] = mat('MAT_Chrome', hexc('D8D8E0'), 0.15, 1.0)
M['metal'] = mat('MAT_Metal', hexc('6A6A75'), 0.35, 0.8)
M['head'] = mat('MAT_Headlight', hexc('FFFFFF'), 0.2, 0, hexc('EAF4FF'))
M['red'] = mat('MAT_Taillight', hexc('D0201A'), 0.25, 0, hexc('FF1810'))
M['amber'] = mat('MAT_Taillight_Amber', hexc('F08A1A'), 0.25, 0, hexc('FF9A20'))
M['head'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.5
M['red'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.5
M['amber'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.0

def setm(o, m):
    o.data.materials.clear(); o.data.materials.append(m)

def overlay(src, name, m, sc, off=(0, 0, 0)):
    o = src.copy(); o.data = src.data.copy(); o.name = name
    for md in list(o.modifiers): pass
    col('COL_Kart').objects.link(o)
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    c = sum(vs, Vector()) / len(vs)
    inv = o.matrix_world.inverted()
    for v in o.data.vertices:
        w = o.matrix_world @ v.co
        d = w - c
        v.co = inv @ (c + Vector((d.x * sc[0], d.y * sc[1], d.z * sc[2])) + Vector(off))
    setm(o, m); return o

rules = [('SM_Tub', 'body'), ('SM_Nose_R', 'letter'), ('SM_Nose', 'body'), ('SM_Spine', 'spine'), ('SM_Fender', 'fender'), ('SM_Splitter', 'splitter'),
 ('SM_Sidepod', 'sidepod'), ('SM_Side_Badge', 'badge'), ('SM_Side_R', 'letter'), ('SM_Taillight_Center', 'amber'), ('SM_Taillight', 'red'), ('SM_Tail', 'tail'),
 ('SM_Wing_Main', 'wing'), ('SM_Wing_Plate', 'plate'), ('SM_Wing_Strut', 'dark'), ('SM_Seat', 'dark'), ('SM_Steering', 'dark'),
 ('SM_Tire', 'tire'), ('SM_Rim_Dish', 'dark'), ('SM_Rim', 'rim'), ('SM_HubCap', 'metal'), ('SM_Exhaust_Inner', 'dark'), ('SM_Exhaust', 'chrome'),
 ('SM_Headlight', 'head'), ('SM_Engine_Block', 'metal'), ('SM_Badge_Plate', 'badge'), ('SM_Grille', 'dark')]
rules.insert(0, ('SM_Headlight_Frame', 'dark'))
for o in [x for x in O if x.type == 'MESH' and x.name.startswith('SM_')]:
    for pre, k in rules:
        if o.name.startswith(pre): setm(o, M[k]); break
    else: print('UNASSIGNED', o.name)
overlay(O['SM_Spine'], 'SM_Spine_Stripe', M['spine_stripe'], (0.4, 1.01, 1.0), (0, -0.004, 0.008))
for nm in ('L', 'R'):
    sp = O[f'SM_Sidepod_{nm}']
    overlay(sp, f'SM_Sidepod_Band_{nm}', M['band'], (1.04, 0.85, 0.28), (0, 0.04, -0.11))
    pl = O[f'SM_Wing_Plate_{nm}']
    overlay(pl, f'SM_Wing_Plate_Band_{nm}', M['plate_band'], (1.06, 1.03, 0.4), (0, 0, -0.08))
overlay(O['SM_Wing_Main'], 'SM_Wing_Top', M['plate_band'] if C != 'pink' else M['spine'], (0.96, 0.45, 1.2), (0, 0.04, 0.012))

s = bpy.context.scene
s.view_settings.view_transform = 'Filmic'; s.view_settings.look = 'Medium High Contrast'
s.eevee.use_gtao = True; s.eevee.gtao_distance = 0.4; s.eevee.use_soft_shadows = True; s.eevee.taa_render_samples = 64
s.eevee.use_bloom = True; s.eevee.bloom_intensity = 0.05; s.eevee.bloom_threshold = 1.2
for n in ('LGT_Key', 'LGT_Fill', 'LGT_Rim'):
    if n in O: bpy.data.objects.remove(O[n], do_unlink=True)
s.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.6, 0.58, 0.58, 1)
s.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.7
def area(name, e, loc, size, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = e; l.size = size; l.color = color
    o = bpy.data.objects.new(name, l); o.location = loc
    o.rotation_euler = (Vector((0, 0, 0.7)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
area('LGT_Key', 600, (2.5, -3.5, 4.5), 4, (1, 0.97, 0.92))
area('LGT_Fill', 300, (-3.5, -1.5, 2.5), 4, (0.92, 0.95, 1))
area('LGT_Rim', 400, (0, 4, 3), 3)
TRANSPARENT[0] = True
bpy.ops.wm.save_as_mainfile(filepath=OUT + f'k5_{C}.blend')
for v, az, el in VIEWS:
    shoot(f'k5_{C}_{v}', az, el, **CAM)
