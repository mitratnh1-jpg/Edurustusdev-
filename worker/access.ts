/** Cloudflare Access JWT verification for the Rutusdev Edu admin API.
 * Fail closed: missing configuration, invalid signature, issuer, audience, expiry,
 * or a missing email always denies access. Authorization (ADMIN_EMAILS / tabel admin_users) dilakukan pemanggil.
 * VERSI DEBUG: setiap penolakan dicatat alasannya di log Worker (Observability → Logs).
 */
export type AccessClaims = {
  iss?: string; aud?: string | string[]; sub?: string; email?: string;
  iat?: number; nbf?: number; exp?: number;
};
type AccessJwk = JsonWebKey & { kid?: string; alg?: string; use?: string };
let jwksCache: { expires: number; keys: AccessJwk[] } | null = null;
let jwksPending: Promise<AccessJwk[]> | null = null;

const b64url = (s: string): Uint8Array => {
  const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
};
const decodeJson = <T>(s: string): T => JSON.parse(new TextDecoder().decode(b64url(s))) as T;
const normalizeTeam = (s: string) => s.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '').toLowerCase();

// DEBUG: catat alasan penolakan (tanpa mencetak JWT penuh), lalu tolak.
const deny = (why: string, detail?: unknown): null => {
  console.warn('Access ditolak:', why, detail === undefined ? '' : JSON.stringify(detail));
  return null;
};

async function getKeys(issuer: string): Promise<AccessJwk[]> {
  if (jwksCache && jwksCache.expires > Date.now()) return jwksCache.keys;
  if (jwksPending) return jwksPending;
  jwksPending = (async () => {
    const r = await fetch(`${issuer}/cdn-cgi/access/certs`, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(`Access JWKS HTTP ${r.status}`);
    const d = await r.json() as { keys?: AccessJwk[] };
    if (!Array.isArray(d.keys) || !d.keys.length) throw new Error('Access JWKS kosong');
    jwksCache = { keys: d.keys, expires: Date.now() + 60 * 60 * 1000 };
    return d.keys;
  })();
  try { return await jwksPending; } finally { jwksPending = null; }
}

export async function verifyAccessRequest(req: Request, env: {
  CF_ACCESS_TEAM_DOMAIN?: string; CF_ACCESS_AUD?: string;
}): Promise<{ claims: AccessClaims; email: string } | null> {
  const team = normalizeTeam(env.CF_ACCESS_TEAM_DOMAIN || '');
  const audExpected = new Set((env.CF_ACCESS_AUD || '').split(',').map(x => x.trim()).filter(Boolean));
  if (!team || !audExpected.size || /GANTI/i.test(team)) return deny('konfigurasi kosong/placeholder', { team, audCount: audExpected.size });
  const jwt = (req.headers.get('Cf-Access-Jwt-Assertion') || '').trim();
  if (!jwt || jwt.length > 8192) return deny('header Cf-Access-Jwt-Assertion tidak ada/terlalu besar', { path: new URL(req.url).pathname, host: new URL(req.url).host });
  const parts = jwt.split('.');
  if (parts.length !== 3) return deny('format JWT bukan 3 bagian');
  try {
    const header = decodeJson<{ alg?: string; kid?: string }>(parts[0]);
    const claims = decodeJson<AccessClaims>(parts[1]);
    if (header.alg !== 'RS256' || !header.kid) return deny('alg bukan RS256 / kid kosong', header);
    const issuer = `https://${team}`;
    if (claims.iss !== issuer) return deny('iss tidak cocok', { diterima: claims.iss, diharapkan: issuer });
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud || ''];
    if (!aud.some(x => audExpected.has(x))) return deny('aud tidak cocok', { diterima: aud, diharapkan: [...audExpected] });
    const now = Math.floor(Date.now() / 1000);
    if (typeof claims.exp !== 'number' || claims.exp <= now) return deny('token kedaluwarsa', { exp: claims.exp, now });
    if (typeof claims.nbf === 'number' && claims.nbf > now + 30) return deny('nbf di masa depan', { nbf: claims.nbf, now });
    if (typeof claims.iat === 'number' && claims.iat > now + 30) return deny('iat di masa depan', { iat: claims.iat, now });
    const email = (claims.email || '').trim().toLowerCase();
    if (!email) return deny('klaim email kosong (login via service token?)', { sub: claims.sub });
    const jwk = (await getKeys(issuer)).find(k => k.kid === header.kid && (!k.alg || k.alg === 'RS256'));
    if (!jwk) return deny('kid tidak ditemukan di JWKS', { kid: header.kid });
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const valid = await crypto.subtle.verify({ name: 'RSASSA-PKCS1-v1_5' }, key, b64url(parts[2]), data);
    return valid ? { claims, email } : deny('tanda tangan tidak valid');
  } catch (e) {
    console.warn('Cloudflare Access JWT ditolak:', e instanceof Error ? e.message : 'invalid');
    return null;
  }
}
