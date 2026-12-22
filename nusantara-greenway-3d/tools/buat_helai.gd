extends SceneTree

const N := 256

var terang := PackedFloat32Array()
var rona := PackedFloat32Array()
var acak := RandomNumberGenerator.new()

func _process(_dt: float) -> bool:
	_buat("daun", 90210, 620, 0.16, Vector2(10.0, 15.0), Vector2(0.34, 0.46), 0.3, 0.42, 0.4)
	_buat("rumput", 5150, 2400, 0.12, Vector2(9.0, 19.0), Vector2(0.085, 0.13), 0.22, 0.5, 0.34)
	return true

func _buat(nama: String, benih: int, jumlah: int, dasar: float, panjang_antara: Vector2, lebar_antara: Vector2, nada: float, rentang: float, bayang: float) -> void:
	acak.seed = benih
	terang.resize(N * N)
	rona.resize(N * N)
	terang.fill(dasar)
	rona.fill(0.4)
	for k in jumlah:
		var t := float(k) / float(jumlah)
		var pusat := Vector2(acak.randf(), acak.randf()) * N
		var sudut := acak.randf() * TAU
		var panjang := acak.randf_range(panjang_antara.x, panjang_antara.y)
		var lebar := panjang * acak.randf_range(lebar_antara.x, lebar_antara.y)
		_bayang(pusat + Vector2(0.4, 1.0) + Vector2(1.1, 1.6) * minf(lebar / 5.0, 1.0), sudut, panjang * 1.1, lebar * 1.25 + 0.4, bayang)
		_helai(pusat, sudut, panjang, lebar, nada + rentang * t + acak.randf_range(-0.07, 0.16), acak.randf())
	var data := PackedByteArray()
	data.resize(N * N * 2)
	var jumlah_terang := 0.0
	for i in N * N:
		data[i * 2] = int(clampf(terang[i], 0.0, 1.0) * 255.0)
		data[i * 2 + 1] = int(clampf(rona[i], 0.0, 1.0) * 255.0)
		jumlah_terang += terang[i]
	var gambar := Image.create_from_data(N, N, false, Image.FORMAT_RG8, data)
	var args := OS.get_cmdline_user_args()
	if args.size() > 0:
		var lihat := gambar.duplicate() as Image
		lihat.convert(Image.FORMAT_RGB8)
		lihat.save_png(args[0].path_join(nama + ".png"))
	gambar.generate_mipmaps()
	var tujuan := "res://assets/bahan/%s.res" % nama
	var galat := ResourceSaver.save(ImageTexture.create_from_image(gambar), tujuan, ResourceSaver.FLAG_COMPRESS)
	print("HELAI ", nama, " galat ", galat, " ukuran ", FileAccess.get_file_as_bytes(tujuan).size(), " rata ", jumlah_terang / float(N * N))

func _tiap(pusat: Vector2, sudut: float, panjang: float, lebar: float, isi: Callable) -> void:
	var u := Vector2(cos(sudut), sin(sudut))
	var v := Vector2(-u.y, u.x)
	var r := int(ceil(panjang)) + 1
	for dy in range(-r, r + 1):
		for dx in range(-r, r + 1):
			var p := Vector2(floorf(pusat.x) + dx, floorf(pusat.y) + dy)
			var d := p + Vector2(0.5, 0.5) - pusat
			var a := d.dot(u) / panjang
			var b := d.dot(v)
			if absf(a) >= 1.0 or absf(b) > lebar + 1.0:
				continue
			var w := lebar * pow(1.0 - absf(a), 0.62) * (1.0 - 0.25 * a)
			var tutup := clampf(w - absf(b) + 0.5, 0.0, 1.0)
			if tutup > 0.0:
				isi.call(posmod(int(p.y), N) * N + posmod(int(p.x), N), a, b / maxf(w, 0.5), tutup)

func _bayang(pusat: Vector2, sudut: float, panjang: float, lebar: float, pekat: float) -> void:
	_tiap(pusat, sudut, panjang, lebar, func(i: int, _a: float, b: float, tutup: float) -> void:
		terang[i] *= 1.0 - pekat * tutup * (1.0 - 0.6 * absf(b)))

func _helai(pusat: Vector2, sudut: float, panjang: float, lebar: float, nada: float, warna: float) -> void:
	_tiap(pusat, sudut, panjang, lebar, func(i: int, a: float, b: float, tutup: float) -> void:
		var t := nada * (0.94 + 0.12 * a) * (1.0 if b > 0.0 else 0.84) * (1.0 - 0.22 * absf(b))
		t += 0.1 * clampf(1.0 - absf(b) * 6.0, 0.0, 1.0)
		terang[i] = lerpf(terang[i], t, tutup)
		rona[i] = lerpf(rona[i], warna, tutup))
