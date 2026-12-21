class_name RivalController
extends RefCounted

var trek: TrackBuilder
var idx := 0
var faktor_kecepatan := 0.9
var agresif := 0.5
var offset_jalur := 0.0
var kurva_depan := 0.0

func _init(t: TrackBuilder, faktor := 0.9, jalur := 0.0) -> void:
	trek = t
	faktor_kecepatan = faktor
	offset_jalur = jalur

func perbarui(kart: KartController, ctl: DriveInput) -> void:
	idx = trek.indeks_terdekat(kart.global_position, idx, 60)
	var jarak_lihat := int(clampf(8.0 + absf(kart.kecepatan) * 0.35, 8.0, 22.0))
	var ke := (idx + jarak_lihat) % trek.jumlah
	var target := trek.titik[ke] + trek.kanan(ke) * offset_jalur
	var ke_target := target - kart.global_position
	var maju := Vector3(-sin(kart.heading), 0, -cos(kart.heading))
	var kanan_kart := maju.cross(Vector3.UP)
	var samping := ke_target.normalized().dot(kanan_kart)
	ctl.steer = clampf(samping * 2.6, -1.0, 1.0)
	var a := trek.teruskan((idx + 4) % trek.jumlah)
	var b := trek.teruskan((idx + 30) % trek.jumlah)
	kurva_depan = acos(clampf(Vector3(a.x, 0, a.z).normalized().dot(Vector3(b.x, 0, b.z).normalized()), -1.0, 1.0))
	var sasaran := kart.stats.kecepatan_maks * faktor_kecepatan * (1.0 - clampf(kurva_depan * 0.5, 0.0, 0.3))
	ctl.throttle = clampf((sasaran - kart.kecepatan) / 3.0, 0.0, 1.0)
	ctl.brake = clampf((kart.kecepatan - sasaran - 2.0) / 10.0, 0.0, 0.8)
	ctl.drift = false
