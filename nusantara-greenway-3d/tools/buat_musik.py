import subprocess
import sys

import numpy as np

SR = 32000
KELUAR = "assets/audio/musik/"
acak = np.random.default_rng(2026)


def hz(nada):
    return 440.0 * 2 ** ((nada - 69) / 12)


class Lagu:
    def __init__(self, tempo, bar):
        self.ketuk = 60.0 / tempo
        self.n = int(round(bar * 4 * self.ketuk * SR))
        self.x = np.zeros(self.n)

    def taruh(self, ketuk, bunyi, kuat):
        i = int(round(ketuk * self.ketuk * SR)) % self.n
        idx = (i + np.arange(len(bunyi))) % self.n
        np.add.at(self.x, idx, bunyi * kuat)

    def gema(self, jeda, balik, basah, kali=5):
        y = self.x.copy()
        g = 1.0
        for k in range(1, kali):
            g *= balik
            geser = np.roll(self.x, int(jeda * k * SR))
            geser = (geser + np.roll(geser, 1) + np.roll(geser, 2) + np.roll(geser, 3)) / 4
            y += geser * g * basah
        self.x = y


def waktu(d):
    return np.arange(int(d * SR)) / SR


def bilah(nada, d=1.6, lembut=1.0):
    t = waktu(d)
    f = hz(nada)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t * 2.6 / d * 1.6)
    y += 0.42 * np.sin(2 * np.pi * f * 1.0045 * t) * np.exp(-t * 3.4 / d * 1.6)
    for r, a, r2 in [(2.74, 0.3, 9.0), (5.37, 0.12, 18.0), (8.9, 0.05, 30.0)]:
        if f * r < SR * 0.45:
            y += a * lembut * np.sin(2 * np.pi * f * r * t) * np.exp(-t * r2)
    y *= np.minimum(1, t / 0.002)
    return y * np.minimum(1, (d - t) / 0.05)


def suling(nada, d, dari=None):
    t = waktu(d + 0.12)
    f = np.full(len(t), hz(nada))
    if dari is not None:
        f = hz(nada) + (hz(dari) - hz(nada)) * np.exp(-t * 26)
    f = f * (1 + 0.0065 * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - 0.18) / 0.3, 0, 1))
    fase = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(fase) + 0.22 * np.sin(2 * fase) + 0.1 * np.sin(3 * fase)
    napas = acak.standard_normal(len(t))
    napas = np.convolve(napas, np.ones(5) / 5, "same") - np.convolve(napas, np.ones(40) / 40, "same")
    y += napas * (0.05 + 0.22 * np.exp(-t * 22))
    return y * np.clip(t / 0.05, 0, 1) * np.clip((d + 0.12 - t) / 0.12, 0, 1)


def petik(nada, d=0.5):
    t = waktu(d)
    f = hz(nada)
    y = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.4 * np.exp(-t * (3.0 + 2.2 * k)) for k in range(1, 7))
    return y * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.04)


def alas(akor, d):
    t = waktu(d)
    y = np.zeros(len(t))
    for nada in akor:
        for geser in (0.997, 1.0, 1.0035):
            f = hz(nada) * geser
            y += sum(np.sin(2 * np.pi * f * k * t + acak.uniform(0, 6)) / k ** 2 for k in (1, 2, 3))
    return y / len(akor) * np.clip(t / (d * 0.25), 0, 1) * np.clip((d - t) / (d * 0.25), 0, 1)


def gendang(f0, f1, d=0.28, kulit=0.3):
    t = waktu(d)
    f = f1 + (f0 - f1) * np.exp(-t * 38)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)
    y += kulit * acak.standard_normal(len(t)) * np.exp(-t * 90)
    return y * np.minimum(1, (d - t) / 0.02)


def kecrek(d=0.07, laju=60):
    t = waktu(d)
    b = acak.standard_normal(len(t))
    b = b - np.convolve(b, np.ones(4) / 4, "same")
    return b * np.exp(-t * laju)


def gong(nada, d=4.5):
    t = waktu(d)
    f = hz(nada)
    y = np.sin(2 * np.pi * f * t) + 0.7 * np.sin(2 * np.pi * (f * 1.008) * t)
    y += 0.35 * np.sin(2 * np.pi * f * 1.52 * t) * np.exp(-t * 1.6) + 0.25 * np.sin(2 * np.pi * f * 2.03 * t) * np.exp(-t * 2.4)
    return y * np.exp(-t * 0.95) * np.minimum(1, t / 0.012) * np.minimum(1, (d - t) / 0.4)


DUNG, TAK, DEK = gendang(150, 78), gendang(420, 300, 0.12, 0.8), gendang(240, 165, 0.18, 0.4)
KECREK = kecrek()


def simpan(nama, lagu, puncak):
    x = lagu.x
    spek = np.fft.rfft(x)
    frek = np.fft.rfftfreq(len(x), 1 / SR)
    x = np.fft.irfft(spek * (frek > 38) / np.sqrt(1 + (frek / 9500.0) ** 6), len(x))
    x = np.tanh(x / np.percentile(np.abs(x), 99.5) * 0.9)
    data = (x / np.max(np.abs(x)) * puncak * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-fflags", "+bitexact", "-c:a", "libvorbis", "-q:a", "2", KELUAR + nama + ".ogg"], input=data, check=True)
    print(nama, round(len(x) / SR, 2), "detik")


def balap():
    m = Lagu(140, 16)
    akar = [38, 38, 43, 43, 45, 45, 38, 38, 47, 47, 43, 43, 45, 45, 38, 45]
    pokok = [
        [74, 78, 81, 78], [74, 76, 78, 74], [71, 74, 79, 74], [71, 74, 76, 78],
        [73, 76, 81, 76], [73, 76, 78, 81], [78, 81, 86, 81], [78, 76, 74, 74],
        [71, 74, 78, 83], [81, 78, 74, 71], [79, 78, 76, 74], [71, 74, 79, 83],
        [81, 81, 85, 81], [76, 78, 81, 85], [86, 81, 78, 81], [76, 78, 73, 76],
    ]
    imbal_a, imbal_b = [0, 3, 6, 8, 11, 14], [1, 4, 5, 9, 12, 13]
    for b in range(16):
        d = b * 4
        for i, n in enumerate(pokok[b]):
            m.taruh(d + i, bilah(n, 0.9), 0.5)
            if b >= 8:
                m.taruh(d + i, bilah(n + 12, 0.7), 0.16)
        for k in imbal_a:
            m.taruh(d + k / 4, bilah(pokok[b][(k // 4)] + 12, 0.35), 0.13)
        for k in imbal_b:
            m.taruh(d + k / 4, bilah(pokok[b][(k // 4 + 1) % 4] + 12, 0.3), 0.1)
        for k, tinggi in [(0, 0), (0.75, 0), (1.5, 12), (2, 0), (2.75, 7), (3.5, 12)]:
            m.taruh(d + k, petik(akar[b] + tinggi, 0.42), 0.5)
        for k in (0, 1.5, 2, 3.25):
            m.taruh(d + k, DUNG, 0.75)
        for k in (1, 3):
            m.taruh(d + k, TAK, 0.42)
        for k in (0.5, 1.75, 2.5, 3.5, 3.75):
            m.taruh(d + k, DEK, 0.26)
        for k in range(8):
            m.taruh(d + k / 2, KECREK, 0.16 if k % 2 else 0.09)
        if b % 4 == 3:
            for k in range(4):
                m.taruh(d + 3 + k / 4, DEK, 0.4 + 0.08 * k)
        if b % 8 == 0:
            m.taruh(d, gong(38, 3.4), 0.55)
    lagu = [(32, 1.5, 78), (33.5, 0.5, 81), (34, 2, 83), (36, 1, 81), (37, 1, 78), (38, 2, 74), (40, 1.5, 79), (41.5, 0.5, 78), (42, 1, 76), (43, 1, 74), (44, 3, 79), (48, 1.5, 81), (49.5, 0.5, 83), (50, 2, 85), (52, 1, 81), (53, 1, 78), (54, 2, 76), (56, 1.5, 78), (57.5, 0.5, 81), (58, 2, 86), (60, 1, 81), (61, 2.6, 76)]
    lalu = None
    for mulai, lama, n in lagu:
        m.taruh(mulai, suling(n, lama * m.ketuk * 0.94, lalu), 0.2)
        lalu = n
    m.gema(m.ketuk * 0.75, 0.32, 0.5, 4)
    return m


def jelajah():
    m = Lagu(76, 12)
    akor = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 59, 62], [45, 52, 57, 61], [50, 57, 62, 66], [42, 54, 57, 61], [43, 50, 59, 62], [45, 52, 57, 64], [47, 54, 59, 62], [43, 50, 55, 59], [40, 52, 55, 59], [45, 52, 57, 61]]
    for b, a in enumerate(akor):
        d = b * 4
        m.taruh(d, alas(a, 4.6 * m.ketuk), 0.17)
        m.taruh(d, petik(a[0], 1.6), 0.42)
        m.taruh(d + 2.5, petik(a[0] + 7, 1.0), 0.2)
        urut = [a[1], a[2], a[3], a[2] + 12, a[3] + 12, a[2] + 12, a[3], a[2]]
        for k, n in enumerate(urut):
            m.taruh(d + k / 2, bilah(n, 1.5, 0.6), 0.17 if k % 2 else 0.24)
        for k, bunyi, kuat in [(0, DUNG, 0.28), (1.5, DEK, 0.13), (2, DUNG, 0.17), (3, TAK, 0.08), (3.5, DEK, 0.12)]:
            m.taruh(d + k, bunyi, kuat)
        for k in range(4):
            m.taruh(d + k + 0.5, KECREK, 0.045)
        if b % 4 == 0:
            m.taruh(d, gong(38, 5.0), 0.3)
    lagu = [(0, 1.5, 78), (1.5, 0.5, 81), (2, 2, 78), (4, 1, 74), (5, 1, 76), (6, 2, 74), (8, 1.5, 71), (9.5, 0.5, 74), (10, 1, 76), (11, 1, 78), (12, 3, 76), (16, 1, 81), (17, 1, 83), (18, 2, 81), (20, 1.5, 78), (21.5, 0.5, 76), (22, 2, 73), (24, 1, 74), (25, 1, 76), (26, 1.5, 79), (27.5, 0.5, 78), (28, 3, 76), (32, 2, 83), (34, 1, 81), (35, 1, 78), (36, 2, 79), (38, 1, 78), (39, 1, 74), (40, 1.5, 76), (41.5, 0.5, 79), (42, 2, 78), (44, 3.2, 76)]
    lalu = None
    for mulai, lama, n in lagu:
        m.taruh(mulai, suling(n, lama * m.ketuk * 0.95, lalu), 0.19)
        lalu = n
    m.gema(m.ketuk * 0.75, 0.42, 0.6, 6)
    return m


def tegang():
    m = Lagu(96, 12)
    akar = [40, 40, 41, 40, 45, 45, 41, 40, 48, 47, 41, 40]
    pelog = [64, 65, 69, 71, 72, 76, 77]
    pola = [0, 3, 1, 4, 2, 4, 1, 3]
    for b in range(12):
        d = b * 4
        m.taruh(d, alas([akar[b], akar[b] + 7, akar[b] + 12], 4.8 * m.ketuk), 0.26)
        for k in range(8):
            m.taruh(d + k / 2, petik(akar[b] - (12 if akar[b] > 45 else 0), 0.3), 0.36 if k % 4 == 0 else 0.2)
        for k, p in enumerate(pola):
            if b % 2 == 0 or k % 3 != 2:
                m.taruh(d + k / 2 + 0.25, bilah(pelog[(p + b // 4) % 7], 0.9), 0.17)
        for k in (0, 0.75, 2, 2.75):
            m.taruh(d + k, DUNG, 0.62)
        for k in (1.5, 3, 3.5):
            m.taruh(d + k, DEK, 0.3)
        m.taruh(d + 1, TAK, 0.16)
        if b % 4 == 3:
            for k in range(6):
                m.taruh(d + 2.5 + k / 4, TAK, 0.12 + 0.05 * k)
        if b % 2 == 0:
            m.taruh(d, gong(40 if b % 4 == 0 else 45, 4.6), 0.5)
    lagu = [(8, 1.5, 76), (9.5, 0.5, 77), (10, 2, 76), (12, 1, 72), (13, 1, 71), (14, 2, 69), (24, 1.5, 77), (25.5, 0.5, 76), (26, 1, 72), (27, 1, 76), (28, 3, 71), (32, 2, 72), (34, 2, 76), (36, 2, 77), (38, 2, 71), (40, 1, 72), (41, 1, 71), (42, 1, 69), (43, 1, 65), (44, 3, 64)]
    lalu = None
    for mulai, lama, n in lagu:
        m.taruh(mulai, suling(n, lama * m.ketuk * 0.95, lalu), 0.17)
        lalu = n
    m.gema(m.ketuk * 0.5, 0.45, 0.6, 6)
    return m


def acakan(benih):
    global acak
    acak = np.random.default_rng(benih)


def garis(m, lagu, kuat, oktaf=0):
    lalu = None
    for mulai, lama, n in lagu:
        m.taruh(mulai, suling(n + oktaf, lama * m.ketuk * 0.95, lalu), kuat)
        lalu = n + oktaf


def gesek(nada, d):
    t = waktu(d)
    f = hz(nada) * (1 + 0.004 * np.sin(2 * np.pi * 5.6 * t))
    fase = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * fase) / k ** 1.15 for k in range(1, 9) if hz(nada) * k < SR * 0.4)
    return y * np.clip(t / 0.05, 0, 1) * np.clip((d - t) / 0.08, 0, 1)


def laut():
    acakan(31)
    m = Lagu(104, 12)
    akor = [[43, 55, 59, 62], [43, 55, 59, 62], [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [50, 54, 57, 62], [43, 55, 59, 62], [50, 54, 57, 62], [48, 55, 60, 64], [43, 55, 59, 62], [50, 54, 57, 60], [43, 55, 59, 62]]
    for b, a in enumerate(akor):
        d = b * 4
        m.taruh(d, alas(a, 4.5 * m.ketuk), 0.16)
        for k, n in [(0, a[0]), (1.5, a[0] + 7), (2, a[0]), (3.5, a[0] + 12)]:
            m.taruh(d + k, petik(n, 0.7), 0.44)
        for k, n in enumerate([a[1], a[3], a[2], a[3], a[1] + 12, a[3], a[2], a[3]]):
            m.taruh(d + k / 2, petik(n + 12, 0.45), 0.15 if k % 2 else 0.22)
        for k in (0, 2.5):
            m.taruh(d + k, DUNG, 0.4)
        for k in (1, 3):
            m.taruh(d + k, DEK, 0.26)
        for k in range(8):
            m.taruh(d + k / 2, KECREK, 0.1 if k % 2 else 0.05)
        if b % 4 == 0:
            m.taruh(d, gong(43, 4.0), 0.3)
    garis(m, [(0, 1.5, 74), (1.5, 0.5, 71), (2, 1, 74), (3, 1, 79), (4, 3, 78), (7, 1, 74), (8, 1.5, 76), (9.5, 0.5, 79), (10, 2, 76), (12, 3.5, 74), (16, 1.5, 72), (17.5, 0.5, 76), (18, 1, 81), (19, 1, 79), (20, 2, 78), (22, 2, 74), (24, 1, 79), (25, 1, 78), (26, 2, 74), (28, 3, 81), (32, 1.5, 84), (33.5, 0.5, 83), (34, 2, 79), (36, 1, 83), (37, 1, 79), (38, 2, 74), (40, 1.5, 78), (41.5, 0.5, 76), (42, 2, 72), (44, 3.4, 79)], 0.2)
    m.gema(m.ketuk * 0.75, 0.36, 0.5, 5)
    return m


def pulau():
    acakan(32)
    m = Lagu(88, 12)
    slendro = [62, 65, 67, 70, 72, 74, 77, 79, 82, 84]
    akar = [43, 43, 46, 46, 41, 41, 43, 43, 48, 46, 41, 43]
    pola = [[0, 3, 5, 3, 6, 5, 3, 2], [2, 5, 7, 5, 8, 7, 5, 3], [1, 4, 6, 4, 7, 6, 4, 2]]
    for b in range(12):
        d = b * 4
        m.taruh(d, alas([akar[b], akar[b] + 7, akar[b] + 12], 4.6 * m.ketuk), 0.15)
        for k, tinggi in [(0, 0), (1.5, 7), (2.5, 12)]:
            m.taruh(d + k, petik(akar[b] + tinggi, 0.9), 0.36)
        for k, p in enumerate(pola[b % 3]):
            m.taruh(d + k / 2, bilah(slendro[p], 0.75, 0.5), 0.26 if k % 2 == 0 else 0.17)
        for k in (0, 1.75, 2.5):
            m.taruh(d + k, DUNG, 0.4)
        for k in (0.75, 1.25, 3, 3.5):
            m.taruh(d + k, DEK, 0.22)
        for k in range(4):
            m.taruh(d + k + 0.5, KECREK, 0.08)
        if b % 4 == 0:
            m.taruh(d, gong(43, 4.6), 0.34)
    garis(m, [(4, 1.5, 79), (5.5, 0.5, 77), (6, 2, 74), (8, 1, 70), (9, 1, 72), (10, 2, 74), (16, 1.5, 77), (17.5, 0.5, 79), (18, 1, 82), (19, 1, 79), (20, 3, 77), (28, 1, 74), (29, 1, 77), (30, 2, 79), (32, 1.5, 84), (33.5, 0.5, 82), (34, 2, 79), (36, 1, 77), (37, 1, 74), (38, 2, 72), (40, 1.5, 70), (41.5, 0.5, 72), (42, 1, 74), (43, 1, 72), (44, 3, 67)], 0.18)
    m.gema(m.ketuk * 0.75, 0.4, 0.55, 5)
    return m


def gua():
    acakan(33)
    m = Lagu(60, 9)
    akar = [40, 40, 45, 41, 40, 48, 41, 47, 40]
    tetes = [(0.5, 88), (2.25, 83), (3.5, 91), (5.0, 84), (6.75, 88), (9.5, 79), (11.25, 83), (13.0, 91), (14.5, 84), (17.75, 88), (19.0, 76), (21.5, 83), (23.25, 79), (25.5, 91), (27.0, 84), (29.75, 88), (31.0, 83), (33.5, 77), (34.75, 76)]
    for b, a in enumerate(akar):
        d = b * 4
        m.taruh(d, alas([a, a + 7, a + 12, a + 15 if a in (40, 45, 47) else a + 16], 5.6 * m.ketuk), 0.3)
        m.taruh(d, petik(a, 2.2), 0.3)
        m.taruh(d + 2.5, petik(a + 12, 1.6), 0.16)
        m.taruh(d, DUNG, 0.22)
        m.taruh(d + 0.5, DUNG, 0.12)
        if b % 3 == 0:
            m.taruh(d, gong(40, 5.0), 0.42)
    for k, n in tetes:
        m.taruh(k, bilah(n, 1.8, 0.8), 0.17)
    garis(m, [(8, 3, 71), (11, 1, 72), (12, 3.4, 69), (20, 2, 67), (22, 1, 69), (23, 1, 71), (24, 3.4, 65), (32, 3.4, 64)], 0.15)
    m.gema(m.ketuk * 0.55, 0.55, 0.75, 7)
    return m


def badai():
    acakan(34)
    m = Lagu(138, 16)
    akar = [38, 38, 34, 36, 38, 38, 41, 33, 38, 34, 43, 45, 38, 41, 34, 33]
    for b in range(16):
        d = b * 4
        a = akar[b]
        m.taruh(d, alas([a + 12, a + 19, a + 24, a + (27 if a in (38, 43) else 28)], 4.4 * m.ketuk), 0.2)
        for k in range(8):
            n = a + 12 + (12 if k % 4 == 3 else 0)
            m.taruh(d + k / 2, gesek(n, m.ketuk * 0.42), 0.2 if k % 2 == 0 else 0.13)
        for k in (0, 0.75, 1.5, 2, 2.75, 3.25):
            m.taruh(d + k, DUNG, 0.85)
        for k in (1, 3):
            m.taruh(d + k, TAK, 0.55)
        for k in (0.5, 1.75, 2.5, 3.5, 3.75):
            m.taruh(d + k, DEK, 0.42)
        if b % 4 == 3:
            for k in range(8):
                m.taruh(d + 2 + k / 4, DEK, 0.25 + 0.08 * k)
        if b % 2 == 0:
            m.taruh(d, gong(38, 3.2), 0.6)
        if b >= 8:
            for k, p in enumerate([0, 3, 7, 12, 7, 3, 7, 12]):
                m.taruh(d + k / 2 + 0.25, bilah(a + 36 + p, 0.4), 0.11)
    for mulai, lama, n in [(0, 3, 62), (3, 1, 65), (4, 4, 69), (8, 2, 70), (10, 2, 69), (12, 3, 67), (15, 1, 64), (16, 3, 65), (19, 1, 69), (20, 4, 74), (24, 2, 72), (26, 2, 69), (28, 4, 64), (32, 3, 74), (35, 1, 77), (36, 4, 74), (40, 2, 70), (42, 2, 74), (44, 4, 73), (48, 2, 77), (50, 2, 74), (52, 4, 72), (56, 2, 70), (58, 2, 69), (60, 3.6, 61)]:
        m.taruh(mulai, gesek(n, lama * m.ketuk * 0.97), 0.2)
        m.taruh(mulai, gesek(n - 12, lama * m.ketuk * 0.97), 0.16)
    m.gema(m.ketuk * 0.5, 0.3, 0.45, 4)
    return m


def kampung():
    acakan(35)
    m = Lagu(116, 12)
    akor = [[48, 60, 64, 67], [53, 60, 65, 69], [48, 60, 64, 67], [55, 59, 62, 67], [45, 60, 64, 69], [53, 60, 65, 69], [55, 59, 62, 67], [48, 60, 64, 67], [53, 60, 65, 69], [48, 60, 64, 67], [55, 59, 65, 67], [48, 60, 64, 67]]
    for b, a in enumerate(akor):
        d = b * 4
        m.taruh(d, alas(a, 4.4 * m.ketuk), 0.12)
        for k, n in [(0, a[0]), (1, a[0] + 7), (2, a[0]), (3, a[0] + 7)]:
            m.taruh(d + k, petik(n, 0.5), 0.46)
        for k in (0.5, 1.5, 2.5, 3.5):
            for n in a[1:]:
                m.taruh(d + k, petik(n + 12, 0.24), 0.13)
        for k, n in enumerate([a[1], a[2], a[3], a[2], a[1] + 12, a[3], a[2], a[3]]):
            m.taruh(d + k / 2, bilah(n + 12, 0.6, 0.6), 0.14)
        for k in (0, 1.5, 2):
            m.taruh(d + k, DUNG, 0.5)
        for k in (1, 3, 3.5):
            m.taruh(d + k, TAK, 0.3)
        for k in range(8):
            m.taruh(d + k / 2, KECREK, 0.14 if k % 2 else 0.07)
        if b % 4 == 3:
            for k in range(4):
                m.taruh(d + 3 + k / 4, DEK, 0.3 + 0.07 * k)
        if b % 4 == 0:
            m.taruh(d, gong(48, 3.4), 0.28)
    lagu = [(0, 1, 79), (1, 0.5, 76), (1.5, 0.5, 79), (2, 2, 84), (4, 1, 81), (5, 1, 77), (6, 2, 81), (8, 1, 79), (9, 0.5, 76), (9.5, 0.5, 72), (10, 2, 76), (12, 3, 74), (16, 1, 76), (17, 0.5, 72), (17.5, 0.5, 76), (18, 2, 81), (20, 1, 81), (21, 1, 77), (22, 2, 72), (24, 1, 74), (25, 1, 79), (26, 1, 77), (27, 1, 74), (28, 3, 76), (32, 1, 81), (33, 0.5, 84), (33.5, 0.5, 81), (34, 2, 77), (36, 1, 79), (37, 0.5, 84), (37.5, 0.5, 79), (38, 2, 76), (40, 1, 77), (41, 1, 74), (42, 1, 71), (43, 1, 74), (44, 3.2, 72)]
    garis(m, lagu, 0.2)
    m.gema(m.ketuk * 0.75, 0.28, 0.42, 4)
    return m


for nama, buat, puncak in [("balap", balap, 0.72), ("jelajah", jelajah, 0.66), ("tegang", tegang, 0.7), ("laut", laut, 0.68), ("pulau", pulau, 0.66), ("gua", gua, 0.6), ("badai", badai, 0.74), ("kampung", kampung, 0.7)]:
    if len(sys.argv) < 2 or nama in sys.argv[1:]:
        simpan(nama, buat(), puncak)
