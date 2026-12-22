class_name Petualangan
extends RefCounted

const BERKAS := "user://petualangan.json"
const BERKAS_TULIS := "user://petualangan.tulis.json"
const BERKAS_CADANGAN := "user://petualangan.cadangan.json"
const BABAK := ["balap", "candi", "dermaga", "sungai", "laut", "pulau", "gua", "perut", "jantung", "kampung"]
const LANJUTAN := {"sungai": "laut", "laut": "pulau", "pulau": "gua", "gua": "perut", "perut": "jantung", "jantung": "kampung"}
const BATAS_ANGKA := 1000000
const BATAS_SUMBER := 200
const PENGETAHUAN_TEPAT := 10
const PENGETAHUAN_DIBANTU := 5

var babak := "balap"
var xp := 0
var koin := 0
var artefak: Array[String] = []
var karakter := "rutu"
var xp_dasar := 0
var xp_sumber: Dictionary = {}
var tepat := 0
var dibantu := 0
var adegan: Array[String] = []

static func _angka(v: Variant) -> int:
	if typeof(v) != TYPE_INT and typeof(v) != TYPE_FLOAT:
		return 0
	return clampi(int(v), 0, BATAS_ANGKA)

static func _teks(v: Variant, bawaan: String) -> String:
	return v if typeof(v) == TYPE_STRING else bawaan

static func _baca(jalur: String) -> Dictionary:
	if not FileAccess.file_exists(jalur):
		return {}
	var pengurai := JSON.new()
	if pengurai.parse(FileAccess.get_file_as_string(jalur)) != OK:
		return {}
	return pengurai.data if typeof(pengurai.data) == TYPE_DICTIONARY else {}

static func muat() -> Petualangan:
	var p := Petualangan.new()
	var d := _baca(BERKAS)
	if d.is_empty():
		d = _baca(BERKAS_CADANGAN)
	if d.is_empty():
		return p
	var b := _teks(d.get("babak"), "balap")
	p.babak = b if BABAK.has(b) else "balap"
	p.koin = _angka(d.get("koin"))
	p.karakter = DaftarKarakter.sah(_teks(d.get("karakter"), DaftarKarakter.BAWAAN))
	if typeof(d.get("artefak")) == TYPE_ARRAY:
		for a: Variant in d["artefak"]:
			if typeof(a) == TYPE_STRING and not p.artefak.has(a):
				p.artefak.append(a)
	if typeof(d.get("xp_sumber")) == TYPE_DICTIONARY:
		p.xp_dasar = _angka(d.get("xp_dasar"))
		for kunci: Variant in d["xp_sumber"]:
			if typeof(kunci) == TYPE_STRING and p.xp_sumber.size() < BATAS_SUMBER:
				p.xp_sumber[kunci] = _angka(d["xp_sumber"][kunci])
	else:
		p.xp_dasar = _angka(d.get("xp"))
	if typeof(d.get("adegan")) == TYPE_ARRAY:
		for a: Variant in d["adegan"]:
			if typeof(a) == TYPE_STRING and not p.adegan.has(a) and p.adegan.size() < BATAS_SUMBER:
				p.adegan.append(a)
	p.tepat = _angka(d.get("tepat"))
	p.dibantu = _angka(d.get("dibantu"))
	p._jumlahkan()
	return p

static func mulai_baru() -> void:
	for jalur: String in [BERKAS, BERKAS_TULIS, BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	Petualangan.new().simpan()

func simpan() -> void:
	var f := FileAccess.open(BERKAS_TULIS, FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify({"babak": babak, "xp": xp, "koin": koin, "artefak": artefak, "karakter": karakter, "xp_dasar": xp_dasar, "xp_sumber": xp_sumber, "tepat": tepat, "dibantu": dibantu, "adegan": adegan}))
	f.close()
	var arah := DirAccess.open("user://")
	if arah == null:
		return
	if not _baca(BERKAS).is_empty():
		arah.rename(BERKAS, BERKAS_CADANGAN)
	arah.rename(BERKAS_TULIS, BERKAS)

func capai(b: String) -> bool:
	if BABAK.find(b) <= BABAK.find(babak):
		return false
	babak = b
	simpan()
	return true

func pernah(id: String) -> bool:
	return adegan.has(id)

func catat_adegan(id: String) -> void:
	if not adegan.has(id):
		adegan.append(id)
		simpan()

func _jumlahkan() -> void:
	xp = xp_dasar
	for kunci: String in xp_sumber:
		xp += int(xp_sumber[kunci])

static func bagian(n: int, salah_kali: int) -> int:
	return n if salah_kali <= 0 else mini(maxi(n / (1 + salah_kali), 3), n)

func sisa_xp(n: int, sumber: String) -> int:
	return maxi(n - int(xp_sumber.get(sumber, 0)), 0)

func tambah_xp(n: int, sumber := "") -> int:
	var tambah := n if sumber == "" else sisa_xp(n, sumber)
	if tambah <= 0:
		return 0
	if sumber == "":
		xp_dasar += tambah
	else:
		xp_sumber[sumber] = int(xp_sumber.get(sumber, 0)) + tambah
	_jumlahkan()
	simpan()
	return tambah

func catat_jawaban(langsung: bool) -> void:
	if langsung:
		tepat += 1
	else:
		dibantu += 1
	simpan()

static func catat_lepas(langsung: bool) -> void:
	muat().catat_jawaban(langsung)

func pengetahuan() -> int:
	return tepat * PENGETAHUAN_TEPAT + dibantu * PENGETAHUAN_DIBANTU

func ringkasan() -> String:
	return "%s: %d  ·  %s: %d" % [Istilah.PENGALAMAN, xp, Istilah.PENGETAHUAN, pengetahuan()]

func bisa_dilanjutkan() -> bool:
	return babak != "balap"

func nama_lanjutan() -> String:
	return Istilah.KAMPUNG if babak == "kampung" else Istilah.bab(LANJUTAN.get(babak, babak))
