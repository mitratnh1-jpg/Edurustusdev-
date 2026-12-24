class_name Pencapaian
extends RefCounted

const PENINGGALAN := [
	{"id": "keping_prasasti", "nama": "Keping Prasasti", "asal": "Prasasti Pulau Rahasia", "cerita": "Tulisan di batu membuat pesan bertahan ratusan tahun.", "warna": Color("e8b44a"), "bentuk": "keping"},
	{"id": "keping_air", "nama": "Keping Air Terjun", "asal": "Air terjun Pulau Rahasia", "cerita": "Air mengalir dari tempat tinggi dan mengikis batu sedikit demi sedikit.", "warna": Color("49b6d6"), "bentuk": "keping"},
	{"id": "keping_kristal", "nama": "Keping Kristal", "asal": "Reruntuhan Pulau Rahasia", "cerita": "Keping terakhir yang membuka pintu batu Gua Terlarang.", "warna": Color("8f7be0"), "bentuk": "keping"},
	{"id": "kalung_kerang", "nama": "Kalung Kerang Emas", "asal": "Lima kerang di pantai", "cerita": "Dirangkai dari lima kerang emas yang tersebar di pulau.", "warna": Color("f0c24b"), "bentuk": "kalung"},
	{"id": "kompas_kuno", "nama": "Kompas Kuno", "asal": "Peti di balik air terjun", "cerita": "Jarum kompas menunjuk arah utara, penolong pelaut saat bintang tertutup awan.", "warna": Color("b98232"), "bentuk": "kompas"},
	{"id": "petunjuk_pulau", "nama": "Gulungan Petunjuk", "asal": "Peti bersandi di kapal", "cerita": "Hanya bisa dibaca setelah tiga angka sandi ditemukan.", "warna": Color("ead9b0"), "bentuk": "gulungan"},
	{"id": "jantung.misi4", "nama": "Peninggalan Terakhir", "asal": "Balai kuno Jantung Bumi", "cerita": "Kristal yang menyatukan semua petunjuk perjalananmu.", "warna": Color("f08a2c"), "bentuk": "kristal"},
]
const MISI := ["candi.gerbang", "candi.selesai", "dermaga.selesai", "sungai.balap", "kapal.tiba", "pulau.selesai", "gua.misi1", "gua.misi2", "gua.misi3", "gua.misi4", "gua.misi5", "perut.misi1", "perut.misi2", "perut.misi3", "perut.misi4", "perut.misi5", "jantung.misi1", "jantung.misi2", "jantung.misi3", "jantung.misi4", "jantung.misi5"]
const TANTANGAN := [
	{"id": "kapal_navigasi", "nama": "Tentukan arah kapal (Bab 4)"},
	{"id": "kapal_layar", "nama": "Naikkan semua layar (Bab 4)"},
	{"id": "kapal_muatan", "nama": "Susun muatan kapal (Bab 4)"},
	{"id": "kapal.kemudi", "nama": "Kemudikan kapal melewati badai (Bab 4)"},
	{"id": "petunjuk_pulau", "nama": "Buka peti bersandi (Bab 4)"},
	{"id": "kalung_kerang", "nama": "Kumpulkan 5 kerang emas (Bab 5)"},
	{"id": "kompas_kuno", "nama": "Temukan peti di balik air terjun (Bab 5)"},
]
const JUMLAH_BAB := 8
const BAB_LENCANA := 4
const TEKA_TEKI := ["petunjuk_pulau", "kapal_navigasi", "jantung.misi1"]
const BATAS_CERDAS := 0.8
const SOAL_CERDAS := 10

static func punya(p: Petualangan, id: String) -> bool:
	return p.artefak.has(id) or p.xp_sumber.has(id)

static func peninggalan(p: Petualangan) -> int:
	return PENINGGALAN.reduce(func(n: int, d: Dictionary) -> int: return n + int(punya(p, d["id"])), 0)

static func misi(p: Petualangan) -> int:
	return MISI.reduce(func(n: int, id: String) -> int: return n + int(p.xp_sumber.has(id)), 0)

static func tantangan(p: Petualangan) -> int:
	return TANTANGAN.reduce(func(n: int, d: Dictionary) -> int: return n + int(punya(p, d["id"])), 0)

static func tantangan_sisa(p: Petualangan) -> Array[String]:
	var hasil: Array[String] = []
	for d: Dictionary in TANTANGAN:
		if not punya(p, d["id"]):
			hasil.append(d["nama"])
	return hasil

static func bab_selesai(p: Petualangan) -> int:
	return JUMLAH_BAB if Petualangan.BABAK.find(p.babak) >= Petualangan.BABAK.find("jantung") else maxi(int(Istilah.BAB.get(p.babak, [0])[0]), 0)

static func penguasaan(p: Petualangan) -> float:
	return float(p.tepat) / float(maxi(p.tepat + p.dibantu, 1))

static func gelar(p: Petualangan) -> Array[String]:
	var hasil: Array[String] = ["Penjelajah Tangguh"]
	if peninggalan(p) == PENINGGALAN.size():
		hasil.push_front("Pemburu Peninggalan")
	if TEKA_TEKI.all(func(id: String) -> bool: return punya(p, id)):
		hasil.push_front("Pemecah Teka-teki")
	if p.tepat + p.dibantu >= SOAL_CERDAS and penguasaan(p) >= BATAS_CERDAS:
		hasil.push_front("Penjelajah Cerdas")
	if hasil.size() == 4:
		hasil.push_front("Penjaga Rahasia Nusantara")
	return hasil

static func gelar_sisa(p: Petualangan) -> Array[String]:
	var punyaku := gelar(p)
	var hasil: Array[String] = []
	if not punyaku.has("Penjelajah Cerdas"):
		hasil.append("Penjelajah Cerdas: jawab %d soal dengan minimal %d%% langsung tepat (sekarang %d soal, %d%%)" % [SOAL_CERDAS, roundi(BATAS_CERDAS * 100.0), p.tepat + p.dibantu, roundi(penguasaan(p) * 100.0)])
	if not punyaku.has("Pemecah Teka-teki"):
		var n := 0
		for id: String in TEKA_TEKI:
			n += int(punya(p, id))
		hasil.append("Pemecah Teka-teki: arah kapal, peti bersandi, dan altar Jantung Bumi (%d dari %d)" % [n, TEKA_TEKI.size()])
	if not punyaku.has("Pemburu Peninggalan"):
		hasil.append("Pemburu Peninggalan: temukan semua benda peninggalan (%d dari %d)" % [peninggalan(p), PENINGGALAN.size()])
	if not punyaku.has("Penjaga Rahasia Nusantara"):
		hasil.append("Penjaga Rahasia Nusantara: dapatkan ketiga gelar di atas" if hasil.size() == 3 else "Penjaga Rahasia Nusantara: lengkapi semua gelar lain")
	return hasil

static func _bab_dengan(p: Petualangan, syarat: Callable) -> int:
	var n := 0
	for bab: String in JalurEkspedisi.BAB:
		for j in JalurEkspedisi.PROFIL.size():
			var r := p.hasil_bab(bab, j)
			if int(r.get("utuh", 0)) > 0 and syarat.call(r):
				n += 1
				break
	return n

static func lencana(p: Petualangan) -> Array[Dictionary]:
	var hasil: Array[Dictionary] = []
	for j in JalurEkspedisi.PROFIL.size():
		var n := p.bab_di_jalur(j)
		hasil.append({"nama": JalurEkspedisi.nama(j).replace("Jalur", "Lencana"), "punya": n == JUMLAH_BAB, "isi": "%d dari %d bab di %s" % [n, JUMLAH_BAB, JalurEkspedisi.nama(j)]})
	var mandiri := _bab_dengan(p, func(r: Dictionary) -> bool: return int(r["petunjuk"]) == 0)
	hasil.append({"nama": "Lencana Mandiri", "punya": mandiri >= BAB_LENCANA, "isi": "%d dari %d bab tanpa petunjuk" % [mandiri, BAB_LENCANA]})
	var tangguh := _bab_dengan(p, func(r: Dictionary) -> bool: return int(r["ulang"]) == 0)
	hasil.append({"nama": "Lencana Langkah Mantap", "punya": tangguh >= BAB_LENCANA, "isi": "%d dari %d bab tanpa mengulang titik" % [tangguh, BAB_LENCANA]})
	hasil.append({"nama": "Lencana Penjelajah Teliti", "punya": tantangan(p) == TANTANGAN.size(), "isi": "%d dari %d tantangan tambahan" % [tantangan(p), TANTANGAN.size()]})
	hasil.append({"nama": "Lencana Kolektor", "punya": peninggalan(p) == PENINGGALAN.size(), "isi": "%d dari %d benda peninggalan" % [peninggalan(p), PENINGGALAN.size()]})
	return hasil

static func rapor(p: Petualangan) -> Array:
	var soal := p.tepat + p.dibantu
	return [
		["Bab diselesaikan", "%d dari %d" % [bab_selesai(p), JUMLAH_BAB]],
		["Tingkat", "%d · %s" % [Petualangan.tingkat(p.xp + Petualangan.xp_web()), Petualangan.nama_tingkat(Petualangan.tingkat(p.xp + Petualangan.xp_web()))]],
		[Istilah.PENGALAMAN, str(p.xp + Petualangan.xp_web())],
		[Istilah.PENGETAHUAN, str(p.pengetahuan())],
		["Benda Peninggalan", "%d dari %d" % [peninggalan(p), PENINGGALAN.size()]],
		["Misi diselesaikan", "%d dari %d" % [misi(p), MISI.size()]],
		["Tantangan berhasil", "%d dari %d" % [tantangan(p), TANTANGAN.size()]],
		["Penguasaan materi", "%d%% (%d dari %d soal tepat tanpa petunjuk)" % [roundi(penguasaan(p) * 100.0), p.tepat, soal] if soal > 0 else "belum ada soal yang dijawab"],
	]

static func benda(st: SurfaceTool, d: Dictionary, t: Transform3D) -> void:
	var w: Color = d["warna"]
	match String(d["bentuk"]):
		"keping":
			Rakit.putar(st, t * Transform3D(Basis(Vector3.RIGHT, 1.25), Vector3(0, 0.17, 0)), [Vector2(0.0, -0.03), Vector2(0.16, -0.03), Vector2(0.17, 0.0), Vector2(0.13, 0.03), Vector2(0.12, 0.02), Vector2(0.0, 0.05)], 10, w)
		"kalung":
			for i in 9:
				var a := TAU * float(i) / 9.0
				Rakit.gumpal(st, t * Vector3(cos(a) * 0.15, 0.04, sin(a) * 0.15), Vector3(0.045, 0.035, 0.045), w, RandomNumberGenerator.new(), 4, 6)
		"kompas":
			Rakit.putar(st, t, [Vector2(0.17, 0.0), Vector2(0.18, 0.06), Vector2(0.15, 0.08)], 18, w)
			Rakit.putar(st, t * Transform3D(Basis(), Vector3(0, 0.065, 0)), [Vector2(0.15, 0.0), Vector2(0.0, 0.0)], 18, Color("f3ead2"))
			Rakit.kotak(st, t * Transform3D(Basis(Vector3.UP, 0.6), Vector3(0, 0.08, 0.05)), Vector3(0.03, 0.02, 0.1), Color("c81e1e"))
			Rakit.kotak(st, t * Transform3D(Basis(Vector3.UP, 0.6), Vector3(0, 0.08, -0.05)), Vector3(0.03, 0.02, 0.1), Color("1e293b"))
		"gulungan":
			Rakit.putar(st, t * Transform3D(Basis(Vector3.BACK, PI / 2.0), Vector3(0.17, 0.05, 0)), [Vector2(0.0, 0.0), Vector2(0.05, 0.0), Vector2(0.05, 0.34), Vector2(0.0, 0.34)], 10, w)
			Rakit.putar(st, t * Transform3D(Basis(Vector3.BACK, PI / 2.0), Vector3(0.02, 0.05, 0)), [Vector2(0.055, 0.0), Vector2(0.055, 0.05)], 10, Color("b72729"))
		"kristal":
			Rakit.putar(st, t, [Vector2(0.05, 0.0), Vector2(0.1, 0.16), Vector2(0.0, 0.34)], 6, w)
