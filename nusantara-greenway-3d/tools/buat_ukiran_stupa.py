import sys

import numpy as np
from PIL import Image

LEBAR, BARIS, TINGGI, TEPI, ULANG = 512, 8, 128, 8, 4
SEL = LEBAR // ULANG
ISI = TINGGI - 2 * TEPI


def kisi(sel=1):
    x = (np.arange(SEL * sel) + 0.5) / SEL
    y = 1 - (np.arange(TINGGI) + 0.5 - TEPI) / ISI
    return np.meshgrid(x, y)


def halus(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def kabur(h, r):
    n = int(r * 3) + 1
    k = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * r * r))
    k /= k.sum()
    w = np.concatenate([h[:, -n:], h, h[:, :n]], 1) if n <= h.shape[1] else h
    w = np.apply_along_axis(lambda q: np.convolve(q, k, 'valid'), 1, w)
    w = np.pad(w, ((n, n), (0, 0)), 'edge')
    return np.apply_along_axis(lambda q: np.convolve(q, k, 'valid'), 0, w)


def kelopak(x, y, cx, dasar, tinggi, lebar):
    t = np.clip((y - dasar) / tinggi, 0, 1)
    w = lebar * np.clip(1 - t ** 2.4, 0, 1) ** 0.62 * (0.82 + 0.18 * np.sin(np.pi * np.clip(t * 1.25, 0, 1)))
    dx = np.abs(x - cx) / np.maximum(w, 1e-4)
    dalam = (dx < 1) & (y >= dasar) & (y <= dasar + tinggi)
    kubah = np.sqrt(np.clip(1 - dx ** 2, 0, 1)) * (0.45 + 0.55 * t)
    bibir = halus(0.62, 0.74, dx) * halus(1.0, 0.86, dx)
    alur = np.exp(-(dx / 0.1) ** 2) * halus(0.95, 0.6, t)
    lekuk = halus(0.62, 0.4, dx) * halus(0.02, 0.2, t) * halus(0.9, 0.6, t)
    return np.where(dalam, 0.35 + 0.5 * kubah + 0.16 * bibir - 0.14 * lekuk + 0.13 * alur, 0)


def garis(x, y, titik, tebal, periode=None):
    d = np.full(x.shape, 9.0)
    for a, b in zip(titik[:-1], titik[1:]):
        for g in ((-periode, 0, periode) if periode else (0,)):
            px, py = x - a[0] - g, y - a[1]
            ux, uy = b[0] - a[0], b[1] - a[1]
            f = np.clip((px * ux + py * uy) / max(ux * ux + uy * uy, 1e-9), 0, 1)
            d = np.minimum(d, np.hypot(px - f * ux, py - f * uy))
    return np.sqrt(np.clip(1 - (d / tebal) ** 2, 0, 1))


def bulat(x, y, cx, cy, r, periode=None):
    dx = x - cx
    if periode:
        dx = (dx + periode / 2) % periode - periode / 2
    return np.sqrt(np.clip(1 - (dx * dx + (y - cy) ** 2) / r ** 2, 0, 1))


def bingkai(y, tebal=0.07):
    return 0.55 * np.maximum(halus(tebal, tebal * 0.6, y), halus(1 - tebal, 1 - tebal * 0.6, y))


def bunga(x, y, cx, cy, r, daun):
    dx, dy = x - cx, y - cy
    q, a = np.hypot(dx, dy) / r, np.arctan2(dy, dx)
    c = np.abs(((a / (2 * np.pi) * daun) % 1) - 0.5) * 2
    batas = 0.62 + 0.38 * np.sqrt(np.clip(1 - c ** 2, 0, 1))
    mahkota = np.where(q < batas, 0.35 + 0.35 * np.sqrt(np.clip(1 - (q / batas) ** 2, 0, 1)) + 0.25 * (1 - c) * halus(0.2, 0.7, q), 0)
    return np.maximum(mahkota, 0.95 * np.sqrt(np.clip(1 - (q / 0.27) ** 2, 0, 1)))


def padma():
    x, y = kisi()
    belakang = np.maximum(kelopak(x, y, 0, 0, 0.86, 0.42), kelopak(x, y, 1, 0, 0.86, 0.42)) * 0.62
    h = np.maximum(belakang, kelopak(x, y, 0.5, 0, 0.99, 0.47))
    return np.tile(h, (1, ULANG))


def manik():
    x, y = kisi()
    h = np.maximum(bulat(x, y, 0.5, 0.5, 0.36), bingkai(y, 0.12))
    h = np.maximum(h, 0.5 * bulat(x, y, 0, 0.5, 0.12, 1.0))
    return np.tile(h, (1, ULANG))


def sulur():
    x, y = kisi(2)
    s = np.linspace(0, 2, 60)
    batang = [(u, 0.5 + 0.2 * np.sin(np.pi * u)) for u in s]
    h = 0.75 * garis(x, y, batang, 0.055, 2.0)
    for tengah, balik in ((0.5, -1), (1.5, 1)):
        cy = 0.5 + balik * 0.12
        pilin = []
        for t in np.linspace(0, 1, 46):
            a = balik * (np.pi * 0.5) + balik * t * np.pi * 2.9
            r = 0.3 * (1 - t) ** 0.8 + 0.045
            pilin.append((tengah + r * np.cos(a) * -1, cy - r * np.sin(a) * 1.0))
        h = np.maximum(h, 0.85 * garis(x, y, pilin, 0.05, 2.0))
        h = np.maximum(h, 1.0 * bulat(x, y, tengah, cy, 0.09, 2.0))
        for k in range(7):
            a = 2 * np.pi * k / 7 + 0.3
            ujung = (tengah + 0.43 * np.cos(a), cy + 0.36 * np.sin(a))
            pangkal = (tengah + 0.3 * np.cos(a - 0.35), cy + 0.27 * np.sin(a - 0.35))
            h = np.maximum(h, 0.7 * garis(x, y, [pangkal, ujung], 0.065, 2.0))
    h = np.maximum(h * halus(0.05, 0.1, y) * halus(0.95, 0.9, y), bingkai(y))
    return np.tile(h, (1, ULANG // 2))


def untaian():
    x, y = kisi()
    h = np.zeros(x.shape)
    for dalam, tebal, tinggi in ((0.3, 0.045, 0.8), (0.44, 0.06, 0.95), (0.6, 0.045, 0.75)):
        c = 0.86 - dalam * (1 - (2 * x - 1) ** 2)
        lereng = np.sqrt(1 + (dalam * 4 * (2 * x - 1)) ** 2)
        d = np.abs(y - c) / lereng
        butir = 0.72 + 0.28 * np.abs(np.sin(x * np.pi * 9))
        h = np.maximum(h, tinggi * butir * np.sqrt(np.clip(1 - (d / tebal) ** 2, 0, 1)))
    h = np.maximum(h, bunga(x, y, 0.5, 0.3, 0.17, 8))
    for cx in (0, 1):
        for g in (-0.055, 0, 0.055):
            h = np.maximum(h, 0.7 * garis(x, y, [(cx + g * 0.5, 0.8), (cx + g, 0.32 - abs(g))], 0.032))
        h = np.maximum(h, 0.9 * bulat(x, y, cx, 0.27, 0.075))
        h = np.maximum(h, bunga(x, y, cx, 0.84, 0.13, 6))
    return np.tile(np.maximum(h, bingkai(y, 0.05)), (1, ULANG))


def tumpal():
    x, y = kisi()
    d = np.minimum((1 - y) * 0.47 - np.abs(x - 0.5) + 0.02, 1)
    h = 0.5 * halus(0, 0.035, d) - 0.24 * halus(0.05, 0.085, d) + 0.26 * halus(0.13, 0.17, d) - 0.2 * halus(0.18, 0.21, d)
    h = np.maximum(h, 0.8 * kelopak(x, y, 0.5, 0.08, 0.5, 0.13) * halus(0.2, 0.22, d))
    h = np.maximum(h, 0.8 * bulat(x, y, 0, 0.68, 0.13, 1.0))
    h = np.maximum(h, 0.6 * bulat(x, y, 0, 0.92, 0.07, 1.0))
    return np.tile(np.maximum(h, 0.5 * halus(0.05, 0.03, y)), (1, ULANG))


def ceplok():
    x, y = kisi()
    s = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y))
    h = 0.75 * halus(0.02, 0.05, s) - 0.6 * halus(0.1, 0.13, s)
    h = np.maximum(h, 0.45 * halus(0.15, 0.17, s) * halus(0.2, 0.18, s))
    h = np.maximum(h, bunga(x, y, 0.5, 0.5, 0.3, 8))
    for a in (0.24, 0.76):
        for b in (0.24, 0.76):
            h = np.maximum(h, 0.55 * bulat(x, y, a, b, 0.06))
    return np.tile(h, (1, ULANG))


def simbar():
    x, y = kisi()
    h = np.zeros(x.shape)
    for g, t, w, k in ((0.27, 0.62, 0.17, 0.7), (-0.27, 0.62, 0.17, 0.7), (0, 0.95, 0.22, 1.0)):
        h = np.maximum(h, k * kelopak(x, y, 0.5 + g + 0.12 * np.sign(g) * y, 0.06, t, w))
    h = np.maximum(h, 0.9 * bulat(x, y, 0.5, 0.18, 0.12))
    h = np.maximum(h, 0.6 * bulat(x, y, 0, 0.3, 0.11, 1.0))
    return np.tile(np.maximum(h, 0.5 * halus(0.08, 0.05, y)), (1, ULANG))


def polos():
    rng = np.random.default_rng(12)
    x, y = kisi(ULANG)
    h = np.zeros(x.shape)
    for r in range(2):
        for k in range(ULANG):
            u = (x - k - 0.5 * r) % ULANG
            v = y * 2 - r
            s = np.minimum(np.minimum(u, 1 - u) * 1.0, np.minimum(v, 1 - v) * 0.5)
            ada = (u < 1) & (v >= -0.02) & (v <= 1.02)
            miring = (u - 0.5) * rng.uniform(-0.1, 0.1) + (v - 0.5) * rng.uniform(-0.1, 0.1)
            h = np.where(ada, halus(0.004, 0.035, s) * (0.42 + rng.uniform(-0.05, 0.05) + miring), h)
    return h


MOTIF = [padma, manik, sulur, untaian, tumpal, ceplok, simbar, polos]


def utama(berkas):
    rng = np.random.default_rng(7)
    kasar = kabur(rng.normal(0, 1, (TINGGI, LEBAR)), 1.6) * 0.09 + kabur(rng.normal(0, 1, (TINGGI, LEBAR)), 5) * 0.2
    lembar = []
    for buat in MOTIF:
        h = kabur(np.clip(buat(), 0, 1.1) + kasar * 0.5, 0.85)
        dasar = np.concatenate([h[:, -1:], h, h[:, :1]], 1)
        nx = -(dasar[:, 2:] - dasar[:, :-2]) * 0.5 * 9.0
        ny = np.gradient(h, axis=0) * 9.0
        z = 1 / np.sqrt(nx ** 2 + ny ** 2 + 1)
        teduh = np.clip(0.62 + 1.25 * (h - kabur(h, 5)) + 0.5 * (h - kabur(h, 14)), 0, 1)
        lembar.append(np.stack([nx * z * 0.5 + 0.5, ny * z * 0.5 + 0.5, teduh], -1))
    data = (np.clip(np.concatenate(lembar, 0), 0, 1) * 255 + 0.5).astype(np.uint8)
    assert data.shape == (TINGGI * BARIS, LEBAR, 3)
    Image.fromarray(data).save(berkas, optimize=True)


if __name__ == '__main__':
    utama(sys.argv[1] if len(sys.argv) > 1 else 'assets/candi/ukiran_stupa.png')
