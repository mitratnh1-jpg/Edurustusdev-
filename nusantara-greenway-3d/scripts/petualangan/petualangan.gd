class_name Petualangan
extends RefCounted

const BERKAS := "user://petualangan.json"
const BERKAS_TULIS := "user://petualangan.tulis.json"
const BERKAS_CADANGAN := "user://petualangan.cadangan.json"
const BERKAS_MISI := ["user://misi.json", "user://misi.tulis.json", "user://misi.cadangan.json"]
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
var jalur := JalurEkspedisi.kini
var berjalan: Dictionary = {}
var catatan: Dictionary = {}
var detik := 0.0
var mencatat := false
var tertunda: Dictionary = {}
var misi_tamat: Array[String] = []
var cerita := false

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

static func _hasil(v: Variant) -> Dictionary:
	if typeof(v) != TYPE_DICTIONARY:
		return {}
	var d := {}
	for kunci: String in ["waktu", "ulang", "petunjuk", "tepat", "soal", "posisi", "utuh", "kali"]:
		d[kunci] = _angka(v.get(kunci))
	d["tepat"] = mini(d["tepat"], d["soal"])
	return d

static func _catatan(v: Variant) -> Dictionary:
	var hasil := {}
	if typeof(v) != TYPE_DICTIONARY:
		return hasil
	for bab: String in JalurEkspedisi.BAB:
		if typeof(v.get(bab)) != TYPE_DICTIONARY:
			continue
		var isi := {}
		for j in JalurEkspedisi.PROFIL.size():
			var r := _hasil(v[bab].get(str(j)))
			if int(r.get("kali", 0)) > 0:
				isi[str(j)] = r
		if not isi.is_empty():
			hasil[bab] = isi
	return hasil

static func _berjalan(v: Variant) -> Dictionary:
	if typeof(v) != TYPE_DICTIONARY or not JalurEkspedisi.BAB.has(_teks(v.get("bab"), "")):
		return {}
	var d := _hasil(v)
	d["bab"] = v["bab"]
	d["jalur"] = JalurEkspedisi.sah(v.get("jalur"))
	return d

static func _tertunda(v: Variant) -> Dictionary:
	var hasil := {}
	if typeof(v) != TYPE_DICTIONARY:
		return hasil
	for bab: String in JalurEkspedisi.BAB:
		var r := _berjalan(v.get(bab))
		if r.get("bab") == bab:
			hasil[bab] = r
	return hasil

static func _berkas(simpanan_cerita := false) -> Array:
	return [BERKAS, BERKAS_TULIS, BERKAS_CADANGAN] if simpanan_cerita or not MisiGuru.aktif() else BERKAS_MISI

static func muat() -> Petualangan:
	if not MisiGuru.aktif():
		return _urai(_isi_berkas(_berkas()))
	var d := _isi_berkas(_berkas())
	return _urai(d) if str(d.get("kunci_misi", "")) == MisiGuru.kunci and not d.is_empty() else _bekal(muat_cerita())

static func muat_cerita() -> Petualangan:
	var p := _urai(_isi_berkas(_berkas(true)))
	p.cerita = true
	return p

static func _isi_berkas(berkas: Array) -> Dictionary:
	var d := _baca(berkas[0])
	return d if not d.is_empty() else _baca(berkas[2])

static func _bekal(lama: Petualangan) -> Petualangan:
	var baru := Petualangan.new()
	baru.xp_dasar = lama.xp_dasar
	for kunci: String in lama.xp_lama.keys() + lama.xp_sumber.keys():
		baru.xp_lama[kunci] = lama._pernah(kunci)
	baru.jalur = lama.jalur
	baru.catatan = lama.catatan
	baru.karakter = lama.karakter
	if MisiGuru.aktif():
		baru.adegan = lama.adegan.filter(func(id: String) -> bool: return id.begins_with("kendali."))
	baru._jumlahkan()
	return baru

static func _urai(d: Dictionary) -> Petualangan:
	var p := Petualangan.new()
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
	p.jalur = JalurEkspedisi.sah(d.get("jalur"), JalurEkspedisi.kini)
	p.catatan = _catatan(d.get("catatan"))
	p.berjalan = _berjalan(d.get("berjalan"))
	p.tertunda = _tertunda(d.get("tertunda"))
	if typeof(d.get("misi_tamat")) == TYPE_ARRAY:
		for m: Variant in d["misi_tamat"]:
			if MisiGuru.NAMA.has(m) and not p.misi_tamat.has(m):
				p.misi_tamat.append(m)
	p._jumlahkan()
	return p

static func mulai_baru() -> void:
	var baru := _bekal(muat())
	for jalur: String in _berkas():
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	BantuanBelajar.hapus()
	if not MisiGuru.aktif():
		baru.karakter = DaftarKarakter.BAWAAN
	baru.simpan()

func simpan() -> void:
	var berkas := _berkas(cerita)
	var f := FileAccess.open(berkas[1], FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify({"kunci_misi": "" if cerita else MisiGuru.kunci, "misi_tamat": misi_tamat, "babak": babak, "xp": xp, "koin": koin, "artefak": artefak, "karakter": karakter, "xp_dasar": xp_dasar, "xp_sumber": xp_sumber, "xp_lama": xp_lama, "tepat": tepat, "dibantu": dibantu, "adegan": adegan, "jalur": jalur, "berjalan": berjalan, "tertunda": tertunda, "catatan": catatan}))
	f.close()
	var arah := DirAccess.open("user://")
	if arah == null:
		return
	if not _baca(berkas[0]).is_empty():
		arah.rename(berkas[0], berkas[2])
	arah.rename(berkas[1], berkas[0])
	if not cerita:
		kabari_web()

func tamatkan_misi(bab: String) -> void:
	if MisiGuru.daftar.has(bab) and not misi_tamat.has(bab):
		misi_tamat.append(bab)
		simpan()
		MisiGuru.kabari(bab)

func misi_berjalan() -> bool:
	return babak != "balap" or not misi_tamat.is_empty()

func _titip_xp(sumber: String) -> void:
	var c := muat_cerita()
	if c._pernah(sumber) >= _pernah(sumber):
		return
	c.xp_lama[sumber] = _pernah(sumber)
	c._jumlahkan()
	c.simpan()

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

func pilih_jalur(j: int) -> void:
	jalur = JalurEkspedisi.sah(j)
	JalurEkspedisi.atur(jalur)
	simpan()

func mulai_bab(bab: String, sambungan := false) -> void:
	mencatat = true
	detik = 0.0
	if not berjalan.is_empty() and berjalan["bab"] != bab:
		tertunda[berjalan["bab"]] = berjalan
		berjalan = {}
	if sambungan and tertunda.has(bab):
		berjalan = tertunda[bab]
	tertunda.erase(bab)
	if sambungan and not berjalan.is_empty():
		jalur = int(berjalan["jalur"])
		JalurEkspedisi.atur(jalur)
		return
	berjalan = catatan_kosong(bab, jalur, not (sambungan and _ada_kemajuan(bab)))
	simpan()

func _ada_kemajuan(bab: String) -> bool:
	var awalan: String = {"sungai": "dermaga.", "laut": "kapal."}.get(bab, bab + ".")
	return xp_sumber.keys().any(func(k: String) -> bool: return k.begins_with(awalan))

static func catatan_kosong(bab: String, j: int, utuh: bool) -> Dictionary:
	return {"bab": bab, "jalur": j, "utuh": int(utuh), "waktu": 0, "ulang": 0, "petunjuk": 0, "tepat": 0, "soal": 0, "posisi": 0}

func tambah_waktu(dt: float) -> void:
	if not mencatat or berjalan.is_empty():
		return
	detik += dt
	if detik >= 1.0:
		berjalan["waktu"] = int(berjalan["waktu"]) + int(detik)
		detik -= floorf(detik)

func catat_bab(kunci: String) -> void:
	if mencatat and not berjalan.is_empty():
		berjalan[kunci] = int(berjalan.get(kunci, 0)) + 1
		simpan()

func selesaikan_bab(bab: String, posisi := 0) -> Dictionary:
	if not mencatat or berjalan.get("bab") != bab:
		return {}
	var r := berjalan
	r["posisi"] = posisi
	berjalan = {}
	return rekam(r)

func rekam(r: Dictionary) -> Dictionary:
	var bab: String = r["bab"]
	var kunci := str(r["jalur"])
	if not catatan.has(bab):
		catatan[bab] = {}
	var lama: Dictionary = catatan[bab].get(kunci, {})
	catatan[bab][kunci] = _gabung(lama, r)
	simpan()
	return {"kini": r, "lama": lama}

func hasil_bab(bab: String, j: int) -> Dictionary:
	return (catatan.get(bab, {}) as Dictionary).get(str(j), {})

func bab_di_jalur(j: int) -> int:
	var n := 0
	for bab: String in JalurEkspedisi.BAB:
		n += int(not hasil_bab(bab, j).is_empty())
	return n

static func _gabung(lama: Dictionary, r: Dictionary) -> Dictionary:
	var baru := lama.duplicate()
	baru["kali"] = int(lama.get("kali", 0)) + 1
	if int(r.get("utuh", 1)) == 0:
		return baru
	var pertama := int(lama.get("utuh", 0)) == 0
	baru["utuh"] = int(lama.get("utuh", 0)) + 1
	for k: String in ["waktu", "ulang", "petunjuk", "posisi"]:
		baru[k] = int(r[k]) if pertama else mini(int(lama[k]), int(r[k]))
	if pertama or int(lama["soal"]) == 0 or (int(r["soal"]) > 0 and int(r["tepat"]) * int(lama["soal"]) >= int(lama["tepat"]) * int(r["soal"])):
		baru["tepat"] = int(r["tepat"])
		baru["soal"] = int(r["soal"])
	return baru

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
	if MisiGuru.aktif() and not cerita:
		_titip_xp(sumber)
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
	if mencatat and not berjalan.is_empty():
		berjalan["soal"] = int(berjalan["soal"]) + 1
		berjalan["tepat"] = int(berjalan["tepat"]) + int(langsung)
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
