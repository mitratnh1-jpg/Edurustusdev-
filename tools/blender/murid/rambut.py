from bentuk import *
import random


class Rambut:
    def __init__(r, k):
        r.k = k
        r.akar_, r.ujung_ = lin(k.d['rambut']), lin(k.d['ujung'])
        r.bag = []
        r.acak = random.Random(5)

    def helai(r, titik, lebar, tebal_, runcing=1.0, akar=0.55, alur=2, terang=0.0, n=20, pusat=None, normal=None, puncak=0.35):
        c = pusat if pusat is not None else r.k.c
        p = lentur(titik, n)
        baris, w = [], []
        A, Bw = 14, 6
        Slama = None
        for i, q in enumerate(p):
            t = i / n
            T = (p[min(n, i + 1)] - p[max(0, i - 1)]).normalized()
            N = V(normal(t)) if normal else (q - c)
            N = (N - T * N.dot(T))
            if N.length < 1e-4:
                N = V((0, 0, 1)) - T * T.z
            N.normalize()
            S = T.cross(N).normalized()
            if Slama is not None and S.dot(Slama) < 0:
                S, N = -S, N
            Slama = S
            kv = akar + (1 - akar) * halus(t / puncak) if t < puncak else (1 - ((t - puncak) / (1 - puncak)) ** (1.7 * runcing)) ** 0.9
            kv = max(kv, 0.02)
            wl, th = lebar * kv, tebal_ * (0.35 + 0.65 * kv)
            if t > 0.93:
                th *= 1 - 0.6 * (t - 0.93) / 0.07
            br, ww = [], []
            for a in range(A + 1):
                u = -1 + 2 * a / A
                g = 0.13 * (0.5 - 0.5 * math.cos(math.pi * alur * (u + 1))) * kv if alur else 0
                h = th * (max(0, 1 - u * u) ** 0.62) * (1 - g * 1.6)
                br.append(q + S * (u * wl) + N * h)
                ww.append(campur(campur(r.akar_, r.ujung_, halus(t * 1.05 - 0.12) * 0.9 + terang), r.akar_ * 0.62, g * 3.2 + (0.25 if abs(u) > 0.9 else 0)))
            for a in range(1, Bw):
                u = 1 - 2 * a / Bw
                br.append(q + S * (u * wl) - N * (th * 0.42 * (1 - u * u) ** 0.5))
                ww.append(r.akar_ * 0.7)
            baris.append(br)
            w.append(ww)
        r.bag.append(kisi('helai', baris, w, 'rambut'))

    def rebah(r, jalur, lebar, tebal_, **o):
        r.helai([r.k.lok(a, e, l) for a, e, l in jalur], lebar * r.k.s, tebal_ * r.k.s, **o)

    def bebas(r, jalur, lebar, tebal_, **o):
        r.helai([r.k.c + V(q) * r.k.s for q in jalur], lebar * r.k.s, tebal_ * r.k.s, **o)

    def jambul(r, az, el, sapu, panjang, angkat, lebar, tebal_, naik=1.0, belok=(0, 0, 0), **o):
        n = r.k.arah(az, el)
        P = r.k.titik(n, 0.012)
        a = V(sapu)
        a = (a - n * a.dot(n) * 0.85).normalized()
        q = r.k.s
        j = [P - n * 0.03 * q - a * 0.06 * q, P + n * angkat * 0.62 * q + a * panjang * 0.16 * q, P + n * angkat * q + a * panjang * 0.58 * q, P + n * angkat * naik * q + a * panjang * q + V(belok) * q]
        o.setdefault('akar', 0.92)
        o.setdefault('puncak', 0.3)
        r.helai(j, lebar * q, tebal_ * q, normal=lambda t: n, **o)

    def tempurung(r, garis, luar=0.03, puncak=(0, 78), alur=26, dalam_=0.006):
        nu, nv = 156, 40
        a0, e0 = puncak
        P = r.k.arah(a0, e0)
        U = P.cross(V((0, 0, 1)) if abs(P.z) < 0.98 else V((1, 0, 0))).normalized()
        W = P.cross(U)
        baris, w = [], []
        for i in range(nv + 1):
            f = i / nv
            br, ww = [], []
            for j in range(nu):
                t = 2 * math.pi * j / nu
                lo, hi = 0.0, math.pi * 0.98
                for _ in range(18):
                    m = (lo + hi) / 2
                    n = P * math.cos(m) + (U * math.cos(t) + W * math.sin(t)) * math.sin(m)
                    az = math.degrees(math.atan2(n.x, -n.y))
                    el = math.degrees(math.asin(max(-1, min(1, n.z))))
                    if el > garis(abs(az)):
                        lo = m
                    else:
                        hi = m
                m = max(0.01, lo) * max(f, 0.004)
                n = P * math.cos(m) + (U * math.cos(t) + W * math.sin(t)) * math.sin(m)
                g = 0.5 - 0.5 * math.cos(t * alur)
                l = luar * (1 - f ** 9) + 0.002 - dalam_ * g * halus(f * 3) * (1 - f ** 5)
                br.append(r.k.titik(n, l))
                ww.append(campur(campur(r.akar_, r.ujung_, 0.25 * f), r.akar_ * 0.6, g * 0.7 * halus(f * 3)))
            baris.append(br)
            w.append(ww)
        r.bag.append(kisi('tempurung', baris, w, 'rambut', True, True, False))

    def selesai(r, nama='Rambut'):
        o = gabung(r.bag, nama)
        r.bag = []
        return o


def garis_pria(tengkuk=-44, pelipis=16, tengah=34):
    def f(a):
        if a < 48:
            return tengah - (tengah - 30) * (a / 48) ** 1.5
        if a < 72:
            return 30 + (pelipis - 34) * halus((a - 48) / 24) + 0
        if a < 84:
            return (pelipis - 4) + (-16 - (pelipis - 4)) * halus((a - 72) / 10)
        if a < 108:
            return 10
        return 10 + (tengkuk - 10) * halus((a - 106) / 18)
    return f


def garis_wanita(tengkuk=-28, tengah=34):
    def f(a):
        if a < 50:
            return tengah - (tengah - 29) * (a / 50) ** 1.3
        if a < 84:
            return 29 + (-18 - 29) * halus((a - 50) / 26)
        if a < 110:
            return 9
        return 9 + (tengkuk - 9) * halus((a - 108) / 16)
    return f


def bangun(k):
    r = Rambut(k)
    globals()['gaya_' + k.d['gaya']](r, k)
    r.selesai()
    if k.d['gaya'] == 'ekor':
        jepit(k)


def karet(k, pusat, arah, R, tb, warna, nama):
    a = V(arah).normalized()
    u = a.cross(V((0, 0, 1)) if abs(a.z) < 0.9 else V((0, 1, 0))).normalized()
    w = a.cross(u)
    baris = []
    for i in range(36):
        t = 2 * math.pi * i / 36
        rr = R * (1 + 0.05 * math.sin(t * 9))
        c = pusat + (u * math.cos(t) + w * math.sin(t)) * rr
        ke = (c - pusat).normalized()
        baris.append([c + ke * math.cos(q) * tb + a * math.sin(q) * tb * 1.35 for q in [2 * math.pi * z / 14 for z in range(14)]])
    baris.append(baris[0])
    return kisi(nama, baris, warna, 'kain', True, False, False)


def gaya_jabrik(r, k):
    r.tempurung(garis_pria(), 0.045, (0, 74))
    for a in (-150, -120, 180, 150, 120):
        r.rebah([(a, 32, 0.045), (a * 1.0, 5, 0.052), (a * 0.985, -20, 0.045), (a * 0.97, -36, 0.05)], 0.085, 0.030)
    for s in (-1, 1):
        r.rebah([(s * 66, 40, 0.04), (s * 77, 16, 0.045), (s * 79, -6, 0.025), (s * 78, -20, 0.012)], 0.055, 0.024)
        r.rebah([(s * 100, 46, 0.04), (s * 108, 26, 0.055), (s * 118, 6, 0.05), (s * 126, -8, 0.07)], 0.09, 0.032)
    poni = [(-10, 60, -34, 34, -56, 15, 0.09), (-4, 62, -18, 38, -36, 14, 0.09), (2, 62, -2, 40, -16, 16, 0.085), (8, 62, 14, 38, 6, 17, 0.08), (12, 60, 30, 36, 30, 16, 0.085), (18, 58, 46, 34, 54, 14, 0.085)]
    for a0, e0, a1, e1, a2, e2, lb in poni:
        r.rebah([(a0, e0, 0.055), (a1, e1 + 4, 0.085), ((a1 + a2) / 2, (e1 + e2) / 2, 0.062), (a2, e2, 0.030)], lb, 0.036)
    for az, el, pj, ag, lb in ((180, 16, 0.24, 0.05, 0.12), (145, 22, 0.24, 0.05, 0.11), (-145, 22, 0.25, 0.05, 0.11), (110, 36, 0.22, 0.05, 0.10), (-110, 36, 0.27, 0.06, 0.11),
                               (180, 42, 0.27, 0.07, 0.13), (135, 48, 0.25, 0.07, 0.12), (-135, 48, 0.28, 0.08, 0.12), (75, 50, 0.18, 0.05, 0.11), (-75, 50, 0.29, 0.08, 0.12)):
        n = k.arah(az, el)
        r.jambul(az, el, (n.x * 0.9 - 0.22, n.y * 0.8 + 0.1, 0.45 if el > 40 else -0.9), pj * (0.85 if el > 40 else 1.0), ag if el > 40 else 0.045, lb, 0.055, naik=1.25 if el > 40 else 0.9, alur=2)
    for az, el, pj, ag, lb, bk in ((170, 68, 0.24, 0.09, 0.13, 0.04), (75, 66, 0.22, 0.08, 0.12, 0.0), (-95, 68, 0.25, 0.09, 0.13, 0.03), (20, 82, 0.27, 0.11, 0.14, 0.06), (-30, 66, 0.27, 0.10, 0.13, 0.04), (30, 60, 0.27, 0.09, 0.13, 0.03)):
        r.jambul(az, el, (-0.85, -0.35 if abs(az) < 90 else 0.25, 0.75), pj, ag, lb, 0.066, naik=1.35, belok=(0, 0, bk), alur=2)


def gaya_kuncir(r, k):
    r.tempurung(garis_wanita(-46, 46), 0.036, (0, 66), 40, 0.008)
    for s in (-1, 1):
        for i, (a2, e2, lb) in enumerate(((62, 6, 0.085), (50, 12, 0.09), (36, 17, 0.09), (22, 22, 0.085), (10, 28, 0.065))):
            r.rebah([(s * 1.5, 64, 0.045), (s * (a2 * 0.38 + 1.5), 50, 0.078), (s * a2 * 0.86, 33, 0.074), (s * a2 * 1.04, e2, 0.034)], lb, 0.032, alur=2)
        r.rebah([(s * 52, 44, 0.03), (s * 66, 24, 0.052), (s * 72, 0, 0.032), (s * 70, -24, 0.022), (s * 66, -36, 0.028)], 0.052, 0.024)
        for a0, e0 in ((30, 62), (60, 58), (100, 60), (140, 52), (165, 34)):
            r.rebah([(s * a0 * 0.75, e0 + 8, 0.034), (s * (a0 * 0.6 + 44), e0 * 0.55 + 20, 0.05), (s * 101, 29, 0.055)], 0.085, 0.022, runcing=1.3, akar=0.06, puncak=0.5)
        for a0, e0 in ((172, 8), (150, -8), (128, -14), (165, -20)):
            r.rebah([(s * a0, e0, 0.03), (s * (a0 * 0.55 + 46), e0 * 0.5 + 12, 0.045), (s * 103, 27, 0.05)], 0.085, 0.022, runcing=1.3, akar=0.06, puncak=0.5)
        P = k.lok(s * 101, 28, 0.075)
        karet(k, P, (s * 1.0, 0.12, 0.42), 0.074 * k.s, 0.028 * k.s, lin(k.d['aksen']), 'Karet_' + ('L' if s < 0 else 'R'))
        O = P - k.c
        for dx, dy, lb, pj, ls in ((0.0, 0.0, 0.125, 1.0, 0), (0.03, -0.06, 0.09, 0.9, 1), (0.02, 0.065, 0.09, 0.93, 1), (-0.035, -0.02, 0.085, 0.84, 1), (0.055, 0.01, 0.08, 0.98, 1)):
            j = [O + V((-s * 0.02, 0, -0.01)), O + V((s * (0.10 + dx), dy, 0.055)), O + V((s * (0.215 + dx), dy * 1.4, -0.03)), O + V((s * (0.235 + dx), dy * 1.6, -0.20 * pj)), O + V((s * (0.185 + dx), dy * 1.3, -0.37 * pj)), O + V((s * (0.20 + dx * 1.4), dy * 0.8 - 0.02, -0.52 * pj)), O + V((s * (0.27 + dx * 1.6), dy * 0.5 - 0.035, -0.585 * pj))]
            r.bebas(j, lb, 0.082 if not ls else 0.05, akar=0.42, puncak=0.38, alur=3, n=30, runcing=1.15, normal=lambda t, ss=s, yy=dy: V((ss * (1 if t > 0.15 else 0.5), yy * 6, 0.5 if t < 0.3 else 0.0)))


def gaya_samping(r, k):
    r.tempurung(garis_pria(-44, 16, 50), 0.04, (24, 72))
    for a in (-155, -128, 180, 152, 126):
        r.rebah([(a, 40, 0.04), (a, 10, 0.055), (a * 0.985, -16, 0.045), (a * 0.96, -35, 0.036)], 0.09, 0.028)
    for s in (-1, 1):
        r.rebah([(s * 64, 42, 0.035), (s * 76, 18, 0.045), (s * 79, -4, 0.026), (s * 78, -17, 0.012)], 0.055, 0.024)
        r.rebah([(s * 96, 50, 0.035), (s * 106, 28, 0.052), (s * 117, 6, 0.045), (s * 126, -10, 0.045)], 0.09, 0.030)
    for i, (e0, a1, e1, a2, e2, a3, e3, lb) in enumerate(((70, 0, 60, -34, 42, -58, 18, 0.10), (64, 4, 52, -24, 36, -44, 14, 0.10), (58, 8, 45, -12, 31, -28, 13, 0.09), (54, 14, 40, 0, 28, -11, 14, 0.075))):
        r.rebah([(26, e0, 0.055), (a1, e1, 0.105 - i * 0.008), (a2, e2, 0.092 - i * 0.008), (a3, e3, 0.034)], lb, 0.044, puncak=0.45, alur=3)
    for a1, e1, a2, e2, lb in ((44, 44, 56, 15, 0.085), (54, 54, 74, 30, 0.085), (34, 40, 40, 16, 0.06)):
        r.rebah([(27, 60, 0.05), (a1, e1 + 5, 0.078), (a2, (e1 + e2) / 2, 0.065), (a2 + 3, e2, 0.032)], lb, 0.036)
    for e0, a1, e1, a2, e2 in ((78, -40, 72, -74, 40), (84, -80, 70, -100, 36), (86, -130, 66, -132, 34), (84, 170, 66, 172, 30), (80, 110, 64, 118, 32), (76, 70, 62, 88, 36)):
        r.rebah([(26, e0 - 6, 0.05), (a1, e1, 0.085), (a2, (e1 + e2) / 2, 0.075), (a2 * 1.03, e2, 0.05)], 0.105, 0.036, puncak=0.45, alur=3)
    r.jambul(150, 78, (-0.5, 0.3, 0.8), 0.16, 0.10, 0.07, 0.036, naik=1.2)


def gaya_ekor(r, k):
    r.tempurung(garis_wanita(-46), 0.036, (0, 70), 44, 0.009)
    for a2, e2, a1, lb in ((-60, 8, -40, 0.085), (-42, 13, -30, 0.09), (-24, 15, -16, 0.085), (-7, 17, -4, 0.08), (9, 20, 9, 0.065), (54, 10, 40, 0.085), (37, 15, 26, 0.085), (22, 19, 18, 0.065)):
        r.rebah([(6, 64, 0.045), (a1, 46, 0.08), (a2 * 0.95, 30, 0.070), (a2, e2, 0.032)], lb, 0.034)
    for s in (-1, 1):
        r.rebah([(s * 54, 42, 0.03), (s * 68, 22, 0.052), (s * 72, -4, 0.034), (s * 68, -27, 0.03), (s * 60, -40, 0.045)], 0.058, 0.026)
    A = (180, 52)
    for a0, e0 in ((-168, -18), (-140, -14), (-116, 4), (-100, 30), (168, -18), (140, -14), (116, 4), (100, 30), (180, -4)):
        ta = 180 if a0 > 0 else -180
        r.rebah([(a0, e0, 0.032), ((a0 * 0.6 + ta * 0.4) if abs(a0) > 90 else a0 * 1.9, e0 * 0.5 + 32 if abs(a0) > 90 else 72, 0.05), (ta * 0.975, 50, 0.055)], 0.085, 0.022, runcing=1.3, akar=0.06, puncak=0.5)
    P = k.lok(180, 52, 0.07)
    karet(k, P, (0, 0.75, 0.75), 0.082 * k.s, 0.032 * k.s, lin(k.d['aksen']), 'Karet')
    O = P - k.c
    for dx, dz, lb, pj, ls in ((0.0, 0.0, 0.14, 1.0, 0), (-0.075, 0.0, 0.095, 0.95, 1), (0.075, 0.0, 0.095, 0.9, 1), (0.0, 0.05, 0.10, 1.04, 1), (-0.04, -0.06, 0.09, 0.84, 1), (0.045, -0.055, 0.085, 0.8, 1)):
        j = [O + V((0, -0.02, -0.02)), O + V((dx * 0.7, 0.09, 0.10 + dz)), O + V((dx * 1.3, 0.24 + dz * 0.4, 0.08 + dz * 0.6)), O + V((dx * 1.7, 0.32 + dz * 0.5, -0.12 * pj)), O + V((dx * 1.6, 0.29 + dz * 0.4, -0.36 * pj)), O + V((dx * 1.4, 0.27 + dz * 0.3, -0.55 * pj)), O + V((dx * 2.0, 0.34 + dz * 0.3, -0.70 * pj))]
        r.bebas(j, lb, 0.09 if not ls else 0.052, akar=0.4, puncak=0.38, alur=3, n=30, runcing=1.15, normal=lambda t, x=dx, z=dz: V((x * 7, 1.0 if t > 0.25 else 0.3, 0.6 if t < 0.35 else 0)))


def gaya_tekstur(r, k):
    r.tempurung(garis_pria(-40, 14), 0.024, (0, 72), 60, 0.003)
    for s in (-1, 1):
        r.rebah([(s * 64, 38, 0.018), (s * 76, 16, 0.022), (s * 79, -4, 0.014), (s * 79, -18, 0.008)], 0.05, 0.014, alur=3)
    for a in (-150, -118, 180, 150, 118):
        r.rebah([(a, 56, 0.05), (a, 38, 0.062), (a, 20, 0.05), (a * 0.99, 8, 0.03)], 0.10, 0.034, alur=3)
    for s in (-1, 1):
        for a, e in ((60, 52), (84, 52)):
            r.rebah([(s * a * 0.7, 72, 0.06), (s * a, e + 6, 0.082), (s * (a + 8), e - 14, 0.06), (s * (a + 12), e - 26, 0.028)], 0.10, 0.038, alur=3)
    for az, el, pj, ag, lb in ((180, 58, 0.20, 0.07, 0.12), (140, 56, 0.19, 0.07, 0.11), (-140, 56, 0.20, 0.07, 0.11), (95, 56, 0.18, 0.07, 0.11), (-95, 56, 0.20, 0.07, 0.11), (160, 74, 0.21, 0.09, 0.12), (-110, 74, 0.22, 0.10, 0.12), (70, 72, 0.21, 0.10, 0.12), (0, 84, 0.24, 0.12, 0.13)):
        r.jambul(az, el, (-0.35, 0.8, 0.35), pj, ag, lb, 0.066, naik=0.85, alur=3)
    for az, el, pj, ag, lb in ((40, 58, 0.24, 0.13, 0.115), (14, 60, 0.26, 0.15, 0.12), (-14, 60, 0.27, 0.155, 0.12), (-40, 58, 0.25, 0.14, 0.115)):
        r.jambul(az, el, (-0.45, 0.5, 0.65), pj, ag, lb, 0.075, naik=1.05, belok=(-0.03, 0.02, 0.0), alur=3)
    for az, el, pj, ag, lb in ((58, 46, 0.20, 0.09, 0.10), (42, 42, 0.24, 0.12, 0.10), (26, 41, 0.27, 0.145, 0.10), (9, 41, 0.29, 0.16, 0.10), (-9, 41, 0.30, 0.17, 0.10), (-26, 41, 0.29, 0.155, 0.10), (-42, 42, 0.26, 0.13, 0.10), (-58, 46, 0.22, 0.09, 0.10)):
        r.jambul(az, el, (-0.42, 0.18, 0.9), pj, ag, lb, 0.075, naik=1.15, belok=(-0.045, 0.03, 0.01), alur=3)


def gaya_panjang(r, k):
    r.tempurung(garis_wanita(-46, 52), 0.038, (14, 68), 40, 0.007)
    for e0, a1, e1, a2, e2, a3, e3, lb in ((66, -10, 54, -36, 38, -60, 10, 0.105), (60, -4, 46, -22, 33, -42, 12, 0.095), (56, 4, 41, -8, 29, -24, 15, 0.08)):
        r.rebah([(16, e0, 0.05), (a1, e1, 0.088), (a2, e2, 0.080), (a3, e3, 0.034)], lb, 0.038, puncak=0.45, alur=3)
    for a1, e1, a2, e2, lb in ((34, 44, 50, 14, 0.09), (46, 52, 66, 22, 0.09)):
        r.rebah([(17, 62, 0.05), (a1, e1 + 5, 0.080), (a2, (e1 + e2) / 2, 0.065), (a2 + 3, e2, 0.030)], lb, 0.036, alur=3)
    c = k.c / k.s
    for s in (-1, 1):
        r.bebas([(s * 0.24, -0.17, 0.32), (s * 0.40, -0.19, 0.12), (s * 0.445, -0.17, -0.10), (s * 0.41, -0.19, -0.32), (s * 0.35, -0.23, -0.50), (s * 0.33, -0.24, -0.60)], 0.062, 0.034, akar=0.5, n=26, alur=2, normal=lambda t, q=s: V((q, -0.55, 0)))
        r.bebas([(s * 0.22, 0.02, 0.38), (s * 0.44, 0.05, 0.16), (s * 0.50, 0.09, -0.10), (s * 0.455, 0.12, -0.36), (s * 0.40, 0.12, -0.58), (s * 0.40, 0.09, -0.73)], 0.125, 0.052, akar=0.6, n=28, alur=3, puncak=0.5, normal=lambda t, q=s: V((q, 0.25, 0)))
        r.bebas([(s * 0.16, 0.14, 0.40), (s * 0.36, 0.24, 0.16), (s * 0.41, 0.29, -0.12), (s * 0.36, 0.30, -0.40), (s * 0.31, 0.28, -0.64), (s * 0.30, 0.25, -0.79)], 0.13, 0.055, akar=0.6, n=28, alur=3, puncak=0.5, normal=lambda t, q=s: V((q, 1.0, 0)))
    for x in (-0.17, 0.0, 0.17):
        r.bebas([(x * 0.6, 0.16, 0.42), (x * 1.1, 0.38, 0.18), (x * 1.2, 0.45, -0.12), (x * 1.15, 0.41, -0.42), (x * 1.0, 0.36, -0.67), (x * 0.95, 0.34, -0.83)], 0.135, 0.058, akar=0.6, n=28, alur=3, puncak=0.5, normal=lambda t, q=x: V((q * 1.5, 1, 0)))
    baris = []
    for i in range(41):
        t = math.radians(-98 + 196 * i / 40)
        n = V((math.sin(t), -0.10 + 0.10 * math.cos(t), math.cos(t))).normalized()
        q = k.titik(n, 0.050 + 0.020 * halus((abs(math.degrees(t)) - 40) / 30))
        T = V((math.cos(t), 0, -math.sin(t)))
        W = n.cross(T).normalized()
        lb = 0.032 * k.s
        baris.append([q + W * lb * math.cos(z) + n * 0.013 * math.sin(z) for z in [2 * math.pi * y / 14 for y in range(14)]])
    kisi('Bando', baris, lin(k.d['aksen']), 'kain')


def jepit(k):
    bag = []
    for i, (az, el) in enumerate(((47, 27), (51, 21))):
        a, b = k.lok(az - 7, el + 5, 0.112), k.lok(az + 8, el - 3, 0.098)
        n = k.arah(az, el)
        bag.append(pipa('j', [a, (a + b) / 2 + n * 0.008, b], [0.011, 0.014, 0.011], lin(k.d['aksen']), 'kulit_sepatu', 14, 10, 0.6, tuple(n)))
    gabung(bag, 'Jepit')


def gaya_bob(r, k):
    r.tempurung(garis_wanita(-46, 46), 0.036, (0, 70), 40, 0.007)
    for a2, e2, a1, lb in ((-64, 4, -42, 0.09), (-46, 11, -32, 0.09), (-28, 14, -18, 0.09), (-10, 16, -6, 0.085), (9, 17, 6, 0.085), (27, 15, 18, 0.09), (46, 11, 32, 0.09), (64, 4, 42, 0.09)):
        r.rebah([(0, 66, 0.045), (a1, 47, 0.08), (a2 * 0.96, 30, 0.072), (a2, e2, 0.034)], lb, 0.034)
    for s in (-1, 1):
        for a, e, lb, ld in ((70, -34, 0.085, 0.055), (86, -42, 0.115, 0.075), (106, -44, 0.12, 0.08), (127, -46, 0.12, 0.08), (148, -47, 0.12, 0.08), (169, -48, 0.12, 0.08)):
            r.rebah([(s * a * 0.8, 62, 0.045), (s * a * 0.96, 32, 0.085), (s * a, 2, 0.105), (s * a, -24, 0.10), (s * (a - 4), e, ld - 0.045)], lb, 0.05, akar=0.5, puncak=0.5, alur=3, runcing=2.2, n=26)
