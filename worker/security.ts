// Header keamanan untuk SEMUA respons Worker (halaman SSR, API, media, aset). Pola dari Rutusmaps/worker/security.ts, disederhanakan:
// embed pihak ketiga hanya video YouTube/Vimeo pada halaman yang memuatnya (lihat docs/EDITOR-KONTEN.md), tidak ada <style>/style= inline di halaman publik, sehingga style-src tanpa 'unsafe-inline'.
import { VIDEO_FRAME_HOSTS } from '../shared/md';
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://static.cloudflareinsights.com",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-src 'none'", "worker-src 'none'", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'", "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');
// Halaman Kontak memuat widget Turnstile (skrip + iframe + verifikasi dari challenges.cloudflare.com). Hanya jalur ini yang dilonggarkan.
const TS = 'https://challenges.cloudflare.com';
const CONTACT_CSP = CSP.replace("script-src 'self'", `script-src 'self' ${TS}`).replace("frame-src 'none'", `frame-src ${TS}`).replace("connect-src 'self'", `connect-src 'self' ${TS}`);
// Halaman yang menayangkan iklan berskrip (AdSense/jaringan lain). Google tidak menerbitkan daftar domain dan menyarankan CSP ketat berbasis nonce
// + 'strict-dynamic' (https://support.google.com/adsense/answer/16283098). Dipakai HANYA pada halaman yang benar-benar memuat slot berskrip
// (Worker menandainya lewat header internal X-Rd-Ads, yang dihapus sebelum respons keluar). 'unsafe-inline' pada style dibutuhkan skrip iklan;
// 'unsafe-inline'/'unsafe-eval'/https:/http: pada script-src hanyalah cadangan peramban lama yang diabaikan bila nonce + strict-dynamic didukung.
const adsCsp = (nonce: string) => [
  "default-src 'self'",
  `script-src 'nonce-${nonce}' 'strict-dynamic' 'unsafe-inline' 'unsafe-eval' https: http:`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https:",
  'frame-src https:', "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'", "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');
const newNonce = () => { const b = new Uint8Array(16); crypto.getRandomValues(b); let t = ''; for (const x of b) t += String.fromCharCode(x); return btoa(t); };
const VIDEO_CSP = CSP.replace("frame-src 'none'", `frame-src ${VIDEO_FRAME_HOSTS}`);
const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
const PERMS = ['accelerometer', 'autoplay', 'bluetooth', 'camera', 'display-capture', 'geolocation', 'gyroscope', 'magnetometer', 'microphone', 'midi', 'payment', 'serial', 'usb', 'xr-spatial-tracking'].map(p => p + '=()').join(', ');

export async function secure(r: Response, reportOnly: boolean, pathname: string): Promise<Response> {
  if (r.status === 101) return r;
  const h = new Headers(r.headers);
  const wantAds = h.get('X-Rd-Ads') === '1'; h.delete('X-Rd-Ads'); // penanda internal dari renderPublic; tidak pernah keluar ke klien
  const wantVideo = h.get('X-Rd-Video') === '1'; h.delete('X-Rd-Video');
  const ownCsp = h.get('X-Rd-Csp'); h.delete('X-Rd-Csp');
  const dibingkai = h.get('X-Rd-Bingkai') === '1' && /^\/s\/[a-z0-9]+\/isi\/?$/.test(pathname); h.delete('X-Rd-Bingkai');
  const isApi = /^\/api(\/|$)/i.test(pathname), isAdmin = /^\/admin(\/|$)/i.test(pathname);
  const ads = wantAds && !isApi && !isAdmin, nonce = ads ? newNonce() : '';
  let body: BodyInit | null = r.body;
  if (ads && r.body) { body = (await r.text()).split('%%NONCE%%').join(nonce); h.delete('Content-Length'); } // HTML di-cache dengan penanda; nonce dibuat baru per respons
  h.set(reportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy', ownCsp && /^\/(s|api\/edu\/q)\//.test(pathname) ? ownCsp : isApi ? API_CSP : /^\/(contact|hapus-akun|lapor)\/?$/i.test(pathname) ? CONTACT_CSP : ads ? adsCsp(nonce) : wantVideo && !isAdmin ? VIDEO_CSP : CSP);
  h.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', dibingkai ? 'SAMEORIGIN' : 'DENY');
  h.set('Referrer-Policy', isApi || isAdmin || pathname.startsWith('/media/') ? 'no-referrer' : /^\/s\//.test(pathname) ? 'strict-origin' : 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', PERMS);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('X-Permitted-Cross-Domain-Policies', 'none');
  if (isApi || isAdmin) {
    if (!h.has('Cross-Origin-Resource-Policy')) h.set('Cross-Origin-Resource-Policy', 'same-origin');
    h.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    if (isAdmin || !h.has('Cache-Control')) h.set('Cache-Control', 'no-store');
  }
  return new Response(body, { status: r.status, statusText: r.statusText, headers: h });
}
