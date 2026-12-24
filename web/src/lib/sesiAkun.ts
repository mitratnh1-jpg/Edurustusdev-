import type { SupabaseClient } from '@supabase/supabase-js';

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
