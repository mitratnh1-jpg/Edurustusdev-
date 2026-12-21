export function startPolling(task: () => Promise<void>, baseMs: number, options: { immediate?: boolean; maxMs?: number } = {}): () => void {
  const maxMs = options.maxMs ?? 30_000;
  let stopped = false;
  let delay = baseMs;
  let timer = 0;

  const schedule = () => {
    if (stopped) return;
    timer = window.setTimeout(run, delay + Math.random() * 1000);
  };

  const run = async () => {
    if (stopped) return;
    if (document.visibilityState === 'hidden') return;
    try {
      await task();
      delay = baseMs;
    } catch {
      delay = Math.min(maxMs, delay * 2);
    }
    schedule();
  };

  const onVisible = () => {
    if (stopped || document.visibilityState !== 'visible') return;
    window.clearTimeout(timer);
    delay = baseMs;
    void run();
  };

  document.addEventListener('visibilitychange', onVisible);
  if (options.immediate) void run();
  else schedule();

  return () => {
    stopped = true;
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
