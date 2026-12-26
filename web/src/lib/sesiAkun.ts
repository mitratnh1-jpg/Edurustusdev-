import type { SupabaseClient } from '@supabase/supabase-js';

export const SESI_TERTUNDA = 'Server sedang ramai atau internet terputus. Anda belum keluar. Tunggu sebentar, halaman ini terbuka sendiri tanpa perlu masuk lagi.';

const PERPANJANG = '/auth/v1/token?grant_type=refresh_token';
export const jagaSesi = (asal: typeof fetch): typeof fetch => async (url, opsi) => {
  const r = await asal(url, opsi);
  if (r.status !== 429 || !(url instanceof Request ? url.url : String(url)).includes(PERPANJANG)) return r;
  await new Promise(lanjut => setTimeout(lanjut, 1500 + Math.random() * 2500));
  return new Response(JSON.stringify({ error_code: 'over_request_rate_limit', msg: 'Request rate limit reached' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
};

const BERAKHIR = ['refresh_token_not_found', 'session_not_found', 'session_expired', 'user_not_found', 'user_banned'];

export async function periksaSesi(klien: SupabaseClient): Promise<boolean> {
  const { data } = await klien.auth.getSession();
  if (!data.session) return false;
  const r = await klien.auth.refreshSession();
  if (r.data.session) return true;
  const galat = r.error as { code?: string; name?: string } | null;
  if (galat && BERAKHIR.includes(galat.code || '')) await klien.auth.signOut({ scope: 'local' }).catch(() => undefined);
  else if (galat?.name === 'AuthSessionMissingError') await klien.auth.getUser().catch(() => undefined);
  return false;
}
