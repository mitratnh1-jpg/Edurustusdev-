(function () {
	const KUNCI = 'edu.greenway.ruang';
	const KODE = /^N[A-HJ-NP-Z2-9]{5}$/;
	const MISI = { balap: 'Balap Kart', candi: 'Jelajah Candi', sungai: 'Lomba Perahu', laut: 'Petualangan Kapal', pulau: 'Pulau Rahasia', gua: 'Gua Terlarang', perut: 'Perut Bumi', jantung: 'Jantung Bumi' };
	const BERHENTI = [4000, 4003, 4004, 4009, 4010, 4011, 4012, 4029];
	const BATAS_JAWAB = 15000;
	const DENYUT = 55000;
	const MAKS_SAMBUNG = 20;
	let isi = null;
	try { isi = JSON.parse(sessionStorage.getItem(KUNCI) || 'null'); } catch (e) {}
	if (!isi || !KODE.test(isi.kode) || !/^[a-z0-9]{16}$/.test(isi.pid) || typeof isi.nama !== 'string') return;
	isi.kelas = String(isi.kelas || '');
	isi.tamat = Array.isArray(isi.tamat) ? isi.tamat : [];
	const HALAMAN = '/ikut/?k=' + isi.kode;
	let ws = null, keadaan = null, tahap = 'sambung', soal = [], catatan = {}, misi = [];
	let tunda = 1000, gagal = 0, denyut = 0, jamSambung = 0, jamToast = 0, menunggu = null;
	let saatMulai = null, saatTahan = function () {}, saatHasil = function () {};
	const $ = function (id) { return document.getElementById(id); };
	function el(t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
	function simpan() { try { sessionStorage.setItem(KUNCI, JSON.stringify(isi)); } catch (e) {} }
	function sidik(t) { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
	function kirim(o) { if (!ws || ws.readyState !== 1) return false; ws.send(JSON.stringify(o)); return true; }

	function papan(d, wadah) {
		const daftar = el('ol', 'ruang-papan');
		(d.papan || []).forEach(function (b, i) {
			const li = el('li', d.diri && d.diri[0] === i + 1 ? 'saya' : '');
			li.appendChild(el('b', '', String(i + 1)));
			li.appendChild(el('span', 'nama', b[0]));
			li.appendChild(el('span', 'xp', b[1] + ' XP'));
			daftar.appendChild(li);
		});
		wadah.appendChild(daftar);
	}

	function peringkat(d) {
		if (!d.diri || !d.diri[0]) return;
		const t = $('ruang-kabar');
		t.textContent = '';
		t.appendChild(el('strong', '', 'Peringkat ' + d.diri[0] + ' dari ' + d.diri[1] + '  ·  ' + d.diri[2] + ' XP'));
		papan(d, t);
		t.classList.add('tampil');
		clearTimeout(jamToast);
		jamToast = setTimeout(function () { t.classList.remove('tampil'); }, 4500);
	}

	function layar(judul, teks, akhir, d) {
		$('ruang-judul').textContent = judul;
		$('ruang-teks').textContent = teks;
		const w = $('ruang-isi');
		w.textContent = '';
		if (d) papan(d, w);
		$('ruang-putar').hidden = !!akhir;
		$('ruang-lagi').hidden = !(akhir && akhir.lagi);
		$('ruang').hidden = false;
		saatTahan();
	}

	function tutupLayar() { $('ruang').hidden = true; saatTahan(); }

	function berhenti(judul, teks, lagi, d) {
		tahap = 'akhir';
		clearInterval(denyut);
		clearTimeout(jamSambung);
		if (ws) { const w = ws; ws = null; try { w.close(); } catch (e) {} }
		try { sessionStorage.removeItem(KUNCI); } catch (e) {}
		jawabGagal('Ruang sudah berakhir.', true);
		layar(judul, teks, { lagi: lagi }, d);
	}

	function jawabGagal(pesan, mati) {
		if (!menunggu) return;
		clearTimeout(menunggu.jam);
		const id = menunggu.q;
		menunggu = null;
		saatHasil({ id: id, gagal: true, mati: !!mati, pesan: pesan });
	}

	function susulkan() {
		if (tahap !== 'main') return;
		if (menunggu) kirim({ t: 'j', q: menunggu.q, i: menunggu.i, c: menunggu.c });
		isi.tamat.forEach(function (m) { if (keadaan.tamat.indexOf(m) < 0) kirim({ t: 'm', m: m }); });
		if (isi.tuntas && !keadaan.selesai) kirim({ t: 's' });
	}

	function terapkan(d) {
		keadaan = d;
		misi = d.misi || [];
		if (d.soal) {
			soal = d.soal;
			catatan = d.jawab || {};
		}
		if (d.st === 'tunggu') {
			tahap = 'tunggu';
			layar(d.judul || 'Ekspedisi Nusantara', 'Halo ' + d.nama + (d.kelas ? ' (' + d.kelas + ')' : '') + '. Tunggu, guru akan menekan Mulai. Misi: ' + misi.map(function (m) { return MISI[m] || m; }).join(', ') + '.');
			return;
		}
		tahap = d.st;
		if (d.st === 'jeda') layar('Guru menjeda permainan', 'Waktu semua murid ikut berhenti. Tunggu sebentar ya.');
		else tutupLayar();
		if (saatMulai) { const f = saatMulai; saatMulai = null; f(); }
		susulkan();
	}

	function terima(d) {
		if (d.t === 'sl') return terapkan(d);
		if (d.t === 'st') {
			if (!keadaan) return;
			keadaan.st = d.st;
			tahap = d.st;
			if (d.st === 'jeda') return layar('Guru menjeda permainan', 'Waktu semua murid ikut berhenti. Tunggu sebentar ya.');
			tutupLayar();
			return susulkan();
		}
		if (d.t === 'n') {
			catatan[d.q] = { kali: d.kali };
			if (d.tepat) { catatan[d.q].benar = d.benar; catatan[d.q].penjelasan = d.penjelasan || ''; }
			if (menunggu && menunggu.q === d.q) {
				clearTimeout(menunggu.jam);
				menunggu = null;
				saatHasil({ id: d.q, benar: d.tepat ? d.benar : -1, tepat: !!d.tepat, penjelasan: d.penjelasan || '', bantuan: d.bantuan || null, hasil: null });
			}
			return peringkat(d);
		}
		if (d.t === 'pp') return peringkat(d);
		if (d.t === 'tahan') return;
		if (d.t === 'end') {
			const r = d.diri || [0, 0, 0];
			return berhenti('Permainan selesai!', r[0] ? 'Kamu di peringkat ' + r[0] + ' dari ' + r[1] + ' dengan ' + r[2] + ' XP. Guru akan memeriksa nilaimu.' : 'Terima kasih sudah bermain.', false, d.papan ? d : null);
		}
		if (d.t === 'penuh') return berhenti('Ruang sudah penuh', 'Maksimal ' + d.cap + ' murid. Beri tahu guru.', true);
		if (d.t === 'kunci') return berhenti('Ruang dikunci guru', 'Minta guru membukanya sebentar, lalu coba lagi.', true);
		if (d.t === 'keluar') return berhenti('Kamu dikeluarkan dari ruang', 'Bicarakan dengan gurumu bila ini keliru.', false);
		if (d.t === 'pilih') return berhenti('Nama belum dikenal', 'Pilih kelas dan namamu dari daftar.', true);
		if (d.t === 'dipakai') return berhenti('Nama sedang dipakai', 'Nama itu masih dipakai di perangkat lain. Periksa namamu, atau tunggu 20 detik lalu coba lagi.', true);
	}

	function sambung() {
		clearTimeout(jamSambung);
		if (tahap === 'akhir' || (ws && ws.readyState < 2)) return;
		const w = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/ekspedisi/' + isi.kode);
		let buka = false;
		ws = w;
		w.onopen = function () {
			buka = true;
			w.send(JSON.stringify({ t: 'h', p: isi.pid, n: isi.nama, k: isi.kelas }));
			clearInterval(denyut);
			denyut = setInterval(function () { if (w.readyState === 1) w.send('ping'); }, DENYUT);
		};
		w.onmessage = function (e) {
			if (e.data === 'pong' || ws !== w) return;
			let d;
			try { d = JSON.parse(e.data); } catch (x) { return; }
			tunda = 1000;
			gagal = 0;
			$('ruang-putus').hidden = true;
			terima(d);
		};
		w.onclose = function (e) {
			if (ws !== w) return;
			ws = null;
			clearInterval(denyut);
			if (tahap === 'akhir') return;
			if (BERHENTI.indexOf(e.code) >= 0) return berhenti('Ruang sudah berakhir', 'Minta kode baru dari guru.', false);
			if (++gagal > MAKS_SAMBUNG || (!buka && !keadaan && gagal > 3)) return berhenti('Belum bisa terhubung', 'Kode mungkin sudah berakhir atau internet terputus. Periksa kode di layar guru, lalu coba lagi.', true);
			if (keadaan) $('ruang-putus').hidden = false;
			jamSambung = setTimeout(sambung, tunda + Math.random() * 1000);
			tunda = Math.min(tunda * 2, 15000);
		};
	}

	function siapkanBerkas(daftar) {
		if (!keadaan || tahap !== 'tunggu') return;
		daftar.reduce(function (p, a) { return p.then(function () { return fetch(a).then(function (r) { return r.arrayBuffer(); }); }); }, Promise.resolve()).catch(function () {});
	}

	window.gwRuang = {
		alamat: HALAMAN,
		siapkan: function (berkas, mulai, tahan, hasil) {
			saatTahan = tahan;
			saatHasil = hasil;
			saatMulai = mulai;
			$('ruang-keluar').addEventListener('click', function () { try { sessionStorage.removeItem(KUNCI); } catch (e) {} location.assign('/ikut/'); });
			$('ruang-lagi').addEventListener('click', function () { location.assign(HALAMAN); });
			document.addEventListener('visibilitychange', function () { if (!document.hidden && !ws) { tunda = 1000; sambung(); } });
			window.addEventListener('online', function () { if (!ws) { tunda = 1000; sambung(); } });
			layar('Menyambung ke ruang…', 'Sebentar ya.');
			sambung();
			const jam = setInterval(function () { if (tahap === 'sambung') return; clearInterval(jam); siapkanBerkas(berkas); }, 400);
		},
		tahan: function () { return !$('ruang').hidden; },
		tugas: function () {
			return JSON.stringify({
				judul: keadaan ? keadaan.judul : '',
				aturan: keadaan && keadaan.aturan || {},
				mati: tahap === 'akhir',
				hasil: null,
				soal: soal.map(function (s) {
					const j = catatan[s.id] || {};
					return Object.assign({ id: s.id, tanya: s.tanya, pilihan: s.pilihan, sudah: j.benar !== undefined }, j.benar !== undefined ? { benar: j.benar, penjelasan: j.penjelasan || '' } : {});
				})
			});
		},
		misi: function () { return JSON.stringify({ m: misi, k: isi.kode + sidik(isi.kelas + '|' + isi.nama), ruang: true }); },
		jawab: function (id, pilihan) {
			if (menunggu) clearTimeout(menunggu.jam);
			menunggu = { q: String(id), i: Number(pilihan), c: ((catatan[id] || {}).kali || 0) + 1 };
			(function jaga() {
				menunggu.jam = setTimeout(function () { if (tahap === 'jeda') jaga(); else jawabGagal('Sambungan ke ruang terputus. Tunggu sebentar lalu kirim lagi.', false); }, BATAS_JAWAB);
			})();
			if (tahap === 'akhir') return jawabGagal('Ruang sudah berakhir.', true);
			kirim({ t: 'j', q: menunggu.q, i: menunggu.i, c: menunggu.c });
		},
		misiTamat: function (bab) {
			if (isi.tamat.indexOf(bab) < 0) { isi.tamat.push(bab); simpan(); }
			kirim({ t: 'm', m: bab });
		},
		misiTuntas: function () {
			isi.tuntas = 1;
			simpan();
			isi.tamat.forEach(function (m) { if (keadaan && keadaan.tamat.indexOf(m) < 0) kirim({ t: 'm', m: m }); });
			kirim({ t: 's' });
		}
	};
})();
