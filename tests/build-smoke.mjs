// Transpile Worker ke JS lalu jalankan tests/smoke.mjs. Pakai: npm run test:smoke (Node ≥ 22.5, node:sqlite).
import ts from 'typescript';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import fs from 'fs'; import path from 'path';
const R=fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, ''), O=path.join(os.tmpdir(),'rutusdev-edu-smoke');
fs.rmSync(O,{recursive:true,force:true});
for (const d of ['worker','shared']) { fs.mkdirSync(`${O}/${d}`,{recursive:true});
 for (const f of fs.readdirSync(`${R}/${d}`).filter(x=>x.endsWith('.ts'))) {
  let out=ts.transpileModule(fs.readFileSync(`${R}/${d}/${f}`,'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  out=out.replace(/(from\s+['"])(\.\.?\/[^'"]+)(['"])/g,'$1$2.js$3'); fs.writeFileSync(`${O}/${d}/${f.replace('.ts','.js')}`,out);} }
fs.writeFileSync(`${O}/package.json`,'{"type":"module"}');

console.log(O);
