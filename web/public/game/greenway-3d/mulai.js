(function () {
	const UKURAN = { 'index.pck': 12449008, 'index.wasm': 35376909 };
	const gw = window.gw = {
		jeda: 1,
		sudahSiap: false,
		siap: function () { gw.sudahSiap = true; },
		menu: function (ya) { document.body.classList.toggle('menu', !!ya); },
		simpanan: function (kunci) { try { return localStorage.getItem(kunci) || ''; } catch (e) { return ''; } },
		aman: function () {
			const g = getComputedStyle(document.documentElement);
			return ['--sal', '--sat', '--sar', '--sab'].map(function (n) { return parseFloat(g.getPropertyValue(n)) || 0; }).join(',');
		}
	};
	const asli = window.fetch.bind(window);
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
	document.addEventListener('visibilitychange', function () { if (!document.hidden) bukaJikaMain(); });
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
		KONTEKS.forEach(function (c) { if (c.state === 'running') c.suspend().catch(function () {}); });
	}
	function tutupGerbang() {
		gerbang.style.display = 'none';
		gw.jeda = 0;
		hidupkanKonteks();
		const kanvas = document.getElementById('canvas');
		if (kanvas) kanvas.focus();
	}
	function siapMain() {
		tampilGerbang('Siap balapan!', bisaPenuh ? 'Game dimainkan dalam layar penuh. Ketuk tombol untuk mulai.' : 'Putar HP ke posisi mendatar, lalu ketuk tombol untuk mulai.');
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
		document.getElementById('status-putar').style.display = 'block';
	}
	function tungguSiap(lanjut) {
		const batas = performance.now() + 15000;
		(function cek() {
			if (gw.sudahSiap || performance.now() > batas) lanjut();
			else setTimeout(cek, 50);
		})();
	}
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
		tungguSiap(function () { status.remove(); siapMain(); });
	}, function (e) { console.error(e); gagal('Game gagal dimuat: ' + (e && e.message ? e.message : e)); });
})();
