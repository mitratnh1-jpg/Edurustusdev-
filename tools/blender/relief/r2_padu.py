import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rlib import *
import bentuk
reset()
bentuk.semua()
b = bahan_batu()
HALUS = {'dinding': 1, 'relung': 1, 'atap': 1, 'kendi': 1}
for k in list(KEL):
    o = wujudkan(k, 0.034, HALUS.get(k, 3), b)
    print(k, len(o.data.vertices))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'r2.blend'))
panggung('r2')
