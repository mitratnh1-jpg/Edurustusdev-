class_name HasilBab
extends RefCounted

static func waktu(detik: int) -> String:
	return "%d:%02d" % [detik / 60, detik % 60]

static func singkat(r: Dictionary) -> String:
	if int(r.get("kali", 0)) == 0:
		return "Belum pernah dimainkan"
	if int(r.get("utuh", 0)) == 0:
		return "Sudah selesai, waktu belum tercatat"
	return "Terbaik: %s  ·  ulang %d  ·  petunjuk %d" % [waktu(int(r["waktu"])), int(r["ulang"]), int(r["petunjuk"])]

static func teks(h: Dictionary) -> String:
	if h.is_empty():
		return ""
	var r: Dictionary = h["kini"]
	var lama: Dictionary = h["lama"]
	var baris := "%s: waktu %s  ·  mengulang %d kali  ·  petunjuk %d kali" % [JalurEkspedisi.nama(int(r["jalur"])), waktu(int(r["waktu"])), int(r["ulang"]), int(r["petunjuk"])]
	if int(r["utuh"]) == 0:
		return baris
	if int(lama.get("utuh", 0)) == 0:
		return baris
	var beda := int(r["waktu"]) - int(lama["waktu"])
	if beda < 0:
		return baris + "\nLebih cepat %s dari hasil terbaikmu di jalur ini." % waktu(-beda)
	return baris + "\nHasil terbaikmu di jalur ini: %s." % waktu(int(lama["waktu"]))
