from alat import *
from bodi import bundar, bemper


def sayap():
    d = []
    prof = [(-0.5, 0.0), (-0.40, 0.42), (-0.10, 0.62), (0.22, 0.30), (0.5, 0.35), (0.5, 0.05), (0.15, -0.28), (-0.30, -0.36)]
    baris = []
    for u in (-1, -0.97, -0.82, -0.4, 0.4, 0.82, 0.97, 1):
        a = abs(u)
        c = 0.31 * (1 - 0.10 * a ** 2) * (0.86 if a == 1 else 1)
        z = 1.085 - 0.035 * a ** 2.4
        t = 0.052 * (0.5 if a == 1 else 1)
        baris.append([(u * 0.57, 0.905 + p * c, z + q * t + (p + 0.5) ** 2 * 0.085 + 0.02 * p) for p, q in prof])
    d.append(kulit('Sayap', baris, ['wing', 'plate'], lambda i, j: 'plate' if j in (3, 4) else 'wing'))
    for s in (-1, 1):
        g = bundar(0.18, 0.09, 3.4, 16)
        gg = []
        for y, z in g:
            gg.append((y + (0.05 * (z / 0.105)), z + 0.03 * (y / 0.185)))
        x = s * 0.582
        baris = [[(x + dx, 0.915 + y * k, 1.075 + z * k) for y, z in gg] for dx, k in ((-0.016, 0.90), (-0.010, 1.0), (0.010, 1.0), (0.016, 0.90))]
        d.append(kulit('Ujung', baris, ['plate'], lambda i, j: 'plate'))
        baris = []
        for y, z, lb, tb in ((0.80, 0.66, 0.062, 0.017), (0.825, 0.80, 0.05, 0.013), (0.875, 0.95, 0.045, 0.013), (0.91, 1.085, 0.06, 0.015)):
            baris.append([(s * 0.21 + math.cos(a) * tb, y + math.sin(a) * lb, z) for a in [math.pi * k / 4 for k in range(8)]])
        d.append(kulit('Tiang', baris, ['dark'], lambda i, j: 'dark'))
    return d


def jok():
    nu, nv = 9, 8
    lebar = (0.225, 0.235, 0.238, 0.232, 0.222, 0.206, 0.178, 0.135)
    tinggi = (0.42, 0.50, 0.58, 0.67, 0.76, 0.84, 0.905, 0.94)
    t = []
    for j in range(nv):
        v = j / (nv - 1)
        for i in range(nu):
            u = -1 + 2 * i / (nu - 1)
            ujung = 1 if v == 1 and abs(u) == 1 else 0
            t.append((u * lebar[j] * (1 - 0.1 * ujung), 0.47 + 0.13 * v - (0.15 - 0.06 * v) * abs(u) ** 2.4, tinggi[j] - 0.035 * abs(u) ** 2 * v ** 4 - 0.03 * ujung))
    muka = [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]
    o = buat('Jok', t, muka, ['dark'])
    m = o.modifiers.new('T', 'SOLIDIFY')
    m.thickness, m.offset = 0.035, 1
    pakai(o, m)
    tepi = [t[j * nu] for j in range(nv)] + [t[(nv - 1) * nu + i] for i in range(1, nu)] + [t[j * nu + nu - 1] for j in range(nv - 2, -1, -1)]
    for _ in range(3):
        tepi = [tepi[0]] + [tuple(0.25 * a + 0.5 * b + 0.25 * c for a, b, c in zip(tepi[i - 1], tepi[i], tepi[i + 1])) for i in range(1, len(tepi) - 1)] + [tepi[-1]]
    b = pipa('Tepi_Jok', [(x, y + 0.012, z) for x, y, z in tepi], 0.024, 'jok', 6)
    return [o, b]


def dasbor():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=7, radius=1)
    o = bpy.context.object
    for v in o.data.vertices:
        v.co = V((v.co.x * 0.115, v.co.y * 0.12 - 0.435, v.co.z * 0.062 + 0.695 - v.co.y * -0.05))
    o.data.materials.append(M('dark'))
    for p in o.data.polygons:
        p.use_smooth = True
    return [o]


def knalpot():
    d = [kotak('Mesin', (0.44, 0.16, 0.15), (0, 0.985, 0.285), 'metal', 0.025, 2)]
    for s in (-1, 1):
        o = putaran('Knalpot', [(0.80, 0.075), (1.03, 0.075), (1.05, 0.088), (1.115, 0.092), (1.125, 0.082), (1.11, 0.070), (0.98, 0.062), (0.98, 0.0001)], 16, ['chrome', 'dark'], warna=['chrome'] * 5 + ['dark'] * 2)
        for v in o.data.vertices:
            x, y, z = v.co
            v.co = (y + s * 0.13, x, z + 0.30)
        d.append(o)
    d.append(bemper('Bemper_Belakang', 0.40, 1.04, 0.90, 0.17, 0.085, 0.07))
    return d


SETIR = V((0, -0.17, 0.92))
MIRING = math.radians(48)


def setir():
    n = 28
    d = []
    baris = []
    for i in range(n + 1):
        a = 2 * math.pi * i / n
        c, s = math.cos(a), math.sin(a)
        if s < -0.72:
            s = -0.72 + (s + 0.72) * 0.25
        tebal = 0.029 if abs(math.sin(a)) < 0.55 else 0.023
        ar = V((c, s, 0)).normalized()
        baris.append([V((c * 0.2, s * 0.2, 0)) + ar * math.cos(q) * tebal + V((0, 0, math.sin(q) * tebal)) for q in [2 * math.pi * k / 7 for k in range(7)]])
    d.append(kulit('Lingkar', baris, ['dark'], lambda i, j: 'dark', (False, False)))
    for sudut in (0, 180, 270):
        a = math.radians(sudut)
        r = 0.185 if sudut != 270 else 0.15
        u, w = V((math.cos(a), math.sin(a), 0)), V((-math.sin(a), math.cos(a), 0))
        baris = [[u * q + w * lb * k + V((0, 0, z + zz)) for k, zz in ((-1, -0.008), (-0.8, 0.008), (0.8, 0.008), (1, -0.008))] for q, lb, z in ((0.03, 0.036, -0.012), (0.10, 0.022, -0.008), (r, 0.03, 0.0))]
        d.append(kulit('Palang', baris, ['metal'], lambda i, j: 'metal', (True, True)))
    pus = putaran('Pusat_Setir', [(-0.05, 0.03), (-0.03, 0.052), (0.008, 0.052), (0.020, 0.040), (0.022, 0.0001)], 14, ['dark', 'spine'], warna=['dark', 'dark', 'dark', 'spine'])
    for v in pus.data.vertices:
        x, y, z = v.co
        v.co = (y, z, x)
    d.append(pus)
    d.append(pipa('Batang', [(0, 0, -0.03), (0, 0, -0.46)], [0.026, 0.036], 'dark', 8))
    putar = Matrix.Rotation(-MIRING, 3, 'X') @ Matrix.Rotation(math.pi, 3, 'Z')
    for o in d:
        for v in o.data.vertices:
            v.co = putar @ v.co + SETIR
    return d
