import sys
from PIL import Image
keluar, awal, lihat = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
nama = sys.argv[4:]
L = 520
o = Image.new('RGB', (L * len(lihat), L * len(nama)), (120, 150, 190))
for j, n in enumerate(nama):
    for i, v in enumerate(lihat):
        a = Image.open(f'out/{awal}_{n}_{v}.png').convert('RGBA'); f = min(L / a.width, L / a.height)
        a = a.resize((int(a.width * f), int(a.height * f))); o.paste(a, (i * L + (L - a.width) // 2, j * L), a)
o.save(keluar)
