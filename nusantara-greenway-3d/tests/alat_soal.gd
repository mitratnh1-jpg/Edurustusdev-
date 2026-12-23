extends RefCounted

static func tuntaskan_bantuan(p: PanelKuis) -> void:
	for n in 12:
		if p.tahap_berikut != "":
			p._lanjut()
		elif p.tahap != "utama":
			p._pilih(int(p._isi_langkah()["benar"]))
		else:
			return
