import { createRoot } from 'react-dom/client';
import './index.css';
import '../perangkat-ajar/styles/rutus.css';
import App from './App';
import { installApp } from '../lib/appMode';
import { pasangFokusDialog } from '../lib/fokusDialog';

pasangFokusDialog();

installApp();

document.querySelectorAll<HTMLLinkElement>('link[data-async]').forEach((l) => { l.media = 'all'; });
createRoot(document.getElementById('root')!).render(<App />);
