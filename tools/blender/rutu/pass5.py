import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
def bg(path):
    pass
bpy.ops.wm.open_mainfile(filepath=OUT + 'pass4.blend')
O = bpy.data.objects
M = {
 'body': mat('MAT_Body_Purple', hexc('6B63C4'), 0.35),
 'yellow': mat('MAT_Accent_Yellow', hexc('E8B730'), 0.4),
 'blue': mat('MAT_Wing_Blue', hexc('2F6FD0'), 0.35),
 'tire': mat('MAT_Tire', hexc('2B2B30'), 0.85),
 'rim': mat('MAT_Rim', hexc('3A3A42'), 0.35, 0.8),
 'chrome': mat('MAT_Chrome', hexc('D8D8E0'), 0.12, 1.0),
 'glow': mat('MAT_Exhaust_Glow', hexc('7FB8FF'), 0.3, 0, hexc('6FA8FF')),
 'red': mat('MAT_Taillight', hexc('D0201A'), 0.25, 0, hexc('FF1810')),
 'white': mat('MAT_Plate_White', hexc('F4F6FA'), 0.4),
 'plateR': mat('MAT_Plate_Letter', hexc('2F6FD0'), 0.4),
 'black': mat('MAT_Trim_Black', hexc('1E1E24'), 0.5),
 'metal': mat('MAT_Metal_Dark', hexc('4A4A55'), 0.4, 0.8),
 'spring': mat('MAT_Spring', hexc('B8433A'), 0.35, 0.6),
 'bumper': mat('MAT_Bumper', hexc('A9ABC4'), 0.35),
 'jacket': mat('MAT_Jacket_White', hexc('F2F2F2'), 0.6),
 'collar': mat('MAT_Collar_Blue', hexc('2F6FD0'), 0.5),
 'glove': mat('MAT_Glove', hexc('D8D8DC'), 0.5),
 'skin': mat('MAT_Skin', hexc('F4CFA6'), 0.55),
 'hair': mat('MAT_Hair', hexc('5A3A25'), 0.45),
 'eyew': mat('MAT_Eye_White', hexc('FFFFFF'), 0.2),
 'iris': mat('MAT_Eye_Iris', hexc('5A3420'), 0.2),
 'pupil': mat('MAT_Eye_Pupil', hexc('1A1210'), 0.2),
}
M['glow'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.2
M['red'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 3
rules = [('SM_Body_Tub', 'body'), ('SM_Cowl', 'body'), ('SM_Sidepod', 'body'), ('SM_Nose', 'body'), ('SM_Front_Bumper', 'bumper'),
 ('SM_Tire', 'tire'), ('SM_Rim', 'rim'), ('SM_HubCap', 'chrome'), ('SM_Exhaust_Glow', 'glow'), ('SM_Exhaust_Tip', 'chrome'), ('SM_Exhaust_Inner', 'black'), ('SM_Exhaust', 'chrome'),
 ('SM_Taillight', 'red'), ('SM_Tail_Panel', 'yellow'), ('SM_Plate_R', 'plateR'), ('SM_Plate', 'white'), ('SM_Diffuser', 'metal'), ('SM_Spring', 'spring'),
 ('SM_Wing_Top', 'yellow'), ('SM_Wing_Strut', 'black'), ('SM_Wing', 'blue'), ('SM_Side_Stripe', 'yellow'), ('SM_Steering_Hub', 'chrome'), ('SM_Steering', 'black'), ('SM_Seat', 'black'),
 ('SM_Headrest', 'black'), ('SM_Arm_Front', 'black'), ('DR_Jacket', 'jacket'), ('DR_Collar', 'collar'), ('DR_Scarf', 'collar'), ('DR_Glove', 'glove'),
 ('DR_Head', 'skin'), ('DR_Hair', 'hair'), ('DR_Brow', 'hair'), ('DR_Mouth', 'pupil'), ('DR_Eye_White', 'eyew'), ('DR_Eye_Iris', 'iris'), ('DR_Eye_Pupil', 'pupil'), ('DR_Eye_Hi', 'eyew')]
miss = []
for o in O:
    if o.type != 'MESH': continue
    for pre, k in rules:
        if o.name.startswith(pre):
            o.data.materials.clear(); o.data.materials.append(M[k]); break
    else:
        miss.append(o.name)
print('UNASSIGNED', miss)
c = O['DR_Collar']; c.scale = (1.15, 1.15, 1.25); c.location.z += 0.02
for nm in ('L', 'R'):
    pass
for sx, nm in ((-1, 'L'), (1, 'R')):
    p = box(f'SM_Cowl_Panel_{nm}', (0.02, 0.3, 0.08), (sx * 0.3, -0.33, 0.72), M['blue'])
    p.rotation_euler = (0, sx * math.radians(-20), 0)
    p.modifiers.new('B', 'BEVEL').width = 0.008
    q = box(f'SM_Nose_Stripe_{nm}', (0.02, 0.35, 0.06), (sx * 0.38, -0.55, 0.44), M['yellow'])
    q.rotation_euler = (0, 0, sx * math.radians(-12)); q.modifiers.new('B', 'BEVEL').width = 0.008

s = bpy.context.scene
s.view_settings.view_transform = 'Filmic'
s.view_settings.look = 'Medium High Contrast'
s.eevee.use_bloom = True; s.eevee.bloom_intensity = 0.06; s.eevee.bloom_threshold = 1.2
TRANSPARENT[0] = True
s.eevee.use_gtao = True; s.eevee.gtao_distance = 0.4
s.eevee.use_soft_shadows = True
s.eevee.taa_render_samples = 64
for n in ('LGT_Key', 'LGT_Fill', 'LGT_Rim'):
    if n in O: bpy.data.objects.remove(O[n], do_unlink=True)
s.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.5, 0.47, 0.46, 1)
s.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.55
def area(name, e, loc, size, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = e; l.size = size; l.color = color
    o = bpy.data.objects.new(name, l); o.location = loc
    o.rotation_euler = (Vector((0, 0, 0.6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    s.collection.objects.link(o)
area('LGT_Key', 520, (-3, -3, 4.5), 4, (1, 0.96, 0.9))
area('LGT_Fill', 160, (3.5, 2, 2.5), 4, (0.9, 0.94, 1))
area('LGT_Rim', 380, (0, 4, 3), 3)
bpy.ops.wm.save_as_mainfile(filepath=OUT + 'pass5.blend')
for n, az, el in (('rear', 0, 8), ('rearL', -38, 14), ('front', -125, 10)):
    shoot('p5_' + n, az, el, dist=4.3, target=(0, 0.05, 0.62)); bg(OUT + 'p5_' + n + '.png')
shoot('p5_face', 180, 5, dist=1.8, target=(0, 0, 1.2)); bg(OUT + 'p5_face.png')
