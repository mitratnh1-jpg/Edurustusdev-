import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let lulus = 0;
let gagal = 0;
const ok = (c, n) => { if (c) { lulus++; console.log('PASS', n); } else { gagal++; console.log('FAIL', n); } };

const gudang = new Map();
const localStorage = { getItem: k => (gudang.has(k) ? gudang.get(k) : null), setItem: (k, v) => gudang.set(k, String(v)), removeItem: k => gudang.delete(k) };
globalThis.window = { localStorage, location: { origin: 'http://localhost' }, addEventListener() {}, dispatchEvent() {} };
globalThis.localStorage = localStorage;

const dir = mkdtempSync(join(tmpdir(), 'belajar-'));
const akar = process.cwd() + '/web/src/game-studio';
const muat = async nama => {
  const masuk = join(dir, `${nama}.ts`);
  writeFileSync(masuk, `export * from '${akar}/masteryEngine';\nexport * from '${akar}/remedial';\nexport { parseMateriMarkdown, contohMarkdown, buatPromptAi } from '${akar}/materiMarkdown';\nexport { buatTautanMurid, bacaTautanMurid } from '${akar}/kirimNilai';\nexport { soalGreenway } from '${akar}/greenway3d';`);
  const keluar = join(dir, `${nama}.mjs`);
  await build({ entryPoints: [masuk], bundle: true, outfile: keluar, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic', define: { 'import.meta.env': '{}' } });
  return import(keluar);
};
let M = await muat('a');
const jawab = (questionId, correct, lain = {}) => M.recordQuestionAttempt({ gameId: 'g', questionId, correct, ...lain });

{
  ok(jawab('langsung', true).knowledgeDelta === 100, 'benar langsung 100 XP');
  jawab('satu', false);
  ok(jawab('satu', true).knowledgeDelta === 75, 'benar setelah satu siklus 75 XP');
  jawab('dua', false); jawab('dua', false);
  ok(jawab('dua', true).knowledgeDelta === 50, 'benar setelah dua siklus 50 XP');
  for (let i = 0; i < 6; i++) jawab('banyak', false);
  ok(jawab('banyak', true).knowledgeDelta === 50, 'siklus berikutnya tetap 50 XP');
  const sebelum = M.getMasteryState().knowledgeXp;
  ok(jawab('langsung', true).knowledgeDelta === 0 && jawab('langsung', false).knowledgeDelta === 0 && jawab('langsung', true).knowledgeDelta === 0 && M.getMasteryState().knowledgeXp === sebelum, 'hadiah soal hanya sekali dan XP tidak pernah turun');
  M.hapusRemedial('g', 'langsung');
}
{
  const batas = [0, 300, 800, 1500, 2500, 4000, 6000, 9000];
  ok(batas.every((xp, i) => M.computeLevelInfo(xp).level === i + 1 && (i === 0 || M.computeLevelInfo(xp - 1).level === i)), 'batas delapan level sesuai aturan');
  ok(M.computeLevelInfo(0).title === 'Penjelajah Pemula' && M.computeLevelInfo(50000).title === 'Legenda Pengetahuan' && M.computeLevelInfo(50000).pct === 100, 'gelar awal dan level tertinggi');
}
{
  const awal = M.getMasteryState().knowledgeXp;
  gudang.set('edu.greenway.xp', '400');
  const N = await muat('greenway1');
  ok(N.getMasteryState().knowledgeXp === awal + 400 && N.getMasteryState().xpGreenway === 400, 'XP game 3D masuk ke level bersama');
  gudang.set('edu.greenway.xp', '450');
  const O = await muat('greenway2');
  ok(O.getMasteryState().knowledgeXp === awal + 450, 'hanya selisih XP game 3D yang ditambahkan');
  gudang.set('edu.greenway.xp', 'rusak');
  const P = await muat('greenway3');
  ok(P.getMasteryState().knowledgeXp === awal + 450, 'catatan XP 3D yang rusak atau lebih kecil diabaikan');
  gudang.delete('edu.greenway.xp');
  M = P;
}
{
  ok(M.awardXpOnce('s:rahasia:1', 'skill', M.XP_RULES.rahasiaEdukatif).totalDelta === 25 && M.awardXpOnce('s:rahasia:1', 'skill', 25).totalDelta === 0, 'benda edukatif 25 XP, sekali saja');
  for (let i = 0; i < 1600; i++) M.awardXpOnce(`s:uji:${i}`, 'skill', 0);
  ok(jawab('langsung', true).knowledgeDelta === 0, 'pemangkasan catatan hadiah tidak membuka lagi hadiah soal');
}
{
  const isi = { prasyarat: { prompt: 'Dasarnya apa?', options: ['A', 'B'], correctIndex: 1 }, penjelasan: 'Konsep.' };
  jawab('lanjut', false, { remedial: isi, pilihan: 2 });
  M.majuRemedial('g', 'lanjut', 'penjelasan');
  M = await muat('b');
  const c = M.bacaRemedial('g', 'lanjut');
  ok(c?.tahap === 'penjelasan' && c.siklus === 1 && c.isi.prasyarat.correctIndex === 1, 'menutup aplikasi di tengah remedial: tahap dipulihkan');
  ok(JSON.stringify(M.sesiDenganRemedial('g', ['lanjut', 'lain'])) === '["lain"]', 'soal yang remedialnya belum selesai dibuka lagi');
  ok(M.recordQuestionAttempt({ gameId: 'g', questionId: 'lanjut', correct: true }).knowledgeDelta === 75 && !M.bacaRemedial('g', 'lanjut'), 'selesai remedial: 75 XP dan catatan dihapus');
  M.recordQuestionAttempt({ gameId: 'g', questionId: 'hantu', correct: false });
  M.sesiDenganRemedial('g', []);
  ok(!M.bacaRemedial('g', 'hantu'), 'catatan soal yang belum dijawab di sesi baru dibuang');
}
{
  ok(M.rapikanSoalBantu({ prompt: '<b>Tanya</b> ya?', options: ['', 'x', 'y'], correctIndex: 2 })?.correctIndex === 1, 'pilihan kosong dibuang dan kunci ikut bergeser');
  ok(!M.rapikanSoalBantu({ prompt: 'Tanya', options: ['x', ''], correctIndex: 1 }) && !M.rapikanSoalBantu({ prompt: 'Tanya', options: ['x'], correctIndex: 0 }) && !M.rapikanSoalBantu('x'), 'soal bantu yang tidak lengkap ditolak');
}
{
  for (const g of ['quiz-racing', 'platform', 'mystery-escape', 'mystery-island-3d', 'kart-racing', 'petualangan', 'sort-match']) {
    const r = M.parseMateriMarkdown(M.contohMarkdown(g));
    const lengkap = r.missions.every(m => m.prasyarat?.options.length === 3 && m.penjelasan && m.penguatan && m.explanation);
    ok(r.missions.length === 2 && r.warnings.length === 0 && (g === 'sort-match' ? !r.missions[0].prasyarat : lengkap), `contoh prompt ${g} terbaca utuh`);
  }
  const lama = M.parseMateriMarkdown('# A\n## Soal\n1. Satu tambah satu?\n- [x] 2\n- [ ] 3\n> Penjelasan: Dua.\n> Penguatan: tanpa pilihan\n## Selesai');
  ok(lama.missions[0].explanation === 'Dua.' && !lama.missions[0].penguatan && lama.warnings.length === 1, 'format lama tetap terbaca, baris penguatan rusak diberi peringatan');
}
{
  const misi = M.parseMateriMarkdown(M.contohMarkdown('platform')).missions;
  const game = { id: 'x', templateId: 't', genre: 'platform', title: 'Uji', subject: '', className: '', instructions: '', theme: 'hutan', durationMin: 10, status: 'published', createdAt: '', updatedAt: '', config: { genre: 'platform', theme: 'hutan', worldWidth: 2000, stars: [], missions: misi } };
  const baca = g => { const t = M.buatTautanMurid(g, { mode: 'wa', wa: '6281234567890', url: '', email: '', grup: '', nama: '' }); return M.bacaTautanMurid(t.slice(t.indexOf('#'))); };
  ok(baca(game)?.game.config.missions[0].prasyarat?.options.length === 3, 'tautan murid Free membawa bantuan belajar');
  const besar = { prompt: 'x'.repeat(240), options: ['a', 'b', 'c', 'd'].map(h => h.repeat(100)), correctIndex: 0 };
  const penuh = { ...game, config: { ...game.config, missions: Array.from({ length: 20 }, (_, i) => ({ ...misi[0], id: `p${i}`, prompt: 'y'.repeat(320), explanation: 'z'.repeat(280), options: ['a', 'b', 'c', 'd'].map(h => h.repeat(120)), prasyarat: besar, penjelasan: 'k'.repeat(400), penguatan: besar })) } };
  ok(baca(penuh)?.game.config.missions.length === 20, 'tautan yang terlalu panjang tetap terbuka tanpa bantuan belajar');
  const s = M.soalGreenway(misi)[0];
  ok(s.prasyarat.pilihan.length === 3 && s.konsep && s.penguatan.benar === 0, 'game 3D menerima bantuan belajar');
}

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
