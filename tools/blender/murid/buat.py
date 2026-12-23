import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bentuk import *
import murid, badan, panggung
from kepala import Kepala

TAHAP = int(os.environ.get('TAHAP', '9'))


def bangun(nama, tahap=TAHAP, ekspresi='santai'):
    d = murid.data(nama)
    k = Kepala(d)
    kep = k.bangun()
    if not d['kerudung']:
        k.telinga()
    badan.leher(d)
    kem = badan.kemeja(d)
    badan.lengan(d)
    ker = None
    badan.bawahan(d)
    badan.kaki(d)
    if tahap >= 2:
        import wajah, rambut
        wajah.bangun(k, kep, ekspresi)
        if d['kerudung']:
            import kerudung
            ker = kerudung.bangun(k, kem)
        else:
            rambut.bangun(k)
    if tahap >= 3:
        import perlengkapan
        perlengkapan.bangun(d, kem, ker)
    return d, k


if __name__ == '__main__':
    siapa = os.environ.get('MURID', ','.join(murid.URUT)).split(',')
    sudut = os.environ.get('SUDUT', 'depan,samping').split(',')
    for n in siapa:
        t = time.time()
        panggung.bersih()
        d, k = bangun(n, TAHAP, os.environ.get('EKSPRESI', 'santai'))
        panggung.studio(bool(os.environ.get('CYCLES')), int(os.environ.get('SAMPEL', '16')))
        for s in sudut:
            az, el = panggung.SUDUT[s]
            if os.environ.get('WAJAH'):
                panggung.potret(OUT + f't{TAHAP}_{n}_{s}_w.png', az, el, k.c, 1.35, (520, 520))
            else:
                panggung.potret(OUT + f't{TAHAP}_{n}_{s}.png', az, el, (0, 0, 1.2), 2.75, (420, 620))
        print('SELESAI', n, round(time.time() - t, 1), sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons))
