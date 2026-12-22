import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rlib import *
import bentuk
reset()
bentuk.semua()
b = bahan_batu()
KASAR = {'dinding': 0.026, 'relung': 0.02, 'atap': 0.02, 'kendi': 0.02}
for k in list(KEL):
    kikis(wujudkan(k, KASAR.get(k, 0.016), 1 if k in KASAR else 2, b))
panggung('r5')
s = bpy.context.scene
bpy.data.objects['c'].location = (0, -10, H / U / 2)
s.render.resolution_x, s.render.resolution_y = 2048, int(2048 * H / W)
s.cycles.samples = 48
v = s.view_layers[0]
v.use_pass_normal = v.use_pass_z = v.use_pass_ambient_occlusion = True
s.world.light_settings.distance = 0.9
s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'
s.render.image_settings.color_depth = '32'
s.render.filepath = os.path.join(OUT, 'panggang.exr')
bpy.ops.render.render(write_still=True)
i = bpy.data.images.load(s.render.filepath)
s.use_nodes = True
t = s.node_tree
t.nodes.clear()
r = t.nodes.new('CompositorNodeRLayers')
f = t.nodes.new('CompositorNodeOutputFile')
f.base_path = OUT
f.format.file_format = 'OPEN_EXR'
f.format.color_depth = '32'
f.file_slots.clear()
for n in ('Normal', 'Depth', 'AO'):
    f.file_slots.new('p_' + n)
    t.links.new(r.outputs[n], f.inputs['p_' + n])
bpy.ops.render.render()
d = {}
for n in ('Normal', 'Depth', 'AO'):
    g = bpy.data.images.load(os.path.join(OUT, 'p_%s0001.exr' % n))
    g.colorspace_settings.name = 'Non-Color'
    a = np.empty(g.size[0] * g.size[1] * 4, dtype=np.float32)
    g.pixels.foreach_get(a)
    d[n] = a.reshape(g.size[1], g.size[0], 4)[::-1, :, :3]
np.savez_compressed(os.path.join(OUT, 'panggang.npz'), **d)
