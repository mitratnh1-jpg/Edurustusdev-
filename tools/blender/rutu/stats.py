import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
bpy.ops.wm.open_mainfile(filepath=OUT + 'pass5.blend')
dg = bpy.context.evaluated_depsgraph_get(); tot = 0; rows = []
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    m = o.evaluated_get(dg).to_mesh(); t = sum(len(p.vertices) - 2 for p in m.polygons); tot += t; rows.append((t, o.name))
for t, n in sorted(rows, reverse=True)[:12]: print('TRI', t, n)
print('TOTAL', tot, 'objects', len(rows))
