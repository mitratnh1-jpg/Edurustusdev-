import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bentuk import *
import murid, buat, wajah, rangka

TARGET = {'Badan': 5200, 'Seragam': 5000, 'Rambut': 3400, 'Kerudung': 2600, 'Tas': 1000, 'Wajah': 1100}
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


def rapikan_arah(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')


def sisi_dalam(o):
    import bmesh
    q = o.copy()
    q.data = o.data.copy()
    bpy.context.scene.collection.objects.link(q)
    q.name = 'Bawahan_dalam'
    z = [v.co.z for v in q.data.vertices]
    batas = min(z) + (max(z) - min(z)) * 0.55
    bm = bmesh.new()
    bm.from_mesh(q.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z > batas], context='FACES')
    bm.to_mesh(q.data)
    q.data.flip_normals()
    for c in q.data.color_attributes['Col'].data:
        c.color = [*(x * 0.6 for x in c.color[:3]), 1]
    return q


def hadap_luar(o, pusat):
    for p in o.data.polygons:
        if p.normal.dot(p.center - pusat) < 0:
            p.flip()
    o.data.update()


hasil = {}
for n in os.environ.get('MURID', ','.join(murid.URUT + murid.KERUDUNG + murid.PESAING)).split(','):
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
        hadap_luar(w, k.c)
    rig, T = rangka.bangun(d, k)
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('Mata__')]:
        rapikan_arah(o)
    ringankan(kep, 2200)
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
        sisa = TARGET[m] - (2200 if m == 'Badan' else 0)
        lain = [o for o in os_ if o is not kep]
        jml = sum(segitiga(o) for o in lain)
        for o in lain:
            if o.name == 'Kerudung_lis':
                continue
            ringankan(o, max(40, int(sisa * (segitiga(o) / jml) ** 0.8 / sum((segitiga(q) / jml) ** 0.8 for q in lain))))
        lapis = [sisi_dalam(o) for o in os_ if d['p'] and o.name == 'Bawahan']
        batas = TARGET[m] + sum(segitiga(o) for o in lapis)
        ringankan(gabung(os_ + lapis, m), batas)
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
