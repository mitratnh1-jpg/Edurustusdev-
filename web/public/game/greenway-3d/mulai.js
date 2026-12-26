(function () {
	const RUANG = window.gwRuang || null;
	const UKURAN = { 'index.pck': 14568128, 'index.wasm': 35376909 };
	const BATAS_KANVAS = 2.4e6;
	const JARAK_GAMBAR = [95, 28, 10.5, 12.6, 30, 10.5];
	const LAJU_MAIN = 2;
	let jarakGambar = JARAK_GAMBAR[LAJU_MAIN];
	let gambarLalu = 0;
	const gw = window.gw = {
		jeda: 1,
		laju: function (n) { jarakGambar = JARAK_GAMBAR[n] || JARAK_GAMBAR[LAJU_MAIN]; },
		rasio: function () {
			const asli = window.devicePixelRatio || 1;
			if (!window.matchMedia('(pointer: coarse)').matches) return asli;
			return Math.min(asli, Math.max(1, Math.sqrt(BATAS_KANVAS / Math.max(1, window.innerWidth * window.innerHeight))));
		},
		sudahSiap: false,
		siap: function () { gw.sudahSiap = true; },
		menu: function (ya) { document.body.classList.toggle('menu', !!ya); },
		catatXp: function (n) { try { if (Number(n) > Number(localStorage.getItem('edu.greenway.xp') || 0)) localStorage.setItem('edu.greenway.xp', String(Math.floor(Number(n)))); } catch (e) {} },
		simpanan: function (kunci) { try { return localStorage.getItem(kunci) || ''; } catch (e) { return ''; } },
		kurangiGerak: function () { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0; },
		bisaBaca: function () { return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? 1 : 0; },
		bacakan: function (teks) {
			try {
				window.speechSynthesis.cancel();
				if (!teks) return;
				const u = new SpeechSynthesisUtterance(String(teks).slice(0, 1200));
				u.lang = 'id-ID';
				u.rate = 0.95;
				window.speechSynthesis.speak(u);
			} catch (e) {}
		},
		ucap: function (teks, nada, laju, jenis) {
			try {
				if (!gw.bisaBaca()) return 0;
				window.speechSynthesis.cancel();
				if (!teks || gw.jeda) return 0;
				const suara = pilihSuara(jenis);
				if (!suara && window.speechSynthesis.getVoices().length) return 0;
				(String(teks).slice(0, 700).match(/[^.!?]+[.!?]*/g) || []).forEach(function (kalimat) {
					const u = new SpeechSynthesisUtterance(kalimat.trim());
					if (suara) u.voice = suara;
					u.lang = suara ? suara.lang : 'id-ID';
					u.pitch = Math.min(2, Math.max(0.1, Number(nada) || 1));
					u.rate = Math.min(1.5, Math.max(0.6, Number(laju) || 1));
					window.speechSynthesis.speak(u);
				});
				return 1;
			} catch (e) { return 0; }
		},
		sedangUcap: function () { return gw.bisaBaca() && window.speechSynthesis.speaking ? 1 : 0; },
		aman: function () {
			const g = getComputedStyle(document.documentElement);
			return ['--sal', '--sat', '--sar', '--sab'].map(function (n) { return parseFloat(g.getPropertyValue(n)) || 0; }).join(',');
		}
	};
	const CIRI_SUARA = { l: /male_|\bmale\b|ardi|andika|pria|laki/i, p: /female|gadis|damayanti|wanita|perempuan/i };
	function pilihSuara(jenis) {
		const semua = window.speechSynthesis.getVoices();
		let calon = semua.filter(function (v) { return /^(id|in)([-_]|$)/i.test(v.lang); });
		if (!calon.length) calon = semua.filter(function (v) { return /^ms([-_]|$)/i.test(v.lang); });
		const dekat = calon.filter(function (v) { return v.localService; });
		if (dekat.length) calon = dekat;
		const ciri = CIRI_SUARA[jenis];
		return calon.find(function (v) { return ciri && ciri.test(v.name) && !(jenis === 'l' && /female/i.test(v.name)); }) || calon[0] || null;
	}
	function hentikanUcap() { try { window.speechSynthesis.cancel(); } catch (e) {} }
	try { if (gw.bisaBaca()) window.speechSynthesis.getVoices(); } catch (e) {}
	const bingkaiLayar = window.requestAnimationFrame.bind(window);
	let antrean = [];
	function lukis(t) {
		if (t - gambarLalu < jarakGambar) return bingkaiLayar(lukis);
		gambarLalu = t;
		const giliran = antrean;
		antrean = [];
		giliran.forEach(function (gambar) {
			try { gambar(t); } catch (e) { setTimeout(function () { throw e; }); }
		});
	}
	window.requestAnimationFrame = function (gambar) {
		if (antrean.push(gambar) === 1) bingkaiLayar(lukis);
	};
	const asli = window.fetch.bind(window);
	const KUNCI_TUGAS = 'edu.greenway.tugas';
	const BATAS_KIRIM = 6000;
	let tugas = null;
	let balap = false;
	let mengirim = false;
	try { tugas = JSON.parse(sessionStorage.getItem(KUNCI_TUGAS) || 'null'); } catch (e) {}
	if (RUANG || !tugas || !/^[a-z0-9]{40}$/.test(tugas.token) || !Array.isArray(tugas.soal) || !tugas.soal.length || !tugas.dijawab) tugas = null;
	if (tugas && /^\/tools\/game-studio\/#tugas=[a-z0-9]{32}&versi=3d$/.test(tugas.kembali)) document.getElementById('keluar').href = tugas.kembali;
	if (RUANG) document.getElementById('keluar').href = RUANG.alamat;
	const KUNCI_HASIL = 'edu.greenway.hasil';
	const HALAMAN_NILAI = '/tools/game-studio/#ekspedisi';
	let tautanGuru = '';
	let nilai = {};
	let misiTautan = [];
	let kunciTautan = '';
	try {
		const kiriman = JSON.parse(sessionStorage.getItem('edu.greenway.kirim') || 'null') || {};
		tautanGuru = String(kiriman.kembali || '');
		if (Array.isArray(kiriman.misi)) misiTautan = kiriman.misi;
		kunciTautan = [kiriman.penuh, kiriman.nama, kiriman.kelas].join('|');
	} catch (e) {}
	if (RUANG || tugas || !/^\/tools\/game-studio\/#ekspedisi(=(z\.)?[A-Za-z0-9_-]{1,2000})?$/.test(tautanGuru)) tautanGuru = '';
	if (tautanGuru) document.getElementById('keluar').href = tautanGuru;
	try { nilai = JSON.parse(sessionStorage.getItem(KUNCI_HASIL) || 'null') || {}; } catch (e) {}
	function bulat(n, maks) { return Math.min(maks, Math.max(0, Math.round(Number(n)) || 0)); }
	let detik = bulat(nilai.detik, 86400);
	function simpanNilai() {
		if (RUANG || tugas || nilai.tepat === undefined) return;
		nilai.detik = bulat(detik, 86400);
		try { sessionStorage.setItem(KUNCI_HASIL, JSON.stringify(nilai)); } catch (e) {}
	}
	setInterval(function () { if (!gw.jeda && !document.hidden) detik++; }, 1000);
	window.addEventListener('pagehide', simpanNilai);
	gw.catatNilai = function (tepat, dibantu, bab) {
		nilai = { tepat: bulat(tepat, 1000), dibantu: bulat(dibantu, 1000), bab: bulat(bab, 8) };
		if (!nilai.tepat && !nilai.dibantu) detik = 0;
		simpanNilai();
	};
	gw.dariGuru = function () { return tautanGuru ? 1 : 0; };
	gw.bisaKirim = function () { return RUANG || tugas ? 0 : 1; };
	gw.kirimNilai = function () {
		if (RUANG || tugas) return;
		simpanNilai();
		location.assign(tautanGuru || HALAMAN_NILAI);
	};
	function simpanTugas() { try { sessionStorage.setItem(KUNCI_TUGAS, JSON.stringify(tugas)); } catch (e) {} }
	function habis(tambah) {
		return tugas.soal.every(function (s) { return s.id === tambah || !!tugas.dijawab[s.id]; });
	}
	function tunda(ms) { return new Promise(function (ya) { setTimeout(ya, ms); }); }
	function denganBantuan(isi) {
		const milik = tugas.bantuan || {};
		const n = JSON.stringify(milik).length;
		return n > 2 && n < 1200 ? Object.assign({ bantuan: milik }, isi) : isi;
	}
	function kirim(isi, sisa) {
		const batal = new AbortController();
		const jam = setTimeout(function () { batal.abort(); }, BATAS_KIRIM);
		return asli('/api/game/t/progress', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tugas.token }, body: JSON.stringify(isi), signal: batal.signal, keepalive: true }).then(function (r) {
			return r.json().then(function (d) { return { kode: r.status, data: d || {} }; });
		}).catch(function () { return { kode: 0, data: {} }; }).then(function (h) {
			clearTimeout(jam);
			const ulangi = h.kode === 0 || h.kode >= 500 || (h.kode === 409 && h.data.error === 'busy');
			return ulangi && sisa > 0 ? tunda(300 + Math.random() * 400).then(function () { return kirim(isi, sisa - 1); }) : h;
		});
	}
	function catatHasil(d) {
		delete tugas.tempat;
		if (!d.finished_at) return;
		tugas.hasil = { score: d.score, max_score: d.max_score, correct_count: d.correct_count, wrong_count: d.wrong_count, missions_done: d.missions_done, missions_total: d.missions_total, duration_sec: d.duration_sec, finished_at: d.finished_at };
	}
	function tutupTugas() {
		if (!tugas || tugas.hasil || tugas.mati || mengirim || !habis()) return;
		mengirim = true;
		kirim(denganBantuan({ type: 'finish', place: tugas.tempat }), 1).then(function (h) {
			mengirim = false;
			if (h.kode === 200) { catatHasil(h.data); simpanTugas(); }
		});
	}
	gw.hasilTugas = '';
	function sidik(t) { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
	gw.misi = function () {
		if (RUANG) return RUANG.misi();
		const m = tugas ? tugas.misi : misiTautan;
		return Array.isArray(m) && m.length ? JSON.stringify({ m: m, k: sidik(tugas ? tugas.token : kunciTautan) }) : '';
	};
	gw.misiTamat = function (bab) { if (RUANG) RUANG.misiTamat(String(bab)); };
	gw.misiTuntas = function () { if (RUANG) RUANG.misiTuntas(); else tutupTugas(); };
	gw.tugas = function () {
		if (RUANG) return RUANG.tugas();
		if (!tugas) return '';
		return JSON.stringify({
			judul: tugas.judul,
			aturan: tugas.aturan || {},
			mati: !!tugas.mati,
			hasil: tugas.hasil || null,
			soal: tugas.soal.map(function (s) { return Object.assign({ id: s.id, tanya: s.tanya, pilihan: s.pilihan, sudah: !!tugas.dijawab[s.id] }, tugas.dijawab[s.id] || {}); })
		});
	};
	gw.jawabTugas = function (id, pilihan, ulang) {
		gw.hasilTugas = '';
		if (RUANG) return RUANG.jawab(id, pilihan);
		if (!tugas) return;
		mengirim = true;
		kirim(ulang ? { type: 'answer', missionId: id, answerIndex: pilihan, ulang: true } : denganBantuan({ type: 'answer', missionId: id, answerIndex: pilihan, place: tugas.tempat, finish: !balap && habis(id) }), 1).then(function (h) {
			mengirim = false;
			const f = h.data.feedback;
			if (h.kode === 200 && f) {
				const tepat = f.correct === true;
				if (tepat || !tugas.dijawab[id]) tugas.dijawab[id] = tepat ? { benar: f.correctIndex, penjelasan: f.explanation || '' } : {};
				if (!tepat) { tugas.bantuan = tugas.bantuan || {}; tugas.bantuan[id] = Math.min(20, (tugas.bantuan[id] || 0) + 1); }
				if (!ulang || h.data.finished_at) catatHasil(h.data);
				simpanTugas();
				if (h.data.already && !ulang && !tepat) return gw.jawabTugas(id, pilihan, true);
				gw.hasilTugas = JSON.stringify({ id: id, benar: tepat ? f.correctIndex : -1, tepat: tepat, penjelasan: tepat ? f.explanation || '' : '', bantuan: f.remedial || null, hasil: tugas.hasil || null });
				return;
			}
			const mati = [401, 404, 409, 410].indexOf(h.kode) >= 0 && h.data.error !== 'busy';
			if (mati) { tugas.mati = true; simpanTugas(); }
			gw.hasilTugas = JSON.stringify({ id: id, gagal: true, mati: mati, pesan: h.kode && h.kode < 500 ? String(h.data.detail || '') : '' });
		});
	};
	gw.balapTugas = function (mulai, tempat) {
		balap = !!mulai;
		if (balap || !tugas) return;
		if (tempat >= 1 && tempat <= 3 && !tugas.hasil) { tugas.tempat = tempat; simpanTugas(); }
		tutupTugas();
	};
	document.addEventListener('visibilitychange', function () { if (document.hidden) tutupTugas(); });
	tutupTugas();
	window.fetch = function (input, init) {
		const url = typeof input === 'string' ? input : input.url;
		if (/index\.wasm(\?.*)?$/.test(url) && typeof DecompressionStream === 'function') {
			return asli(url.replace(/index\.wasm/, 'index.wasm.gz'), init).then(function (r) {
				if (!r.ok || !r.body) return r;
				const aliran = r.body.pipeThrough(new DecompressionStream('gzip'));
				return new Response(aliran, { status: 200, headers: { 'Content-Type': 'application/wasm' } });
			});
		}
		return asli(input, init);
	};
	const GL = window.WebGL2RenderingContext && window.WebGL2RenderingContext.prototype;
	if (GL) {
		const ambil = GL.getParameter;
		GL.getParameter = function (nama) {
			const isi = ambil.call(this, nama);
			if (nama !== 0x1F01 || !/^webkit/i.test(isi)) return isi;
			return (this.getExtension('WEBGL_debug_renderer_info') && ambil.call(this, 0x9246)) || isi;
		};
		const kosong = new WeakSet();
		const isiShader = GL.shaderSource;
		const statusShader = GL.getShaderParameter;
		GL.shaderSource = function (shader, kode) {
			const bawaan = kode.indexOf('#define MAX_FORWARD_LIGHTS') >= 0 && !/^#define DISABLE_LIGHTMAP$/m.test(kode);
			if (bawaan) kosong.add(shader);
			isiShader.call(this, shader, bawaan ? '#version 300 es\nvoid main() {}\n' : kode);
		};
		GL.getShaderParameter = function (shader, nama) {
			return nama === 0x8B81 && kosong.has(shader) ? true : statusShader.call(this, shader, nama);
		};
	}
	const KONTEKS = [];
	const AC = window.AudioContext || window.webkitAudioContext;
	if (AC) {
		const Bungkus = function (opsi) { const c = new AC(opsi); KONTEKS.push(c); return c; };
		Bungkus.prototype = AC.prototype;
		window.AudioContext = Bungkus;
		if (window.webkitAudioContext) window.webkitAudioContext = Bungkus;
	}
	let senyap = null;
	function wavSenyap() {
		const n = 800, b = new ArrayBuffer(44 + n), v = new DataView(b);
		const tulis = function (o, t) { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
		tulis(0, 'RIFF'); v.setUint32(4, 36 + n, true); tulis(8, 'WAVE'); tulis(12, 'fmt ');
		v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
		v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
		tulis(36, 'data'); v.setUint32(40, n, true);
		for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
		return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
	}
	function bukaSuara() {
		try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
		if (!senyap && !navigator.audioSession) {
			senyap = new Audio(wavSenyap());
			senyap.loop = true;
			senyap.setAttribute('playsinline', '');
		}
		if (senyap && senyap.paused) senyap.play().catch(function () {});
		hidupkanKonteks();
	}
	function hidupkanKonteks() {
		KONTEKS.forEach(function (c) { if (c.state !== 'running' && c.state !== 'closed') c.resume().catch(function () {}); });
	}
	function bukaJikaMain() { if (!gw.jeda) bukaSuara(); }
	['pointerup', 'touchend', 'keydown', 'click'].forEach(function (n) { window.addEventListener(n, bukaJikaMain, true); });
	document.addEventListener('visibilitychange', function () { if (document.hidden) hentikanUcap(); else bukaJikaMain(); });
	window.addEventListener('pagehide', hentikanUcap);
	const akar = document.documentElement;
	const bisaPenuh = !!(akar.requestFullscreen || akar.webkitRequestFullscreen);
	function sedangPenuh() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
	function mintaPenuh() {
		if (!bisaPenuh) return Promise.resolve();
		const p = akar.requestFullscreen ? akar.requestFullscreen({ navigationUI: 'hide' }) : akar.webkitRequestFullscreen();
		return Promise.resolve(p).then(function () {
			if (screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape').catch(function () {});
		});
	}
	const gerbang = document.getElementById('gerbang');
	const gerbangJudul = document.getElementById('gerbang-judul');
	const gerbangTeks = document.getElementById('gerbang-teks');
	let sudahMain = false;
	function tampilGerbang(judul, teks) {
		gerbangJudul.textContent = judul;
		gerbangTeks.textContent = teks;
		gerbang.style.display = 'flex';
		gw.jeda = 1;
		hentikanUcap();
		KONTEKS.forEach(function (c) { if (c.state === 'running') c.suspend().catch(function () {}); });
	}
	function tutupGerbang() {
		gerbang.style.display = 'none';
		if (RUANG && RUANG.tahan()) return;
		gw.jeda = 0;
		gw.laju(LAJU_MAIN);
		hidupkanKonteks();
		const kanvas = document.getElementById('canvas');
		if (kanvas) kanvas.focus();
	}
	function saatRuangTahan() {
		if (!sudahMain || gerbang.style.display === 'flex') return;
		if (!RUANG.tahan()) return tutupGerbang();
		gw.jeda = 1;
		hentikanUcap();
		KONTEKS.forEach(function (c) { if (c.state === 'running') c.suspend().catch(function () {}); });
	}
	function siapMain() {
		const m = JSON.parse(gw.misi() || '{"m":[]}').m;
		tampilGerbang(m.length && m.indexOf('balap') < 0 ? 'Siap berpetualang!' : 'Siap balapan!', bisaPenuh ? 'Game dimainkan dalam layar penuh. Ketuk tombol untuk mulai.' : 'Putar HP ke posisi mendatar, lalu ketuk tombol untuk mulai.');
	}
	document.getElementById('gerbang-main').addEventListener('click', function () {
		bukaSuara();
		mintaPenuh().then(function () {
			sudahMain = true;
			tutupGerbang();
		}, function () {
			gerbangTeks.textContent = 'Browser menolak layar penuh. Ketuk sekali lagi.';
		});
	});
	function saatUbahLayar() {
		if (!sudahMain || !bisaPenuh) return;
		if (sedangPenuh()) tutupGerbang();
		else tampilGerbang('Game dijeda', 'Game hanya bisa dimainkan dalam layar penuh. Ketuk tombol untuk lanjut.');
	}
	document.addEventListener('fullscreenchange', saatUbahLayar);
	document.addEventListener('webkitfullscreenchange', saatUbahLayar);
	const status = document.getElementById('status');
	const progres = document.getElementById('status-progress');
	const notis = document.getElementById('status-notice');
	const teks = document.getElementById('status-teks');
	function gagal(pesan) {
		teks.style.display = 'none';
		progres.style.display = 'none';
		document.getElementById('status-putar').style.display = 'none';
		notis.style.display = 'block';
		notis.textContent = pesan;
	}
	if (typeof DecompressionStream !== 'function') {
		gagal('Browser Anda terlalu lama untuk game ini. Perbarui Chrome atau Safari ke versi terbaru.');
		return;
	}
	const kurang = Engine.getMissingFeatures({ threads: false });
	if (kurang.length) {
		gagal('Browser belum mendukung: ' + kurang.join(', '));
		return;
	}
	const engine = new Engine({ args: [], canvasResizePolicy: 2, executable: 'index', experimentalVK: false, fileSizes: UKURAN, focusCanvas: true, gdextensionLibs: [] });
	function tahap(pesan) {
		teks.textContent = pesan;
		progres.style.display = 'none';
	}
	function tungguSiap(lanjut) {
		const batas = performance.now() + 15000;
		(function cek() {
			if (gw.sudahSiap || performance.now() > batas) lanjut();
			else setTimeout(cek, 50);
		})();
	}
	const JUDUL = document.title;
	function jalankan() {
		engine.startGame({
			onProgress: function (sekarang, total) {
				if (sekarang > 0 && total > 0) {
					progres.value = sekarang;
					progres.max = total;
					if (sekarang >= total) tahap('Membangun dunia Nusantara...');
				}
			}
		}).then(function () {
			tahap('Menyiapkan pemandangan...');
			tungguSiap(function () {
				document.title = JUDUL;
				document.getElementById('-gd-engine-icon').href = '/favicon.svg';
				status.remove();
				siapMain();
			});
		}, function (e) { console.error(e); gagal('Game gagal dimuat: ' + (e && e.message ? e.message : e)); });
	}
	if (RUANG) RUANG.siapkan(['index.pck', 'index.wasm.gz'], jalankan, saatRuangTahan, function (h) { gw.hasilTugas = JSON.stringify(h); });
	else jalankan();
})();
