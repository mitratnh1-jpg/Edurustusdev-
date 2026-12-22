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
	"senyum": {"alis_y": 0.012, "alis_r": -0.06, "mata": Vector2(1.02, 0.78), "mulut": Vector2(1.18, 1.12), "balik": false, "angguk": -0.04},
	"penasaran": {"alis_y": 0.02, "alis_r": 0.1, "mata": Vector2(1.08, 1.08), "mulut": Vector2(0.78, 0.9), "balik": false, "angguk": 0.03, "miring": 0.14, "beda": 0.035},
	"lelah": {"alis_y": -0.006, "alis_r": -0.22, "mata": Vector2(1.0, 0.55), "mulut": Vector2(0.95, 1.25), "balik": false, "angguk": 0.08},
}

const LIRIK_X := 0.028
const LIRIK_Y := 0.014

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
var kedip := -1.0
var tunggu_kedip := 2.5
var kedip_lagi := false
var lirik := Vector2.ZERO
var lirik_sasaran := Vector2.ZERO
var tunggu_lirik := 1.0
var pose_miring := 0.0
var pose_beda := 0.0
var toleh := 0.0
var toleh_sasaran := 0.0
var tunggu_toleh := 3.0
var bebas_toleh := false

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
	pose_miring = lerpf(pose_miring, p.get("miring", 0.0), 1.0 - exp(-5.0 * dt))
	pose_beda = lerpf(pose_beda, p.get("beda", 0.0), k)
	angguk = lerpf(angguk, p["angguk"], 1.0 - exp(-6.0 * dt))
	var tutup := _kedip(dt)
	_lirik(dt, nama)
	fase += dt
	geleng = maxf(geleng - dt * 1.6, 0.0)
	for sisi in ["L", "R"]:
		var tanda := -1.0 if sisi == "L" else 1.0
		var alis: Node3D = bagian.get("DR_Brow_" + sisi)
		if alis != null:
			var t: Transform3D = dasar["DR_Brow_" + sisi]
			var naik := pose_alis_y + (pose_beda if sisi == "L" else 0.0) + lirik.y * 0.4
			alis.transform = Transform3D(Basis(Vector3(0, 0, 1), tanda * pose_alis_r) * t.basis, t.origin + Vector3(0, naik, 0))
		var mata: Node3D = bagian.get("DR_Eye_" + sisi)
		if mata != null:
			var tm: Transform3D = dasar["DR_Eye_" + sisi]
			var tinggi_mata := pose_mata.y * (tutup if nama != "gembira" else 1.0)
			var skala := Vector3(pose_mata.x, maxf(tinggi_mata, 0.06), 1.0)
			mata.transform = Transform3D(tm.basis * Basis.from_scale(skala), tm.origin + Vector3(lirik.x, lirik.y, 0))
	var mulut: Node3D = bagian.get("DR_Mouth")
	if mulut != null:
		var tu: Transform3D = dasar["DR_Mouth"]
		var putar := Basis(Vector3(0, 0, 1), PI * pose_balik)
		mulut.transform = Transform3D(putar * tu.basis * Basis.from_scale(Vector3(pose_mulut.x, pose_mulut.y, 1.0)), tu.origin + Vector3(lirik.x * 0.25, 0, 0))
	if kepala != null:
		var gl := sin(fase * 26.0) * 0.22 * geleng
		var b := Basis(Vector3.UP, lihat + toleh + gl) * Basis(Vector3.FORWARD, pose_miring + sin(fase * 0.9) * 0.02) * Basis(Vector3.RIGHT, angguk + tunduk + sin(fase * 2.2) * 0.015)
		kepala.transform = Transform3D(b * kepala_dasar.basis, kepala_dasar.origin)

func _kedip(dt: float) -> float:
	tunggu_kedip -= dt
	if tunggu_kedip <= 0.0 and kedip < 0.0:
		kedip = 0.0
		if kedip_lagi:
			kedip_lagi = false
			tunggu_kedip = 1.8 + randf() * 3.2
		else:
			kedip_lagi = randf() < 0.22
			tunggu_kedip = 0.22 if kedip_lagi else 1.8 + randf() * 3.2
	if kedip < 0.0:
		return 1.0
	kedip += dt
	var u := kedip / 0.16
	if u >= 1.0:
		kedip = -1.0
		return 1.0
	return 1.0 - sin(u * PI) * 0.92

func _lirik(dt: float, nama: String) -> void:
	tunggu_lirik -= dt
	if tunggu_lirik <= 0.0:
		var jauh := 0.35 if nama in ["fokus", "semangat", "tegang"] else 1.0
		lirik_sasaran = Vector2(randf_range(-1.0, 1.0) * LIRIK_X * jauh, randf_range(-0.6, 1.0) * LIRIK_Y * jauh)
		if randf() < 0.35:
			lirik_sasaran = Vector2.ZERO
		tunggu_lirik = 0.6 + randf() * 2.2
	lirik = lirik.lerp(lirik_sasaran, 1.0 - exp(-22.0 * dt))
	tunggu_toleh -= dt
	if tunggu_toleh <= 0.0:
		toleh_sasaran = randf_range(-0.5, 0.5) if bebas_toleh and randf() < 0.7 else 0.0
		if toleh_sasaran != 0.0:
			lirik_sasaran = Vector2(signf(toleh_sasaran) * LIRIK_X, 0.0)
			tunggu_lirik = 0.9
		tunggu_toleh = 2.2 + randf() * 3.0
	if not bebas_toleh:
		toleh_sasaran = 0.0
	toleh = lerpf(toleh, toleh_sasaran, 1.0 - exp(-3.5 * dt))
