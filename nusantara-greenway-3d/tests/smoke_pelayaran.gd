extends SceneTree

const Alat := preload("res://tests/alat_soal.gd")

const TANGGA := [Vector3(0, KapalPinisi.DEK_Y - 0.4, 0.3), Vector3(0, 0.5, -5.4), Vector3(1.95, 0.5, -5.2), Vector3(1.95, 0.5, 2.6), Vector3(1.95, 0.5, -5.2), Vector3(0, 0.5, -5.5), Vector3(0, KapalPinisi.DEK_Y, 2.4), Vector3(2.3, KapalPinisi.DEK_Y, 2.0), Vector3(2.3, KapalPinisi.DEK_Y, -4.4), Vector3(1.1, KapalPinisi.DEK_Y, -6.6), Vector3(0, KapalPinisi.DEK_Y, -8.3), Vector3(0.6, KapalPinisi.DEK_Y, -9.6)]

var main: Node3D
var frame := 0
var gagal := 0
var tahap := 0
var waktu := 0.0
var langkah := 0
var lokal_awal := Vector3.ZERO
var kena_karang := false
var lambung_turun := false
var badai_gelap := false
var dipilih := -1
var tangga_beres := false
var awak_awal := Vector3.ZERO
var awak_jauh := 0.0
var awak_ayun := 0.0
var awak_nabrak := 0
var guncang_badai := 0.0

var soal_badai := 0
var peti_puncak := 0.0
var lewat_awal := 0
var laju_puncak := 0.0

func _initialize() -> void:
	for jalur: String in [Petualangan.BERKAS, Petualangan.BERKAS_CADANGAN]:
		if FileAccess.file_exists(jalur):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(jalur))
	main = (load("res://scenes/main/main.tscn") as PackedScene).instantiate()
	root.add_child(main)

func cek(kondisi: bool, nama: String) -> void:
	print(("LULUS " if kondisi else "GAGAL ") + nama)
	if not kondisi:
		gagal += 1

func _ke(v: Pelayaran, lokal: Vector3) -> void:
	main.karakter.tempatkan(v.kapal.titik(lokal + Vector3.UP * 0.15), main.karakter.hadap)

func _jalan(d: Vector3) -> void:
	var yaw: float = main.karakter.yaw_kamera
	main.layar.stik_arah = Vector2(d.dot(Vector3(cos(yaw), 0, -sin(yaw))), -d.dot(Vector3(-sin(yaw), 0, -cos(yaw))))

func _aksi() -> void:
	main.layar.aksi_ditekan.emit()

func _jawab_benar(v: Pelayaran) -> bool:
	if v.panel.visible and v.panel.aktif:
		v.panel._pilih(int(v.panel.soal["benar"]))
		v.panel._lanjut()
		return true
	return false

func _paksa_soal(v: Pelayaran, jumlah: int) -> void:
	for s: Dictionary in v.bank["soal"]:
		if (s["pilihan"] as Array).size() == jumlah:
			v.antrean.append(s)
			return

func _salah_dulu(v: Pelayaran) -> void:
	var b := int(v.panel.soal["benar"])
	var n: int = (v.panel.soal["pilihan"] as Array).size()
	v.panel._pilih((b + 1) % n)
	cek(v.panel.visible and v.panel.aktif and v.panel.salah_kali == 1, "jawaban salah tidak membuka jawaban, murid boleh mencoba lagi")
	cek(v.panel.tombol[(b + 1) % n].disabled and not v.panel.label_balikan.text.contains(str(v.panel.soal["pilihan"][b])), "pilihan salah dicoret dan jawaban benar tidak dibocorkan")
	Alat.tuntaskan_bantuan(v.panel)
	cek(v.panel.tahap == "utama", "setelah bantuan, soal utama terbuka lagi")

func _physics_process(dt: float) -> bool:
	frame += 1
	if frame == 5:
		main.rintangan_aktif = false
		main.mulai_balapan("rutu")
	if frame == 30:
		main.mulai_petualangan()
	var v: Pelayaran = main.pelayaran
	var p: PulauMisteri = main.lingkungan.pulau
	if tahap > 2 and tahap < 20:
		_pantau_awak(v)
	if tahap == 0 and main.karakter != null and main.karakter.is_physics_processing() and not main.karakter.terkunci:
		main.jalur.pemain = null
		main.jalur.sudah_sampai = true
		main._mulai_balap_sungai()
		tahap = 1
		waktu = 0.0
		return false
	if tahap == 1:
		waktu += dt
		var b: BalapSungai = main.balap_sungai
		if b.tahap == "hitung" and waktu > 1.0:
			main._mulai_babak_laut()
			tahap = 2
			waktu = 0.0
		return false
	if tahap == 2:
		waktu += dt
		if waktu < 1.5:
			return false
		var jarak := Jembatan.jarak_laut(p.pusat.x, p.pusat.z) - PulauMisteri.JARI
		cek(jarak > 1500.0, "Pulau Misteri jauh di seberang laut (%.0f m dari pantai)" % jarak)
		cek(v.tahap == "jelajah", "babak pelayaran dimulai (%s)" % v.tahap)
		var tidak_utuh := 0
		for kunci: String in v.awak:
			if (v.awak[kunci]["tubuh"] as Warga).tubuh.paha.size() != 2 or (v.awak[kunci]["tubuh"] as Warga).wajah.muka.size() < 6:
				tidak_utuh += 1
		cek(tidak_utuh == 0, "tiap awak punya dua kaki yang bisa melangkah dan wajah yang bisa berubah")
		awak_awal = v.awak["sari"]["pos"]
		cek(v.kapal.di_atas_kapal(main.karakter.global_position), "murid naik ke dek kapal pinisi")
		cek(v.panjang > 1400.0, "rute kapal ke pulau panjang (%.0f m)" % v.panjang)
		cek(main.kamera_jalan.far >= 2000.0, "kamera bisa melihat pulau (far %.0f)" % main.kamera_jalan.far)
		cek(v.awak.size() == 3, "ada kapten dan dua awak kapal")
		cek(main.karakter.platform_floor_layers == 0, "kecepatan platform tidak dihitung ganda")
		cek(v.layar.panel_akhir.visible == false and v.ui.visible, "panel misi kapal tampil")
		lokal_awal = v.kapal.lokal(main.karakter.global_position)
		tahap = 3
		waktu = 0.0
		return false
	if tahap == 3:
		waktu += dt
		main.layar.stik_arah = Vector2(0, -1)
		if waktu > 1.5:
			main.layar.stik_arah = Vector2.ZERO
			var kini := v.kapal.lokal(main.karakter.global_position)
			cek(Vector2(kini.x - lokal_awal.x, kini.z - lokal_awal.z).length() > 3.0, "murid bisa berjalan di dek (%.1f m)" % Vector2(kini.x - lokal_awal.x, kini.z - lokal_awal.z).length())
			cek(v.jarak < 0.5, "kapal masih berlabuh sebelum navigasi")
			cek(v._awak_punya_tugas("kapten"), "kapten memberi tanda seru")
			_ke(v, Vector3(10.0, 2.0, 0.0))
			tahap = 4
			waktu = 0.0
		return false
	if tahap == 4:
		waktu += dt
		if waktu > 0.2:
			cek(v.kapal.di_atas_kapal(main.karakter.global_position), "murid yang jatuh ke laut dikembalikan ke dek")
			_ke(v, KapalPinisi.MEJA_PETA + Vector3(0, 0, 1.2))
			tahap = 5
			waktu = 0.0
		return false
	if tahap == 5:
		waktu += dt
		if waktu < 0.2:
			return false
		cek(v._pilihan_aksi()[1] == "navigasi", "tombol BUKA PETA muncul di meja kapten")
		_paksa_soal(v, 4)
		_aksi()
		cek(v.panel.visible and v.panel.aktif, "soal guru muncul")
		_salah_dulu(v)
		_jawab_benar(v)
		cek(v.panel_arah.visible, "peta kompas 8 arah terbuka")
		var benar := v.arah_pulau()
		v._pilih_arah((benar + 4) % 8)
		var tb := v.panel_arah.find_child("Arah%d" % ((benar + 4) % 8), true, false) as Button
		cek(v.panel_arah.visible and tb.disabled, "arah salah dicoret, murid mencoba lagi")
		var d := p.pusat - v.kapal.titik(Vector3.ZERO)
		var sudut := rad_to_deg(atan2(d.x, -d.z))
		cek(absf(wrapf(sudut - benar * 45.0, -180.0, 180.0)) <= 22.6, "arah benar sesuai letak pulau (%s, %.0f°)" % [Pelayaran.ARAH[benar], sudut])
		v._pilih_arah(benar)
		cek(v.tugas["navigasi"] and not v.panel_arah.visible, "navigasi selesai")
		tahap = 6
		waktu = 0.0
		return false
	if tahap == 6:
		waktu += dt
		if waktu > 3.0:
			cek(v.laju < 0.01 and v.jarak < 0.01 and v._pilihan_aksi()[1] != "pegang", "kapal tetap bersauh sebelum layar terkembang dan muatan rapi (%.1f m/s)" % v.laju)
			tahap = 7
			waktu = 0.0
		return false
	if tahap == 7:
		waktu += dt
		if waktu > 3.0:
			cek(v._laju_sasaran() == 0.0 and not v.siap_berlayar(), "kapal menunggu sampai layar dan muatan beres")
			langkah = 0
			tahap = 8
			waktu = 0.0
		return false
	if tahap == 8:
		waktu += dt
		if waktu < 0.15:
			return false
		waktu = 0.0
		if langkah == 0 and not tangga_beres:
			_ke(v, Vector3(0, KapalPinisi.DEK_Y, 2.6))
			tahap = 80
			langkah = 0
			return false
		if langkah < 3:
			_ke(v, Pelayaran.TALI[langkah])
			tahap = 9
			return false
		cek(v._jumlah_layar() == 3, "tiga tali layar ditarik")
		cek(v.kapal.naik_layar[0] > 0.9 and v.kapal.naik_layar[3] > 0.9, "layar terkembang")
		cek(v._laju_sasaran() == 0.0 and v.jarak < 0.01, "layar terkembang saja belum cukup, soal muatan harus dijawab")
		langkah = 0
		tahap = 10
		return false
	if tahap == 80:
		waktu += dt
		var t: Vector3 = TANGGA[langkah]
		var kl := v.kapal.lokal(main.karakter.global_position)
		var arah_d := v.kapal.kini.basis * Vector3(t.x - kl.x, 0, t.z - kl.z)
		_jalan(arah_d.normalized())
		if Vector2(t.x - kl.x, t.z - kl.z).length() < 0.35 and absf(kl.y - t.y) < 0.5:
			langkah += 1
			waktu = 0.0
		if langkah >= TANGGA.size() or waktu > 6.0:
			cek(langkah >= TANGGA.size(), "murid berjalan turun tangga ke peti, naik lagi, lalu masuk ruang kapten (titik %d/%d, %s)" % [langkah, TANGGA.size(), kl])
			main.layar.stik_arah = Vector2.ZERO
			tangga_beres = true
			langkah = 0
			tahap = 8
			waktu = 0.0
		return false
	if tahap == 9:
		waktu += dt
		if waktu < 0.15:
			return false
		cek(v._pilihan_aksi()[0] == "TARIK TALI", "tombol TARIK TALI di tiang tali %d" % (langkah + 1))
		if langkah == 0:
			_paksa_soal(v, 2)
		_aksi()
		if langkah == 0:
			v.panel._pilih(1 - int(v.panel.soal["benar"]))
			cek(v.panel.aktif and v.panel.salah_kali == 1, "soal Benar/Salah juga bisa dicoba lagi")
			Alat.tuntaskan_bantuan(v.panel)
		_jawab_benar(v)
		langkah += 1
		tahap = 8
		waktu = 0.0
		return false
	if tahap == 10:
		waktu += dt
		if waktu < 0.15:
			return false
		waktu = 0.0
		if int(v.tugas["muatan"]) >= 3:
			cek(v.tumpukan == 3, "tiga peti tersusun di rak")
			_ke(v, Vector3(1.4, KapalPinisi.DEK_Y, 9.0))
			tahap = 130
			waktu = 0.0
			return false
		var benar := int(v.soal_muatan["benar"])
		var pilih := benar if langkah > 0 else (benar + 1) % (v.soal_muatan["pilihan"] as Array).size()
		dipilih = pilih
		_ke(v, Pelayaran.PETI[pilih])
		tahap = 11
		return false
	if tahap == 11:
		waktu += dt
		if waktu < 0.15:
			return false
		cek(str(v._pilihan_aksi()[0]).begins_with("ANGKAT PETI"), "tombol ANGKAT PETI di palka")
		_aksi()
		cek(v.bawaan == dipilih, "peti terdekat yang diangkat (%d)" % v.bawaan)
		_ke(v, Pelayaran.RAK + Vector3(0, 0, 1.2))
		tahap = 12
		waktu = 0.0
		return false
	if tahap == 12:
		if waktu == 0.0:
			peti_puncak = -INF
			main.karakter.minta_lompat = true
		waktu += dt
		var pegang := v.bawaan
		peti_puncak = maxf(peti_puncak, (v.kapal.visual.global_transform.affine_inverse() * v.peti_node[pegang].global_position).y + Pelayaran.TINGGI_PETI)
		if waktu < 0.9:
			return false
		cek(peti_puncak < KapalPinisi.BALOK_PALKA - 0.1, "peti yang dibawa tidak menembus langit-langit palka, juga saat melompat (puncak %.2f, balok %.2f)" % [peti_puncak, KapalPinisi.BALOK_PALKA])
		cek(v.peti_node[pegang].global_position.distance_to(main.karakter.global_position) < 3.0, "peti terbawa di atas kepala murid")
		_aksi()
		if langkah == 0:
			cek(v.panel.visible and v.panel.hanya_bantuan and int(v.tugas["muatan"]) == 0, "peti salah membuka bantuan belajar")
			Alat.tuntaskan_bantuan(v.panel)
			cek(not v.panel.visible and not paused and not v.pemain.terkunci and v.salah_muatan == 1, "setelah bantuan, murid kembali memilih peti")
		langkah += 1
		tahap = 10
		waktu = 0.0
		return false
	if tahap == 130:
		waktu += dt
		if waktu > 3.0:
			cek(v.laju > 1.0 and v.jarak > 1.0, "kapal berlayar setelah layar terkembang dan semua soal terjawab (%.1f m/s)" % v.laju)
			var lk := v.kapal.lokal(main.karakter.global_position)
			cek(lk.distance_to(Vector3(1.4, KapalPinisi.DEK_Y, 9.0)) < 0.6, "murid ikut bergerak bersama kapal (%s)" % lk)
			tahap = 13
		return false
	if tahap == 13:
		for i in 3:
			_ke(v, Pelayaran.TANDA[i])
			v._saat_aksi()
			_jawab_benar(v)
		cek(v.tugas["tanda"] == [true, true, true], "tiga kerang bercahaya memberi angka sandi")
		_ke(v, Pelayaran.PETI_RAHASIA + Vector3(0, 0, 1.2))
		tahap = 14
		waktu = 0.0
		return false
	if tahap == 14:
		waktu += dt
		if waktu < 0.2:
			return false
		_aksi()
		cek(v.panel_sandi.visible, "peti bersandi bisa dibuka")
		v._coba_sandi()
		cek(v.panel_sandi.visible and not v.tugas["rahasia"], "sandi salah tidak membuka peti")
		for i in 3:
			v.isi_sandi[i] = v.sandi[i]
		v._coba_sandi()
		cek(v.tugas["rahasia"] and v.petualangan.artefak.has("petunjuk_pulau"), "peti rahasia memberi Petunjuk Pulau")
		v.jarak = v.panjang * Pelayaran.MULAI_BADAI + 3.0
		tahap = 15
		waktu = 0.0
		return false
	if tahap == 15:
		waktu += dt
		if v.tahap == "badai" and waktu > 3.5:
			cek(v.hujan != null and v.hujan.emitting, "hujan turun saat badai")
			cek(v.amp > 0.8, "ombak membesar saat badai (%.2f)" % v.amp)
			cek(v._pilihan_aksi()[1] != "kemudi", "kemudi baru bisa dipegang setelah palka dan layar aman")
			_ke(v, Pelayaran.LUBANG + Vector3(0, 0, 0.8))
			tahap = 16
			waktu = 0.0
		elif waktu > 8.0:
			cek(false, "badai dimulai di tengah pelayaran (%s)" % v.tahap)
			tahap = 99
		return false
	if tahap == 16:
		waktu += dt
		if waktu < 0.2:
			return false
		cek(v._pilihan_aksi()[1] == "palka", "tombol TUTUP PALKA saat badai")
		_aksi()
		_jawab_benar(v)
		cek(v.tutup_palka.visible and not v.tutup_tabrak.disabled, "palka tertutup")
		_ke(v, Pelayaran.AWAK["sari"]["pos"] + Vector3(1.0, 0, 0))
		tahap = 17
		waktu = 0.0
		return false
	if tahap == 17:
		waktu += dt
		if waktu < 0.2:
			return false
		cek((v.awak["sari"]["pos"] as Vector3).distance_to(Pelayaran.AWAK["sari"]["pos"]) < 0.2, "Awak Sari kembali ke posnya saat badai")
		cek(v._pilihan_aksi()[1] == "gulung", "tombol GULUNG LAYAR saat badai")
		_aksi()
		_jawab_benar(v)
		_ke(v, KapalPinisi.KEMUDI + Vector3(0, 0, -0.85))
		tahap = 18
		waktu = 0.0
		return false
	if tahap == 18:
		waktu += dt
		if waktu < 0.2:
			return false
		cek(v._pilihan_aksi()[1] == "kemudi", "tombol PEGANG KEMUDI")
		_aksi()
		cek(v.tahap == "kemudi" and v.karang.size() >= 5, "tantangan kemudi melewati karang (%d karang)" % v.karang.size())
		var lolos_diam := 0
		for posisi in range(-30, 31):
			var aman := true
			for k in v.karang:
				if absf(float(k["g"]) - posisi) > JalurEkspedisi.angka("celah_karang") - Pelayaran.JARI_TABRAK:
					aman = false
			if aman:
				lolos_diam += 1
		cek(lolos_diam == 0, "diam di satu posisi tidak bisa melewati semua karang (%d posisi)" % lolos_diam)
		var jalur_uji := JalurEkspedisi.kini
		var lewat: float = float(v.karang[1]["d"]) + Pelayaran.LEWAT_KARANG
		var balik := []
		for j in 3:
			JalurEkspedisi.atur(j)
			v.jarak = lewat + 1.0
			v._ulang_karang()
			balik.append(v.jarak)
		cek(is_equal_approx(balik[0], lewat) and is_equal_approx(balik[1], v.kemudi_mulai) and is_equal_approx(balik[2], v.kemudi_mulai), "karang badai: Pemandu lanjut setelah deret terakhir, jalur lain dari awal badai")
		JalurEkspedisi.atur(jalur_uji)
		v.jarak = v.kemudi_mulai
		v.geser = 0.0
		for k in v.karang:
			k["kena"] = false
		tahap = 19
		waktu = 0.0
		return false
	if tahap == 19:
		waktu += dt
		if env_gelap(v):
			badai_gelap = true
		if v.panel.visible and v.panel.aktif:
			soal_badai += 1
			cek(v.sedang == "gelombang" and v.kemudi.dipegang, "pertanyaan muncul saat mengemudi di badai")
			_jawab_benar(v)
			cek(v.pemain.terkunci and v.tahap == "kemudi", "setelah menjawab, murid tetap memegang kemudi")
		var depan: Dictionary = {}
		for k in v.karang:
			if float(k["d"]) > v.jarak - 14.0:
				depan = k
				break
		var arah := 0.0
		if not depan.is_empty():
			var g := float(depan["g"])
			var tuju := g if kena_karang else -g
			arah = clampf((tuju - v.geser) * 0.4 - v.laju_geser * 0.15, -1.0, 1.0)
		main.layar.stik_arah = Vector2(arah, 0)
		if v.lambung < Pelayaran.LAMBUNG_PENUH:
			kena_karang = true
			lambung_turun = true
		if v.tahap == "jelajah" and v.tugas["kemudi"]:
			main.layar.stik_arah = Vector2.ZERO
			cek(lambung_turun, "menabrak karang mengurangi lambung")
			cek(soal_badai == Pelayaran.DERET_SOAL.size(), "dua pertanyaan di tengah badai (%d)" % soal_badai)
			cek(is_equal_approx(v.lambung, minf(100.0 - Pelayaran.RUSAK_KARANG * JalurEkspedisi.angka("rusak") + Pelayaran.TAMBAL * soal_badai, 100.0)), "murid berhasil melewati semua celah berikutnya (lambung %.0f)" % v.lambung)
			cek(v.kemudi.dipegang, "murid tetap menjadi nakhoda setelah badai")
			for n: String in ["terompet_badai", "ombak_hantam", "guntur", "derit_kayu", "karang", "fanfare"]:
				cek(int(main.suara.jumlah_bunyi.get(n, 0)) > 0, "suara badai: %s" % n)
			cek(badai_gelap, "langit gelap saat badai")
			cek(guncang_badai > 0.2, "kamera berguncang saat badai (%.2f)" % guncang_badai)
			cek(v._sudah("laut.kemudi") and Petualangan.muat().pernah("laut.kemudi"), "badai yang sudah dilewati tersimpan")
			cek(not v.tutup_palka.visible, "palka terbuka lagi setelah badai")
			cek(awak_jauh > 2.0 and awak_ayun > 0.3, "awak berjalan di dek (%.1f m, ayun kaki %.2f)" % [awak_jauh, awak_ayun])
			cek(awak_nabrak == 0, "jalur awak bebas dari tiang, meja, dan dinding (%d)" % awak_nabrak)
			cek(waktu < 150.0, "tantangan kemudi selesai dalam %.0f s" % waktu)
			var gd := v.kemudi.gerbang_depan()
			v.jarak = float(gd["d"]) - 45.0
			lewat_awal = v.kemudi.lewat
			tahap = 23
			waktu = 0.0
		elif waktu > 200.0:
			cek(false, "tantangan kemudi tidak selesai")
			tahap = 99
		return false
	if tahap == 23:
		waktu += dt
		if v.panel.visible and v.panel.aktif:
			_jawab_benar(v)
		var gd := v.kemudi.gerbang_depan()
		if not gd.is_empty():
			main.layar.stik_arah = Vector2(clampf((float(gd["g"]) - v.geser) * 0.4 - v.laju_geser * 0.15, -1.0, 1.0), 0)
		laju_puncak = maxf(laju_puncak, v.laju)
		if v.kemudi.lewat >= lewat_awal + 2 or waktu > 40.0:
			cek(v.kemudi.lewat >= lewat_awal + 2, "murid mengemudikan kapal melewati dua gerbang pelampung (%d) dalam %.0f s" % [v.kemudi.lewat, waktu])
			cek(laju_puncak > 14.0, "gerbang memberi angin buritan (%.1f m/s)" % laju_puncak)
			main.layar.stik_arah = Vector2.ZERO
			cek(v._pilihan_aksi()[1] == "lepas", "tombol LEPAS KEMUDI tersedia")
			_aksi()
			cek(not v.kemudi.dipegang and not v.pemain.terkunci and not main.layar.tanpa_lompat, "murid bisa melepas kemudi dan berjalan lagi")
			cek(v._pilihan_aksi()[1] == "pegang", "kemudi bisa dipegang lagi")
			_aksi()
			v.jarak = v.panjang - 3.0
			tahap = 20
			waktu = 0.0
		return false
	if tahap == 20:
		waktu += dt
		if v.tahap == "tiba" and main.layar.panel_akhir.visible:
			cek(main.petualangan.babak == "laut", "kemajuan tersimpan: babak laut selesai")
			cek(not Pelayaran.TANDA_BADAI.any(main.petualangan.pernah), "tanda badai dibersihkan supaya bab bisa diulang utuh")
			for a in ["kapal_navigasi", "kapal_layar", "kapal_muatan", "petunjuk_pulau"]:
				cek(main.petualangan.artefak.has(a), "artefak %s tersimpan" % a)
			main.layar.lanjut_ditekan.emit()
			tahap = 21
			waktu = 0.0
		elif waktu > 30.0:
			cek(false, "kapal tiba di pulau (%s, %.0f/%.0f)" % [v.tahap, v.jarak, v.panjang])
			tahap = 99
		return false
	if tahap == 21:
		waktu += dt
		if main.jelajah_pulau.aktif:
			var kp: Vector3 = main.karakter.global_position
			cek(kp.distance_to(p.turun) < 4.0, "murid turun di dermaga Pulau Misteri")
			cek(v.tahap == "mati" and not v.ombak.visible, "babak pelayaran dibersihkan")
			tahap = 22
			waktu = 0.0
		elif waktu > 5.0:
			cek(false, "Mystery Island dimulai setelah kapal tiba")
			tahap = 99
		return false
	if tahap == 22:
		waktu += dt
		if waktu > 1.0:
			cek(main.karakter.platform_floor_layers != 0, "platform karakter dipulihkan")
			tahap = 99
		return false
	if tahap == 99:
		DirAccess.remove_absolute(ProjectSettings.globalize_path(Petualangan.BERKAS))
		print("SELESAI gagal=%d" % gagal)
		quit()
	if frame > 60 * 60 * 8:
		cek(false, "batas waktu uji (tahap %d)" % tahap)
		print("SELESAI gagal=%d" % gagal)
		quit()
	return false

func _pantau_awak(v: Pelayaran) -> void:
	awak_jauh = maxf(awak_jauh, (v.awak["sari"]["pos"] as Vector3).distance_to(awak_awal))
	awak_ayun = maxf(awak_ayun, absf((v.awak["sari"]["tubuh"] as Warga).sudut_kaki[0]))
	guncang_badai = maxf(guncang_badai, main.kamera_jalan.guncang_kuat)
	if frame % 10 != 0:
		return
	for kunci: String in v.awak:
		var d: Vector3 = v.awak[kunci]["pos"]
		var q := PhysicsShapeQueryParameters3D.new()
		var b := SphereShape3D.new()
		b.radius = 0.22
		q.shape = b
		q.collision_mask = 1 << 5
		q.transform = Transform3D(Basis(), v.kapal.titik(d + Vector3.UP * 0.6))
		if not v.kapal.get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty():
			awak_nabrak += 1
			print("INFO %s tersangkut di %s" % [kunci, d])

func env_gelap(v: Pelayaran) -> bool:
	return v.badai_f > 0.9
