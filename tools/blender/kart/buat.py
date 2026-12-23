import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from alat import *
import bodi, roda, rinci

label = os.environ.get('LABEL', 't1')


def rakit(kart):
    mulai(kart)
    b, p = bodi.bangun()
    d = roda.poros() + rinci.sayap() + rinci.jok() + rinci.dasbor() + rinci.knalpot()
    st = rinci.setir()
    lingkar = {o.name for o in st}
    badan = [o for o in bpy.data.objects if o.type == 'MESH' and o.name not in lingkar]
    for o in badan + st:
        o.data.use_auto_smooth = True
        o.data.auto_smooth_angle = math.radians(50)
    rd = roda.bangun()
    for o in rd:
        o.data.use_auto_smooth = True
        o.data.auto_smooth_angle = math.radians(42)
    roda.satukan(badan, 'SM_Kart_Body')
    roda.satukan(st, 'SM_Steering', rinci.SETIR)


def siluet():
    d = []
    for pos, uk in (((0, 0.15, 1.34), (0.30, 0.29, 0.29)), ((0, 0.27, 0.80), (0.17, 0.11, 0.27))):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=(0, 0, 0))
        o = bpy.context.object
        for v in o.data.vertices:
            v.co = V((v.co.x * uk[0], v.co.y * uk[1], v.co.z * uk[2])) + V(pos)
        d.append(o)
    roda.satukan(d, 'DR_Siluet')


if __name__ == '__main__':
    rakit(os.environ.get('KART', 'biru'))
    print('SEGITIGA', segitiga())
    studio()
    for v in os.environ.get('SUDUT', 'd34,depan,samping,b34').split(','):
        foto(OUT + f'{label}_{v}.png', v)
