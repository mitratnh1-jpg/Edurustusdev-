class_name KuisBalap
extends Node

signal skor_berubah

const POSISI_DERET := [0.28, 0.55, 0.82]
const GESER_KOTAK := [-4.6, 0.0, 4.6]
const PELUANG_RIVAL := 0.55

var trek: TrackBuilder
var race: RaceManager
var kart: KartController
var bank: Dictionary = {}
var antrean: Array = []
var deret: Array = []
var indeks_deret: Array[int] = []
var panel: PanelKuis
var dilewati: Dictionary = {}
var benar := 0
var salah := 0
var nomor := 0
var hud: RaceHud
var suara: AudioManager

func siapkan(t: TrackBuilder, r: RaceManager, pemain: KartController, data: Dictionary) -> void:
	trek = t
	race = r
	kart = pemain
	bank = data
	for i in POSISI_DERET.size():
		var idx := int(trek.jumlah * POSISI_DERET[i])
		indeks_deret.append(idx)
		var isi: Array[KotakPertanyaan] = []
		for g: float in GESER_KOTAK:
			var k := KotakPertanyaan.new()
			add_child(k)
			k.global_position = trek.titik[idx] + trek.kanan(idx) * g
			isi.append(k)
		deret.append(isi)
	panel = PanelKuis.new()
	panel.teks_hadiah = Istilah.TENAGA + "."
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

func jumlah_kotak() -> int:
	var n := 0
	for isi in deret:
		n += (isi as Array).size()
	return n

func _physics_process(_dt: float) -> void:
	if race == null or race.tahap != RaceManager.Tahap.BERJALAN:
		return
	for p in race.pembalap:
		if p.selesai:
			continue
		for i in deret.size():
			for k: KotakPertanyaan in deret[i]:
				if not k.kena(p.kart.global_position):
					continue
				k.ambil()
				if suara != null:
					if p.kart == kart:
						suara.bunyi("kotak_pecah", -4.0)
					else:
						suara.bunyi_3d("kotak_pecah", k.global_position, -6.0)
				if p.kart == kart:
					var kunci := "%d:%d" % [p.putaran, i]
					if dilewati.has(kunci):
						continue
					dilewati[kunci] = true
					_tanya()
				elif randf() < PELUANG_RIVAL:
					p.kart.waktu_boost = maxf(p.kart.waktu_boost, 1.2)

func _tanya() -> void:
	var s := _ambil_soal()
	if s.is_empty():
		return
	nomor += 1
	panel.tampil(s, "%s  ·  Kotak Pertanyaan %d" % [judul(), nomor])

func _saat_dijawab(hasil: bool) -> void:
	Petualangan.muat().catat_panel(panel)
	if panel.dilewati:
		skor_berubah.emit()
		return
	if hasil:
		benar += 1
		kart.waktu_boost = maxf(kart.waktu_boost, 2.4)
		kart.kecepatan = maxf(kart.kecepatan, kart.stats.boost_kecepatan * 0.9)
		kart.reaksi("senang")
		if hud != null:
			hud.tampil_turbo(Istilah.TENAGA_SERU, Color("fde047"))
	else:
		salah += 1
		kart.reaksi("senang")
		if hud != null:
			hud.tampil_turbo(Istilah.JAWABAN_TEPAT, Color("bbf7d0"))
	skor_berubah.emit()
