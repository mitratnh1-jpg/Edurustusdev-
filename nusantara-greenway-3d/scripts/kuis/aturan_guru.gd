class_name AturanGuru
extends RefCounted

const PILIHAN := {
	"pembahasan": ["benar", "remedial", "misi"],
	"petunjuk": ["standar", "mati", "intensif"],
	"remedial": ["wajib", "singkat"],
}
const SAKLAR := {"acakUlang": true, "teksBesar": false, "bacakan": false, "waktuTambahan": false, "kurangiGerak": false}
const TAMBAHAN := 1.5
const PERBESAR := 1.25

static var ada := false
static var isi: Dictionary = {}
static var ditunda: Dictionary = {}
static var bank := ""

static func pasang(data: Dictionary) -> void:
	var tanda := str(data.get("judul", "")) + str((data.get("soal", []) as Array).size())
	if tanda != bank:
		bank = tanda
		ditunda.clear()
	ada = typeof(data.get("aturan")) == TYPE_DICTIONARY
	var d: Dictionary = data["aturan"] if ada else {}
	isi = {}
	for k: String in PILIHAN:
		var v := str(d.get(k, ""))
		isi[k] = v if (PILIHAN[k] as Array).has(v) else PILIHAN[k][0]
	for k: String in SAKLAR:
		isi[k] = d[k] if typeof(d.get(k)) == TYPE_BOOL else SAKLAR[k]
	var detik: Variant = d.get("waktuSoal", 0)
	isi["waktuSoal"] = clampf(float(detik), 15.0, 300.0) if (typeof(detik) == TYPE_FLOAT or typeof(detik) == TYPE_INT) and float(detik) > 0.0 else 0.0

static func pilih(kunci: String) -> String:
	return str(isi.get(kunci, PILIHAN[kunci][0]))

static func ya(kunci: String) -> bool:
	return bool(isi.get(kunci, SAKLAR[kunci]))

static func tanpa_batas(soal: Dictionary) -> bool:
	return ada and float(isi["waktuSoal"]) <= 0.0 and not soal.has("waktu")

static func waktu(soal: Dictionary, bawaan: float) -> float:
	var n := bawaan
	if ada and float(isi["waktuSoal"]) > 0.0 and not soal.has("waktu"):
		n = float(isi["waktuSoal"])
	return n * TAMBAHAN if ya("waktuTambahan") else n

static func huruf(n: int) -> int:
	return roundi(float(n) * PERBESAR) if ya("teksBesar") else n

static func pembahasan(soal: Dictionary, salah: int, jumlah_soal: int) -> String:
	var teks := str(soal.get("penjelasan", "")).strip_edges()
	match pilih("pembahasan"):
		"remedial":
			return teks if salah > 0 else ""
		"misi":
			ditunda[str(soal.get("tanya", ""))] = teks
			return rekap() if jumlah_soal > 0 and ditunda.size() >= jumlah_soal else ""
	return teks

static func rekap() -> String:
	var baris: Array[String] = []
	for tanya: String in ditunda:
		if ditunda[tanya] != "":
			baris.append("%s\n%s" % [tanya, ditunda[tanya]])
	return "" if baris.is_empty() else "\n\nPembahasan semua soal:\n\n" + "\n\n".join(baris)
