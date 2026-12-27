class_name Irama
extends RefCounted

const NAMA := "IramaLayar"

static var _alat: Object
static var _dicari := false

static func alat() -> Object:
	if not _dicari:
		_dicari = true
		if Engine.has_singleton(NAMA):
			_alat = Engine.get_singleton(NAMA)
	return _alat

static func aktif() -> bool:
	return alat() != null and bool(_alat.aktif())

static func segar() -> float:
	var hz := float(_alat.segar()) if aktif() else DisplayServer.screen_get_refresh_rate()
	return hz if hz > 0.0 and hz < 1000.0 else -1.0

static func kanvas() -> float:
	return clampf(float(_alat.kanvas()), 0.1, 1.0) if alat() != null else 1.0

static func atur(laju: int) -> void:
	if alat() != null:
		_alat.atur(laju)

static func ukur(ya: bool) -> void:
	if alat() != null:
		_alat.ukur(ya)

static func catatan() -> PackedFloat32Array:
	return _alat.catatan() if alat() != null else PackedFloat32Array()

static func jumlah_telat() -> Vector2:
	var c := catatan()
	return Vector2(c[5], c[6]) if c.size() >= 7 else Vector2.ZERO

static func suhu() -> int:
	return int(_alat.suhu()) if alat() != null else -1

static func bagikan(letak: String, judul: String, isi: String) -> bool:
	if alat() == null:
		return false
	_alat.bagikan(letak, judul, isi)
	return true
