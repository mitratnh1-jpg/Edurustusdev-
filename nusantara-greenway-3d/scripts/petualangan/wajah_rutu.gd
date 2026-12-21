class_name WajahRutu
extends RefCounted

const POSE := {
	"santai": {"alis_y": 0.0, "alis_r": 0.0, "mata": Vector2(1.0, 1.0), "mulut": Vector2(1.0, 1.0), "balik": false, "angguk": 0.0},
	"fokus": {"alis_y": -0.012, "alis_r": 0.16, "mata": Vector2(1.0, 0.82), "mulut": Vector2(0.85, 0.8), "balik": false, "angguk": 0.05},
	"tegang": {"alis_y": 0.02, "alis_r": -0.28, "mata": Vector2(1.08, 1.12), "mulut": Vector2(0.7, 0.75), "balik": true, "angguk": -0.04},
	"semangat": {"alis_y": -0.01, "alis_r": 0.3, "mata": Vector2(1.0, 0.9), "mulut": Vector2(1.25, 1.1), "balik": false, "angguk": 0.06},
	"gembira": {"alis_y": 0.025, "alis_r": -0.1, "mata": Vector2(1.05, 0.35), "mulut": Vector2(1.3, 1.35), "balik": false, "angguk": -0.08},
	"terkejut": {"alis_y": 0.045, "alis_r": -0.12, "mata": Vector2(1.22, 1.3), "mulut": Vector2(0.8, 1.7), "balik": false, "angguk": -0.14},
	"kecewa": {"alis_y": 0.015, "alis_r": -0.35, "mata": Vector2(1.0, 0.68), "mulut": Vector2(0.9, 0.85), "balik": true, "angguk": 0.2},
}

var kepala: Node3D
var kepala_dasar := Transform3D.IDENTITY
var bagian: Dictionary = {}
var dasar: Dictionary = {}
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

func siapkan(akar: Node) -> void:
	kepala = akar.find_child("DR_HeadPivot", true, false) as Node3D
	if kepala != null:
		kepala_dasar = kepala.transform
	for n in ["DR_Eye_L", "DR_Eye_R", "DR_Brow_L", "DR_Brow_R", "DR_Mouth"]:
		var b := akar.find_child(n, true, false) as Node3D
		if b != null:
			bagian[n] = b
			dasar[n] = b.transform

func goyang(kuat: float) -> void:
	geleng = maxf(geleng, clampf(kuat, 0.2, 1.0))

func perbarui(dt: float, nama: String, lihat: float, tunduk := 0.0) -> void:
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
		var b := Basis(Vector3.UP, lihat + gl) * Basis(Vector3.RIGHT, angguk + tunduk + sin(fase * 2.2) * 0.015)
		kepala.transform = Transform3D(b * kepala_dasar.basis, kepala_dasar.origin)
