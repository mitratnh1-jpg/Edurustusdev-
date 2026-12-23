from bentuk import *

EKSPRESI = {
    'santai': dict(buka=1.0, atas=0.86, bawah=1.0, miring=0.0, iris=1.0, alis=0.0, alis_m=0.0, lebar=0.085, senyum=0.030, celah=0.0, gigi=0, lidah=0),
    'senang': dict(buka=1.0, atas=0.95, bawah=0.72, miring=0.0, iris=1.05, alis=0.018, alis_m=0.0, lebar=0.105, senyum=0.034, celah=0.082, gigi=1, lidah=1),
    'terkejut': dict(buka=1.14, atas=1.0, bawah=1.0, miring=0.0, iris=0.82, alis=0.034, alis_m=0.0, lebar=0.042, senyum=-0.004, celah=0.085, gigi=0, lidah=1, bulat=1),
    'fokus': dict(buka=0.92, atas=0.52, bawah=0.86, miring=-0.42, iris=1.0, alis=-0.036, alis_m=-0.44, lebar=0.066, senyum=0.012, celah=0.0, gigi=0, lidah=0, serong=0.014),
    'sedih': dict(buka=0.98, atas=0.66, bawah=1.0, miring=0.34, iris=1.06, alis=0.012, alis_m=0.46, lebar=0.056, senyum=-0.026, celah=0.0, gigi=0, lidah=0, turun=-0.02),
    'kedip': dict(tutup=1, arah=-0.55, buka=1.0, atas=1.0, bawah=1.0, miring=0.0, iris=1.0, alis=-0.004, alis_m=0.0, lebar=0.085, senyum=0.030, celah=0.0, gigi=0, lidah=0),
    'semangat': dict(tutup=1, buka=1.0, atas=1.0, bawah=1.0, miring=0.0, iris=1.0, alis=0.022, alis_m=0.0, lebar=0.125, senyum=0.040, celah=0.118, gigi=1, lidah=1),
}


class Bidang:
    def __init__(b, k, bvh):
        b.k, b.bvh = k, bvh

    def p(b, x, z, luar):
        s, c = b.k.s, b.k.c
        q, n = kena(b.bvh, c.x + x * s, c.z + z * s)
        return q + n * luar * s

    def kipas(b, nama, tengah, tepi, luar, warna, jenis, lapis=6, cembung=0.0):
        baris, w = [], []
        for i in range(lapis + 1):
            f = max(i / lapis, 0.02)
            baris.append([b.p(tengah[0] + (x - tengah[0]) * f, tengah[1] + (z - tengah[1]) * f, luar + cembung * (1 - f * f)) for x, z in tepi])
            w.append([warna(x, z, f) if callable(warna) else warna for x, z in tepi])
        return kisi(nama, baris, w, jenis, True, True, False)

    def pita(b, nama, garis, tebal_, luar, warna, jenis, timbul=0.006):
        n = len(garis)
        baris = []
        for i, (x, z) in enumerate(garis):
            a, c = garis[max(0, i - 1)], garis[min(n - 1, i + 1)]
            tx, tz = c[0] - a[0], c[1] - a[1]
            l = math.hypot(tx, tz) or 1
            nx, nz = -tz / l, tx / l
            h = tebal_(i / (n - 1)) if callable(tebal_) else tebal_
            br = []
            for q in range(12):
                t = 2 * math.pi * q / 12
                br.append(b.p(x + nx * h * math.cos(t), z + nz * h * math.cos(t), luar + timbul * math.sin(t) * min(1, h / 0.006)))
            baris.append(br)
        return kisi(nama, baris, warna, jenis)


def garis_mata(d, E, s):
    p = d['p']
    dw = {'sd': 0.0, 'smp': 0.5, 'sma': 1.0}[d['jenjang']]
    hw = (0.092 if p else 0.086) - 0.004 * dw
    hh = ((0.112 if p else 0.098) - 0.013 * dw) * E['buka']
    cx, cz = s * (0.168 if p else 0.172), -0.035
    tepi = []
    N = 48
    for i in range(N):
        t = 2 * math.pi * i / N
        c, si = se(t, 2.25)
        luar = c * s
        x, z = c * hw, si * hh
        z += 0.007 * luar * (1.25 if p else 0.7)
        batas = hh * E['atas'] + E['miring'] * hh * -luar * 0.55
        if z > 0:
            lengk = 1 - 0.30 * (c * c)
            z = min(z, max(batas, 0.05 * hh) * lengk if E['atas'] < 0.99 else z)
        if z < 0:
            z *= E['bawah']
        tepi.append((cx + x, cz + z))
    return (cx, cz), hw, hh, tepi


def jarak_tepi(o, a, tepi):
    dx, dz = math.cos(a), math.sin(a)
    m = 9.0
    n = len(tepi)
    for i in range(n):
        x1, z1 = tepi[i][0] - o[0], tepi[i][1] - o[1]
        x2, z2 = tepi[(i + 1) % n][0] - o[0], tepi[(i + 1) % n][1] - o[1]
        ex, ez = x2 - x1, z2 - z1
        D = dx * ez - dz * ex
        if abs(D) < 1e-9:
            continue
        r = (x1 * ez - z1 * ex) / D
        u = (x1 * dz - z1 * dx) / D
        if r > 0 and -0.001 <= u <= 1.001:
            m = min(m, r)
    return m


def lingkar(o, r, tepi, n=40, kx=1.0, sisa=0.003):
    h = []
    for i in range(n):
        a = 2 * math.pi * i / n
        q = r / math.sqrt((math.cos(a) / kx) ** 2 + math.sin(a) ** 2)
        q = min(q, max(0.001, jarak_tepi(o, a, tepi) - sisa))
        h.append((o[0] + math.cos(a) * q, o[1] + math.sin(a) * q))
    return h


def bangun(k, kep, nama):
    d, E = k.d, EKSPRESI[nama]
    B = Bidang(k, pohon(kep))
    p = d['p']
    dw = {'sd': 0.0, 'smp': 0.5, 'sma': 1.0}[d['jenjang']]
    gelap = lin('1C1210')
    alisw = campur(lin(d['rambut']), lin(d['ujung']), 0.35)
    kulit = lin(d['kulit'])
    for s, n in ((-1, 'L'), (1, 'R')):
        o, hw, hh, tepi = garis_mata(d, E, s)
        bag = []
        if E.get('tutup'):
            g = []
            for i in range(17):
                u = -1 + 2 * i / 16
                g.append((o[0] + u * hw * 0.98, o[1] - 0.045 + 0.075 * (1 - abs(u) ** 2.1) * E.get('arah', 1)))
            bag.append(B.pita('l', g, lambda t: 0.0135 * (0.35 + 0.65 * math.sin(math.pi * min(1, max(0, t))) ** 0.5), 0.006, gelap, 'rambut'))
            if p:
                for q in range(2):
                    x0, z0 = o[0] + s * hw * (0.93 - q * 0.17), o[1] - 0.036 + q * 0.028
                    bag.append(B.pita('b', [(x0, z0), (x0 + s * 0.020, z0 + 0.012), (x0 + s * 0.036, z0 + 0.030)], lambda t: 0.0078 * (1 - t) + 0.001, 0.007, gelap, 'rambut'))
        else:
            putih = lin('FBFAF7')
            bag.append(B.kipas('w', o, tepi, 0.0035, lambda x, z, f: campur(putih, putih * 0.72, halus((z - o[1]) / hh * 1.5 - 0.45)), 'mata', 6, 0.004))
            io = (o[0] - s * 0.012, o[1] - 0.004 + (0.012 if nama == 'sedih' else 0))
            ri = (0.082 if p else 0.074) * E['iris'] * (1 - 0.06 * dw)
            kz = 0.90
            tua, muda, terang = lin('2A130B'), lin('5E3016'), lin('A8622E')
            bag.append(B.kipas('i0', io, lingkar(io, ri * 1.0, tepi, kx=kz), 0.0075, tua, 'mata', 4, 0.003))

            def wi(x, z, f):
                g = (z - io[1]) / ri
                return campur(campur(muda, terang, halus(-g * 1.3 + 0.15)), tua, halus(g * 1.4 - 0.1))
            bag.append(B.kipas('i1', io, lingkar(io, ri * 0.86, tepi, kx=kz), 0.0095, wi, 'mata', 7, 0.003))
            bag.append(B.kipas('i2', io, lingkar(io, ri * 0.50, tepi, kx=kz), 0.0125, lin('0D0706'), 'mata', 4, 0.002))
            for hx, hz, hr in ((-0.024, 0.030, 0.0205), (0.026, -0.026, 0.0095)):
                h0 = (io[0] + hx, io[1] + hz * E['buka'] * (0.75 if E['atas'] < 0.6 else 1))
                if jarak_tepi(h0, 1.57, tepi) < 1 and jarak_tepi(h0, -1.57, tepi) < 1:
                    bag.append(B.kipas('h', h0, lingkar(h0, hr, tepi, 20), 0.016, lin('FFFFFF'), 'mata', 2, 0.001))
            N = len(tepi)
            ats = [tepi[i % N] for i in range(-1, N // 2 + 2)]
            if s > 0:
                ats = ats[::-1]
            tb = 0.0125 if p else 0.0088
            bag.append(B.pita('l', ats, lambda t: tb * (0.25 + 0.75 * halus(t * 2.2) * (1 if t < 0.93 else (1 - t) / 0.07 * 0.6 + 0.4)), 0.011, gelap, 'rambut'))
            if p:
                for q in range(2):
                    i = -1 + q * 3
                    x0, z0 = tepi[i % N] if s > 0 else tepi[(N // 2 - i) % N]
                    bag.append(B.pita('b', [(x0 - s * 0.006, z0), (x0 + s * 0.016, z0 + 0.012 + q * 0.004), (x0 + s * 0.030, z0 + 0.030 + q * 0.006)], lambda t: 0.0085 * (1 - t) + 0.001, 0.011, gelap, 'rambut'))
            lip = [(x + (x - o[0]) * 0.05, z + 0.024) for x, z in ats[3:-3]]
            bag.append(B.pita('lipat', lip, lambda t: 0.0032 * math.sin(math.pi * t) ** 0.6 + 0.0004, 0.0005, kulit * 0.62, 'kulit', 0.0022))
        gabung(bag, f'Mata_{n}')
        az = o[1] + 0.150 + 0.004 * dw + E['alis']
        th = (0.0125 if p else 0.0185 + 0.003 * dw)
        lb = 0.074 if p else 0.082
        lk = 0.026 if p else 0.022
        g = []
        for i in range(13):
            u = -1 + 2 * i / 12
            dlm = -u
            z = az + lk * (1 - (u - 0.15) ** 2) - 0.012 * (u if u > 0 else 0) + (E['alis_m'] + (0.16 if p else 0.05)) * 0.060 * dlm - (0.008 * u if not p else 0)
            g.append((o[0] + s * u * lb, z))
        if s < 0:
            pass
        bentuk_ = (lambda t: th * (0.62 + 0.55 * halus(t * 4)) * (1 - 0.85 * halus((t - 0.45) / 0.55))) if not p else (lambda t: th * (0.45 + 0.6 * halus(t * 3)) * (1 - 0.88 * halus((t - 0.4) / 0.6)))
        gabung([B.pita('a', g, bentuk_, 0.004, alisw, 'rambut', 0.009)], f'Alis_{n}')
    mulut(k, B, E, d)


def mulut(k, B, E, d):
    z0 = -0.232 + E.get('turun', 0)
    w, sm, cl = E['lebar'], E['senyum'], E['celah']
    p = d['p']
    if p:
        w *= 0.9
    N = 28
    bibir = lin('8C2F2B') if p else lin('7A2C25')
    kulit = lin(d['kulit'])
    bag = []

    def atas(u):
        if E.get('bulat'):
            return z0 + cl * 0.45 * math.sqrt(max(0, 1 - u * u))
        return z0 - sm * (1 - u * u) + E.get('serong', 0) * u + 0.004 * (abs(u) ** 6) * (1 if sm > 0 else -1)

    def bawah(u):
        if E.get('bulat'):
            return z0 - cl * 0.55 * math.sqrt(max(0, 1 - u * u))
        return atas(u) - cl * (1 - abs(u) ** 2.4) ** 0.75

    def lembar(nama, fa, fb, luar, warna, jenis='mulut', L=6):
        baris, ww = [], []
        for j in range(L + 1):
            t = j / L
            br = []
            for i in range(N + 1):
                u = -1 + 2 * i / N
                a, b = fa(u), fb(u)
                br.append(B.p(u * w, a + (b - a) * t, luar))
            baris.append(br[::-1])
            ww.append([warna(t) if callable(warna) else warna] * (N + 1))
        return kisi(nama, baris, ww, jenis, False)
    if cl > 0:
        bag.append(lembar('dalam', atas, bawah, 0.0025, lambda t: campur(lin('3A0E10'), lin('6A1C1E'), t)))
        if E['lidah']:
            f = lambda u: bawah(u) + (atas(u) - bawah(u)) * 0.44 * max(0, 1 - (u / 0.72) ** 2) ** 0.5 if abs(u) < 0.72 else bawah(u)
            bag.append(lembar('lidah', f, bawah, 0.0045, lin('DE6B66'), 'mulut', 4))
        if E['gigi']:
            gg = 0.30
            f = lambda u: max(bawah(u), atas(u) - max(0.0, cl * gg * (1 - abs(u) ** 5)))
            bag.append(lembar('gigi', atas, f, 0.006, lin('FFFDF8'), 'mata', 3))
        gb = [(u * w, bawah(u)) for u in [-1 + 2 * i / N for i in range(N + 1)]]
        bag.append(B.pita('bb', gb, lambda t: 0.0046, 0.0035, bibir, 'mulut', 0.003))
    ga = [(u * w, atas(u)) for u in [-1 + 2 * i / N for i in range(N + 1)]]
    tb = 0.0062 if cl == 0 else 0.0048
    bag.append(B.pita('ba', ga, lambda t: tb * (0.45 + 0.55 * math.sin(math.pi * t) ** 0.5), 0.0045, bibir, 'mulut', 0.003))
    if not E.get('bulat') and sm > 0.01:
        for s in (-1, 1):
            x, z = s * w * 1.03, atas(s) + 0.002
            bag.append(B.pita('sudut', [(x - s * 0.004, z + 0.010), (x + s * 0.004, z + 0.002), (x + s * 0.002, z - 0.008)], lambda t: 0.0034 * math.sin(math.pi * t) + 0.0006, 0.001, kulit * 0.58, 'kulit', 0.002))
    gabung(bag, 'Mulut')
