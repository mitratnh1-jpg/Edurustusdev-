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

const POSE := {
	"santai": {"alis_y": 0.0, "alis_r": 0.0, "mata": Vector2(1.0, 1.0), "mulut": Vector2(1.0, 1.0), "balik": false, "angguk": 0.0},
	"fokus": {"alis_y": -0.012, "alis_r": 0.16, "mata": Vector2(1.0, 0.82), "mulut": Vector2(0.85, 0.8), "balik": false, "angguk": 0.05},
	"tegang": {"alis_y": 0.02, "alis_r": -0.28, "mata": Vector2(1.08, 1.12), "mulut": Vector2(0.7, 0.75), "balik": true, "angguk": -0.04},
	"semangat": {"alis_y": -0.01, "alis_r": 0.3, "mata": Vector2(1.0, 0.9), "mulut": Vector2(1.25, 1.1), "balik": false, "angguk": 0.06},
	"gembira": {"alis_y": 0.025, "alis_r": -0.1, "mata": Vector2(1.05, 0.35), "mulut": Vector2(1.3, 1.35), "balik": false, "angguk": -0.08},
	"terkejut": {"alis_y": 0.045, "alis_r": -0.12, "mata": Vector2(1.22, 1.3), "mulut": Vector2(0.8, 1.7), "balik": false, "angguk": -0.14},
	"kecewa": {"alis_y": 0.015, "alis_r": -0.35, "mata": Vector2(1.0, 0.68), "mulut": Vector2(0.9, 0.85), "balik": true, "angguk": 0.2},
}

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
var kepala: Node3D
var kepala_dasar := Transform3D.IDENTITY
var bagian: Dictionary = {}
var dasar: Dictionary = {}
var bahan_rem: StandardMaterial3D
var pose_alis_y := 0.0
var pose_alis_r := 0.0
var pose_mata := Vector2.ONE
var pose_mulut := Vector2.ONE
var pose_balik := 0.0
var angguk := 0.0
var geleng := 0.0
var fase := 0.0
var kedip := 0.0
var tunggu_kedip := 2.5
var siap := false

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
	kepala = akar.find_child("DR_HeadPivot", true, false) as Node3D
	if kepala != null:
		kepala_dasar = kepala.transform
	for n in ["DR_Eye_L", "DR_Eye_R", "DR_Brow_L", "DR_Brow_R", "DR_Mouth"]:
		var b := akar.find_child(n, true, false) as Node3D
		if b != null:
			bagian[n] = b
			dasar[n] = b.transform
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
	_ekspresi(dt, ekspresi, kemudi)

func goyang_kepala(kuat: float) -> void:
	geleng = maxf(geleng, clampf(kuat, 0.2, 1.0))

func _ekspresi(dt: float, nama: String, kemudi: float) -> void:
	var p: Dictionary = POSE.get(nama, POSE["santai"])
	var k := 1.0 - exp(-12.0 * dt)
	pose_alis_y = lerpf(pose_alis_y, p["alis_y"], k)
	pose_alis_r = lerpf(pose_alis_r, p["alis_r"], k)
	pose_mata = pose_mata.lerp(p["mata"], k)
	pose_mulut = pose_mulut.lerp(p["mulut"], k)
	pose_balik = lerpf(pose_balik, 1.0 if p["balik"] else 0.0, k)
	angguk = lerpf(angguk, p["angguk"], 1.0 - exp(-6.0 * dt))
	tunggu_kedip -= dt
	if tunggu_kedip <= 0.0:
		kedip = 0.13
		tunggu_kedip = 2.0 + randf() * 3.0
	var tutup := 1.0
	if kedip > 0.0:
		kedip -= dt
		tutup = 0.1
	fase += dt
	geleng = maxf(geleng - dt * 1.6, 0.0)
	for sisi in ["L", "R"]:
		var tanda := -1.0 if sisi == "L" else 1.0
		var alis: Node3D = bagian.get("DR_Brow_" + sisi)
		if alis != null:
			var t: Transform3D = dasar["DR_Brow_" + sisi]
			alis.transform = Transform3D(Basis(Vector3(0, 0, 1), tanda * pose_alis_r) * t.basis, t.origin + Vector3(0, pose_alis_y, 0))
		var mata: Node3D = bagian.get("DR_Eye_" + sisi)
		if mata != null:
			var tm: Transform3D = dasar["DR_Eye_" + sisi]
			var skala := Vector3(pose_mata.x, pose_mata.y * (tutup if nama != "gembira" else 1.0), 1.0)
			mata.transform = Transform3D(tm.basis * Basis.from_scale(skala), tm.origin)
	var mulut: Node3D = bagian.get("DR_Mouth")
	if mulut != null:
		var tu: Transform3D = dasar["DR_Mouth"]
		var putar := Basis(Vector3(0, 0, 1), PI * pose_balik)
		mulut.transform = Transform3D(putar * tu.basis * Basis.from_scale(Vector3(pose_mulut.x, pose_mulut.y, 1.0)), tu.origin)
	if kepala != null:
		var gl := sin(fase * 26.0) * 0.22 * geleng
		var lihat := -kemudi * 0.22
		var b := Basis(Vector3.UP, lihat + gl) * Basis(Vector3.RIGHT, angguk + sin(fase * 2.2) * 0.015)
		kepala.transform = Transform3D(b * kepala_dasar.basis, kepala_dasar.origin)
