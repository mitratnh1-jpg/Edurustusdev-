class_name Petualangan
extends RefCounted

const BERKAS := "user://petualangan.json"
const BERKAS_TULIS := "user://petualangan.tulis.json"
const BERKAS_CADANGAN := "user://petualangan.cadangan.json"
const BABAK := ["balap", "candi", "dermaga", "sungai", "laut", "pulau", "gua", "perut", "jantung", "kampung"]
const LANJUTAN := {"sungai": "laut", "laut": "pulau", "pulau": "gua", "gua": "perut", "perut": "jantung", "jantung": "kampung"}
const BATAS_ANGKA := 1000000
const BATAS_SUMBER := 2000
const XP_SOAL := [100, 75, 50]
const XP_MISI := 150
const XP_BENDA := 25
const XP_BONUS := 50
const KUNCI_XP_WEB := "rutusdev_mastery_xp_v1"
const TINGKAT := [[0, "Penjelajah Pemula"], [300, "Penjelajah Muda"], [800, "Petualang"], [1500, "Petualang Cerdas"], [2500, "Ahli Tantangan"], [4000, "Penjelajah Hebat"], [6000, "Master Nusantara"], [9000, "Legenda Pengetahuan"]]
const PENGETAHUAN_TEPAT := 10
const PENGETAHUAN_DIBANTU := 5

var babak := "balap"
var xp := 0
var koin := 0
var artefak: Array[String] = []
var karakter := "rutu"
var xp_dasar := 0
var xp_sumber: Dictionary = {}
var xp_lama: Dictionary = {}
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

static func _sumber(v: Variant) -> Dictionary:
	var hasil := {}
	if typeof(v) == TYPE_DICTIONARY:
		for kunci: Variant in v:
			if typeof(kunci) == TYPE_STRING and hasil.size() < BATAS_SUMBER:
				hasil[kunci] = _angka(v[kunci])
	return hasil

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
		p.xp_sumber = _sumber(d["xp_sumber"])
		p.xp_lama = _sumber(d.get("xp_lama"))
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
	var lama := muat()
	for jalur: String in [BERKAS, BERKAS_TULIS, BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	BantuanBelajar.hapus()
	var baru := Petualangan.new()
	baru.xp_dasar = lama.xp_dasar
	for kunci: String in lama.xp_lama.keys() + lama.xp_sumber.keys():
		baru.xp_lama[kunci] = lama._pernah(kunci)
	baru._jumlahkan()
	baru.simpan()

func simpan() -> void:
	var f := FileAccess.open(BERKAS_TULIS, FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify({"babak": babak, "xp": xp, "koin": koin, "artefak": artefak, "karakter": karakter, "xp_dasar": xp_dasar, "xp_sumber": xp_sumber, "xp_lama": xp_lama, "tepat": tepat, "dibantu": dibantu, "adegan": adegan}))
	f.close()
	var arah := DirAccess.open("user://")
	if arah == null:
		return
	if not _baca(BERKAS).is_empty():
		arah.rename(BERKAS, BERKAS_CADANGAN)
	arah.rename(BERKAS_TULIS, BERKAS)
	kabari_web()

func kabari_web() -> void:
	JedaWeb.catat_xp(xp)
	JedaWeb.catat_nilai(tepat, dibantu, Pencapaian.bab_selesai(self))

func bisa_kirim_nilai() -> bool:
	return tepat + dibantu > 0 and JedaWeb.bisa_kirim()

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

func lupakan_adegan(ids: Array) -> void:
	var sisa: Array[String] = adegan.filter(func(id: String) -> bool: return not ids.has(id))
	if sisa.size() != adegan.size():
		adegan = sisa
		simpan()

func _pernah(sumber: String) -> int:
	return maxi(int(xp_sumber.get(sumber, 0)), int(xp_lama.get(sumber, 0)))

func _jumlahkan() -> void:
	xp = xp_dasar
	for kunci: String in xp_sumber:
		xp += _pernah(kunci)
	for kunci: String in xp_lama:
		if not xp_sumber.has(kunci):
			xp += int(xp_lama[kunci])

func sisa_xp(n: int, sumber: String) -> int:
	return maxi(n - _pernah(sumber), 0)

func tambah_xp(n: int, sumber: String) -> int:
	var tambah := sisa_xp(n, sumber)
	if xp_sumber.has(sumber) and tambah <= 0:
		return 0
	xp_sumber[sumber] = maxi(n, int(xp_sumber.get(sumber, 0)))
	_jumlahkan()
	simpan()
	return tambah

static func kunci_soal(soal: Dictionary) -> String:
	return "soal." + BantuanBelajar.kunci(soal)

func sisa_soal(soal: Dictionary, salah_kali: int) -> int:
	return 0 if _pernah(kunci_soal(soal)) > 0 else int(XP_SOAL[clampi(salah_kali, 0, 2)])

func catat_soal(soal: Dictionary, salah_kali: int) -> int:
	catat_jawaban(salah_kali == 0)
	var dapat := sisa_soal(soal, salah_kali)
	return tambah_xp(dapat, kunci_soal(soal)) if dapat > 0 else 0

func catat_panel(panel: PanelKuis) -> int:
	return 0 if panel.dilewati or panel.soal.is_empty() else catat_soal(panel.soal, panel.salah_kali)

static func xp_web() -> int:
	var isi := JedaWeb.simpanan(KUNCI_XP_WEB)
	var d: Variant = JSON.parse_string(isi) if isi != "" else null
	return maxi(_angka(d.get("knowledgeXp")) + _angka(d.get("skillXp")) - _angka(d.get("xpGreenway")), 0) if typeof(d) == TYPE_DICTIONARY else 0

static func tingkat(jumlah: int) -> int:
	var n := 0
	while n < TINGKAT.size() and jumlah >= int(TINGKAT[n][0]):
		n += 1
	return n

static func nama_tingkat(n: int) -> String:
	return String(TINGKAT[clampi(n, 1, TINGKAT.size()) - 1][1])

func catat_jawaban(langsung: bool) -> void:
	if langsung:
		tepat += 1
	else:
		dibantu += 1
	simpan()

func pengetahuan() -> int:
	return tepat * PENGETAHUAN_TEPAT + dibantu * PENGETAHUAN_DIBANTU

func ringkasan() -> String:
	return "%s: %d  ·  %s: %d" % [Istilah.PENGALAMAN, xp, Istilah.PENGETAHUAN, pengetahuan()]

func bisa_dilanjutkan() -> bool:
	return babak != "balap"

func nama_lanjutan() -> String:
	return Istilah.KAMPUNG if babak == "kampung" else Istilah.bab(LANJUTAN.get(babak, babak))
