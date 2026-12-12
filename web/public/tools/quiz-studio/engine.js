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
  function run(rootEl, pkg, opts) {
    opts = opts || {};
    var Q = pkg.quiz, questions = pkg.questions, G = Q.exam_guard || {}, guardOn = !!G.enabled && !opts.preview, C = Q.collect || { mode: 'basic' };
    var connected = C.mode === 'connected' && !!C.endpoint && !opts.preview, KEY = 'qs.att.' + Q.id + '.v' + (Q.version || 1);
    var st = null, timerId = null, saveId = null, offset = 0, last = 0, ui = {}, finished = false, hiddenAt = 0, handlers = [], frozen = false;
    rootEl.textContent = ''; rootEl.classList.add('qs-root');

    function now() { return Date.now() + offset; }
    function log(type, detail) {
      if (!st || st.events.length >= 400) { if (st) st.dropped = (st.dropped || 0) + 1; return; }
      st.events.push({ type: type, at: QS.isoLocal(new Date(now())), sequence: ++st.seq, t_ms: Math.round(performance.now() - st.perf0), detail: detail || '' }); save();
    }
    function save() { if (st && !opts.preview) lsSet(KEY, st); }

    function post(action, body) {
      var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 25000); body.action = action;
      return fetch(C.endpoint, { method: 'POST', body: JSON.stringify(body), signal: ctl.signal, redirect: 'follow' }).then(function (r) { clearTimeout(to); return r.json(); }).catch(function (e) { clearTimeout(to); return { ok: false, code: 'network', message: 'Tidak dapat terhubung ke server pengumpul hasil.' }; });
    }

    // ---------- Intro ----------
    function intro() {
      rootEl.textContent = '';
      var prev = !opts.preview && lsGet(KEY), name = el('input', { type: 'text', id: 'qs-name', maxlength: 80, autocomplete: 'name' }), kls = el('input', { type: 'text', id: 'qs-class', maxlength: 40 }), num = el('input', { type: 'text', id: 'qs-num', maxlength: 8, inputmode: 'numeric' }), err = el('p', { class: 'qs-bad', 'aria-live': 'polite' });
      var idn = Q.identity || {}, gtxt = guardOn ? 'Pengawasan browser aktif (' + ({ relaxed: 'Santai', standard: 'Standar', strict: 'Ketat' }[G.policy] || 'Standar') + '): perpindahan halaman, kehilangan fokus, dan keluar layar penuh dicatat dalam laporan. Notifikasi atau gangguan perangkat dapat memicu pencatatan; catatan ini indikator teknis, bukan tuduhan.' : '';
      var info = [Q.duration_seconds ? 'Durasi: ' + Math.round(Q.duration_seconds / 60) + ' menit' : 'Tanpa batas waktu', questions.length + ' soal', Q.attempt_limit ? 'Batas percobaan: ' + Q.attempt_limit : 'Percobaan tidak dibatasi'].join(' | ');
      rootEl.append(el('h1', {}, Q.title || 'Kuis'), el('p', { class: 'qs-muted' }, info), gtxt ? el('div', { class: 'qs-notice' }, gtxt) : null, opts.preview ? el('div', { class: 'qs-notice' }, 'Mode pratinjau: pengawasan dan pengiriman hasil dinonaktifkan.') : null);
      if (prev && prev.status === 'submitted' && prev.report && Q.attempt_limit === 1) { rootEl.append(el('div', { class: 'qs-notice' }, 'Kuis ini sudah dikumpulkan dari perangkat ini.'), el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { st = prev; showResult(prev.report, prev.server_result); } }, 'Lihat hasil')); return; }
      if (prev && prev.status === 'running' && prev.q_version === (Q.version || 1)) {
        rootEl.append(el('div', { class: 'qs-card' }, el('b', {}, 'Ada pengerjaan yang belum selesai atas nama ' + (prev.student.name || '-') + '.'), el('br'), el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { resume(prev); } }, 'Lanjutkan'), el('button', { type: 'button', class: 'qs-btn', onclick: function () { lsDel(KEY); intro(); } }, 'Mulai baru')));
        return;
      }
      var f = el('div', { class: 'qs-card' }, el('div', { class: 'qs-fld' }, el('label', { for: 'qs-name' }, 'Nama lengkap'), name), idn.ask_class !== false ? el('div', { class: 'qs-fld' }, el('label', { for: 'qs-class' }, 'Kelas'), kls) : null, idn.ask_number ? el('div', { class: 'qs-fld' }, el('label', { for: 'qs-num' }, 'Nomor absen (opsional)'), num) : null, err);
      var go = el('button', { type: 'button', class: 'qs-btn pri' }, 'Mulai mengerjakan');
      go.addEventListener('click', function () {
        var s = { name: name.value.trim(), 'class': kls.value.trim(), number: num.value.trim() };
        if (!s.name) { err.textContent = 'Isi nama terlebih dahulu.'; return; } if (idn.ask_class !== false && !s['class']) { err.textContent = 'Isi kelas terlebih dahulu.'; return; }
        go.disabled = true; err.textContent = '';
        var fsP = guardOn && rootEl.requestFullscreen ? rootEl.requestFullscreen().then(function () { return 'ok'; }, function () { return 'denied'; }) : Promise.resolve(guardOn ? 'unsupported' : 'skip');
        fsP.then(function (fs) {
          if (!connected) return begin(s, fs, null);
          err.textContent = 'Menghubungi server...';
          return post('start', { quiz_id: Q.id, quiz_version: Q.version || 1, student_name: s.name, student_class: s['class'], student_number: s.number }).then(function (r) {
            if (!r.ok) { go.disabled = false; err.textContent = r.message || 'Gagal memulai (' + (r.code || 'error') + ').'; if (document.fullscreenElement) document.exitFullscreen(); return; }
            begin(s, fs, r);
          });
        });
      });
      rootEl.append(f, go);
    }

    function begin(student, fs, srv) {
      var order = questions.map(function (q) { return q.id; });
      if (Q.shuffle) for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
      var t0 = Date.now(); offset = 0; var deadline = Q.duration_seconds ? t0 + Q.duration_seconds * 1000 : 0, aid = 'att-' + t0.toString(36) + Math.random().toString(36).slice(2, 8), token = '';
      if (srv) { offset = (srv.now_ms || t0) - t0; t0 = srv.started_at_ms || t0; aid = srv.attempt_id; token = srv.token; deadline = srv.deadline_ms || 0; }
      st = { q_version: Q.version || 1, status: 'running', attempt_id: aid, token: token, student: student, order: order, cur: 0, answers: {}, events: [], seq: 0, dropped: 0, started_ms: t0, started_iso: QS.isoLocal(new Date(t0)), deadline_ms: deadline, offset: offset, perf0: performance.now(), hidden_ms: 0, warnings: 0, violations: 0, clock_source: srv ? 'server' : 'client', fs: fs };
      log('attempt_started'); if (fs === 'denied') log('fullscreen_denied'); if (fs === 'unsupported') log('fullscreen_unsupported'); if (fs === 'ok') log('fullscreen_enter');
      mount();
    }
    function resume(prev) {
      st = prev; offset = st.offset || 0; st.perf0 = performance.now() - ((st.events[st.events.length - 1] || {}).t_ms || 0);
      if (guardOn && rootEl.requestFullscreen) rootEl.requestFullscreen().catch(function () { });
      log('attempt_resumed'); mount();
    }

    // ---------- Pengerjaan ----------
    function qById(id) { for (var i = 0; i < questions.length; i++) if (questions[i].id === id) return questions[i]; }
    function answered(id) { var a = st.answers[id]; return a && a.length && String(a[0]).trim() !== ''; }
    function mount() {
      finished = false; rootEl.textContent = '';
      ui.timer = el('span', { class: 'qs-timer', 'aria-live': 'off' }); ui.prog = el('span', { class: 'qs-muted' });
      ui.body = el('div', {}); ui.nav = el('div', { class: 'qs-nav', role: 'group', 'aria-label': 'Navigasi soal' }); ui.msg = el('p', { class: 'qs-muted', 'aria-live': 'polite' });
      rootEl.append(el('div', { class: 'qs-bar' }, el('b', {}, Q.title || 'Kuis'), ui.prog, ui.timer), ui.body, ui.nav, ui.msg);
      installGuard(); tick(); timerId = setInterval(tick, 1000); saveId = setInterval(save, 5000); render();
    }
    function tick() {
      if (finished) return; if (!st.deadline_ms) { ui.timer.textContent = ''; return; }
      var left = Math.max(0, Math.round((st.deadline_ms - now()) / 1000)); ui.timer.textContent = Math.floor(left / 60) + ':' + QS.pad(left % 60); ui.timer.className = 'qs-timer' + (left <= 60 ? ' low' : '');
      if (left <= 0) { log('timer_expired'); submit('timeout'); }
    }
    function setAns(q, v) { st.answers[q.id] = [v]; save(); ui.prog.textContent = prog(); paintNav(); }
    function prog() { var n = 0; st.order.forEach(function (id) { if (answered(id)) n++; }); return n + ' / ' + questions.length + ' dijawab'; }
    function paintNav() { ui.nav.textContent = ''; st.order.forEach(function (id, i) { var b = el('button', { type: 'button', class: (answered(id) ? 'done ' : '') + (i === st.cur ? 'cur' : ''), 'aria-label': 'Soal ' + (i + 1) + (answered(id) ? ' sudah dijawab' : ''), onclick: function () { if (frozen) return; st.cur = i; render(); } }, String(i + 1)); ui.nav.append(b); }); }
    function render() {
      var id = st.order[st.cur], q = qById(id), cur = (st.answers[id] || [])[0]; ui.body.textContent = ''; ui.prog.textContent = prog();
      var card = el('div', { class: 'qs-card' }, q.section ? el('div', { class: 'qs-muted' }, q.section) : null, el('h2', {}, (st.cur + 1) + '. ' + q.prompt));
      if (q.image) { var f = fig(q.image); if (q.image.pos === 'before') card.insertBefore(f, card.querySelector('h2')); else card.append(f); }
      if (q.type === 'short_answer') {
        var inp = el('input', { type: 'text', 'aria-label': 'Jawaban soal ' + (st.cur + 1), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }); inp.value = cur || '';
        inp.addEventListener('input', function () { setAns(q, inp.value); }); if (guardOn && G.block_clipboard) inp.addEventListener('paste', function (e) { e.preventDefault(); log('paste_blocked'); }); card.append(inp);
      } else {
        q.options.forEach(function (o) {
          var r = el('input', { type: 'radio', name: 'qs-' + q.id, value: o.id }); r.checked = cur === o.id;
          var lab = el('label', { class: 'qs-opt' + (r.checked ? ' sel' : '') }, r, el('span', {}, (q.type === 'multiple_choice' ? o.id + '. ' : '') + o.text, o.image ? fig(o.image) : null));
          r.addEventListener('change', function () { setAns(q, o.id); [].forEach.call(card.querySelectorAll('.qs-opt'), function (x) { x.classList.remove('sel'); }); lab.classList.add('sel'); }); card.append(lab);
        });
      }
      var prev = el('button', { type: 'button', class: 'qs-btn', onclick: function () { if (st.cur > 0) { st.cur--; render(); } } }, 'Sebelumnya'); prev.disabled = st.cur === 0;
      var last = st.cur === st.order.length - 1, next = last ? el('button', { type: 'button', class: 'qs-btn pri', onclick: confirmSubmit }, 'Kumpulkan') : el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { st.cur++; render(); } }, 'Berikutnya');
      ui.body.append(card, prev, next, last ? null : el('button', { type: 'button', class: 'qs-btn', onclick: confirmSubmit }, 'Kumpulkan sekarang')); paintNav(); save();
    }
    function confirmSubmit() {
      var blank = 0; st.order.forEach(function (id) { if (!answered(id)) blank++; });
      var ov = el('div', { class: 'qs-overlay', role: 'dialog', 'aria-modal': 'true' }, el('div', {}, el('h2', {}, 'Kumpulkan jawaban?'), el('p', {}, blank ? blank + ' soal belum dijawab. Setelah dikumpulkan, jawaban tidak dapat diubah.' : 'Semua soal sudah dijawab. Setelah dikumpulkan, jawaban tidak dapat diubah.'),
        el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { ov.remove(); submit('manual'); } }, 'Ya, kumpulkan'), el('button', { type: 'button', class: 'qs-btn', onclick: function () { ov.remove(); } }, 'Kembali')));
      rootEl.append(ov);
    }

    // ---------- Exam Guard ----------
    function on(target, ev, fn) { target.addEventListener(ev, fn); handlers.push([target, ev, fn]); }
    function installGuard() {
      if (!guardOn) return;
      on(document, 'visibilitychange', function () { if (finished) return; if (document.hidden) { hiddenAt = performance.now(); log('page_hidden'); violation(); } else { if (hiddenAt) st.hidden_ms += performance.now() - hiddenAt; hiddenAt = 0; log('page_visible'); tick(); } });
      on(window, 'blur', function () { if (finished) return; log('window_blur'); violation(); });
      on(window, 'focus', function () { if (finished) return; log('window_focus'); });
      on(document, 'fullscreenchange', function () { if (finished) return; if (document.fullscreenElement) log('fullscreen_enter'); else { log('fullscreen_exit'); violation(); } });
      on(window, 'beforeunload', function (e) { if (finished) return; log('navigation_attempt'); e.preventDefault(); e.returnValue = ''; });
      if (G.block_clipboard) ['copy', 'cut'].forEach(function (n) { on(rootEl, n, function (e) { e.preventDefault(); log(n + '_blocked'); }); });
      if (G.block_contextmenu) on(rootEl, 'contextmenu', function (e) { e.preventDefault(); log('contextmenu_blocked'); });
    }
    function removeGuard() { handlers.forEach(function (h) { h[0].removeEventListener(h[1], h[2]); }); handlers = []; }
    function violation() {
      var t = performance.now(); if (t - last < 1500 || G.policy === 'relaxed' || frozen) return; last = t; st.violations++;
      var strict = G.policy === 'strict' && st.violations >= (G.warning_threshold || 3);
      if (strict && G.action === 'auto_submit') { log('warning_shown', 'ambang tercapai'); st.warnings++; log('attempt_auto_submitted'); submit('auto'); return; }
      st.warnings++; log('warning_shown', 'kejadian ke-' + st.violations);
      var msg = 'Halaman sempat tidak aktif atau layar penuh berakhir. Kejadian ini dicatat dalam laporan aktivitas.', ov = el('div', { class: 'qs-overlay', role: 'alertdialog', 'aria-modal': 'true' }), box = el('div', {}, el('h2', {}, 'Pemberitahuan'), el('p', {}, msg));
      if (strict && G.action === 'freeze') {
        frozen = true; log('freeze_applied'); var s = 30, p = el('p', { class: 'qs-timer' }, 'Dijeda ' + s + ' detik'), iv = setInterval(function () { s--; p.textContent = 'Dijeda ' + s + ' detik'; if (s <= 0) { clearInterval(iv); frozen = false; ov.remove(); } }, 1000); box.append(p);
      } else {
        box.append(el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { ov.remove(); if (guardOn && rootEl.requestFullscreen && !document.fullscreenElement) rootEl.requestFullscreen().catch(function () { }); } }, 'Mengerti'));
      }
      ov.append(box); rootEl.append(ov);
    }

    // ---------- Submit & laporan ----------
    function buildReport(srv, reason) {
      var ended = srv && srv.finished_ms ? srv.finished_ms : now(), g = QS.grade(questions.some(function (q) { return q.answer_key; }) ? questions : [], st.answers);
      var answeredN = 0; st.order.forEach(function (id) { if (answered(id)) answeredN++; });
      var dur = srv && srv.duration_seconds != null ? srv.duration_seconds : Math.round((ended - st.started_ms) / 1000), res = srv || null;
      var rep = { report_version: 1, quiz_id: Q.id, quiz_title: Q.title, quiz_version: Q.version || 1, attempt_id: st.attempt_id, student: { name: st.student.name, 'class': st.student['class'], number: st.student.number },
        timing: { started_at: st.started_iso, submitted_at: QS.isoLocal(new Date(ended)), duration_seconds: dur, active_seconds: Math.max(0, Math.round(dur - st.hidden_ms / 1000)), hidden_seconds: Math.round(st.hidden_ms / 1000), clock_source: st.clock_source },
        result: { score: res ? res.score : (connected ? null : g.score), total_questions: questions.length, answered: answeredN, unanswered: questions.length - answeredN, correct: res ? res.correct : (connected ? null : g.correct), wrong: res ? res.wrong : (connected ? null : g.wrong), status: reason === 'timeout' ? 'timeout' : (reason === 'auto' ? 'auto_submitted' : 'submitted'), scoring_source: res ? 'apps_script' : (connected ? 'pending_server' : 'browser') },
        activity_summary: QS.summarizeEvents(st.events), events: st.events.map(function (e) { return { type: e.type, at: e.at, sequence: e.sequence, detail: e.detail }; }), events_dropped: st.dropped || 0, exam_guard_policy: guardOn ? G.policy : 'off' };
      if (Q.report && Q.report.include_answers) rep.answers = st.answers;
      return rep;
    }
    function submit(reason) {
      if (finished) return; finished = true; clearInterval(timerId); clearInterval(saveId); removeGuard(); if (document.fullscreenElement) document.exitFullscreen().catch(function () { });
      log(reason === 'auto' ? 'attempt_auto_submitted' : 'attempt_submitted', reason); st.status = 'submitted'; st.reason = reason;
      if (opts.preview) { var rp = buildReport(null, reason); st.status = 'preview'; return showResult(rp, null); }
      if (!connected) { var r = buildReport(null, reason); st.report = r; save(); return showResult(r, null); }
      send(reason);
    }
    function send(reason) {
      rootEl.textContent = ''; rootEl.append(el('div', { class: 'qs-card' }, el('h2', {}, 'Mengirim hasil...'), el('p', { class: 'qs-muted' }, 'Jangan tutup halaman ini sampai konfirmasi muncul.')));
      post('submit', { quiz_id: Q.id, quiz_version: Q.version || 1, attempt_id: st.attempt_id, token: st.token, reason: reason, answers: st.answers, events: st.events.map(function (e) { return { type: e.type, at: e.at, sequence: e.sequence, detail: e.detail }; }), client: { started_at: st.started_iso, submitted_at: QS.isoLocal(), hidden_seconds: Math.round(st.hidden_ms / 1000), summary: QS.summarizeEvents(st.events) } }).then(function (r) {
        if (r.ok && r.result) { st.server_result = r.result; st.report = buildReport(r.result, reason); save(); showResult(st.report, r.result); }
        else { st.report = buildReport(null, reason); save(); showResult(st.report, null, r); }
      });
    }

    // ---------- Hasil ----------
    function showResult(rep, srv, failure) {
      rootEl.textContent = ''; var s = rep.activity_summary, R = rep.result;
      rootEl.append(el('h1', {}, 'Hasil: ' + (rep.quiz_title || 'Kuis')));
      if (failure) rootEl.append(el('div', { class: 'qs-notice' }, 'Hasil belum terkonfirmasi diterima guru (' + (failure.message || failure.code || 'gagal') + '). Jawaban Anda tersimpan di perangkat ini. Coba kirim ulang, atau unduh laporan dan kirim ke guru secara manual.', el('br'), failure.code === 'expired' || failure.code === 'inactive' || failure.code === 'attempt_limit' ? null : el('button', { type: 'button', class: 'qs-btn pri', onclick: function () { finished = true; send(st.reason || 'manual'); } }, 'Kirim ulang')));
      else if (connected && srv) rootEl.append(el('div', { class: 'qs-notice' }, 'Hasil telah diterima dan dicatat di Spreadsheet guru.'));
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
          var a = (rep.answers || st.answers || {})[q.id], g, key, exp;
          if (rv) { var x = rv[q.id] || {}; g = { correct: !!x.correct }; key = (x.key || []).join(' / '); exp = x.explanation; } else { g = QS.gradeOne(q, a); key = q.type === 'multiple_choice' ? q.answer_key[0] : q.answer_key.join(' / '); exp = q.explanation; }
          box.append(el('p', {}, el('b', {}, (i + 1) + '. '), q.prompt, el('br'), el('span', { class: g.correct ? 'qs-ok' : 'qs-bad' }, g.correct ? 'Benar. ' : 'Belum tepat. Kunci: ' + key + '. '), exp || ''));
        }); rootEl.append(box);
      }
      var fname = (rep.quiz_title || 'kuis').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + (rep.student.name || 'siswa').toLowerCase().replace(/[^a-z0-9]+/g, '-'), text = QS.reportText(rep), json = JSON.stringify(rep, null, 2);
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
