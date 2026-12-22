import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rlib import *
reset()
t = np.load(os.path.join(OUT, 'timbul.npy')).astype(float)
t = np.clip(t, -0.15, 1.45)
h, w = t.shape
hasil = {}
for nama, nx, ny, target in (('dekat', 150, 100, 2600), ('jauh', 60, 40, 360)):
    b = np.array([[t[max(0, int(j * h / ny) - 6):int(j * h / ny) + 7, max(0, int(i * w / nx) - 6):int(i * w / nx) + 7].mean() for i in range(nx + 1)] for j in range(ny + 1)])
    b[0], b[-1], b[:, 0], b[:, -1] = 0, 0, 0, 0
    v = [(i / nx - 0.5, 0.5 - j / ny, b[j, i] * 0.11) for j in range(ny + 1) for i in range(nx + 1)]
    f = [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(ny) for i in range(nx)]
    v = [(x * 1.508, y, z) for x, y, z in v]
    me = bpy.data.meshes.new(nama)
    me.from_pydata(v, [], f)
    o = bpy.data.objects.new(nama, me)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('T', 'TRIANGULATE')
    m = o.modifiers.new('D', 'DECIMATE')
    m.ratio = target / (nx * ny * 2)
    d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    d.calc_loop_triangles()
    hasil[nama] = {'v': [[round(c, 4) for c in p.co] for p in d.vertices], 'f': [list(k.vertices) for k in d.loop_triangles]}
    print(nama, len(hasil[nama]['v']), len(hasil[nama]['f']))
json.dump(hasil, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'relief.json'), 'w'))
