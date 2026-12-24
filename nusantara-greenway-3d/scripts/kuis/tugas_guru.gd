class_name TugasGuru
extends RefCounted

static var data: Dictionary = {}
static var termuat := false
static var hasil: Dictionary = {}
static var mati := false
static var pengirim_uji: Callable
static var hasil_uji: Dictionary = {}

static func _jembatan() -> JavaScriptObject:
	var h := JedaWeb.halaman()
	return h if h != null and h.tugas != null else null

static func siapkan(mentah: String) -> void:
	termuat = true
	data = {}
	hasil = {}
	mati = false
	if mentah.strip_edges() == "":
		return
	var isi = JSON.parse_string(mentah)
	if typeof(isi) != TYPE_DICTIONARY or typeof(isi.get("soal")) != TYPE_ARRAY:
		return
	var bersih: Array = []
	for s in isi["soal"]:
		if typeof(s) != TYPE_DICTIONARY or typeof(s.get("pilihan")) != TYPE_ARRAY or str(s.get("id", "")) == "":
			continue
		var opsi: Array = []
		for p in (s["pilihan"] as Array).slice(0, 4):
			opsi.append(str(p).left(120))
		if opsi.size() < 2:
			continue
		var butir := {"id": str(s["id"]), "tanya": str(s.get("tanya", "")).left(320), "pilihan": opsi, "sudah": bool(s.get("sudah", false))}
		var benar := int(s.get("benar", -1))
		if benar >= 0 and benar < opsi.size():
			butir["benar"] = benar
			butir["penjelasan"] = str(s.get("penjelasan", ""))
		bersih.append(butir)
	if bersih.is_empty():
		return
	data = {"judul": str(isi.get("judul", "Tugas dari guru")).left(80), "soal": bersih, "dari_guru": true, "tugas": true}
	if typeof(isi.get("aturan")) == TYPE_DICTIONARY:
		data["aturan"] = isi["aturan"]
	mati = bool(isi.get("mati", false))
	if typeof(isi.get("hasil")) == TYPE_DICTIONARY:
		hasil = isi["hasil"]

static func aktif() -> bool:
	if not termuat:
		var h := _jembatan()
		siapkan(str(h.tugas()) if h != null else "")
	return not data.is_empty()

static func terjawab() -> int:
	var n := 0
	for s: Dictionary in data.get("soal", []):
		if s["sudah"]:
			n += 1
	return n

static func belum() -> Array:
	return (data.get("soal", []) as Array).filter(func(s: Dictionary) -> bool: return not s["sudah"]) if aktif() and not mati else []

static func nilai() -> String:
	return "Skor %d dari %d sudah tersimpan untuk guru." % [int(hasil.get("score", 0)), int(hasil.get("max_score", 0))]

static func _segarkan() -> void:
	var h := _jembatan()
	if h == null or not hasil.is_empty():
		return
	var isi = JSON.parse_string(str(h.tugas()))
	if typeof(isi) == TYPE_DICTIONARY and typeof(isi.get("hasil")) == TYPE_DICTIONARY:
		hasil = isi["hasil"]

static func ringkasan() -> String:
	_segarkan()
	if not hasil.is_empty():
		return "Tugas %s selesai. %s" % [data["judul"], nilai()]
	if mati:
		return "Tugas %s sudah ditutup. Kamu tetap bisa bermain." % data["judul"]
	return "Tugas dari guru: %s (%d dari %d soal sudah dijawab)" % [data["judul"], terjawab(), (data["soal"] as Array).size()]

static func _acak(saring: Callable) -> Dictionary:
	var cocok := (data.get("soal", []) as Array).filter(saring)
	return cocok.pick_random() if not cocok.is_empty() else {}

static func terbuka() -> Dictionary:
	var s := _acak(func(x: Dictionary) -> bool: return x.has("benar"))
	return s if not s.is_empty() else BankSoal.cadangan()

static func pilih(s: Dictionary) -> Dictionary:
	if not s.has("id") or not aktif():
		return s
	if mati:
		return terbuka()
	if not s["sudah"]:
		return s
	var baru := _acak(func(x: Dictionary) -> bool: return not x["sudah"])
	if not baru.is_empty():
		return baru
	return s if s.has("benar") else terbuka()

static func jawab(id: String, pilihan: int, ulang := false) -> void:
	hasil_uji = {}
	if pengirim_uji.is_valid():
		pengirim_uji.call(id, pilihan, ulang)
		return
	var h := _jembatan()
	if h != null:
		h.jawabTugas(id, pilihan, ulang)

static func kiriman(soal: Dictionary) -> Dictionary:
	var h: Dictionary = hasil_uji
	var j := _jembatan()
	if j != null:
		var isi = JSON.parse_string(str(j.hasilTugas)) if str(j.hasilTugas) != "" else null
		h = isi if typeof(isi) == TYPE_DICTIONARY else {}
	if h.is_empty() or str(h.get("id", "")) != str(soal["id"]):
		return {}
	if h.get("gagal", false):
		mati = mati or bool(h.get("mati", false))
		return h
	soal["sudah"] = true
	var benar := int(h.get("benar", -1))
	if h.get("tepat", false) and benar >= 0 and benar < (soal["pilihan"] as Array).size():
		soal["benar"] = benar
		soal["penjelasan"] = str(h.get("penjelasan", ""))
	else:
		soal.merge(BantuanBelajar.rapikan(h.get("bantuan"), "penjelasan"), true)
	if typeof(h.get("hasil")) == TYPE_DICTIONARY:
		hasil = h["hasil"]
	return h

static func balap(mulai: bool, tempat := 0) -> void:
	var h := _jembatan()
	if h != null and aktif():
		h.balapTugas(1 if mulai else 0, tempat)
