(function () {
  'use strict';

  var STORAGE_KEY = 'rutusdev_sadira_instances_v1';
  var ACTIVE_KEY = 'rutusdev_sadira_active_v1';
  var MAX_PROFILES = 30;
  var state = document.getElementById('state');
  var form = document.getElementById('configForm');
  var profileSelect = document.getElementById('profileSelect');
  var profileName = document.getElementById('profileName');
  var webAppUrl = document.getElementById('webAppUrl');
  var openApp = document.getElementById('openApp');
  var saveProfile = document.getElementById('saveProfile');
  var newProfile = document.getElementById('newProfile');
  var deleteProfile = document.getElementById('deleteProfile');
  var formMessage = document.getElementById('formMessage');
  var sharePanel = document.getElementById('sharePanel');
  var shareLink = document.getElementById('shareLink');
  var toggleQr = document.getElementById('toggleQr');
  var qrPanel = document.getElementById('qrPanel');
  var qrCanvas = document.getElementById('qrCanvas');
  var qrStatus = document.getElementById('qrStatus');
  var downloadQr = document.getElementById('downloadQr');
  var profiles = [];
  var activeId = '';
  var editingId = '';
  var qrScriptPromise;
  var currentUrl = '';

  function validUrl(value) {
    try {
      var url = new URL(value);
      return url.protocol === 'https:' &&
        url.hostname === 'script.google.com' &&
        !url.username && !url.password && !url.port && !url.search && !url.hash &&
        /^\/macros\/s\/[A-Za-z0-9_-]+\/exec\/?$/.test(url.pathname);
    } catch (error) {
      return false;
    }
  }

  function normalizedUrl(value) {
    var url = new URL(value.trim());
    url.pathname = url.pathname.replace(/\/$/, '');
    return url.href;
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return String(Date.now()) + '-' + Math.random().toString(36).slice(2, 12);
  }

  function normalizeProfiles(value) {
    if (!Array.isArray(value)) return [];
    return value.slice(0, MAX_PROFILES).reduce(function (result, item) {
      if (!item || typeof item !== 'object') return result;
      var name = String(item.name || '').trim().replace(/\s+/g, ' ').slice(0, 80);
      var url = String(item.url || '').trim();
      if (!name || !validUrl(url)) return result;
      result.push({ id: String(item.id || makeId()).slice(0, 80), name: name, url: normalizedUrl(url) });
      return result;
    }, []);
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
      return true;
    } catch (error) {
      formMessage.textContent = 'Browser tidak mengizinkan penyimpanan. Konfigurasi hanya tersedia selama halaman ini terbuka.';
      return false;
    }
  }

  function persistActive() {
    try {
      if (activeId) localStorage.setItem(ACTIVE_KEY, activeId);
      else localStorage.removeItem(ACTIVE_KEY);
    } catch (error) { }
  }

  function selectedProfile() {
    return profiles.find(function (item) { return item.id === activeId; }) || null;
  }

  function resetQr() {
    qrPanel.hidden = true;
    toggleQr.setAttribute('aria-expanded', 'false');
    toggleQr.textContent = 'Tampilkan kode QR';
    downloadQr.hidden = true;
    qrStatus.textContent = 'Kode QR dibuat di browser ini. Pastikan URL yang dibagikan sesuai deployment sekolah.';
  }

  function applyProfile(profile) {
    currentUrl = profile ? profile.url : '';
    sharePanel.hidden = !profile;
    deleteProfile.hidden = !profile;
    if (!profile) {
      openApp.removeAttribute('href');
      openApp.setAttribute('aria-disabled', 'true');
      openApp.setAttribute('tabindex', '-1');
      openApp.classList.add('disabled');
      state.textContent = 'Belum ada deployment yang dipilih. Simpan URL Apps Script mandiri untuk mulai.';
      resetQr();
      return;
    }
    openApp.href = profile.url;
    openApp.target = '_blank';
    openApp.rel = 'noopener noreferrer';
    openApp.removeAttribute('aria-disabled');
    openApp.removeAttribute('tabindex');
    openApp.classList.remove('disabled');
    state.textContent = 'Deployment aktif: ' + profile.name + '. SADIRA akan dibuka pada tab baru.';
    resetQr();
  }

  function renderProfiles() {
    var first = profileSelect.options[0];
    profileSelect.replaceChildren(first);
    profiles.forEach(function (profile) {
      var option = document.createElement('option');
      option.value = profile.id;
      option.textContent = profile.name;
      profileSelect.appendChild(option);
    });
    profileSelect.value = activeId;
  }

  function loadProfile(profile) {
    activeId = profile ? profile.id : '';
    editingId = activeId;
    persistActive();
    profileSelect.value = activeId;
    profileName.value = profile ? profile.name : '';
    webAppUrl.value = profile ? profile.url : '';
    profileName.removeAttribute('aria-invalid');
    webAppUrl.removeAttribute('aria-invalid');
    applyProfile(profile);
  }

  function loadQrScript() {
    if (window.QSQR) return Promise.resolve();
    if (qrScriptPromise) return qrScriptPromise;
    qrScriptPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = '/tools/worksheet-studio/qr.js';
      script.async = true;
      script.onload = function () {
        if (window.QSQR) resolve();
        else reject(new Error('Pustaka kode QR tidak tersedia.'));
      };
      script.onerror = function () { reject(new Error('Kode QR gagal dimuat. Periksa koneksi lalu coba lagi.')); };
      document.head.appendChild(script);
    });
    return qrScriptPromise;
  }

  function drawQr(url) {
    return loadQrScript().then(function () {
      var matrix = window.QSQR(url);
      if (!matrix || !matrix.length) throw new Error('URL terlalu panjang untuk dibuat sebagai kode QR.');
      var context = qrCanvas.getContext('2d');
      var quiet = 4;
      var count = matrix.length + quiet * 2;
      var scale = Math.floor(qrCanvas.width / count);
      var drawn = scale * count;
      var offset = Math.floor((qrCanvas.width - drawn) / 2);
      context.clearRect(0, 0, qrCanvas.width, qrCanvas.height);
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, qrCanvas.width, qrCanvas.height);
      context.fillStyle = '#102033';
      for (var row = 0; row < matrix.length; row += 1) {
        for (var col = 0; col < matrix.length; col += 1) {
          if (matrix[row][col]) context.fillRect(offset + (col + quiet) * scale, offset + (row + quiet) * scale, scale, scale);
        }
      }
      qrCanvas.setAttribute('aria-label', 'Kode QR untuk ' + (selectedProfile() ? selectedProfile().name : 'deployment SADIRA'));
      downloadQr.href = qrCanvas.toDataURL('image/png');
      downloadQr.hidden = false;
      qrStatus.textContent = 'Pindai kode ini untuk membuka halaman utama deployment. QR orang tua dibuat per sesi dari panel guru.';
    });
  }

  try {
    profiles = normalizeProfiles(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
    activeId = localStorage.getItem(ACTIVE_KEY) || '';
  } catch (error) {
    profiles = [];
    activeId = '';
  }

  renderProfiles();
  var initial = profiles.find(function (profile) { return profile.id === activeId; }) || profiles[0] || null;
  loadProfile(initial);

  profileSelect.addEventListener('change', function () {
    var profile = profiles.find(function (item) { return item.id === profileSelect.value; }) || null;
    loadProfile(profile);
    formMessage.textContent = profile ? 'Mengedit konfigurasi pada browser ini.' : 'URL deployment hanya disimpan di browser pada perangkat ini.';
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = profileName.value.trim().replace(/\s+/g, ' ').slice(0, 80);
    var rawUrl = webAppUrl.value.trim();
    profileName.removeAttribute('aria-invalid');
    webAppUrl.removeAttribute('aria-invalid');
    if (!name) {
      profileName.setAttribute('aria-invalid', 'true');
      formMessage.textContent = 'Isi nama konfigurasi agar deployment mudah dibedakan.';
      profileName.focus();
      return;
    }
    if (!validUrl(rawUrl)) {
      webAppUrl.setAttribute('aria-invalid', 'true');
      formMessage.textContent = 'URL tidak valid. Gunakan URL HTTPS script.google.com/macros/s/.../exec tanpa parameter tambahan.';
      webAppUrl.focus();
      return;
    }
    var url = normalizedUrl(rawUrl);
    var index = profiles.findIndex(function (item) { return item.id === editingId; });
    var profile = { id: index >= 0 ? profiles[index].id : makeId(), name: name, url: url };
    if (index >= 0) profiles[index] = profile;
    else {
      if (profiles.length >= MAX_PROFILES) {
        formMessage.textContent = 'Maksimal ' + MAX_PROFILES + ' konfigurasi dapat disimpan pada browser ini.';
        return;
      }
      profiles.push(profile);
    }
    activeId = profile.id;
    editingId = profile.id;
    renderProfiles();
    loadProfile(profile);
    if (persist()) formMessage.textContent = 'Konfigurasi ' + profile.name + ' tersimpan di browser ini.';
  });

  newProfile.addEventListener('click', function () {
    profileSelect.value = '';
    loadProfile(null);
    formMessage.textContent = profiles.length >= MAX_PROFILES ? 'Batas konfigurasi tercapai. Hapus konfigurasi lama sebelum menambah yang baru.' : 'Isi nama dan URL deployment mandiri, lalu simpan sebagai konfigurasi baru.';
    profileName.focus();
  });

  deleteProfile.addEventListener('click', function () {
    var profile = selectedProfile();
    if (!profile) return;
    if (!window.confirm('Hapus konfigurasi ' + profile.name + ' dari browser ini? Data pada Google Sheets tidak ikut dihapus.')) return;
    profiles = profiles.filter(function (item) { return item.id !== profile.id; });
    activeId = profiles.length ? profiles[0].id : '';
    renderProfiles();
    loadProfile(selectedProfile());
    if (persist()) formMessage.textContent = 'Konfigurasi browser dihapus. Data antrean pada deployment tidak berubah.';
  });

  shareLink.addEventListener('click', function () {
    var profile = selectedProfile();
    if (!profile) return;
    if (navigator.share) {
      navigator.share({ title: 'SADIRA - ' + profile.name, text: 'Halaman pengelola SADIRA MANDIRI:', url: profile.url }).then(function () {
        formMessage.textContent = 'Tautan SADIRA berhasil dibagikan.';
      }).catch(function () {
        formMessage.textContent = 'Pembagian dibatalkan. Anda tetap dapat menampilkan kode QR.';
      });
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(profile.url).then(function () {
        formMessage.textContent = 'Tautan deployment tersalin. Bagikan hanya kepada pengelola yang berwenang.';
      }).catch(function () {
        formMessage.textContent = 'Penyalinan otomatis ditolak browser. Salin URL dari kolom konfigurasi.';
      });
      return;
    }
    webAppUrl.focus();
    webAppUrl.select();
    formMessage.textContent = 'Salin URL deployment dari kolom konfigurasi.';
  });

  toggleQr.addEventListener('click', function () {
    if (!currentUrl) return;
    if (!qrPanel.hidden) {
      resetQr();
      return;
    }
    qrPanel.hidden = false;
    toggleQr.setAttribute('aria-expanded', 'true');
    toggleQr.textContent = 'Sembunyikan kode QR';
    qrStatus.textContent = 'Memuat pembuat kode QR di browser…';
    drawQr(currentUrl).catch(function (error) {
      qrStatus.textContent = error.message || 'Kode QR tidak dapat dibuat.';
      downloadQr.hidden = true;
    });
  });

  openApp.addEventListener('click', function (event) {
    if (!currentUrl) event.preventDefault();
  });

  var SOURCE_FILES = { 'Code.gs': 'function doGet', 'Index.html': 'google.script.run', 'Qr.html': 'window.QSQR' };
  var sourceCache = {};
  var copyState = document.getElementById('copyState');

  function loadSource(name) {
    if (!Object.prototype.hasOwnProperty.call(SOURCE_FILES, name)) return Promise.reject(new Error('Berkas tidak dikenal.'));
    if (sourceCache[name]) return Promise.resolve(sourceCache[name]);
    return fetch('/tools/sadira/' + name, { credentials: 'omit' }).then(function (response) {
      if (!response.ok) throw new Error('Berkas ' + name + ' tidak dapat dimuat.');
      return response.text();
    }).then(function (text) {
      if (text.indexOf(SOURCE_FILES[name]) === -1) throw new Error('Isi berkas ' + name + ' tidak sesuai. Muat ulang halaman lalu coba lagi.');
      sourceCache[name] = text;
      return text;
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.className = 'sr-only';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
      document.body.removeChild(area);
      if (ok) resolve(); else reject(new Error('Browser menolak penyalinan.'));
    });
  }

  function setCopyState(text) {
    if (copyState) copyState.textContent = text;
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (button) {
    button.addEventListener('click', function () {
      var name = button.getAttribute('data-copy');
      button.disabled = true;
      setCopyState('Menyalin ' + name + '…');
      loadSource(name).then(copyText).then(function () {
        setCopyState(name + ' tersalin. Tempel ke file yang sesuai di editor Apps Script, lalu simpan.');
      }).catch(function (error) {
        setCopyState((error && error.message ? error.message : 'Gagal menyalin.') + ' Pakai tombol Unduh sebagai gantinya.');
      }).then(function () {
        button.disabled = false;
      });
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-download]'), function (link) {
    link.addEventListener('click', function (event) {
      if (!window.Blob || !window.URL || !URL.createObjectURL) return;
      event.preventDefault();
      var name = link.getAttribute('data-download');
      setCopyState('Menyiapkan ' + name + '…');
      loadSource(name).then(function (text) {
        var url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
        var a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        setCopyState(name + ' diunduh.');
      }).catch(function (error) {
        setCopyState(error && error.message ? error.message : 'Gagal mengunduh.');
      });
    });
  });

  state.removeAttribute('aria-busy');
}());
