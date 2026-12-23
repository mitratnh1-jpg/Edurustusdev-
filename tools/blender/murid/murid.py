JENJANG = {
    'sd': dict(pinggul=0.47, bahu=0.89, kepala=1.40, skala=1.0, bawah='C4242B', dasi='C4242B', panjang_dasi=0.27),
    'smp': dict(pinggul=0.68, bahu=1.18, kepala=1.665, skala=0.93, bawah='1F3672', dasi='1F3672', panjang_dasi=0.33),
    'sma': dict(pinggul=0.90, bahu=1.45, kepala=1.90, skala=0.88, bawah='7F8691', dasi='6B727D', panjang_dasi=0.38),
}
MURID = {
    'rutu': dict(nama='RUTU', jenjang='sd', jenis='l', kulit='E9B78F', rambut='3A241A', ujung='6B4430', gaya='jabrik', tas='2F62C9', aksen='F2B632', sepatu='23262F', bahu=0.232, dada=0.175, bawahan='pendek'),
    'tari': dict(nama='TARI', jenjang='sd', jenis='p', kulit='F0C5A0', rambut='2E1B15', ujung='5A392B', gaya='kuncir', tas='E9A72B', aksen='F2B632', sepatu='23262F', bahu=0.205, dada=0.158, bawahan='rok'),
    'bayu': dict(nama='BAYU', jenjang='smp', jenis='l', kulit='D8A276', rambut='241712', ujung='4E3328', gaya='samping', tas='2B8C7A', aksen='35B39A', sepatu='23262F', bahu=0.265, dada=0.19, bawahan='selutut'),
    'kira': dict(nama='KIRA', jenjang='smp', jenis='p', kulit='EDC09A', rambut='33201A', ujung='6A4534', gaya='ekor', tas='D9488A', aksen='E8579A', sepatu='23262F', bahu=0.226, dada=0.165, bawahan='rok'),
    'arka': dict(nama='ARKA', jenjang='sma', jenis='l', kulit='C68F64', rambut='17110F', ujung='3A2C27', gaya='tekstur', tas='3A3F4B', aksen='D2412F', sepatu='1D2027', bahu=0.29, dada=0.2, bawahan='panjang'),
    'laras': dict(nama='LARAS', jenjang='sma', jenis='p', kulit='E2AE85', rambut='1B1312', ujung='43302A', gaya='panjang', tas='8A4B2E', aksen='D2412F', sepatu='1D2027', bahu=0.248, dada=0.178, bawahan='rok'),
    'dina': dict(nama='DINA', jenjang='smp', jenis='p', kulit='D9A67C', rambut='1E1412', ujung='46302A', gaya='bob', tas='3F9E4D', aksen='7CC242', sepatu='23262F', bahu=0.226, dada=0.165, bawahan='rok'),
}
URUT = ['rutu', 'tari', 'bayu', 'kira', 'arka', 'laras']
KERUDUNG = ['tari_k', 'kira_k', 'laras_k']
PESAING = ['dina']


RAMBUT = {'b': 'bob'}


def data(nama):
    asal, _, opsi = nama.partition('_')
    d = dict(MURID[asal])
    d['kode'] = asal
    d['kerudung'] = opsi == 'k'
    d['gaya'] = RAMBUT.get(opsi, d['gaya'])
    d['selempang'] = asal == 'laras'
    d['j'] = JENJANG[d['jenjang']]
    d['p'] = d['jenis'] == 'p'
    return d
