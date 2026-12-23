import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bentuk import *
import murid, buat, wajah, rangka

TARGET = {'Badan': 6500, 'Seragam': 5600, 'Rambut': 4200, 'Kerudung': 2600, 'Tas': 1500, 'Wajah': 1500}
MODUL = [('Badan', ('Kepala', 'Telinga', 'Leher', 'Kaki', 'Sepatu', 'Gelang')), ('Tas', ('Tas',)), ('Kerudung', ('Kerudung', 'Bros')), ('Rambut', ('Rambut', 'Karet', 'Jepit', 'Bando')),
         ('Seragam', ('Kemeja', 'Kerah', 'Dasi', 'Saku', 'Kancing', 'Lengan_Baju', 'Bawahan'))]


def modul(n):
    if n.startswith('Lengan') and not n.startswith('Lengan_Baju'):
        return 'Badan'
    return next((m for m, a in MODUL if n.startswith(a)), None)


def segitiga(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def ringankan(o, target):
    n = segitiga(o)
    if n > target:
        m = o.modifiers.new('D', 'DECIMATE')
        m.ratio = target / n
        bpy.context.view_layer.objects.active = o
        while o.modifiers[0].name != 'D':
            bpy.ops.object.modifier_move_up(modifier='D')
        bpy.ops.object.modifier_apply(modifier='D')


def satu_bahan(o):
    for c in o.data.color_attributes['Col'].data:
        c.color = [*(12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055 for x in (max(0, min(1, v)) for v in c.color[:3])), 1]
    for i, m in enumerate(o.data.materials):
        o.data.materials[i] = bahan('MAT_mata', 0.28) if m.name == 'MAT_mata' else bahan('MAT_dasar', 0.68)


hasil = {}
for n in os.environ.get('MURID', ','.join(murid.URUT + murid.KERUDUNG)).split(','):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    d, k = buat.bangun(n, 3)
    kep = bpy.data.objects['Kepala']
    for e in wajah.EKSPRESI:
        for q in ('Mata_L', 'Mata_R', 'Alis_L', 'Alis_R', 'Mulut'):
            if bpy.data.objects.get(q):
                bpy.data.objects.remove(bpy.data.objects[q], do_unlink=True)
        wajah.bangun(k, kep, e)
        w = gabung([bpy.data.objects[q] for q in ('Mata_L', 'Mata_R', 'Alis_L', 'Alis_R', 'Mulut')], 'MukaTmp')
        w.name = w.data.name = 'Mata__' + e
    rig, T = rangka.bangun(d, k)
    ringankan(kep, 2600)
    grup = {}
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        if o.name.startswith('Mata__'):
            o.name = 'Wajah_' + o.name[6:]
            ringankan(o, TARGET['Wajah'])
            continue
        grup.setdefault(modul(o.name), []).append(o)
    kasar = {}
    for m, os_ in grup.items():
        tot = sum(segitiga(o) for o in os_)
        sisa = TARGET[m] - (2600 if m == 'Badan' else 0)
        lain = [o for o in os_ if o is not kep]
        jml = sum(segitiga(o) for o in lain)
        for o in lain:
            if o.name == 'Kerudung_lis':
                continue
            ringankan(o, max(40, int(sisa * (segitiga(o) / jml) ** 0.8 / sum((segitiga(q) / jml) ** 0.8 for q in lain))))
        gabung(os_, m)
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        satu_bahan(o)
        for mm in [m for m in o.modifiers if m.type == 'ARMATURE'][1:]:
            o.modifiers.remove(mm)
    tri = {o.name: segitiga(o) for o in bpy.data.objects if o.type == 'MESH'}
    f = OUT + f'glb/{n}.glb'
    os.makedirs(OUT + 'glb', exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_animations=False, export_colors=True, export_skins=True, export_yup=True, export_all_influences=False)
    tampil = sum(v for a, v in tri.items() if not a.startswith('Wajah_') or a == 'Wajah_santai')
    hasil[n] = dict(tampil=tampil, total=sum(tri.values()), kb=os.path.getsize(f) // 1024, tulang=len(rig.data.bones), modul=tri)
    print('SELESAI', n, tampil, hasil[n]['total'], hasil[n]['kb'])
json.dump(hasil, open(OUT + 'glb/ringkas.json', 'w'), indent=1)
