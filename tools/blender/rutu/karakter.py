import os
VIEWS = (('front', 180, 8), ('rear', -35, 22), ('f34', 140, 16), ('side', 90, 8))
CAM = dict(dist=6.6, target=(0, 0.0, 0.95), lens=80)
KAR = {
 'pink': dict(body='E2479C', second='3B4CB5', stripe='F7F4FA', accent='F2C230', rim='E83FA6', badge='F7F4FA', letter='E2479C',
              tie='5B8BE0', bottom='2F58B5', hair='3A2820', hairstyle='ponytail', mouth='open', brow='soft', scrunchie='D7261E'),
 'merah': dict(body='F2F2F5', second='D2232C', stripe='1F2026', accent='D2232C', rim='F0B020', badge='F7F7F7', letter='1F2026',
               tie='27378A', bottom='2C4796', hair='1C1818', hairstyle='quiff', mouth='smirk', brow='thick'),
 'biru': dict(body='2D5FD0', second='F5C21B', stripe='D8322A', accent='F5C21B', rim='F0B020', badge='F7F7F7', letter='2D5FD0',
              tie='D8322A', bottom='B8282A', hair='4A2E1E', hairstyle='messy', mouth='open', brow='soft'),
 'biru_p': dict(body='2D5FD0', second='F5C21B', stripe='D8322A', accent='F5C21B', rim='F0B020', badge='F7F7F7', letter='2D5FD0',
                tie='D8322A', bottom='B8282A', hair='2E1D16', hairstyle='kuncir', mouth='open', brow='soft', scrunchie='F5C21B', lentik=True),
 'pink_l': dict(body='E2479C', second='3B4CB5', stripe='F7F4FA', accent='F2C230', rim='E83FA6', badge='F7F4FA', letter='E2479C',
                tie='5B8BE0', bottom='2F58B5', hair='2A1D18', hairstyle='samping', mouth='open', brow='soft'),
 'merah_p': dict(body='F2F2F5', second='D2232C', stripe='1F2026', accent='D2232C', rim='F0B020', badge='F7F7F7', letter='1F2026',
                 tie='27378A', bottom='2C4796', hair='1C1818', hairstyle='panjang', mouth='smirk', brow='soft', scrunchie='D2232C', lentik=True),
}
KAR['pink']['lentik'] = True
KAR['merah'].update(sipit=0.82, tanpa_rona=True)
KAR['merah_p'].update(sipit=0.92)
DASAR = {'biru_p': 'biru', 'pink_l': 'pink', 'merah_p': 'merah'}
def nama():
    return os.environ.get('RUTU_KARAKTER', 'pink')

WARNA = {
 'pink': dict(body='E2479C', spine='3B4CB5', spine_stripe='F7F4FA', fender='E2479C', splitter='F2C230', sidepod='E2479C', band='3B4CB5',
              tail='E2479C', wing='E2479C', plate='E2479C', plate_band='F2C230', rim='E83FA6', letter='E2479C', badge='F7F4FA'),
 'merah': dict(body='F2F2F5', spine='D2232C', spine_stripe='F2F2F5', fender='26262C', splitter='D2232C', sidepod='F2F2F5', band='D2232C',
               tail='D2232C', wing='D2232C', plate='F2F2F5', plate_band='D2232C', rim='F0B020', letter='1F2026', badge='F7F7F7'),
 'biru': dict(body='2D5FD0', spine='F5C21B', spine_stripe='D8322A', fender='2D5FD0', splitter='F5C21B', sidepod='2D5FD0', band='F5C21B',
              tail='2D5FD0', wing='2D5FD0', plate='F5C21B', plate_band='2D5FD0', rim='F0B020', letter='2D5FD0', badge='F7F7F7'),
}
for _k, _d in DASAR.items():
    WARNA[_k] = WARNA[_d]
