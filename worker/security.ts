// Header keamanan untuk SEMUA respons Worker (halaman SSR, API, media, aset). Pola dari Rutusmaps/worker/security.ts, disederhanakan:
// tidak ada embed pihak ketiga, tidak ada <style>/style= inline di halaman publik, sehingga style-src tanpa 'unsafe-inline'.
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://static.cloudflareinsights.com",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-src 'none'", "worker-src 'none'", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'", "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');
// Halaman Kontak memuat widget Turnstile (skrip + iframe + verifikasi dari challenges.cloudflare.com). Hanya jalur ini yang dilonggarkan.
const TS = 'https://challenges.cloudflare.com';
const CONTACT_CSP = CSP.replace("script-src 'self'", `script-src 'self' ${TS}`).replace("frame-src 'none'", `frame-src ${TS}`).replace("connect-src 'self'", `connect-src 'self' ${TS}`);
const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
const PERMS = ['accelerometer', 'autoplay', 'bluetooth', 'camera', 'display-capture', 'geolocation', 'gyroscope', 'magnetometer', 'microphone', 'midi', 'payment', 'serial', 'usb', 'xr-spatial-tracking'].map(p => p + '=()').join(', ');

export function secure(r: Response, reportOnly: boolean, pathname: string): Response {
  if (r.status === 101) return r;
  const h = new Headers(r.headers);
  const isApi = /^\/api(\/|$)/i.test(pathname), isAdmin = /^\/admin(\/|$)/i.test(pathname);
  h.set(reportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy', isApi ? API_CSP : /^\/contact\/?$/i.test(pathname) ? CONTACT_CSP : CSP);
  h.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  h.set('Referrer-Policy', isApi || isAdmin ? 'no-referrer' : 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', PERMS);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('X-Permitted-Cross-Domain-Policies', 'none');
  if (isApi || isAdmin) {
    h.set('Cross-Origin-Resource-Policy', 'same-origin');
    h.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    if (isAdmin || !h.has('Cache-Control')) h.set('Cache-Control', 'no-store');
  }
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}
