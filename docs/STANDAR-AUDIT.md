# Comprehensive Application Audit & Reliability Assessment
## Pedoman Audit Keamanan, Kualitas, Performa, Database, Infrastruktur, dan UX/UI

**Versi dokumen:** 2.0  
**Tanggal:** 23 Desember 2026  
**Jenis dokumen:** Master audit playbook dan instruksi kerja untuk AI coding agent / tim audit  
**Status:** Template siap diadaptasi per proyek

**Perubahan dari versi 1.0:**

| Tambahan | Letak |
|---|---|
| Target/SLO dicatat sebelum test | 2, 2.3, 7.4 |
| Eskalasi temuan mendesak | 2.2 |
| Memilih bagian yang relevan per proyek | 4.1 |
| Regresi input dan payload | B3, 6.4 |
| Pemeriksaan Supabase: Max Rows, JWT signing key, API key, RLS per operasi | M1 |
| Matriks keterlacakan fitur, risiko, test, dan bukti | 6.6, 11.3 |
| Tingkat risiko operasional setiap test | 7.2 |
| Aturan mutu bukti, dari pengalaman audit nyata | 7.6 |
| Deliverable wajib dan deliverable bila relevan | 11 |

---

# 1. Tujuan dan prinsip audit

Dokumen ini menjadi standar kerja untuk melakukan audit teknis dan fungsional aplikasi secara sistematis. Audit bertujuan menemukan, memvalidasi, dan mendokumentasikan kelemahan keamanan, bug, regresi, kesalahan logika bisnis, masalah integritas data, bottleneck performa, pemborosan resource, risiko biaya operasional, serta masalah UI/UX dan aksesibilitas.

Audit tidak boleh menjanjikan bahwa semua masalah pasti ditemukan. Hasil harus menggambarkan apa yang benar-benar diperiksa, metode yang digunakan, bukti yang diperoleh, tingkat keyakinan, serta area yang belum dapat diuji.

## 1.1 Prinsip wajib

1. **Evidence-based:** setiap temuan faktual harus didukung bukti yang dapat ditelusuri.
2. **Scope-limited:** hanya menguji aplikasi, akun, data, dan lingkungan yang secara eksplisit diizinkan.
3. **Non-destructive by default:** audit awal tidak mengubah source code, konfigurasi, dependency, skema, maupun data.
4. **Least privilege:** gunakan akun dan kredensial dengan hak minimum yang diperlukan.
5. **Safe testing:** mulai dari pemeriksaan statis dan test berisiko rendah.
6. **Reproducible:** catat versi, commit, perintah, konfigurasi, dan kondisi pengujian.
7. **No fabricated results:** test yang tidak dijalankan tidak boleh dilaporkan lulus.
8. **Separate fact from inference:** bedakan temuan terbukti, indikasi, risiko potensial, dan rekomendasi.
9. **Privacy-preserving:** rahasiakan secret, token, password, data pribadi, dan isi data sensitif.
10. **No remediation during baseline audit:** perbaikan dilakukan pada tahap terpisah setelah temuan awal dicatat dan mendapat persetujuan.

---

# 2. Informasi proyek dan batas otorisasi

Lengkapi bagian ini sebelum audit dimulai.

| Informasi | Nilai |
|---|---|
| Nama aplikasi | `[NAMA APLIKASI]` |
| Repositori / direktori | `[PATH ATAU URL REPOSITORI]` |
| Commit / branch / tag | `[COMMIT, BRANCH, TAG]` |
| Jenis aplikasi | `[WEB / ANDROID / IOS / API / DESKTOP / GAME / LAINNYA]` |
| Bahasa dan framework | `[STACK UTAMA]` |
| Database dan storage | `[DATABASE, OBJECT STORAGE, CACHE]` |
| Infrastruktur | `[HOSTING, CLOUD, CDN, SERVERLESS, VPS, DLL.]` |
| Lingkungan yang diizinkan | `[LOCAL / TEST / STAGING]` |
| Akun/role pengujian | `[ROLE YANG TERSEDIA, TANPA PASSWORD/TOKEN]` |
| Data pengujian | `[SINTETIS / DATA MASKED / FIXTURE]` |
| Area yang dikecualikan | `[DAFTAR]` |
| Batas request/RPS/concurrency | `[ANGKA YANG DISETUJUI ATAU BELUM DISETUJUI]` |
| Durasi pengujian beban | `[BATAS DURASI ATAU BELUM DISETUJUI]` |
| Kontak pemberi otorisasi | `[NAMA/ROLE INTERNAL, JIKA RELEVAN]` |
| Jendela pengujian | `[WAKTU YANG DISETUJUI]` |
| Target/SLO alur utama | `[LIHAT 2.3, ATAU BELUM DITETAPKAN]` |
| Target pemulihan (RPO/RTO) | `[ANGKA, ATAU BELUM DITETAPKAN]` |
| Batas commit pembanding | `[COMMIT TERAKHIR YANG DICOCOKKAN BILA BRANCH UTAMA BERUBAH SELAMA AUDIT]` |

## 2.1 Aturan otorisasi dan penghentian

- Jangan menguji domain, IP, akun, tenant, API, atau layanan pihak ketiga yang tidak tercantum dalam scope.
- Jangan melakukan denial-of-service, stress test, fuzzing berintensitas tinggi, brute force, password spraying, atau pengujian destruktif.
- Jangan menjalankan load test sebelum batas beban, concurrency, durasi, dan lingkungan disetujui.
- Jangan mengirim email, SMS, notifikasi, webhook, pembayaran, atau transaksi eksternal nyata selama test kecuali secara eksplisit disetujui dan diarahkan ke sandbox.
- Jangan menghapus, mengubah, atau mengekspor data nyata.
- Jangan melakukan migrasi, restore, rollback, atau perubahan konfigurasi produksi.
- Jangan mencetak secret atau data sensitif ke terminal, laporan, screenshot, atau log.
- Hentikan test jika terjadi lonjakan error, peningkatan latency yang tidak wajar, penggunaan resource mendekati limit, data berubah di luar fixture, atau ada indikasi dampak ke pengguna.
- Jika ada risiko biaya, gangguan, atau kerusakan data yang belum disetujui, jelaskan risikonya dan minta persetujuan terlebih dahulu.
- Pastikan alat test benar-benar mengarah ke lingkungan uji. Blokir alamat produksi di sisi alat, sehingga salah setelan menghasilkan kegagalan, bukan akses ke produksi.

## 2.2 Eskalasi temuan mendesak

Bila ditemukan indikasi kompromi aktif, secret terekspos, akses lintas pengguna, atau risiko kehilangan data:

1. Hentikan test yang dapat memperburuk dampak.
2. Segera laporkan kepada kontak pemberi otorisasi. Jangan menunggu laporan akhir.
3. Sebutkan jenis temuan, lokasi, waktu, dan dampaknya, tanpa menyalin nilai secret atau data pribadi.
4. Jangan menggunakan, menguji ulang secara agresif, atau merotasi secret tanpa persetujuan.
5. Simpan bukti minimal yang sudah ada. Jangan menghapus log atau jejak.
6. Lanjutkan hanya pemeriksaan lain yang tidak berkaitan dan tetap aman.

Kesalahan auditor yang menyentuh lingkungan di luar scope mengikuti langkah yang sama: hentikan, laporkan, catat waktu dan dampaknya, lalu tulis di laporan akhir.

## 2.3 Target/SLO sebelum pengujian

Sebelum pengujian, catat target yang **sudah ditetapkan** untuk alur utama.

| Alur | p95 latency | Error rate | Waktu muat | Batas resource/biaya | Sumber target |
|---|---|---|---|---|---|
| `[ALUR]` | `[ANGKA / BELUM ADA]` | `[ANGKA / BELUM ADA]` | `[ANGKA / BELUM ADA]` | `[ANGKA / BELUM ADA]` | `[DOKUMEN / KEPUTUSAN]` |

- Jika target belum tersedia, jangan mengarang kriteria lulus. Laporkan metrik aktual sebagai baseline dengan status `BASELINE`, dan tandai penilaian kelulusan sebagai **belum dapat ditentukan**.
- Auditor boleh mengusulkan target. Tulis sebagai usulan, terpisah dari hasil.
- Ambang umum industri, misalnya Core Web Vitals, boleh menjadi pembanding bila sumbernya disebut dan tidak disamakan dengan target proyek.

---

# 3. Peran tim audit

Audit dapat dilakukan oleh satu agent dengan perspektif beberapa spesialis atau oleh tim terpisah. Setiap perspektif harus menghasilkan pemeriksaan dan bukti yang jelas.

## 3.1 Security Engineer

Fokus pada threat modeling, autentikasi, otorisasi, isolasi data, validasi input, keamanan API, konfigurasi, dependency, secret, dan risiko penyalahgunaan.

## 3.2 QA Engineer

Fokus pada pemetaan alur, functional testing, edge cases, negative testing, integrasi, regresi, konsistensi perilaku, dan reproduksi bug.

## 3.3 Performance Engineer

Fokus pada latency, throughput, rendering, CPU, memory, jaringan, caching, payload, concurrency, dan pengukuran yang aman.

## 3.4 Backend / Database Engineer

Fokus pada arsitektur backend, query, indeks, transaksi, relasi, RLS/policy, connection pool, job, konsistensi data, dan biaya operasi database.

## 3.5 UX/UI dan Accessibility Reviewer

Fokus pada navigasi, hierarki informasi, konsistensi desain, responsivitas, interaksi, feedback, aksesibilitas, dan usability.

## 3.6 Audit Lead

Audit Lead mengelola scope, urutan pemeriksaan, risiko operasional, bukti, duplikasi temuan, prioritas, dan laporan akhir. Audit Lead tidak boleh mengubah status temuan menjadi PASS tanpa bukti.

---

# 4. Metodologi dan fase audit

Audit dilaksanakan secara bertahap. Jangan melompat ke pengujian dinamis atau beban sebelum discovery dan risk assessment selesai.

## 4.1 Memilih bagian yang relevan

Playbook ini lengkap, tetapi satu proyek tidak perlu menjalankan semuanya. Sesudah Fase 1, isi tabel ini dan simpan di `AUDIT_SCOPE.md`.

| Bagian | Berlaku? | Alasan dari bukti di repositori | Prioritas risiko |
|---|---|---|---|
| A sampai L | Ya / Sebagian / Tidak | `[FILE ATAU FITUR YANG MENJADI DASAR]` | Tinggi / Sedang / Rendah |
| M1 sampai M5 | Ya / Tidak | `[STACK YANG DITEMUKAN]` | Tinggi / Sedang / Rendah |

- Bagian yang tidak berlaku ditandai `NOT APPLICABLE` dengan alasan. Jangan disalin menjadi checklist kosong.
- Dahulukan alur yang memegang data, uang, atau hak akses.
- Checklist tanpa bukti bukan hasil audit. Lebih baik sedikit bagian dengan bukti daripada semua bagian tercentang.

## Fase 0 — Kickoff, scope, dan safety review

**Tujuan:** memastikan izin, batas pengujian, dan risiko dipahami.

Aktivitas:
- Konfirmasi repositori, commit, branch, dan direktori yang menjadi scope.
- Konfirmasi lingkungan yang boleh diuji.
- Konfirmasi akun/role, data sintetis, dan kredensial yang tersedia.
- Identifikasi layanan eksternal yang harus dinonaktifkan atau diarahkan ke sandbox.
- Tetapkan batas request, concurrency, durasi, dan kondisi penghentian.
- Catat pengecualian dan risiko yang belum mendapat persetujuan.

**Output wajib:** `AUDIT_SCOPE.md`.

**Gate:** jangan menjalankan test yang dapat berdampak pada layanan, biaya, atau data sebelum otorisasi dan batasnya jelas.

## Fase 1 — Discovery dan inventory

**Tujuan:** memahami sistem sebelum menilai keamanannya.

Petakan:
- Struktur direktori dan package/workspace.
- Entry point aplikasi dan proses startup.
- Semua halaman, route, screen, scene, modul, dan fitur.
- Endpoint API, method, middleware, handler, dan service.
- Model data, tabel, view, function, trigger, policy, dan migrasi.
- Autentikasi, otorisasi, session, dan lifecycle akun.
- Penyimpanan file, cache, queue, dan background jobs.
- Integrasi eksternal dan webhook.
- Konfigurasi environment dan deployment.
- Dependency langsung dan transitif.
- Test, fixture, mock, dan pipeline CI.
- Dokumentasi arsitektur dan keputusan teknis yang tersedia.

Buat diagram atau daftar aliran data dari UI/client menuju API/backend, database, storage, cache, dan layanan eksternal.

Susun daftar endpoint dan fitur dari source code, bukan dari ingatan atau menu yang terlihat. Bila proyek memakai branch yang terus berubah, tetapkan commit batas pembanding.

**Output wajib:** inventory fitur dan endpoint. Untuk aplikasi kecil, inventory dan arsitektur cukup menjadi bagian dari `AUDIT_COVERAGE.md`. Untuk aplikasi dengan banyak modul, database, atau layanan eksternal, buat `AUDIT_ARCHITECTURE.md` dan `AUDIT_INVENTORY.md`.

## Fase 2 — Threat modeling dan risk assessment

**Tujuan:** mengidentifikasi aset, aktor, trust boundary, dan skenario ancaman.

Identifikasi:
- Data dan fungsi yang paling penting.
- Jenis pengguna dan hak akses.
- Batas kepercayaan antara client, backend, database, dan pihak ketiga.
- Endpoint publik dan internal.
- Jalur perubahan status atau transaksi.
- Operasi bernilai tinggi atau berbiaya tinggi.
- Risiko akses lintas pengguna/tenant.
- Dampak kebocoran, manipulasi, kehilangan, atau ketidaktersediaan data.

Gunakan STRIDE atau pendekatan threat modeling yang sesuai bila membantu. Jangan membuat ancaman yang tidak relevan hanya untuk memenuhi daftar.

**Output:** `AUDIT_THREAT_MODEL.md` bila aplikasi memiliki login, data pribadi, pembayaran, atau API publik. Selain itu, cukup ringkasan ancaman di `AUDIT_REPORT.md`.

## Fase 3 — Static audit dan pemeriksaan konfigurasi

**Tujuan:** menemukan pola berisiko tanpa menjalankan operasi yang mengubah data.

Aktivitas:
- Review source code.
- Review autentikasi dan otorisasi.
- Review validasi input dan encoding output.
- Review query dan akses database.
- Review konfigurasi, headers, CORS, cookie, TLS, dan secrets.
- Review file upload/download.
- Review dependency dan lockfile.
- Review workflow CI/CD dan script build.
- Review logging dan error handling.

**Output:** temuan statis dengan file, simbol, dan rentang baris yang relevan.

## Fase 4 — Automated checks yang aman

Jalankan hanya perintah yang tidak mengubah data atau layanan di luar workspace, misalnya:
- Build atau compile.
- Lint.
- Type check.
- Unit test yang terisolasi.
- Static analysis.
- Dependency audit dalam mode read-only.
- Secret scanning tanpa menampilkan nilai secret.
- Pemeriksaan konfigurasi.
- Checklist rilis milik proyek sendiri, bila ada.

Periksa script sebelum menjalankannya. Jangan menganggap perintah `test` selalu aman: test dapat mengakses database, mengirim notifikasi, atau mengubah data.

Catat commit yang benar-benar dimuat oleh test. Build lama yang tertinggal menghasilkan kesimpulan yang salah.

**Output wajib:** `AUDIT_TEST_RESULTS.md`.

## Fase 5 — Functional dan dynamic testing

Lakukan pada local/test/staging yang diizinkan menggunakan data sintetis.

Aktivitas:
- Uji alur utama dari awal sampai akhir.
- Uji kondisi gagal, batas, dan input tidak valid.
- Uji hak akses menggunakan role yang tersedia.
- Uji session expiration dan logout.
- Uji perilaku ketika API atau jaringan gagal.
- Uji integrasi antar modul.
- Uji alur sebagai pengguna yang sebenarnya, termasuk pengguna tanpa akun, pada alamat dan mode yang sama dengan produksi. API yang lulus belum membuktikan alur penggunanya berjalan.
- Uji dua tab, dua perangkat, dan komputer yang dipakai bergantian.
- Uji perubahan data ketika pengguna lain sedang memakainya.
- Reproduksi bug secara minimal dan aman.

**Gate:** setiap test yang menulis data harus menggunakan fixture atau data sintetis yang dapat dibersihkan dengan aman dan telah disetujui.

## Fase 6 — Performance dan database assessment

Mulai dari inspeksi statis, query plan pada data uji, profiling lokal, dan pengukuran ringan. Load test hanya dilakukan bila batasnya disetujui.

**Output:** hasil ukur, kondisi, metode, dan keterbatasan.

## Fase 7 — UI/UX dan accessibility review

Periksa seluruh alur dan breakpoint yang didukung. Gunakan screenshot atau rekaman hanya dari data sintetis dan tanpa informasi rahasia.

**Output:** daftar masalah visual, usability, responsive, dan accessibility.

## Fase 8 — Cross-module dan regression audit

Ulangi pemeriksaan semua temuan Critical dan High dari awal. Bila branch utama sudah berubah, cocokkan setiap temuan dengan commit batas pembanding.

Periksa dampak lintas fitur, shared state, shared API, data contract, permission, serta migrasi. Uji ulang alur terkait temuan.

## Fase 9 — Final report dan handoff

Konsolidasikan temuan, hapus duplikasi, validasi bukti, tetapkan prioritas, dokumentasikan coverage gap, dan susun rencana tindak lanjut.

---

# 5. Area audit terperinci

# A. Arsitektur, inventory, dan data flow

Periksa:

1. Apakah semua entry point telah diidentifikasi?
2. Apakah route/halaman yang tersembunyi, internal, atau tidak tertaut tetap ditemukan?
3. Apakah ada endpoint lama, debug route, test route, atau fitur eksperimental yang masih aktif?
4. Apakah ada modul yang tidak digunakan tetapi masih dapat diakses?
5. Apakah batas client/server jelas?
6. Apakah validasi keamanan hanya dilakukan di UI?
7. Apakah ada jalur alternatif menuju database atau storage?
8. Apakah data mengalir melalui layanan yang tepat?
9. Apakah ada ketergantungan melingkar atau shared state yang berisiko?
10. Apakah ada single point of failure?

Buat inventory dengan status: ditemukan, dipetakan, diuji, belum diuji, atau dikecualikan.

# B. Security dan vulnerability assessment

Gunakan standar yang relevan seperti OWASP ASVS, OWASP Top 10, OWASP API Security Top 10, OWASP Web Security Testing Guide, dan OWASP MASVS untuk mobile. Pilih kontrol sesuai jenis aplikasi dan versi standar yang relevan.

## B1. Authentication

Periksa:
- Registrasi dan aktivasi akun.
- Login dan logout.
- Reset dan recovery akun.
- MFA jika tersedia.
- Session creation, rotation, expiry, dan revocation.
- Cookie flags: Secure, HttpOnly, SameSite, Path, dan Domain.
- Token expiry, refresh, audience, issuer, dan signature validation.
- Penanganan akun nonaktif, diblokir, atau kedaluwarsa.
- Error message yang dapat membocorkan keberadaan akun.
- Rate limiting dan kontrol terhadap percobaan login berulang.
- Mekanisme logout pada perangkat lain jika didukung.

Jangan melakukan brute force. Gunakan test unit/integration atau simulasi terbatas pada akun uji.

## B2. Authorization dan access control

Periksa:
- Role-based access control (RBAC).
- Attribute-based access control (ABAC) bila digunakan.
- Ownership dan tenant isolation.
- Server-side enforcement.
- Default deny.
- Hak akses setiap method dan endpoint.
- Akses langsung ke object ID.
- Mass assignment.
- Privilege escalation horizontal dan vertikal.
- Perbedaan izin baca, buat, ubah, hapus, ekspor, dan administrasi.

Uji akses lintas pengguna hanya dengan akun dan data sintetis yang berada dalam scope.

## B3. Input validation dan output handling

Periksa:
- Validasi tipe, panjang, format, range, dan enum.
- Validasi server-side.
- SQL/NoSQL injection.
- Command injection.
- XSS stored, reflected, dan DOM-based.
- HTML/template injection.
- Path traversal.
- Header injection.
- Open redirect.
- Insecure deserialization.
- Encoding output sesuai konteks.
- Validasi MIME type dan ukuran payload.

Tambahkan regresi input dan payload untuk setiap endpoint yang menerima data:
- Skema: field wajib hilang, field asing, struktur bersarang yang salah.
- Tipe konten: `Content-Type` salah atau tidak ada.
- Encoding: UTF-8 rusak dan encoding ganda.
- Format tidak valid dan body terpotong.
- Nilai null, string kosong, dan nol. Ketiganya harus dibedakan.
- Unicode: emoji, aksara non-Latin, dan karakter gabungan. Hitung batas dalam byte bila database membatasi byte.
- Duplikasi request, termasuk pengiriman ulang ketika jawaban server hilang.
- Ukuran payload tepat di batas dan sedikit di atasnya, dalam batas yang disetujui.

Fuzzing hanya boleh memakai data dan lingkungan uji, dengan jumlah request yang dibatasi dan dicatat.

Jangan menggunakan payload destruktif atau menguji target di luar scope.

## B4. CSRF, SSRF, CORS, dan browser security

Periksa relevansi:
- CSRF token dan SameSite cookie.
- Origin/Referer validation.
- CORS allowlist, credentials, dan preflight.
- SSRF pada fitur fetch URL, webhook, import, preview, atau image proxy.
- Redirect validation.
- Content Security Policy.
- HSTS.
- X-Content-Type-Options.
- Referrer-Policy.
- Permissions-Policy.
- Frame protection melalui CSP `frame-ancestors` atau mekanisme relevan.

Jangan melakukan request ke alamat internal atau metadata service. Verifikasi validasi melalui review kode dan test mock/fixture yang aman.

## B5. API security

Periksa:
- BOLA/IDOR.
- BFLA.
- Broken authentication.
- Excessive data exposure.
- Mass assignment.
- Unrestricted resource consumption.
- Rate limit.
- Pagination dan batas payload.
- Schema validation.
- Method allowlist.
- Content-Type handling.
- Error response.
- API versioning dan deprecation.
- Webhook signature dan replay protection.
- Idempotency pada operasi yang memerlukan.

## B6. File upload dan download

Periksa:
- Allowlist ekstensi dan MIME.
- Validasi signature/magic bytes bila sesuai.
- Batas ukuran dan jumlah file.
- Nama file yang aman.
- Randomized object key.
- Penyimpanan di lokasi yang tidak dapat dieksekusi.
- Hak akses object.
- Signed URL expiry dan scope.
- Malware scanning bila diperlukan.
- Penghapusan file yatim.
- Perlindungan terhadap zip bomb dan arsip berukuran ekstrem.
- Metadata sensitif dan nama file dalam response.

Jangan mengunggah malware atau file berbahaya. Gunakan fixture aman.

## B7. Secrets dan sensitive data

Periksa:
- Secret di source, history, build output, source map, log, dan konfigurasi.
- Public/private key dan token.
- Environment variable exposure.
- Service account permission.
- Data pribadi dalam response dan log.
- Data sensitif di cache, backup, analytics, dan error tracking.
- Redaction dan masking.

Jika secret ditemukan, jangan tampilkan nilainya. Catat lokasi, jenis secret, dan tindakan rotasi yang disarankan. Jangan mencoba menggunakan secret.

## B8. Dependency dan software supply chain

Periksa:
- Vulnerability pada dependency langsung/transitif.
- Paket usang atau tidak dipelihara.
- Dependency yang tidak digunakan.
- Lockfile dan reproducible install.
- Lifecycle/install scripts.
- Paket dari sumber tidak tepercaya.
- Dependency confusion risk bila relevan.
- Lisensi dan kewajiban distribusi.
- Build provenance dan integritas artifact bila tersedia.

Jangan memperbarui dependency selama audit baseline.

# C. Business logic dan abuse prevention

Audit logika bisnis secara khusus. Kerentanan logika bisnis sering tidak terdeteksi oleh scanner otomatis.

Periksa:
- Batas paket, kuota, kredit, poin, XP, dan entitlement.
- Status gratis, berbayar, trial, kedaluwarsa, diblokir, dan dibatalkan.
- Apakah backend memvalidasi hak fitur pada setiap operasi penting.
- Apakah nilai harga, diskon, pajak, kuantitas, atau status dapat dipercaya dari client.
- Apakah pengguna dapat melewati urutan proses.
- Apakah transaksi atau aksi dapat diulang untuk memperoleh keuntungan ganda.
- Apakah terdapat batas frekuensi, batas jumlah, dan batas nilai.
- Apakah kode undangan, voucher, referral, atau room code memiliki expiry dan scope.
- Apakah proses refund, pembatalan, dan rekonsiliasi konsisten.
- Apakah perubahan role atau entitlement memiliki audit trail.

Untuk sistem pembayaran:
- Gunakan sandbox.
- Validasi signature webhook.
- Validasi nominal, currency, reference, status, dan merchant/account.
- Jangan mempercayai redirect sukses dari browser.
- Terapkan idempotency dan rekonsiliasi.
- Uji duplicate webhook dengan fixture.
- Jangan melakukan pembayaran nyata tanpa persetujuan eksplisit.

# D. Multi-user, multi-role, dan tenant isolation

Buat matriks role × resource × operation.

Contoh matriks yang harus disesuaikan dengan kebijakan aplikasi:

| Role/status | Data sendiri | Data pengguna lain | Fitur premium | Administrasi |
|---|---|---|---|---|
| Pengguna gratis | Sesuai izin | Ditolak kecuali dibagikan | Ditolak sesuai paket | Ditolak |
| Pengguna premium | Sesuai izin | Ditolak kecuali dibagikan | Diizinkan sesuai entitlement | Ditolak |
| Admin | Sesuai kebijakan | Sesuai kewenangan | Sesuai kebijakan | Diizinkan sesuai role |
| Akun nonaktif | Dibatasi sesuai kebijakan | Ditolak | Ditolak | Ditolak kecuali prosedur khusus |

Periksa:
- Data ownership pada setiap query.
- Tenant ID dari sumber yang tepercaya.
- Filter ownership tidak boleh hanya bergantung pada parameter client.
- Policy diterapkan pada semua operasi.
- Export, search, report, attachment, dan storage tidak melewati isolasi.
- Background job membawa konteks tenant yang benar.
- Cache key menyertakan scope pengguna/tenant bila diperlukan.
- Admin privilege tidak diberikan hanya berdasarkan email atau metadata yang dapat dimanipulasi.

# E. Database, query, dan data integrity

## E1. Query efficiency

Periksa:
- N+1 query.
- Query berulang.
- Full table scan yang tidak diperlukan.
- Join mahal.
- SELECT kolom berlebihan.
- Pagination tidak stabil.
- Offset pagination pada dataset besar bila keyset lebih tepat.
- Filter/sort tanpa indeks yang sesuai.
- Query plan pada data uji yang representatif.
- Penggunaan function dalam predicate yang menghambat indeks.
- Query agregasi atau laporan yang terlalu sering dihitung ulang.
- Pola polling yang tidak efisien.

Jangan menyimpulkan query lambat hanya dari bentuk SQL. Gunakan `EXPLAIN`/`EXPLAIN ANALYZE` hanya pada lingkungan dan data yang aman serta pahami bahwa `ANALYZE` benar-benar menjalankan query.

## E2. Index dan schema

Periksa:
- Indeks pada foreign key dan kolom filter/join yang relevan.
- Indeks komposit dan urutan kolom.
- Indeks duplikat atau tidak digunakan.
- Unique constraint.
- Foreign key dan referential integrity.
- Check constraint.
- Default value.
- Nullable field.
- Tipe data dan presisi.
- Ukuran tabel dan pertumbuhan data bila metrik tersedia.
- Dampak indeks terhadap write amplification.

Jangan membuat atau menghapus indeks selama audit baseline.

## E3. Transaction dan concurrency

Periksa:
- Batas transaksi.
- Isolation level.
- Lock contention.
- Deadlock handling.
- Race condition.
- Lost update.
- Duplicate insert.
- Atomicity operasi multi-langkah.
- Retry yang aman.
- Idempotency key.
- Optimistic/pessimistic locking jika diperlukan.
- Konsistensi antara database dan layanan eksternal.

## E4. Data lifecycle

Periksa:
- Create/read/update/delete.
- Soft delete dan hard delete.
- Retention.
- Cascading delete.
- Data orphan.
- Archive.
- Export dan restore.
- Migrasi schema.
- Kompatibilitas data lama.
- Prosedur koreksi data.
- Audit trail.

Jangan menjalankan operasi penghapusan atau migrasi pada data nyata.

## E5. Connection dan pool

Periksa:
- Connection pool.
- Batas koneksi.
- Connection leak.
- Query timeout.
- Idle connection.
- Retry storm.
- Pool per instance/serverless invocation.
- Dampak scaling horizontal pada total koneksi database.

## E6. Backup dan recovery

Periksa:
- Frekuensi dan retensi backup.
- Enkripsi dan akses backup.
- Pemisahan backup dari sistem utama.
- Bukti restore test.
- Recovery Point Objective (RPO).
- Recovery Time Objective (RTO).
- Prosedur point-in-time recovery jika tersedia.
- Konsistensi backup database dan object storage.

Uji restore harus:
- Memakai database kosong yang terpisah, dengan hak akses menyerupai layanan hosting. Superuser lokal menyembunyikan kegagalan hak akses.
- Mencocokkan jumlah baris, isi, hak akses, function, policy, dan trigger, bukan hanya ada tidaknya tabel.
- Menyertakan baris terbesar yang diizinkan aplikasi.
- Mencakup backup yang dibuat pengguna dari UI: pulihkan di browser kosong, dua kali.

Baca paket layanan yang aktif sebelum menulis bahwa backup otomatis tersedia.

Jangan mengklaim backup dapat dipulihkan tanpa bukti restore test yang aman.

# F. Server load, scalability, dan cost efficiency

Audit ini harus membedakan inspeksi kode, pengukuran, dan proyeksi.

## F1. Pola penggunaan yang mahal

Periksa:
- Endpoint yang memicu banyak query.
- Search tanpa batas.
- Export/report sinkron.
- Polling terlalu sering.
- Realtime subscription berlebihan.
- Pengiriman file besar.
- Image transformation berulang.
- Background job yang tidak dibatasi.
- Retry tanpa backoff.
- Cache stampede.
- Cache invalidation yang terlalu luas.
- Endpoint publik yang dapat dipanggil tanpa autentikasi padahal memicu operasi mahal.

## F2. Resource

Amati bila tersedia:
- CPU.
- Memory.
- Network egress.
- Disk I/O.
- Database compute.
- Query count.
- Active connections.
- Queue depth.
- Job duration.
- Error rate.
- Cache hit/miss.
- Storage growth.
- External API calls.

## F3. Concurrency dan backpressure

Periksa:
- Batas concurrency.
- Rate limit per akun/IP/tenant sesuai risiko.
- Queue dan worker concurrency.
- Timeout.
- Retry dengan exponential backoff dan jitter.
- Circuit breaker jika relevan.
- Load shedding.
- Batas ukuran payload.
- Batas jumlah hasil.
- Degradasi yang aman ketika layanan pendukung lambat.

## F4. Cache

Periksa:
- Cacheability dan TTL.
- Cache key.
- Isolasi pengguna/tenant.
- Cache invalidation.
- Stale data.
- Stampede protection.
- Data sensitif.
- CDN cache headers.
- Browser cache.
- Risiko shared cache menyajikan response personal ke pengguna lain.

## F5. Model kapasitas dan biaya

Buat proyeksi berbasis asumsi yang dinyatakan. Contoh skenario analisis:
- 10 pengguna.
- 100 pengguna.
- 1.000 pengguna.
- 5.000 pengguna.
- Puncak pengguna aktif bersamaan.
- Penggunaan normal dan pola penggunaan ekstrem yang realistis.

Angka tersebut adalah skenario perhitungan, bukan izin untuk menjalankan load test.

Untuk setiap proyeksi, dokumentasikan:
- Asumsi request per pengguna.
- Query per request.
- Ukuran payload.
- Durasi aktivitas.
- Concurrency.
- Cache hit ratio yang diasumsikan.
- Biaya atau limit layanan yang diketahui.
- Ketidakpastian dan faktor yang belum diukur.

Jangan menyebut kapasitas pasti tanpa pengukuran representatif.

# G. Performance dan efisiensi aplikasi

## G1. Frontend/web

Periksa:
- Initial load dan rendering.
- Bundle size dan dependency berat.
- Code splitting dan lazy loading.
- Duplicate API calls.
- Request waterfall.
- Over-fetching.
- Image/font optimization.
- Layout shift.
- Long task.
- Memory leak.
- Event listener dan subscription cleanup.
- Browser cache dan compression.
- Rendering list besar.
- Debounce/throttle pada input yang memicu request.

Jika tersedia, ukur metrik seperti LCP, INP, CLS, TTFB, FCP, dan ukuran transfer. Cantumkan perangkat, browser, jaringan, cache state, dan tool pengukuran.

## G2. API/backend

Periksa:
- Response time.
- Throughput.
- Payload size.
- Serialization.
- CPU-bound work.
- Blocking I/O.
- Synchronous processing.
- Timeout.
- Duplicate computation.
- External service latency.
- Error rate dan retry.

## G3. Mobile

Periksa:
- Cold/warm startup.
- Frame time dan jank.
- Memory footprint.
- Battery/network usage bila alat tersedia.
- App size.
- Background activity.
- Offline behavior.
- Lifecycle dan state restoration.
- Rendering pada ukuran layar dan density berbeda.

## G4. Game/real-time app bila relevan

Periksa:
- Frame time dan stabilitas FPS.
- Draw calls dan material.
- Physics cost.
- Node/object count.
- Texture/audio memory.
- Resource loading dan unloading.
- Scene transition.
- Input latency.
- Save/load.
- Pause/resume.
- Device thermal behavior bila dapat diuji.
- Network synchronization dan authority bila multiplayer.

Jangan menerapkan kategori game pada aplikasi yang tidak memiliki fungsi tersebut.

# H. Functional QA, bug, dan regression

## H1. Pemetaan alur pengguna

Untuk setiap fitur utama, dokumentasikan:
- Prasyarat.
- Langkah normal.
- Hasil yang diharapkan.
- Kondisi gagal.
- Batas input.
- Hak akses.
- Data yang dibuat/diubah.
- Efek ke modul lain.

## H2. Form dan validasi

Uji:
- Field wajib/kosong.
- Spasi dan karakter khusus.
- Panjang minimum/maksimum.
- Format salah.
- Nilai batas.
- Duplikasi.
- Paste/autofill.
- Double click.
- Submit saat loading.
- Respons server gagal.
- Pesan validasi dan pemulihan.
- Isi formulir panjang, lalu keluar lewat setiap pintu: tombol tutup, pindah tab, pratinjau, tombol kembali, dan muat ulang.
- Impor berkas yang salah. Data lama tidak boleh tertimpa tanpa persetujuan.

## H3. Lifecycle dan state

Uji:
- Loading.
- Empty.
- Success.
- Error.
- Partial response.
- Session expired.
- Offline.
- Refresh halaman.
- Back/forward navigation.
- Tab ganda.
- App restart.
- State restoration.

## H4. Integration dan contract

Periksa:
- Frontend/backend contract.
- API version compatibility.
- Schema mismatch.
- Nullability.
- Enum/status baru.
- Error code.
- Angka yang sama di layar, ekspor, dan cetak.
- Harga, batas, dan janji pada teks dibandingkan dengan aturan di server.
- Date/time/timezone.
- Currency/decimal precision.
- Pagination metadata.
- Backward compatibility.

## H5. Regression

Untuk setiap bug:
- Buat langkah reproduksi minimal.
- Catat hasil aktual dan harapan.
- Buat test regresi bila memungkinkan.
- Identifikasi modul yang terdampak.
- Uji ulang alur terkait.
- Bila fitur pernah berjalan, sebutkan commit yang merusaknya.
- Jangan mengubah baseline sebelum bukti awal tersimpan.

# I. Resilience dan failure scenario

Dalam lingkungan uji yang disetujui, periksa secara terkendali:
- API timeout.
- Database timeout.
- Network interruption.
- Invalid/incomplete response.
- External service unavailable.
- Session expiry saat proses berjalan.
- Browser/app ditutup saat operasi.
- Duplicate request.
- Background job gagal.
- Queue tertunda.
- Cache unavailable.
- Storage upload gagal.

Nilai:
- Apakah error ditangani dengan jelas?
- Apakah operasi dapat diulang dengan aman?
- Apakah data tetap konsisten?
- Apakah pengguna mendapat status yang benar?
- Apakah sistem pulih otomatis atau membutuhkan intervensi?
- Apakah retry memperburuk beban?

Jangan memutus koneksi atau mematikan layanan bersama tanpa persetujuan.

# J. Infrastructure, deployment, dan configuration

Periksa:
- Pemisahan development/test/staging/production.
- Network exposure.
- Firewall dan ingress.
- TLS dan certificate lifecycle.
- Security headers.
- Secret management.
- Environment variable scope.
- Service account permission.
- Container image dan runtime.
- Serverless limits.
- CDN dan cache rules.
- Object storage access.
- Database network access.
- CI/CD permission.
- Branch protection dan approval.
- Build artifact.
- Deployment rollback.
- Migration sequencing.
- Infrastructure as Code drift.
- Perbedaan struktur database produksi dengan migrasi di repositori. Baca lagi sesaat sebelum laporan selesai.
- Debug mode dan development endpoint.

Jangan mengubah konfigurasi selama baseline audit.

# K. Observability dan operational readiness

Periksa:
- Structured logging.
- Request/correlation ID.
- Error tracking.
- Metrics.
- Distributed tracing bila relevan.
- Dashboard operasional.
- Alert threshold.
- Audit log untuk aktivitas sensitif.
- Redaction.
- Retention dan akses log.
- Monitoring database dan queue.
- Deteksi lonjakan biaya/resource.
- Runbook incident.
- Prosedur eskalasi.
- Perilaku panel pemantauan ketika sumber datanya sendiri gagal.

Pastikan log tidak menyimpan password, token, session cookie, secret, atau data pribadi yang tidak diperlukan.

# L. UI/UX, responsive, dan accessibility

## L1. Visual consistency

Periksa:
- Tipografi.
- Warna dan kontras.
- Spacing.
- Grid dan alignment.
- Ukuran komponen.
- Iconography.
- Hierarki visual.
- Konsistensi antarhalaman.
- Konsistensi label dan istilah.
- Status aktif/nonaktif.
- Penggunaan badge dan notifikasi.

## L2. Usability

Periksa:
- Navigasi mudah dipahami.
- Tujuan halaman jelas.
- CTA dan label spesifik.
- Feedback setelah aksi.
- Konfirmasi untuk tindakan destruktif.
- Undo/recovery jika relevan.
- Pesan error yang membantu.
- Alur tidak berulang tanpa alasan.
- Form tidak meminta informasi berlebihan.
- Pengguna mengetahui status proses.

## L3. Responsive dan touch

Uji breakpoint yang benar-benar didukung:
- Mobile kecil.
- Mobile umum.
- Tablet.
- Desktop.
- Orientasi portrait/landscape bila relevan.

Periksa:
- Overflow horizontal.
- Teks terpotong.
- Modal/dialog.
- Sticky/fixed element.
- Keyboard virtual menutupi field.
- Target sentuh.
- Scroll dan gesture.
- Layout pada zoom.
- Safe area pada perangkat mobile.

## L4. Accessibility

Gunakan WCAG 2.2 AA sebagai target bila sesuai dengan jenis aplikasi dan kebutuhan proyek.

Periksa:
- Keyboard navigation.
- Visible focus.
- Semantic HTML.
- Heading structure.
- Accessible name/label.
- Form error association.
- Alt text.
- Color contrast.
- Status announcement.
- Reduced motion.
- Zoom dan reflow.
- Screen reader smoke test bila alat tersedia.

Jangan menyatakan conformant WCAG hanya dari pemeriksaan otomatis. Catat kombinasi manual dan automated checks.

# M. Platform-specific checks

Terapkan hanya bagian yang sesuai stack aktual.

## M1. Supabase/PostgreSQL

- RLS aktif pada tabel yang dapat diakses client.
- Policy SELECT/INSERT/UPDATE/DELETE sesuai kebutuhan.
- Tidak ada policy permisif yang tidak disengaja.
- `USING` dan `WITH CHECK` dievaluasi.
- Grants dan privileges minimum.
- Service role hanya pada lingkungan server tepercaya.
- RPC/function memiliki hak eksekusi yang tepat.
- `SECURITY DEFINER` direview dengan cermat.
- Search path function aman.
- Storage policies dan object ownership.
- Auth redirect, JWT validation, dan session handling.
- Realtime channel dan filter.
- Edge Function auth, validation, timeout, dan rate limit.
- Migration konsisten dan dapat ditinjau.
- Query/index dan connection behavior.

**Setelan API**
- Catat nilai **Max Rows** pada setelan API proyek sebagai konfigurasi yang diamati. Jangan mengubahnya selama audit baseline.
- Uji daftar yang melebihi nilai itu: apakah hasilnya terpotong tanpa peringatan?
- Max Rows bukan pengganti pagination, rate limit, atau perlindungan beban database.

**JWT signing key dan API key**
- Pada halaman JWT signing keys, catat algoritma kunci yang sedang digunakan, misalnya HS256 atau ES256, dan status setiap kunci. Jangan menyalin secret atau private key ke laporan.
- Cocokkan dengan algoritma pada log autentikasi. Permintaan dari dashboard dapat memakai algoritma yang berbeda dari pengguna aplikasi.
- Pastikan backend menerima algoritma yang aktif, dan tetap benar ketika kunci dirotasi atau layanan kunci tidak terjangkau.
- Bedakan JWT signing key dari Supabase API keys. Keduanya diatur di tempat berbeda dan memiliki risiko berbeda.
- Periksa apakah publishable/anon key hanya digunakan di client sesuai desain.
- Periksa apakah secret/service-role key tidak terekspos ke client, bundle, log, atau source map.

**RLS per operasi**

| Tabel/view/function | Terbuka lewat API? | RLS | SELECT | INSERT | UPDATE | DELETE | Role yang diuji | Bukti |
|---|---|---|---|---|---|---|---|---|
| `[NAMA]` | Ya/Tidak | Aktif/Tidak | Status | Status | Status | Status | anon, pemilik, pengguna lain, admin | `[TEST ID]` |

- Uji setiap operasi yang relevan pada role dan konteks pengguna yang berbeda dengan data sintetis.
- Catat tabel yang dapat diakses melalui API tetapi belum memiliki policy atau pengujian.
- Sesudah operasi yang ditolak, periksa isi tabel. Jawaban tanpa error belum berarti data tidak berubah.

Jangan menganggap RLS aman hanya karena policy ada. Uji policy per role dan operasi menggunakan data sintetis.

## M2. Cloudflare Workers/Pages/R2/D1

- Worker routes dan route precedence.
- Binding dan environment separation.
- Secret binding, bukan hardcoded secret.
- Authentication dan authorization di setiap handler.
- CPU/time limits dan ukuran payload.
- Cache API/CDN cache rules.
- Cache key dan isolasi data pengguna.
- CORS dan security headers.
- R2 bucket access, signed URL, object key, dan upload validation.
- D1 query parameterization, index, transaction, dan query limits. Uji batas milik platform pada mesin yang sebenarnya, misalnya panjang pola LIKE dan jumlah parameter.
- Durable Objects/Queues/KV bila digunakan.
- Retry, timeout, dan idempotency.
- Observability dan deployment rollback.

## M3. Android native

- AndroidManifest permissions.
- Exported activities/services/receivers/providers.
- Deep link dan intent handling.
- Network Security Config.
- Cleartext traffic.
- Secure storage untuk token.
- Backup behavior dan data extraction rules.
- WebView configuration bila digunakan.
- PendingIntent flags.
- File provider.
- TLS validation.
- Debuggable/release build.
- Signing configuration dan key handling.
- Dependency dan target SDK.
- Runtime permission.
- Lifecycle, process death, dan offline state.

## M4. Web/React/Next.js

- Client/server boundary.
- Server actions dan route handlers.
- Middleware dan route protection.
- Hydration dan state mismatch.
- Cache/revalidation.
- Source map exposure.
- Environment variable exposure.
- Server-side rendering data leakage.
- Open redirect.
- Image optimization endpoint.
- CSP dan security headers.
- API route authorization.

## M5. Godot/game

- Scene/resource loading.
- Node lifecycle dan signal cleanup.
- Resource duplication/leak.
- Frame time dan physics cost.
- Input mapping dan touch control.
- Save data integrity.
- Asset import dan memory.
- Multiplayer authority dan validation jika ada.
- File access dan mod/user content jika relevan.
- Pause/resume dan scene transition.
- Device compatibility.

---

# 6. Matriks pengujian wajib

Matriks berikut harus disesuaikan dengan fitur dan kebijakan aplikasi. Jangan menganggap contoh role atau hasil yang diharapkan sebagai kebijakan universal.

## 6.1 Role × resource × operation

| Role | Resource | Read | Create | Update | Delete | Export/Admin |
|---|---|---|---|---|---|---|
| Role A | Data sendiri | Belum diuji | Belum diuji | Belum diuji | Belum diuji | Belum diuji |
| Role A | Data pengguna lain | Belum diuji | Belum diuji | Belum diuji | Belum diuji | Belum diuji |
| Role B | Data sendiri | Belum diuji | Belum diuji | Belum diuji | Belum diuji | Belum diuji |
| Admin | Data sesuai kewenangan | Belum diuji | Belum diuji | Belum diuji | Belum diuji | Belum diuji |

## 6.2 Account state × feature

Uji status akun yang benar-benar ada, misalnya:
- Aktif.
- Belum diverifikasi.
- Trial.
- Gratis.
- Premium.
- Kedaluwarsa.
- Ditangguhkan.
- Dinonaktifkan.
- Dihapus/soft-deleted.

Catat fitur yang boleh dan tidak boleh diakses menurut kebijakan resmi aplikasi.

## 6.3 Network state × workflow

Uji:
- Normal.
- Latency tinggi yang disimulasikan secara lokal.
- Request timeout.
- Offline sebelum submit.
- Offline setelah submit.
- Response tidak lengkap.
- Session expired.
- Retry setelah error.

## 6.4 Boundary dan input matrix

Uji nilai:
- Kosong.
- Minimum.
- Maksimum.
- Satu di bawah minimum.
- Satu di atas maksimum.
- Tipe salah.
- Format salah.
- Duplikat.
- Unicode/karakter khusus.
- Nilai null jika diperbolehkan.
- `Content-Type` dan encoding yang salah.
- Request ganda.
- Ukuran payload tepat di batas dan sedikit di atasnya.

## 6.5 Device dan viewport matrix

Catat:
- OS/perangkat.
- Browser/app version.
- Resolusi dan density.
- Viewport.
- Orientasi.
- Input keyboard/touch.
- Kondisi jaringan.

## 6.6 Keterlacakan fitur → risiko → test → bukti

Untuk setiap fitur dan endpoint dalam inventory, tautkan risiko yang relevan, test case, status hasil, dan bukti.

| Item inventory | Jenis | Risiko | Test ID | Status | Bukti | Temuan |
|---|---|---|---|---|---|---|
| `[FITUR / ENDPOINT]` | Fitur/Endpoint | `[RISIKO]` | `[ID]` | `[STATUS]` | `[FILE / LOG]` | `[ID ATAU -]` |

Laporkan coverage dari item yang benar-benar diuji dibanding item yang teridentifikasi:

| Ukuran | Diuji | Teridentifikasi | Persen |
|---|---|---|---|
| Fitur, perilaku | `[N]` | `[N]` | `[%]` |
| Endpoint, hak akses | `[N]` | `[N]` | `[%]` |
| Endpoint, perilaku dan input buruk | `[N]` | `[N]` | `[%]` |
| Kode yang dibaca langsung | `[N BARIS]` | `[N BARIS]` | `[%]` |

- Jangan menyimpulkan cakupan menyeluruh dari jumlah test saja.
- Pisahkan coverage hak akses dari coverage perilaku.
- Item tanpa test tetap ditulis dengan status `NOT TESTED`.

---

# 7. Standar test dan pengukuran

## 7.1 Jenis pemeriksaan

| Jenis | Tujuan | Contoh |
|---|---|---|
| Static analysis | Menemukan pola berisiko pada kode | Linter, type checker, SAST |
| Dependency analysis | Menemukan paket rentan | Lockfile/dependency scanner |
| Unit test | Menguji fungsi terisolasi | Validation, calculation |
| Integration test | Menguji kontrak antar komponen | API + database test |
| End-to-end test | Menguji alur pengguna | Login hingga menyimpan data |
| Dynamic security test | Memeriksa perilaku aplikasi berjalan | Test aman di staging |
| Performance test | Mengukur performa | Profiling, load terbatas |
| Manual review | Menilai konteks dan usability | Access control, UX |
| Recovery test | Memeriksa pemulihan | Restore drill di lingkungan uji |

## 7.2 Catatan wajib untuk setiap test

- Test ID.
- Tingkat risiko operasional (lihat tabel di bawah).
- Tujuan.
- Lingkungan.
- Commit/version.
- Tool dan versinya.
- Perintah atau langkah.
- Data/fixture yang digunakan.
- Waktu dan durasi.
- Hasil yang diharapkan.
- Hasil aktual.
- Log/meterik yang relevan dan sudah disensor.
- Status.
- Lokasi berkas bukti.
- Batasan.

Tingkat risiko operasional:

| Tingkat | Arti | Syarat |
|---|---|---|
| **Read-only** | Tidak mengubah data | Lingkungan berada dalam scope |
| **Menulis data sintetis** | Membuat atau mengubah fixture | Lingkungan terisolasi, data dapat dibersihkan |
| **Berpotensi berdampak pada layanan** | Beban, biaya, atau gangguan mungkin terjadi | Persetujuan tertulis, batas beban, dan kondisi penghentian |

## 7.3 Status hasil

Gunakan status berikut secara konsisten:

| Status | Definisi |
|---|---|
| PASS | Test dijalankan dan hasil memenuhi kriteria |
| FAIL | Test dijalankan dan hasil tidak memenuhi kriteria |
| BASELINE | Pengukuran tanpa target yang disepakati. Kelulusan belum dapat ditentukan |
| PARTIAL | Hanya sebagian skenario atau kondisi berhasil diperiksa |
| NOT TESTED | Belum dilakukan |
| BLOCKED | Tidak dapat dilakukan karena akses, alat, izin, atau lingkungan |
| NOT APPLICABLE | Tidak relevan dengan aplikasi |

`BASELINE`, `NOT TESTED`, `BLOCKED`, dan `NOT APPLICABLE` bukan PASS.

## 7.4 Baseline performa

Untuk setiap pengukuran, catat:
- Environment dan spesifikasi mesin.
- Versi aplikasi dan commit.
- Browser/perangkat/runtime.
- Kondisi jaringan.
- Cache cold/warm.
- Dataset dan ukuran data.
- Jumlah request.
- Concurrency.
- Durasi.
- Warm-up.
- p50, p90, p95, p99 bila sampel cukup.
- Throughput.
- Error rate.
- CPU/memory.
- Database query/connection.
- Payload dan transfer size.

Bandingkan hasil dengan target pada bagian 2.3. Tanpa target, gunakan status `BASELINE`.

Jangan membandingkan dua angka jika kondisi pengukurannya berbeda tanpa menjelaskan perbedaannya.

## 7.5 Batas load test

Jika belum ada persetujuan tertulis mengenai RPS, concurrency, durasi, target, dan kondisi penghentian, status load test adalah **BLOCKED / NOT APPROVED**.

Mulai dari pengukuran satu pengguna dan profiling lokal. Naikkan beban bertahap hanya dalam batas yang disetujui. Jangan menguji kapasitas maksimum pada production.

## 7.6 Aturan mutu bukti

Aturan ini berasal dari kesalahan yang benar-benar terjadi saat playbook dijalankan.

**Sebelum test**
- Tulis hasil yang diharapkan lebih dulu. Kriteria PASS tidak boleh menerima jawaban berhasil dan gagal sekaligus.
- Sertakan pembanding positif pada setiap test "tidak ada error". Buktikan bahwa alatnya mampu mendeteksi error.
- Pastikan harness memuat build yang benar dan melayani file statis. Bila tidak, 404 dapat menjadi temuan palsu.

**Saat test**
- Periksa efek samping di database, bukan hanya kode jawaban HTTP.
- Klik yang gagal harus menggagalkan test, bukan dilewati.
- Tunggu proses memuat selesai sebelum menilai layar kosong. Lihat screenshot-nya, jangan hanya jalankan skripnya.
- Jalankan test yang bergantung urutan sesuai urutannya. Test yang merusak data tidak boleh memakai fixture bersama.

**Sesudah test**
- Baca ulang log bukti dan cocokkan dengan status yang dicatat.
- Jika status dikoreksi, ganti juga nilai dan berkas buktinya, dan catat koreksinya.
- Setiap test yang dijalankan harus memiliki berkas bukti.
- Ubah dugaan menjadi reproduksi bila aman. Jika tidak bisa, tulis `Suspected`.
- Hitung ulang semua angka ringkasan dari data mentah, bukan dari ringkasan sebelumnya.
- Simpan log di luar proses yang dapat hilang ketika mesin dimulai ulang.

**Sebelum menulis rekomendasi**
- Coba sendiri jalan sementara yang disarankan.
- Buat prototipe untuk perbaikan yang berisiko.
- Hitung function dan modul mana yang benar-benar dipanggil oleh test bawaan.

---

# 8. Standar severity dan confidence

## 8.1 Severity

| Severity | Pedoman |
|---|---|
| Critical | Kompromi serius terhadap sistem/data atau kontrol inti, dengan dampak sangat besar dan jalur yang masuk akal |
| High | Akses tidak sah ke data/fungsi penting, bypass otorisasi, atau kegagalan fungsi utama yang signifikan |
| Medium | Dampak nyata tetapi terbatas, membutuhkan kondisi tertentu, atau memengaruhi sebagian fungsi/pengguna |
| Low | Dampak kecil, cakupan terbatas, atau risiko yang sulit dimanfaatkan |
| Informational | Hardening, observasi, atau saran tanpa kerentanan/bug yang terbukti |

Severity mempertimbangkan dampak, cakupan, exploitability, prasyarat, dan konteks bisnis. Jangan menentukan severity hanya dari kata kunci scanner.

## 8.2 Confidence

- **High:** bukti langsung dan dapat direproduksi atau terlihat jelas pada alur kode.
- **Medium:** bukti cukup kuat tetapi sebagian kondisi belum dapat diuji.
- **Low:** indikasi awal atau dugaan yang memerlukan verifikasi lebih lanjut.

## 8.3 CVSS

Gunakan CVSS 4.0 bila sesuai untuk kerentanan keamanan yang dapat dinilai. Sertakan vector dan alasan. Jangan gunakan CVSS untuk masalah visual, usability, atau bug non-security yang tidak cocok dengan model tersebut.

---

# 9. Format pencatatan temuan

Setiap temuan harus menggunakan format berikut.

## [FINDING-ID] Judul temuan

- **Kategori:** Security / Bug / Regression / Performance / Database / Infrastructure / UX / Accessibility / Other
- **Severity:** Critical / High / Medium / Low / Informational
- **Confidence:** High / Medium / Low
- **Status:** Confirmed / Reproduced / Suspected / Remediated / Accepted Risk / False Positive
- **Komponen:** `[MODUL/ENDPOINT/HALAMAN/TABEL]`
- **Lokasi bukti:** `[FILE:LINE / ENDPOINT / LOG / TEST / METRIC]`
- **Lingkungan:** `[LOCAL/TEST/STAGING]`
- **Asal regresi:** `[COMMIT, BILA DIKETAHUI]`

### Ringkasan
Jelaskan masalah secara singkat.

### Bukti
Cantumkan bukti minimal yang cukup, tanpa secret atau data pribadi.

### Dampak
Jelaskan dampak teknis dan bisnis serta pihak yang dapat terdampak.

### Skenario
Jelaskan kondisi atau jalur kegagalan/penyalahgunaan. Hindari instruksi eksploitasi di luar scope.

### Langkah reproduksi aman
1. ...
2. ...
3. ...

### Hasil aktual
...

### Hasil yang diharapkan
...

### Penyebab yang didukung bukti
...

### Rekomendasi
...

### Test verifikasi/regresi
...

### Batasan
...

---

# 10. Prioritas perbaikan dan risk register

Susun perbaikan dengan urutan umum:
1. Critical.
2. High.
3. Medium.
4. Low.
5. Informational.

Namun, urutan akhir harus mempertimbangkan:
- Eksposur internet.
- Sensitivitas data.
- Jumlah pengguna terdampak.
- Kemudahan penyalahgunaan.
- Dampak bisnis dan operasional.
- Ketergantungan antarperbaikan.
- Risiko perubahan.
- Ketersediaan mitigasi sementara.

Gunakan tabel:

| ID | Temuan | Severity | Confidence | Dampak | Prioritas | Owner | Target | Status |
|---|---|---|---|---|---|---|---|---|
| F-001 | `[JUDUL]` | `[LEVEL]` | `[LEVEL]` | `[RINGKASAN]` | `[P1-P5]` | `[OWNER]` | `[TANGGAL]` | Open |

Prioritas contoh:
- P1: segera ditangani.
- P2: sebelum rilis berikutnya atau dalam jangka pendek.
- P3: dijadwalkan pada sprint terdekat.
- P4: perbaikan terencana.
- P5: peningkatan opsional.

---

# 11. Deliverables audit

Simpan hasil audit pada direktori terpisah, misalnya `audit/` atau lokasi laporan yang disetujui. Jangan menaruh laporan berisi detail sensitif ke lokasi publik.

Dokumen dibagi dua. Dokumen **wajib** ada pada setiap audit. Dokumen **bila relevan** dibuat hanya jika syaratnya terpenuhi, dan alasannya dicatat di `AUDIT_SCOPE.md`.

| Dokumen | Status | Dibuat ketika |
|---|---|---|
| `AUDIT_SCOPE.md` | Wajib | Fase 0 |
| `AUDIT_REPORT.md` | Wajib | Fase 9 |
| `AUDIT_FINDINGS.md` | Wajib | Fase 3 sampai 8 |
| `AUDIT_COVERAGE.md` | Wajib | Fase 1 sampai 9. Memuat inventory bila tidak dibuat terpisah |
| `AUDIT_TEST_RESULTS.md` | Wajib | Fase 4 sampai 8 |
| `AUDIT_RECOMMENDATIONS.md` | Wajib | Fase 9 |
| `AUDIT_ARCHITECTURE.md` | Bila relevan | Lebih dari satu layanan, atau ada database dan integrasi eksternal |
| `AUDIT_INVENTORY.md` | Bila relevan | Inventory terlalu panjang untuk `AUDIT_COVERAGE.md` |
| `AUDIT_THREAT_MODEL.md` | Bila relevan | Ada login, data pribadi, pembayaran, atau API publik |
| `AUDIT_PERFORMANCE.md` | Bila relevan | Performa atau biaya masuk scope |
| `AUDIT_DATABASE.md` | Bila relevan | Ada database |
| `AUDIT_UX_REVIEW.md` | Bila relevan | Ada antarmuka pengguna |
| `AUDIT_REGRESSION_MATRIX.md` | Bila relevan | Ada temuan yang perlu diuji ulang pada rilis berikutnya |

## 11.1 `AUDIT_REPORT.md`

Ringkasan eksekutif, scope, metode, temuan prioritas, hasil per kategori, keterbatasan, dan kesimpulan.

## 11.2 `AUDIT_FINDINGS.md`

Seluruh temuan dengan format standar, bukti, severity, confidence, reproduksi, dan rekomendasi.

## 11.3 `AUDIT_COVERAGE.md`

Inventory area yang:
- Sudah diperiksa.
- Sudah diuji dan lulus.
- Gagal.
- Diperiksa sebagian.
- Belum diuji.
- Terhalang.
- Tidak relevan.

Sertakan matriks keterlacakan dan angka coverage dari bagian 6.6.

## 11.4 `AUDIT_TEST_RESULTS.md`

Perintah, tool, versi, hasil build/lint/type check/test/scanner, durasi, dan output yang telah disensor.

## 11.5 `AUDIT_RECOMMENDATIONS.md`

Rencana remediasi terurut, dependency perbaikan, risiko perubahan, dan test verifikasi.

## 11.6 `AUDIT_SCOPE.md`

Otorisasi, commit, lingkungan, target/SLO, pengecualian, bagian playbook yang berlaku, penyimpangan selama audit, dan perubahan pada branch utama.

## 11.7 Paket bukti

Log, hasil mentah, skrip test, dan screenshot yang dirujuk oleh laporan. Sebelum dikirim:
- Pastikan setiap lokasi bukti yang disebut di laporan benar-benar ada.
- Pindai secret, token, email, nomor telepon, nomor rekening, dan nama orang nyata, termasuk pada screenshot. Uji dulu bahwa pemindainya menemukan contoh yang memang ada.
- Jangan masukkan file `.env`, kunci uji, atau salinan database.

---

# 12. Format laporan akhir

Laporan final harus disajikan dengan urutan berikut.

## 12.1 Ringkasan eksekutif
- Kondisi umum aplikasi.
- Jumlah temuan per severity.
- Risiko tertinggi.
- Area yang belum dapat diuji.
- Kesiapan rilis berdasarkan bukti dan kriteria yang disepakati. Bila kriteria belum ada, tulis belum dapat ditentukan atau pakai checklist rilis proyek dan sebutkan sumbernya.

Hindari label “aman sepenuhnya” atau “bebas bug”.

## 12.2 Scope dan metode
- Nama aplikasi.
- Commit/version.
- Lingkungan.
- Akun/role uji.
- Tools dan versi.
- Perintah yang dijalankan.
- Waktu/durasi.
- Batas beban.
- Pengecualian.

## 12.3 Temuan prioritas
Tabel ringkas ID, judul, severity, confidence, bukti, dan rekomendasi.

## 12.4 Temuan terperinci
Gunakan format pada Bagian 9.

## 12.5 Hasil test
- PASS.
- FAIL.
- PARTIAL.
- NOT TESTED.
- BLOCKED.
- NOT APPLICABLE.
- BASELINE.

Sertakan alasan untuk test yang tidak dijalankan.

## 12.6 Performa dan database
- Metrik aktual.
- Metode ukur.
- Kondisi test.
- Bottleneck yang terbukti.
- Estimasi berbasis asumsi.
- Area yang belum terukur.

## 12.7 UI/UX dan accessibility
- Halaman/alur yang diperiksa.
- Viewport/perangkat.
- Temuan visual dan usability.
- Temuan aksesibilitas.
- Bukti screenshot bila aman.

## 12.8 Coverage gap dan keterbatasan
Jelaskan apa yang belum diperiksa, mengapa, dampaknya terhadap kesimpulan, dan akses/alat yang diperlukan.

## 12.9 Rencana tindak lanjut
Urutkan remediasi, owner, prioritas, dependensi, dan test verifikasi.

## 12.10 Pernyataan batas kesimpulan
Tuliskan bahwa audit merupakan pemeriksaan berdasarkan scope, waktu, versi, akses, alat, dan metode yang dicatat. Hasil tidak menjamin seluruh kerentanan, bug, atau risiko telah ditemukan.

---

# 13. Instruksi operasional untuk AI coding agent

Gunakan instruksi berikut saat menjalankan audit pada repositori.

1. Mulai dengan membaca struktur proyek, dokumentasi, package manifest, konfigurasi, migration, dan test yang tersedia.
2. Identifikasi bahasa, framework, database, hosting, dan layanan eksternal berdasarkan bukti. Jangan menebak.
3. Catat commit hash dan status working tree sebelum melakukan pemeriksaan.
4. Jangan mengubah file, dependency, konfigurasi, schema, atau data selama audit baseline.
5. Periksa isi script sebelum menjalankan command yang dapat mengubah data atau menghubungi layanan eksternal.
6. Jangan mencetak isi `.env`, private key, token, password, cookie, atau credential. Jika perlu memastikan keberadaan secret, laporkan nama variabel atau lokasi secara redacted.
7. Jangan menjalankan migrasi, seed, reset, truncate, delete, deploy, atau command destruktif.
8. Jangan menjalankan test yang mengakses production atau mengirim transaksi/notifikasi nyata.
9. Jalankan pemeriksaan statis dan test terisolasi terlebih dahulu.
10. Sebelum dynamic test yang menulis data, pastikan environment dan fixture aman serta disetujui.
11. Sebelum performance/load test, pastikan batas beban tertulis dan disetujui.
12. Jika sebuah tool tidak tersedia, catat keterbatasan; jangan mengarang hasil.
13. Jika test gagal karena konfigurasi atau environment, bedakan kegagalan test harness dari bug aplikasi.
14. Setiap temuan harus menyebut file dan baris atau bukti setara jika tersedia.
15. Jangan menyimpulkan seluruh aplikasi telah diperiksa hanya dari sampling beberapa file.
16. Gunakan pencarian menyeluruh dan inventory untuk menghindari area penting terlewat.
17. Hindari mengulang temuan yang sama; kelompokkan akar masalah yang sama dan catat semua lokasi terdampak.
18. Simpan laporan di direktori yang disetujui, bukan di folder publik atau folder yang ikut ter-deploy.
19. Setelah audit baseline selesai, berhenti dan sajikan temuan serta rencana perbaikan.
20. Tunggu persetujuan terpisah sebelum melakukan remediasi.
21. Pilih bagian playbook yang relevan dengan stack dan fitur, lalu catat alasannya (4.1).
22. Catat target/SLO sebelum mengukur. Jangan membuat target sendiri untuk menyatakan lulus (2.3).
23. Beri tingkat risiko operasional pada setiap test sebelum menjalankannya (7.2).
24. Ikuti langkah eskalasi begitu menemukan masalah mendesak (2.2).
25. Periksa ulang semua temuan Critical dan High sebelum menutup laporan.
26. Laporkan kesalahan sendiri, termasuk angka yang pernah disampaikan dan ternyata keliru.

---

# 14. Prompt siap pakai untuk memulai audit

Salin prompt berikut dan isi informasi proyek pada Bagian 2.

```text
Bertindaklah sebagai Audit Lead yang mengoordinasikan Security Engineer,
QA Engineer, Performance Engineer, Backend/Database Engineer, serta
UX/UI dan Accessibility Reviewer.

Lakukan Comprehensive Application Audit & Reliability Assessment
berdasarkan dokumen audit ini.

Mulai dengan Fase 0 dan Fase 1:
1. Konfirmasi scope, otorisasi, lingkungan, akun uji, data uji, pengecualian,
   dan batas beban.
2. Inventarisasi repositori, arsitektur, route, halaman, fitur, endpoint,
   database, storage, autentikasi, integrasi, dependency, deployment,
   dan test.
3. Catat commit hash dan status working tree.
4. Buat peta aliran data dan daftar komponen.
5. Susun risk assessment dan rencana audit yang disesuaikan dengan stack.
   Pilih hanya bagian playbook yang relevan dan sebutkan alasannya.
6. Catat target/SLO yang sudah ditetapkan. Jika belum ada, laporkan metrik
   sebagai BASELINE dan jangan mengarang kriteria lulus.

Jangan mengubah kode, konfigurasi, dependency, schema, atau data.
Jangan menjalankan test destruktif, test production, atau load test
tanpa persetujuan dan batas yang jelas.

Setelah inventory dan rencana audit disajikan, lanjutkan hanya dengan
pemeriksaan aman yang diizinkan. Untuk aktivitas yang berisiko terhadap
data, layanan, biaya, atau pengguna, berhenti dan minta persetujuan.

Beri setiap test tingkat risiko: read-only, menulis data sintetis, atau
berpotensi berdampak pada layanan. Jika menemukan kompromi aktif, secret
terekspos, akses lintas pengguna, atau risiko kehilangan data, hentikan
test terkait dan segera laporkan. Jangan memakai atau merotasi secret.

Gunakan status PASS, FAIL, PARTIAL, BASELINE, NOT TESTED, BLOCKED, dan
NOT APPLICABLE secara akurat. Setiap temuan harus memiliki bukti,
severity, confidence, dampak, reproduksi aman, rekomendasi, dan
test verifikasi.

Jangan mengklaim audit lengkap, aman sepenuhnya, atau bebas bug.
Dokumentasikan seluruh keterbatasan dan coverage gap.
Tautkan setiap fitur dan endpoint ke risiko, test, status, dan bukti.
Periksa ulang semua temuan Critical dan High sebelum laporan selesai.

Hasilkan dokumen wajib:
- AUDIT_SCOPE.md
- AUDIT_REPORT.md
- AUDIT_FINDINGS.md
- AUDIT_COVERAGE.md
- AUDIT_TEST_RESULTS.md
- AUDIT_RECOMMENDATIONS.md

Buat dokumen lain pada bagian 11 hanya bila syaratnya terpenuhi.

Jangan melakukan remediasi sampai saya memberikan persetujuan terpisah.
```

---

# 15. Checklist sebelum audit dinyatakan selesai

## Scope dan discovery
- [ ] Otorisasi dan batas lingkungan tercatat.
- [ ] Commit/version tercatat.
- [ ] Status working tree tercatat.
- [ ] Inventory halaman, route, modul, dan endpoint dibuat.
- [ ] Database, storage, dan integrasi dipetakan.
- [ ] Role dan status akun uji diidentifikasi.
- [ ] Pengecualian terdokumentasi.
- [ ] Target/SLO dicatat, atau dinyatakan belum ditetapkan.
- [ ] Bagian playbook yang berlaku dipilih dengan alasan.
- [ ] Alat test terbukti mengarah ke lingkungan uji.

## Security
- [ ] Authentication diperiksa.
- [ ] Authorization dan ownership diperiksa.
- [ ] Isolasi tenant diperiksa bila relevan.
- [ ] Input/output handling diperiksa.
- [ ] API security diperiksa.
- [ ] File handling diperiksa.
- [ ] Secret dan sensitive data diperiksa.
- [ ] Dependency dan konfigurasi diperiksa.
- [ ] Business logic dan abuse case diperiksa.
- [ ] Regresi input dan payload dijalankan dalam batas yang disetujui.
- [ ] Untuk Supabase: Max Rows, algoritma dan status JWT signing key, pemakaian API key, dan RLS per operasi dicatat.
- [ ] Temuan mendesak sudah dieskalasi saat ditemukan.

## Database dan performa
- [ ] Query dan pola N+1 diperiksa.
- [ ] Index dan query plan dinilai pada lingkungan aman.
- [ ] Transaction dan concurrency diperiksa.
- [ ] Connection pool dan timeout diperiksa.
- [ ] Cache dan isolasi cache diperiksa.
- [ ] Resource dan bottleneck dinilai.
- [ ] Batas load test dipatuhi.
- [ ] Proyeksi dipisahkan dari pengukuran aktual.
- [ ] Restore backup diuji, atau dinyatakan belum terbukti.
- [ ] Struktur produksi dibandingkan dengan migrasi repositori bila aksesnya tersedia.

## QA dan reliability
- [ ] Build/lint/type check dijalankan bila tersedia.
- [ ] Unit/integration/E2E test dinilai.
- [ ] Alur utama diuji.
- [ ] Negative dan boundary test diuji.
- [ ] Failure scenario diperiksa secara aman.
- [ ] Cross-module regression diperiksa.
- [ ] Bug memiliki reproduksi dan bukti.
- [ ] Alur diuji sebagai pengguna yang sebenarnya, dua tab, dan dua perangkat.
- [ ] Temuan Critical dan High diperiksa ulang.

## UX dan accessibility
- [ ] Halaman utama dan alur penting ditinjau.
- [ ] Breakpoint yang didukung diperiksa.
- [ ] Loading/empty/error/success state diperiksa.
- [ ] Keyboard/focus/label/contrast diperiksa.
- [ ] Temuan visual dipisahkan dari bug fungsional.

## Pelaporan
- [ ] Semua temuan memiliki severity dan confidence.
- [ ] Temuan duplikat dikonsolidasikan.
- [ ] PASS hanya diberikan pada test yang benar-benar dijalankan.
- [ ] Coverage gap dan blocked test dicatat.
- [ ] Matriks keterlacakan lengkap, dan coverage dihitung dari item inventory.
- [ ] Setiap test memiliki tingkat risiko dan berkas bukti.
- [ ] Semua angka ringkasan dihitung ulang dari data mentah.
- [ ] Dokumen wajib tersedia.
- [ ] Laporan dan rekomendasi disimpan.
- [ ] Tidak ada secret atau data pribadi dalam laporan.
- [ ] Tidak ada perubahan kode selama baseline audit.
- [ ] Remediasi menunggu persetujuan terpisah.

---

# 16. Penutup

Audit yang baik bukan audit yang menghasilkan daftar temuan paling panjang, melainkan audit yang memiliki cakupan terukur, bukti yang dapat diverifikasi, metode yang dapat diulang, batas operasional yang aman, dan rekomendasi yang dapat ditindaklanjuti.

Hasil audit harus membantu pemilik aplikasi menjawab lima pertanyaan:

1. Bagian apa yang sudah diperiksa dan dengan metode apa?
2. Masalah apa yang benar-benar ditemukan dan seberapa besar risikonya?
3. Apa dampaknya terhadap pengguna, data, keamanan, performa, dan biaya?
4. Bagian mana yang belum dapat diperiksa dan apa yang dibutuhkan untuk menutup gap tersebut?
5. Perbaikan apa yang harus dilakukan lebih dahulu dan bagaimana membuktikan perbaikannya?

**Pernyataan batas:** dokumen ini adalah pedoman audit, bukan sertifikasi keamanan. Tidak ada audit yang dapat menjamin seluruh kelemahan telah ditemukan. Kesimpulan hanya berlaku untuk versi, scope, lingkungan, akses, metode, dan waktu pemeriksaan yang didokumentasikan.
