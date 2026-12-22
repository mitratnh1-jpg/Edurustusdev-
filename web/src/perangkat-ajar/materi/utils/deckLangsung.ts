import { CSS_LIVE, JS_LIVE } from './interaksiKelasDeck';

export interface SlideKelas { judul: string; ids: string[] }
export interface CfgLayar { ws: string; k: string; kode: string; host: string; qr: string; bersih?: 1 }

const CSS_KELAS = String.raw`
.qs-foot{display:none!important}
#ax{position:fixed;inset:0;max-width:none!important;width:100%;height:100vh;height:100dvh;min-height:0!important;margin:0;border-radius:0!important;border:0!important;box-shadow:none!important}
#ax #axf,#ax .ov{display:none!important}
#ax .ks{border-top:2px dashed currentColor;margin-top:10px;padding-top:8px;font-size:.85em;font-weight:800}
#ax .ks p{margin:4px 0;overflow-wrap:anywhere}
#ax .kp{float:right;margin-left:10px;font-variant-numeric:tabular-nums}
#ax .ok.mo,#ax .ok.o{outline:4px solid #047857;outline-offset:1px}
#ax .kq{background:#fff;color:#1d1b2f;border:2px solid #1d1b2f;border-radius:10px;padding:6px 10px;margin:6px 0;font-weight:700;overflow-wrap:anywhere}
#ax .kj{position:absolute;inset:0;z-index:55;display:none;place-items:center;text-align:center;padding:24px;background:#0c4a6e;color:#fff}
#ax.kjeda .kj{display:grid}
#ax .kj p{font-weight:800;font-size:1.6rem;line-height:1.3;margin:0;color:#fff}
`;

const CSS_LAYAR = String.raw`
#ax.kl .lv-k,#ax.kl .lv-xb{display:none!important}
#ax .kbj{position:absolute;right:12px;top:14px;z-index:56;display:none;background:#0c4a6e;color:#fff;border-radius:999px;padding:4px 14px;font-weight:800;font-size:.8rem}
#ax.kjeda .kbj{display:block}
#ax.kjeda .kj{display:none}
#ax .kqr{position:absolute;inset:0;z-index:58;background:#fff;color:#102033;display:grid;place-items:center;text-align:center;padding:16px;overflow:auto}
#ax .kqr img{width:min(56vmin,460px);height:auto;display:block;margin:0 auto 10px}
#ax .kqr p{margin:0;color:#102033;font-weight:700}
#ax .kqr b{display:block;font-size:clamp(2rem,9vmin,4.5rem);letter-spacing:.16em;line-height:1.15;color:#102033}
`;

const CSS_MURID = String.raw`
#ax.km .n,#ax.km #axb,#ax.km #axn{display:none}
#ax.km .s{bottom:0;padding-bottom:28px}
#ax.km.kbebas .n{display:flex}#ax.km.kbebas #axb,#ax.km.kbebas #axn{display:inline-block}#ax.km.kbebas .s{bottom:64px}
#ax .kf{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px}
#ax .kf button{margin:0;min-height:46px}
#ax button:disabled{cursor:default;opacity:.62}
#ax .ki{flex:1 1 180px;margin:0;font-size:.85rem;font-weight:800;line-height:1.35}
#ax .kw{flex:none;background:#fff;color:#1d1b2f;border:2px solid #1d1b2f;border-radius:999px;padding:1px 10px;font-weight:800;font-size:.85rem}
#ax .kw:empty{display:none}
#ax .o[aria-pressed=true],#ax .mo[aria-pressed=true]{outline:4px solid #1d4ed8;outline-offset:1px}
#ax .kh,#ax .kmk{margin:8px 0 0;font-size:.9rem}
#ax .kmk{padding:0;list-style:none}
#ax .khs .lv-br{display:block}
#ax .kta{width:100%;font:inherit;font-size:16px;color:#1d1b2f;background:#fff;border:2px solid #1d1b2f;border-radius:12px;padding:10px 12px}
#ax .kig{position:absolute;left:50%;transform:translateX(-50%);bottom:74px;z-index:40;margin:0;white-space:nowrap;display:none}
#ax.kjauh.kbebas .kig{display:block}
`;

const JS_LAYAR = String.raw`
(function(){
var L=window.AX_LIVE,R=document.getElementById('ax');if(!R||!L||!L.ws)return;
if(L.bersih)R.classList.add('kl');
var S=[].slice.call(R.querySelectorAll('.s')),Q=[].slice.call(R.querySelectorAll('[data-sq]')),A={},qr=null;
function E(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function kini(){for(var i=0;i<S.length;i++)if(S[i].classList.contains('on'))return i;return 0}
R.appendChild(E('div','kbj','Layar murid dijeda'));
function layarQr(v){if(v&&!qr){qr=E('div','kqr');var d=E('div');if(L.qr){var im=E('img');im.src=L.qr;im.alt='QR untuk bergabung';d.appendChild(im)}d.appendChild(E('p',null,'Buka '+L.host+'/ikut lalu masukkan kode'));d.appendChild(E('b',null,L.kode));qr.appendChild(d);R.appendChild(qr)}else if(!v&&qr){qr.remove();qr=null}}
function opsi(c,q,h){var kk=!!h.kk;[].forEach.call(c.querySelectorAll('.o,.mo'),function(b,i){var p=b.querySelector('.kp');if(!p){p=E('b','kp');b.appendChild(p)}var v=(h.h||[])[i]||0;p.textContent=h.l?v+' \u00b7 '+(h.n?Math.round(v/h.n*100):0)+'%':'';b.classList.toggle('ok',kk&&b.hasAttribute('data-c'))})}
function kunci(c){var t=c.getAttribute('data-t'),o=[],e;
if(t==='jodoh')[].forEach.call(c.querySelectorAll('label.jd'),function(l){var s=l.querySelector('select'),w=s.querySelector('option[value="'+s.getAttribute('data-k')+'"]');o.push((l.querySelector('span').textContent||'Gambar')+' \u2192 '+(w?w.textContent:''))});
else if(t==='isian'){e=c.querySelector('[data-a]');if(e)o.push('Jawaban: '+e.getAttribute('data-a').split(';').join(' atau '))}
else if(t==='u'){e=c.querySelector('.ans');if(e)o.push('Pedoman: '+e.textContent)}
return o}
function strip(e,d){var id=e.getAttribute('data-sq'),h=d.q[id],c=e.closest('.c')||e.parentNode,k=c.querySelector('.ks');if(!h)return;
if(!k){k=E('div','ks');c.appendChild(k)}k.textContent='';
var n=h.mr!=null?h.mr:h.n||0;k.appendChild(E('p',null,n+' dari '+d.n+' murid menjawab'+(h.l&&h.tepat!=null&&n&&c.querySelector('[data-c],label.jd')?' \u00b7 '+h.tepat+' tepat':'')+(h.o?'':' \u00b7 jawaban ditutup')));
if(c.querySelector('.o,.mo'))opsi(c,id,h);
if(h.kk)kunci(c).forEach(function(x){k.appendChild(E('p','kq',x))});
var m=A[id]||{},l=[],i;for(i in m)if(!m[i].h)l.push(m[i]);l.sort(function(a,b){return (b.s-a.s)||(b.i-a.i)});
l=l.filter(function(y){return y.s||(h.l&&!h.sr)}).slice(0,40);l.forEach(function(y){k.appendChild(E('p','kq',(y.s?'\u2605 ':'')+y.x+(!d.anon&&!d.sn&&y.n?' \u2014 '+y.n:'')))})}
window.AXT=function(d){
if(d.selesai){layarQr(0);R.classList.remove('kjeda');R.appendChild(E('div','kbj','Sesi selesai')).style.display='block';return}
if(d.full)A={};for(var q in d.a){A[q]=A[q]||{};d.a[q].forEach(function(y){A[q][y.i]=y})}
R.classList.toggle('kjeda',!!d.jeda);layarQr(!!d.qr);
if(d.pos!==kini()&&Date.now()>(window.AXtahan||0)){window.AXdiam=1;window.AXG(d.pos);window.AXdiam=0}
Q.forEach(function(e){strip(e,d)})};
})();
`;

const JS_MURID = String.raw`
(function(){
var R=document.getElementById('ax');if(!R||!window.AXG)return;R.classList.add('km');
var S=[].slice.call(R.querySelectorAll('.s')),st=null,me={},ps={},wkt={},pos=0,K=[];
function E(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function kini(){for(var i=0;i<S.length;i++)if(S[i].classList.contains('on'))return i;return 0}
function luar(o){parent.postMessage(o,'*')}
var jd=E('div','kj');jd.setAttribute('role','status');jd.appendChild(E('p',null,'Perhatikan guru dulu, ya. Layar dijeda sebentar.'));R.appendChild(jd);
var ig=E('button','kig','Kembali ke slide guru');ig.type='button';ig.onclick=function(){window.AXG(pos)};R.appendChild(ig);
window.AXB=function(k){return st&&st.bebas&&!st.jeda?Math.max(0,Math.min(k,Math.max(st.mx||0,pos))):pos};
window.AXL=function(){R.classList.toggle('kjauh',kini()!==pos)};
function buat(e){
var id=e.getAttribute('data-lq')||e.getAttribute('data-sq'),lv=e.hasAttribute('data-lq'),c=lv||e.classList.contains('qq')?e:e.closest('.c'),t=lv?e.getAttribute('data-lt'):(e.getAttribute('data-t')||'rf');
var x={id:id,c:c,sel:null,draf:0,op:[],jenis:t==='jodoh'?'p':(t==='j'||t==='pg'||t==='pgk')?'j':'b',multi:lv?e.getAttribute('data-lm')==='1':t==='pgk'};
if(x.jenis==='j'){x.op=[].slice.call(c.querySelectorAll(lv?'.lv-o li':'.o,.mo'));x.op.forEach(function(o,i){o.setAttribute('role',x.multi?'checkbox':'radio');if(o.tagName!=='BUTTON')o.setAttribute('tabindex','0');function pilih(){if(tutup(x))return;var s=(x.sel||[]).slice(),k=s.indexOf(i);if(x.multi){if(k>=0)s.splice(k,1);else s.push(i)}else s=[i];x.sel=s;x.draf=1;lukis(x)}
o.addEventListener('click',function(v){v.stopPropagation();pilih()});o.addEventListener('keydown',function(v){if(o.tagName!=='BUTTON'&&(v.key==='Enter'||v.key===' ')){v.preventDefault();pilih()}})})}
else if(x.jenis==='b'){x.ta=c.querySelector('textarea,input');if(!x.ta){x.ta=E(t==='c'?'input':'textarea','kta');x.ta.rows=3;x.ta.placeholder=t==='c'?'Satu kata atau frasa':'Tulis jawabanmu';c.appendChild(x.ta)}
x.ta.maxLength=lv?280:600;x.ta.setAttribute('aria-label','Jawabanmu');x.ta.addEventListener('input',function(){lukis(x)});x.ml=E('ul','kmk');c.appendChild(x.ml)}
else{x.sl=[].slice.call(c.querySelectorAll('select'));c.addEventListener('pointerup',function(){x.draf=1;setTimeout(function(){lukis(x)},0)});c.addEventListener('click',function(){setTimeout(function(){lukis(x)},0)})}
[].forEach.call(c.querySelectorAll('.cek'),function(b){b.style.display='none'});
x.hs=E('div','kh');c.appendChild(x.hs);
var f=E('div','kf');x.b=E('button','kb-kirim','Kirim jawaban');x.b.type='button';x.w=E('span','kw');x.i=E('p','ki');x.i.setAttribute('role','status');f.appendChild(x.b);f.appendChild(x.w);f.appendChild(x.i);c.appendChild(f);
x.b.addEventListener('click',function(v){v.stopPropagation();var o=x.jenis==='b'?{t:'a',q:id,x:x.ta.value.trim()}:{t:'v',q:id,c:nilai(x)};if(o.t==='a'?!o.x:!o.c)return;x.b.disabled=true;x.i.textContent='Mengirim\u2026';delete ps[id];x.draf=0;luar({rutusJawab:o})});
return x}
function soal(x){var a=(st&&st.akt)||[],i;for(i=0;i<a.length;i++)if(a[i].id===x.id)return a[i];return null}
function tutup(x){var q=soal(x);return !q||!!st.lihat||!q.buka||!!(wkt[x.id]&&wkt[x.id]<=Date.now())}
function nilai(x){if(x.jenis==='j')return x.sel&&x.sel.length?x.sel.slice().sort(function(a,b){return a-b}):null;
var o=[],i;for(i=0;i<x.sl.length;i++){if(x.sl[i].value==='')return null;o.push(+x.sl[i].value)}return o}
function pasang(x,c){var z=[].slice.call(x.c.querySelectorAll('.dz'));c.forEach(function(v,i){var k=x.c.querySelector('.dc[data-j="'+v+'"]');if(k&&z[i]){z[i].appendChild(k);x.sl[i].value=String(v)}})}
function sama(a,b){return !!a&&!!b&&a.join()===b.join()}
function lukis(x){if(!st)return;var q=soal(x),m=me[x.id]||{},t=tutup(x),k=q&&q.k&&(q.k.length||q.kj!=null)?q.k:null,ada=!!(m.c||(m.a&&m.a.length)),p='',kj=q&&q.kj;
if(x.jenis==='j'){if(!x.draf&&m.c)x.sel=m.c.slice();var s=x.sel||[];x.op.forEach(function(o,i){var v=s.indexOf(i)>=0?'true':'false';o.setAttribute('aria-pressed',v);o.setAttribute('aria-checked',v);if(o.tagName==='BUTTON')o.disabled=t;o.classList.toggle('ok',!!(q&&q.k&&q.k.indexOf(i)>=0))});
var h=q&&q.hasil;x.c.classList.toggle('khs',!!h);x.op.forEach(function(o,i){var n=o.querySelector('.lv-n')||o.querySelector('.kp'),b=o.querySelector('.lv-br i'),v=h?(h.h[i]||0):0,r=h&&h.n?Math.round(v/h.n*100):0;if(!n){n=E('b','kp');o.appendChild(n)}n.textContent=h?v+' \u00b7 '+r+'%':'';if(b)b.style.width=r+'%'})}
else if(x.jenis==='p'){if(m.c&&!x.draf&&!x.isi){x.isi=1;pasang(x,m.c)}[].forEach.call(x.c.querySelectorAll('.dc'),function(d){d.disabled=t;d.style.pointerEvents=t?'none':''})}
else{x.ml.textContent='';(m.a||[]).forEach(function(v){x.ml.appendChild(E('li','kq',v))});if(x.kirim!==(m.a||[]).length){if(x.kirim!=null)x.ta.value='';x.kirim=(m.a||[]).length}}
var v=x.jenis==='b'?x.ta.value.trim():nilai(x),sisa=q?Math.max(0,(q.batas||0)-(m.a||[]).length):0;
if(x.jenis==='b')x.ta.disabled=t||!sisa;
x.hs.textContent='';
if(q&&q.pin&&q.pin.length){x.hs.appendChild(E('b',null,'Sorotan guru'));q.pin.forEach(function(y){x.hs.appendChild(E('p','kq',y.x+(y.n?' \u2014 '+y.n:'')))})}
if(q&&q.k&&x.jenis==='p')q.k.forEach(function(j,i){x.hs.appendChild(E('p','kq',(q.l[i].indexOf('https://')===0?'Gambar '+(i+1):q.l[i])+' \u2192 '+(q.o[j].indexOf('https://')===0?'Gambar '+(j+1):q.o[j])+(m.c?(q.o[m.c[i]]===q.o[j]?' \u2705':' \u274C'):'')))});
if(kj)x.hs.appendChild(E('p','kq',(x.c.getAttribute('data-t')==='isian'?'Jawaban: '+kj.split(';').join(' atau '):'Pedoman: '+kj)));
if(ps[x.id])p=ps[x.id];
else if(!q)p=ada?'Jawabanmu tercatat.':'Soal ini dibuka saat guru menampilkannya.';
else if(st.lihat)p='Mode hanya lihat. Ikuti bersama guru.';
else if(k&&x.jenis==='j'&&m.c&&k.length)p=sama(m.c.slice().sort(function(a,b){return a-b}),k.slice().sort(function(a,b){return a-b}))?'\u2705 Jawabanmu tepat.':'Belum tepat. Lihat jawaban yang ditandai hijau.';
else if(t)p='Jawaban ditutup guru.'+(ada?' Jawabanmu tercatat.':'');
else if(x.jenis==='b')p=!(m.a||[]).length?'':sisa?'\u2705 Terkirim. Kamu masih bisa mengirim '+sisa+' lagi.':'\u2705 Terkirim.';
else p=m.c?(sama(v,m.c)?'\u2705 Terkirim. Masih bisa diubah selama dibuka guru.':'Jawaban berubah. Tekan Kirim ulang.'):x.jenis==='p'&&!v?'Tempatkan semua kartu, lalu kirim.':'';
x.i.textContent=p;x.b.textContent=ada&&x.jenis!=='b'?'Kirim ulang':'Kirim jawaban';x.b.style.display=!q||st.lihat||t||(x.jenis==='b'&&!sisa)?'none':'';x.b.disabled=t||!v||(x.jenis!=='b'&&sama(v,m.c));detik()}
function detik(){var n=Date.now(),u=false;K.forEach(function(x){var w=wkt[x.id]||0,s=Math.ceil((w-n)/1000);if(soal(x)&&s>0){x.w.textContent='\u23F1 '+Math.floor(s/60)+':'+('0'+s%60).slice(-2);x.jalan=1}else{x.w.textContent='';if(x.jalan){x.jalan=0;u=true}}});return u}
setInterval(function(){if(detik())K.forEach(lukis)},1000);
K=[].map.call(R.querySelectorAll('[data-lq],[data-sq]'),buat);
addEventListener('message',function(e){if(e.source!==parent||!e.data||!e.data.rutusKelas)return;var d=e.data.rutusKelas;st=d.st;me=d.me||{};ps=d.ps||{};wkt=d.w||{};
var b=st.pos!==pos;pos=st.pos||0;R.classList.toggle('kbebas',!!st.bebas);R.classList.toggle('kjeda',!!st.jeda);
if(b||(!st.bebas&&kini()!==pos)||kini()>Math.max(st.mx||0,pos))window.AXG(pos);window.AXL();K.forEach(lukis)});
luar({rutusSiapMurid:1});
})();
`;

function siapkan(html: string): Document {
  const d = new DOMParser().parseFromString(html, 'text/html');
  d.querySelectorAll('noscript').forEach((e) => e.remove());
  d.getElementById('axnm')?.closest('section')?.remove();
  const ax = d.getElementById('ax');
  ax?.classList.remove('gu');
  d.querySelectorAll('[data-kunci],[data-buka]').forEach((e) => { e.removeAttribute('data-kunci'); e.removeAttribute('data-buka'); });
  const form = d.getElementById('axgo')?.closest('.c') as HTMLElement | null;
  form?.setAttribute('style', 'display:none');
  return d;
}

const tulis = (d: Document): string => `<!doctype html>${d.documentElement.outerHTML}`;
const cfgAman = (o: unknown): string => JSON.stringify(o).replace(/[<>&\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const sisip = (html: string, css: string, awal: string, akhir: string): string =>
  html.replace('</head>', () => `<style>${css}</style></head>`)
    .replace('<script>var CFG=', () => `<script>${awal}</script><script>var CFG=`)
    .replace(/<\/body>(?![\s\S]*<\/body>)/i, () => `<script>${akhir}</script></body>`);

export function bacaDeck(html: string): { slide: SlideKelas[]; refleksi: string[] } {
  const d = siapkan(html);
  return {
    slide: Array.from(d.querySelectorAll('#ax .s')).map((s, i) => ({
      judul: (s.querySelector('h1,h2')?.textContent || '').replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '').replace(/\s+/g, ' ').trim() || `Slide ${i + 1}`,
      ids: Array.from(new Set(Array.from(s.querySelectorAll('[data-lq],[data-sq]')).map((e) => e.getAttribute('data-lq') || e.getAttribute('data-sq') || ''))).filter(Boolean),
    })),
    refleksi: Array.from(d.querySelectorAll('textarea.rf')).map((e) => e.getAttribute('data-q') || '').filter(Boolean),
  };
}

export function deckLayar(html: string, cfg: CfgLayar): string {
  const d = siapkan(html);
  const adaLive = !!d.querySelector('.lv[data-lq]');
  return sisip(tulis(d), `${adaLive ? '' : CSS_LIVE}${CSS_KELAS}${CSS_LAYAR}`, `window.AX_LIVE=${cfgAman(cfg)};`, `${adaLive ? '' : JS_LIVE}${JS_LAYAR}`);
}

export function deckMurid(html: string): string {
  const d = siapkan(html);
  d.querySelectorAll('[data-c]').forEach((e) => e.removeAttribute('data-c'));
  d.querySelectorAll('[data-lk]').forEach((e) => e.removeAttribute('data-lk'));
  d.querySelectorAll('[data-a]').forEach((e) => e.removeAttribute('data-a'));
  d.querySelectorAll('.qq .rv,.qq .ans').forEach((e) => e.remove());
  d.querySelectorAll('.qq[data-t=jodoh] select').forEach((e) => {
    e.removeAttribute('data-k');
    e.querySelectorAll('option').forEach((o, i) => { if (i) o.setAttribute('value', String(i - 1)); });
  });
  const judul = d.title;
  return sisip(tulis(d), CSS_KELAS + CSS_MURID, 'window.AX_LIVE={murid:1};', JS_MURID)
    .replace(/var CFG=\{[^\n]*?\};(?=\n\(function)/, () => `var CFG=${cfgAman({ t: judul, w: '', e: '', s: '', p: 1, lv: 0 })};`);
}
