import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bentuk import *
import panggung, buat, wajah

L = OUT + 'potret/'
os.makedirs(L, exist_ok=True)
SEMUA = 'rutu,tari,tari_k,bayu,kira,kira_k,arka,laras,laras_k,dina'
for n in os.environ.get('MURID', SEMUA).split(','):
    panggung.bersih()
    d, k = buat.bangun(n, 3)
    kep = bpy.data.objects['Kepala']
    for q in ('Mata_L', 'Mata_R', 'Alis_L', 'Alis_R', 'Mulut'):
        bpy.data.objects.remove(bpy.data.objects[q], do_unlink=True)
    wajah.bangun(k, kep, 'senang')
    panggung.studio(False, 48)
    panggung.potret(L + n + '-potret.png', 18, 5, k.c + V((0, 0, -0.07)), 1.62, (512, 512))
    print('SELESAI', n)
