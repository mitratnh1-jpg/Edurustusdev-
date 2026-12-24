export const CSS_LIVE = String.raw`
#ax .lv{position:relative;display:flex;flex-direction:column;gap:10px;padding:14px 16px}
#ax .lv-hd{display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:space-between}
#ax .lv-tag{display:inline-flex;align-items:center;gap:6px;font-weight:800;font-size:.8rem;background:#ffd23f;border:2px solid #1d1b2f;border-radius:999px;padding:3px 10px;color:#1d1b2f}
#ax .lv-gab{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.85rem}
#ax .lv-ur{overflow-wrap:anywhere}
#ax .lv-kd{display:inline-block;font-weight:900;letter-spacing:.14em;font-size:1.2rem;background:#fff;border:2px solid #1d1b2f;border-radius:8px;padding:1px 8px;color:#1d1b2f}
#ax .lv-qr{width:76px;height:76px;background:#fff;border:2px solid #1d1b2f;border-radius:8px;padding:3px;cursor:zoom-in}
#ax .lv-ps,#ax .lv-st,#ax .lv-cn,#ax .lv-tm{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 10px;font-weight:800;font-size:.78rem;background:#fff;border:2px solid #1d1b2f;color:#1d1b2f}
#ax .lv-cn{background:#fde2e4}
#ax .lv-tm{background:#dbeafe}
#ax .lv-tm:empty,#ax .lv-st:empty{display:none}
#ax .lv-q{font-size:clamp(1.15rem,3.2vw,1.9rem);line-height:1.25;margin:2px 0;overflow-wrap:anywhere}
#ax .lv-o{list-style:none;margin:0;padding:0;display:grid;gap:8px}
#ax .lv-o li{display:grid;grid-template-columns:30px minmax(0,1fr) auto;grid-template-areas:"l t n" "b b b";align-items:center;gap:4px 10px;background:#fff;border:2px solid #1d1b2f;border-radius:12px;padding:8px 10px;color:#1d1b2f}
#ax .lv-o li:nth-child(1){--lc:#c81d32}#ax .lv-o li:nth-child(2){--lc:#1d4ed8}#ax .lv-o li:nth-child(3){--lc:#a8530a}#ax .lv-o li:nth-child(4){--lc:#047857}
#ax .lv-o li:nth-child(5){--lc:#6d28d9}#ax .lv-o li:nth-child(6){--lc:#be185d}#ax .lv-o li:nth-child(7){--lc:#0e7490}#ax .lv-o li:nth-child(8){--lc:#4d7c0f}
#ax .lv-l{grid-area:l;width:28px;height:28px;line-height:1;font-size:15px;border-radius:8px;display:grid;place-items:center;font-weight:800;color:#fff;background:var(--lc,#1d4ed8)}
#ax .lv-t{grid-area:t;font-weight:700;overflow-wrap:anywhere}
#ax .lv-n{grid-area:n;font-variant-numeric:tabular-nums;font-size:.95rem;white-space:nowrap}
#ax .lv-br{grid-area:b;display:none;height:14px;background:#eef0f4;border-radius:999px;overflow:hidden}
#ax .lv-br i{display:block;height:100%;width:0;background:var(--lc,#1d4ed8);border-radius:999px;transition:width .6s cubic-bezier(.2,.8,.2,1)}
#ax.lvh .lv-br{display:block}
#ax.lvh .lv.lv-pie .lv-br{display:none}
#ax .lv-o li.ok{outline:3px solid #047857;outline-offset:2px}
#ax .lv-o li.ok .lv-t:after{content:" \2713 kunci";color:#047857;font-size:.8em}
#ax .lv-pi{width:min(240px,56vw);aspect-ratio:1;border-radius:50%;border:3px solid #1d1b2f;margin:2px auto;background:#eef0f4;transition:background .6s}
#ax .lv-cat{font-size:.85rem;margin:0;opacity:.9}
#ax.lvh .lv-cat{display:none}
#ax .lv-k{display:none;flex-wrap:wrap;gap:6px;border-top:2px dashed rgba(29,27,47,.35);padding-top:8px}
#ax.lvh .lv-k{display:flex}
#ax .lv-k button,#ax .lv-x button,#ax .lv-big button{min-height:36px;padding:4px 10px;border:2px solid #1d1b2f;border-radius:10px;background:#fff;color:#1d1b2f;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer}
#ax .lv-k button[aria-pressed=true]{background:#1d1b2f;color:#fff}
#ax .lv-k .lv-end{background:#dc2626;color:#fff;border-color:#7f1d1d;margin-left:auto}
#ax .lv-aw{display:flex;flex-direction:column;gap:8px}
#ax .lv-ls{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}
#ax .lv-x{background:#fff;border:2px solid #1d1b2f;border-radius:12px;padding:8px 10px;flex:1 1 220px;min-width:0;max-width:100%;color:#1d1b2f;animation:lvIn .4s ease}
#ax .lv-x p{margin:0;overflow-wrap:anywhere;font-weight:600}
#ax .lv-x.pin{background:#fff3b0;border-width:3px;flex-basis:100%;font-size:1.15em}
#ax .lv-x.hid{opacity:.75;border-style:dashed}
#ax .lv-x small{display:block;opacity:.8;font-size:.75rem;margin-top:4px}
#ax .lv-xb{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}
#ax .lv-hid summary{cursor:pointer;font-weight:800;font-size:.85rem;padding:4px 0}
#ax .lv-cl{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:2px 16px;padding:10px;min-height:140px;background:#fff;border:2px solid #1d1b2f;border-radius:14px}
#ax .lv-cl span{font-weight:800;line-height:1.05;animation:lvIn .5s ease;overflow-wrap:anywhere}
#ax .lv-cl span.v{writing-mode:vertical-rl;transform:rotate(180deg)}
#ax .lv-kos{margin:0;font-size:.9rem;opacity:.8}
#ax .lv-big{position:absolute;inset:0;z-index:60;background:rgba(15,15,25,.82);display:grid;place-items:center;padding:16px}
#ax .lv-big div{background:#fff;border:3px solid #1d1b2f;border-radius:18px;padding:16px;text-align:center;color:#1d1b2f;max-width:100%}
#ax .lv-big img{width:min(70vmin,460px);height:auto;display:block;margin:0 auto 8px}
#ax .lv-big b{display:block;font-size:clamp(1.6rem,6vmin,3rem);letter-spacing:.16em}
#ax .lv-o li[role=button]{cursor:pointer}
#ax .lv-o li[aria-pressed=true]{background:#dbeafe;border-color:#1d4ed8;box-shadow:inset 0 0 0 2px #1d4ed8}
#ax .lv-sd{display:flex;flex-direction:column;gap:6px}
#ax .lv-sd button{align-self:flex-start;min-height:40px;padding:6px 14px;border:2px solid #1d1b2f;border-radius:10px;background:#fff;color:#1d1b2f;font:inherit;font-weight:700;cursor:pointer}
#ax .lv-sd button:disabled{opacity:.55;cursor:default}
#ax .lv-ta{width:100%;font:inherit;font-size:16px;border:2px solid #1d1b2f;border-radius:10px;padding:8px 10px;background:#fff;color:#1d1b2f}
#ax .lv-ir{display:flex;gap:6px;flex-wrap:wrap}#ax .lv-ir .lv-ta{flex:1 1 160px;width:auto;min-width:0}
#ax .lv-cl0{min-height:0;padding:6px}#ax .lv-cl0:empty{display:none}
#ax .lv-hit,#ax .lv-pk{margin:0;font-size:.8rem;font-weight:700}
#ax.lvh .lv-sd{display:none}
#ax .lv-sel{background:#dcfce7;border:2px solid #047857;border-radius:12px;padding:8px 10px;font-weight:700;color:#14532d}
@keyframes lvIn{from{opacity:0;transform:scale(.92)}}
@media (min-width:1000px) and (min-aspect-ratio:5/4){#ax .s:not(.sv).on:has(>.lv):has(>.kb,>.kg-sc,>.kg-ol,>.kg-info){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:20px;align-items:start;align-content:start;font-size:.86em;padding-left:max(26px,calc((100% - 1320px)/2));padding-right:max(26px,calc((100% - 1320px)/2))}#ax .s:not(.sv).on:has(>.lv):has(>.kb,>.kg-sc,>.kg-ol,>.kg-info)>*{max-width:none;width:100%;margin-left:0;margin-right:0}#ax .s:not(.sv).on:has(>.lv):has(>.kb,>.kg-sc,>.kg-ol,>.kg-info)>h2{grid-column:1/-1;width:auto;justify-self:start}#ax .s:not(.sv).on:has(>.lv):has(>.kb,>.kg-sc,>.kg-ol,>.kg-info):not(:has(>.lv~.lv)){grid-template-rows:auto repeat(10,auto) 1fr}#ax .s:not(.sv).on:has(>.lv):has(>.kb,>.kg-sc,>.kg-ol,>.kg-info):not(:has(>.lv~.lv))>:not(h2,.lv){grid-column:1}#ax .s:not(.sv).on:has(>.lv):has(>.kb,>.kg-sc,>.kg-ol,>.kg-info):not(:has(>.lv~.lv))>.lv{grid-column:2;grid-row:2/-1;position:sticky;top:0}#ax .s:not(.sv).on:has(>.lv):has(>.kb,>.kg-sc,>.kg-ol,>.kg-info):has(>.lv~.lv)>:not(h2,.lv){grid-column:1/-1}}
@media (prefers-reduced-motion:reduce){#ax .lv-br i,#ax .lv-x,#ax .lv-cl span,#ax .lv-pi{transition:none;animation:none}}
`;

export const JS_LIVE = String.raw`
(function(){
var L=window.AX_LIVE,R=document.getElementById('ax');if(!R||(L&&L.murid))return;
var C=[].slice.call(R.querySelectorAll('.lv[data-lq]'));if(!C.length&&!(L&&L.ws))return;
if(!L||!L.ws){standar();return}
function standar(){var J={},P={};
function E0(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
C.forEach(function(c){var id=c.getAttribute('data-lq'),t=c.getAttribute('data-lt'),h=c.querySelector('.lv-cat'),q=c.querySelector('.lv-q').textContent;
if(CFG.lv){if(h)h.textContent='Untuk dilihat dan didiskusikan bersama guru.';return}
if(h)h.textContent=CFG.p?'Pratinjau guru. Cara standar: murid menjawab di slide ini dan jawabannya ikut terkirim bersama hasil latihan. Cara langsung: mulai sesi dari tab Interaksi Kelas (PRO).':(t==='j'?'Pilih jawabanmu. Pilihanmu ikut terkirim bersama hasil latihan.':'Tulis jawabanmu. Jawabanmu ikut terkirim bersama hasil latihan.');
var sd=E0('div','lv-sd');c.appendChild(sd);
if(t==='j'){var li=[].slice.call(c.querySelectorAll('.lv-o li')),multi=c.getAttribute('data-lm')==='1',kk=(c.getAttribute('data-lk')||'').split(',').filter(Boolean),pl=[];
var info=E0('p','lv-pk','');sd.appendChild(info);
var kb=null;if(kk.length){kb=E0('button',null,'Lihat kunci');kb.type='button';kb.disabled=true;kb.onclick=function(){li.forEach(function(x,i){x.classList.toggle('ok',kk.indexOf(String(i))>=0)});var b=pl.slice().sort().join()===kk.slice().sort().join();info.textContent=b?'\u2705 Pilihanmu sesuai kunci.':'Kunci ditandai hijau. Bandingkan dengan pilihanmu.'};sd.appendChild(kb)}
function pilih(i){var k=pl.indexOf(String(i));if(multi){if(k>=0)pl.splice(k,1);else pl.push(String(i))}else pl=[String(i)];
li.forEach(function(x,j){x.setAttribute('aria-pressed',pl.indexOf(String(j))>=0?'true':'false')});
info.textContent=pl.length?'Pilihanmu: '+pl.map(function(j){return String.fromCharCode(65+ +j)}).join(', '):'';if(kb)kb.disabled=!pl.length;
J[id]=pl.length?{t:'j',q:q,p:pl.slice(),x:pl.map(function(j){return String.fromCharCode(65+ +j)+'. '+li[j].querySelector('.lv-t').textContent}).join('; ')}:null}
P[id]=function(v){(Array.isArray(v)?v:[]).forEach(function(k){if(li[+k]&&pl.indexOf(String(k))<0)pilih(+k)})};
li.forEach(function(x,i){x.setAttribute('role','button');x.setAttribute('tabindex','0');x.setAttribute('aria-pressed','false');x.onclick=function(){pilih(i)};x.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pilih(i)}}});
c.querySelector('.lv-o').setAttribute('aria-label',multi?'Pilih satu atau lebih jawaban':'Pilih satu jawaban')}
else if(t==='b'){var ta=E0('textarea','lv-ta');ta.maxLength=280;ta.rows=3;ta.setAttribute('aria-label','Jawabanmu');ta.placeholder='Maksimal 280 karakter';var n=E0('p','lv-hit','0/280');
ta.oninput=function(){n.textContent=ta.value.length+'/280';var v=ta.value.trim();J[id]=v?{t:'b',q:q,p:v,x:v}:null};P[id]=function(v){ta.value=String(v||'').slice(0,280);ta.oninput()};sd.appendChild(ta);sd.appendChild(n)}
else{var row=E0('div','lv-ir'),ip=E0('input','lv-ta');ip.maxLength=80;ip.setAttribute('aria-label','Satu ide singkat');ip.placeholder='Satu kata atau frasa';var tb=E0('button',null,'Tambah ide');tb.type='button';var ls=E0('div','lv-cl lv-cl0'),ide=[];
function tambah(){var v=ip.value.replace(/\s+/g,' ').trim();if(!v||ide.length>=5)return;ide.push(v);ip.value='';var sp=E0('span',null,v);sp.style.fontSize='18px';sp.style.color=['#c81d32','#1d4ed8','#a8530a','#047857','#6d28d9'][ide.length%5];ls.appendChild(sp);J[id]={t:'c',q:q,p:ide.slice(),x:ide.join('; ')};if(ide.length>=5){ip.disabled=true;tb.disabled=true;tb.textContent='Maks. 5 ide'}}
P[id]=function(v){(Array.isArray(v)?v:[]).slice(0,5).forEach(function(k){ip.value=String(k).slice(0,80);tambah()})};tb.onclick=tambah;ip.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();tambah()}};row.appendChild(ip);row.appendChild(tb);sd.appendChild(row);sd.appendChild(ls)}});
window.AXlvd=function(){var o=[],k;for(k in J)if(J[k])o.push({id:k,q:J[k].q,a:J[k].x,p:J[k].p});return o};
window.AXlvp=function(a){(a||[]).forEach(function(x){if(x&&P[x.id])P[x.id](x.p)})};
window.AXlv=function(){var o=[],k,NM={j:'Jajak Pendapat',b:'Jawaban Terbuka',c:'Curah Pendapat'};for(k in J)if(J[k])o.push(NM[J[k].t]+': '+J[k].q.slice(0,90)+' - '+J[k].x);return o}}
R.classList.add('lvh');
var ws=null,st=null,A={},tunda=1000,gagal=0,hidup=true,geser=false,ping=0,yakin=0,buka={};
var WARNA=['#c81d32','#1d4ed8','#a8530a','#047857','#6d28d9','#be185d','#0e7490','#4d7c0f'];
var STOP={};'yang dan di ke dari untuk dengan itu ini adalah pada atau juga karena saya aku kami kita mereka ada tidak bisa akan sudah lebih sangat the and of to in is it for on that with are be as was this you we'.split(' ').forEach(function(w){STOP[w]=1});
function E(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function B(x,f,c){var b=E('button',c||null,x);b.type='button';b.onclick=f;return b}
function kirim(o){if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))}
function lapor(o){try{parent.postMessage({rutusLive:o},'*')}catch(x){}}
function aktif(){var s=R.querySelector('.s.on'),q=[];if(s)[].forEach.call(s.querySelectorAll('[data-lq],[data-sq]'),function(c){var i=c.getAttribute('data-lq')||c.getAttribute('data-sq');if(q.indexOf(i)<0)q.push(i)});return q.slice(0,20)}
function letak(){var a=R.querySelectorAll('.s'),i;for(i=0;i<a.length;i++)if(a[i].classList.contains('on'))return i;return 0}
window.AXK=kirim;
window.AXL=function(){if(window.AXdiam)return;geser=true;window.AXtahan=Date.now()+1500;kirim({t:'g',q:aktif(),p:letak()})};
function status(t){C.forEach(function(c){var g=c.querySelector('.lv-st');if(g)g.textContent=t})}
function besar(){var o=E('div','lv-big'),d=E('div');if(L.qr){var im=E('img');im.src=L.qr;im.alt='QR untuk bergabung';d.appendChild(im)}d.appendChild(E('span',null,'Buka '+L.host+'/ikut lalu masukkan kode'));d.appendChild(E('b',null,L.kode));d.appendChild(B('Tutup',function(){o.remove()}));o.appendChild(d);o.onclick=function(e){if(e.target===o)o.remove()};R.appendChild(o)}
C.forEach(function(c){
var id=c.getAttribute('data-lq'),t=c.getAttribute('data-lt'),g=c.querySelector('.lv-gab'),k=c.querySelector('.lv-k');
var u=E('span','lv-ur');u.appendChild(document.createTextNode('Gabung di '));u.appendChild(E('b',null,L.host+'/ikut'));u.appendChild(document.createTextNode(' \u00b7 kode '));u.appendChild(E('b','lv-kd',L.kode));g.appendChild(u);
if(L.qr){var im=E('img','lv-qr');im.src=L.qr;im.alt='QR untuk bergabung, tekan untuk memperbesar';im.onclick=besar;g.appendChild(im)}
g.appendChild(E('span','lv-ps','\uD83D\uDC65 0'));g.appendChild(E('span','lv-cn','0 respons'));g.appendChild(E('span','lv-tm',''));g.appendChild(E('span','lv-st','Menyambung\u2026'));
if(t==='j'&&c.getAttribute('data-lg')==='l'){var pi=E('div','lv-pi');pi.setAttribute('role','img');pi.setAttribute('aria-label','Diagram lingkaran hasil');c.insertBefore(pi,c.querySelector('.lv-o'))}
var a=[];
a.push(B('Tutup jawaban',function(){var q=st&&st.q[id];if(!q)return;kirim({t:'o',q:id,v:(!q.o||(q.bt&&q.bt<=Date.now()))?1:0})},'lv-bo'));
a.push(B('\u23F1 30 dtk',function(){kirim({t:'w',q:id,s:30})}));a.push(B('\u23F1 60 dtk',function(){kirim({t:'w',q:id,s:60})}));a.push(B('\u23F1 2 mnt',function(){kirim({t:'w',q:id,s:120})}));
a.push(B('Hasil di layar',function(){kirim({t:'l',q:id,v:!(st&&st.q[id].l)})},'lv-bl'));
if(t==='j'){a.push(B('Hasil ke ponsel murid',function(){kirim({t:'r',q:id,v:!(st&&st.q[id].r)})},'lv-br2'));a.push(B('Grafik lingkaran',function(){var l=c.classList.contains('lv-pie');kirim({t:'gr',q:id,v:l?'b':'l'})},'lv-bg'));if(c.getAttribute('data-lk'))a.push(B('Tampilkan kunci',function(){kirim({t:'kk',q:id,v:!(st&&st.q[id].kk)})},'lv-bk'))}
else{a.push(B('Layar sorotan',function(){kirim({t:'sr',q:id,v:!(st&&st.q[id].sr)})},'lv-bs'));a.push(B('Moderasi',function(){kirim({t:'m',v:!(st&&st.mod)})},'lv-bm'))}
a.push(B('Sembunyikan nama',function(){kirim({t:'n',v:!(st&&st.sn)})},'lv-bn'));
a.push(B('Murid hanya melihat',function(){kirim({t:'ro',v:!(st&&st.ro)})},'lv-bro'));
a.push(B('Perbesar QR',besar));
a.push(B('Akhiri sesi',function(e){var b=e.currentTarget;if(Date.now()-yakin<4000){kirim({t:'e'});b.textContent='Mengakhiri\u2026';return}yakin=Date.now();b.textContent='Tekan lagi untuk mengakhiri';setTimeout(function(){if(hidup)b.textContent='Akhiri sesi'},4000)},'lv-end'));
a.forEach(function(b){k.appendChild(b)});
});
function tekan(c,s,v,l1,l2){var b=c.querySelector(s);if(!b)return;b.setAttribute('aria-pressed',v?'true':'false');if(l1)b.textContent=v?l1:l2}
function awan(vis){var f={},kata;vis.forEach(function(y){var s=String(y.x).toLowerCase().replace(/[^0-9a-z\u00c0-\u024f\u0600-\u06ff\s'-]/g,' ').replace(/\s+/g,' ').trim();if(!s)return;kata=s.split(' ');if(kata.length<=3){f[s]=(f[s]||0)+1;return}kata.forEach(function(w){if(w.length>2&&!STOP[w])f[w]=(f[w]||0)+1})});
var k=Object.keys(f).sort(function(a,b){return f[b]-f[a]}).slice(0,40),mx=k.length?f[k[0]]:1,o=[];k.forEach(function(w,i){if(i%2)o.push(w);else o.unshift(w)});
var d=E('div','lv-cl');d.setAttribute('aria-label','Awan kata dari '+vis.length+' ide');if(!k.length)d.appendChild(E('p','lv-kos','Ide murid akan muncul di sini.'));
o.forEach(function(w,i){var s=E('span',f[w]>1&&i%5===3?'v':null,w);s.style.fontSize=(15+Math.round(34*f[w]/mx))+'px';s.style.color=WARNA[(w.length+i)%WARNA.length];s.title=f[w]+'x';d.appendChild(s)});return d}
function kartu(id,y){var d=E('div','lv-x'+(y.s?' pin':'')+(y.h?' hid':''));d.appendChild(E('p',null,y.x));if(!st.anon&&!st.sn&&y.n)d.appendChild(E('small',null,y.n));var b=E('div','lv-xb');b.appendChild(B(y.s?'\u2605 Batal sorot':'\u2606 Sorot',function(){kirim({t:'s',q:id,a:y.i,v:!y.s})}));b.appendChild(B(y.h?'Tampilkan':'Sembunyikan',function(){kirim({t:'x',q:id,a:y.i,v:!y.h})}));d.appendChild(b);return d}
function gambar(){if(!st)return;var now=Date.now();
C.forEach(function(c){var id=c.getAttribute('data-lq'),t=c.getAttribute('data-lt'),q=st.q[id],tampil=!!(q&&q.l),sorot=!!(q&&q.sr);
c.querySelector('.lv-ps').textContent='\uD83D\uDC65 '+st.n+' murid';
if(!q){c.querySelector('.lv-cn').textContent='Tidak ada di sesi ini';return}
var tutup=!q.o||(q.bt&&q.bt<=now);
tekan(c,'.lv-bo',tutup,'Buka jawaban','Tutup jawaban');tekan(c,'.lv-bl',!tampil,'Hasil di layar: tertutup','Hasil di layar');tekan(c,'.lv-bn',!!(st.anon||st.sn),'Nama disembunyikan','Sembunyikan nama');tekan(c,'.lv-bro',!!st.ro,'Mode hanya lihat aktif','Murid hanya melihat');
if(t==='j'){var h=q.h||[],tot=q.n||0,kk=(c.getAttribute('data-lk')||'').split(','),sum=0,acc=0,stop=[];
c.querySelector('.lv-cn').textContent=tot+' respons';tekan(c,'.lv-br2',!!q.r,'Hasil tampil di ponsel murid','Hasil ke ponsel murid');tekan(c,'.lv-bk',!!q.kk,'Kunci ditampilkan','Tampilkan kunci');
var pie=q.g==='l';c.classList.toggle('lv-pie',pie);tekan(c,'.lv-bg',pie,'Grafik batang','Grafik lingkaran');
var pi=c.querySelector('.lv-pi');if(pie&&!pi){pi=E('div','lv-pi');pi.setAttribute('role','img');c.insertBefore(pi,c.querySelector('.lv-o'))}if(pi)pi.style.display=pie?'':'none';
h.forEach(function(v){sum+=v});
[].forEach.call(c.querySelectorAll('.lv-o li'),function(li,i){var v=h[i]||0,p=tot?Math.round(v/tot*100):0;li.querySelector('.lv-br i').style.width=(tampil?p:0)+'%';li.querySelector('.lv-n').textContent=tampil?v+' \u00b7 '+p+'%':'';li.classList.toggle('ok',!!q.kk&&kk.indexOf(String(i))>=0);if(sum){var a0=acc;acc+=v/sum*360;stop.push(WARNA[i%8]+' '+a0.toFixed(1)+'deg '+acc.toFixed(1)+'deg')}});
if(pi){pi.style.background=tampil&&stop.length?'conic-gradient('+stop.join(',')+')':'#eef0f4';pi.setAttribute('aria-label',tampil?'Diagram lingkaran: '+h.map(function(v,i){return String.fromCharCode(65+i)+' '+v}).join(', '):'Hasil disembunyikan')}}
else{var all=[],m=A[id]||{},j;for(j in m)all.push(m[j]);all.sort(function(a,b){return b.i-a.i});
var vis=all.filter(function(y){return !y.h}),hid=all.filter(function(y){return y.h}),box=c.querySelector('.lv-aw'),dl=box.querySelector('.lv-hid');if(dl)buka[id]=dl.open;
c.querySelector('.lv-cn').textContent=vis.length+' jawaban'+(hid.length&&!L.bersih?' \u00b7 '+hid.length+' tersembunyi':'');tekan(c,'.lv-bs',sorot,'Semua jawaban','Layar sorotan');tekan(c,'.lv-bm',!!st.mod,'Moderasi aktif','Moderasi');
box.innerHTML='';
if(!tampil)box.appendChild(E('p','lv-kos','Jawaban belum ditampilkan di layar.'));
else{var pin=vis.filter(function(y){return y.s});
if(t==='c'&&!sorot)box.appendChild(awan(vis));
var ls=E('div','lv-ls'),daftar=sorot?pin:pin.concat(vis.filter(function(y){return !y.s}));
if(t==='c'&&!sorot){var dd=E('details','lv-all');dd.open=!!buka[id+'a'];dd.ontoggle=function(){buka[id+'a']=dd.open};dd.appendChild(E('summary',null,'Lihat semua ide ('+vis.length+')'));daftar.slice(0,80).forEach(function(y){ls.appendChild(kartu(id,y))});dd.appendChild(ls);box.appendChild(dd)}
else{daftar.slice(0,80).forEach(function(y){ls.appendChild(kartu(id,y))});if(!daftar.length)ls.appendChild(E('p','lv-kos',sorot?'Belum ada jawaban yang disorot. Tekan Sorot pada jawaban yang ingin ditampilkan.':'Jawaban murid akan muncul di sini.'));box.appendChild(ls)}}
if(hid.length&&!L.bersih){var dt=E('details','lv-hid');dt.open=!!buka[id];dt.appendChild(E('summary',null,(st.mod?'Menunggu persetujuan atau disembunyikan (':'Disembunyikan (')+hid.length+')'));var lh=E('div','lv-ls');hid.slice(0,80).forEach(function(y){lh.appendChild(kartu(id,y))});dt.appendChild(lh);box.appendChild(dt)}}
});detik()}
function detik(){if(!st)return;var now=Date.now(),ada=false;C.forEach(function(c){var q=st.q[c.getAttribute('data-lq')],e=c.querySelector('.lv-tm');if(!q||!e)return;if(q.bt&&q.bt>now){ada=true;var s=Math.ceil((q.bt-now)/1000);e.textContent='\u23F1 '+Math.floor(s/60)+':'+('0'+s%60).slice(-2)}else if(q.bt&&q.o){e.textContent='Waktu habis';if(!q.hb){q.hb=1;gambar()}}else e.textContent=q.o?'':'Ditutup'})}
setInterval(detik,1000);
function terima(d){if(d.full)A={};for(var q in d.a){A[q]=A[q]||{};d.a[q].forEach(function(y){A[q][y.i]=y})}var now=Date.now();for(var k in d.q)d.q[k].bt=d.q[k].sisa?now+d.q[k].sisa:0;st=d;status('');gambar();if(window.AXT)window.AXT(d);lapor({n:d.n,kode:d.kode})}
function selesai(){if(!hidup)return;hidup=false;clearInterval(ping);R.classList.remove('lvh');C.forEach(function(c){var p=E('p','lv-sel','Sesi Interaksi Kelas sudah selesai. Ringkasan hasil tersimpan di Riwayat pada tab Interaksi Kelas.');c.insertBefore(p,c.querySelector('.lv-q'));var g=c.querySelector('.lv-gab');if(g)g.innerHTML=''});if(window.AXT)window.AXT({selesai:1});lapor({selesai:1})}
function sambung(){try{ws=new WebSocket(L.ws+'?peran=guru')}catch(x){status('Sambungan gagal');return}
ws.onopen=function(){tunda=1000;gagal=0;ws.send(JSON.stringify({t:'h',k:L.k}));if(geser)kirim({t:'g',q:aktif(),p:letak()});clearInterval(ping);ping=setInterval(function(){if(ws&&ws.readyState===1)ws.send('ping')},40000)};
ws.onmessage=function(e){if(e.data==='pong')return;var d;try{d=JSON.parse(e.data)}catch(x){return}if(d.t==='sg')terima(d);else if(d.t==='end')selesai()};
ws.onclose=function(e){clearInterval(ping);if(!hidup)return;if(e.code===4003||e.code===4004){selesai();return}if(++gagal>8){status('Tidak tersambung. Sesi mungkin sudah berakhir.');return}status('Menyambung ulang\u2026');setTimeout(sambung,tunda);tunda=Math.min(tunda*2,15000)}}
sambung();
})();
`;
