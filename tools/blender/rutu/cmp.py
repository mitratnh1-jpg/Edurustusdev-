import sys
from PIL import Image, ImageDraw
p, pairs = sys.argv[1], sys.argv[2:]
rows = []
for pr in pairs:
    ref, mine = pr.split(':')
    a = Image.open(f'ref/{ref}.png').convert('RGB'); b = Image.open(f'out/{p}_{mine}.png').convert('RGB')
    h = 420; a = a.resize((int(a.width * h / a.height), h)); b = b.resize((int(b.width * h / b.height), h))
    r = Image.new('RGB', (a.width + b.width + 10, h), 'white'); r.paste(a, (0, 0)); r.paste(b, (a.width + 10, 0))
    ImageDraw.Draw(r).text((6, 4), 'REFERENSI', fill='black'); ImageDraw.Draw(r).text((a.width + 16, 4), 'MODEL', fill='black')
    rows.append(r)
W = max(r.width for r in rows); H = sum(r.height for r in rows) + 8 * len(rows)
s = Image.new('RGB', (W, H), 'white'); y = 0
for r in rows: s.paste(r, (0, y)); y += r.height + 8
s.save(f'out/{p}_cmp.png'); print(s.size)
