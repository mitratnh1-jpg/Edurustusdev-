const base = (process.argv[2] || '').replace(/\/$/, '');
const code = (process.argv[3] || '').toUpperCase();
const total = Math.max(1, Math.min(60, Number(process.argv[4]) || 40));
if (!/^https?:\/\//.test(base) || !/^[A-HJ-NP-Z2-9]{8}$/.test(code)) {
  console.error('Pemakaian: node scripts/simulasi-kelas.mjs <alamat server> <kode ruang 8 karakter> [jumlah murid]');
  process.exit(1);
}

const stats = { requests: 0, rate429: 0, errors: 0, ms: [] };

async function call(path, init = {}, token = '') {
  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const t0 = performance.now();
  stats.requests++;
  try {
    const res = await fetch(`${base}/api/game/${path}`, { ...init, headers });
    stats.ms.push(performance.now() - t0);
    if (res.status === 429) stats.rate429++;
    else if (res.status >= 500) stats.errors++;
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  } catch {
    stats.errors++;
    return { status: 0, data: {} };
  }
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function student(i) {
  await sleep(Math.random() * 3000);
  const joined = await call(`rooms/${code}/join`, { method: 'POST', body: JSON.stringify({ nickname: `Sim${i + 1}`, avatar: 'penjelajah' }) });
  if (joined.status !== 201) return;
  let token = joined.data.token;
  const missions = joined.data.config?.missions || [];
  let beat = 0;
  for (let m = 0; m < missions.length; m++) {
    await sleep(500 + Math.random() * 1500);
    if (m === Math.floor(missions.length / 2)) {
      const again = await call(`rooms/${code}/join`, { method: 'POST', body: JSON.stringify({ nickname: `Sim${i + 1}`, resumeToken: token }) });
      if (again.status === 200 && again.data.token) token = again.data.token;
    }
    await call(`rooms/${code}/progress`, { method: 'POST', body: JSON.stringify({ type: 'answer', missionId: missions[m].id, answerIndex: Math.floor(Math.random() * missions[m].options.length) }) }, token);
    beat++;
    if (beat % 8 === 0) await call(`rooms/${code}/heartbeat`, { method: 'POST' }, token);
  }
  await call(`rooms/${code}/progress`, { method: 'POST', body: JSON.stringify({ type: 'finish' }) }, token);
}

const started = performance.now();
await Promise.all(Array.from({ length: total }, (_, i) => student(i)));
const sorted = [...stats.ms].sort((a, b) => a - b);
const p95 = sorted.length ? Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]) : 0;
console.log(JSON.stringify({ murid: total, request: stats.requests, p95_ms: p95, http_429: stats.rate429, error: stats.errors, detik: Math.round((performance.now() - started) / 1000) }, null, 2));
