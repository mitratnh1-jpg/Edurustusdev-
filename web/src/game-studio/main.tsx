import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { isApp } from '../lib/appMode';

const root = document.getElementById('root');
if (isApp()) {
  try { window.top!.location.replace('/akun/#ruang'); } catch { location.replace('/akun/#ruang'); }
} else if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
