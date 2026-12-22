import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from karakter import KAR, nama
C = nama(); K = KAR[C]
bpy.ops.wm.open_mainfile(filepath=OUT + f'k5_{C}.blend')
O = bpy.data.objects
for o in [x for x in O if x.name.startswith(('SM_', 'Rutu', 'LGT_Kart'))]:
    bpy.data.objects.remove(o, do_unlink=True)
for n in ('DR_Limbs', 'DR_Bottom', 'DR_Shirt', 'DR_Sleeve_Badge_L', 'DR_Sleeve_Badge_R'):
    if n in O: bpy.data.objects.remove(O[n], do_unlink=True)
M = bpy.data.materials
skin, shirt, bottom, badge = M['MAT_Skin'], M['MAT_Shirt'], M['MAT_Bottom'], M['MAT_Badge']
shoe = mat('MAT_Shoe', hexc('2B2F3D'), 0.55)
sole = mat('MAT_Sole', hexc('F2F2F2'), 0.6)
sock = mat('MAT_Sock', hexc('F7F7F7'), 0.7)
CD = 'COL_Driver'
GESER = 0.08
for n in ('DR_Tie', 'DR_Tie_Knot', 'DR_Collar_L', 'DR_Collar_R', 'DR_Pocket_Badge'):
    if n in O: O[n].location.y -= GESER
Y = 0.3 - GESER
BAHU = 0.27
PINGGUL = 0.12
Z_BAHU = 0.95
Z_PINGGUL = 0.56
BATAS_LENGAN = 0.765

tor = rbox('t', (0.46, 0.3, 0.4), (0, Y, 0.8), shirt, None, w=0.12, cname=CD, lv=0)
sh = [sphere(f'sh{s}', 0.11, (s * 0.24, Y - 0.02, Z_BAHU), (1, 1, 1), shirt, 16) for s in (-1, 1)]
body = join([tor] + sh, 'DR_Shirt'); remesh(body, 0.014)
pv = rbox('DR_Bottom', (0.43, 0.29, 0.2), (0, Y, 0.6), bottom, None, w=0.08, cname=CD, lv=0)
remesh(pv, 0.014)

for s, nm in ((-1, 'L'), (1, 'R')):
    x = s * BAHU
    lengan = [
        tubev(f'sl{nm}', [(x, Y - 0.02, Z_BAHU + 0.01), (s * 0.3, Y - 0.02, 0.86), (s * 0.31, Y - 0.02, 0.79)], 0.088, shirt, CD),
        tubev(f'ar{nm}', [(s * 0.31, Y - 0.02, 0.82), (s * 0.315, Y - 0.04, 0.68), (s * 0.31, Y - 0.06, 0.58)], 0.055, skin, CD),
        sphere(f'hd{nm}', 0.068, (s * 0.31, Y - 0.07, 0.52), (0.9, 1.0, 1.15), skin, 20),
        sphere(f'th{nm}', 0.028, (s * 0.28, Y - 0.12, 0.55), (1, 1.3, 1), skin, 12),
    ]
    a = join(lengan, f'DR_Arm_{nm}'); remesh(a, 0.01)
    a.data.materials.clear(); a.data.materials.append(shirt); a.data.materials.append(skin)
    for p in a.data.polygons: p.material_index = 1 if (a.matrix_world @ p.center).z < BATAS_LENGAN else 0
    lb = sphere(f'DR_Arm_Badge_{nm}', 0.04, (s * 0.395, Y - 0.02, 0.88), (0.3, 1, 1), badge, 12)
    xk = s * PINGGUL
    kaki_celana = tubev(f'kc{nm}', [(xk, Y, Z_PINGGUL + 0.04), (xk, Y, 0.47), (xk, Y, 0.4)], 0.105, bottom, CD)
    betis = tubev(f'bt{nm}', [(xk, Y, 0.44), (xk, Y + 0.01, 0.28), (xk, Y, 0.15)], 0.062, skin, CD)
    kaus = cyl(f'ks{nm}', 0.066, 0.07, (xk, Y, 0.15), (0, 0, 0), sock, 16, CD)
    sepatu = rbox(f'sp{nm}', (0.15, 0.27, 0.11), (xk, Y - 0.05, 0.065), shoe, None, w=0.045, cname=CD, lv=1)
    alas = rbox(f'al{nm}', (0.16, 0.28, 0.035), (xk, Y - 0.05, 0.018), sole, None, w=0.012, cname=CD, lv=1)
    k = join([kaki_celana, betis, kaus, sepatu, alas], f'DR_Leg_{nm}')
for o in O:
    if o.name.startswith('DR_') and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True

def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
TARGET = {'DR_Hair': 4000, 'DR_Head': 2200, 'DR_Shirt': 1200, 'DR_Bottom': 600, 'DR_Arm_L': 700, 'DR_Arm_R': 700, 'DR_Leg_L': 900, 'DR_Leg_R': 900}
for o in [x for x in O if x.type == 'MESH']:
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
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.active_object; o.name = newname; o.data.name = newname
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.context.scene.cursor.location = origin
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return o
def pusat(o):
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return sum(bb, Vector()) / 8, min(v.z for v in bb)
def bagian(nama_baru, syarat, origin=None):
    names = [o.name for o in O if o.type == 'MESH' and o.name.startswith('DR_') and syarat(o.name)]
    if not names: return None
    c = origin if origin is not None else sum((pusat(O[n])[0] for n in names), Vector()) / len(names)
    return gabung(names, nama_baru, c)

wajah = {}
for sisi in ('L', 'R'):
    wajah[f'DR_Eye_{sisi}'] = bagian(f'DR_Eye_{sisi}', lambda n, s=sisi: n.startswith(('DR_Eye_', 'DR_Lash')) and n.endswith('_' + s))
    wajah[f'DR_Brow_{sisi}'] = bagian(f'DR_Brow_{sisi}', lambda n, s=sisi: n == 'DR_Brow_' + s)
wajah['DR_Mouth'] = bagian('DR_Mouth', lambda n: n.startswith(('DR_Mouth', 'DR_Tongue', 'DR_Teeth', 'DR_Smirk')))
kepala_c, kepala_bawah = pusat(O['DR_Head'])
leher = Vector((0, kepala_c.y, max(kepala_bawah + 0.06, kepala_c.z - 0.27)))
lepas = set(wajah)
anggota = {}
for sisi, s in (('L', -1), ('R', 1)):
    anggota[f'DR_Arm_{sisi}'] = bagian(f'DR_Arm_{sisi}', lambda n, q=sisi: n in (f'DR_Arm_{q}', f'DR_Arm_Badge_{q}'), Vector((s * BAHU, Y - 0.02, Z_BAHU)))
    anggota[f'DR_Leg_{sisi}'] = bagian(f'DR_Leg_{sisi}', lambda n, q=sisi: n == f'DR_Leg_{q}', Vector((s * PINGGUL, Y, Z_PINGGUL)))
lepas |= set(anggota)
kepala = bagian('DR_HeadPivot', lambda n: n not in lepas and pusat(O[n])[0].z > kepala_bawah + 0.02 and not n.startswith(('DR_Shirt', 'DR_Bottom', 'DR_Tie', 'DR_Collar', 'DR_Pocket')), leher)
lepas.add('DR_HeadPivot')
bagian('DR_Body', lambda n: n not in lepas, Vector((0, Y, Z_PINGGUL)))
root = bpy.data.objects.new(f'Rutu_{C}_Berdiri', None); bpy.context.scene.collection.objects.link(root)
for o in [x for x in O if x.type == 'MESH']:
    o.parent = root
for o in [v for v in wajah.values() if v is not None]:
    mw = o.matrix_world.copy(); o.parent = O['DR_HeadPivot']; o.matrix_world = mw
for n in ['DR_HeadPivot'] + list(anggota):
    mw = O[n].matrix_world.copy(); O[n].parent = O['DR_Body']; O[n].matrix_world = mw
for o in [x for x in O if x.type == 'MESH']:
    print('OBJ', o.name, tris(o), o.parent.name if o.parent else '-')
print('GAME_TOTAL', sum(tris(o) for o in O if o.type == 'MESH'))
bpy.ops.wm.save_as_mainfile(filepath=OUT + f'k8_{C}_berdiri.blend')
bpy.ops.export_scene.gltf(filepath=OUT + f'rutu_{C}_berdiri.glb', export_format='GLB', export_apply=True, export_lights=False, export_cameras=False)
TRANSPARENT[0] = True
for v, az, el in (('front', 180, 8), ('f34', 145, 14), ('side', 90, 6), ('rear', -30, 14)):
    shoot(f'k8_{C}_{v}', az, el, dist=7.0, target=(0, Y, 1.12), lens=80, res=(560, 640))
