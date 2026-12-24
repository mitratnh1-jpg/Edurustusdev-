import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { useWorkspace } from './workflow/useWorkspace';
import { Stepper } from './workflow/Stepper';
import { NavContext } from './workflow/NavContext';
import { AppFooter } from './workflow/AppFooter';
import { isApp } from '../lib/appMode';
import { StepSkeleton } from './Skeleton';

// Kode tiap langkah dan jendela dimuat malas: halaman pertama hanya memuat kerangka + langkah aktif.
const AtpStep = lazy(() => import('./workflow/steps/AtpStep').then((m) => ({ default: m.AtpStep })));
const MateriStep = lazy(() => import('./workflow/steps/MateriStep').then((m) => ({ default: m.MateriStep })));
const RppStep = lazy(() => import('./workflow/steps/RppStep').then((m) => ({ default: m.RppStep })));
const CetakStep = lazy(() => import('./workflow/steps/CetakStep').then((m) => ({ default: m.CetakStep })));
const DonasiPage = lazy(() => import('./workflow/DonasiPage').then((m) => ({ default: m.DonasiPage })));
const WelcomeModal = lazy(() => import('./workflow/WelcomeModal').then((m) => ({ default: m.WelcomeModal })));
const SchoolIdentityModal = lazy(() => import('./rpp/components/SchoolIdentityModal').then((m) => ({ default: m.SchoolIdentityModal })));
const GuidelineModal = lazy(() => import('./rpp/components/GuidelineModal').then((m) => ({ default: m.GuidelineModal })));
const RppTableEditorModal = lazy(() => import('./rpp/components/RppTableEditorModal').then((m) => ({ default: m.RppTableEditorModal })));
import { bacaKonteksTemplate } from './rpp/utils/templateImpor';
const ExcelGuideAndAiPromptModal = lazy(() => import('./rpp/components/ExcelGuideAndAiPromptModal').then((m) => ({ default: m.ExcelGuideAndAiPromptModal })));

/** Saat peramban menganggur, unduh potongan langkah lain agar berpindah langkah terasa instan. */
const prefetchSteps = () => {
  void import('./workflow/steps/MateriStep');
  void import('./workflow/steps/RppStep');
  void import('./workflow/steps/CetakStep');
};
import type { WorkflowStep } from './workflow/types';
import { useToolEvents } from './events';

interface View {
  step: WorkflowStep;
  donasi: boolean;
  modal: boolean;
}

/** Kedalaman riwayat: beranda = 0; tiap lapisan (halaman langkah, donasi, jendela) menambah satu. */
const depthOf = (v: View): number => (v.step !== 'atp' ? 1 : 0) + (v.donasi ? 1 : 0) + (v.modal ? 1 : 0);

/** Alamat entri riwayat ke-i: hash #donasi hanya pada entri donasi dan lapisan di atasnya. */
const urlFor = (v: View, depth: number): string => {
  const base = window.location.pathname + window.location.search;
  if (!v.donasi) return base;
  const donasiDepth = v.step !== 'atp' ? 2 : 1;
  return depth >= donasiDepth ? base + '#donasi' : base;
};

/**
 * Perangkat Ajar Terpadu — satu aplikasi dengan alur ATP → Materi → RPP → Cetak.
 * Seluruh state hidup di useWorkspace; tiap langkah hanya menampilkan dan mengubahnya.
 */
export default function App() {
  const ws = useWorkspace();
  useToolEvents(ws.step, ws.units.length);
  useEffect(() => {
    if (!bacaKonteksTemplate()) return;
    ws.dismissWelcome();
    ws.setIsExcelGuideModalOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(prefetchSteps, { timeout: 4000 }); else setTimeout(prefetchSteps, 2500);
  }, []);
  const ADA_DONASI = () => typeof window !== 'undefined' && !isApp() && window.location.hash === '#donasi';
  const [showDonasi, setShowDonasi] = useState(ADA_DONASI);

  const adaModal =
    ws.isIdentityModalOpen ||
    ws.isGuidelineModalOpen ||
    ws.isRppEditorOpen ||
    ws.isExcelGuideModalOpen;

  /**
   * Riwayat peramban dibuat berlapis supaya gestur geser/tombol kembali tidak menutup aplikasi:
   *   beranda (Langkah 1) ← halaman langkah lain ← halaman donasi ← jendela (modal)
   * Kembali melepas lapisan teratas; dari Langkah 2–4 atau donasi mendarat di beranda.
   * Perubahan tampilan lewat klik hanya mengubah state; efek di bawah menyamakan riwayatnya.
   */
  const view: View = { step: ws.step, donasi: showDonasi, modal: adaModal };
  const viewRef = useRef<View>(view);
  viewRef.current = view;
  const depthRef = useRef(0);
  const mulai = useRef(false);

  const bukaDonasi = () => {
    setShowDonasi(true);
    window.scrollTo({ top: 0 });
  };
  const tutupDonasi = () => {
    setShowDonasi(false);
    window.scrollTo({ top: 0 });
  };

  // Awal: tandai entri saat ini sebagai beranda (atau lanjutkan bila halaman dimuat ulang di tengah riwayat)
  useEffect(() => {
    const st = window.history.state;
    if (st && st.pa === 1 && typeof st.depth === 'number') {
      depthRef.current = st.depth;
    } else {
      window.history.replaceState({ pa: 1, depth: 0 }, '', window.location.pathname + window.location.search);
      depthRef.current = 0;
    }
    mulai.current = true;

    const onPop = (e: PopStateEvent) => {
      const cur = viewRef.current;
      const st2 = e.state;
      if (!st2 || st2.pa !== 1 || typeof st2.depth !== 'number') {
        // Perubahan hash manual atau entri luar: ikuti hash, lalu selaraskan riwayat
        const donasi = ADA_DONASI();
        setShowDonasi(donasi);
        const next: View = { step: cur.step, donasi, modal: false };
        closeAllModals();
        depthRef.current = depthOf(next);
        window.history.replaceState({ pa: 1, depth: depthRef.current }, '', urlFor(next, depthRef.current));
        return;
      }
      depthRef.current = st2.depth;
      let { step, donasi, modal } = cur;
      let d = depthOf(cur);
      while (d > st2.depth) {
        if (modal) modal = false;
        else if (donasi) donasi = false;
        else if (step !== 'atp') step = 'atp';
        else break;
        d--;
      }
      if (!modal && cur.modal) closeAllModals();
      if (donasi !== cur.donasi) setShowDonasi(donasi);
      if (step !== cur.step) ws.goToStep(step);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closeAllModals = () => {
    ws.setIsIdentityModalOpen(false);
    ws.setIsGuidelineModalOpen(false);
    ws.setIsRppEditorOpen(false);
    ws.setIsExcelGuideModalOpen(false);
  };

  // Samakan riwayat dengan tampilan: dorong entri baru saat masuk lapisan, mundur saat lapisan ditutup
  useEffect(() => {
    if (!mulai.current) return;
    const want = depthOf(view);
    const have = depthRef.current;
    if (want > have) {
      for (let i = have + 1; i <= want; i++) {
        window.history.pushState({ pa: 1, depth: i }, '', urlFor(view, i));
      }
      depthRef.current = want;
    } else if (want < have) {
      depthRef.current = want;
      window.history.go(want - have);
    } else {
      window.history.replaceState({ pa: 1, depth: want }, '', urlFor(view, want));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ws.step, showDonasi, adaModal]);

  return (
    <NavContext.Provider value={{ ws, onBeforeNavigate: tutupDonasi }}>
    <div className="rt-skin min-h-screen bg-[#fcfbfa] text-neutral-900 flex flex-col">
      {/* Notifikasi */}
      {ws.notification && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-4 z-[60] max-w-[min(28rem,calc(100vw-2rem))] bg-[#080B14] text-white border border-[#2c2c32] px-4 py-3 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,.25)] text-xs font-medium flex items-center gap-2 no-print"
        >
          <Check className="w-4 h-4 text-[#38BDF8] shrink-0" />
          <span>{ws.notification}</span>
          {ws.urungkan && (
            <button type="button" onClick={ws.urungkan} className="shrink-0 min-h-[36px] rounded-lg border border-white/60 px-3 font-bold text-white hover:bg-white/10">
              Urungkan
            </button>
          )}
        </div>
      )}

      <Stepper ws={ws} onBeforeNavigate={tutupDonasi} />

      <Suspense fallback={<StepSkeleton />}>
        {showDonasi ? (
          <DonasiPage onBack={tutupDonasi} />
        ) : (
          <>
            {ws.step === 'atp' && <AtpStep ws={ws} />}
            {ws.step === 'materi' && <MateriStep ws={ws} />}
            {ws.step === 'rpp' && <RppStep ws={ws} />}
            {ws.step === 'cetak' && <CetakStep ws={ws} />}
          </>
        )}
      </Suspense>

      <AppFooter onOpenDonasi={bukaDonasi} />

      {/* Jendela dimuat malas dan hanya dipasang saat dibuka */}
      <Suspense fallback={null}>
        {/* Pemakaian pertama (aplikasi kosong): arahkan guru mengisi identitas */}
        {ws.showWelcome && (
          <WelcomeModal
            isOpen={ws.showWelcome}
            onManual={() => {
              ws.dismissWelcome();
              ws.setIsIdentityModalOpen(true);
            }}
            onSkip={ws.dismissWelcome}
          />
        )}
        {ws.isIdentityModalOpen && (
          <SchoolIdentityModal
            isOpen={ws.isIdentityModalOpen}
            onClose={() => ws.setIsIdentityModalOpen(false)}
            identity={ws.identity}
            onSave={(u) => ws.handleSaveIdentity(u, true)}
            onClear={ws.handleClearIdentity}
          />
        )}
        {ws.isGuidelineModalOpen && <GuidelineModal isOpen={ws.isGuidelineModalOpen} onClose={() => ws.setIsGuidelineModalOpen(false)} />}
        {ws.isRppEditorOpen && (
          <RppTableEditorModal
            isOpen={ws.isRppEditorOpen}
            onClose={() => ws.setIsRppEditorOpen(false)}
            modulList={ws.currentModulAjarList}
            selectedModulIndex={ws.safeModulIndex}
            onSaveModul={ws.handleSaveModulFromEditor}
            identity={ws.identity}
            initialTab={ws.rppEditorInitialTab}
          />
        )}
        {ws.isExcelGuideModalOpen && (
          <ExcelGuideAndAiPromptModal
            isOpen={ws.isExcelGuideModalOpen}
            onClose={() => ws.setIsExcelGuideModalOpen(false)}
            identity={ws.identity}
            initialTab="prompt"
          />
        )}
      </Suspense>
    </div>
    </NavContext.Provider>
  );
}
