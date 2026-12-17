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

export const APP_NOTE = 'Kelola langganan di situs web.';
