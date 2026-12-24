# Dialog dan papan ketik

## Aturan

Setiap lapisan yang menutup layar wajib memuat:

- `role="dialog"`, atau `role="alertdialog"` untuk konfirmasi
- `aria-modal="true"`
- nama, lewat `aria-labelledby` ke judulnya atau `aria-label`
- tombol tutup merah dengan `aria-label="Tutup"`, kelas `tombol-keluar`, atau `data-tutup`

Sisanya diatur `web/src/lib/fokusDialog.ts`. Tidak perlu kode fokus di tiap dialog.

## Yang dilakukan otomatis

| Kejadian | Perilaku |
| --- | --- |
| Dialog terbuka | Fokus masuk ke dialog, kecuali dialog sudah menaruh fokusnya sendiri |
| Tab, Shift+Tab | Berputar di dalam dialog teratas |
| Escape | Menekan tombol tutup |
| Escape saat isian sudah disentuh | Dialog tetap terbuka, fokus pindah ke tombol tutup, supaya isian tidak hilang |
| Dialog tertutup | Fokus kembali ke tombol yang membukanya |
| Dialog di atas dialog | Hanya yang teratas yang diatur |

Komponen yang sudah menangani Escape sendiri (`FloatingSheet` dan beberapa lainnya) tidak ditekan dua kali.

## Pemasangan

`pasangFokusDialog()` dipanggil sekali di `main.tsx` ketujuh aplikasi React. Game Studio memakai `{ escape: false }` karena Escape dipakai game untuk jeda.

Quiz Studio, Worksheet Studio, dan menu bawah aplikasi Android tidak memakai React. Dialognya mengatur fokus sendiri di `engine.js` masing-masing dan `edu-app.js`. Halaman murid yang sudah dibagikan perlu diperbarui supaya memakai versi baru.

## Excel dimuat saat dibutuhkan

Pustaka Excel hanya diambil lewat `web/src/lib/excel.ts`:

- `muatExcel()` saat berkas dibaca atau diunduh. Bila gagal, guru melihat pesan dan dapat mencoba lagi.
- `siapkanExcel()` saat jendela impor dibuka, supaya sudah siap ketika berkas dipilih.

Jangan menulis `import * as XLSX from 'xlsx'` di berkas yang ikut dimuat saat halaman dibuka.

Untuk alasan yang sama, `workflow/bridge.ts` mengambil isi unit dari `materi/utils/isiUnit.ts` dan `penandaKaya.ts`, bukan dari `materiHtml.ts` atau `slideKaya.ts` yang memuat seluruh pembuat slide.

## Uji

`npm run test:dialog:e2e`
