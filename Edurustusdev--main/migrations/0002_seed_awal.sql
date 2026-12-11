-- Data awal: struktur (pilar, kategori), katalog 5 aplikasi, preset prompt, dan pengaturan situs.
-- TIDAK ada artikel, kutipan pengguna, atau angka contoh: konten editorial ditulis lewat CMS.
INSERT INTO application_categories (id, name, slug, description, intro_md, sort_order) VALUES
('pil-teacher-tools','Teacher Tools','teacher-tools','Alat praktis untuk mengurangi beban kerja rutin guru.',
 'Guru menyusun rencana, soal, rubrik, dan instrumen berulang kali. Alat di sini membantu memulai dari struktur yang rapi, lalu Anda menyesuaikannya dengan kelas Anda.',1),
('pil-digital-learning','Digital Learning','digital-learning','Membuat pengalaman belajar digital tanpa keahlian desain atau pemrograman.',
 'Dari kuis yang bisa dikerjakan di ponsel sampai lembar kerja digital. Fokusnya sederhana: hasil yang bisa dibagikan atau diunduh, tanpa akun siswa.',2),
('pil-ai-for-educators','AI for Educators','ai-for-educators','Alur kerja AI yang terarah, kontekstual, dan selalu ditinjau guru.',
 'AI dapat mempercepat draf, tetapi tidak memahami kelas Anda. Bagian ini berisi cara menyusun instruksi yang jelas dan memeriksa hasilnya sebelum dipakai.',3),
('pil-development','Teacher Development','development','Pengembangan kompetensi pedagogis dan digital guru.',
 'Tutorial, praktik baik, dan panduan bertahap agar guru dapat mencoba teknologi sesuai kecepatan masing-masing.',4);

INSERT INTO categories (id, name, slug, description, pillar) VALUES
('cat-pedagogi','Pedagogi dan Perencanaan','pedagogi','Perencanaan, strategi, dan refleksi pembelajaran.','teacher-tools'),
('cat-asesmen','Asesmen','asesmen','Soal, rubrik, kisi-kisi, dan penilaian.','teacher-tools'),
('cat-teknologi','Teknologi Pendidikan','teknologi-pendidikan','Memanfaatkan teknologi dalam pembelajaran.','digital-learning'),
('cat-vokasi','Pembelajaran Vokasi','pembelajaran-vokasi','Praktik, proyek, dan asesmen untuk SMK/vokasi.','digital-learning'),
('cat-ai','AI untuk Guru','ai-untuk-guru','Penggunaan AI yang bertanggung jawab di kelas.','ai-for-educators'),
('cat-pengembangan','Pengembangan Guru','pengembangan-guru','Kompetensi profesional dan komunitas belajar.','development');

INSERT INTO applications (id,title,slug,tagline,summary,description_md,audience,features_text,limitations_md,faq_text,status,availability,category_id,launch_url,version,sort_order,featured,published_at,seo_title,seo_description) VALUES
('app-lesson-planner','Lesson Planner','lesson-planner','Rancang pembelajaran lebih cepat dan terstruktur.',
 'Menyusun draf rencana pembelajaran dari mata pelajaran, jenjang, topik, durasi, dan model belajar. Hasilnya dapat diedit, dicetak, atau diunduh.',
 'Lesson Planner membantu guru memulai dari **kerangka yang rapi**: identitas, tujuan, pertanyaan pemantik, langkah kegiatan dengan alokasi waktu, asesmen, diferensiasi, dan refleksi.

## Cara kerja

1. Isi mata pelajaran, jenjang, topik, durasi, dan tujuan pembelajaran Anda.
2. Pilih model pembelajaran dan jenis asesmen.
3. Tinjau draf, ubah langsung di halaman, lalu cetak atau unduh sebagai HTML.

Draf dibuat dari templat, bukan dari AI, sehingga Anda yang menentukan isi akhirnya.',
 'Guru kelas dan guru mata pelajaran semua jenjang.',
 'Draf rencana dengan alokasi waktu otomatis
Empat pilihan model pembelajaran
Bisa diedit langsung sebelum dicetak
Unduh sebagai HTML atau cetak ke PDF
Data tersimpan hanya di peramban Anda',
 'Keluaran adalah draf awal berbasis templat. Guru perlu menyesuaikan dengan capaian pembelajaran, kurikulum, dan kondisi kelas. Alat ini tidak menggantikan dokumen resmi sekolah.',
 'Apakah perlu akun? | Tidak. Alat berjalan di peramban Anda tanpa akun.
Apakah data saya dikirim ke server? | Tidak. Draf hanya tersimpan di peramban ini (localStorage) dan dapat dihapus kapan saja.
Apakah hasilnya dibuat AI? | Tidak. Draf disusun dari templat dan masukan Anda.',
 'published','available','pil-teacher-tools','/tools/lesson-planner/','0.1.0',1,1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),
 'Lesson Planner — Pembuat Draf Rencana Pembelajaran untuk Guru | Rutusdev Edu','Susun draf rencana pembelajaran terstruktur dengan alokasi waktu, asesmen, dan refleksi. Gratis dicoba tanpa akun, dapat diedit dan dicetak.'),
('app-quiz-studio','Quiz Studio','quiz-studio','Buat kuis interaktif dalam hitungan menit.',
 'Susun soal pilihan ganda, benar/salah, dan isian singkat; coba langsung, cetak lembar soal dan kunci, atau unduh kuis interaktif mandiri.',
 'Quiz Studio untuk guru yang ingin kuis cepat tanpa mendaftarkan siswa.

## Yang bisa dilakukan

- Menyusun tiga jenis soal dengan kunci dan pembahasan.
- Mencoba kuis dan melihat skor langsung.
- Mengunduh **satu berkas HTML** yang dapat dibuka siswa di ponsel atau laptop, tanpa internet.
- Mencetak lembar soal dan kunci jawaban.',
 'Guru yang membutuhkan kuis formatif cepat.',
 'Pilihan ganda, benar/salah, dan isian singkat
Kunci jawaban dan pembahasan
Kuis interaktif mandiri dalam satu berkas HTML
Cetak lembar soal dan kunci
Simpan dan muat soal dalam berkas JSON',
 'Kuis yang diunduh menilai jawaban di perangkat siswa dan tidak mengirim hasil ke guru. Gunakan untuk latihan dan penilaian formatif, bukan ujian yang menuntut pengawasan.',
 'Apakah skor siswa tersimpan? | Tidak. Skor hanya tampil di perangkat siswa saat mengerjakan.
Bisa dipakai tanpa internet? | Kuis hasil unduhan berjalan tanpa internet setelah berkas diterima siswa.',
 'published','available','pil-digital-learning','/tools/quiz-studio/','0.1.0',2,1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),
 'Quiz Studio — Pembuat Kuis Interaktif untuk Guru | Rutusdev Edu','Buat kuis pilihan ganda, benar/salah, dan isian. Coba langsung, cetak lembar soal, atau unduh kuis interaktif mandiri tanpa akun siswa.'),
('app-assessment-studio','Assessment Studio','assessment-studio','Penilaian yang mudah dan transparan.',
 'Menyusun kisi-kisi, rubrik penilaian, dan rekap nilai sederhana dengan statistik ketuntasan.',
 'Assessment Studio membantu menjaga penilaian tetap **jelas bagi guru maupun siswa**.

## Tiga bagian

1. **Kisi-kisi**: indikator, level kognitif, bentuk soal, nomor, dan bobot.
2. **Rubrik**: kriteria dengan deskripsi empat tingkat capaian.
3. **Rekap**: nilai, rata-rata, tertinggi, terendah, dan persentase ketuntasan terhadap KKM.',
 'Guru mata pelajaran dan guru vokasi.',
 'Kisi-kisi dengan level kognitif C1–C6
Rubrik empat tingkat capaian
Rekap nilai dengan statistik ketuntasan
Cetak atau unduh dokumen
Unduh rekap sebagai CSV',
 'Rekap nilai disimpan hanya di peramban. Gunakan inisial atau nomor absen, bukan data pribadi lengkap, dan jangan menganggapnya arsip resmi.',
 'Apakah nama siswa dikirim ke server? | Tidak. Data hanya ada di peramban Anda dan bisa dihapus dengan tombol Hapus data.',
 'published','available','pil-teacher-tools','/tools/assessment-studio/','0.1.0',3,1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),
 'Assessment Studio — Kisi-kisi, Rubrik, dan Rekap Nilai untuk Guru | Rutusdev Edu','Susun kisi-kisi, rubrik penilaian, dan rekap nilai dengan statistik ketuntasan. Tanpa akun, data tetap di peramban Anda.'),
('app-worksheet-studio','Worksheet Studio','worksheet-studio','Lembar kerja digital dan proyek siswa.',
 'Membuat LKPD digital, tugas, refleksi, dan proyek. Direncanakan pada gelombang berikutnya.',
 'Worksheet Studio sedang direncanakan. Prioritas awal kami adalah tiga alat inti; lembar kerja digital menyusul setelah kebutuhan guru tervalidasi.',
 'Guru yang membuat LKPD.','', 'Belum tersedia.','', 'published','soon','pil-digital-learning',NULL,NULL,4,0,strftime('%Y-%m-%dT%H:%M:%fZ','now'),NULL,NULL),
('app-learning-media-studio','Learning Media Studio','learning-media-studio','Media dan aktivitas interaktif.',
 'Membuat media, presentasi, dan aktivitas interaktif. Direncanakan pada gelombang berikutnya.',
 'Learning Media Studio sedang direncanakan untuk gelombang berikutnya.',
 'Guru yang membuat media ajar.','', 'Belum tersedia.','', 'published','soon','pil-digital-learning',NULL,NULL,5,0,strftime('%Y-%m-%dT%H:%M:%fZ','now'),NULL,NULL);

INSERT INTO prompts (id,name,prompt_type,content_md,variables_json,status) VALUES
('pr-artikel','Preset artikel edukasi','artikel',
 'Anda adalah penulis editorial pendidikan untuk guru Indonesia. Tulis artikel yang menjawab masalah secara utuh, praktis, dan jujur tentang batasannya. Jangan mengarang fakta, angka, kutipan, atau regulasi; beri tanda [PERLU VERIFIKASI] bila ragu.',
 '["topik","jenjang","mapel","audiens","tujuan","sumber","batasan"]','published'),
('pr-panduan','Preset panduan langkah demi langkah','panduan',
 'Tulis panduan praktis bernomor yang dapat diikuti guru pemula digital. Setiap langkah singkat dan dapat diperiksa hasilnya. Sebutkan prasyarat dan kesalahan umum.',
 '["topik","jenjang","audiens","tujuan","batasan"]','published'),
('pr-aplikasi','Preset halaman aplikasi','aplikasi',
 'Tulis deskripsi halaman aplikasi yang menjelaskan fungsi, siapa yang terbantu, cara kerja, contoh penggunaan, dan batasan, tanpa klaim berlebihan.',
 '["topik","audiens","tujuan","batasan"]','published'),
('pr-sumber','Preset sumber belajar','sumber-belajar',
 'Susun ringkasan sumber belajar/templat untuk guru: tujuan, cara memakai, dan catatan penyesuaian.',
 '["topik","jenjang","mapel","tujuan"]','published');

INSERT INTO site_settings (key,value_json) VALUES
('hero_eyebrow','"EDUCATION · TECHNOLOGY · DEVELOPMENT"'),
('hero_title','"Guru punya banyak pekerjaan. Teknologi seharusnya membuatnya"'),
('hero_accent','"lebih sederhana."'),
('hero_sub','"Aplikasi praktis, sumber belajar, dan pengembangan digital untuk membantu guru Indonesia mengajar dengan lebih bermakna."'),
('cta_primary','"Jelajahi aplikasi"'),
('cta_secondary','"Kenali Rutusdev Edu"'),
('footer_tagline','"Belajar · Mengajar · Berkembang"'),
('contact_email','""'),
('contact_note','"Untuk kemitraan, pelatihan sekolah, atau masukan produk, hubungi kami."'),
('social_youtube','""'),('social_github','""'),('social_x','""');
