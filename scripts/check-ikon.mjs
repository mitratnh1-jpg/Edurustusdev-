import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const POLA = /sparkles?\b|createSparkle|\bWand2?\b|WandSparkles|MagicWand|\bmagic-?wand|\bfa-(?:magic|wand)|auto_awesome|auto_fix|[✨🌟💫🪄✦✧❇⭐★]|\\u2728|&#x2728;|&#10024;/iu;
const LARANGAN = /DILARANG memakai ikon sparkles(?: \([^)]*\))?|Ikon sparkles tidak boleh muncul/g;

export const melanggar = (teks) => teks.split('\n').flatMap((b, i) => (POLA.test(b.replace(LARANGAN, '')) ? [i + 1] : []));

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const berkas = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'web', 'worker', 'shared', 'android'], { cwd: root, encoding: 'utf8' }).split('\n')
    .filter((f) => /\.(?:[cm]?[jt]sx?|html|css|svg|json|webmanifest|xml)$/.test(f) && !f.startsWith('web/public/game/') && existsSync(root + f));
  const temuan = berkas.flatMap((f) => melanggar(readFileSync(root + f, 'utf8')).map((n) => `${f}:${n}`));
  if (temuan.length) {
    console.error('Logo sparkles dilarang (docs/ATURAN-AI.md nomor 7). Ganti dengan ikon yang menjelaskan fungsinya:\n' + temuan.map((t) => '- ' + t).join('\n'));
    process.exit(1);
  }
  console.log(`Ikon: ${berkas.length} berkas bersih dari sparkles.`);
}
