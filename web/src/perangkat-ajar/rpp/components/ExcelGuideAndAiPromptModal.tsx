import React, { useState } from 'react';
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

const PENDEKATAN = ['Deep Learning (Mindful, Meaningful, Joyful)', 'Saintifik', 'Kontekstual (CTL)', 'Berdiferensiasi', 'TPACK', 'STEAM'];
const METODE = ['Problem Based Learning', 'Project Based Learning', 'Discovery Learning', 'Inquiry Learning', 'Teaching Factory', 'Diskusi', 'Demonstrasi', 'Praktik'];
const CP_OTOMATIS = 'Otomatis dicarikan AI';

/** Pilihan langsung (bisa lebih dari satu) + isian bebas; nilainya disimpan sebagai teks dipisah koma. */
const Pilihan: React.FC<{ id: string; label: string; opsi: string[]; value: string; onChange: (v: string) => void }> = ({ id, label, opsi, value, onChange }) => {
  // Nama pendekatan "Deep Learning (...)" memuat koma, jadi dicocokkan sebagai potongan teks utuh
  const rapikan = (v: string) => v.replace(/(,\s*){2,}/g, ', ').replace(/^[,\s]+|[,\s]+$/g, '');
  const toggle = (o: string) => onChange(rapikan(value.includes(o) ? value.replace(o, '') : `${value}, ${o}`));
  return (
    <div>
      <label htmlFor={id} className="font-bold text-neutral-700 block mb-1 text-[11px]">{label}</label>
      <div className="flex flex-wrap gap-1.5 mb-1.5" role="group" aria-label={label}>
        {opsi.map((o) => {
          const aktif = value.includes(o);
          return (
            <button key={o} type="button" aria-pressed={aktif} onClick={() => toggle(o)} className={`px-2.5 py-1.5 rounded-full border border-black text-[11px] font-bold ${aktif ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-800'}`}>
              {o}
            </button>
          );
        })}
      </div>
      <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Pilih di atas atau ketik sendiri" className="w-full px-2.5 py-1.5 border border-black rounded-lg text-xs bg-white font-medium" />
    </div>
  );
};

interface ExcelGuideAndAiPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Tidak dipakai lagi: isian prompt dikosongkan agar bisa dipakai guru dan sekolah mana pun. */
  identity?: SchoolIdentity;
}

export const ExcelGuideAndAiPromptModal: React.FC<ExcelGuideAndAiPromptModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'alur' | 'prompt' | 'skema'>('alur');
  // Semua isian dikosongkan secara bawaan; bagian yang kosong tampil sebagai [ ] di prompt
  const [selectedJurusan, setSelectedJurusan] = useState<string>('');
  const [selectedMapel, setSelectedMapel] = useState<string>('');
  const [selectedFase, setSelectedFase] = useState<string>('');
  const [selectedKelas, setSelectedKelas] = useState<string>('');
  const [selectedSemester, setSelectedSemester] = useState<string>('');
  const [topikMateri, setTopikMateri] = useState<string>('');
  const [pendekatanBelajar, setPendekatanBelajar] = useState<string>('');
  const [metodeBelajar, setMetodeBelajar] = useState<string>('');
  const [cpAtp, setCpAtp] = useState<string>('');
  const [jenisSoal, setJenisSoal] = useState<JenisSoal[]>([]);
  const [jumlahSoal, setJumlahSoal] = useState<string>('');
  const [soalGuru, setSoalGuru] = useState<string>('');
  const [copiedType, setCopiedType] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (text: string, type: string) => {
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

  // Bagian 1 prompt: nilai yang sudah diketahui dari identitas/pilihan diisikan, sisanya tetap [ ] untuk diisi guru
  const bagian1Rpp = `* Mata pelajaran: [${isi(selectedMapel)}]
* Topik / materi pokok: [${isi(topikMateri)}]
* Elemen CP: [ ]
* Jenjang (SD/MI, SMP/MTs, SMA/MA, SMK/MAK): [ ]
* Konteks murid / jurusan (bila ada): [${isi(selectedJurusan)}]
Fase • Kelas • Semester: [${faseKelasSemester}]
Alokasi waktu: [2 JP; 1 JP = 45 menit]
Jumlah unit (1 unit = 1 baris ATP dan RPP): [1]

Opsional (kosongkan bila tidak ada, nanti disusun otomatis):
CP / ATP resmi: [${cpAtp.trim() || CP_OTOMATIS}]
Dimensi Profil Lulusan: [ ]
Pendekatan belajar: [${isi(pendekatanBelajar)}]
Model / metode belajar: [${isi(metodeBelajar)}]
Kemitraan (narasumber, komunitas, atau dunia kerja) & orang tua: [ ]
Jenis soal latihan: [${isi(JENIS_SOAL.filter((j) => jenisSoal.includes(j.id)).map((j) => j.label).join(', '))}]
Jumlah soal latihan: [${isi(jumlahSoal)}]
Soal / latihan soal dari guru: [${isi(soalGuru)}]
Tautan materi / LKPD (URL): [ ]
Catatan khusus / materi sumber: [ ]`;

  // SATU prompt untuk ATP dan RPP: mengisi template tunggal (kolom 1-11 = ATP, kolom 12-32 = RPP)
  const generatedPrompt = `PERAN
Kamu asisten penyusun perangkat ajar Kurikulum Merdeka (Pembelajaran Mendalam / Deep Learning) untuk guru sesuai jenjang di Bagian 1 (SD/MI, SMP/MTs, SMA/MA, atau SMK/MAK). Tugasmu: mengisi template Excel yang saya lampirkan sampai lengkap, lalu menyerahkan file .xlsx hasilnya. Satu template ini mengisi ATP dan RPP sekaligus: kolom 1–11 membentuk ATP, kolom 12 dan seterusnya melengkapi RPP.

══════ BAGIAN 1 — ISI BAGIAN INI SAJA ══════
(Ganti teks di dalam [ ]. Tanda * wajib diisi. Sisanya sudah ada isi bawaan atau boleh kosong.)

${bagian1Rpp}

══════ BAGIAN 2 — TETAP, JANGAN DIUBAH ══════

A. CARA KERJA
1. Buka template Excel terlampir. Cari kolom berdasarkan TEKS HEADER di baris 10 lembar pertama (ATP_RPP), bukan huruf kolom.
2. Jangan ubah baris 1–10 (kecuali isi baris keterangan Jenjang, Mata Pelajaran, Kelas, Fase, Semester), nama sheet, maupun header. Mulai isi unit 1 di baris 11, unit berikutnya di baris 12 dst. Lembar "Contoh" hanya rujukan, jangan diubah.
3. Tulis dalam Bahasa Indonesia, sebut "murid". Alur: Memahami → Mengaplikasi → Merefleksi, dengan suasana Mindful, Meaningful, Joyful.
4. Semua kolom harus selaras dengan Bagian 1 dan saling nyambung: TP ↔ kegiatan ↔ asesmen.

B. ISI PER KOLOM (header → isi)
- No / Unit: nomor urut (angka).
- Elemen: dari Bagian 1.
- CP: dari Bagian 1. Jika tertulis "${CP_OTOMATIS}" atau kosong, cari CP resmi terbaru sesuai mapel, fase, dan elemen (pakai pencarian web bila bisa), beri komentar sel "verifikasi".
- ATP / TP: 3 TP bertingkat, bernomor, berlabel (Memahami), (Mengaplikasi), (Merefleksi), kata kerja operasional, berkonteks jurusan. Jika Bagian 1 memuat ATP / TP, susun 3 TP itu dari ATP tersebut tanpa mengubah maknanya.
- Tahapan Alur: Tahap 1–3 beserta menitnya (total = alokasi waktu).
- Lingkup Materi Pokok: HANYA judul singkat dan kontekstual, maksimal 8 kata (contoh: Teks Analytical Exposition). Dilarang memuat daftar sub-topik, struktur, atau unsur kebahasaan; tulis rinciannya di Materi Lampiran.
- Alokasi Waktu (JP): angka saja. Fase: huruf. Kelas: angka Romawi. Semester: "1 (Ganjil)" atau "2 (Genap)".
- Lintas Disiplin Ilmu: kaitan dengan mapel lain (atau program keahlian bila SMK).
- Kesiapan Murid: minat dan gaya belajar sebagai perkiraan, tanpa persentase karangan.
- Karakteristik Materi: konseptual / prosedural / aplikatif.
- Dimensi Profil Lulusan: 3–4 dimensi dari 8 ini: Keimanan dan Ketakwaan, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, Komunikasi.
- Metode & Model: sesuai Bagian 1 (tulis pendekatan belajar lalu metode / model belajar), atau pilih yang paling cocok.
- Kemitraan & Orang Tua: sesuai Bagian 1, format "Mitra: ... Peran Ortu: ...". Jangan mengarang nama mitra.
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
  Isi harus nyata dan sesuai materi serta kondisi sekolah. Bagian yang tidak bisa diisi: hapus judulnya, jangan diisi karangan.
- Pemanfaatan Digital: alat yang nyata dan bisa dipakai guru.
- Sintaks Pendahuluan (Mindful): 4–5 langkah bernomor: salam dan doa, cek kehadiran dan kesiapan, apersepsi dan pertanyaan pemantik (selaras kolom Apersepsi dan Pemantik), tujuan pembelajaran.
- Sintaks Inti 1 (Memahami & Eksplorasi): 3–5 langkah bernomor, dengan contoh konkret dari jurusan.
- Sintaks Inti 2 (Mengaplikasi & Merefleksi): 3–4 langkah bernomor, aktivitas menyenangkan (game, simulasi, proyek, roleplay) plus umpan balik teman.
- Sintaks Penutup: Refleksi 3-2-1 (3 hal dipelajari, 2 hal menarik/sulit, 1 hal ingin diperbaiki), Kaizen, dan kesimpulan guru.
- Asesmen Awal (Diagnostik): pertanyaan atau kuis singkat pemetaan kesiapan.
- Asesmen Proses (Formatif): instrumen dan indikator. Jika berupa kuis, tulis soal lengkap dengan opsi, kunci, dan pembahasan singkat.
- Asesmen Akhir (Sumatif): produk atau unjuk kerja, dinilai dengan KKTP 3 level: Berkembang, Cakap, Mahir.
- Pengayaan dan Remedial: dua kelompok, disesuaikan dengan level KKTP.
- Tabel Hasil Eksplorasi: format wajib
  Judul :: Kolom1 | Kolom2 :: Data1a | Data1b ; Data2a | Data2b
  Satu tabel, 2 kolom, 4–6 baris berisi inti materi (istilah, ungkapan, rumus, atau langkah). Isi data tidak boleh mengandung "::", "|", atau ";".
- Tautan Materi dan Tautan LKPD: URL persis dari Bagian 1. Jika tidak ada, kosongkan.
- Kode Embed Materi, Kode Embed LKPD, dan Kode Embed Rubrik: kosongkan. Foto lampiran diunggah langsung di aplikasi.
- Jenis Kegiatan: 3–5 jenis kegiatan belajar, satu per baris, format "Jenis: penjelasan singkat" (mis. "Diskusi kelompok: membahas data percobaan").
- Soal Latihan: satu soal per baris. Jumlah dan jenis mengikuti Bagian 1 (jika kosong: 5 soal campuran). Jika Bagian 1 memuat soal dari guru, masukkan semuanya tanpa mengubah makna, hanya ubah ke format berikut:
${JENIS_SOAL.map((j) => `  ${j.label}: ${j.format}`).join('\n')}
  Jangan memakai tanda | di dalam teks soal atau opsi.
- Apersepsi dan Pemantik: 3–4 butir bernomor, satu per baris. Butir pertama diawali \"Apersepsi: ...\" (mengaitkan pengalaman atau pengetahuan awal murid dengan topik), sisanya \"Pemantik: ...\" (pertanyaan terbuka yang memancing nalar kritis, bukan pertanyaan ya/tidak). Harus selaras dengan TP dan Sintaks Pendahuluan. Isi kolom ini tampil di Kegiatan Awal RPP dan sebagai slide Apersepsi di HTML materi.
- Materi Lampiran: susun bertahap (scaffolding: pengetahuan awal, konsep dasar, contoh, latihan terbimbing, penerapan), terstruktur, komprehensif, dan kontekstual dengan kehidupan murid; tiap butir memuat contoh atau ilustrasi. 4–6 butir bernomor, satu per baris, format \"Judul: uraian\" (konsep inti, contoh, istilah penting, langkah atau rumus bila ada). Bahasa sesuai jenjang, ringkas (maks 60 kata per butir), faktual, dan hanya bersumber dari Bagian 1 atau pengetahuan yang pasti benar; ragu = beri komentar sel \"verifikasi\". Selaras dengan Tabel Hasil Eksplorasi dan Soal Latihan. Isi kolom ini tampil di Lampiran 1 RPP dan sebagai slide Materi di HTML materi.
- LKPD (8 kolom berawalan \"LKPD\"): lembar kerja murid siap cetak untuk Lampiran 2 RPP. Harus bisa dikerjakan di kelas dalam alokasi waktu, selaras dengan TP, Sintaks Inti, Tabel Hasil Eksplorasi, dan Materi Lampiran (jangan menyalin soal latihan). Judul bagian TIDAK perlu ditulis di dalam sel. Total maksimal sekitar 350 kata.
  LKPD Judul: judul kegiatan, maksimal 10 kata.
  LKPD Tujuan: 1–2 butir \"Murid mampu ...\".
  LKPD Petunjuk: 2–4 butir (cara bekerja, waktu, keselamatan bila perlu).
  LKPD Alat dan Bahan: benda nyata yang mudah didapat; kosongkan bila tanpa alat.
  LKPD Langkah Kerja: 3–6 langkah, kalimat perintah untuk murid.
  LKPD Tabel Pengamatan: Judul :: Kolom1 | Kolom2 :: sel | sel ; sel | sel (2–4 kolom, 3–5 baris; sel isian murid dibiarkan kosong).
  LKPD Tugas: 3–5 butir, \"pertanyaan => pedoman jawaban singkat\" (pedoman tidak dicetak).
  LKPD Refleksi: 1–2 pertanyaan.

C. ATURAN FORMAT
- Butir dalam satu sel ditulis bernomor "1. 2. 3." dipisah baris baru, bukan titik koma.
- Tiap sel maksimal 32.000 karakter. Isi sel tidak boleh diawali "=", "+", atau "-".
- Semua sel rata atas dan wrap text, header dibuat tebal, jenis font tidak diubah.
- Ikon dan emoji: DILARANG memakai ikon sparkles (✨ ⭐ 🌟 💫 dan sejenisnya) dan jangan menambah ikon atau emoji yang tidak perlu. Pakai hanya bila benar-benar membantu pemahaman, dan seperlunya. Isi sel ditulis sebagai teks biasa.

D. ATURAN KEJUJURAN
- Jangan mengarang URL, nama mitra, data murid, atau nama guru.
- Kolom yang tidak bisa diisi dari Bagian 1: kosongkan, beri warna kuning (FFFF00) dan komentar sel "isi manual".
- Kolom hasil susunan atau asumsi (Kesiapan, Lintas Disiplin, Kemitraan, Pengayaan/Remedial) beri komentar sel "disusun otomatis, mohon dicek".

E. PEMERIKSAAN & SERAH TERIMA
1. Sebelum menyerahkan, baca ulang file: semua kolom terisi (kecuali yang kuning), tidak ada sisa isi contoh lama, format Tabel Hasil Eksplorasi dan 8 kolom LKPD benar.
2. Simpan sebagai ATP_RPP_[Mapel]_[Topik singkat].xlsx.
3. Balas maksimal 5 baris: asumsi yang kamu buat dan sel kuning yang perlu saya isi.`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs no-print">
      <div className="bg-[#FFFDF7] neo-box-lg max-w-5xl w-full h-[92dvh] flex flex-col relative animate-in fade-in zoom-in-95 duration-150 border-[3px] border-black shadow-[8px_8px_0px_#000]">
        
        {/* Top Header */}
        <div className="p-4 border-b-2 border-black bg-emerald-200/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-400 border-2 border-black flex items-center justify-center shadow-[2px_2px_0px_#000]">
              <FileSpreadsheet className="w-5 h-5 text-black" />
            </div>
            <div>
              <h3 className="font-display font-black text-lg sm:text-xl text-neutral-900 leading-tight">
                Panduan Skema Excel & Generator Prompt untuk Claude ai
              </h3>
              <p className="text-xs text-neutral-700">
                Alur Resmi Penyiapan Dokumen: <strong>Lampiran CP ➔ Matriks ATP ➔ Modul RPP Deep Learning (.xlsx)</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-neutral-100 hover:bg-rose-100 border-2 border-black transition-all"
              title="Tutup Modal"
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
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#FAF8F5]">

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
              <div className="p-4 bg-white border-2 border-black rounded-2xl shadow-[3px_3px_0px_#000] space-y-3">
                <div className="pb-2 border-b border-neutral-200">
                  <h4 className="font-display font-black text-sm text-neutral-900">Isian untuk prompt Claude ai</h4>
                  <p className="text-[11px] text-neutral-600">
                    Semua kolom opsional. Kolom yang dikosongkan tetap berupa [ ] di prompt dan bisa Anda isi langsung
                    di chat Claude ai.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <label htmlFor="pr-mapel" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Mata Pelajaran</label>
                    <input id="pr-mapel" type="text" value={selectedMapel} onChange={(e) => setSelectedMapel(e.target.value)} className="w-full px-2.5 py-1.5 border border-black rounded-lg text-xs bg-white font-medium" />
                  </div>
                  <div>
                    <label htmlFor="pr-jurusan" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Jurusan / Konsentrasi (bila ada)</label>
                    <input id="pr-jurusan" type="text" value={selectedJurusan} onChange={(e) => setSelectedJurusan(e.target.value)} className="w-full px-2.5 py-1.5 border border-black rounded-lg text-xs bg-white font-medium" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <label htmlFor="pr-fase" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Fase</label>
                    <input id="pr-fase" type="text" value={selectedFase} onChange={(e) => setSelectedFase(e.target.value)} className="w-full px-2 py-1.5 border border-black rounded-lg text-xs bg-white text-center font-bold" />
                  </div>
                  <div>
                    <label htmlFor="pr-kelas" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Kelas</label>
                    <input id="pr-kelas" type="text" value={selectedKelas} onChange={(e) => setSelectedKelas(e.target.value)} className="w-full px-2 py-1.5 border border-black rounded-lg text-xs bg-white text-center font-bold" />
                  </div>
                  <div>
                    <label htmlFor="pr-semester" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Semester</label>
                    <input id="pr-semester" type="text" value={selectedSemester} onChange={(e) => setSelectedSemester(e.target.value)} className="w-full px-2 py-1.5 border border-black rounded-lg text-xs bg-white text-center font-bold" />
                  </div>
                </div>

                <div className="text-xs">
                  <label htmlFor="pr-topik" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Materi Pelajaran / Topik Pokok</label>
                  <input id="pr-topik" type="text" value={topikMateri} onChange={(e) => setTopikMateri(e.target.value)} className="w-full px-2.5 py-1.5 border border-black rounded-lg text-xs bg-white font-medium" />
                </div>

                <div className="text-xs space-y-2">
                  <Pilihan id="pr-pendekatan" label="Pendekatan Belajar" opsi={PENDEKATAN} value={pendekatanBelajar} onChange={setPendekatanBelajar} />
                  <Pilihan id="pr-metode" label="Metode / Model Belajar" opsi={METODE} value={metodeBelajar} onChange={setMetodeBelajar} />
                </div>

                <div className="text-xs">
                  <label htmlFor="pr-cpatp" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">CP / ATP (opsional)</label>
                  <textarea
                    id="pr-cpatp"
                    rows={4}
                    placeholder="Kosongkan bila tidak ada: otomatis dicarikan AI"
                    value={cpAtp}
                    onChange={(e) => setCpAtp(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-black rounded-lg text-xs bg-white font-medium"
                  />
                </div>

                <div className="text-xs pt-2 border-t border-neutral-200 space-y-2">
                  <p className="font-bold text-neutral-700 text-[11px]">Jenis Soal Latihan (masuk ke RPP dan materi HTML)</p>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Jenis soal">
                    {JENIS_SOAL.map((j) => {
                      const aktif = jenisSoal.includes(j.id);
                      return (
                        <button key={j.id} type="button" aria-pressed={aktif} onClick={() => setJenisSoal(aktif ? jenisSoal.filter((x) => x !== j.id) : [...jenisSoal, j.id])} className={`px-2.5 py-1.5 rounded-full border border-black text-[11px] font-bold ${aktif ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-800'}`}>
                          {j.label}
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <label htmlFor="pr-jumlah" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Jumlah Soal</label>
                    <input id="pr-jumlah" type="number" min={1} max={30} inputMode="numeric" value={jumlahSoal} onChange={(e) => setJumlahSoal(e.target.value)} className="w-28 px-2.5 py-1.5 border border-black rounded-lg text-xs bg-white font-medium" />
                  </div>
                  <div>
                    <label htmlFor="pr-soal" className="font-bold text-neutral-700 block mb-0.5 text-[11px]">Soal / Latihan Soal (opsional)</label>
                    <textarea id="pr-soal" rows={4} value={soalGuru} onChange={(e) => setSoalGuru(e.target.value)} placeholder="Tempel soal Anda, satu per baris. Kosongkan bila ingin dibuatkan AI." className="w-full px-2.5 py-1.5 border border-black rounded-lg text-xs bg-white font-medium" />
                  </div>
                </div>
              </div>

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
                    className="neo-btn px-4 py-1.5 bg-neutral-900 text-white hover:bg-neutral-800 text-xs font-black rounded-lg flex items-center gap-1.5 shadow-[2px_2px_0px_#404040]"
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
                        <td className="p-2">Model (PBL / PjBL); Kemitraan: <code>Mitra: ... Peran Ortu: ...</code> (tanpa nama karangan); Lingkungan: <code>Ruang Fisik: ... Ruang Virtual: ... Budaya Belajar: ... Penerapan Ruang Fisik: ... Penerapan Ruang Virtual: ... Penerapan Budaya Belajar: ...</code> (bagian yang kosong diisi otomatis); Digital: alat yang nyata</td>
                      </tr>
                      <tr className="bg-amber-50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">19-22</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-amber-900">Sintaks Pembelajaran Deep Learning</td>
                        <td className="p-2">
                          <strong>Sintaks Pendahuluan (Mindful)</strong> (langkah bernomor 1. 2. 3.), <strong>Sintaks Inti 1</strong> (Memahami &amp; Eksplorasi), <strong>Sintaks Inti 2</strong> (Mengaplikasi &amp; Merefleksi), <strong>Sintaks Penutup</strong> (Refleksi 3-2-1, Kaizen, kesimpulan)
                        </td>
                      </tr>
                      <tr className="bg-purple-50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">27</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-purple-900">Tabel Hasil Eksplorasi</td>
                        <td className="p-2">
                          Format: <code>Judul Tabel :: Kolom1 | Kolom2 :: baris1_k1 | baris1_k2 ; baris2_k1 | baris2_k2</code><br />
                          Dapat diubah secara dinamis melalui upload Excel maupun diedit manual di aplikasi.
                        </td>
                      </tr>
                      <tr className="bg-neutral-50/50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">23-26</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold">Asesmen Awal, Proses, Akhir, Pengayaan dan Remedial</td>
                        <td className="p-2">Diagnostik kesiapan, formatif (kuis lengkap dengan kunci), sumatif dengan KKTP 3 level (Berkembang, Cakap, Mahir), serta dua kelompok pengayaan dan remedial</td>
                      </tr>
                      <tr className="bg-blue-50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">28-32</td>
                        <td className="p-2 border-r border-neutral-300 font-mono font-bold text-blue-900">Tautan &amp; Kolom Embed (Materi, LKPD, Rubrik)</td>
                        <td className="p-2">
                          <strong>Tautan Materi & Tautan LKPD</strong>: URL yang aktif dibuka via hyperlink di PDF.<br />
                          <strong>Kolom Embed</strong>: kosongkan. Foto lampiran diunggah langsung di aplikasi.
                        </td>
                      </tr>
                      <tr className="bg-emerald-50">
                        <td className="p-2 border-r border-neutral-300 text-center font-bold">37-44</td>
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

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-neutral-100 border-t-2 border-black flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
          <div className="text-[11px] font-mono text-neutral-600 flex items-center gap-1.5">
            <span>developed by @hndx07</span>
          </div>

          <button
            onClick={onClose}
            className="neo-btn px-5 py-1.5 bg-neutral-900 text-white font-bold text-xs rounded-xl"
          >
            Selesai Membaca & Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
