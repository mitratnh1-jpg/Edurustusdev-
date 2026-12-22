class_name Petualangan
extends RefCounted

const BERKAS := "user://petualangan.json"
const BABAK := ["balap", "candi", "dermaga", "sungai", "laut", "pulau"]
const NAMA_BABAK := {
	"balap": "Nusantara Race",
	"candi": "Candi Borobudur",
	"dermaga": "Dermaga Hulu",
	"sungai": "River Adventure",
	"laut": "The Great Voyage",
	"pulau": "Mystery Island",
}

const LANJUTAN := {
	"candi": "Candi Borobudur",
	"dermaga": "Dermaga Hulu",
	"sungai": "The Great Voyage",
	"laut": "Mystery Island",
	"pulau": "Mystery Island",
}
const NAMA_KARAKTER := {"rutu": "RUTU", "kira": "KIRA", "arka": "ARKA", "dina": "DINA"}

var babak := "balap"
var xp := 0
var koin := 0
var artefak: Array[String] = []
var karakter := "rutu"

static func muat() -> Petualangan:
	var p := Petualangan.new()
	if not FileAccess.file_exists(BERKAS):
		return p
	var teks := FileAccess.get_file_as_string(BERKAS)
	var data: Variant = JSON.parse_string(teks)
	if typeof(data) != TYPE_DICTIONARY:
		return p
	var d: Dictionary = data
	var b := str(d.get("babak", "balap"))
	p.babak = b if BABAK.has(b) else "balap"
	p.xp = maxi(int(d.get("xp", 0)), 0)
	p.koin = maxi(int(d.get("koin", 0)), 0)
	p.karakter = str(d.get("karakter", "rutu"))
	for a: Variant in d.get("artefak", []):
		p.artefak.append(str(a))
	return p

func simpan() -> void:
	var f := FileAccess.open(BERKAS, FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify({"babak": babak, "xp": xp, "koin": koin, "artefak": artefak, "karakter": karakter}))
	f.close()

func capai(b: String) -> bool:
	if BABAK.find(b) <= BABAK.find(babak):
		return false
	babak = b
	simpan()
	return true

func tambah_xp(n: int) -> void:
	xp += n
	simpan()

func bisa_dilanjutkan() -> bool:
	return LANJUTAN.has(babak)

func nama_lanjutan() -> String:
	return String(LANJUTAN.get(babak, NAMA_BABAK.get(babak, babak)))
