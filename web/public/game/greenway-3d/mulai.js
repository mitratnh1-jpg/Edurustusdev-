(function () {
	const UKURAN = { 'index.pck': 10345856, 'index.wasm': 35376909 };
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
	const status = document.getElementById('status');
	const progres = document.getElementById('status-progress');
	const notis = document.getElementById('status-notice');
	const teks = document.getElementById('status-teks');
	function gagal(pesan) {
		teks.style.display = 'none';
		progres.style.display = 'none';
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
	engine.startGame({
		onProgress: function (sekarang, total) {
			if (sekarang > 0 && total > 0) { progres.value = sekarang; progres.max = total; }
		}
	}).then(function () { status.remove(); }, function (e) { console.error(e); gagal('Game gagal dimuat: ' + (e && e.message ? e.message : e)); });
})();
