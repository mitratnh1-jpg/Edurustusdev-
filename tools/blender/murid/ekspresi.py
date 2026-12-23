import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bentuk import *
import murid, panggung, buat, wajah

siapa = os.environ.get('MURID', ','.join(murid.URUT)).split(',')
res = int(os.environ.get('RES', '360'))
for n in siapa:
    panggung.bersih()
    d, k = buat.bangun(n, 3)
    panggung.studio(bool(os.environ.get('CYCLES')), int(os.environ.get('SAMPEL', '16')))
    kep = bpy.data.objects['Kepala']
    for e in wajah.EKSPRESI:
        for nama in ('Mata_L', 'Mata_R', 'Alis_L', 'Alis_R', 'Mulut'):
            bpy.data.objects.remove(bpy.data.objects[nama], do_unlink=True)
        wajah.bangun(k, kep, e)
        panggung.potret(OUT + f'e_{n}_{e}.png', 14, 4, k.c + V((0, 0, 0.02)), 1.22, (res, res))
    print('SELESAI', n)
