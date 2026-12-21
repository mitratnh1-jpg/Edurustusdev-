import sys
from PIL import Image, ImageDraw
tag, chars = sys.argv[1], sys.argv[2:]
for c in chars:
    S = 420
    g = Image.new('RGB', (S * 4 + 24, S * 2 + 8), 'white')
    for i, v in enumerate(('front', 'rear', 'f34', 'side')):
        a = Image.open(f'ref/{c}_{v}.png').convert('RGB').resize((S, S))
        b = Image.open(f'out/{tag}_{c}_{v}.png').convert('RGB'); b = b.resize((S, int(b.height * S / b.width)))
        x = (i % 2) * (2 * S + 24); y = (i // 2) * (S + 8)
        g.paste(a, (x, y)); g.paste(b, (x + S, y + (S - b.height) // 2))
        ImageDraw.Draw(g).text((x + 4, y + 4), f'{c} {v}: ref | model', fill='black')
    g.save(f'out/{tag}_{c}_cmp.png')
print('ok')
