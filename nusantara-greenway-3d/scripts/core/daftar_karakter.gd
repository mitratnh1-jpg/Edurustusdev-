class_name DaftarKarakter
extends RefCounted

const BAWAAN := "rutu"
const JENJANG := [
	{"nama": "SD", "ciri": "Seimbang, mudah dikendalikan", "warna": Color("38bdf8"), "isi": ["rutu", "tari"]},
	{"nama": "SMP", "ciri": "Paling cepat dan lincah", "warna": Color("f472b6"), "isi": ["kira", "bayu"]},
	{"nama": "SMA/SMK", "ciri": "Berat dan stabil", "warna": Color("f87171"), "isi": ["arka", "laras"]},
]
const AKHIRAN_KERUDUNG := "_k"
const DATA := {
	"rutu": {"nama": "RUTU", "jenis": "Laki-laki", "jenjang": "sd", "kart": "rutu_biru", "stat": "rutu", "nada": 1.0},
	"tari": {"nama": "TARI", "jenis": "Perempuan", "jenjang": "sd", "kart": "rutu_biru", "stat": "rutu", "nada": 1.22},
	"tari_k": {"nama": "TARI", "jenis": "Perempuan", "jenjang": "sd", "kart": "rutu_biru", "stat": "rutu", "nada": 1.22},
	"kira": {"nama": "KIRA", "jenis": "Perempuan", "jenjang": "smp", "kart": "rutu_pink", "stat": "kira", "nada": 1.2},
	"kira_k": {"nama": "KIRA", "jenis": "Perempuan", "jenjang": "smp", "kart": "rutu_pink", "stat": "kira", "nada": 1.2},
	"bayu": {"nama": "BAYU", "jenis": "Laki-laki", "jenjang": "smp", "kart": "rutu_pink", "stat": "kira", "nada": 0.94},
	"arka": {"nama": "ARKA", "jenis": "Laki-laki", "jenjang": "sma", "kart": "rutu_merah", "stat": "arka", "nada": 0.86},
	"laras": {"nama": "LARAS", "jenis": "Perempuan", "jenjang": "sma", "kart": "rutu_merah", "stat": "arka", "nada": 1.1},
	"laras_k": {"nama": "LARAS", "jenis": "Perempuan", "jenjang": "sma", "kart": "rutu_merah", "stat": "arka", "nada": 1.1},
	"dina": {"nama": "DINA", "jenis": "Perempuan", "jenjang": "smp", "kart": "rutu_hijau", "stat": "dina", "nada": 1.13},
}

static func bisa_kerudung(id: String) -> bool:
	return DATA.has(polos(id) + AKHIRAN_KERUDUNG)

static func berkerudung(id: String) -> bool:
	return id.ends_with(AKHIRAN_KERUDUNG)

static func polos(id: String) -> String:
	return id.trim_suffix(AKHIRAN_KERUDUNG)

static func dengan_kerudung(id: String, ya: bool) -> String:
	return polos(id) + AKHIRAN_KERUDUNG if ya and bisa_kerudung(id) else polos(id)

static func ada(id: String) -> bool:
	return DATA.has(id)

static func sah(id: String) -> String:
	return id if DATA.has(id) else BAWAAN

static func ambil(id: String, kunci: String) -> Variant:
	return DATA[sah(id)][kunci]

static func nama(id: String) -> String:
	return ambil(id, "nama")

static func potret(id: String) -> Texture2D:
	return load("res://assets/characters/%s-potret.webp" % sah(id))

static func dasar(id: String) -> String:
	return ambil(id, "stat")

static func rival(id: String) -> Array[String]:
	var hasil: Array[String] = []
	for r: String in ["rutu", "kira", "arka", "dina"]:
		if r != dasar(id):
			hasil.append(r)
	return hasil
