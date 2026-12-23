import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bentuk import *
import murid, panggung, buat, wajah, rangka
res = int(os.environ.get('RES', '420'))
az = float(os.environ.get('AZ', '38'))
for n in os.environ['MURID'].split(','):
    panggung.bersih()
    d, k = buat.bangun(n, 3)
    rig, T = rangka.bangun(d, k)
    panggung.studio(False, int(os.environ.get('SAMPEL', '16')))
    kep = bpy.data.objects['Kepala']
    muka = {}
    for e in {p.get('ekspresi', 'santai') for p in rangka.POSE.values()}:
        rig.data.pose_position = 'REST'
        lama = [bpy.data.objects.get(q) for q in ('Mata_L', 'Mata_R', 'Alis_L', 'Alis_R', 'Mulut')]
        for q in lama:
            if q:
                bpy.data.objects.remove(q, do_unlink=True)
        wajah.bangun(k, kep, e)
        muka[e] = []
        for q in ('Mata_L', 'Mata_R', 'Alis_L', 'Alis_R', 'Mulut'):
            o = bpy.data.objects[q]
            o.name = q + '_' + e
            g = o.vertex_groups.new(name='Head')
            g.add(range(len(o.data.vertices)), 1.0, 'REPLACE')
            o.modifiers.new('Rangka', 'ARMATURE').object = rig
            o.parent = rig
            muka[e].append(o)
    rig.data.pose_position = 'POSE'
    for p in os.environ.get('POSE', ','.join(rangka.POSE)).split(','):
        P = rangka.pose(rig, d, p)
        for e, os_ in muka.items():
            for o in os_:
                o.hide_render = e != P.get('ekspresi', 'santai')
        t = d['j']['kepala'] + 0.45 * k.s
        panggung.potret(OUT + f'p_{n}_{p}.png', az, 6, (0, 0, 1.2), 2.8, (res, int(res * 1.4)))
    print('SELESAI', n)
