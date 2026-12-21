class_name KuisBalap
extends Node

signal skor_berubah

const POSISI_GERBANG := [0.24, 0.55, 0.82]
const PELUANG_RIVAL := 0.55

var trek: TrackBuilder
var race: RaceManager
var kart: KartController
var bank: Dictionary = {}
var antrean: Array = []
var gerbang: Array[GerbangKuis] = []
var panel: PanelKuis
var dilewati: Dictionary = {}
var idx_lalu: Dictionary = {}
var benar := 0
var salah := 0
var nomor := 0

func siapkan(t: TrackBuilder, r: RaceManager, pemain: KartController, data: Dictionary) -> void:
	trek = t
	race = r
	kart = pemain
	bank = data
	for i in POSISI_GERBANG.size():
		var g := GerbangKuis.new()
		g.indeks = int(trek.jumlah * POSISI_GERBANG[i])
		add_child(g)
		var maju := trek.teruskan(g.indeks)
		g.bangun(trek.titik[g.indeks], Vector3(maju.x, 0, maju.z).normalized(), TrackBuilder.LEBAR, i + 1)
		gerbang.append(g)
	panel = PanelKuis.new()
	add_child(panel)
	panel.dijawab.connect(_saat_dijawab)

func judul() -> String:
	return str(bank.get("judul", "Kuis"))

func total() -> int:
	return benar + salah

func _ambil_soal() -> Dictionary:
	if antrean.is_empty():
		antrean = (bank.get("soal", []) as Array).duplicate()
		antrean.shuffle()
	if antrean.is_empty():
		return {}
	return antrean.pop_back()

func _melewati(lama: int, baru: int, titik: int) -> bool:
	if lama == baru:
		return false
	if baru > lama:
		return lama < titik and baru >= titik
	return lama < titik or baru >= titik

func _physics_process(_dt: float) -> void:
	if race == null or race.tahap != RaceManager.Tahap.BERJALAN:
		return
	for p in race.pembalap:
		if p.selesai:
			continue
		var lama: int = idx_lalu.get(p, p.idx)
		idx_lalu[p] = p.idx
		if absf(p.idx - lama) > trek.jumlah / 3:
			continue
		for i in gerbang.size():
			var g := gerbang[i]
			if not _melewati(lama, p.idx, g.indeks):
				continue
			var kunci := "%d:%d:%d" % [p.kart.get_instance_id(), p.putaran, i]
			if dilewati.has(kunci):
				continue
			dilewati[kunci] = true
			if p.kart == kart:
				g.lewati()
				_tanya()
			elif randf() < PELUANG_RIVAL:
				p.kart.waktu_boost = maxf(p.kart.waktu_boost, 1.2)

func _tanya() -> void:
	var s := _ambil_soal()
	if s.is_empty():
		return
	nomor += 1
	panel.tampil(s, "%s  ·  Gerbang %d" % [judul(), nomor])

func _saat_dijawab(hasil: bool) -> void:
	if hasil:
		benar += 1
		kart.waktu_boost = maxf(kart.waktu_boost, 1.8)
		kart.kecepatan = maxf(kart.kecepatan, kart.stats.kecepatan_maks * 0.8)
		kart.reaksi("senang")
	else:
		salah += 1
		kart.kecepatan *= 0.55
		kart.reaksi("sedih")
	skor_berubah.emit()
