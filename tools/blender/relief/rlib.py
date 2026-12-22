import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector, Matrix, noise

U = 104.0
W, H = 1568, 1040
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
os.makedirs(OUT, exist_ok=True)
KEL = {}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    KEL.clear()
    random.seed(11)

def P(x, y, d=0.0):
    return Vector(((x - W / 2) / U, -d, (H - y) / U))

def wadah(kel):
    if kel not in KEL:
        KEL[kel] = [[], [], 0]
    return KEL[kel]

def tambah(kel, v, f):
    w = wadah(kel)
    v = np.asarray(v, dtype=float)
    w[0].append(v)
    w[1].extend(tuple(i + w[2] for i in m) for m in f)
    w[2] += len(v)

BOLA = {}

def cetak_bola(seg):
    if seg not in BOLA:
        r = seg // 2 + 2
        v = [(0, 0, 1)]
        for i in range(1, r):
            t = math.pi * i / r
            v += [(math.sin(t) * math.cos(math.tau * j / seg), math.sin(t) * math.sin(math.tau * j / seg), math.cos(t)) for j in range(seg)]
        v.append((0, 0, -1))
        f = [(0, 1 + j, 1 + (j + 1) % seg) for j in range(seg)]
        for i in range(r - 2):
            p, q = 1 + i * seg, 1 + (i + 1) * seg
            f += [(p + j, q + j, q + (j + 1) % seg, p + (j + 1) % seg) for j in range(seg)]
        p = 1 + (r - 2) * seg
        f += [(p + (j + 1) % seg, p + j, len(v) - 1) for j in range(seg)]
        BOLA[seg] = (np.array(v), f)
    return BOLA[seg]

def bola(kel, x, y, d, rx, ry, rd, putar=0.0, seg=None):
    seg = seg or (32 if max(rx, ry) > 30 else 18)
    v, f = cetak_bola(seg)
    m = np.array(Matrix.Rotation(math.radians(putar), 3, 'Y') @ Matrix.Diagonal((rx / U, rd, ry / U)))
    tambah(kel, v @ m.T + np.array(P(x, y, d)), f)

def kapsul(kel, titik, d0=None):
    for (x1, y1, d1, r1), (x2, y2, d2, r2) in zip(titik, titik[1:]):
        a, b = P(x1, y1, d1), P(x2, y2, d2)
        v = b - a
        if v.length < 1e-4:
            continue
        q = np.array(Vector((0, 0, 1)).rotation_difference(v.normalized()).to_matrix())
        n = 20
        w = [(math.cos(math.tau * j / n) * r / U, math.sin(math.tau * j / n) * r / U, h) for r, h in ((r1, 0), (r2, v.length)) for j in range(n)]
        f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)]
        tambah(kel, np.array(w) @ q.T + np.array(a), f)
    vb, fb = cetak_bola(18)
    for x, y, d, r in titik:
        tambah(kel, vb * (r / U) + np.array(P(x, y, d)), fb)

def kotak(kel, x1, y1, x2, y2, d1, d2, tipis=0.03, atas=None):
    b = bmesh.new()
    bmesh.ops.create_cube(b, size=1)
    a, c = P(x1, y2, d1), P(x2, y1, d2)
    for v in b.verts:
        v.co = Vector((a.x if v.co.x < 0 else c.x, -d1 if v.co.y > 0 else -d2, a.z if v.co.z < 0 else c.z))
    if tipis > 0:
        bmesh.ops.bevel(b, geom=b.edges[:], offset=tipis, segments=2, affect='EDGES', profile=0.6)
    b.verts.index_update()
    tambah(kel, [tuple(v.co) for v in b.verts], [tuple(v.index for v in f.verts) for f in b.faces])
    b.free()

def wujudkan(kel, voxel=0.0, halus=0, bahan=None):
    v, f, _ = KEL.pop(kel)
    me = bpy.data.meshes.new(kel)
    me.from_pydata(np.concatenate(v).tolist(), [], f)
    me.update()
    o = bpy.data.objects.new(kel, me)
    bpy.context.scene.collection.objects.link(o)
    if voxel > 0:
        r = o.modifiers.new('R', 'REMESH')
        r.mode = 'VOXEL'
        r.voxel_size = voxel
        if halus:
            s = o.modifiers.new('S', 'SMOOTH')
            s.factor = 0.5
            s.iterations = halus
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        for m in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
        o.select_set(False)
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    if bahan:
        o.data.materials.append(bahan)
    return o

def kikis(o, kuat=1.0):
    n = len(o.data.vertices)
    c = np.empty(n * 3)
    o.data.vertices.foreach_get('co', c)
    c = c.reshape(-1, 3)
    m = np.empty(n * 3)
    o.data.vertices.foreach_get('normal', m)
    m = m.reshape(-1, 3)
    h = np.empty(n)
    for i, p in enumerate(c):
        v = Vector(p)
        a = noise.noise(v * 2.1)
        b = noise.noise(v * 9.0)
        d = noise.noise(v * 26.0)
        lubang = max(0.0, noise.noise(v * 24.0 + Vector((7, 3, 1))) - 0.38)
        h[i] = a * 0.018 + b * 0.012 + d * 0.0075 - lubang * 0.045
    c += m * (h * kuat)[:, None]
    o.data.vertices.foreach_set('co', c.ravel())
    o.data.update()

def bahan_batu():
    m = bpy.data.materials.new('batu')
    m.use_nodes = True
    n = m.node_tree.nodes['Principled BSDF']
    n.inputs['Base Color'].default_value = (0.19, 0.17, 0.145, 1)
    n.inputs['Roughness'].default_value = 0.92
    return m

def panggung(nama, lebar=1568, samping=False, dekat=None):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 20
    s.cycles.use_denoising = False
    s.cycles.max_bounces = 2
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.62, 0.75, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.35
    l = bpy.data.lights.new('m', 'SUN')
    l.energy = 5.5
    l.angle = 0.01
    lo = bpy.data.objects.new('m', l)
    lo.rotation_euler = Vector((-0.75, -0.8, 1.15)).to_track_quat('Z', 'Y').to_euler()
    s.collection.objects.link(lo)
    c = bpy.data.cameras.new('c')
    c.type = 'ORTHO'
    c.ortho_scale = W / U
    co = bpy.data.objects.new('c', c)
    s.collection.objects.link(co)
    co.location = (0, -20, H / U / 2)
    co.rotation_euler = (math.pi / 2, 0, 0)
    if samping:
        co.location = (-13, -15, H / U / 2 + 3)
        co.rotation_euler = (Vector((0, 0, H / U / 2)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    if dekat:
        x1, y1, x2, y2 = dekat
        co.location = ((x1 + x2) / 2 / U - W / U / 2, -20, (H - (y1 + y2) / 2) / U)
        c.ortho_scale = max(x2 - x1, y2 - y1) / U
    s.camera = co
    s.render.resolution_x = lebar
    s.render.resolution_y = int(lebar * H / W) if not dekat else int(lebar * (dekat[3] - dekat[1]) / (dekat[2] - dekat[0]))
    s.view_settings.view_transform = 'Filmic'
    s.render.filepath = os.path.join(OUT, nama + '.png')
    bpy.ops.render.render(write_still=True)
