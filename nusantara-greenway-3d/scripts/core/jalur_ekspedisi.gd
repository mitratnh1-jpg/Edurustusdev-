class_name JalurEkspedisi
extends RefCounted

const PEMANDU := 0
const PENJELAJAH := 1
const PENAKLUK := 2
const BAWAAN := PENJELAJAH
const PENANDA_SELALU := 0
const PENANDA_SESEKALI := 1
const PENANDA_DIMINTA := 2
const BAB := ["balap", "candi", "sungai", "laut", "pulau", "gua", "perut", "jantung"]
const JANJI := "Semua jalur mendapat cerita, bab, benda peninggalan, materi belajar, dan akhir ekspedisi yang sama."
const PROFIL := [
	{
		"nama": "Jalur Pemandu", "tingkat": "Mudah", "warna": Color("4ade80"), "puncak": 1,
		"moto": "Belajar, menjelajah, dan menemukan dengan bantuan.",
		"isi": "Petualangan dengan panduan lengkap. Cocok untuk penjelajah pemula.",
		"ringkas": [["Bantuan", "tinggi"], ["Tantangan", "ringan"], ["Titik ulang", "sering"]],
		"tunggu": [20.0, 35.0, 60.0], "loncat_petunjuk": true,
		"penanda": PENANDA_SELALU, "jarak": true, "suar": 0.0, "rute": 2,
		"laju_lawan": 0.92, "tenaga_lawan": 0.35,
		"laju_bahaya": 0.8, "awas": 1.3, "tahan": 1.5, "kejar": 0.78, "longgar": 1.5,
		"titik_ulang": 0, "rusak": 0.6, "perbaikan": 40.0, "lambung_ulang": 100.0, "arus": 0.7,
		"gelombang": [2, 2, 3], "gerbang_laut": 10.5, "celah_karang": 14.0, "hembus": 3.8,
		"pandangan": 0.0,
	},
	{
		"nama": "Jalur Penjelajah", "tingkat": "Menengah", "warna": Color("fbbf24"), "puncak": 2,
		"moto": "Temukan petunjuk, pecahkan tantangan, dan lanjutkan perjalanan.",
		"isi": "Temukan petunjuk dan pecahkan misteri dengan kemampuanmu.",
		"ringkas": [["Bantuan", "sedang"], ["Tantangan", "seimbang"], ["Titik ulang", "normal"]],
		"tunggu": [35.0, 55.0, 90.0], "loncat_petunjuk": false,
		"penanda": PENANDA_SESEKALI, "jarak": false, "suar": 42.0, "rute": 1,
		"laju_lawan": 1.0, "tenaga_lawan": 0.55,
		"laju_bahaya": 1.0, "awas": 1.0, "tahan": 1.0, "kejar": 1.0, "longgar": 1.0,
		"titik_ulang": 1, "rusak": 1.0, "perbaikan": 25.0, "lambung_ulang": 60.0, "arus": 1.0,
		"gelombang": [2, 3, 4], "gerbang_laut": 9.0, "celah_karang": 12.5, "hembus": 5.5,
		"pandangan": 18.0,
	},
	{
		"nama": "Jalur Penakluk", "tingkat": "Sulit", "warna": Color("fb923c"), "puncak": 3,
		"moto": "Jelajahi tanpa banyak arahan, andalkan kemampuanmu.",
		"isi": "Taklukkan ekspedisi dengan petunjuk minimal dan kemampuan sendiri.",
		"ringkas": [["Bantuan", "minimal"], ["Tantangan", "kompleks"], ["Titik ulang", "terbatas"]],
		"tunggu": [], "loncat_petunjuk": false,
		"penanda": PENANDA_DIMINTA, "jarak": false, "suar": 14.0, "rute": 0,
		"laju_lawan": 1.04, "tenaga_lawan": 0.75,
		"laju_bahaya": 1.15, "awas": 0.85, "tahan": 0.85, "kejar": 1.12, "longgar": 0.6,
		"titik_ulang": 2, "rusak": 1.3, "perbaikan": 10.0, "lambung_ulang": 60.0, "arus": 1.25,
		"gelombang": [3, 4, 5], "gerbang_laut": 8.0, "celah_karang": 12.0, "hembus": 6.3,
		"pandangan": 9.0,
	},
]

static var kini := BAWAAN

static func sah(v: Variant, bawaan := BAWAAN) -> int:
	if typeof(v) != TYPE_INT and typeof(v) != TYPE_FLOAT:
		return bawaan
	return int(v) if int(v) >= 0 and int(v) < PROFIL.size() and float(v) == floorf(float(v)) else bawaan

static func atur(j: int) -> void:
	kini = sah(j)

static func nilai(kunci: String) -> Variant:
	return PROFIL[kini][kunci]

static func angka(kunci: String) -> float:
	return float(PROFIL[kini][kunci])

static func nama(j := -1) -> String:
	return PROFIL[kini if j < 0 else j]["nama"]

static func kata(pemandu: String, penjelajah: String, penakluk: String) -> String:
	return [pemandu, penjelajah, penakluk][kini]

static func longgarkan(laju: float, faktor: float, terendah: float) -> float:
	return maxf(laju * (1.0 - (1.0 - faktor) * angka("longgar")), terendah * angka("kejar"))

static func titik_ulang(titik: Array[float], s: float, terendah: float) -> float:
	var urut := titik.filter(func(t: float) -> bool: return t < s)
	urut.sort()
	var mundur := 2 if int(PROFIL[kini]["titik_ulang"]) == 2 else 1
	return urut[urut.size() - mundur] if urut.size() >= mundur else (urut[0] if not urut.is_empty() else terendah)

static func atur_suar(akar: Node3D) -> void:
	var jauh := angka("suar")
	for g: GeometryInstance3D in akar.find_children("*", "GeometryInstance3D", true, false):
		g.visibility_range_end = jauh

static func gambar_puncak(k: CanvasItem, kotak: Rect2, j: int) -> void:
	var n: int = PROFIL[j]["puncak"]
	var warna: Color = PROFIL[j]["warna"]
	var lebar := kotak.size.x / (1.0 + 0.62 * 2.0)
	var mulai := kotak.position.x + (kotak.size.x - lebar * (1.0 + 0.62 * float(n - 1))) * 0.5
	var dasar := kotak.end.y
	for i in n:
		var tinggi := kotak.size.y * (1.0 if i == n / 2 else 0.74)
		var x := mulai + lebar * 0.62 * float(i)
		var isi := warna if i == n / 2 else warna.darkened(0.28)
		var puncak := Vector2(x + lebar * 0.5, dasar - tinggi)
		k.draw_colored_polygon(PackedVector2Array([Vector2(x, dasar), puncak, Vector2(x + lebar, dasar)]), isi)
		k.draw_colored_polygon(PackedVector2Array([puncak.lerp(Vector2(x, dasar), 0.3), puncak, puncak.lerp(Vector2(x + lebar, dasar), 0.3), puncak + Vector2(0, tinggi * 0.4)]), Color(1, 1, 1, 0.92))
