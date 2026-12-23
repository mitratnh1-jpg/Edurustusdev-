from alat import *

RODA = {'R': (0.75, 0.58, 0.30, 0.38), 'F': (0.70, -0.60, 0.28, 0.30)}
JARI = 5


def ban(r, w):
    h = w / 2
    p = [(-h * 0.80, 0.60), (-h * 0.97, 0.66), (-h, 0.76), (-h * 0.95, 0.89), (-h * 0.78, 0.975), (-h * 0.36, 1.0), (-h * 0.32, 0.965), (-h * 0.22, 0.965), (-h * 0.18, 1.0)]
    p += [(-x, q) for x, q in p[::-1]]
    warna = ['tire', 'alur', 'tire', 'tire', 'tire', 'dark', 'dark', 'dark', 'tire', 'dark', 'dark', 'dark', 'tire', 'tire', 'tire', 'alur', 'tire']
    return putaran('Ban', [(x, q * r) for x, q in p], 26, ['tire', 'alur', 'dark'], warna=warna)


def pelek(r, w):
    h = w / 2
    d = [putaran('Bibir_Pelek', [(h * 0.60, 0.50 * r), (h * 0.93, 0.535 * r), (h * 0.98, 0.575 * r), (h * 0.90, 0.625 * r), (h * 0.70, 0.62 * r)], 26, ['rim'])]
    d.append(putaran('Mangkuk', [(h * 0.36, 0.0001), (h * 0.36, 0.30 * r), (h * 0.40, 0.50 * r), (h * 0.66, 0.53 * r)], 20, ['dark']))
    d.append(putaran('Pusat', [(h * 0.45, 0.21 * r), (h * 0.80, 0.20 * r), (h * 0.86, 0.165 * r), (h * 0.80, 0.125 * r), (h * 0.66, 0.11 * r), (h * 0.66, 0.0001)], 15, ['rim', 'metal'], warna=['rim', 'rim', 'rim', 'metal', 'metal']))
    for k in range(JARI):
        a = 2 * math.pi * k / JARI
        baris = []
        for q, lebar, x in ((0.15, 0.085, 0.76), (0.34, 0.062, 0.70), (0.55, 0.095, 0.86)):
            tt = []
            for y, dx in ((-1, -0.20), (-0.78, 0.0), (0.78, 0.0), (1, -0.20)):
                yy, zz = y * lebar * r, q * r
                tt.append((h * (x + dx), yy * math.cos(a) - zz * math.sin(a), yy * math.sin(a) + zz * math.cos(a)))
            baris.append(tt)
        d.append(kulit('Jari', baris, ['rim'], lambda i, j: 'rim', (False, False), False))
    d.append(putaran('Tutup_Dalam', [(-h * 0.5, 0.0001), (-h * 0.5, 0.62 * r)], 14, ['dark']))
    return d


def hadap(o, keluar):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.normal_update()
    if sum(f.normal.dot(keluar(f.calc_center_median())) * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()


def satukan(objek, nama, asal=(0, 0, 0)):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objek:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objek[0]
    if len(objek) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = nama
    for v in o.data.vertices:
        v.co -= V(asal)
    o.location = asal
    return o


def bangun():
    hasil = []
    for k, (x, y, r, w) in RODA.items():
        b = ban(r, w)
        hadap(b, lambda c: V((c.x * 0.3, c.y, c.z)))
        p = pelek(r, w)
        for o in p:
            hadap(o, lambda c, n=o.name: V((-1, 0, 0)) if n.startswith('Tutup') else V((1, 0, 0)))
        kanan = satukan([b] + p, f'SM_Wheel_{k}R')
        kiri = cermin(kanan)
        kiri.name = kiri.data.name = f'SM_Wheel_{k}L'
        kanan.location, kiri.location = (x, y, r), (-x, y, r)
        hasil += [kanan, kiri]
    return hasil


def poros():
    d = []
    for s in (-1, 1):
        d.append(pipa('Lengan', [(s * 0.30, -0.50, 0.25), (s * 0.62, -0.59, 0.28)], 0.022, 'metal', 6))
        d.append(pipa('Lengan', [(s * 0.30, -0.72, 0.25), (s * 0.62, -0.61, 0.28)], 0.022, 'metal', 6))
    d.append(pipa('As', [(-0.66, 0.58, 0.30), (0.66, 0.58, 0.30)], 0.035, 'metal', 8))
    return d
