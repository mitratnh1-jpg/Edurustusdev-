from alat import *

PENAMPANG = [
    (-1.11, 0.17, 0.19, 0.25, 0.275, 0.08, 0.0),
    (-1.07, 0.28, 0.155, 0.265, 0.325, 0.13, 0.0),
    (-0.98, 0.35, 0.135, 0.295, 0.40, 0.165, 0.0),
    (-0.80, 0.385, 0.13, 0.345, 0.50, 0.19, 0.0),
    (-0.58, 0.385, 0.125, 0.41, 0.62, 0.21, 0.0),
    (-0.40, 0.385, 0.125, 0.49, 0.715, 0.24, 0.0),
    (-0.31, 0.39, 0.125, 0.53, 0.745, 0.265, 0.0),
    (-0.285, 0.395, 0.125, 0.54, 0.735, 0.30, 0.30),
    (-0.20, 0.405, 0.125, 0.53, 0.605, 0.325, 0.36),
    (0.05, 0.425, 0.125, 0.50, 0.555, 0.335, 0.36),
    (0.32, 0.43, 0.13, 0.52, 0.585, 0.335, 0.36),
    (0.50, 0.425, 0.14, 0.58, 0.69, 0.32, 0.36),
    (0.56, 0.42, 0.15, 0.59, 0.735, 0.30, 0.0),
    (0.72, 0.40, 0.17, 0.59, 0.73, 0.27, 0.0),
    (0.88, 0.385, 0.19, 0.58, 0.69, 0.25, 0.0),
    (0.96, 0.36, 0.215, 0.55, 0.64, 0.23, 0.0),
    (0.985, 0.30, 0.26, 0.50, 0.575, 0.19, 0.0),
]
S1, S2 = 0.42, 0.98


def cangkang():
    baris = []
    for y, w, b, m, t, r, dalam in PENAMPANG:
        h = m - b
        depan = max(0.0, min(1.0, (-y - 0.31) / 0.25))
        fx, fz = 0.42 + 0.12 * depan, 0.72 - 0.38 * depan
        kanan = [(w * 0.62, b), (w * 0.93, b + h * 0.18), (w, b + h * 0.62), (w * 0.965, m), (r + (w - r) * fx, m + (t - m) * fz)]
        if dalam:
            kanan += [(r, t), (r - 0.022, t - 0.012), (r - 0.035, dalam), (r * 0.5, dalam - 0.02)]
            tengah = dalam - 0.02
        else:
            kanan += [(r, t - (t - m) * 0.06), (r * S2 * 0.86, t + 0.002), (r * S1, t + 0.008), (r * S1 * 0.5, t + 0.01)]
            tengah = t + 0.011
        atas = [(x, y, z) for x, z in kanan]
        baris.append([(0, y, b)] + atas + [(0, y, tengah)] + [(-x, yy, z) for x, yy, z in atas[::-1]])
    n = len(baris[0])

    def pilih(i, j):
        if j == -1 or i == 0 or i == len(PENAMPANG) - 2:
            return 'body'
        k = min(j, n - 1 - j)
        y = (PENAMPANG[i][0] + PENAMPANG[min(i + 1, len(PENAMPANG) - 1)][0]) / 2
        kokpit = PENAMPANG[i][6] > 0 or (i + 1 < len(PENAMPANG) and PENAMPANG[i + 1][6] > 0)
        if k <= 1:
            return 'dark'
        if kokpit:
            return 'dark' if k >= 6 else 'body'
        if k >= 8:
            return 'stripe'
        if k >= 6:
            return 'spine'
        return 'body'
    o = kulit('Bodi', baris, ['body', 'spine', 'stripe', 'dark'], pilih)
    lipat(o, lambda a, b: -0.30 < (a.y + b.y) / 2 < 0.53 and abs(a.x) > 0.28 and abs(b.x) > 0.28 and min(a.z, b.z) > 0.53 and abs(a.y - b.y) > 0.01, 0.35)
    halus(o)
    return o


POD = [
    (-0.285, 0.345, 0.565, 0.225, 0.415),
    (-0.255, 0.34, 0.625, 0.185, 0.465),
    (-0.15, 0.34, 0.70, 0.155, 0.50),
    (0.02, 0.34, 0.715, 0.145, 0.50),
    (0.17, 0.34, 0.675, 0.15, 0.485),
    (0.28, 0.34, 0.56, 0.165, 0.47),
    (0.42, 0.34, 0.49, 0.18, 0.455),
    (0.55, 0.34, 0.44, 0.20, 0.44),
]


def pod():
    baris = []
    for i, (y, a, b, z0, z1) in enumerate(POD):
        w, h = b - a, z1 - z0
        lekuk = 0.028 * max(0, 1 - abs(y - 0.03) / 0.36)
        baris.append([(a, y, z0), (a + w * 0.6, y, z0), (a + w * 0.93, y, z0 + h * 0.14), (b, y, z0 + h * 0.32), (b - lekuk, y, z0 + h * 0.44),
                      (b - lekuk, y, z0 + h * 0.66), (b - 0.008, y, z0 + h * 0.80), (a + w * 0.86, y, z0 + h * 0.96), (a + w * 0.45, y, z1 + 0.015), (a, y, z1 + 0.02)])
    warna = {0: 'dark', 1: 'dark', 2: 'band', 3: 'band', 4: 'pod', 5: 'pod', 6: 'pod', 7: 'pod', 8: 'pod', 9: 'dark'}
    o = kulit('Pod_R', baris, ['pod', 'band', 'dark'], lambda i, j: 'dark' if j == -1 else warna[j])
    bm = bmesh.new()
    bm.from_mesh(o.data)
    depan = max(bm.faces, key=lambda f: len(f.verts) * 10 - f.calc_center_median().y)
    r = bmesh.ops.inset_region(bm, faces=[depan], thickness=0.022, depth=0)
    for f in r['faces']:
        f.material_index = 1
    pusat = depan.calc_center_median()
    d = bmesh.ops.extrude_face_region(bm, geom=[depan])
    for v in [g for g in d['geom'] if isinstance(g, bmesh.types.BMVert)]:
        v.co.y += 0.10
        v.co.x = pusat.x + (v.co.x - pusat.x) * 0.85
        v.co.z = pusat.z + (v.co.z - pusat.z) * 0.85
    bmesh.ops.delete(bm, geom=[depan], context='FACES')
    bm.to_mesh(o.data)
    bm.free()
    rapat(o)
    lipat(o, lambda a, b: a.y < -0.27 and b.y < -0.27, 0.6)
    halus(o)
    return o, cermin(o)


def bibir(bodi):
    t = []
    for y, w, b, m, tt, r, d in PENAMPANG[7:12]:
        t.append((r - 0.002, y, tt + 0.005))
    t[0] = (0.265, -0.30, 0.728)
    t[-1] = (0.29, 0.53, 0.705)
    kanan = [(0.0, -0.312, 0.752), (0.15, -0.31, 0.748)] + t + [(0.15, 0.562, 0.738)]
    jalur = kanan + [(0.0, 0.565, 0.742)] + [(-x, y, z) for x, y, z in kanan[:0:-1]]
    from mathutils.bvhtree import BVHTree
    pohon = BVHTree.FromObject(bodi, bpy.context.evaluated_depsgraph_get())
    for i, p in enumerate(jalur):
        if abs(p[0]) < 0.2:
            kena = pohon.ray_cast(V((p[0], p[1] + (-0.02 if p[1] < 0 else 0.03), 1.5)), V((0, 0, -1)))[0]
            jalur[i] = (p[0], p[1], kena.z + 0.004)
    halus_ = []
    n = len(jalur)
    for i in range(n):
        p0, p1, p2, p3 = (V(jalur[(i + k) % n]) for k in (-1, 0, 1, 2))
        for u in (0.0, 0.5):
            halus_.append(0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3))
    baris = []
    m = len(halus_)
    for i, p in enumerate(halus_):
        d = (halus_[(i + 1) % m] - halus_[i - 1]).normalized()
        a = d.cross(V((0, 0, 1))).normalized()
        b = a.cross(d)
        baris.append([p + a * math.cos(math.pi * s / 3) * 0.024 + b * math.sin(math.pi * s / 3) * 0.02 for s in range(6)])
    baris.append(baris[0])
    return kulit('Bibir', baris, ['spine'], lambda i, j: 'spine', (False, False))


def bemper(nama, lebar, y_tengah, y_ujung, z, tebal, tinggi, bahan_='bumper'):
    baris = []
    for u in (-1, -0.985, -0.94, -0.86, -0.7, -0.5, -0.25, 0, 0.25, 0.5, 0.7, 0.86, 0.94, 0.985, 1):
        tepi = max(0.12, math.sqrt(max(0.0, 1 - (max(0.0, abs(u) - 0.84) / 0.16) ** 2)))
        p = V((u * lebar, y_tengah + (y_ujung - y_tengah) * abs(u) ** 2.2, z + 0.02 * abs(u) ** 2))
        d, h = tebal * tepi, tinggi * tepi
        arah = V((-(y_ujung - y_tengah) * 2.2 * abs(u) ** 1.2 * (1 if u > 0 else -1), lebar, 0)).normalized()
        baris.append([p + arah * (a * d) + V((0, 0, b * h)) for a, b in ((-0.5, -0.18), (-0.36, -0.5), (0.45, -0.5), (0.5, 0.2), (0.3, 0.5), (-0.32, 0.5), (-0.5, 0.2))])
    return kulit(nama, baris, [bahan_, 'dark'], lambda i, j: 'dark' if j == 1 else bahan_)


def bundar(a, b, e=4.0, n=20):
    r = []
    for i in range(n):
        t = 2 * math.pi * i / n
        c, s = math.cos(t), math.sin(t)
        r.append((a * math.copysign(abs(c) ** (2 / e), c), b * math.copysign(abs(s) ** (2 / e), s)))
    return r


def lempeng(nama, garis, pusat, u, v, arah, sasaran, bahan_, jarak=0.006, kubah=0.0):
    from mathutils.bvhtree import BVHTree
    b = BVHTree.FromObject(sasaran, bpy.context.evaluated_depsgraph_get())
    pusat, u, v, arah = V(pusat), V(u).normalized(), V(v).normalized(), V(arah).normalized()

    def jatuh(a, c, naik):
        p = pusat + u * a + v * c
        kena = b.ray_cast(p - arah * 0.6, arah)[0] or p
        return kena - arah * naik
    n = len(garis)
    t = [jatuh(a, c, -0.012) for a, c in garis] + [jatuh(a * 0.97, c * 0.97, jarak) for a, c in garis]
    t += [jatuh(a * 0.6, c * 0.6, jarak + kubah * 0.8) for a, c in garis] + [jatuh(0, 0, jarak + kubah)]
    muka = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(2) for i in range(n)]
    muka += [(2 * n + i, 2 * n + (i + 1) % n, 3 * n) for i in range(n)]
    o = buat(nama, t, muka, [bahan_])
    bm = bmesh.new()
    bm.from_mesh(o.data)
    if sum((f.normal * f.calc_area() for f in bm.faces), V()).dot(arah) > 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def huruf(nama, pusat, u, v, arah, ukuran, sasaran, jarak):
    bpy.ops.object.text_add()
    o = bpy.context.object
    o.data.body, o.data.size, o.data.align_x, o.data.align_y = 'R', 1.0, 'CENTER', 'CENTER'
    o.data.offset = 0.035
    o.data.resolution_u = 3
    bpy.ops.object.convert(target='MESH')
    o.name = nama
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for s in (-0.18, 0.0, 0.18):
        for no in ((1, 0, 0), (0, 1, 0)):
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=V(no) * s, plane_no=no)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    xs = [v_.co.x for v_ in o.data.vertices]
    ys = [v_.co.y for v_ in o.data.vertices]
    tx, ty = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    u, v = V(u).normalized(), V(v).normalized()
    for t in o.data.vertices:
        t.co = V(pusat) + u * (t.co.x - tx) * ukuran * 1.12 + v * (t.co.y - ty) * ukuran
    o.data.materials.append(M('letter'))
    tempel(o, sasaran, arah, jarak)
    if sum((p.normal * p.area for p in o.data.polygons), V()).dot(V(arah)) > 0:
        o.data.flip_normals()
    return o


def rincian(b, pods):
    bemper('Bemper', 0.53, -1.115, -0.90, 0.168, 0.15, 0.115)
    a = (0, 0.75, -0.66)
    lempeng('Papan_R', bundar(0.125, 0.125), (0, -0.76, 0.52), (1, 0, 0), (0, 0.9, 0.43), a, b, 'badge', 0.004)
    huruf('Huruf_R', (0, -0.76, 0.52), (1, 0, 0), (0, 0.9, 0.43), a, 0.20, b, 0.010)
    for s in (-1, 1):
        ar = (-s * 0.30, 0.86, -0.42)
        ux, vz = (1, s * 0.35, 0), (0, 0.44, 0.9)
        lempeng('Rumah_Lampu', bundar(0.088, 0.062, 2.6), (s * 0.245, -1.03, 0.275), ux, vz, ar, b, 'dark', 0.006)
        lempeng('Lampu', bundar(0.066, 0.044, 2.4), (s * 0.245, -1.03, 0.275), ux, vz, ar, b, 'head', 0.012, 0.018)
    lempeng('Panel_Belakang', bundar(0.29, 0.115, 5, 24), (0, 1.0, 0.45), (-1, 0, 0), (0, 0, 1), (0, -1, 0), b, 'dark', 0.006)
    for s in (-1, 1):
        lempeng('Lampu_Rem', bundar(0.082, 0.045, 3), (s * 0.175, 1.0, 0.475), (-1, 0, 0), (0, 0, 1), (0, -1, 0), b, 'MAT_Taillight', 0.014, 0.014)
    lempeng('Lampu_Tengah', bundar(0.05, 0.022, 3, 14), (0, 1.0, 0.475), (-1, 0, 0), (0, 0, 1), (0, -1, 0), b, 'amber', 0.012, 0.006)
    for s, p in ((1, pods[0]), (-1, pods[1])):
        lempeng('Papan_Sisi', bundar(0.105, 0.066, 4), (s * 0.70, 0.02, 0.352), (0, s, 0), (0, 0, 1), (-s, 0, 0), p, 'badge', 0.004)
        huruf('Huruf_Sisi', (s * 0.70, 0.02, 0.352), (0, s, 0), (0, 0, 1), (-s, 0, 0), 0.112, p, 0.009)


def bangun():
    b = cangkang()
    p = pod()
    bibir(b)
    rincian(b, p)
    return b, p
