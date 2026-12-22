import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from karakter import VIEWS, CAM, KAR, nama
C = nama(); K = KAR[C]
bpy.ops.wm.open_mainfile(filepath=OUT + 'k3.blend')
O = bpy.data.objects
for n in [o.name for o in O if o.name.startswith('DR_')]:
    bpy.data.objects.remove(O[n], do_unlink=True)
CD = 'COL_Driver'
skin = mat('MAT_Skin', hexc('F6CFA8'), 0.55)
shirt = mat('MAT_Shirt', hexc('F6F7FA'), 0.6)
hairm = mat('MAT_Hair', hexc(K['hair']), 0.45)
tie = mat('MAT_Tie', hexc(K['tie']), 0.5)
bottom = mat('MAT_Bottom', hexc(K['bottom']), 0.6)
eyew = mat('MAT_Eye_White', (1, 1, 1), 0.2)
iris = mat('MAT_Eye_Iris', hexc('6B3A1E'), 0.25)
pupil = mat('MAT_Eye_Pupil', hexc('1A1210'), 0.25)
lash = mat('MAT_Lash', hexc('1A1210'), 0.5)
mouthm = mat('MAT_Mouth', hexc('8E2A2A'), 0.5)
tongue = mat('MAT_Tongue', hexc('E07070'), 0.5)
blush = mat('MAT_Blush', hexc('F5A7A0'), 0.7)
badge = mat('MAT_Badge', hexc('3060C0'), 0.5)
HC = Vector((0, 0.1, 1.42))

h = sphere('h1', 0.42, HC, (1.0, 0.95, 0.95), skin, 48)
jaw = sphere('h2', 0.32, HC + Vector((0, -0.07, -0.12)), (1.05, 0.92, 0.85), skin, 32)
ears = [sphere(f'h3{s}', 0.075, HC + Vector((s * 0.41, 0.05, -0.05)), (0.55, 0.85, 1.1), skin, 16) for s in (-1, 1)]
neck = cyl('h4', 0.085, 0.22, HC + Vector((0, 0.1, -0.42)), (0, 0, 0), skin, 16, CD)
head = join([h, jaw, neck] + ears, 'DR_Head')
remesh(head, 0.012)

def ray(x, z):
    ok, loc, nor, _ = head.ray_cast(Vector((x, -3, z)) - head.location, Vector((0, 1, 0)))
    return loc + head.location, nor

for s in (-1, 1):
    nm = 'L' if s < 0 else 'R'
    p, n = ray(s * 0.155, HC.z - 0.08)
    rot = n.to_track_quat('-Y', 'Z').to_euler()
    ez = K.get('sipit', 1.0)
    for name, r, sc, mm, off in ((f'DR_Eye_White_{nm}', 0.1, (0.75, 0.3, 1.0 * ez), eyew, 0.0), (f'DR_Eye_Iris_{nm}', 0.094, (0.73, 0.3, 0.95 * ez), iris, 0.008), (f'DR_Eye_Pupil_{nm}', 0.05, (0.62, 0.3, 0.75 * ez), pupil, 0.014)):
        e = sphere(name, r, (0, 0, 0), sc, mm, 24); e.rotation_euler = rot; e.location = p + n * off + Vector((0, 0, -0.008 if 'Iris' in name else 0))
    for i, (dx, dz, rr) in enumerate(((0.025, 0.04, 0.024), (-0.02, -0.035, 0.012))):
        hl = sphere(f'DR_Eye_Hi{i}_{nm}', rr, (0, 0, 0), (1, 0.4, 1), eyew, 10); hl.rotation_euler = rot; hl.location = p + n * 0.02 + Vector((-abs(dx), 0, dz))
    lw = 0.016 if K.get('lentik') else 0.013
    tubev(f'DR_Lash_{nm}', [p + Vector((-s * 0.08, 0.01, 0.04)), p + Vector((-s * 0.02, -0.015, 0.095 * ez)), p + Vector((s * 0.06, -0.005, 0.085 * ez)), p + Vector((s * 0.085, 0.01, 0.06))], lw, lash, CD)
    if K.get('lentik'):
        tubev(f'DR_Lash_Flick_{nm}', [p + Vector((s * 0.08, 0.0, 0.07)), p + Vector((s * 0.11, 0.01, 0.1))], 0.01, lash, CD, radii=[1, 0.2])
    bz = 0.17
    if K['brow'] == 'thick':
        tubev(f'DR_Brow_{nm}', [p + Vector((-s * 0.07, -0.0, bz - 0.04)), p + Vector((s * 0.0, -0.02, bz - 0.005)), p + Vector((s * 0.08, -0.005, bz + 0.01))], 0.022, hairm, CD, radii=[1.0, 1.0, 0.5])
    else:
        tubev(f'DR_Brow_{nm}', [p + Vector((-s * 0.06, -0.005, bz - 0.01)), p + Vector((0, -0.015, bz + 0.01)), p + Vector((s * 0.06, -0.005, bz))], 0.011, hairm, CD)
    if not K.get('tanpa_rona'):
        pb, nb = ray(s * 0.24, HC.z - 0.2)
        b = sphere(f'DR_Blush_{nm}', 0.05, (0, 0, 0), (1.2, 0.15, 0.7), blush, 16); b.rotation_euler = nb.to_track_quat('-Y', 'Z').to_euler(); b.location = pb + nb * 0.002

pm, nmo = ray(0, HC.z - 0.25)
if K['mouth'] == 'open':
    m = sphere('DR_Mouth', 0.095, (0, 0, 0), (1.0, 0.25, 0.6), mouthm, 24)
    m.location = pm + Vector((0, 0.006, 0))
    for v in m.data.vertices:
        if v.co.z > 0: v.co.z *= 0.25
    t = sphere('DR_Tongue', 0.045, pm + Vector((0, -0.008, -0.02)), (1.0, 0.25, 0.5), tongue, 16)
    te = sphere('DR_Teeth', 0.06, pm + Vector((0, -0.01, 0.007)), (1.0, 0.25, 0.2), eyew, 16)
else:
    tubev('DR_Mouth', [pm + Vector((-0.05, 0.0, 0.0)), pm + Vector((0.0, -0.008, -0.012)), pm + Vector((0.055, 0.0, 0.015))], 0.009, mouthm, CD)
pn, _ = ray(0, HC.z - 0.15)
sphere('DR_Nose', 0.016, pn + Vector((0, -0.004, 0)), (1, 0.8, 1), skin, 10)

parts = []
def lock(pts, r0, rad=None):
    o = tubev('lk', [HC + Vector(p) for p in pts], r0, hairm, CD, radii=rad or [max(0.03, 1 - i / (len(pts) - 1)) ** 0.8 for i in range(len(pts))], res=12)
    parts.append(o)
capr = 0.44 if K['hairstyle'] != 'quiff' else 0.43
cap = sphere('hc', capr, HC + Vector((0, 0.03, 0.04)), (1.03, 1.0, 1.0), hairm, 48)
cut = box('cut', (1.3, 0.7, 0.7), HC + Vector((0, -0.48, -0.2)), None, CD, (math.radians(-12), 0, 0))
md = cap.modifiers.new('B', 'BOOLEAN'); md.object = cut; md.operation = 'DIFFERENCE'; md.solver = 'EXACT'
bpy.context.view_layer.objects.active = cap; bpy.ops.object.modifier_apply(modifier='B'); bpy.data.objects.remove(cut, do_unlink=True)
parts.append(cap)
hs = K['hairstyle']
if hs == 'ponytail':
    for x0, x1, ln in ((-0.32, -0.4, 0.0), (-0.2, -0.26, -0.06), (-0.08, -0.08, 0.04), (0.04, 0.1, -0.08), (0.17, 0.24, 0.02), (0.3, 0.38, -0.04)):
        lock([(x0, -0.28, 0.33), (x0 * 1.1, -0.41, 0.16), (x1, -0.4, ln)], 0.11)
    for s_ in (-1, 1):
        lock([(s_ * 0.36, -0.12, 0.2), (s_ * 0.44, -0.2, -0.05), (s_ * 0.38, -0.21, -0.3)], 0.1)
        lock([(s_ * 0.38, 0.1, 0.2), (s_ * 0.46, 0.15, -0.1), (s_ * 0.42, 0.2, -0.34), (s_ * 0.5, 0.2, -0.38)], 0.14)
    for x in (-0.24, 0.0, 0.24):
        lock([(x, 0.3, 0.1), (x * 1.1, 0.42, -0.12), (x * 1.0, 0.38, -0.36)], 0.15)
    T = [(0.06, 0.32, 0.38), (0.26, 0.46, 0.56), (0.52, 0.52, 0.52), (0.74, 0.55, 0.3), (0.8, 0.55, 0.05), (0.92, 0.5, -0.05)]
    lock(T, 0.22, [1, 0.95, 0.85, 0.6, 0.35, 0.05])
    lock([(0.08, 0.34, 0.36), (0.3, 0.52, 0.45), (0.55, 0.6, 0.3), (0.62, 0.62, 0.05), (0.75, 0.6, -0.1)], 0.16, [1, 0.9, 0.7, 0.4, 0.05])
    lock([(0.08, 0.3, 0.4), (0.32, 0.4, 0.62), (0.58, 0.45, 0.62), (0.8, 0.45, 0.5), (0.95, 0.45, 0.48)], 0.14, [1, 0.9, 0.7, 0.35, 0.05])
    bpy.ops.mesh.primitive_torus_add(major_radius=0.09, minor_radius=0.045, location=HC + Vector((0.08, 0.34, 0.39)), rotation=(math.radians(55), math.radians(-35), 0))
    sc_ = finish(bpy.context.active_object, 'DR_Scrunchie', mat('MAT_Scrunchie', hexc(K['scrunchie']), 0.4), CD)
    for p in sc_.data.polygons: p.use_smooth = True
elif hs == 'kuncir':
    for x0, x1, ln in ((-0.3, -0.36, 0.08), (-0.16, -0.17, 0.03), (0.0, 0.0, 0.06), (0.16, 0.17, 0.03), (0.3, 0.36, 0.08)):
        lock([(x0, -0.26, 0.34), (x0 * 1.1, -0.42, 0.2), (x1, -0.42, ln)], 0.12)
    for s_ in (-1, 1):
        lock([(s_ * 0.37, -0.12, 0.2), (s_ * 0.44, -0.18, 0.0), (s_ * 0.41, -0.2, -0.2)], 0.075)
        lock([(s_ * 0.34, 0.12, 0.3), (s_ * 0.56, 0.14, 0.4), (s_ * 0.72, 0.15, 0.2), (s_ * 0.74, 0.14, -0.08), (s_ * 0.62, 0.12, -0.32), (s_ * 0.7, 0.1, -0.44)], 0.17, [0.7, 0.95, 1, 0.85, 0.5, 0.05])
        lock([(s_ * 0.36, 0.16, 0.26), (s_ * 0.56, 0.2, 0.28), (s_ * 0.63, 0.22, 0.05), (s_ * 0.56, 0.2, -0.2), (s_ * 0.5, 0.16, -0.36)], 0.13, [0.8, 1, 0.9, 0.5, 0.05])
        bpy.ops.mesh.primitive_torus_add(major_radius=0.1, minor_radius=0.045, location=HC + Vector((s_ * 0.45, 0.13, 0.36)), rotation=(0, math.radians(s_ * 68), 0))
        sc_ = finish(bpy.context.active_object, 'DR_Scrunchie_' + ('L' if s_ < 0 else 'R'), mat('MAT_Scrunchie', hexc(K['scrunchie']), 0.4), CD)
        for p in sc_.data.polygons: p.use_smooth = True
    for x in (-0.22, 0.0, 0.22):
        lock([(x, 0.32, 0.05), (x, 0.43, -0.14), (x * 0.9, 0.38, -0.33)], 0.14)
elif hs == 'panjang':
    lock([(0.16, -0.2, 0.42), (-0.06, -0.38, 0.32), (-0.3, -0.38, 0.12), (-0.42, -0.27, -0.06)], 0.14, [0.7, 1, 0.8, 0.1])
    lock([(0.18, -0.2, 0.42), (0.04, -0.41, 0.27), (-0.12, -0.44, 0.1)], 0.12, [0.7, 1, 0.1])
    lock([(0.18, -0.2, 0.42), (0.32, -0.34, 0.26), (0.42, -0.26, 0.02)], 0.13, [0.7, 1, 0.15])
    for s_ in (-1, 1):
        lock([(s_ * 0.24, -0.06, 0.34), (s_ * 0.42, -0.1, 0.12), (s_ * 0.47, -0.1, -0.16), (s_ * 0.43, -0.1, -0.4), (s_ * 0.36, -0.14, -0.56)], 0.12, [0.5, 1, 1, 0.75, 0.05])
        lock([(s_ * 0.22, 0.1, 0.34), (s_ * 0.42, 0.13, 0.1), (s_ * 0.46, 0.18, -0.2), (s_ * 0.41, 0.2, -0.48), (s_ * 0.33, 0.18, -0.66)], 0.16, [0.5, 1, 1, 0.8, 0.05])
    for x in (-0.26, -0.09, 0.09, 0.26):
        lock([(x, 0.28, 0.12), (x * 1.15, 0.44, -0.14), (x * 1.1, 0.42, -0.46), (x * 0.95, 0.38, -0.72)], 0.16, [0.9, 1, 0.9, 0.1])
    bpy.ops.mesh.primitive_torus_add(major_radius=0.465, minor_radius=0.034, major_segments=64, location=HC + Vector((0, 0.04, 0.02)), rotation=(math.radians(78), 0, 0))
    bd_ = finish(bpy.context.active_object, 'DR_Bando', mat('MAT_Scrunchie', hexc(K['scrunchie']), 0.4), CD)
    bm_ = bmesh.new(); bm_.from_mesh(bd_.data)
    bmesh.ops.delete(bm_, geom=[v for v in bm_.verts if v.co.y < -0.05], context='VERTS')
    bm_.to_mesh(bd_.data); bm_.free()
    bd_.scale = (1.07, 1.05, 1.5)
    for p in bd_.data.polygons: p.use_smooth = True
elif hs == 'samping':
    cap.scale = (1.06, 1.06, 1.06)
    lock([(0.26, -0.16, 0.42), (0.08, -0.4, 0.38), (-0.18, -0.44, 0.26), (-0.4, -0.3, 0.14)], 0.15, [0.7, 1, 0.85, 0.1])
    lock([(0.24, -0.1, 0.46), (0.0, -0.28, 0.5), (-0.26, -0.28, 0.42), (-0.46, -0.16, 0.26)], 0.16, [0.7, 1, 0.8, 0.1])
    lock([(0.2, 0.05, 0.47), (-0.04, 0.02, 0.55), (-0.3, 0.02, 0.46), (-0.48, 0.02, 0.28)], 0.15, [0.7, 1, 0.8, 0.1])
    lock([(0.24, -0.24, 0.38), (0.1, -0.44, 0.24), (-0.04, -0.45, 0.08)], 0.09, [0.8, 1, 0.1])
    lock([(0.28, -0.14, 0.4), (0.4, -0.24, 0.28), (0.44, -0.2, 0.1)], 0.12, [0.8, 1, 0.1])
    lock([(0.2, 0.14, 0.45), (0.36, 0.12, 0.4), (0.47, 0.08, 0.22)], 0.13, [0.8, 1, 0.1])
    for x in (-0.24, 0.0, 0.24):
        lock([(x, 0.2, 0.4), (x * 1.1, 0.42, 0.26), (x * 1.1, 0.47, 0.04)], 0.15, [1, 0.8, 0.15])
        lock([(x, 0.32, 0.03), (x, 0.42, -0.13), (x * 1.1, 0.38, -0.3)], 0.12)
    for s_ in (-1, 1):
        lock([(s_ * 0.38, -0.1, 0.14), (s_ * 0.42, -0.14, 0.02), (s_ * 0.41, -0.15, -0.08)], 0.065)
elif hs == 'quiff':
    cap.scale = (1.08, 1.08, 1.1)
    lock([(0.3, -0.28, 0.3), (0.1, -0.42, 0.45), (-0.15, -0.42, 0.5), (-0.36, -0.3, 0.4), (-0.42, -0.2, 0.3)], 0.15, [0.6, 1, 0.9, 0.6, 0.1])
    lock([(0.2, -0.2, 0.42), (0.0, -0.3, 0.56), (-0.22, -0.25, 0.56), (-0.38, -0.12, 0.48)], 0.15, [0.7, 1, 0.8, 0.1])
    lock([(0.1, 0.0, 0.46), (-0.08, 0.1, 0.58), (-0.3, 0.12, 0.5), (-0.45, 0.1, 0.42)], 0.15, [0.8, 1, 0.7, 0.1])
    lock([(0.15, 0.1, 0.45), (0.3, 0.05, 0.52), (0.44, 0.0, 0.46)], 0.12)
    for x in (-0.22, 0.0, 0.22):
        lock([(x, 0.22, 0.4), (x * 1.15, 0.4, 0.28), (x * 1.2, 0.47, 0.12)], 0.15, [1, 0.8, 0.15])
    lock([(0.0, -0.36, 0.3), (-0.1, -0.44, 0.22), (-0.16, -0.43, 0.1)], 0.07)
    for x in (-0.2, 0.0, 0.2):
        lock([(x, 0.32, 0.05), (x, 0.42, -0.12), (x * 1.1, 0.38, -0.3)], 0.12)
    for s_ in (-1, 1):
        lock([(s_ * 0.38, -0.1, 0.12), (s_ * 0.42, -0.14, 0.0), (s_ * 0.41, -0.15, -0.1)], 0.06)
else:
    cap.scale = (1.08, 1.08, 1.06)
    for x0, x1, ln in ((-0.3, -0.38, 0.06), (-0.16, -0.2, 0.0), (-0.02, 0.02, 0.08), (0.12, 0.18, 0.02), (0.26, 0.34, 0.08)):
        lock([(x0, -0.28, 0.34), (x0 * 1.2, -0.44, 0.2), (x1, -0.44, ln)], 0.12)
    for (dx, dy, dz, ex, ey, ez) in ((0, -0.05, 0.44, 0.04, 0.05, 0.6), (-0.2, 0.0, 0.42, -0.36, 0.08, 0.54), (0.2, 0.0, 0.42, 0.36, 0.1, 0.54),
                                      (0, 0.25, 0.36, 0.02, 0.45, 0.46), (-0.25, 0.22, 0.3, -0.44, 0.34, 0.34), (0.25, 0.22, 0.3, 0.44, 0.36, 0.36),
                                      (-0.38, -0.05, 0.28, -0.54, -0.05, 0.34), (0.38, -0.05, 0.28, 0.54, -0.02, 0.36), (0.1, 0.1, 0.46, 0.2, 0.28, 0.6)):
        lock([(dx, dy, dz), ((dx + ex) / 2, (dy + ey) / 2, (dz + ez) / 2 + 0.05), (ex, ey, ez)], 0.15)
    for s_ in (-1, 1):
        lock([(s_ * 0.38, -0.1, 0.15), (s_ * 0.42, -0.14, 0.02), (s_ * 0.41, -0.15, -0.08)], 0.07)
    for x in (-0.2, 0.0, 0.2):
        lock([(x, 0.32, 0.0), (x, 0.42, -0.15), (x * 1.1, 0.38, -0.3)], 0.12)
bpy.context.view_layer.objects.active = cap
bpy.ops.object.select_all(action='DESELECT'); cap.select_set(True)
bpy.ops.object.transform_apply(scale=True)
hair = join(parts, 'DR_Hair')
remesh(hair, 0.009, 10, 0.55)
P = Vector((0, 0.14, 1.0)); S = 1.2
bpy.ops.object.select_all(action='DESELECT')
for o in [x for x in O if x.name.startswith('DR_')]:
    o.location = P + (o.location - P) * S; o.scale = o.scale * S; o.select_set(True)
bpy.context.view_layer.objects.active = hair
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

tor = rbox('t', (0.46, 0.3, 0.4), (0, 0.3, 0.8), shirt, None, w=0.12, cname=CD, lv=0)
sh = [sphere(f'sh{s}', 0.11, (s * 0.24, 0.27, 0.95), (1, 1, 1), shirt, 16) for s in (-1, 1)]
sl = [tubev(f'sl{s}', [(s * 0.25, 0.27, 0.96), (s * 0.31, 0.15, 0.85)], 0.085, shirt, CD) for s in (-1, 1)]
body = join([tor] + sh + sl, 'DR_Shirt'); remesh(body, 0.014)
arms = []
for s in (-1, 1):
    arms.append(tubev(f'ar{s}', [(s * 0.31, 0.16, 0.86), (s * 0.31, 0.0, 0.8), (s * 0.2, -0.2, 0.9)], 0.055, skin, CD))
    arms.append(sphere(f'hd{s}', 0.07, (s * 0.19, -0.25, 0.92), (1.0, 1.1, 0.9), skin, 20))
    arms.append(sphere(f'th{s}', 0.03, (s * 0.15, -0.28, 0.95), (1.4, 1, 1), skin, 12))
    arms.append(tubev(f'sn{s}', [(s * 0.13, -0.17, 0.6), (s * 0.13, -0.33, 0.42), (s * 0.13, -0.36, 0.25)], 0.06, skin, CD))
limbs = join(arms, 'DR_Limbs'); remesh(limbs, 0.01)
bt = [tubev(f'tg{s}', [(s * 0.12, 0.33, 0.52), (s * 0.13, 0.05, 0.56), (s * 0.13, -0.14, 0.6)], 0.1, bottom, CD) for s in (-1, 1)]
bt.append(rbox('pv', (0.42, 0.28, 0.18), (0, 0.32, 0.55), bottom, None, w=0.08, cname=CD, lv=0))
bot = join(bt, 'DR_Bottom'); remesh(bot, 0.014)
for s in (-1, 1):
    f = tubev(f'DR_Collar_{"L" if s < 0 else "R"}', [(s * 0.02, 0.08, 1.0), (s * 0.12, 0.1, 0.97), (s * 0.16, 0.15, 0.99)], 0.035, shirt, CD, radii=[0.5, 1, 0.6])
    bd = sphere(f'DR_Sleeve_Badge_{"L" if s < 0 else "R"}', 0.04, (s * 0.37, 0.2, 0.9), (0.3, 1, 1), badge, 12)
tubev('DR_Tie', [(0, 0.12, 0.98), (0, 0.13, 0.85), (0, 0.15, 0.72)], 0.04, tie, CD, radii=[0.6, 1.0, 0.8])
sphere('DR_Tie_Knot', 0.035, (0, 0.1, 0.98), (1, 0.8, 1), tie, 12)
if not K.get('lentik'):
    rbox('DR_Pocket_Badge', (0.07, 0.01, 0.08), (-0.13, 0.145, 0.86), badge, None, w=0.01, cname=CD, lv=0)
for o in O:
    if o.name.startswith('DR_') and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
bpy.ops.wm.save_as_mainfile(filepath=OUT + f'k4_{C}.blend')
for v, az, el in VIEWS:
    shoot(f'k4_{C}_{v}', az, el, **CAM)
shoot(f'k4_{C}_face', 180, 6, dist=3.0, target=(0, 0, 1.4), lens=80)
