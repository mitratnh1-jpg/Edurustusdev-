import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type Cfg = { apiUrl?: string; publishableKey?: string; anonKey?: string; turnstileSiteKey?: string };
declare global { interface Window { SADIRA_PRO_CONFIG?: Cfg } }

const cfg: Cfg = window.SADIRA_PRO_CONFIG || {};
const KEY = cfg.publishableKey || cfg.anonKey || '';
export const SITE_KEY = cfg.turnstileSiteKey || '';
export const configured = /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(cfg.apiUrl || '') && KEY.length > 20;
export const BANK = { name: 'Bank Mandiri', holder: 'HENDRA SETIAWAN', account: '1390021407238' };

let client: SupabaseClient | null = null;
export function db(): SupabaseClient {
  if (!client) client = createClient(cfg.apiUrl || 'https://placeholder.supabase.co', KEY || 'placeholder', { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}

export function friendly(msg: string): string {
  const m = (msg || '').toLowerCase();
  if (m.includes('captcha')) return 'Verifikasi keamanan gagal. Muat ulang verifikasi lalu coba lagi.';
  if (m.includes('invalid login')) return 'Email atau kata sandi salah.';
  if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk Anda.';
  if (m.includes('already registered')) return 'Email sudah terdaftar. Silakan masuk.';
  if (m.includes('jwt') || m.includes('silakan masuk')) return 'Sesi berakhir. Silakan masuk lagi.';
  if (m.includes('failed to fetch') || m.includes('network')) return 'Tidak dapat terhubung. Periksa koneksi internet.';
  if (msg && msg.length <= 180 && !m.includes('function') && !m.includes('relation')) return msg;
  return 'Terjadi kendala. Coba lagi beberapa saat.';
}

export async function rpc<T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  if (error) throw new Error(friendly(error.message));
  return data as T;
}

export async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const { data } = await db().auth.getSession();
  const t = data.session?.access_token || '';
  const r = await fetch('/api/edu/' + path, { ...init, headers: { ...(init.headers as Record<string, string> || {}), Authorization: 'Bearer ' + t } });
  if (!r.ok) {
    let d: any = null; try { d = await r.json(); } catch { d = null; }
    throw new Error(d?.detail || 'Permintaan gagal (' + r.status + ').');
  }
  return r;
}
export const apiJson = async <T = any>(path: string, init: RequestInit = {}): Promise<T> => (await api(path, init)).json();

export const rp = (n: number) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
export const tgl = (iso?: string | null) => iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }) : '-';
export const jam = (iso?: string | null) => iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-';
export const ukuran = (n: number) => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
export const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + '-' + Math.random().toString(36).slice(2));

export async function copy(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export const APP_NAMES: Record<string, string> = {
  'lesson-planner': 'Lesson Planner', 'assessment-studio': 'Assessment Studio', 'learning-media-studio': 'Learning Media Studio',
  'quiz-studio': 'Quiz Studio', 'worksheet-studio': 'Worksheet Studio',
};

export type Ent = { status: 'active' | 'grace' | 'none'; plan?: string | null; plan_name?: string; features: string[]; docs_limit: number; storage_mb: number; submissions_month: number; valid_until?: string; grace_until?: string };
export type Plan = { code: string; name: string; seats: number; monthly_price: number; semester_price: number; year_price: number; features: string[]; docs_limit: number; storage_mb: number; submissions_month: number };
export type Order = { order_id: string; reference: string; plan: string; period: 'semester' | 'year'; months: number; school_id: string | null; base_amount: number; unique_code: number; total_amount: number; status: string; sender_name: string | null; transfer_date: string | null; review_note: string | null; created_at: string; expires_at: string };
export type School = { school_id: string; name: string; capacity: number; seats: { email: string; owner: boolean }[]; invites: string[] };
export type Sadira = { status: 'active' | 'pending' | 'suspended' | 'admin' | 'none'; price: number };
export type Me = { email: string; entitlement: Ent; plans: Plan[]; orders: Order[]; schools: School[]; memberships: string[]; sadira?: Sadira };
export type Usage = { docs: number; doc_bytes: number; files: number; file_bytes: number; submissions_month: number; month: string };
export type Cloud = { entitlement: Ent; usage: Usage };

export const SERVICES: Record<string, string> = {
  '/tools/lesson-planner/': 'Lesson Planner', '/tools/quiz-studio/': 'Quiz Studio', '/tools/worksheet-studio/': 'Worksheet Studio',
  '/tools/assessment-studio/': 'Assessment Studio', '/tools/learning-media-studio/': 'Learning Media Studio', '/tools/hadir/': 'Hadir', '/tools/sadira/pro/': 'SADIRA PRO',
};
export const PICKS = ['studio', 'complete', 'school10', 'school30', 'sadira', 'hadir'];
export type Flow = { next: string; pick: string };
const FLOW = 'edu.flow';

export function readFlow(): Flow {
  const q = new URLSearchParams(window.location.search);
  let f: Flow = { next: '', pick: '' };
  try { f = { ...f, ...JSON.parse(sessionStorage.getItem(FLOW) || '{}') }; } catch { f = { next: '', pick: '' }; }
  if (q.has('next') || q.has('pilih')) {
    f = { next: q.get('next') || '', pick: q.get('pilih') || '' };
    q.delete('next'); q.delete('pilih');
    history.replaceState(null, '', window.location.pathname + (q.toString() ? '?' + q : '') + window.location.hash);
  }
  if (!SERVICES[f.next]) f.next = '';
  if (!PICKS.includes(f.pick)) f.pick = '';
  saveFlow(f);
  return f;
}
export function saveFlow(f: Flow) {
  try { if (f.next || f.pick) sessionStorage.setItem(FLOW, JSON.stringify(f)); else sessionStorage.removeItem(FLOW); } catch { return; }
}
export const needsPlan = (f: Flow) => !!f.pick && f.pick !== 'sadira' && f.pick !== 'hadir';
export type Catalog = { plans: Plan[]; sadira_price: number };
export async function catalog(): Promise<Catalog> {
  const r = await fetch('/api/edu/plans');
  if (!r.ok) throw new Error('Daftar paket belum bisa dimuat. Coba lagi.');
  return r.json();
}
