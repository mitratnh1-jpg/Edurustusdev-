import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bentuk import *
import murid, panggung, buat, wajah, rangka

os.makedirs(OUT + 'lembar', exist_ok=True)
L = OUT + 'lembar/'
MUKA = ('rutu', 'kira', 'laras_k')
BAGIAN = ('Mata_L', 'Mata_R', 'Alis_L', 'Alis_R', 'Mulut')
for n in os.environ['MURID'].split(','):
    panggung.bersih()
    d, k = buat.bangun(n, 3)
    panggung.studio(False, 48)
    panggung.potret(L + f'kepala_{n}.png', 32, 6, k.c + V((0, 0.05, 0.03)), 1.66, (420, 420))
    if n.endswith('_b'):
        panggung.potret(L + f'kepala_{n}_blk.png', 145, 8, k.c + V((0, 0.05, 0.03)), 1.66, (420, 420))
        continue
    panggung.potret(L + f'kepala_{n}_blk.png', 145, 8, k.c + V((0, 0.05, 0.03)), 1.66, (420, 420))
    for s in ('depan', 'tigaper4', 'samping', 'belakang'):
        az, el = panggung.SUDUT[s]
        panggung.potret(L + f'{n}_{s}.png', az, el, (0, 0.03 if s != 'depan' else 0, 1.24), 2.86, (560, 860))
    if n not in MUKA:
        print('SELESAI', n)
        continue
    kep = bpy.data.objects['Kepala']
    for e in wajah.EKSPRESI:
        if e == 'kedip':
            continue
        for q in BAGIAN:
            bpy.data.objects.remove(bpy.data.objects[q], do_unlink=True)
        wajah.bangun(k, kep, e)
        panggung.potret(L + f'{n}_{e}.png', 14, 4, k.c + V((0, 0, 0.09)), 1.42, (320, 320))
    print('SELESAI', n)
