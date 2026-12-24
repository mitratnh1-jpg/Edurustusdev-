class_name TubuhMurid
extends Node3D

const FOLDER := "res://assets/models/rapat/"
const SISI: Array[String] = ["Right", "Left"]
const ARAH_ROK := 8
const PEGAS_KAIN := 90.0
const REDAM_KAIN := 9.0
const LIPAT_ROK := 0.55
const JANGKAU_RAYA := 0.8
const SELA_ROK := 0.035
const KEMBANG_BAWAH := 0.55
const MEKAR_TAMBAH := 0.1
const TEBAL_KAKI := 0.06
const SELA_DUDUK := 0.04
const DUDUK_TAMBAH := 0.3

var rangka: Skeleton3D
var badan: MeshInstance3D
var tempat_wajah: Node3D
var pinggul := 0.56
var setengah_pinggul := 0.12
var lutut := -0.27
var pergelangan := -0.5
var tumit := Vector3(0, -0.56, -0.09)
var jari := Vector3(0, -0.56, 0.17)
var tinggi := 2.0
var berrok := false
var jangkau_raya := 1.2
var kiri: Array[Quaternion] = []
var kanan: Array[Quaternion] = []
var nomor: Dictionary = {}
var pinggang_dasar := Vector3.ZERO
var paha := PackedInt32Array()
var betis := PackedInt32Array()
var telapak := PackedInt32Array()
var lengan_atas := PackedInt32Array()
var lengan_bawah := PackedInt32Array()
var tangan := PackedInt32Array()
var jemari := PackedInt32Array()
var rok_a := PackedInt32Array()
var rok_b := PackedInt32Array()
var sumbu_rok: Array[Vector3] = []
var engsel_atas := PackedVector2Array()
var ruas_atas := PackedVector2Array()
var ruas_bawah := PackedVector2Array()
var ayun_kain := Vector2.ZERO
var laju_kain := Vector2.ZERO
var putar_kepala := Quaternion.IDENTITY

static func jalur(id: String) -> String:
	return FOLDER + "murid_%s.scn" % id

static func buat(id: String) -> TubuhMurid:
	var t := TubuhMurid.new()
	t.name = "Tubuh"
	t._bangun((load(jalur(id)) as PackedScene).instantiate())
	return t

func _bangun(model: Node3D) -> void:
	add_child(model)
	rangka = model.get_node("Rangka") as Skeleton3D
	badan = rangka.get_node("Badan") as MeshInstance3D
	tempat_wajah = rangka.get_node("Kepala") as Node3D
	tinggi = model.get_meta("tinggi")
	berrok = model.get_meta("berrok")
	for b in rangka.get_bone_count():
		var induk := rangka.get_bone_parent(b)
		var global_ini := rangka.get_bone_global_rest(b).basis.get_rotation_quaternion()
		var global_induk := rangka.get_bone_global_rest(induk).basis.get_rotation_quaternion() if induk >= 0 else Quaternion.IDENTITY
		nomor[rangka.get_bone_name(b)] = b
		kiri.append(global_induk.inverse())
		kanan.append(global_ini)
	for s in SISI:
		paha.append(nomor[s + "UpperLeg"])
		betis.append(nomor[s + "LowerLeg"])
		telapak.append(nomor[s + "Foot"])
		lengan_atas.append(nomor[s + "UpperArm"])
		lengan_bawah.append(nomor[s + "LowerArm"])
		tangan.append(nomor[s + "Hand"])
		jemari.append(nomor[s + "Fingers"])
	for i in ARAH_ROK:
		rok_a.append(nomor["Rok%dA" % i])
		rok_b.append(nomor["Rok%dB" % i])
		sumbu_rok.append(_sumbu(TAU * float(i) / float(ARAH_ROK)))
	var p := rangka.get_bone_global_rest(paha[1]).origin
	var l := rangka.get_bone_global_rest(betis[1]).origin
	var k := rangka.get_bone_global_rest(telapak[1]).origin
	pinggul = p.y
	setengah_pinggul = absf(p.x)
	lutut = l.y - p.y
	pergelangan = k.y - p.y
	_ukur_rok(model.get_meta("tepi_rok", PackedVector2Array()), p)
	var t: Vector3 = model.get_meta("telapak")
	tumit = Vector3(0, t.y - p.y, t.x - p.z)
	jari = Vector3(0, t.y - p.y, t.z - p.z)
	pinggang_dasar = rangka.get_bone_pose_position(nomor["Hips"])
	var bahu := rangka.get_bone_global_rest(lengan_atas[0]).origin
	jangkau_raya = clampf((JANGKAU_RAYA - absf(bahu.x)) / bahu.distance_to(rangka.get_bone_global_rest(tangan[0]).origin), 1.15, 1.5)

func _ukur_rok(tepi: PackedVector2Array, pangkal: Vector3) -> void:
	for i in tepi.size():
		var f := TAU * float(i) / float(ARAH_ROK)
		var arah := Vector3(sin(f), 0, cos(f))
		var a := rangka.get_bone_global_rest(rok_a[i]).origin
		var b := rangka.get_bone_global_rest(rok_b[i]).origin
		var pa := Vector2(a.dot(arah), a.y - pangkal.y)
		var pb := Vector2(b.dot(arah), b.y - pangkal.y)
		engsel_atas.append(pa)
		ruas_atas.append(pb - pa)
		ruas_bawah.append(Vector2(tepi[i].x, tepi[i].y - pangkal.y) - pb)

func titik_kaki(i: int, titik: Vector3, sudut: float, tekuk: float) -> Vector3:
	var m := clampf(-(sudut + tekuk) * 0.6, -0.35, 0.3)
	var p := Vector2(titik.y - pergelangan, titik.z).rotated(m) + Vector2(pergelangan - lutut, 0.0)
	p = (p.rotated(tekuk) + Vector2(lutut, 0.0)).rotated(sudut)
	return Vector3(titik.x + (-setengah_pinggul if i == 0 else setengah_pinggul), p.x, p.y)

func titik_dorong(sudut: Array[float], tekuk: Array[float]) -> PackedVector3Array:
	var hasil := PackedVector3Array()
	for i in 2:
		for titik: Vector3 in [jari, jari + Vector3(0, 0.08, -0.03), tumit + Vector3(0, 0.05, 0), Vector3(0, pergelangan + 0.08, -0.07), Vector3(0, pergelangan + 0.1, 0.06)]:
			hasil.append(titik_kaki(i, titik, sudut[i], tekuk[i]))
		var dengkul := Vector2(lutut, 0.07).rotated(sudut[i])
		hasil.append(Vector3(hasil[-1].x, dengkul.x, dengkul.y))
	return hasil

static func _putar_rok(v: Vector2, sudut: float) -> Vector2:
	return Vector2(v.x * cos(sudut) - v.y * sin(sudut), v.y * cos(sudut) + v.x * sin(sudut))

func _dorong_rok(i: int, titik: PackedVector3Array, a: float, b: float) -> Vector2:
	var f := TAU * float(i) / float(ARAH_ROK)
	var arah := Vector2(sin(f), cos(f))
	var batas := a + MEKAR_TAMBAH
	for _n in 3:
		var tengah := engsel_atas[i] + _putar_rok(ruas_atas[i], a)
		var tepi := tengah + _putar_rok(ruas_bawah[i], a + b)
		var kurang_a := 0.0
		var kurang_b := 0.0
		for p in titik:
			var datar := Vector2(p.x, p.z)
			var jauh := datar.length()
			if p.y < tepi.y - 0.02 or p.y > engsel_atas[i].y - 0.08 or jauh < 0.02:
				continue
			var beda := rad_to_deg(absf(datar.angle_to(arah)))
			if beda > 67.5:
				continue
			var perlu := jauh * (1.0 + 0.08 * beda / 22.5 if beda <= 22.5 else lerpf(1.08, 0.35, (beda - 22.5) / 45.0)) + SELA_ROK
			if p.y < tengah.y:
				var ada := lerpf(tengah.x, tepi.x, clampf((tengah.y - p.y) / maxf(tengah.y - tepi.y, 0.02), 0.0, 1.0))
				kurang_b = maxf(kurang_b, (perlu - ada) / maxf(tengah.y - p.y, 0.12))
			else:
				var ada := lerpf(engsel_atas[i].x, tengah.x, clampf((engsel_atas[i].y - p.y) / maxf(engsel_atas[i].y - tengah.y, 0.02), 0.0, 1.0))
				kurang_a = maxf(kurang_a, (perlu - ada) / maxf(engsel_atas[i].y - p.y, 0.12))
		if kurang_a <= 0.002 and kurang_b <= 0.002:
			break
		var naik_b := minf(kurang_b, maxf(KEMBANG_BAWAH - b, 0.0))
		b += naik_b
		a = minf(a + maxf(kurang_a, (kurang_b - naik_b) * 0.5), batas)
	return Vector2(a, b)

func titik_pangkuan(sudut: Array[float], tekuk: Array[float]) -> PackedVector3Array:
	var hasil := PackedVector3Array()
	for i in 2:
		var x := -setengah_pinggul if i == 0 else setengah_pinggul
		for t: float in [0.6, 0.8, 1.0]:
			var paha := Vector2(lutut * t, TEBAL_KAKI).rotated(sudut[i])
			hasil.append(Vector3(x, paha.x, paha.y))
		for t: float in [0.25, 0.5, 0.75, 0.95]:
			var betis := (Vector2((pergelangan - lutut) * t, TEBAL_KAKI).rotated(tekuk[i]) + Vector2(lutut, 0.0)).rotated(sudut[i])
			hasil.append(Vector3(x, betis.x, betis.y))
	return hasil

static func _arah_rok(v: Vector2) -> float:
	return atan2(v.x, -v.y)

func _tutup_pangkuan(i: int, titik: PackedVector3Array, a: float, b: float) -> Vector2:
	var f := TAU * float(i) / float(ARAH_ROK)
	var arah := Vector2(sin(f), cos(f))
	var atas := ruas_atas[i].length()
	var batas_a := a + DUDUK_TAMBAH
	var batas_b := b + 1.0
	for p in titik:
		var v := Vector2(Vector2(p.x, p.z).dot(arah), p.y) - engsel_atas[i]
		var jauh := v.length()
		if v.x > 0.08 and jauh <= atas:
			a = maxf(a, minf(_arah_rok(v) + asin(minf(SELA_DUDUK / jauh, 1.0)) - _arah_rok(ruas_atas[i]), batas_a))
	var tengah := engsel_atas[i] + _putar_rok(ruas_atas[i], a)
	for p in titik:
		var letak := Vector2(Vector2(p.x, p.z).dot(arah), p.y)
		if letak.distance_to(engsel_atas[i]) <= atas:
			continue
		var v := letak - tengah
		var jauh := v.length()
		if jauh > 0.08:
			b = maxf(b, minf(_arah_rok(v) + asin(minf(SELA_DUDUK / jauh, 1.0)) - _arah_rok(ruas_bawah[i]) - a, batas_b))
	return Vector2(a, b)

static func _sumbu(arah: float) -> Vector3:
	return Vector3.DOWN.cross(Vector3(sin(arah), 0, cos(arah))).normalized()

func putar(b: int, q: Quaternion) -> void:
	rangka.set_bone_pose_rotation(b, kiri[b] * q * kanan[b])

func putar_nama(n: String, q: Quaternion) -> void:
	putar(nomor[n], q)

func atur_batang(condong: float, putar_y: float, goyang: float, turun: float, skala := Vector3.ONE) -> void:
	rangka.set_bone_pose_position(nomor["Hips"], pinggang_dasar + kiri[nomor["Hips"]] * Vector3(0, turun, 0))
	putar_nama("Hips", Quaternion(Vector3.UP, -putar_y * 0.5))
	var separuh := Quaternion(Vector3.RIGHT, condong * 0.5) * Quaternion(Vector3.FORWARD, goyang * 0.5)
	putar_nama("Spine", Quaternion(Vector3.UP, putar_y) * separuh)
	putar_nama("Chest", separuh * Quaternion(Vector3.UP, putar_y * 0.5))
	rangka.set_bone_pose_scale(nomor["Spine"], skala)

func atur_kepala(b: Basis) -> void:
	var q := b.get_rotation_quaternion()
	putar_kepala = q
	putar_nama("Neck", Quaternion.IDENTITY.slerp(q, 0.25))
	putar_nama("Head", Quaternion.IDENTITY.slerp(q, 0.75))

func atur_kaki(i: int, sudut: float, tekuk: float, mata_kaki: float) -> void:
	putar(paha[i], Quaternion(Vector3.RIGHT, sudut))
	putar(betis[i], Quaternion(Vector3.RIGHT, tekuk))
	putar(telapak[i], Quaternion(Vector3.RIGHT, mata_kaki))

func atur_lengan(i: int, sudut: float, siku: float, buka: float) -> void:
	putar(lengan_atas[i], Quaternion(Vector3.FORWARD, buka) * Quaternion(Vector3.RIGHT, sudut))
	putar(lengan_bawah[i], Quaternion(Vector3.RIGHT, siku))
	putar(tangan[i], Quaternion.IDENTITY)

func angkat_tangan(i: int, kadar: float, fase: float) -> void:
	if kadar <= 0.0:
		rangka.set_bone_pose_scale(lengan_atas[i], Vector3.ONE)
		return
	var tanda := 1.0 if i == 0 else -1.0
	var awal: Array[Quaternion] = [rangka.get_bone_pose_rotation(lengan_atas[i]), rangka.get_bone_pose_rotation(lengan_bawah[i]), rangka.get_bone_pose_rotation(tangan[i])]
	var ayun := sin(fase + float(i) * 0.7)
	putar(lengan_atas[i], Quaternion(Vector3.FORWARD, (lerpf(1.9, 1.66, (jangkau_raya - 1.15) / 0.35) + ayun * 0.1) * tanda))
	putar(lengan_bawah[i], Quaternion(Vector3.FORWARD, (0.62 - ayun * 0.3) * tanda))
	putar(tangan[i], Quaternion.IDENTITY)
	rangka.set_bone_pose_scale(lengan_atas[i], Vector3.ONE * lerpf(1.0, jangkau_raya, kadar))
	var tulang: Array[int] = [lengan_atas[i], lengan_bawah[i], tangan[i]]
	for n in 3:
		rangka.set_bone_pose_rotation(tulang[n], awal[n].slerp(rangka.get_bone_pose_rotation(tulang[n]), kadar))

func simpan_tas() -> void:
	rangka.set_bone_pose_scale(nomor["Tas"], Vector3.ONE * 0.01)

func ringkas_rok(skala: float) -> void:
	for i in ARAH_ROK if berrok else 0:
		rangka.set_bone_pose_scale(nomor["Rok%dB" % i], Vector3.ONE * skala)

func genggam(kuat: float) -> void:
	for i in 2:
		putar(jemari[i], Quaternion(Vector3.FORWARD, (-1.0 if i == 0 else 1.0) * kuat))

func raih(i: int, sasaran: Vector3, tuju: Vector3) -> void:
	var dada := rangka.get_bone_global_pose(nomor["Chest"])
	var dada_dasar := kanan[nomor["Chest"]]
	var balik := (dada.basis.get_rotation_quaternion() * dada_dasar.inverse()).inverse()
	var bahu := dada * rangka.get_bone_rest(lengan_atas[i]).origin
	var a0 := rangka.get_bone_global_rest(lengan_atas[i]).origin
	var b0 := rangka.get_bone_global_rest(lengan_bawah[i]).origin
	var c0 := rangka.get_bone_global_rest(tangan[i]).origin
	var u0 := (b0 - a0).normalized()
	var v0 := (c0 - b0).normalized()
	var pa := a0.distance_to(b0)
	var pb := b0.distance_to(c0)
	var ke := balik * (sasaran - bahu)
	var d := clampf(ke.length(), absf(pa - pb) + 0.01, (pa + pb) * 0.995)
	var arah := ke.normalized()
	var samping := (tuju - arah * tuju.dot(arah)).normalized()
	var c := clampf((pa * pa + d * d - pb * pb) / (2.0 * pa * d), -1.0, 1.0)
	var siku := arah * c * pa + samping * sqrt(1.0 - c * c) * pa
	var qa := Quaternion(u0, siku.normalized())
	putar(lengan_atas[i], qa)
	putar(lengan_bawah[i], Quaternion(v0, (qa.inverse() * (arah * d - siku)).normalized()))

func atur_kain(dt: float, dorong: Vector2) -> void:
	laju_kain += (dorong * 40.0 - ayun_kain * PEGAS_KAIN - laju_kain * REDAM_KAIN) * dt
	ayun_kain = (ayun_kain + laju_kain * dt).limit_length(0.5)
	var q := Quaternion(Vector3.RIGHT, ayun_kain.y) * Quaternion(Vector3.FORWARD, ayun_kain.x)
	var tegak := putar_kepala.inverse()
	var turun := Quaternion.IDENTITY.slerp(tegak, 0.55)
	for n: String in ["RambutLeft", "RambutRight"]:
		putar_nama(n, turun * q)
	putar_nama("RambutBelakang", Quaternion.IDENTITY.slerp(tegak, 0.35) * q)
	putar_nama("KerudungDepan", Quaternion(Vector3.RIGHT, -maxf(-ayun_kain.y, 0.0) * 0.8))
	putar_nama("KerudungBelakang", Quaternion(Vector3.RIGHT, maxf(ayun_kain.y, 0.0) * 0.8))
	putar_nama("Tas", q if rangka.get_bone_parent(nomor["Tas"]) != nomor["Chest"] else Quaternion.IDENTITY.slerp(q, 0.12))

func sentak(kuat: float) -> void:
	laju_kain += Vector2(randf_range(-2.0, 2.0), -4.0) * kuat

func atur_rok(sudut: Array[float], tekuk: Array[float], kembang := 0.0) -> void:
	if not berrok:
		return
	var p := [-rad_to_deg(sudut[1]), -rad_to_deg(sudut[0])]
	var l := [rad_to_deg(tekuk[1]), rad_to_deg(tekuk[0])]
	var duduk: float = maxf(0.0, minf(p[0], p[1]) - 20.0)
	var lipat: float = minf(l[0], l[1]) if duduk > 0.0 else 0.0
	var paling: float = maxf(absf(p[0]), absf(p[1]))
	var dorong := titik_dorong(sudut, tekuk) if duduk <= 0.0 and not ruas_bawah.is_empty() else PackedVector3Array()
	var pangkuan := titik_pangkuan(sudut, tekuk) if duduk > 0.0 and not ruas_bawah.is_empty() else PackedVector3Array()
	for i in ARAH_ROK:
		var f := TAU * float(i) / float(ARAH_ROK)
		var cs := cos(f)
		var sn := sin(f)
		var a := 0.0
		var b := 0.0
		for q in 2:
			var tanda := 1.0 if q == 0 else -1.0
			var pa: float = p[q]
			var lu: float = l[q]
			var sisi := smoothstep(0.0, 1.0, 0.62 + tanda * sn * 0.75)
			a = maxf(a, pow(maxf(0.0, cs * (1.0 if pa > 0.0 else -1.0)), 0.8) * absf(pa) * sisi)
			if cs > 0.1:
				b = minf(b, -minf(lu, maxf(0.0, pa) + maxf(0.0, lu - pa) * 0.25) * pow(cs, 0.8) * sisi * (0.62 if duduk > 0.0 else LIPAT_ROK))
			elif cs < -0.1:
				if pa <= 0.0:
					a = maxf(a, maxf(0.0, lu - pa) * -cs * sisi * 0.42)
				b = maxf(b, maxf(0.0, lu - maxf(0.0, pa)) * -cs * sisi * 0.4)
		if absf(cs) <= 0.1:
			a = maxf(4.0 if paling > 20.0 else 0.0, a)
		var w := smoothstep(0.0, 1.0, (0.75 - cs) / 0.75) if duduk > 0.0 else 0.0
		var sisa := smoothstep(0.0, 1.0, cs + 1.0)
		if not dorong.is_empty():
			var pas := _dorong_rok(i, dorong, deg_to_rad(a), deg_to_rad(b))
			a = rad_to_deg(pas.x)
			b = rad_to_deg(pas.y)
		elif cs > 0.1 and not pangkuan.is_empty():
			var pas := _tutup_pangkuan(i, pangkuan, deg_to_rad(a), deg_to_rad(b))
			a = rad_to_deg(pas.x)
			b = rad_to_deg(pas.y)
			w = 0.0
		var kibas := maxf(-(ayun_kain.x * sn + ayun_kain.y * cs) * 0.35, 0.0) + kembang
		var qa := Quaternion(sumbu_rok[i], deg_to_rad(a * (1.0 - w)) + kibas)
		var qb := Quaternion(sumbu_rok[i], deg_to_rad(b * (1.0 - w)) + kibas)
		if w > 0.0:
			qa = Quaternion(sumbu_rok[0], deg_to_rad(w * p[0] * (0.62 + 0.33 * sisa))) * qa
			qb = Quaternion(sumbu_rok[0], deg_to_rad(-w * lipat * 0.66 * sisa + w * (1.0 - sisa) * 14.0)) * qb
		putar(rok_a[i], qa)
		putar(rok_b[i], qb)
