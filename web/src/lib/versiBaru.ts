const entri = (d: Document): string => d.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/"]')?.getAttribute('src') || '';

export async function adaVersiBaru(): Promise<boolean> {
  const kini = entri(document);
  if (!kini) return false;
  try {
    const r = await fetch(location.pathname, { cache: 'no-store', headers: { Accept: 'text/html' } });
    if (!r.ok) return false;
    const baru = entri(new DOMParser().parseFromString(await r.text(), 'text/html'));
    return Boolean(baru) && baru !== kini;
  } catch {
    return false;
  }
}

export async function muatVersiBaru(): Promise<boolean> {
  if (!(await adaVersiBaru())) return false;
  location.reload();
  return true;
}
