import math
import subprocess
import wave

import numpy as np

SR = 22050
rng = np.random.default_rng(7)
KELUAR = "assets/audio/"
SUASANA = ("lonceng_kapal", "kepak_layar", "ombak_hantam", "guntur", "laut_kapal", "badai", "derit_kayu", "camar", "terompet_badai", "dramatis", "karang", "fanfare", "bahagia", "misteri")
MAMPAT = {n + ".wav": n + ".ogg" for n in SUASANA} | {n + ".wav": "musik/latar_" + n + ".ogg" for n in ("hutan", "gua")}


def simpan(nama, x, puncak=0.89):
    x = np.asarray(x, dtype=float)
    m = np.max(np.abs(x))
    if m > 0:
        x = x / m * puncak
    data = (np.clip(x, -1.0, 1.0) * 32767).astype("<i2")
    if nama in MAMPAT:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-fflags", "+bitexact", "-c:a", "libvorbis", "-q:a", "3", KELUAR + MAMPAT[nama]], input=data.tobytes(), check=True)
        return
    with wave.open(KELUAR + nama, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def t(detik):
    return np.arange(int(SR * detik)) / SR


def selimut(n, naik, turun):
    e = np.ones(n)
    a = int(SR * naik)
    b = int(SR * turun)
    if a > 0:
        e[:a] = np.linspace(0, 1, a)
    if b > 0:
        e[-b:] = np.minimum(e[-b:], np.linspace(1, 0, b))
    return e


def lowpass(x, k):
    y = np.zeros_like(x)
    s = 0.0
    for i, v in enumerate(x):
        s += k * (v - s)
        y[i] = s
    return y


def highpass(x, k):
    return x - lowpass(x, k)


def bandpass(x, frek, lebar):
    n = len(x)
    frek = np.broadcast_to(np.asarray(frek, dtype=float), (n,))
    lebar = np.broadcast_to(np.asarray(lebar, dtype=float), (n,))
    y = np.zeros(n)
    x1 = x2 = y1 = y2 = 0.0
    for i in range(n):
        w0 = 2 * math.pi * min(frek[i], SR * 0.45) / SR
        q = max(frek[i] / max(lebar[i], 1.0), 0.3)
        alfa = math.sin(w0) / (2 * q)
        a0 = 1 + alfa
        b0 = alfa / a0
        b2 = -alfa / a0
        a1 = -2 * math.cos(w0) / a0
        a2 = (1 - alfa) / a0
        v = b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2
        x2 = x1
        x1 = x[i]
        y2 = y1
        y1 = v
        y[i] = v
    return y


def lingkar(x, n, silang):
    keluar = x[:n].copy()
    f = np.linspace(0, 1, silang)
    keluar[:silang] = x[:silang] * f + x[n:n + silang] * (1 - f)
    return keluar


def kurva(titik, n):
    waktu = [p[0] for p in titik]
    nilai = [p[1] for p in titik]
    return np.interp(np.arange(n) / SR, waktu, nilai)


def gergaji(nada_hz):
    fase = np.cumsum(2 * math.pi * nada_hz / SR)
    x = np.zeros(len(nada_hz))
    for k in range(1, 28):
        batas = (k * nada_hz) < 5200
        x += np.sin(k * fase) / (k ** 1.15) * batas
    return x


FORMAN = {
    "a": (1000, 1650, 3300),
    "e": (620, 2500, 3500),
    "i": (420, 3000, 3900),
    "o": (650, 1100, 3200),
    "u": (460, 1150, 3000),
}


def suara(rencana_vokal, rencana_nada, durasi, napas=0.04, akhir_h=0.0):
    n = int(SR * durasi)
    nada = kurva(rencana_nada, n)
    getar = 1.0 + 0.012 * np.sin(2 * math.pi * 5.5 * np.arange(n) / SR)
    sumber = gergaji(nada * getar)
    sumber += rng.standard_normal(n) * napas
    keluar = np.zeros(n)
    for indeks, bobot in enumerate((1.0, 0.7, 0.35)):
        f = kurva([(w, FORMAN[v][indeks]) for w, v in rencana_vokal], n)
        keluar += bandpass(sumber, f, 110 + indeks * 60) * bobot
    if akhir_h > 0:
        h = bandpass(rng.standard_normal(n), 1800, 1600) * 0.25
        mulai = int(SR * (durasi - akhir_h))
        e = np.zeros(n)
        e[mulai:] = np.linspace(1, 0, n - mulai)
        keluar += h * e
    return keluar


def mesin():
    dasar = 55.0
    n = int(SR * 1.0)
    silang = int(SR * 0.08)
    total = n + silang
    tt = np.arange(total) / SR
    fase = (tt * dasar) % 1.0
    siklus = np.floor(tt * dasar).astype(int)
    acak = rng.uniform(0.86, 1.0, siklus.max() + 2)
    c = int(math.ceil(silang / SR * dasar)) + 1
    acak[int(dasar):int(dasar) + c] = acak[:c]
    letup = np.exp(-fase * 9.0) * acak[siklus]
    bising = lowpass(rng.standard_normal(total), 0.35)
    gemuruh = letup * (0.6 + 0.4 * bising)
    harmoni = sum(np.sin(2 * math.pi * k * dasar * tt) / k for k in range(1, 7))
    x = gemuruh * 1.0 + harmoni * 0.22
    x = lowpass(x, 0.32)
    x += highpass(lowpass(rng.standard_normal(total), 0.6), 0.25) * letup * 0.08
    return lingkar(x, n, silang)


def decit():
    n = int(SR * 1.2)
    silang = int(SR * 0.12)
    total = n + silang
    tt = np.arange(total) / SR
    vibrato = 1.0 + 0.03 * np.sin(2 * math.pi * 7.0 * tt) + 0.02 * np.sin(2 * math.pi * 11.3 * tt + 1)
    fase = np.cumsum(2 * math.pi * 1050 * vibrato / SR)
    nada = np.sin(fase) + 0.45 * np.sin(2 * fase + 0.3) + 0.2 * np.sin(3 * fase)
    am = 0.75 + 0.25 * np.sin(2 * math.pi * 3.3 * tt) * np.sin(2 * math.pi * 1.7 * tt)
    desis = bandpass(rng.standard_normal(total), 2600, 2400)
    x = nada * am * 0.6 + desis * 0.5
    return lingkar(x, n, silang)


def angin():
    n = int(SR * 2.0)
    silang = int(SR * 0.25)
    total = n + silang
    coklat = np.cumsum(rng.standard_normal(total))
    coklat = highpass(coklat, 0.002)
    gemuruh = lowpass(coklat, 0.05)
    desau = bandpass(rng.standard_normal(total), 900, 1400) * 0.06
    tt = np.arange(total) / SR
    x = gemuruh / np.max(np.abs(gemuruh)) + desau * (1.0 + 0.4 * np.sin(2 * math.pi * 0.5 * tt))
    return lingkar(x, n, silang)


def benturan_dinding():
    tt = t(0.5)
    n = len(tt)
    debum = np.sin(2 * math.pi * (75 * tt - 40 * tt ** 2)) * np.exp(-tt * 14)
    remuk = bandpass(rng.standard_normal(n), 1500, 2200) * np.exp(-tt * 26)
    getar = np.zeros(n)
    for mulai in (0.03, 0.07, 0.12, 0.19):
        i = int(SR * mulai)
        panjang = int(SR * 0.03)
        getar[i:i + panjang] += bandpass(rng.standard_normal(panjang), 2400, 900) * np.exp(-np.arange(panjang) / SR * 90) * (1.0 - mulai * 3)
    return (debum * 1.0 + remuk * 0.55 + getar * 0.3) * selimut(n, 0.001, 0.05)


def tabrak_kart():
    tt = t(0.65)
    n = len(tt)
    logam = np.zeros(n)
    for frek, luruh, amp in ((310, 9, 0.6), (787, 12, 0.5), (1243, 15, 0.4), (1990, 20, 0.3), (2870, 26, 0.2), (3610, 30, 0.12)):
        logam += np.sin(2 * math.pi * frek * tt + rng.uniform(0, 6)) * np.exp(-tt * luruh) * amp
    debum = np.sin(2 * math.pi * (95 * tt - 60 * tt ** 2)) * np.exp(-tt * 16)
    hantam = bandpass(rng.standard_normal(n), 1200, 2400) * np.exp(-tt * 35)
    return (logam * 0.7 + debum * 0.9 + hantam * 0.6) * selimut(n, 0.001, 0.08)


def gesek():
    tt = t(0.32)
    n = len(tt)
    kasar = np.repeat(rng.uniform(0.3, 1.0, n // 40 + 1), 40)[:n]
    x = bandpass(rng.standard_normal(n), 3200, 2600) * kasar
    x += np.sin(2 * math.pi * 2300 * tt + 3 * np.sin(2 * math.pi * 31 * tt)) * 0.15
    return x * selimut(n, 0.01, 0.14)


def boost():
    tt = t(1.0)
    n = len(tt)
    sapu = bandpass(rng.standard_normal(n), 400 + 2400 * (tt / tt[-1]) ** 0.7, 900)
    nyala = lowpass(rng.standard_normal(n), 0.08) * 3.0
    letup = np.zeros(n)
    k = int(SR * 0.06)
    letup[:k] = bandpass(rng.standard_normal(k), 300, 500) * np.exp(-np.arange(k) / SR * 50) * 3
    naik = np.sin(2 * math.pi * (180 * tt + 260 * tt ** 2)) * 0.25
    return (sapu * 1.0 + nyala * 0.6 + letup + naik) * selimut(n, 0.01, 0.55)


def lonceng(frek, dur, luruh=6.0):
    tt = t(dur)
    x = np.zeros(len(tt))
    for rasio, amp in ((1.0, 1.0), (2.0, 0.35), (2.76, 0.2), (5.4, 0.08)):
        x += np.sin(2 * math.pi * frek * rasio * tt) * amp * np.exp(-tt * luruh * rasio ** 0.5)
    return x * selimut(len(tt), 0.003, 0.02)


def gabung(*bagian):
    return np.concatenate(bagian)


def campur(panjang, *potongan):
    x = np.zeros(int(SR * panjang))
    for mulai, sinyal in potongan:
        i = int(SR * mulai)
        j = min(len(x), i + len(sinyal))
        x[i:j] += sinyal[: j - i]
    return x


def salah():
    keluar = []
    for frek in (220, 165):
        tt = t(0.22)
        kotak = np.sign(np.sin(2 * math.pi * frek * tt)) * 0.6 + np.sin(2 * math.pi * frek * tt)
        keluar.append(lowpass(kotak, 0.25) * selimut(len(tt), 0.005, 0.08))
    return gabung(*keluar)


def kotak_pecah():
    tt = t(0.9)
    n = len(tt)
    kaca = bandpass(rng.standard_normal(n), 5200, 4200) * np.exp(-tt * 18)
    denting = np.zeros(n)
    for mulai, frek in ((0.0, 2637), (0.03, 3520), (0.07, 4186), (0.12, 3136), (0.18, 4699), (0.25, 3951)):
        i = int(SR * mulai)
        sisa = n - i
        tl = np.arange(sisa) / SR
        denting[i:] += np.sin(2 * math.pi * frek * tl) * np.exp(-tl * 9) * 0.5
    debum = np.sin(2 * math.pi * (140 * tt - 90 * tt ** 2)) * np.exp(-tt * 22)
    return (kaca * 0.9 + denting * 0.8 + debum * 0.6) * selimut(n, 0.001, 0.2)


def lajur_turbo():
    tt = t(0.7)
    n = len(tt)
    frek = 300 + 2600 * (tt / tt[-1]) ** 1.6
    fase = 2 * math.pi * np.cumsum(frek) / SR
    zip_ = (np.sin(fase) + 0.4 * np.sin(fase * 2.01) + 0.2 * np.sign(np.sin(fase * 0.5))) * 0.5
    desir = bandpass(rng.standard_normal(n), frek * 1.4, 1200)
    getar = 0.6 + 0.4 * np.sin(2 * math.pi * 28 * tt)
    return (zip_ * getar * 0.8 + desir * 0.7) * selimut(n, 0.01, 0.25)


def api_turbo():
    tt = t(2.15)
    n = int(SR * 2.0)
    gemuruh = lowpass(rng.standard_normal(len(tt)), 0.05) * 4.0
    desis = bandpass(rng.standard_normal(len(tt)), 1800, 2600) * 0.35
    letik = np.zeros(len(tt))
    for _ in range(70):
        i = int(rng.uniform(0, len(tt) - 400))
        k = int(rng.uniform(80, 300))
        letik[i:i + k] += bandpass(rng.standard_normal(k), 2600, 1800) * np.exp(-np.arange(k) / SR * 120) * rng.uniform(0.3, 0.9)
    denyut = 0.8 + 0.2 * np.sin(2 * math.pi * 17 * tt)
    return lingkar((gemuruh * denyut + desis + letik * 0.8), n, int(SR * 0.15))


def lambat():
    tt = t(0.8)
    n = len(tt)
    frek = 520 * np.exp(-tt * 2.6) + 60
    fase = 2 * math.pi * np.cumsum(frek) / SR
    turun = (np.sin(fase) + 0.5 * np.sign(np.sin(fase))) * 0.5
    udara = bandpass(rng.standard_normal(n), 900 * np.exp(-tt * 2.0) + 150, 600) * 0.5
    return lowpass(turun * 0.9 + udara, 0.35) * selimut(n, 0.01, 0.3)


def langkah():
    tt = t(0.16)
    n = len(tt)
    gedebuk = np.sin(2 * math.pi * (95 * tt - 120 * tt ** 2)) * np.exp(-tt * 45)
    kerikil = bandpass(rng.standard_normal(n), 2300, 2600) * np.exp(-tt * 55) * 0.55
    gesek = lowpass(rng.standard_normal(n), 0.18) * np.exp(-tt * 30) * 0.5
    return (gedebuk + kerikil + gesek) * selimut(n, 0.002, 0.05)


def mendarat():
    tt = t(0.35)
    n = len(tt)
    debum = np.sin(2 * math.pi * (70 * tt - 60 * tt ** 2)) * np.exp(-tt * 16)
    debu = bandpass(rng.standard_normal(n), 1400, 2200) * np.exp(-tt * 18) * 0.6
    return (debum + debu) * selimut(n, 0.002, 0.12)


def lompat():
    tt = t(0.28)
    n = len(tt)
    frek = 260 + 520 * (tt / tt[-1]) ** 0.8
    fase = 2 * math.pi * np.cumsum(frek) / SR
    return (np.sin(fase) * 0.7 + np.sin(fase * 2) * 0.2) * np.exp(-tt * 7) * selimut(n, 0.004, 0.1)


simpan("mesin.wav", mesin(), 0.7)
simpan("drift.wav", decit(), 0.6)
simpan("angin.wav", angin(), 0.6)
simpan("benturan.wav", benturan_dinding())
simpan("tabrak_kart.wav", tabrak_kart())
simpan("gesek.wav", gesek(), 0.6)
simpan("boost.wav", boost(), 0.8)
simpan("hitung.wav", lonceng(880, 0.35, 9.0), 0.8)
simpan("mulai.wav", lonceng(1320, 0.9, 4.0) + lonceng(660, 0.9, 5.0) * 0.5, 0.85)
simpan("putaran.wav", gabung(lonceng(784, 0.14, 12), lonceng(1175, 0.5, 6)), 0.8)
simpan("selesai.wav", gabung(lonceng(523, 0.14, 10), lonceng(659, 0.14, 10), lonceng(784, 0.14, 10), lonceng(1047, 0.9, 4)), 0.8)
simpan("gerbang.wav", campur(0.8, (0.0, lonceng(1568, 0.6, 7)), (0.07, lonceng(2093, 0.6, 7)), (0.14, lonceng(2637, 0.6, 7))), 0.7)
simpan("benar.wav", campur(0.7, (0.0, lonceng(1047, 0.5, 6)), (0.12, lonceng(1568, 0.58, 5))), 0.8)
simpan("salah.wav", salah(), 0.7)

simpan("suara_kaget.wav", suara([(0.0, "u"), (0.09, "a"), (0.42, "a")], [(0.0, 330), (0.12, 440), (0.42, 300)], 0.42, akhir_h=0.12) * selimut(int(SR * 0.42), 0.02, 0.08))
simpan("suara_aduh.wav", gabung(
    suara([(0.0, "a"), (0.16, "a")], [(0.0, 400), (0.16, 340)], 0.16) * selimut(int(SR * 0.16), 0.015, 0.02),
    np.zeros(int(SR * 0.035)),
    suara([(0.0, "u"), (0.26, "u")], [(0.0, 330), (0.26, 240)], 0.26, akhir_h=0.1) * selimut(int(SR * 0.26), 0.004, 0.06),
))
simpan("suara_yey.wav", suara([(0.0, "i"), (0.08, "e"), (0.3, "e"), (0.42, "i")], [(0.0, 360), (0.3, 470), (0.42, 520)], 0.42) * selimut(int(SR * 0.42), 0.02, 0.07))
simpan("suara_yah.wav", suara([(0.0, "i"), (0.1, "a"), (0.6, "a")], [(0.0, 380), (0.2, 330), (0.6, 220)], 0.6, akhir_h=0.15) * selimut(int(SR * 0.6), 0.02, 0.12))
simpan("suara_ayo.wav", suara([(0.0, "a"), (0.12, "a"), (0.17, "i"), (0.22, "o"), (0.38, "o")], [(0.0, 340), (0.15, 420), (0.38, 380)], 0.38) * selimut(int(SR * 0.38), 0.01, 0.06))
simpan("suara_hehe.wav", gabung(
    suara([(0.0, "e"), (0.12, "e")], [(0.0, 420), (0.12, 400)], 0.12, napas=0.25) * selimut(int(SR * 0.12), 0.01, 0.04),
    np.zeros(int(SR * 0.05)),
    suara([(0.0, "e"), (0.14, "e")], [(0.0, 400), (0.14, 360)], 0.14, napas=0.25) * selimut(int(SR * 0.14), 0.01, 0.06),
))
simpan("kotak_pecah.wav", kotak_pecah(), 0.8)
simpan("lajur_turbo.wav", lajur_turbo(), 0.75)
simpan("api_turbo.wav", api_turbo(), 0.7)
simpan("lambat.wav", lambat(), 0.75)
simpan("langkah.wav", langkah(), 0.6)
simpan("mendarat.wav", mendarat(), 0.75)
simpan("lompat.wav", lompat(), 0.6)


def cipratan():
    tt = t(0.7)
    n = len(tt)
    gelembung = np.zeros(n)
    for k in range(9):
        mulai = rng.uniform(0.0, 0.35)
        frek = rng.uniform(500, 1300)
        tk = np.clip(tt - mulai, 0, None)
        aktif = (tt >= mulai).astype(float)
        gelembung += np.sin(2 * math.pi * frek * tk * (1 + tk * 6)) * np.exp(-tk * 28) * aktif * rng.uniform(0.3, 0.7)
    desis = bandpass(rng.standard_normal(n), 2600, 3400) * np.exp(-tt * 6) * 0.8
    tumbuk = lowpass(rng.standard_normal(n), 0.08) * np.exp(-tt * 14) * 1.4
    return (gelembung + desis + tumbuk) * selimut(n, 0.003, 0.2)


def desir():
    tt = t(0.4)
    n = len(tt)
    pusat = 500 + 1400 * np.sin(np.pi * tt / tt[-1])
    return bandpass(rng.standard_normal(n), pusat, 700) * np.sin(np.pi * tt / tt[-1]) ** 2


def riak():
    tt = t(3.0)
    n = len(tt)
    dasar = lowpass(rng.standard_normal(n), 0.05) * (0.6 + 0.4 * np.sin(2 * math.pi * tt / 1.5))
    kecipak = np.zeros(n)
    for k in range(14):
        mulai = rng.uniform(0.0, 2.9)
        tk = np.clip(tt - mulai, 0, None)
        kecipak += np.sin(2 * math.pi * rng.uniform(700, 1500) * tk * (1 + tk * 4)) * np.exp(-tk * 40) * (tt >= mulai) * 0.25
    x = dasar + kecipak
    pudar = int(SR * 0.25)
    x[:pudar] = x[:pudar] * np.linspace(0, 1, pudar) + x[-pudar:] * np.linspace(1, 0, pudar)
    return x[:-pudar]


simpan("cipratan.wav", cipratan(), 0.8)
simpan("desir.wav", desir(), 0.6)
simpan("riak.wav", riak(), 0.55)


def mesin_perahu():
    tt = t(1.0)
    n = len(tt)
    x = np.zeros(n)
    letup = 36
    for k in range(letup):
        i = int(n * k / letup)
        panjang = int(SR * 0.022)
        tk = np.arange(panjang) / SR
        kuat = 1.0 + 0.18 * math.sin(k * 1.7)
        denyut = (np.sin(2 * math.pi * 95 * tk) * 0.9 + np.sin(2 * math.pi * 190 * tk) * 0.35) * np.exp(-tk * 160) * kuat
        akhir = min(i + panjang, n)
        x[i:akhir] += denyut[:akhir - i]
    bising = bandpass(rng.standard_normal(n), 900, 700) * 0.12
    gemuruh = lowpass(rng.standard_normal(n), 0.02) * 0.5
    y = x + bising + gemuruh
    pudar = int(SR * 0.02)
    y[:pudar] = y[:pudar] * np.linspace(0, 1, pudar) + y[-pudar:] * np.linspace(1, 0, pudar)
    return y[:-pudar]


def gigit():
    tt = t(0.45)
    n = len(tt)
    x = np.zeros(n)
    for mulai, nada in [(0.0, 420), (0.07, 300)]:
        tk = np.clip(tt - mulai, 0, None)
        x += bandpass(rng.standard_normal(n), nada * 4, 1200) * np.exp(-tk * 70) * (tt >= mulai)
        x += np.sin(2 * math.pi * nada * tk) * np.exp(-tk * 45) * (tt >= mulai) * 0.8
    geram = gergaji(80 + 30 * np.sin(2 * math.pi * 9 * tt)) * np.exp(-tt * 7) * 0.35
    return lowpass(x + geram, 0.5) * selimut(n, 0.002, 0.15)


def tenggelam():
    tt = t(2.2)
    n = len(tt)
    x = lowpass(rng.standard_normal(n), 0.03) * np.exp(-tt * 1.2) * 1.2
    for k in range(26):
        mulai = rng.uniform(0.0, 2.0)
        tk = np.clip(tt - mulai, 0, None)
        frek = rng.uniform(250, 700) * (1 + tk * 6)
        x += np.sin(2 * math.pi * frek * tk) * np.exp(-tk * 30) * (tt >= mulai) * rng.uniform(0.2, 0.5)
    return x * selimut(n, 0.01, 0.5)


simpan("mesin_perahu.wav", mesin_perahu(), 0.7)
simpan("gigit.wav", gigit(), 0.85)
simpan("tenggelam.wav", tenggelam(), 0.75)


def tepuk():
    acak = np.random.default_rng(45)
    n = int(SR * 3.4)
    x = np.zeros(n)
    bising = bandpass(acak.standard_normal(SR), 1500, 1700)
    for orang in range(16):
        jeda = acak.uniform(0.17, 0.27)
        kuat = acak.uniform(0.35, 1.0)
        waktu = acak.uniform(0.0, 0.35)
        while waktu < 3.1:
            i = int(waktu * SR)
            panjang = min(int(SR * 0.05), n - i)
            asal = acak.integers(0, SR - panjang)
            x[i:i + panjang] += bising[asal:asal + panjang] * np.exp(-np.arange(panjang) / SR * 95) * kuat
            waktu += jeda * acak.uniform(0.88, 1.12)
    return x * selimut(n, 0.12, 1.2)


simpan("tepuk.wav", tepuk(), 0.8)

acak_kisah = np.random.default_rng(91)


def derau(n):
    return acak_kisah.standard_normal(n)


def lonceng_kapal():
    tt = t(1.9)
    x = np.zeros(len(tt))
    for mulai, kuat in ((0.0, 1.0), (0.28, 0.85)):
        k = np.clip(tt - mulai, 0, None)
        for f, a, luruh in ((740, 1.0, 2.6), (1482, 0.6, 3.6), (2190, 0.45, 5.0), (2980, 0.3, 7.5), (4020, 0.16, 11.0)):
            x += np.sin(2 * math.pi * f * k) * np.exp(-k * luruh) * a * kuat * (tt >= mulai)
    return x * selimut(len(tt), 0.001, 0.3)


def kepak_layar():
    tt = t(0.95)
    n = len(tt)
    x = np.zeros(n)
    for mulai, kuat in ((0.0, 1.0), (0.17, 0.6), (0.33, 0.42), (0.52, 0.25)):
        k = np.clip(tt - mulai, 0, None)
        aktif = tt >= mulai
        x += bandpass(derau(n), 420, 520) * np.exp(-k * 19) * aktif * kuat * 2.0
        x += np.sin(2 * math.pi * (88 * k - 60 * k ** 2)) * np.exp(-k * 24) * aktif * kuat * 0.8
    x += bandpass(derau(n), 1600, 1800) * np.exp(-tt * 5) * 0.12
    return x * selimut(n, 0.002, 0.2)


def ombak_hantam():
    tt = t(2.2)
    n = len(tt)
    debum = np.sin(2 * math.pi * (58 * tt - 9 * tt ** 2)) * np.exp(-tt * 4.2)
    pecah = bandpass(derau(n), np.interp(tt, [0, 0.25, 2.2], [500, 1700, 700]), 1900) * np.interp(tt, [0, 0.12, 0.5, 2.2], [0.1, 1.0, 0.5, 0.0])
    surut = lowpass(derau(n), 0.12) * np.interp(tt, [0, 0.5, 1.1, 2.2], [0, 0.4, 0.55, 0.0])
    return (debum * 1.1 + pecah * 0.75 + surut * 0.7) * selimut(n, 0.004, 0.4)


def guntur():
    tt = t(3.8)
    n = len(tt)
    retak = highpass(derau(n), 0.25) * np.exp(-tt * 16) * (0.5 + 0.5 * (derau(n) > 0.4))
    coklat = highpass(np.cumsum(derau(n)), 0.004)
    gulung = lowpass(coklat, 0.045)
    gulung /= np.max(np.abs(gulung))
    bentuk = np.zeros(n)
    for mulai, kuat, luruh in ((0.02, 1.0, 1.9), (0.5, 0.7, 2.2), (1.05, 0.85, 1.7), (1.8, 0.4, 1.5)):
        k = np.clip(tt - mulai, 0, None)
        bentuk += (1 - np.exp(-k * 30)) * np.exp(-k * luruh) * kuat
    sub = np.sin(2 * math.pi * (46 * tt - 3 * tt ** 2)) * np.exp(-tt * 1.8)
    tengah = bandpass(derau(n), np.interp(tt, [0, 0.6, 3.8], [520, 300, 210]), 260)
    tengah = tengah / np.max(np.abs(tengah)) * (0.65 + 0.35 * np.sin(2 * math.pi * 6.5 * tt + 2 * np.sin(tt * 5)))
    x = retak * 0.7 + gulung * bentuk * 0.75 + tengah * bentuk * 1.5 + sub * 0.35
    return np.tanh(x * 1.3) * selimut(n, 0.001, 1.0)


def laut_kapal():
    n = int(SR * 4.0)
    silang = int(SR * 0.6)
    total = n + silang
    tt = np.arange(total) / SR
    ayun = 0.55 + 0.45 * np.sin(2 * math.pi * tt / 2.0) ** 2
    dasar = bandpass(derau(total), 380, 520) * ayun * 1.5
    buih = bandpass(derau(total), 1500, 1700) * (0.35 + 0.65 * np.clip(np.sin(2 * math.pi * tt / 2.0 + 0.8), 0, 1)) * 0.3
    gemuruh = lowpass(lowpass(derau(total), 0.02), 0.02) * 2.5
    return lingkar(dasar + buih + gemuruh, n, silang)


def badai():
    n = int(SR * 5.0)
    silang = int(SR * 0.7)
    total = n + silang
    tt = np.arange(total) / SR
    naik = 620 + 260 * np.sin(2 * math.pi * tt / 5.0) + 110 * np.sin(2 * math.pi * tt / 1.7 + 1.0)
    lolong = bandpass(derau(total), naik, 70) * (0.6 + 0.4 * np.sin(2 * math.pi * tt / 2.5))
    lolong2 = bandpass(derau(total), naik * 1.52, 90) * (0.5 + 0.5 * np.sin(2 * math.pi * tt / 5.0 + 2.0)) * 0.5
    coklat = highpass(np.cumsum(derau(total)), 0.003)
    gemuruh = lowpass(coklat, 0.05)
    gemuruh /= np.max(np.abs(gemuruh))
    hujan = highpass(derau(total), 0.35) * 0.1
    lolong /= np.max(np.abs(lolong))
    lolong2 /= np.max(np.abs(lolong2))
    deru = bandpass(derau(total), 340, 380)
    deru /= np.max(np.abs(deru))
    return lingkar(gemuruh * 0.3 + deru * (0.7 + 0.3 * np.sin(2 * math.pi * tt / 2.5)) * 0.6 + lolong * 0.45 + lolong2 * 0.25 + hujan, n, silang)


def derit_kayu():
    tt = t(1.0)
    n = len(tt)
    laju = np.interp(tt, [0, 0.35, 0.7, 1.0], [26, 48, 38, 20])
    fase = np.cumsum(laju / SR)
    klik = (np.diff(np.floor(fase), prepend=0) > 0).astype(float) * (0.7 + 0.3 * derau(n))
    x = bandpass(klik, 460, 90) + bandpass(klik, 930, 130) * 0.7 + bandpass(klik, 1720, 220) * 0.35
    return x * np.sin(math.pi * np.clip(tt / 1.0, 0, 1)) ** 0.7


def camar():
    n = int(SR * 1.8)
    x = np.zeros(n)
    for mulai, lama, tinggi in ((0.0, 0.42, 1.0), (0.52, 0.3, 1.08), (0.9, 0.26, 1.05), (1.24, 0.24, 0.98)):
        m = int(SR * lama)
        s = np.linspace(0, 1, m)
        f = np.interp(s, [0, 0.18, 0.55, 1], [900, 1650, 1420, 950]) * tinggi
        fase = np.cumsum(2 * math.pi * f / SR)
        suara_c = np.sin(fase) + 0.55 * np.sin(2 * fase) + 0.4 * np.sin(3 * fase) + 0.12 * derau(m)
        i = int(SR * mulai)
        x[i:i + m] += suara_c * np.sin(math.pi * s) ** 0.6
    return x


def tiup(frek, dur, serang=0.05, terang=5):
    tt = t(dur)
    x = np.zeros(len(tt))
    getar = 1 + 0.004 * np.sin(2 * math.pi * 5.2 * tt) * np.clip(tt / 0.3, 0, 1)
    fase = np.cumsum(2 * math.pi * frek * getar / SR)
    for k in range(1, terang + 1):
        x += np.sin(k * fase) / k * (1 - np.exp(-tt * (22 / k)))
    return x * selimut(len(tt), serang, min(0.18, dur * 0.5))


def tabuh(f0=95, luruh=7.0, dur=0.7):
    tt = t(dur)
    kulit = lowpass(derau(len(tt)), 0.3) * np.exp(-tt * 38)
    badan = np.sin(2 * math.pi * (f0 * 2.3 * tt - f0 * 0.6 * tt ** 2)) * np.exp(-tt * luruh * 1.6)
    return np.sin(2 * math.pi * (f0 * tt - f0 * 0.25 * tt ** 2)) * np.exp(-tt * luruh) * 0.7 + badan * 0.6 + kulit * 0.9


def gong_besar(f=65, dur=3.0):
    tt = t(dur)
    x = np.zeros(len(tt))
    for r, a, l in ((1.0, 1.0, 1.1), (1.51, 0.5, 1.5), (2.02, 0.55, 1.7), (2.74, 0.32, 2.5), (3.4, 0.2, 3.4), (4.6, 0.12, 5.0)):
        x += np.sin(2 * math.pi * f * r * tt + 0.4 * np.sin(2 * math.pi * 2.1 * tt)) * a * np.exp(-tt * l)
    return x * selimut(len(tt), 0.004, 0.5)


def terompet_badai():
    return campur(3.2, (0.0, gong_besar(55, 3.1) * 0.9), (0.0, tabuh(70, 5.0) * 1.0), (0.25, tabuh(70, 5.0) * 0.6),
                  (0.0, tiup(146.8, 1.3, 0.12, 9) * 0.6), (0.0, tiup(220.0, 1.3, 0.12, 9) * 0.5),
                  (1.35, tiup(138.6, 1.7, 0.1, 9) * 0.65), (1.35, tiup(207.7, 1.7, 0.1, 9) * 0.55), (1.35, tabuh(62, 4.0) * 1.0))


def dramatis():
    return campur(2.4, (0.0, gong_besar(58, 2.4) * 1.0), (0.0, tabuh(80, 6.0) * 0.9), (0.18, tabuh(80, 6.0) * 0.5), (0.36, tabuh(74, 5.0) * 0.9),
                  (0.36, tiup(293.7, 1.6, 0.08, 7) * 0.5), (0.36, tiup(311.1, 1.6, 0.08, 7) * 0.45), (0.36, tiup(73.4, 1.8, 0.08, 8) * 0.4))


def karang():
    tt = t(1.3)
    n = len(tt)
    debum = np.sin(2 * math.pi * (64 * tt - 14 * tt ** 2)) * np.exp(-tt * 7)
    x = debum * 1.1
    for _ in range(16):
        i = int(acak_kisah.uniform(0.0, 0.6) * SR)
        m = int(SR * 0.09)
        s = np.arange(m) / SR
        x[i:i + m] += bandpass(derau(m), acak_kisah.uniform(500, 1800), 500) * np.exp(-s * 45) * acak_kisah.uniform(0.4, 1.0) * 1.6
    return x * selimut(n, 0.002, 0.4)


def fanfare():
    nada = {"d": 293.7, "fis": 370.0, "a": 440.0, "d2": 587.3, "g": 392.0, "b": 493.9}
    p = []
    for w, daftar, lama in ((0.0, ("d", "a"), 0.16), (0.17, ("d", "a"), 0.16), (0.34, ("fis", "a"), 0.3), (0.67, ("g", "b"), 0.3), (1.0, ("fis", "a", "d2"), 1.3)):
        for nn in daftar:
            p.append((w, tiup(nada[nn], lama, 0.015, 6) * 0.42))
        p.append((w, tabuh(98, 9.0) * 0.6))
    for k, f in enumerate((1174.7, 1480.0, 1760.0, 2349.3)):
        p.append((1.0 + k * 0.09, lonceng(f, 1.0, 4.0) * 0.28))
    p.append((1.0, gong_besar(73.4, 1.6) * 0.45))
    return campur(2.6, *p)


def bahagia():
    p = [(k * 0.085, lonceng(f, 0.9, 5.0) * a) for k, (f, a) in enumerate(((587.3, 0.7), (740.0, 0.7), (880.0, 0.75), (1174.7, 0.9), (1480.0, 0.55)))]
    return campur(1.4, *p, (0.0, tabuh(140, 14.0, 0.4) * 0.35), (0.17, tabuh(180, 18.0, 0.3) * 0.3), (0.34, tabuh(140, 14.0, 0.4) * 0.4))


def misteri():
    p = [(w, lonceng(f, 1.6, 2.4) * 0.5) for w, f in ((0.0, 659.3), (0.22, 698.5), (0.44, 987.8), (0.74, 932.3))]
    return campur(2.6, *p, (0.0, tiup(82.4, 2.2, 0.5, 4) * 0.35), (0.0, tiup(123.5, 2.2, 0.6, 4) * 0.2))


def hutan():
    n = int(SR * 6.0)
    silang = int(SR * 0.5)
    total = n + silang
    tt = np.arange(total) / SR
    daun = bandpass(derau(total), 900, 1300) * (0.6 + 0.4 * np.sin(2 * math.pi * tt / 3.0)) * 0.22
    serangga = np.sin(2 * math.pi * 4300 * tt) * np.clip(np.sin(2 * math.pi * 17 * tt), 0, 1) * (0.5 + 0.5 * np.sin(2 * math.pi * tt / 2.0)) * 0.05
    x = daun + serangga
    for mulai, f, ulang in ((0.5, 2500, 3), (2.2, 3100, 4), (3.7, 2100, 2), (4.7, 2800, 3)):
        for k in range(ulang):
            i = int(SR * (mulai + k * 0.17))
            m = int(SR * 0.11)
            s = np.linspace(0, 1, m)
            ff = f * (1 + 0.22 * np.sin(math.pi * s * 1.4))
            x[i:i + m] += np.sin(np.cumsum(2 * math.pi * ff / SR)) * np.sin(math.pi * s) * 0.16
    return lingkar(x, n, silang)


def gua():
    n = int(SR * 6.0)
    silang = int(SR * 0.8)
    total = n + silang
    tt = np.arange(total) / SR
    dengung = lowpass(lowpass(derau(total), 0.02), 0.02) * 1.6 + bandpass(derau(total), 300, 160) * 0.8 + np.sin(2 * math.pi * 61 * tt) * 0.05 * (0.6 + 0.4 * np.sin(2 * math.pi * tt / 3.0))
    x = dengung
    for mulai, f in ((0.6, 1300), (1.9, 1750), (3.1, 1100), (4.4, 1500)):
        for gema in range(5):
            i = int(SR * (mulai + gema * 0.16))
            m = int(SR * 0.14)
            s = np.arange(m) / SR
            x[i:i + m] += np.sin(2 * math.pi * (f * s + f * 1.6 * s ** 2)) * np.exp(-s * 38) * 0.3 * 0.55 ** gema
    return lingkar(x, n, silang)


for nama, buat, puncak in (("lonceng_kapal", lonceng_kapal, 0.7), ("kepak_layar", kepak_layar, 0.8), ("ombak_hantam", ombak_hantam, 0.9), ("guntur", guntur, 0.95),
                           ("laut_kapal", laut_kapal, 0.7), ("badai", badai, 0.85), ("derit_kayu", derit_kayu, 0.7), ("camar", camar, 0.6),
                           ("terompet_badai", terompet_badai, 0.92), ("dramatis", dramatis, 0.92), ("karang", karang, 0.92), ("fanfare", fanfare, 0.88),
                           ("bahagia", bahagia, 0.8), ("misteri", misteri, 0.75), ("hutan", hutan, 0.5), ("gua", gua, 0.6)):
    simpan(nama + ".wav", buat(), puncak)
