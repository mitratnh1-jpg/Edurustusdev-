class_name RambuSirkuit
extends Node3D

const KUNING := Color("f4b81c")
const HITAM := Color("1c1917")
const TIANG := Color("6b7280")
const TIKUNGAN := [[384, 1.0], [436, 1.0], [502, -1.0], [552, -1.0], [616, 1.0], [774, 1.0], [872, 1.0], [984, -1.0], [1030, -1.0]]
const PANAH_PER_TIKUNGAN := 5
const SELA_PANAH := 7
const PAPAN := [[366, "TANJAKAN TERJAL"], [462, "TURUNAN TERJAL"]]
const SEBELUM_LOMPAT := 34

var trek: TrackBuilder
var jumlah_panah := 0
var jumlah_papan := 0

func bangun(t: TrackBuilder) -> void:
	trek = t
	name = "RambuSirkuit"
	var st := Rakit.baru()
	var cat := Rakit.baru()
	for tikung: Array in TIKUNGAN:
		for n in PANAH_PER_TIKUNGAN:
			_panah(st, int(tikung[0]) + n * SELA_PANAH, float(tikung[1]))
	for b in trek.bibir:
		_garis_bibir(cat, b)
		_papan(st, int(b["idx"]) - SEBELUM_LOMPAT, "AWAS LOMPATAN")
	_papan(st, trek.gelombang - 24, "JALAN BERGELOMBANG")
	for p: Array in PAPAN:
		_papan(st, p[0], p[1])
	MeshJauh.siapkan(Rakit.pasang(self, st, Rakit.bahan_warna(0.7))).name = "Rambu"
	var m := Rakit.pasang(self, cat, Rakit.bahan_warna(0.8))
	m.name = "GarisLompatan"
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _bingkai(i: int) -> Basis:
	var k := trek.kanan(i)
	return Basis(k, Vector3.UP, k.cross(Vector3.UP))

func _panah(st: SurfaceTool, i: int, belok: float) -> void:
	var idx := posmod(i, trek.jumlah)
	var b := _bingkai(idx)
	var p := trek.titik[idx] - b.x * belok * (TrackBuilder.LEBAR / 2.0 + 1.5)
	b = b * Basis(Vector3.UP, belok * 0.35)
	Rakit.kotak(st, Transform3D(b, p + Vector3(0, -0.7, 0)), Vector3(0.14, 5.2, 0.14), TIANG)
	var pusat := p + Vector3.UP * 2.35 + b.z * 0.12
	Rakit.kotak(st, Transform3D(b, pusat), Vector3(1.7, 1.3, 0.08), KUNING)
	var muka := pusat + b.z * 0.06
	for sisi: float in [-1.0, 1.0]:
		var a0 := Vector3(-0.42 * belok, 0.5 * sisi, 0)
		var a1 := Vector3(0.02 * belok, 0.5 * sisi, 0)
		var a2 := Vector3(0.5 * belok, 0, 0)
		var a3 := Vector3(0.06 * belok, 0, 0)
		Rakit.segi4(st, muka + b * a0, muka + b * a1, muka + b * a2, muka + b * a3, b.z, HITAM)
	jumlah_panah += 1

func _garis_bibir(st: SurfaceTool, b: Dictionary) -> void:
	var akhir: int = b["idx"]
	var petak := 12
	for baris in 2:
		var i := akhir - 2 + baris
		var j := i + 1
		for n in petak:
			var x0 := (float(n) / float(petak) - 0.5) * TrackBuilder.LEBAR
			var x1 := (float(n + 1) / float(petak) - 0.5) * TrackBuilder.LEBAR
			var naik := Vector3.UP * 0.05
			Rakit.segi4(st, trek.titik[i] + trek.kanan(i) * x0 + naik, trek.titik[i] + trek.kanan(i) * x1 + naik, trek.titik[j] + trek.kanan(j) * x1 + naik, trek.titik[j] + trek.kanan(j) * x0 + naik, Vector3.UP, KUNING if (n + baris) % 2 == 0 else HITAM)
	for tanda in 3:
		var i := akhir - 6 - tanda * 4
		for sisi: float in [-1.0, 1.0]:
			var ujung := trek.titik[i + 2] + Vector3.UP * 0.06
			var luar := trek.titik[i] + trek.kanan(i) * sisi * 3.2 + Vector3.UP * 0.06
			var tebal := trek.teruskan(i) * 1.1
			Rakit.segi4(st, luar, luar + tebal, ujung + tebal, ujung, Vector3.UP, KUNING)

func _papan(st: SurfaceTool, i: int, teks: String) -> void:
	var idx := posmod(i, trek.jumlah)
	var b := _bingkai(idx)
	var p := trek.titik[idx] - b.x * (TrackBuilder.LEBAR / 2.0 + 3.0)
	for x: float in [-1.7, 1.7]:
		Rakit.kotak(st, Transform3D(b, p + b.x * x + Vector3.DOWN * 1.6), Vector3(0.14, 9.4, 0.14), TIANG)
	var pusat := p + Vector3.UP * 3.4 + b.z * 0.12
	Rakit.kotak(st, Transform3D(b, pusat), Vector3(5.2, 1.4, 0.1), HITAM)
	Rakit.kotak(st, Transform3D(b, pusat + b.z * 0.04), Vector3(5.0, 1.2, 0.1), KUNING)
	var l := Label3D.new()
	l.text = teks
	l.font_size = 46
	l.pixel_size = 0.01
	l.modulate = HITAM
	l.outline_size = 7
	l.outline_modulate = HITAM
	l.double_sided = false
	l.visibility_range_end = 160.0
	l.transform = Transform3D(b, pusat + b.z * 0.11)
	add_child(l)
	jumlah_papan += 1
