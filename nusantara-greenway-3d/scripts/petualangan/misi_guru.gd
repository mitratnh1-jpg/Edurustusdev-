class_name MisiGuru
extends RefCounted

const NAMA := {"balap": "Balap Kart", "candi": "Jelajah Candi", "sungai": "Lomba Perahu", "laut": "Petualangan Kapal", "pulau": "Pulau Rahasia", "gua": "Gua Terlarang", "perut": "Perut Bumi", "jantung": "Jantung Bumi"}
const PINTU := {"candi": "candi", "sungai": "dermaga", "laut": "sungai", "pulau": "laut", "gua": "ulang_gua", "perut": "gua", "jantung": "perut"}

static var daftar: Array[String] = []
static var kunci := ""
static var ruang := false
static var termuat := false

static func siapkan(mentah: String) -> void:
	termuat = true
	daftar = []
	kunci = ""
	ruang = false
	if mentah.strip_edges() == "":
		return
	var d: Variant = JSON.parse_string(mentah)
	if typeof(d) != TYPE_DICTIONARY or typeof(d.get("m")) != TYPE_ARRAY:
		return
	for id: String in JalurEkspedisi.BAB:
		if (d["m"] as Array).has(id):
			daftar.append(id)
	kunci = str(d.get("k", "")).left(40)
	ruang = bool(d.get("ruang", false))

static func aktif() -> bool:
	if not termuat:
		var h := JedaWeb.halaman()
		siapkan(str(h.misi()) if h != null and h.misi != null else "")
	return not daftar.is_empty()

static func berikut(tamat: Array[String]) -> String:
	for id in daftar:
		if not tamat.has(id):
			return id
	return ""

static func judul() -> String:
	return "Misi dari guru: %s" % ", ".join(daftar.map(func(id: String) -> String: return NAMA[id]))

static func kabari(bab: String) -> void:
	var h := JedaWeb.halaman()
	if h != null and h.misiTamat != null:
		h.misiTamat(bab)

static func tuntas() -> void:
	var h := JedaWeb.halaman()
	if h != null and h.misiTuntas != null:
		h.misiTuntas()
