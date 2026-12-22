import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rlib import *
import bentuk
reset()
bentuk.semua()
b = bahan_batu()
KASAR = {'dinding': 0.026, 'relung': 0.02, 'atap': 0.02, 'kendi': 0.02}
for k in list(KEL):
    o = wujudkan(k, KASAR.get(k, 0.016), 1 if k in KASAR else 2, b)
    kikis(o)
    print(k, len(o.data.vertices), flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'r4.blend'))
panggung('r4')
