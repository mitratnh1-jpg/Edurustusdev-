class_name KartTabrakan
extends Node

const JARI := 0.92
const JARAK_POROS := 0.62
const PANTUL := 0.35
const BEDA_TINGGI_MAKS := 1.6
const AMBANG_BENTURAN := 1.2
const AMBANG_GESEK := 3.0

signal benturan_kart(a: KartController, b: KartController, kekuatan: float, titik: Vector3, normal: Vector3)
signal gesekan_kart(a: KartController, b: KartController, titik: Vector3)

var karts: Array[KartController] = []
var jeda: Dictionary = {}
var jeda_gesek: Dictionary = {}
var jumlah_kontak := 0

func _ready() -> void:
	process_physics_priority = 50

func daftarkan(k: KartController) -> void:
	if not karts.has(k):
		karts.append(k)

func kosongkan() -> void:
	karts.clear()
	jeda.clear()
	jeda_gesek.clear()

static func _maju(k: KartController) -> Vector3:
	return Vector3(-sin(k.heading), 0.0, -cos(k.heading))

static func _datar(v: Vector3) -> Vector3:
	return Vector3(v.x, 0.0, v.z)

func _lingkaran(k: KartController) -> Array[Vector3]:
	var p := _datar(k.global_position)
	var m := _maju(k) * JARAK_POROS
	return [p + m, p - m]

func _physics_process(dt: float) -> void:
	for kunci in jeda.keys():
		jeda[kunci] -= dt
		if jeda[kunci] <= 0.0:
			jeda.erase(kunci)
	for kunci in jeda_gesek.keys():
		jeda_gesek[kunci] -= dt
		if jeda_gesek[kunci] <= 0.0:
			jeda_gesek.erase(kunci)
	var aktif: Array[KartController] = []
	for k in karts:
		if is_instance_valid(k) and k.is_inside_tree():
			aktif.append(k)
	for i in aktif.size():
		for j in range(i + 1, aktif.size()):
			_selesaikan(aktif[i], aktif[j])

func _selesaikan(a: KartController, b: KartController) -> void:
	if absf(a.global_position.y - b.global_position.y) > BEDA_TINGGI_MAKS:
		return
	if _datar(a.global_position).distance_squared_to(_datar(b.global_position)) > 16.0:
		return
	var la := _lingkaran(a)
	var lb := _lingkaran(b)
	var tembus := 0.0
	var normal := Vector3.ZERO
	var titik := Vector3.ZERO
	for pa in la:
		for pb in lb:
			var d := pb - pa
			var jarak := d.length()
			var t := JARI * 2.0 - jarak
			if t > tembus:
				tembus = t
				normal = d / jarak if jarak > 0.001 else _maju(a).cross(Vector3.UP)
				titik = pa + normal * (JARI - t * 0.5)
	if tembus <= 0.0:
		return
	jumlah_kontak += 1
	var ma := a.stats.massa
	var mb := b.stats.massa
	var total := ma + mb
	var koreksi := tembus + 0.01
	a.global_position -= normal * koreksi * (mb / total)
	b.global_position += normal * koreksi * (ma / total)
	var va := _datar(a.velocity)
	var vb := _datar(b.velocity)
	var relatif := (vb - va).dot(normal)
	var kunci := "%d:%d" % [a.get_instance_id(), b.get_instance_id()]
	titik.y = (a.global_position.y + b.global_position.y) * 0.5 + 0.7
	if relatif < 0.0:
		var j := -(1.0 + PANTUL) * relatif / (1.0 / ma + 1.0 / mb)
		var impuls := normal * j
		a.terima_benturan(-impuls / ma, titik)
		b.terima_benturan(impuls / mb, titik)
		var kekuatan := -relatif
		if kekuatan > AMBANG_BENTURAN and not jeda.has(kunci):
			jeda[kunci] = 0.3
			a.saat_benturan(kekuatan, titik, -normal, b)
			b.saat_benturan(kekuatan, titik, normal, a)
			benturan_kart.emit(a, b, kekuatan, titik, normal)
			return
	var geser := (vb - va) - normal * (vb - va).dot(normal)
	if geser.length() > AMBANG_GESEK and not jeda_gesek.has(kunci):
		jeda_gesek[kunci] = 0.18
		gesekan_kart.emit(a, b, titik)
