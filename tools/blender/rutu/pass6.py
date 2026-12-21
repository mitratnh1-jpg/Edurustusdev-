import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
bpy.ops.wm.open_mainfile(filepath=OUT + 'pass5.blend')
O = bpy.data.objects
bpy.ops.export_scene.gltf(filepath=OUT + 'rutu_kart_hero.glb', export_format='GLB', export_apply=True, use_selection=False, export_lights=False, export_cameras=False)
meshes = [o for o in O if o.type == 'MESH']
for o in meshes:
    for md in o.modifiers:
        if md.type == 'BEVEL': md.segments = min(md.segments, 2)
dg = bpy.context.evaluated_depsgraph_get()
def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)
TARGET = {'DR_Hair': 3500, 'DR_Head': 2200, 'DR_Jacket': 1600, 'SM_Seat': 700}
for o in meshes:
    for md in [m for m in o.modifiers if m.type == 'SUBSURF']: o.modifiers.remove(md)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    for md in list(o.modifiers):
        try: bpy.ops.object.modifier_apply(modifier=md.name)
        except Exception as e: print('apply fail', o.name, e)
    t = tris(o)
    goal = TARGET.get(o.name, 900 if t > 1200 else t)
    if o.name.startswith(('DR_Eye', 'DR_Brow', 'DR_Mouth')): goal = 260
    if o.name.startswith(('DR_Glove', 'DR_Collar', 'DR_Scarf', 'SM_Exhaust', 'SM_Spring', 'SM_Wing_Strut', 'SM_Arm')): goal = min(goal, 500)
    if t > goal:
        d = o.modifiers.new('Dec', 'DECIMATE'); d.ratio = goal / t
        bpy.ops.object.modifier_apply(modifier='Dec')
def join(names, newname, origin=None):
    objs = [O[n] for n in names if n in O]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = newname; o.data.name = newname
    if origin is not None:
        bpy.context.scene.cursor.location = origin
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return o
for pos, tag, side in (('Rear', 'R', 'L'), ('Rear', 'R', 'R'), ('Front', 'F', 'L'), ('Front', 'F', 'R')):
    names = [n.name for n in O if n.type == 'MESH' and (n.name.startswith(f'SM_Tire_{pos}_{side}') or n.name.startswith(f'SM_Rim_{pos}_{side}') or n.name.startswith(f'SM_HubCap_{pos}_{side}'))]
    c = O[f'SM_Tire_{pos}_{side}'].matrix_world @ Vector((0, 0, 0))
    bb = [O[f'SM_Tire_{pos}_{side}'].matrix_world @ Vector(v) for v in O[f'SM_Tire_{pos}_{side}'].bound_box]
    cen = sum(bb, Vector()) / 8
    join(names, f'SM_Wheel_{tag}{side}', cen)
join([n.name for n in O if n.type == 'MESH' and n.name.startswith('SM_Steering')], 'SM_Steering', Vector((0, -0.2, 0.9)))
join([n.name for n in O if n.type == 'MESH' and n.name.startswith('DR_')], 'DR_Driver', Vector((0, 0.25, 0.6)))
body = [n.name for n in O if n.type == 'MESH' and n.name.startswith('SM_') and not n.name.startswith(('SM_Wheel_', 'SM_Steering'))]
join(body, 'SM_Kart_Body', Vector((0, 0, 0)))
root = bpy.data.objects.new('RutuKart', None); bpy.context.scene.collection.objects.link(root)
for o in [x for x in O if x.type == 'MESH']:
    o.parent = root
    print('OBJ', o.name, tris(o), len(o.data.materials), tuple(round(v, 3) for v in o.location))
print('GAME_TOTAL', sum(tris(o) for o in O if o.type == 'MESH'))
bpy.ops.wm.save_as_mainfile(filepath=OUT + 'pass6_game.blend')
bpy.ops.export_scene.gltf(filepath=OUT + 'rutu_kart_game.glb', export_format='GLB', export_apply=True, export_lights=False, export_cameras=False)
