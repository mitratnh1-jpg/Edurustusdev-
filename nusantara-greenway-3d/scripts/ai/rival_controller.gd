class_name RivalController
extends RefCounted

const REM_TIKUNG := 0.3
const REM_TIKUNG_MAKS := 0.19

var trek: TrackBuilder
var idx := 0
var faktor_kecepatan := 0.9
var agresif := 0.5
var offset_jalur := 0.0
var kurva_depan := 0.0
var lawan: Array = []
var geser := 0.0
var rem_hindar := 0.0

func _init(t: TrackBuilder, faktor := 0.9, jalur := 0.0) -> void:
	trek = t
	faktor_kecepatan = faktor
	offset_jalur = jalur

func perbarui(kart: KartController, ctl: DriveInput) -> void:
	idx = trek.indeks_terdekat(kart.global_position, idx, 60)
	var jarak_lihat := int(clampf(8.0 + absf(kart.kecepatan) * 0.35, 8.0, 22.0))
	var ke := (idx + jarak_lihat) % trek.jumlah
	var maju := Vector3(-sin(kart.heading), 0, -cos(kart.heading))
	var kanan_kart := maju.cross(Vector3.UP)
	_hitung_hindar(kart, maju, kanan_kart)
	var lateral := clampf(offset_jalur + geser, -5.5, 5.5)
	var target := trek.titik[ke] + trek.kanan(ke) * lateral
	var ke_target := target - kart.global_position
	var samping := ke_target.normalized().dot(kanan_kart)
	ctl.steer = clampf(samping * 2.6, -1.0, 1.0)
	var a := trek.teruskan((idx + 4) % trek.jumlah)
	var b := trek.teruskan((idx + 30) % trek.jumlah)
	kurva_depan = acos(clampf(Vector3(a.x, 0, a.z).normalized().dot(Vector3(b.x, 0, b.z).normalized()), -1.0, 1.0))
	var sasaran := kart.stats.kecepatan_maks * faktor_kecepatan * (1.0 - clampf(kurva_depan * REM_TIKUNG, 0.0, REM_TIKUNG_MAKS)) - rem_hindar
	ctl.throttle = clampf((sasaran - kart.kecepatan) / 3.0, 0.0, 1.0)
	ctl.brake = clampf((kart.kecepatan - sasaran - 2.0) / 10.0, 0.0, 0.8)
	ctl.drift = false

func _hitung_hindar(kart: KartController, maju: Vector3, kanan_kart: Vector3) -> void:
	var hindar := 0.0
	var pelan := 0.0
	for o in lawan:
		if o == kart or not is_instance_valid(o):
			continue
		var rel: Vector3 = (o as KartController).global_position - kart.global_position
		rel.y = 0.0
		var depan := rel.dot(maju)
		var samping := rel.dot(kanan_kart)
		var arah := -signf(samping) if absf(samping) > 0.2 else (1.0 if offset_jalur <= 0.0 else -1.0)
		if depan > 0.5 and depan < 12.0 and absf(samping) < 2.7:
			hindar += arah * (2.7 - absf(samping)) * (1.0 - depan / 12.0) * 2.4
			var beda: float = kart.kecepatan - (o as KartController).kecepatan
			if depan < 5.0 and beda > 0.0:
				pelan = maxf(pelan, beda * 0.6)
		elif depan > -2.8 and depan <= 0.5 and absf(samping) < 2.5:
			hindar += arah * (2.5 - absf(samping)) * 0.9
	geser = lerpf(geser, clampf(hindar, -4.5, 4.5), 0.12)
	rem_hindar = lerpf(rem_hindar, pelan, 0.2)
