import wave
import numpy as np

SR = 22050
rng = np.random.default_rng(7)
KELUAR = "assets/audio/"


def simpan(nama, x):
    x = np.clip(x, -1.0, 1.0)
    data = (x * 32767 * 0.9).astype("<i2")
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
    a = k
    s = 0.0
    for i, v in enumerate(x):
        s += a * (v - s)
        y[i] = s
    return y


periode = 441
n = periode * 6
x = np.arange(n)
mesin = np.zeros(n)
for h in range(1, 9):
    mesin += np.sin(2 * np.pi * h * x / periode + h) / (h ** 1.3)
mesin += 0.35 * np.sin(2 * np.pi * 0.5 * x / periode * 2)
mesin *= 1.0 + 0.18 * np.sin(2 * np.pi * x / (periode * 3))
mesin /= np.max(np.abs(mesin))
simpan("mesin.wav", mesin * 0.55)

n = int(SR * 0.6)
desis = rng.standard_normal(n)
desis = lowpass(desis, 0.5) - lowpass(desis, 0.06)
desis /= np.max(np.abs(desis))
f = int(SR * 0.05)
desis[:f] = desis[:f] * np.linspace(0, 1, f) + desis[-f:] * np.linspace(1, 0, f) * 0
desis[-f:] *= np.linspace(1, 0, f)
desis[-f:] += desis[:f] * 0
simpan("drift.wav", desis * 0.5)

tt = t(0.18)
simpan("hitung.wav", np.sin(2 * np.pi * 880 * tt) * selimut(len(tt), 0.005, 0.08) * 0.8)
tt = t(0.55)
simpan("mulai.wav", (np.sin(2 * np.pi * 1320 * tt) + 0.3 * np.sin(2 * np.pi * 2640 * tt)) * selimut(len(tt), 0.005, 0.3) * 0.7)

tt = t(0.9)
sapuan = rng.standard_normal(len(tt))
sapuan = lowpass(sapuan, 0.35)
naik = np.sin(2 * np.pi * (200 * tt + 500 * tt ** 2))
simpan("boost.wav", (sapuan * 0.8 + naik * 0.5) * selimut(len(tt), 0.05, 0.5) * 0.7)

tt = t(0.3)
jatuh = np.sin(2 * np.pi * (140 * tt - 200 * tt ** 2))
ledak = lowpass(rng.standard_normal(len(tt)), 0.25) * np.exp(-tt * 22)
simpan("benturan.wav", (jatuh * np.exp(-tt * 12) + ledak * 0.8) * selimut(len(tt), 0.002, 0.05))


def nada(freq, dur):
    tt = t(dur)
    return (np.sin(2 * np.pi * freq * tt) + 0.25 * np.sin(2 * np.pi * freq * 2 * tt)) * selimut(len(tt), 0.004, dur * 0.7)


simpan("putaran.wav", np.concatenate([nada(784, 0.14), nada(1175, 0.34)]) * 0.7)
simpan("selesai.wav", np.concatenate([nada(523, 0.14), nada(659, 0.14), nada(784, 0.14), nada(1047, 0.6)]) * 0.7)
