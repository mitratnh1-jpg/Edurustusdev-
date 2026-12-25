extends SceneTree

var n := 0
var gagal := 0
var main: Node3D

func cek(ok: bool, teks: String) -> void:
	print(("OK " if ok else "GAGAL ") + teks)
	gagal += int(not ok)

func _initialize() -> void:
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func _segitiga(mesh: Mesh) -> int:
	var jumlah := 0
	for i in mesh.get_surface_count():
		jumlah += (mesh as ArrayMesh).surface_get_array_index_len(i) / 3
	return jumlah

func _jarak_balap() -> Dictionary:
	var hasil := {}
	for g: GeometryInstance3D in get_nodes_in_group(Vegetasi.GRUP_BALAP):
		hasil[g] = Vector2(g.visibility_range_begin, g.visibility_range_end)
	return hasil

func _uji_balap() -> void:
	var balap := _jarak_balap()
	cek(balap.size() > 100, "benda di luar lintasan ditandai untuk balapan (%d)" % balap.size())
	main._atur_tampak("candi")
	var jalan := _jarak_balap()
	var lebih_dekat := 0
	var salah := 0
	for g in balap:
		var batas: float = jalan[g].y if jalan[g].y > 0.0 else INF
		if balap[g].y < batas:
			lebih_dekat += 1
		if balap[g].y > batas or balap[g].y <= 0.0 or jalan[g] != g.get_meta("jarak_asli"):
			salah += 1
	cek(lebih_dekat > 100 and salah == 0, "saat balapan jaraknya lebih pendek, saat berjalan kaki kembali seperti semula (%d lebih pendek, %d salah)" % [lebih_dekat, salah])
	Vegetasi.terapkan_hemat(self, 3)
	main._atur_tampak("balap")
	Vegetasi.terapkan_hemat(self, 0)
	cek(_jarak_balap() == balap, "mutu turun lalu naik lagi tidak mengubah jarak balapan")
	for n: String in ["Dek", "JembatanKabel"]:
		var m := main.find_child(n, true, false) as MeshInstance3D
		cek(m != null and not (m.material_override as ShaderMaterial).shader.code.contains("cull_disabled"), "lantai %s tidak digambar dua sisi di balik aspal" % n)

func _process(_dt: float) -> bool:
	n += 1
	if n == 5:
		main.menu.kuis_aktif = false
		main.intro_aktif = false
		main.mulai_balapan("arka")
	var veg := root.find_children("*", "", true, false).filter(func(x: Node) -> bool: return x is Vegetasi)
	if veg.is_empty() or n < 200 or MeshJauh.antre > 0:
		if n > 6000:
			cek(false, "dunia selesai dibangun dan versi jauh selesai dihitung")
			quit(1)
			return true
		return false
	cek(MeshJauh.antre == 0, "versi jauh benda besar selesai dihitung di latar")
	var v: Vegetasi = veg[0]
	var tampak := {}
	for m in v.get_children():
		var g := m as MultiMeshInstance3D
		if g != null:
			var k := [g.visibility_range_begin, g.visibility_range_end]
			tampak[k] = int(tampak.get(k, 0)) + 1
	cek(tampak.has([0.0, Vegetasi.JARAK_RINCI]) and tampak.has([Vegetasi.JARAK_RINCI, Vegetasi.JARAK_SILUET]) and tampak.has([Vegetasi.JARAK_SILUET, Vegetasi.JARAK_TAMPAK]) and tampak.size() == 3, "tanaman punya tiga tingkat jarak yang bersambung %s" % [tampak])
	cek(tampak[[Vegetasi.JARAK_SILUET, Vegetasi.JARAK_TAMPAK]] < tampak[[Vegetasi.JARAK_RINCI, Vegetasi.JARAK_SILUET]], "tanaman jauh digabung supaya panggilan gambar lebih sedikit")
	for nama: String in v.siluet:
		cek(_segitiga(v.siluet[nama]) > 0, "siluet %s ada (%d segitiga)" % [nama, _segitiga(v.siluet[nama])])
	var dekat := 0
	var jauh := 0
	for h in root.find_children("*", "", true, false).filter(func(x: Node) -> bool: return x is HiasanCandi):
		for g in h.get_children():
			if not g is GeometryInstance3D:
				continue
			var mesh: Mesh = g.multimesh.mesh if g is MultiMeshInstance3D else g.mesh
			if g.visibility_range_begin == HiasanCandi.JARAK_STUPA:
				jauh += _segitiga(mesh)
			elif g.visibility_range_end == HiasanCandi.JARAK_STUPA:
				dekat += _segitiga(mesh)
	cek(jauh > 0 and jauh * 3 < dekat, "stupa jauh jauh lebih ringan daripada stupa dekat (%d dan %d segitiga)" % [jauh, dekat])
	_uji_balap()
	Vegetasi.terapkan_hemat(self, 4)
	var putus := 0
	for m in v.get_children():
		var g := m as MultiMeshInstance3D
		if g != null and g.visibility_range_end > Vegetasi.JARAK_TAMPAK * 0.4 + 0.1:
			putus += 1
	cek(putus == 0, "mode Rendah memendekkan ketiga tingkat jarak bersama-sama")
	cek(KualitasAdaptif.batas_laju(0.0195, 72) < 0.0157 and is_equal_approx(KualitasAdaptif.batas_laju(0.0195, 60), 0.0195) and KualitasAdaptif.batas_laju(0.0195, 48) > 0.0208, "batas lambat mengikuti laju layar")
	var q := KualitasAdaptif.new()
	root.add_child(q)
	KualitasAdaptif.tingkat = 0
	Perangkat.irama = 0
	for i in 2:
		q._putuskan(0.0165, 72)
	cek(KualitasAdaptif.tingkat == 1 and Perangkat.irama == 0, "gerak tidak rata di layar 144 Hz mula-mula menurunkan mutu satu tingkat")
	for i in 2:
		q._putuskan(0.0165, 72)
	cek(KualitasAdaptif.tingkat == 1 and Perangkat.irama == 1, "kalau tetap tidak rata, laju turun ke irama yang rata")
	for i in 6:
		q._putuskan(0.0208, 48)
	cek(KualitasAdaptif.tingkat == 1, "irama 48 yang rata tidak dianggap lambat")
	Perangkat.irama = 0
	KualitasAdaptif.tingkat = 0
	for i in 6:
		q._putuskan(0.0167, 60)
	cek(KualitasAdaptif.tingkat == 0, "layar 60 Hz tidak berubah")
	print("SELESAI gagal=%d" % gagal)
	quit(int(gagal > 0))
	return true
