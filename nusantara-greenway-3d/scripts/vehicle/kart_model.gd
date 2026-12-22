class_name KartModel
extends Node3D

const FOLDER := "res://assets/models/rapat/"
const JARI_BELAKANG := 0.3
const JARI_DEPAN := 0.28
const SUMBU_SETIR := Vector3(0.0, 0.766, 0.643)
const PEGAS_MAKS := 0.11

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
var wajah := WajahRutu.new()

static func tersedia(id: String) -> bool:
	return DaftarKarakter.ada(id) and ResourceLoader.exists(_jalur(id, "kart"))

static func _jalur(id: String, bagian: String) -> String:
	return FOLDER + str(DaftarKarakter.ambil(id, bagian)) + ".scn"

func _ganti_kepala() -> void:
	if not DaftarKarakter.ambil(sheet, "kepala") or not ResourceLoader.exists(_jalur(sheet, "berdiri")):
		return
	var lama := akar.find_child("DR_HeadPivot", true, false) as Node3D
	var sumber := (load(_jalur(sheet, "berdiri")) as PackedScene).instantiate()
	var baru := sumber.find_child("DR_HeadPivot", true, false) as Node3D
	var induk := lama.get_parent()
	baru.get_parent().remove_child(baru)
	baru.owner = null
	baru.transform = lama.transform
	induk.remove_child(lama)
	lama.free()
	sumber.free()
	induk.add_child(baru)

func _init(id := "rutu") -> void:
	sheet = id

func _ready() -> void:
	var paket: PackedScene = load(_jalur(sheet, "kart"))
	if paket == null:
		return
	akar = paket.instantiate()
	add_child(akar)
	_ganti_kepala()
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
	pengemudi = akar.find_child("DR_Driver", true, false) as Node3D
	wajah.siapkan(akar)
	sasis = Node3D.new()
	sasis.name = "Sasis"
	akar.add_child(sasis)
	for n in ["SM_Kart_Body", "SM_Steering", "DR_Driver", "Bayang"]:
		var bagian := akar.find_child(n, true, false) as Node3D
		if bagian != null and bagian.get_parent() == akar:
			akar.remove_child(bagian)
			bagian.owner = null
			sasis.add_child(bagian)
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
		setir.basis = Basis(SUMBU_SETIR, kemudi * 1.3) * setir_dasar
	if pengemudi != null:
		pengemudi.rotation.z = lerpf(pengemudi.rotation.z, -miring * 1.4, 1.0 - exp(-6.0 * dt))
	if bahan_rem != null:
		bahan_rem.emission_energy_multiplier = 3.5 if rem else 1.0
	wajah.perbarui(dt, ekspresi, -kemudi * 0.22)

func goyang_kepala(kuat: float) -> void:
	wajah.goyang(kuat)
