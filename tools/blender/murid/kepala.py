from bentuk import *


class Kepala:
    def __init__(k, d):
        k.d = d
        k.s = d['j']['skala']
        k.c = V((0, 0.0, d['j']['kepala']))
        k.a = V((0.445, 0.425, 0.445)) if d['p'] else V((0.455, 0.425, 0.435))
        k.dewasa = {'sd': 0.0, 'smp': 0.5, 'sma': 1.0}[d['jenjang']]

    def arah(k, az, el):
        a, e = math.radians(az), math.radians(el)
        return V((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))

    def dasar(k, n):
        p = d = n.normalized()
        e = 2.0 + 0.55 * halus(-d.z * 1.6 + 0.1)
        r = 1 / ((abs(d.x) / k.a.x) ** e + (abs(d.y) / k.a.y) ** e + (abs(d.z) / k.a.z) ** e) ** (1 / e)
        p = d * r
        bw = max(0.0, -p.z / k.a.z)
        depan = max(0.0, -d.y)
        if k.d['p']:
            rahang = 0.27 + 0.05 * k.dewasa
            p.x *= 1 - rahang * bw ** 2.6
        else:
            rahang = 0.17 + 0.03 * k.dewasa
            p.x *= 1 - rahang * bw ** 3.4
        p.y *= 1 - 0.12 * bw ** 2
        if d.y < 0:
            p.y *= 1 - 0.05 * halus((p.z + 0.02) / 0.3)
        pipi = (0.018 - 0.007 * k.dewasa) if not k.d['p'] else (0.02 - 0.006 * k.dewasa)
        for s in (-1, 1):
            q = (p - V((s * 0.27, -0.28, -0.17))).length
            p += V((s * 0.6, -0.8, 0)) * pipi * math.exp(-(q / 0.12) ** 2)
        q = math.hypot(p.x / 0.085, (p.z + 0.40) / 0.06)
        p.y -= (0.012 + 0.008 * k.dewasa) * math.exp(-q * q) * depan
        return p

    def titik(k, n, luar=0.0):
        n = n.normalized()
        return k.c + (k.dasar(n) + n * luar) * k.s

    def lok(k, az, el, luar=0.0):
        return k.titik(k.arah(az, el), luar)

    def bangun(k):
        kulit = lin(k.d['kulit'])
        merah = V((min(1, kulit.x * 1.02), kulit.y * 0.52, kulit.z * 0.5))
        nu, nv = 144, 96
        baris, warna = [], []
        hid = (0.027 if k.d['p'] else 0.034)
        for i in range(1, nv):
            f = math.pi * i / nv
            br, ww = [], []
            for j in range(nu):
                t = 2 * math.pi * j / nu
                n = V((math.sin(f) * math.cos(t), math.sin(f) * math.sin(t), -math.cos(f)))
                p = k.dasar(n)
                w = kulit.copy()
                if n.y < 0:
                    q = math.hypot(p.x / hid, (p.z + 0.115) / (hid * 0.88))
                    p.y -= (0.034 if k.d['p'] else 0.044) * (1 - q * q / 2.6) ** 0.9 if q * q < 2.6 else 0
                    w = campur(w, merah, 0.16 * math.exp(-q * q * 0.5))
                    for s in (-1, 1):
                        g = math.hypot((p.x - s * 0.262) / 0.088, (p.z + 0.165) / 0.062)
                        w = campur(w, merah, (0.36 if k.d['p'] else 0.26) * math.exp(-g * g))
                br.append(k.c + p * k.s)
                ww.append(w)
            baris.append(br)
            warna.append(ww)
        o = kisi('Kepala', baris, warna, 'kulit')
        return o

    def telinga(k):
        kulit = lin(k.d['kulit'])
        dlm = campur(kulit, V((kulit.x * 0.9, kulit.y * 0.45, kulit.z * 0.4)), 0.42)
        hasil = []
        from mathutils import Matrix
        u = (0.088, 0.112) if k.d['p'] else (0.098, 0.122)
        for s, n in ((-1, 'L'), (1, 'R')):
            p = k.lok(s * 95, -9, -0.014 if k.d['gaya'] in ('panjang', 'bob') else 0.022)
            m = Matrix.Rotation(s * math.radians(-50), 3, 'Z') @ Matrix.Rotation(s * math.radians(8), 3, 'Y')
            baris, w = [], []
            nn = 32
            prof = [(-0.034, 0.45), (-0.030, 0.8), (-0.012, 0.99), (0.006, 1.02), (0.019, 0.97), (0.023, 0.87), (0.017, 0.76), (0.004, 0.62), (-0.002, 0.4), (-0.002, 0.15)]
            for i, (h, r) in enumerate(prof):
                br = []
                for q in range(nn):
                    t = 2 * math.pi * q / nn
                    y, z = math.cos(t) * u[0] * r, math.sin(t) * u[1] * r
                    y *= 1 + 0.12 * math.sin(t)
                    br.append(p + (m @ V((s * h, y + 0.018, z))) * k.s)
                baris.append(br)
                w.append([campur(kulit, dlm, (i - 5) / 3 if i > 5 else 0)] * nn)
            hasil.append(kisi(f'Telinga_{n}', baris, w, 'kulit'))
        return hasil
