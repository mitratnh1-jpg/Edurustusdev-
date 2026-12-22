import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rlib import *
import bentuk
reset()
bentuk.semua()
b = bahan_batu()
for k in list(KEL):
    wujudkan(k, 0.0, 0, b)
panggung('r1')
