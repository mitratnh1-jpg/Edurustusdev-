import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getStoredSupabaseConfig } from '../services/supabaseService';
import { jagaSesi, periksaSesi } from '../../lib/sesiAkun';

const BATAS_KEEPALIVE = 12_000;
let ditutup = false;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => { ditutup = true; setTimeout(() => { ditutup = false; }, 3000); }, true);
  window.addEventListener('pagehide', () => { ditutup = true; }, true);
  window.addEventListener('pageshow', () => { ditutup = false; });
}
const kirim: typeof fetch = (url, opsi) =>
  typeof opsi?.body === 'string' && opsi.body.length < BATAS_KEEPALIVE && (ditutup || document.visibilityState === 'hidden')
    ? fetch(url, { ...opsi, keepalive: true }).catch(() => fetch(url, opsi))
    : fetch(url, opsi);

const JEDA_PERIKSA = 30_000;
let periksaTerakhir = 0;
const kirimTerjaga = jagaSesi(kirim);
const ambil: typeof fetch = async (url, opsi) => {
  const r = await kirimTerjaga(url, opsi);
  if (r.status === 401 && String(url).includes('/rest/v1/') && Date.now() - periksaTerakhir > JEDA_PERIKSA) {
    periksaTerakhir = Date.now();
    setTimeout(() => { if (cachedClient) periksaSesi(cachedClient).catch(() => undefined); }, 0);
  }
  return r;
};

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

/**
 * Returns a configured Supabase client instance.
 * Automatically updates if the stored URL or Anon Key changes.
 */
export function getSupabase(): SupabaseClient {
  const cfg = getStoredSupabaseConfig();
  const currentKey = `${cfg.url}:${cfg.anonKey}`;

  if (cachedClient && cachedConfigKey === currentKey) {
    return cachedClient;
  }

  // Ensure valid URL or fallback
  let validUrl = cfg.url?.trim() || '';
  if (!validUrl) {
    validUrl = 'https://placeholder-project.supabase.co';
  } else if (!validUrl.startsWith('https://')) {
    // Never permit plaintext Supabase connections in production.
    console.warn('[Supabase] URL HTTP ditolak; gunakan endpoint HTTPS.');
    validUrl = 'https://placeholder-project.supabase.co';
  }
  const validKey = cfg.anonKey?.trim() || 'placeholder-anon-key';

  try {
    cachedClient = createClient(validUrl, validKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      global: { fetch: ambil },
    });
    cachedConfigKey = currentKey;
  } catch (err) {
    console.warn('[Supabase] Failed to initialize client with current config:', err);
    // Fallback client to prevent crashing
    cachedClient = createClient('https://fallback.supabase.co', 'fallback-key');
    cachedConfigKey = 'fallback';
  }

  return cachedClient;
}

/**
 * Resets the cached Supabase client so next getSupabase() reinitializes
 */
export function resetSupabaseClient() {
  cachedClient = null;
  cachedConfigKey = '';
}

/**
 * Tests connection to the configured Supabase instance
 */
export async function testSupabaseConnection(): Promise<{ success: boolean; message: string }> {
  try {
    const client = getSupabase();
    // Test auth service reachability
    const { error } = await client.auth.getSession();
    if (error && !error.message.includes('Auth session missing')) {
      return { success: false, message: error.message };
    }

    // Try a lightweight query to test PostgreSQL connection
    const { error: dbError } = await client
      .from('classes')
      .select('id', { count: 'exact', head: true })
      .limit(1);

    if (dbError) {
      // Table might not exist yet if SQL hasn't been run, but Supabase API responded
      if (dbError.code === '42P01' || dbError.message.includes('relation "public.classes" does not exist')) {
        return {
          success: true,
          message: 'Terhubung, tetapi tabel Hadir belum dibuat. Hubungi admin.',
        };
      }
      return { success: false, message: `Database error: ${dbError.message}` };
    }

    return {
      success: true,
      message: 'Koneksi ke database cloud berhasil.',
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Gagal menghubungi database cloud.',
    };
  }
}

export const supabase = getSupabase();
