import sys
from PIL import Image
o, _, sudut, siapa = sys.argv[1], sys.argv[2], sys.argv[3].split(','), sys.argv[4].split(',')
im = [[Image.open(f'out/{sys.argv[2]}_{n}_{s}.png').convert('RGBA') for n in siapa] for s in sudut]
w, h = im[0][0].size
c = Image.new('RGB', (w * len(siapa), h * len(sudut)), (158, 184, 194))
for y, b in enumerate(im):
    for x, i in enumerate(b):
        c.paste(i, (x * w, y * h), i)
c.save(o)
