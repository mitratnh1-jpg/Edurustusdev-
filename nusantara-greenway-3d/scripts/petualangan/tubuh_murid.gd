class_name TubuhMurid
extends Node3D

const FOLDER := "res://assets/models/rapat/"
const SISI: Array[String] = ["Right", "Left"]
const ARAH_ROK := 8
const PEGAS_KAIN := 90.0
const REDAM_KAIN := 9.0
const LIPAT_ROK := 0.55
const JANGKAU_RAYA := 0.8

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
	var t: Vector3 = model.get_meta("telapak")
	tumit = Vector3(0, t.y - p.y, t.x - p.z)
	jari = Vector3(0, t.y - p.y, t.z - p.z)
	pinggang_dasar = rangka.get_bone_pose_position(nomor["Hips"])
	var bahu := rangka.get_bone_global_rest(lengan_atas[0]).origin
	jangkau_raya = clampf((JANGKAU_RAYA - absf(bahu.x)) / bahu.distance_to(rangka.get_bone_global_rest(tangan[0]).origin), 1.15, 1.5)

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
		var kibas := maxf(-(ayun_kain.x * sn + ayun_kain.y * cs) * 0.35, 0.0) + kembang
		var qa := Quaternion(sumbu_rok[i], deg_to_rad(a * (1.0 - w)) + kibas)
		var qb := Quaternion(sumbu_rok[i], deg_to_rad(b * (1.0 - w)) + kibas)
		if w > 0.0:
			qa = Quaternion(sumbu_rok[0], deg_to_rad(w * p[0] * (0.62 + 0.33 * sisa))) * qa
			qb = Quaternion(sumbu_rok[0], deg_to_rad(-w * lipat * 0.66 * sisa + w * (1.0 - sisa) * 14.0)) * qb
		putar(rok_a[i], qa)
		putar(rok_b[i], qb)
