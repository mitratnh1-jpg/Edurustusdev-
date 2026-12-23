import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bentuk import *
import murid, panggung, buat
for n in os.environ.get('MURID', ','.join(murid.URUT)).split(','):
    panggung.bersih()
    d, k = buat.bangun(n, 3)
    panggung.studio(False, 16)
    z = (d['j']['bahu'] + d['j']['pinggul']) / 2
    for s, (az, el) in {'a': (0, 5), 'b': (50, 10), 'c': (150, 15)}.items():
        panggung.potret(OUT + f'd_{n}_{s}.png', az, el, (0, 0, z + 0.03), 0.95, (420, 420))
    panggung.potret(OUT + f'd_{n}_d.png', 35, 18, (0, 0, 0.15), 0.6, (420, 420))
    panggung.potret(OUT + f'd_{n}_e.png', 12, 4, k.c, 1.3, (420, 420))
