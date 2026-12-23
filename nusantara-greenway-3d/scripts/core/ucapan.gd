class_name Ucapan
extends RefCounted

const PEMANDU := "Pemandu Peta"
const HURUF_PER_DETIK := 13.0
const TOKOH := {
	"Kepala Kampung": ["l", 0.7, 0.92],
	"Kapten Daeng": ["l", 0.82, 1.0],
	"Bu Ratna": ["p", 1.0, 0.98],
	"Pak Made": ["l", 0.92, 0.96],
	"Bu Sinta": ["p", 1.1, 1.02],
	"Pak Tulus": ["l", 0.88, 0.94],
	"Budi": ["l", 1.4, 1.06],
	"Wulan": ["p", 1.5, 1.06],
	"Yosef": ["l", 1.3, 1.04],
	"Awak Sari": ["p", 1.22, 1.06],
	"Awak Bima": ["l", 1.12, 1.04],
	PEMANDU: ["p", 1.0, 1.05],
}

static var nyala := true
static var terakhir := {}

static func suara_untuk(nama: String) -> Array:
	if TOKOH.has(nama):
		return TOKOH[nama]
	for id: String in DaftarKarakter.DATA:
		var d: Dictionary = DaftarKarakter.DATA[id]
		if String(d["nama"]).to_lower() == nama.to_lower():
			return ["p" if d["jenis"] == "Perempuan" else "l", clampf(float(d["nada"]) * 1.25, 0.9, 1.6), 1.02]
	return []

static func boleh() -> bool:
	return nyala and not AudioServer.is_bus_mute(0)

static func rapikan(teks: String) -> String:
	return teks.replace("\"", "").replace("·", ",").replace("\n", " ").strip_edges()

static func ucapkan(nama: String, teks: String) -> bool:
	var s := suara_untuk(nama)
	if s.is_empty() or not boleh():
		return false
	terakhir = {"nama": nama, "teks": rapikan(teks), "suara": s}
	return JedaWeb.ucap(terakhir["teks"], s[1], s[2], s[0])

static func hentikan() -> void:
	JedaWeb.ucap("", 1.0, 1.0, "")

static func lama(teks: String) -> float:
	return float(teks.length()) / HURUF_PER_DETIK + 0.8
