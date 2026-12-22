class_name BotPerahu
extends RefCounted

const LIHAT_DEPAN := 14.0
const PELUANG_TURBO := 0.55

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

func kendali(dt: float, bahaya: Array[Dictionary], s_pemain: float, s_akhir: float) -> Vector2:
	perbarui_posisi()
	goyang += dt * 0.35
	var laju := maxf(perahu.laju_maju(), 0.0)
	var depan := s + LIHAT_DEPAN + laju * 0.7
	var w := alur.lebar_di(depan)
	var batas := w / 2.0 - 3.2
	var mau := lajur * w * 0.5 + sin(goyang) * 1.4
	for h in bahaya:
		var ds := float(h["s"]) - s
		if ds < -2.0 or ds > LIHAT_DEPAN + laju * 1.4:
			continue
		var r := float(h["r"]) + 2.0 + (1.0 - berani) * 1.2
		var hl := float(h["l"])
		if absf(mau - hl) < r:
			var kiri := hl - r
			var kanan := hl + r
			mau = kiri if absf(mau - kiri) < absf(mau - kanan) and kiri > -batas else kanan
			if mau > batas:
				mau = kiri
	sasaran_lintang = lerpf(sasaran_lintang, clampf(mau, -batas, batas), 1.0 - exp(-3.0 * dt))
	var tuju := alur.posisi(depan, sasaran_lintang)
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
	return randf() < PELUANG_TURBO
