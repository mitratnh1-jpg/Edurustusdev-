import sys
from PIL import Image
f = Image.open(sys.argv[1]).convert('RGB')
rows = []
for n, (a, b, c, d) in {'d_buddha': (560, 230, 990, 1000), 'd_tokoh': (1100, 600, 1568, 1000), 'd_tanam': (0, 300, 480, 700)}.items():
    g = f.crop((a, 654 + b, c, 654 + d)); m = Image.open(f'out/{n}.png').convert('RGB').point(lambda v: min(255, int(v * 1.5)))
    h = 700 if n == 'd_buddha' else 450
    g = g.resize((int(g.width * h / g.height), h)); m = m.resize((int(m.width * h / m.height), h))
    r = Image.new('RGB', (1120, h), 'white'); r.paste(g, (0, 0)); r.paste(m, (g.width + 10, 0)); rows.append(r)
s = Image.new('RGB', (1120, sum(r.height for r in rows) + 20), 'white'); y = 0
for r in rows: s.paste(r, (0, y)); y += r.height + 10
s.save(sys.argv[2])
