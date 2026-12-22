# Shared Character Pack 03

Empat karakter dan kart Rutusdev Game Studio (RUTU, ARKA, KIRA, DINA), dimodelkan dari nol lewat kode. Tidak ada gambar lama, tekstur, model, atau aset pihak ketiga di dalamnya.

## Isi

- `model.py`: bentuk, warna, rambut, enam wajah, kart, dan roda.
- `render.py`: kamera, cahaya, dan pembuatan gambar.
- `render/`: hasil render mentah. Tidak disimpan di repo karena bisa dibuat ulang.

## Yang dibuat

| Bagian | Jumlah |
| --- | --- |
| Kart dan pembalap | 16 arah per karakter |
| Putaran ban | 4 fase untuk 16 arah, dipakai bersama |
| Wajah saat balapan | senang, semangat, fokus, kaget, sedih; 9 arah yang memperlihatkan wajah |
| Kepala untuk game lain | santai dan lima wajah di atas |
| Potret | 1 per karakter |

Semua karakter memakai kamera, cahaya, dan titik pijak yang sama. Bingkai sprite 192 piksel, titik pijak di piksel (96, 142).

## Membuat ulang

Perlu Python 3.13 dan modul `bpy` 5.3 (Blender sebagai modul Python). Pasang di luar repo, bukan sebagai dependensi proyek.

```
python3.13 -m venv /tmp/bl
/tmp/bl/bin/pip install bpy==5.3.1
cd aset-sumber/karakter-kart-03
for t in badan-rutu badan-arka badan-kira badan-dina roda \
         muka-rutu muka-arka muka-kira muka-dina \
         potret-rutu potret-arka potret-kira potret-dina; do
  /tmp/bl/bin/python render.py $t render
done
cd ../..
node scripts/olah-karakter-kart.mjs
```

Setelah gambar berubah, naikkan `ASET_KART_VERSI` di `web/src/game-studio/karakterBersama.ts` supaya peramban tidak memakai gambar lama.
