class_name PetunjukMisi
extends RefCounted

const TINGKAT := 3
const DATA := {
	"balap": [
		"Lihat jauh ke depan dan baca bentuk jalan sebelum sampai di tikungan.",
		"Lepas GAS sebelum tikungan tajam, lalu tahan lagi saat jalan mulai lurus.",
		"Tahan SELIP sambil berbelok di tikungan tajam. Lewati lajur hijau dan jawab kotak pertanyaan dengan tepat untuk mendapat Tenaga Tambahan.",
	],
	"candi.jalan": [
		"Amati gerakan rintangan dulu, baru melangkah.",
		"Setiap rintangan punya jeda aman. Tunggu jedanya, lalu lompat atau lewat.",
		"Ikuti jalan batu menuju gerbang candi. Lompat saat kayu atau palang mendekat. Di parit, lompat dari batu ke batu atau ambil jembatan gantung di kanan.",
	],
	"candi.teka": [
		"Gambar di tiap batu menunjukkan bagian candi. Pikirkan bagaimana orang mendaki candi.",
		"Pendaki selalu mulai dari bawah. Cari batu yang bagian kakinya menyala.",
		"Lihat gambar candi di tiap batu. Injak dulu yang kakinya menyala, lalu teras tengah, terakhir puncaknya.",
	],
	"candi.titik": [
		"Empat petunjuk tersebar dari kaki sampai puncak candi. Perhatikan relief dan stupa.",
		"Naik lewat tangga di sisi candi. Tiap tingkat menyimpan satu petunjuk, ditandai lingkaran cahaya di lantai.",
		"Ikuti panah kuning ke sinar emas bernomor. Naik lewat tangga di sisi candi, lalu berdiri di dalam lingkaran cahaya.",
	],
	"dermaga.jalan": [
		"Petunjuk di candi mengarah ke air. Cari jalan yang turun ke sungai.",
		"Ikuti papan penunjuk ke Dermaga Hulu di tepi sungai.",
		"Ikuti panah kuning dan sinar emas ke dermaga. Di ujung dermaga, tekan tombol NAIK PERAHU.",
	],
	"dermaga.pelampung": [
		"Perahu butuh jarak untuk berbelok. Arahkan haluan lebih awal.",
		"Pelampung berikutnya memakai cincin emas dan ada di hilir.",
		"Arahkan haluan ke pelampung yang bercincin emas. Tahan GAS, lalu geser stik ke arah panah kuning.",
	],
	"sungai.balap": [
		"Baca permukaan air. Riak dan buih memberi tahu apa yang ada di bawahnya.",
		"Buaya menunggu di tepi, ikan toman melompat dari air beriak. Bagian tengah lebih aman, dan papan panah kuning menunjuk arah tikungan.",
		"Lepas GAS sebelum batu dan kayu hanyut, lalu lewat di sisi yang kosong. Jawab kotak pertanyaan dengan tepat untuk mendapat Tenaga Tambahan.",
	],
	"laut.navigasi": [
		"Kapal belum tahu harus ke mana. Siapa yang memegang peta di kapal?",
		"Kapten bekerja di ruang kapten, di bagian belakang kapal.",
		"Ikuti panah kuning ke ruang kapten di bagian belakang kapal, lalu tekan tombol oranye di dekat Kapten Daeng.",
	],
	"laut.layar": [
		"Kapal pinisi bergerak karena angin. Apa yang menangkap angin?",
		"Layar naik kalau talinya ditarik. Cari tiang tali yang bercahaya di dek.",
		"Cari tiang tali yang bercahaya di arah panah, lalu tekan tombol oranye untuk menarik talinya.",
	],
	"laut.muatan": [
		"Kapal seimbang kalau muatannya tersusun rapi di bagian bawah.",
		"Palka ada di bawah dek. Soal di papan tugas menentukan peti mana yang harus dipindah.",
		"Turun lewat lubang tangga di tengah dek. Baca soal di papan tugas, angkat peti jawabannya, lalu letakkan di rak.",
	],
	"laut.pegang": [
		"Semua layar sudah terkembang. Kapal menunggu nakhoda.",
		"Roda kemudi ada di samping kabin.",
		"Dekati roda kemudi di samping kabin, lalu tekan tombol oranye untuk memegangnya.",
	],
	"laut.kemudi": [
		"Kapal besar berbelok pelan. Tentukan arah sebelum gerbang terlihat dekat.",
		"Pelampung merah di kiri, hijau di kanan. Lewat di antara keduanya.",
		"Tahan LAJU untuk melaju dan geser stik ke arah gerbang pelampung.",
	],
	"laut.badai": [
		"Badai merusak dari tiga sisi: air masuk, layar menarik kapal, dan kemudi lepas.",
		"Bereskan berurutan: palka dulu, lalu layar bersama Sari, terakhir kemudi.",
		"Ikuti panah kuning ke tempat yang harus dibereskan, lalu tekan tombol oranye.",
	],
	"laut.celah": [
		"Lihat deret karang berikutnya, bukan yang di depan haluan.",
		"Celah aman ditandai dua pelampung merah putih. Lawan dorongan angin lebih awal.",
		"Geser stik supaya kapal lewat di tengah dua pelampung merah putih.",
	],
	"pulau.keping": [
		"Tiga keping tersembunyi di tempat yang bercerita: tulisan, air, dan sisa bangunan.",
		"Cari prasasti, kolam air terjun, dan reruntuhan. Jalan setapak menghubungkan ketiganya.",
		"Ikuti panah kuning ke sinar emas bernomor. Ketuk peta untuk melihat seluruh pulau.",
	],
	"pulau.gua": [
		"Pintu batu di pulau sudah bergeser. Dengarkan dan lihat sekitar kaki gunung.",
		"Mulut Gua Terlarang memancarkan sinar biru di ujung jalan setapak.",
		"Ikuti panah kuning ke mulut gua, lalu masuk ke sinar biru.",
	],
	"gua.0": [
		"Lorong ini gelap. Orang dulu meninggalkan sesuatu untuk menerangi jalan.",
		"Ada tiga obor padam di sisi lorong, kiri dan kanan bergantian.",
		"Ikuti panah kuning ke obor berikutnya. Berdiri di dekatnya, lalu tekan NYALAKAN OBOR.",
	],
	"gua.1": [
		"Batu tidak jatuh tanpa tanda. Perhatikan lantai.",
		"Lingkaran merah menandai tempat batu mendarat. Jangan berdiri di dalamnya.",
		"Terus maju mengikuti lorong. Kalau ada lingkaran merah di lantai, geser ke samping sampai batunya jatuh.",
	],
	"gua.2": [
		"Papan tua tidak kuat menahan beban lama.",
		"Papan runtuh sesaat setelah diinjak. Setelah tiang batu, ada batu yang bergerak bolak-balik.",
		"Di papan, lari lurus tanpa berhenti. Di batu bergerak, tunggu batu mendekat, lalu lompat sambil maju.",
	],
	"gua.3": [
		"Sandi ini bercerita tentang perjalanan air.",
		"Pikirkan dari mana hujan turun lebih dulu, lalu ke mana airnya pergi.",
		"Baca cerita di papan batu di atas pintu. Cocokkan tiap bagian ceritanya dengan gambar batu, lalu injak berurutan.",
	],
	"gua.4": [
		"Air naik dari bawah. Tempat yang tinggi lebih aman.",
		"Lorong terus menanjak sampai cahaya. Batu besar bisa dilompati.",
		"Terus lari mengikuti lorong ke atas. Lompati batu yang menghalangi, jangan berbalik.",
	],
	"perut.0": [
		"Tidak semua batu di sungai kuat menahan beban.",
		"Batu bercincin biru tenggelam. Batu tanpa cincin aman untuk berhenti.",
		"Lompat ke batu terdekat di arah panah. Batu bercincin biru tenggelam, jadi langsung lanjut ke batu berikutnya.",
	],
	"perut.1": [
		"Danau ini gelap karena bunganya belum menyala.",
		"Ada tiga teratai di danau. Rakit di dermaga bisa membawamu ke sana.",
		"Dekati rakit lalu tekan NAIK RAKIT. Dorong stik ke arah panah kuning untuk menuju teratai berikutnya.",
	],
	"perut.2": [
		"Amati lingkungan di sekitarmu. Cahaya selalu merambat lurus.",
		"Cari kristal yang berada di dekat dinding. Ada tiga kristal yang bisa meneruskan cahaya.",
		"Dekati kristal, lalu tekan PUTAR KRISTAL sampai sinarnya mengenai kristal berikutnya. Kristal terakhir harus menyinari batu di atas pintu.",
	],
	"perut.3": [
		"Penjaga berjalan dengan pola yang sama. Amati dulu sebelum lewat.",
		"Penjaga hanya melihat ke depan. Tembok dan tiang menutupi pandangannya.",
		"Ikuti panah ke peninggalan. Tunggu sampai penjaga berbalik, lalu lewat di belakang tembok atau tiang.",
	],
	"perut.4": [
		"Kristal berayun dengan irama tetap.",
		"Lewat saat kristal berada di ujung ayunan. Jembatan punya celah yang harus dilompati.",
		"Tunggu kristal berayun menjauh, lalu maju. Setelah jembatan, dekati pintu dan tekan PASANG PENINGGALAN.",
	],
	"jantung.0": [
		"Empat benda ini adalah kenangan perjalananmu. Ingat dari mana semuanya berawal.",
		"Tiap altar punya petunjuk. Urutannya: kart, candi, kapal, lalu gua.",
		"Ambil benda dengan AMBIL. Roda Kart ke altar 1, Stupa Kecil ke altar 2, Layar Kapal ke altar 3, Kristal Gua ke altar 4, lalu tekan PASANG.",
	],
	"jantung.1": [
		"Batu di lautan inti bergerak dengan irama tetap.",
		"Dua segel cahaya ada di pulau batu. Keduanya harus menyala.",
		"Ikuti panah ke pijakan berikutnya. Tunggu batu mendekat, lalu lompat sambil maju.",
	],
	"jantung.2": [
		"Penjaga menguji ketenanganmu. Perhatikan tangannya sebelum menghantam.",
		"Setelah tangan menghantam, gelombang cahaya menyebar di lantai. Kamu harus berada di udara saat gelombang lewat.",
		"Maju ke arah arca. Saat gelombang cahaya hampir sampai di kakimu, tekan LOMPAT.",
	],
	"jantung.3": [
		"Semua petunjuk mengarah ke tempat tertinggi di ruangan ini.",
		"Inti melayang di atas altar besar.",
		"Naiki altar besar di arah panah, lalu tekan SENTUH INTI.",
	],
	"jantung.4": [
		"Gua runtuh dari belakang. Jangan melihat ke belakang.",
		"Lantai yang retak hanya kuat sebentar. Lingkaran merah berarti ada batu jatuh.",
		"Lari mengikuti lorong dan lompati bagian yang runtuh. Jangan berbalik.",
	],
	"pulang.barang": [
		"Bekal untuk pulang masih tertinggal di pantai.",
		"Barang yang harus diambil ditandai lingkaran cahaya.",
		"Ikuti panah ke barang berikutnya, lalu tekan tombol oranye.",
	],
	"pulang.kapal": [
		"Kapal tidak akan berangkat tanpa kalian. Kembalilah ke pantai.",
		"Kapal bersandar di dermaga, di ujung jalan setapak.",
		"Ikuti panah kuning ke ujung dermaga, lalu tekan NAIK KAPAL.",
	],
	"pulang.catatan": [
		"Daeng menyiapkan sesuatu di atas dek.",
		"Benda peninggalan dan buku catatan ada di meja dekat tiang layar.",
		"Ikuti panah kuning ke meja peninggalan, lalu tekan BACA CATATAN.",
	],
	"pulang.kart": [
		"Warga sudah menyiapkan kendaraan untuk pulang.",
		"Kart menunggu di jalan dekat dermaga.",
		"Ikuti panah kuning ke kart, lalu tekan NAIK KART.",
	],
	"kampung.balai": [
		"Kepala Kampung ingin memperlihatkan sebuah peta tua.",
		"Balai Kampung berada di tengah kampung, dengan lingkaran cahaya kuning.",
		"Ikuti panah kuning ke Balai Kampung, tekan MASUK BALAI, lalu pilih Lihat peta tua.",
	],
	"pulang.jalan": [
		"Kampung ada di balik jembatan merah.",
		"Ikuti jalan utama ke depan sampai melewati jembatan.",
		"Tahan GAS dan ikuti jalan sampai melewati jembatan merah.",
	],
	"kampung": [
		"Setiap tempat di kampung punya cerita. Berkelilinglah.",
		"Tempat yang bisa dibuka memakai lingkaran cahaya di depannya.",
		"Berdiri di lingkaran cahaya, lalu tekan tombol oranye. Papan Perjalanan membuka bab yang ingin dimainkan lagi.",
	],
}

static func ada(kunci: String) -> bool:
	return DATA.has(kunci)

static func isi(kunci: String, tingkat: int) -> String:
	return DATA[kunci][clampi(tingkat, 1, TINGKAT) - 1] if DATA.has(kunci) else kunci
