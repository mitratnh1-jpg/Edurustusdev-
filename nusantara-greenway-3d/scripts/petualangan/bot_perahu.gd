class_name BotPerahu
extends RefCounted

const LIHAT_DEPAN := 14.0
const LIHAT_LEPAS := 5.0
const LAJU_DIAM := 1.0
const LAMA_DIAM := 1.2
const LAMA_MUNDUR := 1.5
const LAMA_CONDONG := 4.5
const LAMA_PULIH := 3.0
const JARAK_MACET := 8.0
const KALI_LEPAS := 3
const MAJU_WAJAR := 6.0
const LAMA_TANPA_MAJU := 9.0

var perahu: Perahu
var alur: AlurSungai
var nama := ""
var lajur := 0.0
var faktor := 0.9
var berani := 0.5
var goyang := 0.0
var s := 0.0
var lintang := 0.0
var idx := -1
var sasaran_lintang := 0.0
var selesai := false
var waktu_diam := 0.0
var waktu_mundur := 0.0
var waktu_condong := 0.0
var condong := 0.0
var kali_mundur := 0
var s_macet := -INF
var ulang_macet := 0
var s_maju := -INF
var tanpa_maju := 0.0
var kali_dipindah := 0

func _init(p: Perahu, a: AlurSungai, n: String, lj: float, f: float, b: float) -> void:
	perahu = p
	alur = a
	nama = n
	lajur = lj
	faktor = f
	berani = b
	goyang = randf() * TAU

func perbarui_posisi() -> void:
	var pr := alur.proyeksi(perahu.global_position, idx)
	idx = int(pr["i"])
	s = float(pr["s"])
	lintang = float(pr["lintang"])

func _lintang_aman(mau: float, batas: float, halang: Array[Vector3]) -> float:
	halang.sort_custom(func(a: Vector3, b: Vector3) -> bool: return a.z < b.z)
	for n in range(halang.size(), 0, -1):
		var calon: Array[float] = [clampf(mau, -batas, batas)]
		for h in halang.slice(0, n):
			calon.append(h.x - h.y - 0.05)
			calon.append(h.x + h.y + 0.05)
		var terbaik := INF
		for c in calon:
			if absf(c) > batas or absf(c - mau) >= absf(terbaik - mau):
				continue
			var bebas := true
			for h in halang.slice(0, n):
				if absf(c - h.x) < h.y:
					bebas = false
					break
			if bebas:
				terbaik = c
		if terbaik < INF:
			return terbaik
	return clampf(mau, -batas, batas)

func _lepas_dari_macet(dt: float, laju: float) -> bool:
	waktu_condong = maxf(waktu_condong - dt, 0.0)
	if waktu_mundur > 0.0:
		waktu_mundur -= dt
		return true
	waktu_diam = waktu_diam + dt if laju < LAJU_DIAM and not selesai and not perahu.kunci else 0.0
	if waktu_diam < LAMA_DIAM:
		return false
	waktu_diam = -LAMA_PULIH
	ulang_macet = ulang_macet + 1 if absf(s - s_macet) < JARAK_MACET else 1
	s_macet = s
	if ulang_macet >= KALI_LEPAS:
		ulang_macet = 0
		perahu.lepas_macet()
		return false
	waktu_mundur = LAMA_MUNDUR
	waktu_condong = LAMA_MUNDUR + LAMA_CONDONG
	condong = -condong if condong != 0.0 else (-1.0 if lintang > 0.0 else 1.0)
	kali_mundur += 1
	return true

func _awasi_kemajuan(dt: float, bahaya: Array[Dictionary]) -> void:
	if selesai or perahu.kunci or perahu.tenggelam or absf(s - s_maju) > MAJU_WAJAR:
		s_maju = s
		tanpa_maju = 0.0
		return
	tanpa_maju += dt
	if tanpa_maju < LAMA_TANPA_MAJU:
		return
	tanpa_maju = 0.0
	kali_dipindah += 1
	var batas := alur.lebar_di(s) / 2.0 - 3.2
	var halang: Array[Vector3] = []
	for h in bahaya:
		var ds := float(h["s"]) - s
		if ds > -5.0 and ds < LIHAT_DEPAN:
			halang.append(Vector3(float(h["l"]), float(h["r"]) + 2.0, absf(ds)))
	sasaran_lintang = _lintang_aman(0.0, batas, halang)
	var h := alur.hilir(s)
	perahu.tempatkan(alur.posisi(s, sasaran_lintang), atan2(h.x, h.z))
	perahu.kebal = 1.5
	waktu_diam = 0.0
	waktu_mundur = 0.0
	waktu_condong = 0.0

func kendali(dt: float, bahaya: Array[Dictionary], s_pemain: float, s_akhir: float) -> Vector2:
	perbarui_posisi()
	_awasi_kemajuan(dt, bahaya)
	goyang += dt * 0.35
	var laju := maxf(perahu.laju_maju(), 0.0)
	if _lepas_dari_macet(dt, laju):
		return Vector2(0.0, 1.0)
	var depan := s + LIHAT_DEPAN + laju * 0.7
	var w := alur.lebar_di(depan)
	var batas := w / 2.0 - 3.2
	var mau := lajur * w * 0.5 + sin(goyang) * 1.4
	if waktu_condong > 0.0:
		mau = condong * batas * 0.7
	var halang: Array[Vector3] = []
	for h in bahaya:
		var ds := float(h["s"]) - s
		if ds < -2.0 or ds > LIHAT_DEPAN + laju * 1.4:
			continue
		halang.append(Vector3(float(h["l"]), float(h["r"]) + 2.0 + (1.0 - berani) * 1.2, ds))
	sasaran_lintang = lerpf(sasaran_lintang, _lintang_aman(mau, batas, halang), 1.0 - exp(-3.0 * dt))
	var tuju := alur.posisi(s + LIHAT_LEPAS if waktu_condong > 0.0 else depan, sasaran_lintang)
	var beda := s_pemain - s
	var karet := clampf(beda / 70.0, -0.12, 0.1)
	var laju_mau := Perahu.laju_maks() * clampf(faktor + karet, 0.62, 0.99)
	if selesai or s >= s_akhir:
		selesai = true
		laju_mau = 2.5
	if perahu.lambung < 35.0:
		laju_mau *= 0.85
	return perahu.arah_ke(tuju, laju_mau)

func mau_turbo() -> bool:
	return randf() < JalurEkspedisi.angka("tenaga_lawan")
