import bpy, math, os
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out') + '/'
os.makedirs(OUT, exist_ok=True)
V = Vector


def lin(h):
    h = h.lstrip('#')
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return V([f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)])


def campur(a, b, t):
    return a.lerp(b, max(0.0, min(1.0, t)))


def halus(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def bahan(nama, kasar):
    m = bpy.data.materials.get(nama)
    if m:
        return m
    m = bpy.data.materials.new(nama)
    m.use_nodes = True
    n = m.node_tree
    b = n.nodes['Principled BSDF']
    c = n.nodes.new('ShaderNodeVertexColor')
    c.layer_name = 'Col'
    n.links.new(c.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = kasar
    b.inputs['Specular IOR Level'].default_value = 0.35
    return m


BAHAN = {'kulit': 0.62, 'kain': 0.82, 'rambut': 0.5, 'mata': 0.28, 'iris': 0.28, 'kulit_sepatu': 0.55, 'mulut': 0.6}


def jaring(nama, titik, muka, warna, jenis, koleksi=None):
    me = bpy.data.meshes.new(nama)
    me.from_pydata([tuple(p) for p in titik], [], muka)
    me.validate()
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i in range(len(me.vertices)):
        w = warna[i] if isinstance(warna, list) else warna
        at.data[i].color = (w[0], w[1], w[2], 1)
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(nama, me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(bahan('MAT_' + jenis, BAHAN[jenis]))
    return o


def kisi(nama, baris, warna, jenis, tutup_u=True, awal=True, akhir=True):
    n = len(baris[0])
    titik = [p for b in baris for p in b]
    w = [c for b in warna for c in b] if isinstance(warna, list) else warna
    muka = []
    for i in range(len(baris) - 1):
        for j in range(n if tutup_u else n - 1):
            k = (j + 1) % n
            muka.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    if tutup_u:
        for ya, i in ((awal, 0), (akhir, len(baris) - 1)):
            if ya:
                titik.append(sum(baris[i], V((0, 0, 0))) / n)
                if isinstance(w, list):
                    w.append(warna[i][0])
                q = len(titik) - 1
                for j in range(n):
                    k = (j + 1) % n
                    muka.append((i * n + k, i * n + j, q) if i == 0 else (i * n + j, i * n + k, q))
    return jaring(nama, titik, muka, w, jenis)


def se(t, e):
    c, s = math.cos(t), math.sin(t)
    return math.copysign(abs(c) ** (2 / e), c), math.copysign(abs(s) ** (2 / e), s)


def cincin(pusat, u, v, e=2.0, n=40, ubah=None):
    r = []
    for j in range(n):
        t = 2 * math.pi * j / n
        a, b = se(t, e)
        k = ubah(t) if ubah else 1.0
        r.append(pusat + u * (a * k) + v * (b * k))
    return r


def tegak(nama, irisan, warna, jenis, n=48, e=2.4, ubah=None, akhir=True, awal=True):
    baris = []
    for it in irisan:
        z, rx, ry = it[:3]
        y = it[3] if len(it) > 3 else 0.0
        x = it[4] if len(it) > 4 else 0.0
        baris.append(cincin(V((x, y, z)), V((rx, 0, 0)), V((0, ry, 0)), e, n, (lambda t, zz=z: ubah(t, zz)) if ubah else None))
    return kisi(nama, baris, warna, jenis, True, awal, akhir)


def lentur(titik, n=16):
    p = [V(q) for q in titik]
    p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
    hasil = []
    ruas = len(p) - 3
    for i in range(n + 1):
        f = i / n * ruas
        k = min(int(f), ruas - 1)
        t = f - k
        a, b, c, d = p[k:k + 4]
        hasil.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return hasil


def antar(nilai, t):
    f = t * (len(nilai) - 1)
    k = min(int(f), len(nilai) - 2)
    return nilai[k] + (nilai[k + 1] - nilai[k]) * halus(f - k)


def pipa(nama, titik, jari, warna, jenis, n=20, langkah=16, pipih=1.0, atas=None, e=2.0):
    p = lentur(titik, langkah)
    baris, w = [], []
    acuan = V(atas) if atas else V((0, -1, 0))
    for i, q in enumerate(p):
        a = p[max(0, i - 1)]
        b = p[min(len(p) - 1, i + 1)]
        T = (b - a).normalized()
        S = T.cross(acuan).normalized()
        N = S.cross(T).normalized()
        r = antar(jari, i / langkah)
        baris.append(cincin(q, S * r, N * r * pipih, e, n))
        w.append([warna(i / langkah) if callable(warna) else warna] * n)
    return kisi(nama, baris, w, jenis)


def bola(nama, pusat, r, warna, jenis, n=28, putar=None):
    baris = []
    for i in range(1, n // 2):
        f = math.pi * i / (n // 2)
        b = cincin(V((0, 0, -math.cos(f) * r[2])), V((math.sin(f) * r[0], 0, 0)), V((0, math.sin(f) * r[1], 0)), 2.0, n)
        baris.append([V(pusat) + ((putar @ q) if putar else q) for q in b])
    return kisi(nama, baris, warna, jenis)


def gabung(objek, nama):
    objek = [o for o in objek if o]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objek:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objek[0]
    if len(objek) > 1:
        bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = o.data.name = nama
    return o


def satukan(o, voxel, ulang=6, kuat=0.5):
    w = o.data.color_attributes['Col'].data
    bvh = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    lama = [V(d.color[:3]) for d in w]
    muka = [tuple(p.vertices) for p in o.data.polygons]
    bpy.context.view_layer.objects.active = o
    r = o.modifiers.new('R', 'REMESH')
    r.mode = 'VOXEL'
    r.voxel_size = voxel
    s = o.modifiers.new('S', 'SMOOTH')
    s.iterations = ulang
    s.factor = kuat
    for m in ('R', 'S'):
        bpy.ops.object.modifier_apply(modifier=m)
    if 'Col' in o.data.color_attributes:
        o.data.color_attributes.remove(o.data.color_attributes['Col'])
    at = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v in o.data.vertices:
        k = bvh.find_nearest(v.co)[2]
        c = lama[muka[k][0]] if k is not None else lama[0]
        at.data[v.index].color = (*c, 1)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def tebal(o, t, geser=-1.0):
    m = o.modifiers.new('T', 'SOLIDIFY')
    m.thickness = t
    m.offset = geser
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier='T')
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def pohon(*objek):
    titik, muka = [], []
    for o in objek:
        g = len(titik)
        titik += [o.matrix_world @ v.co for v in o.data.vertices]
        muka += [[g + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(titik, muka)


def kena(bvh, x, z, depan=True):
    y = -3 if depan else 3
    p, n, _, _ = bvh.ray_cast(V((x, y, z)), V((0, 1 if depan else -1, 0)))
    return (p, n) if p else (None, None)
