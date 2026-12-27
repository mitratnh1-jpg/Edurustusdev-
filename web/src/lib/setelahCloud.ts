export function setelahCloud(mulai: () => void): void {
  const w = window as Window & { EDU_RUANG?: boolean; EDU_CLOUD?: unknown };
  if (!w.EDU_RUANG || w.EDU_CLOUD || document.readyState === 'complete') mulai();
  else document.addEventListener('DOMContentLoaded', mulai, { once: true });
}
