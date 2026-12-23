# Sistem karakter murid Rutusdev Edu

Rancangan karakter murid SD, SMP, dan SMA. Bentuknya asli, dibuat lewat kode Blender di `tools/blender/murid/`, tanpa aset pihak lain. **Belum dipasang di game.** Game masih memakai karakter di [BLENDER-RUTU-KART.md](BLENDER-RUTU-KART.md); penggantian menunggu persetujuan pemilik.

![Lembar desain karakter](img/karakter-murid.jpg)

## Susunan pilihan

Satu murid disusun berurutan: jenjang, jenis kelamin, rambut atau kerudung, lalu pakaian dan perlengkapan.

| Kode | Nama | Jenjang | Rambut | Bawahan |
| --- | --- | --- | --- | --- |
| `rutu` | RUTU | SD | jabrik | celana pendek merah |
| `tari` | TARI | SD | kuncir dua | rok panjang merah |
| `bayu` | BAYU | SMP | belah samping | celana pendek biru tua |
| `kira` | KIRA | SMP | ekor kuda | rok panjang biru tua |
| `arka` | ARKA | SMA | tekstur atas | celana panjang abu-abu |
| `laras` | LARAS | SMA | panjang, bando | rok panjang abu-abu |

Akhiran `_k` berarti berkerudung dan berlengan panjang (`tari_k`, `kira_k`, `laras_k`). Akhiran `_b` berarti rambut bob. Keduanya pilihan tampilan untuk murid yang sama, bukan karakter baru.

- Rok lipit sampai mata kaki untuk semua jenjang.
- Kerudung putih menutup rambut dan leher, dengan lis warna seragam dan bros bunga. Wajah tidak tertutup.
- SD berkepala besar dan berbadan pendek, SMP lebih seimbang, SMA berkaki lebih panjang (`JENJANG` di `murid.py`).
- Ekspresi: santai, senang, terkejut, fokus, sedih, semangat, dan kedip.

## Rangka

Semua tampilan memakai rangka yang sama: 44 tulang dengan nama dan urutan sama.

| Bagian | Tulang |
| --- | --- |
| Badan | `Root`, `Hips`, `Spine`, `Chest`, `Neck`, `Head` |
| Lengan | `Left/RightUpperArm`, `LowerArm`, `Hand`, `Fingers`, `Thumb` |
| Kaki | `Left/RightUpperLeg`, `LowerLeg`, `Foot` |
| Rambut dan kerudung | `RambutLeft`, `RambutRight`, `RambutBelakang`, `KerudungDepan`, `KerudungBelakang` |
| Rok | `Rok0A` sampai `Rok7B`, delapan sisi dengan dua ruas |
| Tas | `Tas` |

`Left` berada di sumbu +X. Karakter menghadap +Z di Godot. Fungsi `rok()` di `rangka.py` menghitung tulang rok dari sudut paha dan lutut, sehingga rok mengikuti kaki saat berjalan, berlari, melompat, dan duduk.

## Menjalankan

Dari `tools/blender/murid/` (keluaran masuk ke `out/`, tidak ikut repo):

| Perintah | Hasil |
| --- | --- |
| `MURID=tari_k TAHAP=3 xvfb-run -a blender -b -P buat.py` | satu karakter dari beberapa sudut |
| `MURID=kira POSE=berlari,duduk xvfb-run -a blender -b -P uji_pose.py` | uji gerak |
| `MURID=rutu,tari xvfb-run -a blender -b -P lembar.py` | gambar untuk lembar desain |
| `python3 lembar_html.py` | `out/lembar.html`, lalu difoto dengan Playwright |
| `xvfb-run -a blender -b -P ekspor.py` | GLB ringan di `out/glb/` |

## Uji di Godot 4.3

Sembilan GLB (enam murid dan tiga pilihan berkerudung) dimuat di Godot 4.3 dengan renderer Compatibility, lalu digerakkan dalam pose berdiri, berlari, dan duduk.

- Nama dan urutan 44 tulang sama di semua GLB.
- Yang tampil bersamaan 25.500 sampai 26.500 (berambut) atau sekitar 24.000 (berkerudung) segitiga per karakter, 1,3 sampai 1,4 MB per GLB sebelum dipadatkan, dan 12 sampai 14 kali gambar.
- Rambut, seragam, kerudung, tas, dan tiap ekspresi adalah mesh terpisah sehingga bisa diganti atau dilepas.

Yang belum selesai sebelum dipakai di game:

- Karakter game sekarang 17.000 sampai 18.000 segitiga dan sekitar 0,4 MB. Model baru perlu diringankan lagi dan digabung bahannya.
- `KarakterJalan`, `KartModel`, dan `WajahRutu` masih memakai susunan lama (`DR_Body`, `DR_Arm_L`, dan seterusnya), jadi perlu disesuaikan ke rangka.
- Saat duduk, ujung sepatu masih menembus tepi depan rok.
- Belum diukur di HP atau tablet.
