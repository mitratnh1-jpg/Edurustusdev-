from bentuk import *
from mathutils import noise


def bangun(k, kem):
    d = k.d
    zb, b, t = d['j']['bahu'], d['bahu'], d['dada']
    warna = lin('EFECE6')
    bpy.context.view_layer.update()
    baju = pohon(kem, bpy.data.objects['Lengan_Baju_L'], bpy.data.objects['Lengan_Baju_R'])
    P = k.arah(0, -7)
    U = V((1, 0, 0))
    W = U.cross(P).normalized()
    if W.z < 0:
        W = -W
    nu, nv = 120, 44

    def tepi(a):
        c, s = se(a, 2.25)
        lebar, atas, bawah = 57, 45, 57
        x, y = c * lebar, s * (atas if s > 0 else bawah)
        return math.radians(math.hypot(x, y)), math.atan2(y, x)

    def luar(n):
        az = math.degrees(math.atan2(n.x, -n.y))
        el = math.degrees(math.asin(max(-1, min(1, n.z))))
        g = math.exp(-(((180 - abs(az)) / 42) ** 2) - ((el - 2) / 26) ** 2)
        return 0.040 + 0.022 * g + 0.010 * halus((el - 30) / 50)

    def lapis(dalam_):
        rows = []
        for i in range(nv + 1):
            f = i / nv
            br = []
            for j in range(nu):
                m0, a = tepi(2 * math.pi * j / nu)
                m = m0 + (math.pi * 0.995 - m0) * f
                n = P * math.cos(m) + (U * math.cos(a) + W * math.sin(a)) * math.sin(m)
                l = -0.012 if dalam_ else 0.016 + (luar(n) - 0.016) * halus(f * 9) ** 0.7
                if not dalam_:
                    ks = math.sin(a * 5 + f * 5.0 + 1.2 * math.sin(a * 2)) * halus((f - 0.03) * 7) * (1 - f) * 0.007
                    l += ks
                br.append(k.titik(n, l))
            rows.append(br)
        return rows
    kepala_ = kisi('ker1', lapis(True)[::-1] + lapis(False), warna, 'kain')

    nt = 144
    turun = {'sd': 0.115, 'smp': 0.145, 'sma': 0.175}[d['jenjang']]
    Cy = 0.02

    def ujung(th):
        depan = math.cos(th)
        return zb - (0.040 + turun * max(0, depan) ** 1.6 + turun * 0.85 * max(0, -depan) ** 1.2)
    L = 34
    kolom = []

    def atas_(th):
        return k.c.z - k.s * (0.12 + 0.325 * halus((math.cos(th) + 0.15) / 0.75))
    for j in range(nt):
        th = 2 * math.pi * j / nt
        ar = V((math.sin(th), -math.cos(th), 0))
        z1, z_atas = ujung(th), atas_(th)
        hd = halus((math.cos(th) + 0.25) / 1.1)
        kol = []
        for i in range(L + 1):
            f = i / L
            z = z_atas + (z1 - z_atas) * f
            q = V((0, Cy, z))
            h, _, _, ds = baju.ray_cast(q + ar * 0.9, -ar, 0.9)
            rb = (0.9 - ds) + 0.018 if h else 0.09
            el = math.asin(max(-1, min(1, (z - k.c.z) / (0.445 * k.s)))) if abs(z - k.c.z) < 0.445 * k.s else None
            rk = 0
            if el is not None:
                n = V((ar.x * math.cos(el), ar.y * math.cos(el), math.sin(el)))
                p = k.titik(n, 0.030) - V((0, Cy, 0))
                rk = math.hypot(p.x, p.y)
            kol.append(max(rb, min(rk, 0.46), 0.15))
        for _ in range(10):
            kol = [kol[0]] + [max(kol[i] - 0.004, (kol[i - 1] + kol[i] + kol[i + 1]) / 3) for i in range(1, L)] + [kol[-1]]
        hull = kol[:]
        for i in range(1, L):
            hull[i] = max(kol[a] + (kol[c] - kol[a]) * (i - a) / (c - a) for a in range(0, i + 1, 3) for c in range(L, i, -3) if a < c)
        kolom.append([x + (y - x) * (0.80 - 0.55 * hd) for x, y in zip(kol, hull)])
    for _ in range(5):
        kolom = [[max(kolom[j][i] - 0.003, (kolom[j - 1][i] + kolom[j][i] * 2 + kolom[(j + 1) % nt][i]) / 4) for i in range(L + 1)] for j in range(nt)]
    luar_, dalam_ = [], []
    for i in range(L + 1):
        f = i / L
        a, c = [], []
        for j in range(nt):
            th = 2 * math.pi * j / nt
            ar = V((math.sin(th), -math.cos(th), 0))
            z = atas_(th) + (ujung(th) - atas_(th)) * f
            ks = math.sin(th * 9 + 1.4 * math.sin(th * 2 + 0.7) + f * 1.6)
            ks = (abs(ks) ** 0.8 * math.copysign(1, ks)) * 0.5 + 0.5
            r = kolom[j][i] + ks * 0.017 * halus((f - 0.15) * 1.6)
            a.append(V((0, Cy, z)) + ar * (r + 0.008))
            c.append(V((0, Cy, z)) + ar * (r - 0.010))
        luar_.append(a)
        dalam_.append(c)
    ring = luar_ + dalam_[::-1]
    jubah = kisi('ker2', ring + [ring[0]], warna, 'kain', True, False, False)

    bpy.context.view_layer.update()
    bvh = pohon(jubah, kepala_)
    lipat = []
    zd = ujung(0)
    for s, x0, z0, x1, z1, rr in ((1, -0.20, k.c.z - 0.33 * k.s, 0.16, zb - 0.02, 0.016), (1, -0.13, k.c.z - 0.39 * k.s, 0.10, zd + 0.055, 0.014), (-1, 0.19, k.c.z - 0.34 * k.s, 0.02, zb + 0.01, 0.013)):
        j = []
        for i in range(7):
            f = i / 6
            x = x0 + (x1 - x0) * f
            z = z0 + (z1 - z0) * f - 0.035 * math.sin(math.pi * f)
            p, n = kena(bvh, x, z)
            if p:
                j.append(p - V((0, -0.002, 0)))
        if len(j) > 3:
            lipat.append(pipa('lp', j, [0.004, rr, rr, 0.004], warna, 'kain', 14, 24, 0.7))
    o = gabung([kepala_, jubah] + lipat, 'Kerudung')
    satukan(o, 0.0075, 7, 0.5)
    bpy.context.view_layer.update()
    bv = pohon(o)
    bag = []
    c = lin(d['j']['bawah'])
    ring = []
    for i in range(72):
        th = 2 * math.pi * i / 72
        ar = V((math.sin(th), -math.cos(th), 0))
        z = ujung(th) + 0.020
        h, _, _, _ = bv.ray_cast(V((0, Cy, z)) + ar * 0.9, -ar, 0.9)
        ring.append((h or V((0, Cy, z)) + ar * b) + ar * 0.004)
    for _ in range(3):
        ring = [(ring[i - 1] + ring[i] * 2 + ring[(i + 1) % 72]) / 4 for i in range(72)]
    baris = []
    for i in range(73):
        q0 = ring[i % 72]
        ar = V((q0.x, q0.y - Cy, 0)).normalized()
        baris.append([q0 + ar * 0.0045 * math.cos(y) + V((0, 0, 0.0085 * math.sin(y))) for y in [2 * math.pi * w / 8 for w in range(8)]])
    lis = kisi('lis', baris, c, 'kain', True, False, False)
    x, z = {'sd': (0.0, zb + 0.005), 'smp': (0.085, zb + 0.0), 'sma': (-0.095, zb + 0.015)}[d['jenjang']]
    p, n = kena(bv, x, z)
    ak = lin(d['aksen'])
    from mathutils import Matrix
    q = V((0, 0, 1)).rotation_difference(n).to_matrix()
    for i in range(5):
        a = 2 * math.pi * i / 5
        bag.append(bola('klp', p + n * 0.010 + q @ V((math.sin(a) * 0.0155, math.cos(a) * 0.0155, 0)), (0.0125, 0.0125, 0.006), ak, 'kulit_sepatu', 14, q))
    bag.append(bola('pst', p + n * 0.014, (0.008, 0.008, 0.006), lin('FFF3D0'), 'kulit_sepatu', 14, q))
    gabung(bag, 'Bros')
    lis.name = lis.data.name = 'Kerudung_lis'
    return o
