(function (root) {
  var QS = root.QS;
  function el(t, a) { var e = document.createElement(t); for (var k in a || {}) { if (k === 'class') e.className = a[k]; else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), a[k]); else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]); } for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (Array.isArray(c)) c.forEach(function (x) { if (x != null) e.append(x.nodeType ? x : document.createTextNode(String(x))); }); else if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c))); } return e; }
  function dl(name, mime, text) { var a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' })); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 3000); }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } }

  function fig(i) {
    var img = el('img', { src: i.src, alt: i.caption || 'Gambar soal', referrerpolicy: 'no-referrer' }), f = el('figure', { class: 'qs-fig ' + i.size }, img, i.caption ? el('figcaption', {}, i.caption) : null);
    img.addEventListener('error', function () { img.replaceWith(el('p', { class: 'qs-bad' }, 'Gambar gagal dimuat. Periksa koneksi internet atau beri tahu guru.')); });
    return f;
  }
  // Video: tampil sebagai kartu (tanpa permintaan jaringan) sampai murid menekan Putar. Hanya satu iframe hidup pada satu waktu
  // (iframe dibuang saat pindah soal), jadi hemat kuota dan tidak ada video yang tetap berbunyi di soal lain.
  // Iframe di-sandbox tanpa allow-popups / allow-top-navigation / allow-forms / allow-modals dan tanpa izin layar penuh atau PiP,
  // sehingga tombol "Tonton di ..." atau logo penyedia tidak dapat membuka tab/aplikasi lain. Tautan asli tidak ditampilkan.
  function videoBlock(v, hooks) {
    var name = QS.VIDEO_PROVIDERS[v.provider] || 'Video', box = el('div', { class: 'qs-vbox' }), note = el('p', { class: 'qs-muted', 'aria-live': 'polite' }), close = el('button', { type: 'button', class: 'qs-btn qs-vclose', hidden: 'hidden' }, 'Tutup video');
    var wrap = el('figure', { class: 'qs-vid qs-vid-' + v.provider }, box, v.caption ? el('figcaption', {}, v.caption) : null, el('div', { class: 'qs-vtools' }, close), note);
    function facade() {
      box.textContent = ''; close.hidden = true;
      box.append(el('button', { type: 'button', class: 'qs-vplay', 'aria-label': 'Putar video ' + name + (v.caption ? ': ' + v.caption : ''), onclick: play }, el('span', { class: 'qs-vicon', 'aria-hidden': 'true' }, '\u25B6'), el('span', { class: 'qs-vlabel' }, 'Putar video'), el('small', {}, name + ' \u00B7 diputar di dalam kuis')));
    }
    function play() {
      if (hooks.locked()) return;
      if (!/^https?:$/.test(location.protocol)) { note.textContent = 'Video hanya dapat diputar bila kuis dibuka lewat tautan (https). Buka tautan kuis dari guru, bukan berkas yang tersimpan di perangkat.'; return; }
      if (navigator.onLine === false) { note.textContent = 'Perangkat sedang offline. Sambungkan internet lalu tekan Putar video lagi.'; return; }
      note.textContent = 'Memuat video...';
      var f = el('iframe', { class: 'qs-vframe', src: QS.videoEmbed(v), title: 'Video ' + name + (v.caption ? ': ' + v.caption : ''), sandbox: 'allow-scripts allow-same-origin', referrerpolicy: 'strict-origin-when-cross-origin', allow: 'encrypted-media', loading: 'lazy', 'data-qs-video': '1' });
      f.addEventListener('load', function () { note.textContent = ''; });
      box.textContent = ''; box.append(f); close.hidden = false; hooks.opened(v);
    }
    close.addEventListener('click', function () { note.textContent = ''; facade(); });
    facade(); return wrap;
  }
  var LOGO = 'data:image/png;base64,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';
  function footer() {
    function link(href, text) { return el('a', { href: href, target: '_blank', rel: 'noopener noreferrer' }, text); }
    return el('footer', { class: 'qs-foot' }, el('img', { src: LOGO, alt: 'Rutusdev Edu' }), link('https://rutusdev.com', '</> developed by @hndx07'), link('https://edu.rutusdev.com/donasi/', '♡ Donasi'));
  }
  function run(rootEl, pkg, opts) {
    opts = opts || {};
    var Q = pkg.quiz, questions = pkg.questions, G = Q.exam_guard || {}, guardOn = !!G.enabled && !opts.preview, C = Q.collect || { mode: 'basic' };
    var connected = C.mode === 'connected' && !!C.endpoint && !opts.preview, VER = Q.version || 1, KEY = 'qs.att.' + Q.id + '.v' + VER, ARSIP = 'qs.arsip.' + Q.id;
    var kunciAlat = '', tetapMulai = false;
    function kunci() {
      if (kunciAlat) return kunciAlat;
      var k = lsGet('qs.kunci.' + Q.id);
      if (typeof k !== 'string' || !/^[a-z0-9]{32}$/.test(k)) {
        var b = new Uint8Array(16); crypto.getRandomValues(b); k = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
        lsSet('qs.kunci.' + Q.id, k);
      }
      return (kunciAlat = k);
    }
    var st = null, timerId = null, saveId = null, offset = 0, last = 0, ui = {}, finished = false, hiddenAt = 0, handlers = [], frozen = false;
    rootEl.textContent = ''; var screen = el('div', {}), shell = el('div', { class: 'qs-shell' }, screen, footer()); rootEl.append(shell); rootEl = screen; rootEl.classList.add('qs-root');

    function now() { return Date.now() + offset; }
    // Kembali ke awal soal saat pindah soal (layar penuh menggulir pembungkus, mode biasa menggulir halaman)
    function toTop() {
      try {
        if (document.fullscreenElement === shell) { shell.scrollTop = 0; return; }
        var r = rootEl.getBoundingClientRect(); if (r.top < 0) window.scrollTo(0, (window.pageYOffset || 0) + r.top);
      } catch (e) { /* abaikan */ }
    }
    function log(type, detail) {
      if (!st || st.events.length >= 400) { if (st) st.dropped = (st.dropped || 0) + 1; return; }
      st.events.push({ type: type, at: QS.isoLocal(new Date(now())), sequence: ++st.seq, t_ms: Math.round(performance.now() - st.perf0), detail: detail || '' }); save();
    }
    function save() { if (st && !opts.preview) lsSet('qs.att.' + Q.id + '.v' + (st.q_version || VER), st); }
    function tertunda(p) { return !!(p && p.student && p.answers && p.order && (p.status === 'running' || (connected && p.status === 'submitted' && !p.server_result))); }
    function arsip() { var a = lsGet(ARSIP); return Array.isArray(a) ? a.filter(tertunda) : []; }
    function daftarTertunda() {
      var out = [], i, p; if (opts.preview) return out;
      for (i = VER; i >= 1 && i > VER - 60; i--) { p = lsGet('qs.att.' + Q.id + '.v' + i); if (tertunda(p) && (i === VER || connected)) out.push(p); }
      arsip().forEach(function (x) { if ((x.q_version === VER || connected) && !out.some(function (y) { return y.attempt_id === x.attempt_id; })) out.push(x); });
      return out;
    }
    function simpanLama(kecuali) {
      if (opts.preview) return;
      var a = arsip(), p = lsGet(KEY);
      if (tertunda(p) && p.attempt_id !== kecuali) a.unshift(p);
      a = a.filter(function (x, i) { return x.attempt_id !== kecuali && a.findIndex(function (y) { return y.attempt_id === x.attempt_id; }) === i; }).slice(0, 8);
      if (a.length) lsSet(ARSIP, a); else lsDel(ARSIP);
    }

    function post(action, body) {
      var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 25000); body.action = action;
      return fetch(C.endpoint, { method: 'POST', body: JSON.stringify(body), signal: ctl.signal, redirect: 'follow' }).then(function (r) { clearTimeout(to); return r.json(); }).catch(function (e) { clearTimeout(to); return { ok: false, code: 'network', message: 'Tidak dapat terhubung ke server pengumpul hasil.' }; });
    }

    // ---------- Intro ----------
    function intro(lain) { lain = lain === true;
      rootEl.textContent = ''; rootEl.classList.remove('qs-run');
      var prev = !opts.preview && lsGet(KEY), name = el('input', { type: 'text', id: 'qs-name', maxlength: 80, autocomplete: 'name' }), kls = el('input', { type: 'text', id: 'qs-class', maxlength: 40 }), num = el('input', { type: 'text', id: 'qs-num', maxlength: 8, inputmode: 'numeric' }), err = el('p', { class: 'qs-bad', 'aria-live': 'polite' });
      var idn = Q.identity || {};
      var info = [Q.duration_seconds ? 'Durasi: ' + Math.round(Q.duration_seconds / 60) + ' menit' : 'Tanpa batas waktu', questions.length + ' soal', questions.some(function (q) { return q.video; }) ? questions.filter(function (q) { return q.video; }).length + ' soal berisi video (perlu internet)' : '', Q.attempt_limit ? 'Batas percobaan: ' + Q.attempt_limit : 'Percobaan tidak dibatasi'].filter(Boolean).join(' | ');
      rootEl.append(el('h1', {}, Q.title || 'Kuis'), el('p', { class: 'qs-muted' }, info));
      if (opts.preview) rootEl.append(el('div', { class: 'qs-notice' }, 'Mode pratinjau: pengawasan dan pengiriman hasil dinonaktifkan.'));
      if (!lain && !opts.preview) {
        var tunda = daftarTertunda(), selesai = prev && prev.status === 'submitted' && prev.report && Q.attempt_limit === 1 && !tertunda(prev);
        if (selesai) rootEl.append(el('div', { class: 'qs-card' }, el('b', {}, 'Kuis ini sudah dikumpulkan dari perangkat ini atas nama ' + (prev.student.name || '-') + '.'), el('br'), el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { st = prev; showResult(prev.report, prev.server_result); } }, 'Lihat hasil')));
        tunda.forEach(function (p) {
          var siapa = (p.student.name || '-') + (p.student['class'] ? ' (' + p.student['class'] + ')' : ''), jalan = p.status === 'running', sama = (p.q_version || 1) === VER;
          rootEl.append(el('div', { class: 'qs-card' }, el('b', {}, !jalan ? 'Jawaban atas nama ' + siapa + ' belum terkirim ke guru.' : sama ? 'Ada pengerjaan yang belum selesai atas nama ' + siapa + '.' : 'Guru sudah memperbarui kuis ini. Jawaban atas nama ' + siapa + ' dari versi sebelumnya masih tersimpan.'), el('br'),
            el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { if (jalan && sama) resume(p); else kirimLama(p); } }, !jalan ? 'Kirim sekarang' : sama ? 'Lanjutkan' : 'Kirim jawaban itu')));
        });
        if (selesai || tunda.length) {
          rootEl.append(el('p', { class: 'qs-muted' }, 'Bukan namamu, atau ingin mulai dari awal? Jawaban di atas tetap tersimpan.' + (Q.attempt_limit === 1 && !opts.preview ? ' Tiap murid hanya boleh mengerjakan 1 kali.' : '')), el('button', { type: 'button', class: 'qs-btn', onclick: function () { intro(true); } }, 'Isi nama baru'));
          return;
        }
      }
      var f = el('div', { class: 'qs-card' }, el('div', { class: 'qs-fld' }, el('label', { for: 'qs-name' }, 'Nama lengkap'), name), idn.ask_class !== false ? el('div', { class: 'qs-fld' }, el('label', { for: 'qs-class' }, 'Kelas'), kls) : null, idn.ask_number ? el('div', { class: 'qs-fld' }, el('label', { for: 'qs-num' }, 'Nomor absen (opsional)'), num) : null, err);
      var go = el('button', { type: 'button', class: 'qs-btn pri qs-start' }, 'Mulai mengerjakan');
      go.addEventListener('click', function () {
        var s = { name: name.value.trim(), 'class': kls.value.trim(), number: num.value.trim() };
        if (!s.name) { err.textContent = 'Isi nama terlebih dahulu.'; return; } if (idn.ask_class !== false && !s['class']) { err.textContent = 'Isi kelas terlebih dahulu.'; return; }
        var sendiri = daftarTertunda().filter(function (p) { return Q.attempt_limit && (p.q_version || 1) === VER && samaNama(p.student, s); })[0];
        if (sendiri) { err.textContent = 'Pengerjaan atas nama ini masih tersimpan. '; err.append(el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { if (sendiri.status === 'running') resume(sendiri); else kirimLama(sendiri); } }, sendiri.status === 'running' ? 'Lanjutkan pengerjaan itu' : 'Kirim jawaban itu')); return; }
        go.disabled = true; err.textContent = '';
        var fsP = guardOn && shell.requestFullscreen ? shell.requestFullscreen().then(function () { return 'ok'; }, function () { return 'denied'; }) : Promise.resolve(guardOn ? 'unsupported' : 'skip');
        fsP.then(function (fs) {
          if (!connected) return begin(s, fs, null);
          err.textContent = 'Menghubungi server...';
          return post('start', { quiz_id: Q.id, quiz_version: Q.version || 1, student_name: s.name, student_class: s['class'], student_number: s.number, kunci: kunci(), lanjut: tetapMulai ? 1 : 0 }).then(function (r) {
            tetapMulai = false;
            if (!r.ok) { go.disabled = false; err.textContent = r.message || 'Gagal memulai (' + (r.code || 'error') + ').'; if (document.fullscreenElement) document.exitFullscreen(); if (r.code === 'nama_terpakai') err.append(el('br'), el('button', { type: 'button', class: 'qs-btn', onclick: function () { tetapMulai = true; go.click(); } }, 'Saya belum mengerjakan, mulai')); return; }
            begin(s, fs, r);
          });
        });
      });
      rootEl.append(guide(idn), f, el('p', { class: 'qs-muted' }, 'Dengan menekan tombol Mulai, panduan dan aturan di atas dianggap sudah dibaca.'), go);
    }

    // Panduan langkah + aturan kuis. Isi aturan mengikuti pengaturan kuis ini, jadi selalu sesuai dengan yang berlaku.
    function guide(idn) {
      function ul(cls, items) { return el(cls === 'qs-steps' ? 'ol' : 'ul', { class: cls }, items.map(function (t) { return el('li', {}, t); })); }
      var mins = Q.duration_seconds ? Math.max(1, Math.round(Q.duration_seconds / 60)) : 0, lim = Q.attempt_limit, nVid = questions.filter(function (q) { return q.video; }).length, pol = G.policy || 'standard', th = G.warning_threshold || 3;
      var steps = [
        'Isi nama lengkap' + (idn.ask_class !== false ? ' dan kelas' : '') + ', lalu tekan tombol Mulai di bagian bawah.',
        'Baca soal sampai habis. Bila halaman panjang, gulir ke bawah. Ikuti petunjuk di tiap soal: pilih satu jawaban, centang beberapa jawaban, pilih pasangan, atau ketik jawaban untuk isian dan uraian.',
        'Pindah soal dengan tombol Sebelumnya atau Berikutnya, atau ketuk nomor soal. Nomor berwarna biru berarti sudah dijawab. Jawaban boleh diganti sebelum dikumpulkan.',
        'Di soal terakhir tekan Kumpulkan. Periksa dulu soal yang belum dijawab, karena jawaban tidak bisa diubah setelah dikumpulkan.',
        connected ? 'Hasil terkirim otomatis ke guru. Tunggu sampai muncul konfirmasi.' : 'Setelah dikumpulkan, nilai dan laporan tampil. Kirim laporan ke guru lewat tombol yang tersedia.'
      ];
      var rules = ['Kerjakan sendiri dengan jujur.'];
      if (mins) rules.push('Waktu ' + mins + ' menit. Timer tetap berjalan walau halaman ditutup. Saat waktu habis, jawaban dikumpulkan otomatis.');
      if (lim) rules.push('Batas percobaan: ' + lim + ' kali.');
      if (Q.shuffle) rules.push('Urutan soal diacak, bisa berbeda dengan teman.');
      if (!opts.preview) rules.push('Jawaban tersimpan otomatis. Bila halaman tertutup atau termuat ulang, buka lagi tautan yang sama di perangkat dan peramban yang sama, lalu pilih Lanjutkan.');
      if (connected) rules.push('Perlu internet saat mulai dan saat mengumpulkan. Jangan tutup halaman ketika hasil sedang dikirim.');
      var nAud = questions.filter(function (q) { return q.audio; }).length; if (nAud) rules.push(nAud + ' soal listening. Siapkan pengeras suara atau earphone, lalu tekan Putar audio. Audio boleh diulang.');
      if (nVid) rules.push(nVid + ' soal berisi video dan perlu internet. Tekan Putar video, video diputar di dalam kuis.');
      var box = el('div', { class: 'qs-card' }, el('h2', {}, 'Aturan kuis'), ul('qs-rules', rules));
      if (guardOn) {
        var g = ['Pindah tab atau aplikasi, layar tidak aktif, dan keluar dari layar penuh dicatat di laporan guru.', 'Tetap di halaman kuis sampai selesai. Aktifkan mode jangan ganggu agar notifikasi tidak ikut terhitung.'];
        if (pol === 'relaxed') g.push('Pada mode ini kejadian hanya dicatat, tanpa peringatan.'); else g.push('Setiap kejadian memunculkan peringatan.');
        if (pol === 'strict' && G.action === 'freeze') g.push('Mulai kejadian ke-' + th + ', layar dijeda 30 detik setiap kali terjadi.');
        if (pol === 'strict' && G.action === 'auto_submit') g.push('Pada kejadian ke-' + th + ', jawaban langsung dikumpulkan otomatis.');
        if (G.block_clipboard) g.push('Menyalin dan menempel dinonaktifkan.');
        if (G.block_contextmenu) g.push('Klik kanan atau tekan lama dinonaktifkan.');
        g.push('Catatan ini indikator teknis, bukan tuduhan. Gangguan perangkat bisa memicunya.');
        box.append(el('div', { class: 'qs-notice qs-guard' }, el('b', {}, 'Pengawasan browser aktif (' + ({ relaxed: 'Santai', standard: 'Standar', strict: 'Ketat' }[pol] || 'Standar') + ')'), ul('qs-rules', g)));
      }
      return el('section', { class: 'qs-guide', 'aria-label': 'Panduan dan aturan' }, el('div', { class: 'qs-card' }, el('h2', {}, 'Panduan mengerjakan'), ul('qs-steps', steps)), box);
    }

    function begin(student, fs, srv) {
      var order = questions.map(function (q) { return q.id; });
      if (Q.shuffle) for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
      simpanLama(''); var t0 = Date.now(); offset = 0; var deadline = Q.duration_seconds ? t0 + Q.duration_seconds * 1000 : 0, aid = 'att-' + t0.toString(36) + Math.random().toString(36).slice(2, 8), token = '';
      if (srv) { offset = (srv.now_ms || t0) - t0; t0 = srv.started_at_ms || t0; aid = srv.attempt_id; token = srv.token; deadline = srv.deadline_ms || 0; }
      st = { q_version: Q.version || 1, status: 'running', attempt_id: aid, token: token, student: student, order: order, cur: 0, answers: {}, events: [], seq: 0, dropped: 0, started_ms: t0, started_iso: QS.isoLocal(new Date(t0)), deadline_ms: deadline, offset: offset, perf0: performance.now(), hidden_ms: 0, warnings: 0, violations: 0, clock_source: srv ? 'server' : 'client', fs: fs };
      log('attempt_started'); if (fs === 'denied') log('fullscreen_denied'); if (fs === 'unsupported') log('fullscreen_unsupported'); if (fs === 'ok') log('fullscreen_enter');
      mount();
    }
    function samaNama(a, b) { function n(x) { return String(x || '').toLowerCase().replace(/\s+/g, ' ').trim(); } return n(a.name) === n(b.name) && n(a['class']) === n(b['class']); }
    function kirimLama(p) {
      simpanLama(p.attempt_id); st = p; offset = st.offset || 0; st.perf0 = performance.now(); finished = true;
      if (st.status === 'running') { st.status = 'submitted'; st.reason = 'manual'; } save(); send(st.reason || 'manual');
    }
    function resume(prev) {
      simpanLama(prev.attempt_id);
      st = prev; offset = st.offset || 0; st.perf0 = performance.now() - ((st.events[st.events.length - 1] || {}).t_ms || 0);
      if (guardOn && shell.requestFullscreen) shell.requestFullscreen().catch(function () { });
      log('attempt_resumed'); mount();
    }

    // ---------- Pengerjaan ----------
    function qById(id) { for (var i = 0; i < questions.length; i++) if (questions[i].id === id) return questions[i]; }
    function answered(id) { var q = qById(id), a = st.answers[id]; return q ? QS.isAnswered(q, a) : !!(a && a.some(Boolean)); }
    function mount() {
      finished = false; ui.painted = false; rootEl.textContent = ''; rootEl.classList.add('qs-run');
      ui.timer = el('span', { class: 'qs-timer', 'aria-live': 'off' }); ui.prog = el('span', { class: 'qs-muted' });
      ui.body = el('div', { class: 'qs-body' }); ui.nav = el('div', { class: 'qs-nav', role: 'group', 'aria-label': 'Navigasi soal' }); ui.msg = el('p', { class: 'qs-muted qs-msg', 'aria-live': 'polite' });
      rootEl.append(el('div', { class: 'qs-bar' }, el('b', {}, Q.title || 'Kuis'), ui.prog, ui.timer), ui.body, ui.nav, ui.msg);
      installGuard(); tick(); timerId = setInterval(tick, 1000); saveId = setInterval(save, 5000); render();
    }
    function tick() {
      if (finished) return; if (!st.deadline_ms) { ui.timer.textContent = ''; return; }
      var left = Math.max(0, Math.round((st.deadline_ms - now()) / 1000)); ui.timer.textContent = Math.floor(left / 60) + ':' + QS.pad(left % 60); ui.timer.className = 'qs-timer' + (left <= 60 ? ' low' : '');
      if (left <= 0) { log('timer_expired'); submit('timeout'); }
    }
    function setAns(q, v) { st.answers[q.id] = [v]; save(); ui.prog.textContent = prog(); paintNav(); }
    function setAnsArr(q, arr) { st.answers[q.id] = arr; save(); ui.prog.textContent = prog(); paintNav(); }
    function shuffled(list) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function prog() { var n = 0; st.order.forEach(function (id) { if (answered(id)) n++; }); return n + ' / ' + questions.length + ' dijawab'; }
    function paintNav() { var sl = ui.nav.scrollLeft; ui.nav.textContent = ''; st.order.forEach(function (id, i) { var b = el('button', { type: 'button', class: (answered(id) ? 'done ' : '') + (i === st.cur ? 'cur' : ''), 'aria-label': 'Soal ' + (i + 1) + (answered(id) ? ' sudah dijawab' : ''), onclick: function () { if (frozen) return; st.cur = i; render(); } }, String(i + 1)); ui.nav.append(b); }); ui.nav.scrollLeft = sl; }
    function centerNav() { var c = ui.nav.querySelector('.cur'); if (!c || ui.nav.scrollWidth <= ui.nav.clientWidth) return; var n = ui.nav.getBoundingClientRect(), r = c.getBoundingClientRect(); ui.nav.scrollLeft += r.left - n.left - (n.width - r.width) / 2; }
    function render() {
      if (root.EDU_SUARA) root.EDU_SUARA.henti();
      var id = st.order[st.cur], q = qById(id), cur = (st.answers[id] || [])[0]; ui.body.textContent = ''; ui.prog.textContent = prog();
      var card = el('div', { class: 'qs-card' }, q.section ? el('div', { class: 'qs-muted' }, q.section) : null, el('h2', {}, (st.cur + 1) + '. ' + q.prompt));
      if (q.image) { var f = fig(q.image); if (q.image.pos === 'before') card.insertBefore(f, card.querySelector('h2')); else card.append(f); }
      if (q.video) card.append(videoBlock(q.video, { locked: function () { return frozen; }, opened: function (v) { log('video_opened', 'soal ' + (st.cur + 1) + ' ' + v.provider); } }));
      if (q.audio && root.EDU_SUARA) card.append(root.EDU_SUARA.blok(q.audio, { btn: 'qs-btn', label: 'Audio soal ' + (st.cur + 1), locked: function () { return frozen; } }));
      if (q.type === 'short_answer') {
        var inp = el('input', { type: 'text', 'aria-label': 'Jawaban soal ' + (st.cur + 1), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }); inp.value = cur || '';
        inp.addEventListener('input', function () { setAns(q, inp.value); }); if (guardOn && G.block_clipboard) inp.addEventListener('paste', function (e) { e.preventDefault(); log('paste_blocked'); }); card.append(inp);
      } else if (q.type === 'essay') {
        var ta = el('textarea', { class: 'qs-essay', rows: 7, maxlength: 3000, 'aria-label': 'Jawaban uraian soal ' + (st.cur + 1), placeholder: 'Tulis jawabanmu di sini' }); ta.value = cur || '';
        ta.addEventListener('input', function () { setAns(q, ta.value); }); if (guardOn && G.block_clipboard) ta.addEventListener('paste', function (e) { e.preventDefault(); log('paste_blocked'); });
        card.append(el('p', { class: 'qs-muted' }, 'Soal uraian: tulis dengan kalimatmu sendiri. Dinilai oleh guru.'), ta);
      } else if (q.type === 'multiple_select') {
        var have = (st.answers[id] || []).map(String);
        card.append(el('p', { class: 'qs-muted' }, 'Pilih semua jawaban yang benar. Boleh lebih dari satu.'));
        q.options.forEach(function (o) {
          var c = el('input', { type: 'checkbox', value: o.id }); c.checked = have.indexOf(o.id) > -1;
          var lab = el('label', { class: 'qs-opt' + (c.checked ? ' sel' : '') }, c, el('span', {}, o.id + '. ' + o.text, o.image ? fig(o.image) : null));
          c.addEventListener('change', function () { lab.classList.toggle('sel', c.checked); var picked = [].map.call(card.querySelectorAll('input[type=checkbox]:checked'), function (x) { return x.value; }); setAnsArr(q, picked); }); card.append(lab);
        });
      } else if (q.type === 'matching') {
        var mp = QS.matchParts(q), mix = st.mix && st.mix[q.id], have2 = (st.answers[id] || []).slice();
        if (!mix) { mix = shuffled(mp.rights); st.mix = st.mix || {}; st.mix[q.id] = mix; save(); }
        card.append(el('p', { class: 'qs-muted' }, 'Pilih pasangan yang tepat untuk setiap pernyataan.'));
        mp.lefts.forEach(function (left, i) {
          var sel = el('select', { 'aria-label': 'Pasangan untuk: ' + left }, el('option', { value: '' }, 'Pilih pasangan...'), mix.map(function (r) { return el('option', { value: r }, r); }));
          sel.value = have2[i] || '';
          sel.addEventListener('change', function () { var arr = (st.answers[q.id] || []).slice(); while (arr.length < mp.lefts.length) arr.push(''); arr[i] = sel.value; setAnsArr(q, arr); });
          card.append(el('div', { class: 'qs-match' }, el('span', { class: 'qs-mleft' }, (i + 1) + '. ' + left), sel));
        });
      } else {
        q.options.forEach(function (o) {
          var r = el('input', { type: 'radio', name: 'qs-' + q.id, value: o.id }); r.checked = cur === o.id;
          var lab = el('label', { class: 'qs-opt' + (r.checked ? ' sel' : '') }, r, el('span', {}, (q.type === 'multiple_choice' ? o.id + '. ' : '') + o.text, o.image ? fig(o.image) : null));
          r.addEventListener('change', function () { setAns(q, o.id); [].forEach.call(card.querySelectorAll('.qs-opt'), function (x) { x.classList.remove('sel'); }); lab.classList.add('sel'); }); card.append(lab);
        });
      }
      var prev = el('button', { type: 'button', class: 'qs-btn', onclick: function () { if (st.cur > 0) { st.cur--; render(); } } }, 'Sebelumnya'); prev.disabled = st.cur === 0;
      var last = st.cur === st.order.length - 1, next = last ? el('button', { type: 'button', class: 'qs-btn pri', onclick: confirmSubmit }, 'Kumpulkan') : el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { st.cur++; render(); } }, 'Berikutnya');
      ui.body.append(card, el('div', { class: 'qs-step' }, prev, next), last ? null : el('button', { type: 'button', class: 'qs-btn qs-quick', onclick: confirmSubmit }, 'Kumpulkan sekarang')); paintNav(); centerNav(); if (ui.painted) toTop(); ui.painted = true; save();
    }
    function jebakFokus(ov, tutup) {
      var asal = document.activeElement, awal = ov.querySelector('[data-awal]') || ov.querySelector('button') || ov, lepas = ov.remove;
      ov.tabIndex = -1; ov.style.outline = 'none';
      ov.remove = function () { lepas.call(ov); if (asal && asal.isConnected && asal !== document.body) asal.focus({ preventScroll: true }); };
      ov.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && tutup) { e.preventDefault(); ov.remove(); return; }
        if (e.key !== 'Tab') return;
        var bs = [].slice.call(ov.querySelectorAll('button')), i = bs.indexOf(document.activeElement);
        e.preventDefault(); (bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length] || ov).focus();
      });
      awal.focus({ preventScroll: true });
    }
    function confirmSubmit() {
      var blank = 0; st.order.forEach(function (id) { if (!answered(id)) blank++; });
      var ov = el('div', { class: 'qs-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Kumpulkan jawaban?' }, el('div', {}, el('h2', {}, 'Kumpulkan jawaban?'), el('p', {}, blank ? blank + ' soal belum dijawab. Setelah dikumpulkan, jawaban tidak dapat diubah.' : 'Semua soal sudah dijawab. Setelah dikumpulkan, jawaban tidak dapat diubah.'),
        el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { ov.remove(); submit('manual'); } }, 'Ya, kumpulkan'), el('button', { type: 'button', class: 'qs-btn', 'data-awal': '', onclick: function () { ov.remove(); } }, 'Kembali')));
      rootEl.append(ov); jebakFokus(ov, true);
    }

    // ---------- Exam Guard ----------
    function on(target, ev, fn) { target.addEventListener(ev, fn); handlers.push([target, ev, fn]); }
    function installGuard() {
      if (!guardOn) return;
      on(document, 'visibilitychange', function () { if (finished) return; if (document.hidden) { hiddenAt = performance.now(); log('page_hidden'); violation(); } else { if (hiddenAt) st.hidden_ms += performance.now() - hiddenAt; hiddenAt = 0; log('page_visible'); tick(); } });
      // Menekan pemutar video (iframe) memindahkan fokus dari halaman: itu bukan meninggalkan kuis. Selama fokus di pemutar,
      // document.hasFocus() tetap true; bila jendela benar-benar kehilangan fokus (mis. pindah aplikasi) tetap dicatat.
      on(window, 'blur', function () {
        if (finished) return;
        setTimeout(function () {
          if (finished) return; var a = document.activeElement;
          if (a && a.tagName === 'IFRAME' && a.getAttribute('data-qs-video')) { watchVideoFocus(); return; }
          log('window_blur'); violation();
        }, 0);
      });
      on(window, 'focus', function () { if (finished) return; clearInterval(vpoll); log('window_focus'); });
      on(document, 'fullscreenchange', function () { if (finished) return; if (document.fullscreenElement) log('fullscreen_enter'); else { log('fullscreen_exit'); violation(); } });
      on(window, 'beforeunload', function (e) { if (finished) return; log('navigation_attempt'); e.preventDefault(); e.returnValue = ''; });
      if (G.block_clipboard) ['copy', 'cut'].forEach(function (n) { on(rootEl, n, function (e) { e.preventDefault(); log(n + '_blocked'); }); });
      if (G.block_contextmenu) on(rootEl, 'contextmenu', function (e) { e.preventDefault(); log('contextmenu_blocked'); });
    }
    var vpoll = 0;
    function watchVideoFocus() { clearInterval(vpoll); vpoll = setInterval(function () { if (finished) { clearInterval(vpoll); return; } if (document.hidden) return; if (!document.hasFocus()) { clearInterval(vpoll); log('window_blur', 'dari pemutar video'); violation(); } }, 1500); }
    function removeGuard() { clearInterval(vpoll); handlers.forEach(function (h) { h[0].removeEventListener(h[1], h[2]); }); handlers = []; }
    function violation() {
      var t = performance.now(); if (t - last < 1500 || G.policy === 'relaxed' || frozen) return; last = t; st.violations++;
      var strict = G.policy === 'strict' && st.violations >= (G.warning_threshold || 3);
      if (strict && G.action === 'auto_submit') { log('warning_shown', 'ambang tercapai'); st.warnings++; log('attempt_auto_submitted'); submit('auto'); return; }
      st.warnings++; log('warning_shown', 'kejadian ke-' + st.violations);
      var msg = 'Halaman sempat tidak aktif atau layar penuh berakhir. Kejadian ini dicatat dalam laporan aktivitas.', ov = el('div', { class: 'qs-overlay', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'Pemberitahuan' }), box = el('div', {}, el('h2', {}, 'Pemberitahuan'), el('p', {}, msg));
      if (strict && G.action === 'freeze') {
        frozen = true; if (root.EDU_SUARA) root.EDU_SUARA.henti(); log('freeze_applied'); var s = 30, p = el('p', { class: 'qs-timer' }, 'Dijeda ' + s + ' detik'), iv = setInterval(function () { s--; p.textContent = 'Dijeda ' + s + ' detik'; if (s <= 0) { clearInterval(iv); frozen = false; ov.remove(); } }, 1000); box.append(p);
      } else {
        box.append(el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { ov.remove(); if (guardOn && shell.requestFullscreen && !document.fullscreenElement) shell.requestFullscreen().catch(function () { }); } }, 'Mengerti'));
      }
      ov.append(box); rootEl.append(ov); jebakFokus(ov, false);
    }

    // ---------- Submit & laporan ----------
    function buildReport(srv, reason) {
      var ended = srv && srv.finished_ms ? srv.finished_ms : now(), g = QS.grade(questions.some(function (q) { return q.answer_key; }) ? questions : [], st.answers);
      var essays = questions.filter(function (q) { return q.type === 'essay'; }).map(function (q) { return { prompt: q.prompt, answer: String((st.answers[q.id] || [''])[0] || '') }; });
      var answeredN = 0; st.order.forEach(function (id) { if (answered(id)) answeredN++; });
      var dur = srv && srv.duration_seconds != null ? srv.duration_seconds : Math.round((ended - st.started_ms) / 1000), res = srv || null;
      var rep = { report_version: 1, quiz_id: Q.id, quiz_title: Q.title, quiz_version: st.q_version || VER, attempt_id: st.attempt_id, student: { name: st.student.name, 'class': st.student['class'], number: st.student.number },
        timing: { started_at: st.started_iso, submitted_at: QS.isoLocal(new Date(ended)), duration_seconds: dur, active_seconds: Math.max(0, Math.round(dur - st.hidden_ms / 1000)), hidden_seconds: Math.round(st.hidden_ms / 1000), clock_source: st.clock_source },
        result: { score: res ? res.score : (connected ? null : g.score), total_questions: questions.length, answered: answeredN, unanswered: questions.length - answeredN, correct: res ? res.correct : (connected ? null : g.correct), wrong: res ? res.wrong : (connected ? null : g.wrong), manual_pending: res && res.manual_pending != null ? res.manual_pending : essays.length, status: reason === 'timeout' ? 'timeout' : (reason === 'auto' ? 'auto_submitted' : 'submitted'), scoring_source: res ? 'apps_script' : (connected ? 'pending_server' : 'browser') },
        essays: essays, activity_summary: QS.summarizeEvents(st.events), events: st.events.map(function (e) { return { type: e.type, at: e.at, sequence: e.sequence, detail: e.detail }; }), events_dropped: st.dropped || 0, exam_guard_policy: guardOn ? G.policy : 'off' };
      if (Q.report && Q.report.include_answers) rep.answers = st.answers;
      return rep;
    }
    function submit(reason) {
      if (finished) return; finished = true; if (root.EDU_SUARA) root.EDU_SUARA.henti(); clearInterval(timerId); clearInterval(saveId); removeGuard(); if (document.fullscreenElement) document.exitFullscreen().catch(function () { });
      log(reason === 'auto' ? 'attempt_auto_submitted' : 'attempt_submitted', reason); st.status = 'submitted'; st.reason = reason;
      if (opts.preview) { var rp = buildReport(null, reason); st.status = 'preview'; return showResult(rp, null); }
      if (!connected) { var r = buildReport(null, reason); st.report = r; save(); return showResult(r, null); }
      send(reason);
    }
    function send(reason) {
      rootEl.textContent = ''; rootEl.classList.remove('qs-run'); rootEl.append(el('div', { class: 'qs-card' }, el('h2', {}, 'Mengirim hasil...'), el('p', { class: 'qs-muted' }, 'Jangan tutup halaman ini sampai konfirmasi muncul.')));
      post('submit', { quiz_id: Q.id, quiz_version: st.q_version || VER, attempt_id: st.attempt_id, token: st.token, reason: reason, answers: st.answers, events: st.events.map(function (e) { return { type: e.type, at: e.at, sequence: e.sequence, detail: e.detail }; }), client: { started_at: st.started_iso, submitted_at: QS.isoLocal(), hidden_seconds: Math.round(st.hidden_ms / 1000), summary: QS.summarizeEvents(st.events) } }).then(function (r) {
        if (r.ok && r.result) { st.server_result = r.result; st.report = buildReport(r.result, reason); save(); showResult(st.report, r.result); }
        else { st.report = buildReport(null, reason); save(); showResult(st.report, null, r); }
      });
    }

    // ---------- Hasil ----------
    function mood(sc, sisa) {
      if (sc != null && sisa) return ['\ud83d\udcdd', 'Jawabanmu sudah diterima.', sisa + ' soal uraian belum dinilai guru. Nilai ini masih sementara dan bisa berubah.'];
      if (sc == null) return ['\ud83d\udcdd', 'Jawabanmu sudah diterima.', 'Sebagian jawaban dinilai guru. Nilai akhir menyusul.'];
      sc = Number(sc);
      return sc >= 90 ? ['\ud83c\udfc6', 'Luar biasa!', 'Hasil kerjamu sangat baik. Pertahankan!'] : sc >= 75 ? ['\ud83c\udf89', 'Hebat!', 'Kamu sudah menguasai sebagian besar materi.'] : sc >= 60 ? ['\ud83d\udc4d', 'Bagus!', 'Sedikit lagi. Ulangi bagian yang belum tepat.'] : ['\ud83d\udcaa', 'Tetap semangat!', 'Pelajari lagi materinya. Kamu pasti bisa.'];
    }
    function teksJawaban() {
      var o = ['JAWABAN KUIS: ' + (Q.title || 'Kuis'), 'Nama: ' + (st.student.name || '-') + ' | Kelas: ' + (st.student['class'] || '-'), 'Mulai: ' + st.started_iso, ''];
      st.order.forEach(function (id, i) {
        var q = qById(id), a = (st.answers[id] || []).map(String), t = a.filter(Boolean).join('; ');
        if (q && q.type === 'matching') t = QS.matchParts(q).lefts.map(function (l, k) { return l + ' = ' + (a[k] || '-'); }).join('; ');
        else if (q && q.options) t = a.map(function (x) { var p = q.options.filter(function (y) { return y.id === x; })[0]; return p ? x + '. ' + p.text : x; }).join('; ');
        o.push((i + 1) + '. ' + (q ? q.prompt : 'Soal versi sebelumnya'), 'Jawaban: ' + (t || '(kosong)'), '');
      });
      return o.join('\n');
    }
    function salin(t, cb) {
      function cad() { var ta = el('textarea', {}), ok = false; ta.value = t; document.body.append(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); cb(ok); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { cb(true); }, cad); else cad();
    }
    function cloudResult(rep, srv, failure) {
      rootEl.textContent = ''; rootEl.classList.remove('qs-run');
      rootEl.append(el('h1', {}, rep.quiz_title || 'Kuis'), el('p', { class: 'qs-muted' }, rep.student.name + (rep.student['class'] ? ' / ' + rep.student['class'] : '')));
      if (failure || !srv) {
        var buntu = failure && (failure.code === 'expired' || failure.code === 'attempt_limit' || failure.code === 'invalid'), kabar = el('p', { class: 'qs-muted', 'aria-live': 'polite' });
        rootEl.append(el('div', { class: 'qs-card qs-done' }, el('div', { class: 'qs-emo', 'aria-hidden': 'true' }, '\u23f3'), el('p', { class: 'qs-done-t' }, 'Nilai belum terkirim'), el('p', { class: 'qs-muted' }, (failure && failure.message ? failure.message + ' ' : '') + 'Jawabanmu tersimpan di perangkat ini. ' + (buntu ? 'Unduh jawaban di bawah, lalu serahkan ke guru.' : 'Periksa internet, lalu tekan Kirim ulang.')),
          buntu ? null : el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { send(st.reason || 'manual'); } }, 'Kirim ulang'),
          el('button', { type: 'button', class: 'qs-btn' + (buntu ? ' pri' : ''), onclick: function () { dl('jawaban-' + (st.student.name || 'murid').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.txt', 'text/plain', teksJawaban()); kabar.textContent = 'Berkas jawaban diunduh.'; } }, 'Unduh jawaban'),
          el('button', { type: 'button', class: 'qs-btn', onclick: function () { salin(teksJawaban(), function (ok) { kabar.textContent = ok ? 'Jawaban tersalin. Tempel di pesan ke guru.' : 'Belum bisa menyalin. Pakai Unduh jawaban.'; }); } }, 'Salin jawaban'), kabar));
        return;
      }
      var R = srv, m = mood(R.score, R.manual_pending);
      rootEl.append(el('div', { class: 'qs-card qs-done' }, el('div', { class: 'qs-emo', 'aria-hidden': 'true' }, m[0]), el('p', { class: 'qs-done-t' }, m[1]),
        el('p', { class: 'qs-done-n' }, R.score == null ? 'Menunggu penilaian guru' : el('span', {}, R.manual_pending ? 'Nilai sementara ' : '', el('b', {}, String(R.score)), ' / 100')), el('p', { class: 'qs-muted' }, m[2]),
        el('p', { class: 'qs-muted' }, 'Benar ' + (R.correct || 0) + ' · Salah ' + (R.wrong || 0) + (R.manual_pending ? ' · Dinilai guru ' + R.manual_pending : ''))),
        el('div', { class: 'qs-notice' }, 'Nilai sudah diterima guru. Jawaban tidak bisa diubah lagi.'));
    }
    function showResult(rep, srv, failure) {
      if (connected && /^https:\/\/edu\.rutusdev\.com\/api\/edu\/q\//.test(C.endpoint)) return cloudResult(rep, srv, failure);
      rootEl.textContent = ''; rootEl.classList.remove('qs-run'); var s = rep.activity_summary, R = rep.result;
      rootEl.append(el('h1', {}, 'Hasil: ' + (rep.quiz_title || 'Kuis')));
      if (failure) rootEl.append(el('div', { class: 'qs-notice' }, 'Hasil belum terkonfirmasi diterima guru (' + (failure.message || failure.code || 'gagal') + '). Jawaban Anda tersimpan di perangkat ini. Coba kirim ulang, atau unduh laporan dan kirim ke guru secara manual.', el('br'), failure.code === 'expired' || failure.code === 'inactive' || failure.code === 'attempt_limit' ? null : el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { finished = true; send(st.reason || 'manual'); } }, 'Kirim ulang')));
      else if (connected && srv) rootEl.append(el('div', { class: 'qs-notice' }, 'Hasil telah diterima dan dicatat di Spreadsheet guru.'));
      if (R.manual_pending) rootEl.append(el('div', { class: 'qs-notice' }, R.manual_pending + ' soal uraian dinilai oleh guru. Nilai di bawah belum termasuk soal uraian.'));
      if (st && st.status === 'preview') rootEl.append(el('div', { class: 'qs-notice' }, 'Pratinjau: tidak ada data yang dikirim.'));
      rootEl.append(el('div', { class: 'qs-card' }, el('div', { class: 'qs-stat' },
        el('div', {}, 'Nilai', el('b', {}, R.score == null ? 'Menunggu' : String(R.score))), el('div', {}, 'Dijawab', el('b', {}, R.answered + ' / ' + R.total_questions)), el('div', {}, 'Durasi', el('b', {}, QS.fmtDur(rep.timing.duration_seconds))), el('div', {}, 'Status', el('b', {}, R.status))),
        el('p', { class: 'qs-muted' }, rep.student.name + (rep.student['class'] ? ' / ' + rep.student['class'] : '') + ' | Mulai ' + rep.timing.started_at + ' | Selesai ' + rep.timing.submitted_at + ' | Sumber waktu: ' + rep.timing.clock_source + ' | Sumber nilai: ' + R.scoring_source)));
      rootEl.append(el('div', { class: 'qs-card' }, el('h2', {}, 'Ringkasan aktivitas browser'), el('p', {}, 'Halaman tersembunyi: ' + s.page_hidden + ' | Jendela kehilangan fokus: ' + s.window_blur + ' | Keluar layar penuh: ' + s.fullscreen_exit + ' | Peringatan: ' + s.warnings_shown), el('p', { class: 'qs-muted' }, 'Catatan ini indikator teknis. Notifikasi, panggilan, atau gangguan perangkat dapat memicunya; tidak otomatis berarti kecurangan. Jam perangkat dapat tidak akurat.')));
      if (Q.report && Q.report.include_event_timeline && rep.events.length) { var tb = el('table', {}, el('tr', {}, el('th', {}, 'Waktu'), el('th', {}, 'Kejadian'), el('th', {}, 'Catatan'))); rep.events.forEach(function (e) { tb.append(el('tr', {}, el('td', {}, e.at.slice(11, 19)), el('td', {}, QS.EVENT_LABEL[e.type] || e.type), el('td', {}, e.detail))); }); rootEl.append(el('div', { class: 'qs-card' }, el('h2', {}, 'Kronologi'), el('div', { style: 'overflow-x:auto' }, tb))); }
      var rv = srv && srv.review, canReview = Q.show_explanation !== false && (rv || (!connected && questions.some(function (q) { return q.answer_key; })));
      if (canReview) {
        var box = el('div', { class: 'qs-card' }, el('h2', {}, 'Pembahasan'));
        questions.forEach(function (q, i) {
          var a = (rep.answers || st.answers || {})[q.id], g, keyArr, exp;
          if (rv) { var x = rv[q.id] || {}; g = { correct: !!x.correct, manual: !!x.manual, ratio: x.ratio, hits: x.hits, of: x.of }; keyArr = x.key || []; exp = x.explanation; } else { g = QS.gradeOne(q, a); keyArr = QS.keyOf(q); exp = q.explanation; }
          var verdict;
          if (q.type === 'essay' || g.manual) verdict = el('span', { class: 'qs-muted' }, 'Dinilai guru. ' + (keyArr.length ? 'Pedoman: ' + keyArr.join(' ') + ' ' : ''));
          else if (g.correct) verdict = el('span', { class: 'qs-ok' }, 'Benar. ');
          else verdict = el('span', { class: 'qs-bad' }, (q.type === 'matching' && g.of && g.hits ? 'Sebagian benar (' + g.hits + ' dari ' + g.of + '). ' : 'Belum tepat. ') + 'Kunci: ' + QS.keyText(q, keyArr) + '. ');
          box.append(el('p', {}, el('b', {}, (i + 1) + '. '), q.prompt, el('br'), verdict, exp || '', q.audio ? [el('br'), el('span', { class: 'qs-muted' }, 'Teks audio: ' + q.audio.text)] : null));
        }); rootEl.append(box);
      }
      var fname = (rep.quiz_title || 'kuis').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + (rep.student.name || 'murid').toLowerCase().replace(/[^a-z0-9]+/g, '-'), text = QS.reportText(rep), json = JSON.stringify(rep, null, 2);
      var ta = el('textarea', { rows: 6, readonly: 'readonly', 'aria-label': 'Ringkasan laporan untuk disalin' }); ta.value = text;
      var acts = el('div', { class: 'qs-card qs-actions' }, el('h2', {}, 'Kirim laporan ke guru'));
      if (!connected || failure) {
        acts.append(el('p', { class: 'qs-muted' }, 'Pilih salah satu. Jika aplikasi tidak terbuka, gunakan Salin atau Unduh.'));
        var wa = QS.phone(C.whatsapp), mail = QS.email(C.email), grp = QS.group(C.group), brief = 'LAPORAN ' + QS.shortReport(rep), sent = el('p', { class: 'qs-ok', 'aria-live': 'polite' });
        function opened() { sent.textContent = 'Aplikasi dibuka. Selesaikan pengiriman di sana.'; }
        function send(label, cls, ask, go) { return el('button', { type: 'button', class: cls, onclick: function () { if (!confirm(ask)) return; go(); opened(); } }, label); }
        function openWa(n) { window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(brief), '_blank', 'noopener'); }
        if (grp) acts.append(el('p', {}, 'Grup tujuan: ', el('a', { href: grp, target: '_blank', rel: 'noopener noreferrer' }, grp), '. WhatsApp akan meminta Anda memilih obrolan: pilih grup ini. Anggota grup dapat membaca nilai Anda.'), send('Kirim ke Grup WhatsApp', 'qs-btn pri', 'Buka WhatsApp? Pilih grup kelas, lalu tekan kirim.', function () { openWa(''); }));
        if (wa) acts.append(send('WhatsApp Guru', 'qs-btn pri', 'Kirim ke WhatsApp ' + wa + '?', function () { openWa(wa); }));
        if (mail) acts.append(send('Email Guru', 'qs-btn', 'Kirim ke email ' + mail + '?', function () { location.href = 'mailto:' + mail + '?subject=' + encodeURIComponent(QS.subject(rep)) + '&body=' + encodeURIComponent('Yth. Bapak/Ibu Guru,\n\nBerikut hasil pengerjaan kuis saya:\n\n' + brief); }));
        acts.append(sent);
        if (navigator.share) acts.append(el('button', { type: 'button', class: 'qs-btn', onclick: function () { var f; try { f = new File([json], fname + '.json', { type: 'application/json' }); } catch (e) { f = null; } var d = f && navigator.canShare && navigator.canShare({ files: [f] }) ? { title: 'Hasil kuis', text: text, files: [f] } : { title: 'Hasil kuis', text: text }; navigator.share(d).catch(function () { }); } }, 'Bagikan'));
      }
      acts.append(el('button', { type: 'button', class: 'qs-btn', onclick: function () { if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { ta.select(); }, function () { ta.select(); }); else { ta.select(); document.execCommand('copy'); } } }, 'Salin ringkasan'), el('button', { type: 'button', class: 'qs-btn', onclick: function () { dl(fname + '.json', 'application/json', json); } }, 'Unduh JSON'), el('button', { type: 'button', class: 'qs-btn', onclick: function () { dl(fname + '.csv', 'text/csv', QS.reportCSV(rep)); } }, 'Unduh CSV'), el('button', { type: 'button', class: 'qs-btn', onclick: function () { window.print(); } }, 'Cetak / PDF'), ta);
      rootEl.append(acts);
      if (opts.preview) rootEl.append(el('button', { type: 'button', class: 'qs-btn', onclick: intro }, 'Ulangi pratinjau'));
    }
    intro();
  }
  root.QSEngine = { run: run };
})(typeof globalThis !== 'undefined' ? globalThis : this);
