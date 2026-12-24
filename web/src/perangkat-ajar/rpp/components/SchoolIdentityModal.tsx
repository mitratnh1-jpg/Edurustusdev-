import React from 'react';
import { gambarPro, unggahGambarPro } from '../../workflow/TautanMurid';
import { X, Check, School, User, Calendar, UploadCloud, Link2, Trash2, ImageOff } from 'lucide-react';
import { SchoolIdentity } from '../types';
import { extractLogoSource, fileToLogoDataUrl, idDrive, tautanLogo } from '../utils/logo';
import { FASE_LABEL, JENJANG_LIST, faseDariKelas, getJenjang, kelasUntuk, type Jenjang } from '../utils/jenjang';

interface SchoolIdentityModalProps {
  isOpen: boolean;
  onClose: () => void;
  identity: SchoolIdentity;
  onSave: (updated: SchoolIdentity) => void;
  /** Kosongkan seluruh identitas (sekolah, guru, kepala sekolah, kop, logo). */
  onClear?: () => void;
}

type LogoMode = 'bawaan' | 'unggah' | 'url';

const inputCls = 'w-full px-3 py-2 border-2 border-black rounded-lg text-sm bg-white';
const smallInputCls = 'w-full px-2.5 py-1.5 border-2 border-black rounded-lg text-xs bg-white';

interface FieldProps {
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  required?: boolean;
  small?: boolean;
  mono?: boolean;
  placeholder?: string;
  className?: string;
}

const Field: React.FC<FieldProps> = ({ label, value, onChange, required, small, mono, placeholder, className }) => (
  <div className={className}>
    <label className={`${small ? 'text-[11px]' : 'text-xs'} font-bold text-neutral-800 block mb-1`}>{label}</label>
    <input
      type="text"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      className={`${small ? smallInputCls : inputCls} ${mono ? 'font-mono' : ''}`}
    />
  </div>
);

interface IdFieldProps {
  label: string;
  jenis: 'NBM' | 'NIP' | undefined;
  nomor: string | undefined;
  onJenis: (j: 'NBM' | 'NIP') => void;
  onNomor: (v: string) => void;
}

/** Pilihan jenis nomor induk (NBM atau NIP) beserta nomornya. Nomor yang dikosongkan tidak dicetak. */
const IdField: React.FC<IdFieldProps> = ({ label, jenis, nomor, onJenis, onNomor }) => (
  <div>
    <label className="text-xs font-bold text-neutral-800 block mb-1">{label}</label>
    <div className="flex gap-2">
      <select
        aria-label={`Jenis nomor induk: ${label}`}
        value={jenis ?? 'NIP'}
        onChange={(e) => onJenis(e.target.value as 'NBM' | 'NIP')}
        className="px-2 py-2 border-2 border-black rounded-lg text-sm bg-white font-bold shrink-0"
      >
        <option value="NBM">NBM</option>
        <option value="NIP">NIP</option>
      </select>
      <input
        type="text"
        aria-label={`Nomor induk: ${label}`}
        value={nomor ?? ''}
        onChange={(e) => onNomor(e.target.value)}
        className={`${inputCls} min-w-0`}
      />
    </div>
  </div>
);

export const SchoolIdentityModal: React.FC<SchoolIdentityModalProps> = ({
  isOpen,
  onClose,
  identity,
  onSave,
  onClear,
}) => {
  const [formData, setFormData] = React.useState<SchoolIdentity>(identity);
  const [logoText, setLogoText] = React.useState(identity.logoKode ?? '');
  const [uploaded, setUploaded] = React.useState(identity.logoSumber === 'unggah' ? identity.logoSekolah ?? '' : '');
  const [logoError, setLogoError] = React.useState('');
  const [logoBusy, setLogoBusy] = React.useState(false);
  const [previewBroken, setPreviewBroken] = React.useState(false);
  const [cadangan, setCadangan] = React.useState(false);

  React.useEffect(() => {
    setPreviewBroken(false);
    setCadangan(false);
  }, [formData.logoSekolah]);

  // ---- Simpan otomatis ----------------------------------------------------
  const [tersimpan, setTersimpan] = React.useState(false);
  const tunda = React.useRef<(() => void) | null>(null);
  const awal = React.useRef(true);
  const simpanRef = React.useRef(onSave);
  simpanRef.current = onSave;

  React.useEffect(() => {
    if (awal.current) {
      awal.current = false;
      return;
    }
    setTersimpan(false);
    const simpan = () => {
      tunda.current = null;
      let hasil = formData;
      if (hasil.logoSumber === 'unggah' && !hasil.logoSekolah) hasil = { ...hasil, logoSumber: 'bawaan', logoKode: '' };
      // Program/konsentrasi keahlian hanya untuk SMK; jangan ikut tercetak di jenjang lain
      if (getJenjang(hasil) !== 'SMK') hasil = { ...hasil, programKeahlian: '', konsentrasiKeahlian: '', kategoriMapel: 'umum' };
      simpanRef.current(hasil);
      setTersimpan(true);
    };
    tunda.current = simpan;
    const t = window.setTimeout(simpan, 500);
    return () => window.clearTimeout(t);
  }, [formData]);

  // Jendela ditutup (atau halaman dimuat ulang) sebelum jeda habis: simpan seketika
  React.useEffect(() => {
    const flush = () => tunda.current?.();
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  if (!isOpen) return null;

  const set = <K extends keyof SchoolIdentity>(field: K, value: SchoolIdentity[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // ---- Logo sekolah -------------------------------------------------------
  const mode: LogoMode = formData.logoSumber ?? (formData.logoSekolah ? 'url' : 'bawaan');
  const pro = gambarPro();

  const patchLogo = (patch: Partial<SchoolIdentity>) => setFormData((prev) => ({ ...prev, ...patch }));

  const chooseMode = (next: LogoMode) => {
    setLogoError('');
    if (next === 'bawaan') {
      patchLogo({ logoSumber: 'bawaan', logoSekolah: '', logoKode: '' });
    } else if (next === 'unggah') {
      patchLogo({ logoSumber: 'unggah', logoSekolah: uploaded, logoKode: '' });
    } else {
      const res = logoText.trim() ? extractLogoSource(logoText) : null;
      if (res && 'error' in res) setLogoError(res.error);
      patchLogo({ logoSumber: 'url', logoSekolah: res && res.ok ? res.src : '', logoKode: logoText });
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoBusy(true);
    setLogoError('');
    try {
      const uri = gambarPro() ? await unggahGambarPro(file) : await fileToLogoDataUrl(file);
      setUploaded(uri);
      patchLogo({ logoSumber: 'unggah', logoSekolah: uri, logoKode: '' });
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      setLogoBusy(false);
    }
  };

  const handleLogoText = (value: string) => {
    setLogoText(value);
    if (!value.trim()) {
      setLogoError('');
      patchLogo({ logoSumber: 'url', logoSekolah: '', logoKode: '' });
      return;
    }
    const res = extractLogoSource(value);
    if (res.ok) {
      setLogoError('');
      patchLogo({ logoSumber: 'url', logoSekolah: res.src, logoKode: value });
    } else {
      setLogoError('error' in res ? res.error : '');
      patchLogo({ logoSumber: 'url', logoSekolah: '', logoKode: value });
    }
  };

  const jenjang: Jenjang = getJenjang(formData);
  const kelasPilihan = kelasUntuk(jenjang);

  const handleJenjang = (j: Jenjang) => {
    setFormData((prev) => {
      const opsi = kelasUntuk(j);
      const kelas = opsi.includes(prev.kelas) ? prev.kelas : opsi[0];
      return { ...prev, jenjang: j, kelas, fase: faseDariKelas(kelas) || prev.fase };
    });
  };

  const handleKelas = (k: string) => {
    setFormData((prev) => ({ ...prev, kelas: k, fase: faseDariKelas(k) || prev.fase }));
  };

  const modeBtn = (value: LogoMode, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={() => chooseMode(value)}
      aria-pressed={mode === value}
      className={`neo-btn px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
        mode === value ? 'bg-amber-300 text-black' : 'bg-white hover:bg-neutral-100 text-neutral-800'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  const idLogo = idDrive(formData.logoSekolah || '');
  const effectiveLogo = cadangan && idLogo ? `https://drive.google.com/thumbnail?id=${idLogo}&sz=w500` : tautanLogo(formData.logoSekolah);

  const handleClear = () => {
    if (!onClear) return;
    const ok = window.confirm(
      'Kosongkan semua identitas (sekolah, guru, kepala sekolah, kop surat, dan logo)?\n\nData ATP dan RPP tidak ikut terhapus.'
    );
    if (!ok) return;
    tunda.current = null;
    onClear();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs no-print" role="dialog" aria-modal="true" aria-labelledby="identitas-judul">
      <div className="bg-[#FFFDF7] neo-box-lg max-w-2xl w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 relative animate-in fade-in zoom-in-95 duration-150">
        <div className="keluar-lekat">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="tombol-keluar"
        >
          <X className="w-5 h-5" />
        </button>
        </div>

        <div className="flex items-center gap-2 mb-4 pb-3 border-b-2 border-black">
          <div className="w-8 h-8 rounded-lg bg-amber-400 border-2 border-black flex items-center justify-center">
            <School className="w-4 h-4 text-black" />
          </div>
          <div>
            <h3 id="identitas-judul" className="font-display font-black text-xl text-neutral-900">
              Identitas Satuan Pendidikan & Guru
            </h3>
            <p className="text-xs text-neutral-600">
              Semua isian bisa diubah. Bidang yang dikosongkan tidak ditampilkan di dokumen ATP, RPP, dan lampiran.
            </p>
          </div>
        </div>

        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          {/* Satuan pendidikan */}
          <div className="p-3 bg-amber-50 border-2 border-black rounded-xl space-y-3">
            <Field
              label="Nama Satuan Pendidikan"
              value={formData.schoolName}
              onChange={(v) => set('schoolName', v)}
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Kabupaten / Kota" value={formData.kabupaten} onChange={(v) => set('kabupaten', v)} />
              <Field label="Provinsi" value={formData.provinsi} onChange={(v) => set('provinsi', v)} />
            </div>
          </div>

          {/* Logo sekolah */}
          <div className="p-3 bg-white border-2 border-black rounded-xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-black uppercase text-neutral-700 tracking-wider">Logo Sekolah</h4>
              <span className="text-[10px] text-neutral-500">Dipakai di kop surat dan watermark dokumen</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-20 h-20 shrink-0 border-2 border-black rounded-lg bg-white flex items-center justify-center overflow-hidden">
                {effectiveLogo ? (
                  <img
                    src={effectiveLogo}
                    alt="Pratinjau logo sekolah"
                    className="max-w-full max-h-full object-contain"
                    referrerPolicy="no-referrer"
                    onError={() => (idLogo && !cadangan ? setCadangan(true) : setPreviewBroken(true))}
                    onLoad={() => setPreviewBroken(false)}
                  />
                ) : (
                  <ImageOff className="w-6 h-6 text-neutral-400" aria-label="Tanpa logo" />
                )}
              </div>
              <div className="text-[11px] text-neutral-600 leading-snug">
                {previewBroken ? (
                  <span className="font-bold text-red-700">
                    Gambar belum bisa dimuat. Di Google Drive, ubah akses berkas menjadi "Siapa saja yang memiliki link", lalu tempel ulang tautannya.
                  </span>
                ) : mode === 'bawaan' ? (
                  'Tanpa logo. Kop surat dan watermark dicetak tanpa gambar.'
                ) : mode === 'unggah' ? (
                  pro ? 'Logo unggahan tersimpan di cloud: tampil di RPP, dokumen cetak, dan slide materi.' : 'Logo unggahan: hanya tampil di RPP dan dokumen cetak, tidak ikut slide materi.'
                ) : (
                  'Logo dari tautan: tampil di RPP dan slide materi.'
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {modeBtn('bawaan', 'Tanpa logo', <ImageOff className="w-3.5 h-3.5" />)}
              {modeBtn('unggah', 'Unggah', <UploadCloud className="w-3.5 h-3.5" />)}
              {!pro && modeBtn('url', 'Google Drive', <Link2 className="w-3.5 h-3.5" />)}
            </div>

            {pro ? (
              <p className="text-[11px] text-neutral-700 bg-amber-50 border border-amber-400 rounded-lg p-2 leading-relaxed">
                <b>Unggah logo:</b> dikompres maksimal lalu disimpan di cloud akun Anda. Logo tampil di RPP, dokumen cetak, dan slide materi.
              </p>
            ) : (
            <p className="text-[11px] text-neutral-700 bg-amber-50 border border-amber-400 rounded-lg p-2 leading-relaxed">
              <b>Google Drive:</b> logo tampil di RPP dan di slide HTML materi (Blogger/Vercel).<br />
              <b>Unggah foto:</b> tanpa server, logo hanya tampil di RPP/dokumen cetak dan tidak disertakan di slide materi.
            </p>
            )}

            {mode === 'unggah' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-800 block" htmlFor="logo-file">
                  Pilih berkas gambar (PNG, JPG, WebP, GIF, SVG; maks. 5 MB)
                </label>
                <input
                  id="logo-file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  onChange={handleFile}
                  disabled={logoBusy}
                  className="block w-full text-xs file:mr-3 file:px-3 file:py-1.5 file:border-2 file:border-black file:rounded-lg file:bg-amber-300 file:text-xs file:font-bold file:cursor-pointer"
                />
                <p className="text-[11px] text-neutral-500">
                  {logoBusy ? 'Memproses gambar…' : pro ? 'Gambar otomatis dikompres lalu disimpan di cloud akun Anda.' : 'Gambar otomatis diperkecil agar muat di penyimpanan peramban.'}
                </p>
              </div>
            )}

            {mode === 'url' && pro && (
              <p className="text-[11px] text-neutral-700">Logo lama dari tautan masih dipakai. Pilih Unggah untuk menggantinya dengan logo yang disimpan di cloud.</p>
            )}

            {mode === 'url' && !pro && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-800 block" htmlFor="logo-kode">
                  Tautan Google Drive atau URL gambar
                </label>
                <textarea
                  id="logo-kode"
                  rows={3}
                  value={logoText}
                  onChange={(e) => handleLogoText(e.target.value)}
                  placeholder={'https://drive.google.com/file/d/…/view\natau  <img src="https://contoh.com/logo.png">  atau  <svg>…</svg>'}
                  className="w-full px-2.5 py-1.5 border-2 border-black rounded-lg text-xs bg-white font-mono"
                  spellCheck={false}
                />
                <p className="text-[11px] font-semibold text-neutral-700">
                  Cara: di Google Drive pilih foto → Bagikan → akses &quot;Siapa saja yang memiliki link&quot; → Salin link → tempel di atas. Tautan gambar langsung lain (https) juga bisa.
                </p>
                <p className="text-[11px] text-neutral-500">
                  Dari kode embed hanya alamat gambar (atau SVG) yang diambil; iframe dan skrip tidak dipakai.
                </p>
              </div>
            )}

            {logoError && (
              <p role="alert" className="text-[11px] font-bold text-red-700">
                {logoError}
              </p>
            )}

            {mode !== 'bawaan' && (
              <button
                type="button"
                onClick={() => {
                  setLogoText('');
                  setUploaded('');
                  chooseMode('bawaan');
                }}
                className="neo-btn px-3 py-1.5 bg-white hover:bg-red-50 text-black rounded-lg text-xs font-bold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-700" />
                Hapus logo (tanpa logo)
              </button>
            )}
          </div>

          {/* Jenjang */}
          <div>
            <label className="text-xs font-bold text-neutral-800 block mb-1">Jenjang Pendidikan</label>
            <div role="group" aria-label="Jenjang pendidikan" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {JENJANG_LIST.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  aria-pressed={jenjang === j.id}
                  onClick={() => handleJenjang(j.id)}
                  className={`neo-btn px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    jenjang === j.id ? 'bg-amber-300 text-black' : 'bg-white hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  {j.label}
                </button>
              ))}
            </div>
          </div>

          {/* Khusus SMK: kategori, program, dan konsentrasi keahlian */}
          {jenjang === 'SMK' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-neutral-800 block mb-1">Kategori Mata Pelajaran</label>
                <select
                  value={formData.kategoriMapel || 'kejuruan'}
                  onChange={(e) => set('kategoriMapel', e.target.value as SchoolIdentity['kategoriMapel'])}
                  className={inputCls}
                >
                  <option value="kejuruan">Kejuruan (Produktif)</option>
                  <option value="umum">Normatif-Adaptif (Mapel Umum)</option>
                </select>
              </div>
              <Field
                label="Program Keahlian"
                value={formData.programKeahlian}
                onChange={(v) => set('programKeahlian', v)}
              />
              <Field
                label="Konsentrasi Keahlian"
                value={formData.konsentrasiKeahlian}
                onChange={(v) => set('konsentrasiKeahlian', v)}
              />
            </div>
          )}

          <Field
            label="Mata Pelajaran"
            value={formData.mataPelajaran}
            onChange={(v) => set('mataPelajaran', v)}
            required
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-bold text-neutral-800 block mb-1">Kelas</label>
              <select value={formData.kelas} onChange={(e) => handleKelas(e.target.value)} className={inputCls}>
                {kelasPilihan.map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-neutral-800 block mb-1">Fase</label>
              <select value={formData.fase} onChange={(e) => set('fase', e.target.value)} className={inputCls}>
                {Object.entries(FASE_LABEL).map(([kode, label]) => (
                  <option key={kode} value={kode}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-neutral-800 block mb-1">Semester</label>
              <select value={formData.semester} onChange={(e) => set('semester', e.target.value)} className={inputCls}>
                <option value="1 (Ganjil)">1 (Ganjil)</option>
                <option value="2 (Genap)">2 (Genap)</option>
              </select>
            </div>
            <Field
              label="Tahun Ajaran"
              value={formData.tahunPelajaran}
              onChange={(v) => set('tahunPelajaran', v)}
              required
            />
          </div>

          {/* Pengampu */}
          <div className="pt-2 border-t border-black/20">
            <h4 className="text-xs font-black uppercase text-neutral-700 tracking-wider mb-2 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              <span>Data Pengampu & Pengesahan</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field
                label="Nama Guru Pengampu"
                value={formData.namaGuru}
                onChange={(v) => set('namaGuru', v)}
                required
              />
              <IdField
                label="NBM / NIP Guru"
                jenis={formData.jenisIdGuru}
                nomor={formData.nipGuru}
                onJenis={(j) => set('jenisIdGuru', j)}
                onNomor={(v) => set('nipGuru', v)}
              />
              <Field
                label="Nama Kepala Sekolah"
                value={formData.namaKepalaSekolah}
                onChange={(v) => set('namaKepalaSekolah', v)}
              />
              <IdField
                label="NBM / NIP Kepala Sekolah"
                jenis={formData.jenisIdKepalaSekolah}
                nomor={formData.nipKepalaSekolah}
                onJenis={(j) => set('jenisIdKepalaSekolah', j)}
                onNomor={(v) => set('nipKepalaSekolah', v)}
              />
            </div>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-neutral-800 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Tanggal Penetapan Dokumen</span>
                </label>
                <input
                  type="text"
                  value={formData.tanggalPenyusunan ?? ''}
                  onChange={(e) => set('tanggalPenyusunan', e.target.value)}
                  placeholder="Misal: 15 Juli 2026"
                  className={inputCls}
                />
              </div>
              <Field
                label="Tempat Penetapan (tanda tangan)"
                value={formData.tempatPenyusunan ?? ''}
                onChange={(v) => set('tempatPenyusunan', v)}
                placeholder="Misal: nama kota atau kecamatan"
              />
            </div>
          </div>

          {/* Kop surat */}
          <div className="pt-2 border-t border-black/20">
            <h4 className="text-xs font-black uppercase text-neutral-700 tracking-wider mb-2 flex items-center gap-1.5">
              <School className="w-3.5 h-3.5" />
              <span>Detail Kop Surat & Alamat Resmi</span>
            </h4>
            <label className="flex items-start gap-2 mb-3 text-xs text-neutral-800 cursor-pointer">
              <input
                type="checkbox"
                checked={!!formData.tanpaKop}
                onChange={(e) => set('tanpaKop', e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-black"
              />
              <span>
                <b>Cetak tanpa kop surat.</b> Logo, nama sekolah, alamat, dan garis kop tidak dicetak (cocok untuk kertas berkop).
              </span>
            </label>
            <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${formData.tanpaKop ? 'opacity-50' : ''}`}>
              <Field
                small
                label="Baris 1 Kop (Majelis/Yayasan)"
                value={formData.majelisLine1}
                onChange={(v) => set('majelisLine1', v)}
              />
              <Field
                small
                label="Baris 2 Kop (Daerah/Wilayah)"
                value={formData.majelisLine2}
                onChange={(v) => set('majelisLine2', v)}
              />
              <Field
                small
                label="Status Akreditasi"
                value={formData.statusAkreditasi}
                onChange={(v) => set('statusAkreditasi', v)}
              />
              <Field small label="Kode Pos" value={formData.kodePos} onChange={(v) => set('kodePos', v)} mono />
              <Field
                small
                label="Alamat Lengkap Sekolah"
                value={formData.alamatLengkap}
                onChange={(v) => set('alamatLengkap', v)}
                className="sm:col-span-2"
              />
              <Field small mono label="Email Resmi" value={formData.email} onChange={(v) => set('email', v)} />
              <Field small mono label="Website Resmi" value={formData.website} onChange={(v) => set('website', v)} />
              <Field small mono label="Telepon" value={formData.telepon} onChange={(v) => set('telepon', v)} />
              <Field small mono label="Fax" value={formData.fax} onChange={(v) => set('fax', v)} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-4 border-t-2 border-black">
            {onClear && (
              <button
                type="button"
                onClick={handleClear}
                className="neo-btn px-3 py-2 bg-white hover:bg-rose-100 text-rose-800 text-xs font-bold rounded-lg flex items-center gap-1.5 mr-auto"
                title="Hapus semua isian identitas sekaligus"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus identitas</span>
              </button>
            )}
            <span role="status" className="ml-auto flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <Check className="w-4 h-4" />
              {tersimpan ? 'Tersimpan' : 'Tersimpan otomatis saat diisi'}
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};
