/**
 * Pembungkus HTML materi: footer Rutusdev Edu (sama dengan footer kuis, .qs-foot)
 * dan bungkus iframe untuk Blogger. Dipakai oleh HTML otomatis, render manual, dan skrip Apps Script.
 */

export const FOOTER = `<style>.qs-foot{display:flex;flex-wrap:wrap;gap:.5rem 1.2rem;align-items:center;justify-content:center;max-width:52rem;margin:1.5rem auto .6rem;padding:1rem;border-radius:14px;background:#080B14}.qs-foot img{height:24px;max-width:100%}.qs-foot a{color:#fff;font:600 .85rem ui-monospace,monospace;padding:.5rem 0}</style><footer class="qs-foot"><img src="https://edu.rutusdev.com/logo-rutusdev-edu-dark.png" alt="Rutusdev Edu"><a href="https://rutusdev.com" target="_blank" rel="noopener">&lt;/&gt; developed by @hndx07</a><a href="https://edu.rutusdev.com/donasi/" target="_blank" rel="noopener">&#9825; Donasi</a></footer>`;

/** Jadikan halaman HTML utuh dan pastikan footer Rutusdev Edu ada tepat satu kali. */
export function halaman(input: string): string {
  const s = input.trim().replace(/^```(?:html)?\s*/i, '').replace(/\s*```$/, '');
  if (s.includes('class="qs-foot"')) return s;
  if (/<\/body>/i.test(s)) return s.replace(/<\/body>(?![\s\S]*<\/body>)/i, () => FOOTER + '</body>');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${s}${FOOTER}</body></html>`;
}

/** Satu blok siap tempel di Blogger (Tampilan HTML): iframe srcdoc agar CSS/JS tidak diubah Blogger. */
export function blogger(html: string, judul = 'Materi interaktif'): string {
  const a = html
    // Di Blogger logo hanya berupa tautan: logo dari berkas unggahan tidak disertakan.
    .replace(/<img src="data:[^"]*" alt="Logo sekolah"[^>]*>/g, '<div class="em">&#127891;</div>')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\r?\n|\r/g, '&#10;');
  const t = judul.replace(/[&<>"]/g, ' ');
  return `<div><iframe title="${t}" style="width:100%;height:85vh;border:0" allow="clipboard-write; fullscreen" allowfullscreen srcdoc="${a}"></iframe></div>`;
}
