class_name Istilah
extends RefCounted

const JUDUL := "Ekspedisi Nusantara"
const ANAK_JUDUL := "Rahasia di Balik Jejak Peradaban"
const BAB := {
	"balap": [1, "Pacuan Menuju Borobudur", "Balap Kart"],
	"candi": [2, "Jejak Rahasia Borobudur", "Jelajah Peninggalan"],
	"dermaga": [3, "Pacuan Arus Sungai", "Balap Perahu Bermesin"],
	"sungai": [3, "Pacuan Arus Sungai", "Balap Perahu Bermesin"],
	"laut": [4, "Rahasia Kapal Tua", "Jelajah Kapal"],
	"pulau": [5, "Pulau Rahasia", "Jelajah Pulau"],
	"gua": [6, "Gua Terlarang", "Lolos dari Gua"],
	"perut": [7, "Dunia di Perut Bumi", "Jelajah Perut Bumi"],
	"jantung": [8, "Rahasia Jantung Bumi", "Ujian Akhir Ekspedisi"],
}
const PENUTUP := "Kembali ke Kampung Nusantara"

const MULAI := "Mulai"
const LANJUTKAN := "Lanjutkan"
const KIRIM_NILAI := "Kirim nilai ke guru"
const PERJALANAN_BARU := "Perjalanan Baru"
const PILIH_PEMBALAP := "Pilih penjelajah"
const COBA_LAGI := "Coba Lagi"
const LEWATI := "Lewati"
const TUJUAN := "Tujuan"
const POS_LINTASAN := "Pos Lintasan"

const PULAU := "Pulau Rahasia"
const GUA := "Gua Terlarang"
const KAMPUNG := "Kampung Nusantara"

const PUTARAN := "Putaran"
const POSISI := "Posisi"
const KECEPATAN := "km/jam"
const TAHAP := "Tahap"
const TENAGA := "Tenaga Tambahan"
const TENAGA_SERU := "TENAGA TAMBAHAN!"
const SELIP := "SELIP"
const GAS := "GAS"
const REM := "REM"
const PULIH := "Kembali ke lintasan"
const JEDA := "Jeda"
const DIJEDA := "Permainan dijeda"
const MULAI_SERU := "MULAI!"
const GARIS_AKHIR := "GARIS AKHIR"
const PERAHU := "Kondisi Perahu"

const PENGALAMAN := "Poin Pengalaman"
const PENGALAMAN_PENDEK := "Pengalaman"
const PENGETAHUAN := "Poin Pengetahuan"
const JAWABAN_TEPAT := "Benar!"
const BENAR_DIBANTU := "Benar setelah belajar!"
const SYARAT_TENAGA := "Tenaga Tambahan khusus untuk jawaban yang langsung tepat."
const TITIK_ULANG := "✔  Titik ulang tersimpan. Kalau gagal, kamu mulai lagi dari sini."
const BELUM_TEPAT := "Belum tepat."

static func bab(id: String) -> String:
	if id == "kampung":
		return PENUTUP
	if not BAB.has(id):
		return id
	return "Bab %d — %s" % [BAB[id][0], BAB[id][1]]

static func nama_bab(id: String) -> String:
	return String(BAB[id][1]) if BAB.has(id) else id

static func mode(id: String) -> String:
	return String(BAB[id][2]) if BAB.has(id) else ""

static func pengalaman(n: int) -> String:
	return "+%d %s." % [n, PENGALAMAN] if n > 0 else "%s untuk ini sudah kamu dapatkan." % PENGALAMAN

static func tenaga(detik: float) -> String:
	return "%s %d detik." % [TENAGA, int(detik)]
