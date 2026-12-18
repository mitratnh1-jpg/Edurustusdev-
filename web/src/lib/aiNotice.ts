import { isApp } from './appMode';

export const AI_NOTICE_KEY = 'edu.ai-notice';
export const AI_NOTICE_POINTS = [
  'Prompt yang Anda salin akan Anda tempel sendiri ke layanan AI pilihan Anda. Isinya diproses oleh layanan itu dan tunduk pada kebijakan privasinya.',
  'Jangan memasukkan kata sandi, nomor rekening, atau data pribadi murid (nama lengkap, NISN, kontak orang tua). Pakai inisial atau nomor absen.',
  'Jawaban AI bisa keliru. Periksa dan sesuaikan sebelum dipakai di kelas.',
  'Aplikasi ini tidak menyimpan prompt. Prompt hanya ada di papan klip perangkat Anda sampai tertimpa.',
];

let open: Promise<boolean> | null = null;

const seen = () => { try { return localStorage.getItem(AI_NOTICE_KEY) === '1'; } catch { return false; } };

export function aiNotice(): Promise<boolean> {
  if (!isApp() || seen() || typeof document === 'undefined') return Promise.resolve(true);
  if (open) return open;
  open = new Promise<boolean>(resolve => {
    const d = document, prev = d.activeElement as HTMLElement | null;
    const el = <K extends keyof HTMLElementTagNameMap>(t: K, css: Partial<CSSStyleDeclaration>, text?: string) => {
      const e = d.createElement(t); Object.assign(e.style, css); if (text) e.textContent = text; return e;
    };
    const wrap = el('div', { position: 'fixed', inset: '0', zIndex: '2147483000', background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px' });
    const card = el('div', { position: 'relative', width: '100%', maxWidth: '30rem', maxHeight: '92vh', overflowY: 'auto', background: '#fff', color: '#1f2937', borderRadius: '16px', padding: '20px', boxShadow: '0 10px 30px rgba(0,0,0,.25)', font: '15px/1.55 system-ui, sans-serif', boxSizing: 'border-box' });
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'ai-notice-title');
    const x = el('button', { position: 'absolute', right: '12px', top: '12px', width: '36px', height: '36px', borderRadius: '9999px', border: '0', background: '#dc2626', color: '#fff', fontSize: '20px', lineHeight: '36px', cursor: 'pointer' }, '×');
    x.type = 'button'; x.setAttribute('aria-label', 'Tutup');
    const h = el('h2', { margin: '0 44px 8px 0', fontSize: '18px', fontWeight: '600', color: '#0d0d0e' }, 'Sebelum memakai fitur AI');
    h.id = 'ai-notice-title';
    const ul = el('ul', { margin: '0', paddingLeft: '20px' });
    for (const t of AI_NOTICE_POINTS) ul.append(el('li', { margin: '6px 0', overflowWrap: 'anywhere' }, t));
    const ok = el('button', { marginTop: '16px', width: '100%', padding: '10px 16px', borderRadius: '12px', border: '0', background: '#0369A1', color: '#fff', fontWeight: '600', fontSize: '15px', cursor: 'pointer' }, 'Saya mengerti, lanjutkan');
    ok.type = 'button';
    card.append(x, h, ul, ok); wrap.append(card); d.body.append(wrap);
    const done = (v: boolean) => {
      if (v) { try { localStorage.setItem(AI_NOTICE_KEY, '1'); } catch { void 0; } }
      d.removeEventListener('keydown', key, true); wrap.remove(); open = null; prev?.focus?.(); resolve(v);
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); done(false); } };
    d.addEventListener('keydown', key, true);
    x.onclick = () => done(false); ok.onclick = () => done(true);
    wrap.onclick = e => { if (e.target === wrap) done(false); };
    ok.focus();
  });
  return open;
}
