import { createRoot } from 'react-dom/client';
import './index.css';
import '../perangkat-ajar/styles/rutus.css';

document.querySelectorAll<HTMLLinkElement>('link[data-async]').forEach((l) => { l.media = 'all'; });
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { pasangFokusDialog } from '../lib/fokusDialog';
import { muatVersiBaru } from '../lib/versiBaru';

pasangFokusDialog();

const root = createRoot(document.getElementById('root')!);

if (new URLSearchParams(window.location.search).has('p')) {
  import('./components/TautanDitutup').then(({ TautanDitutup }) => {
    root.render(<TautanDitutup />);
  });
} else {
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
    void muatVersiBaru();
  });
}
