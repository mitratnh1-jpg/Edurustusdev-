# Perbaikan format slide Lesson Planner

Patch ini menargetkan file yang benar pada repositori yang Anda unggah:
`web/src/perangkat-ajar/materi/utils/materiHtml.ts`

Perubahan:
- Materi lampiran kini dirender sebagai bacaan/paragraf, bukan otomatis dipecah menjadi daftar poin.
- Penanda audio pada materi dibuat menjadi blok audio Vocabulary/Listening yang memakai tombol suara bawaan HTML.
- Slide materi lama yang tersimpan di localStorage sebagai bullets dimigrasikan saat dibaca menjadi paragraf, sehingga hasil lama tidak terus menimpa format baru.
- Bagian tujuan pembelajaran, apersepsi, dan soal tetap menggunakan format yang sudah ada.

Tidak ada dependensi baru, migrasi database, atau perintah npm.
