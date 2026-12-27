import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './ErrorBoundary';
import './index.css';
import '../perangkat-ajar/styles/app.css';
import '../perangkat-ajar/styles/rutus.css';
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
