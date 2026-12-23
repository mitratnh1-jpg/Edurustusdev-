import os, sys
D = os.path.dirname(os.path.abspath(__file__)) + '/out/'
N = {'rutu': ('RUTU', 'SD, laki-laki'), 'tari': ('TARI', 'SD, perempuan'), 'bayu': ('BAYU', 'SMP, laki-laki'), 'kira': ('KIRA', 'SMP, perempuan'), 'arka': ('ARKA', 'SMA, laki-laki'), 'laras': ('LARAS', 'SMA, perempuan')}
S = [('depan', 'Depan'), ('tigaper4', '3/4'), ('samping', 'Samping'), ('belakang', 'Belakang')]
E = [('santai', 'Santai'), ('senang', 'Senang'), ('terkejut', 'Terkejut'), ('fokus', 'Fokus'), ('sedih', 'Sedih'), ('semangat', 'Semangat')]
P = [('menoleh', 'Menoleh'), ('membungkuk', 'Membungkuk'), ('melompat', 'Melompat'), ('berlari', 'Berlari'), ('duduk', 'Duduk'), ('benturan', 'Terkena benturan')]


def g(f, k=''):
    return f'<img class="{k}" src="file://{D}{f}.png">'


def kartu(n, judul, ket):
    return f'<div class="kartu"><h3>{judul}<span>{ket}</span></h3><div class="empat">' + ''.join(f'<figure>{g(f"lembar/{n}_{s}")}<figcaption>{t}</figcaption></figure>' for s, t in S) + '</div></div>'


def deret(isi, kelas):
    return f'<div class="deret {kelas}">' + ''.join(f'<figure>{a}<figcaption>{b}</figcaption></figure>' for a, b in isi) + '</div>'


R = [('rutu', 'Jabrik'), ('bayu', 'Belah samping'), ('arka', 'Tekstur atas'), ('tari', 'Kuncir dua'), ('kira', 'Ekor kuda'), ('laras', 'Panjang'), ('kira_b', 'Bob'), ('tari_k', 'Berkerudung')]
U = ['rutu', 'tari', 'tari_k', 'bayu', 'kira', 'kira_k', 'arka', 'laras', 'laras_k']
h = f'''<!doctype html><html lang="id"><meta charset="utf-8"><style>
*{{box-sizing:border-box;margin:0}}body{{width:1500px;background:#e9f0f2;color:#14283a;font-family:Inter,"Noto Sans",sans-serif;padding:44px}}
h1{{font-size:40px;letter-spacing:-.5px}}.sub{{font-size:19px;color:#3d5366;margin:6px 0 26px}}
h2{{font-size:25px;margin:34px 0 14px}}h2 small{{font-size:16px;font-weight:400;color:#3d5366;margin-left:12px}}
h3{{font-size:20px;padding:14px 18px 0}}h3 span{{font-weight:400;font-size:16px;color:#3d5366;margin-left:10px}}
.kisi{{display:grid;grid-template-columns:1fr 1fr;gap:18px}}.tiga{{grid-template-columns:1fr 1fr 1fr}}
.kartu,.deret{{background:#cfdfe4;border-radius:20px;overflow:hidden}}.empat{{display:grid;grid-template-columns:repeat(4,1fr)}}
figure{{text-align:center;padding-bottom:12px;min-width:0}}figure img{{width:100%;display:block}}figcaption{{font-size:15px;color:#22384b}}
.deret{{display:grid;margin-bottom:14px;padding-top:10px}}.e{{grid-template-columns:repeat(6,1fr)}}.r{{grid-template-columns:repeat(8,1fr)}}.u{{grid-template-columns:repeat(9,1fr)}}
.gelap{{filter:brightness(0) opacity(.82)}}.e.muka img{{width:78%;margin:0 auto}}.e.gerak img{{width:82%;margin:0 auto}}
</style><body><h1>Lembar Desain Karakter Rutusdev Edu</h1><p class="sub">Enam murid SD, SMP, dan SMA. Rok sampai mata kaki. Kerudung adalah pilihan tampilan, bukan karakter terpisah.</p>
<h2>Empat sudut pandang</h2><div class="kisi">{''.join(kartu(n, *N[n]) for n in N)}</div>
<h2>Pilihan berkerudung<small>lengan panjang, lis warna seragam</small></h2><div class="kisi tiga">{''.join(kartu(n + '_k', N[n][0], N[n][1].split(',')[0] + ', berkerudung') for n in ('tari', 'kira', 'laras'))}</div>
<h2>Ekspresi<small>kedip tersedia sebagai bentuk ketujuh</small></h2>{''.join(deret([(g(f'lembar/{n}_{e}'), t) for e, t in E], 'e muka') for n in ('rutu', 'kira', 'laras_k'))}
<h2>Pilihan rambut dan kerudung</h2>{deret([(g(f'lembar/kepala_{n}'), t) for n, t in R], 'r')}{deret([(g(f'lembar/kepala_{n}_blk'), t) for n, t in R], 'r')}
<h2>Tinggi dan bentuk luar<small>skala sama, siluet dari belakang; (K) = berkerudung</small></h2>{deret([(g(f'lembar/{n}_tigaper4'), N[n.split('_')[0]][0] + (' (K)' if '_k' in n else '')) for n in U], 'u')}{deret([(g(f'lembar/{n}_belakang', 'gelap'), N[n.split('_')[0]][0] + (' (K)' if '_k' in n else '')) for n in U], 'u')}
<h2>Uji gerak dengan satu rangka yang sama</h2>{''.join(deret([(g(f'p_{n}_{p}'), t) for p, t in P], 'e gerak') for n in ('rutu', 'kira', 'laras_k'))}
</body></html>'''
open(D + 'lembar.html', 'w').write(h)
