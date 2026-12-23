import bpy, bmesh, math, os
from mathutils import Vector as V, Matrix

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out') + '/'
os.makedirs(OUT, exist_ok=True)
WARNA = {
    'biru': dict(body='2D5FD0', spine='F5C21B', stripe='D8322A', pod='2D5FD0', band='F5C21B', bumper='F5C21B', wing='2D5FD0', plate='F5C21B', rim='F5B81C', letter='2D5FD0', badge='F7F7F7', jok='F5C21B'),
    'merah': dict(body='F2F2F5', spine='D2232C', stripe='26262C', pod='F2F2F5', band='D2232C', bumper='D2232C', wing='D2232C', plate='F2F2F5', rim='F0B020', letter='1F2026', badge='F5C21B', jok='D2232C'),
    'pink': dict(body='E2479C', spine='3B4CB5', stripe='F7F4FA', pod='E2479C', band='3B4CB5', bumper='F2C230', wing='E2479C', plate='F2C230', rim='F07ABF', letter='E2479C', badge='F7F4FA', jok='3B4CB5'),
    'hijau': dict(body='6DB33F', spine='E2479C', stripe='F7F4FA', pod='6DB33F', band='E2479C', bumper='F2C230', wing='6DB33F', plate='E2479C', rim='F2C230', letter='4C9A1C', badge='F7F4FA', jok='E2479C'),
}
TETAP = {
    'tire': ('26262C', 0.82, 0, 0), 'dark': ('1E1E24', 0.55, 0, 0), 'metal': ('6A6A75', 0.4, 0.7, 0), 'chrome': ('C9CCD6', 0.25, 0.35, 0),
    'head': ('FFF6DC', 0.2, 0, 1.6), 'amber': ('F08A1A', 0.25, 0, 1.4), 'alur': ('3A3A42', 0.8, 0, 0),
}


def hexc(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def bahan(nama, heks, kasar, logam=0, pancar=0):
    m = bpy.data.materials.get(nama) or bpy.data.materials.new(nama)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    c = (*hexc(heks), 1)
    b.inputs['Base Color'].default_value = c
    b.inputs['Roughness'].default_value = kasar
    b.inputs['Metallic'].default_value = logam
    if pancar:
        b.inputs['Emission Color'].default_value = c
        b.inputs['Emission Strength'].default_value = pancar
    m.diffuse_color = c
    return m


def mulai(kart):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for k, h in WARNA[kart].items():
        bahan('K_' + k, h, 0.32)
    for k, (h, r, l, p) in TETAP.items():
        bahan('K_' + k, h, r, l, p)
    bahan('MAT_Taillight', 'D0201A', 0.25, 0, 2.5)


def M(k):
    return bpy.data.materials.get('K_' + k) or bpy.data.materials[k]


def buat(nama, titik, muka, bahan_, warna=None, halus=True):
    me = bpy.data.meshes.new(nama)
    me.from_pydata([tuple(t) for t in titik], [], muka)
    for b in bahan_:
        me.materials.append(M(b))
    if warna:
        for p, w in zip(me.polygons, warna):
            p.material_index = bahan_.index(w)
    for p in me.polygons:
        p.use_smooth = halus
    o = bpy.data.objects.new(nama, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def pakai(o, m):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)


def pakai_semua(o):
    for m in list(o.modifiers):
        pakai(o, m)


def rapat(o, jarak=0.0004):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=jarak)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()


def halus(o, tingkat=1):
    m = o.modifiers.new('S', 'SUBSURF')
    m.levels = m.render_levels = tingkat
    pakai(o, m)


def lipat(o, syarat, nilai):
    at = o.data.attributes.get('crease_edge') or o.data.attributes.new('crease_edge', 'FLOAT', 'EDGE')
    for e in o.data.edges:
        a, b = (o.data.vertices[i].co for i in e.vertices)
        if syarat(a, b):
            at.data[e.index].value = nilai


def cermin(o):
    q = o.copy()
    q.data = o.data.copy()
    q.name = o.name.replace('_R', '_L') if '_R' in o.name else o.name + '_L'
    bpy.context.scene.collection.objects.link(q)
    for v in q.data.vertices:
        v.co.x *= -1
    q.data.flip_normals()
    return q


def kulit(nama, baris, bahan_, pilih, tutup=(True, True), putar=True):
    n = len(baris[0])
    t = [p for b in baris for p in b]
    muka, w = [], []
    for i in range(len(baris) - 1):
        for j in range(n if putar else n - 1):
            k = (j + 1) % n
            muka.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
            w.append(pilih(i, j))
    if tutup[0]:
        muka.append(tuple(range(n))[::-1])
        w.append(pilih(0, -1))
    if tutup[1]:
        muka.append(tuple((len(baris) - 1) * n + j for j in range(n)))
        w.append(pilih(len(baris) - 1, -1))
    o = buat(nama, t, muka, bahan_, w)
    rapat(o)
    return o


def putaran(nama, profil, seg, bahan_, sumbu_x=0.0, tengah=(0, 0, 0), warna=None):
    t, muka, w = [], [], []
    n = len(profil)
    for s in range(seg):
        a = 2 * math.pi * s / seg
        for x, r in profil:
            t.append((tengah[0] + x, tengah[1] + r * math.cos(a), tengah[2] + r * math.sin(a)))
    for s in range(seg):
        z = (s + 1) % seg
        for j in range(n - 1):
            muka.append((s * n + j, z * n + j, z * n + j + 1, s * n + j + 1))
            w.append(warna[j] if warna else bahan_[0])
    return buat(nama, t, muka, bahan_, w)


def pipa(nama, jalur, jari, bahan_, sisi=8, tutup=True):
    baris = []
    jalur = [V(p) for p in jalur]
    a = None
    for i, p in enumerate(jalur):
        d = (jalur[min(i + 1, len(jalur) - 1)] - jalur[max(i - 1, 0)]).normalized()
        if a is None:
            a = d.cross(V((0, 0, 1)) if abs(d.z) < 0.9 else V((0, 1, 0)))
        a = (a - d * a.dot(d)).normalized()
        b = d.cross(a)
        r = jari[i] if isinstance(jari, (list, tuple)) else jari
        baris.append([p + a * math.cos(2 * math.pi * s / sisi) * r + b * math.sin(2 * math.pi * s / sisi) * r for s in range(sisi)])
    return kulit(nama, baris, [bahan_], lambda i, j: bahan_, (tutup, tutup))


def kotak(nama, ukuran, pos, bahan_, tumpul=0.01, seg=2, putar=(0, 0, 0)):
    x, y, z = (u / 2 for u in ukuran)
    t = [(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    o = buat(nama, t, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], [bahan_])
    m = o.modifiers.new('B', 'BEVEL')
    m.width, m.segments = tumpul, seg
    pakai(o, m)
    from mathutils import Euler
    r = Euler([math.radians(a) for a in putar]).to_matrix()
    for v in o.data.vertices:
        v.co = r @ v.co + V(pos)
    return o


def tempel(o, sasaran, arah, jarak):
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get()
    b = BVHTree.FromObject(sasaran, dg)
    arah = V(arah).normalized()
    for v in o.data.vertices:
        titik, normal, _, _ = b.ray_cast(v.co - arah * 1.0, arah)
        if titik is not None:
            v.co = titik - arah * jarak
    return o


def studio():
    s = bpy.context.scene
    s.render.engine = 'BLENDER_EEVEE'
    e = s.eevee
    e.taa_render_samples = 32
    e.use_gtao, e.gtao_distance, e.use_soft_shadows = True, 0.3, True
    s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('W')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.62, 0.72, 0.84, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
    s.world = w
    for nama, pos, daya, uk in (('A', (2.5, -3.5, 4.5), 300, 3), ('B', (-3.5, -1.5, 2.5), 110, 4), ('C', (0.5, 4, 3), 160, 3)):
        l = bpy.data.lights.new(nama, 'AREA')
        l.energy, l.size = daya, uk
        o = bpy.data.objects.new(nama, l)
        o.location = pos
        o.rotation_euler = (V((0, 0, 0.5)) - V(pos)).to_track_quat('-Z', 'Y').to_euler()
        s.collection.objects.link(o)
    bpy.data.meshes.new('L')
    bpy.ops.mesh.primitive_plane_add(size=30)
    bpy.context.object.name = 'Lantai'
    bpy.context.object.data.materials.append(bahan('Lantai', 'B9C4CF', 0.9))


SUDUT = {'d34': (38, 20), 'depan': (0, 10), 'samping': (90, 8), 'b34': (145, 24), 'atas': (30, 62)}


def foto(berkas, nama, tengah=(0, 0, 0.5), jarak=6.4, res=(720, 520)):
    s = bpy.context.scene
    az, el = (math.radians(a) for a in SUDUT[nama])
    c = bpy.data.objects.get('CAM')
    if not c:
        c = bpy.data.objects.new('CAM', bpy.data.cameras.new('CAM'))
        s.collection.objects.link(c)
    c.data.lens = 85
    t = V(tengah)
    c.location = t + V((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * jarak
    c.rotation_euler = (t - c.location).to_track_quat('-Z', 'Y').to_euler()
    s.camera = c
    s.render.resolution_x, s.render.resolution_y = res
    s.render.filepath = berkas
    bpy.ops.render.render(write_still=True)


def segitiga():
    return {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH' and o.name != 'Lantai'}


SUDUT.update(jok=(-150, 38), setir=(60, 30))
