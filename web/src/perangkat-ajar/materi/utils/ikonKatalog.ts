import { NAMA_IKON_SVG } from './ikonIlustrasi';

export type JenjangIkon = 'SD' | 'SMP' | 'SMA' | 'SMK';

export const DAFTAR_JENJANG_IKON: JenjangIkon[] = ['SD', 'SMP', 'SMA', 'SMK'];

export const KATEGORI_IKON = [
  { kode: 'umum', nama: 'Umum' },
  { kode: 'alam', nama: 'Alam dan cuaca' },
  { kode: 'sains', nama: 'Sains' },
  { kode: 'biologi', nama: 'Biologi dan kesehatan' },
  { kode: 'matematika', nama: 'Matematika' },
  { kode: 'bahasa', nama: 'Bahasa dan literasi' },
  { kode: 'sosial', nama: 'Sosial dan sejarah' },
  { kode: 'geografi', nama: 'Geografi dan lingkungan' },
  { kode: 'teknologi', nama: 'Teknologi dan informatika' },
  { kode: 'kejuruan', nama: 'Kejuruan dan kerja' },
  { kode: 'ekonomi', nama: 'Ekonomi dan bisnis' },
  { kode: 'seni', nama: 'Seni dan olahraga' },
  { kode: 'karakter', nama: 'Karakter dan kehidupan' },
  { kode: 'transportasi', nama: 'Transportasi' },
] as const;

export type KategoriIkon = (typeof KATEGORI_IKON)[number]['kode'];

export interface EntriIkon {
  nilai: string;
  nama: string;
  kategori: KategoriIkon;
  jenjang: JenjangIkon[];
  kata: string;
  svg: boolean;
}

const HURUF_JENJANG: Record<string, JenjangIkon> = { D: 'SD', P: 'SMP', A: 'SMA', K: 'SMK' };

const SVG_META: Record<string, [string, KategoriIkon, string, string]> = {
  matahari: ['Matahari', 'alam', 'DPAK', 'cahaya surya energi'],
  bulan: ['Bulan', 'alam', 'DPA', 'malam satelit'],
  bintang: ['Bintang', 'alam', 'DPAK', 'langit juara'],
  awan: ['Awan', 'alam', 'DPA', 'cuaca mendung'],
  hujan: ['Hujan', 'alam', 'DPA', 'cuaca air'],
  petir: ['Petir', 'sains', 'DPAK', 'listrik kilat energi'],
  api: ['Api', 'sains', 'DPAK', 'panas pembakaran'],
  air: ['Tetes air', 'alam', 'DPAK', 'cair embun'],
  bumi: ['Bumi', 'geografi', 'DPAK', 'dunia globe planet'],
  gunung: ['Gunung', 'geografi', 'DPA', 'pegunungan'],
  pohon: ['Pohon', 'alam', 'DPAK', 'hutan tumbuhan'],
  tumbuhan: ['Tunas', 'biologi', 'DPA', 'tanaman daun tumbuh'],
  bunga: ['Bunga', 'biologi', 'DPA', 'reproduksi tanaman'],
  apel: ['Apel', 'biologi', 'DP', 'buah makanan'],
  buku: ['Buku', 'bahasa', 'DPAK', 'baca literasi'],
  pensil: ['Pensil', 'bahasa', 'DPAK', 'menulis tulis'],
  lampu: ['Lampu ide', 'umum', 'DPAK', 'gagasan ide'],
  'roda-gigi': ['Roda gigi', 'teknologi', 'PAK', 'mesin sistem proses'],
  magnet: ['Magnet', 'sains', 'DPA', 'magnetik gaya'],
  baterai: ['Baterai', 'sains', 'PAK', 'listrik aki energi'],
  jam: ['Jam', 'umum', 'DPAK', 'waktu'],
  hati: ['Hati', 'karakter', 'DPAK', 'cinta peduli'],
  orang: ['Orang', 'karakter', 'DPAK', 'murid siswa manusia'],
  rumah: ['Rumah', 'umum', 'DPAK', 'tempat tinggal'],
  mobil: ['Mobil', 'transportasi', 'DPAK', 'kendaraan'],
  pesawat: ['Pesawat', 'transportasi', 'DPAK', 'terbang'],
  komputer: ['Komputer', 'teknologi', 'DPAK', 'laptop pc'],
  telepon: ['Ponsel', 'teknologi', 'DPAK', 'hp telepon'],
  surat: ['Surat', 'bahasa', 'DPAK', 'email pesan'],
  centang: ['Benar', 'umum', 'DPAK', 'centang ya'],
  silang: ['Salah', 'umum', 'DPAK', 'silang tidak'],
  tanya: ['Tanda tanya', 'umum', 'DPAK', 'pertanyaan'],
  seru: ['Tanda seru', 'umum', 'DPAK', 'penting perhatian'],
  telinga: ['Telinga', 'bahasa', 'DPAK', 'listening dengar simak'],
  mata: ['Mata', 'biologi', 'DPAK', 'lihat amati'],
  speaker: ['Pengeras suara', 'bahasa', 'DPAK', 'audio bunyi'],
  atom: ['Atom', 'sains', 'PAK', 'partikel molekul'],
  labu: ['Labu kimia', 'sains', 'PAK', 'laboratorium erlenmeyer'],
  grafik: ['Grafik batang', 'matematika', 'DPAK', 'statistik data'],
  kalkulator: ['Kalkulator', 'matematika', 'DPAK', 'hitung'],
  roket: ['Roket', 'sains', 'PAK', 'antariksa luncur'],
  koin: ['Koin', 'ekonomi', 'DPAK', 'uang'],
  trofi: ['Piala', 'karakter', 'DPAK', 'juara prestasi'],
  perisai: ['Perisai', 'teknologi', 'PAK', 'keamanan aman'],
  lokasi: ['Lokasi', 'geografi', 'DPAK', 'tempat peta'],
  otak: ['Otak', 'biologi', 'PAK', 'berpikir saraf'],
  kamera: ['Kamera', 'teknologi', 'DPAK', 'foto'],
  gembok: ['Gembok', 'teknologi', 'PAK', 'kunci keamanan'],
  segitiga: ['Segitiga', 'matematika', 'DPA', 'bangun datar geometri'],
  kubus: ['Kubus', 'matematika', 'DPA', 'bangun ruang geometri'],
};

const EMOJI_DATA = `
☀️|Cerah|alam|DPA|cuaca matahari
🌤️|Cerah berawan|alam|DP|cuaca
⛅|Berawan|alam|DP|cuaca
🌧️|Hujan lebat|alam|DPA|cuaca
⛈️|Badai petir|alam|PA|cuaca petir
🌈|Pelangi|alam|DPA|warna cahaya
❄️|Salju|alam|DPA|dingin es
💨|Angin|alam|DPA|udara
🌪️|Angin puting beliung|alam|PA|badai
🌊|Gelombang|alam|DPAK|laut ombak
🔥|Api unggun|alam|DP|panas
🌱|Bibit|alam|DPA|tumbuh tanah
🌳|Pohon rindang|alam|DPA|hutan
🌴|Pohon palem|alam|DP|tropis pantai
🌾|Padi|alam|DPAK|pertanian
🍃|Daun|alam|DPA|tumbuhan
🌻|Bunga matahari|alam|DP|bunga
🌋|Gunung berapi|alam|DPA|vulkan
🏞️|Sungai|alam|DPA|taman alam
🏜️|Gurun|alam|DPA|kering
🏝️|Pulau|alam|DPA|laut
🌌|Galaksi|alam|DPA|ruang angkasa
🌙|Bulan sabit|alam|DPA|malam
🪐|Planet bercincin|sains|DPA|saturnus tata surya
☄️|Komet|sains|PA|angkasa
🛰️|Satelit|sains|PAK|angkasa
🔭|Teleskop|sains|DPA|astronomi
🔬|Mikroskop|sains|DPAK|sel biologi
🧪|Tabung reaksi|sains|DPAK|kimia eksperimen
⚗️|Alat destilasi|sains|PAK|kimia
🧫|Cawan petri|sains|PAK|bakteri biologi
🧬|DNA|sains|PA|genetik
⚛️|Simbol atom|sains|PA|fisika
🧲|Magnet tapal kuda|sains|DPA|gaya
⚡|Listrik|sains|DPAK|energi petir
🔋|Baterai penuh|sains|DPAK|energi
🔌|Colokan listrik|sains|DPAK|kabel
💡|Bohlam|sains|DPAK|lampu ide
🌡️|Termometer|sains|DPAK|suhu
⚖️|Neraca|sains|DPAK|massa hukum
🪞|Cermin|sains|DP|cahaya pantulan
🔦|Senter|sains|DP|cahaya
🔊|Bunyi|sains|DPA|suara gelombang
♻️|Daur ulang|sains|DPAK|lingkungan
🧠|Otak manusia|biologi|DPAK|berpikir saraf
🫀|Jantung|biologi|DPAK|organ peredaran darah
🫁|Paru-paru|biologi|DPAK|pernapasan
🦴|Tulang|biologi|DPAK|rangka
🦷|Gigi|biologi|DPAK|kesehatan gigi
👁️|Mata manusia|biologi|DPA|penglihatan
👂|Telinga manusia|biologi|DPA|pendengaran
👃|Hidung|biologi|DP|penciuman
👅|Lidah|biologi|DP|pengecap
🖐️|Tangan|biologi|DP|peraba
🩸|Darah|biologi|PAK|peredaran
💊|Obat|biologi|DPAK|kesehatan
💉|Suntik|biologi|PAK|imunisasi vaksin
🩺|Stetoskop|biologi|PAK|dokter kesehatan
🦠|Mikroba|biologi|DPAK|virus bakteri
🧼|Sabun|biologi|DPAK|kebersihan cuci tangan
🚿|Mandi|biologi|DPAK|kebersihan
🥗|Salad|biologi|DPAK|gizi sehat
🥦|Brokoli|biologi|DPAK|sayur gizi
🥕|Wortel|biologi|DP|sayur
🍎|Apel merah|biologi|DPAK|buah gizi
🍌|Pisang|biologi|DP|buah
🥛|Susu|biologi|DPAK|gizi
🐛|Ulat|biologi|DP|metamorfosis
🦋|Kupu-kupu|biologi|DPA|metamorfosis
🐝|Lebah|biologi|DPA|penyerbukan
🐜|Semut|biologi|DP|serangga
🐸|Katak|biologi|DPA|amfibi
🐟|Ikan|biologi|DPAK|perikanan
🐦|Burung|biologi|DPA|unggas
🐄|Sapi|biologi|DPAK|peternakan
🐔|Ayam|biologi|DPAK|unggas peternakan
🐢|Kura-kura|biologi|DPA|reptil
🦎|Kadal|biologi|DP|reptil
🐘|Gajah|biologi|DPA|mamalia
🍄|Jamur|biologi|DPA|fungi
➕|Tambah|matematika|DPAK|penjumlahan
➖|Kurang|matematika|DPAK|pengurangan
✖️|Kali|matematika|DPAK|perkalian
➗|Bagi|matematika|DPAK|pembagian
🔢|Angka|matematika|DPAK|bilangan
🧮|Sempoa|matematika|DPAK|hitung
📐|Penggaris segitiga|matematika|DPAK|geometri
📏|Penggaris|matematika|DPAK|ukur panjang
📊|Diagram batang|matematika|DPAK|statistik data
📈|Grafik naik|matematika|DPAK|tren
📉|Grafik turun|matematika|DPAK|tren
⭕|Lingkaran|matematika|DPA|bangun datar
🔺|Segitiga merah|matematika|DPA|bangun datar
🟦|Persegi|matematika|DPA|bangun datar
🔷|Belah ketupat|matematika|DP|bangun datar
🧊|Kubus es|matematika|DPA|bangun ruang
♾️|Tak hingga|matematika|PA|limit
🎲|Dadu|matematika|DPA|peluang
🪙|Koin logam|matematika|DPAK|uang peluang
⏱️|Stopwatch|matematika|DPAK|waktu kecepatan
📖|Buku terbuka|bahasa|DPAK|baca
📚|Tumpukan buku|bahasa|DPAK|perpustakaan
📝|Catatan|bahasa|DPAK|menulis
✍️|Menulis|bahasa|DPAK|tulis
🔤|Huruf|bahasa|DPA|abjad
🔡|Huruf kecil|bahasa|DP|abjad
🗣️|Berbicara|bahasa|DPAK|speaking pidato
💬|Percakapan|bahasa|DPAK|dialog
📢|Pengumuman|bahasa|DPAK|pengeras
🎤|Mikrofon|bahasa|DPAK|pidato
🎧|Headphone|bahasa|DPAK|listening
📰|Koran|bahasa|DPAK|berita
📜|Gulungan naskah|bahasa|DPA|puisi teks sejarah
🖋️|Pena bulu|bahasa|PA|sastra
🔍|Kaca pembesar|bahasa|DPAK|cari analisis
🏛️|Gedung klasik|sosial|PA|pemerintahan sejarah
🏺|Guci kuno|sosial|DPA|sejarah arkeologi
🗿|Patung batu|sosial|DPA|sejarah
🏯|Istana|sosial|DPA|sejarah kerajaan
🕌|Masjid|sosial|DPAK|agama ibadah
⛪|Gereja|sosial|DPAK|agama ibadah
🛕|Pura|sosial|DPAK|agama ibadah
⚖️|Timbangan keadilan|sosial|PA|hukum
🗳️|Kotak suara|sosial|PA|pemilu demokrasi
🚩|Bendera|sosial|DPAK|upacara
🤝|Jabat tangan|sosial|DPAK|kerja sama gotong royong
👪|Keluarga|sosial|DPAK|masyarakat
🏘️|Permukiman|sosial|DPA|masyarakat
🧑‍🤝‍🧑|Teman|sosial|DPAK|pergaulan
🗺️|Peta|geografi|DPAK|atlas
🧭|Kompas|geografi|DPAK|arah
🌍|Bumi Afrika Eropa|geografi|DPAK|dunia
🌏|Bumi Asia|geografi|DPAK|dunia
🏔️|Pegunungan salju|geografi|DPA|gunung
⛰️|Gunung|geografi|DPA|pegunungan
🏖️|Pantai|geografi|DPAK|laut wisata
🌆|Kota|geografi|DPAK|perkotaan
🏙️|Gedung kota|geografi|DPAK|perkotaan
🚰|Keran air|geografi|DPAK|air bersih
🗑️|Tempat sampah|geografi|DPAK|limbah
🌿|Tanaman herbal|geografi|DPA|lingkungan
☀️|Energi surya|geografi|PAK|energi terbarukan
💻|Laptop|teknologi|DPAK|komputer
🖥️|Komputer meja|teknologi|DPAK|pc
⌨️|Papan ketik|teknologi|DPAK|keyboard
🖱️|Tetikus|teknologi|DPAK|mouse
📱|Ponsel pintar|teknologi|DPAK|hp
🌐|Internet|teknologi|DPAK|web jaringan
📶|Sinyal|teknologi|DPAK|wifi
☁️|Komputasi awan|teknologi|PAK|cloud penyimpanan
💾|Disket simpan|teknologi|DPAK|penyimpanan
🗄️|Arsip|teknologi|PAK|basis data
🤖|Robot|teknologi|DPAK|kecerdasan buatan otomatis
🧩|Potongan puzzle|teknologi|DPAK|logika algoritma
🔐|Gembok kunci|teknologi|PAK|keamanan enkripsi
🛡️|Perisai siber|teknologi|PAK|keamanan
🕹️|Joystick|teknologi|DPAK|gim
🖨️|Printer|teknologi|DPAK|cetak
🎬|Klaker|teknologi|DPAK|video produksi
🔧|Kunci inggris|kejuruan|PAK|teknik mesin
🔨|Palu|kejuruan|DPAK|konstruksi
🪛|Obeng|kejuruan|PAK|teknik
🪚|Gergaji|kejuruan|PAK|kayu
🛠️|Perkakas|kejuruan|PAK|bengkel
⚙️|Gir|kejuruan|PAK|mesin
🏗️|Konstruksi|kejuruan|PAK|bangunan
🏭|Pabrik|kejuruan|PAK|industri
🚜|Traktor|kejuruan|DPAK|pertanian
🧑‍🍳|Juru masak|kejuruan|DPAK|tata boga kuliner
🍳|Memasak|kejuruan|DPAK|tata boga
🍽️|Piring makan|kejuruan|DPAK|tata boga restoran
✂️|Gunting|kejuruan|DPAK|tata busana
🧵|Benang|kejuruan|PAK|menjahit tata busana
💇|Salon|kejuruan|PAK|tata rias
🏨|Hotel|kejuruan|PAK|perhotelan
🩹|Plester|kejuruan|DPAK|kesehatan
🧑‍⚕️|Tenaga kesehatan|kejuruan|DPAK|dokter perawat
🧑‍🏫|Guru|kejuruan|DPAK|pendidik
🧑‍🌾|Petani|kejuruan|DPAK|pertanian
👷|Pekerja konstruksi|kejuruan|DPAK|teknik sipil
⛑️|Helm keselamatan|kejuruan|DPAK|k3
🦺|Rompi keselamatan|kejuruan|PAK|k3
🧯|Alat pemadam|kejuruan|DPAK|k3 api
⚠️|Peringatan|kejuruan|DPAK|bahaya k3
📋|Papan jepit|kejuruan|DPAK|daftar periksa
💵|Uang kertas|ekonomi|DPAK|rupiah
💰|Kantong uang|ekonomi|DPAK|tabungan
🏦|Bank|ekonomi|PAK|keuangan
💳|Kartu bank|ekonomi|PAK|pembayaran
🛒|Keranjang belanja|ekonomi|DPAK|jual beli
🏪|Toko|ekonomi|DPAK|usaha
🛍️|Tas belanja|ekonomi|DPAK|pasar
🧾|Struk|ekonomi|PAK|nota akuntansi
📦|Paket|ekonomi|DPAK|barang distribusi
🚚|Truk|ekonomi|DPAK|distribusi
🤑|Untung|ekonomi|PAK|bisnis
📉|Rugi|ekonomi|PAK|bisnis
🎨|Palet cat|seni|DPAK|lukis
🖌️|Kuas|seni|DPAK|lukis
🎭|Topeng teater|seni|DPAK|drama
🎵|Not musik|seni|DPAK|lagu
🎹|Piano|seni|DPAK|musik
🎸|Gitar|seni|DPAK|musik
🥁|Drum|seni|DPAK|musik
🎻|Biola|seni|PA|musik
💃|Menari|seni|DPAK|tari
📷|Kamera foto|seni|DPAK|fotografi
⚽|Sepak bola|seni|DPAK|olahraga
🏀|Bola basket|seni|DPAK|olahraga
🏐|Bola voli|seni|DPAK|olahraga
🏸|Bulu tangkis|seni|DPAK|olahraga
🏊|Renang|seni|DPAK|olahraga
🏃|Lari|seni|DPAK|olahraga atletik
🚴|Bersepeda|seni|DPAK|olahraga
🥋|Bela diri|seni|DPAK|pencak silat
🏅|Medali|seni|DPAK|juara
🏆|Piala emas|seni|DPAK|juara
😊|Senyum|karakter|DPAK|senang
😢|Sedih|karakter|DPAK|emosi
😠|Marah|karakter|DPAK|emosi
🤔|Berpikir|karakter|DPAK|bingung
🙏|Berdoa|karakter|DPAK|religius
🤲|Berbagi|karakter|DPAK|tolong menolong
👏|Tepuk tangan|karakter|DPAK|apresiasi
👍|Jempol|karakter|DPAK|setuju
🎯|Target|karakter|DPAK|tujuan
🌟|Bintang bersinar|karakter|DPAK|prestasi
🎓|Topi wisuda|karakter|DPAK|lulus
🎒|Tas sekolah|karakter|DPAK|sekolah
🏫|Sekolah|karakter|DPAK|kelas
🧑‍🎓|Pelajar|karakter|DPAK|murid
🕊️|Merpati|karakter|DPAK|damai
⏰|Jam alarm|karakter|DPAK|disiplin waktu
🛌|Tidur|karakter|DPAK|istirahat
🚌|Bus|transportasi|DPAK|angkutan umum
🚆|Kereta|transportasi|DPAK|rel
🚲|Sepeda|transportasi|DPAK|kendaraan ramah lingkungan
🏍️|Sepeda motor|transportasi|DPAK|kendaraan
🚢|Kapal|transportasi|DPAK|laut
⛵|Perahu layar|transportasi|DPAK|laut
🚁|Helikopter|transportasi|DPAK|udara
🚀|Roket meluncur|transportasi|DPAK|antariksa
🚦|Lampu lalu lintas|transportasi|DPAK|rambu
🛣️|Jalan raya|transportasi|DPAK|lalu lintas
⛽|Bahan bakar|transportasi|DPAK|bensin
🚧|Perbaikan jalan|transportasi|DPAK|konstruksi
🛫|Lepas landas|transportasi|DPAK|bandara
🎁|Hadiah|umum|DPAK|kado
🎉|Perayaan|umum|DPAK|pesta
📅|Kalender|umum|DPAK|tanggal
📌|Pin|umum|DPAK|penanda
📍|Titik lokasi|umum|DPAK|tempat
🔑|Kunci|umum|DPAK|jawaban
🔔|Lonceng|umum|DPAK|pengingat
💡|Gagasan|umum|DPAK|ide
❓|Tanya|umum|DPAK|pertanyaan
❗|Seru|umum|DPAK|penting
✅|Selesai|umum|DPAK|benar centang
❌|Salah|umum|DPAK|silang
➡️|Panah kanan|umum|DPAK|arah lanjut
🔁|Ulang|umum|DPAK|siklus
🔄|Putar|umum|DPAK|siklus proses
⚠️|Hati-hati|umum|DPAK|peringatan
`.trim();

const bangunEmoji = (): EntriIkon[] => {
  const lihat = new Set<string>();
  const hasil: EntriIkon[] = [];
  for (const baris of EMOJI_DATA.split('\n')) {
    const [nilai, nama, kategori, huruf, kata] = baris.split('|');
    if (!nilai || !nama || !kategori || !huruf) continue;
    const kunci = `${nilai}|${kategori}`;
    if (lihat.has(kunci)) continue;
    lihat.add(kunci);
    hasil.push({
      nilai,
      nama,
      kategori: kategori as KategoriIkon,
      jenjang: huruf.split('').map((h) => HURUF_JENJANG[h]).filter(Boolean),
      kata: `${nama} ${kata || ''}`.toLowerCase(),
      svg: false,
    });
  }
  return hasil;
};

const bangunSvg = (): EntriIkon[] =>
  NAMA_IKON_SVG.map((nilai) => {
    const meta = SVG_META[nilai];
    const [nama, kategori, huruf, kata] = meta ?? [nilai, 'umum' as KategoriIkon, 'DPAK', nilai];
    return {
      nilai,
      nama,
      kategori,
      jenjang: huruf.split('').map((h) => HURUF_JENJANG[h]).filter(Boolean),
      kata: `${nama} ${kata}`.toLowerCase(),
      svg: true,
    };
  });

export const KATALOG_IKON: EntriIkon[] = [...bangunSvg(), ...bangunEmoji()];

export interface SaringanIkon {
  kata?: string;
  jenjang?: JenjangIkon | '';
  kategori?: KategoriIkon | '';
}

export function cariKatalogIkon(s: SaringanIkon = {}): EntriIkon[] {
  const kata = (s.kata || '').trim().toLowerCase();
  const potong = kata ? kata.split(/\s+/).filter(Boolean) : [];
  return KATALOG_IKON.filter((e) => {
    if (s.jenjang && !e.jenjang.includes(s.jenjang)) return false;
    if (s.kategori && e.kategori !== s.kategori) return false;
    return potong.every((k) => e.kata.includes(k));
  });
}

export const namaIkonKatalog = (nilai: string): string => KATALOG_IKON.find((e) => e.nilai === nilai)?.nama ?? nilai;
