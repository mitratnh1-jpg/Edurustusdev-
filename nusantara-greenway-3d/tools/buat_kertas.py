import sys
import numpy as np
from PIL import Image

HALUS = 2


def derau(n, periode, sel, rng):
    k = periode // sel
    kisi = rng.random((k, k))
    y, x = np.mgrid[0:n, 0:n] / float(sel)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - x0, y - y0
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b = kisi[y0 % k, x0 % k], kisi[y0 % k, (x0 + 1) % k]
    c, d = kisi[(y0 + 1) % k, x0 % k], kisi[(y0 + 1) % k, (x0 + 1) % k]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def tepi(t, periode, rng, kuat):
    hasil = np.zeros_like(t)
    for f, a in [(2, 0.45), (5, 0.35), (11, 0.3), (23, 0.22)]:
        hasil += a * np.sin(2 * np.pi * f * t / periode + rng.random() * 6.283)
    return hasil * kuat


def buat(berkas, sudut, tengah, luar, sobek, garis, benih):
    rng = np.random.default_rng(benih)
    s = HALUS
    n = (sudut * 2 + tengah) * s
    periode = tengah * s
    y, x = np.mgrid[0:n, 0:n].astype(float)
    t = np.arange(n, dtype=float)
    kiri = x - (luar * s + tepi(t, periode, rng, sobek * s))[:, None]
    kanan = (n - 1 - x) - (luar * s + tepi(t, periode, rng, sobek * s))[:, None]
    atas = y - (luar * s + tepi(t, periode, rng, sobek * s))[None, :]
    bawah = (n - 1 - y) - (luar * s + tepi(t, periode, rng, sobek * s))[None, :]
    mendatar, tegak = np.minimum(kiri, kanan), np.minimum(atas, bawah)
    lengkung = 9.0 * s * sudut / 64.0
    pojok = lengkung - np.hypot(np.maximum(lengkung - mendatar, 0), np.maximum(lengkung - tegak, 0))
    d = np.where((mendatar < lengkung) & (tegak < lengkung), pojok, np.minimum(mendatar, tegak)) / s
    noda = 0.5 * derau(n, periode, 48 * s if tengah % 48 == 0 else tengah * s // 2, rng)
    noda += 0.3 * derau(n, periode, 16 * s, rng) + 0.2 * derau(n, periode, 4 * s, rng)
    serat = derau(n, periode, 2 * s, rng) - 0.5
    terang, gelap = np.array([246, 232, 196.0]), np.array([222, 198, 148.0])
    warna = gelap + (terang - gelap) * np.clip(noda * 1.5 - 0.25, 0, 1)[..., None]
    warna += serat[..., None] * 9
    pudar = np.exp(-np.maximum(d, 0) / (sudut * 0.16))[..., None] * 0.62
    warna = warna * (1 - pudar) + np.array([134, 86, 40.0]) * pudar
    gosong = np.clip(1 - np.maximum(d, 0) / (sudut * 0.045), 0, 1)[..., None] * 0.75
    warna = warna * (1 - gosong) + np.array([66, 38, 18.0]) * gosong
    lurus_x = np.minimum(x, n - 1 - x) / s
    lurus_y = np.minimum(y, n - 1 - y) / s
    takik = sudut * 0.17
    for jarak, tebal, pekat in [(garis, sudut * 0.026, 0.72), (garis + sudut * 0.075, sudut * 0.014, 0.55)]:
        gx, gy = lurus_x - jarak, lurus_y - jarak
        r = np.hypot(gx, gy)
        lurus = np.where((gx > takik) | (gy > takik), np.where(gx > takik, np.where(gy > takik, np.minimum(gx, gy), np.abs(gy)), np.abs(gx)), 99.0)
        cekung = np.where((gx >= 0) & (gy >= 0), np.abs(r - takik), 99.0)
        jr = np.minimum(np.where((gx >= -1) & (gy >= -1), lurus, 99.0), cekung)
        m = np.clip(tebal + 0.5 - jr, 0, 1)[..., None] * pekat
        warna = warna * (1 - m) + np.array([122, 62, 26.0]) * m
    ketupat = np.abs(lurus_x - garis - takik * 0.18) + np.abs(lurus_y - garis - takik * 0.18)
    m = np.clip(takik * 0.36 - ketupat + 0.5, 0, 1)[..., None] * 0.85
    warna = warna * (1 - m) + np.array([139, 40, 24.0]) * m
    alfa = np.clip(d + 0.5, 0, 1)
    bayang = np.clip(1 + d / (luar * 0.95), 0, 1) ** 2 * 0.34
    jumlah = alfa + bayang * (1 - alfa)
    warna = warna * alfa[..., None] / np.maximum(jumlah, 1e-4)[..., None] + np.array([12, 8, 6.0]) * ((bayang * (1 - alfa)) / np.maximum(jumlah, 1e-4))[..., None]
    isi = np.dstack([np.clip(warna, 0, 255), jumlah * 255]).astype(np.uint8)
    Image.fromarray(isi, "RGBA").resize((n // s, n // s), Image.LANCZOS).save(berkas, optimize=True)


tujuan = sys.argv[1] if len(sys.argv) > 1 else "assets/ui"
buat(tujuan + "/kertas.png", 64, 192, 9, 2.6, 20, 1512)
buat(tujuan + "/kertas_kecil.png", 32, 96, 6, 1.5, 11.5, 1602)
