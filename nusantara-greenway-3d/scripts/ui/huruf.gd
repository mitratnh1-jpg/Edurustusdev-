class_name Huruf
extends RefCounted

const CADANGAN := [
	"res://assets/huruf/NotoSansMath-Regular.ttf",
	"res://assets/huruf/NotoNaskhArabic.ttf",
	"res://assets/huruf/NotoSansJavanese.ttf",
]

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
