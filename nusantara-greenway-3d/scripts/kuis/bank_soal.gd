class_name BankSoal
extends RefCounted

const KUNCI_WEB := "edu.greenway.kuis"
const BERKAS_UJI := "user://kuis.json"
const MAKS_SOAL := 40

const CONTOH := [
	{"tanya": "Sawah terasering di lereng bukit berguna untuk...", "pilihan": ["Menahan air dan mencegah longsor", "Mempercepat aliran air ke sungai", "Menghias pemandangan saja", "Mengeringkan tanah"], "benar": 0, "penjelasan": "Teras menahan air sehingga tanah tidak mudah terkikis."},
	{"tanya": "Sistem irigasi tradisional Bali yang diakui UNESCO bernama...", "pilihan": ["Subak", "Sasi", "Awig-awig", "Lubuk larangan"], "benar": 0, "penjelasan": "Subak mengatur pembagian air sawah secara adil."},
	{"tanya": "Gas yang diserap tumbuhan saat fotosintesis adalah...", "pilihan": ["Oksigen", "Karbon dioksida", "Nitrogen", "Hidrogen"], "benar": 1, "penjelasan": "Tumbuhan menyerap CO2 dan melepaskan oksigen."},
	{"tanya": "Sampah organik paling baik diolah menjadi...", "pilihan": ["Kompos", "Plastik daur ulang", "Abu bakaran", "Timbunan di sungai"], "benar": 0, "penjelasan": "Sampah organik terurai menjadi pupuk kompos."},
	{"tanya": "Energi berikut yang terbarukan adalah...", "pilihan": ["Batu bara", "Minyak bumi", "Tenaga surya", "Gas alam"], "benar": 2, "penjelasan": "Sinar matahari tidak habis dipakai."},
	{"tanya": "Hutan bakau (mangrove) melindungi pantai dari...", "pilihan": ["Abrasi", "Kekeringan", "Gempa bumi", "Kabut asap"], "benar": 0, "penjelasan": "Akar bakau meredam ombak sehingga pantai tidak terkikis."},
	{"tanya": "Benar atau salah: membuang sampah ke sungai bisa menyebabkan banjir.", "pilihan": ["Benar", "Salah"], "benar": 0, "penjelasan": "Sampah menyumbat aliran sungai dan saluran air."},
	{"tanya": "Hewan yang membantu penyerbukan bunga padi dan buah adalah...", "pilihan": ["Lebah", "Tikus", "Ulat", "Wereng"], "benar": 0, "penjelasan": "Lebah memindahkan serbuk sari antarbunga."},
]

static func muat() -> Dictionary:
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
		return {"judul": "Kuis contoh: Alam Nusantara", "soal": CONTOH.duplicate(true), "dari_guru": false}
	data["dari_guru"] = true
	return data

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
