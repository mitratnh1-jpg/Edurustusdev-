class_name JembatanGoyang
extends Node3D

const SELA := 0.34
const LEBAR := 2.3
const TINGGI_TALI := 0.95
const AYUN_MAKS := 0.13
const REDAM := 1.1
const LAJU_AYUN := 3.4
const JARAK_HIDUP := 45.0

var jalur: JalurCandi
var garis := PackedVector3Array()
var panjang := PackedFloat32Array()
var total := 0.0
var papan: MultiMesh
var tali: MultiMesh
var dasar: Array[Transform3D] = []
var energi := 0.0
var waktu := 0.0
var diam := false

func bangun(j: JalurCandi, titik: PackedVector3Array) -> void:
	jalur = j
	garis = titik
	panjang = JalurCandi.panjang_garis(garis)
	total = panjang[panjang.size() - 1]
	var n := int(total / SELA)
	for k in n + 1:
		var s := total * float(k) / float(n)
		var maju := JalurCandi.titik_garis(garis, panjang, s + 0.3) - JalurCandi.titik_garis(garis, panjang, s - 0.3)
		maju = maju.normalized()
		var sm := maju.cross(Vector3.UP).normalized()
		dasar.append(Transform3D(Basis(sm, sm.cross(maju), -maju), JalurCandi.titik_garis(garis, panjang, s)))
	var st := Rakit.baru()
	Rakit.kotak_halus(st, Transform3D.IDENTITY, Vector3(LEBAR, 0.07, SELA * 0.84), Color("8a6238"), 0.02, 1)
	for sisi: float in [-1.0, 1.0]:
		Rakit.kotak(st, Transform3D(Basis(), Vector3(sisi * LEBAR * 0.42, 0.045, 0)), Vector3(0.07, 0.03, SELA * 0.95), Color("c2a66b"))
	papan = _kelompok(st, dasar.size(), BahanAlam.kayu(0.9))
	var su := Rakit.baru()
	Rakit.tabung(su, [Vector3(0, 0, -0.5), Vector3(0, 0, 0.5)], [0.032, 0.032], 6, Color("b99a5c"))
	tali = _kelompok(su, (dasar.size() - 1) * 4 + dasar.size() * 2, BahanAlam.kayu(0.95))
	var tiang := Rakit.baru()
	for ujung: Transform3D in [dasar[0], dasar[dasar.size() - 1]]:
		for sisi: float in [-1.0, 1.0]:
			var p := ujung.origin + ujung.basis.x * sisi * (LEBAR / 2.0 + 0.08)
			Rakit.tabung(tiang, [p + Vector3.DOWN * 1.3, p + Vector3.UP * 1.25], [0.14, 0.11], 9, Color("6b4a2c"), Color("7d5a38"))
			Rakit.tabung(tiang, [p + Vector3.UP * 0.86, p + Vector3.UP * 1.04], [0.145, 0.145], 9, Color("c2a66b"))
			Rakit.gumpal(tiang, p + Vector3.UP * 1.27, Vector3(0.15, 0.09, 0.15), Color("5b3a1f"), RandomNumberGenerator.new(), 3, 8)
	Rakit.pasang(self, tiang, BahanAlam.kayu(0.9))
	_susun(0.0, Vector3.INF)

func _kelompok(st: SurfaceTool, n: int, bahan: Material) -> MultiMesh:
	var mesh := ArrayMesh.new()
	Rakit.selesai(st, mesh)
	mesh.surface_set_material(0, bahan)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = mesh
	mm.instance_count = n
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.visibility_range_end = 150.0
	Vegetasi.tandai_balap(mmi, 0.0, Vegetasi.JARAK_HIASAN_BALAP)
	add_child(mmi)
	var kotak := AABB(garis[0], Vector3.ZERO)
	for q in garis:
		kotak = kotak.expand(q)
	mmi.custom_aabb = kotak.grow(2.0)
	return mm

func tiang() -> PackedVector3Array:
	var hasil := PackedVector3Array()
	for ujung: Transform3D in [dasar[0], dasar[dasar.size() - 1]]:
		for sisi: float in [-1.0, 1.0]:
			hasil.append(ujung.origin + ujung.basis.x * sisi * (LEBAR / 2.0 + 0.08))
	return hasil

func muka() -> PackedVector3Array:
	var hasil := PackedVector3Array()
	var w := LEBAR / 2.0 + 0.2
	for k in dasar.size() - 1:
		var a := dasar[k]
		var b := dasar[k + 1]
		var naik := Vector3.UP * 0.035
		var a0 := a.origin - a.basis.x * w + naik
		var a1 := a.origin + a.basis.x * w + naik
		var b0 := b.origin - b.basis.x * w + naik
		var b1 := b.origin + b.basis.x * w + naik
		hasil.append_array([a0, a1, b1, a0, b1, b0])
	return hasil

func _process(dt: float) -> void:
	var p := jalur.pemain
	if p == null or not is_visible_in_tree() or not is_instance_valid(p):
		return
	var pos := p.global_position
	if pos.distance_to(dasar[dasar.size() / 2].origin) > JARAK_HIDUP:
		return
	waktu += dt
	var letak := JalurCandi.proyeksi(garis, panjang, pos.x, pos.z)
	var di_atas := letak.y < LEBAR / 2.0 + 0.2 and letak.x > 0.05 and letak.x < total - 0.05 and pos.y > garis[0].y - 0.4
	var laju := 0.0
	if di_atas and p is KarakterJalan:
		laju = clampf((p as KarakterJalan).kecepatan_datar() / KarakterJalan.LARI, 0.0, 1.0)
	energi = move_toward(energi, 0.12 + 0.88 * laju if di_atas else 0.12, dt * (1.6 if di_atas else 0.45))
	_susun(letak.x if di_atas else -10.0, pos if di_atas else Vector3.INF)

func ayun(s: float) -> float:
	return sin(PI * clampf(s / total, 0.0, 1.0))

func _susun(s_pemain: float, _pos: Vector3) -> void:
	var n := dasar.size()
	var kini: Array[Transform3D] = []
	for k in n:
		var s := total * float(k) / float(n - 1)
		var lentur := ayun(s)
		var fase := waktu * LAJU_AYUN
		var dekat := exp(-pow((s - s_pemain) / 1.1, 2.0))
		var geser := sin(fase + s * 0.35) * AYUN_MAKS * lentur * energi * (1.0 - 0.75 * dekat)
		var naik := sin(fase * 1.7 - s * 1.5) * 0.06 * lentur * energi * (1.0 - dekat)
		var miring := cos(fase + s * 0.35) * 0.07 * lentur * energi * (1.0 - 0.8 * dekat)
		var d := dasar[k]
		var t := Transform3D(d.basis * Basis(Vector3.BACK, miring), d.origin + d.basis.x * geser + Vector3.UP * naik)
		kini.append(t)
		papan.set_instance_transform(k, t)
	var i := 0
	for k in n:
		var s := total * float(k) / float(n - 1)
		var turun := 0.22 * ayun(s)
		for sisi: float in [-1.0, 1.0]:
			var bawah := kini[k] * Vector3(sisi * (LEBAR / 2.0 - 0.02), 0.0, 0)
			var atas := kini[k] * Vector3(sisi * (LEBAR / 2.0 + 0.06), TINGGI_TALI - turun, 0)
			tali.set_instance_transform(i, _ruas(bawah, atas, 0.7))
			i += 1
			if k < n - 1:
				var turun2 := 0.22 * ayun(total * float(k + 1) / float(n - 1))
				var atas2 := kini[k + 1] * Vector3(sisi * (LEBAR / 2.0 + 0.06), TINGGI_TALI - turun2, 0)
				var bawah2 := kini[k + 1] * Vector3(sisi * (LEBAR / 2.0 - 0.02), 0.0, 0)
				tali.set_instance_transform(i, _ruas(atas, atas2, 1.25))
				tali.set_instance_transform(i + 1, _ruas(bawah, bawah2, 1.1))
				i += 2

func _ruas(a: Vector3, b: Vector3, tebal: float) -> Transform3D:
	var z := b - a
	var p := maxf(z.length(), 0.001)
	z /= p
	var x := (Vector3.UP if absf(z.y) < 0.9 else Vector3.RIGHT).cross(z).normalized()
	return Transform3D(Basis(x * tebal, z.cross(x) * tebal, z * (p + 0.02)), (a + b) / 2.0)
