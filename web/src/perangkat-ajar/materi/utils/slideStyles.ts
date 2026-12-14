/**
 * Gaya slide instruksional (Wave 6D / 9.3).
 *
 * - CSS_LAYOUT: tata letak khusus untuk ke-12 layout. Hanya mengubah PRESENTASI; isi dan urutan tidak disentuh.
 * - Preset desain (Academic Clean, Expressive Learning, Technical/Vocational): hanya mengubah design token
 *   (warna, tipografi, radius, jarak, perlakuan visual). Preset tidak mengubah tujuan, isi, urutan, atau makna diagram.
 * Semua CSS statis (tidak pernah disusun dari data AI) dan memakai huruf sistem agar ekspor mandiri tetap ringan.
 */

export type PresetDeck = 'academic' | 'expressive' | 'technical';

export const PRESET_DECK: PresetDeck[] = ['academic', 'expressive', 'technical'];

export const NAMA_PRESET: Record<PresetDeck, { nama: string; ket: string }> = {
  academic: { nama: 'Academic Clean', ket: 'Rapi, tenang, hierarki jelas, dekorasi minimal. Cocok untuk materi konseptual dan asesmen.' },
  expressive: { nama: 'Expressive Learning', ket: 'Lebih dinamis dengan warna aksen terarah. Cocok untuk pemantik, eksplorasi, dan proyek.' },
  technical: { nama: 'Technical / Vocational', ket: 'Grid teknis, label tegas, penanda keselamatan. Cocok untuk job sheet, sistem, dan troubleshooting.' },
};

export const KELAS_PRESET: Record<PresetDeck, string> = { academic: 'pa', expressive: 'pe', technical: 'pt' };

export const adalahPreset = (v: unknown): v is PresetDeck => typeof v === 'string' && (PRESET_DECK as string[]).includes(v);

const FONT_SISTEM = 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
const FONT_MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

export const CSS_PRESET: Record<PresetDeck, string> = {
  academic: String.raw`
#ax.pa{--k:#1f2937;--p:#e5e7eb;--y:#fef3c7;--t:#d1fae5;--v:#e0e7ff;--o:#ffedd5;--g:#dbeafe;background:#fff;border:1px solid #d1d5db;border-radius:12px;box-shadow:none;font-family:${FONT_SISTEM}}
#ax.pa.fs{border-radius:0}
#ax.pa .bl{display:none}
#ax.pa .s{transform:none}#ax.pa .s.l{transform:none}
#ax.pa h2{font:700 1.45rem/1.3 ${FONT_SISTEM};background:none;border:0;border-bottom:3px solid var(--k);border-radius:0;box-shadow:none;transform:none;padding:0 0 6px}
#ax.pa .big{font-family:${FONT_SISTEM};font-weight:700;letter-spacing:-.02em}
#ax.pa .c,#ax.pa .cp,#ax.pa .cy,#ax.pa .ct,#ax.pa .cv,#ax.pa .co,#ax.pa .cg,#ax.pa .cw{border:1px solid #cbd5e1;border-radius:10px;box-shadow:none}
#ax.pa .km{border-left-color:var(--k)}
#ax.pa .tag,#ax.pa button,#ax.pa .bt{box-shadow:none;border-width:1px}
#ax.pa th,#ax.pa td{border-width:1px}
`,
  expressive: String.raw`
#ax.pe{--k:#1d1b2f;--p:#ff8fab;--y:#ffd23f;--t:#4ecdc4;--v:#b69cff;--o:#ff9f5a;--g:#9be564;border-radius:28px;font-family:${FONT_SISTEM}}
#ax.pe.fs{border-radius:0}
#ax.pe h2{font:900 1.6rem/1.15 ${FONT_SISTEM};letter-spacing:-.03em;border-radius:999px;padding:6px 18px;transform:rotate(-1.5deg)}
#ax.pe .big{font-family:${FONT_SISTEM};font-weight:900;letter-spacing:-.04em}
#ax.pe .c,#ax.pe .cp,#ax.pe .cy,#ax.pe .ct,#ax.pe .cv,#ax.pe .co,#ax.pe .cg{border-radius:26px;box-shadow:6px 6px 0 var(--k)}
#ax.pe .km{border-left-width:10px;font-size:1.05em}
`,
  technical: String.raw`
#ax.pt{--k:#0f172a;--p:#e2e8f0;--y:#fbbf24;--t:#bae6fd;--v:#e0e7ff;--o:#fed7aa;--g:#bbf7d0;background:#f8fafc linear-gradient(rgba(15,23,42,.06) 1px,transparent 1px) 0 0/100% 28px;border:2px solid var(--k);border-radius:6px;box-shadow:none;font-family:${FONT_SISTEM}}
#ax.pt.fs{border-radius:0}
#ax.pt .bl{display:none}
#ax.pt .s{transform:none}#ax.pt .s.l{transform:none}
#ax.pt h2{font:800 1.3rem/1.25 ${FONT_SISTEM};text-transform:uppercase;letter-spacing:.04em;border:0;border-left:10px solid var(--y);border-radius:0;background:#fff;box-shadow:none;transform:none;padding:6px 14px}
#ax.pt .big{font-family:${FONT_SISTEM};font-weight:800;text-transform:uppercase;letter-spacing:.02em}
#ax.pt .c,#ax.pt .cp,#ax.pt .cy,#ax.pt .ct,#ax.pt .cv,#ax.pt .co,#ax.pt .cg,#ax.pt .cw{border:2px solid var(--k);border-radius:4px;box-shadow:none}
#ax.pt .km{font-family:${FONT_MONO};font-weight:700;border-left-width:6px;border-left-color:var(--k);background:#fff}
#ax.pt .tag{border-radius:3px;font-family:${FONT_MONO}}
#ax.pt button,#ax.pt .bt{border-radius:4px;box-shadow:none}
#ax.pt th{background:var(--k);color:#fff}
`,
};

/** Tata letak khusus tiap layout. Selektor memakai data-layout yang ditulis renderer; layout tak dikenal memakai tampilan standar. */
export const CSS_LAYOUT = String.raw`
#ax .s[data-layout=reading]{text-align:left}
#ax .s[data-layout=reading] .rd,#ax .rd{max-width:66ch;margin:12px auto;padding:18px 22px;background:rgba(255,255,255,.94);border:2px solid var(--k);border-radius:16px;line-height:1.8;font-size:1.02em;text-align:left}
#ax .rd h3{margin:0 0 12px;padding-bottom:7px;border-bottom:3px solid var(--y)}#ax .rd p{margin:0 0 14px;text-indent:1.2em}#ax .rd p:last-of-type{margin-bottom:0}#ax .rd-src{display:block;margin-top:12px;text-align:right;opacity:.7}
#ax .audio-card{padding:14px 16px;text-align:left}#ax .au-head{display:flex;align-items:center;justify-content:space-between;gap:8px}#ax .au-badge{font-size:.72em;font-weight:900;background:var(--y);border:1px solid var(--k);border-radius:20px;padding:3px 9px}#ax .au-meta{font-family:monospace;opacity:.75;margin:3px 0}#ax .au-transcript{margin-top:10px;padding:8px 10px;background:#f8fafc;border-left:4px solid var(--t);border-radius:8px}

#ax .s[data-layout=hero]{text-align:center}
#ax .s[data-layout=hero] h2{font-size:1.9em}
#ax .s[data-layout=hero]>.km{border-left:0;border-bottom:6px solid var(--y);padding:0 0 8px;font-size:1.15em}
#ax .s[data-layout=process],#ax .s[data-layout=procedure],#ax .s[data-layout=worked-example]{counter-reset:ax-st}
#ax .s[data-layout=process] .bp li,#ax .s[data-layout=process]>.c,#ax .s[data-layout=procedure] .bp li,#ax .s[data-layout=procedure]>.c,#ax .s[data-layout=worked-example] .bp li,#ax .s[data-layout=worked-example]>.c{counter-increment:ax-st;position:relative;padding-left:2.6em}
#ax .s[data-layout=process] .bp li::before,#ax .s[data-layout=process]>.c::before,#ax .s[data-layout=procedure] .bp li::before,#ax .s[data-layout=procedure]>.c::before,#ax .s[data-layout=worked-example] .bp li::before,#ax .s[data-layout=worked-example]>.c::before{content:counter(ax-st);position:absolute;left:.55em;top:.6em;width:1.5em;height:1.5em;border-radius:50%;background:var(--k);color:#fff;font-weight:800;font-size:.8em;line-height:1.5em;text-align:center}
#ax .s[data-layout=process] .bp .bu,#ax .s[data-layout=procedure] .bp .bu,#ax .s[data-layout=worked-example] .bp .bu{display:none}
#ax .s[data-layout=procedure]>.c{border-left:8px solid var(--y)}
#ax .s[data-layout=checklist] .bp li,#ax .s[data-layout=checklist]>.c{position:relative;padding-left:2.4em}
#ax .s[data-layout=checklist] .bp li::before,#ax .s[data-layout=checklist]>.c::before{content:"";position:absolute;left:.7em;top:.75em;width:1em;height:1em;border:3px solid var(--k);border-radius:4px;background:#fff}
#ax .s[data-layout=checklist] .bp .bu{display:none}
@media (min-width:760px){#ax .s[data-layout=comparison] .g{grid-template-columns:repeat(2,minmax(0,1fr))}}
#ax .s[data-layout=comparison] table th:first-child{width:28%}
#ax .s[data-layout=case-study]>.c{border-left:10px solid var(--k)}
#ax .s[data-layout=case-study]>.km{background:rgba(255,255,255,.65);padding:6px 10px}
#ax .s[data-layout=diagram] .vz{max-width:760px}
#ax .s[data-layout=diagram]>.km{text-align:center;border-left:0;border-bottom:4px solid var(--y);padding-left:0}
#ax .s[data-layout=quiz]>.c{border-style:dashed}
#ax .s[data-layout=quiz]>.km::before{content:"? ";font-weight:900}
#ax .s[data-layout=reflection]>.km{font-style:italic;border-left-style:dotted}
#ax .s[data-layout=reflection]>.c{background:rgba(255,255,255,.7)}
#ax .s[data-layout=summary]>.km{background:var(--y);border:3px solid var(--k);border-radius:14px;padding:8px 12px}
#ax .s[data-layout=summary]>.c{border-left:10px solid var(--t)}
`;
