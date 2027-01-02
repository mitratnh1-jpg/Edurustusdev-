import React, { useEffect, useState } from 'react';
import {
  X,
  FileSpreadsheet,
  Copy,
  Check,
  BookOpen,
  ArrowRight,
  Layers,
  Table,
  CheckCircle2,
  ExternalLink,
  Code2,
  HelpCircle,
  Download,
  Info,
} from 'lucide-react';
import { SchoolIdentity } from '../types';
import { JENIS_SOAL, type JenisSoal } from '../../materi/utils/soalLatihan';
import { NAMA_IKON_SVG } from '../../materi/utils/ikonIlustrasi';
import { JENJANG_LIST, labelJenjang, type Jenjang } from '../utils/jenjang';
import {
  PENDEKATAN_BAHASA_OPSI,
  PENDEKATAN_OPSI,
  METODE_OPSI,
  REFLEKSI_OPSI,
  RUBRIK_OPSI,
  SEMESTER_OPSI,
  faseDariKelasPilihan,
  faseUntukJenjang,
  kelasUntukPilihan,
  ketOpsi,
  labelFase,
  type Opsi,
} from '../../materi/utils/opsiPembelajaran';
import { PilihBanyak, PilihTunggal } from './PilihanDropdown';
import { aiNotice } from '../../../lib/aiNotice';
import { bacaKonteksTemplate, hapusKonteksTemplate } from '../utils/templateImpor';
import { aturanPemeriksa } from '../../materi/utils/aturanSlide';

const CP_OTOMATIS = 'Otomatis dicarikan AI';

interface ExcelGuideAndAiPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Identitas dari Langkah 1: mapel, jurusan, jenjang, fase, kelas, dan semester diisikan otomatis (tetap bisa diubah). */
  identity?: SchoolIdentity;
  /** Tab yang dibuka pertama kali. Langkah 1 membuka langsung tab prompt. */
  initialTab?: 'alur' | 'prompt' | 'skema';
}

export const ExcelGuideAndAiPromptModal: React.FC<ExcelGuideAndAiPromptModalProps> = ({
  isOpen,
  onClose,
  identity,
  initialTab = 'alur',
}) => {
  const [kt] = useState(bacaKonteksTemplate);
  useEffect(() => { if (kt) hapusKonteksTemplate(); }, [kt]);
  const [activeTab, setActiveTab] = useState<'alur' | 'prompt' | 'skema'>(kt ? 'prompt' : initialTab);
  // Diisi dari Identitas (Langkah 1) bila sudah ada; yang kosong tampil sebagai [ ] di prompt dan boleh diisi di chat AI
  const dariIdentitas = (v?: string): string => (v && v.trim() !== '-' ? v.trim() : '');
  const [selectedJurusan, setSelectedJurusan] = useState<string>(kt?.jurusan || dariIdentitas(identity?.konsentrasiKeahlian) || dariIdentitas(identity?.programKeahlian));
  const [selectedMapel, setSelectedMapel] = useState<string>(kt?.mapel || dariIdentitas(identity?.mataPelajaran));
  const [selectedFase, setSelectedFase] = useState<string>((kt?.kelas && faseDariKelasPilihan(kt.kelas)) || dariIdentitas(identity?.fase));
  const [selectedKelas, setSelectedKelas] = useState<string>(kt?.kelas || dariIdentitas(identity?.kelas));
  const [selectedSemester, setSelectedSemester] = useState<string>(dariIdentitas(identity?.semester));
  const [topikMateri, setTopikMateri] = useState<string>(kt?.topik || '');
  const [jenjang, setJenjang] = useState<Jenjang | ''>(kt?.jenjang ?? identity?.jenjang ?? '');
  const [pendekatanBelajar, setPendekatanBelajar] = useState<string[]>(kt ? ['Deep Learning (Mindful, Meaningful, Joyful)'] : []);
  const [metodeBelajar, setMetodeBelajar] = useState<string[]>(kt?.model ? [kt.model] : []);
  const [pendekatanBahasa, setPendekatanBahasa] = useState<string[]>([]);
  const [bentukRefleksi, setBentukRefleksi] = useState<string[]>(kt ? ['Refleksi 3-2-1', 'Kaizen'] : []);
  const [rubrikPilihan, setRubrikPilihan] = useState<string[]>(kt ? ['Rubrik KKTP (Berkembang, Cakap, Mahir)'] : []);
  const [dimensiProfil] = useState<string>(kt ? kt.dimensi.join('; ') : '');
  const [deskripsiBelajar, setDeskripsiBelajar] = useState<string>(kt?.kegiatan || '');
  const [kondisiKelas, setKondisiKelas] = useState<string>('');
  const [saranaSekolah, setSaranaSekolah] = useState<string>('');
  const [cpAtp, setCpAtp] = useState<string>('');
  const [jenisSoal, setJenisSoal] = useState<JenisSoal[]>([]);
  const [jumlahSoal, setJumlahSoal] = useState<string>('');
  const [alokasiJp, setAlokasiJp] = useState<string>('');
  const [soalGuru, setSoalGuru] = useState<string>('');
  const [copiedType, setCopiedType] = useState<string | null>(null);

  if (!isOpen) return null;

  // Isian wajib: tanpa ini AI kehilangan konteks (topik dan CP boleh disimpulkan dari kegiatan)
  const kurang = [
    !deskripsiBelajar.trim() && 'Kegiatan pembelajaran',
    !selectedMapel.trim() && 'Mata pelajaran',
    !jenjang && 'Jenjang',
    !selectedKelas.trim() && 'Kelas',
  ].filter((x): x is string => !!x);
  const lengkap = kurang.length === 0;
  const Wajib = () => <span className="text-red-600" aria-label="wajib diisi"> *</span>;

  const handleCopy = async (text: string, type: string) => {
    if (type === 'prompt' && !(await aiNotice())) return;
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => {
      setCopiedType(null);
    }, 2500);
  };

  /** Isian kosong tampil sebagai "[ ]" agar bisa diisi langsung di chat Claude ai. */
  const isi = (v: string): string => (v.trim() ? v.trim() : ' ');
  const faseKelasSemester = [selectedFase, selectedKelas, selectedSemester].some((v) => v.trim())
    ? [selectedFase, selectedKelas, selectedSemester].map((v) => v.trim() || '…').join(' • ')
    : ' ';

  // Jenjang, fase, dan kelas saling menyaring: memilih kelas otomatis mengisi fase
  const gantiJenjang = (v: string) => {
    const j = v as Jenjang | '';
    setJenjang(j);
    if (selectedFase && !faseUntukJenjang(j).includes(selectedFase)) setSelectedFase('');
    if (selectedKelas && !kelasUntukPilihan(j).includes(selectedKelas)) setSelectedKelas('');
  };
  const gantiFase = (f: string) => {
    setSelectedFase(f);
    if (f && selectedKelas && faseDariKelasPilihan(selectedKelas) !== f) setSelectedKelas('');
  };
  const gantiKelas = (k: string) => {
    setSelectedKelas(k);
    if (k) setSelectedFase(faseDariKelasPilihan(k));
  };

  /** Pilihan dengan keterangan singkat dalam kurung agar AI tahu maksudnya; dipisah titik koma. */
  const daftar = (pilihan: string[], katalog?: Opsi[]): string =>
    pilihan
      .map((p) => {
        const k = katalog ? ketOpsi(katalog, p) : '';
        return k ? `${p} (${k})` : p;
      })
      .join('; ');
  const satuBaris = (v: string): string => v.replace(/\s*\n\s*/g, ' ').trim();
  const jenjangPrompt = jenjang ? labelJenjang(jenjang).replace(/\s/g, '') : '';

  // Lama 1 JP mengikuti jenjang: SD 35, SMP 40, SMA/SMK 45 menit
  const menitPerJp = /^SD/i.test(jenjangPrompt) ? 35 : /^SMP/i.test(jenjangPrompt) ? 40 : 45;

  // Bagian 1 prompt: nilai yang sudah diketahui dari identitas/pilihan diisikan, sisanya tetap [ ] untuk diisi guru
  const bagian1Rpp = `* KEGIATAN PEMBELAJARAN (konteks dari guru): [${isi(satuBaris(deskripsiBelajar))}]

* Mata pelajaran: [${isi(selectedMapel)}]
* Jenjang (SD/MI, SMP/MTs, SMA/MA, SMK/MAK): [${isi(jenjangPrompt)}]
* Fase • Kelas • Semester: [${faseKelasSemester}]
Topik / materi pokok: [${isi(topikMateri)}]
Elemen CP: [ ]
Konteks murid / jurusan (bila ada): [${isi(selectedJurusan)}]
Alokasi waktu: [${alokasiJp.trim() || '2'} JP; 1 JP = ${menitPerJp} menit]
Jumlah unit (1 unit = 1 baris ATP dan RPP): [1]

Opsional (kosongkan bila tidak ada, nanti disusun otomatis):
CP / ATP resmi: [${cpAtp.trim() || CP_OTOMATIS}]
Dimensi Profil Lulusan: [${isi(dimensiProfil)}]
Pendekatan belajar: [${isi(pendekatanBelajar.join('; '))}]
Model / metode belajar: [${isi(metodeBelajar.join('; '))}]
Pendekatan bahasa (untuk mapel bahasa): [${isi(daftar(pendekatanBahasa, PENDEKATAN_BAHASA_OPSI))}]
Bentuk refleksi: [${isi(daftar(bentukRefleksi, REFLEKSI_OPSI))}]
Rubrik penilaian: [${isi(daftar(rubrikPilihan, RUBRIK_OPSI))}]
Kondisi kelas (jumlah murid, kemampuan, kebiasaan belajar): [${isi(satuBaris(kondisiKelas))}]
Lingkungan sekolah, sarana, dan prasarana: [${isi(satuBaris(saranaSekolah))}]
Kemitraan (narasumber, komunitas, atau dunia kerja) & orang tua: [ ]
Jenis soal latihan: [${isi(JENIS_SOAL.filter((j) => jenisSoal.includes(j.id)).map((j) => j.label).join(', '))}]
Jumlah soal latihan: [${isi(jumlahSoal)}]
Soal / latihan soal dari guru: [${isi(soalGuru)}]
Tautan materi / LKPD (URL): [ ]
Catatan khusus / materi sumber: [ ]`;

  // SATU prompt untuk ATP dan RPP: mengisi template tunggal (kolom 1-11 = ATP, kolom 12 dst = RPP)
  const generatedPrompt = `PERAN
Kamu asisten penyusun perangkat ajar Kurikulum Merdeka (Pembelajaran Mendalam / Deep Learning) untuk guru sesuai jenjang di Bagian 1 (SD/MI, SMP/MTs, SMA/MA, atau SMK/MAK). Tugasmu: mengisi template Excel yang saya lampirkan sampai lengkap, lalu menyerahkan file .xlsx hasilnya. Satu template ini mengisi ATP dan RPP sekaligus: kolom 1–11 membentuk ATP, kolom 12 dan seterusnya melengkapi RPP.

══════ BAGIAN 1 — ISI BAGIAN INI SAJA ══════
(Tanda * = WAJIB diisi: kegiatan pembelajaran, mata pelajaran, jenjang, serta fase/kelas. Isian lain yang masih [ ] disimpulkan AI dari kegiatan itu, identitas, dan template. Bila ada isian bertanda * yang masih [ ] atau tidak jelas, JANGAN mengarang: tanyakan dulu kepada saya dan tunggu jawaban sebelum mengisi template.)

${bagian1Rpp}

══════ BAGIAN 2 — TETAP, JANGAN DIUBAH ══════

A. CARA KERJA
1. Buka template Excel terlampir. Cari kolom berdasarkan TEKS HEADER di baris 10 lembar pertama (ATP_RPP), bukan huruf kolom.
2. Jangan ubah baris 1–10 (kecuali isi baris keterangan Jenjang, Mata Pelajaran, Kelas, Fase, Semester), nama sheet, maupun header. Mulai isi unit 1 di baris 11, unit berikutnya di baris 12 dst. Lembar "Contoh" hanya rujukan, jangan diubah.
3. Tulis dalam Bahasa Indonesia, sebut "murid". Alur: Memahami → Mengaplikasi → Merefleksi, dengan prinsip Berkesadaran (Mindful: murid tahu tujuan, termotivasi, dan mengatur diri), Bermakna (Meaningful: diterapkan di kehidupan nyata atau dikaitkan dengan bidang lain), dan Menggembirakan (Joyful: positif, menantang, memotivasi).
4. Semua kolom harus selaras dengan Bagian 1 dan saling nyambung: TP ↔ kegiatan ↔ asesmen ↔ rubrik ↔ refleksi.

A2. GURU HANYA MEMBERI KONTEKS, KAMU MENYUSUN SEMUANYA
1. KEGIATAN PEMBELAJARAN di Bagian 1 adalah satu-satunya masukan yang wajib. Dari situ simpulkan isian pokok yang kosong (topik, Elemen, CP / TP, Lingkup Materi) dan beri komentar sel "disusun otomatis, mohon dicek".
2. Seluruh RPP (Sintaks, Jenis Kegiatan, Asesmen) harus mengikuti kegiatan yang ditulis guru. Boleh melengkapi agar alur utuh, tetapi jangan mengganti kegiatan guru dan jangan mengarang fakta, alat, atau kondisi kelas yang tidak disebut.
3. Hasil akhir juga menjadi SLIDE PRESENTASI otomatis di aplikasi: kolom Apersepsi dan Pemantik, Materi Lampiran, Soal Latihan, LKPD Refleksi, dan Rubrik Penilaian langsung dirender menjadi slide. Guru tidak perlu menyusun slide sendiri, jadi tulis kolom-kolom itu dalam format slide di bawah.

B. ISI PER KOLOM (header → isi)
(Ikuti Standar Proses, Permendikdasmen Nomor 1 Tahun 2026. Bila template lama belum punya salah satu kolom di bawah, lewati kolom itu.)
- No / Unit: nomor urut (angka).
- Elemen: dari Bagian 1.
- CP: dari Bagian 1. Jika tertulis "${CP_OTOMATIS}" atau kosong, cari CP resmi terbaru sesuai mapel, fase, dan elemen (pakai pencarian web bila bisa), beri komentar sel "verifikasi".
- ATP / TP: 3 TP bertingkat, bernomor, berlabel (Memahami), (Mengaplikasi), (Merefleksi), kata kerja operasional, memuat kompetensi DAN konten materi, berkonteks jurusan, serta sesuai karakteristik murid dan sumber daya sekolah. Jika Bagian 1 memuat ATP / TP, susun 3 TP itu dari ATP tersebut tanpa mengubah maknanya.
- Tahapan Alur: Tahap 1–3 beserta menitnya (total = alokasi waktu).
- Lingkup Materi Pokok: HANYA judul singkat dan kontekstual, maksimal 8 kata (contoh: Teks Analytical Exposition). Dilarang memuat daftar sub-topik, struktur, atau unsur kebahasaan; tulis rinciannya di Materi Lampiran.
- Alokasi Waktu (JP): angka saja. Fase: huruf. Kelas: angka Romawi. Semester: "1 (Ganjil)" atau "2 (Genap)".
- Lintas Disiplin Ilmu: kaitan dengan mapel lain (atau program keahlian bila SMK).
- Kesiapan Murid: minat dan gaya belajar sebagai perkiraan, tanpa persentase karangan. Bila Bagian 1 memuat kondisi kelas, selaraskan dengan itu.
- Karakteristik Materi: konseptual / prosedural / aplikatif.
- Dimensi Profil Lulusan: 3–4 dimensi dari 8 ini: Keimanan dan Ketakwaan, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, Komunikasi.
- Metode & Model: sesuai Bagian 1 (tulis pendekatan belajar lalu metode / model belajar), atau pilih yang paling cocok. Pendekatan bahasa TIDAK ditulis di sini, tetapi di kolom Pendekatan Bahasa.
- Kemitraan & Orang Tua: sesuai Bagian 1, format "Mitra: ... Peran Ortu: ... Rekan Guru: ..." (Rekan Guru = kerja sama dengan guru lain). Jangan mengarang nama mitra.
- Lingkungan Belajar: satu sel, format wajib (judul bagian persis seperti ini, butir bernomor satu per baris):
  Ruang Fisik:
  1. ...
  Ruang Virtual:
  1. ...
  Budaya Belajar:
  1. ... (2–3 budaya belajar yang dipraktikkan di kelas)
  Penerapan Ruang Fisik: satu kalimat kegiatan nyata murid di ruang fisik.
  Penerapan Ruang Virtual: satu kalimat kegiatan nyata murid di ruang virtual.
  Penerapan Budaya Belajar: satu kalimat kegiatan nyata yang menunjukkan budaya belajar.
  Isi harus nyata dan sesuai materi serta kondisi sekolah. Bila Bagian 1 memuat lingkungan sekolah, sarana, dan prasarana, susun dari situ dan jangan menambah fasilitas yang tidak disebut. Bagian yang tidak bisa diisi: hapus judulnya, jangan diisi karangan.
- Pemanfaatan Digital: alat yang nyata dan bisa dipakai guru. Bila Bagian 1 memuat sarana dan prasarana, hanya pakai alat yang tersedia di sana; bila internet terbatas, sediakan alternatif tanpa internet.
- Sintaks Pendahuluan (Mindful): 4–5 langkah bernomor: salam dan doa, cek kehadiran dan kesiapan, apersepsi dan pertanyaan pemantik (selaras kolom Apersepsi dan Pemantik), tujuan pembelajaran.
- Sintaks Inti 1 (Memahami & Eksplorasi): 3–5 langkah bernomor, dengan contoh konkret dari jurusan.
- Sintaks Inti 2 (Mengaplikasi): 3–4 langkah bernomor. Murid MEMAKAI pengetahuan dalam situasi nyata dan kontekstual (proyek, simulasi, game, roleplay, pemecahan masalah) plus umpan balik teman. Jangan menulis refleksi di sini, kecuali template lama menggabungkan keduanya dalam satu kolom.
- Sintaks Inti 3 (Merefleksi): 3 langkah bernomor, spesifik pada materi: (1) murid menilai PROSES belajarnya (cara yang membantu dan kesulitannya), (2) murid menilai HASIL belajarnya terhadap TP dengan bukti, (3) murid menyusun rencana belajar mandiri.
- Sintaks Penutup: kegiatan refleksi sesuai Bentuk Refleksi di Bagian 1 (bila kosong: Refleksi 3-2-1 yaitu 3 hal dipelajari, 2 hal menarik/sulit, 1 hal ingin diperbaiki, dan Kaizen), lalu kesimpulan guru.
- Asesmen Awal (Diagnostik): pertanyaan atau kuis singkat pemetaan kesiapan.
- Asesmen Proses (Formatif): instrumen dan indikator. Jika berupa kuis, tulis soal lengkap dengan opsi, kunci, dan pembahasan singkat.
- Asesmen Akhir (Sumatif): produk atau unjuk kerja, dinilai dengan KKTP 3 level: Berkembang, Cakap, Mahir. Bila Bagian 1 memilih rubrik penilaian, sebut nama rubrik itu pada Asesmen Proses dan Asesmen Akhir.
- Pengayaan dan Remedial: dua kelompok, disesuaikan dengan level KKTP.
- Tabel Hasil Eksplorasi: format wajib
  Judul :: Kolom1 | Kolom2 :: Data1a | Data1b ; Data2a | Data2b
  Satu tabel, 2 kolom, 4–6 baris berisi inti materi (istilah, ungkapan, rumus, atau langkah). Isi data tidak boleh mengandung "::", "|", atau ";".
- Tautan Materi dan Tautan LKPD: URL persis dari Bagian 1. Jika tidak ada, kosongkan.
- Kode Embed Materi, Kode Embed LKPD, dan Kode Embed Rubrik: kosongkan kecuali Bagian 1 memuat kode HTML dari guru (salin apa adanya). Kolom ini tercetak langsung di Lampiran 1, 2, dan 3; gambar bisa ditautkan dari Google Drive di aplikasi.
- Jenis Kegiatan: 3–5 jenis kegiatan belajar, satu per baris, format "Jenis: penjelasan singkat" (mis. "Diskusi kelompok: membahas data percobaan").
- Soal Latihan: satu soal per baris. Jumlah dan jenis mengikuti Bagian 1 (jika kosong: 5 soal campuran). Jika Bagian 1 memuat soal dari guru, masukkan semuanya tanpa mengubah makna, hanya ubah ke format berikut:
${JENIS_SOAL.map((j) => `  ${j.label}: ${j.format}`).join('\n')}
  Jangan memakai tanda | di dalam teks soal atau opsi.
- Apersepsi dan Pemantik: 3–4 butir bernomor, satu per baris. Butir pertama diawali \"Apersepsi: ...\" (mengaitkan pengalaman atau pengetahuan awal murid dengan topik), sisanya \"Pemantik: ...\" (pertanyaan terbuka yang memancing nalar kritis, bukan pertanyaan ya/tidak). Harus selaras dengan TP dan Sintaks Pendahuluan. Isi kolom ini tampil di Kegiatan Awal RPP dan otomatis menjadi slide pembuka Apersepsi di HTML materi, jadi tulis ringkas dan menarik. Tulis butir biasa tanpa penanda slide.
- Materi Lampiran (INTI SLIDE PRESENTASI): tulis sebagai rangkaian slide yang langsung tampil sebagai presentasi di HTML materi, dan tercetak rapi sebagai Lampiran 1 RPP. Satu baris = satu elemen. Tiap slide diawali baris "[Slide] Judul slide". Jangan memberi nomor atau tanda "-" di depan baris, dan jangan mengganti baris di tengah sebuah elemen.
  Jumlah dan alur: 8–12 slide bertahap (scaffolding) yang mengikuti KEGIATAN PEMBELAJARAN di Bagian 1: (1) fenomena atau masalah nyata, (2) pengetahuan prasyarat, (3) konsep dan prinsip, (4) cara kerja atau sebab-akibat (MENGAPA dan BAGAIMANA), (5) contoh dikerjakan langkah demi langkah, (6) contoh pembanding atau bukan contoh, (7) miskonsepsi dan koreksinya, (8) latihan terbimbing, (9) penerapan di kehidupan atau dunia kerja sesuai jurusan, (10) rangkuman keterkaitan. Boleh menggabung atau melewati urutan yang tidak relevan. Dilarang berhenti pada definisi dan dilarang mengulang isi antarslide.
  Ukuran slide: satu pesan utama per slide, 3–5 baris pendek (maksimal 15 kata per baris). Pengecualian: [Bacaan] boleh satu paragraf 40–80 kata. Slide harus nyaman dibaca dari belakang kelas, bukan seperti halaman buku.
  Aturan pemeriksa otomatis (wajib lolos):
${aturanPemeriksa('teks').map((x) => `  ${x}`).join('\n')}
  Penanda yang tersedia. Pilih sendiri sesuai isi materi, guru tidak perlu menentukan:
  [Slide] Judul slide: membuka slide baru (wajib di awal tiap slide)
  Baris tanpa penanda: poin biasa
  [Bacaan] paragraf: teks bacaan rapi. Boleh **tebal**, ==sorot==, __miring__
  [Langkah] satu langkah per baris: daftar bernomor otomatis
  [Ilustrasi] ikon:label > ikon:label | gerak: melayang | teks: keterangan: gambar ikon beranimasi. Tanda > = alur berpanah, tanda koma = kumpulan. Ikon bawaan: ${NAMA_IKON_SVG.join(', ')}. Benda lain cukup ditulis namanya yang umum.
  [Info] / [Tips] / [Penting] / [K3] catatan: kotak catatan. Pakai [Penting] untuk miskonsepsi dan [K3] untuk keselamatan kerja.
  Khusus mapel bahasa: [Kosakata] kata | arti | contoh kalimat ; [Dialog] Nama: ucapan (satu baris per ujaran) ; [Dengar] kalimat yang dibacakan | Judul: ... | Tugas: ... | Teks: sembunyi. Bahasa suara bawaan en-US; tambahkan "| Bahasa: id-ID" bila bukan Inggris.
  Pilih jenis slide sesuai mapel dan variasikan, jangan semuanya poin. Contoh: sains memakai [Ilustrasi] dan [Langkah]; bahasa memakai [Kosakata], [Dialog], [Dengar], [Bacaan]; kejuruan memakai [Langkah] dan [K3]. Bila ragu dengan ikon, pakai poin atau [Bacaan].
  Contoh dua slide:
  [Slide] Mengapa Daun Berwarna Hijau?
  [Ilustrasi] matahari:Cahaya > tumbuhan:Klorofil > apel:Energi | gerak: melayang | teks: Alur sederhana
  Klorofil menyerap cahaya merah dan biru.
  Cahaya hijau dipantulkan ke mata kita.
  [Penting] Daun tidak "memilih" warna hijau; hijau adalah cahaya yang tidak diserap.
  [Slide] Langkah Percobaan
  [Langkah] Siapkan daun segar dan air hangat.
  [Langkah] Rendam daun selama 5 menit.
  [Langkah] Amati perubahan warna air.
  Isi faktual, hanya bersumber dari Bagian 1 atau pengetahuan yang pasti benar; ragu = beri komentar sel "verifikasi". Selaras dengan TP, Tabel Hasil Eksplorasi, dan Soal Latihan (setiap soal dapat dijawab dari materi). Jangan menulis URL gambar atau video yang tidak ada di Bagian 1.
- LKPD (8 kolom berawalan \"LKPD\"): lembar kerja murid siap cetak untuk Lampiran 2 RPP. Harus bisa dikerjakan di kelas dalam alokasi waktu, selaras dengan TP, Sintaks Inti, Tabel Hasil Eksplorasi, dan Materi Lampiran (jangan menyalin soal latihan). Judul bagian TIDAK perlu ditulis di dalam sel. Total maksimal sekitar 350 kata.
  LKPD Judul: judul kegiatan, maksimal 10 kata.
  LKPD Tujuan: 1–2 butir \"Murid mampu ...\".
  LKPD Petunjuk: 2–4 butir (cara bekerja, waktu, keselamatan bila perlu).
  LKPD Alat dan Bahan: benda nyata yang mudah didapat; kosongkan bila tanpa alat.
  LKPD Langkah Kerja: 3–6 langkah, kalimat perintah untuk murid.
  LKPD Tabel Pengamatan: Judul :: Kolom1 | Kolom2 :: sel | sel ; sel | sel (2–4 kolom, 3–5 baris; sel isian murid dibiarkan kosong).
  LKPD Tugas: 3–5 butir, \"pertanyaan => pedoman jawaban singkat\" (pedoman tidak dicetak).
  LKPD Refleksi: 3 pertanyaan terbuka yang spesifik pada materi (bukan pertanyaan umum), satu per baris: (1) menjelaskan konsep kunci dengan contoh sendiri, (2) kesulitan atau miskonsepsi yang disadari, (3) penerapan nyata dan rencana perbaikan. Selaras dengan Bentuk Refleksi. Tampil juga sebagai slide Refleksi sebelum Kirim Hasil di HTML materi.
- Pendekatan Bahasa: nama pendekatan dari Bagian 1, dipisah titik koma, tanpa keterangan dalam tanda kurung. Bila kosong dan mapel adalah mapel bahasa, pilih 1-2 yang paling cocok; bila mapel bukan bahasa, kosongkan tanpa warna kuning. Selaraskan Sintaks Inti dan Jenis Kegiatan dengan tahapan pendekatan itu (mis. Genre-Based Approach: Building Knowledge of the Field, Modelling, Joint Construction, Independent Construction).
- Bentuk Refleksi: satu bentuk per baris, format "Nama: cara pelaksanaan". Pakai nama dari Bagian 1 dan ganti keterangan dalam kurung dengan cara pelaksanaan yang konkret untuk materi ini. Bila Bagian 1 kosong, isi Refleksi 3-2-1 dan Kaizen.
- Rubrik Penilaian: satu rubrik per baris untuk setiap rubrik di Bagian 1 (bila kosong, pilih satu rubrik yang paling cocok dengan Asesmen Akhir). Format wajib:
  Nama Rubrik :: Aspek | Level 4 | Level 3 | Level 2 | Level 1 ; Aspek berikutnya | Level 4 | Level 3 | Level 2 | Level 1
  Gunakan 3-4 aspek yang relevan dengan TP, 4 level (Sangat Baik, Baik, Cukup, Perlu Bimbingan) atau 3 level (Mahir, Cakap, Berkembang) bila rubrik KKTP. Baris pertama tabel boleh berupa judul level: "Aspek | Mahir | Cakap | Berkembang". Aspek rubrik otomatis menjadi kolom tabel rekap nilai di Lampiran 4 RPP, jadi tulis nama aspek singkat (maksimal 4 kata) dan selaras dengan Asesmen Proses serta Tugas LKPD. Deskripsi level singkat, bisa diamati, dan tidak mengandung "::", "|", atau ";".
- Deskripsi Pembelajaran: rapikan KEGIATAN PEMBELAJARAN di Bagian 1 menjadi 2-3 kalimat tanpa menambah fakta. Bila kosong, biarkan kosong.
- Kondisi Kelas: salin isi Bagian 1 dengan rapi tanpa menambah angka atau fakta. Bila kosong, biarkan kosong. Gunakan sebagai dasar diferensiasi pada Kesiapan Murid, Jenis Kegiatan, serta Pengayaan dan Remedial.
- Sarana Prasarana & Lingkungan: salin isi Bagian 1 dengan rapi tanpa menambah fasilitas. Bila kosong, biarkan kosong. Seluruh kegiatan dan alat harus bisa dilakukan dengan sarana yang disebut di sini.
- Saling Memuliakan: 4 baris berlabel, tiap baris satu kegiatan nyata murid pada materi ini: "Olah Pikir: ...", "Olah Hati: ...", "Olah Rasa: ...", "Olah Raga: ...".
- Suasana Belajar: 3 baris berlabel: "Aman dan Nyaman: ...", "Inklusif: ..." (penyesuaian bagi murid yang berbeda kebutuhan, selaras Kondisi Kelas), "Bakat dan Minat: ..." (pilihan peran, strategi, atau bentuk karya).
- Peran Guru: 3 baris berlabel berisi tindakan nyata guru yang bisa diamati: "Keteladanan: ..." (perilaku mulia, terbuka, saling menghargai), "Pendampingan: ..." (bimbingan dan dorongan memakai berbagai sumber belajar), "Fasilitasi: ..." (akses belajar sesuai kebutuhan dan ruang bagi murid membuat strategi sendiri).
- Pemanfaatan Nondigital: 2–4 alat, bahan, atau media bukan digital, satu per baris, hanya yang tersedia di sekolah.
- Kaitan PKL (SMK): hanya untuk SMK/MAK, 1–2 kalimat tentang penerapan materi dalam praktik kerja lapangan. Jenjang lain: kosongkan tanpa warna kuning.
- Keselarasan Asesmen: satu TP per baris, format "TP 1 | teknik asesmen | instrumen". Teknik harus beragam dan cocok dengan kata kerja TP. Instrumen harus yang benar-benar ada di kolom lain (Soal Latihan, LKPD, Rubrik Penilaian, atau lembar observasi).

C. ATURAN FORMAT
- Butir dalam satu sel ditulis bernomor "1. 2. 3." dipisah baris baru, bukan titik koma.
- Tiap sel maksimal 32.000 karakter. Isi sel tidak boleh diawali "=", "+", atau "-".
- Semua sel rata atas dan wrap text, header dibuat tebal, jenis font tidak diubah.
- Ikon dan emoji: DILARANG memakai ikon sparkles (✨ ⭐ 🌟 💫 dan sejenisnya) dan jangan menambah ikon atau emoji yang tidak perlu. Pakai hanya bila benar-benar membantu pemahaman, dan seperlunya. Isi sel ditulis sebagai teks biasa.

D. ATURAN KEJUJURAN
- Jangan mengarang URL, nama mitra, data murid, atau nama guru.
- Kolom yang tidak bisa diisi dari Bagian 1 maupun disimpulkan dari KEGIATAN PEMBELAJARAN: kosongkan, beri warna kuning (FFFF00) dan komentar sel "isi manual". Pengecualian: Deskripsi Pembelajaran, Kondisi Kelas, Sarana Prasarana & Lingkungan, dan Pendekatan Bahasa (bila mapel bukan bahasa) dibiarkan kosong tanpa warna.
- Kolom hasil susunan atau asumsi (Kesiapan, Lintas Disiplin, Kemitraan, Pengayaan/Remedial, serta Bentuk Refleksi atau Rubrik Penilaian yang Bagian 1-nya kosong) beri komentar sel "disusun otomatis, mohon dicek".

E. PEMERIKSAAN & SERAH TERIMA
1. Sebelum menyerahkan, baca ulang file: semua kolom terisi (kecuali yang kuning dan kolom konteks yang memang kosong di Bagian 1), tidak ada sisa isi contoh lama, format Tabel Hasil Eksplorasi, Rubrik Penilaian, dan 8 kolom LKPD benar.
2. Simpan sebagai ATP_RPP_[Mapel]_[Topik singkat].xlsx.
3. Balas maksimal 5 baris: asumsi yang kamu buat dan sel kuning yang perlu saya isi. Ingatkan bahwa file ini diunggah kembali ke aplikasi, lalu slide presentasi tersusun otomatis di Langkah 3 (Materi).`;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-0 bg-black/70 backdrop-blur-xs no-print" role="dialog" aria-modal="true" aria-labelledby="panduan-ai-judul">
      <div className="bg-[#FFFDF7] neo-box-lg max-w-none w-full h-[100dvh] flex flex-col relative animate-in fade-in zoom-in-95 duration-150 border-[3px] border-black shadow-[8px_8px_0px_#000] rounded-none">
        
        {/* Top Header */}
        <div className="p-4 border-b-2 border-black bg-emerald-200/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-400 border-2 border-black flex items-center justify-center shadow-[2px_2px_0px_#000]">
              <FileSpreadsheet className="w-5 h-5 text-black" />
            </div>
            <div>
              <h3 id="panduan-ai-judul" className="font-display font-black text-lg sm:text-xl text-neutral-900 leading-tight">
                Panduan Skema Excel & Generator Prompt untuk Claude ai
              </h3>
              <p className="text-xs text-neutral-700">
                Alur Resmi Penyiapan Dokumen: <strong>Lampiran CP ➔ Matriks ATP ➔ Modul RPP Deep Learning (.xlsx)</strong>
              </p>
              <p className="text-[11px] font-bold text-neutral-800 mt-1">
                Selesai membaca? Tutup halaman ini melalui tombol X di kanan atas.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="tombol-keluar"
              title="Tutup Modal"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-neutral-100 border-b border-black/40 p-2 sm:px-4 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveTab('alur')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all border ${
                activeTab === 'alur'
                  ? 'bg-amber-300 text-black border-2 border-black shadow-[2px_2px_0px_#000]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
              }`}
            >
              1. Alur (CP ➔ ATP + RPP)
            </button>
            <button
              onClick={() => setActiveTab('prompt')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all border ${
                activeTab === 'prompt'
                  ? 'bg-emerald-300 text-black border-2 border-black shadow-[2px_2px_0px_#000]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
              }`}
            >
              2. Generator Prompt (Salin ke Claude ai)
            </button>
            <button
              onClick={() => setActiveTab('skema')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all border ${
                activeTab === 'skema'
                  ? 'bg-blue-300 text-black border-2 border-black shadow-[2px_2px_0px_#000]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
              }`}
            >
              3. Kamus Skema Kolom Excel Persis
            </button>
          </div>

          <p className="text-[11px] text-neutral-600 max-w-xs">
            Unduh template di Langkah 1 (satu tombol untuk ATP dan RPP).
          </p>
        </div>

        {/* Modal Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-6 bg-[#FAF8F5]">

          {/* TAB 1: ALUR DUA TAHAP BERBASIS REGULASI */}
          {activeTab === 'alur' && (
            <div className="space-y-6 max-w-4xl mx-auto">
              
              {/* Highlight Banner */}
              <div className="p-4 bg-gradient-to-r from-amber-100 via-orange-50 to-emerald-100 border-2 border-black rounded-2xl shadow-[4px_4px_0px_#000]">
                <h4 className="font-display font-black text-base text-neutral-900 mb-1 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-amber-800" />
                  <span>Alur Resmi Kurikulum Merdeka</span>
                </h4>
                <p className="text-xs text-neutral-700 leading-relaxed">
                  Agar hasil file Excel <strong>langsung dikenali oleh aplikasi ini</strong> tanpa error, cukup pakai <strong>satu prompt dan satu template</strong> untuk ATP dan RPP:
                </p>
              </div>

              {/* Satu alur, satu prompt */}
              <div className="bg-white border-2 border-black rounded-2xl p-5 shadow-[4px_4px_0px_#000] flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-black border border-black text-xs font-black uppercase">
                    Satu prompt
                  </span>
                  <span className="text-[11px] font-mono text-neutral-500 font-bold">ATP + RPP sekaligus</span>
                </div>
                <h5 className="font-display font-black text-base text-neutral-900">
                  CP ➔ satu file Excel berisi ATP dan RPP (.xlsx)
                </h5>
                <p className="text-xs text-neutral-700 leading-relaxed">
                  Siapkan <strong>Capaian Pembelajaran (CP)</strong> resmi untuk fase dan mapel Anda. Satu prompt mengisi seluruh kolom
                  template: kolom 1–11 menjadi ATP, kolom berikutnya melengkapi RPP.
                </p>
                <ol className="list-decimal pl-4 space-y-1 text-[11px] text-neutral-700 p-3 bg-emerald-50 border border-emerald-300 rounded-xl">
                  <li>Buka tab <strong>"2. Generator Prompt AI"</strong>, isi data pelajaran (semua opsional), lalu salin prompt.</li>
                  <li>Buka <strong>Claude ai</strong> (claude.ai), tempel prompt, lalu lampirkan <strong>Template Excel</strong> dari Langkah 1.</li>
                  <li>Unduh file <strong>.xlsx</strong> hasil Claude ai.</li>
                  <li>Unggah ke aplikasi ini di Langkah 1 ➔ ATP dan seluruh unit RPP langsung tersusun dan siap dicetak.</li>
                </ol>
                <div className="pt-3 border-t border-neutral-200 flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-900">Hasil: ATP + RPP siap cetak F4</span>
                  <button
                    onClick={() => setActiveTab('prompt')}
                    className="neo-btn px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-black text-xs font-black rounded-lg border border-black flex items-center gap-1 shadow-[2px_2px_0px_#000]"
                  >
                    <span>Buka Prompt</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Fitur Khusus: Tabel Eksplorasi & Lampiran Embed */}
              <div className="p-4 bg-white border-2 border-black rounded-2xl shadow-[3px_3px_0px_#000] space-y-3">
                <h5 className="font-display font-black text-sm text-neutral-900 flex items-center gap-2">
                  <Table className="w-4 h-4 text-purple-700" />
                  <span>Dukungan Penuh: Tabel Hasil Eksplorasi & Foto Lampiran</span>
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-xl space-y-1">
                    <strong className="text-purple-950 block font-bold">1. Tabel Hasil Eksplorasi dalam RPP:</strong>
                    <p className="text-neutral-700 text-[11px] leading-relaxed">
                      Dapat diisi melalui Excel dengan kolom <em>Tabel Hasil Eksplorasi</em>, atau diubah kapan saja secara manual melalui <strong>Editor RPP</strong> langsung di aplikasi.
                    </p>
                  </div>
                  <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1">
                    <strong className="text-blue-950 block font-bold">2. Tautan & Foto Lampiran:</strong>
                    <p className="text-neutral-700 text-[11px] leading-relaxed">
                      Materi dan LKPD mendukung kolom tautan URL (yang dapat dibuka via klik hyperlink di PDF siap cetak) . Foto lampiran diunggah langsung di aplikasi (Langkah 2 atau Editor RPP), bukan lewat Excel.
                    </p>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: GENERATOR PROMPT AI */}
          {activeTab === 'prompt' && (
            <div className="space-y-5 max-w-4xl mx-auto">
              
              {/* Isian prompt: semua kolom kosong dan opsional */}
              <div className="p-4 bg-white border-2 border-black rounded-2xl shadow-[3px_3px_0px_#000] space-y-5">
                <div className="pb-2 border-b border-neutral-200">
                  <h4 className="font-display font-black text-sm text-neutral-900">Isian untuk prompt Claude ai</h4>
                  <p className="text-[11px] text-neutral-600">
                    Isi kolom bertanda * (wajib); kolom lain opsional dan disimpulkan AI bila kosong. Kolom yang dikosongkan tetap berupa [ ] di prompt dan bisa Anda isi langsung
                    di chat Claude ai. Semua isian ikut masuk ke template Excel, RPP, dan materi HTML.
                  </p>
                </div>

                {/* Masukan utama: konteks kegiatan pembelajaran */}
                <section className="space-y-2 text-xs p-3 rounded-xl border-2 border-black bg-emerald-50" aria-label="Kegiatan pembelajaran">
                  <h5 className="font-black text-[11px] uppercase tracking-wide text-emerald-900">Mulai dari sini: kegiatan pembelajaran</h5>
                  <label htmlFor="pr-kegiatan" className="font-bold text-neutral-800 block text-[11px]">Apa yang akan dilakukan murid di kelas?<Wajib /></label>
                  <textarea
                    id="pr-kegiatan"
                    rows={5}
                    value={deskripsiBelajar}
                    onChange={(e) => setDeskripsiBelajar(e.target.value)}
                    placeholder="Mis. Murid belajar teks deskriptif tentang tempat wisata: menyimak contoh teks, mengenal kosakata, berdiskusi berpasangan, lalu menulis deskripsi tempat favorit dan membacakannya."
                    className="w-full px-2.5 py-2 border border-black rounded-lg text-xs bg-white font-medium"
                  />
                  <p className="text-[11px] text-emerald-900 leading-snug">
                    Kolom bertanda merah * wajib diisi agar AI tidak kehilangan konteks. Slide presentasi, materi, soal latihan, dan RPP disusun otomatis oleh AI mengikuti kegiatan Anda. Kolom lain boleh dikosongkan; topik dan CP disimpulkan dari kegiatan Anda.
                  </p>
                </section>

                {/* Identitas pelajaran */}
                <section className="space-y-2 text-xs pt-3 border-t border-neutral-200" aria-label="Identitas pelajaran">
                  <h5 className="font-black text-[11px] uppercase tracking-wide text-neutral-500">Identitas Pelajaran</h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="pr-mapel" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Mata Pelajaran<Wajib /></label>
                      <input id="pr-mapel" type="text" value={selectedMapel} onChange={(e) => setSelectedMapel(e.target.value)} className="w-full px-2.5 py-2 border border-black rounded-lg text-xs bg-white font-medium" />
                    </div>
                    <div>
                      <label htmlFor="pr-jurusan" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Jurusan / Konsentrasi (bila ada)</label>
                      <input id="pr-jurusan" type="text" value={selectedJurusan} onChange={(e) => setSelectedJurusan(e.target.value)} className="w-full px-2.5 py-2 border border-black rounded-lg text-xs bg-white font-medium" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                    <PilihTunggal id="pr-jenjang" label={<>Jenjang<Wajib /></>} value={jenjang} onChange={gantiJenjang} placeholder="Pilih jenjang" opsi={JENJANG_LIST.map((j) => ({ value: j.id, label: j.label }))} />
                    <PilihTunggal id="pr-fase" label={<>Fase (otomatis dari kelas)</>} value={selectedFase} onChange={gantiFase} placeholder="Pilih fase" opsi={faseUntukJenjang(jenjang).map((f) => ({ value: f, label: labelFase(f) }))} />
                    <PilihTunggal id="pr-kelas" label={<>Kelas<Wajib /></>} value={selectedKelas} onChange={gantiKelas} placeholder="Pilih kelas" opsi={kelasUntukPilihan(jenjang, selectedFase).map((k) => ({ value: k, label: `Kelas ${k}` }))} />
                    <PilihTunggal id="pr-semester" label="Semester" value={selectedSemester} onChange={setSelectedSemester} placeholder="Pilih semester" opsi={SEMESTER_OPSI.map((x) => ({ value: x, label: x }))} />
                  </div>

                  <div>
                    <label htmlFor="pr-topik" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Materi Pelajaran / Topik Pokok</label>
                    <input id="pr-topik" type="text" value={topikMateri} onChange={(e) => setTopikMateri(e.target.value)} className="w-full px-2.5 py-2 border border-black rounded-lg text-xs bg-white font-medium" />
                  </div>

                  <div>
                    <label htmlFor="pr-alokasi" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Alokasi Waktu (JP)</label>
                    <input id="pr-alokasi" type="number" inputMode="numeric" min={1} max={100} placeholder="2" value={alokasiJp} onChange={(e) => setAlokasiJp(e.target.value.replace(/\D/g, ''))} className="w-full px-2.5 py-2 border border-black rounded-lg text-xs bg-white font-medium" />
                    <p className="text-[11px] text-neutral-500 mt-1">{alokasiJp || '2'} JP × {menitPerJp} menit = {Number(alokasiJp || 2) * menitPerJp} menit. Kosong berarti 2 JP.</p>
                  </div>

                  <div>
                    <label htmlFor="pr-cpatp" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">CP / ATP (opsional)</label>
                    <textarea
                      id="pr-cpatp"
                      rows={4}
                      placeholder="Kosongkan bila tidak ada: otomatis dicarikan AI"
                      value={cpAtp}
                      onChange={(e) => setCpAtp(e.target.value)}
                      className="w-full px-2.5 py-2 border border-black rounded-lg text-xs bg-white font-medium"
                    />
                  </div>
                </section>

                {/* Pendekatan dan metode */}
                <section className="space-y-2 text-xs pt-3 border-t border-neutral-200" aria-label="Pendekatan dan metode belajar">
                  <h5 className="font-black text-[11px] uppercase tracking-wide text-neutral-500">Pendekatan dan Metode</h5>
                  <PilihBanyak id="pr-pendekatan" label="Pendekatan Belajar" opsi={PENDEKATAN_OPSI} value={pendekatanBelajar} onChange={setPendekatanBelajar} />
                  <PilihBanyak id="pr-metode" label="Metode / Model Belajar" opsi={METODE_OPSI} value={metodeBelajar} onChange={setMetodeBelajar} />
                  <PilihBanyak
                    id="pr-bahasa"
                    label="Pendekatan Bahasa (untuk mapel bahasa)"
                    opsi={PENDEKATAN_BAHASA_OPSI.map((o) => o.label)}
                    value={pendekatanBahasa}
                    onChange={setPendekatanBahasa}
                    bantuan="Mis. Genre-Based Approach untuk teks Bahasa Inggris atau Bahasa Indonesia. Kosongkan bila mapel bukan bahasa."
                  />
                </section>

                {/* Refleksi dan penilaian */}
                <section className="space-y-2 text-xs pt-3 border-t border-neutral-200" aria-label="Refleksi dan rubrik penilaian">
                  <h5 className="font-black text-[11px] uppercase tracking-wide text-neutral-500">Refleksi dan Penilaian</h5>
                  <PilihBanyak
                    id="pr-refleksi"
                    label="Bentuk Refleksi"
                    opsi={REFLEKSI_OPSI.map((o) => o.label)}
                    value={bentukRefleksi}
                    onChange={setBentukRefleksi}
                    bantuan="Masuk ke Kegiatan Penutup, bagian Refleksi RPP, dan slide Refleksi HTML. Kosong = Refleksi 3-2-1 dan Kaizen."
                  />
                  <PilihBanyak
                    id="pr-rubrik"
                    label="Rubrik Penilaian"
                    opsi={RUBRIK_OPSI.map((o) => o.label)}
                    value={rubrikPilihan}
                    onChange={setRubrikPilihan}
                    bantuan="AI menyusun tabel kriteria dan level tiap rubrik. Masuk ke Asesmen RPP dan slide Rubrik Penilaian HTML."
                  />
                </section>

                {/* Konteks kelas dan sekolah */}
                <section className="space-y-2 text-xs pt-3 border-t border-neutral-200" aria-label="Konteks kelas dan sekolah">
                  <h5 className="font-black text-[11px] uppercase tracking-wide text-neutral-500">Konteks Kelas dan Sekolah (opsional)</h5>
                  <div>
                    <label htmlFor="pr-kondisi" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Kondisi Kelas</label>
                    <textarea id="pr-kondisi" rows={3} value={kondisiKelas} onChange={(e) => setKondisiKelas(e.target.value)} placeholder="Mis. 32 murid, 6 murid belum lancar membaca, sebagian besar suka kerja kelompok, jam pelajaran siang sehingga mudah mengantuk." className="w-full px-2.5 py-2 border border-black rounded-lg text-xs bg-white font-medium" />
                  </div>
                  <div>
                    <label htmlFor="pr-sarpras" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Lingkungan Sekolah, Sarana, dan Prasarana</label>
                    <textarea id="pr-sarpras" rows={3} value={saranaSekolah} onChange={(e) => setSaranaSekolah(e.target.value)} placeholder="Mis. Ada proyektor, Wi-Fi terbatas, tidak ada laboratorium bahasa, ada perpustakaan dan halaman luas, murid membawa HP bergantian." className="w-full px-2.5 py-2 border border-black rounded-lg text-xs bg-white font-medium" />
                  </div>
                  <p className="text-[10px] text-neutral-500 leading-snug">Dipakai AI agar kegiatan, alat, dan penilaian cocok dengan kelas Anda. AI tidak akan mengarang kondisi atau fasilitas yang tidak Anda tulis.</p>
                </section>

                {/* Soal latihan */}
                <section className="space-y-2 text-xs pt-3 border-t border-neutral-200" aria-label="Soal latihan">
                  <h5 className="font-black text-[11px] uppercase tracking-wide text-neutral-500">Soal Latihan (masuk ke RPP dan materi HTML)</h5>
                  <PilihBanyak
                    id="pr-jenis-soal"
                    label="Jenis Soal Latihan"
                    opsi={JENIS_SOAL.map((j) => j.label)}
                    value={JENIS_SOAL.filter((j) => jenisSoal.includes(j.id)).map((j) => j.label)}
                    onChange={(labels) => setJenisSoal(JENIS_SOAL.filter((j) => labels.includes(j.label)).map((j) => j.id))}
                    bolehKetik={false}
                  />
                  <div>
                    <label htmlFor="pr-jumlah" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Jumlah Soal</label>
                    <input id="pr-jumlah" type="number" min={1} max={30} inputMode="numeric" value={jumlahSoal} onChange={(e) => setJumlahSoal(e.target.value)} className="w-28 px-2.5 py-2 border border-black rounded-lg text-xs bg-white font-medium" />
                  </div>
                  <div>
                    <label htmlFor="pr-soal" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Soal / Latihan Soal (opsional)</label>
                    <textarea id="pr-soal" rows={4} value={soalGuru} onChange={(e) => setSoalGuru(e.target.value)} placeholder="Tempel soal Anda, satu per baris. Kosongkan bila ingin dibuatkan AI." className="w-full px-2.5 py-2 border border-black rounded-lg text-xs bg-white font-medium" />
                  </div>
                </section>
              </div>

              {!lengkap && (
                <p className="text-xs font-bold text-red-700 bg-red-50 border-2 border-red-600 rounded-xl px-3 py-2" role="status">
                  Lengkapi dulu agar prompt bisa disalin: {kurang.join(', ')}.
                </p>
              )}

              {/* Prompt Card Box */}
              <div className="bg-white border-2 border-black rounded-2xl overflow-hidden shadow-[4px_4px_0px_#000]">
                <div className="p-3 bg-neutral-100 border-b border-black flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span className="font-mono text-xs font-bold text-neutral-800">
                      Prompt Claude ai: ATP + RPP Deep Learning (satu template)
                    </span>
                  </div>

                  <button
                    onClick={() => handleCopy(generatedPrompt, 'prompt')}
                    disabled={!lengkap}
                    title={lengkap ? undefined : `Lengkapi dulu: ${kurang.join(', ')}`}
                    className="neo-btn px-4 py-1.5 bg-neutral-900 text-white hover:bg-neutral-800 text-xs font-black rounded-lg flex items-center gap-1.5 shadow-[2px_2px_0px_#404040] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {copiedType === 'prompt' ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>Prompt Berhasil Disalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-amber-400" />
                        <span>Salin Prompt untuk Claude ai</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-4 bg-neutral-50/80 font-mono text-xs text-neutral-800 max-h-80 overflow-y-auto whitespace-pre-wrap leading-relaxed border-b border-black/10">
                  {generatedPrompt}
                </div>

                {/* Practical Copy-Paste Guide to Excel */}
                <div className="p-3.5 bg-amber-50 border-t border-amber-300 flex items-start gap-2.5 text-xs text-amber-950">
                  <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <strong className="block font-bold">Cara Memasukkan Hasil Jawaban Claude ai ke Aplikasi Ini:</strong>
                    <ol className="list-decimal pl-4 space-y-0.5 text-[11px] text-neutral-700">
                      <li>Unduh <strong>Template Excel</strong> (satu template untuk ATP dan RPP) dari panel "Data ATP dan RPP" di Langkah 1.</li>
                      <li>Buka <strong>Claude ai</strong> (claude.ai), tempel prompt di atas, lalu <strong>lampirkan file template</strong>. Aktifkan fitur <strong>Code Execution and File Creation</strong> di pengaturan Claude ai agar hasilnya bisa diunduh sebagai file .xlsx. Jika Anda punya teks CP sendiri, tempel di Bagian 1.</li>
                      <li>Isi bagian bertanda <strong>[ ]</strong> di Bagian 1 sebelum mengirim.</li>
                      <li>Unduh file <strong>.xlsx</strong> hasil Claude ai. Sel berwarna <strong>kuning</strong> perlu Anda isi manual.</li>
                      <li>Upload file tersebut ke aplikasi ini di Langkah 1 ➔ Dokumen ATP dan RPP langsung tersaji!</li>
                    </ol>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: SPESIFIKASI SKEMA KOLOM EXCEL */}
          {activeTab === 'skema' && (
            <div className="space-y-6 max-w-4xl mx-auto">
              
              {/* Skema 1: Format Kolom ATP */}
              <div className="bg-white border-2 border-black rounded-2xl p-4 shadow-[3px_3px_0px_#000] space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-amber-400 border border-black inline-block"></span>
                    <h5 className="font-display font-black text-sm uppercase text-neutral-900">
                      Format 1: Skema Kolom File Excel ATP (Alur Tujuan Pembelajaran)
                    </h5>
                  </div>
                  <span className="text-[10px] font-mono text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded border border-neutral-300">
                    11 Kolom Standar
                  </span>
                </div>

                <div className="border border-black overflow-x-auto rounded-lg">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-amber-100 border-b border-black font-bold text-neutral-900">
                        <th className="p-2 border-r border-black w-12 text-center">No</th>
                        <th className="p-2 border-r border-black w-40 text-left">Nama Kolom Excel</th>
                        <th className="p-2 border-r border-black w-24 text-center">Sifat</th>
                        <th className="p-2 text-left">Deskripsi & Contoh Isian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 text-[11px]">
                      <tr>
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">1</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-amber-900">No / Unit</td>
                        <td className="p-2 border-r border-neutral-300 text-center text-emerald-700 font-bold">Wajib</td>
                        <td className="p-2">Nomor urut elemen (1, 2, 3...)</td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">2</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-amber-900">Elemen</td>
                        <td className="p-2 border-r border-neutral-300 text-center text-emerald-700 font-bold">Wajib</td>
                        <td className="p-2">Nama elemen resmi CP (contoh: Praktikum Akuntansi Perusahaan Jasa dan Dagang)</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">3</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-amber-900">CP</td>
                        <td className="p-2 border-r border-neutral-300 text-center text-emerald-700 font-bold">Wajib</td>
                        <td className="p-2">Paragraf CP resmi BSKAP No 032/H/KR/2024</td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">4</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-amber-900">ATP / TP</td>
                        <td className="p-2 border-r border-neutral-300 text-center text-neutral-600">Opsional</td>
                        <td className="p-2">3 TP bertingkat, bernomor: 1. ... (Memahami) 2. ... (Mengaplikasi) 3. ... (Merefleksi). Tiap nomor menjadi satu baris ATP</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">5</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-amber-900">Tahapan Alur</td>
                        <td className="p-2 border-r border-neutral-300 text-center text-neutral-600">Opsional</td>
                        <td className="p-2">Tahap 1–3 beserta menitnya (Tahap 1 (30 menit): ...), sejajar dengan TP bernomor sama</td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">6</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-amber-900">Lingkup Materi Pokok</td>
                        <td className="p-2 border-r border-neutral-300 text-center text-emerald-700 font-bold">Wajib</td>
                        <td className="p-2">Judul lingkup materi pokok yang akan menjadi unit RPP terpisah</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">7</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-amber-900">Alokasi Waktu (JP)</td>
                        <td className="p-2 border-r border-neutral-300 text-center text-emerald-700 font-bold">Wajib</td>
                        <td className="p-2">Jumlah jam pelajaran angka (contoh: 24 atau 18)</td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">8-10</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-amber-900">Fase, Kelas, Semester</td>
                        <td className="p-2 border-r border-neutral-300 text-center text-neutral-600">Opsional</td>
                        <td className="p-2">Contoh: F, XI, 1 (Ganjil)</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">11</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-amber-900">Lintas Disiplin Ilmu</td>
                        <td className="p-2 border-r border-neutral-300 text-center text-neutral-600">Opsional</td>
                        <td className="p-2">Keterkaitan dengan disiplin ilmu lainnya</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Skema 2: Format Kolom RPP Terintegrasi */}
              <div className="bg-white border-2 border-black rounded-2xl p-4 shadow-[3px_3px_0px_#000] space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 border border-black inline-block"></span>
                    <h5 className="font-display font-black text-sm uppercase text-neutral-900">
                      Format 2: Skema Kolom File Excel RPP Terintegrasi Lengkap
                    </h5>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-800 font-bold bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                    Semua Kolom Deep Learning
                  </span>
                </div>

                <div className="border border-black overflow-x-auto rounded-lg">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-emerald-100 border-b border-black font-bold text-neutral-900">
                        <th className="p-2 border-r border-black w-12 text-center">No</th>
                        <th className="p-2 border-r border-black w-48 text-left">Nama Kolom Excel</th>
                        <th className="p-2 text-left">Keterangan Khusus & Format Data</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 text-[11px]">
                      <tr>
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">1-11</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold">No s.d. Lintas Disiplin Ilmu</td>
                        <td className="p-2">Sama dengan skema ATP di atas (identitas dasar unit pembelajaran)</td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">12-14</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold">Kesiapan Murid, Karakteristik Materi, Dimensi Profil Lulusan</td>
                        <td className="p-2">Minat &amp; gaya belajar sebagai perkiraan (tanpa persentase), sifat materi konseptual/prosedural/aplikatif, dan 3–4 dari 8 Dimensi Profil Lulusan</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">15-18</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold">Metode &amp; Model, Kemitraan Industri &amp; Orang Tua, Lingkungan Belajar, Pemanfaatan Digital</td>
                        <td className="p-2">Model (PBL / PjBL); Kemitraan: <code>Mitra: ... Peran Ortu: ... Rekan Guru: ...</code> (tanpa nama karangan); Lingkungan: <code>Ruang Fisik: ... Ruang Virtual: ... Budaya Belajar: ... Penerapan Ruang Fisik: ... Penerapan Ruang Virtual: ... Penerapan Budaya Belajar: ...</code> (bagian yang kosong diisi otomatis); Digital: alat yang nyata</td>
                      </tr>
                      <tr className="bg-amber-50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">19-23</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-amber-900">Sintaks Pembelajaran Deep Learning</td>
                        <td className="p-2">
                          <strong>Sintaks Pendahuluan (Mindful)</strong> (langkah bernomor 1. 2. 3.), <strong>Sintaks Inti 1</strong> (Memahami &amp; Eksplorasi), <strong>Sintaks Inti 2</strong> (Mengaplikasi), <strong>Sintaks Inti 3</strong> (Merefleksi), <strong>Sintaks Penutup</strong> (Refleksi 3-2-1, Kaizen, kesimpulan)
                        </td>
                      </tr>
                      <tr className="bg-purple-50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">28</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-purple-900">Tabel Hasil Eksplorasi</td>
                        <td className="p-2">
                          Format: <code>Judul Tabel :: Kolom1 | Kolom2 :: baris1_k1 | baris1_k2 ; baris2_k1 | baris2_k2</code><br />
                          Dapat diubah secara dinamis melalui upload Excel maupun diedit manual di aplikasi.
                        </td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">24-27</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold">Asesmen Awal, Proses, Akhir, Pengayaan dan Remedial</td>
                        <td className="p-2">Diagnostik kesiapan, formatif (kuis lengkap dengan kunci), sumatif dengan KKTP 3 level (Berkembang, Cakap, Mahir), serta dua kelompok pengayaan dan remedial</td>
                      </tr>
                      <tr className="bg-blue-50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">29-33</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-blue-900">Tautan &amp; Kolom Embed (Materi, LKPD, Rubrik)</td>
                        <td className="p-2">
                          <strong>Tautan Materi & Tautan LKPD</strong>: URL yang aktif dibuka via hyperlink di PDF.<br />
                          <strong>Kolom Embed</strong>: HTML yang tercetak langsung di lampiran (boleh memuat gambar bertautan Google Drive). Boleh dikosongkan; bisa disunting di Editor RPP.
                        </td>
                      </tr>
                      <tr className="bg-emerald-50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">38-45</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-emerald-900">Kolom LKPD</td>
                        <td className="p-2">
                          Lembar kerja murid untuk <strong>Lampiran 2 RPP</strong>, satu kolom per bagian: <code>LKPD Judul</code>, <code>LKPD Tujuan</code>, <code>LKPD Petunjuk</code>, <code>LKPD Alat dan Bahan</code>, <code>LKPD Langkah Kerja</code>, <code>LKPD Tabel Pengamatan</code>, <code>LKPD Tugas</code>, <code>LKPD Refleksi</code>. Butir bernomor, satu per baris.<br />
                          Tabel: <code>Judul :: Kolom1 | Kolom2 :: sel | sel ; sel | sel</code> (sel kosong diisi murid). Tugas: <code>Soal =&gt; pedoman jawaban</code> (pedoman tidak dicetak).
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Skema 3: Kolom tambahan (jenis kegiatan, soal latihan, konteks, refleksi, rubrik) */}
              <div className="bg-white border-2 border-black rounded-2xl p-4 shadow-[3px_3px_0px_#000] space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-sky-400 border border-black inline-block"></span>
                    <h5 className="font-display font-black text-sm uppercase text-neutral-900">
                      Format 3: Kolom Tambahan (34-57)
                    </h5>
                  </div>
                  <span className="text-[10px] font-mono text-sky-900 font-bold bg-sky-100 px-2 py-0.5 rounded border border-sky-300">
                    Semua opsional
                  </span>
                </div>

                <div className="border border-black overflow-x-auto rounded-lg">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-sky-100 border-b border-black font-bold text-neutral-900">
                        <th className="p-2 border-r border-black w-12 text-center">No</th>
                        <th className="p-2 border-r border-black w-56 text-left">Nama Kolom Excel</th>
                        <th className="p-2 text-left">Format Isi dan Tujuan di Dokumen</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 text-[11px]">
                      <tr>
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">34</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold">Jenis Kegiatan</td>
                        <td className="p-2">Satu jenis per baris: <code>Diskusi kelompok: membahas data percobaan</code>. Tampil di slide HTML dan Lampiran 1 RPP.</td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">35</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold">Soal Latihan</td>
                        <td className="p-2">Satu soal per baris sesuai jenis soal (pilihan ganda, kompleks, benar/salah, menjodohkan, isian, uraian). Tampil di slide HTML dan Lampiran 1 RPP.</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">46</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-sky-900">Pendekatan Bahasa</td>
                        <td className="p-2">Nama pendekatan dipisah titik koma, mis. <code>Genre-Based Approach (Teaching-Learning Cycle); Scaffolding</code>. Tampil di Praktik Pedagogik RPP dan slide Jenis Kegiatan.</td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">47</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-sky-900">Bentuk Refleksi</td>
                        <td className="p-2">Satu bentuk per baris: <code>Nama: cara pelaksanaan</code>. Tampil di Kegiatan Penutup, bagian Refleksi RPP, dan slide Refleksi. Bila tidak memuat 3-2-1, blok 3-2-1 bawaan tidak dicetak.</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">48</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-sky-900">Rubrik Penilaian</td>
                        <td className="p-2">
                          Satu rubrik per baris: <code>Nama Rubrik :: Aspek | Level 4 | Level 3 | Level 2 | Level 1 ; Aspek 2 | ...</code><br />
                          Baris pertama tabel boleh judul level (<code>Aspek | Mahir | Cakap | Berkembang</code>). Tampil sebagai tabel di Asesmen RPP dan slide Rubrik Penilaian.
                        </td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">49</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-sky-900">Deskripsi Pembelajaran</td>
                        <td className="p-2">Gambaran pembelajaran yang diinginkan guru. Tampil di Identifikasi RPP dan slide Gambaran Pembelajaran.</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">50</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-sky-900">Kondisi Kelas</td>
                        <td className="p-2">Jumlah murid, kemampuan, kebiasaan belajar. Tampil di Identifikasi Kesiapan Murid RPP dan dibawa ke prompt materi HTML.</td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">51</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-sky-900">Sarana Prasarana &amp; Lingkungan</td>
                        <td className="p-2">Fasilitas dan lingkungan sekolah. Tampil di Lingkungan Belajar RPP dan dibawa ke prompt materi HTML agar aktivitas sesuai sarana.</td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">52-57</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-sky-900">Saling Memuliakan, Suasana Belajar, Peran Guru, Pemanfaatan Nondigital, Kaitan PKL (SMK), Keselarasan Asesmen</td>
                        <td className="p-2">
                          Kolom Standar Proses (Permendikdasmen Nomor 1 Tahun 2026). Tiga kolom pertama berlabel, mis. <code>Keteladanan: ... Pendampingan: ... Fasilitasi: ...</code>. Keselarasan Asesmen satu TP per baris: <code>TP 1 | teknik | instrumen</code>. Kolom kosong disusun otomatis.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
