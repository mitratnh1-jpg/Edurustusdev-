export type Jenj = 'SD' | 'SMP' | 'SMA' | 'MA' | 'SMK';
export type TplKur = { id: string; jenj: Jenj; kelas: string; mapel: string; jurusan: string; topik: string; kegiatan: string; model: string; dimensi: string[] };

const MODEL: Record<string, string> = {
  PJ: 'Project Based Learning', PB: 'Problem Based Learning', DI: 'Discovery Learning', IN: 'Inquiry Learning', KO: 'Cooperative Learning',
  GA: 'Game Based Learning', RP: 'Role Play dan Simulasi', PR: 'Praktik', TF: 'Teaching Factory', DK: 'Diskusi', DE: 'Demonstrasi',
};
const DIM: Record<string, string> = {
  Im: 'Keimanan dan Ketakwaan', Kw: 'Kewargaan', Pk: 'Penalaran Kritis', Kr: 'Kreativitas', Kb: 'Kolaborasi', Km: 'Kemandirian', Ks: 'Kesehatan', Ko: 'Komunikasi',
};

const DATA = `
SD|I|Pendidikan Agama Islam dan Budi Pekerti||Mengenal Allah lewat Ciptaan-Nya|Murid mengamati ciptaan Allah di sekitar sekolah, menyebut dan menggambar yang disukai, lalu mengucapkan rasa syukur dengan doa sederhana.|DI|Im,Ko,Kr
SD|II|Pendidikan Agama Islam dan Budi Pekerti||Menjaga Kebersihan sebagai Bagian dari Iman|Murid menyanyikan lagu kebersihan, mendata kebiasaan bersih di kelas, lalu membuat jadwal piket dan kartu janji menjaga kebersihan.|PJ|Im,Ks,Kb
SD|III|Pendidikan Agama Islam dan Budi Pekerti||Bersuci dan Tata Cara Salat|Murid memperagakan wudu dan gerakan salat secara berpasangan dengan lembar periksa, lalu menceritakan perasaannya setelah berwudu.|DE|Im,Km,Ks
SD|IV|Pendidikan Agama Islam dan Budi Pekerti||Meneladani Kejujuran dan Amanah Rasulullah|Murid membaca kisah teladan, mendiskusikan situasi jujur di sekolah, lalu bermain peran dan membuat komitmen perilaku jujur satu minggu.|RP|Im,Pk,Ko
SD|V|Pendidikan Agama Islam dan Budi Pekerti||Puasa Ramadan dan Kepedulian Sosial|Murid mendiskusikan hikmah puasa, merancang aksi berbagi sederhana bersama teman, lalu menuliskan refleksi tentang rasa empati.|PJ|Im,Kw,Kb
SD|VI|Pendidikan Agama Islam dan Budi Pekerti||Toleransi dalam Kehidupan Bermasyarakat|Murid menganalisis kasus perbedaan pendapat di lingkungan, berdiskusi mencari sikap saling menghargai, lalu membuat poster ajakan rukun.|PB|Kw,Pk,Kr
SD|I|Pendidikan Pancasila||Aku dan Aturan di Kelas|Murid menyusun kesepakatan kelas bersama dengan gambar, memperagakan perilaku tertib, lalu menempelkan janji kelas di dinding.|DK|Kw,Kb,Km
SD|II|Pendidikan Pancasila||Gotong Royong di Lingkungan Sekitar|Murid mengenali pekerjaan yang bisa dilakukan bersama, membersihkan area kelas bergotong royong, lalu menceritakan manfaat bekerja sama.|PJ|Kw,Kb,Ks
SD|III|Pendidikan Pancasila||Pancasila dalam Perilaku Sehari-hari|Murid memasangkan sila dengan contoh perilaku dari kartu situasi, lalu membuat cerita bergambar tentang satu sila yang pernah dialaminya.|GA|Kw,Pk,Kr
SD|IV|Pendidikan Pancasila||Hak dan Kewajiban sebagai Warga Sekolah|Murid mendata hak dan kewajiban di sekolah, menyelesaikan kasus kecil dengan diskusi kelompok, lalu menyusun kartu pengingat.|KO|Kw,Pk,Ko
SD|V|Pendidikan Pancasila||Bhinneka Tunggal Ika dan Keberagaman Budaya|Murid mengenali ragam suku dan budaya lewat gambar atau cerita, lalu menyajikan satu budaya daerah dengan pameran mini kelas.|PJ|Kw,Kr,Ko
SD|VI|Pendidikan Pancasila||Musyawarah untuk Mufakat|Murid mensimulasikan musyawarah memilih kegiatan kelas, mencatat pendapat dan keputusan, lalu merefleksikan sikap menghargai hasil bersama.|RP|Kw,Kb,Ko
SD|I|Bahasa Indonesia||Mengenal Huruf dan Kata dari Benda Sekitar|Murid menamai benda di kelas, mengeja suku kata dengan permainan kartu, lalu menyusun kata dan menyebutkannya kepada teman.|GA|Ko,Kr,Km
SD|II|Bahasa Indonesia||Menceritakan Pengalaman dengan Kalimat Sederhana|Murid menyimak contoh cerita pengalaman, menceritakan kegiatan akhir pekan berpasangan, lalu menulis dua sampai tiga kalimat dan membacakannya.|KO|Ko,Km,Kr
SD|III|Bahasa Indonesia||Membaca Cerita Pendek dan Menemukan Gagasan Utama|Murid membaca cerita pendek bersama, menandai tokoh dan peristiwa, menentukan gagasan utama dengan peta cerita, lalu menceritakannya kembali.|DI|Pk,Ko,Km
SD|IV|Bahasa Indonesia||Menulis Teks Deskripsi tentang Tempat Favorit|Murid mengamati tempat di sekolah dengan panca indra, mencatat ciri, menyusun paragraf deskripsi, lalu saling memberi masukan.|PR|Ko,Kr,Kb
SD|V|Bahasa Indonesia||Menulis Berita Kejadian di Sekolah|Murid mewawancarai teman atau guru, menyusun berita dengan unsur apa, siapa, kapan, di mana, mengapa, dan bagaimana, lalu membuat majalah dinding.|PJ|Ko,Kb,Pk
SD|VI|Bahasa Indonesia||Menyampaikan Gagasan secara Lisan dalam Presentasi|Murid menyusun poin presentasi tentang isu lingkungan, berlatih dengan teman, lalu tampil dan menerima umpan balik dengan rubrik sederhana.|PJ|Ko,Km,Kr
SD|I|Matematika||Bilangan sampai 20 dengan Benda Konkret|Murid menghitung benda nyata dengan permainan, membandingkan jumlah, menulis bilangan, lalu menceritakan hasil hitungannya kepada teman.|GA|Pk,Km,Ko
SD|II|Matematika||Penjumlahan dan Pengurangan sampai 100|Murid memecahkan cerita belanja sederhana dengan uang mainan, memakai garis bilangan, lalu membuat soal cerita sendiri untuk temannya.|PB|Pk,Kb,Kr
SD|III|Matematika||Perkalian sebagai Penjumlahan Berulang|Murid menyusun kelompok benda, menulis kalimat penjumlahan dan perkalian, lalu bermain kartu perkalian dan menjelaskan strateginya.|GA|Pk,Kb,Ko
SD|IV|Matematika||Pecahan Senilai dan Perbandingan Pecahan|Murid melipat kertas atau memotong pita untuk menunjukkan pecahan senilai, membandingkan, lalu membuat poster pecahan dalam kehidupan.|DI|Pk,Kr,Kb
SD|V|Matematika||Keliling dan Luas Bangun Datar Gabungan|Murid mengukur ruang kelas atau denah taman, menghitung keliling dan luas bangun gabungan, lalu merancang denah kebun mini.|PJ|Pk,Kr,Kb
SD|VI|Matematika||Pengolahan Data: Rata-rata, Modus, dan Median|Murid mengumpulkan data tinggi atau jajanan favorit, menyajikannya dalam tabel dan diagram, menghitung ukuran pemusatan, lalu menarik simpulan.|PJ|Pk,Kb,Ko
SD|I|Ilmu Pengetahuan Alam dan Sosial (IPAS)||Anggota Tubuh dan Cara Merawatnya|Murid menunjuk dan menamai anggota tubuh, menirukan gerakan, lalu membuat kartu kebiasaan merawat tubuh setiap hari.|GA|Ks,Km,Ko
SD|II|Ilmu Pengetahuan Alam dan Sosial (IPAS)||Cuaca dan Pengaruhnya pada Kegiatan Kita|Murid mengamati cuaca beberapa hari, mencatat dalam tabel bergambar, lalu mendiskusikan pakaian dan kegiatan yang sesuai.|IN|Pk,Km,Ks
SD|III|Ilmu Pengetahuan Alam dan Sosial (IPAS)||Bagian Tumbuhan dan Fungsinya|Murid mengamati tumbuhan di halaman, menggambar dan menamai bagiannya, menanam biji, lalu mencatat perubahan selama beberapa hari.|IN|Pk,Km,Kr
SD|IV|Ilmu Pengetahuan Alam dan Sosial (IPAS)||Wujud Zat dan Perubahannya|Murid melakukan percobaan sederhana dengan air dan es, mencatat pengamatan, lalu menyimpulkan perubahan wujud dan contoh dalam kehidupan.|IN|Pk,Kb,Ko
SD|V|Ilmu Pengetahuan Alam dan Sosial (IPAS)||Rantai Makanan dalam Ekosistem|Murid menyusun rantai dan jaring makanan dari kartu organisme di sekitar sekolah, lalu mendiskusikan akibat jika satu unsur hilang.|DI|Pk,Kb,Kr
SD|VI|Ilmu Pengetahuan Alam dan Sosial (IPAS)||Listrik dan Hemat Energi di Rumah|Murid merangkai rangkaian listrik sederhana dengan aman, mendata alat listrik di rumah, lalu menyusun rencana hemat energi.|PJ|Pk,Kw,Kb
SD|I|Pendidikan Jasmani, Olahraga, dan Kesehatan||Gerak Dasar Berjalan, Berlari, dan Melompat|Murid bermain lintasan rintangan sederhana, memperagakan gerak dasar, lalu merefleksikan gerakan yang paling mereka sukai.|GA|Ks,Km,Kb
SD|III|Pendidikan Jasmani, Olahraga, dan Kesehatan||Permainan Lempar Tangkap Bola Kecil|Murid berlatih melempar dan menangkap berpasangan, memainkan permainan kelompok sederhana, lalu menilai diri dengan daftar periksa.|GA|Ks,Kb,Km
SD|V|Pendidikan Jasmani, Olahraga, dan Kesehatan||Kebugaran Jasmani: Kekuatan dan Kelincahan|Murid mencoba pos latihan kebugaran, mencatat hasilnya, lalu menyusun target latihan pribadi yang realistis.|PR|Ks,Km,Pk
SD|VI|Pendidikan Jasmani, Olahraga, dan Kesehatan||Pola Hidup Sehat dan Gizi Seimbang|Murid menyusun piring makan sehat dari gambar makanan, mengevaluasi bekal mereka, lalu membuat poster ajakan hidup sehat.|PJ|Ks,Kr,Ko
SD|I|Seni Rupa||Menggambar Bebas dengan Garis dan Warna|Murid bereksperimen dengan garis dan warna, menggambar tema kesukaan, lalu menceritakan gambarnya dalam pameran kelas.|PR|Kr,Ko,Km
SD|IV|Seni Rupa||Kolase dari Bahan Daur Ulang|Murid mengumpulkan bahan bekas, merancang dan menempel kolase bertema lingkungan, lalu mempresentasikan pesan karyanya.|PJ|Kr,Kw,Km
SD|VI|Seni Musik||Mengiringi Lagu Daerah dengan Alat Musik Sederhana|Murid mempelajari satu lagu daerah, membuat alat musik sederhana atau memakai alat kelas, berlatih mengiringi, lalu tampil bersama.|PJ|Kr,Kb,Kw
SD|V|Bahasa Inggris||Introducing Myself and My Family|Murid belajar kosakata keluarga lewat kartu dan lagu, berlatih memperkenalkan diri berpasangan, lalu membuat kartu keluarga bergambar dan menyajikannya.|GA|Ko,Kr,Km
SD|VI|Bahasa Inggris||Daily Activities and Telling Time|Murid memperagakan kegiatan harian dengan jam mainan, berlatih dialog tentang waktu, lalu membuat jadwal harian sendiri dalam bahasa Inggris.|RP|Ko,Km,Kb
SMP|VII|Pendidikan Agama Islam dan Budi Pekerti||Jujur dan Amanah dalam Kehidupan Sekolah|Murid menganalisis kasus kejujuran di sekolah, berdiskusi mencari solusi, lalu membuat komitmen perilaku dan jurnal refleksi mingguan.|PB|Im,Pk,Km
SMP|VIII|Pendidikan Agama Islam dan Budi Pekerti||Zakat, Infak, dan Sedekah untuk Kepedulian Sosial|Murid menelaah ketentuan dasar zakat, infak, sedekah, merancang aksi peduli lingkungan sekitar, lalu melaporkan dan merefleksikan hasilnya.|PJ|Im,Kw,Kb
SMP|IX|Pendidikan Agama Islam dan Budi Pekerti||Toleransi dan Kerukunan Antarumat Beragama|Murid mengkaji situasi kebinekaan di sekitar, berdiskusi dalam kelompok campuran, lalu menyusun kampanye kerukunan lewat media sekolah.|PJ|Im,Kw,Ko
SMP|VII|Pendidikan Pancasila||Norma, Hukum, dan Tata Tertib Sekolah|Murid menelaah tata tertib sekolah, menganalisis kasus pelanggaran, lalu menyusun usulan perbaikan aturan dengan alasan yang jelas.|PB|Kw,Pk,Ko
SMP|VIII|Pendidikan Pancasila||Keberagaman Indonesia dan Persatuan|Murid meneliti satu budaya daerah, membandingkan dengan budaya lain, lalu membuat pameran kelas tentang persatuan dalam keberagaman.|PJ|Kw,Kr,Kb
SMP|IX|Pendidikan Pancasila||Partisipasi Warga dalam Kehidupan Demokrasi|Murid mensimulasikan pemilihan ketua kelas dengan kampanye dan debat santun, lalu merefleksikan peran warga dalam demokrasi.|RP|Kw,Pk,Ko
SMP|VII|Bahasa Indonesia||Menulis Cerita Pengalaman (Teks Narasi)|Murid menelaah contoh cerita, merencanakan alur, menulis dan menyunting cerita bersama teman, lalu membacakan karyanya di pojok literasi.|PR|Ko,Kr,Km
SMP|VIII|Bahasa Indonesia||Teks Prosedur: Menyusun Panduan Kegiatan|Murid mengidentifikasi struktur teks prosedur, mempraktikkan satu kegiatan, menulis panduan lengkap, lalu menguji keterbacaan pada teman.|PJ|Ko,Kb,Pk
SMP|IX|Bahasa Indonesia||Teks Argumentasi: Debat Isu Remaja|Murid menelaah struktur argumentasi, mengumpulkan data dari sumber tepercaya, menyusun argumen, lalu berdebat santun dengan rubrik penilaian.|DK|Pk,Ko,Kw
SMP|VII|Matematika||Bilangan Bulat dalam Konteks Suhu dan Keuangan|Murid memecahkan masalah suhu dan catatan kas sederhana dengan garis bilangan, lalu menyusun soal cerita dan saling menukar untuk dikerjakan.|PB|Pk,Kb,Km
SMP|VIII|Matematika||Sistem Persamaan Linear Dua Variabel pada Situasi Belanja|Murid memodelkan masalah belanja menjadi persamaan, menyelesaikannya dengan beberapa cara, lalu membandingkan strategi dalam diskusi kelas.|PB|Pk,Kb,Ko
SMP|IX|Matematika||Volume Tabung dan Kerucut pada Wadah Sehari-hari|Murid mengukur wadah nyata, menghitung volume, lalu merancang kemasan hemat bahan dan mempresentasikan perhitungannya.|PJ|Pk,Kr,Kb
SMP|VII|Ilmu Pengetahuan Alam||Klasifikasi Makhluk Hidup|Murid mengamati makhluk hidup di halaman sekolah, menyusun kunci determinasi sederhana, lalu mengelompokkannya dan mempresentasikan alasan pengelompokan.|IN|Pk,Kb,Ko
SMP|VII|Ilmu Pengetahuan Alam||Pemisahan Campuran dalam Kehidupan|Murid mencoba penyaringan dan penguapan dengan bahan aman, mencatat pengamatan, lalu merancang cara memisahkan campuran di rumah.|IN|Pk,Kb,Km
SMP|VIII|Ilmu Pengetahuan Alam||Getaran, Gelombang, dan Bunyi|Murid bereksperimen dengan benda bergetar, mengukur frekuensi sederhana, lalu mengaitkannya dengan alat musik dan kenyamanan bunyi lingkungan.|IN|Pk,Kb,Kr
SMP|IX|Ilmu Pengetahuan Alam||Rangkaian Listrik dan Penghematan Energi|Murid merangkai rangkaian seri dan paralel dengan aman, membandingkan hasil pengukuran, lalu menyusun rekomendasi hemat energi untuk sekolah.|PJ|Pk,Kw,Kb
SMP|IX|Ilmu Pengetahuan Alam||Bioteknologi di Sekitar Kita|Murid membuat produk fermentasi sederhana yang aman, mencatat perubahan, lalu mendiskusikan manfaat dan dampak bioteknologi.|PJ|Pk,Kr,Ks
SMP|VII|Ilmu Pengetahuan Sosial||Interaksi Sosial dan Kondisi Geografis Lingkungan|Murid memetakan lingkungan tempat tinggal, mengamati pola interaksi warga, lalu menyusun laporan sederhana tentang hubungan lingkungan dan kehidupan sosial.|IN|Pk,Kw,Ko
SMP|VIII|Ilmu Pengetahuan Sosial||Kegiatan Ekonomi dan Perdagangan Masyarakat|Murid mewawancarai pedagang atau melihat data pasar, menganalisis rantai distribusi, lalu menyusun rencana usaha kecil sederhana.|PJ|Pk,Kb,Km
SMP|IX|Ilmu Pengetahuan Sosial||Perubahan Sosial dan Globalisasi|Murid menganalisis contoh pengaruh globalisasi pada kehidupan sekitar, berdiskusi dampak positif dan negatif, lalu membuat opini dalam bentuk infografis.|DK|Pk,Kw,Kr
SMP|VII|Bahasa Inggris||Describing People and Things|Murid mempelajari kosakata dan struktur deskripsi, berlatih bermain tebak deskripsi, lalu menulis dan menyajikan deskripsi teman atau benda favorit.|GA|Ko,Kr,Kb
SMP|VIII|Bahasa Inggris||Procedure Text: How to Make Something|Murid menelaah contoh prosedur, mendemonstrasikan pembuatan makanan atau kerajinan sederhana, lalu menulis dan merekam langkah dalam bahasa Inggris.|PJ|Ko,Kr,Kb
SMP|IX|Bahasa Inggris||Narrative Text: Legends from Indonesia|Murid membaca legenda daerah dalam bahasa Inggris, menganalisis tokoh dan pesan, lalu menyusun dan menceritakan versi mereka dalam kelompok.|PJ|Ko,Kw,Kr
SMP|VII|Pendidikan Jasmani, Olahraga, dan Kesehatan||Permainan Bola Besar dan Kerja Sama Tim|Murid berlatih teknik dasar passing, menyusun strategi tim, bermain dengan aturan, lalu merefleksikan peran dan sportivitas.|GA|Ks,Kb,Km
SMP|VIII|Pendidikan Jasmani, Olahraga, dan Kesehatan||Kebugaran Jasmani dan Program Latihan Pribadi|Murid mengukur kebugaran dengan tes sederhana, menyusun program latihan pribadi, lalu memantau perkembangan selama beberapa pekan.|PJ|Ks,Km,Pk
SMP|IX|Pendidikan Jasmani, Olahraga, dan Kesehatan||Pola Hidup Sehat: Gizi dan Aktivitas Fisik|Murid menganalisis kebiasaan makan dan aktivitas harian, menyusun rencana hidup sehat, lalu membuat kampanye sehat untuk teman sebaya.|PB|Ks,Pk,Ko
SMP|VII|Informatika||Berpikir Komputasional: Dekomposisi dan Pola|Murid memecah masalah sehari-hari menjadi bagian kecil, mengenali pola, lalu menyusun algoritma tanpa komputer dalam kerja kelompok.|PB|Pk,Kb,Kr
SMP|VIII|Informatika||Keamanan dan Etika Bermedia Digital|Murid menganalisis kasus keamanan akun dan jejak digital, berdiskusi cara aman, lalu membuat panduan keamanan digital untuk teman.|PB|Pk,Kw,Ko
SMP|IX|Informatika||Analisis Data dengan Spreadsheet|Murid mengumpulkan data kecil dari lingkungan, mengolahnya dengan rumus dan grafik di spreadsheet, lalu menyajikan temuan.|PJ|Pk,Km,Ko
SMP|VII|Seni Rupa||Ilustrasi Bertema Budaya Lokal|Murid mengenali motif budaya daerah, membuat sketsa dan ilustrasi bertema budaya lokal, lalu memamerkan karya dengan penjelasan makna.|PJ|Kr,Kw,Ko
SMP|VIII|Seni Musik||Ansambel Musik Sederhana|Murid mempelajari ritme dan harmoni dasar, berlatih memainkan lagu dalam kelompok, lalu tampil dan memberi umpan balik pada kelompok lain.|PJ|Kr,Kb,Ko
SMP|IX|Seni Teater||Pertunjukan Teater Pendek|Murid menulis naskah pendek, membagi peran, berlatih blocking dan ekspresi, lalu tampil dan merefleksikan proses kerja sama.|PJ|Kr,Kb,Ko
SMP|VII|Prakarya||Budi Daya Tanaman Sederhana (Hidroponik)|Murid merancang dan merakit sistem hidroponik sederhana dari bahan bekas, menanam, merawat, mencatat pertumbuhan, lalu melaporkan hasilnya.|PJ|Kr,Km,Pk
SMA|X|Pendidikan Agama Islam dan Budi Pekerti||Akhlak Terpuji dan Etika Bermedia Digital|Murid menganalisis kasus perilaku di media sosial dengan nilai akhlak, berdiskusi, lalu menyusun pedoman etika digital kelas.|PB|Im,Kw,Pk
SMA|XI|Pendidikan Agama Islam dan Budi Pekerti||Muamalah: Jual Beli dan Etika Bisnis|Murid menelaah ketentuan jual beli, menganalisis contoh transaksi, lalu merancang usaha kecil yang jujur dan menyajikannya.|PJ|Im,Km,Kr
SMA|X|Pendidikan Pancasila||Pancasila dalam Kehidupan Berbangsa|Murid menelaah penerapan nilai Pancasila dalam kasus nyata, berdiskusi pandangan berbeda, lalu menyusun rekomendasi tindakan warga.|PB|Kw,Pk,Ko
SMA|XI|Pendidikan Pancasila||Hak Asasi Manusia dan Kasus di Sekitar Kita|Murid menelaah prinsip HAM, menganalisis kasus dengan sumber tepercaya, lalu mempresentasikan solusi yang menghargai martabat manusia.|PB|Kw,Pk,Ko
SMA|X|Bahasa Indonesia||Teks Eksposisi dan Laporan Hasil Observasi|Murid mengobservasi fenomena sekitar, menulis teks laporan atau eksposisi dengan data, lalu menyunting bersama teman dan mempublikasikan di media sekolah.|PJ|Ko,Pk,Kb
SMA|XI|Bahasa Indonesia||Teks Editorial dan Argumentasi Isu Aktual|Murid menelaah editorial, memilih isu aktual, menyusun argumen berbasis data, lalu menyajikan dan menerima tanggapan dalam forum kelas.|DK|Pk,Ko,Kw
SMA|X|Matematika||Fungsi Eksponen dan Logaritma pada Pertumbuhan|Murid menganalisis data pertumbuhan atau peluruhan, memodelkan dengan fungsi eksponen, memakai logaritma menyelesaikan masalah, lalu menyajikan hasil.|PB|Pk,Kb,Ko
SMA|XI|Matematika||Statistika: Penyajian dan Analisis Data|Murid mengumpulkan data survei sederhana, menyajikan dalam diagram, menghitung ukuran pemusatan dan penyebaran, lalu menarik simpulan.|PJ|Pk,Kb,Ko
SMA|X|Bahasa Inggris||Analytical Exposition: Arguing a Point|Murid menelaah struktur analytical exposition, menyusun argumen tentang isu remaja, lalu menulis dan mempresentasikan teks dengan umpan balik teman.|PJ|Ko,Pk,Kr
SMA|XI|Bahasa Inggris||Report and Presentation Skills|Murid meneliti topik sains atau teknologi, menyusun teks laporan, lalu mempresentasikannya dalam bahasa Inggris dengan rubrik presentasi.|PJ|Ko,Km,Pk
SMA|X|Fisika||Energi Alternatif dan Perubahan Iklim|Murid menelaah sumber energi terbarukan, menganalisis data konsumsi energi sekolah, lalu merancang usulan penghematan atau model energi sederhana.|PJ|Pk,Kw,Kb
SMA|XI|Fisika||Gelombang Bunyi dan Aplikasinya|Murid bereksperimen dengan getaran dan resonansi, menganalisis hasil pengukuran, lalu menjelaskan penerapan bunyi pada kehidupan dan teknologi.|IN|Pk,Kb,Ko
SMA|X|Kimia||Struktur Atom dan Ikatan Kimia|Murid memodelkan atom dan ikatan dengan alat peraga atau simulasi, membandingkan sifat zat, lalu menjelaskan hubungan struktur dengan sifatnya.|DI|Pk,Kr,Kb
SMA|XI|Kimia||Termokimia pada Kehidupan Sehari-hari|Murid melakukan percobaan perubahan suhu pada reaksi dengan bahan aman, menghitung perubahan energi, lalu mendiskusikan penerapannya.|IN|Pk,Kb,Km
SMA|X|Biologi||Keanekaragaman Hayati Indonesia|Murid mengobservasi keanekaragaman di sekitar sekolah, mendata dan mengelompokkan, lalu mengusulkan upaya pelestarian dalam kampanye.|PJ|Pk,Kw,Kb
SMA|XI|Biologi||Sistem Peredaran Darah dan Gaya Hidup Sehat|Murid mengukur denyut nadi sebelum dan sesudah aktivitas, menganalisis datanya, lalu menjelaskan kaitan gaya hidup dengan kesehatan jantung.|IN|Pk,Ks,Km
SMA|X|Ekonomi||Kelangkaan dan Pilihan dalam Kehidupan|Murid menganalisis keputusan memilih dari kasus nyata, menghitung biaya peluang, lalu menyusun rencana keuangan pribadi sederhana.|PB|Pk,Km,Ko
SMA|XI|Ekonomi||Laporan Keuangan Usaha Kecil|Murid mencatat transaksi usaha kecil rekaan atau sekolah, menyusun laporan sederhana, lalu menganalisis kondisi usaha dan mengusulkan perbaikan.|PJ|Pk,Km,Kb
SMA|X|Sosiologi||Interaksi Sosial dan Kelompok Sosial|Murid mengamati interaksi di lingkungan sekolah, mengelompokkan bentuknya, lalu menyusun laporan observasi dan solusi untuk masalah yang ditemukan.|IN|Pk,Kw,Ko
SMA|XI|Sosiologi||Konflik Sosial dan Integrasi|Murid menganalisis kasus konflik, menelusuri penyebab dan dampak dari sumber tepercaya, lalu merancang upaya resolusi dan simulasi mediasi.|RP|Kw,Pk,Ko
SMA|X|Geografi||Mitigasi Bencana Alam|Murid memetakan potensi bencana di sekitar, menyusun jalur evakuasi sekolah, lalu mensimulasikan tindakan siaga dan menyajikan rencana mitigasi.|PJ|Kw,Pk,Kb
SMA|XI|Geografi||Peta dan Sistem Informasi Geografis|Murid membuat peta sederhana dari data lapangan atau aplikasi pemetaan, menganalisis pola ruang, lalu menyajikan hasilnya.|PJ|Pk,Km,Ko
SMA|X|Sejarah||Sumber dan Metode Penelitian Sejarah|Murid menelusuri sejarah lokal dari wawancara dan dokumen, menilai keandalan sumber, lalu menyusun laporan atau pameran sejarah kecil.|PJ|Pk,Kw,Ko
SMA|XI|Sejarah||Perjuangan Kemerdekaan dan Nilai Keteladanan|Murid menelaah peristiwa dari beberapa sumber, membandingkan sudut pandang, lalu menyusun narasi atau video pendek tentang keteladanan tokoh.|PJ|Kw,Pk,Kr
SMA|X|Informatika||Algoritma dan Pemrograman Dasar|Murid menyusun algoritma dengan diagram alir, menulis program sederhana, menguji, memperbaiki kesalahan, lalu menyajikan hasilnya.|PB|Pk,Kr,Km
SMA|XI|Informatika||Analisis Data dan Kecerdasan Artifisial yang Bertanggung Jawab|Murid mengolah data, mencoba perangkat AI dengan bimbingan, menilai ketepatan dan bias, lalu menyusun pedoman pemakaian yang etis.|PB|Pk,Kw,Ko
SMA|X|Pendidikan Jasmani, Olahraga, dan Kesehatan||Permainan Bola Voli dan Strategi Tim|Murid berlatih teknik dasar, menyusun strategi tim, bermain dengan penilaian sejawat, lalu merefleksikan sportivitas dan peran.|GA|Ks,Kb,Km
SMA|XI|Pendidikan Jasmani, Olahraga, dan Kesehatan||Kebugaran dan Gaya Hidup Aktif|Murid mengukur kebugaran, menyusun program pribadi, menjalankannya beberapa pekan dengan jurnal, lalu menyajikan perkembangan.|PJ|Ks,Km,Pk
SMA|X|Seni Rupa||Poster Kampanye Sosial|Murid memilih isu sosial, menganalisis prinsip desain poster, membuat dan mempresentasikan poster, lalu menerima umpan balik pengunjung pameran.|PJ|Kr,Kw,Ko
SMA|XI|Seni Teater||Pementasan Seni Pertunjukan|Murid menyusun konsep pertunjukan bertema budaya, membagi tugas pentas, berlatih, tampil, lalu merefleksikan proses dan hasilnya.|PJ|Kr,Kb,Ko
MA|X|Al-Qur'an Hadis||Keutamaan Menuntut Ilmu dalam Ayat dan Hadis|Murid membaca dan menelaah ayat dan hadis pilihan tentang ilmu, mendiskusikan penerapannya, lalu menyusun komitmen belajar dan jurnal refleksi.|DK|Im,Km,Pk
MA|XI|Al-Qur'an Hadis||Kandungan Ayat tentang Tanggung Jawab Sosial|Murid menelaah ayat pilihan tentang kepedulian sosial, mengaitkannya dengan kasus di sekitar, lalu merancang aksi sosial kelas.|PJ|Im,Kw,Kb
MA|X|Akidah Akhlak||Akhlak Terpuji dalam Pergaulan Sehari-hari|Murid menganalisis situasi pergaulan di sekolah, bermain peran menyelesaikannya dengan akhlak terpuji, lalu menulis jurnal refleksi.|RP|Im,Kw,Ko
MA|XI|Akidah Akhlak||Menjauhi Perilaku Tercela di Era Digital|Murid mengkaji contoh perilaku tercela di media digital, mendiskusikan dampaknya, lalu membuat kampanye akhlak digital untuk teman.|PB|Im,Pk,Ko
MA|X|Fikih||Thaharah dan Praktiknya|Murid menelaah ketentuan bersuci, memperagakan wudu dan tayamum dengan lembar periksa, lalu merefleksikan kesungguhan dalam ibadah.|DE|Im,Km,Ks
MA|XI|Fikih||Zakat dan Pengelolaannya|Murid menelaah ketentuan zakat, menghitung contoh kasus sederhana, lalu merancang gagasan pengelolaan zakat atau infak sekolah.|PB|Im,Kw,Pk
MA|X|Sejarah Kebudayaan Islam||Dakwah Rasulullah di Makkah dan Madinah|Murid menelaah kisah dan strategi dakwah, membandingkan keadaan kedua kota, lalu menyusun linimasa dan menyimpulkan keteladanannya.|DK|Im,Pk,Ko
MA|XI|Sejarah Kebudayaan Islam||Kemajuan Ilmu pada Masa Kejayaan Islam|Murid meneliti tokoh ilmuwan Muslim, menelaah sumbangannya pada ilmu masa kini, lalu menyajikan dalam bentuk pameran atau video pendek.|PJ|Im,Kr,Ko
MA|X|Bahasa Arab||Ta'aruf: Memperkenalkan Diri|Murid mempelajari kosakata perkenalan, berlatih percakapan berpasangan, lalu membuat dan menyajikan kartu perkenalan diri dalam bahasa Arab.|GA|Ko,Kb,Km
MA|XI|Bahasa Arab||Percakapan di Lingkungan Madrasah|Murid mempelajari kosakata dan ungkapan kegiatan madrasah, menyusun dialog, lalu memerankannya dengan rubrik berbicara.|RP|Ko,Kb,Kr
SMK|X|Bahasa Indonesia||Surat Lamaran dan Curriculum Vitae|Murid menelaah contoh surat lamaran dan CV, menyusun milik sendiri sesuai bidang keahlian, lalu saling menyunting dengan rubrik.|PJ|Ko,Km,Kw
SMK|X|Matematika||Perbandingan dan Persentase untuk Dunia Kerja|Murid memecahkan kasus kerja seperti diskon, margin, dan skala gambar sesuai bidang keahlian, lalu menyajikan strategi penyelesaiannya.|PB|Pk,Km,Kb
SMK|X|Bahasa Inggris||Describing Jobs and the Workplace|Murid mempelajari kosakata pekerjaan dan tempat kerja, berlatih dialog layanan, lalu mempresentasikan profil pekerjaan sesuai bidang keahlian.|RP|Ko,Km,Kb
SMK|X|Informatika||Spreadsheet untuk Pengolahan Data Kerja|Murid mengolah data kerja sederhana dengan rumus dan grafik di spreadsheet, lalu menyajikan laporan ringkas.|PJ|Pk,Km,Ko
SMK|X|Pendidikan Pancasila||Etika dan Kewargaan di Dunia Kerja|Murid menganalisis kasus etika kerja, mendiskusikan penerapan nilai Pancasila, lalu membuat kode etik kelas.|PB|Kw,Pk,Ko
SMK|X|Pendidikan Agama Islam dan Budi Pekerti||Etos Kerja dan Kejujuran Profesi|Murid menelaah nilai etos kerja, menganalisis kasus kejujuran dalam pekerjaan, lalu menyusun komitmen profesional pribadi.|DK|Im,Km,Kw
SMK|XI|Pendidikan Jasmani, Olahraga, dan Kesehatan||Kebugaran dan Kesehatan Kerja|Murid mengenali risiko kesehatan pada pekerjaan bidangnya, mencoba latihan peregangan dan kebugaran, lalu menyusun rutinitas sehat.|PJ|Ks,Km,Pk
SMK|X|Projek Ilmu Pengetahuan Alam dan Sosial (IPAS)||Projek Pengelolaan Limbah di Lingkungan Sekolah|Murid mengamati dan mengukur limbah sekolah, menganalisis penyebabnya, lalu merancang dan mengujicobakan solusi pengelolaan limbah.|PJ|Pk,Kw,Kb
SMK|X|Dasar-Dasar Teknik Otomotif|Teknik Kendaraan Ringan Otomotif|Keselamatan Kerja dan Alat Ukur Bengkel|Murid mengenali alat dan prosedur K3 bengkel, berlatih memakai alat ukur dasar dengan lembar periksa, lalu merefleksikan sikap kerja aman.|PR|Km,Ks,Pk
SMK|XI|Pemeliharaan Sasis dan Pemindah Tenaga|Teknik Kendaraan Ringan Otomotif|Pemeriksaan dan Perawatan Sistem Rem|Murid menganalisis keluhan rem dari kasus, melakukan pemeriksaan sesuai SOP bengkel, mencatat hasil, lalu menyusun laporan dan rekomendasi perawatan.|PB|Pk,Km,Ks
SMK|X|Dasar-Dasar Teknik Jaringan Komputer dan Telekomunikasi|Teknik Jaringan Komputer dan Telekomunikasi|Topologi Jaringan dan Pengkabelan UTP|Murid mempelajari topologi, membuat kabel UTP lurus dan silang, menguji dengan alat uji kabel, lalu mendokumentasikan hasil kerja.|PR|Km,Pk,Kb
SMK|XI|Administrasi Infrastruktur Jaringan|Teknik Jaringan Komputer dan Telekomunikasi|Pengalamatan IP dan Konfigurasi Router|Murid merancang pengalamatan IP kantor kecil, mengonfigurasi router di simulator atau perangkat lab, menguji konektivitas, lalu menyusun laporan.|PJ|Pk,Km,Kb
SMK|X|Dasar-Dasar Akuntansi|Akuntansi dan Keuangan Lembaga|Persamaan Dasar Akuntansi dan Bukti Transaksi|Murid menelaah bukti transaksi, mencatat pengaruhnya pada persamaan dasar akuntansi, lalu memeriksa kebenaran catatan dengan teman.|PB|Pk,Km,Kb
SMK|XI|Akuntansi Perusahaan Jasa|Akuntansi dan Keuangan Lembaga|Siklus Akuntansi Perusahaan Jasa|Murid mengerjakan kasus usaha jasa dari jurnal sampai laporan sederhana dengan aplikasi spreadsheet, lalu menyajikan dan menguji ketelitian hasilnya.|PJ|Pk,Km,Kb
SMK|X|Dasar-Dasar Manajemen Perkantoran dan Layanan Bisnis|Manajemen Perkantoran dan Layanan Bisnis|Komunikasi dan Layanan Pelanggan di Tempat Kerja|Murid mensimulasikan layanan tatap muka dan telepon dengan skenario, menerima umpan balik berdasarkan rubrik, lalu menyusun kode etik layanan.|RP|Ko,Kb,Km
SMK|X|Dasar-Dasar Bisnis Digital|Bisnis Digital|Konten Media Sosial untuk Usaha Kecil|Murid menganalisis akun usaha kecil, merancang kalender dan konten promosi yang jujur, membuat contoh unggahan, lalu menyajikan dan mengevaluasinya.|PJ|Kr,Ko,Kw
SMK|X|Dasar-Dasar Desain Komunikasi Visual|Desain Komunikasi Visual|Prinsip dan Unsur Desain Visual|Murid menganalisis desain nyata, berlatih penerapan unsur dan prinsip pada poster sederhana, lalu menyajikan karya dan menerima kritik berdasarkan rubrik.|PJ|Kr,Ko,Pk
SMK|XI|Desain Identitas Visual|Desain Komunikasi Visual|Merancang Logo untuk Usaha Mikro|Murid mewawancarai pemilik usaha mikro, merancang beberapa alternatif logo, memilih dengan kriteria jelas, lalu mempresentasikan.|PJ|Kr,Kb,Ko
SMK|X|Dasar-Dasar Perhotelan|Perhotelan|Menyambut dan Melayani Tamu di Kantor Depan|Murid mempelajari prosedur sambutan tamu, memerankannya dengan skenario, menilai teman dengan daftar periksa, lalu merefleksikan sikap ramah.|RP|Ko,Kb,Km
SMK|X|Dasar-Dasar Kuliner|Kuliner|Teknik Dasar Pemotongan dan K3 Dapur|Murid mengenali alat dan keselamatan dapur, berlatih teknik potong dasar dengan bimbingan, menilai hasil memakai rubrik unjuk kerja, lalu refleksi.|PR|Km,Ks,Pk
SMK|X|Dasar-Dasar Agribisnis Tanaman|Agribisnis Tanaman|Persiapan Media Tanam dan Pembibitan Sayuran|Murid menyiapkan media tanam, menyemai benih sayuran, mencatat pertumbuhan, lalu menyusun laporan dan rencana budidaya sederhana.|PJ|Km,Pk,Kb
SMK|X|Dasar-Dasar Teknik Ketenagalistrikan|Teknik Instalasi Tenaga Listrik|Hukum Ohm dan K3 Kelistrikan|Murid mempelajari prosedur K3 listrik, mengukur tegangan, arus, dan hambatan pada rangkaian praktik, lalu menganalisis kesesuaian dengan Hukum Ohm.|PR|Pk,Km,Ks
SMK|XI|Instalasi Penerangan|Teknik Instalasi Tenaga Listrik|Merancang dan Memasang Instalasi Penerangan Sederhana|Murid membaca gambar instalasi, memasang rangkaian pada papan praktik sesuai K3, menguji, lalu menyusun laporan hasil kerja.|PJ|Km,Kb,Ks
SMK|X|Dasar-Dasar Teknik Pemesinan|Teknik Pemesinan|Gambar Teknik dan Pengukuran dengan Jangka Sorong|Murid membaca gambar teknik sederhana, berlatih mengukur benda kerja dengan jangka sorong, mencatat ketelitian, lalu merefleksikan kecermatan kerja.|PR|Pk,Km,Ks
SMK|X|Dasar-Dasar Kesehatan|Asisten Keperawatan|Kebersihan Tangan dan Pencegahan Infeksi|Murid mempelajari langkah cuci tangan, mempraktikkannya dengan lembar periksa, menganalisis kasus infeksi sederhana, lalu menyusun poster pencegahan.|PR|Ks,Pk,Ko
SMK|X|Dasar-Dasar Tata Busana|Tata Busana|Mengambil Ukuran Tubuh dan Dasar Pola|Murid berlatih mengambil ukuran tubuh berpasangan, mencatat dalam tabel, menggambar dasar pola sederhana, lalu menilai ketepatan hasil.|PR|Km,Pk,Kb
SMK|X|Dasar-Dasar Pengembangan Perangkat Lunak dan Gim|Pengembangan Perangkat Lunak dan Gim|Algoritma dan Pemrograman Dasar|Murid menyusun algoritma dengan diagram alir, menulis program kecil, menguji dan memperbaiki kesalahan, lalu menyajikan hasil.|PB|Pk,Kr,Km
SMK|XI|Basis Data|Pengembangan Perangkat Lunak dan Gim|Merancang Basis Data Sederhana untuk Usaha Kecil|Murid mengidentifikasi kebutuhan data usaha kecil, merancang tabel dan relasi, mengisi data contoh, lalu menguji dengan kueri dan menyajikan hasil.|PJ|Pk,Kb,Km
`;

export const TEMPLATE_KURIKULUM: TplKur[] = DATA.trim().split('\n').map((ln, i) => {
  const [jenj, kelas, mapel, jurusan, topik, kegiatan, model, dim] = ln.split('|');
  return { id: `kur-${i + 1}`, jenj: jenj as Jenj, kelas, mapel, jurusan, topik, kegiatan, model: MODEL[model] || model, dimensi: dim.split(',').map(c => DIM[c] || c) };
});

export const JENJ_LABEL: Record<Jenj, string> = { SD: 'SD/MI', SMP: 'SMP/MTs', SMA: 'SMA', MA: 'MA', SMK: 'SMK/MAK' };
