import React from 'react';
import { IdentitasSekolahGuru, JenjangTes, JenjangSekolah } from '../types';
import { KopDokumenResmi } from './KopDokumenResmi';
import { resolveNomor, PILIHAN_LABEL_NOMOR } from '../utils/nomorPegawai';
import { identitasSekolahKosong, PRESET_SEKOLAH, SCHOOL_FIELDS } from '../data/defaultData';
import { DAFTAR_JENJANG, kelasUntukJenjang, faseUntukKelas, labelKompetensi, placeholderKompetensi } from '../utils/jenjang';
import { OPSI_BENTUK_TES, formatBentukTes, parseBentukTes } from '../utils/bentukTes';
import { Check, Trash2, ImagePlus } from 'lucide-react';

interface IdentitasGuruViewProps {
  identitas: IdentitasSekolahGuru;
  onUpdateIdentitas: (updated: Partial<IdentitasSekolahGuru>) => void;
}

// Pilihan jenis nomor (NBM/NIP/NUPTK/...) + nomor yang bisa diedit bebas
const NomorPegawaiInput: React.FC<{
  label: string;
  nomor: string;
  onChange: (label: string, nomor: string) => void;
}> = ({ label, nomor, onChange }) => {
  const preset = PILIHAN_LABEL_NOMOR.includes(label);
  const [lainnya, setLainnya] = React.useState(!preset && label !== '');
  const selectVal = lainnya || (!preset && label !== '') ? 'LAINNYA' : label === '' ? 'TANPA' : label;
  const cls = 'w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800';
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
      <select
        value={selectVal}
        onChange={(e) => {
          const v = e.target.value;
          if (v === 'LAINNYA') { setLainnya(true); onChange(preset ? '' : label, nomor); }
          else if (v === 'TANPA') { setLainnya(false); onChange('', nomor); }
          else { setLainnya(false); onChange(v, nomor); }
        }}
        className={cls}
      >
        {PILIHAN_LABEL_NOMOR.map((l) => <option key={l} value={l}>{l}</option>)}
        <option value="LAINNYA">Lainnya (tulis sendiri)</option>
        <option value="TANPA">Tanpa label</option>
      </select>
      {selectVal === 'LAINNYA' && (
        <input
          type="text"
          placeholder="Nama nomor, mis. NRK"
          value={label}
          onChange={(e) => onChange(e.target.value, nomor)}
          className={cls}
        />
      )}
      <input
        type="text"
        placeholder="Nomor (kosongkan untuk titik-titik)"
        value={nomor}
        onChange={(e) => onChange(label, e.target.value)}
        className={`${cls} ${selectVal === 'LAINNYA' ? '' : 'sm:col-span-2'}`}
      />
    </div>
  );
};

export const IdentitasGuruView: React.FC<IdentitasGuruViewProps> = ({
  identitas,
  onUpdateIdentitas,
}) => {
  const [formData, setFormData] = React.useState<IdentitasSekolahGuru>(identitas);
  const [savedToast, setSavedToast] = React.useState(false);
  const lastSaved = React.useRef<string>(JSON.stringify(identitas));

  // Data dari luar (impor / reset) menggantikan isian formulir
  React.useEffect(() => {
    const incoming = JSON.stringify(identitas);
    if (incoming !== lastSaved.current) {
      lastSaved.current = incoming;
      setFormData(identitas);
    }
  }, [identitas]);

  // Simpan otomatis 0,6 detik setelah berhenti mengetik
  React.useEffect(() => {
    const now = JSON.stringify(formData);
    if (now === lastSaved.current) return;
    const t = window.setTimeout(() => {
      lastSaved.current = now;
      onUpdateIdentitas(formData);
      setSavedToast(true);
    }, 600);
    return () => window.clearTimeout(t);
  }, [formData]);

  const handleChange = (field: keyof IdentitasSekolahGuru, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleJenjangChange = (jenjang: JenjangTes | '') => {
    let namaLengkap = '';
    if (jenjang === 'TKA') namaLengkap = 'Tes Kemampuan Akademik (TKA)';
    else if (jenjang === 'ASTS') namaLengkap = 'Asesmen Sumatif Tengah Semester (ASTS)';
    else if (jenjang === 'ASAJ') namaLengkap = 'Asesmen Sumatif Akhir Jenjang (ASAJ)';
    else if (jenjang === 'ASAT') namaLengkap = 'Asesmen Sumatif Akhir Tahun (ASAT)';
    else if (jenjang === 'ASAS') namaLengkap = 'Asesmen Sumatif Akhir Semester (ASAS)';
    else if (jenjang === 'PSTS') namaLengkap = 'Penilaian Sumatif Tengah Semester (PSTS / PTS)';
    else if (jenjang === 'PSAS') namaLengkap = 'Penilaian Sumatif Akhir Semester (PSAS / PAS)';
    else if (jenjang === 'PSAJ') namaLengkap = 'Penilaian Sumatif Akhir Jenjang (PSAJ)';
    else if (jenjang === 'FORMATIF') namaLengkap = 'Asesmen Formatif / Penilaian Harian';
    else if (jenjang === 'DIAGNOSTIK') namaLengkap = 'Asesmen Diagnostik Awal';
    else if (jenjang === 'UJIAN_SEKOLAH') namaLengkap = 'Ujian Sekolah (US)';

    setFormData(prev => ({
      ...prev,
      jenjangTes: jenjang,
      namaJenjangTesLengkap: namaLengkap
    }));
  };

  // Logo diperkecil (maks 300px) lalu disimpan sebagai data URL di browser
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 300;
        const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        handleChange('logoUrl', canvas.toDataURL('image/png'));
      };
      img.onerror = () => window.alert('File gambar tidak bisa dibaca.');
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const adaIsiSekolah = SCHOOL_FIELDS.some((k) => String(formData[k] ?? '').trim() !== '');

  // Kolom "Data Sekolah": kosong / sekolah contoh / diisi manual (dibaca dari isi formulir)
  const presetAktif = (() => {
    if (!adaIsiSekolah) return '';
    const cocok = PRESET_SEKOLAH.find((p) =>
      SCHOOL_FIELDS.every((k) => String(formData[k] ?? '') === String(p.data[k] ?? ''))
    );
    return cocok ? cocok.id : 'manual';
  })();

  const handlePilihDataSekolah = (id: string) => {
    if (id === 'manual') return;
    if (adaIsiSekolah && presetAktif !== id) {
      const pesan = id === ''
        ? 'Kosongkan semua identitas sekolah (nama, kop, alamat, logo, kepala sekolah, tempat)? Data guru, soal, dan master tidak ikut terhapus.'
        : 'Isi identitas sekolah dengan data contoh ini? Isian sekolah yang sudah ada akan diganti.';
      if (!window.confirm(pesan)) return;
    }
    const sumber = id === '' ? identitasSekolahKosong : PRESET_SEKOLAH.find((p) => p.id === id)?.data;
    if (!sumber) return;
    setFormData((prev) => ({ ...prev, ...sumber } as IdentitasSekolahGuru));
  };

  const handleJenjangSekolahChange = (jenjang: JenjangSekolah) => {
    setFormData((prev) => {
      const kelasValid = kelasUntukJenjang(jenjang).some((k) => k.value === prev.kelas);
      return {
        ...prev,
        jenjangSekolah: jenjang,
        kelas: kelasValid ? prev.kelas : '',
        fase: kelasValid ? prev.fase : '',
      };
    });
  };

  const handleKelasChange = (kelas: string) => {
    setFormData((prev) => ({ ...prev, kelas, fase: faseUntukKelas(kelas) || prev.fase }));
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Judul + status simpan otomatis */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-lg font-black text-slate-900">1. Identitas</h1>
          <p className="text-sm text-slate-600">Isi data sekolah dan guru. Hasilnya dipakai di semua dokumen cetak.</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full ${
            savedToast ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
          }`}
        >
          <Check className="w-3.5 h-3.5" />
          {savedToast ? 'Tersimpan otomatis' : 'Perubahan tersimpan otomatis'}
        </span>
      </div>

      {/* Live Preview Kop Dokumen Siap Cetak (Sama persis dengan contoh resmi) */}
      <div className="bg-white rounded-xl shadow-xs border-2 border-slate-900 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span className="font-black text-xs text-slate-900 uppercase tracking-wide">
              Pratinjau Kop Dokumen Siap Cetak
            </span>
          </div>
          <button
            type="button"
            onClick={() => handlePilihDataSekolah('')}
            disabled={!adaIsiSekolah}
            className="text-[11px] font-bold text-red-700 hover:text-red-900 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 bg-red-50 px-2.5 py-1 rounded border border-red-200 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Kosongkan Data Sekolah</span>
          </button>
        </div>

        {/* Pilihan Data Sekolah: mulai kosong, sekolah contoh hanya muncul bila dipilih */}
        <div className="mb-3 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center bg-slate-50 border border-slate-200 rounded-lg p-3">
          <label htmlFor="pilih-data-sekolah" className="font-bold text-xs text-slate-800">
            Data Sekolah
            <span className="block text-[10px] font-normal text-slate-500">Isi sendiri di bawah, atau pilih contoh.</span>
          </label>
          <select
            id="pilih-data-sekolah"
            value={presetAktif}
            onChange={(e) => handlePilihDataSekolah(e.target.value)}
            className="sm:col-span-2 w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-xs text-slate-800 font-semibold"
          >
            <option value="">Kosong (isi sendiri)</option>
            {PRESET_SEKOLAH.map((p) => (
              <option key={p.id} value={p.id}>{p.nama} (contoh)</option>
            ))}
            {presetAktif === 'manual' && <option value="manual">Diisi manual</option>}
          </select>
        </div>

        {/* The Live Rendered Kop Component */}
        <div className="bg-white p-3 sm:p-5 rounded-lg border border-slate-300 shadow-2xs overflow-x-auto">
          <KopDokumenResmi identitas={formData} />
        </div>

        {/* Expandable Kop Configuration Settings */}
        {(
          <div className="mt-4 pt-4 border-t border-slate-200 space-y-3 bg-slate-50 p-3.5 rounded-lg text-xs">
            <h4 className="font-bold text-slate-800 mb-2">Detail Informasi Kop Dokumen Resmi:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Instansi Atas Baris 1:</label>
                <input
                  type="text"
                  value={formData.instansiAtas1 || ''}
                  placeholder="Contoh: DINAS PENDIDIKAN / YAYASAN"
                  onChange={(e) => handleChange('instansiAtas1', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Instansi Atas Baris 2:</label>
                <input
                  type="text"
                  value={formData.instansiAtas2 || ''}
                  placeholder="Contoh: KABUPATEN / CABANG"
                  onChange={(e) => handleChange('instansiAtas2', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Status Akreditasi:</label>
                <input
                  type="text"
                  value={formData.akreditasi || ''}
                  placeholder="Contoh: TERAKREDITASI “A”"
                  onChange={(e) => handleChange('akreditasi', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Alamat Lengkap Sekolah:</label>
                <input
                  type="text"
                  value={formData.alamatSekolah || ''}
                  placeholder="Alamat lengkap sekolah"
                  onChange={(e) => handleChange('alamatSekolah', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Email Sekolah:</label>
                <input
                  type="text"
                  value={formData.emailSekolah || ''}
                  placeholder="email@sekolah.sch.id"
                  onChange={(e) => handleChange('emailSekolah', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Website Sekolah:</label>
                <input
                  type="text"
                  value={formData.websiteSekolah || ''}
                  placeholder="www.sekolah.sch.id"
                  onChange={(e) => handleChange('websiteSekolah', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Kontak Telp, Fax & Kode Pos:</label>
                <input
                  type="text"
                  value={formData.kontakSekolah || ''}
                  placeholder="Kode Pos, Telp, Fax"
                  onChange={(e) => handleChange('kontakSekolah', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Logo Sekolah:</label>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-16 h-16 border border-slate-300 rounded bg-white flex items-center justify-center overflow-hidden">
                    {formData.logoUrl ? (
                      <img src={formData.logoUrl} alt="Logo" className="max-w-full max-h-full object-contain" />
                    ) : (
                      <span className="text-[10px] text-slate-400 text-center px-1">Belum ada logo</span>
                    )}
                  </div>
                  <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded flex items-center gap-1.5">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Upload Logo</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  </label>
                  {formData.logoUrl && (
                    <button
                      type="button"
                      onClick={() => handleChange('logoUrl', '')}
                      className="text-red-700 hover:text-red-900 font-bold px-2 py-1.5 border border-red-300 rounded bg-red-50 cursor-pointer"
                    >
                      Hapus Logo
                    </button>
                  )}
                  <span className="text-[10px] text-slate-500">Disimpan di browser ini (tidak diunggah ke server).</span>
                </div>
                <input
                  type="text"
                  value={formData.logoUrl && !formData.logoUrl.startsWith('data:') ? formData.logoUrl : ''}
                  placeholder="atau tempel URL gambar logo (https://...)"
                  onChange={(e) => handleChange('logoUrl', e.target.value)}
                  className="mt-2 w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Table Form (Matching Style of Page 2 in screenshot) */}
      <div className="bg-white rounded-xl shadow-md border-2 border-slate-800 overflow-hidden">
        {/* Table Header Bar */}
        <div className="bg-blue-600 text-white py-2.5 px-4 font-black text-xs md:text-sm tracking-wider uppercase border-b-2 border-slate-800 flex items-center justify-between">
          <span>INPUT DATA SEKOLAH / GURU</span>
          <span className="text-[11px] font-normal text-blue-100 hidden sm:inline">Kurikulum Merdeka & Deep Learning</span>
        </div>

        {/* Form Body */}
        <div className="divide-y divide-slate-200 text-xs">
          {/* Row: Nama Sekolah */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-slate-50/50 hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">Nama Sekolah</label>
            <div className="md:col-span-2">
              <input
                type="text"
                value={formData.namaSekolah}
                placeholder="Nama sekolah / madrasah"
                onChange={(e) => handleChange('namaSekolah', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 font-semibold text-slate-800"
              />
            </div>
          </div>

          {/* Row: Jenjang Sekolah */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-white hover:bg-blue-50/30 transition-colors">
            <label htmlFor="jenjang-sekolah" className="font-bold text-slate-800 self-center">
              <span>Jenjang Sekolah</span>
              <span className="block text-[10px] text-blue-600 font-normal">Menyesuaikan pilihan kelas dan fase</span>
            </label>
            <div className="md:col-span-2">
              <select
                id="jenjang-sekolah"
                value={formData.jenjangSekolah || ''}
                onChange={(e) => handleJenjangSekolahChange(e.target.value as JenjangSekolah)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800 font-semibold"
              >
                <option value="">— Pilih jenjang —</option>
                {DAFTAR_JENJANG.map((j) => (
                  <option key={j.value} value={j.value}>{j.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Row: Kepala Sekolah */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-white hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">Kepala Sekolah</label>
            <div className="md:col-span-2">
              <input
                type="text"
                value={formData.kepalaSekolah}
                placeholder="Nama kepala sekolah beserta gelar"
                onChange={(e) => handleChange('kepalaSekolah', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>
          </div>

          {/* Row: Nomor Kepala Sekolah (NBM / NIP / lainnya) */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-slate-50/50 hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">Nomor Kepala Sekolah (NBM / NIP / lainnya)</label>
            <div className="md:col-span-2">
              <NomorPegawaiInput
                label={resolveNomor(formData, 'kepala').label}
                nomor={resolveNomor(formData, 'kepala').nomor}
                onChange={(label, nomor) => setFormData(prev => ({ ...prev, labelNomorKepala: label, nomorKepala: nomor }))}
              />
            </div>
          </div>

          {/* Row: Mata Pelajaran */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-white hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">Mata Pelajaran</label>
            <div className="md:col-span-2">
              <input
                type="text"
                value={formData.mataPelajaran}
                placeholder="mis. Matematika, IPAS, Bahasa Indonesia"
                onChange={(e) => handleChange('mataPelajaran', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 font-bold text-blue-900"
              />
            </div>
          </div>

          {/* Row: Kurikulum & Pendekatan */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-slate-50/50 hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">Kurikulum & Pendekatan</label>
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={formData.kurikulum}
                onChange={(e) => handleChange('kurikulum', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800 font-medium"
              >
                <option value="">— Pilih kurikulum —</option>
                <option value="Kurikulum Merdeka">Kurikulum Merdeka</option>
                <option value="Merdeka Belajar">Merdeka Belajar</option>
                <option value="Kurikulum 2013 Revisi">Kurikulum 2013 Revisi</option>
              </select>

              <select
                value={formData.pendekatan}
                onChange={(e) => handleChange('pendekatan', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800 font-medium"
              >
                <option value="">— Pilih pendekatan —</option>
                <option value="Deep Learning (Mindful, Meaningful, Joyful Learning)">Deep Learning (Mindful, Meaningful, Joyful)</option>
                <option value="Pendekatan Saintifik & HOTS">Pendekatan Saintifik & HOTS</option>
                <option value="Pembelajaran Berdiferensiasi">Pembelajaran Berdiferensiasi</option>
              </select>
            </div>
          </div>

          {/* Row: Jenjang Tes */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-white hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">
              <span>Jenjang / Jenis Asesmen</span>
              <span className="block text-[10px] text-blue-600 font-normal">Menyesuaikan judul di seluruh format cetak</span>
            </label>
            <div className="md:col-span-2">
              <select
                value={formData.jenjangTes}
                onChange={(e) => handleJenjangChange(e.target.value as JenjangTes | '')}
                className="w-full px-3 py-1.5 bg-amber-50 border-2 border-amber-300 rounded-md focus:ring-2 focus:ring-amber-500 font-bold text-amber-950"
              >
                <option value="">— Pilih jenis asesmen —</option>
                <optgroup label="Kurikulum Merdeka & Tes Akademik (Resmi)">
                  <option value="TKA">TKA - Tes Kemampuan Akademik (Standar Seleksi / Evaluasi)</option>
                  <option value="ASTS">ASTS - Asesmen Sumatif Tengah Semester</option>
                  <option value="ASAJ">ASAJ - Asesmen Sumatif Akhir Jenjang</option>
                  <option value="ASAT">ASAT - Asesmen Sumatif Akhir Tahun</option>
                  <option value="ASAS">ASAS - Asesmen Sumatif Akhir Semester</option>
                </optgroup>
                <optgroup label="Format Lain / Tradisional">
                  <option value="PSTS">PSTS - Penilaian Sumatif Tengah Semester (PTS)</option>
                  <option value="PSAS">PSAS - Penilaian Sumatif Akhir Semester (PAS)</option>
                  <option value="PSAJ">PSAJ - Penilaian Sumatif Akhir Jenjang</option>
                  <option value="FORMATIF">Formatif / Penilaian Harian</option>
                  <option value="DIAGNOSTIK">Asesmen Diagnostik</option>
                  <option value="UJIAN_SEKOLAH">Ujian Sekolah (US)</option>
                </optgroup>
              </select>
            </div>
          </div>

          {/* Row: Kelas / Semester & Fase */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-slate-50/50 hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">Kelas, Semester & Fase</label>
            <div className="md:col-span-2 grid grid-cols-3 gap-2">
              <select
                aria-label="Kelas"
                value={formData.kelas}
                onChange={(e) => handleKelasChange(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800"
              >
                <option value="">— Kelas —</option>
                {kelasUntukJenjang(formData.jenjangSekolah).map((k) => (
                  <option key={k.value} value={k.value}>{k.label}</option>
                ))}
              </select>

              <select
                aria-label="Semester"
                value={formData.semester}
                onChange={(e) => handleChange('semester', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800"
              >
                <option value="">— Semester —</option>
                <option value="Gasal">Gasal / Ganjil</option>
                <option value="Genap">Genap</option>
              </select>

              <input
                type="text"
                placeholder="Fase (otomatis, bisa diubah)"
                value={formData.fase}
                onChange={(e) => handleChange('fase', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>
          </div>

          {/* Row: Kelas / Kompetensi */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-white hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">
              {labelKompetensi(formData.jenjangSekolah)}
              <span className="block text-[10px] text-slate-500 font-normal">Opsional</span>
            </label>
            <div className="md:col-span-2">
              <input
                type="text"
                value={formData.kompetensiKeahlian}
                placeholder={placeholderKompetensi(formData.jenjangSekolah)}
                onChange={(e) => handleChange('kompetensiKeahlian', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>
          </div>

          {/* Row: Bentuk Tes (boleh campuran) */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-slate-50/50 hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-start pt-1">
              <span>Bentuk Tes</span>
              <span className="block text-[10px] text-blue-600 font-normal">Centang lebih dari satu bila tesnya campuran</span>
            </label>
            <fieldset className="md:col-span-2">
              <legend className="sr-only">Bentuk tes</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1">
                {OPSI_BENTUK_TES.map((o) => {
                  const dipilih = parseBentukTes(formData.bentukTes);
                  const aktif = dipilih.includes(o);
                  return (
                    <label key={o} className="flex items-center gap-2 min-h-9 cursor-pointer text-slate-800 font-medium">
                      <input
                        type="checkbox"
                        checked={aktif}
                        onChange={() =>
                          handleChange('bentukTes', formatBentukTes(aktif ? dipilih.filter((d) => d !== o) : [...dipilih, o]))
                        }
                        className="w-4 h-4 accent-blue-600"
                      />
                      <span>{o}</span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Tertulis di dokumen: <strong className="text-slate-800">{formData.bentukTes || '—'}</strong>
              </p>
            </fieldset>
          </div>

          {/* Row: Jumlah Soal & Alokasi Waktu */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-white hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">Jumlah Soal & Alokasi Waktu</label>
            <div className="md:col-span-2 grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                placeholder="Jumlah soal"
                value={formData.jumlahSoal || ''}
                onChange={(e) => handleChange('jumlahSoal', parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
              <input
                type="text"
                value={formData.alokasiWaktu}
                onChange={(e) => handleChange('alokasiWaktu', e.target.value)}
                placeholder="Alokasi waktu (mis. 90 Menit)"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>
          </div>

          {/* Row: Tahun Ajaran */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-white hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">Tahun Ajaran</label>
            <div className="md:col-span-2">
              <input
                type="text"
                value={formData.tahunAjaran}
                placeholder="mis. 2026/2027"
                onChange={(e) => handleChange('tahunAjaran', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800 font-semibold"
              />
            </div>
          </div>

          {/* Row: Penyusun */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-slate-50/50 hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">Guru Penyusun</label>
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nama Penyusun"
                value={formData.penyusun}
                onChange={(e) => handleChange('penyusun', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800 font-semibold"
              />
            </div>
            <div className="md:col-start-2 md:col-span-2">
              <NomorPegawaiInput
                label={resolveNomor(formData, 'penyusun').label}
                nomor={resolveNomor(formData, 'penyusun').nomor}
                onChange={(label, nomor) => setFormData(prev => ({ ...prev, labelNomorPenyusun: label, nomorPenyusun: nomor }))}
              />
            </div>
          </div>

          {/* Row: Buku Sumber */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-white hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">Buku Sumber</label>
            <div className="md:col-span-2">
              <input
                type="text"
                value={formData.bukuSumber}
                placeholder="Buku / modul / sumber belajar yang dipakai"
                onChange={(e) => handleChange('bukuSumber', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>
          </div>

          {/* Row: Tanggal & Tempat Penyusunan */}
          <div className="grid grid-cols-1 md:grid-cols-3 p-3 bg-slate-50/50 hover:bg-blue-50/30 transition-colors">
            <label className="font-bold text-slate-800 self-center">Tanggal & Tempat Penyusunan</label>
            <div className="md:col-span-2 grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Tempat (mis. nama kota/kabupaten)"
                value={formData.tempatPenyusunan}
                onChange={(e) => handleChange('tempatPenyusunan', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
              <input
                type="text"
                placeholder="Tanggal (mis. 10 Desember 2026)"
                value={formData.tanggalPenyusunan}
                onChange={(e) => handleChange('tanggalPenyusunan', e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-100 p-3 text-xs text-slate-600">
          Perubahan tersimpan otomatis dan langsung dipakai di Kisi-Kisi, Kartu Soal, dan Lampiran.
        </div>
      </div>
    </div>
  );
};
