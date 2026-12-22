import { PrintConfig } from '../types';

export const APP_LOGO_URL = '/logo-mark.svg';

/** Logo untuk header aplikasi (Navbar) — tampil polos, tanpa frame. */
export const HEADER_LOGO_URL = '/logo-mark.svg';

export const TUT_WURI_LOGO_URL = '/brand/kop/tut-wuri-handayani.png';

export const GARUDA_LOGO_URL = '/brand/kop/garuda.png';

export const SMK_LOGO_URL = '/brand/kop/smk-bermutu.png';

const logoLama = (v: string): string | null => {
  if (/wiki(pedia|media)\.org\/.*Logo_of_Ministry_of_Education_and_Culture/i.test(v)) return TUT_WURI_LOGO_URL;
  if (v.startsWith('data:image/svg+xml')) return v.includes('M50 15 L65 35') ? GARUDA_LOGO_URL : '';
  return null;
};

export const DEFAULT_PRINT_CONFIG: PrintConfig = {
  dinasHeader: '',
  dinasSubHeader: '',
  schoolName: '',
  unitSubHeader: '',
  address: '',
  phone: '',
  emailWeb: '',
  logoEmbedCode: TUT_WURI_LOGO_URL,
  logoPosition: 'right',
  showTutWuriLogo: true,
  principalName: '',
  principalNip: '',
  documentCity: '',
  customDateText: '',
  borderStyle: 'double',
  footerNote: '',
};

export const KOP_TEXT_FIELDS = [
  'dinasHeader',
  'dinasSubHeader',
  'schoolName',
  'unitSubHeader',
  'address',
  'phone',
  'emailWeb',
  'principalName',
  'principalNip',
  'documentCity',
  'customDateText',
  'footerNote',
] as const;

const LEGACY_DEFAULT_TEXT: Partial<Record<(typeof KOP_TEXT_FIELDS)[number], string[]>> = {
  dinasHeader: ['PEMERINTAH DAERAH PROVINSI • DINAS PENDIDIKAN'],
  dinasSubHeader: ['CABANG DINAS PENDIDIKAN WILAYAH SATUAN PENDIDIKAN'],
  schoolName: ['SEKOLAH MERDEKA INDONESIA', 'Sekolah Merdeka Indonesia'],
  unitSubHeader: ['SISTEM MANAJEMEN PRESENSI & ASESMEN KURIKULUM MERDEKA'],
  address: ['Jl. Merdeka Belajar No. 45, Kompleks Pendidikan Terpadu'],
  phone: ['Telp. (021) 7890123 / Fax. (021) 7890124'],
  emailWeb: ['info@sekolahmerdeka.sch.id • https://edu.rutusdev.com'],
  principalName: ['Drs. H. Mulyadi, M.Pd.'],
  principalNip: ['19680512 199403 1 004'],
  documentCity: ['Jakarta'],
  footerNote: ['Dokumen Sah Digital - Dicetak melalui Hadir Platform Manajemen Guru Kurikulum Merdeka'],
};

const stripLegacyDefaults = (config: PrintConfig): PrintConfig => {
  const next: PrintConfig = { ...config };
  KOP_TEXT_FIELDS.forEach((field) => {
    const legacy = LEGACY_DEFAULT_TEXT[field];
    if (legacy && legacy.includes(String(next[field] ?? '').trim())) next[field] = '';
  });
  return next;
};

export const clearKopText = (config: PrintConfig): PrintConfig => {
  const next: PrintConfig = { ...config };
  KOP_TEXT_FIELDS.forEach((field) => {
    next[field] = '';
  });
  return next;
};

export const kopKontak = (cfg: Pick<PrintConfig, 'phone' | 'emailWeb'>): string =>
  [cfg.phone, cfg.emailWeb].map((v) => (v || '').trim()).filter(Boolean).join(' • ');

export const titimangsa = (city: string, date: string): string =>
  [city, date].map((v) => (v || '').trim()).filter(Boolean).join(', ');

const STORAGE_KEY = 'hadir_print_config_v2';

export const getSavedPrintConfig = (defaultSchoolName?: string): PrintConfig => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Nilai logo lama (HTML/SVG embed) dinormalkan menjadi URL murni saat dimuat.
      return normalizePrintConfig(
        stripLegacyDefaults({
          ...DEFAULT_PRINT_CONFIG,
          ...parsed,
          schoolName: typeof parsed.schoolName === 'string' ? parsed.schoolName : defaultSchoolName || '',
        })
      );
    }
  } catch (err) {
    console.warn('Failed to parse saved print config:', err);
  }
  return {
    ...DEFAULT_PRINT_CONFIG,
    schoolName: defaultSchoolName || '',
  };
};

export const savePrintConfig = (config: PrintConfig): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizePrintConfig(config)));
  } catch (err) {
    console.warn('Failed to save print config to localStorage:', err);
  }
};

/**
 * Cleans image URL from quotes, Google Drive sharing links, Dropbox links, etc.
 */
export const cleanImageUrl = (url: string): string => {
  if (!url) return '';
  let cleaned = url.trim().replace(/^["']|["']$/g, '');

  // Google Drive sharing URL converter
  // Matches /file/d/FILE_ID or id=FILE_ID or open?id=FILE_ID
  const gdriveMatch = cleaned.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([a-zA-Z0-9_-]+)/i);
  if (gdriveMatch && gdriveMatch[1]) {
    return `https://drive.google.com/thumbnail?id=${gdriveMatch[1]}&sz=w1000`;
  }

  // Dropbox dl=0 to raw=1
  if (cleaned.includes('dropbox.com') && cleaned.includes('dl=0')) {
    return cleaned.replace('dl=0', 'raw=1');
  }

  return cleaned;
};

/**
 * Logo sekolah = URL GAMBAR SAJA.
 *
 * Input pengguna tidak pernah dirender sebagai HTML/SVG. Hasil parse hanya berupa
 * string URL yang selalu ditampilkan lewat <img src={content} />.
 *
 * Diterima  : https://..., http://..., path relatif berawalan "/" (bukan "//"),
 *             dan data:image raster hasil unggah.
 * Ditolak   : <svg>...</svg>, <iframe>, <embed>, markup lain, javascript:, data:
 *             buatan pengguna.
 * Kompatibel: HTML lama berisi <img src="https://..."> diambil URL-nya saja.
 */

const NO_LOGO = { type: 'none' as const, content: '' };
const RASTER_DATA_URI = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/;

const HTTP_URL_PATTERN = /^https?:\/\/[^\s"'<>]+$/i;
const RELATIVE_PATH_PATTERN = /^\/(?!\/)[^\s"'<>\\]*$/;
const IMG_TAG_SRC_PATTERN = /<img\b[^>]*?\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/i;
const ANY_HTTP_URL_PATTERN = /https?:\/\/[^\s"'<>()\]]+/i;

const isSafeHttpUrl = (url: string): boolean => {
  if (!HTTP_URL_PATTERN.test(url)) return false;
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

const toImageResult = (content: string): { type: 'img'; content: string } => ({
  type: 'img',
  content,
});

export const parseLogoEmbed = (
  embedCode: string
): { type: 'img' | 'none'; content: string } => {
  const input = (embedCode ?? '').trim();
  if (!input) return NO_LOGO;
  const lama = logoLama(input);
  if (lama !== null) return lama ? toImageResult(lama) : NO_LOGO;
  if (RASTER_DATA_URI.test(input) && input.length <= 60000) return toImageResult(input);

  // 2. Ada markup: ambil URL dari <img src="..."> saja; selain itu ditolak.
  if (input.includes('<') || input.includes('>')) {
    const match = IMG_TAG_SRC_PATTERN.exec(input);
    const src = (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim().replace(/&amp;/gi, '&');
    const cleaned = cleanImageUrl(src);
    return isSafeHttpUrl(cleaned) ? toImageResult(cleaned) : NO_LOGO;
  }

  // 3. URL polos: http(s) atau path relatif berawalan "/".
  const cleaned = cleanImageUrl(input);
  if (isSafeHttpUrl(cleaned) || RELATIVE_PATH_PATTERN.test(cleaned)) {
    return toImageResult(cleaned);
  }

  // 4. Teks lain yang memuat URL (mis. markdown ![alt](https://...)): ambil URL pertama.
  const anyUrl = ANY_HTTP_URL_PATTERN.exec(input);
  if (anyUrl) {
    const url = cleanImageUrl(anyUrl[0]);
    if (isSafeHttpUrl(url)) return toImageResult(url);
  }

  return NO_LOGO;
};

/** Nilai logo yang aman disimpan: URL murni, atau string kosong bila tidak valid. */
export const toLogoUrl = (input: string): string => {
  const parsed = parseLogoEmbed(input);
  return parsed.type === 'img' ? parsed.content : '';
};

/** Pastikan config selalu menyimpan logo sebagai URL (data lama berupa HTML/SVG dibersihkan). */
export const normalizePrintConfig = (config: PrintConfig): PrintConfig => ({
  ...config,
  logoEmbedCode: toLogoUrl(config.logoEmbedCode),
});
