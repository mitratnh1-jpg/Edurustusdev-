import sys
from PIL import Image, ImageFilter, ImageDraw
for p in sys.argv[1:]:
    im = Image.open(p).convert('RGBA'); w, h = im.size
    g = Image.new('RGB', (w, h))
    px = g.load()
    for y in range(h):
        for x in range(w):
            dx = (x / w - 0.5) * 2; v = 0.86 - 0.1 * (y / h) - 0.06 * dx * dx
            px[x, y] = (int(255 * v * 0.99), int(255 * v * 0.95), int(255 * v * 0.95))
    a = im.split()[3]
    bb = a.getbbox()
    if bb:
        sh = Image.new('L', (w, h), 0); d = ImageDraw.Draw(sh)
        cx = (bb[0] + bb[2]) / 2; bw = (bb[2] - bb[0]) * 0.55
        d.ellipse((cx - bw, bb[3] - h * 0.035, cx + bw, bb[3] + h * 0.02), fill=120)
        sh = sh.filter(ImageFilter.GaussianBlur(h * 0.02))
        g = Image.composite(Image.new('RGB', (w, h), (60, 55, 55)), g, sh)
    g.paste(im, (0, 0), im)
    g.save(p)
