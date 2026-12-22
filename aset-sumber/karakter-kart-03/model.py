import math
import random

import bpy
from mathutils import Matrix, Vector

TOKOH = {
    "rutu": {"badan": "#1557e6", "aksen": "#ffc91f", "baju": "#1b55d6", "garis": "#ffc91f", "rambut": "#5a3322", "iris": "#4a2a18", "alis": 1.0},
    "arka": {"badan": "#e0201f", "aksen": "#f7f7fb", "baju": "#c81e1e", "garis": "#f7f7fb", "rambut": "#33201a", "iris": "#2c1a12", "alis": 1.5},
    "kira": {"badan": "#f0459c", "aksen": "#fdf4fa", "baju": "#e2348c", "garis": "#fdf4fa", "rambut": "#6b3a24", "iris": "#5b2f18", "alis": 0.75},
    "dina": {"badan": "#f7b50c", "aksen": "#1f3a93", "baju": "#efa50a", "garis": "#1f3a93", "rambut": "#4a2a1e", "iris": "#4a2413", "alis": 0.75},
}
KEPALA = Vector((-0.17, 0.0, 1.17))
JARI = Vector((0.40, 0.435, 0.40))
RODA = [(0.63, 0.53, 0.265, 0.25), (0.63, -0.53, 0.265, 0.25), (-0.62, 0.55, 0.31, 0.31), (-0.62, -0.55, 0.31, 0.31)]
JERUJI = 6
EKSPRESI = ["santai", "senang", "semangat", "fokus", "kaget", "sedih"]
LEHER = Vector((-0.2, 0.0, 0.82))
DONGAK = 11


def warna(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def bahan(nama, hex_, kasar=0.4, logam=0.0, lapis=0.0, pancar=0.0, kulit=0.0):
    m = bpy.data.materials.new(nama)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = warna(hex_)
    p.inputs["Roughness"].default_value = kasar
    p.inputs["Metallic"].default_value = logam
    p.inputs["Coat Weight"].default_value = lapis
    p.inputs["Coat Roughness"].default_value = 0.12
    if kulit:
        p.inputs["Subsurface Weight"].default_value = kulit
        p.inputs["Subsurface Radius"].default_value = (0.08, 0.03, 0.02)
        p.inputs["Subsurface Scale"].default_value = 0.6
    if pancar:
        p.inputs["Emission Color"].default_value = warna(hex_)
        p.inputs["Emission Strength"].default_value = pancar
    return m


def bahan_garis(nama, dasar, aksen, tengah, lebar, sumbu=1, **k):
    m = bahan(nama, dasar, **k)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    koord = nt.nodes.new("ShaderNodeTexCoord")
    pisah = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(koord.outputs["Object"], pisah.inputs[0])
    mutlak = nt.nodes.new("ShaderNodeMath")
    mutlak.operation = "ABSOLUTE"
    nt.links.new(pisah.outputs[sumbu], mutlak.inputs[0])
    beda = nt.nodes.new("ShaderNodeMath")
    beda.operation = "COMPARE"
    beda.inputs[1].default_value = tengah
    beda.inputs[2].default_value = lebar
    nt.links.new(mutlak.outputs[0], beda.inputs[0])
    campur = nt.nodes.new("ShaderNodeMix")
    campur.data_type = "RGBA"
    campur.inputs[6].default_value = warna(dasar)
    campur.inputs[7].default_value = warna(aksen)
    nt.links.new(beda.outputs[0], campur.inputs[0])
    nt.links.new(campur.outputs[2], p.inputs["Base Color"])
    return m


def jala(nama, titik, muka, mat, halus=0, ind=None):
    me = bpy.data.meshes.new(nama)
    me.from_pydata([tuple(v) for v in titik], [], muka)
    for b in mat if isinstance(mat, (list, tuple)) else [mat]:
        me.materials.append(b)
    if ind:
        for f, i in zip(me.polygons, ind):
            f.material_index = i
    for f in me.polygons:
        f.use_smooth = True
    me.update()
    ob = bpy.data.objects.new(nama, me)
    bpy.context.scene.collection.objects.link(ob)
    if halus:
        s = ob.modifiers.new("halus", "SUBSURF")
        s.levels = s.render_levels = halus
    return ob


def bola(nama, pusat, jari, mat, putar=(0, 0, 0), u=32, v=20):
    t, f = [], []
    for j in range(v + 1):
        b = math.pi * j / v
        for i in range(u):
            a = 2 * math.pi * i / u
            t.append((math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b)))
    for j in range(v):
        for i in range(u):
            f.append((j * u + i, (j + 1) * u + i, (j + 1) * u + (i + 1) % u, j * u + (i + 1) % u))
    ob = jala(nama, t, f, mat)
    ob.location, ob.scale, ob.rotation_euler = pusat, jari, putar
    return ob


def kotak(nama, pusat, ukuran, mat, tumpul=0.03, putar=(0, 0, 0)):
    x, y, z = [u / 2 for u in ukuran]
    t = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    ob = jala(nama, t, f, mat)
    b = ob.modifiers.new("tumpul", "BEVEL")
    b.width, b.segments, b.limit_method = tumpul, 4, "NONE"
    ob.location, ob.rotation_euler = pusat, putar
    return ob


def tabung(nama, jalur, jari, mat, seg=16, tutup=True):
    t, f = [], []
    P = [Vector(p) for p in jalur]
    R = jari if isinstance(jari, (list, tuple)) else [jari] * len(P)
    acuan = Vector((0, 0, 1))
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        n = d.cross(acuan if abs(d.z) < 0.95 else Vector((1, 0, 0))).normalized()
        b = d.cross(n)
        for k in range(seg):
            a = 2 * math.pi * k / seg
            t.append(p + (n * math.cos(a) + b * math.sin(a)) * R[i])
    for i in range(len(P) - 1):
        for k in range(seg):
            f.append((i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k))
    if tutup:
        f.append(tuple(range(seg)))
        f.append(tuple((len(P) - 1) * seg + k for k in reversed(range(seg))))
    return jala(nama, t, f, mat)


def donat(nama, pusat, besar, kecil, mat, putar=(0, 0, 0), skala=(1, 1, 1)):
    t, f, U, V = [], [], 40, 12
    for i in range(U):
        a = 2 * math.pi * i / U
        for j in range(V):
            b = 2 * math.pi * j / V
            r = besar + kecil * math.cos(b)
            t.append((r * math.cos(a), r * math.sin(a), kecil * math.sin(b)))
    for i in range(U):
        for j in range(V):
            f.append((i * V + j, ((i + 1) % U) * V + j, ((i + 1) % U) * V + (j + 1) % V, i * V + (j + 1) % V))
    ob = jala(nama, t, f, mat)
    ob.location, ob.rotation_euler, ob.scale = pusat, putar, skala
    return ob


def lambung(nama, irisan, mat, pangkat=3.2, y=0.0, seg=24):
    t, f = [], []
    for x, w, z0, z1 in irisan:
        for k in range(seg):
            a = 2 * math.pi * k / seg
            c, s = math.cos(a), math.sin(a)
            r = (abs(c) ** pangkat + abs(s) ** pangkat) ** (-1 / pangkat)
            t.append((x, y + w * r * c, (z0 + z1) / 2 + (z1 - z0) / 2 * r * s))
    n = len(irisan)
    for i in range(n - 1):
        for k in range(seg):
            f.append((i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k))
    for i, arah in ((0, -1), (n - 1, 1)):
        x, w, z0, z1 = irisan[i]
        t.append((x + arah * 0.012, y, (z0 + z1) / 2))
        for k in range(seg):
            f.append((len(t) - 1, i * seg + k, i * seg + (k + 1) % seg))
    ob = jala(nama, t, f, mat, 2)
    return ob


def bezier(a, b, c, n):
    return [a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t for t in [i / (n - 1) for i in range(n)]]


def titik(az, el, r=1.0, pusat=KEPALA, jari=JARI):
    a, e = math.radians(az), math.radians(el)
    return pusat + Vector((math.cos(e) * math.cos(a) * jari.x, math.cos(e) * math.sin(a) * jari.y, math.sin(e) * jari.z)) * r


def lengkung(simpul, n=16):
    a, b, c = [Vector(v) for v in simpul]
    return [titik(*(a * (1 - t) * (1 - 2 * t) + b * 4 * t * (1 - t) + c * t * (2 * t - 1))) for t in [i / (n - 1) for i in range(n)]]


def helai(p0, p1, p2, lebar, tebal, mat, pusat=KEPALA, n=12, seg=12, pangkal=0.55, jalur=None):
    P = jalur or bezier(Vector(p0), Vector(p1), Vector(p2), n)
    n = len(P)
    t, f = [], []
    for i, p in enumerate(P):
        s = i / (n - 1)
        d = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized()
        q = p - pusat
        q = q - d * q.dot(d)
        q = q.normalized() if q.length > 1e-4 else Vector((0, 0, 1))
        b = d.cross(q)
        g = (pangkal + (1 - pangkal) * math.sin(min(1, s / 0.4) * math.pi / 2)) * (1 - max(0, (s - 0.35) / 0.65) ** 1.7)
        g = max(g, 0.02)
        for k in range(seg):
            a = 2 * math.pi * k / seg
            t.append(p + b * math.cos(a) * lebar * g + q * math.sin(a) * tebal * g)
    for i in range(n - 1):
        for k in range(seg):
            f.append((i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k))
    f.append(tuple(range(seg)))
    f.append(tuple((n - 1) * seg + k for k in reversed(range(seg))))
    return jala("rambut", t, f, mat, 1)


def depan(y, z, lapis):
    q = max(0.02, 1 - (y / JARI.y) ** 2 - (z / JARI.z) ** 2)
    return KEPALA + Vector((JARI.x * math.sqrt(q) + lapis, y, z))


def bulatan(cy, cz, ry, rz, lapis, mat, miring=0.0, atas=None, seg=36, cincin=6):
    t, f = [depan(cy, cz, lapis)], []
    for j in range(1, cincin + 1):
        for k in range(seg):
            a = 2 * math.pi * k / seg
            y, z = ry * math.cos(a) * j / cincin, rz * math.sin(a) * j / cincin
            if atas is not None:
                z = min(z, atas)
            c, s = math.cos(miring), math.sin(miring)
            t.append(depan(cy + y * c - z * s, cz + y * s + z * c, lapis))
    for k in range(seg):
        f.append((0, 1 + k, 1 + (k + 1) % seg))
    for j in range(cincin - 1):
        for k in range(seg):
            a, b = 1 + j * seg, 1 + (j + 1) * seg
            f.append((a + k, b + k, b + (k + 1) % seg, a + (k + 1) % seg))
    return jala("wajah", t, f, mat)


def sapuan(jalur, tebal, lapis, mat, runcing=0.35):
    n = 22
    P = bezier(*[Vector((a, b, 0)) for a, b in jalur], n)
    t, f = [], []
    for i, p in enumerate(P):
        d = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized()
        s = i / (n - 1)
        w = tebal * (runcing + (1 - runcing) * math.sin(math.pi * s) ** 0.6)
        for k in (-1, -0.33, 0.33, 1):
            t.append(depan(p.x - d.y * w * k, p.y + d.x * w * k, lapis))
    for i in range(n - 1):
        for k in range(3):
            f.append((i * 4 + k, i * 4 + k + 1, (i + 1) * 4 + k + 1, (i + 1) * 4 + k))
    return jala("wajah", t, f, mat)


def wajah(id_, t):
    b = {
        "putih": bahan("putih-mata", "#ffffff", 0.35, pancar=0.12),
        "iris": bahan("iris", t["iris"], 0.25),
        "hitam": bahan("pupil", "#140b08", 0.25),
        "kilau": bahan("kilau", "#ffffff", 0.3, pancar=0.9),
        "alis": bahan("alis", t["rambut"], 0.6),
        "pipi": bahan("pipi", "#f79a86", 0.7),
        "mulut": bahan("mulut", "#7d2622", 0.5),
        "lidah": bahan("lidah", "#ef6f6c", 0.5),
        "gigi": bahan("gigi", "#ffffff", 0.4, pancar=0.1),
        "air": bahan("air", "#6cc6ff", 0.15, pancar=0.25),
    }
    for e in EKSPRESI:
        sudah = set(bpy.data.objects)
        raut(id_, t, e, b)
        for o in set(bpy.data.objects) - sudah:
            o.name = f"wajah-{e}"


def raut(id_, t, e, b):
    gadis = id_ in ("kira", "dina")
    tebal = 0.0135 * t["alis"]
    for s in (-1, 1):
        y = s * 0.17
        if e in ("senang",):
            sapuan([(y - s * 0.088, -0.075), (y, 0.095), (y + s * 0.088, -0.075)], 0.019, 0.006, b["hitam"], 0.6)
        else:
            kali = {"kaget": 1.14, "fokus": 0.94}.get(e, 1.0)
            turun = {"sedih": -0.018, "fokus": 0.0}.get(e, 0)
            tutup = {"fokus": 0.052, "sedih": 0.07, "semangat": None}.get(e)
            potong = lambda q: None if tutup is None else tutup + q
            kecil = 0.62 if e == "kaget" else 1.0
            bulatan(y, -0.045, 0.088 * kali, 0.12 * kali, 0.003, b["putih"], atas=potong(0))
            bulatan(y - s * 0.006, -0.05 + turun, 0.071 * kecil, 0.1 * kecil, 0.006, b["iris"], atas=potong(0.004 - turun))
            bulatan(y - s * 0.006, -0.042 + turun, 0.046 * kecil, 0.072 * kecil, 0.009, b["hitam"], atas=potong(-0.004 - turun))
            bulatan(y + 0.027, -0.01 + turun * 1.6, 0.022 * kecil, 0.03 * kecil, 0.012, b["kilau"])
            bulatan(y - 0.025, -0.09 + turun, 0.012, 0.015, 0.012, b["kilau"])
            if e == "fokus":
                sapuan([(y - s * 0.09, -0.012), (y, 0.03), (y + s * 0.098, 0.052)], 0.0165, 0.013, b["hitam"], 0.6)
            elif e == "sedih":
                sapuan([(y - s * 0.09, 0.042), (y, 0.045), (y + s * 0.098, -0.022)], 0.0145, 0.013, b["hitam"], 0.6)
            else:
                q = 0.02 if e == "kaget" else 0
                sapuan([(y - s * 0.09, 0.014 + q), (y, 0.125 + q * 1.6), (y + s * 0.098, 0.006 + q)], 0.0135, 0.013, b["hitam"], 0.5)
        if gadis and e != "senang":
            sapuan([(y + s * 0.082, 0.018), (y + s * 0.105, 0.03), (y + s * 0.128, 0.054)], 0.012, 0.014, b["hitam"], 0.3)
        if e == "fokus" or e == "semangat" or (id_ == "arka" and e == "santai"):
            sapuan([(y - s * 0.092, 0.088), (y - s * 0.01, 0.135), (y + s * 0.1, 0.172)], tebal * 1.25, 0.012, b["alis"], 0.55)
        elif e == "sedih":
            sapuan([(y - s * 0.085, 0.168), (y + s * 0.01, 0.135), (y + s * 0.095, 0.085)], tebal * 1.15, 0.012, b["alis"], 0.5)
        else:
            n = {"kaget": 0.045, "senang": 0.012}.get(e, 0)
            sapuan([(y - s * 0.078, 0.134 + n), (y + s * 0.01, 0.182 + n * 1.3), (y + s * 0.095, 0.138 + n)], tebal, 0.012, b["alis"], 0.45)
        bulatan(s * 0.268, -0.158, 0.052 if e != "senang" else 0.06, 0.031 if e != "senang" else 0.037, 0.002, b["pipi"])
    if e == "senang":
        bulatan(0, -0.165, 0.098, 0.1, 0.004, b["mulut"], atas=0.004)
        bulatan(0, -0.182, 0.078, 0.02, 0.007, b["gigi"], atas=0.012)
        bulatan(0, -0.234, 0.052, 0.026, 0.007, b["lidah"])
    elif e == "semangat":
        bulatan(0, -0.178, 0.1, 0.074, 0.004, b["mulut"], atas=0.004)
        bulatan(0, -0.2, 0.082, 0.026, 0.007, b["gigi"], atas=0.02)
    elif e == "fokus":
        sapuan([(-0.055, -0.212), (0, -0.206), (0.055, -0.212)], 0.0125, 0.005, b["mulut"], 0.5)
    elif e == "kaget":
        bulatan(0, -0.222, 0.044, 0.056, 0.004, b["mulut"])
        bulatan(0, -0.25, 0.026, 0.018, 0.007, b["lidah"])
    elif e == "sedih":
        sapuan([(-0.06, -0.238), (0, -0.182), (0.06, -0.238)], 0.0125, 0.005, b["mulut"], 0.45)
        bulatan(0.222, -0.16, 0.022, 0.032, 0.006, b["air"])
        bulatan(0.222, -0.128, 0.01, 0.022, 0.006, b["air"])
    elif id_ in ("rutu", "dina"):
        bulatan(0, -0.198, 0.068, 0.058, 0.004, b["mulut"], atas=0.006)
        bulatan(0, -0.232, 0.04, 0.02, 0.007, b["lidah"])
    elif id_ == "arka":
        sapuan([(-0.062, -0.205), (0.0, -0.234), (0.078, -0.186)], 0.0125, 0.005, b["mulut"], 0.45)
    else:
        sapuan([(-0.06, -0.196), (0, -0.25), (0.06, -0.196)], 0.0125, 0.005, b["mulut"], 0.45)


def kulit_kepala(mat, dahi, sisi, belakang, tebal=1.075):
    U, V = 96, 30
    t, f = [], []
    halus = lambda x: x * x * (3 - 2 * x)
    for j in range(V + 1):
        for i in range(U):
            az = abs(((360 * i / U + 180) % 360) - 180)
            if az < 48:
                batas = dahi
            elif az < 86:
                batas = dahi + (sisi - dahi) * halus((az - 48) / 38)
            else:
                batas = sisi + (belakang - sisi) * halus(min(1, (az - 86) / 34))
            t.append(titik(360 * i / U, 90 + (batas - 90) * j / V, tebal - (0.07 if j == V else 0.02 if j == V - 1 else 0)))
    for j in range(V):
        for i in range(U):
            f.append((j * U + i, (j + 1) * U + i, (j + 1) * U + (i + 1) % U, j * U + (i + 1) % U))
    return jala("rambut", t, f, mat)


def untai(simpul, lebar, tebal, mat, pangkal=0.55):
    return helai(None, None, None, lebar, tebal, mat, pangkal=pangkal, jalur=lengkung(simpul))


def rambut(id_, t):
    acak = random.Random({"rutu": 7, "arka": 12, "kira": 5, "dina": 9}[id_])
    dasar = warna(t["rambut"])
    nada = []
    for i, k in enumerate((0.82, 1.0, 1.22)):
        m = bahan(f"rambut{i}", t["rambut"], 0.42)
        p = m.node_tree.nodes["Principled BSDF"]
        p.inputs["Base Color"].default_value = [min(1, c * k) for c in dasar[:3]] + [1]
        p.inputs["Coat Weight"].default_value = 0.25
        p.inputs["Coat Roughness"].default_value = 0.3
        nada.append(m)
    pilih = lambda: nada[acak.choice((0, 1, 1, 2))]
    if id_ == "rutu":
        kulit_kepala(nada[0], 30, 2, -38)
        for el0, el1, n, w, r2, geser in ((62, -26, 13, 0.115, 1.17, 14), (72, 6, 12, 0.12, 1.24, -16), (84, 38, 9, 0.115, 1.3, 18)):
            for i in range(n):
                az = 360 * i / n + geser * 0.5
                m = abs(((az + 180) % 360) - 180)
                e1 = el1 + acak.uniform(-5, 5)
                if m < 72:
                    e1 = max(e1, 14 + acak.uniform(-3, 5))
                elif m < 100:
                    e1 = max(e1, -8)
                helai(titik(az - geser, el0, 1.02), titik(az, (el0 + e1) / 2 + 6, 1.26), titik(az + geser, e1, r2), w, 0.052, pilih())
        for az, e, g in ((-40, 9, -12), (-20, 5, -14), (2, 8, -12), (22, 4, 12), (42, 9, 12)):
            helai(titik(az * 0.7, 58, 1.05), titik(az, 40, 1.24), titik(az + g, e, 1.1), 0.092, 0.045, pilih())
        helai(titik(150, 80, 1.05), titik(110, 88, 1.3), titik(40, 78, 1.5), 0.07, 0.04, nada[1])
        helai(titik(200, 78, 1.05), titik(230, 84, 1.28), titik(290, 74, 1.42), 0.07, 0.04, nada[2])
    elif id_ == "arka":
        kulit_kepala(nada[0], 40, 8, -34)
        for i in range(15):
            az = 78 + 204 * i / 14
            untai([(az, 52, 1.05), (az + 3, 10, 1.15), (az + 8, -34 + acak.uniform(-5, 5), 1.12)], 0.11, 0.05, pilih(), 0.4)
        for el0, naik, n, w, r2 in ((14, 14, 10, 0.115, 1.3), (40, 16, 8, 0.125, 1.38), (66, 14, 5, 0.12, 1.42), (88, 0, 1, 0.1, 1.42)):
            for i in range(n):
                az = 360 * (i + (0.5 if el0 == 40 else 0)) / n + acak.uniform(-5, 5)
                m = abs(((az + 180) % 360) - 180)
                if m < 70 and el0 < 34:
                    continue
                r = r2 + acak.uniform(-0.05, 0.04)
                helai(titik(az, el0 - 16, 0.98), titik(az + 5, el0 + naik * 0.5, 1.2), titik(az + 9, el0 + naik * 1.8, r), w, 0.07, pilih(), pangkal=0.6)
        for az, el, r in ((-60, 42, 1.28), (-40, 52, 1.35), (-19, 60, 1.4), (4, 63, 1.44), (26, 60, 1.39), (45, 51, 1.34), (63, 40, 1.27)):
            helai(titik(az * 0.92, 26, 1.0), titik(az, 40, 1.22), titik(az * 0.85 + 9, el, r), 0.092, 0.045, pilih(), pangkal=0.18)
        for s in (-1, 1):
            helai(titik(s * 82, 24, 1.06), titik(s * 80, 4, 1.14), titik(s * 76, -16, 1.05), 0.06, 0.03, nada[1])
    elif id_ == "kira":
        kulit_kepala(nada[1], 36, 4, -30, 1.07)
        for s in (-1, 1):
            for az0, az1, el, w in ((4, 26, 13, 0.1), (6, 48, 6, 0.105), (10, 70, -4, 0.1)):
                helai(titik(s * az0, 74, 1.07), titik(s * az1 * 0.75, 46, 1.2), titik(s * az1, el, 1.1), w, 0.04, pilih())
            untai([(s * 58, 40, 1.03), (s * 78, 0, 1.13), (s * 66, -44, 1.06)], 0.062, 0.035, nada[1], 0.2)
        for az0, el0 in ((12, 74), (48, 62), (78, 42), (102, 16), (124, -10), (150, -26), (178, -24), (204, -12), (228, 4), (252, 22), (282, 44), (318, 66)):
            jauh = abs(az0 - 146) > 70
            untai([(az0, el0, 1.01), ((az0 + 146) / 2, (el0 + 28) / 2 + (16 if jauh else -2), 1.12), (146, 26, 1.12)], 0.12, 0.045, pilih(), 0.25)
        ikat = titik(146, 26, 1.17)
        gelang = bahan("ikat", "#ff4fa8", 0.5)
        donat("aksesori", ikat, 0.078, 0.042, gelang, (0, math.radians(68), math.radians(146)))
        luar = Vector((math.cos(math.radians(146)), math.sin(math.radians(146)), 0))
        tepi = Vector((-luar.y, luar.x, 0))
        P = ikat + luar * 0.04
        for y, dx, dz, w in ((0, 0.24, -0.58, 0.15), (0.085, 0.2, -0.5, 0.115), (-0.085, 0.2, -0.52, 0.115), (0.05, 0.31, -0.42, 0.11), (-0.05, 0.3, -0.45, 0.11)):
            helai(P, P + luar * 0.30 + tepi * y * 1.8 + Vector((0, 0, 0.12)), P + luar * dx + tepi * y * 2 + Vector((0, 0, dz)), w, 0.09, pilih(), pusat=P - luar * 0.2 + Vector((0, 0, -0.3)), n=16)
    else:
        kulit_kepala(nada[0], 34, -6, -44, 1.07)
        for i in range(19):
            az = 62 + 236 * i / 18
            untai([(az, 89, 1.05), (az, 14, 1.17), (az + (7 if az > 180 else -7), -56 + acak.uniform(-4, 4), 1.24)], 0.125, 0.06, pilih(), 0.45)
        for s in (-1, 1):
            untai([(s * 40, 52, 1.09), (s * 68, 8, 1.17), (s * 54, -50, 1.16)], 0.09, 0.045, nada[1])
        for az0, az1, el in ((-16, -54, 12), (-12, -34, 9), (-8, -12, 11), (-2, 12, 12), (6, 34, 10), (14, 54, 12)):
            untai([(az0, 86, 1.04), ((az0 + az1) / 2, 50, 1.12), (az1, el, 1.09)], 0.105, 0.04, pilih(), 0.5)
        pita = bahan("bando", "#ffd21f", 0.35, lapis=0.5)
        t_, f_ = [], []
        for i in range(41):
            a = math.radians(8 + 164 * i / 40)
            for dx, r in ((-0.065, 1.04), (-0.045, 1.255), (0.045, 1.255), (0.065, 1.04)):
                t_.append(KEPALA + Vector((dx + 0.06 * math.sin(a), math.cos(a) * JARI.y * r, math.sin(a) * JARI.z * r)))
        for i in range(40):
            for k in range(3):
                f_.append((i * 4 + k, i * 4 + k + 1, (i + 1) * 4 + k + 1, (i + 1) * 4 + k))
        jala("aksesori", t_, f_, pita, 1)


def pembalap(id_, t):
    kulit = bahan("kulit", "#f6c39b", 0.5, kulit=0.12)
    baju = bahan_garis("baju", t["baju"], t["garis"], 0.0, 0.032, kasar=0.55)
    lengan = bahan("lengan", t["baju"], 0.55)
    putih = bahan("sarung", "#fbfbff", 0.5)
    garis = bahan("garis", t["garis"], 0.5)
    k = bola("kepala", KEPALA, JARI, kulit, u=64, v=40)
    for s in (-1, 1):
        bola("kepala", KEPALA + Vector((-0.02, s * 0.425, -0.05)), (0.05, 0.045, 0.082), kulit)
    bola("kepala", depan(0, -0.115, 0.004), (0.018, 0.024, 0.017), kulit)
    irisan = [(0.34, 0.20, 0.17), (0.48, 0.215, 0.175), (0.62, 0.21, 0.165), (0.72, 0.175, 0.14), (0.79, 0.10, 0.095), (0.83, 0.075, 0.075)]
    tt, ff, seg = [], [], 28
    for z, w, d in irisan:
        for j in range(seg):
            a = 2 * math.pi * j / seg
            tt.append((-0.22 + d * math.cos(a), w * math.sin(a), z))
    for i in range(len(irisan) - 1):
        for j in range(seg):
            ff.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    jala("badan", tt, ff, baju, 1)
    donat("badan", (-0.21, 0, 0.785), 0.098, 0.03, garis)
    for s in (-1, 1):
        jalur = bezier(Vector((-0.23, s * 0.185, 0.70)), Vector((-0.03, s * 0.36, 0.56)), Vector((0.17, s * 0.15, 0.655)), 12)
        tabung("lengan", jalur, [0.082 - 0.002 * i for i in range(12)], lengan)
        bola("lengan", (-0.23, s * 0.185, 0.70), (0.085, 0.085, 0.08), lengan)
        tabung("lengan", jalur[8:11], 0.07, garis)
        bola("lengan", (0.195, s * 0.14, 0.665), (0.068, 0.062, 0.062), putih)
    wajah(id_, t)
    rambut(id_, t)


def kart(t):
    cat = bahan_garis("cat", t["badan"], t["aksen"], 0.0, 0.07, kasar=0.28, lapis=0.8)
    polos = bahan("polos", t["badan"], 0.28, lapis=0.8)
    aksen = bahan("aksen", t["aksen"], 0.3, lapis=0.6)
    gelap = bahan("gelap", "#262833", 0.5)
    hitam = bahan("jok", "#17181f", 0.6)
    krom = bahan("krom", "#d5dae4", 0.2, logam=0.85)
    lampu = bahan("lampu", "#e9fbff", 0.2, pancar=2.2)
    rem = bahan("rem", "#ff2a22", 0.3, pancar=1.6)
    lambung("lantai", [(-0.80, 0.30, 0.10, 0.17), (-0.4, 0.40, 0.10, 0.17), (0.4, 0.42, 0.10, 0.17), (0.80, 0.26, 0.10, 0.17)], gelap)
    lambung("hidung", [(-0.46, 0.27, 0.15, 0.44), (-0.2, 0.31, 0.14, 0.47), (0.08, 0.31, 0.14, 0.50), (0.26, 0.29, 0.14, 0.55), (0.46, 0.255, 0.14, 0.50), (0.68, 0.215, 0.14, 0.41), (0.88, 0.175, 0.14, 0.32), (1.0, 0.13, 0.145, 0.255)], cat, 2.8)
    donat("kokpit", (-0.17, 0, 0.485), 0.27, 0.035, hitam, skala=(1.1, 0.96, 1))
    kotak("jok", (-0.445, 0, 0.60), (0.11, 0.42, 0.36), hitam, 0.05, (0, math.radians(-12), 0))
    kotak("jok", (-0.40, 0, 0.62), (0.05, 0.20, 0.30), aksen, 0.02, (0, math.radians(-12), 0))
    for s in (-1, 1):
        lambung("sayap-samping", [(-0.31, 0.09, 0.13, 0.33), (-0.2, 0.135, 0.12, 0.37), (0.08, 0.14, 0.12, 0.36), (0.24, 0.11, 0.12, 0.31), (0.33, 0.06, 0.13, 0.24)], polos, 3.0, s * 0.41)
        kotak("sayap-samping", (-0.02, s * 0.548, 0.235), (0.40, 0.016, 0.055), aksen, 0.007)
        bola("lampu", (0.76, s * 0.185, 0.315), (0.085, 0.058, 0.05), gelap, (0, math.radians(20), s * math.radians(14)))
        bola("lampu", (0.79, s * 0.187, 0.322), (0.068, 0.044, 0.038), lampu, (0, math.radians(20), s * math.radians(14)))
        tabung("knalpot", [(-0.70, s * 0.14, 0.33), (-0.80, s * 0.14, 0.345), (-0.93, s * 0.14, 0.37)], [0.06, 0.062, 0.072], krom, 24)
        tabung("knalpot", [(-0.925, s * 0.14, 0.369), (-0.934, s * 0.14, 0.371)], 0.052, hitam, 24)
        kotak("rem", (-0.828, s * 0.27, 0.40), (0.03, 0.13, 0.055), rem, 0.013)
        kotak("sayap", (-0.76, s * 0.25, 0.60), (0.07, 0.03, 0.26), gelap, 0.01, (0, math.radians(-14), 0))
        kotak("sayap", (-0.80, s * 0.505, 0.735), (0.29, 0.035, 0.17), aksen, 0.016)
        kotak("bemper", (0.95, s * 0.465, 0.165), (0.22, 0.05, 0.11), aksen, 0.02)
        for x in (0.63, -0.62):
            tabung("poros", [(x, s * 0.1, 0.27), (x, s * 0.5, 0.27)], 0.035, gelap)
            tabung("poros", [(x - 0.1, s * 0.18, 0.33), (x, s * 0.42, 0.28)], 0.022, krom)
    lambung("mesin", [(-0.80, 0.29, 0.20, 0.46), (-0.72, 0.31, 0.19, 0.50), (-0.52, 0.29, 0.18, 0.52), (-0.42, 0.24, 0.18, 0.48)], polos, 3.4)
    kotak("sayap", (-0.80, 0, 0.745), (0.25, 1.0, 0.045), polos, 0.02, (0, math.radians(8), 0))
    kotak("sayap", (-0.80, 0, 0.752), (0.254, 0.26, 0.046), aksen, 0.02, (0, math.radians(8), 0))
    kotak("bemper", (0.97, 0, 0.135), (0.19, 0.92, 0.05), gelap, 0.022)
    kotak("bemper", (-0.86, 0, 0.21), (0.08, 0.62, 0.09), gelap, 0.03)
    donat("setir", (0.215, 0, 0.665), 0.135, 0.022, hitam, (0, math.radians(-62), 0))
    tabung("setir", [(0.22, 0, 0.66), (0.33, 0, 0.53)], 0.022, gelap)
    bola("setir", (0.205, 0, 0.67), (0.03, 0.04, 0.04), aksen)


def roda():
    ban = bahan("ban", "#23242c", 0.75)
    kembang = bahan("kembang", "#565968", 0.7)
    pelek = bahan("pelek", "#f1f4fa", 0.25, logam=0.25, lapis=0.6)
    dalam = bahan("dalam", "#3a3d4a", 0.6)
    poros = bahan("tutup", "#ffc61a", 0.3, lapis=0.5)
    hasil = []
    for x, y, r, w in RODA:
        s = 1 if y > 0 else -1
        induk = bpy.data.objects.new("roda", None)
        bpy.context.scene.collection.objects.link(induk)
        induk.location = (x, y, r)
        U, isi, muka, ind = 144, [], [], []
        h = w / 2
        profil = [(-h * 0.86, 0.62), (-h, 0.74), (-h * 0.97, 0.88), (-h * 0.82, 0.965)] + [(h * q, 1.0) for q in (-0.66, -0.5, -0.33, -0.17, 0, 0.17, 0.33, 0.5, 0.66)] + [(h * 0.82, 0.965), (h * 0.97, 0.88), (h, 0.74), (h * 0.86, 0.62)]
        V = len(profil)
        petak = U // JERUJI
        blok = lambda i: i % petak < petak * 0.46
        for i in range(U):
            for q, k in profil:
                a = 2 * math.pi * (i / U - min(abs(q) / h, 0.83) * 0.45 / JERUJI)
                m = k * r + (0.014 if abs(q) <= h * 0.83 and blok(i) else 0)
                isi.append((m * math.sin(a), q, m * math.cos(a)))
        for i in range(U):
            for j in range(V - 1):
                muka.append((i * V + j, i * V + j + 1, ((i + 1) % U) * V + j + 1, ((i + 1) % U) * V + j))
                ind.append(1 if abs(profil[j][0] + profil[j + 1][0]) / 2 / h < 0.84 and blok(i) and blok(i + 1) else 0)
        bagian = [jala("roda", isi, muka, [ban, kembang], 0, ind)]
        luar = s * h
        bagian.append(tabung("roda", [(0, luar * 0.45, 0), (0, luar * 0.50, 0)], r * 0.66, dalam, 40))
        bagian.append(tabung("roda", [(0, -luar * 0.8, 0), (0, -luar * 0.75, 0)], r * 0.66, dalam, 40))
        bagian.append(donat("roda", (0, luar * 0.88, 0), r * 0.61, r * 0.075, pelek, (math.radians(90), 0, 0)))
        for k in range(JERUJI):
            a = 2 * math.pi * k / JERUJI
            bagian.append(kotak("roda", (math.sin(a) * r * 0.34, luar * 0.8, math.cos(a) * r * 0.34), (r * 0.17, w * 0.12, r * 0.52), pelek, r * 0.05, (0, a, 0)))
        bagian.append(bola("roda", (0, luar * 0.86, 0), (r * 0.17, w * 0.1, r * 0.17), poros))
        for b in bagian:
            b.parent = induk
        hasil.append(induk)
    return hasil


def kosongkan():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.preferences.addon_enable(module="cycles")


def bangun(id_):
    kosongkan()
    t = TOKOH[id_]
    kart(t)
    pembalap(id_, t)
    r = roda()
    pusat = bpy.data.objects.new("pusat", None)
    bpy.context.scene.collection.objects.link(pusat)
    leher = bpy.data.objects.new("leher", None)
    bpy.context.scene.collection.objects.link(leher)
    putar = Matrix.Translation(LEHER) @ Matrix.Rotation(math.radians(-DONGAK), 4, "Y") @ Matrix.Translation(-LEHER)
    leher.matrix_world = putar
    for o in list(bpy.data.objects):
        if o in (pusat, leher) or o.parent is not None:
            continue
        o.parent = leher if o.name.startswith(("rambut", "wajah", "aksesori", "kepala")) else pusat
    leher.parent = pusat
    return pusat, r
