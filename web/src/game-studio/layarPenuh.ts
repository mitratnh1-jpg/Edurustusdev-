type FsDoc = Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };

export function bisaLayarPenuh(): boolean {
  if (typeof document === 'undefined') return false;
  const d = document as FsDoc;
  return Boolean(d.fullscreenEnabled || d.webkitFullscreenEnabled);
}

export function sedangLayarPenuh(): boolean {
  const d = document as FsDoc;
  return Boolean(d.fullscreenElement || d.webkitFullscreenElement);
}

export function masukLayarPenuh(): void {
  if (!bisaLayarPenuh() || sedangLayarPenuh()) return;
  const el = document.documentElement as FsEl;
  try {
    if (typeof el.requestFullscreen === 'function') {
      el.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);
    } else if (typeof el.webkitRequestFullscreen === 'function') {
      el.webkitRequestFullscreen();
    }
  } catch {
    return;
  }
}

export function keluarLayarPenuh(): void {
  if (!sedangLayarPenuh()) return;
  const d = document as FsDoc;
  try {
    if (typeof d.exitFullscreen === 'function') d.exitFullscreen().catch(() => undefined);
    else if (typeof d.webkitExitFullscreen === 'function') d.webkitExitFullscreen();
  } catch {
    return;
  }
}
