import { PromptFormData, BentukSoalType, AiMediaTarget } from '../types';
import { normalizeBentukSoal, DEFAULT_AI_MEDIA } from '../data/presets';
import { adaJalurKirim, kirimDariQuiz } from './kirimHasil';
import { barisProfilKonteksPrompt } from './contextProfile';
import { barisAlignmentPrompt } from './alignmentTrace';
import { barisSlideVisualPrompt } from './slideModel';
import { aturanDesain, barisKonteksMasalah, barisPetaKonsep, petaDari } from './rancangan';

// Deskripsi tiap bentuk soal untuk prompt
const BENTUK_SOAL_DESKRIPSI: Record<BentukSoalType, { nama: string; detail: string }> = {
  'pilihan ganda': {
    nama: 'Pilihan Ganda Tunggal',
    detail: '1 jawaban benar per soal dengan elemen radio button',
  },
  mcma: {
    nama: 'Pilihan Ganda Kompleks MCMA (Multiple Choice Multiple Answer)',
    detail:
      'opsi menggunakan elemen checkbox (<input type="checkbox">), murid wajib memilih lebih dari satu jawaban benar (misal instruksikan "Pilih 2 jawaban yang tepat"), skor dihitung proporsional',
  },
  pg_kompleks_kategori_3: {
    nama: 'Pilihan Ganda Kompleks Kategori 3 Pernyataan (Standar AKM Kurikulum Merdeka)',
    detail:
      'sediakan stimulus kontekstual diikuti tabel matriks responsif berisi tepat 3 butir pernyataan dengan opsi kategori biner Benar/Salah atau Sesuai/Tidak Sesuai menggunakan radio button per baris',
  },
  essay: {
    nama: 'Essay / Uraian Bebas',
    detail: 'sediakan textarea respon murid beserta rubrik kriteria penilaian',
  },
};

// Ringkasan permintaan media satu target, mis. "maks 4 gambar + maks 2 video YouTube"; null jika tidak ada yang dicentang
function ringkasPermintaanMedia(t: AiMediaTarget): string | null {
  const bagian: string[] = [];
  if (t.gambar) bagian.push(`maks ${Math.max(1, t.maksGambar || 1)} gambar`);
  if (t.video) bagian.push(`maks ${Math.max(1, t.maksVideo || 1)} video YouTube`);
  return bagian.length > 0 ? bagian.join(' + ') : null;
}

export interface GeneratorOptions {
  includeSectionsBCD?: boolean;
  cleanUnusedLines?: boolean;
  activeFormatOnly?: boolean;
}

const PEDAGOGI =
  'CARA MENYUSUN MATERI (WAJIB): materi berangkat dari masalah nyata dan peta konsep, bukan dari daftar definisi. Susun bertahap (scaffolding): pengetahuan awal, konsep dasar, contoh yang dimodelkan, latihan terbimbing, lalu penerapan mandiri. Terstruktur dengan subjudul berurutan; komprehensif sesuai tujuan pembelajaran; kontekstual dengan kehidupan murid serta jenjang/jurusannya; spesifik (hindari materi generik yang berhenti pada pengertian, fungsi, dan jenis). Setiap konsep disertai contoh konkret dan ilustrasi (diagram, analogi, atau studi kasus singkat), dan setiap bagian terhubung ke tujuan dan indikator. Jika materi panjang, tambah slide, jangan dipadatkan atau dipangkas. ISI SLIDE WAJIB SIAP DIGUNAKAN MURID: tulis bacaan, contoh, pertanyaan, dan instruksi aktivitas langsung kepada murid dengan bahasa sederhana dan kontekstual. Jangan tampilkan panduan guru, catatan produksi, atau kalimat seperti "guru menjelaskan", "guru meminta", dan "pada slide ini" sebagai materi murid. Gunakan paragraf untuk uraian; poin hanya untuk daftar; langkah bernomor hanya untuk prosedur.';

export function generatePromptInduk(
  data: PromptFormData,
  options: GeneratorOptions = { includeSectionsBCD: true, cleanUnusedLines: false }
): string {
  const { includeSectionsBCD = true, cleanUnusedLines = false } = options;

  const lines: string[] = [];

  // Pencarian media (gambar & YouTube) oleh AI
  const aiMedia = data.aiMedia ?? DEFAULT_AI_MEDIA;
  const permintaanMateri = ringkasPermintaanMedia(aiMedia.materi);
  const permintaanSoal = ringkasPermintaanMedia(aiMedia.soal);
  const mediaAiAktif = Boolean(permintaanMateri || permintaanSoal);
  // Media audio aktif bila materi memuat listening/audio atau Excel membawa penanda "| Audio: ..." pada butir atau soal.
  const pakaiAudio = /listening|audio|menyimak|pronunciation|lafal/i.test(
    [data.topikMateri, data.cpTpAtp, data.indikatorBerhasil, data.catatanKhusus, ...(data.aktivitasTerpilih || [])].filter(Boolean).join(' ')
  );
  const aturanInti =
    'Hanya pakai tautan yang benar-benar kamu temukan lewat pencarian web (jangan mengarang ID video YouTube atau URL gambar); jika tidak bisa mencari, tulis placeholder GANTI-VIDEO-YOUTUBE / GANTI-GAMBAR beserta kata kunci pencarian dan tandai [VERIFIKASI].';

  // Header & Peran
  lines.push('PROMPT INDUK: GENERATOR SLIDE MATERI AJAR');
  lines.push('(Edit Bagian A saja. Hapus baris yang tidak dipakai.)');
  lines.push('');
  lines.push('*PERAN*');
  lines.push(
    'Kamu adalah desainer pembelajaran dan pengembang materi ajar berpengalaman sekaligus developer front-end. Buat slide materi ajar berdasarkan Bagian A, ikuti aturan Bagian B–D.'
    + ' ' + PEDAGOGI
  );
  lines.push('RISET: bila tersedia pencarian web, verifikasi fakta yang perlu diperbarui melalui sumber tepercaya/primer. Jangan mengarang fakta, kutipan, atau tautan. Cantumkan sumber singkat yang benar-benar dibuka pada field source bacaan agar dapat dibaca murid; bila pencarian tidak tersedia, jangan mengaku sudah mencari dan tandai hal yang perlu diverifikasi guru.');
  lines.push('');
  lines.push('══ BAGIAN A. ISIAN (EDIT DI SINI) ══');
  lines.push('');

  // 1. IDENTITAS
  lines.push('*1. IDENTITAS*');
  lines.push(`- Mata pelajaran: ${data.mataPelajaran || (cleanUnusedLines ? '' : '[ISI]')}`);
  lines.push(`- Topik/materi: ${data.topikMateri || (cleanUnusedLines ? '' : '[ISI]')}`);
  lines.push(`- Jenjang, kelas, fase: ${data.jenjangKelasFase || (cleanUnusedLines ? '' : '[ISI]')}`);
  if (!cleanUnusedLines || data.sekolahJurusanKelompok) {
    lines.push(`- Sekolah/jurusan/kelompok: ${data.sekolahJurusanKelompok || '[ISI atau hapus]'}`);
  }
  lines.push(`- Durasi: ${data.durasi || (cleanUnusedLines ? '' : '[mis. 2 pertemuan × 90 menit]')}`);
  lines.push(`- Bahasa slide: ${data.bahasaSlide || (cleanUnusedLines ? '' : '[Indonesia / Inggris / campuran]')}`);
  lines.push(`- Bahasa instruksi murid: ${data.bahasaInstruksiSiswa || (cleanUnusedLines ? '' : '[ISI]')}`);
  lines.push('');

  // 2. TUJUAN
  lines.push('*2. TUJUAN*');
  lines.push(`- CP/TP/ATP: ${data.cpTpAtp || (cleanUnusedLines ? '' : '[tempel, atau tulis "buatkan yang selaras Kurikulum Merdeka"]')}`);
  lines.push(`- Indikator berhasil: ${data.indikatorBerhasil || (cleanUnusedLines ? '' : '[ISI atau "buatkan"]')}`);
  lines.push(`- Pengetahuan awal murid: ${data.pengetahuanAwalSiswa || (cleanUnusedLines ? '' : '[ISI]')}`);
  lines.push(`- Pendekatan: ${data.pendekatan || (cleanUnusedLines ? '' : '[mis. deep learning (mindful, meaningful, joyful), PBL, PjBL, inkuiri]')}`);
  const lp = data.learningProgression;
  lines.push('*2b. LEARNING PROGRESSION (WAJIB DIJAGA)*');
  lines.push(`- Kompetensi awal/entry: ${lp?.entryCompetency || (cleanUnusedLines ? '' : '[ISI kompetensi yang sudah dikuasai murid]')}`);
  lines.push(`- Kompetensi target: ${lp?.targetCompetency || (cleanUnusedLines ? '' : '[ISI kemampuan yang harus dicapai]')}`);
  lines.push(`- Bukti performa: ${lp?.performanceEvidence || (cleanUnusedLines ? '' : '[ISI produk/performa yang dapat diamati]')}`);
  lines.push(`- Kesiapan pembelajaran berikutnya: ${lp?.nextLearningReadiness || (cleanUnusedLines ? '' : '[ISI kompetensi lanjutan]')}`);
  const tujuanAlurSlide = (data.tujuanAlurSlide || '').replace(/\s*\n+\s*/g, ' | ').trim();
  lines.push(
    `- Tujuan pembelajaran untuk slide Tujuan Pembelajaran (WAJIB): ${tujuanAlurSlide || 'turunkan dari CP/TP/ATP di atas'}`
  );
  lines.push('');

  // 3. KONDISI KELAS
  lines.push('*3. KONDISI KELAS*');
  const perangkatStr = data.perangkat.length > 0 ? data.perangkat.join(' / ') : (cleanUnusedLines ? '' : '[HP / laptop / proyektor]');
  lines.push(`- Perangkat: ${perangkatStr}`);
  lines.push(`- Internet: ${data.internet || (cleanUnusedLines ? '' : '[stabil / terbatas / offline]')}`);
  lines.push(`- Karakter murid & kendala: ${data.karakterSiswaKendala || (cleanUnusedLines ? '' : '[ISI]')}`);
  lines.push(`- Konteks yang dekat dengan murid: ${data.konteksDekatSiswa || (cleanUnusedLines ? '' : '[mis. dunia kerja jurusan, lingkungan sekolah]')}`);
  lines.push('');

  // 3b-3c. KONTEKS MASALAH, PETA KONSEP, KEDALAMAN
  barisKonteksMasalah(data, cleanUnusedLines).forEach((l) => lines.push(l));
  lines.push('*ATURAN CONTEXT ENGINE — RELEVANSI KONTEKS*');
  lines.push(`- Sesuaikan contoh, istilah, kompleksitas bahasa, aktivitas, dan produk belajar dengan profil jenjang: ${data.jenjangKelasFase || 'jenjang yang tercantum pada identitas'}.`);
  lines.push(`- Pertimbangkan mata pelajaran/topik "${data.mataPelajaran || ''} — ${data.topikMateri || ''}", jurusan/kelompok "${data.sekolahJurusanKelompok || 'tidak ditentukan'}", dan lingkungan murid "${data.konteksDekatSiswa || data.konteksMasalah?.lingkunganPenerapan || 'belum ditentukan'}".`);
  lines.push('- Jangan mengarang kondisi lokal, fasilitas sekolah, data statistik, standar industri, atau spesifikasi teknis. Jika informasi tidak tersedia, tandai sebagai asumsi atau minta verifikasi guru.');
  lines.push('- Konteks harus menjadi alasan mempelajari konsep dan memengaruhi aktivitas serta asesmen; jangan hanya menjadi ilustrasi pembuka yang tidak digunakan lagi.');
  lines.push('- Berikan alternatif konteks yang realistis dan inklusif. Guru berhak memilih, mengubah, atau menolak rekomendasi.');
  lines.push('');
  lines.push('- Aturan koherensi: kaitkan setiap aktivitas dengan minimal satu tujuan/konsep dan bukti belajar; jangan menambahkan aktivitas yang tidak membantu masalah atau produk belajar.');
  lines.push('');
  barisProfilKonteksPrompt(data).forEach((l) => lines.push(l));
  lines.push('');
  barisAlignmentPrompt().forEach((l) => lines.push(l));
  lines.push('');
  barisSlideVisualPrompt().forEach((l) => lines.push(l));
  lines.push('');
  barisPetaKonsep(data, cleanUnusedLines).forEach((l) => lines.push(l));
  lines.push('');
  lines.push('*ATURAN KETERLACAKAN ASESMEN (WAJIB)*');
  lines.push('- Setiap butir asesmen harus mencantumkan conceptIds dan objectiveIds yang benar-benar diukur, level kognitif (C1-C6/psikomotor), tingkat kesulitan, kunci atau kriteria penilaian, serta pembahasan/umpan balik.');
  lines.push('- Pastikan seluruh tujuan pembelajaran diukur minimal oleh satu butir atau unjuk kerja; jangan memberi label tujuan yang tidak diukur oleh isi soal.');
  lines.push('- Pisahkan validasi kelengkapan metadata dari verifikasi kebenaran akademik. Tandai fakta, rumus, dan jawaban yang perlu diverifikasi guru.');
  lines.push('');

  // 4. ALUR (urutkan, hapus yang tidak perlu)
  lines.push('*4. ALUR (hanya empat bagian ini yang boleh menjadi slide isi, berurutan)*');
  // Butir "Tujuan pembelajaran" bersifat WAJIB: selalu aktif, tampil satu kali, tidak bisa dimatikan
  const isTujuanAlur = (label: string) => /tujuan/i.test(label);
  const alurLines: string[] = [];
  let wajibIndex = -1;
  data.alurList.forEach((item) => {
    if (isTujuanAlur(item.label)) {
      if (wajibIndex === -1) {
        wajibIndex = alurLines.length;
        const catatan = item.customNote && item.customNote.trim() ? `; catatan: ${item.customNote.trim()}` : '';
        alurLines.push(
          `[x] Tujuan pembelajaran (WAJIB, slide isi pertama, tepat setelah slide pembuka; isi sesuai A.2)${catatan}`
        );
      }
      return;
    }
    if (cleanUnusedLines && !item.enabled) {
      return; // Omit unchecked items if cleaning unused lines
    }
    const checkMark = item.enabled ? '[x]' : '[ ]';
    if (item.customNote && item.customNote.trim()) {
      alurLines.push(`${checkMark} ${item.label}: ${item.customNote.trim()}`);
    } else if (item.label.toLowerCase().includes('slide penutup') || item.label.toLowerCase().includes('tautan lanjutan')) {
      const urlText = cleanUnusedLines ? '' : ': [URL atau hapus]';
      alurLines.push(`${checkMark} ${item.label}${urlText}`);
    } else {
      alurLines.push(`${checkMark} ${item.label}`);
    }
  });
  if (wajibIndex === -1) {
    // Daftar alur tidak memuat butir ini (mis. template lain): sisipkan setelah butir pertama
    alurLines.splice(
      Math.min(1, alurLines.length),
      0,
      '[x] Tujuan pembelajaran (WAJIB, slide isi pertama, tepat setelah slide pembuka; isi sesuai A.2)'
    );
  }
  alurLines.forEach((l) => lines.push(l));
  lines.push('');

  // 5. MENU AKTIVITAS (centang 3–6)
  lines.push('*5. MENU AKTIVITAS (centang 3–6)*');
  const act = data.aktivitasTerpilih;
  const isC = (id: string) => (act.includes(id) ? '[x]' : '[ ]');

  if (!cleanUnusedLines) {
    lines.push(
      `Pemantik: ${isC('studi kasus singkat')} studi kasus singkat ${isC('polling')} polling ${isC('skenario')} skenario ${isC('video/gambar pemicu')} video/gambar pemicu`
    );
    lines.push(
      `Eksplorasi: ${isC('think-pair-share')} think-pair-share ${isC('jigsaw')} jigsaw ${isC('diskusi kelompok')} diskusi kelompok ${isC('investigasi data/sumber')} investigasi data/sumber ${isC('observasi bengkel/lab')} observasi bengkel/lab`
    );
    lines.push(
      `Praktik: ${isC('demonstrasi + latihan terbimbing')} demonstrasi + latihan terbimbing ${isC('simulasi/role play')} simulasi/role play ${isC('latihan soal bertahap')} latihan soal bertahap`
    );
    lines.push(
      `Produksi: ${isC('proyek/produk')} proyek/produk ${isC('presentasi/debat')} presentasi/debat ${isC('poster/infografis')} poster/infografis ${isC('podcast/video')} podcast/video ${isC('gallery walk')} gallery walk`
    );
    lines.push(
      `Asesmen: ${isC('kuis interaktif')} kuis interaktif ${isC('exit ticket')} exit ticket ${isC('rubrik')} rubrik ${isC('peer feedback (2 stars 1 wish)')} peer feedback (2 stars 1 wish)`
    );
    lines.push(`Refleksi: ${isC('jurnal')} jurnal ${isC('KWL')} KWL ${isC('3-2-1')} 3-2-1`);
    lines.push(
      `Opsional: ${isC('gamifikasi/misi')} gamifikasi/misi ${isC('game eksternal')} game eksternal (URL: ${data.gameExternalUrl || '[ISI]'})`
    );
  } else {
    // When cleaned, show list of checked activities organized clearly
    const checkedSummary: string[] = [];
    if (act.length === 0) {
      checkedSummary.push('- Belum ada aktivitas yang dicentang (pilih 3-6)');
    } else {
      act.forEach((item) => {
        if (item === 'game eksternal') {
          checkedSummary.push(`- [x] ${item} (URL: ${data.gameExternalUrl || 'tanpa URL'})`);
        } else {
          checkedSummary.push(`- [x] ${item}`);
        }
      });
    }
    lines.push(...checkedSummary);
  }
  lines.push('');

  lines.push('*ATURAN PEDAGOGICAL ALIGNMENT ENGINE*');
  lines.push('- Setiap tujuan pembelajaran harus memiliki bukti belajar yang dapat diamati dan cara asesmen yang benar-benar mengukur tujuan tersebut.');
  lines.push('- Setiap aktivitas harus memiliki alasan pedagogis: tujuan yang dilayani, konsep yang dipelajari, bukti yang dihasilkan, serta cara guru memberi umpan balik.');
  lines.push('- Jangan menambahkan aktivitas atau asesmen hanya untuk memenuhi jumlah. Pilih metode sesuai tujuan, kesiapan murid, waktu, perangkat, dan kondisi internet.');
  lines.push('- Jika ada tujuan yang belum terukur atau belum memiliki asesmen, tampilkan sebagai celah yang perlu ditinjau guru; jangan menyatakan rancangan sudah selaras.');
  lines.push('');
  lines.push('*5b. PEMETAAN AKTIVITAS → TUJUAN → KONSEP → BUKTI → ASESMEN*');
  const petaAktivitas = data.pemetaanAktivitas || [];
  const tujuanById = new Map((data.petaKonsep?.tujuan || []).map((item) => [item.id, item.pernyataan || item.id]));
  const konsepById = new Map((data.petaKonsep?.konsep || []).map((item) => [item.id, item.judul || item.id]));
  if (petaAktivitas.length === 0) {
    lines.push(cleanUnusedLines ? '- Belum ada pemetaan eksplisit; AI wajib mengusulkan pemetaan sebelum menulis aktivitas.' : '- [ISI pemetaan setiap aktivitas terpilih]');
  } else {
    petaAktivitas.filter((item) => act.includes(item.aktivitasId)).forEach((item) => {
      lines.push(`- ${item.aktivitasId} | tujuan: ${item.tujuanIds.map((id) => tujuanById.get(id) || id).join('; ') || '[belum dipilih]'} | konsep: ${item.konsepIds.map((id) => konsepById.get(id) || id).join('; ') || '[belum dipilih]'} | bukti: ${item.buktiBelajar || '[belum ditulis]'} | asesmen: ${item.asesmen || '[belum ditulis]'} | waktu: ${item.alokasiMenit || 0} menit`);
    });
  }
  lines.push('Aturan alignment: setiap aktivitas wajib memiliki minimal satu tujuan, satu konsep, satu bukti belajar yang dapat diamati, asesmen/kriteria yang memeriksa bukti tersebut, dan waktu yang tidak melebihi durasi total. Jangan membuat aktivitas tambahan yang tidak tercantum tanpa alasan pedagogis.');
  lines.push('');

  // 6. ASESMEN
  lines.push('*6. ASESMEN*');
  lines.push(`Jenis: [${data.jenisAsesmen || 'formatif'}]`);
  lines.push(`Skema skor: [${data.skemaSkor || 'total 100, bobot per soal'}]`);
  lines.push(`Hasil: [${data.hasilAsesmen || 'tidak dikirim'}]`);

  const q = data.quizSettings;
  const web3KeyText = q.web3formKey ? q.web3formKey : (cleanUnusedLines ? 'tidak ada / lewati' : '[ tempel disini ]');
  const appScriptText = q.appScriptUrl ? q.appScriptUrl : (cleanUnusedLines ? 'tidak ada / lewati' : '[ tempel Web App URL Google Apps Script disini ]');

  lines.push(`Target pengiriman: [${q.submissionTarget === 'appscript' ? 'Google Spreadsheet (via Google Apps Script Web App)' : q.submissionTarget === 'web3forms' ? 'Email Guru (via Web3Forms)' : 'Keduanya (Google Spreadsheet & Web3Forms)'}]`);
  if (q.submissionTarget === 'web3forms' || q.submissionTarget === 'both') {
    lines.push(`*Jika menggunakan format quiz via Web3form, masukkan form access kode Web3form: [ ${web3KeyText} ]`);
  }
  if (q.submissionTarget === 'appscript' || q.submissionTarget === 'both') {
    lines.push(`*Jika mengirim ke Google Spreadsheet, masukkan Web App URL Google Apps Script: [ ${appScriptText} ]`);
    lines.push(`Nama sheet tujuan di Google Spreadsheet: [ ${q.sheetName || 'Nilai_Murid'} ]`);
  }

  // Jalur kumpul nilai tanpa server (WhatsApp grup, WhatsApp guru, email), seperti Quiz Studio mode Basic
  const kirim = kirimDariQuiz(q);
  const jalurAktif = adaJalurKirim(kirim);
  if (jalurAktif || !cleanUnusedLines) {
    const kosong = cleanUnusedLines ? 'tidak dipakai' : 'kosongkan jika tidak dipakai';
    lines.push('Jalur kumpul nilai tanpa server (tanpa Apps Script; boleh dipakai bersama target di atas):');
    lines.push(`- Grup WhatsApp kelas: [${kirim.grup || (cleanUnusedLines ? kosong : 'tempel https://chat.whatsapp.com/KODE, atau ' + kosong)}]`);
    lines.push(`- WhatsApp guru: [${kirim.wa || (cleanUnusedLines ? kosong : 'tulis 628xxxxxxxxxx, atau ' + kosong)}]`);
    lines.push(`- Email guru: [${kirim.email || (cleanUnusedLines ? kosong : 'tulis alamat email, atau ' + kosong)}]`);
  }

  const bentukTerpilih = normalizeBentukSoal(q.bentukSoal);
  let bentukSoalText: string;
  if (bentukTerpilih.length === 1) {
    const b = BENTUK_SOAL_DESKRIPSI[bentukTerpilih[0]];
    bentukSoalText = `bentuk soal [ ${b.nama}: ${b.detail} ]`;
  } else {
    const rincian = bentukTerpilih
      .map((id, i) => `${i + 1}) ${BENTUK_SOAL_DESKRIPSI[id].nama}: ${BENTUK_SOAL_DESKRIPSI[id].detail}`)
      .join('; ');
    bentukSoalText = `bentuk soal [ Campuran ${bentukTerpilih.length} bentuk. Kelompokkan soal per bentuk dengan judul bagian dan petunjuk pengerjaan masing-masing, urut sesuai daftar, bagi jumlah soal secara seimbang, penomoran berkelanjutan. Rincian: ${rincian} ]`;
  }

  lines.push(`Format quiz harus memasukkan nama dan kelas murid, ${bentukSoalText}`);
  lines.push(`Sediakan tombol akses kirim ke guru [${q.namaGuru || 'nama guru'}]`);

  const securityClauses: string[] = [];
  if (q.hitungNilaiLangsung) securityClauses.push('laporan nilai jika nilai langsung dihitung');
  if (q.timerDurasi) securityClauses.push(`lama pengerjaan (sediakan timer ${q.timerMenit} menit)`);
  if (q.antiKopas) securityClauses.push('tidak bisa kopas (salin, potong, dan TEMPEL dari clipboard diblokir, lihat Bagian C butir keamanan 4)');
  if (q.antiTranslate) securityClauses.push('tidak bisa translate');
  if (q.antiScreenshot) securityClauses.push('tidak bisa di screenshot');
  
  if (q.singleSubmission) {
    securityClauses.push(
      'FITUR SATU KALI KIRIM: Kunci identifikasi unik = nama + kelas huruf kecil dengan spasi dirapikan (trim().toLowerCase().replace(/\\s+/g, " ")), disimpan di localStorage dan dicek di server Google Apps Script (kolom Kunci) menggunakan LockService 20 detik. Jika duplikat, server membalas {ok:false, dup:true} dan widget otomatis masuk mode latihan. Tombol kirim wajib dikunci (disabled/loading) selama proses pengiriman untuk mencegah klik ganda.'
    );
  }

  if (q.modeLatihanSetelahKirim) {
    securityClauses.push(
      'FITUR MODE LATIHAN: Saat masuk mode latihan, jawaban dan refleksi dikosongkan/reset, laporan nilai resmi tidak dikirim lagi ke spreadsheet, pencatat waktu pengerjaan dan pelacak keluar tab dihentikan. Jawaban langsung ditandai warna hijau (benar) atau merah (salah). Terdapat tombol "ULANGI LATIHAN" untuk mencoba mandiri, dan tombol "Mulai sebagai murid baru" (dengan konfirmasi dialog) untuk perangkat HP/komputer yang dipakai bergantian antar murid.'
    );
  }

  if (q.pantauWaktuBelajar || q.pantauKeluarTab || q.pantauLayarPenuh) {
    const monitorItems: string[] = [];
    if (q.pantauWaktuBelajar) {
      monitorItems.push(
        'waktu belajar total dan per langkah (8 langkah pembelajaran), hanya dihitung saat tab terlihat (document.hidden === false), selisih waktu lonjakan lebih dari 3 detik diabaikan (heartbeat aktif)'
      );
    }
    if (q.pantauKeluarTab) {
      monitorItems.push(
        'pelacak keluar tab (visibilitychange): hitung frekuensi keluar, total akumulasi durasi (detik), dan log detail maksimal 40 entri (jam, langkah, detik). Berikan notifikasi/peringatan saat murid kembali ke tab'
      );
    }
    if (q.pantauLayarPenuh) {
      monitorItems.push(
        'layar penuh: sediakan tombol fullscreen, hitung berapa kali keluar layar penuh, dan sertakan cadangan fixed overlay khusus untuk iPhone / iOS Safari'
      );
    }
    securityClauses.push(`FITUR PEMANTAUAN INTEGRITAS: ${monitorItems.join('; ')}`);
  }

  if (securityClauses.length > 0) {
    lines.push(securityClauses.join('; '));
  }

  // HTML Gambar / Video untuk Soal Kuis
  if (data.htmlMediaSoal || !cleanUnusedLines) {
    lines.push(`- Lampiran HTML Media Gambar/Video Soal: ${data.htmlMediaSoal || '[Tempel kode HTML <img> / <video> / <iframe> ilustrasi soal disini atau kosongkan]'}`);
  }
  if (permintaanSoal) {
    const kataKunciSoal = aiMedia.soal.kataKunci.trim();
    lines.push(
      `- Pencarian media oleh AI (soal): [CARI di internet: ${permintaanSoal}] yang sesuai topik A.1 dan jenjang kelas, dipakai sebagai stimulus soal kuis dalam bentuk kode embed HTML siap tempel (tulis di soal nomor berapa media dipakai). Jangan membocorkan jawaban lewat gambar, keterangan, atau judul video. Lampiran HTML soal di atas (jika ada) wajib dipakai apa adanya dan dihitung dalam batas jumlah. ${aturanInti}${kataKunciSoal ? ` Kata kunci/preferensi sumber: ${kataKunciSoal}.` : ''}`
    );
  } else if (!cleanUnusedLines) {
    lines.push('- Pencarian media oleh AI (soal): [tidak dipakai]');
  }
  lines.push('');

  // 7. FORMAT KELUARAN
  lines.push('*7. FORMAT KELUARAN (pilih satu)*');
  const fmt = data.formatKeluaran;
  lines.push(`${fmt === 'A' ? '[x]' : '[ ]'} A. Peta slide saja (tabel)`);
  lines.push(`${fmt === 'B' ? '[x]' : '[ ]'} B. Naskah isi tiap slide + catatan guru`);
  lines.push(`${fmt === 'C' ? '[x]' : '[ ]'} C. HTML interaktif satu file (aktifkan Bagian C)`);
  lines.push(`${fmt === 'D' ? '[x]' : '[ ]'} D. Kerangka PPTX/Google Slides`);
  lines.push(`- Mode kerja: [${data.modeKerja}]`);
  lines.push(`- Jumlah slide: [${data.jumlahSlide || 'sesuai kebutuhan, maks 10'}]`);
  lines.push('');

  // 8. GAYA VISUAL & LAMPIRAN MEDIA
  lines.push('*8. GAYA VISUAL*');
  lines.push(`- Tema: [${data.temaVisual || (cleanUnusedLines ? '' : 'mis. Modern dengan efek dinamis dan responsif, minimalis, formal')}]`);
  lines.push(`- Efek & Animasi Slide: [${data.efekSlide || 'Fade Halus & Transisi Modern (Smooth Opacity & Translation)'}]`);
  lines.push(`- Palet/font: [${data.paletFont || (cleanUnusedLines ? '' : 'pilihkan')}]`);
  lines.push(`- Logo/gambar: [${data.logoGambar || (cleanUnusedLines ? '' : 'URL atau placeholder')}]`);
  if (data.htmlLogoSekolah || !cleanUnusedLines) {
    lines.push(`- Lampiran HTML Logo Sekolah: ${data.htmlLogoSekolah || '[Tempel tag HTML <img> logo sekolah disini]'}`);
  }
  if (data.htmlBackgroundSekolah || !cleanUnusedLines) {
    lines.push(`- Lampiran HTML Background / Suasana Sekolah: ${data.htmlBackgroundSekolah || '[Tempel tag HTML / CSS latar belakang sekolah disini]'}`);
  }
  if (data.htmlMediaMateri || !cleanUnusedLines) {
    lines.push(`- Lampiran HTML Media Gambar/Video Materi: ${data.htmlMediaMateri || '[Tempel tag HTML <img> / <video> / <iframe> materi disini]'}`);
  }
  if (permintaanMateri) {
    const kataKunciMateri = aiMedia.materi.kataKunci.trim();
    lines.push(
      `- Pencarian media oleh AI (materi): [CARI di internet: ${permintaanMateri}] yang sesuai topik A.1 dan jenjang kelas, disematkan sebagai kode embed HTML siap tempel pada slide konsep/kegiatan yang relevan. Lampiran HTML materi di atas (jika ada) wajib dipakai apa adanya dan dihitung dalam batas jumlah. ${aturanInti}${kataKunciMateri ? ` Kata kunci/preferensi sumber: ${kataKunciMateri}.` : ''}`
    );
  } else if (!cleanUnusedLines) {
    lines.push('- Pencarian media oleh AI (materi): [tidak dipakai]');
  }
  lines.push(`- Emoji/ikon: [${data.emojiIkon || 'ya'}]`);
  lines.push('');

  // 9. CATATAN KHUSUS
  lines.push('*9. CATATAN KHUSUS*');
  lines.push(`- ${data.catatanKhusus || (cleanUnusedLines ? 'Tidak ada catatan khusus tambahan' : '[wajib ada / harus dihindari / slide sebelumnya sebagai acuan gaya]')}`);
  lines.push('');

  // Fixed Rules Sections B, C, D
  if (includeSectionsBCD) {
    const nomorWajibB = mediaAiAktif ? 12 : 11;
    lines.push('══ BAGIAN B. ATURAN TETAP ══');
    lines.push(PEDAGOGI);
    lines.push('1. Satu ide per slide, judul jelas, dan isi langsung siap dibaca/dikerjakan murid. Pilih bentuk sesuai materi: bacaan, cerita, dialog, dan penjelasan naratif ditulis sebagai paragraf rapi; daftar nyata memakai poin; prosedur memakai langkah bernomor; vocabulary/listening boleh memakai audio; ilustrasi ikon/motion hanya bila membantu memahami konsep. Jangan paksa semua isi menjadi poin atau memecah kalimat panjang dari sumber. Gunakan huruf dan jarak yang nyaman dibaca; sisakan ruang hanya bila mendukung aktivitas.');
    lines.push('2. Tiap aktivitas selaras dengan tujuan (A.2), mencantumkan tujuan, durasi, dan bukti belajar. Total durasi sesuai A.1.');
    lines.push('3. Scaffolding bertahap: lihat/dengar → tiru → ubah → mandiri.');
    lines.push('4. Diferensiasi: tiap aktivitas punya versi dasar dan tantangan; contoh disesuaikan dengan konteks di A.1 dan A.3.');
    lines.push('5. Variasikan jenis aktivitas. Game hanya jika dicentang di A.5; tidak semua slide berupa kuis.');
    lines.push(
      mediaAiAktif
        ? '6. Akurasi: jangan mengarang fakta, angka, kutipan, atau tautan. Beri tanda [VERIFIKASI] jika ragu. Pakai URL hanya dari isian atau dari hasil pencarian web yang benar-benar ditemukan sesuai aturan 11.'
        : '6. Akurasi: jangan mengarang fakta, angka, kutipan, atau tautan. Beri tanda [VERIFIKASI] jika ragu. Pakai URL hanya dari isian.'
    );
    lines.push('7. Soal: pengecoh masuk akal, posisi jawaban benar bervariasi. Kunci dan pembahasan ditaruh di lampiran guru, bukan di slide murid.');
    lines.push('8. Instruksi murid singkat, bertahap, kalimat aktif.');
    lines.push('9. Jika isian kosong atau ambigu, pakai asumsi wajar dan tulis di akhir. Tanya maksimal 3 hal, hanya jika benar-benar menghambat.');
    lines.push('10. Inklusif dan aman: hindari stereotip dan data pribadi murid di slide.');
    lines.push('    Ikon dan emoji: DILARANG memakai ikon sparkles (✨ ⭐ 🌟 💫 dan sejenisnya) dan jangan menambah ikon atau emoji yang tidak perlu. Pakai hanya bila benar-benar membantu pemahaman, dan seperlunya. Ikon sparkles tidak boleh muncul di judul, tombol, kartu, maupun teks slide; tanda baca dan teks cukup untuk penekanan. Jika pilihan Emoji/ikon di Bagian A bernilai tidak, jangan pakai ikon atau emoji sama sekali.');
    aturanDesain(data).forEach((l) => lines.push(l));
    if (mediaAiAktif) {
      lines.push('11. Pencarian media (berlaku jika A.6 / A.8 meminta AI mencari gambar atau video):');
      lines.push('   a. Cari memakai fitur pencarian web bila tersedia. Pilih media yang benar-benar relevan dengan topik dan jenjang di A.1; kualitas dan ketepatan lebih penting daripada jumlah.');
      lines.push('   b. DILARANG mengarang ID video YouTube atau URL gambar. Hanya pakai tautan yang kamu temukan sendiri dan yakin tersedia. Jika tidak punya akses pencarian web atau tidak ada hasil yang meyakinkan, jangan menebak: tulis placeholder GANTI-VIDEO-YOUTUBE / GANTI-GAMBAR di tempat media, sertakan kata kunci pencarian yang disarankan, dan tandai [VERIFIKASI] agar guru mengisinya sendiri.');
      lines.push('   c. Video YouTube: pilih kanal edukasi yang kredibel, bahasa sesuai A.1, durasi ringkas (materi idealnya maks 8 menit; stimulus soal maks 2 menit, gunakan parameter start/end untuk memotong bagian yang relevan), dan pastikan video boleh disematkan. Sematkan dengan <iframe src="https://www.youtube-nocookie.com/embed/ID_VIDEO" title="deskripsi video" loading="lazy" allowfullscreen> di dalam pembungkus responsif rasio 16:9. Di bawahnya tulis judul video, nama kanal, dan tautan "Tonton di YouTube" sebagai cadangan.');
      lines.push('   d. Gambar: utamakan sumber berlisensi terbuka (mis. Wikimedia Commons, Openverse, OpenStax, Unsplash, Pexels). Gunakan <figure><img src="URL_GAMBAR" alt="deskripsi bermakna" loading="lazy"><figcaption>keterangan + sumber/pembuat + lisensi</figcaption></figure>. Tambahkan onerror pada <img> agar menampilkan teks cadangan jika gambar gagal dimuat. Jangan memakai gambar yang menampilkan wajah atau identitas murid.');
      lines.push('   e. Media soal hanya sebagai stimulus: jangan membocorkan kunci jawaban lewat gambar, keterangan, atau judul video. Sebutkan soal nomor berapa yang memakai media apa.');
      lines.push('   f. Patuhi batas jumlah media di A.6 dan A.8. Lampiran HTML dari guru wajib dipakai apa adanya dan dihitung dalam batas tersebut.');
      lines.push('   g. Di Lampiran guru (Tahap 3) buat daftar semua media yang disematkan: judul, jenis, sumber/kanal, tautan, lisensi, dan di slide/soal mana dipakai, agar mudah diverifikasi sebelum dipakai di kelas.');
      if (data.internet === 'offline') {
        lines.push('   h. Internet kelas OFFLINE (A.3): gambar dan video daring tidak akan tampil. Jangan mengandalkan media untuk memahami materi inti, sediakan penjelasan teks yang setara, dan beri tahu guru di akhir bahwa media perlu internet.');
      } else if (data.internet === 'terbatas') {
        lines.push('   h. Internet kelas TERBATAS (A.3): batasi video maksimal 1-2, tampilkan gambar yang ringan, aktifkan lazy loading, dan sediakan penjelasan teks yang setara bila media gagal dimuat.');
      }
    }
    lines.push(`${nomorWajibB}. STRUKTUR SLIDE (WAJIB, berlaku untuk semua format A.7): selain slide pembuka (identitas murid) dan slide Kirim Hasil, slide isi HANYA boleh memuat LIMA bagian ini, berurutan: (1) Tujuan Pembelajaran, (2) Apersepsi dan Pemantik, (3) Materi, (4) Quiz/Soal, (5) Refleksi (tepat sebelum Kirim Hasil). Dilarang menambah slide lain (alur belajar, jenis kegiatan, kegiatan inti, LKPD, asesmen terpisah, penutup, tautan lanjutan). Aktivitas di A.5 hanya boleh dipakai sebagai bentuk penyajian di dalam lima bagian ini, bukan slide tersendiri. Aturan 40 kata pada aturan 1 boleh dilonggarkan untuk slide Materi.`);
    lines.push('   a. Tujuan Pembelajaran: 2-4 butir dalam bahasa murid, diawali kata kerja operasional. Ambil dari "Tujuan pembelajaran untuk slide Tujuan Pembelajaran" di A.2 bila terisi; jika kosong, turunkan dari CP/TP/ATP di A.2 tanpa mengubah maknanya.');
    lines.push('   b. Apersepsi dan Pemantik: pakai persis butir "Apersepsi dan pemantik (dari Excel/RPP)" di A.9 bila ada. Sajikan pertanyaan sebagai pertanyaan dan kalimat pemantik sebagai teks yang langsung dipahami murid; gunakan poin hanya jika butirnya memang daftar. Jika kosong, susun 1 apersepsi yang mengaitkan pengalaman murid dan 2-3 pertanyaan pemantik terbuka, lalu tandai [BARU]. Isi ini juga dipakai di Kegiatan Awal RPP, jadi jangan diubah maknanya.');
    lines.push('   c. Materi: pakai butir "Materi lampiran (dari Excel/RPP)" di A.9 sebagai isi utama, satu konsep per slide atau kartu, dan jangan ubah makna sumber. Sajikan uraian, cerita, dialog, dan penjelasan sebagai paragraf bacaan rapi yang siap dibaca murid; gunakan poin hanya untuk isi yang memang berupa daftar. Vocabulary dapat memuat pelafalan dan arti dengan tombol Dengar; listening dapat memuat naskah audio dan transkrip yang dapat dibuka. Perdalam tiap konsep: apa, mengapa, dan bagaimana; contoh yang dikerjakan bertahap; bukan contoh; miskonsepsi dan koreksinya; serta penerapan nyata. Ilustrasi ikon/motion sederhana boleh digunakan bila menjelaskan konsep, proses, atau relasi. Boleh memakai beberapa slide per konsep dan dilarang berhenti pada definisi. Fakta tambahan harus bersumber atau ditandai [VERIFIKASI]. Jika kosong, susun materi mendalam dengan urutan yang sama dari CP/TP di A.2 dan tandai [VERIFIKASI]. Isi ini juga menjadi Lampiran 1 RPP.');
    lines.push('   d. Quiz/Soal: soal latihan dan kuis sesuai aturan berikutnya, ditempatkan setelah Materi.');
    lines.push('   e. Refleksi: satu slide tepat sebelum Kirim Hasil berisi "Pertanyaan refleksi (dari Excel/RPP)" di A.9 dengan kolom isian per pertanyaan; jika kosong, susun 3 pertanyaan spesifik materi (pemahaman, kesulitan, penerapan). Jawaban ikut masuk ke ringkasan Kirim Hasil.');
    lines.push(`${nomorWajibB + 1}. WAJIB: dukung DUA jenis soal dan jangan mencampurkannya.`);
    lines.push('   a. SOAL LATIHAN MATERI (formatif, di dalam slide materi): tampil setelah konsep dijelaskan, umpan balik instan benar/salah dengan pembahasan singkat, murid boleh mencoba ulang, tidak mengubah nilai asesmen. Jika A.9 memuat daftar \"Soal latihan (dari Excel)\", itu adalah bank soal latihan materi: pakai persis apa adanya (pilihan ganda: soal, opsi, kunci; uraian: soal dan pedoman jawaban), jangan mengubah kunci. Jika jumlahnya kurang dari kebutuhan slide, tambahkan soal baru yang selaras tujuan A.2 dan tandai [BARU].');
    lines.push('   b. ASESMEN / KUIS (A.6): jenis, skema skor, bentuk soal, pengiriman nilai, dan pengaturan keamanan mengikuti A.6. Tampil sebagai bagian tersendiri setelah materi, dengan identitas murid (nama dan kelas) dan skor akhir.');
    lines.push('   c. Setiap soal (latihan maupun asesmen) terhubung ke satu tujuan atau indikator di A.2. Variasikan tingkat kesulitan (mudah, sedang, menantang) dan posisi kunci. Pengecoh berdasar miskonsepsi umum, bukan jebakan bahasa.');
    lines.push('   d. Pilihan ganda dinilai otomatis oleh peramban. Uraian tidak dinilai otomatis: tampilkan pedoman jawaban atau rubrik setelah murid menjawab, dan sebut statusnya \"dinilai guru\" pada laporan nilai.');
    lines.push('   e. Pengiriman hasil memakai jalur yang terisi di A.6: Google Spreadsheet (Apps Script), email lewat Web3Forms, grup WhatsApp, WhatsApp guru, atau email guru. Pakai hanya jalur yang terisi; jalur kosong jangan ditampilkan sebagai tombol. Rincian teknis ada di Bagian C.');
    lines.push('');

    const isCActive = data.formatKeluaran === 'C';
    lines.push(`══ BAGIAN C. MODUL TEKNIS HTML (${isCActive ? 'aktif: A.7 = C' : 'non-aktif: hanya aktif jika A.7 = C'}) ══`);
    lines.push('- ATURAN TEKNIS BLOGGER (wajib):');
    lines.push('  * Satu blok: div, style, script. Tanpa tag html, head, atau body. CSS dan JS di-scope ke satu ID root, tanpa style global.');
    lines.push('  * WAJIB: slide pembuka meminta nama lengkap dan kelas; murid tidak bisa lanjut sebelum keduanya diisi. Setelah tombol Mulai ditekan, langsung panggil requestFullscreen (dengan cadangan tampilan penuh CSS bila ditolak). Bila murid keluar dari layar penuh, tutup materi dengan tombol "Kembali ke layar penuh".');
    lines.push('  * Di dalam JavaScript hanya boleh karakter ASCII. Semua emoji, simbol, dan tanda kutip lengkung ditulis sebagai \\uXXXX, karena Blogger mengubah karakter non-ASCII menjadi kode seperti &#9201; yang tampil mentah. Tulis data dengan karakter asli, lalu jalankan skrip Python yang meng-escape isi semua tag script (jika tidak ada alat eksekusi kode, tulis \\uXXXX langsung).');
    lines.push('  * Hindari <, >, &, &&, dan => di JavaScript, serta > dan & di CSS. Buat elemen dengan createElement dan textContent, bukan string HTML. Tanpa komentar //.');
    lines.push('    Pengganti yang disarankan: if bersarang untuk &&; function biasa untuk =>; Math.min, Math.max, atau Math.sign(selisih) untuk perbandingan besar-kecil; batas loop dengan !== atau forEach; selector CSS memakai class, bukan >.');
    lines.push('  * Font lewat satu tag link Google Fonts tanpa tanda &.');
    lines.push('  * Data di blok script terpisah (window.NQ_ST untuk data slide dan teks, window.NQ_QB untuk bank soal), mesin kuis di blok script terakhir, inisialisasi saat event load.');
    lines.push('  * Setiap slide Materi di window.NQ_ST dan setiap soal di window.NQ_QB membawa properti conceptIds (array ID konsep yang benar-benar dibahas; boleh lebih dari satu). Untuk kompatibilitas, conceptId boleh diisi dengan ID konsep utama. Properti ini hanya data: jangan ditampilkan sebagai kode kepada murid, cukup tampilkan judul konsep sebagai label kecil bila membantu.');
    lines.push('  * Jika terdapat gambar, ubah ke ukuran /s800/ pada URL gambar Blogger, dan gambar soal berikutnya di-preload.');
    if (mediaAiAktif) {
      lines.push('  * Contoh markup di aturan B.11 (iframe, figure, img, onerror) hanya menunjukkan struktur. Implementasinya tetap lewat createElement dan properti, mis. img.onerror = function.');
    }
    lines.push('- Mobile-first, responsif portrait dan landscape, tinggi pakai dvh, tombol besar.');
    lines.push('- Navigasi: tombol sebelumnya/berikutnya, swipe, keyboard, nomor slide, progress bar.');
    lines.push('- Tombol layar penuh: requestFullscreen API dengan fallback overlay fixed fullscreen khusus Safari iOS.');
    lines.push('- Slide panjang bisa di-scroll di dalam kartu; tidak ada elemen yang menimpa navigasi.');
    lines.push(
      pakaiAudio
        ? '- Interaksi sesuai aktivitas terpilih: pilihan dengan umpan balik, kartu balik, video embed (berhenti saat pindah slide), dan MEDIA AUDIO sesuai aturan di bawah.'
        : '- Interaksi sesuai aktivitas terpilih: pilihan dengan umpan balik, kartu balik, audio TTS (hanya jika perlu), video embed (berhenti saat pindah slide).'
    );
    if (pakaiAudio) {
      lines.push('- MEDIA AUDIO / LISTENING (aktif karena materi memuat audio atau listening). Implementasikan seperti modul listening Rutusdev:');
      lines.push('  * Suara memakai Web Speech API (speechSynthesis) tanpa file audio dan tanpa API berbayar. Bahasa en-US kecuali butir bertanda "| Bahasa: kode". Pilih suara perempuan en-US bila tersedia (Samantha, Aria, Jenny, Zira, Google US English), panggil getVoices dan dengarkan onvoiceschanged.');
      lines.push('  * Kalimat dibacakan per frasa (pecah di tanda baca). Pada kecepatan di bawah 0.8 beri jeda antarfrasa (± 250 ms; ± 450 ms bila di bawah 0.6) agar murid sempat menangkap kata.');
      lines.push('  * Setiap soal atau kartu audio punya dua tombol: "Dengar" (memakai kecepatan terpilih) dan "Dengar sangat lambat" (rate 0.5). Murid boleh memutar berulang. Teks yang dibacakan TIDAK ditampilkan (hanya pertanyaan dan opsi), kecuali kartu kosakata yang memang menampilkan katanya.');
      lines.push('  * Bar kecepatan suara di atas slide yang memuat audio: Sangat lambat (0.5), Lambat (0.7, bawaan), Sedang (0.85), Normal (1), dengan status "Sedang diputar...". Bar tetap terlihat saat slide di-scroll.');
      lines.push('  * Hentikan suara (speechSynthesis.cancel) saat pindah slide, pindah tab, atau keluar layar penuh. Bila peramban tidak mendukung suara, tampilkan "Browser ini belum mendukung suara. Pakai Chrome atau Safari terbaru."');
      lines.push('  * Bentuk soal listening: pilihan ganda tunggal (opsi A-E, pilih 1), MCMA (pilih tepat 3 dari A-E dengan penghitung "n / 3 dipilih"), dan pilihan pernyataan (pilih 1 dari 5 pernyataan). Skor dihitung otomatis per soal.');
      lines.push('  * Kosakata kunci tampil sebagai kartu kata dengan tombol "Dengar kata" dan "Dengar contoh".');
      lines.push('  * Bila A.9 memuat butir atau soal dengan penanda "| Audio: kalimat", teks setelah Audio: adalah kalimat yang dibacakan (bukan teks tampilan). Butir yang hanya berisi "Audio: kalimat" menjadi kartu "Dengarkan" tanpa menampilkan kalimatnya.');
    }
    lines.push('- Kuis & Bentuk Soal Interaktif (hanya bentuk yang dipilih di A.6):');
    const bentukAktif = normalizeBentukSoal(data.quizSettings.bentukSoal);
    if (bentukAktif.includes('pilihan ganda')) {
      lines.push('  * Pilihan Ganda Tunggal: Radio button eksklusif per butir soal.');
    }
    if (bentukAktif.includes('mcma')) {
      lines.push('  * Pilihan Ganda Kompleks (MCMA): Gunakan elemen checkbox (<input type="checkbox">) dengan label interaktif, instruksikan jumlah pilihan benar (mis. "Pilih 2 jawaban yang benar"), evaluasi kombinasi jawaban benar dengan skor proporsional.');
    }
    if (bentukAktif.includes('pg_kompleks_kategori_3')) {
      lines.push('  * PG Kompleks Kategori 3 Pernyataan: Tampilkan tabel matriks responsif berisi tepat 3 butir pernyataan x kolom kategori (Benar/Salah atau Sesuai/Tidak Sesuai). Gunakan radio button per baris (<input type="radio" name="pgk_q{i}_p{1..3}">). Murid wajib mengisi ketiga baris sebelum submit.');
    }
    if (bentukAktif.includes('essay')) {
      lines.push('  * Essay / Uraian: Textarea input dengan rubrik panduan diri.');
    }
    if (bentukAktif.length > 1) {
      lines.push('  * Karena lebih dari satu bentuk dipilih: kelompokkan soal per bentuk dengan judul bagian dan petunjuk pengerjaan sendiri, bagi jumlah soal secara seimbang, penomoran berkelanjutan, dan hitung skor gabungan sesuai skema A.6.');
    }
    lines.push('  * Skor kuis dihitung otomatis sesuai skema A.6.');
    lines.push(`- Efek & Animasi Slide: Terapkan transisi slide sesuai A.8 [${data.efekSlide || 'Fade Halus & Transisi Modern (Smooth Opacity & Translation)'}]. Gunakan CSS transitions atau keyframes berkinerja tinggi (transform & opacity) dengan easing halus, bebas lag di mobile, dan sediakan @media (prefers-reduced-motion: reduce) untuk aksesibilitas.`);
    lines.push('- MODUL KEAMANAN & PEMBATASAN MURID (Wajib diimplementasikan di JavaScript):');
    lines.push('  1. SATU KALI KIRIM:');
    lines.push('     - Kunci identifikasi unik = nama + kelas huruf kecil dengan spasi dirapikan: key = (nama.trim().toLowerCase().replace(/\\s+/g, " ") + "_" + kelas.trim().toLowerCase().replace(/\\s+/g, " ")).');
    lines.push('     - Simpan key ke localStorage ("submitted_" + key) saat pengiriman berhasil atau jika pernah terkirim.');
    lines.push('     - Tombol kirim wajib dinonaktifkan (disabled = true, ubah teks "Mengirim...") seketika saat diklik untuk mencegah klik ganda.');
    lines.push('     - Jika server merespons { ok: false, dup: true }, tampilkan pemberitahuan "Tugas sudah pernah dikirim sebelumnya" dan otomatis panggil fungsi masuk Mode Latihan.');
    lines.push('  2. MODE LATIHAN (PRACTICE MODE):');
    lines.push('     - Saat widget memasuki mode latihan: kosongkan/reset semua pilihan jawaban dan isian refleksi/esai.');
    lines.push('     - Nonaktifkan tombol kirim ke server (tidak ada data yang dikirim ulang ke spreadsheet).');
    lines.push('     - Hentikan interval timer pengerjaan dan pencatat waktu/keluar tab.');
    lines.push('     - Aktifkan evaluasi instan: setiap opsi yang dipilih murid langsung ditandai warna hijau (benar) atau merah (salah) beserta pembahasan.');
    lines.push('     - Sediakan tombol "ULANGI LATIHAN" yang mereset pilihan latihan tanpa mengubah skor resmi yang sudah tersimpan.');
    lines.push('     - Sediakan tombol "Mulai sebagai murid baru" dengan prompt konfirmasi (confirm("Mulai sesi baru untuk murid lain? Perangkat ini akan dibersihkan untuk pengguna berikutnya.")). Jika ya, hapus cache localStorage dan izinkan pengisian identitas baru.');
    lines.push('  3. PEMANTAUAN BELAJAR & INTEGRITAS:');
    lines.push('     - Waktu belajar aktif: Catat total durasi dan waktu per langkah (array 8 langkah). Hitung HANYA saat tab terlihat (!document.hidden). Selisih waktu (delta) lebih dari 3 detik diabaikan/dilewati agar durasi akurat saat perangkat sleep.');
    lines.push('     - Pelacak Keluar Tab (visibilitychange): Tambah hitungan keluar tab (counter), akumulasi durasi keluar tab (detik), dan simpan log detail maksimal 40 entri [{ jam: "HH:MM:SS", langkah: N, detik: S }].');
    lines.push('     - Tampilkan modal/alert peringatan integritas saat murid kembali ke tab: "Peringatan: Kamu terdeteksi keluar dari slide materi selama X detik."');
    lines.push('     - Layar penuh (Fullscreen): Pasang tombol toggle fullscreen. Pasang event listener fullscreenchange untuk menghitung frekuensi keluar dari layar penuh. Sediakan fallback class fixed overlay untuk perangkat iOS/iPhone.');
    if (data.quizSettings.antiKopas) {
      lines.push('  4. ANTI KOPAS-TEMPEL (murid tidak bisa menempel dari clipboard):');
      lines.push('     - Pasang listener di document (fase capture) untuk event copy, cut, paste, dragstart, drop, dan contextmenu: panggil preventDefault(), lalu tampilkan satu toast singkat "Menyalin dan menempel dinonaktifkan." (bukan alert beruntun). Untuk paste dan drop panggil juga stopPropagation().');
      lines.push('     - Pada event copy dan cut isi clipboardData dengan teks peringatan lewat setData("text/plain", ...) sebelum preventDefault(), agar yang tersalin bukan isi soal.');
      lines.push('     - Tutup jalur tempel lain: keydown Ctrl+V, Cmd+V, Shift+Insert, Ctrl+Insert, Ctrl+C, Ctrl+X (tulis dengan if bersarang, tanpa &&); event beforeinput dengan inputType insertFromPaste, insertFromPasteAsQuotation, insertFromDrop, atau insertFromYank (preventDefault); dan dragover pada semua input serta textarea.');
      lines.push('     - Deteksi tempelan yang lolos (mis. strip saran clipboard pada keyboard HP atau isi otomatis): pada tiap event input di kolom isian (nama, kelas, essay, refleksi) simpan panjang nilai sebelumnya. Jika dalam satu event teks bertambah lebih dari 25 karakter (kecuali saat isComposing), kembalikan ke nilai sebelumnya, tampilkan peringatan, dan tambah hitungan percobaanTempel.');
      lines.push('     - Kosongkan clipboard: saat murid menekan tombol Mulai (gerakan pengguna) panggil navigator.clipboard.writeText(" ") di dalam try catch agar tidak error bila ditolak; ulangi saat tab kembali terlihat (visibilitychange), juga di dalam try catch. Beri tahu murid di layar mulai bahwa clipboard dikosongkan selama kuis.');
      lines.push('     - CSS: user-select: none dan -webkit-touch-callout: none pada konten slide dan soal; untuk input serta textarea kembalikan user-select: text agar pengetikan tetap berfungsi di iOS Safari.');
      lines.push('     - Hitung percobaanTempel dan percobaanKopas (copy, cut, contextmenu), tampilkan di rekap guru, dan sertakan dalam data kirim ke spreadsheet.');
    }
    lines.push(`- Pengiriman ke Google Spreadsheet (Apps Script, hanya jika target A.6 memuat Google Spreadsheet): Gunakan fetch POST ke URL Apps Script dengan body JSON: { kunci, nama, kelas, skor, durasiTotal, durasiPerLangkah, keluarTabCount, keluarTabDurasi, keluarTabLog, keluarFullscreenCount,${data.quizSettings.antiKopas ? ' percobaanTempel, percobaanKopas,' : ''} jawaban }. Berikan umpan balik loading dan penanganan response { ok: true } vs { ok: false, dup: true }.`);
    lines.push('- Pengiriman via WhatsApp dan email (tanpa server; berlaku untuk soal latihan materi dan kuis asesmen; aktifkan hanya jalur yang terisi di A.6):');
    lines.push('  * Slide terakhir \"Kirim Hasil\": kolom nama dan kelas (wajib diisi), tombol Hitung nilai, skor besar, dan kotak ringkasan teks: judul materi, nama, kelas, nilai/100, jumlah benar dari total pilihan ganda, jawaban refleksi, durasi (jika dipantau), jawaban uraian (dipotong 250 karakter per soal, status \"dinilai guru\").');
    lines.push('  * Tombol \"Kirim ke Grup WhatsApp\" (jika grup terisi): buka https://wa.me/?text= diikuti encodeURIComponent(ringkasan); murid memilih grup kelas di WhatsApp. Tampilkan tautan grup dan peringatan bahwa anggota grup dapat membaca nilai.');
    lines.push('  * Tombol \"WhatsApp Guru\" (jika nomor terisi): https://wa.me/NOMOR?text= diikuti ringkasan terenkode. Nomor format internasional tanpa plus (628...).');
    lines.push('  * Tombol \"Email Guru\" (jika email terisi): mailto:ALAMAT dengan subject \"[MATERI] [KELAS] [JUDUL] Nama\" dan body berisi ringkasan, semuanya lewat encodeURIComponent. Karena karakter ampersand dilarang di JavaScript, rangkai pemisah parameter dengan String.fromCharCode(38).');
    lines.push('  * Buat tombol kirim berupa elemen <a> dengan target=\"_blank\" dan rel=\"noopener\"; isi atribut href di event click (sebelum navigasi), jangan memakai window.open setelah proses async agar tidak diblokir popup blocker. Jika nama kosong, batalkan dengan preventDefault dan tampilkan pesan di halaman.');
    lines.push('  * Jangan memakai alert(), confirm(), atau prompt() untuk alur ini (diblokir di sebagian pratinjau dan WebView); tampilkan pesan status di halaman.');
    lines.push('  * Selalu sediakan tombol \"Salin ringkasan\" (navigator.clipboard.writeText dengan cadangan textarea dan execCommand copy) sebagai jalur terakhir bila aplikasi WhatsApp atau email tidak terbuka.');
    lines.push('- Semua hal yang harus diganti guru memakai placeholder mudah dicari, mis. GANTI-LOGO, GANTI-KUNCI-FORMULIR, GANTI-URL-APPSCRIPT, GANTI-URL.');
    lines.push('- Integrasi Media: Sisipkan Lampiran HTML Logo Sekolah di sudut atas slide, Lampiran HTML Background di wrapper slide, Lampiran HTML Media Materi pada slide konsep/kegiatan, dan Lampiran HTML Media Soal pada kartu kuis.');
    if (mediaAiAktif) {
      lines.push('- Media hasil pencarian AI (A.6 / A.8): bungkus tiap embed dalam komponen responsif (YouTube rasio 16:9 dengan lebar maks 100%; gambar max-width:100% dan height:auto), jaga agar tidak menimpa navigasi slide, dan hentikan video saat murid pindah slide (reset src iframe atau pakai YouTube iframe API dengan enablejsapi=1).');
    }
    lines.push('- Hormati prefers-reduced-motion; kontras teks cukup.');
    lines.push('');

    lines.push('══ BAGIAN D. PROSES & FORMAT JAWABAN ══');
    const petaD = petaDari(data);
    const petaSiapDipakai = petaD.disetujui && petaD.konsep.length > 0;
    lines.push(
      petaSiapDipakai
        ? 'Tahap 0 (peta konsep, sudah disetujui guru): ringkas peta di A.3c dalam satu tabel (id | konsep | prasyarat | hubungan | indikator | miskonsepsi), periksa kelengkapannya terhadap delapan hal di aturan B.PETA f, lalu langsung lanjut ke Tahap 1.'
        : 'Tahap 0 (peta konsep, WAJIB dan berhenti di sini): susun atau lengkapi peta konsep dari A.1-A.3c (masalah utama, capaian akhir, tujuan terukur, konsep dengan id, subkonsep, prasyarat, hubungan, miskonsepsi, contoh, penerapan, indikator) dalam tabel, tambahkan hasil pemeriksaan delapan hal di aturan B.PETA f beserta rekomendasi perbaikan, lalu BERHENTI dan tanya: setujui atau revisi peta? Jangan membuat slide sebelum guru menyetujui.'
    );
    lines.push(`Tahap 1: Tulis asumsi (maks 5 baris), lalu peta slide dalam tabel: No | Judul | conceptIds | Tujuan | Aktivitas | Durasi | Bukti belajar. Setiap baris slide Materi dan soal wajib punya conceptIds (satu atau lebih ID yang benar-benar relevan). Slide isi hanya empat bagian: Tujuan Pembelajaran, Apersepsi dan Pemantik, Materi, Quiz/Soal (aturan B.${nomorWajibB}).`);
    lines.push('Jika mode "rancangan dulu", berhenti di sini dan tanya: lanjut atau revisi?');
    lines.push('Tahap 2: Hasilkan keluaran sesuai A.7.');
    if (isCActive) {
      lines.push('Khusus A.7 = C: setelah kode jadi, jalankan skrip Python yang meng-escape isi semua tag script ke \\uXXXX (ASCII murni), lalu periksa bahwa tidak ada karakter terlarang (<, >, &, &&, =>, //) di dalam script dan CSS. Tampilkan hasil akhir sebagai satu blok siap tempel ke Blogger.');
    }
    lines.push('Tahap 3: Lampiran: bank soal lengkap (soal latihan materi dan soal asesmen) dalam tabel No | Jenis | TP terkait | Soal | Kunci | Pembahasan, rubrik uraian, catatan guru (tips fasilitasi, antisipasi miskonsepsi), 3 saran penyesuaian untuk kelas lain, serta (hanya jika target A.6 memuat Google Spreadsheet) kode lengkap Google Apps Script (doPost) yang menerapkan LockService 20 detik, validasi kolom Kunci (menghasilkan { ok: false, dup: true } jika duplikat), dan pencatatan telemetri pemantauan integritas' + (data.quizSettings.antiKopas ? ' (termasuk kolom percobaanTempel dan percobaanKopas)' : '') + '.');
    if (mediaAiAktif) {
      lines.push('Tambahan Tahap 3: daftar media gambar/video yang disematkan (judul, jenis, sumber/kanal, tautan, lisensi, dipakai di slide/soal mana) sesuai aturan B.11.');
    }
    lines.push('Tahap 3 tambahan: ringkasan pemeriksaan kualitas (delapan hal pada aturan B.PETA f, masing-masing lulus atau perlu perbaikan, disertai saran), dan tabel keterkaitan conceptId | slide | soal | indikator, serta daftar fakta, rumus, prosedur, dan sumber yang bertanda [VERIFIKASI].');
    lines.push('Tanpa basa-basi.');
  }

  return lines.join('\n');
}
