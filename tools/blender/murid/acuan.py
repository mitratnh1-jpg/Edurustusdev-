import sys
from PIL import Image
t,U,o=sys.argv[1:4]
S=sys.argv[4].split(',');N=sys.argv[5].split(',')
w=int(sys.argv[6]) if len(sys.argv)>6 else 400
c=Image.new('RGB',(w*(len(N)+1),w*len(S)),(158,184,194))
for y,s in enumerate(S):
    for x,n in enumerate(N):
        i=Image.open(f'out/{t}_{n}_{s}_w.png').convert('RGBA').resize((w,w)); c.paste(i,(x*w,y*w),i)
for y,(f,b) in enumerate((('5ac6f00c-image.jpg',(.3,.17,.75,.45)),('384c93e9-image.jpg',(0,.1,1,.55)))):
    i=Image.open(U+f).convert('RGB'); W,H=i.size
    i=i.crop((int(b[0]*W),int(b[1]*H),int(b[2]*W),int(b[3]*H))); i.thumbnail((w,w)); c.paste(i,(len(N)*w,y*w))
c.save(o)
