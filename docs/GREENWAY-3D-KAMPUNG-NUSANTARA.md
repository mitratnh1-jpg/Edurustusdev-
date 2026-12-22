# Greenway 3D: Kampung Nusantara

Permintaan pemilik (22 Des 2026): "Pastikan di kampung Nusantara ada rumah yang mewakili tiap pulau, dari Sumatra sampai papua". Kampung Nusantara adalah desa di dalam lintasan balap, tidak jauh dari jembatan lengkung merah. Semua rumah dibuat lewat kode, tanpa aset baru.

![Kampung Nusantara dari jalan](img/kampung-nusantara.jpg)

## Rumah

Urutannya mengikuti arah balapan, dari barat ke timur Indonesia.

| Papan | Rumah | Ciri yang dibuat |
|---|---|---|
| SUMATRA | Rumah Gadang | Tiga atap ijuk bergonjong yang ujungnya menjulang, dinding melebar ke atas, ukiran merah-emas, teras dan tangga di tengah. Di sebelahnya ada rangkiang (lumbung padi). |
| JAWA | Joglo | Atap bersusun dengan bagian tengah curam, empat saka guru, pendopo terbuka, dinding gebyok berukir. |
| KALIMANTAN | Rumah Betang | Rumah panjang di atas tiang tinggi, serambi berpagar, tangga batang kayu, perisai talawang di dinding, hiasan silang di ujung atap. |
| BALI | Gapura Candi Bentar | Gapura bata terbelah, tembok pekarangan, bale beratap alang-alang, meru bersusun, dua tedung (payung upacara). |
| SULAWESI | Tongkonan | Atap perahu dengan ujung menjulang, tiang penyangga depan berhias tanduk kerbau, dinding berukir gelap. |
| NUSA TENGGARA | Mbaru Niang | Kerucut tinggi sampai hampir ke tanah di atas alas batu, pintu kecil beratap. |
| MALUKU | Baileo | Balai panggung tanpa dinding, atap rumbia besar, tangga depan, meja batu di depan tangga, tifa. |
| PAPUA | Honai | Tiga rumah bundar berdinding papan dengan atap jerami berbentuk kubah, pagar kayu. Berdiri di tanah yang 2,1 m lebih tinggi supaya terlihat dari jalan. |

Pelengkap: masjid atap tumpang tiga, warung kopi, warung makan, sumur, perahu bercadik, tumpukan kayu bakar, dan gapura "KAMPUNG NUSANTARA" di atas jalan (titik lintasan 193).

Rumah-rumah ini penyederhanaan untuk dilihat dari kart, bukan tiruan satu bangunan tertentu. Rujukan bentuk:

- Baileo: [Kapata Arkeologi (BRIN)](https://ejournal.brin.go.id/kapata/article/view/11659), [Tirto](https://tirto.id/ciri-ciri-rumah-adat-maluku-baileo-keunikan-dan-fungsinya-gnFR), [Indonesia Travel](https://www.indonesia.travel/id-id/travel-ideas/heritage/baileo-traditional-house/)
- Betang: [KPKNL Palangkaraya](https://www.djkn.kemenkeu.go.id/kpknl-palangkaraya/baca-artikel/16308/Huma-Betang), [Arsitektur Dayak](https://p2k.stekom.ac.id/ensiklopedia/Arsitektur_Dayak)
- Tongkonan: [Wikipedia](https://en.wikipedia.org/wiki/Tongkonan)
- Mbaru Niang: tidak ada rujukan yang ditemukan saat pengerjaan. Bentuknya dari pengetahuan umum, jadi layak diperiksa orang yang paham.

![Delapan rumah dari dekat; batang biru setinggi orang](img/kampung-rumah.jpg)

## Berkas

| Berkas | Isi |
|---|---|
| `scripts/track/rumah_adat.gd` (`RumahAdat`) | Satu fungsi per rumah. Semua rumah masuk ke empat `SurfaceTool` (`kayu`, `atap`, `ukir`, `batu`); `pasang(induk)` menjadikannya empat mesh. Jadi seluruh kampung hanya menambah empat gambar per lintasan gambar, ditambah papan nama. |
| `scripts/track/kampung_nusantara.gd` (`KampungNusantara`) | Tata letak, tanah, papan nama, warung, gapura. |
| `EnvironmentBuilder._buat_desa()` | Membuat kampung dan menyimpannya di `kampung`. |

## Koordinat jalan

Letak ditulis sebagai `(u, s)`: `u` = titik lintasan dihitung dari indeks 218, `s` = jarak ke dalam dari garis tengah jalan dalam meter. `titik(u, s)` mengubahnya ke koordinat dunia, jadi rumah selalu mengikuti belokan jalan. Tabel `RUMAH` berisi `u`, `s`, `lirik` (derajat rumah diputar ke arah kart datang), `jari` (radius yang dibebaskan dari tanaman), dan `besar`.

- Tanah kampung turun halus dari tepi jalan ke halaman (`LUNCUR` 14 m), memakai bahan rumput dengan tanah kering di jalan setapak dan halaman.
- Papan nama berdiri tepat di luar dinding pembatas. Nama pulau terlihat sampai 90 m, nama rumah sampai 55 m.
- `tanaman()` memberi daftar pohon khas tiap rumah. `memuat(x, z)` mencegah vegetasi umum tumbuh di dalam kampung. `di_tepi(indeks)` memindahkan bendera dan tiang listrik ke sisi kiri jalan supaya tidak menutupi rumah.

## Segitiga

gadang 4.014; joglo 1.022; betang 2.029; bali 1.875; tongkonan 2.544; niang 1.059; baileo 2.322; honai 2.142; masjid 976; warung 554 (dua kali); gapura 608; rangkiang 432; sumur 246; perahu 176; kayu bakar 216.
