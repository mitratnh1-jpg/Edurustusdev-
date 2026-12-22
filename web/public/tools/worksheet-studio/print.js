/* Worksheet Studio: tata letak cetak (A4 atau F4) untuk "Simpan sebagai PDF" lewat dialog cetak peramban.
   Hanya membangun DOM statis dari data lembar; tanpa jaringan dan tanpa HTML mentah (semua teks lewat node teks). */
var WSP=(function(){
'use strict';
var W=WSE,h=W.h,lines=W.lines,okSrc=W.okSrc;
var PAPER={a4:{n:'A4',w:210,h:297},f4:{n:'F4',w:215,h:330}},MARGIN=15;
var ANS={mc:1,multi:1,short:1,essay:1,blank:1,match:1,order:1,sort:1,table:1,checklist:1,photo:1,draw:1,reflect:1,rubric:1};
var IDL={nama:'Nama',panggilan:'Nama panggilan',kode:'Kode peserta'};
function L(i){return String.fromCharCode(65+i)}
function strip(s){return String(s).replace(/^\*\s*/,'')}
function shuf(n,seed){var r=[],i,j,t,s=0;for(i=0;i<n;i++)r.push(i);for(i=0;i<seed.length;i++)s=(s*31+seed.charCodeAt(i))>>>0;for(i=n-1;i>0;i--){s=(s*1664525+1013904223)>>>0;j=s%(i+1);t=r[i];r[i]=r[j];r[j]=t}if(n>1&&r.every(function(v,i){return v===i}))r.push(r.shift());return r}
function ln(n){var a=[],i;for(i=0;i<n;i++)a.push(h('div',{class:'pp-ln'}));return h('div',{class:'pp-lns'},a)}
function pairs(b){return lines(b.pairs).map(function(l){var i=l.indexOf('=');return i<0?[l,'']:[l.slice(0,i).trim(),l.slice(i+1).trim()]})}
function sortData(b){var c=lines(b.cats);return{c:c,i:lines(b.items).map(function(l){var k=l.lastIndexOf('='),n=k<0?'':l.slice(k+1).trim();return{t:k<0?l:l.slice(0,k).trim(),k:c.findIndex(function(x){return x.toLowerCase()===n.toLowerCase()})}})}}
function blanks(text){var out=[],re=/\[([^\]]+)\]/g,l=0,m,s=String(text||'');while((m=re.exec(s))){out.push(s.slice(l,m.index),h('span',{class:'pp-bl'}));l=re.lastIndex}out.push(s.slice(l));return out}
function blankKeys(text){var a=[],re=/\[([^\]]+)\]/g,m,s=String(text||'');while((m=re.exec(s)))a.push(m[1].split('|')[0].trim());return a}
function opt(kind,text,i){return h('div',{class:'pp-opt'},h('span',{class:'pp-mk pp-'+kind}),i==null?'':L(i)+'. ',text)}

/* Satu blok -> elemen cetak. n = nomor soal (kosong untuk blok non-soal). */
function block(b,n){var t=b.type,q=String(b.q||''),w=h('div',{class:'pp-b pp-t-'+t}),i,o,d;
function head(note){w.append(h('div',{class:'pp-q'},h('span',{class:'pp-n'},n+'.'),h('div',{class:'pp-qt'},q,note?h('em',{class:'pp-nt'},' '+note):null)))}
if(t==='heading'){return h('div',{class:'pp-h'},b.text||'')}
if(t==='text'){return h('p',{class:'pp-p'},b.text||'')}
if(t==='image'){return okSrc(b.src)?h('figure',{class:'pp-fig pp-b'},h('img',{src:WSE.drive(b.src),alt:b.alt||''}),b.alt?h('figcaption',{},b.alt):null):h('span')}
if(t==='media'){w.append(h('div',{class:'pp-media'},h('b',{},'Media: '+(q||'Audio atau video')),h('div',{class:'pp-url'},String(b.src||'')),b.alt?h('div',{class:'pp-nt'},'Transkrip atau deskripsi: '+b.alt):null));return w}
if(t==='dengar'){w.append(h('div',{class:'pp-media'},h('b',{},q||'Listening'),h('div',{class:'pp-nt'},'Simak teks yang dibacakan guru.')));return w}
if(t==='timer'){w.append(h('div',{class:'pp-time'},(q||'Waktu kerja')+':  mulai ................  selesai ................  lama ............ menit'));return w}
if(t==='mc'){head();o=lines(b.opts).map(strip);o.forEach(function(x,k){w.append(opt('c',x,k))})}
else if(t==='multi'){head('(pilih semua yang benar)');o=lines(b.opts).map(strip);o.forEach(function(x,k){w.append(opt('s',x,k))})}
else if(t==='short'){head();w.append(ln(1))}
else if(t==='essay'||t==='reflect'){head();w.append(ln(5))}
else if(t==='blank'){w.append(h('div',{class:'pp-q'},h('span',{class:'pp-n'},n+'.'),h('div',{class:'pp-qt'},q||'Lengkapi kalimat berikut.')));w.append(h('p',{class:'pp-sent'},blanks(b.text)))}
else if(t==='match'){head('(tulis huruf pasangan yang tepat pada kotak)');var pr=pairs(b),ord=shuf(pr.length,String(b.id||'m'));w.append(h('div',{class:'pp-2c'},h('div',{},pr.map(function(p,k){return h('div',{class:'pp-mr'},h('span',{class:'pp-bx'}),(k+1)+'. '+p[0])})),h('div',{},ord.map(function(k,j){return h('div',{class:'pp-mr pp-r'},L(j)+'. '+pr[k][1])}))))}
else if(t==='order'){head('(tulis nomor urutan yang benar pada kotak)');var it=lines(b.items),oi=shuf(it.length,String(b.id||'o'));w.append(h('div',{},oi.map(function(k){return h('div',{class:'pp-mr'},h('span',{class:'pp-bx'}),it[k])})))}
else if(t==='sort'){head('(kelompokkan butir berikut ke kategori yang tepat)');d=sortData(b);var si=shuf(d.i.length,String(b.id||'s'));w.append(h('div',{class:'pp-chips'},si.map(function(k){return h('span',{class:'pp-chip'},d.i[k].t)})),h('table',{class:'pp-tb pp-sortt'},h('thead',{},h('tr',{},d.c.map(function(c){return h('th',{},c)}))),h('tbody',{},h('tr',{},d.c.map(function(){return h('td',{})})))))}
else if(t==='table'){head();var cols=lines(b.cols),rows=lines(b.rows);w.append(h('table',{class:'pp-tb'},h('thead',{},h('tr',{},h('th',{}),cols.map(function(c){return h('th',{},c)}))),h('tbody',{},rows.map(function(r){return h('tr',{},h('th',{class:'pp-rh'},r),cols.map(function(){return h('td',{})}))}))))}
else if(t==='checklist'){head();lines(b.items).forEach(function(x){w.append(opt('s',x))})}
else if(t==='rubric'){head('(lingkari skor 1 sampai 4)');w.append(h('table',{class:'pp-tb pp-rb'},h('thead',{},h('tr',{},h('th',{},'Kriteria'),[1,2,3,4].map(function(k){return h('th',{class:'pp-sc'},String(k))}))),h('tbody',{},lines(b.items).map(function(r){return h('tr',{},h('td',{},r),[1,2,3,4].map(function(){return h('td',{class:'pp-sc'},h('span',{class:'pp-mk pp-c'}))}))}))))}
else if(t==='photo'){head();w.append(h('div',{class:'pp-box'},'Tempel atau lampirkan foto di sini'))}
else if(t==='draw'){head();w.append(h('div',{class:'pp-box pp-tall'}))}
else return h('span');return w}

/* Kunci jawaban untuk guru */
function keyOf(b,n){var t=b.type,a='',o,d,pr,ord,it,oi;
if(t==='mc'||t==='multi'){o=lines(b.opts);a=o.map(function(x,k){return x.charAt(0)==='*'?L(k):''}).filter(Boolean).join(', ')||'(belum ada kunci)'}
else if(t==='short')a=String(b.keys||'').trim()||'Dinilai guru';
else if(t==='blank')a=blankKeys(b.text).join('; ')||'(belum ada kunci)';
else if(t==='match'){pr=pairs(b);ord=shuf(pr.length,String(b.id||'m'));a=pr.map(function(_,k){return(k+1)+'-'+L(ord.indexOf(k))}).join(', ')}
else if(t==='order'){it=lines(b.items);oi=shuf(it.length,String(b.id||'o'));a=it.map(function(x,k){return'butir "'+x+'" = '+(k+1)}).join('; ')}
else if(t==='sort'){d=sortData(b);a=d.c.map(function(c,k){return c+': '+d.i.filter(function(x){return x.k===k}).map(function(x){return x.t}).join(', ')}).join(' | ')}
else if(t==='checklist'||t==='rubric')return null;
else a='Dinilai guru';
return h('div',{class:'pp-kr'},h('b',{},n+'.'),' ',a)}

function render(ws,o){o=o||{};var P=PAPER[o.paper]||PAPER.a4,doc=h('div',{class:'pp-paper pp-'+(PAPER[o.paper]?o.paper:'a4')+' pp-fs'+(o.fs===12?12:11)}),qn=0,idl=IDL[ws.idMode]||'Nama',meta=[],lv;
var kop=window.ALUR&&ALUR.kopNode();if(kop)doc.append(kop);
doc.append(h('h1',{class:'pp-title'},ws.title||'Lembar kerja'));
if(o.ident!==false)doc.append(h('div',{class:'pp-id'},h('div',{class:'pp-idr'},h('span',{},idl+' :'),h('i',{})),h('div',{class:'pp-idr pp-s'},h('span',{},'Kelas :'),h('i',{})),h('div',{class:'pp-idr'},h('span',{},'Tanggal :'),h('i',{})),h('div',{class:'pp-idr pp-s pp-sc2'},h('span',{},'Nilai :'),h('i',{}))));
lv=[ws.level,ws.kelas?'Kelas '+ws.kelas:'',ws.fase?'Fase '+ws.fase:''].filter(Boolean).join(' · ');
if(ws.subject)meta.push(['Mata pelajaran',ws.subject]);if(lv)meta.push(['Jenjang / kelas / fase',lv]);if(o.cp!==false&&ws.cp)meta.push(['Capaian Pembelajaran',ws.cp]);if(ws.desc)meta.push(['Petunjuk',ws.desc]);
if(meta.length)doc.append(h('table',{class:'pp-meta'},h('tbody',{},meta.map(function(m){return h('tr',{},h('th',{},m[0]),h('td',{},m[1]))}))));
var keys=[];
ws.blocks.forEach(function(b){var n=ANS[b.type]?++qn:0,e=block(b,n),k;doc.append(e);if(o.key&&ANS[b.type]){k=keyOf(b,n);if(k)keys.push(k)}if(o.key&&b.type==='dengar'&&b.text)keys.push(h('div',{class:'pp-kr'},h('b',{},'Teks audio '+(b.q||'Listening')+':'),' ',b.text))});
if(!ws.blocks.length)doc.append(h('p',{class:'pp-p pp-nt'},'Lembar ini belum memiliki blok.'));
if(o.key)doc.append(h('section',{class:'pp-key'},h('h2',{},'Kunci jawaban (untuk guru)'),h('p',{class:'pp-nt'},ws.title||''),keys.length?keys:h('p',{class:'pp-nt'},'Tidak ada soal yang memiliki kunci.')));
return doc}

/* Mengatur ukuran kertas dan margin untuk dialog cetak lewat CSSOM (aman untuk CSP tanpa gaya sebaris). */
function page(paper){var P=PAPER[paper]||PAPER.a4,ss=document.styleSheets,sh=null,i,r;
for(i=0;i<ss.length;i++){try{if(ss[i].href&&/print\.css(\?|$)/.test(ss[i].href)){sh=ss[i];break}}catch(e){}}
if(!sh)return false;
for(i=sh.cssRules.length-1;i>=0;i--){r=sh.cssRules[i];if(r.type===6||/^@page/.test(r.cssText||''))sh.deleteRule(i)}
var base='size:'+P.w+'mm '+P.h+'mm;margin:'+MARGIN+'mm '+MARGIN+'mm '+(MARGIN+3)+'mm';
try{sh.insertRule('@page{'+base+';@bottom-center{content:counter(page) " / " counter(pages);font:9pt Arial,sans-serif;color:#555}}',sh.cssRules.length)}catch(e){try{sh.insertRule('@page{'+base+'}',sh.cssRules.length)}catch(e2){return false}}
return true}

return{PAPER:PAPER,render:render,page:page,keyOf:keyOf}})();
