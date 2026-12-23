from bentuk import *


def bersih():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def studio(cycles=False, sampel=32):
    s = bpy.context.scene
    if cycles:
        s.render.engine = 'CYCLES'
        s.cycles.device = 'CPU'
        s.cycles.samples = sampel
        s.cycles.use_denoising = True
        s.cycles.max_bounces = 5
    else:
        s.render.engine = 'BLENDER_EEVEE'
        e = s.eevee
        e.taa_render_samples = sampel
        e.use_gtao = True
        e.gtao_distance = 0.25
        e.use_soft_shadows = True
        e.shadow_cascade_size = '2048'
        e.shadow_cube_size = '1024'
    s.view_settings.view_transform = 'Standard'
    s.view_settings.look = 'Medium High Contrast' if False else 'None'
    s.view_settings.exposure = -0.35
    w = bpy.data.worlds.new('W')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.70, 0.78, 0.86, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.55
    s.world = w
    s.render.film_transparent = True


def lampu(az):
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o, do_unlink=True)
    for nama, sudut, tinggi, jarak, ukuran, daya, warna in (('Kunci', az - 38, 42, 5, 2.6, 290, (1, 0.95, 0.89)), ('Isi', az + 50, 18, 5, 3.5, 110, (0.86, 0.93, 1)), ('Tepi', az + 160, 45, 4.5, 1.8, 130, (1, 0.98, 0.95))):
        l = bpy.data.lights.new(nama, 'AREA')
        l.energy, l.color, l.size = daya, warna, ukuran
        o = bpy.data.objects.new(nama, l)
        a, e = math.radians(sudut), math.radians(tinggi)
        t = V((0, 0, 1.1))
        o.location = t + V((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * jarak
        o.rotation_euler = (t - o.location).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.scene.collection.objects.link(o)


def potret(berkas, az, el, sasaran, tinggi, res):
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = res
    c = bpy.data.objects.get('CAM')
    if not c:
        c = bpy.data.objects.new('CAM', bpy.data.cameras.new('CAM'))
        s.collection.objects.link(c)
    c.data.lens = 85
    c.data.sensor_fit = 'VERTICAL'
    c.data.sensor_height = 24
    jarak = tinggi / 2 / math.tan(math.atan(12 / 85))
    a, e = math.radians(az), math.radians(el)
    t = V(sasaran)
    c.location = t + V((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * jarak
    c.rotation_euler = (t - c.location).to_track_quat('-Z', 'Y').to_euler()
    s.camera = c
    lampu(az)
    s.render.filepath = berkas
    bpy.ops.render.render(write_still=True)


SUDUT = {'depan': (0, 5), 'tigaper4': (38, 7), 'samping': (90, 4), 'belakang': (180, 6), 'belakang34': (145, 8)}
