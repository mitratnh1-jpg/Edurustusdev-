export const APP_HOST = 'app.edu.rutusdev.com';
let cached: boolean | null = null;

export function isApp(): boolean {
  if (cached !== null) return cached;
  cached = false;
  try {
    const h = location.hostname;
    if (h === APP_HOST) cached = true;
    else if (h === 'localhost' || h === '127.0.0.1') {
      const q = new URLSearchParams(location.search).get('app');
      if (q === '1') sessionStorage.setItem('edu.app', '1');
      if (q === '0') sessionStorage.removeItem('edu.app');
      cached = sessionStorage.getItem('edu.app') === '1';
    }
  } catch { cached = false; }
  if (cached) document.documentElement.classList.add('edu-app');
  return cached;
}

export function cetakAndroid(): boolean {
  if (isApp()) return true;
  try {
    const ua = navigator.userAgent;
    return /Android/i.test(ua) || (/Linux/i.test(ua) && navigator.maxTouchPoints > 1 && matchMedia('(pointer: coarse)').matches);
  } catch { return false; }
}

const TANDA = 'edu.twa';
const RUJUKAN = /^android-app:\/\/com\.rutusdev\.edu\.hadir(?:\/|$)/;

export function dibukaDariTwa(): boolean {
  try {
    if (RUJUKAN.test(document.referrer)) sessionStorage.setItem(TANDA, '1');
    return sessionStorage.getItem(TANDA) === '1';
  } catch { return RUJUKAN.test(document.referrer); }
}

export const APP_NOTE = 'Akses mengikuti paket akun Anda.';

export function installApp(): void {
  if (!isApp()) return;
  dibukaDariTwa();
  const h = document.head;
  if (!h.querySelector('link[rel="manifest"]')) {
    const l = document.createElement('link'); l.rel = 'manifest'; l.href = '/manifest.webmanifest'; h.append(l);
    const m = document.createElement('meta'); m.name = 'theme-color'; m.content = '#0369A1'; h.append(m);
  }
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('/akun/sw.js', { scope: '/akun/' }).catch(() => undefined); }, { once: true });
  }
}
