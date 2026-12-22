import numpy as np, os
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
TUJUAN = os.path.join(D, '..', '..', '..', '..', 'nusantara-greenway-3d', 'assets', 'candi')
os.makedirs(TUJUAN, exist_ok=True)
d = np.load(os.path.join(D, 'panggang.npz'))
n, z, ao = d['Normal'].astype(np.float32), d['Depth'][..., 0].copy(), d['AO'][..., 0]
h, w = z.shape
kosong = z > 50
z[kosong] = 10.1
timbul = 10.0 - z

def kabur(a, r):
    a = a.astype(np.float32)
    for _ in range(3):
        for s in (0, 1):
            p = np.pad(a, [(r + 1, r) if k == s else (0, 0) for k in range(2)], 'edge')
            c = np.cumsum(p, axis=s, dtype=np.float64)
            a = ((np.take(c, range(2 * r + 1, c.shape[s]), axis=s) - np.take(c, range(0, c.shape[s] - 2 * r - 1), axis=s)) / (2 * r + 1)).astype(np.float32)
    return a

def derau(sel, benih):
    g = np.random.default_rng(benih).random((h // sel + 3, w // sel + 3)).astype(np.float32)
    b = Image.fromarray(g).resize(((w // sel + 3) * sel, (h // sel + 3) * sel), Image.BICUBIC)
    return np.asarray(b)[:h, :w]

def fbm(sel, benih):
    return (derau(sel, benih) * 0.5 + derau(max(sel // 2, 1), benih + 1) * 0.3 + derau(max(sel // 5, 1), benih + 2) * 0.2 - 0.5) * 2.0

def halus(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def rgb(k):
    return np.array([int(k[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)

aoh = np.clip(kabur(ao, 2), 0, 1)
cembung = timbul - kabur(timbul, 14)
warna = np.ones((h, w, 3), np.float32) * rgb('86807a')
def campur(k, m):
    global warna
    m = np.clip(m, 0, 1)[..., None]
    warna = warna * (1 - m) + rgb(k) * m
campur('5e5b57', halus(0.0, 0.5, fbm(300, 3)) * 0.75)
campur('9c8566', halus(-0.05, 0.65, fbm(240, 21)) * 0.7)
campur('c0bcb2', halus(0.1, 0.55, fbm(170, 40)) * halus(-0.02, 0.05, cembung) * 0.75)
campur('d2cec4', halus(0.03, 0.12, cembung) * halus(-0.3, 0.4, fbm(60, 55)) * 0.45)
campur('6f7350', halus(0.2, 0.55, fbm(130, 70)) * halus(0.75, 0.35, aoh) * 0.5)
warna *= (1 + fbm(6, 90) * 0.07)[..., None]
warna *= (0.34 + 0.66 * aoh ** 1.1)[..., None]
nx, ny, nz = n[..., 0], n[..., 2], -n[..., 1]
nz = np.maximum(nz, 0.25)
p = np.sqrt(nx * nx + ny * ny + nz * nz)
nm = np.stack([nx / p, ny / p, nz / p], -1)
nm[kosong] = (0, 0, 1)
UK = (1024, 680)
def simpan(a, nama):
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).resize(UK, Image.LANCZOS).save(os.path.join(TUJUAN, nama), optimize=True)
simpan(warna, 'relief_warna.png')
simpan(nm * 0.5 + 0.5, 'relief_normal.png')
np.save(os.path.join(D, 'timbul.npy'), timbul)
L = np.array([-0.5, 0.62, 0.6]); L /= np.linalg.norm(L)
sinar = np.clip((nm * L).sum(-1), 0, 1)
Image.fromarray((np.clip(warna * (0.35 + 1.1 * sinar[..., None]), 0, 1) ** 0.9 * 255).astype(np.uint8)).resize((1568, 1040)).save(os.path.join(D, 'r6.png'))
print(timbul.min(), timbul.max(), {f: os.path.getsize(os.path.join(TUJUAN, f)) for f in os.listdir(TUJUAN)})
