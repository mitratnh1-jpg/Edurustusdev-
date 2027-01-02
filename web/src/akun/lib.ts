import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isApp } from '../lib/appMode';
import { jagaSesi, periksaSesi } from '../lib/sesiAkun';

type Cfg = { apiUrl?: string; publishableKey?: string; anonKey?: string; turnstileSiteKey?: string; googleClientId?: string };
declare global { interface Window { SADIRA_PRO_CONFIG?: Cfg } }

const cfg: Cfg = window.SADIRA_PRO_CONFIG || {};
const KEY = cfg.publishableKey || cfg.anonKey || '';
export const SITE_KEY = cfg.turnstileSiteKey || '';
export const GOOGLE_ID = /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(cfg.googleClientId || '') ? cfg.googleClientId as string : '';
export const configured = /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(cfg.apiUrl || '') && KEY.length > 20;
export const BANK = { name: 'Bank Mandiri', holder: 'HENDRA SETIAWAN', account: '1390021407238' };

let client: SupabaseClient | null = null;
export function db(): SupabaseClient {
  if (!client) client = createClient(cfg.apiUrl || 'https://placeholder.supabase.co', KEY || 'placeholder', { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, global: { fetch: jagaSesi((url, opsi) => fetch(url, opsi)) } });
  return client;
}

export const BLOKIR = 'Akun dengan email ini diblokir admin dan tidak bisa dipakai masuk. Bila menurut Anda keliru, hubungi admin Rutusdev Edu.';
export const RAMAI = 'Terlalu banyak yang masuk bersamaan dari jaringan ini. Tunggu sekitar 1 menit lalu coba lagi, atau pakai data seluler.';
export function friendly(msg: string): string {
  const m = (msg || '').toLowerCase();
  if (m.includes('captcha')) return 'Verifikasi keamanan gagal. Muat ulang verifikasi lalu coba lagi.';
  if (m.includes('banned') || m.includes('diblokir')) return BLOKIR;
  if (/email rate limit|only request this after/.test(m)) return 'Email terlalu sering diminta. Periksa kotak masuk dan folder spam, lalu coba lagi beberapa menit lagi.';
  if (/rate limit|too many requests/.test(m)) return RAMAI;
  if (/^\{\}$|^http 5\d\d|timed out|timeout|gateway|service unavailable/.test(m)) return 'Server sedang sibuk. Tunggu sebentar lalu coba lagi.';
  if (/database error (saving new|updating) user|error (confirming|updating) user/.test(m)) return 'Email ini tidak bisa dipakai. Bila Anda sudah punya akun dengan email yang sama dalam penulisan lain (beda titik atau tanda +), masuk dengan akun itu. Bila belum, hubungi admin Rutusdev Edu.';
  if (m.includes('invalid login')) return 'Email atau kata sandi salah.';
  if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk Anda.';
  if (m.includes('already registered')) return 'Email sudah terdaftar. Silakan masuk.';
  if (m.includes('jwt') || m.includes('silakan masuk')) return 'Sesi berakhir. Silakan masuk lagi.';
  if (m.includes('failed to fetch') || m.includes('network')) return 'Tidak dapat terhubung. Periksa koneksi internet.';
  if (msg && msg.length <= 180 && !m.includes('function') && !m.includes('relation')) return msg;
  return 'Terjadi kendala. Coba lagi beberapa saat.';
}

export async function rpc<T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  let { data, error, status } = await db().rpc(name, args);
  if (status === 401 && await periksaSesi(db())) ({ data, error } = await db().rpc(name, args));
  if (error) throw new Error(friendly(error.message));
  return data as T;
}

export async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const kirim = async () => {
    const { data } = await db().auth.getSession();
    return fetch('/api/edu/' + path, { ...init, headers: { ...(init.headers as Record<string, string> || {}), Authorization: 'Bearer ' + (data.session?.access_token || '') } });
  };
  let r = await kirim();
  if (r.status === 401 && await periksaSesi(db())) r = await kirim();
  if (!r.ok) {
    let d: any = null; try { d = await r.json(); } catch { d = null; }
    throw new Error(d?.detail || 'Permintaan gagal (' + r.status + ').');
  }
  return r;
}
export const daysLeft = (iso?: string | null) => iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5)) : Infinity;

const IMG_MAX_IN = 8 * 1024 * 1024, IMG_SIDE = 1600, IMG_OUT = 750 * 1024;
export async function compressImage(f: File): Promise<File> {
  if (!/^image\/(png|jpeg|webp)$/.test(f.type)) {
    if (f.type === 'image/gif' && f.size > IMG_OUT) throw new Error('GIF maksimal 750 KB. Kecilkan dulu atau pakai PNG/JPG.');
    return f;
  }
  if (f.size > IMG_MAX_IN) throw new Error('Foto maksimal 8 MB sebelum dikompres.');
  const bmp = await createImageBitmap(f).catch(() => { throw new Error('Gambar tidak bisa dibaca.'); });
  const k = Math.min(1, IMG_SIDE / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); if (!g) return f;
  if (f.type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
  g.drawImage(bmp, 0, 0, w, h); bmp.close?.();
  const enc = (t: string, q: number) => new Promise<Blob | null>(r => c.toBlob(r, t, q));
  let b = await enc('image/webp', 0.78);
  if (!b || b.type !== 'image/webp') b = await enc('image/jpeg', 0.78);
  for (let q = 0.68; b && b.size > IMG_OUT && q >= 0.4; q -= 0.14) b = await enc(b.type, q);
  if (!b || b.size > IMG_OUT) throw new Error('Gambar masih di atas 750 KB setelah dikompres. Potong atau kecilkan dulu.');
  if (k === 1 && b.size >= f.size && f.size <= IMG_OUT && f.type !== 'image/jpeg') return f;
  const ext = b.type === 'image/webp' ? '.webp' : '.jpg';
  return new File([b], f.name.replace(/\.[a-z0-9]+$/i, '') + ext, { type: b.type });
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
  'quiz-studio': 'Quiz Studio', 'worksheet-studio': 'Worksheet Studio', 'game-studio': 'Game Studio',
};

export type EntItem = { plan: string; name: string; kind: 'bundle' | 'app'; features: string[]; ends_at: string; provisional: boolean };
export type Ent = { status: 'active' | 'grace' | 'none'; plan?: string | null; plan_name?: string; features: string[]; docs_limit: number; storage_mb: number; submissions_month: number; valid_until?: string; grace_until?: string; provisional?: boolean; suspended?: boolean; blocked?: boolean; delete_at?: string; items?: EntItem[]; trial?: boolean; trial_students?: number; trial_pending?: boolean; minta_sekolah?: boolean; trial_rejected?: boolean; students_cap?: number | null };
export type Plan = { code: string; name: string; kind: 'bundle' | 'app'; seats: number; monthly_price: number; quarter_price?: number; semester_price: number; year_price: number; year_first_price?: number; year_discount_months?: number; year_discount_once?: boolean; features: string[]; docs_limit: number; storage_mb: number; submissions_month: number; students_cap?: number | null };
export type Period = 'quarter' | 'semester' | 'year';
export type OrderItem = { plan: string; name: string; period: Period | 'month'; months: number; amount: number; discount?: number; school_id: string | null; school_name: string | null };
export type Order = { order_id: string; reference: string; items: OrderItem[]; base_amount: number; unique_code: number; total_amount: number; status: string; sender_name: string | null; transfer_date: string | null; submitted_at: string | null; review_note: string | null; created_at: string; expires_at: string };
export type School = { school_id: string; name: string; capacity: number; seats: { email: string; owner: boolean }[]; invites: string[] };
export type Sadira = { status: 'active' | 'pending' | 'suspended' | 'admin' | 'none'; price: number };
export type Me = { email: string; entitlement: Ent; plans: Plan[]; orders: Order[]; schools: School[]; memberships: string[]; sadira?: Sadira; hadir_students?: number; trial?: Trial | null; year_discount_months?: number; sementara_habis?: boolean };
export type TrialCaps = { classes: number; attendance_sessions: number; journals: number; finances: number };
export type Trial = TrialCaps & { students_used: number; students_cap: number; caps: TrialCaps };
export const rapikanMe = (m: Me): Me => ({ ...m, plans: (m.plans || []).map(p => m.year_discount_months === undefined ? p : { ...p, year_first_price: p.year_price - p.monthly_price * m.year_discount_months }), orders: (m.orders || []).map(o => ({ ...o, items: o.items || [] })) });
export const batasMurid = (p: Pick<Plan, 'features' | 'students_cap' | 'seats'>): string => {
  if (!p.features.includes('hadir')) return '';
  if (p.students_cap === null) return 'Kelas dan murid tanpa batas';
  if (!p.students_cap) return 'Kelas tanpa batas';
  return `Hingga ${p.students_cap} murid terdaftar${p.seats > 1 ? ' per guru' : ''}, kelas tanpa batas`;
};
export type Usage = { docs: number; doc_bytes: number; files: number; file_bytes: number; submissions_month: number; submissions_total?: number; month: string };
export type Cloud = { entitlement: Ent; usage: Usage };

export type AppDef = { slug: string; name: string; path: string; plan: string; desc: string };
export const APPS: AppDef[] = [
  { slug: 'hadir', name: 'Hadir', path: '/tools/hadir/', plan: 'hadir', desc: 'Kelas, daftar murid, presensi, jurnal mengajar, nilai, dan kas kelas' },
  { slug: 'lesson-planner', name: 'Lesson Planner', path: '/tools/lesson-planner/', plan: 'lesson', desc: 'ATP, modul ajar, slide materi, dan cetak perangkat ajar' },
  { slug: 'assessment-studio', name: 'Assessment Studio', path: '/tools/assessment-studio/', plan: 'assess', desc: 'Kisi-kisi, kartu soal, dan naskah asesmen siap cetak' },
  { slug: 'quiz-studio', name: 'Quiz Studio', path: '/tools/quiz-studio/', plan: 'quiz', desc: 'Kuis daring dengan penilaian di server' },
  { slug: 'worksheet-studio', name: 'Worksheet Studio', path: '/tools/worksheet-studio/', plan: 'worksheet', desc: 'Lembar kerja interaktif untuk murid' },
  { slug: 'learning-media-studio', name: 'Learning Media Studio', path: '/tools/learning-media-studio/', plan: 'media', desc: 'Slide dan media pembelajaran dengan nilai otomatis' },
  { slug: 'game-studio', name: 'Game Studio', path: '/tools/game-studio/', plan: 'guru', desc: 'Game belajar: Free semua game 2D (tautan murid), Paket PRO menambah game 3D dan Main Bersama Ekspedisi Nusantara' },
  { slug: 'sadira', name: 'SADIRA PRO', path: '/tools/sadira/pro/', plan: '', desc: 'Antrean pengambilan rapor terkelola, bayar per sesi' },
];
export const BRAND = 'Rutusdev Edu: Hadir Guru';
export const TAGLINE = 'Administrasi mengajar, lebih tertata.';
export const SERVICES: Record<string, string> = Object.fromEntries(APPS.map(a => [a.path, a.name]));
export const appByPath = (p: string) => APPS.find(a => a.path === p);
export const isPro = (e: Ent | undefined) => e?.status === 'active';
export const isTrial = (e: Ent | undefined) => isPro(e) && !!e?.trial;
const gameFeat = (f: string[]) => f.some(x => x === 'studio' || x.startsWith('game_studio_'));
const hasApp = (f: string[], slug: string) => slug === 'game-studio' ? gameFeat(f) : f.includes(slug);
export const canOpen = (e: Ent | undefined, a: AppDef) => isPro(e) && !(a.slug === 'game-studio' && isApp()) && (a.slug === 'sadira' || hasApp(e?.features || [], a.slug));
export function gameTierLabel(e: Ent | undefined): string {
  const f = isPro(e) ? e?.features || [] : [];
  if (f.includes('game_studio_class')) return 'Paket Game Class';
  if (f.includes('game_studio_solo')) return 'Paket Game Solo';
  if (e?.trial) return 'PRO Terbatas';
  if (f.includes('studio')) return 'Paket PRO';
  return 'Paket Free';
}
export function appStatus(e: Ent | undefined, a: AppDef): { on: boolean; until?: string; provisional?: boolean } {
  const it = (e?.items || []).filter(i => hasApp(i.features, a.slug) && new Date(i.ends_at).getTime() > Date.now()).sort((x, y) => +new Date(y.ends_at) - +new Date(x.ends_at))[0];
  return it ? { on: true, until: it.ends_at, provisional: it.provisional } : { on: false };
}
export function saveHint(e: Ent | undefined) {
  try {
    if (!isPro(e)) { localStorage.removeItem('edu.ruang'); window.dispatchEvent(new Event('edu-ruang')); return; }
    localStorage.setItem('edu.ruang', JSON.stringify({ apps: APPS.filter(a => canOpen(e, a)).map(a => a.slug), at: Date.now() }));
    window.dispatchEvent(new Event('edu-ruang'));
  } catch { return; }
}
export const clearHint = () => { try { localStorage.removeItem('edu.ruang'); window.dispatchEvent(new Event('edu-ruang')); } catch { return; } };

export type CartItem = { plan: string; period: Period; school_id?: string; school_name?: string };
const CART = 'edu.cart';
export function getCart(): CartItem[] {
  try { const v = JSON.parse(localStorage.getItem(CART) || '[]'); return Array.isArray(v) ? v.filter(x => x && typeof x.plan === 'string').slice(0, 10).map(x => PERIODS.some(p => p.id === x.period) ? x : { ...x, period: 'quarter' }) : []; } catch { return []; }
}
export function setCart(items: CartItem[]) {
  try { if (items.length) localStorage.setItem(CART, JSON.stringify(items.slice(0, 10))); else localStorage.removeItem(CART); } catch { return; }
  window.dispatchEvent(new Event('edu-cart'));
}
export const PERIODS: { id: Period; label: string; mult: number; months: number }[] = [
  { id: 'quarter', label: '3 bulan', mult: 3, months: 3 }, { id: 'semester', label: '6 bulan', mult: 6, months: 6 }, { id: 'year', label: '12 bulan', mult: 12, months: 12 },
];
export const priceOf = (p: Plan, per: Period) => (per === 'year' ? p.year_first_price || p.year_price : per === 'semester' ? p.semester_price : per === 'quarter' ? p.quarter_price : 0) || p.monthly_price * (PERIODS.find(x => x.id === per)?.mult || 1);
export const potonganTahun = (p: Plan, per: Period) => per === 'year' && p.year_first_price ? Math.max(0, p.year_price - p.year_first_price) : 0;
export const ketTahunan = (plans: Plan[], me?: Me | null): string => {
  const n = plans[0]?.year_discount_months || 0, sekali = plans[0]?.year_discount_once;
  if (!n) return 'Harga 12 bulan sama dengan 12 kali harga bulanan.';
  if (me && !me.year_discount_months) return 'Harga 12 bulan sama dengan 12 kali harga bulanan. Potongan pembayaran tahunan untuk akun ini sudah dipakai.';
  return `Pembayaran 12 bulan dipotong ${n} kali harga bulanan${sekali ? ', berlaku satu kali untuk setiap akun' : ''}.`;
};
export function saving(plans: Plan[], cart: CartItem[]): { bundle: Plan; apps: Plan[]; diff: number } | null {
  const inCart = cart.map(i => plans.find(x => x.code === i.plan)).filter((x): x is Plan => !!x);
  if (inCart.some(x => x.kind === 'bundle')) return null;
  const apps = inCart.filter(x => x.kind === 'app');
  if (apps.length < 2) return null;
  const sum = apps.reduce((n, x) => n + x.monthly_price, 0);
  const fit = plans.filter(b => b.kind === 'bundle' && b.seats === 1 && apps.every(a => a.features.every(f => b.features.includes(f)))).sort((a, b) => a.monthly_price - b.monthly_price)[0];
  return fit && fit.monthly_price - sum <= 10000 ? { bundle: fit, apps, diff: sum - fit.monthly_price } : null;
}
export function addToCart(plans: Plan[], code: string): string {
  const p = plans.find(x => x.code === code); if (!p) return 'Paket tidak ditemukan.';
  let cart = getCart();
  if (cart.some(i => i.plan === code)) return `${p.name} sudah ada di keranjang.`;
  const bundles = cart.map(i => plans.find(x => x.code === i.plan)).filter((x): x is Plan => !!x && x.kind === 'bundle');
  if (p.kind === 'app' && bundles.some(b => p.features.every(f => b.features.includes(f)))) return `${p.name} sudah termasuk dalam Paket PRO Terintegrasi di keranjang.`;
  let note = '';
  if (p.kind === 'bundle') {
    const before = cart.length;
    cart = cart.filter(i => { const x = plans.find(y => y.code === i.plan); return !(x && x.kind === 'app' && x.features.every(f => p.features.includes(f))); });
    if (cart.length < before) note = ' Lisensi aplikasi yang sudah termasuk dihapus dari keranjang.';
    if (p.seats > 1) cart = cart.filter(i => (plans.find(y => y.code === i.plan)?.seats || 1) === 1);
  }
  if (cart.length >= 10) return 'Keranjang maksimal 10 paket.';
  setCart([...cart, { plan: code, period: p.kind === 'app' ? 'quarter' : 'semester' }]);
  return `${p.name} masuk keranjang.` + note;
}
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
  if (!/^[a-z0-9]{3,20}$/.test(f.pick)) f.pick = '';
  saveFlow(f);
  return f;
}
export function saveFlow(f: Flow) {
  try { if (f.next || f.pick) sessionStorage.setItem(FLOW, JSON.stringify(f)); else sessionStorage.removeItem(FLOW); } catch { return; }
}
export type Catalog = { plans: Plan[]; sadira_price: number };
export async function catalog(): Promise<Catalog> {
  const r = await fetch('/api/edu/plans');
  if (!r.ok) throw new Error('Daftar paket belum bisa dimuat. Coba lagi.');
  const d = await r.json();
  if (!Array.isArray(d?.plans)) throw new Error('Daftar paket belum bisa dimuat. Coba lagi.');
  return d;
}
