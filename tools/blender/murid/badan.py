from bentuk import *
from mathutils import Matrix

PUTIH = lin('F4F5F7')


def lengan(d):
    j = d['j']
    k = {'sd': 1.0, 'smp': 1.12, 'sma': 1.28}[d['jenjang']]
    r = 0.86 if d['p'] else 1.0
    zb = j['bahu']
    hasil = []
    kulit = lin(d['kulit'])
    for s, n in ((-1, 'L'), (1, 'R')):
        b = V((s * (d['bahu'] - 0.035), 0.015, zb - 0.035))
        siku = V((s * (d['bahu'] + 0.085), 0.03, zb - 0.225 * k))
        gelang = V((s * (d['bahu'] + 0.115), -0.045, zb - 0.41 * k))
        arah = (siku - b).normalized()
        ujung = b + arah * 0.185 * k
        lg = pipa(f'lengan{n}', [b, siku, gelang], [0.056 * r, 0.05 * r, 0.037 * r], kulit, 'kulit', 24, 18)
        if d['kerudung']:
            ujung = siku.lerp(gelang, 0.90)
            arah = (gelang - siku).normalized()
            kn = pipa(f'baju{n}', [b + V((-s * 0.05, 0, 0.012)), b + V((s * 0.012, 0, -0.012)), b.lerp(siku, 0.55), siku, ujung], [0.052 * r, 0.083 * r, 0.080 * r, 0.071 * r, 0.058 * r], PUTIH, 'kain', 32, 26)
            lipat = pipa(f'lipat{n}', [ujung - arah * 0.040, ujung - arah * 0.018, ujung + arah * 0.004], [0.062 * r, 0.064 * r, 0.061 * r], PUTIH * 0.94, 'kain', 32, 6)
        else:
          kn = pipa(f'baju{n}', [b + V((-s * 0.05, 0, 0.012)), b + V((s * 0.012, 0, -0.012)), b.lerp(ujung, 0.62), ujung], [0.052 * r, 0.083 * r, 0.09 * r, 0.097 * r], PUTIH, 'kain', 32, 18)
          lipat = pipa(f'lipat{n}', [ujung - arah * 0.032, ujung - arah * 0.016, ujung + arah * 0.004], [0.1 * r, 0.103 * r, 0.1 * r], PUTIH * 0.94, 'kain', 32, 6)
        tg = tangan(gelang, (gelang - siku).normalized(), s, kulit, 0.92 if d['p'] else 1.0, n)
        hasil.append(gabung([lg, tg], f'Lengan_{n}'))
        satukan(hasil[-1], 0.0065, 5)
        hasil.append(gabung([kn, lipat], f'Lengan_Baju_{n}'))
    return hasil


def tangan(p, arah, s, kulit, k, n):
    a = arah
    depan = V((0, -1, 0))
    dalam = V((-s, 0, 0))
    depan = (depan - a * depan.dot(a)).normalized()
    dalam = (dalam - a * dalam.dot(a)).normalized()
    m = Matrix((dalam, depan, a)).transposed()
    bagian = [bola('telapak', p + a * 0.05 * k, (0.032 * k, 0.046 * k, 0.05 * k), kulit, 'kulit', 20, m)]
    for i, (g, pj) in enumerate(((0.033, 0.052), (0.011, 0.058), (-0.012, 0.055), (-0.034, 0.045))):
        q = p + a * 0.078 * k + depan * g * k
        bagian.append(pipa(f'jari{i}', [q, q + a * pj * 0.55 * k + dalam * 0.006, q + a * pj * k + dalam * 0.022 * k], [0.0145 * k, 0.0145 * k, 0.011 * k], kulit, 'kulit', 12, 8))
    q = p + a * 0.035 * k + depan * 0.036 * k
    bagian.append(pipa('jempol', [q, q + depan * 0.022 * k + a * 0.02 * k + dalam * 0.008, q + depan * 0.026 * k + a * 0.05 * k + dalam * 0.018], [0.0165 * k, 0.0165 * k, 0.012 * k], kulit, 'kulit', 12, 8))
    return gabung(bagian, f'tangan{n}')


def kemeja(d):
    zb, zp = d['j']['bahu'], d['j']['pinggul']
    b, t = d['bahu'], d['dada']
    pg = 0.8 if d['p'] else 0.9
    T = zb - zp
    ir = [(zp + 0.045, b * pg * 0.98, t * 0.94), (zp + 0.06, b * pg, t * 0.97), (zp + T * 0.33, b * (pg + 0.0), t * 0.97, -0.004),
          (zp + T * 0.62, b * 0.95, t, -0.008), (zp + T * 0.8, b * 0.98, t * 0.95, -0.004), (zb - 0.02, b * 0.93, t * 0.8, 0.004), (zb + 0.022, b * 0.76, t * 0.64, 0.012), (zb + 0.05, b * 0.5, t * 0.5, 0.018), (zb + 0.064, 0.078, 0.078, 0.02)]
    padat = []
    for i in range(len(ir) - 1):
        a, c = (list(ir[i]) + [0.0])[:4], (list(ir[i + 1]) + [0.0])[:4]
        padat += [tuple(a[q] + (c[q] - a[q]) * h / 4 for q in range(4)) for h in range(4)]
    padat.append((list(ir[-1]) + [0.0])[:4])
    o = tegak('Kemeja', padat, PUTIH, 'kain', 64, 2.35)
    m = o.modifiers.new('S', 'SMOOTH')
    m.iterations = 6
    m.factor = 0.5
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier='S')
    return o


def leher(d):
    z = d['j']['bahu']
    return pipa('Leher', [(0, 0.02, z), (0, 0.022, z + 0.07), (0, 0.03, z + 0.2)], [0.078, 0.07, 0.075], lin(d['kulit']), 'kulit', 28, 8)


def bawahan(d):
    zp, c = d['j']['pinggul'], lin(d['j']['bawah'])
    b, t = d['bahu'], d['dada']
    pg = (0.8 if d['p'] else 0.9) * b
    gelap = c * 0.82
    sabuk = tegak('sabuk', [(zp + 0.03, pg * 1.03, t * 1.0), (zp + 0.033, pg * 1.055, t * 1.025), (zp + 0.068, pg * 1.05, t * 1.02), (zp + 0.071, pg * 1.02, t * 0.99)], lin('22242B'), 'kulit_sepatu', 64, 2.35)
    y = -t * 1.03
    gesper = tegak('gesper', [(zp + 0.031, 0.026, 0.006, y), (zp + 0.034, 0.029, 0.008, y), (zp + 0.067, 0.029, 0.008, y), (zp + 0.07, 0.026, 0.006, y)], lin('C9A24A') if d['p'] else lin('B9BEC8'), 'kulit_sepatu', 32, 5)
    if d['bawahan'].startswith('rok'):
        dalam_ = zp + 0.05 - 0.112
        lebar = {'sd': 1.62, 'smp': 1.55, 'sma': 1.5}[d['jenjang']]
        N = 14
        baris, w = [], []
        nn = N * 14
        L = 30
        for i in range(L + 3):
            f = min(i / L, 1.0)
            z = zp + 0.05 - dalam_ * f
            k = 0.98 + (lebar - 0.98) * (f ** 0.95)
            ry = t * (0.96 + (lebar - 0.96) * 1.05 * (f ** 0.95))
            if i > L:
                k *= 0.985 - 0.01 * (i - L)
                ry *= 0.985 - 0.01 * (i - L)
                z += 0.012 * (i - L)
            br, ww = [], []
            for q in range(nn):
                a = 2 * math.pi * q / nn
                u = (q % 14) / 14
                lipat = (u / 0.8) if u < 0.8 else (1 - (u - 0.8) / 0.2)
                lipat = halus(lipat)
                am = 0.034 * halus(f * 2.5)
                x, yy = se(a, 2.3)
                r = 1 + (lipat - 0.5) * am / max(pg, 0.1)
                br.append(V((x * pg * k * r, yy * ry * r, z)))
                ww.append(campur(c * 0.62, c, halus(lipat * 1.6)))
            baris.append(br)
            w.append(ww)
        rok = kisi('rok', baris, w, 'kain', True, False, False)
        return gabung([rok, sabuk, gesper], 'Bawahan')
    zh = {'pendek': zp - 0.2, 'selutut': zp - 0.295, 'panjang': 0.105}[d['bawahan']]
    r0 = pg * (0.52 if d['bawahan'] == 'panjang' else 0.56)
    melar = {'pendek': 1.06, 'selutut': 0.98, 'panjang': 0.76}[d['bawahan']]
    kiri = []
    for s in (-1, 1):
        x0 = s * pg * 0.44
        x1 = s * (pg * 0.50 + 0.004)
        ir = [(zp + 0.05, r0 * 0.9, t * 0.93, 0, x0 * 0.95), (zp - 0.03, r0 * 1.0, t * 0.98, 0, x0), (zp - 0.09, r0 * 1.0, t * 0.88, 0, x1)]
        for f in (0.25, 0.5, 0.75, 0.97, 1.0):
            z = zp - 0.09 + (zh - zp + 0.09) * f
            kr = 1 + (melar - 1) * f
            ir.append((z, r0 * kr, t * 0.88 * (kr if d['bawahan'] != 'panjang' else 1 - 0.36 * f), 0, x1))
        kiri.append(tegak('kaki', ir, c, 'kain', 40, 2.2))
    cel = gabung(kiri, 'cel')
    satukan(cel, 0.009, 5)
    kelim = []
    for s in (-1, 1):
        x1 = s * (pg * 0.50 + 0.004)
        rx, ry = r0 * melar, t * 0.88 * (melar if d['bawahan'] != 'panjang' else 0.64)
        kelim.append(tegak('kelim', [(zh - 0.004, rx * 0.9, ry * 0.9, 0, x1), (zh - 0.006, rx * 1.0, ry * 1.0, 0, x1), (zh + 0.004, rx * 1.035, ry * 1.035, 0, x1), (zh + 0.026, rx * 1.035, ry * 1.035, 0, x1), (zh + 0.032, rx * 1.0, ry * 1.0, 0, x1)], c * 0.9, 'kain', 40, 2.2))
    return gabung([cel, sabuk, gesper] + kelim, 'Bawahan')


def kaki(d):
    zp = d['j']['pinggul']
    pg = (0.8 if d['p'] else 0.9) * d['bahu']
    kulit = lin(d['kulit'])
    r = 0.9 if d['p'] else 1.0
    kj = {'sd': 0.95, 'smp': 1.0, 'sma': 1.08}[d['jenjang']]
    hasil = []
    for s, n in ((-1, 'L'), (1, 'R')):
        x = s * (pg * 0.50 + (0.0 if d['p'] else 0.006))
        zl = zp * 0.52
        if d['p']:
            btg = pipa('btg', [(x, 0.012, 0.245), (x, 0.012, 0.18), (x, 0.012, 0.085)], [0.050 * r * kj, 0.057 * r * kj, 0.045 * r * kj], kulit, 'kulit', 28, 14)
        else:
          btg = pipa('btg', [(x, 0, zp - 0.06), (x, -0.004, zl), (x, 0.012, zl * 0.62), (x, 0.012, 0.085)], [0.078 * r * kj, 0.062 * r * kj, 0.061 * r * kj, 0.045 * r * kj], kulit, 'kulit', 28, 20)
        zk = 0.115 + (0.1 if d['jenjang'] != 'sma' else 0.12)
        rk = 0.0565 * r * kj + (0.012 if d['jenjang'] == 'sd' else 0.006)
        kaus = tegak('kaus', [(0.07, rk * 0.95, rk, 0.012, x), (0.12, rk * 0.98, rk * 1.02, 0.012, x), (zk - 0.025, rk * 1.06, rk * 1.1, 0.012, x), (zk - 0.02, rk * 1.16, rk * 1.2, 0.012, x), (zk, rk * 1.18, rk * 1.22, 0.012, x), (zk + 0.006, rk * 1.08, rk * 1.12, 0.012, x)], lin('F4F4F2'), 'kain', 32, 2.0)
        hasil += [gabung([btg, kaus], f'Kaki_{n}'), sepatu(d, x, s, n, r)]
    return hasil


def sepatu(d, x, s, n, r):
    k = {'sd': 0.98, 'smp': 1.04, 'sma': 1.12}[d['jenjang']] * (0.94 if d['p'] else 1.0)
    c, sol, ak = lin(d['sepatu']), lin('F1F1EE'), lin(d['aksen'])
    putar = Matrix.Rotation(s * math.radians(7), 3, 'Z')
    dsr = V((x, 0.0, 0.0))

    def irisan(nama, data, warna, jenis, e, n=40):
        baris = []
        m = (len(data) - 1) * 4
        p, q2 = lentur([V((a[0], a[1], a[2])) for a in data], m), lentur([V((a[3], 0, 0)) for a in data], m)
        for y, w, z0, z1 in [(a.x, a.y, a.z, b.x) for a, b in zip(p, q2)]:
            baris.append([dsr + putar @ q for q in cincin(V((s * 0.006, y, (z0 + z1) / 2)) * k, V((w * k, 0, 0)), V((0, 0, (z1 - z0) / 2 * k)), e, n)])
        return kisi(nama, baris, warna, jenis)
    badan = irisan('badan', [(0.092, 0.03, 0.03, 0.09), (0.085, 0.052, 0.024, 0.118), (0.06, 0.064, 0.022, 0.13), (0.02, 0.067, 0.022, 0.128), (-0.03, 0.07, 0.022, 0.116), (-0.08, 0.078, 0.022, 0.1), (-0.125, 0.081, 0.022, 0.088), (-0.165, 0.072, 0.022, 0.076), (-0.19, 0.048, 0.024, 0.06), (-0.199, 0.02, 0.03, 0.046)], c, 'kulit_sepatu', 2.5)
    alas = irisan('alas', [(0.104, 0.03, 0.004, 0.03), (0.098, 0.058, 0.0, 0.034), (0.06, 0.074, 0.0, 0.034), (0.0, 0.074, 0.0, 0.033), (-0.07, 0.083, 0.0, 0.034), (-0.125, 0.09, 0.0, 0.036), (-0.175, 0.078, 0.0, 0.037), (-0.205, 0.05, 0.002, 0.036), (-0.215, 0.02, 0.006, 0.032)], sol, 'kulit_sepatu', 4.0)
    ujung = irisan('ujung', [(-0.135, 0.0835, 0.024, 0.0865), (-0.142, 0.083, 0.024, 0.088), (-0.17, 0.073, 0.022, 0.0785), (-0.194, 0.049, 0.024, 0.062), (-0.203, 0.02, 0.03, 0.048)], sol, 'kulit_sepatu', 2.5)
    bagian = [badan, alas, ujung]
    bagian.append(irisan('garis', [(0.1005, 0.03, 0.016, 0.022), (0.0965, 0.0615, 0.015, 0.021), (0.06, 0.0765, 0.015, 0.021), (0.0, 0.0765, 0.015, 0.021), (-0.07, 0.0855, 0.015, 0.021), (-0.125, 0.0925, 0.015, 0.021), (-0.175, 0.0805, 0.015, 0.021), (-0.207, 0.05, 0.015, 0.021), (-0.217, 0.02, 0.015, 0.021)], ak, 'kulit_sepatu', 8.0))
    lidah = irisan('lidah', [(0.0, 0.03, 0.1, 0.148), (-0.012, 0.036, 0.1, 0.146), (-0.06, 0.036, 0.08, 0.118), (-0.11, 0.032, 0.07, 0.1)], c * 1.5, 'kain', 3.0)
    bagian.append(lidah)
    for i in range(4):
        y = -0.022 - i * 0.026
        z = 0.134 - i * 0.0095
        a = [V((-0.042, y + 0.006, z - 0.016)), V((-0.02, y, z)), V((0.02, y - 0.004, z)), V((0.042, y + 0.002, z - 0.016))]
        bagian.append(pipa('tali', [dsr + putar @ (V((s * 0.006, 0, 0)) + q) * k for q in a], [0.0055, 0.0055], lin('F4F4F2'), 'kain', 8, 8, 1.0, (0, 0, 1)))
    if True:
        for q in (-1, 1):
            a = [V((0, -0.062, 0.128)), V((q * 0.026, -0.066, 0.140)), V((q * 0.042, -0.074, 0.124)), V((q * 0.012, -0.066, 0.122))]
            bagian.append(pipa('pita', [dsr + putar @ (V((s * 0.006, 0, 0)) + z) * k for z in a], [0.0048, 0.0048], lin('F4F4F2'), 'kain', 8, 12, 1.0, (0, 0, 1)))
    return gabung(bagian, f'Sepatu_{n}')
