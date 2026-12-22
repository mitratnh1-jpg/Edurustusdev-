import math, random
from rlib import *

def dinding():
    baris = [0, 116, 308, 482, 664, 858, 996, 1040]
    rng = random.Random(5)
    for a, b in zip(baris, baris[1:]):
        x = -rng.randint(0, 120)
        while x < W:
            l = rng.randint(190, 330)
            kotak('dinding', max(x, 0) + 1, a + 1, min(x + l, W) - 1, b - 1, -0.5, rng.uniform(-0.04, 0.03) + (0.55 if a == 996 else 0.0), 0.025)
            x += l
    kotak('dinding', 0, 0, W, H, -0.9, -0.12, 0)

def lengkung(x1, x2, ya, yb, n=14):
    m, r = (x1 + x2) / 2, (x2 - x1) / 2
    return [(m - r * math.cos(math.pi * i / n), ya - (ya - yb) * math.sin(math.pi * i / n)) for i in range(n + 1)]

def relung():
    for s, x in ((-1, 552), (1, 1000)):
        kotak('relung', x - 50, 480, x + 50, 690, 0.0, 0.85, 0.04)
        for y1, y2, w, d in ((310, 335, 98, 1.25), (335, 362, 84, 1.15), (362, 388, 66, 1.05), (388, 410, 72, 1.1), (410, 446, 60, 1.0), (446, 482, 56, 0.95)):
            kotak('relung', x - w, y1, x + w, y2, 0.0, d, 0.05)
        for y1, y2, w, d in ((664, 742, 48, 0.92), (742, 764, 60, 1.05), (764, 806, 50, 0.95), (806, 830, 64, 1.12), (830, 858, 74, 1.2)):
            kotak('relung', x - w, y1, x + w, y2, 0.0, d, 0.05)
        t = x + s * 88
        for y1, y2, w, d in ((690, 716, 34, 0.7), (716, 752, 52, 0.82), (752, 780, 40, 0.75), (780, 812, 62, 0.9), (812, 858, 78, 1.0)):
            kotak('relung', t - w, y1, t + w, y2, 0.0, d, 0.05)
        kotak('relung', x - 145 if s < 0 else x - 85, 858, x + 85 if s < 0 else x + 145, 878, 0.0, 1.2, 0.04)
        for k in range(5):
            xx = (x - 125 if s < 0 else x - 70) + k * 46
            kotak('relung', xx, 878, xx + 30, 944, 0.0, 0.95, 0.03)
        kotak('relung', x - 135 if s < 0 else x - 75, 878, x + 75 if s < 0 else x + 135, 944, 0.0, 0.8, 0.03)
        kotak('relung', x - 150 if s < 0 else x - 85, 944, x + 85 if s < 0 else x + 150, 968, 0.0, 1.08, 0.04)
        kotak('relung', x - 160 if s < 0 else x - 90, 968, x + 90 if s < 0 else x + 160, 996, 0.0, 1.25, 0.04)
    dalam = [(608, 486), (609, 430), (613, 396), (622, 364), (637, 338), (658, 320), (682, 310), (702, 304)]
    kapsul('relung', [(x, y, 0.78, 19) for x, y in dalam])
    kapsul('relung', [(1550 - x, y, 0.78, 19) for x, y in dalam])
    kapsul('relung', [(x + 11, y + 6, 0.9, 6) for x, y in dalam])
    kapsul('relung', [(1550 - x - 11, y + 6, 0.9, 6) for x, y in dalam])
    pc = [(702, 304), (700, 284), (708, 264), (724, 250), (746, 241), (775, 237)]
    kapsul('relung', [(x, y, 0.82, 17) for x, y in pc])
    kapsul('relung', [(1550 - x, y, 0.82, 17) for x, y in pc])
    kotak('relung', 600, 480, 614, 860, 0.0, 0.8, 0.03)
    kotak('relung', 938, 480, 952, 860, 0.0, 0.8, 0.03)
    for s in (-1, 1):
        x = 776 + s * 122
        for y1, y2, w in ((478, 496, 38), (496, 514, 30), (514, 660, 20)):
            kotak('relung', x - w, y1, x + w, y2, 0.0, 0.32, 0.03)

def buddha():
    k = 'buddha'
    x = 775
    bola(k, x, 392, 0.95, 43, 54, 0.42)
    bola(k, x, 362, 0.86, 47, 36, 0.42)
    for b in range(4):
        n = 11 - b * 2
        for i in range(n):
            a = math.pi * (i + 0.5) / n
            bola(k, x - math.cos(a) * (45 - b * 8), 358 - b * 11, 0.86 + math.sin(a) * (0.42 - b * 0.05), 6.4, 6.4, 0.07, seg=10)
    bola(k, x, 332, 0.88, 22, 22, 0.24)
    bola(k, x, 316, 0.86, 10, 16, 0.12)
    wajah(k, x, 392, 1.36, 1.38, 0.4)
    for s in (-1, 1):
        kapsul(k, [(x + s * 43, 384, 0.95, 8), (x + s * 44, 424, 0.95, 7)])
    kapsul(k, [(x, 430, 0.8, 30), (x, 470, 0.72, 40)])
    bola(k, x, 486, 0.62, 84, 38, 0.42)
    bola(k, x, 540, 0.68, 70, 82, 0.46)
    bola(k, x, 606, 0.7, 62, 48, 0.46)
    kapsul(k, [(698, 488, 0.62, 25), (678, 552, 0.74, 23), (668, 606, 0.92, 20), (682, 560, 1.14, 15), (688, 540, 1.2, 12)])
    bola(k, 690, 514, 1.24, 21, 27, 0.1, 4)
    for i, p in enumerate((30, 38, 40, 34)):
        bx = 675 + i * 10
        kapsul(k, [(bx, 500, 1.27, 5.2), (bx - 1 + i, 500 - p * 0.55, 1.28, 4.8), (bx - 1 + i * 1.4, 500 - p, 1.25, 4.0)])
    kapsul(k, [(706, 522, 1.28, 5.4), (715, 504, 1.32, 4.8), (704, 494, 1.36, 4.2)])
    kapsul(k, [(853, 490, 0.62, 25), (870, 570, 0.7, 23), (852, 618, 0.95, 19), (784, 634, 1.22, 16)])
    bola(k, 772, 634, 1.26, 40, 12, 0.13)
    kapsul(k, [(826, 470, 1.0, 4), (800, 520, 1.125, 4), (752, 585, 1.15, 4), (716, 618, 1.03, 4)])
    kapsul(k, [(742, 462, 0.98, 4), (775, 474, 1.06, 4), (808, 462, 0.98, 4)])
    kapsul(k, [(870, 652, 0.8, 34), (760, 648, 1.15, 28), (690, 648, 1.15, 20)])
    kapsul(k, [(680, 654, 0.8, 34), (790, 664, 1.05, 27), (880, 664, 0.95, 24)])
    bola(k, 654, 656, 0.8, 42, 24, 0.4)
    bola(k, 898, 656, 0.8, 42, 24, 0.4)
    kapsul(k, [(700, 634, 1.24, 11), (745, 640, 1.28, 12)])
    bola(k, x, 684, 0.62, 162, 21, 0.72)

def kelopak(k, x, ya, yb, d, l, n):
    arah = 1 if yb > ya else -1
    t = abs(yb - ya)
    bola(k, x, ya + arah * t * 0.42, d, l, t * 0.52, 0.2)
    bola(k, x, ya + arah * t * 0.46, d + 0.08, l * 0.62, t * 0.36, 0.18)
    kapsul(k, [(x, ya + arah * t * 0.7, d + 0.12, l * 0.28), (x, yb, d + 0.17, l * 0.14)])

def padma():
    k = 'padma'
    kotak(k, 614, 700, 938, 716, 0.0, 1.38, 0.04)
    for i in range(7):
        px = 651 + i * 41.5
        d = 1.04 + 0.2 * math.sin(math.pi * (i + 0.5) / 7)
        for y in (742, 791):
            bola(k, px, y, d, 23, 25, 0.2)
            kapsul(k, [(px - 15, y + 8, d + 0.13, 2.4), (px - 11, y - 10, d + 0.16, 2.4), (px, y - 18, d + 0.13, 2.4), (px + 11, y - 10, d + 0.16, 2.4), (px + 15, y + 8, d + 0.13, 2.4)])
    for i in range(32):
        bola(k, 622 + i * 9.9, 722, 1.36, 4.2, 5.5, 0.06, seg=8)
    kotak(k, 626, 714, 926, 768, 0.0, 1.08, 0.05)
    kotak(k, 622, 766, 930, 818, 0.0, 1.1, 0.05)
    kotak(k, 612, 816, 940, 860, 0.0, 1.22, 0.05)
    kotak(k, 658, 856, 896, 984, 0.0, 1.0, 0.06)
    for i in range(12):
        px = 666 + i * 20.2
        kapsul(k, [(690 + i * 15.5, 858, 1.02, 7), (px, 978, 1.06, 10)])
    for i in range(4):
        px = 692 + i * 58
        kapsul(k, [(px - 20, 980, 1.14, 6), (px, 936, 1.16, 7), (px + 20, 980, 1.14, 6)])
        bola(k, px, 962, 1.16, 9, 14, 0.12)

def stupa(k, x, y, s, d=0.55):
    kotak(k, x - 62 * s, y - 22 * s, x + 62 * s, y, 0, d + 0.18, 0.04)
    kotak(k, x - 52 * s, y - 46 * s, x + 52 * s, y - 22 * s, 0, d + 0.1, 0.04)
    kotak(k, x - 58 * s, y - 64 * s, x + 58 * s, y - 46 * s, 0, d + 0.16, 0.04)
    kotak(k, x - 44 * s, y - 86 * s, x + 44 * s, y - 64 * s, 0, d + 0.05, 0.04)
    bola(k, x, y - 112 * s, d * 0.6, 40 * s, 40 * s, 0.4)
    kotak(k, x - 16 * s, y - 166 * s, x + 16 * s, y - 146 * s, 0, d, 0.03)
    kapsul(k, [(x, y - 164 * s, d * 0.8, 10 * s), (x, y - 206 * s, d * 0.8, 4 * s)])

def atap():
    k = 'atap'
    stupa(k, 566, 290, 1.12)
    stupa(k, 958, 290, 1.0, 0.7)
    kotak(k, 634, 214, 726, 290, 0, 0.62, 0.05)
    kotak(k, 822, 214, 906, 290, 0, 0.62, 0.05)
    stupa(k, 676, 214, 0.92, 0.7)
    stupa(k, 864, 122, 0.8, 0.6)
    kotak(k, 826, 120, 900, 214, 0, 0.55, 0.05)
    kotak(k, 724, 116, 822, 232, 0, 0.8, 0.05)
    kotak(k, 716, 66, 832, 116, 0, 0.95, 0.06)
    bola(k, 775, 44, 0.5, 46, 46, 0.5)
    kotak(k, 740, -20, 812, 14, 0, 0.75, 0.05)
    for s in (-1, 1):
        kapsul(k, [(775, 222, 1.0, 14), (775 + s * 40, 218, 1.0, 15), (775 + s * 74, 238, 0.98, 16), (775 + s * 90, 268, 0.95, 15), (775 + s * 76, 288, 0.95, 12)])

def wajah(k, x, y, d, s, h):
    kapsul(k, [(x + 1 * h * s, y - 12 * s, d - 0.05 * s, 3.4 * s), (x + 1.5 * h * s, y + 8 * s, d + 0.03 * s, 5.2 * s)])
    bola(k, x + 1.5 * h * s, y + 9 * s, d - 0.03 * s, 8.5 * s, 4.5 * s, 0.07 * s)
    for t in (-1, 1):
        kapsul(k, [(x + t * 3.5 * s, y - 14.5 * s, d + 0.0 * s, 2.4 * s), (x + t * 12 * s, y - 17 * s, d - 0.01 * s, 2.4 * s), (x + t * 21 * s, y - 12.5 * s, d - 0.08 * s, 2.4 * s)])
        bola(k, x + t * 12 * s, y - 5 * s, d - 0.05 * s, 8.5 * s, 4.6 * s, 0.075 * s, -t * 5)
        kapsul(k, [(x + t * 4.5 * s, y - 3 * s, d + 0.0 * s, 1.3 * s), (x + t * 12 * s, y - 1 * s, d + 0.02 * s, 1.5 * s), (x + t * 20 * s, y - 4 * s, d - 0.05 * s, 1.2 * s)])
        bola(k, x + t * 12 * s, y + 13 * s, d - 0.2 * s, 13 * s, 13 * s, 0.13 * s)
    bola(k, x, y + 19.5 * s, d - 0.08 * s, 9.5 * s, 2.7 * s, 0.07 * s)
    bola(k, x, y + 24.5 * s, d - 0.08 * s, 8 * s, 3.0 * s, 0.07 * s)
    bola(k, x, y + 33 * s, d - 0.14 * s, 11 * s, 7.5 * s, 0.13 * s)

def tokoh(k, x, y, s=1.0, hadap=1, tangan='sembah', mahkota='sanggul', janggut=False, kaki='sila', d=0.5):
    h = hadap
    kx = x + 6 * h * s
    bola(k, kx, y, d + 0.42, 30 * s, 40 * s, 0.34 * s)
    bola(k, kx + 4 * h * s, y + 14 * s, d + 0.5, 22 * s, 26 * s, 0.28 * s)
    if mahkota == 'sanggul':
        bola(k, kx, y - 18 * s, d + 0.4, 33 * s, 28 * s, 0.34 * s)
        bola(k, kx - 6 * h * s, y - 46 * s, d + 0.34, 15 * s, 14 * s, 0.18 * s)
    else:
        kapsul(k, [(kx - 30 * s, y - 26 * s, d + 0.52, 7 * s), (kx, y - 31 * s, d + 0.72, 8 * s), (kx + 30 * s, y - 26 * s, d + 0.52, 7 * s)])
        bola(k, kx, y - 40 * s, d + 0.38, 33 * s, 34 * s, 0.33 * s)
        kapsul(k, [(kx, y - 58 * s, d + 0.36, 25 * s), (kx, y - 84 * s, d + 0.34, 15 * s), (kx, y - 104 * s, d + 0.32, 7 * s)])
        for t in (-1, 0, 1):
            bola(k, kx + t * 19 * s, y - 42 * s, d + 0.66 - abs(t) * 0.1, 7.5 * s, 13 * s, 0.1 * s)
        for t in (-1, 1):
            bola(k, kx + t * 10 * s, y - 70 * s, d + 0.56, 6 * s, 11 * s, 0.09 * s)
    if janggut:
        kapsul(k, [(kx + 8 * h * s, y + 30 * s, d + 0.62, 14 * s), (kx + 12 * h * s, y + 70 * s, d + 0.6, 7 * s)])
    bola(k, kx - 28 * h * s, y + 6 * s, d + 0.36, 8 * s, 18 * s, 0.1)
    wajah(k, kx + 5 * h * s, y + 8 * s, d + 0.74, s, h)
    kapsul(k, [(x + 3 * h * s, y + 26 * s, d + 0.34, 19 * s), (x, y + 60 * s, d + 0.28, 25 * s)])
    bola(k, x, y + 78 * s, d + 0.2, 54 * s, 28 * s, 0.32 * s)
    bola(k, x, y + 118 * s, d + 0.22, 44 * s, 54 * s, 0.36 * s)
    bola(k, x, y + 160 * s, d + 0.24, 42 * s, 34 * s, 0.36 * s)
    kapsul(k, [(x - 26 * s, y + 58 * s, d + 0.48, 3.6 * s), (x - 13 * s, y + 74 * s, d + 0.57, 4.2 * s), (x, y + 80 * s, d + 0.6, 5.4 * s), (x + 13 * s, y + 74 * s, d + 0.57, 4.2 * s), (x + 26 * s, y + 58 * s, d + 0.48, 3.6 * s)])
    kapsul(k, [(x - 38 * s, y + 160 * s, d + 0.5, 5 * s), (x, y + 166 * s, d + 0.66, 6 * s), (x + 38 * s, y + 160 * s, d + 0.5, 5 * s)])
    for t in (-1, 1):
        kapsul(k, [(x + t * 38 * s, y + 98 * s, d + 0.46, 4.5 * s), (x + t * 56 * s, y + 101 * s, d + 0.58, 5 * s), (x + t * 70 * s, y + 98 * s, d + 0.44, 4 * s)])
    sx = 50 * s
    if tangan == 'sembah':
        for t in (-1, 1):
            kapsul(k, [(x + t * sx, y + 78 * s, d + 0.26, 17 * s), (x + t * 56 * s, y + 132 * s, d + 0.42, 15 * s), (x + (22 * h + t * 5) * s, y + 100 * s, d + 0.72, 10 * s)])
        bola(k, x + 24 * h * s, y + 82 * s, d + 0.76, 9 * s, 22 * s, 0.1)
    elif tangan == 'persembahan':
        for t in (-1, 1):
            kapsul(k, [(x + t * sx, y + 78 * s, d + 0.26, 17 * s), (x + t * 58 * s, y + 140 * s, d + 0.4, 15 * s), (x + (14 * h + t * 14) * s, y + 146 * s, d + 0.72, 11 * s)])
        bola(k, x + 14 * h * s, y + 128 * s, d + 0.78, 22 * s, 16 * s, 0.18)
    else:
        kapsul(k, [(x - h * sx, y + 78 * s, d + 0.26, 17 * s), (x - h * 60 * s, y + 140 * s, d + 0.36, 15 * s), (x - h * 40 * s, y + 188 * s, d + 0.6, 11 * s)])
        kapsul(k, [(x + h * sx, y + 78 * s, d + 0.26, 17 * s), (x + h * 62 * s, y + 126 * s, d + 0.45, 14 * s), (x + h * 58 * s, y + 70 * s, d + 0.62, 10 * s)])
        bola(k, x + h * 58 * s, y + 54 * s, d + 0.64, 12 * s, 18 * s, 0.1)
    if kaki == 'sila':
        kapsul(k, [(x - 34 * s, y + 188 * s, d + 0.3, 26 * s), (x + 62 * s, y + 206 * s, d + 0.5, 22 * s), (x - 20 * s, y + 222 * s, d + 0.66, 16 * s)])
        kapsul(k, [(x + 34 * s, y + 188 * s, d + 0.3, 26 * s), (x - 62 * s, y + 208 * s, d + 0.5, 22 * s), (x + 10 * s, y + 226 * s, d + 0.6, 16 * s)])
    else:
        kapsul(k, [(x - 20 * h * s, y + 190 * s, d + 0.3, 30 * s), (x + 58 * h * s, y + 150 * s, d + 0.52, 24 * s), (x + 48 * h * s, y + 224 * s, d + 0.5, 17 * s), (x + 78 * h * s, y + 232 * s, d + 0.5, 12 * s)])
        kapsul(k, [(x - 20 * h * s, y + 200 * s, d + 0.34, 26 * s), (x + 40 * h * s, y + 214 * s, d + 0.62, 21 * s), (x - 44 * h * s, y + 226 * s, d + 0.5, 14 * s)])

def rombongan():
    tokoh('kiri_bawah', 28, 716, 1.02, 1, 'sembah', 'sanggul')
    tokoh('kiri_bawah', 172, 716, 1.04, 1, 'sembah', 'sanggul', d=0.55)
    tokoh('kiri_bawah', 296, 726, 1.04, -1, 'persembahan', 'sanggul', kaki='jongkok', d=0.6)
    tokoh('kanan_bawah', 1228, 716, 1.06, -1, 'angkat', 'mahkota', d=0.6)
    tokoh('kanan_bawah', 1322, 726, 0.98, -1, 'sembah', 'mahkota', d=0.35)
    tokoh('kanan_bawah', 1424, 716, 1.05, -1, 'persembahan', 'mahkota', d=0.55)
    tokoh('kanan_bawah', 1536, 712, 1.05, -1, 'sembah', 'mahkota', d=0.4)
    tokoh('kiri_atas', 62, 46, 0.98, 1, 'angkat', 'sanggul', kaki='jongkok', d=0.45)
    tokoh('kiri_atas', 162, 54, 0.92, 1, 'sembah', 'sanggul', d=0.35)
    tokoh('kiri_atas', 266, 54, 0.98, 1, 'sembah', 'sanggul', kaki='jongkok', d=0.5)
    tokoh('kiri_atas', 382, 60, 0.96, 1, 'persembahan', 'sanggul', kaki='jongkok', d=0.5)
    tokoh('kanan_atas', 1166, 48, 0.98, -1, 'sembah', 'sanggul', True, 'jongkok', d=0.5)
    tokoh('kanan_atas', 1256, 48, 0.98, -1, 'persembahan', 'sanggul', True, d=0.4)
    tokoh('kanan_atas', 1364, 40, 1.0, -1, 'angkat', 'sanggul', kaki='jongkok', d=0.45)
    tokoh('kanan_atas', 1466, 40, 1.0, -1, 'sembah', 'sanggul', d=0.5)
    tokoh('kanan_atas', 1560, 50, 0.96, -1, 'persembahan', 'sanggul', d=0.35)
    for x1, x2 in ((0, 470), (1090, 1568)):
        n = 9
        for i in range(n):
            f = i / (n - 1)
            x = x1 + (x2 - x1) * f
            bola('awan_kiri' if x1 == 0 else 'awan_kanan', x, 300 + 14 * math.sin(f * 9.0), 0.35, 44, 24, 0.75)

def bunga(k, x, y, d, r):
    bola(k, x, y, d + 0.1, r * 0.3, r * 0.3, 0.2)
    for i in range(6):
        a = math.tau * i / 6 + 0.3
        bola(k, x + math.cos(a) * r * 0.6, y + math.sin(a) * r * 0.6, d + 0.06, r * 0.5, r * 0.36, 0.2, math.degrees(a))

def sulur(k, x, y, d, r, mulai, arah):
    t = []
    for i in range(15):
        f = i / 14
        a = mulai + arah * f * 8.4
        q = r * (1.0 - 0.86 * f)
        t.append((x + math.cos(a) * q, y + math.sin(a) * q, d + 0.1 * f, 11 - 3.5 * f))
    kapsul(k, t)
    bola(k, x, y, d + 0.12, r * 0.24, r * 0.24, 0.16)

def daun(k, x, y, d, r, putar):
    bola(k, x, y, d, r * 1.15, r * 0.55, 0.15, putar)
    c, s = math.cos(math.radians(putar)), math.sin(math.radians(putar))
    kapsul(k, [(x - c * r * 0.8, y - s * r * 0.8, d + 0.12, 2.6), (x + c * r * 0.8, y + s * r * 0.8, d + 0.12, 2.0)])

def tanaman(k, x):
    kotak(k, x - 90, 306, x + 90, 322, 0, 0.9, 0.05)
    kotak(k, x - 56, 322, x + 56, 338, 0, 0.75, 0.05)
    kapsul(k, [(x, 338, 0.5, 14), (x, 360, 0.5, 22), (x, 440, 0.55, 20), (x, 474, 0.5, 13)])
    bola(k, x, 480, 0.02, 232, 166, 0.42, seg=48)
    for s in (-1, 1):
        for px, py, r in ((58, 402, 36), (124, 376, 38), (186, 412, 34)):
            bunga(k, x + s * px, py, 0.3, r)
        for px, py, r, a in ((62, 500, 40, 0.4), (134, 482, 40, 2.2), (196, 500, 32, 3.8), (112, 566, 34, 1.4), (172, 562, 28, 5.0)):
            sulur(k, x + s * px, py, 0.3, r, a, s)
        for px, py, r in ((28, 392, 15), (92, 350, 14), (152, 352, 15), (214, 446, 15), (96, 428, 13), (152, 440, 13), (28, 610, 15), (118, 616, 14), (166, 602, 13), (210, 536, 14), (92, 536, 12), (166, 522, 12)):
            bola(k, x + s * px, py, 0.36, r, r, 0.17)
            bola(k, x + s * px, py, 0.46, r * 0.45, r * 0.45, 0.14)
        for px, py, a in ((206, 380, 40), (24, 432, 90), (124, 414, 0), (190, 462, 30), (56, 556, 100), (206, 580, -40), (144, 636, 0), (60, 636, 10), (228, 490, 90)):
            daun(k, x + s * px, py, 0.34, 22, a * s)
        for px, py, a in ((30, 470, 50), (92, 440, 20), (160, 446, -20), (40, 574, 70), (78, 604, 30), (140, 604, 10), (216, 456, -60), (92, 530, 60), (158, 524, 120)):
            daun(k, x + s * px, py, 0.32, 26, a * s)
    for i in range(9):
        a = math.radians(-160 + i * 40)
        daun(k, x + math.cos(a) * 24, 530 + math.sin(a) * 34, 0.5, 26, math.degrees(a))
    bola(k, x, 530, 0.6, 14, 18, 0.18)
    kapsul(k, [(x, 590, 0.4, 14), (x, 660, 0.4, 20)])

def semua():
    dinding(); relung(); buddha(); padma(); atap(); rombongan()
    tanaman('tanam_kiri', 232); tanaman('tanam_kanan', 1328)
    kotak('kendi', 336, 670, 402, 688, 0, 0.8, 0.04)
    for y, w in ((688, 26), (712, 18), (740, 22), (768, 18), (794, 26), (818, 34)):
        kotak('kendi', 370 - w, y, 370 + w, y + 24, 0, 0.62, 0.04)
