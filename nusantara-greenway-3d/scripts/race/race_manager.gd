class_name RaceManager
extends Node

signal hitung_mundur(angka: int)
signal balapan_mulai
signal pemain_selesai
signal balapan_selesai
signal posisi_berubah(p: Pembalap, lama: int, baru: int)

enum Tahap { MENUNGGU, HITUNG_MUNDUR, BERJALAN, SELESAI }

class Pembalap:
	var kart: KartController
	var nama := ""
	var sheet := ""
	var idx := 0
	var maks_idx := 0
	var putaran := 0
	var selesai := false
	var waktu_selesai := 0.0
	var posisi := 1
	var posisi_stabil := 1
	var tahan_posisi := 0.0
	var terbaik := 0.0
	var awal_putaran := 0.0
	var daftar_putaran: Array[float] = []

	func skor(jumlah: int) -> float:
		return float(putaran * jumlah + idx)

var trek: TrackBuilder
var pembalap: Array[Pembalap] = []
var tahap := Tahap.MENUNGGU
var jumlah_putaran := 3
var waktu := 0.0
var sisa_hitung := 0.0
var angka_terakhir := -1
var urutan_selesai: Array[Pembalap] = []

func siapkan(t: TrackBuilder, putaran := 3) -> void:
	trek = t
	jumlah_putaran = putaran

func tambah(kart: KartController, nama: String, sheet: String, indeks_awal: int) -> Pembalap:
	var p := Pembalap.new()
	p.kart = kart
	p.nama = nama
	p.sheet = sheet
	p.idx = indeks_awal
	p.maks_idx = indeks_awal
	pembalap.append(p)
	return p

func mulai_hitung_mundur(detik := 3.0) -> void:
	tahap = Tahap.HITUNG_MUNDUR
	sisa_hitung = detik + 0.99
	angka_terakhir = -1
	for p in pembalap:
		p.kart.terkunci = true

func pemain() -> Pembalap:
	return pembalap[0]

func _physics_process(dt: float) -> void:
	if tahap == Tahap.HITUNG_MUNDUR:
		sisa_hitung -= dt
		var angka := int(floor(sisa_hitung))
		if angka != angka_terakhir and angka >= 1:
			angka_terakhir = angka
			hitung_mundur.emit(angka)
		if sisa_hitung <= 0.0:
			tahap = Tahap.BERJALAN
			waktu = 0.0
			for p in pembalap:
				p.kart.terkunci = false
				p.awal_putaran = 0.0
			balapan_mulai.emit()
	elif tahap == Tahap.BERJALAN:
		waktu += dt
		_perbarui_kemajuan()
		_urutkan()
		_pantau_posisi(dt)
		_cek_selesai()

func _perbarui_kemajuan() -> void:
	for p in pembalap:
		if p.selesai:
			continue
		var baru := trek.indeks_terdekat(p.kart.global_position, posmod(p.idx - 10, trek.jumlah), 80)
		if baru < p.idx - trek.jumlah / 2:
			if p.maks_idx > int(trek.jumlah * 0.85):
				p.putaran += 1
				var lap := waktu - p.awal_putaran
				p.daftar_putaran.append(lap)
				if p.terbaik == 0.0 or lap < p.terbaik:
					p.terbaik = lap
				p.awal_putaran = waktu
				p.maks_idx = 0
		elif baru > p.idx + trek.jumlah / 2:
			baru = p.idx
		p.idx = baru
		p.maks_idx = maxi(p.maks_idx, baru)
		if p.putaran >= jumlah_putaran:
			p.selesai = true
			p.waktu_selesai = waktu
			urutan_selesai.append(p)
			if p == pemain():
				pemain_selesai.emit()
			elif urutan_selesai.size() == 1:
				p.kart.reaksi("menang")

func _urutkan() -> void:
	var urut := pembalap.duplicate()
	urut.sort_custom(func(a: Pembalap, b: Pembalap) -> bool:
		if a.selesai and b.selesai:
			return a.waktu_selesai < b.waktu_selesai
		if a.selesai != b.selesai:
			return a.selesai
		return a.skor(trek.jumlah) > b.skor(trek.jumlah))
	for i in urut.size():
		urut[i].posisi = i + 1
		if tahap != Tahap.BERJALAN or waktu < 0.1:
			urut[i].posisi_stabil = i + 1

func _pantau_posisi(dt: float) -> void:
	for p in pembalap:
		if p.posisi == p.posisi_stabil or p.selesai:
			p.tahan_posisi = 0.0
			continue
		p.tahan_posisi += dt
		if p.tahan_posisi > 0.5:
			var lama := p.posisi_stabil
			p.posisi_stabil = p.posisi
			p.tahan_posisi = 0.0
			if waktu > 2.0:
				posisi_berubah.emit(p, lama, p.posisi)

func urutan() -> Array:
	var urut := pembalap.duplicate()
	urut.sort_custom(func(a: Pembalap, b: Pembalap) -> bool: return a.posisi < b.posisi)
	return urut

func _cek_selesai() -> void:
	if tahap != Tahap.BERJALAN:
		return
	if pemain().selesai and (urutan_selesai.size() == pembalap.size() or waktu > pemain().waktu_selesai + 20.0):
		tahap = Tahap.SELESAI
		for p in pembalap:
			if not p.selesai:
				p.waktu_selesai = waktu
		balapan_selesai.emit()
