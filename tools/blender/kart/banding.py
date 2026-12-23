import sys
from PIL import Image
o = Image.new('RGB', (1440, 1040))
for i, v in enumerate((sys.argv[2:] or ['d34', 'depan', 'samping', 'b34'])):
    o.paste(Image.open(f'out/{sys.argv[1]}_{v}.png').convert('RGB'), (i % 2 * 720, i // 2 * 520))
o.save(f'out/{sys.argv[1]}.png')
