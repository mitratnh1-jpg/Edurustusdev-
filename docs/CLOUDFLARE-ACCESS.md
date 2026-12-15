# Cloudflare Access untuk Rutusdev Edu

Domain publik **tidak** dilindungi Access. Hanya dua path:

| Aplikasi Access | Path | Catatan |
|---|---|---|
| Rutusdev Edu Admin | `edu.rutusdev.com/admin*` | Panel React |
| Rutusdev Edu Admin API | `edu.rutusdev.com/api/admin*` | API admin |

Zero Trust → Access → Applications → Add → Self-hosted (dua kali):
1. Policy **Allow** hanya email admin/editor; identity provider yang dikelola organisasi; **wajibkan MFA**.
2. Salin **Application Audience (AUD) Tag** tiap aplikasi.
3. Isi `wrangler.jsonc`:
   - `CF_ACCESS_TEAM_DOMAIN` = `tim-anda.cloudflareaccess.com`
   - `CF_ACCESS_AUD` = `AUD_ADMIN,AUD_API` (dipisah koma)
   - `ADMIN_EMAILS` = email admin utama (peran admin), dipisah koma. **Jangan** ditulis di `wrangler.jsonc` karena repo publik dan email admin bisa menjadi sasaran phishing. Simpan sebagai Secret: `npx wrangler secret put ADMIN_EMAILS`, atau dashboard Worker → Settings → Variables and Secrets → tipe Secret. `wrangler.jsonc` memakai `keep_vars: true`, jadi nilai di dashboard tidak terhapus saat deploy. `npm run check:release` gagal bila `ADMIN_EMAILS` kembali muncul di `wrangler.jsonc`. Editor lain: CMS → Pengguna admin.

Worker **tetap memverifikasi** JWT (`Cf-Access-Jwt-Assertion`: tanda tangan JWKS, issuer, audience, kedaluwarsa, email) pada `/api/admin/*` **dan** sebelum mengirim aset `/admin/*`. Tanpa konfigurasi lengkap, semuanya menolak (401), bukan terbuka.

Uji: (1) buka `/admin/` di jendela privat → diminta login; (2) `curl -i https://edu.rutusdev.com/api/admin/me` → 401; (3) `/`, `/apps/`, `/sitemap.xml`, `/robots.txt` terbuka tanpa login (Googlebot harus bisa mengakses); (4) email di luar daftar → ditolak.

Mencabut akses: hapus email dari policy Access **dan** nonaktifkan di CMS → Pengguna admin (atau `ADMIN_EMAILS`).
