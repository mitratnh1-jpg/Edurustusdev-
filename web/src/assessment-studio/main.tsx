import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { pasangFokusDialog } from '../lib/fokusDialog';
import { setelahCloud } from '../lib/setelahCloud';

pasangFokusDialog();

// Font non-blokir (lihat index.html): diaktifkan setelah skrip siap, tanpa atribut onload (CSP melarang skrip inline).
document.querySelectorAll<HTMLLinkElement>('link[data-async]').forEach((l) => { l.media = 'all'; });

setelahCloud(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
));
