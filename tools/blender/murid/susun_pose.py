import sys
from PIL import Image
N=sys.argv[2].split(',');P='berdiri,menoleh,membungkuk,melompat,berlari,duduk,benturan'.split(',')
im=[[Image.open(f'out/p_{n}_{p}.png').convert('RGBA') for p in P] for n in N]
w,h=im[0][0].size
c=Image.new('RGB',(w*len(P),h*len(N)),(158,184,194))
for y,b in enumerate(im):
    for x,i in enumerate(b): c.paste(i,(x*w,y*h),i)
c.save(sys.argv[1])
