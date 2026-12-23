class_name BankSoal
extends RefCounted

const KUNCI_WEB := "edu.greenway.kuis"
const BERKAS_UJI := "user://kuis.json"
const MAKS_SOAL := 40

const BERKAS_NUSANTARA := "res://data/kuis/nusantara.json"
const BERKAS_TERPAKAI := "user://soal_bawaan.json"

static var sesi := "balap"
static var kumpulan: Dictionary = {}
static var terpakai: Dictionary = {}
static var terpakai_termuat := false

static func muat(babak := "") -> Dictionary:
	if babak != "" and nusantara().has(babak):
		sesi = babak
	var data := _muat()
	AturanGuru.pasang(data)
	return data

static func _muat() -> Dictionary:
	if TugasGuru.aktif():
		return TugasGuru.data
	var mentah := ""
	if OS.has_feature("web"):
		mentah = JedaWeb.simpanan(KUNCI_WEB)
	elif FileAccess.file_exists(BERKAS_UJI):
		mentah = FileAccess.get_file_as_string(BERKAS_UJI)
	var data := urai(mentah)
	if data.is_empty():
		return bawaan(sesi)
	data["dari_guru"] = true
	return data

static func nusantara() -> Dictionary:
	if kumpulan.is_empty():
		var isi: Variant = JSON.parse_string(FileAccess.get_file_as_string(BERKAS_NUSANTARA))
		if typeof(isi) != TYPE_DICTIONARY:
			return {}
		for babak: String in isi:
			var daftar: Array = []
			for baris: Array in isi[babak]["soal"]:
				daftar.append(_susun(baris))
			kumpulan[babak] = {"judul": str(isi[babak]["judul"]), "soal": daftar}
	return kumpulan

static func _susun(baris: Array) -> Dictionary:
	var opsi: Array = baris.slice(1, baris.size() - 2)
	var tepat: Variant = opsi.pop_front()
	var letak := absi(str(baris[0]).hash()) % (opsi.size() + 1)
	opsi.insert(letak, tepat)
	return {"tanya": str(baris[0]), "pilihan": opsi, "benar": letak, "penjelasan": str(baris[-2]), "konsep": str(baris[-1])}

static func bawaan(babak: String) -> Dictionary:
	var isi: Dictionary = nusantara().get(babak, {"judul": "Kuis Nusantara", "soal": []})
	return {"judul": isi["judul"], "soal": (isi["soal"] as Array).duplicate(true), "dari_guru": false, "babak": babak}

static func jumlah_bawaan() -> int:
	var n := 0
	for babak: String in nusantara():
		n += (kumpulan[babak]["soal"] as Array).size()
	return n

static func semua_soal() -> Array:
	var data := muat()
	if not data.has("babak"):
		return data["soal"]
	var hasil: Array = []
	for babak: String in nusantara():
		hasil.append_array(bawaan(babak)["soal"])
	return hasil

static func cadangan() -> Dictionary:
	return _belum_terpakai(bawaan(sesi))

static func ambil(antrean: Array, bank: Dictionary) -> Dictionary:
	if antrean.is_empty():
		if bank.has("babak"):
			return _belum_terpakai(bank)
		antrean.assign(bank.get("soal", []))
		antrean.shuffle()
	return {} if antrean.is_empty() else antrean.pop_back()

static func _belum_terpakai(bank: Dictionary) -> Dictionary:
	var daftar: Array = bank["soal"]
	if daftar.is_empty():
		return {}
	_muat_terpakai()
	var babak := str(bank["babak"])
	var sudah: Array = terpakai[babak] if typeof(terpakai.get(babak)) == TYPE_ARRAY else []
	var sisa := daftar.filter(func(s: Dictionary) -> bool: return not sudah.has(BantuanBelajar.kunci(s)))
	if sisa.is_empty():
		sudah = sudah.slice(-1)
		sisa = daftar.filter(func(s: Dictionary) -> bool: return not sudah.has(BantuanBelajar.kunci(s)))
	var pilihan: Dictionary = sisa.pick_random()
	sudah.append(BantuanBelajar.kunci(pilihan))
	terpakai[babak] = sudah
	var f := FileAccess.open(BERKAS_TERPAKAI, FileAccess.WRITE)
	if f != null:
		f.store_string(JSON.stringify(terpakai))
	return pilihan

static func _muat_terpakai() -> void:
	if terpakai_termuat:
		return
	terpakai_termuat = true
	if not FileAccess.file_exists(BERKAS_TERPAKAI):
		return
	var pengurai := JSON.new()
	if pengurai.parse(FileAccess.get_file_as_string(BERKAS_TERPAKAI)) == OK and typeof(pengurai.data) == TYPE_DICTIONARY:
		terpakai = pengurai.data

static func urai(mentah: String) -> Dictionary:
	if mentah.strip_edges() == "":
		return {}
	var data = JSON.parse_string(mentah)
	if typeof(data) != TYPE_DICTIONARY or typeof(data.get("soal")) != TYPE_ARRAY:
		return {}
	var bersih: Array = []
	for s in data["soal"]:
		if typeof(s) != TYPE_DICTIONARY:
			continue
		var pilihan = s.get("pilihan")
		if typeof(pilihan) != TYPE_ARRAY or pilihan.size() < 2:
			continue
		var benar := int(s.get("benar", -1))
		if benar < 0 or benar >= pilihan.size():
			continue
		var opsi: Array = []
		for p in pilihan.slice(0, 4):
			opsi.append(str(p).left(120))
		if benar >= opsi.size():
			continue
		var butir := {"tanya": str(s.get("tanya", "")).left(300), "pilihan": opsi, "benar": benar, "penjelasan": str(s.get("penjelasan", "")).left(300)}
		butir.merge(BantuanBelajar.rapikan(s))
		if s.has("waktu"):
			butir["waktu"] = clampi(int(s["waktu"]), 5, 60)
		bersih.append(butir)
		if bersih.size() >= MAKS_SOAL:
			break
	if bersih.is_empty():
		return {}
	var hasil := {"judul": str(data.get("judul", "Kuis dari guru")).left(80), "soal": bersih}
	if typeof(data.get("aturan")) == TYPE_DICTIONARY:
		hasil["aturan"] = data["aturan"]
	return hasil
