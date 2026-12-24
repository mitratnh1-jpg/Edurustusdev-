/**
 * Sanitasi HTML yang ditempel guru sebelum ditampilkan melalui innerHTML.
 *
 * Preview hanya membutuhkan media edukatif sederhana, bukan HTML aplikasi penuh.
 * Karena itu tag, atribut, protokol URL, dan domain iframe dibatasi secara eksplisit.
 */

const TAGS = new Set([
  'a', 'article', 'aside', 'br', 'caption', 'code', 'div', 'em', 'figcaption',
  'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'img', 'input', 'label',
  'li', 'ol', 'p', 'pre', 'source', 'span', 'strong', 'table', 'tbody', 'td',
  'tfoot', 'th', 'thead', 'tr', 'ul', 'video', 'iframe',
]);

const ATTRIBUTES = new Set([
  'alt', 'class', 'colspan', 'controls', 'height', 'href', 'loading',
  'rowspan', 'src', 'srcset', 'target', 'title', 'type', 'value', 'sandbox', 'referrerpolicy',
  'width', 'allow', 'allowfullscreen',
]);

const KELAS_MENUTUPI = /(^|:)-?(fixed|absolute|sticky|inset-|z-|top-|bottom-|left-|right-|translate-|w-screen|h-screen)/;

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);
const ALLOWED_IFRAME_HOSTS = new Set(['www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'youtube-nocookie.com', 'player.vimeo.com', 'vimeo.com']);

function isSafeUrl(value: string, attribute: string): boolean {
  const candidate = value.trim();
  if (!candidate || candidate.startsWith('#')) return true;
  if (candidate.startsWith('//')) return false;
  if (candidate.startsWith('/') || candidate.startsWith('./') || candidate.startsWith('../')) return true;
  try {
    const url = new URL(candidate, window.location.origin);
    if (!ALLOWED_PROTOCOLS.has(url.protocol)) return false;
    if (attribute === 'srcset') return candidate.split(',').every((item) => isSafeUrl(item.trim().split(/\s+/)[0], 'src'));
    return true;
  } catch {
    return false;
  }
}

function isAllowedFrameUrl(value: string): boolean {
  try {
    const url = new URL(value, window.location.origin);
    return ALLOWED_PROTOCOLS.has(url.protocol) && Array.from(ALLOWED_IFRAME_HOSTS).some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

function copySafeNode(node: Node, output: DocumentFragment | HTMLElement): void {
  if (node.nodeType === Node.TEXT_NODE) {
    output.appendChild(document.createTextNode(node.textContent || ''));
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;

  const source = node as HTMLElement;
  const tag = source.tagName.toLowerCase();
  if (!TAGS.has(tag)) {
    // Keep readable text from harmless unknown formatting tags, but never copy their attributes.
    source.childNodes.forEach((child) => copySafeNode(child, output));
    return;
  }

  if (tag === 'iframe' && !isAllowedFrameUrl(source.getAttribute('src') || '')) return;

  if ((tag === 'img' || tag === 'video' || tag === 'source') && !isSafeUrl(source.getAttribute('src') || '', 'src')) return;
  if (tag === 'a' && !isSafeUrl(source.getAttribute('href') || '', 'href')) return;

  if (tag === 'input' && !['radio', 'checkbox'].includes((source.getAttribute('type') || '').toLowerCase())) return;

  const clean = document.createElement(tag);
  Array.from(source.attributes).forEach((attribute) => {
    const name = attribute.name.toLowerCase();
    const value = attribute.value;
    if (name.startsWith('on') || name === 'style' || name === 'srcdoc' || !ATTRIBUTES.has(name)) return;
    if (name === 'href' || name === 'src' || name === 'srcset') {
      if (!isSafeUrl(value, name)) return;
    }
    if (name === 'class') {
      const kelas = value.split(/\s+/).filter((k) => k && !KELAS_MENUTUPI.test(k)).join(' ');
      if (kelas) clean.setAttribute('class', kelas);
      return;
    }
    clean.setAttribute(name, value);
  });
  if (tag === 'a') {
    clean.setAttribute('target', '_blank');
    clean.setAttribute('rel', 'noreferrer noopener');
  }
  if (tag === 'iframe') {
    clean.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
    clean.setAttribute('referrerpolicy', 'no-referrer');
    clean.removeAttribute('allow');
    clean.removeAttribute('allowfullscreen');
  }
  source.childNodes.forEach((child) => copySafeNode(child, clean));
  output.appendChild(clean);
}

/**
 * Mengembalikan HTML aman untuk preview. Dipanggil hanya di browser; pada
 * lingkungan tanpa DOM, output dikosongkan agar tidak ada fallback berbahaya.
 */
export function sanitizeHtmlPreview(raw: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !raw.trim()) return '';
  const parsed = new DOMParser().parseFromString(raw, 'text/html');
  const output = document.createElement('div');
  parsed.body.childNodes.forEach((node) => copySafeNode(node, output));
  return output.innerHTML;
}

/** Sanitasi khusus embed video: iframe hanya dari YouTube/Vimeo yang diizinkan. */
export function sanitizeMediaPreview(raw: string): string {
  const safe = sanitizeHtmlPreview(raw);
  if (!safe || typeof document === 'undefined') return safe;
  const parsed = new DOMParser().parseFromString(safe, 'text/html');
  parsed.querySelectorAll('iframe').forEach((frame) => {
    if (!isAllowedFrameUrl(frame.getAttribute('src') || '')) frame.remove();
  });
  return parsed.body.innerHTML;
}
