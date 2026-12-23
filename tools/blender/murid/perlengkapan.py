from bentuk import *
from badan import PUTIH


def pita3d(nama, titik, normal, lebar, tebal_, warna, jenis, langkah=24, sisi=16, e=3.0, bvh=None, luar=0.013, baju=None, batas=9):
    p, nn = lentur(titik, langkah), lentur(normal, langkah)
    if bvh:
        for i, q in enumerate(p):
            a, n, _, _ = bvh.find_nearest(q)
            if (q - a).dot(n) < luar:
                p[i], nn[i] = a + n * luar, n
        for i, q in enumerate(p):
            if baju and q.z > batas:
                n = nn[i].normalized()
                h, m, _, ds = baju.ray_cast(q + n * 0.25, -n, 0.25 + luar)
                if h:
                    p[i] = h + n * luar
        for _ in range(2):
            p = [p[0]] + [(p[i - 1] + p[i] * 2 + p[i + 1]) / 4 if q.z > batas else q for i, q in enumerate(p) if 0 < i < langkah] + [p[-1]]
        for _ in range(3):
            nn = [nn[0]] + [(nn[i - 1] + nn[i] * 2 + nn[i + 1]).normalized() for i in range(1, langkah)] + [nn[-1]]
    baris = []
    for i, q in enumerate(p):
        T = (p[min(langkah, i + 1)] - p[max(0, i - 1)]).normalized()
        N = (nn[i] - T * nn[i].dot(T)).normalized()
        S = T.cross(N)
        l = lebar(i / langkah) if callable(lebar) else lebar
        baris.append(cincin(q, S * l, N * tebal_, e, sisi))
    return kisi(nama, baris, warna, jenis)


def tempel(bvh, x, z, luar, depan=True):
    p, n = kena(bvh, x, z, depan)
    return p + n * luar


def bidang(nama, bvh, tepi, luar, tb, warna, jenis, tengah=None, lapis=5):
    c = tengah or (sum(x for x, _ in tepi) / len(tepi), sum(z for _, z in tepi) / len(tepi))
    baris = []
    for i in range(lapis + 1):
        f = max(0.03, i / lapis)
        baris.append([tempel(bvh, c[0] + (x - c[0]) * f, c[1] + (z - c[1]) * f, luar + tb) for x, z in tepi])
    baris.append([tempel(bvh, c[0] + (x - c[0]) * 1.03, c[1] + (z - c[1]) * 1.03, luar + tb * 0.5) for x, z in tepi])
    baris.append([tempel(bvh, c[0] + (x - c[0]) * 1.03, c[1] + (z - c[1]) * 1.03, -0.004) for x, z in tepi])
    return kisi(nama, baris, warna, jenis, True, True, False)


def rapat(sudut, n=6):
    h = []
    for i, a in enumerate(sudut):
        b = sudut[(i + 1) % len(sudut)]
        h += [(a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n) for t in range(n)]
    return h


def kerah(d, bvh):
    zb = d['j']['bahu']
    rn = 0.092
    bag = []
    c = PUTIH
    for s in (-1, 1):
        baris = []
        for i in range(29):
            f = i / 28
            phi = math.radians(5 + 175 * f)
            geser = math.radians(20 * (1 - halus(f * 3.2)))
            L = 0.075 + 0.055 * (1 - halus(f * 2.6))
            dl = V((s * math.sin(phi), -math.cos(phi), 0))
            dr = V((s * math.sin(phi + geser), -math.cos(phi + geser), 0))
            a = V((0, 0.02, 0)) + dl * rn + V((0, 0, zb + 0.085 + 0.012 * f))
            m = V((0, 0.02, 0)) + dl * (rn + 0.02) + V((0, 0, zb + 0.090 + 0.012 * f))
            t = V((0, 0.02, 0)) + dr * (rn + L) + V((0, 0, zb + 0.02 - 0.075 * (1 - halus(f * 2.6))))
            q, n, _, _ = bvh.find_nearest(t)
            u = q + n * 0.017
            br = []
            for k in range(9):
                g = k / 8
                p = m.lerp(u, g) + V((0, 0, 0.012 * math.sin(math.pi * g)))
                q2, n2, _, ds = bvh.find_nearest(p)
                if (p - q2).dot(n2) < 0.014:
                    p = q2 + n2 * 0.014
                br.append(p)
            baris.append([a - V((0, 0, 0.05)), a] + br)
        if s < 0:
            baris = [b[::-1] for b in baris]
        o = kisi('kerah', baris, c, 'kain', False)
        bag.append(tebal(o, 0.010, 0.0))
    return gabung(bag, 'Kerah')


def dasi(d, bvh):
    zb = d['j']['bahu']
    c = lin(d['j']['dasi'])
    z0 = zb + 0.020
    bag = []
    if d['p']:
        zz = zb - 0.012
        pusat = tempel(bvh, 0, zz, 0.034)
        for s in (-1, 1):
            j = [pusat, pusat + V((s * 0.045, 0.002, 0.026)), pusat + V((s * 0.088, 0.018, 0.022))]
            bag.append(pita3d('sayap', j, [V((0, -1, 0))] * 3, lambda t: 0.018 + 0.030 * halus(t * 1.2), 0.013, c, 'kain'))
            jj = [pusat + V((0, 0.004, 0)), V((s * 0.030, 0, zz - 0.06)), V((s * 0.052, 0, zz - 0.125))]
            jj = [jj[0]] + [tempel(bvh, q.x, q.z, 0.014) for q in jj[1:]]
            bag.append(pita3d('ekor', jj, [V((0, -1, 0))] * 3, lambda t: 0.013 + 0.015 * t, 0.006, c * 0.86, 'kain'))
        bag.append(bola('simpul', pusat + V((0, -0.006, 0)), (0.021, 0.017, 0.023), c * 0.9, 'kain', 20))
        return gabung(bag, 'Dasi')
    L = d['j']['panjang_dasi']
    n = 16
    baris, w = [], []
    for i in range(n + 1):
        t = i / n
        z = zb - 0.022 - L * t
        l = 0.021 + 0.026 * t if t < 0.86 else (0.021 + 0.026 * 0.86) * max(0.03, (1 - t) / 0.14)
        q = tempel(bvh, 0, z, 0.0165)
        baris.append(cincin(q, V((l, 0, 0)), V((0, 0.007, 0)), 4.0, 24))
        w.append([c] * 24)
    bag.append(kisi('dasi', baris, w, 'kain'))
    q = tempel(bvh, 0, zb + 0.000, 0.022)
    baris = [cincin(q + V((0, dy, dz)), V((rx, 0, 0)), V((0, ry, 0)), 3.0, 24) for dz, rx, ry, dy in ((0.030, 0.026, 0.013, 0.012), (0.026, 0.031, 0.018, 0.008), (0.0, 0.028, 0.020, 0), (-0.024, 0.021, 0.016, -0.002), (-0.029, 0.017, 0.010, 0))]
    bag.append(kisi('simpul', baris, c * 0.92, 'kain'))
    return gabung(bag, 'Dasi')


def saku(d, bvh):
    zb, b = d['j']['bahu'], d['bahu']
    k = {'sd': 0.85, 'smp': 0.95, 'sma': 1.05}[d['jenjang']] * (0.88 if d['p'] else 1)
    cx, cz = b * 0.50, zb - {'sd': 0.155, 'smp': 0.175, 'sma': 0.195}[d['jenjang']]
    lebar, t = 0.046 * k, 0.052 * k
    T = [(cx - lebar, cz + t), (cx + lebar, cz + t), (cx + lebar, cz - t * 0.6), (cx, cz - t * 1.1), (cx - lebar, cz - t * 0.6)]
    bag = [bidang('saku', bvh, rapat(T), 0.002, 0.005, PUTIH * 0.95, 'kain')]
    bag.append(bidang('lis', bvh, rapat([(cx - lebar, cz + t), (cx + lebar, cz + t), (cx + lebar, cz + t * 0.72), (cx - lebar, cz + t * 0.72)]), 0.006, 0.004, PUTIH * 0.88, 'kain'))
    c = lin(d['j']['dasi'])
    r = 0.027 * k
    zz = cz - t * 0.10
    P = [(cx - r, zz + r), (cx + r, zz + r), (cx + r, zz - r * 0.15), (cx + r * 0.55, zz - r * 0.85), (cx, zz - r * 1.25), (cx - r * 0.55, zz - r * 0.85), (cx - r, zz - r * 0.15)]
    bag.append(bidang('lencana', bvh, rapat(P, 4), 0.007, 0.004, lin('E7B53A'), 'kain'))
    bag.append(bidang('lencana2', bvh, rapat([(cx + (x - cx) * 0.78, zz + (z - zz) * 0.78) for x, z in P], 4), 0.011, 0.003, c, 'kain'))
    for s in (-1, 1):
        bag.append(bidang('buku', bvh, rapat([(cx + s * r * 0.05, zz + r * 0.25), (cx + s * r * 0.52, zz + r * 0.42), (cx + s * r * 0.52, zz - r * 0.12), (cx + s * r * 0.05, zz - r * 0.32)], 3), 0.013, 0.003, lin('FFFFFF'), 'kain'))
    if d['jenjang'] != 'sd' or True:
        x, z, a, h = -b * 0.48, cz + t * 0.72, 0.040 * k, 0.011 * k
        bag.append(bidang('nama', bvh, rapat([(x - a, z + h), (x + a, z + h), (x + a, z - h), (x - a, z - h)]), 0.002, 0.006, c, 'kain'))
        bag.append(bidang('nama2', bvh, rapat([(x - a * 0.72, z + h * 0.25), (x + a * 0.72, z + h * 0.25), (x + a * 0.72, z - h * 0.25), (x - a * 0.72, z - h * 0.25)]), 0.007, 0.003, PUTIH, 'kain'))
    return gabung(bag, 'Saku')


def kancing(d, bvh):
    zb, zp = d['j']['bahu'], d['j']['pinggul']
    a, b = zb - 0.01, zp + 0.075
    l = 0.017
    bag = [bidang('lajur', bvh, rapat([(-l, a), (l, a), (l, b), (-l, b)], 8), 0.001, 0.0035, PUTIH * 0.965, 'kain', None, 3)]
    n = 4 if d['jenjang'] == 'sd' else 5
    for i in range(n):
        z = a - 0.055 - (a - b - 0.075) * i / (n - 1)
        q = tempel(bvh, 0, z, 0.007)
        bag.append(bola('kancing', q, (0.0085, 0.005, 0.0085), PUTIH * 0.72, 'kulit_sepatu', 14))
    return gabung(bag, 'Kancing')


def tas(d, bvh, baju):
    zb, zp, b, t = d['j']['bahu'], d['j']['pinggul'], d['bahu'], d['dada']
    c, ak = lin(d['tas']), lin(d['aksen'])
    H = zb - zp
    w, h = b * 0.86, H * 0.47
    dl = 0.105
    P = V((0, t * 0.96 + dl * 0.92, zp + H * 0.53))

    def kotak(pusat, u, warna, e=3.4, jenis='kain'):
        baris = []
        for i in range(1, 24):
            f = math.pi * i / 24
            cs, sn = se(f, e)
            z, r = -cs * u[2], abs(sn)
            baris.append(cincin(V(pusat) + V((0, 0, z)), V((u[0] * r, 0, 0)), V((0, u[1] * r, 0)), e, 40, None))
        return kisi('kotak', baris, warna, jenis)
    utama = kotak(P, (w, dl, h), c)
    for v in utama.data.vertices:
        k = max(0, (v.co.z - P.z) / h)
        v.co.x *= 1 - 0.12 * k * k
        v.co.y -= 0.02 * k * k
    bag = [utama]
    bag.append(kotak(P + V((0, dl * 0.80, -h * 0.40)), (w * 0.74, 0.062, h * 0.46), c * 0.84))
    bag.append(kotak(P + V((0, dl * 0.80 + 0.056, -h * 0.40)), (w * 0.17, 0.012, h * 0.13), ak, 2.6, 'kulit_sepatu'))
    for s in (-1, 1):
        bag.append(kotak(P + V((s * w * 0.98, 0, -h * 0.46)), (0.032, dl * 0.62, h * 0.38), c * 0.84))

    def garis(zz, lx, yy, warna, r=0.007):
        q = []
        for i in range(9):
            x = -lx + 2 * lx * i / 8
            q.append(P + V((x, yy - 0.030 * abs(x / lx) ** 4, zz + 0.0)))
        return pipa('garis', q, [r, r], warna, 'kulit_sepatu', 10, 24, 1, (0, 0, 1))
    bag.append(garis(h * 0.42, w * 0.80, dl * 0.985, ak, 0.0075))
    bag.append(garis(-h * 0.06, w * 0.60, dl * 0.80 + 0.055, lin('E9ECEF'), 0.0055))
    bag.append(pipa('gagang', [P + V((-0.045, -0.02, h * 0.93)), P + V((-0.036, -0.02, h * 0.93 + 0.055)), P + V((0.036, -0.02, h * 0.93 + 0.055)), P + V((0.045, -0.02, h * 0.93))], [0.011, 0.011], c * 0.7, 'kain', 12, 16))
    x0 = b * 0.60
    for s in (-1, 1):
        tt, nn = [], []

        def tmb(p, luar=0.013):
            q, n, _, _ = bvh.find_nearest(V(p))
            tt.append(q + n * luar)
            nn.append(n)
        tt.append(P + V((s * x0 * 0.80, -dl * 0.75, h * 0.78)))
        nn.append(V((0, 0.4, 1)))
        tmb((s * x0 * 0.90, 0.06, zb + 0.08))
        tmb((s * x0 * 0.95, -0.03, zb + 0.08))
        for f in (0.86, 0.70, 0.52, 0.36):
            q, n = kena(bvh, s * (x0 + b * 0.10 * (1 - f) ** 2), zp + H * f)
            tt.append(q + n * 0.013)
            nn.append(n)
        tmb((s * b * 1.2, -0.06, zp + H * 0.24))
        tmb((s * b * 1.2, 0.05, zp + H * 0.17))
        tt.append(P + V((s * w * 0.86, -dl * 0.5, -h * 0.82)))
        nn.append(V((s, 0.2, 0)))
        bag.append(pita3d('tali', tt, nn, lambda f: 0.033 if f < 0.62 else 0.033 - 0.017 * halus((f - 0.62) / 0.12), 0.0085, c * 0.92, 'kain', 48, 16, 3.0, bvh, 0.014, baju, zb - 0.14))
        q, n = kena(bvh, s * (x0 + b * 0.035), zp + H * 0.44)
        bag.append(kotak(q + n * 0.024, (0.026, 0.008, 0.011), lin('2B2E36'), 4, 'kulit_sepatu'))
    return gabung(bag, 'Tas')


def selempang(d, bvh, baju):
    zb, zp, b, t = d['j']['bahu'], d['j']['pinggul'], d['bahu'], d['dada']
    c, ak = lin(d['tas']), lin('E0B25A')
    H = zb - zp
    P = V((b * 1.02 + 0.075, 0.075, zp - 0.075))

    def kotak(pusat, u, warna, e=3.4, jenis='kulit_sepatu'):
        baris = []
        for i in range(1, 24):
            f = math.pi * i / 24
            cs, sn = se(f, e)
            baris.append(cincin(V(pusat) + V((0, 0, -cs * u[2])), V((u[0] * abs(sn), 0, 0)), V((0, u[1] * abs(sn), 0)), e, 40))
        return kisi('kotak', baris, warna, jenis)
    bag = [kotak(P, (0.050, 0.150, 0.110), c), kotak(P + V((0.012, 0, 0.034)), (0.048, 0.156, 0.084), c * 0.78), kotak(P + V((0.062, 0, -0.030)), (0.008, 0.018, 0.022), ak)]
    tt, nn = [], []

    def tmb(p, luar=0.013):
        q, n, _, _ = bvh.find_nearest(V(p))
        tt.append(q + n * luar)
        nn.append(n)
    tt.append(P + V((-0.01, -0.13, 0.085)))
    nn.append(V((1, -0.4, 0)))
    for f in (0.10, 0.32, 0.55, 0.78):
        x = b * 0.80 - (b * 1.42) * f
        q, n = kena(bvh, x, zp + 0.09 + (H - 0.09) * f)
        tt.append(q + n * 0.013)
        nn.append(n)
    tmb((-b * 0.62, -0.05, zb + 0.08))
    tmb((-b * 0.62, 0.05, zb + 0.08))
    for f in (0.78, 0.55, 0.32, 0.10):
        x = b * 0.80 - (b * 1.42) * f
        q, n = kena(bvh, x, zp + 0.09 + (H - 0.09) * f, False)
        tt.append(q + n * 0.013)
        nn.append(n)
    tt.append(P + V((-0.01, 0.13, 0.085)))
    nn.append(V((1, 0.4, 0)))
    if os.environ.get('UJI'):
        print([tuple(round(c, 3) for c in p) for p in tt])
    bag.append(pita3d('tali', tt, nn, 0.021, 0.0075, c * 0.85, 'kulit_sepatu', 72, 16, 3.0, bvh, 0.016, baju, zb - 0.16))
    return gabung(bag, 'Tas')


def gelang(d):
    k = {'sd': 1.0, 'smp': 1.12, 'sma': 1.28}[d['jenjang']]
    r = 0.86 if d['p'] else 1.0
    zb = d['j']['bahu']
    s = 1
    siku = V((s * (d['bahu'] + 0.085), 0.03, zb - 0.225 * k))
    g = V((s * (d['bahu'] + 0.115), -0.045, zb - 0.41 * k))
    a = (g - siku).normalized()
    p = siku.lerp(g, 0.84)
    R = 0.043 * r
    jam = d['jenjang'] == 'sma'
    c = lin('24262D') if jam and not d['p'] else (lin('E0B25A') if jam else lin(d['aksen']))
    bag = [pipa('g', [p - a * 0.013, p - a * 0.008, p + a * 0.008, p + a * 0.013], [R * 0.9, R * 1.08, R * 1.08, R * 0.9], c, 'kulit_sepatu', 28, 10)]
    if jam:
        q = p + V((s * R * 1.05, -0.006, 0.004))
        bag.append(bola('muka', q, (0.010, 0.021, 0.021), lin('C9CED6'), 'kulit_sepatu', 24))
        bag.append(bola('kaca', q + V((s * 0.004, 0, 0)), (0.009, 0.016, 0.016), lin('F7F8FA'), 'mata', 24))
    return gabung(bag, 'Gelang')


def bangun(d, kem, ker=None):
    bpy.context.view_layer.update()
    bvh = pohon(kem)
    if not ker:
        kerah(d, bvh)
        dasi(d, bvh)
    saku(d, bvh)
    kancing(d, bvh)
    (selempang if d['selempang'] else tas)(d, bvh, pohon(kem, bpy.data.objects['Lengan_Baju_L'], bpy.data.objects['Lengan_Baju_R']))
    if d['kode'] in ('bayu', 'arka', 'laras', 'tari') and not d['kerudung']:
        gelang(d)
