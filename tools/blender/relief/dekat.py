import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rlib import *
import bentuk
a = sys.argv[sys.argv.index('--') + 1:]
nama, kotakan, pakai = a[0], [int(v) for v in a[1].split(',')], a[2].split(',')
reset()
bentuk.semua()
b = bahan_batu()
for k in list(KEL):
    if k in pakai:
        wujudkan(k, 0.017, 2, b)
    elif k == 'dinding':
        wujudkan(k, 0, 0, b)
    else:
        KEL.pop(k)
panggung(nama, 1000, dekat=kotakan)
