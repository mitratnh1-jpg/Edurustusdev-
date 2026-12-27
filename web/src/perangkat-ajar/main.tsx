import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './ErrorBoundary.tsx';
import './index.css';
import './styles/app.css';
import './styles/rutus.css';
import './styles/templat-cetak.css';
import { pasangFokusDialog } from '../lib/fokusDialog';
import { setelahCloud } from '../lib/setelahCloud';

pasangFokusDialog();

// Font non-blokir (lihat index.html): diaktifkan setelah skrip siap.
document.querySelectorAll<HTMLLinkElement>('link[data-async]').forEach((l) => { l.media = 'all'; });

setelahCloud(() => createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
));
