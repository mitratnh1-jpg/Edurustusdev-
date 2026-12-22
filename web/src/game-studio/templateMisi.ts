import type { Mission } from './types';

type Isi = Omit<Mission, 'x' | 'y'>;

const pg = (id: string, title: string, prompt: string, options: string[], correctIndex: number, explanation: string, hint?: string, points = 100): Isi =>
  ({ id, title, kind: 'mcq', prompt, options, correctIndex, points, explanation, ...(hint ? { hint } : {}) });

const bs = (id: string, title: string, prompt: string, benar: boolean, explanation: string, hint?: string, points = 100): Isi =>
  ({ id, title, kind: 'tf', prompt, options: ['Benar', 'Salah'], correctIndex: benar ? 0 : 1, points, explanation, ...(hint ? { hint } : {}) });

export const susunMisi = (isi: Isi[], awal = 480, jarak = 380): Mission[] => isi.map((m, i) => ({ ...m, x: awal + i * jarak, y: 520 }));

export const lebarDunia = (n: number): number => Math.min(3600, Math.max(1950, 700 + n * 400));

export const MATH_MISSIONS = susunMisi([
  pg('m1', 'Gerbang Bilangan', 'Hasil dari 24 ÷ 6 + 7 adalah ...', ['10', '11', '12', '13'], 1, 'Kerjakan pembagian terlebih dahulu: 24 ÷ 6 = 4, lalu 4 + 7 = 11.', 'Perkalian dan pembagian dikerjakan sebelum penjumlahan.'),
  pg('m2', 'Jembatan Pecahan', 'Pecahan yang senilai dengan 3/4 adalah ...', ['9/12', '6/10', '8/12', '6/9'], 0, 'Kalikan pembilang dan penyebut dengan 3: 3 × 3 = 9 dan 4 × 3 = 12.'),
  bs('m3', 'Pos Segitiga', 'Jumlah ketiga sudut dalam setiap segitiga adalah 180 derajat.', true, 'Benar. Pada semua segitiga di bidang datar, jumlah sudut dalamnya 180°.'),
  pg('m4', 'Menara Keliling', 'Taman persegi panjang berukuran 12 m × 8 m. Kelilingnya adalah ...', ['20 m', '48 m', '96 m', '40 m'], 3, 'Keliling = 2 × (p + l) = 2 × (12 + 8) = 40 m.', undefined, 150),
  pg('m5', 'Lembah Bilangan Bulat', 'Suhu pagi −4 °C lalu naik 9 °C. Suhu siang menjadi ...', ['−13 °C', '13 °C', '5 °C', '−5 °C'], 2, '−4 + 9 = 5, jadi suhu menjadi 5 °C.', 'Bayangkan garis bilangan, bergerak 9 langkah ke kanan.'),
  pg('m6', 'Air Terjun Persen', 'Harga sepatu Rp200.000 didiskon 25%. Harga yang dibayar adalah ...', ['Rp50.000', 'Rp150.000', 'Rp175.000', 'Rp225.000'], 1, 'Diskon 25% × 200.000 = 50.000, sehingga dibayar 200.000 − 50.000 = Rp150.000.'),
  bs('m7', 'Batu Perbandingan', 'Jika 3 buku harganya Rp15.000, maka 5 buku harganya Rp30.000.', false, 'Salah. Harga 1 buku Rp5.000, jadi 5 buku Rp25.000.'),
  pg('m8', 'Puncak Rata-rata', 'Nilai lima murid: 70, 80, 85, 90, 75. Rata-ratanya adalah ...', ['78', '80', '82', '85'], 1, 'Jumlah 400 dibagi 5 = 80.', undefined, 150),
]);

export const ENGLISH_MISSIONS = susunMisi([
  pg('m1', 'Loker Kosakata', 'Choose the correct verb: "Raka ____ to school by bicycle every morning."', ['go', 'goes', 'going', 'went'], 1, 'Subjek orang ketiga tunggal pada kebiasaan memakai verb + s/es: goes.'),
  pg('m2', 'Pintu Perpustakaan', 'What is the opposite of "borrow"?', ['lend', 'buy', 'take', 'read'], 0, 'Borrow berarti meminjam, lawan katanya lend (meminjamkan).'),
  bs('m3', 'Papan Pengumuman', 'A "library" is a place where students can borrow books.', true, 'Benar. Library adalah perpustakaan.'),
  pg('m4', 'Podium Bahasa', 'Which expression is polite when asking for help?', ['Give me your pen.', 'Move away now.', 'Read this for me.', 'Could you help me, please?'], 3, '"Could you ..., please?" adalah cara sopan meminta bantuan.', undefined, 150),
  pg('m5', 'Ruang Guru', '"There ____ three books on the teacher\'s desk."', ['is', 'am', 'are', 'be'], 2, 'Benda jamak (three books) memakai "are".'),
  pg('m6', 'Kantin Sekolah', 'Rina: "Would you like some juice?" Dina: "____"', ['Yes, please.', 'You are welcome.', 'I am fine.', 'Good night.'], 0, '"Yes, please" menjawab tawaran dengan sopan.'),
  bs('m7', 'Lapangan Upacara', '"She is taller than her brother" is a comparative sentence.', true, 'Benar. Taller than adalah bentuk perbandingan (comparative).'),
  pg('m8', 'Aula Prestasi', 'Yesterday we ____ a science project together.', ['finish', 'finishes', 'finishing', 'finished'], 3, '"Yesterday" menunjukkan masa lampau, jadi memakai verb 2: finished.', undefined, 150),
]);

export const SMK_MISSIONS = susunMisi([
  pg('m1', 'Rak Alat K3', 'Sebelum memakai gerinda tangan, APD utama untuk melindungi mata adalah ...', ['Topi kain', 'Kacamata safety', 'Sepatu sandal', 'Masker kain tipis'], 1, 'Percikan gram dapat melukai mata sehingga kacamata safety wajib dipakai.'),
  bs('m2', 'Panel Kelistrikan', 'Saat memeriksa sambungan kabel, sumber tegangan utama harus diputus terlebih dahulu.', true, 'Benar. Memutus sumber listrik mencegah sengatan listrik dan korsleting.'),
  pg('m3', 'Meja Ukur', 'Alat paling tepat untuk mengukur diameter dalam pipa dengan presisi adalah ...', ['Penggaris kayu', 'Meteran kain', 'Busur derajat', 'Jangka sorong'], 3, 'Jangka sorong punya rahang dalam untuk mengukur diameter lubang.', undefined, 150),
  pg('m4', 'Papan 5R', 'Budaya kerja 5R yang berarti menyimpan alat di tempat yang mudah diambil adalah ...', ['Rapi', 'Ringkas', 'Resik', 'Rajin'], 0, 'Rapi (seiton): setiap alat punya tempat tetap dan mudah ditemukan.'),
  pg('m5', 'Meja Jangka Sorong', 'Skala utama 12 mm dan nonius ke-6 segaris (ketelitian 0,05 mm). Hasil ukurnya ...', ['12,06 mm', '12,6 mm', '12,30 mm', '18 mm'], 2, '12 + 6 × 0,05 = 12,30 mm.', 'Kalikan garis nonius dengan ketelitian alat.', 150),
  bs('m6', 'Gudang Oli', 'Tumpahan oli di lantai bengkel boleh dibiarkan sampai pekerjaan selesai.', false, 'Salah. Tumpahan oli harus segera dibersihkan karena membuat lantai licin dan berbahaya.'),
  pg('m7', 'Kotak APAR', 'Kebakaran akibat korsleting listrik dipadamkan dengan APAR jenis ...', ['Air', 'Pasir basah', 'CO₂ atau serbuk kimia', 'Busa sabun'], 2, 'Air dan busa menghantarkan listrik; APAR CO₂ atau dry chemical aman untuk kebakaran listrik.'),
  pg('m8', 'Gerbang Kompetensi', 'Kunci yang dipakai agar baut dikencangkan sesuai nilai yang ditentukan pabrik adalah ...', ['Kunci torsi', 'Kunci inggris', 'Kunci L', 'Tang kombinasi'], 0, 'Kunci torsi (torque wrench) menunjukkan besar momen pengencangan.', undefined, 150),
]);

export const LAB_MISSIONS = susunMisi([
  pg('m1', 'Tabung Reaksi', 'Perubahan wujud dari cair menjadi gas disebut ...', ['Membeku', 'Mengembun', 'Menguap', 'Menyublim'], 2, 'Menguap terjadi saat zat cair menyerap kalor dan berubah menjadi gas.'),
  pg('m2', 'Ruang Mikroskop', 'Gas yang dibutuhkan tumbuhan untuk fotosintesis adalah ...', ['Karbon dioksida', 'Oksigen', 'Nitrogen', 'Helium'], 0, 'Tumbuhan menyerap CO₂ dan air dengan bantuan cahaya matahari.'),
  bs('m3', 'Kubah Energi', 'Baterai menyimpan energi kimia yang dapat diubah menjadi energi listrik.', true, 'Benar. Reaksi kimia di dalam baterai menghasilkan arus listrik pada rangkaian tertutup.'),
  pg('m4', 'Rak Larutan', 'Larutan yang mengubah kertas lakmus biru menjadi merah bersifat ...', ['Basa', 'Netral', 'Garam', 'Asam'], 3, 'Asam memerahkan lakmus biru; basa membirukan lakmus merah.', undefined, 150),
  pg('m5', 'Meja Gaya', 'Benda bermassa 2 kg didorong dengan gaya 10 N. Percepatannya adalah ...', ['20 m/s²', '5 m/s²', '12 m/s²', '0,2 m/s²'], 1, 'Hukum II Newton: a = F ÷ m = 10 ÷ 2 = 5 m/s².', 'Ingat F = m × a.'),
  bs('m6', 'Lemari Sel', 'Sel hewan memiliki dinding sel seperti sel tumbuhan.', false, 'Salah. Dinding sel hanya ada pada sel tumbuhan, sel hewan hanya punya membran sel.'),
  pg('m7', 'Panel Rangkaian', 'Pada rangkaian paralel, bila satu lampu putus maka lampu lainnya ...', ['ikut padam', 'makin redup', 'tetap menyala', 'meledak'], 2, 'Setiap cabang paralel punya jalur arus sendiri.'),
  pg('m8', 'Pintu Keluar Lab', 'Organ tubuh manusia yang memompa darah ke seluruh tubuh adalah ...', ['Jantung', 'Paru-paru', 'Hati', 'Ginjal'], 0, 'Jantung memompa darah melalui pembuluh arteri.', undefined, 150),
]);

export const NUSANTARA_MISSIONS = susunMisi([
  pg('m1', 'Gapura Timur', 'Kepulauan Maluku terkenal dalam jalur rempah karena hasil utama ...', ['Gandum dan apel', 'Cengkih dan pala', 'Kapas dan rami', 'Teh hijau'], 1, 'Maluku dikenal dunia karena cengkih dan pala bernilai tinggi.'),
  bs('m2', 'Pendopo Budaya', 'Rumah adat Tongkonan berasal dari masyarakat Toraja di Sulawesi Selatan.', true, 'Benar. Tongkonan berciri atap melengkung menyerupai perahu.'),
  pg('m3', 'Prasasti Nusantara', 'Menghargai perbedaan suku, bahasa, dan budaya di sekolah mencerminkan nilai ...', ['Individualisme', 'Persaingan bebas', 'Isolasi daerah', 'Bhinneka Tunggal Ika'], 3, 'Bhinneka Tunggal Ika berarti berbeda-beda tetapi tetap satu.'),
  pg('m4', 'Panggung Tari', 'Tari Saman berasal dari provinsi ...', ['Aceh', 'Bali', 'Papua', 'Jawa Timur'], 0, 'Tari Saman berasal dari suku Gayo, Aceh, dan diakui UNESCO.', undefined, 150),
  pg('m5', 'Dermaga Sriwijaya', 'Kerajaan maritim Buddha yang berpusat di Sumatra Selatan adalah ...', ['Majapahit', 'Mataram', 'Sriwijaya', 'Kutai'], 2, 'Sriwijaya berpusat di sekitar Palembang dan menguasai Selat Malaka.'),
  bs('m6', 'Balai Sumpah Pemuda', 'Sumpah Pemuda diikrarkan pada 28 Oktober 1928.', true, 'Benar. Kongres Pemuda II menghasilkan ikrar satu tanah air, bangsa, dan bahasa.'),
  pg('m7', 'Galeri Batik', 'UNESCO menetapkan batik sebagai warisan budaya takbenda dari Indonesia pada tanggal ...', ['17 Agustus 2005', '2 Oktober 2009', '28 Oktober 2010', '1 Juni 2012'], 1, '2 Oktober diperingati sebagai Hari Batik Nasional.'),
  pg('m8', 'Puncak Garuda', 'Semboyan Bhinneka Tunggal Ika diambil dari kitab ...', ['Negarakertagama', 'Pararaton', 'Arjunawiwaha', 'Sutasoma'], 3, 'Kitab Sutasoma karya Mpu Tantular.', undefined, 150),
]);

export const ESCAPE_LAB_MISSIONS = susunMisi([
  pg('e1', 'Rak Tabung Reaksi', 'Perubahan wujud dari gas menjadi cair saat suhu turun disebut ...', ['Menguap', 'Mengembun', 'Membeku', 'Menyublim'], 1, 'Uap air yang menyentuh permukaan dingin berubah menjadi titik air.', 'Ingat embun pagi di kaca jendela.'),
  bs('e2', 'Kotak Mikroskop', 'Tumbuhan menghasilkan oksigen saat fotosintesis.', true, 'Benar. Fotosintesis mengubah CO₂ dan air menjadi glukosa dan oksigen.', 'Gas yang kita hirup berasal dari daun hijau.'),
  pg('e3', 'Panel Surya Mini', 'Baterai menyimpan energi dalam bentuk ... sebelum diubah menjadi listrik.', ['Energi kimia', 'Energi bunyi', 'Energi angin', 'Energi panas'], 0, 'Reaksi kimia di dalam sel baterai menghasilkan arus listrik.', 'Tersimpan di elektrolit dan elektroda.'),
  pg('e4', 'Catatan Termometer', 'Titik didih air murni pada tekanan 1 atm adalah ...', ['0 °C', '50 °C', '212 °C', '100 °C'], 3, 'Air murni membeku pada 0 °C dan mendidih pada 100 °C.', 'Gunakan skala Celsius.'),
  bs('e5', 'Meja Magnet', 'Dua kutub magnet senama akan saling tarik-menarik.', false, 'Salah. Kutub senama tolak-menolak, kutub berlawanan tarik-menarik.', 'Bayangkan dua ujung magnet yang sama didekatkan.'),
  pg('e6', 'Lemari Zat', 'Contoh perubahan kimia adalah ...', ['Es mencair', 'Kertas dilipat', 'Besi berkarat', 'Gula larut'], 2, 'Karat adalah zat baru (oksida besi), tanda perubahan kimia.', 'Cari yang menghasilkan zat baru.'),
  pg('e7', 'Kaca Pembesar', 'Lensa yang dipakai pada lup (kaca pembesar) adalah lensa ...', ['Cekung', 'Cembung', 'Datar', 'Silinder'], 1, 'Lensa cembung mengumpulkan cahaya dan memperbesar bayangan.', 'Lensanya tebal di tengah.'),
  pg('e8', 'Kunci Brankas Lab', 'Bagian sel tumbuhan tempat fotosintesis adalah ...', ['Vakuola', 'Dinding sel', 'Membran inti', 'Kloroplas'], 3, 'Kloroplas mengandung klorofil yang menyerap cahaya.', 'Namanya mirip zat hijau daun.'),
], 420, 170);

export const RACING_ENGLISH_MISSIONS = susunMisi([
  pg('r1', 'Checkpoint 1', 'Choose the correct word: "She ____ to school on foot every day."', ['walk', 'walks', 'walking', 'walked'], 1, 'Subjek "She" pada simple present memakai akhiran -s: walks.'),
  pg('r2', 'Checkpoint 2', 'What is the synonym of "quick"?', ['fast', 'slow', 'quiet', 'heavy'], 0, 'Quick dan fast sama-sama berarti cepat.'),
  bs('r3', 'Checkpoint 3', '"Thank you for helping me" is used to express gratitude.', true, 'Benar. Ungkapan itu menyampaikan terima kasih.'),
  pg('r4', 'Checkpoint 4', 'Complete: "We ____ playing football yesterday afternoon."', ['are', 'is', 'was', 'were'], 3, 'Subjek jamak "We" pada masa lampau memakai "were".'),
  pg('r5', 'Checkpoint 5', 'What does "turn left" mean on a road sign?', ['Berhenti di sini', 'Lurus terus', 'Belok kiri', 'Putar balik'], 2, '"Turn left" artinya belok kiri.'),
  pg('r6', 'Checkpoint 6', 'The plural form of "child" is ...', ['childs', 'children', 'childes', 'childrens'], 1, 'Child adalah kata benda tak beraturan: children.'),
  bs('r7', 'Checkpoint 7', '"Can I borrow your pencil?" is a request.', true, 'Benar. Kalimat itu meminta izin meminjam sesuatu.'),
  pg('r8', 'Garis Finis', 'Choose the correct sentence.', ['He don\'t like milk.', 'He doesn\'t likes milk.', 'He not like milk.', 'He doesn\'t like milk.'], 3, 'Negatif simple present untuk he/she/it: doesn\'t + verb dasar.', undefined, 150),
], 500, 230);

export const ISLAND_3D_MISSIONS = susunMisi([
  pg('i1', 'Dermaga Kompas', 'Arah mata angin tepat di antara Utara dan Timur adalah ...', ['Tenggara', 'Timur Laut', 'Barat Laut', 'Barat Daya'], 1, 'Timur Laut berada 45° di antara Utara dan Timur.', 'Gabungan kata Timur dan Utara.'),
  bs('i2', 'Batu Pasang Surut', 'Pasang naik dan surut air laut terutama dipengaruhi gravitasi Bulan.', true, 'Gravitasi Bulan menarik air laut sehingga terjadi pasang surut.', 'Pikirkan benda langit terdekat dengan Bumi.'),
  pg('i3', 'Prasasti Reruntuhan', 'Jalan setapak 120 m ditempuh dengan kecepatan 4 m/detik. Waktunya ...', ['20 detik', '48 detik', '40 detik', '30 detik'], 3, '120 ÷ 4 = 30 detik.', 'Waktu = jarak ÷ kecepatan.'),
  pg('i4', 'Pohon Ekosistem', 'Proses tumbuhan hijau membuat makanan dengan bantuan cahaya disebut ...', ['Fotosintesis', 'Respirasi', 'Transpirasi', 'Adaptasi'], 0, 'Fotosintesis mengubah air dan CO₂ menjadi glukosa dengan bantuan cahaya.', 'Kata "foto" berarti cahaya.'),
  pg('i5', 'Puncak Mercusuar', 'Sifat cahaya yang dimanfaatkan cermin lampu mercusuar adalah ...', ['Cahaya selalu berbelok sendiri', 'Cahaya tidak menembus udara', 'Cahaya merambat lurus dan dapat dipantulkan', 'Cahaya hanya muncul saat dingin'], 2, 'Cermin memantulkan cahaya menjadi berkas sejajar yang jauh.', 'Mengapa cermin cekung dipasang di belakang lampu?'),
  pg('i6', 'Gua Kelelawar', 'Kelelawar menemukan mangsa dalam gelap dengan memanfaatkan ...', ['Ultrasonik (ekolokasi)', 'Cahaya bulan', 'Bau tanah', 'Getaran angin'], 0, 'Kelelawar memancarkan bunyi ultrasonik dan mendengar pantulannya.', 'Bunyi yang terlalu tinggi untuk telinga manusia.'),
  bs('i7', 'Sumur Tua', 'Air laut bisa langsung diminum karena sudah jernih.', false, 'Salah. Air laut mengandung garam tinggi dan harus diolah (desalinasi) dulu.', 'Rasanya asin.'),
  pg('i8', 'Gerbang Matahari', 'Planet terdekat dari Matahari adalah ...', ['Venus', 'Bumi', 'Merkurius', 'Mars'], 2, 'Urutan dari Matahari: Merkurius, Venus, Bumi, Mars.', 'Planet terkecil di tata surya.', 150),
], 480, 250);

export const SORT_NETWORK_ITEMS = [
  { id: 'si1', label: 'Router (menghubungkan antarjaringan)', categoryIndex: 0, points: 100, explanation: 'Router meneruskan paket data antarjaringan yang berbeda.' },
  { id: 'si2', label: 'Switch (menghubungkan perangkat LAN)', categoryIndex: 0, points: 100, explanation: 'Switch menghubungkan banyak komputer dalam satu jaringan lokal.' },
  { id: 'si3', label: 'Modem (akses ke penyedia internet)', categoryIndex: 0, points: 100, explanation: 'Modem mengubah sinyal agar terhubung ke jaringan ISP.' },
  { id: 'si4', label: 'Access Point (menyediakan Wi-Fi)', categoryIndex: 1, points: 100, explanation: 'Access Point memancarkan sinyal nirkabel bagi perangkat pengguna.' },
  { id: 'si5', label: 'Laptop murid (perangkat pengguna)', categoryIndex: 1, points: 100, explanation: 'Laptop adalah perangkat akhir yang memakai layanan jaringan.' },
  { id: 'si6', label: 'Printer jaringan (perangkat keluaran)', categoryIndex: 1, points: 100, explanation: 'Printer jaringan menerima tugas cetak dari perangkat pengguna.' },
  { id: 'si7', label: 'Kabel UTP (media transmisi kabel)', categoryIndex: 0, points: 100, explanation: 'Kabel UTP menghubungkan perangkat jaringan dengan konektor RJ45.' },
  { id: 'si8', label: 'Firewall (penyaring lalu lintas data)', categoryIndex: 0, points: 100, explanation: 'Firewall mengatur lalu lintas yang boleh masuk dan keluar jaringan.' },
  { id: 'si9', label: 'Smartphone (perangkat pengguna)', categoryIndex: 1, points: 100, explanation: 'Smartphone adalah perangkat akhir yang terhubung lewat Wi-Fi.' },
  { id: 'si10', label: 'Kamera CCTV IP (perangkat akhir)', categoryIndex: 1, points: 100, explanation: 'CCTV IP mengirim video melalui jaringan sebagai perangkat akhir.' },
];

export const SORT_NETWORK_MISSIONS: Mission[] = susunMisi([
  { ...pg('m1', 'Router', 'Perangkat yang menghubungkan beberapa jaringan yang berbeda adalah ...', ['Router', 'Printer', 'Monitor', 'Speaker'], 0, 'Router mengatur jalur paket data antarjaringan.', 'Sering menjadi pintu utama antarjaringan.'), category: 'Koneksi & Jaringan' },
  { ...pg('m2', 'Access Point', 'Perangkat yang memancarkan sinyal Wi-Fi bagi laptop dan smartphone adalah ...', ['Modem kabel', 'Access Point', 'Patch panel', 'Crimping tool'], 1, 'Access Point menyediakan akses nirkabel ke jaringan lokal.', 'Dibutuhkan agar HP terhubung tanpa kabel.'), category: 'Akses & Perangkat Akhir' },
  { ...pg('m3', 'Konektor', 'Konektor yang dipasang pada ujung kabel UTP adalah ...', ['BNC', 'USB-C', 'RJ45', 'HDMI'], 2, 'Kabel UTP memakai konektor RJ45 dengan 8 pin.', 'Bentuknya mirip konektor telepon, tetapi lebih lebar.'), category: 'Koneksi & Jaringan' },
  { ...pg('m4', 'Perangkat Akhir', 'Yang termasuk perangkat akhir (end device) adalah ...', ['Switch', 'Router', 'Firewall', 'Smartphone'], 3, 'Perangkat akhir dipakai langsung oleh pengguna.', 'Perangkat yang dipegang pengguna.'), category: 'Akses & Perangkat Akhir' },
]);
