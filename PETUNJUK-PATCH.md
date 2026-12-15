# Patch keamanan: xlsx, paginasi, rute admin, tautan markdown, ADMIN_EMAILS

## Ringkasan

1. **xlsx 0.18.5 → 0.20.3** dari `cdn.sheetjs.com`, karena npm berhenti di 0.18.5. Versi ini menutup CVE-2023-30533 (prototype pollution) dan CVE-2024-22363 (ReDoS). Pustaka ini dipakai `excelParser.ts` dan `excelHelper.ts`. `package.json` kini menunjuk URL tarball resmi, dan `package-lock.json` menyimpan hash integritasnya.
2. **Paginasi `?page=`.** Hanya bilangan bulat 1–1000 yang diterima (`PAGE_RE` / `pageNum` di `worker/util.ts`). Nilai lain, misalnya `1e999`, `1e21`, `2.5`, `-3`, `0x2` atau `1001`, langsung dialihkan 301 ke halaman pertama sebelum D1 disentuh. Edge cache hanya menyimpan nilai yang valid. Daftar di `/admin` memakai aturan yang sama.
3. **`/api/admin/constructor`.** Pencarian entitas kini memakai `Object.hasOwn(ENT, a)`. Nama seperti `constructor`, `__proto__`, `toString` dan `hasOwnProperty` sekarang mendapat 404, tidak lagi 500.
4. **Tautan markdown `//host`.** `shared/md.ts` hanya mengenali `http(s)://…` atau path internal yang diawali satu `/`. `//host` dan `/\host` tidak lagi menjadi tautan.
5. **ADMIN_EMAILS** dihapus dari `wrangler.jsonc`. `check:release` menolak build jika variabel ini muncul lagi di repo.

6. **Login Google di SADIRA PRO.** Layar masuk dan daftar kini punya tombol "Lanjutkan dengan Google". Di mode daftar, kotak persetujuan ketentuan tetap wajib dicentang. Galat OAuth dari query atau fragmen ditampilkan di layar "Tautan tidak berlaku". Akun Google baru tetap berstatus `pending` dan harus diverifikasi admin. Langkah mengaktifkan provider Google di database cloud ada di `docs/SADIRA.md` (langkah 8).

## Langkah wajib di dashboard Cloudflare (sebelum atau segera setelah merge)

Workers & Pages → worker ini → Settings → Variables and Secrets:

1. Hapus variabel teks `ADMIN_EMAILS` jika masih ada.
2. Klik Add → tipe **Secret** → nama `ADMIN_EMAILS` → isi email admin (pisahkan dengan koma jika lebih dari satu) → Deploy.

Cara lain lewat terminal: `npx wrangler secret put ADMIN_EMAILS`.

Karena `keep_vars: true`, nilai lama di dashboard tidak hilang saat deploy, jadi login admin tetap jalan selama masa peralihan. Email lama masih tercatat di riwayat git. Jika perlu, gunakan alias email khusus admin.

## Migrasi D1

Tidak ada.

## Dampak beban server

Turun sedikit, karena nilai `page` yang tidak valid tidak lagi melewati cache dan tidak lagi memicu query D1. Bundel `vendor-xlsx` naik sekitar 19 kB gzip (141,8 → 160,6 kB). Bundel ini hanya dimuat di halaman yang membaca atau menulis Excel.

## Uji

Semua lulus: `npm run typecheck`, `npx vite build web`, `test:smoke` (termasuk uji `?page=` dan nama rute aneh), `test:gaya` (termasuk uji tautan `//`), `test:lesson`, `test:worksheet`, `test:media`, `test:sadira`, `check:release`, dan uji tulis-baca xlsx 0.20.3.

`test:quiz` punya 1 kegagalan lama ("CSV template terbaca"). Penyebabnya, uji masih mengharapkan 3 soal, sedangkan template CSV Quiz Studio kini berisi 5. Quiz Studio tidak memakai pustaka xlsx, jadi kegagalan ini tidak terkait patch ini.

## Perintah setelah merge

Tidak ada perintah tambahan. Cukup atur Secret `ADMIN_EMAILS` seperti di atas.
