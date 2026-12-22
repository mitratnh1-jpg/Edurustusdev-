import bpy, math, bmesh, random, os
from mathutils import Vector

random.seed(7)
TRANSPARENT = [False]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out') + '/'
os.makedirs(OUT, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'BLENDER_EEVEE'
    s.unit_settings.system = 'METRIC'

def col(name):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    return c

def link(o, cname):
    for c in list(o.users_collection):
        c.objects.unlink(o)
    col(cname).objects.link(o)
    return o

def mat(name, rgb, rough=0.5, metal=0.0, emit=None):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = 2.0
    return m

def hexc(h):
    h = h.lstrip('#')
    r, g, b = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b))

def finish(o, name, m, cname):
    o.name = name
    o.data.name = name
    if m is not None:
        o.data.materials.clear()
        o.data.materials.append(m)
    link(o, cname)
    return o

def box(name, size, loc, m=None, cname='COL_Kart', rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return finish(o, name, m, cname)

def cyl(name, r, depth, loc, rot, m=None, verts=24, cname='COL_Kart'):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts, location=loc, rotation=rot)
    return finish(bpy.context.active_object, name, m, cname)

def sphere(name, r, loc, scale=(1, 1, 1), m=None, seg=24, cname='COL_Driver'):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=seg // 2, location=loc)
    o = bpy.context.active_object
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    return finish(o, name, m, cname)

def bevel(o, w=0.02, seg=3, angle=40):
    md = o.modifiers.new('Bevel', 'BEVEL')
    md.width = w
    md.segments = seg
    md.limit_method = 'ANGLE'
    md.angle_limit = math.radians(angle)
    return md

def smooth(o, angle=40):
    for p in o.data.polygons:
        p.use_smooth = True
    try:
        md = o.modifiers.new('WN', 'WEIGHTED_NORMAL')
        md.keep_sharp = True
    except Exception:
        pass

def apply_mods(o):
    bpy.context.view_layer.objects.active = o
    for md in list(o.modifiers):
        try:
            bpy.ops.object.modifier_apply(modifier=md.name)
        except Exception as e:
            print('modifier fail', o.name, md.name, e)

def world_light(strength=1.0):
    w = bpy.data.worlds.new('W')
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.62, 0.6, 0.6, 1)
    bg.inputs['Strength'].default_value = strength
    bpy.context.scene.world = w
    def sun(name, e, rot, color):
        l = bpy.data.lights.new(name, 'SUN')
        l.energy = e
        l.color = color
        o = bpy.data.objects.new(name, l)
        o.rotation_euler = [math.radians(a) for a in rot]
        bpy.context.scene.collection.objects.link(o)
    sun('LGT_Key', 3.0, (50, 0, 35), (1.0, 0.95, 0.88))
    sun('LGT_Fill', 1.0, (60, 0, -120), (0.85, 0.9, 1.0))
    sun('LGT_Rim', 1.5, (120, 0, 180), (1, 1, 1))

def shoot(name, az, el=12, dist=5.2, target=(0, 0.1, 0.75), lens=55, res=(627, 587)):
    pilih = os.environ.get('RUTU_LIHAT')
    if pilih is not None and not name.endswith(tuple(pilih.split(','))):
        return
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = res
    s.render.film_transparent = TRANSPARENT[0]
    cam = bpy.data.objects.get('CAM') or bpy.data.objects.new('CAM', bpy.data.cameras.new('CAM'))
    if cam.name not in s.collection.objects:
        s.collection.objects.link(cam)
    cam.data.lens = lens
    a, e = math.radians(az), math.radians(el)
    t = Vector(target)
    cam.location = t + Vector((dist * math.sin(a) * math.cos(e), dist * math.cos(a) * math.cos(e), dist * math.sin(e)))
    d = t - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    s.camera = cam
    s.render.filepath = OUT + name + '.png'
    bpy.ops.render.render(write_still=True)

def shape_verts(o, fn):
    bm = bmesh.new(); bm.from_mesh(o.data)
    for v in bm.verts:
        v.co = Vector(fn(v.co.copy()))
    bm.to_mesh(o.data); bm.free()

def sub(o, lv=2):
    m = o.modifiers.new('Sub', 'SUBSURF'); m.levels = lv; m.render_levels = lv
    for p in o.data.polygons: p.use_smooth = True

def rbox(name, size, loc, m, fn=None, w=0.07, cname='COL_Kart', lv=2, rot=(0, 0, 0), cuts=3):
    o = box(name, size, loc, m, cname, rot)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    bm.to_mesh(o.data); bm.free()
    if fn:
        mw = o.matrix_world.copy(); inv = mw.inverted()
        shape_verts(o, lambda c: inv @ Vector(fn(mw @ c)))
    if w: bevel(o, w, 3, 30)
    if lv: sub(o, lv)
    return o

def tubev(name, pts, r, m, cname='COL_Kart', radii=None, res=10):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for i, (bp, p) in enumerate(zip(sp.bezier_points, pts)):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
        if radii: bp.radius = radii[i]
    cu.bevel_depth = r; cu.bevel_resolution = 4; cu.resolution_u = res; cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object; o.name = name; o.data.materials.append(m); link(o, cname)
    for p in o.data.polygons: p.use_smooth = True
    return o

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers):
            try: bpy.ops.object.modifier_apply(modifier=md.name)
            except Exception: o.modifiers.remove(md)
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = name; o.data.name = name
    return o

def remesh(o, vs, smooth_iter=8, fac=0.6):
    md = o.modifiers.new('R', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = vs
    md2 = o.modifiers.new('S', 'CORRECTIVE_SMOOTH'); md2.iterations = smooth_iter; md2.factor = fac; md2.use_only_smooth = True
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier='R'); bpy.ops.object.modifier_apply(modifier='S')
    for p in o.data.polygons: p.use_smooth = True

def boolean(o, cutter, op='DIFFERENCE'):
    md = o.modifiers.new('Bool', 'BOOLEAN'); md.operation = op; md.object = cutter; md.solver = 'EXACT'
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_move_to_index(modifier='Bool', index=0)
    bpy.ops.object.modifier_apply(modifier='Bool')
    bpy.data.objects.remove(cutter, do_unlink=True)
