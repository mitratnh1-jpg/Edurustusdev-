class_name DaftarKarakter
extends RefCounted

const BAWAAN := "rutu"
const JENJANG := [
	{"nama": "SD", "ciri": "Seimbang, mudah dikendalikan", "warna": Color("38bdf8"), "isi": ["rutu", "tari"]},
	{"nama": "SMP", "ciri": "Paling cepat dan lincah", "warna": Color("f472b6"), "isi": ["kira", "bayu"]},
	{"nama": "SMA/SMK", "ciri": "Berat dan stabil", "warna": Color("f87171"), "isi": ["arka", "laras"]},
]
const DATA := {
	"rutu": {"nama": "RUTU", "jenis": "Laki-laki", "berdiri": "rutu_biru_berdiri", "kart": "rutu_biru", "kepala": false, "stat": "rutu", "nada": 1.0},
	"tari": {"nama": "TARI", "jenis": "Perempuan", "berdiri": "rutu_biru_p_berdiri", "kart": "rutu_biru", "kepala": true, "stat": "rutu", "nada": 1.22},
	"kira": {"nama": "KIRA", "jenis": "Perempuan", "berdiri": "rutu_pink_berdiri", "kart": "rutu_pink", "kepala": false, "stat": "kira", "nada": 1.2},
	"bayu": {"nama": "BAYU", "jenis": "Laki-laki", "berdiri": "rutu_pink_l_berdiri", "kart": "rutu_pink", "kepala": true, "stat": "kira", "nada": 0.94},
	"arka": {"nama": "ARKA", "jenis": "Laki-laki", "berdiri": "rutu_merah_berdiri", "kart": "rutu_merah", "kepala": false, "stat": "arka", "nada": 0.86},
	"laras": {"nama": "LARAS", "jenis": "Perempuan", "berdiri": "rutu_merah_p_berdiri", "kart": "rutu_merah", "kepala": true, "stat": "arka", "nada": 1.1},
	"dina": {"nama": "DINA", "jenis": "Perempuan", "berdiri": "rutu_pink_berdiri", "kart": "rutu_hijau", "kepala": false, "stat": "dina", "nada": 1.13},
}

static func ada(id: String) -> bool:
	return DATA.has(id)

static func sah(id: String) -> String:
	return id if DATA.has(id) else BAWAAN

static func ambil(id: String, kunci: String) -> Variant:
	return DATA[sah(id)][kunci]

static func nama(id: String) -> String:
	return ambil(id, "nama")

static func dasar(id: String) -> String:
	return ambil(id, "stat")

static func rival(id: String) -> Array[String]:
	var hasil: Array[String] = []
	for r: String in ["rutu", "kira", "arka", "dina"]:
		if r != dasar(id):
			hasil.append(r)
	return hasil
