export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConnected: boolean;
  lastSynced: string;
}

const STORAGE_KEY_CONFIG = 'hndx_supabase_config_v1';

// Baca dari env (utama)
type CloudConfig = { apiUrl?: string; publishableKey?: string; anonKey?: string; turnstileSiteKey?: string };
const CLOUD: CloudConfig = (typeof window !== 'undefined' && (window as unknown as { SADIRA_PRO_CONFIG?: CloudConfig }).SADIRA_PRO_CONFIG) || {};

export const ENV_SUPABASE_URL =
  String(CLOUD.apiUrl || (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '').trim().replace(/\/+$/, '');
export const ENV_SUPABASE_ANON_KEY =
  String(CLOUD.publishableKey || CLOUD.anonKey || (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '').trim();
export const TURNSTILE_SITE_KEY =
  String(CLOUD.turnstileSiteKey || (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || '').trim();

/** true = production / ada env → tidak boleh diubah dari browser */
export const IS_CONFIG_LOCKED = Boolean(
  ENV_SUPABASE_URL.trim() && ENV_SUPABASE_ANON_KEY.trim()
);

export function getStoredSupabaseConfig(): SupabaseConfig {
  // Production: SELALU pakai env, abaikan localStorage
  if (IS_CONFIG_LOCKED) {
    return {
      url: ENV_SUPABASE_URL.trim(),
      anonKey: ENV_SUPABASE_ANON_KEY.trim(),
      isConnected: true,
      lastSynced: new Date().toISOString(),
    };
  }

  // Development / belum ada env: boleh pakai localStorage
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        url: parsed.url || ENV_SUPABASE_URL,
        anonKey: parsed.anonKey || ENV_SUPABASE_ANON_KEY,
        isConnected: Boolean(parsed.isConnected),
        lastSynced: parsed.lastSynced || '',
      };
    }
  } catch {
    // fallback
  }

  return {
    url: ENV_SUPABASE_URL,
    anonKey: ENV_SUPABASE_ANON_KEY,
    isConnected: false,
    lastSynced: '',
  };
}

export function saveStoredSupabaseConfig(cfg: SupabaseConfig) {
  // Production: tolak perubahan
  if (IS_CONFIG_LOCKED) {
    console.warn(
      '[supabaseService] Konfigurasi dikunci oleh environment variables. Perubahan diabaikan.'
    );
    return;
  }
  localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(cfg));
}

/**
 * Mengunduh seluruh data (kelas, murid, presensi, nilai, jurnal, keuangan)
 * sebagai satu berkas JSON ke perangkat pengguna.
 */
export function downloadJsonBackup(data: unknown, filename?: string): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const stamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || `backup-absenhndx-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Skema tabel + Row Level Security untuk Supabase (PostgreSQL).
 * Aman dijalankan berulang kali di Supabase SQL Editor.
 * Tabel tautan wali murid (public_shares) ada di berkas terpisah:
 * supabase_public_share.sql — jalankan SETELAH skema ini.
 */

