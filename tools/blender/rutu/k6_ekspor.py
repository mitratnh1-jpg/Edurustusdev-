import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from karakter import nama
C = nama()
bpy.ops.wm.open_mainfile(filepath=OUT + f'k5_{C}.blend')
O = bpy.data.objects
if not os.environ.get('RUTU_TANPA_HERO'):
    bpy.ops.export_scene.gltf(filepath=OUT + f'rutu_{C}_hero.glb', export_format='GLB', export_apply=True, export_lights=False, export_cameras=False)
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
TARGET = {'DR_Hair': 4000, 'DR_Head': 2200, 'DR_Shirt': 1400, 'DR_Limbs': 1400, 'DR_Bottom': 900, 'SM_Seat': 600}
for o in [x for x in O if x.type == 'MESH']:
    for md in [m for m in o.modifiers if m.type == 'SUBSURF']: o.modifiers.remove(md)
    for md in o.modifiers:
        if md.type == 'BEVEL': md.segments = min(md.segments, 2)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    for md in list(o.modifiers):
        try: bpy.ops.object.modifier_apply(modifier=md.name)
        except Exception: o.modifiers.remove(md)
    t = tris(o)
    goal = TARGET.get(o.name, 700 if t > 900 else t)
    if o.name.startswith(('DR_Eye', 'DR_Brow', 'DR_Lash', 'DR_Mouth', 'DR_Tongue', 'DR_Teeth', 'DR_Blush', 'DR_Nose')): goal = min(goal, 240)
    if t > goal:
        d = o.modifiers.new('Dec', 'DECIMATE'); d.ratio = goal / t
        bpy.ops.object.modifier_apply(modifier='Dec')
def gabung(names, newname, origin):
    objs = [O[n] for n in names if n in O]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = newname; o.data.name = newname
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.context.scene.cursor.location = origin
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return o
WH = {'Rear': (0.75, 0.58, 0.3), 'Front': (0.7, -0.6, 0.28)}
for pos, tag in (('Rear', 'R'), ('Front', 'F')):
    for side, sx in (('L', -1), ('R', 1)):
        names = [o.name for o in O if o.type == 'MESH' and any(o.name == f'{p}_{pos}_{side}' for p in ('SM_Tire', 'SM_Rim', 'SM_Rim_Dish', 'SM_HubCap'))]
        x, y, z = WH[pos]
        gabung(names, f'SM_Wheel_{tag}{side}', Vector((sx * x, y, z)))
gabung([o.name for o in O if o.type == 'MESH' and o.name.startswith('SM_Steering')], 'SM_Steering', Vector((0, -0.24, 0.92)))
def pusat(o):
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return sum(bb, Vector()) / 8, min(v.z for v in bb)
def bagian(nama_baru, syarat):
    names = [o.name for o in O if o.type == 'MESH' and o.name.startswith('DR_') and syarat(o.name)]
    if not names: return None
    c = sum((pusat(O[n])[0] for n in names), Vector()) / len(names)
    return gabung(names, nama_baru, c)
wajah = {}
for sisi in ('L', 'R'):
    wajah[f'DR_Eye_{sisi}'] = bagian(f'DR_Eye_{sisi}', lambda n, s=sisi: n.startswith(('DR_Eye_', 'DR_Lash')) and n.endswith('_' + s))
    wajah[f'DR_Brow_{sisi}'] = bagian(f'DR_Brow_{sisi}', lambda n, s=sisi: n == 'DR_Brow_' + s)
wajah['DR_Mouth'] = bagian('DR_Mouth', lambda n: n.startswith(('DR_Mouth', 'DR_Tongue', 'DR_Teeth', 'DR_Smirk')))
kepala_c, kepala_bawah = pusat(O['DR_Head'])
leher = Vector((0, kepala_c.y, max(kepala_bawah + 0.06, kepala_c.z - 0.27)))
print('KEPALA', tuple(kepala_c), kepala_bawah)
lepas = set(k for k in wajah)
kepala = bagian('DR_HeadPivot', lambda n: n not in lepas and n.startswith('DR_') and pusat(O[n])[0].z > kepala_bawah + 0.02 and not n.startswith(('DR_Shirt', 'DR_Limbs', 'DR_Bottom', 'DR_Tie', 'DR_Collar', 'DR_Pocket', 'DR_Sleeve')))
bpy.context.scene.cursor.location = leher
bpy.ops.object.select_all(action='DESELECT'); kepala.select_set(True); bpy.context.view_layer.objects.active = kepala
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
bagian('DR_Driver', lambda n: n not in lepas and n != 'DR_HeadPivot')
bpy.context.scene.cursor.location = Vector((0, 0.3, 0.5))
bpy.ops.object.select_all(action='DESELECT'); O['DR_Driver'].select_set(True); bpy.context.view_layer.objects.active = O['DR_Driver']
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
gabung([o.name for o in O if o.type == 'MESH' and o.name.startswith('SM_') and not o.name.startswith(('SM_Wheel_', 'SM_Steering'))], 'SM_Kart_Body', Vector((0, 0, 0)))
root = bpy.data.objects.new(f'Rutu_{C}', None); bpy.context.scene.collection.objects.link(root)
for o in [x for x in O if x.type == 'MESH']:
    o.parent = root
for o in [v for v in wajah.values() if v is not None]:
    mw = o.matrix_world.copy(); o.parent = O['DR_HeadPivot']; o.matrix_world = mw
mw = O['DR_HeadPivot'].matrix_world.copy(); O['DR_HeadPivot'].parent = O['DR_Driver']; O['DR_HeadPivot'].matrix_world = mw
for o in [x for x in O if x.type == 'MESH']:
    print('OBJ', o.name, tris(o), len(o.data.materials))
print('GAME_TOTAL', sum(tris(o) for o in O if o.type == 'MESH'))
bpy.ops.wm.save_as_mainfile(filepath=OUT + f'k6_{C}_game.blend')
bpy.ops.export_scene.gltf(filepath=OUT + f'rutu_{C}.glb', export_format='GLB', export_apply=True, export_lights=False, export_cameras=False)
