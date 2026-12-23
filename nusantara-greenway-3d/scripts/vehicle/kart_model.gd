class_name KartModel
extends Node3D

const FOLDER := "res://assets/models/rapat/"
const JARI_BELAKANG := 0.3
const JARI_DEPAN := 0.28
const SUMBU_SETIR := Vector3(0.0, 0.669, -0.743)
const PEGAS_MAKS := 0.11
const KURSI := Vector3(0.0, 0.47, -0.3)
const SKALA_DUDUK := {"sd": 1.0, "smp": 0.95, "sma": 0.92}
const TEKUK_LUTUT := {"sd": 1.0, "smp": 0.58, "sma": 0.24}
const JARI_SETIR := 0.2
const PUTAR_SETIR := 1.3
const PUTAR_TANGAN := 0.42
const CONDONG := 0.16

var sheet := "rutu"
var akar: Node3D
var roda: Array[Node3D] = []
var roda_depan: Array[Node3D] = []
var jari_roda: Array[float] = []
var dasar_roda: Array[Basis] = []
var putar_roda: Array[float] = []
var belok_roda := 0.0
var total_putar := 0.0
var setir: Node3D
var setir_dasar := Basis.IDENTITY
var pengemudi: Node3D
var bahan_rem: StandardMaterial3D
var siap := false
var sasis: Node3D
var bayang: MeshInstance3D
var dasar_posisi: Array[Vector3] = []
var pegas_roda: Array[float] = []
var target_pegas: Array[float] = []
var tubuh: TubuhMurid
var kemudi_tangan := INF
var sudut_paha: Array[float] = [-1.42, -1.42]
var sudut_betis: Array[float] = [1.0, 1.0]
var wajah := WajahMurid.new()
var rayakan := 0
var kadar_rayakan: Array[float] = [0.0, 0.0]
var fase_rayakan := 0.0

static func tersedia(id: String) -> bool:
	return DaftarKarakter.ada(id) and ResourceLoader.exists(_jalur(id)) and ResourceLoader.exists(TubuhMurid.jalur(id))

static func _jalur(id: String) -> String:
	return FOLDER + str(DaftarKarakter.ambil(id, "kart")) + ".scn"

func _dudukkan() -> void:
	tubuh = TubuhMurid.buat(sheet)
	tubuh.rangka.get_node("Bayang").free()
	pengemudi = Node3D.new()
	pengemudi.name = "Pengemudi"
	pengemudi.position = KURSI
	sasis.add_child(pengemudi)
	var jenjang: String = DaftarKarakter.ambil(sheet, "jenjang")
	var skala: float = SKALA_DUDUK[jenjang]
	sudut_betis = [TEKUK_LUTUT[jenjang], TEKUK_LUTUT[jenjang]]
	tubuh.scale = Vector3.ONE * skala
	tubuh.position.y = -tubuh.pinggul * skala
	pengemudi.add_child(tubuh)
	tubuh.atur_batang(CONDONG, 0.0, 0.0, 0.0)
	for i in 2:
		tubuh.atur_kaki(i, sudut_paha[i], sudut_betis[i], 0.15)
	tubuh.atur_rok(sudut_paha, sudut_betis)
	if jenjang == "sma":
		tubuh.ringkas_rok(0.3)
	tubuh.genggam(0.9)
	tubuh.simpan_tas()
	wajah.siapkan(tubuh)

func _pegang_setir() -> void:
	var ke := tubuh.transform.affine_inverse() * pengemudi.transform.affine_inverse()
	var genggaman := Basis(SUMBU_SETIR, kemudi_tangan * PUTAR_TANGAN)
	for i in 2:
		var tanda := -1.0 if i == 0 else 1.0
		var titik := setir.position + genggaman * Vector3(tanda * JARI_SETIR, 0.0, 0.0)
		tubuh.raih(i, ke * (titik + SUMBU_SETIR * 0.03), Vector3(tanda * 0.6, -1.0, -0.2))

func _init(id := "rutu") -> void:
	sheet = id

func _ready() -> void:
	var paket: PackedScene = load(_jalur(sheet))
	if paket == null:
		return
	akar = paket.instantiate()
	add_child(akar)
	for n in ["SM_Wheel_FL", "SM_Wheel_FR", "SM_Wheel_RL", "SM_Wheel_RR"]:
		var r := akar.find_child(n, true, false) as Node3D
		if r == null:
			continue
		roda.append(r)
		dasar_roda.append(r.basis)
		dasar_posisi.append(r.position)
		pegas_roda.append(0.0)
		target_pegas.append(0.0)
		putar_roda.append(0.0)
		jari_roda.append(JARI_DEPAN if n.contains("_F") else JARI_BELAKANG)
		if n.contains("_F"):
			roda_depan.append(r)
	setir = akar.find_child("SM_Steering", true, false) as Node3D
	if setir != null:
		setir_dasar = setir.basis
	sasis = Node3D.new()
	sasis.name = "Sasis"
	akar.add_child(sasis)
	for n in ["SM_Kart_Body", "SM_Steering", "Bayang"]:
		var bagian := akar.find_child(n, true, false) as Node3D
		if bagian != null and bagian.get_parent() == akar:
			akar.remove_child(bagian)
			bagian.owner = null
			sasis.add_child(bagian)
	_dudukkan()
	bayang = sasis.get_node_or_null("Bayang") as MeshInstance3D
	_bayangan_ringan(bayang != null)
	_siapkan_bahan()
	siap = true

func _bayangan_ringan(ya: bool) -> void:
	if bayang != null:
		bayang.visible = ya
	for mi: MeshInstance3D in akar.find_children("*", "MeshInstance3D", true, false):
		if mi != bayang:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if ya else GeometryInstance3D.SHADOW_CASTING_SETTING_ON

func tampilkan_pengemudi(ya: bool) -> void:
	if pengemudi != null:
		pengemudi.visible = ya
	_bayangan_ringan(ya and bayang != null)

func tanpa_bayangan() -> void:
	if bayang != null:
		bayang.queue_free()
		bayang = null

func _siapkan_bahan() -> void:
	for mi: MeshInstance3D in akar.find_children("*", "MeshInstance3D", true, false):
		for i in mi.mesh.get_surface_count():
			var bhn := mi.mesh.surface_get_material(i) as StandardMaterial3D
			if bhn != null and bhn.resource_name == "MAT_Taillight" and bahan_rem == null:
				bahan_rem = bhn.duplicate() as StandardMaterial3D
				mi.set_surface_override_material(i, bahan_rem)

func badan_ayun(posisi: Vector3, putar: Vector3) -> void:
	if sasis != null:
		sasis.position = posisi
		sasis.rotation = putar

func perbarui(dt: float, kemudi: float, kecepatan: float, ekspresi: String, rem: bool, miring: float) -> void:
	if not siap:
		return
	belok_roda = lerpf(belok_roda, kemudi * 0.45, 1.0 - exp(-10.0 * dt))
	for i in roda.size():
		var langkah := kecepatan * dt / jari_roda[i]
		putar_roda[i] = fposmod(putar_roda[i] + langkah, TAU)
		total_putar += absf(langkah) * 0.25
		var belok := belok_roda if roda_depan.has(roda[i]) else 0.0
		pegas_roda[i] = lerpf(pegas_roda[i], clampf(target_pegas[i], -PEGAS_MAKS, PEGAS_MAKS), 1.0 - exp(-24.0 * dt))
		roda[i].position = dasar_posisi[i] + Vector3.UP * pegas_roda[i]
		roda[i].basis = Basis(Vector3.UP, belok) * Basis(Vector3.RIGHT, putar_roda[i]) * dasar_roda[i]
	if setir != null:
		setir.basis = Basis(SUMBU_SETIR, kemudi * PUTAR_SETIR) * setir_dasar
	if pengemudi != null:
		pengemudi.rotation.z = lerpf(pengemudi.rotation.z, -miring * 1.4, 1.0 - exp(-6.0 * dt))
	if bahan_rem != null:
		bahan_rem.emission_energy_multiplier = 3.5 if rem else 1.0
	if pengemudi.visible:
		var merayakan := _majukan_rayakan(dt)
		if merayakan or absf(kemudi - kemudi_tangan) > 0.004:
			kemudi_tangan = kemudi
			_pegang_setir()
		if merayakan:
			_angkat_tangan()
		var laju := clampf(kecepatan / 25.0, 0.0, 1.0)
		tubuh.atur_kain(dt, Vector2(-kemudi * 0.35, laju * (0.7 + sin(total_putar * 1.7) * 0.18)))
		wajah.perbarui(dt, ekspresi, -kemudi * 0.22)

func _majukan_rayakan(dt: float) -> bool:
	var ada := false
	for i in 2:
		var tuju := 1.0 if rayakan > (0 if i == 0 else 1) else 0.0
		ada = ada or kadar_rayakan[i] > 0.0 or tuju > 0.0
		kadar_rayakan[i] = move_toward(kadar_rayakan[i], tuju, dt * (4.5 if tuju > 0.0 else 2.8))
	if ada:
		fase_rayakan += dt * 9.0
	return ada

func _angkat_tangan() -> void:
	var kuat := 0.0
	for i in 2:
		var k := smoothstep(0.0, 1.0, kadar_rayakan[i])
		tubuh.angkat_tangan(i, k, fase_rayakan)
		kuat = maxf(kuat, k)
	tubuh.atur_batang(lerpf(CONDONG, -0.06, kuat), 0.0, sin(fase_rayakan * 0.5) * 0.09 * kuat, absf(sin(fase_rayakan * 0.5)) * 0.05 * kuat)

func goyang_kepala(kuat: float) -> void:
	wajah.goyang(kuat)
