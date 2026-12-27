class_name KuisBalap
extends Node

signal skor_berubah

const INDEKS_DERET := [185, 594, 846]
const GESER_KOTAK := [-4.6, 0.0, 4.6]
const JEDA_SIAPKAN := 0.6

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
var panel_lain: PanelKuis
var soal_lain: Dictionary = {}
var soal_kini: Dictionary = {}
var alih := AlihWaktu.new()

func siapkan(t: TrackBuilder, r: RaceManager, pemain: KartController, data: Dictionary) -> void:
	trek = t
	race = r
	kart = pemain
	bank = data
	for i in INDEKS_DERET.size():
		var idx: int = INDEKS_DERET[i]
		indeks_deret.append(idx)
		var isi: Array[KotakPertanyaan] = []
		for g: float in GESER_KOTAK:
			var k := KotakPertanyaan.new()
			add_child(k)
			k.global_position = trek.titik[idx] + trek.kanan(idx) * g
			isi.append(k)
		deret.append(isi)
	add_child(alih)
	panel = _buat_panel()
	panel_lain = _buat_panel()
	siapkan_berikut()

func _buat_panel() -> PanelKuis:
	var p := PanelKuis.new()
	p.teks_hadiah = Istilah.TENAGA + "."
	add_child(p)
	p.dijawab.connect(_saat_dijawab)
	return p

func _kepala(n: int) -> String:
	return "%s  ·  Kotak Pertanyaan %d" % [judul(), n]

func siapkan_berikut() -> void:
	if not soal_lain.is_empty() or panel_lain.visible:
		return
	soal_lain = _ambil_soal()
	panel_lain.siapkan_soal(soal_lain, _kepala(nomor + 1))

func judul() -> String:
	return str(bank.get("judul", "Kuis"))

func total() -> int:
	return benar + salah

func _ambil_soal() -> Dictionary:
	return BankSoal.ambil(antrean, bank)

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
				elif randf() < JalurEkspedisi.angka("tenaga_lawan"):
					p.kart.waktu_boost = maxf(p.kart.waktu_boost, 1.2)

func _tanya() -> void:
	if alih.sedang_melambat() or panel.visible:
		return
	soal_kini = soal_lain if not soal_lain.is_empty() else _ambil_soal()
	if soal_kini.is_empty():
		return
	if not soal_lain.is_empty():
		var p := panel
		panel = panel_lain
		panel_lain = p
		soal_lain = {}
	nomor += 1
	alih.melambat(_buka_kartu)

func _buka_kartu() -> void:
	panel.tampil(soal_kini, _kepala(nomor))
	get_tree().create_timer(JEDA_SIAPKAN).timeout.connect(siapkan_berikut)

func _saat_dijawab(hasil: bool) -> void:
	alih.melaju()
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
			hud.tampil_turbo(Istilah.BENAR_DIBANTU, Color("bbf7d0"), Istilah.SYARAT_TENAGA)
	skor_berubah.emit()
