import { createRoot } from 'react-dom/client';
import './index.css';
import '../perangkat-ajar/styles/rutus.css';

document.querySelectorAll<HTMLLinkElement>('link[data-async]').forEach((l) => { l.media = 'all'; });
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { KerangkaAplikasi } from './components/common/Kerangka';
import { GagalMuat } from './components/common/GagalMuat';
import { pasangFokusDialog } from '../lib/fokusDialog';
import { muatVersiBaru } from '../lib/versiBaru';

pasangFokusDialog();

const root = createRoot(document.getElementById('root')!);

if (new URLSearchParams(window.location.search).has('p')) {
  import('./components/TautanDitutup').then(({ TautanDitutup }) => {
    root.render(<TautanDitutup />);
  });
} else {
  root.render(<KerangkaAplikasi />);
  Promise.all([
    import('./App.tsx'),
    import('./contexts/AuthContext'),
    import('./contexts/QueryProvider'),
    import('./contexts/ToastContext'),
  ]).then(
    ([{ default: App }, { AuthProvider }, { QueryProvider }, { ToastProvider }]) => {
      root.render(
        <AppErrorBoundary>
          <AuthProvider>
            <QueryProvider>
              <ToastProvider>
                <App />
              </ToastProvider>
            </QueryProvider>
          </AuthProvider>
        </AppErrorBoundary>
      );
    }
  ).catch((e) => {
    console.error('Hadir gagal dimuat', e);
    root.render(<main className="min-h-screen bg-[#fcfbfa] px-4"><GagalMuat judul="Hadir belum bisa dibuka" isi="Periksa koneksi internet, lalu muat ulang. Data Anda tidak berubah." label="Muat ulang" onCoba={() => window.location.reload()} /></main>);
    void muatVersiBaru();
  });
}
