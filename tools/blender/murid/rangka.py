from bentuk import *
from mathutils import Matrix, Quaternion

K_LENGAN = {'sd': 1.0, 'smp': 1.12, 'sma': 1.28}
ARAH_ROK = 8


def titik_kunci(d, k):
    zb, zp, b, t = d['j']['bahu'], d['j']['pinggul'], d['bahu'], d['dada']
    m = K_LENGAN[d['jenjang']]
    pg = (0.8 if d['p'] else 0.9) * b
    T = {'zb': zb, 'zp': zp, 'b': b, 't': t, 'm': m, 'pg': pg, 'c': k.c, 's': k.s}
    for s, n in ((1, 'Left'), (-1, 'Right')):
        T[n] = dict(s=s, bahu=V((s * (b - 0.035), 0.015, zb - 0.035)), siku=V((s * (b + 0.085), 0.03, zb - 0.225 * m)), gelang=V((s * (b + 0.115), -0.045, zb - 0.41 * m)),
                    paha=V((s * pg * 0.5, 0, zp - 0.02)), lutut=V((s * pg * 0.5, -0.004, zp * 0.52)), kaki=V((s * pg * 0.5, 0.012, 0.085)))
    return T


def bangun(d, k):
    T = titik_kunci(d, k)
    zb, zp = T['zb'], T['zp']
    arm = bpy.data.armatures.new('Rangka')
    o = bpy.data.objects.new('Rangka', arm)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')

    def tl(nama, a, b, induk=None):
        e = arm.edit_bones.new(nama)
        e.head, e.tail = a, b
        if induk:
            e.parent = arm.edit_bones[induk]
        return e
    H = zb - zp
    tl('Root', (0, 0, 0), (0, 0, 0.1))
    tl('Hips', (0, 0, zp), (0, 0, zp + H * 0.2), 'Root')
    tl('Spine', (0, 0, zp + H * 0.2), (0, 0, zp + H * 0.55), 'Hips')
    tl('Chest', (0, 0, zp + H * 0.55), (0, 0.01, zb), 'Spine')
    tl('Neck', (0, 0.02, zb), (0, 0.022, zb + 0.06), 'Chest')
    tl('Head', (0, 0.022, zb + 0.06), (0, 0.022, k.c.z + 0.44 * k.s), 'Neck')
    for n in ('Left', 'Right'):
        q = T[n]
        ar = (q['gelang'] - q['siku']).normalized()
        tl(n + 'UpperArm', q['bahu'], q['siku'], 'Chest')
        tl(n + 'LowerArm', q['siku'], q['gelang'], n + 'UpperArm')
        tl(n + 'Hand', q['gelang'], q['gelang'] + ar * 0.075, n + 'LowerArm')
        tl(n + 'Fingers', q['gelang'] + ar * 0.075, q['gelang'] + ar * 0.13, n + 'Hand')
        tl(n + 'Thumb', q['gelang'] + ar * 0.035 + V((0, -0.035, 0)), q['gelang'] + ar * 0.08 + V((0, -0.06, 0)), n + 'Hand')
        tl(n + 'UpperLeg', q['paha'], q['lutut'], 'Hips')
        tl(n + 'LowerLeg', q['lutut'], q['kaki'], n + 'UpperLeg')
        tl(n + 'Foot', q['kaki'], q['kaki'] + V((0, -0.13, -0.05)), n + 'LowerLeg')
        s = q['s']
        a = k.lok(s * 101, 28, 0.075)
        tl('Rambut' + n, a, a + V((s * 0.2, 0, -0.3)) * k.s, 'Head')
    a = k.lok(180, 52, 0.07) if d['gaya'] == 'ekor' else k.c + V((0, 0.40, -0.05)) * k.s
    tl('RambutBelakang', a, a + V((0, 0.12, -0.45)) * k.s, 'Head')
    tl('KerudungDepan', (0, -0.12, zb + 0.04), (0, -T['t'] - 0.03, zb - 0.15), 'Chest')
    tl('KerudungBelakang', (0, 0.15, zb + 0.04), (0, T['t'] + 0.05, zb - 0.15), 'Chest')
    tl('Tas', (T['b'] if d['selempang'] else 0, 0.05 if d['selempang'] else T['t'], zp + 0.1), (T['b'] if d['selempang'] else 0, 0.05 if d['selempang'] else T['t'] + 0.1, zp - 0.05), 'Hips' if d['selempang'] else 'Chest')
    if True:
        zw, zh = zp + 0.02, 0.11
        for i in range(ARAH_ROK):
            f = 2 * math.pi * i / ARAH_ROK
            ot = V((math.sin(f), -math.cos(f), 0))
            r0, r1 = T['pg'] * 0.95, T['pg'] * 1.5
            p0, p2 = V((0, 0, zw)) + ot * r0, V((0, 0, zh)) + ot * r1
            p1 = p0.lerp(p2, 0.48)
            tl(f'Rok{i}A', p0, p1, 'Hips')
            tl(f'Rok{i}B', p1, p2, f'Rok{i}A')
    bpy.ops.object.mode_set(mode='OBJECT')
    ikat(d, k, o, T)
    return o, T


def ikat(d, k, rig, T):
    zb, zp = T['zb'], T['zp']
    H = zb - zp

    def campuran(*b):
        r = {}
        for n, w in b:
            if w > 0.001:
                r[n] = r.get(n, 0) + w
        j = sum(r.values()) or 1
        return {n: w / j for n, w in r.items()}

    def batang(p):
        a = halus((p.z - (zp + H * 0.10)) / (H * 0.20))
        b = halus((p.z - (zp + H * 0.45)) / (H * 0.25))
        return campuran(('Hips', 1 - a), ('Spine', a * (1 - b)), ('Chest', a * b))

    def kepala_(p):
        return {'Head': 1.0}

    def leher(p):
        a = halus((p.z - zb - 0.03) / 0.08)
        return campuran(('Chest', 1 - halus((p.z - zb + 0.02) / 0.05)), ('Neck', 0.6), ('Head', a))

    def lengan(n):
        q = T[n]
        ar = (q['gelang'] - q['siku']).normalized()
        a1 = (q['siku'] - q['bahu']).normalized()
        w = V((0, -1, 0))

        def f(p):
            t0 = (p - q['bahu']).dot(a1)
            e = halus(((p - q['siku']).dot((a1 + ar).normalized()) + 0.045) / 0.09)
            g = (p - q['gelang']).dot(ar)
            h = halus((g + 0.018) / 0.036)
            j = halus((g - 0.066) / 0.022)
            dp = (p - q['gelang'] - ar * g).dot(w)
            jp = halus((dp - 0.036) / 0.012) if 0.02 < g < 0.10 and dp > 0.036 and g < 0.075 + 0.03 else 0
            if jp:
                return campuran((n + 'Thumb', jp), (n + 'Hand', 1 - jp))
            ch = 0.55 * (1 - halus((t0 + 0.05) / 0.06))
            return campuran(('Chest', ch), (n + 'UpperArm', (1 - ch) * (1 - e)), (n + 'LowerArm', e * (1 - h)), (n + 'Hand', e * h * (1 - j)), (n + 'Fingers', e * h * j))
        return f

    def kaki(n):
        q = T[n]

        def f(p):
            a = halus((q['lutut'].z + 0.045 - p.z) / 0.09)
            b = halus((q['kaki'].z + 0.05 - p.z) / 0.05) if d['jenjang'] else 0
            return campuran((n + 'UpperLeg', 1 - a), (n + 'LowerLeg', a * (1 - b)), (n + 'Foot', a * b))
        return f

    def celana(p):
        h = halus((p.z - (zp - 0.10)) / 0.11)
        ki = halus((p.x + 0.035) / 0.07)
        zl = T['Left']['lutut'].z
        a = halus((zl + 0.05 - p.z) / 0.10)
        return campuran(('Hips', h), ('LeftUpperLeg', (1 - h) * ki * (1 - a)), ('RightUpperLeg', (1 - h) * (1 - ki) * (1 - a)), ('LeftLowerLeg', (1 - h) * ki * a), ('RightLowerLeg', (1 - h) * (1 - ki) * a))

    def rok(p):
        zw, zh = zp + 0.02, 0.11
        f = (zw - p.z) / (zw - zh)
        h = 1 - halus((f + 0.02) / 0.16)
        phi = math.atan2(p.x, -p.y) / (2 * math.pi) * ARAH_ROK % ARAH_ROK
        i = int(phi) % ARAH_ROK
        u = halus(phi - int(phi))
        b = halus((f - 0.34) / 0.28)
        r = [('Hips', h)]
        for q, w in ((i, 1 - u), ((i + 1) % ARAH_ROK, u)):
            r += [(f'Rok{q}A', (1 - h) * w * (1 - b)), (f'Rok{q}B', (1 - h) * w * b)]
        return campuran(*r)

    def rambut(p):
        q = (p - k.c) / k.s
        if d['kerudung']:
            return {'Head': 1.0}
        if d['gaya'] == 'kuncir' and abs(q.x) > 0.47:
            w = halus((abs(q.x) - 0.47) / 0.10)
            return campuran(('Head', 1 - w), ('RambutLeft' if q.x > 0 else 'RambutRight', w))
        if d['gaya'] == 'ekor' and q.y > 0.36:
            w = halus((q.y - 0.36) / 0.10) if q.z < 0.62 else 0.3
            return campuran(('Head', 1 - w), ('RambutBelakang', w))
        if d['gaya'] == 'panjang' and q.z < 0.05:
            w = 0.85 * halus((0.05 - q.z) / 0.6)
            return campuran(('Head', 1 - w), ('RambutBelakang', w if q.y > 0 else w * 0.3), ('Chest', 0 if q.y > 0 else w * 0.25))
        return {'Head': 1.0}

    def kerudung(p):
        cz = k.c.z
        dp = halus((-(p.y - 0.02) / max(0.05, math.hypot(p.x, p.y - 0.02)) + 0.3) / 1.0)
        za = cz - k.s * (0.22 + 0.20 * dp)
        zz = zb + 0.015
        w = halus((za - p.z) / max(0.05, za - zz))
        hem = 0.55 * halus((zb - 0.02 - p.z) / 0.12)
        y = p.y - 0.02
        return campuran(('Head', 1 - w), ('Chest', w * (1 - hem)), ('KerudungDepan' if y < 0 else 'KerudungBelakang', w * hem))

    def tas(p):
        if not d['selempang']:
            return {'Tas': 1.0} if p.y > T['t'] * 0.8 else batang(p)
        if p.x > T['b'] * 0.98:
            return {'Tas': 1.0}
        return batang(p)
    aturan = {'Kepala': kepala_, 'Telinga': kepala_, 'Mata': kepala_, 'Alis': kepala_, 'Mulut': kepala_, 'Rambut': rambut, 'Karet': kepala_, 'Bando': kepala_, 'Jepit': kepala_, 'Leher': leher,
              'Kemeja': batang, 'Kerah': batang, 'Dasi': batang, 'Saku': batang, 'Kancing': batang, 'Tas': tas, 'Kerudung': kerudung, 'Bros': kerudung, 'Gelang': lengan('Left')}
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        n = o.name.split('.')[0]
        sisi = 'Left' if n.endswith('_R') else 'Right'
        if n.startswith('Lengan'):
            f = lengan(sisi)
        elif n.startswith('Kaki') or n.startswith('Sepatu'):
            f = kaki(sisi) if n.startswith('Kaki') else (lambda p, s=sisi: {s + 'Foot': 1.0})
        elif n == 'Bawahan':
            f = rok if d['p'] else celana
        else:
            f = next(v for a, v in aturan.items() if n.startswith(a))
        g = {}
        for v in o.data.vertices:
            for b, w in sorted(f(v.co).items(), key=lambda x: -x[1])[:4]:
                if b not in g:
                    g[b] = o.vertex_groups.new(name=b)
                g[b].add([v.index], w, 'REPLACE')
        m = o.modifiers.new('Rangka', 'ARMATURE')
        m.object = rig
        o.parent = rig


def putar(rig, tulang, sumbu, derajat):
    pb = rig.pose.bones.get(tulang)
    if not pb or abs(derajat) < 1e-4:
        return
    pb.rotation_mode = 'QUATERNION'
    M = pb.bone.matrix_local.to_3x3()
    q = Quaternion(V(sumbu), math.radians(derajat)).to_matrix()
    pb.rotation_quaternion = (M.inverted() @ q @ M).to_quaternion() @ pb.rotation_quaternion


def ayun(rig, tulang, arah, derajat):
    f = math.radians(arah)
    ox, oy = math.sin(f), -math.cos(f)
    putar(rig, tulang, (oy, -ox, 0), derajat)


POSE = {
    'berdiri': dict(),
    'menoleh': dict(kepala=(52, 0, 0), leher=12, lengan=((0, 6, 6), (0, 6, 6))),
    'membungkuk': dict(pinggul=16, badan=30, kepala=(0, -14, 0), lengan=((0, 48, 14), (0, 48, 14)), kaki=((14, 10), (14, 10))),
    'melompat': dict(badan=-6, kepala=(0, -8, 0), lengan=((80, 118, 18), (80, 118, 18)), kaki=((52, 78), (-14, 42)), ekspresi='semangat', angkat=0.22),
    'berlari': dict(badan=10, kepala=(0, -6, 0), lengan=((0, -46, 78), (0, 48, 78)), kaki=((56, 52), (-30, 44)), ekspresi='fokus', angkat=0.02),
    'duduk': dict(badan=-6, kepala=(0, 3, 0), lengan=((0, 52, 28), (0, 52, 28)), kaki=((80, 62), (80, 62)), ekspresi='senang'),
    'benturan': dict(badan=-16, kepala=(10, -16, 12), lengan=((58, 74, 34), (58, 60, 30)), kaki=((30, 34), (4, 12)), ekspresi='terkejut', angkat=0.03),
}


def pose(rig, d, nama):
    for pb in rig.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = (1, 0, 0, 0)
    rig.location = (0, 0, 0)
    P = POSE[nama]
    X = (1, 0, 0)
    putar(rig, 'Hips', X, P.get('pinggul', 0))
    putar(rig, 'Spine', X, P.get('badan', 0) * 0.5)
    putar(rig, 'Chest', X, P.get('badan', 0) * 0.5)
    y, a, g = P.get('kepala', (0, 0, 0))
    putar(rig, 'Neck', (0, 0, 1), P.get('leher', 0))
    putar(rig, 'Head', X, a)
    putar(rig, 'Head', (0, 1, 0), g)
    putar(rig, 'Head', (0, 0, 1), y)
    for n, s, (sm, dp, sk) in (('Left', 1, P.get('lengan', ((0, 0, 0),) * 2)[0]), ('Right', -1, P.get('lengan', ((0, 0, 0),) * 2)[1])):
        ayun(rig, n + 'UpperArm', s * sm, dp)
        ayun(rig, n + 'LowerArm', s * sm * 0.6, sk)
        ayun(rig, n + 'Fingers', -90 * s, 18 if sk > 25 else 0)
    kk = P.get('kaki', ((0, 0), (0, 0)))
    for n, (pa, lu) in zip(('Left', 'Right'), kk):
        ayun(rig, n + 'UpperLeg', 0, pa)
        ayun(rig, n + 'LowerLeg', 0, -lu)
        ayun(rig, n + 'Foot', 0, max(-20, min(28, lu - pa)) * 0.6)
    if d['p']:
        rok(rig, kk)
    gerak = P.get('badan', 0) + P.get('pinggul', 0)
    for n in ('RambutLeft', 'RambutRight', 'RambutBelakang'):
        putar(rig, n, X, -(gerak + a) * (0.8 if n != 'RambutBelakang' else 0.45))
        putar(rig, n, (0, 1, 0), -g * 0.6)
    ayun(rig, 'KerudungDepan', 0, max(0, gerak) * 0.35)
    ayun(rig, 'KerudungBelakang', 180, max(0, -gerak) * 0.5)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    zmin = 9
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith('Sepatu'):
            e = o.evaluated_get(dg)
            zmin = min(zmin, min((e.matrix_world @ v.co).z for v in e.data.vertices))
    rig.location = (0, 0, -zmin + P.get('angkat', 0))
    bpy.context.view_layer.update()
    return P


def rok(rig, kk):
    duduk = max(0.0, min(kk[0][0], kk[1][0]) - 20)
    lipat_ = min(kk[0][1], kk[1][1]) if duduk else 0
    for i in range(ARAH_ROK):
        f = 2 * math.pi * i / ARAH_ROK
        cs, sn = math.cos(f), math.sin(f)
        A = B = 0
        for s, (pa, lu) in zip((1, -1), kk):
            sisi = halus(0.5 + s * sn * 0.75 + 0.12)
            maju = max(0.0, cs * (1 if pa > 0 else -1)) ** 0.8 * abs(pa) * sisi
            A = max(A, maju)
            betis = lu - max(0, pa)
            if cs > 0.1:
                B = min(B, -min(lu, max(0, pa) + max(0, lu - pa) * 0.25) * cs ** 0.8 * sisi * (0.62 if duduk else 0.92))
            elif cs < -0.1:
                A = max(A, max(0, lu - pa * 1.0) * -cs * sisi * 0.42 if pa <= 0 else 0)
                B = max(B, max(0, betis) * -cs * sisi * 0.40)
        if abs(cs) <= 0.1:
            A = max(4 if max(abs(kk[0][0]), abs(kk[1][0])) > 20 else 0, A)
        if duduk and cs < 0.75:
            w = halus((0.75 - cs) / 0.75)
            sisa = halus((cs + 1) / 1.0)
            ayun(rig, f'Rok{i}A', math.degrees(f), A * (1 - w))
            ayun(rig, f'Rok{i}B', math.degrees(f), B * (1 - w))
            ayun(rig, f'Rok{i}A', 0, w * (kk[0][0] * (0.62 + 0.33 * sisa)))
            ayun(rig, f'Rok{i}B', 0, -w * lipat_ * 0.66 * sisa + w * (1 - sisa) * 14)
            continue
        ayun(rig, f'Rok{i}A', math.degrees(f), A)
        ayun(rig, f'Rok{i}B', math.degrees(f), B)
