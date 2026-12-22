import sys
from PIL import Image
a = Image.open(sys.argv[1]).convert('RGB').crop((0, 654, 1568, 1694)); b = Image.open(sys.argv[2]).convert('RGB').resize(a.size)
s = Image.new('RGB', (1568, 2090), 'white'); s.paste(a, (0, 0)); s.paste(b, (0, 1050)); s.resize((1176, 1567)).save(sys.argv[3])
