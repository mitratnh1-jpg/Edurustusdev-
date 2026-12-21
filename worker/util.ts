import { esc } from '../shared/md';
export { esc };
export interface Env {
  DB: D1Database; MEDIA: R2Bucket; ASSETS: Fetcher;
  ALLOWED_ORIGIN?: string; CF_ACCESS_TEAM_DOMAIN?: string; CF_ACCESS_AUD?: string; ADMIN_EMAILS?: string;
  CSP_REPORT_ONLY?: string; CF_BEACON_TOKEN?: string; DEV_ADMIN_EMAIL?: string;
  CF_ZONE_ID?: string; CF_API_TOKEN?: string; TURNSTILE_SITE_KEY?: string; TURNSTILE_SECRET?: string;
  SADIRA_DB_URL?: string; SADIRA_DB_SECRET?: string; SADIRA_PUBLIC_KEY?: string;
  RATE_LIMITER_PUBLIC?: RL; RATE_LIMITER_ADMIN?: RL; RATE_LIMITER_UPLOAD?: RL; RATE_LIMITER_EVENT?: RL; RATE_LIMITER_CONTACT?: RL; RATE_LIMITER_COLLECT?: RL; RATE_LIMITER_BOT?: RL; RATE_LIMITER_COLLECT_ALL?: RL; RATE_LIMITER_PULSE?: RL; RATE_LIMITER_GAME_TOKEN?: RL; RATE_LIMITER_GAME_ROOM?: RL; ATTEMPT_RETENTION_DAYS?: string;
  AI?: { run(model: string, input: unknown): Promise<unknown> }; BOT_MODEL?: string; BOT_DAILY?: string;
  PLAY_PACKAGE?: string; PLAY_SA_JSON?: string; PLAY_RTDN_TOKEN?: string;
  NOTIF_HUB?: DurableObjectNamespace; NOTIFY_SECRET?: string;
}
type RL = { limit(o: { key: string }): Promise<{ success: boolean }> };
export type Row = Record<string, any>;
export const json = (d: unknown, s = 200, h: Record<string, string> = {}) =>
  new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });
export const nowIso = () => new Date().toISOString();
export const uuid = () => crypto.randomUUID();
export const originOf = (env: Env, req: Request) => (env.ALLOWED_ORIGIN || new URL(req.url).origin).replace(/\/$/, '');
export const clip = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const likeEsc = (s: string) => s.replace(/[\\%_]/g, m => '\\' + m);
export const clientIp = (req: Request) => req.headers.get('CF-Connecting-IP') || 'unknown';
export const isLocal = (env: Env) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(env.ALLOWED_ORIGIN || '');
// Memecah daftar baris "a | b" menjadi pasangan; dipakai FAQ aplikasi.
export const lines = (s: string | null | undefined): string[] => (() => { const t = String(s ?? ''); return t.includes('\n') ? t : t.replace(/\\n/g, '\n'); })().split('\n').map(x => x.trim()).filter(Boolean);
export const fmtDate = (iso: string | null | undefined): string => {
  if (!iso) return ''; const d = new Date(iso); if (isNaN(+d)) return '';
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
};

export const PAGE_RE = /^(?:[1-9]\d{0,2}|1000)$/;
export const pageNum = (v: string | null): number | null => (v === null ? 1 : PAGE_RE.test(v) ? Number(v) : null);
