import React, { useState, useEffect, useRef } from 'react';
import { ActiveTab, CetakTab, IdentitasSekolahGuru, DataMasterItem, DataSoalItem, DataImpor, ModeImpor } from './types';
import { bentukTesDariSoal } from './utils/bentukTes';
import { adalahFotoUnggahan, bersihkanDaftarMedia } from './utils/media';
import { defaultIdentitas, defaultMasterList, defaultSoalList } from './data/defaultData';
import { BerandaView } from './components/BerandaView';
import { isApp } from '../lib/appMode';
import { duaTab } from '../lib/duaTab';
import { IdentitasGuruView } from './components/IdentitasGuruView';
import { DataMasterView } from './components/DataMasterView';
import { DataSoalView } from './components/DataSoalView';
import { CetakView } from './components/CetakView';
import { IntegratedUploadModal } from './components/IntegratedUploadModal';
import { DeepLearningAnalyzerModal } from './components/DeepLearningAnalyzerModal';
import { DonasiView } from './components/DonasiView';
import { AppFooter } from './components/AppFooter';
import { useToolEvents } from './events';
import { FileSpreadsheet, Brain, Home, UserCheck, Database, HelpCircle, Printer, Check } from 'lucide-react';

const NAV: { id: ActiveTab; label: string; step?: number; icon: React.ElementType }[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'identitas', label: 'Identitas', step: 1, icon: UserCheck },
  { id: 'master', label: 'Data Master', step: 2, icon: Database },
  { id: 'soal', label: 'Data Soal', step: 3, icon: HelpCircle },
  { id: 'cetak', label: 'Cetak', step: 4, icon: Printer },
];

function muatLokal<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

// Pengguna lama mungkin menyimpan identitas bawaan versi lama (SMK Muhammadiyah Bawang) tanpa pernah mengubahnya.
// Data itu dikosongkan; data yang sudah diubah/diisi sendiri oleh guru tidak disentuh.
const identitasBawaanLamaUtuh = (i: Partial<IdentitasSekolahGuru>) =>
  i.namaSekolah === 'SMK MUHAMMADIYAH BAWANG' &&
  i.kepalaSekolah === 'Imam Pamungkas, S.Pd., M.Si.' &&
  i.penyusun === 'Hendra Setiawan, S.Pd.' &&
  i.mataPelajaran === 'Bahasa Inggris';

function muatIdentitas(): IdentitasSekolahGuru {
  const saved = muatLokal<IdentitasSekolahGuru>('kumer_identitas', defaultIdentitas);
  if (identitasBawaanLamaUtuh(saved)) return defaultIdentitas;
  const gabung = { ...defaultIdentitas, ...saved };
  // Logo hanya dari unggahan perangkat; tautan logo lama dikosongkan
  if (gabung.logoUrl && !adalahFotoUnggahan(gabung.logoUrl)) gabung.logoUrl = '';
  return gabung;
}

// Media soal hanya berupa foto unggahan; audio, video, embed, dan tautan gambar lama dibuang saat memuat.
const modeRuang = () => typeof window !== 'undefined' && Boolean((window as Window & { EDU_RUANG?: boolean }).EDU_RUANG);
const samaContoh = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function muatSoal(): DataSoalItem[] {
  const soal = bersihkanDaftarMedia(muatLokal<DataSoalItem[]>('kumer_soalList', modeRuang() ? [] : defaultSoalList));
  return modeRuang() && samaContoh(soal, bersihkanDaftarMedia(defaultSoalList)) ? [] : soal;
}

function muatMaster(): DataMasterItem[] {
  const master = muatLokal<DataMasterItem[]>('kumer_masterList', modeRuang() ? [] : defaultMasterList);
  return modeRuang() && samaContoh(master, defaultMasterList) ? [] : master;
}

export function App() {
  const [identitas, setIdentitas] = useState<IdentitasSekolahGuru>(muatIdentitas);
  const [masterList, setMasterList] = useState<DataMasterItem[]>(muatMaster);
  const [soalList, setSoalList] = useState<DataSoalItem[]>(muatSoal);

  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    typeof window !== 'undefined' && !isApp() && window.location.hash === '#donasi' ? 'donasi' : 'beranda'
  );
  const [cetakTab, setCetakTab] = useState<CetakTab>('naskah');
  const [currentSoalNo, setCurrentSoalNo] = useState<number>(1);
  const [isImporOpen, setIsImporOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const timerRef = useRef<number | undefined>(undefined);

  const identitasLengkap = Boolean(identitas.namaSekolah?.trim() && identitas.mataPelajaran?.trim() && identitas.penyusun?.trim());
  useToolEvents(activeTab, identitasLengkap && soalList.length > 0);

  const showNotification = (msg: string) => {
    setNotification(msg);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setNotification(null), 3000);
  };

  // Simpan otomatis ke browser (aman bila penyimpanan penuh, mis. banyak gambar)
  const isiKini = useRef({ identitas, masterList, soalList });
  isiKini.current = { identitas, masterList, soalList };
  const simpanSemua = () => {
    if (duaTab()?.ditahan('asesmen')) return;
    const k = isiKini.current;
    try {
      localStorage.setItem('kumer_identitas', JSON.stringify(k.identitas));
      localStorage.setItem('kumer_masterList', JSON.stringify(k.masterList));
      localStorage.setItem('kumer_soalList', JSON.stringify(k.soalList));
      duaTab()?.tersimpan('asesmen', JSON.stringify(k));
    } catch {
      showNotification('Penyimpanan browser penuh. Hapus gambar yang tidak perlu atau perkecil ukurannya.');
    }
  };
  useEffect(() => { duaTab()?.buka('asesmen', JSON.stringify(isiKini.current), simpanSemua); }, []);
  useEffect(() => { simpanSemua(); }, [identitas, masterList, soalList]);

  // Halaman donasi memakai riwayat browser: tombol/gestur kembali dari donasi menuju Beranda, bukan menutup situs.
  const tabTujuanRef = useRef<ActiveTab | null>(null);
  const URL_DASAR = () => window.location.pathname + window.location.search;

  // Tautan langsung (#donasi): sisipkan Beranda di bawahnya agar gestur kembali tidak keluar dari situs
  useEffect(() => {
    if (!isApp() && window.location.hash === '#donasi' && !window.history.state?.donasi) {
      window.history.replaceState(null, '', URL_DASAR());
      window.history.pushState({ donasi: true }, '', '#donasi');
    }
  }, []);

  // Pindah halaman selalu mulai dari atas
  const pindah = (tab: ActiveTab) => {
    if (tab === 'donasi') {
      if (activeTab !== 'donasi') window.history.pushState({ donasi: true }, '', '#donasi');
    } else if (activeTab === 'donasi' && window.history.state?.donasi) {
      // Keluar dari donasi = mundur satu langkah riwayat; tujuan diterapkan di handler popstate
      tabTujuanRef.current = tab;
      window.history.back();
      return;
    } else if (window.location.hash) {
      window.history.replaceState(null, '', URL_DASAR());
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  };

  // Gestur/tombol kembali dan perubahan #donasi di bilah alamat
  useEffect(() => {
    const onPop = () => {
      const tujuan = tabTujuanRef.current;
      tabTujuanRef.current = null;
      setActiveTab((prev) => {
        if (!isApp() && window.location.hash === '#donasi') return 'donasi';
        return tujuan ?? (prev === 'donasi' ? 'beranda' : prev);
      });
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Satu pintu untuk semua impor (Excel, Word, teks, JSON). Identitas digabung, sedangkan soal dan
  // Data Master dipasangkan lewat nomor soal supaya kisi-kisi tetap cocok dengan butirnya.
  const handleDataLoaded = (data: DataImpor, mode: ModeImpor = 'ganti') => {
    // Isian kosong di file tidak menghapus isian yang sudah ada di aplikasi
    const identitasBaru = Object.fromEntries(
      Object.entries(data.identitas || {}).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 0)
    ) as Partial<IdentitasSekolahGuru>;
    if (identitasBaru.logoUrl && !identitasBaru.logoUrl.startsWith('data:image/')) delete identitasBaru.logoUrl;

    let soalAkhir = soalList;
    let masterAkhir = masterList;

    if (data.soalList && data.soalList.length > 0) {
      const awal = mode === 'tambah' ? soalList.length : 0;
      const peta = new Map<number, number>();
      const soalBaru = data.soalList.map((item, i) => {
        peta.set(item.no, awal + i + 1);
        return { ...item, no: awal + i + 1 };
      });
      const soalBaruBersih = bersihkanDaftarMedia(soalBaru);
      soalAkhir = mode === 'tambah' ? [...soalList, ...soalBaruBersih] : soalBaruBersih;

      if (data.masterList && data.masterList.length > 0) {
        let sisa = awal + soalBaru.length;
        const masterBaru = data.masterList.map((m) => ({ ...m, no: peta.get(m.no) ?? ++sisa }));
        masterAkhir = (mode === 'tambah' ? [...masterList, ...masterBaru] : masterBaru).sort((a, b) => a.no - b.no);
      }
    } else if (data.masterList && data.masterList.length > 0) {
      if (mode === 'tambah') {
        const awal = masterList.length;
        masterAkhir = [...masterList, ...data.masterList.map((m, i) => ({ ...m, no: awal + i + 1 }))];
      } else {
        masterAkhir = [...data.masterList].sort((a, b) => a.no - b.no);
      }
    }

    // Bentuk Tes menentukan tombol tambah soal manual; bila belum dipilih, ambil dari soal yang masuk
    const identitasAkhir = { ...identitas, ...identitasBaru };
    if (!identitasAkhir.bentukTes && soalAkhir.length > 0) identitasAkhir.bentukTes = bentukTesDariSoal(soalAkhir);

    setIdentitas(identitasAkhir);
    setSoalList(soalAkhir);
    setMasterList(masterAkhir);
    showNotification('Data berhasil diimpor dan diterapkan.');
  };

  const handleUpdateMasterList = (list: DataMasterItem[]) => {
    setMasterList(list);
    showNotification('Data Master tersimpan.');
  };

  const handleUpdateSoalList = (list: DataSoalItem[]) => {
    setSoalList(list);
    showNotification('Data Soal tersimpan.');
  };

  const hapusNomor = (no: number) => {
    const soal = soalList.find((s) => s.no === no);
    const master = masterList.find((m) => m.no === no);
    const pesan =
      soal && master
        ? `Hapus soal No. ${no} beserta Data Master No. ${no}?\n\nKeduanya berpasangan di kartu soal dan kisi-kisi. Nomor sesudahnya bergeser bersama.`
        : `Hapus ${soal ? 'soal' : 'baris Data Master'} No. ${no}? Nomor sesudahnya bergeser.`;
    if (!window.confirm(pesan)) return false;
    const geser = <T extends { no: number }>(daftar: T[]): T[] =>
      daftar.filter((x) => x.no !== no).map((x) => (x.no > no ? { ...x, no: x.no - 1 } : x));
    setSoalList(geser(soalList));
    setMasterList(geser(masterList));
    setCurrentSoalNo(1);
    showNotification(soal && master ? `Soal dan Data Master No. ${no} dihapus.` : `No. ${no} dihapus.`);
    return true;
  };

  const handleReset = () => {
    const kosong = modeRuang();
    if (window.confirm(kosong ? 'Kosongkan identitas, Data Master, dan Data Soal? Data yang Anda isi akan hilang.' : 'Kosongkan identitas dan kembalikan Data Master & Data Soal ke contoh? Data yang Anda isi akan hilang.')) {
      setIdentitas(defaultIdentitas);
      setMasterList(kosong ? [] : defaultMasterList);
      setSoalList(kosong ? [] : defaultSoalList);
      setCurrentSoalNo(1);
      showNotification(kosong ? 'Semua data dikosongkan.' : 'Identitas dikosongkan, soal dikembalikan ke contoh.');
    }
  };

  return (
    <div className="min-h-screen bg-paper flex flex-col text-slate-900 font-sans antialiased">
      {/* Header: satu baris judul + dua aksi global, lalu navigasi (desktop) */}
      <header className="eh-top print:hidden">
        <div className="eh-nav">
          <a className="eh-brand" href="/" aria-label="Rutusdev Edu, beranda">
            <img className="eh-logo" src="/logo-rutusdev-edu.png" width={641} height={104} alt="Rutusdev Edu" />
            <img className="eh-mark" src="/logo-mark.svg" width={28} height={28} alt="" />
          </a>
          <button type="button" onClick={() => pindah('beranda')} className="eh-app text-left" aria-label="Assessment Studio, ke Beranda">
            <b>Assessment Studio</b>
            <small>Kisi-kisi dan kartu soal</small>
          </button>
          <a className="eh-tier eh-free" href="/akun/?next=%2Ftools%2Fassessment-studio%2F" title="Versi Free mandiri. Lihat paket PRO terintegrasi" aria-label="Versi Free. Lihat paket PRO">FREE</a>
          <span className="eh-sp" aria-hidden="true" />
          <div className="eh-acts">
            <button type="button" onClick={() => setIsImporOpen(true)} className="eh-btn eh-pri" aria-label="Impor/Ekspor">
              <FileSpreadsheet aria-hidden="true" />
              <span className="eh-txt">Impor/Ekspor</span>
            </button>
            <button type="button" onClick={() => setIsAiOpen(true)} className="eh-btn" aria-label="Analitik">
              <Brain aria-hidden="true" className="text-[#0369A1]" />
              <span className="eh-txt">Analitik</span>
            </button>
            <a className="eh-btn eh-free eh-hide-sm" href="/apps/">Semua aplikasi</a>
          </div>
        </div>

        {/* Navigasi desktop/tablet */}
        <nav aria-label="Menu utama" className="edu-desk-nav hidden md:block mt-2">
          <div className="flex items-center gap-2 overflow-x-auto">
            {NAV.map((item) => {
              const Icon = item.icon;
              const aktif = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => pindah(item.id)}
                  aria-current={aktif ? 'page' : undefined}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-semibold transition-colors shrink-0 ${
                    aktif ? 'bg-[#080B14] border-[#080B14] text-white' : 'bg-white border-[#d3cdc5] text-neutral-800 hover:bg-[#f4f1ee]'
                  }`}
                >
                  {item.step ? (
                    <span
                      className={`w-5 h-5 rounded-full text-[11px] font-black flex items-center justify-center ${
                        aktif ? 'bg-white text-[#080B14]' : 'bg-[#f4f1ee] text-neutral-800'
                      }`}
                    >
                      {item.step}
                    </span>
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Notifikasi */}
      {notification && (
        <div
          role="status"
          className="edu-sub-toast print:hidden fixed z-50 left-3 right-3 bottom-20 md:bottom-5 md:left-auto md:right-5 md:max-w-sm bg-obsidian text-white px-4 py-3 rounded-xl shadow-xl border border-white/10 text-sm flex items-center gap-2.5"
        >
          <Check className="w-4 h-4 text-sky shrink-0" />
          <span className="font-semibold">{notification}</span>
        </div>
      )}

      {/* Konten */}
      <main className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-5 pb-28 md:pb-8 print:p-0 print:pb-0">
        {activeTab === 'beranda' && (
          <BerandaView
            identitas={identitas}
            masterList={masterList}
            soalList={soalList}
            onNavigate={pindah}
            onOpenImpor={() => setIsImporOpen(true)}
            onReset={handleReset}
          />
        )}
        {activeTab === 'identitas' && (
          <IdentitasGuruView
            identitas={identitas}
            onUpdateIdentitas={(u) => setIdentitas((prev) => ({ ...prev, ...u }))}
          />
        )}
        {activeTab === 'master' && (
          <DataMasterView masterList={masterList} onUpdateMasterList={handleUpdateMasterList} onHapusNomor={hapusNomor} />
        )}
        {activeTab === 'soal' && (
          <DataSoalView
            soalList={soalList}
            onUpdateSoalList={handleUpdateSoalList}
            onHapusNomor={hapusNomor}
            bentukTes={identitas.bentukTes}
            onOpenImpor={() => setIsImporOpen(true)}
            onNavigate={pindah}
          />
        )}
        {activeTab === 'donasi' && <DonasiView onBack={() => pindah('beranda')} />}
        {activeTab === 'cetak' && (
          <CetakView
            tab={cetakTab}
            onChangeTab={setCetakTab}
            identitas={identitas}
            masterList={masterList}
            soalList={soalList}
            currentSoalNo={currentSoalNo}
            onSelectSoalNo={setCurrentSoalNo}
          />
        )}
      </main>

      <AppFooter onOpenDonasi={() => pindah('donasi')} />

      {/* Navigasi bawah (ponsel) */}
      <nav
        aria-label="Menu utama"
        className="edu-sub-nav print:hidden md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-line shadow-[0_-2px_8px_rgba(0,0,0,0.06)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="grid grid-cols-5">
          {NAV.map((item) => {
            const Icon = item.icon;
            const aktif = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => pindah(item.id)}
                aria-current={aktif ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 min-h-16 text-[11px] font-bold ${
                  aktif ? 'text-blue-600 bg-blue-50 border-t-2 border-blue-600' : 'text-slate-600 border-t-2 border-transparent'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="leading-tight">{item.step ? `${item.step}. ${item.label}` : item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <IntegratedUploadModal
        isOpen={isImporOpen}
        onClose={() => setIsImporOpen(false)}
        identitas={identitas}
        masterList={masterList}
        soalList={soalList}
        onDataLoaded={handleDataLoaded}
      />

      <DeepLearningAnalyzerModal
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        masterList={masterList}
        soalList={soalList}
      />
    </div>
  );
}

export default App;
