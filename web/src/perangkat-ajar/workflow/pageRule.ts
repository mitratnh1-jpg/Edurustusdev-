/**
 * Memasang aturan @page (ukuran kertas cetak) tanpa elemen <style> inline, karena CSP situs ini
 * (style-src tanpa 'unsafe-inline') memblokirnya. Lembar gaya yang dibuat lewat CSSOM tidak dikenai pemblokiran itu.
 */
let sheet: CSSStyleSheet | null = null;

export function setPageRule(size: string, orientation: 'landscape' | 'portrait', margin: string): void {
  const ukuran = size === 'auto' || /\d/.test(size) ? size : `${size} ${orientation}`;
  const rule = `@media print { @page { size: ${ukuran}; margin: ${margin}; } }`;
  try {
    if (!sheet && typeof CSSStyleSheet === 'function' && 'adoptedStyleSheets' in document) {
      sheet = new CSSStyleSheet();
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }
    if (sheet) {
      sheet.replaceSync(rule);
      return;
    }
    // Cadangan untuk peramban lama: sisipkan ke lembar gaya situs yang sama-origin
    const first = Array.from(document.styleSheets).find((s) => !s.href || s.href.startsWith(location.origin));
    if (first) first.insertRule(rule, first.cssRules.length);
  } catch {
    /* gagal: aturan @page bawaan di CSS tetap berlaku */
  }
}

export function clearPageRule(): void {
  try {
    if (sheet) {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet);
      sheet = null;
    }
  } catch {
    /* abaikan */
  }
}
