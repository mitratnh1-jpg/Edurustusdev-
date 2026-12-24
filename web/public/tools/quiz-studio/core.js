(function (root) {
  var QS = root.QS = root.QS || {};
  QS.SCHEMA_VERSION = 2;
  QS.PARSER_VERSION = '1.0';
  var LETTERS = 'ABCDEFGH';
  var TYPES = { multiple_choice: 'Pilihan Ganda', multiple_select: 'Pilihan Ganda Kompleks', matching: 'Menjodohkan', short_answer: 'Isian Singkat', essay: 'Uraian', true_false: 'Benar / Salah' };
  QS.TYPES = TYPES;
  // Bentuk tes yang bisa dicentang guru (Benar/Salah hanya dipertahankan untuk kuis lama).
  var FORMS = ['multiple_choice', 'multiple_select', 'matching', 'short_answer', 'essay'];
  QS.FORMS = FORMS;
  QS.formsOf = function (qz) {
    var f = qz.quiz.forms;
    if (!Array.isArray(f)) { f = []; qz.questions.forEach(function (q) { if (FORMS.indexOf(q.type) > -1 && f.indexOf(q.type) < 0) f.push(q.type); }); if (!f.length) f = ['multiple_choice']; }
    return FORMS.filter(function (t) { return f.indexOf(t) > -1; });
  };
  QS.LETTERS = LETTERS;

  function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  QS.uid = uid;
  function str(v, max) { return String(v == null ? '' : v).slice(0, max || 2000); }
  function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  QS.norm = norm;

  QS.defaultSettings = function () {
    return {
      shuffle: false, show_explanation: true, duration_seconds: 0, attempt_limit: 1,
      identity: { ask_class: true, ask_number: false },
      exam_guard: { enabled: true, policy: 'standard', warning_threshold: 3, action: 'warn_only', block_clipboard: false, block_contextmenu: false },
      report: { include_answers: true, include_event_timeline: true },
      collect: { mode: 'basic', whatsapp: '', group: '', email: '', endpoint: '' }
    };
  };

  QS.blankQuestion = function (type, section) {
    var q = { id: uid('q'), type: type, prompt: '', options: [], answer_key: [], explanation: '', points: 1, section: section || '', review: false, notes: [] };
    if (type === 'multiple_choice') { q.options = [0, 1, 2, 3].map(function (i) { return { id: LETTERS[i], text: '' }; }); q.answer_key = ['A']; }
    if (type === 'multiple_select') { q.options = [0, 1, 2, 3].map(function (i) { return { id: LETTERS[i], text: '' }; }); q.answer_key = []; }
    if (type === 'matching') { q.pairs = [{ left: '', right: '' }, { left: '', right: '' }, { left: '', right: '' }]; }
    if (type === 'true_false') { q.options = [{ id: 'true', text: 'Benar' }, { id: 'false', text: 'Salah' }]; q.answer_key = ['true']; }
    return q;
  };

  QS.blankQuiz = function () {
    var s = QS.defaultSettings();
    return { schema_version: 2, quiz: { id: uid('quiz'), title: '', subject: '', class_label: '', version: 1, registered_hash: '', created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      shuffle: s.shuffle, show_explanation: s.show_explanation, duration_seconds: s.duration_seconds, attempt_limit: s.attempt_limit, identity: s.identity, exam_guard: s.exam_guard, report: s.report, collect: s.collect }, questions: [] };
  };

  // ---------- Menjodohkan & kunci jawaban ----------
  // Model simpan: q.pairs = [{left, right}]. Paket murid memakai q.lefts + q.rights (urutan abjad, bukan urutan kunci)
  // dan, bila kunci dibawa, q.answer_key = daftar teks kanan menurut urutan kiri.
  QS.keyOf = function (q) { return q.type === 'matching' && Array.isArray(q.pairs) ? q.pairs.map(function (p) { return p.right; }) : (q.answer_key || []); };
  QS.matchParts = function (q) {
    if (Array.isArray(q.lefts) && Array.isArray(q.rights)) return { lefts: q.lefts, rights: q.rights };
    var seen = {}, rights = [], pairs = q.pairs || [];
    pairs.forEach(function (p) { var k = norm(p.right); if (k && !seen[k]) { seen[k] = 1; rights.push(p.right); } });
    return { lefts: pairs.map(function (p) { return p.left; }), rights: rights };
  };
  // "Kucing = Cat; Anjing = Dog" atau satu pasangan per baris. Pemisah: =  =>  ->  |
  QS.parsePairs = function (text) {
    return String(text == null ? '' : text).split(/[\n;]+/).map(function (ln) { var m = /^\s*(.+?)\s*(?:=>|->|\||=)\s*(.+?)\s*$/.exec(ln); return m ? { left: str(m[1], 200), right: str(m[2], 200) } : null; }).filter(Boolean).slice(0, 10);
  };
  QS.isAnswered = function (q, ans) {
    var a = Array.isArray(ans) ? ans : (ans == null ? [] : [ans]);
    if (q.type === 'multiple_select' || q.type === 'matching') return a.some(function (x) { return String(x == null ? '' : x).trim() !== ''; });
    return a.length > 0 && String(a[0]).trim() !== '';
  };
  // Pilihan ganda kompleks: kunci dan jawaban dibandingkan sebagai himpunan huruf.
  function letterSet(a) { var o = {}, r = []; (a || []).forEach(function (x) { var L = String(x).toUpperCase().trim(); if (L && !o[L]) { o[L] = 1; r.push(L); } }); return r.sort(); }
  // Teks kunci untuk pembahasan dan lembar cetak. key bawaan = kunci di soal; untuk hasil server, kirim key dari server.
  QS.keyText = function (q, key) {
    key = key || QS.keyOf(q);
    if (q.type === 'multiple_choice') { var o = (q.options || []).filter(function (x) { return x.id === key[0]; })[0]; return key[0] + (o && o.text ? '. ' + o.text : ''); }
    if (q.type === 'multiple_select') return letterSet(key).join(', ');
    if (q.type === 'true_false') return key[0] === 'true' ? 'Benar' : 'Salah';
    if (q.type === 'matching') { var mp = QS.matchParts(q); return mp.lefts.map(function (l, i) { return l + ' \u2192 ' + (key[i] || '?'); }).join('; '); }
    if (q.type === 'essay') return key.join(' ');
    return key.join(' / ');
  };

  function mergeDeep(base, add) {
    var o = {}; Object.keys(base).forEach(function (k) { o[k] = base[k]; });
    if (add && typeof add === 'object') Object.keys(add).forEach(function (k) {
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) o[k] = mergeDeep(base[k], add[k]); else if (add[k] !== undefined && typeof add[k] !== 'object') o[k] = add[k];
    });
    return o;
  }

  // ---------- Gambar ----------
  QS.IMAGE_MAX = 200 * 1024; QS.IMAGE_TOTAL = 10 * 1024 * 1024;
  var DATA_IMG = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/]+={0,2}$/;
  QS.imageBytes = function (s) { return /^data:/.test(s) ? Math.floor((s.length - s.indexOf(',') - 1) * 3 / 4) - (/==$/.test(s) ? 2 : /=$/.test(s) ? 1 : 0) : 0; };
  QS.imageUrl = function (v) {
    var u; try { u = new URL(String(v || '').trim()); } catch (e) { return ''; }
    var host = u.hostname.toLowerCase();
    if (u.protocol !== 'https:' || u.username || u.password || u.href.length > 1000 || host.indexOf('.') < 0 || host.charAt(0) === '[' || /\.(local|internal|localhost)\.?$/.test(host) || /^[\d.]+$/.test(host)) return '';
    if (host === 'drive.google.com') { var m = /\/file\/d\/([\w-]+)/.exec(u.pathname), id = m ? m[1] : u.searchParams.get('id'); return /^[\w-]{10,}$/.test(id || '') ? 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1280' : ''; }
    return u.href;
  };
  function cleanImage(i) {
    if (!i || typeof i.src !== 'string') return null;
    var src = DATA_IMG.test(i.src) && QS.imageBytes(i.src) <= QS.IMAGE_MAX ? i.src : QS.imageUrl(i.src);
    return src ? { src: src, caption: str(i.caption, 200), pos: i.pos === 'before' ? 'before' : 'after', size: /^[sml]$/.test(i.size) ? i.size : 'm' } : null;
  }
  // ---------- Video (YouTube / TikTok / Instagram) ----------
  // Yang disimpan hanya {provider, id, kind?, start?, caption?}. URL embed SELALU dibangun ulang dari pola tetap di bawah,
  // sehingga isi berkas kuis (atau tautan) tidak bisa menyuntikkan alamat lain ke dalam iframe.
  QS.MAX_VIDEOS = 30;
  QS.VIDEO_PROVIDERS = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram' };
  var YT_ID = /^[\w-]{11}$/, TT_ID = /^\d{8,25}$/, IG_ID = /^[\w-]{5,40}$/, IG_KIND = /^(p|reel|tv)$/;
  function ytStart(raw) {
    var m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(String(raw || '').trim()); if (!m || !m[0]) return 0;
    var n = (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0); return Math.min(43200, n);
  }
  function videoFromUrl(raw) {
    var t = String(raw == null ? '' : raw).trim(), u;
    if (!t) return { ok: false, msg: 'Tempel tautan video terlebih dahulu.' };
    if (t.length > 500) return { ok: false, msg: 'Tautan terlalu panjang.' };
    if (!/^https?:\/\//i.test(t)) t = 'https://' + t;
    try { u = new URL(t); } catch (e) { return { ok: false, msg: 'Tautan video tidak valid.' }; }
    if (u.username || u.password) return { ok: false, msg: 'Tautan video tidak valid.' };
    var host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, ''), parts = u.pathname.split('/').filter(Boolean), id = '', m;
    if (host === 'youtu.be') id = parts[0] || '';
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (parts[0] === 'watch') id = u.searchParams.get('v') || ''; else if (/^(shorts|embed|live|v)$/.test(parts[0] || '')) id = parts[1] || '';
    }
    if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (!YT_ID.test(id)) return { ok: false, msg: 'Tautan YouTube tidak dikenali. Gunakan tautan video (watch, youtu.be, atau shorts), bukan daftar putar atau kanal.' };
      return { ok: true, video: { provider: 'youtube', id: id, start: ytStart(u.searchParams.get('t') || u.searchParams.get('start')) } };
    }
    if (host === 'tiktok.com') {
      if (parts[0] === 'embed' || parts[0] === 'player') id = parts[parts.length - 1] || '';
      else if ((m = /^video$/.exec(parts[1] || ''))) id = parts[2] || '';
      if (!TT_ID.test(id)) return { ok: false, msg: 'Tautan TikTok harus lengkap dan memuat /video/ diikuti angka. Tautan pendek (vm.tiktok.com atau /t/) tidak bisa dipakai: buka dahulu di peramban lalu salin alamat lengkapnya.' };
      return { ok: true, video: { provider: 'tiktok', id: id } };
    }
    if (host === 'vm.tiktok.com' || host === 'vt.tiktok.com') return { ok: false, msg: 'Tautan pendek TikTok tidak bisa dipakai. Buka dahulu di peramban lalu salin alamat lengkap yang memuat /video/ dan angka.' };
    if (host === 'instagram.com') {
      var k = parts[0] === 'reels' ? 'reel' : parts[0], c = parts[1];
      if (parts.length >= 3 && !IG_KIND.test(k)) { k = parts[1] === 'reels' ? 'reel' : parts[1]; c = parts[2]; }
      if (!IG_KIND.test(k || '') || !IG_ID.test(c || '')) return { ok: false, msg: 'Tautan Instagram harus berupa postingan (/p/), reel (/reel/), atau IGTV (/tv/) yang publik.' };
      return { ok: true, video: { provider: 'instagram', id: c, kind: k } };
    }
    return { ok: false, msg: 'Hanya tautan YouTube, TikTok, atau Instagram yang didukung.' };
  }
  // Menerima URL (teks) atau objek hasil simpan; mengembalikan objek video bersih atau null.
  QS.videoParse = function (v) {
    if (v && typeof v === 'object') {
      var o = null;
      if (v.provider === 'youtube' && YT_ID.test(String(v.id))) o = { provider: 'youtube', id: String(v.id), start: Math.min(43200, Math.max(0, parseInt(v.start, 10) || 0)) };
      else if (v.provider === 'tiktok' && TT_ID.test(String(v.id))) o = { provider: 'tiktok', id: String(v.id) };
      else if (v.provider === 'instagram' && IG_ID.test(String(v.id)) && IG_KIND.test(String(v.kind))) o = { provider: 'instagram', id: String(v.id), kind: String(v.kind) };
      if (!o) return { ok: false, msg: 'Data video tidak valid.' };
      o.caption = str(v.caption, 200); return { ok: true, video: o };
    }
    return videoFromUrl(v);
  };
  QS.videoInfo = function (v) { var r = QS.videoParse(v); return r.ok ? r.video : null; };
  // URL yang akan dimuat iframe. Hanya tiga host tetap; murid tidak pernah diberi tautan ini sebagai <a>.
  QS.videoEmbed = function (v) {
    if (v.provider === 'youtube') return 'https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0&playsinline=1&fs=0&iv_load_policy=3&cc_load_policy=0' + (v.start ? '&start=' + v.start : '');
    if (v.provider === 'tiktok') return 'https://www.tiktok.com/player/v1/' + v.id + '?controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=0&timestamp=0&loop=0&autoplay=0&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0';
    return 'https://www.instagram.com/' + v.kind + '/' + v.id + '/embed/';
  };
  // Tautan asli: hanya untuk guru (pratinjau editor, lembar cetak). Tidak dirender di layar murid.
  QS.videoWatchUrl = function (v) {
    if (v.provider === 'youtube') return 'https://youtu.be/' + v.id + (v.start ? '?t=' + v.start : '');
    if (v.provider === 'tiktok') return 'https://www.tiktok.com/video/' + v.id;
    return 'https://www.instagram.com/' + v.kind + '/' + v.id + '/';
  };
  QS.videos = function (qz) { return qz.questions.filter(function (q) { return q.video; }).map(function (q) { return q.video; }); };

  QS.images = function (qz) { var a = []; qz.questions.forEach(function (q) { if (q.image) a.push(q.image); (q.options || []).forEach(function (o) { if (o.image) a.push(o.image); }); }); return a; };
  QS.imageTotal = function (qz) { return QS.images(qz).reduce(function (n, i) { return n + QS.imageBytes(i.src); }, 0); };

  QS.audioInfo = function (v) {
    var o = v && typeof v === 'object' ? { text: v.text, lang: v.lang, show: !!v.show } : { text: v, lang: '', show: false }, t = str(o.text, 2000), m = /^([\s\S]*?)\s*\|\s*(?:bahasa|lang)\s*[:=]\s*([A-Za-z]{2}(?:[-_][A-Za-z]{2})?)\s*$/i.exec(t);
    if (m) { t = m[1]; o.lang = m[2]; }
    t = t.trim().slice(0, 1500); if (!t) return null;
    var k = /^([a-z]{2})(?:[-_]([a-z]{2}))?$/i.exec(String(o.lang || '').trim()), r = { text: t, lang: k ? k[1].toLowerCase() + (k[2] ? '-' + k[2].toUpperCase() : '') : 'id-ID' };
    if (o.show) r.show = true;
    return r;
  };

  function cleanQuestion(q, i) {
    var type = TYPES[q.type] ? q.type : 'short_answer', out = QS.blankQuestion(type, str(q.section, 120));
    out.id = str(q.id, 60) || ('q' + (i + 1)); out.prompt = str(q.prompt, 2000); out.explanation = str(q.explanation, 2000);
    out.points = Math.min(100, Math.max(0, Number(q.points) || 1)); out.review = !!q.review; out.notes = Array.isArray(q.notes) ? q.notes.slice(0, 10).map(function (n) { return str(n, 200); }) : [];
    if (type === 'multiple_choice' || type === 'multiple_select') {
      var opts = (Array.isArray(q.options) ? q.options : []).slice(0, 8).map(function (o, k) { var r = { id: LETTERS[k], text: str(o && o.text != null ? o.text : o, 500) }, im = cleanImage(o && o.image); if (im) r.image = im; return r; });
      while (opts.length < 2) opts.push({ id: LETTERS[opts.length], text: '' });
      out.options = opts; var key = Array.isArray(q.answer_key) ? q.answer_key.map(function (x) { return str(x, 4).toUpperCase(); }) : [];
      var okIds = function (x) { return opts.some(function (o) { return o.id === x; }); };
      if (type === 'multiple_choice') out.answer_key = key.length && okIds(key[0]) ? [key[0]] : [];
      else out.answer_key = letterSet(key.filter(okIds));
      if (!out.answer_key.length) { out.review = true; out.notes.push('Kunci jawaban belum valid.'); }
    } else if (type === 'matching') {
      var src = Array.isArray(q.pairs) ? q.pairs : (Array.isArray(q.lefts) ? q.lefts.map(function (l, k) { return { left: l, right: (q.answer_key || [])[k] }; }) : []);
      out.pairs = src.slice(0, 10).map(function (p) { return { left: str(p && p.left, 200), right: str(p && p.right, 200) }; });
      while (out.pairs.length < 2) out.pairs.push({ left: '', right: '' });
      out.answer_key = [];
    } else if (type === 'true_false') { var k0 = String((q.answer_key || [])[0]).toLowerCase(); out.answer_key = [k0 === 'false' ? 'false' : 'true']; }
    else if (type === 'essay') { out.answer_key = (Array.isArray(q.answer_key) ? q.answer_key : []).slice(0, 1).map(function (x) { return str(x, 1000); }).filter(function (x) { return x.trim(); }); }
    else { out.answer_key = (Array.isArray(q.answer_key) ? q.answer_key : []).slice(0, 20).map(function (x) { return str(x, 200); }).filter(function (x) { return x.trim(); }); }
    var img = cleanImage(q.image); if (img) out.image = img;
    var vid = q.video ? QS.videoInfo(q.video) : null; if (vid) out.video = vid;
    var aud = q.audio ? QS.audioInfo(q.audio) : null; if (aud) out.audio = aud;
    return out;
  }

  QS.fromV1 = function (d) {
    var qz = QS.blankQuiz(); qz.quiz.title = str(d.title, 120); qz.quiz.shuffle = !!d.shuffle; qz.quiz.show_explanation = d.explain !== false;
    qz.questions = (d.questions || []).slice(0, 200).map(function (q, i) {
      var o;
      if (q.type === 'mc') { o = QS.blankQuestion('multiple_choice'); o.options = [0, 1, 2, 3].map(function (k) { return { id: LETTERS[k], text: str((q.opts || [])[k], 500) }; }); o.answer_key = [LETTERS[Math.min(3, Math.max(0, Number(q.correct) || 0))]]; }
      else if (q.type === 'tf') { o = QS.blankQuestion('true_false'); o.answer_key = [q.tf ? 'true' : 'false']; }
      else { o = QS.blankQuestion('short_answer'); o.answer_key = String(q.answers || '').split(';').map(function (x) { return x.trim(); }).filter(Boolean); }
      o.prompt = str(q.q, 2000); o.explanation = str(q.exp, 2000); o.id = 'q' + (i + 1); return o;
    });
    return qz;
  };

  QS.normalize = function (d) {
    var errors = [];
    if (!d || typeof d !== 'object') return { error: 'Berkas bukan kuis yang valid.' };
    if (Array.isArray(d.questions) && !d.schema_version) return { quiz: QS.fromV1(d), migrated: 'v1' };
    if (d.schema_version !== 2) { if (d.schema_version > 2) return { error: 'Berkas ini dibuat dengan Quiz Studio versi lebih baru. Muat ulang halaman, lalu coba lagi.' }; return { error: 'Berkas ini bukan kuis dari Quiz Studio. Pilih berkas hasil Ekspor JSON atau Cadangkan semua.' }; }
    if (!d.quiz || typeof d.quiz !== 'object' || !Array.isArray(d.questions)) return { error: 'Isi berkas kuis ini tidak lengkap. Ekspor ulang dari Quiz Studio, lalu coba lagi.' };
    var base = QS.blankQuiz(), m = d.quiz, s = QS.defaultSettings();
    var q = base.quiz;
    q.id = str(m.id, 80) || q.id; q.title = str(m.title, 120); q.subject = str(m.subject, 80); q.class_label = str(m.class_label, 60); q.school = str(m.school, 120); q.fase = str(m.fase, 1); q.cp = str(m.cp, 4000); q.version = Math.max(1, parseInt(m.version, 10) || 1); q.registered_hash = str(m.registered_hash, 20);
    q.created_at = str(m.created_at, 40) || q.created_at; q.updated_at = str(m.updated_at, 40) || q.updated_at;
    q.shuffle = !!m.shuffle; q.show_explanation = m.show_explanation !== false; q.duration_seconds = Math.min(14400, Math.max(0, parseInt(m.duration_seconds, 10) || 0)); q.attempt_limit = Math.min(99, Math.max(0, parseInt(m.attempt_limit, 10) || 0));
    if (Array.isArray(m.forms)) q.forms = FORMS.filter(function (t) { return m.forms.indexOf(t) > -1; });
    q.identity = mergeDeep(s.identity, m.identity); q.exam_guard = mergeDeep(s.exam_guard, m.exam_guard); q.report = mergeDeep(s.report, m.report); q.collect = mergeDeep(s.collect, m.collect);
    if (['relaxed', 'standard', 'strict'].indexOf(q.exam_guard.policy) < 0) q.exam_guard.policy = 'standard';
    if (['warn_only', 'freeze', 'auto_submit'].indexOf(q.exam_guard.action) < 0) q.exam_guard.action = 'warn_only';
    q.exam_guard.warning_threshold = Math.min(20, Math.max(1, parseInt(q.exam_guard.warning_threshold, 10) || 3));
    if (q.collect.mode !== 'connected') q.collect.mode = 'basic';
    var seen = {}; base.questions = d.questions.slice(0, 200).map(function (x, i) { var c = cleanQuestion(x || {}, i); if (seen[c.id]) c.id = 'q' + (i + 1) + '-' + Math.random().toString(36).slice(2, 5); seen[c.id] = 1; return c; });
    if (d.questions.length > 200) errors.push('Hanya 200 soal pertama yang dimuat.');
    return { quiz: base, warnings: errors };
  };

  QS.issues = function (qz) {
    var list = [];
    if (!qz.questions.length) list.push({ level: 'error', q: -1, msg: 'Tambahkan minimal satu soal.' });
    qz.questions.forEach(function (q, i) {
      var n = 'Soal ' + (i + 1) + ': ';
      if (!q.prompt.trim()) list.push({ level: 'error', q: i, msg: n + 'pertanyaan kosong.' });
      if (q.type === 'multiple_choice' || q.type === 'multiple_select') {
        if (q.options.some(function (o) { return !o.text.trim() && !o.image; })) list.push({ level: 'error', q: i, msg: n + 'semua pilihan harus diisi.' });
        if (!q.answer_key.length) list.push({ level: 'error', q: i, msg: n + (q.type === 'multiple_select' ? 'centang minimal satu jawaban yang benar.' : 'kunci jawaban belum dipilih.') });
      }
      if (q.type === 'matching') {
        if (q.pairs.length < 2) list.push({ level: 'error', q: i, msg: n + 'isi minimal 2 pasangan.' });
        else if (q.pairs.some(function (p) { return !p.left.trim() || !p.right.trim(); })) list.push({ level: 'error', q: i, msg: n + 'semua sisi kiri dan kanan pasangan harus diisi.' });
      }
      if (q.type === 'short_answer' && !q.answer_key.length) list.push({ level: 'error', q: i, msg: n + 'isi jawaban yang diterima.' });
      if (q.review) list.push({ level: 'error', q: i, msg: n + 'perlu ditinjau guru (' + (q.notes[0] || 'hasil impor ambigu') + ').' });
    });
    if (QS.videos(qz).length > QS.MAX_VIDEOS) list.push({ level: 'error', q: -1, msg: 'Maksimal ' + QS.MAX_VIDEOS + ' soal dengan video per kuis agar tetap ringan di ponsel murid.' });
    if (QS.imageTotal(qz) > QS.IMAGE_TOTAL) list.push({ level: 'error', q: -1, msg: 'Total gambar lokal melebihi 10 MB.' });
    return list;
  };

  QS.hash = function (qz) {
    var s = JSON.stringify({ q: qz.questions.map(function (q) { var r = [q.id, q.type, q.prompt, q.options, q.answer_key, q.points, q.image]; if (q.video) r.push(q.video); if (q.audio) r.push(q.audio); if (q.pairs) r.push(q.pairs); return r; }), d: qz.quiz.duration_seconds, l: qz.quiz.attempt_limit }), h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36);
  };

  QS.gradeOne = function (q, ans) {
    var a = Array.isArray(ans) ? ans : (ans == null ? [] : [ans]), given = QS.isAnswered(q, a), key = QS.keyOf(q);
    if (q.type === 'essay') return { given: given, correct: false, manual: true, ratio: 0 };
    if (!given) return { given: false, correct: false, ratio: 0 };
    var ok;
    if (q.type === 'short_answer') { var keys = key.map(norm).filter(Boolean); ok = keys.indexOf(norm(a[0])) > -1; }
    else if (q.type === 'multiple_select') { var A = letterSet(a), K = letterSet(key); ok = K.length > 0 && A.length === K.length && A.every(function (x, i) { return x === K[i]; }); }
    else if (q.type === 'matching') {
      var hit = 0; key.forEach(function (k, i) { if (norm(a[i]) !== '' && norm(a[i]) === norm(k)) hit++; });
      return { given: true, correct: key.length > 0 && hit === key.length, ratio: key.length ? hit / key.length : 0, hits: hit, of: key.length };
    }
    else ok = String(a[0]).toLowerCase() === String(key[0]).toLowerCase();
    return { given: true, correct: ok, ratio: ok ? 1 : 0 };
  };

  // Soal uraian tidak dinilai otomatis: tidak masuk pembagi skor, dihitung terpisah sebagai "menunggu guru".
  QS.grade = function (questions, answers) {
    var earned = 0, total = 0, ok = 0, bad = 0, blank = 0, manual = 0, per = {};
    questions.forEach(function (q) {
      var g = QS.gradeOne(q, answers[q.id]), pts = Number(q.points) || 0; per[q.id] = g;
      if (g.manual) { manual++; if (!g.given) blank++; return; }
      total += pts;
      if (!g.given) blank++; else { earned += pts * g.ratio; if (g.correct) ok++; else bad++; }
    });
    return { score: total ? Math.round(earned / total * 1000) / 10 : (manual ? null : 0), earned: earned, total_points: total, correct: ok, wrong: bad, unanswered: blank, manual: manual, per: per };
  };

  // Nomor: 0xxx -> 62xxx; 62xxx / +kode negara dipakai apa adanya.
  QS.phone = function (v) { var s = String(v || '').trim(); if (!/^\+?[\d\s().-]+$/.test(s)) return ''; var d = s.replace(/\D/g, ''); if (d.charAt(0) === '0') d = '62' + d.slice(1); else if (s.charAt(0) !== '+' && d.indexOf('62') !== 0) return ''; return /^[1-9]\d{8,14}$/.test(d) ? d : ''; };
  QS.email = function (v) { var s = String(v || '').trim(); return s.length <= 120 && /^[^\s@?&#,;]+@[^\s@?&#,;]+\.[^\s@?&#,;]+$/.test(s) ? s : ''; };
  QS.group = function (v) { var m = /^https:\/\/chat\.whatsapp\.com\/([A-Za-z0-9]{10,40})\/?(\?[\w=&.-]*)?$/.exec(String(v || '').trim()); return m ? 'https://chat.whatsapp.com/' + m[1] : ''; };
  QS.subject = function (r) { var t = function (v) { return String(v || '-').replace(/[\[\]\r\n]/g, ' ').slice(0, 60).trim().toUpperCase(); }; return '[QUIZ STUDIO] [' + t(r.student['class']) + '] [' + t(r.quiz_title) + '] ' + r.student.name; };
  function essayLines(r, max) { return (r.essays || []).map(function (e, i) { return 'Uraian ' + (i + 1) + ': ' + String(e.prompt).slice(0, 80) + '\nJawaban: ' + (String(e.answer || '').trim() ? String(e.answer).trim().slice(0, max) : '(kosong)'); }); }
  QS.shortReport = function (r) { var x = r.result, t = r.timing; return ['HASIL KUIS', 'Kuis: ' + String(r.quiz_title).slice(0, 80), 'Nama: ' + r.student.name, 'Kelas: ' + (r.student['class'] || '-'), 'Nilai: ' + (x.score == null ? 'menunggu' : x.score + '/100'), 'Benar: ' + x.correct + ' | Salah: ' + x.wrong + (x.manual_pending ? ' | Uraian menunggu guru: ' + x.manual_pending : ''), 'Durasi: ' + QS.fmtDur(t.duration_seconds), 'Mulai: ' + t.started_at, 'Selesai: ' + t.submitted_at, 'Dihitung di peramban murid.'].concat(essayLines(r, 250)).join('\n'); };

  QS.publicPackage = function (qz, keepKey) {
    var p = JSON.parse(JSON.stringify(qz)); delete p.quiz.registered_hash; delete p.quiz.created_at; delete p.quiz.updated_at; delete p.quiz.forms;
    p.questions.forEach(function (q) {
      if (q.type === 'matching') {
        var mp = QS.matchParts(q), key = QS.keyOf(q);
        q.lefts = mp.lefts; q.rights = mp.rights.slice().sort(function (a, b) { return norm(a).localeCompare(norm(b)); }); q.answer_key = key; delete q.pairs;
      }
      if (!keepKey) { delete q.answer_key; delete q.explanation; }
      delete q.review; delete q.notes;
    });
    if (!keepKey) { p.quiz.collect = { mode: 'connected', endpoint: qz.quiz.collect.endpoint, whatsapp: qz.quiz.collect.whatsapp, email: qz.quiz.collect.email }; }
    return p;
  };

  QS.configForSheet = function (qz) {
    return {
      quiz_id: qz.quiz.id, quiz_version: qz.quiz.version, quiz_title: qz.quiz.title,
      settings: { duration_seconds: qz.quiz.duration_seconds, attempt_limit: qz.quiz.attempt_limit, question_count: qz.questions.length, show_explanation: !!qz.quiz.show_explanation, include_answers: !!qz.quiz.report.include_answers, teacher_email: qz.quiz.collect.email || '' },
      answer_key: qz.questions.map(function (q) { return { id: q.id, type: q.type, points: q.points, key: QS.keyOf(q), explanation: q.explanation }; })
    };
  };

  // ---------- CSV ----------
  QS.parseCSV = function (text) {
    text = String(text).replace(/^\uFEFF/, ''); var first = text.split(/\r?\n/)[0] || '', delim = (first.split(';').length > first.split(',').length) ? ';' : ',';
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true; else if (c === delim) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(function (x) { return x.trim(); })) rows.push(row); row = []; }
      else cur += c;
    }
    row.push(cur); if (row.some(function (x) { return x.trim(); })) rows.push(row);
    return rows;
  };

  var HEAD_ALIAS = { question: 'question', pertanyaan: 'question', soal: 'question', type: 'type', tipe: 'type', jenis: 'type', answer: 'answer', jawaban: 'answer', kunci: 'answer', pairs: 'pairs', pasangan: 'pairs', explanation: 'explanation', pembahasan: 'explanation', points: 'points', skor: 'points', poin: 'points', section: 'section', bagian: 'section', video: 'video', tautan_video: 'video', link_video: 'video', audio: 'audio', teks_audio: 'audio', listening: 'audio' };
  QS.rowsToQuestions = function (rows) {
    var res = { questions: [], warnings: [] };
    if (rows.length < 2) { res.warnings.push('Berkas tidak memiliki baris data.'); return res; }
    var head = rows[0].map(function (h) { var k = norm(h).replace(/[\s-]+/g, '_'); var m = /^(?:option|opsi|pilihan)_?([a-h])$/.exec(k); return m ? 'opt_' + m[1].toUpperCase() : (HEAD_ALIAS[k] || k); });
    if (head.indexOf('question') < 0) { res.warnings.push('Kolom "question" tidak ditemukan. Gunakan template kolom yang disediakan.'); return res; }
    function g(r, k) { var i = head.indexOf(k); return i < 0 ? '' : String(r[i] == null ? '' : r[i]).trim(); }
    rows.slice(1).forEach(function (r, n) {
      var prompt = g(r, 'question'); if (!prompt) return;
      var ty = norm(g(r, 'type')), opts = [], pr = g(r, 'pairs'); LETTERS.split('').forEach(function (L) { var t = g(r, 'opt_' + L); if (t) opts.push({ id: L, text: t }); });
      var type = /jodoh|match|pasang/.test(ty) || (pr && !ty) ? 'matching' : /kompleks|multiple_select|multi_select|pgk|mcma|banyak/.test(ty) ? 'multiple_select' : /uraian|essay|esai/.test(ty) ? 'essay' : /benar|true|tf|salah/.test(ty) && !opts.length ? 'true_false' : /isian|short/.test(ty) || (!opts.length && !/benar|true|tf/.test(ty)) ? 'short_answer' : 'multiple_choice';
      var q = QS.blankQuestion(type, g(r, 'section')); q.prompt = prompt; q.explanation = g(r, 'explanation'); q.points = Number(g(r, 'points')) || 1; var ans = g(r, 'answer'); var label = 'Baris ' + (n + 2);
      if (type === 'multiple_choice' || type === 'multiple_select') {
        q.options = opts; if (opts.length < 2) { q.review = true; q.notes.push('Opsi kurang dari 2.'); }
        var raw = ans.toUpperCase().replace(/[^A-H]/g, ''), inOpts = function (L) { return opts.some(function (o) { return o.id === L; }); };
        var Ls = type === 'multiple_choice' ? (raw && inOpts(raw.charAt(0)) ? [raw.charAt(0)] : []) : letterSet(raw.split('')).filter(inOpts);
        if (Ls.length) q.answer_key = Ls; else { q.answer_key = []; q.review = true; q.notes.push('Kunci \"' + ans + '\" tidak cocok dengan label opsi.'); }
      } else if (type === 'matching') {
        q.pairs = QS.parsePairs(pr); if (q.pairs.length < 2) { while (q.pairs.length < 2) q.pairs.push({ left: '', right: '' }); q.review = true; q.notes.push('Isi kolom pairs, contoh: Kucing=Cat; Anjing=Dog.'); }
      } else if (type === 'true_false') { var a = norm(ans); if (/^(true|benar|b|ya)$/.test(a)) q.answer_key = ['true']; else if (/^(false|salah|s|tidak)$/.test(a)) q.answer_key = ['false']; else { q.answer_key = ['true']; q.review = true; q.notes.push('Kunci benar/salah tidak jelas.'); } }
      else if (type === 'essay') { q.answer_key = ans.trim() ? [ans.trim()] : []; }
      else { q.answer_key = ans.split(/[;|]/).map(function (x) { return x.trim(); }).filter(Boolean); if (!q.answer_key.length) { q.review = true; q.notes.push('Jawaban yang diterima kosong.'); } }
      var au = QS.audioInfo(g(r, 'audio')); if (au) q.audio = au;
      var vurl = g(r, 'video'); if (vurl) { var vr = QS.videoParse(vurl); if (vr.ok) q.video = vr.video; else { q.review = true; q.notes.push('Video: ' + vr.msg); } }
      if (q.review) res.warnings.push(label + ': ' + q.notes[0]);
      res.questions.push(q);
    });
    return res;
  };

  QS.csvTemplate = function () {
    return '\uFEFFquestion,type,option_a,option_b,option_c,option_d,answer,explanation,points,section,video,pairs,audio\r\n' +
      '"What is the purpose of descriptive text?",multiple_choice,To entertain readers,To describe a person or place,To explain a process,To retell past events,B,Descriptive text describes a particular subject.,1,Descriptive Text,,\r\n' +
      '"Which sentences use simple present tense?",multiple_select,She reads a book,He is running,They play football,I went home,A;C,,2,Descriptive Text,,\r\n' +
      '"Match the word with its meaning.",matching,,,,,,,3,Vocabulary,,Big=Besar; Small=Kecil; Fast=Cepat\r\n' +
      '"The opposite of ""big"" is ...",short_answer,,,,,small;little,,1,Vocabulary,,\r\n' +
      '"Listen. Where does Ana live?",multiple_choice,Near the school,Near the market,Near the station,Near the beach,B,Ana says that she lives near the market.,1,Listening,,,"Hello, my name is Ana. I live near the market. | Bahasa: en-GB"\r\n' +
      '"Describe your best friend in one paragraph.",essay,,,,,"Pedoman: ada ciri fisik, sifat, dan simple present tense",,5,Writing,,\r\n';
  };

  // ---------- Markdown / teks terstruktur ----------
  // Grammar: "# Judul" | "## Bagian" | pertanyaan "N." / "N)" / "### N." | opsi "A." / "A)" | ANSWER:/JAWABAN:/KUNCI: ("A, C" = pilihan ganda kompleks) | PAIR: kiri = kanan (menjodohkan) | EXPLANATION:/PEMBAHASAN: | TYPE: | POINTS:
  QS.parseMarkdown = function (text) {
    var res = { title: '', questions: [], warnings: [], parser_version: QS.PARSER_VERSION };
    var lines = String(text).replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').split('\n').filter(function (l) { return !/^\s*```/.test(l); }), section = '', cur = null, field = 'prompt';
    var RQ = /^(?:#{1,4}\s*)?(\d{1,3})\s*[.)]\s+(.*)$/, RO = /^\s*(?:[-*]\s*)?\(?([A-Ha-h])[.)]\s+(.*)$/, RA = /^\s*(?:ANSWER|JAWABAN|KUNCI)\s*[:=]\s*(.*)$/i, RE = /^\s*(?:EXPLANATION|PEMBAHASAN)\s*[:=]\s*(.*)$/i, RT = /^\s*TYPE\s*:\s*(.*)$/i, RP = /^\s*(?:POINTS|SKOR|POIN)\s*:\s*(\d+(?:\.\d+)?)/i, RV = /^\s*(?:VIDEO|TAUTAN_VIDEO)\s*[:=]\s*(\S.*)$/i, RAU = /^\s*(?:AUDIO|TEKS_AUDIO|LISTENING)\s*[:=]\s*(\S.*)$/i, RPR = /^\s*(?:PAIR|PASANGAN|JODOH)\s*[:=]\s*(\S.*)$/i;
    function multiAns(a) { a = String(a || '').trim(); return /^[A-H]([\s,;&]+(?:(?:dan|and)\s+)?[A-H])+$/i.test(a) || /^[A-H]{2,8}$/i.test(a); }
    function splitInline(t) {
      var m = /(^|\s)\(?A[.)]\s+/.exec(t); if (!m) return null;
      var start = m.index + m[1].length, idx = [start], expect = 1, re = /\s+\(?([B-H])[.)]\s+/g, mm;
      re.lastIndex = start;
      while ((mm = re.exec(t))) { if (mm[1].charCodeAt(0) - 65 === expect) { idx.push(mm.index); expect++; } }
      if (idx.length < 2) return null; idx.push(t.length);
      var parts = [];
      for (var i = 0; i < idx.length - 1; i++) parts.push(t.slice(idx[i], idx[i + 1]).replace(/^\s*\(?[A-H][.)]\s+/, '').trim());
      return { head: t.slice(0, start).trim(), parts: parts };
    }
    function finish() {
      if (!cur) return; var q = cur; cur = null;
      q.prompt = q.prompt.replace(/\s+/g, ' ').trim(); q.explanation = q.explanation.replace(/[ \t]+/g, ' ').trim();
      var type = q._type || (q.pairs.length ? 'matching' : q.options.length >= 2 ? (multiAns(q._ans) ? 'multiple_select' : 'multiple_choice') : (/^(true|false|benar|salah)$/i.test(q._ans) ? 'true_false' : 'short_answer'));
      var out = QS.blankQuestion(type, q.section); out.prompt = q.prompt; out.explanation = q.explanation; out.points = q.points || 1; var label = 'Soal ' + q.n;
      function flag(m) { out.review = true; out.notes.push(m); res.warnings.push(label + ': ' + m); }
      if (!out.prompt) flag('pertanyaan kosong');
      var aud = QS.audioInfo(q._audio); if (aud) out.audio = aud;
      if (q._video) { var vp = QS.videoParse(q._video); if (vp.ok) out.video = vp.video; else flag('VIDEO: ' + vp.msg); }
      if (type === 'multiple_choice' || type === 'multiple_select') {
        out.options = q.options.map(function (o, i) { return { id: LETTERS[i], text: o.replace(/\s+/g, ' ').trim() }; });
        if (out.options.length < 2) { flag('opsi kurang dari 2'); while (out.options.length < 2) out.options.push({ id: LETTERS[out.options.length], text: '' }); }
        var L = String(q._ans || '').toUpperCase().replace(/[^A-H]/g, ''), has = function (x) { return out.options.some(function (o) { return o.id === x; }); };
        if (!q._ans) { out.answer_key = []; flag('ANSWER tidak ada'); }
        else if (type === 'multiple_select') {
          var Ls = letterSet(L.split('')).filter(has);
          if (!Ls.length || Ls.length !== letterSet(L.split('')).length) { out.answer_key = []; flag('ANSWER "' + q._ans + '" tidak cocok dengan label opsi'); } else out.answer_key = Ls;
        }
        else if (L.length !== 1 || !has(L)) { out.answer_key = []; flag('ANSWER "' + q._ans + '" tidak cocok dengan label opsi'); }
        else out.answer_key = [L];
      } else if (type === 'matching') {
        out.pairs = q.pairs.slice(0, 10).map(function (p) { return { left: p.left, right: p.right }; });
        if (out.pairs.length < 2) { flag('pasangan kurang dari 2 (tulis PAIR: kiri = kanan)'); while (out.pairs.length < 2) out.pairs.push({ left: '', right: '' }); }
        out.answer_key = [];
      } else if (type === 'essay') {
        out.answer_key = String(q._ans || '').replace(/\s+/g, ' ').trim() ? [String(q._ans).replace(/\s+/g, ' ').trim().slice(0, 1000)] : [];
      } else if (type === 'true_false') {
        var a = norm(q._ans); if (/^(true|benar)$/.test(a)) out.answer_key = ['true']; else if (/^(false|salah)$/.test(a)) out.answer_key = ['false']; else { out.answer_key = ['true']; flag('ANSWER benar/salah tidak jelas'); }
      } else {
        out.answer_key = String(q._ans || '').split(/[;|]/).map(function (x) { return x.trim(); }).filter(Boolean); if (!out.answer_key.length) flag('jawaban yang diterima kosong (isi ANSWER:)');
      }
      res.questions.push(out);
    }
    lines.forEach(function (raw) {
      var line = raw.replace(/\s+$/, ''), m;
      if (!line.trim()) { if (cur && field === 'explanation') cur.explanation += '\n'; return; }
      if ((m = /^#\s+(.+)$/.exec(line)) && !cur) { if (!res.title) res.title = m[1].trim(); return; }
      if ((m = /^#\s+(.+)$/.exec(line))) { if (!res.title) res.title = m[1].trim(); return; }
      if ((m = /^##\s+(.+)$/.exec(line))) { finish(); section = m[1].trim(); return; }
      if ((m = RQ.exec(line)) && !(cur && field === 'explanation' && !/^#/.test(line) && false)) {
        if (!(cur && cur.options.length === 0 && !cur._ans && /^[A-Ha-h][.)]/.test(line))) { finish(); cur = { n: Number(m[1]), prompt: m[2], options: [], pairs: [], explanation: '', section: section, points: 0, _ans: '', _type: '' }; field = 'prompt'; var i0 = splitInline(m[2]); if (i0) { cur.prompt = i0.head; cur.options = i0.parts; field = 'option'; } return; }
      }
      if (!cur) { if (!/^#/.test(line)) res.warnings.push('Baris di luar soal diabaikan: "' + line.slice(0, 50) + '"'); return; }
      if ((m = RA.exec(line))) { cur._ans = m[1].trim(); field = 'answer'; return; }
      if ((m = RE.exec(line))) { cur.explanation = m[1]; field = 'explanation'; return; }
      if ((m = RT.exec(line))) { var t = norm(m[1]).replace(/[\s-]+/g, '_'); cur._type = /kompleks|multiple_select|multi_select|pgk|mcma|banyak/.test(t) ? 'multiple_select' : /jodoh|match|pasang/.test(t) ? 'matching' : /uraian|essay|esai/.test(t) ? 'essay' : /true|benar|tf/.test(t) ? 'true_false' : /short|isian/.test(t) ? 'short_answer' : /multiple|pilihan|mc/.test(t) ? 'multiple_choice' : ''; return; }
      if ((m = RPR.exec(line))) { QS.parsePairs(m[1]).forEach(function (pp) { cur.pairs.push(pp); }); field = 'pair'; return; }
      if ((m = RP.exec(line))) { cur.points = Number(m[1]); return; }
      if ((m = RV.exec(line))) { cur._video = m[1].trim(); return; }
      if ((m = RAU.exec(line))) { cur._audio = m[1].trim(); field = 'audio'; return; }
      if (field !== 'explanation') {
        var inl = splitInline(line); if (inl && (field === 'prompt' || field === 'audio') && !cur.options.length) { if (inl.head) cur.prompt += ' ' + inl.head; cur.options = inl.parts; field = 'option'; return; }
        if ((m = RO.exec(line))) { cur.options.push(m[2]); field = 'option'; return; }
      }
      if (field === 'prompt') cur.prompt += ' ' + line.trim();
      else if (field === 'option') cur.options[cur.options.length - 1] += ' ' + line.trim();
      else if (field === 'explanation') cur.explanation += (cur.explanation && !/\n$/.test(cur.explanation) ? ' ' : '') + line.trim();
      else if (field === 'audio') cur._audio += '\n' + line.trim();
      else if (field === 'answer') cur._ans += ' ' + line.trim();
    });
    finish();
    if (!res.questions.length) res.warnings.push('Tidak ada soal yang dikenali. Mulai setiap soal dengan "1." atau "### 1." lalu opsi "A." dan baris ANSWER:.');
    return res;
  };

  // ---------- Pembaca ZIP/DOCX/XLSX minimal (tanpa pustaka; memakai DecompressionStream bawaan peramban) ----------
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function galat(m) { var e = new Error(m); e.guru = true; return e; }
  QS.pesanImpor = function (e) {
    if (e && e.guru) return e.message;
    if (typeof console !== 'undefined') console.warn('impor kuis', e);
    return 'Berkas tidak dapat dibaca. Mungkin berkasnya rusak atau terpotong. Simpan ulang dari aplikasi asalnya, lalu coba lagi.';
  };
  QS.unzip = function (buf) {
    var b = new Uint8Array(buf), eocd = -1, i;
    for (i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (u32(b, i) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(galat('Berkas ini bukan Word (.docx) atau Excel (.xlsx) yang utuh. Buka di Word atau Excel, simpan ulang, lalu coba lagi.'));
    var n = u16(b, eocd + 10), off = u32(b, eocd + 16), files = {}, total = 0;
    for (i = 0; i < n; i++) {
      if (u32(b, off) !== 0x02014b50) break;
      var method = u16(b, off + 10), csz = u32(b, off + 20), usz = u32(b, off + 24), nl = u16(b, off + 28), el = u16(b, off + 30), cl = u16(b, off + 32), lo = u32(b, off + 42);
      var name = new TextDecoder().decode(b.subarray(off + 46, off + 46 + nl)); off += 46 + nl + el + cl;
      if (!/^(word\/document\.xml|xl\/sharedStrings\.xml|xl\/worksheets\/sheet\d+\.xml|xl\/workbook\.xml)$/.test(name)) continue;
      total += usz; if (usz > 20e6 || total > 40e6) return Promise.reject(galat('Isi berkas terlalu besar. Kurangi gambar di dalamnya, atau bagi menjadi beberapa berkas.'));
      var ds = lo + 30 + u16(b, lo + 26) + u16(b, lo + 28); files[name] = { method: method, data: b.subarray(ds, ds + csz) };
    }
    var names = Object.keys(files), out = {};
    return Promise.all(names.map(function (nm) {
      var f = files[nm];
      if (f.method === 0) { out[nm] = new TextDecoder().decode(f.data); return; }
      if (f.method !== 8) throw galat('Berkas ini disimpan dengan cara yang tidak didukung. Simpan ulang dari Word atau Excel.');
      var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(f.data); w.close();
      return new Response(ds.readable).arrayBuffer().then(function (ab) { out[nm] = new TextDecoder().decode(ab); });
    })).then(function () { return out; });
  };
  function unxml(s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (_, d) { return String.fromCodePoint(+d); }).replace(/&#x([0-9a-f]+);/gi, function (_, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&amp;/g, '&'); }
  QS.docxToText = function (files) {
    var xml = files['word/document.xml']; if (!xml) throw galat('Berkas ini bukan dokumen Word. Simpan ulang sebagai .docx.');
    var paras = xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || [];
    return paras.map(function (p) {
      var t = p.replace(/<w:tab\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n').replace(/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>/g, function (_, x) { return '\u0001' + x + '\u0002'; }).replace(/<[^>]+>/g, '');
      t = t.replace(/\u0002\u0001/g, '').replace(/[\u0001\u0002]/g, ''); return unxml(t);
    }).join('\n');
  };
  function colIndex(ref) { var m = /^([A-Z]+)/.exec(ref), n = 0; for (var i = 0; i < m[1].length; i++) n = n * 26 + m[1].charCodeAt(i) - 64; return n - 1; }
  QS.xlsxToRows = function (files) {
    var ss = [], sx = files['xl/sharedStrings.xml'];
    if (sx) (sx.match(/<si>[\s\S]*?<\/si>/g) || []).forEach(function (si) { ss.push(unxml((si.match(/<t(?: [^>]*)?>[\s\S]*?<\/t>/g) || []).map(function (t) { return t.replace(/<[^>]+>/g, ''); }).join(''))); });
    var sheets = Object.keys(files).filter(function (k) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(k); }).sort(function (a, b) { return parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10); });
    if (!sheets.length) throw galat('Berkas ini tidak memuat lembar Excel. Simpan ulang sebagai .xlsx.');
    var rows = [];
    (files[sheets[0]].match(/<row[ >][\s\S]*?<\/row>/g) || []).forEach(function (r) {
      var row = [];
      (r.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).forEach(function (c) {
        var ref = /r="([A-Z]+\d+)"/.exec(c), ty = /t="(\w+)"/.exec(c), v = /<v>([\s\S]*?)<\/v>/.exec(c), val = '';
        if (ty && ty[1] === 's' && v) val = ss[+v[1]] || ''; else if (ty && ty[1] === 'inlineStr') val = unxml((c.match(/<t(?: [^>]*)?>([\s\S]*?)<\/t>/g) || []).map(function (t) { return t.replace(/<[^>]+>/g, ''); }).join('')); else if (v) val = unxml(v[1]);
        if (ref) row[colIndex(ref[1])] = val;
      });
      for (var i = 0; i < row.length; i++) if (row[i] == null) row[i] = '';
      rows.push(row);
    });
    return rows;
  };

  // Titik masuk impor: File -> {title, questions, warnings, format}
  QS.importFile = function (file) {
    var name = (file.name || '').toLowerCase(), ext = name.split('.').pop();
    if (file.size > 10e6) return Promise.reject(galat('Berkas lebih dari 10 MB.'));
    function fin(r, fmt) { r.format = fmt; return r; }
    if (ext === 'json') return file.text().then(function (t) { var d; try { d = JSON.parse(t); } catch (e) { throw galat('Berkas ini rusak atau terpotong. Ekspor ulang dari Quiz Studio, lalu coba lagi.'); } if (d && d.backup === true && Array.isArray(d.quizzes)) { var isi = d.quizzes.slice(0, 1000).map(function (x) { try { return QS.normalize(x).quiz || null; } catch (e) { return null; } }).filter(Boolean); if (!isi.length) throw galat('Cadangan ini tidak memuat kuis.'); return { format: 'Cadangan', backup: isi, dilewati: d.quizzes.length - isi.length, questions: [], warnings: [] }; } var n = QS.normalize(d); if (n.error) throw galat(n.error); return { title: n.quiz.quiz.title, questions: n.quiz.questions, warnings: n.warnings || [], format: 'JSON', whole: n.quiz }; });
    if (ext === 'csv') return file.text().then(function (t) { var r = QS.rowsToQuestions(QS.parseCSV(t)); return fin(r, 'CSV'); });
    if (ext === 'txt' || ext === 'md' || ext === 'markdown') return file.text().then(function (t) { return fin(QS.parseMarkdown(t), ext === 'txt' ? 'TXT' : 'Markdown'); });
    if (ext === 'docx') return file.arrayBuffer().then(QS.unzip).then(function (f) { var r = QS.parseMarkdown(QS.docxToText(f)); r.warnings.unshift('DOCX dibaca sebagai paragraf teks; tabel dan gambar tidak diimpor.'); return fin(r, 'DOCX'); });
    if (ext === 'xlsx') return file.arrayBuffer().then(QS.unzip).then(function (f) { return fin(QS.rowsToQuestions(QS.xlsxToRows(f)), 'XLSX'); });
    if (ext === 'pdf') return Promise.reject(galat('Impor PDF belum tersedia di versi ini. Salin teks dari PDF lalu tempel pada tab Markdown, atau simpan sebagai DOCX/TXT. PDF hasil pindai membutuhkan OCR.'));
    return Promise.reject(galat('Format .' + ext + ' tidak didukung. Gunakan DOCX, XLSX, CSV, TXT, Markdown, atau JSON.'));
  };

  // ---------- Laporan ----------
  QS.pad = function (n) { return (n < 10 ? '0' : '') + n; };
  QS.isoLocal = function (d) { d = d || new Date(); var o = -d.getTimezoneOffset(), s = o >= 0 ? '+' : '-'; o = Math.abs(o); return d.getFullYear() + '-' + QS.pad(d.getMonth() + 1) + '-' + QS.pad(d.getDate()) + 'T' + QS.pad(d.getHours()) + ':' + QS.pad(d.getMinutes()) + ':' + QS.pad(d.getSeconds()) + s + QS.pad(Math.floor(o / 60)) + ':' + QS.pad(o % 60); };
  QS.fmtDur = function (s) { s = Math.max(0, Math.round(s)); var m = Math.floor(s / 60); return (m ? m + ' menit ' : '') + (s % 60) + ' detik'; };
  QS.EVENT_LABEL = { attempt_started: 'Pengerjaan dimulai', attempt_resumed: 'Pengerjaan dilanjutkan', page_hidden: 'Halaman tersembunyi', page_visible: 'Halaman terlihat kembali', window_blur: 'Jendela kehilangan fokus', window_focus: 'Jendela mendapat fokus', fullscreen_enter: 'Masuk layar penuh', fullscreen_exit: 'Keluar layar penuh', fullscreen_denied: 'Layar penuh tidak diizinkan', fullscreen_unsupported: 'Layar penuh tidak didukung perangkat', copy_blocked: 'Salin dibatasi', cut_blocked: 'Potong dibatasi', paste_blocked: 'Tempel dibatasi', contextmenu_blocked: 'Menu klik kanan dibatasi', navigation_attempt: 'Upaya meninggalkan halaman', warning_shown: 'Peringatan ditampilkan', freeze_applied: 'Pengerjaan dijeda sementara', timer_expired: 'Waktu habis', attempt_submitted: 'Jawaban dikumpulkan', attempt_auto_submitted: 'Dikumpulkan otomatis', video_opened: 'Video dibuka' };
  QS.summarizeEvents = function (ev) {
    var s = { page_hidden: 0, page_visible: 0, window_blur: 0, window_focus: 0, fullscreen_exit: 0, fullscreen_enter: 0, warnings_shown: 0, navigation_attempt: 0, clipboard_blocked: 0, video_opened: 0 };
    ev.forEach(function (e) { if (e.type === 'warning_shown') s.warnings_shown++; else if (/^(copy|cut|paste|contextmenu)_blocked$/.test(e.type)) s.clipboard_blocked++; else if (s[e.type] !== undefined) s[e.type]++; });
    return s;
  };
  QS.csvEscape = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n\r;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  QS.reportCSV = function (r) {
    var s = r.activity_summary, ess = (r.essays || []).map(function (e) { return e.answer; }).join(' || '), cols = [['nama', r.student.name], ['kelas', r.student.class], ['nomor_absen', r.student.number], ['kuis', r.quiz_title], ['mulai', r.timing.started_at], ['selesai', r.timing.submitted_at], ['durasi_detik', r.timing.duration_seconds], ['skor', r.result.score], ['benar', r.result.correct], ['salah', r.result.wrong], ['kosong', r.result.unanswered], ['status', r.result.status], ['sumber_nilai', r.result.scoring_source], ['page_hidden', s.page_hidden], ['window_blur', s.window_blur], ['fullscreen_exit', s.fullscreen_exit], ['peringatan', s.warnings_shown], ['uraian_menunggu_guru', r.result.manual_pending || 0], ['jawaban_uraian', ess]];
    return '\uFEFF' + cols.map(function (c) { return c[0]; }).join(',') + '\r\n' + cols.map(function (c) { return QS.csvEscape(c[1]); }).join(',') + '\r\n';
  };
  QS.reportText = function (r) {
    var s = r.activity_summary, L = ['*Laporan Kuis: ' + r.quiz_title + '*', 'Nama: ' + r.student.name + (r.student['class'] ? ' / ' + r.student['class'] : '') + (r.student.number ? ' / No. ' + r.student.number : ''),
      'Mulai: ' + r.timing.started_at, 'Selesai: ' + r.timing.submitted_at, 'Durasi: ' + QS.fmtDur(r.timing.duration_seconds),
      'Progres: ' + r.result.answered + ' dari ' + r.result.total_questions + ' soal dijawab',
      'Nilai: ' + (r.result.score == null ? 'menunggu penilaian' : r.result.score + ' / 100') + ' (' + r.result.scoring_source + ')' + (r.result.manual_pending ? ' - belum termasuk ' + r.result.manual_pending + ' soal uraian yang dinilai guru' : ''),
      'Halaman tersembunyi: ' + s.page_hidden + ' | Jendela kehilangan fokus: ' + s.window_blur + ' | Keluar layar penuh: ' + s.fullscreen_exit + ' | Peringatan: ' + s.warnings_shown,
      'Status: ' + r.result.status, '(Aktivitas browser adalah indikator teknis, bukan bukti kecurangan.)'].concat(essayLines(r, 1000));
    return L.join('\n');
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = QS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
