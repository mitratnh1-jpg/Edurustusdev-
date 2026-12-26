class_name GerakHalus
extends RefCounted

const LONCAT := 3.0

var isi: Array[Dictionary] = []

func daftar(n: Node3D) -> void:
	isi.append({"n": n, "lalu": n.transform, "kini": n.transform, "tampak": false})

func pulih() -> void:
	for d in isi:
		if d["tampak"]:
			(d["n"] as Node3D).transform = d["kini"]

func rekam() -> void:
	for d in isi:
		var n: Node3D = d["n"]
		var t := n.transform
		var tampak := n.visible
		var sambung: bool = tampak and d["tampak"] and t.origin.distance_squared_to((d["kini"] as Transform3D).origin) < LONCAT * LONCAT
		d["lalu"] = d["kini"] if sambung else t
		d["kini"] = t
		d["tampak"] = tampak

func tampil(f: float) -> void:
	for d in isi:
		if d["tampak"] and d["lalu"] != d["kini"]:
			(d["n"] as Node3D).transform = (d["lalu"] as Transform3D).interpolate_with(d["kini"], f)
