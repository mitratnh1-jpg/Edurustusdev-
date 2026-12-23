class_name BantuanBelajar
extends RefCounted

const BERKAS := "user://bantuan.json"
const JUDUL := {"prasyarat": "Periksa konsep dasar", "penjelasan": "Pelajari penjelasan", "penguatan": "Selesaikan soal penguatan", "utama": "Tantangan utama"}
const PENGANTAR := {
	"prasyarat": "Mari periksa konsep dasarnya. Coba pecahkan petunjuk ini terlebih dahulu.",
	"penjelasan": "Baca penjelasan ini pelan-pelan, lalu lanjutkan.",
	"penguatan": "Uji pemahamanmu dengan satu soal singkat.",
	"utama": "Tantangan utama terbuka kembali. Kamu sudah lebih dekat, coba lagi.",
}
const KATA_UMUM := ["yang", "dan", "atau", "dari", "pada", "adalah", "untuk", "dengan", "dalam", "akan", "tidak", "mana", "siapa", "bagaimana", "termasuk", "kategori", "manakah", "berikut", "paling", "benar", "salah", "saat", "ketika", "disebut", "apakah", "berapa", "sebuah", "oleh", "bagian"]
const SAMARAN := "konsep terkait"

static func rapikan_soal(mentah: Variant) -> Dictionary:
	if typeof(mentah) != TYPE_DICTIONARY:
		return {}
	var d: Dictionary = mentah
	var tanya := _teks(d.get("tanya", d.get("prompt")), 240)
	var daftar: Variant = d.get("pilihan", d.get("options"))
	var kunci: Variant = d.get("benar", d.get("correctIndex"))
	if tanya.length() < 4 or typeof(daftar) != TYPE_ARRAY or (typeof(kunci) != TYPE_INT and typeof(kunci) != TYPE_FLOAT):
		return {}
	var opsi: Array = (daftar as Array).slice(0, 4).map(func(p: Variant) -> String: return _teks(p, 100))
	if opsi.size() < 2 or opsi.has("") or int(kunci) < 0 or int(kunci) >= opsi.size():
		return {}
	return {"tanya": tanya, "pilihan": opsi, "benar": int(kunci)}

static func rapikan(mentah: Variant, kunci_konsep := "konsep") -> Dictionary:
	var hasil := {}
	if typeof(mentah) != TYPE_DICTIONARY:
		return hasil
	var d: Dictionary = mentah
	var konsep := _teks(d.get(kunci_konsep), 400)
	if konsep != "":
		hasil["konsep"] = konsep
	for bagian: String in ["prasyarat", "penguatan"]:
		var s := rapikan_soal(d.get(bagian))
		if not s.is_empty():
			hasil[bagian] = s
	return hasil

static func _teks(v: Variant, batas: int) -> String:
	return String(v).strip_edges().left(batas) if typeof(v) == TYPE_STRING else ""

static func langkah(soal: Dictionary) -> Array[String]:
	if AturanGuru.pilih("remedial") == "singkat":
		return ["penjelasan"]
	var hasil: Array[String] = ["prasyarat", "penjelasan"]
	if soal.has("penguatan"):
		hasil.append("penguatan")
	return hasil

static func dasar(soal: Dictionary) -> Dictionary:
	if soal.has("prasyarat"):
		return soal["prasyarat"]
	return {
		"tanya": "Sebelum mencoba lagi, langkah berpikir mana yang paling tepat?",
		"pilihan": ["Cari kata \"%s\" di soal, lalu uji setiap pilihan" % " dan ".join(kata_kunci(soal, 2)), "Menebak pilihan secara acak sampai benar", "Memilih jawaban terpanjang tanpa membaca soal"],
		"benar": 0,
	}

static func kata_kunci(soal: Dictionary, banyak: int) -> Array[String]:
	var hasil: Array[String] = []
	var kata := ""
	for huruf in str(soal.get("tanya", "")).to_lower() + " ":
		if _huruf(huruf):
			kata += huruf
			continue
		if kata.length() >= 4 and not KATA_UMUM.has(kata) and not hasil.has(kata) and hasil.size() < banyak:
			hasil.append(kata)
		kata = ""
	if hasil.is_empty():
		hasil.append("kata kunci")
	return hasil

static func _huruf(c: String) -> bool:
	return c.to_lower() != c.to_upper() or c.is_valid_int()

static func samarkan(teks: String, pilihan: Array) -> String:
	for p: Variant in pilihan:
		var opsi := str(p).strip_edges()
		if opsi.length() < 3:
			continue
		var dari := teks.findn(opsi)
		while dari >= 0:
			var akhir := dari + opsi.length()
			var utuh := (dari == 0 or not _huruf(teks[dari - 1])) and (akhir >= teks.length() or not _huruf(teks[akhir]))
			if utuh:
				teks = teks.left(dari) + SAMARAN + teks.substr(akhir)
				akhir = dari + SAMARAN.length()
			dari = teks.findn(opsi, akhir)
	return teks

static func petunjuk(soal: Dictionary, tingkat: int, dibaca := {}) -> String:
	var kata := ", ".join(kata_kunci(soal if dibaca.is_empty() else dibaca, 3))
	match tingkat:
		1:
			return "Baca lagi soalnya pelan-pelan. Perhatikan kata kuncinya: %s." % kata
		2:
			var jelas := str(soal.get("penjelasan", ""))
			return samarkan(jelas, soal.get("pilihan", [])) if jelas.length() >= 12 else "Pikirkan arti dan cara kerja hal yang ditanyakan sebelum memilih jawaban."
	return "Bandingkan setiap pilihan dengan kata kunci %s. Singkirkan pilihan yang tidak berkaitan." % kata

static func penjelasan(soal: Dictionary, siklus: int) -> String:
	var isi: Array[String] = [str(soal.get("konsep", petunjuk(soal, 2)))]
	if AturanGuru.pilih("petunjuk") == "mati":
		return isi[0]
	if siklus >= 2:
		isi.append(petunjuk(soal, 1))
	if siklus >= 3:
		isi.append(petunjuk(soal, 3))
	return "\n\n".join(isi)

static func acak(jumlah: int) -> Array[int]:
	var urut: Array[int] = []
	urut.assign(range(jumlah))
	var awal := urut.duplicate()
	urut.shuffle()
	if urut == awal and jumlah > 1:
		urut.append(urut.pop_front())
	return urut

static func kunci(soal: Dictionary) -> String:
	return "%08x" % ("%s|%s" % [soal.get("tanya", ""), "|".join((soal.get("pilihan", []) as Array).map(func(p: Variant) -> String: return str(p)))]).hash()

static func simpan(soal: Dictionary, tahap: String, salah: int, dicoba: Array) -> void:
	var f := FileAccess.open(BERKAS, FileAccess.WRITE)
	if f == null:
		return
	var isi := {"kunci": kunci(soal), "tahap": tahap, "salah": salah, "dicoba": dicoba}
	for bagian: String in ["konsep", "prasyarat", "penguatan"]:
		if soal.has(bagian):
			isi[bagian] = soal[bagian]
	f.store_string(JSON.stringify(isi))

static func hapus() -> void:
	if FileAccess.file_exists(BERKAS):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(BERKAS))

static func baca() -> Dictionary:
	if not FileAccess.file_exists(BERKAS):
		return {}
	var pengurai := JSON.new()
	var sah := pengurai.parse(FileAccess.get_file_as_string(BERKAS)) == OK and typeof(pengurai.data) == TYPE_DICTIONARY
	var d: Dictionary = pengurai.data if sah else {}
	if JUDUL.has(str(d.get("tahap", ""))):
		for s: Dictionary in BankSoal.muat()["soal"]:
			if kunci(s) != str(d.get("kunci", "")):
				continue
			if s.has("id") and TugasGuru.mati:
				break
			s.merge(rapikan(d), true)
			var dicoba: Array = d["dicoba"] if typeof(d.get("dicoba")) == TYPE_ARRAY else []
			return {"soal": s, "tahap": str(d["tahap"]), "salah": clampi(int(d.get("salah", 1)), 1, 99), "dicoba": dicoba.map(func(n: Variant) -> int: return int(n))}
	hapus()
	return {}
