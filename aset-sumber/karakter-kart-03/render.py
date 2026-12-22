import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import model

ARAH = 16
FASE = 4
BINGKAI = 192
SKALA = 82
POROS_Y = 142
ELEVASI = math.radians(30)


def panggung(lebar, skala_px, poros, elevasi, kali=2, contoh=40):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = contoh
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = lebar * kali
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    dunia = bpy.data.worlds.new("dunia")
    dunia.use_nodes = True
    dunia.node_tree.nodes["Background"].inputs[0].default_value = (0.80, 0.88, 1.0, 1)
    dunia.node_tree.nodes["Background"].inputs[1].default_value = 0.62
    s.world = dunia
    kam = bpy.data.cameras.new("kamera")
    kam.type = "ORTHO"
    kam.ortho_scale = lebar / skala_px
    ob = bpy.data.objects.new("kamera", kam)
    s.collection.objects.link(ob)
    s.camera = ob
    arah = Vector((0, -math.cos(elevasi), math.sin(elevasi)))
    atas = Vector((0, math.sin(elevasi), math.cos(elevasi)))
    sasaran = atas * ((poros - lebar / 2) / skala_px)
    ob.location = sasaran + arah * 12
    ob.rotation_euler = (math.radians(90) - elevasi, 0, 0)
    for nama, sudut, kuat, warna, lunak in (("utama", (42, 0, -34), 3.0, (1, 0.96, 0.9), 0.35), ("isi", (58, 0, 48), 1.05, (0.85, 0.92, 1), 0.9), ("tepi", (-52, 0, 160), 1.5, (0.9, 0.96, 1), 0.4)):
        l = bpy.data.lights.new(nama, "SUN")
        l.energy, l.color, l.angle = kuat, warna, lunak
        o = bpy.data.objects.new(nama, l)
        o.rotation_euler = [math.radians(a) for a in sudut]
        s.collection.objects.link(o)


def hadap(i, elevasi=ELEVASI):
    a = 2 * math.pi * i / ARAH
    return math.atan2(-math.sin(a) / math.sin(elevasi), math.cos(a))


def simpan(berkas):
    bpy.context.scene.render.filepath = berkas
    bpy.ops.render.render(write_still=True)


def pilih(mode, raut="santai"):
    kepala = ("rambut", "aksesori", "kepala")
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        o.is_holdout = False
        if o.name.startswith("wajah"):
            o.hide_render = mode == "roda" or not o.name.startswith(f"wajah-{raut}")
        elif mode == "roda":
            o.hide_render = o.name.startswith(("rambut", "aksesori"))
            o.is_holdout = not o.name.startswith("roda")
        elif mode == "muka":
            o.hide_render = False
            o.is_holdout = not o.name.startswith("kepala")
        else:
            o.hide_render = mode == "kepala" and not o.name.startswith(kepala)


def main():
    tugas, keluar = sys.argv[1], sys.argv[2]
    daftar = [int(v) for v in sys.argv[3].split(",")] if len(sys.argv) > 3 else range(ARAH)
    os.makedirs(keluar, exist_ok=True)
    jenis, _, id_ = tugas.partition("-")
    pusat, roda = model.bangun(id_ or "rutu")
    if jenis == "potret":
        e = math.radians(10)
        pusat.rotation_euler = (0, 0, math.radians(-90))
        panggung(200, 100, 184, e, 3, 40)
        pilih("semua")
        simpan(f"{keluar}/{id_}-potret.png")
        kam = bpy.context.scene.camera
        kam.data.ortho_scale = 1.45
        kam.location = Vector((0, 0, model.KEPALA.z)) + Vector((0, -math.cos(e), math.sin(e))) * 12
        for raut in model.EKSPRESI:
            pilih("kepala", raut)
            simpan(f"{keluar}/{id_}-tokoh-{raut}.png")
        return
    panggung(BINGKAI, SKALA, POROS_Y, ELEVASI)
    if jenis == "roda":
        pilih("roda")
        for f in range(FASE):
            for r in roda:
                r.rotation_euler = (0, 2 * math.pi / model.JERUJI * f / FASE, 0)
            for i in daftar:
                pusat.rotation_euler = (0, 0, hadap(i))
                simpan(f"{keluar}/roda-{f}-{i:02d}.png")
    elif jenis == "muka":
        for raut in model.EKSPRESI[1:]:
            pilih("muka", raut)
            for i in [i for i in daftar if i <= 8]:
                pusat.rotation_euler = (0, 0, hadap(i))
                simpan(f"{keluar}/{id_}-muka-{raut}-{i}.png")
    else:
        pilih("semua")
        for i in daftar:
            pusat.rotation_euler = (0, 0, hadap(i))
            simpan(f"{keluar}/{id_}-{i:02d}.png")


main()
