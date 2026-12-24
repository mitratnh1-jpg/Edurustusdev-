class_name Huruf
extends RefCounted

const CADANGAN := [
	"res://assets/huruf/NotoSansMath-Regular.ttf",
	"res://assets/huruf/NotoNaskhArabic.ttf",
	"res://assets/huruf/NotoSansJavanese.ttf",
]

static var _dasar: Font
static var _tebal: FontVariation
static var _tebal_lengkap: FontVariation
static var _kuno: Font

static func biasa() -> Font:
	if _dasar == null:
		_dasar = ThemeDB.fallback_font.duplicate()
		var kosong: Array[Font] = []
		_dasar.fallbacks = kosong
	return _dasar

static func tebal() -> Font:
	if _tebal == null:
		_tebal = _varian(biasa())
	return _tebal

static func tebal_lengkap() -> Font:
	if _tebal_lengkap == null:
		_tebal_lengkap = _varian(ThemeDB.fallback_font)
	return _tebal_lengkap

static func kuno() -> Font:
	if _kuno == null:
		_kuno = load("res://assets/huruf/Almendra-Bold.woff")
		var cadangan: Array[Font] = [tebal()]
		_kuno.fallbacks = cadangan
	return _kuno

static func _varian(dasar: Font) -> FontVariation:
	var f := FontVariation.new()
	f.base_font = dasar
	f.variation_embolden = 0.55
	return f

static func pasang() -> void:
	var utama := ThemeDB.fallback_font
	if utama == null:
		return
	var daftar: Array[Font] = []
	for jalur in CADANGAN:
		if ResourceLoader.exists(jalur):
			var f: Font = load(jalur)
			if f != null:
				daftar.append(f)
	if utama.fallbacks.size() >= daftar.size():
		return
	utama.fallbacks = daftar
