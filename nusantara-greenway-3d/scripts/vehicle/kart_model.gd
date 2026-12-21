class_name KartModel
extends Node3D

const FOLDER := "res://assets/models/"
const BERKAS := {"rutu": "rutu_biru", "kira": "rutu_pink", "arka": "rutu_merah", "dina": "rutu_pink"}
const GANTI_WARNA := {
	"dina": {
		"MAT_pink_body": "7cc242",
		"MAT_pink_fender": "7cc242",
		"MAT_pink_sidepod": "7cc242",
		"MAT_pink_tail": "7cc242",
		"MAT_pink_wing": "7cc242",
		"MAT_pink_spine": "e2479c",
		"MAT_pink_band": "e2479c",
		"MAT_pink_plate_band": "e2479c",
		"MAT_pink_rim": "f2c230",
		"MAT_pink_letter": "4c9a1c",
	},
}
const JARI_BELAKANG := 0.3
const JARI_DEPAN := 0.28
const SUMBU_SETIR := Vector3(0.0, 0.766, 0.643)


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
var wajah := WajahRutu.new()

static func tersedia(id: String) -> bool:
	return BERKAS.has(id) and ResourceLoader.exists(FOLDER + BERKAS[id] + ".glb")

func _init(id := "rutu") -> void:
	sheet = id

func _ready() -> void:
	var paket: PackedScene = load(FOLDER + BERKAS[sheet] + ".glb")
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
		putar_roda.append(0.0)
		jari_roda.append(JARI_DEPAN if n.contains("_F") else JARI_BELAKANG)
		if n.contains("_F"):
			roda_depan.append(r)
	setir = akar.find_child("SM_Steering", true, false) as Node3D
	if setir != null:
		setir_dasar = setir.basis
	pengemudi = akar.find_child("DR_Driver", true, false) as Node3D
	wajah.siapkan(akar)
	_siapkan_bahan()
	siap = true

func _siapkan_bahan() -> void:
	var ganti: Dictionary = GANTI_WARNA.get(sheet, {})
	for mi in akar.find_children("*", "MeshInstance3D", true, false):
		var m := mi as MeshInstance3D
		for i in m.mesh.get_surface_count():
			var bhn := m.mesh.surface_get_material(i) as StandardMaterial3D
			if bhn == null:
				continue
			var nama := bhn.resource_name
			if ganti.has(nama):
				var baru := bhn.duplicate() as StandardMaterial3D
				baru.albedo_color = Color(ganti[nama])
				m.set_surface_override_material(i, baru)
			elif nama == "MAT_Taillight" and bahan_rem == null:
				bahan_rem = bhn.duplicate() as StandardMaterial3D
				m.set_surface_override_material(i, bahan_rem)

func perbarui(dt: float, kemudi: float, kecepatan: float, ekspresi: String, rem: bool, miring: float) -> void:
	if not siap:
		return
	belok_roda = lerpf(belok_roda, kemudi * 0.45, 1.0 - exp(-10.0 * dt))
	for i in roda.size():
		var langkah := kecepatan * dt / jari_roda[i]
		putar_roda[i] = fposmod(putar_roda[i] + langkah, TAU)
		total_putar += absf(langkah) * 0.25
		var belok := belok_roda if roda_depan.has(roda[i]) else 0.0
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
