import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './admin.css';
import App from './App';
import { pasangFokusDialog } from '../lib/fokusDialog';

pasangFokusDialog();

document.querySelectorAll<HTMLLinkElement>('link[data-async]').forEach((l) => { l.media = 'all'; });

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
