/* Worksheet Studio: template Excel, pembaca Excel/CSV/Markdown, dan pembuat prompt.
   Tanpa pustaka luar dan tanpa jaringan: berkas dibaca di peramban guru. Tidak ada layanan AI di dalam aplikasi;
   guru memakai asisten AI pilihan sendiri lewat prompt siap salin. */
var WSX=(function(){
'use strict';
var enc=new TextEncoder(),dec=new TextDecoder();

/* Jenis blok: [kunci, label, [kolom B, kolom C, kolom D], petunjuk pengisian, contoh]
   Kunci kolom harus sama dengan kolom pada jenis blok di app.js. */
var SP=[
['heading','Judul bagian',['text'],'B = teks judul'],
['text','Teks atau petunjuk',['text'],'B = isi teks'],
['media','Audio atau video',['q','src','alt'],'B = judul media, C = tautan https (YouTube/audio/video), D = deskripsi atau transkrip'],
['dengar','Listening',['q','text','lang'],'B = judul, C = teks yang dibacakan suara, D = kode bahasa (id-ID, en-GB, ar-SA)'],
['image','Gambar',[null,'src','alt'],'C = tautan gambar https, D = deskripsi gambar'],
['mc','Pilihan ganda',['q','opts'],'B = pertanyaan, C = pilihan (satu per baris; awali jawaban benar dengan *)'],
['multi','Pilihan jamak',['q','opts'],'B = pertanyaan, C = pilihan (satu per baris; awali SETIAP jawaban benar dengan *)'],
['short','Jawaban singkat',['q',null,'keys'],'B = pertanyaan, D = kata kunci jawaban benar dipisah koma (boleh kosong)'],
['essay','Uraian',['q'],'B = pertanyaan'],
['blank','Isian kalimat',['q','text'],'B = petunjuk, C = kalimat dengan jawaban di dalam [kurung siku]'],
['match','Memasangkan',['q','pairs'],'B = petunjuk, C = pasangan "kiri = kanan" (satu per baris)'],
['order','Mengurutkan',['q','items'],'B = petunjuk, C = urutan yang benar (satu per baris)'],
['sort','Mengelompokkan',['q','items','cats'],'B = petunjuk, C = butir "butir = kategori" (satu per baris), D = kategori (satu per baris)'],
['table','Tabel isian',['q','rows','cols'],'B = judul tabel, C = baris (satu per baris), D = kolom (satu per baris)'],
['checklist','Checklist',['q','items'],'B = judul, C = butir (satu per baris), F = kunci langkah (ya/tidak)'],
['photo','Foto bukti',['q'],'B = petunjuk foto'],
['draw','Papan gambar',['q'],'B = petunjuk menggambar'],
['timer','Pengatur waktu',['q'],'B = label (boleh kosong)'],
['reflect','Refleksi',['q'],'B = pertanyaan refleksi'],
['rubric','Penilaian diri',['q','items'],'B = judul, C = kriteria (satu per baris)']];
var SPEC={},LISTK={opts:1,pairs:1,items:1,cats:1,cols:1,rows:1},LEVELS=['SD','SMP','SMA','SMK','Umum'];
SP.forEach(function(s){SPEC[s[0]]=s});
var ANSW={mc:1,multi:1,short:1,essay:1,blank:1,match:1,order:1,sort:1,table:1,checklist:1,photo:1,draw:1,reflect:1,rubric:1};
var KEYD={'teks':'text','teks audio':'text','naskah':'text','transkrip':'text','bahasa':'lang','kode bahasa':'lang'};
var DEF={dengar:'Listening',timer:'Waktu kerja',draw:'Gambarlah hasil pengamatanmu.',photo:'Unggah foto hasil kerja'};
function nn(s){return String(s==null?'':s).toLowerCase().replace(/[()_\-\/:]/g,' ').replace(/\s+/g,' ').trim()}
var ALIAS={'judul':'heading','teks':'text','petunjuk':'text','pg':'mc','pilihan ganda kompleks':'multi','isian singkat':'short','isian':'blank','esai':'essay','essay':'essay','pasangkan':'match','urutkan':'order','kelompokkan':'sort','mengelompokkan seret':'sort','tabel':'table','foto':'photo','gambar':'image','video':'media','audio':'media','menyimak':'dengar','simak':'dengar','dengarkan':'dengar','waktu':'timer','rubrik':'rubric','self assessment':'rubric'};
var LOOK={};SP.forEach(function(s){LOOK[s[0]]=s[0];LOOK[nn(s[1])]=s[0]});Object.keys(ALIAS).forEach(function(k){if(!LOOK[k])LOOK[k]=ALIAS[k]});
function typeOf(v){return LOOK[nn(v)]||''}
function yes(v){return/^(ya|y|yes|true|benar|wajib|x|1|✓|✔)$/i.test(String(v==null?'':v).trim())}
function splitList(v){v=String(v==null?'':v);var a=v.indexOf('\n')>=0?v.split(/\r?\n/):v.split(';');return a.map(function(s){return s.trim()}).filter(Boolean)}
function splitInline(v){return String(v==null?'':v).split(/[,;\n]/).map(function(s){return s.trim()}).filter(Boolean)}
function lvl(v){var s=String(v||'').trim().toUpperCase(),i;for(i=0;i<LEVELS.length;i++)if(s===LEVELS[i].toUpperCase()||s.indexOf(LEVELS[i].toUpperCase()+'/')===0)return LEVELS[i];return''}
function idm(v){var s=nn(v);return/panggilan/.test(s)?'panggilan':/kode/.test(s)?'kode':'nama'}
var ROM={i:1,ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8,ix:9,x:10,xi:11,xii:12};
/* Fase Kurikulum Merdeka dari kelas: 1-2 A, 3-4 B, 5-6 C, 7-9 D, 10 E, 11-12 F. Menerima angka atau angka Romawi. */
function faseOf(k){var s=String(k==null?'':k).trim().toLowerCase().replace(/^kelas\s*/,''),m=/^(\d{1,2})(?!\d)|^([ivx]{1,4})(?![a-z])/.exec(s),n=m?(m[1]?+m[1]:ROM[m[2]]||0):0;return n<1?'':n<=2?'A':n<=4?'B':n<=6?'C':n<=9?'D':n===10?'E':n<=12?'F':''}
function faseNorm(v){var m=/^\s*(?:fase\s*)?([A-F])(?![A-Za-z])/i.exec(String(v==null?'':v));return m?m[1].toUpperCase():''}
function newWs(){return{schemaVersion:1,title:'',level:'',kelas:'',fase:'',subject:'',cp:'',desc:'',idMode:'nama',blocks:[]}}
function mkBlock(type,cells){var sp=SPEC[type],b={type:type},i,k,v;for(i=0;i<sp[2].length;i++){k=sp[2][i];if(!k)continue;v=cells[i];b[k]=LISTK[k]?splitList(v):String(v==null?'':v).trim()}return b}
function kodeBahasa(v){var m=/^\s*([a-z]{2})(?:[-_]([a-z]{2}))?\s*$/i.exec(String(v||''));return m?m[1].toLowerCase()+(m[2]?'-'+m[2].toUpperCase():''):'id-ID'}
function defaults(b){if(!b.q&&DEF[b.type])b.q=DEF[b.type];if(b.type==='dengar')b.lang=kodeBahasa(b.lang);if(b.type==='blank'&&!b.text&&/\[[^\]]+\]/.test(b.q||'')){b.text=b.q;b.q='Lengkapi kalimat berikut.'}return b}

/* Pemeriksaan isi: mengembalikan daftar peringatan yang mudah dipahami guru */
function check(ws){var w=[],QT={mc:1,multi:1,short:1,essay:1,blank:1,match:1,order:1,sort:1,table:1,checklist:1,photo:1,draw:1,reflect:1,rubric:1};
ws.blocks.forEach(function(b,i){var p='Blok '+(i+1)+' ('+SPEC[b.type][1]+'): ',st,ok;
if(QT[b.type]&&!String(b.q||'').trim())w.push(p+'teks atau pertanyaan kosong.');
if((b.type==='heading'||b.type==='text')&&!String(b.text||'').trim())w.push(p+'teks kosong.');
if(b.type==='mc'||b.type==='multi'){st=(b.opts||[]).filter(function(x){return x.charAt(0)==='*'}).length;if((b.opts||[]).length<2)w.push(p+'minimal dua pilihan.');if(!st)w.push(p+'belum ada jawaban benar (awali dengan *).');else if(b.type==='mc'&&st>1)w.push(p+'hanya boleh satu jawaban benar; gunakan Pilihan jamak.')}
if(b.type==='dengar'&&!String(b.text||'').trim())w.push(p+'teks yang dibacakan masih kosong.');
if(b.type==='blank'&&!/\[[^\]]+\]/.test(b.text||''))w.push(p+'tulis jawaban di dalam [kurung siku].');
if(b.type==='match'&&((b.pairs||[]).length<2||(b.pairs||[]).some(function(x){return x.indexOf('=')<0})))w.push(p+'butuh minimal dua pasangan berbentuk "kiri = kanan".');
if(b.type==='order'&&(b.items||[]).length<2)w.push(p+'minimal dua butir.');
if(b.type==='sort'){ok=(b.cats||[]).length>=2&&(b.items||[]).length&&(b.items||[]).every(function(x){var k=x.lastIndexOf('='),n=k<0?'':x.slice(k+1).trim().toLowerCase();return(b.cats||[]).some(function(c){return c.toLowerCase()===n})});if(!ok)w.push(p+'butuh minimal dua kategori dan butir berbentuk "butir = kategori" yang cocok dengan kategorinya.')}
if(b.type==='table'&&(!(b.cols||[]).length||!(b.rows||[]).length))w.push(p+'kolom atau baris masih kosong.');
if((b.type==='checklist'||b.type==='rubric')&&!(b.items||[]).length)w.push(p+'belum ada butir.');
if(b.type==='media'&&!/^https:\/\//i.test(b.src||''))w.push(p+'tautan harus diawali https://.');
if(b.type==='image'&&!/^https:\/\//i.test(b.src||''))w.push(p+'tautan gambar harus diawali https://. Gambar bisa juga diunggah di editor.')});
if(w.length>30){var n=w.length-30;w=w.slice(0,30);w.push('Dan '+n+' catatan lain.')}return w}

/* ---------- CSV ---------- */
function parseCsv(t){t=String(t||'').replace(/^\uFEFF/,'');var f=t.split(/\r?\n/)[0]||'',d=[',',';','\t'].map(function(c){return[c,f.split(c).length]}).sort(function(a,b){return b[1]-a[1]})[0][0],rows=[],r=[],c='',q=false,i,ch;
for(i=0;i<t.length;i++){ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}else if(ch==='"')q=true;else if(ch===d){r.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;r.push(c);rows.push(r);r=[];c=''}else c+=ch}
if(c!==''||r.length){r.push(c);rows.push(r)}return rows}

/* ---------- ZIP dan XLSX (baca) ---------- */
function u16(b,o){return b[o]|(b[o+1]<<8)}
function u32(b,o){return(b[o]|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24))>>>0}
function unzip(buf){var b=new Uint8Array(buf),eo=-1,i,n,off,files={},total=0;
for(i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(u32(b,i)===0x06054b50){eo=i;break}
if(eo<0)return Promise.reject(new Error('Berkas ini bukan Excel (.xlsx) yang valid. Simpan dari Excel atau Google Sheets sebagai .xlsx.'));
n=u16(b,eo+10);off=u32(b,eo+16);
for(i=0;i<n;i++){if(u32(b,off)!==0x02014b50)break;
var me=u16(b,off+10),cs=u32(b,off+20),us=u32(b,off+24),nl=u16(b,off+28),el=u16(b,off+30),cl=u16(b,off+32),lo=u32(b,off+42),nm=dec.decode(b.subarray(off+46,off+46+nl));off+=46+nl+el+cl;
if(!/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^\/]+\.xml)$/.test(nm))continue;
total+=us;if(us>30e6||total>60e6)return Promise.reject(new Error('Isi berkas terlalu besar setelah diekstrak.'));
var ds=lo+30+u16(b,lo+26)+u16(b,lo+28);files[nm]={m:me,d:b.subarray(ds,ds+cs)}}
return Promise.all(Object.keys(files).map(function(k){var f=files[k];
if(f.m===0){files[k]=dec.decode(f.d);return}
if(f.m!==8)throw new Error('Metode kompresi berkas tidak didukung.');
if(typeof DecompressionStream==='undefined')throw new Error('Peramban ini terlalu lama untuk membaca Excel. Perbarui Chrome atau Safari, atau pakai CSV atau Markdown.');
var s=new DecompressionStream('deflate-raw'),w=s.writable.getWriter();w.write(f.d);w.close();
return new Response(s.readable).arrayBuffer().then(function(ab){files[k]=dec.decode(ab)})})).then(function(){return files})}
function unx(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,function(_,d){return String.fromCodePoint(+d)}).replace(/&#x([0-9a-f]+);/gi,function(_,h){return String.fromCodePoint(parseInt(h,16))}).replace(/&amp;/g,'&')}
function attr(tag,n){var m=new RegExp('(?:^|\\s)'+n+'="([^"]*)"').exec(tag);return m?unx(m[1]):''}
function tx(x){return unx((x.replace(/<rPh\b[\s\S]*?<\/rPh>/g,'').match(/<t(?:\s[^>]*)?>[\s\S]*?<\/t>/g)||[]).map(function(t){return t.replace(/<[^>]+>/g,'')}).join(''))}
function colIx(r){var m=/^([A-Z]+)/.exec(r),n=0,i;if(!m)return-1;for(i=0;i<m[1].length;i++)n=n*26+m[1].charCodeAt(i)-64;return n-1}
function sheetRows(xml,ss){var rows=[],n=0;(xml.match(/<row\b[^>]*?(?:\/>|>[\s\S]*?<\/row>)/g)||[]).forEach(function(rx){var rn=+attr(rx.slice(0,rx.indexOf('>')+1),'r')||n+1,row=[];n=rn;if(rn>5000)return;
(rx.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g)||[]).forEach(function(c){var head=c.slice(0,c.indexOf('>')+1),ix=colIx(attr(head,'r')),t=attr(head,'t'),v=/<v>([\s\S]*?)<\/v>/.exec(c),val='';if(ix<0||ix>25)return;
if(t==='s'&&v)val=ss[+v[1]]||'';else if(t==='inlineStr')val=tx(c);else if(t==='b'&&v)val=v[1]==='1'?'ya':'tidak';else if(v)val=unx(v[1]);row[ix]=val});
for(var i=0;i<row.length;i++)if(row[i]==null)row[i]='';rows[rn-1]=row});
for(var j=0;j<rows.length;j++)if(!rows[j])rows[j]=[];return rows}
/* Mengembalikan {nama sheet: baris[]} berurutan sesuai buku kerja */
function readXlsx(buf){return unzip(buf).then(function(f){var ss=[],sx=f['xl/sharedStrings.xml'],wb=f['xl/workbook.xml'],rl=f['xl/_rels/workbook.xml.rels'],out={},list=[],rel={};
if(!wb)throw new Error('Berkas ini bukan Excel (.xlsx) yang valid.');
if(sx)(sx.match(/<si\s*\/>|<si\b[^>]*>[\s\S]*?<\/si>/g)||[]).forEach(function(si){ss.push(tx(si))});
if(rl)(rl.match(/<Relationship\b[^>]*>/g)||[]).forEach(function(r){rel[attr(r,'Id')]=attr(r,'Target')});
(wb.match(/<sheet\b[^>]*>/g)||[]).forEach(function(s){var id=attr(s,'r:id'),t=rel[id]||'',p=t.charAt(0)==='/'?t.slice(1):'xl/'+t.replace(/^\.\//,'');list.push([attr(s,'name'),p])});
if(!list.length)Object.keys(f).filter(function(k){return/^xl\/worksheets\//.test(k)}).sort().forEach(function(k,i){list.push(['Sheet'+(i+1),k])});
list.forEach(function(s){if(f[s[1]])out[s[0]]=sheetRows(f[s[1]],ss)});
if(!Object.keys(out).length)throw new Error('Tidak ada lembar (sheet) yang bisa dibaca di berkas Excel ini.');return out})}

/* ---------- Baris tabel -> lembar kerja ---------- */
function rowsToBlocks(rows,ws,w){var n=0;rows.forEach(function(r,i){r=r||[];if(!r.some(function(x){return String(x==null?'':x).trim()}))return;
var a=String(r[0]==null?'':r[0]).trim(),t=typeOf(a);if(!t){if(nn(a)==='jenis'||nn(a)==='jenis blok'||nn(a)==='type')return;w.push('Baris '+(i+1)+': jenis "'+a+'" tidak dikenal'+(a?'':' (kolom Jenis kosong)')+', baris dilewati.');return}
var b=defaults(mkBlock(t,[r[1],r[2],r[3]]));if(ANSW[t])b.req=yes(r[4]);if(t==='checklist')b.gate=yes(r[5]);ws.blocks.push(b);n++});return n}
function infoToWs(rows,ws){(rows||[]).forEach(function(r){r=r||[];var k=nn(r[0]),v=String(r[1]==null?'':r[1]).trim();if(!v)return;
if(/^judul/.test(k))ws.title=v;else if(/^jenjang/.test(k))ws.level=lvl(v);else if(/^kelas/.test(k))ws.kelas=v.slice(0,20);else if(/^fase/.test(k))ws.fase=faseNorm(v);else if(/^(mata pelajaran|mapel|kompetensi)/.test(k))ws.subject=v;else if(/^(capaian|cp\b)/.test(k))ws.cp=v;else if(/^(petunjuk|deskripsi)/.test(k))ws.desc=v;else if(/^identitas/.test(k))ws.idMode=idm(v)})}
function sheetsToWs(sheets){var names=Object.keys(sheets),ws=newWs(),w=[],info=names.filter(function(x){return nn(x)==='info'})[0],blok=names.filter(function(x){return nn(x)==='blok'})[0],i,r;
if(!blok)for(i=0;i<names.length&&!blok;i++){if(nn(names[i])==='contoh')continue;r=(sheets[names[i]]||[]).filter(function(x){return x&&x.some(function(y){return String(y).trim()})})[0];if(r&&nn(r[0])==='jenis')blok=names[i]}
if(!blok){var rest=names.filter(function(x){return nn(x)!=='info'&&nn(x)!=='petunjuk'&&nn(x)!=='jenis'&&nn(x)!=='contoh'});blok=rest[0]||names[0]}
if(info)infoToWs(sheets[info],ws);rowsToBlocks(sheets[blok]||[],ws,w);return finish(ws,w)}
function finish(ws,w){if(ws.kelas&&!ws.fase)ws.fase=faseOf(ws.kelas);return{ws:ws,warnings:w.concat(check(ws))}}

/* ---------- Markdown ---------- */
var KEY={'wajib':'req','kata kunci':'keys','kunci jawaban':'keys','kunci langkah':'gate','kunci':'*','kategori':'cats','kolom':'cols','baris':'rows','kalimat':'text','tautan':'src','link':'src','url':'src','deskripsi':'alt','transkrip':'alt'};
var HKEY={'jenjang':'level','kelas':'kelas','fase':'fase','cp':'cp','capaian pembelajaran':'cp','capaian':'cp','mata pelajaran':'subject','mapel':'subject','kompetensi keahlian':'subject','petunjuk':'desc','petunjuk umum':'desc','deskripsi':'desc','identitas':'idMode','identitas murid':'idMode'};
function parseMd(text){var ws=newWs(),w=[],cur=null,L=String(text||'').replace(/^\uFEFF/,'').replace(/^[ \t]*```[a-z]*[ \t]*$/gim,'').split(/\r?\n/),i,m;
function push(){if(cur&&!cur.skip){defaults(cur.b);ws.blocks.push(cur.b)}cur=null}
function start(t,rest){push();var s=SPEC[t],b={type:t},j,k;for(j=0;j<s[2].length;j++){k=s[2][j];if(k)b[k]=LISTK[k]?[]:''}cur={b:b};k=s[2][0];if(k)b[k]=rest||'';else if(rest&&/^https:\/\//i.test(rest))b.src=rest}
for(i=0;i<L.length;i++){var t=L[i].replace(/\*\*/g,'').replace(/^\s*>\s?/,'').trim();if(!t)continue;
if((m=/^@\s*(\S+)\s*(.*)$/.exec(t))){var tok=m[1].replace(/[:：]+$/,''),rest=m[2],ty=typeOf(tok),fw;
if(!ty&&rest){fw=rest.split(/\s+/)[0].replace(/[:：]+$/,'');ty=typeOf(tok+' '+fw);if(ty)rest=rest.slice(rest.indexOf(fw)+fw.length)}
rest=rest.replace(/^[:：]\s*/,'').trim();
if(!ty){push();cur={skip:1};w.push('Baris '+(i+1)+': jenis "'+tok+'" tidak dikenal, bagian ini dilewati.');continue}
start(ty,rest);continue}
if((m=/^(#{1,6})\s+(.*)$/.exec(t))){var hx=m[2].replace(/\s*#+\s*$/,'').trim();if(!ws.title&&!ws.blocks.length&&!cur)ws.title=hx;else start('heading',hx);continue}
if(!cur){if((m=/^([^:]{2,30}):\s*(.*)$/.exec(t))){var hk=HKEY[nn(m[1])];if(hk==='level')ws.level=lvl(m[2]);else if(hk==='idMode')ws.idMode=idm(m[2]);else if(hk==='fase')ws.fase=faseNorm(m[2]);else if(hk==='kelas')ws.kelas=m[2].trim().slice(0,20);else if(hk)ws[hk]=m[2].trim();else if(/^judul/.test(nn(m[1]))&&!ws.title)ws.title=m[2].trim()}continue}
if(cur.skip)continue;
var bt=cur.b.type,sp=SPEC[bt][2];
if(bt==='dengar'&&(m=/^([^:：]{2,24})[:：]\s*(.*)$/.exec(t))&&KEYD[nn(m[1])]){cur.b[KEYD[nn(m[1])]]=m[2].trim();continue}
if((m=/^([^:：]{2,24})[:：]\s*(.*)$/.exec(t))&&KEY[nn(m[1])]){var kk=KEY[nn(m[1])],vv=m[2].trim();if(kk==='*')kk=bt==='checklist'?'gate':'keys';
if(kk==='req'||kk==='gate'){if(kk==='gate'&&bt!=='checklist')w.push('Baris '+(i+1)+': "'+m[1]+'" hanya dipakai pada Checklist.');else cur.b[kk]=yes(vv)}
else if(kk==='keys'||kk==='cats'||kk==='cols'||kk==='rows'){if(sp.indexOf(kk)<0)w.push('Baris '+(i+1)+': "'+m[1]+'" tidak dipakai pada jenis '+SPEC[bt][1]+'.');else if(kk==='keys')cur.b.keys=vv;else cur.b[kk]=cur.b[kk].concat(splitInline(vv))}
else if(sp.indexOf(kk)<0)w.push('Baris '+(i+1)+': "'+m[1]+'" tidak dipakai pada jenis '+SPEC[bt][1]+'.');
else cur.b[kk]=vv;continue}
if(bt==='dengar'){cur.b.text+=(cur.b.text?'\n':'')+t;continue}
if((m=/^(?:[-•+]\s*(?=\*)|[-•+]\s+|\d+[.)]\s+)(.*)$/.exec(t))){var lk=sp[1];if(lk&&LISTK[lk])cur.b[lk].push(m[1].trim());else w.push('Baris '+(i+1)+': daftar tidak dipakai pada jenis '+SPEC[bt][1]+', baris dilewati.');continue}
var mk=sp[0];if(mk)cur.b[mk]=(cur.b[mk]?cur.b[mk]+'\n':'')+t}
push();
if(!ws.blocks.length)w.push('Tidak ada blok yang terbaca. Pastikan tiap blok diawali tanda @ dan jenisnya, misalnya "@mc Pertanyaan?".');
return finish(ws,w)}

/* Titik masuk teks tempel: JSON (lama) atau Markdown */
function parseText(t){t=JALUR_PROMPT.bersih(t);var s=t.replace(/^```[a-z]*\s*|\s*```$/gi,'').trim();
if(s.charAt(0)==='{'){var a=s.indexOf('{'),z=s.lastIndexOf('}'),o;try{o=JSON.parse(s.slice(a,z+1))}catch(e){throw new Error('JSON tidak dapat dibaca. Minta AI membalas dengan Markdown sesuai prompt.')}if(o&&o.format==='rutus-worksheet-backup')throw new Error('Ini berkas cadangan. Gunakan "Impor lembar atau pulihkan cadangan" di bagian bawah.');o.schemaVersion=1;return{ws:o,warnings:[],format:'JSON'}}
var r=parseMd(s);r.format='Markdown';return r}

/* Titik masuk berkas: File -> Promise({ws,warnings,format}) */
function fromFile(file){var nm=String(file.name||''),ext=nm.split('.').pop().toLowerCase(),base=nm.replace(/\.[^.]+$/,'');
if(file.size>8e6)return Promise.reject(new Error('Berkas lebih dari 8 MB.'));
function fin(r,f){r.format=f;if(!r.ws.title)r.ws.title=base.slice(0,120);return r}
if(ext==='xlsx'||ext==='xlsm')return file.arrayBuffer().then(readXlsx).then(function(s){return fin(sheetsToWs(s),'Excel')});
if(ext==='xls')return Promise.reject(new Error('Format .xls lama tidak didukung. Simpan ulang sebagai .xlsx.'));
if(ext==='csv')return file.text().then(function(t){var ws=newWs(),w=[];rowsToBlocks(parseCsv(t),ws,w);return fin(finish(ws,w),'CSV')});
if(ext==='md'||ext==='markdown'||ext==='txt'||ext==='json')return file.text().then(function(t){return fin(parseText(t),ext==='json'?'JSON':ext==='txt'?'Teks':'Markdown')});
return Promise.reject(new Error('Format .'+ext+' tidak didukung. Gunakan .xlsx, .csv, .md, atau .txt.'))}

/* ---------- Prompt untuk AI ---------- */
var MD=['# Judul lembar kerja','jenjang: SMP','kelas: 7','fase: D','mata pelajaran: IPA','cp: Ringkasan capaian pembelajaran yang relevan.','petunjuk: Petunjuk singkat untuk murid.','identitas: nama','','@heading Judul bagian','@text Teks bacaan atau petunjuk.','@mc Pertanyaan pilihan ganda?','- *Jawaban benar','- Pilihan lain','- Pilihan lain','wajib: ya','@multi Pilih semua yang benar.','- *Benar','- *Benar juga','- Salah','@short Pertanyaan jawaban singkat?','kata kunci: kata1, kata2','@blank Lengkapi kalimat.','kalimat: Ibu kota Indonesia adalah [Jakarta].','@match Pasangkan dengan benar.','- Kiri 1 = Kanan 1','- Kiri 2 = Kanan 2','@order Urutkan tahapan berikut.','- Tahap pertama','- Tahap kedua','@sort Kelompokkan butir berikut.','kategori: Kategori A, Kategori B','- Butir 1 = Kategori A','- Butir 2 = Kategori B','@table Tabel pengamatan','kolom: Hasil, Keterangan','- Percobaan 1','- Percobaan 2','@checklist Persiapan alat','kunci langkah: ya','- Butir 1','- Butir 2','@essay Pertanyaan uraian.','@reflect Apa yang paling kamu pelajari?','@rubric Penilaian diri','- Pemahaman','- Hasil'];
function contohMd(o,jl){var isi={jenjang:o.level,kelas:o.kelas,fase:o.fase,'mata pelajaran':o.subject};return MD.map(function(b){var k=b.split(': ')[0];return isi[k]?k+': '+isi[k]:jl.dengar&&/^@mc /.test(b)?'@dengar Judul listening\nteks: Teks yang dibacakan suara.\nbahasa: '+JALUR_PROMPT.kode(jl)+'\n'+b:b}).join('\n')}
function prompt(o){var J=JALUR_PROMPT,jl=J.baca({teks:o.context,mapel:o.subject,kelas:o.kelas,jenjang:o.level,topik:o.topic,tujuan:o.goal}),BP=SP.filter(function(s){return s[0]==='dengar'?jl.dengar:jl.tautan.length||s[0]!=='media'&&s[0]!=='image'}),ar=J.arah(jl,'lkpd'),kinds=(o.kinds||[]).map(function(k){return SPEC[k]?SPEC[k][1]:''}).filter(Boolean),xl=o.mode==='xlsx',p=[
'Anda perancang lembar kerja murid (LKPD) digital '+(jl.asing?'Bahasa '+jl.bahasa.nama+' dengan petunjuk berbahasa Indonesia':'berbahasa Indonesia')+'. Kerjakan langsung tanpa bertanya balik; bila data kurang, buat asumsi yang wajar.',
'Buat satu lembar kerja untuk jenjang '+o.level+(o.kelas?', kelas '+o.kelas:'')+(o.fase?' (Fase '+o.fase+')':'')+(o.subject?', mata pelajaran '+o.subject:'')+', topik "'+o.topic+'".',
'Capaian Pembelajaran (CP): '+(o.cp||'belum diisi. Tulis ringkasan CP yang sesuai fase dan mata pelajaran, dan jangan mengarang kode atau nomor resmi.')+(o.cp?' Susun aktivitas agar selaras dengan CP ini.':''),
'Tujuan pembelajaran: '+(o.goal||'sesuaikan dengan topik dan CP')+'.',
'Jumlah aktivitas interaktif: '+o.count+' (judul bagian dan teks tidak dihitung). Utamakan jenis: '+(kinds.join(', ')||'campuran')+'. Bila jumlahnya lebih sedikit dari tahap pada arah pembelajaran, gabungkan tahap; bila lebih banyak, tambah aktivitas pada tahap latihan.',''];
if(String(o.context||'').trim())p.push('Cerita guru tentang kegiatan dan cara belajar:',String(o.context).trim(),'');
p.push(o.mode==='xlsx'?ar.replace(/@([a-z]+)/g,function(m,k){return SPEC[k]?SPEC[k][1]:m}):ar,'');
if(xl){p.push('Saya melampirkan berkas template Excel Worksheet Studio. Isilah berkas itu:',
'- Sheet Info: isi kolom Nilai pada baris Judul lembar, Jenjang, Kelas, Fase (A sampai F), Mata pelajaran, Capaian Pembelajaran (CP), Petunjuk umum untuk murid, dan Identitas murid.',
'- Sheet Blok: satu blok per baris, mulai baris 2, berurutan dari atas ke bawah. Jangan mengubah nama sheet, kepala kolom, atau menambah kolom.',
'- Kolom A (Jenis) memakai nama persis dari sheet Jenis. Kolom B, C, D diisi sesuai petunjuk di sheet Jenis. Daftar dalam satu sel ditulis satu butir per baris di dalam sel.',
'- Kolom E (Wajib): ya atau tidak. Kolom F (Kunci langkah) hanya untuk Checklist: ya atau tidak.',
'- Sheet Contoh hanya contoh pengisian; jangan dijadikan isi lembar.','',
'Jenis blok yang boleh dipakai (jangan buat jenis lain):'+'\n'+BP.map(function(s){return'- '+s[1]+': '+s[3]}).join('\n'),'',
'Kembalikan berkas Excel (.xlsx) yang sudah terisi dan bisa saya unduh. Jika Anda tidak bisa membuat berkas, balas HANYA dengan satu blok kode Markdown berikut, tanpa teks lain sebelum atau sesudahnya:','```markdown',contohMd(o,jl),'```')}
else p.push(J.keluaran(),'- Di dalam blok kode hanya struktur FORMAT, tanpa huruf tebal, miring, emoji, tabel, atau HTML. Pakai hanya jenis yang diperlukan; urutan baris bebas.','','FORMAT (salin strukturnya, ganti isinya):','```markdown',contohMd(o,jl),'```','','Jenis blok yang boleh dipakai (jangan buat jenis lain), ditulis sebagai @kunci:','- '+BP.map(function(s){return s[0]+' ('+s[1]+')'}).join(', '));
p.push('','Aturan isi:','- Pilihan ganda dan pilihan jamak: awali setiap jawaban benar dengan tanda *. Pilihan ganda hanya punya satu jawaban benar.','- Isian kalimat: tulis jawaban di dalam [kurung siku], contoh "Ibu kota Indonesia adalah [Jakarta]".','- Memasangkan: "kiri = kanan". Mengelompokkan: "butir = kategori" dan kategori harus sama persis dengan daftar kategori. Mengurutkan: tulis urutan yang benar.',jl.tautan.length?'- Pakai hanya tautan yang diberikan guru.':'- Jangan memakai tautan gambar atau media; guru menambahkannya sendiri. Bila perlu gambar, minta murid menggambar atau memfoto.','- Sesuaikan bahasa dan tingkat kesulitan dengan jenjang. Akhiri dengan satu blok Refleksi.');
if(o.level==='SMK')p.push('- Job sheet SMK: pakai Checklist dengan kunci langkah ya untuk persiapan dan K3, dan tulis bahwa prosedur harus mengikuti manual servis dan instruksi guru.');
p.push('','Periksa sebelum membalas (jangan tulis hasil pemeriksaan): hanya satu blok kode tanpa teks di luarnya, jumlah aktivitas sesuai permintaan, setiap pilihan ganda punya tepat satu tanda *, semua tahap pada arah pembelajaran sudah ada.');return p.join('\n')}

/* ---------- Template Excel (tulis) ---------- */
var CT=null;
function crc(b){var c,i,k;if(!CT){CT=[];for(i=0;i<256;i++){c=i;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;CT[i]=c>>>0}}c=0xFFFFFFFF;for(i=0;i<b.length;i++)c=CT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zip(files){var parts=[],cd=[],off=0,d=new Date(),dt=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),dd=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(),cs=0,tot=0;
files.forEach(function(f){var nb=enc.encode(f[0]),db=enc.encode(f[1]),c=crc(db),lh=new Uint8Array(30+nb.length),v=new DataView(lh.buffer),ch=new Uint8Array(46+nb.length),x=new DataView(ch.buffer);
v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint16(10,dt,true);v.setUint16(12,dd,true);v.setUint32(14,c,true);v.setUint32(18,db.length,true);v.setUint32(22,db.length,true);v.setUint16(26,nb.length,true);lh.set(nb,30);
x.setUint32(0,0x02014b50,true);x.setUint16(4,20,true);x.setUint16(6,20,true);x.setUint16(8,0x0800,true);x.setUint16(12,dt,true);x.setUint16(14,dd,true);x.setUint32(16,c,true);x.setUint32(20,db.length,true);x.setUint32(24,db.length,true);x.setUint16(28,nb.length,true);x.setUint32(42,off,true);ch.set(nb,46);
parts.push(lh,db);cd.push(ch);off+=lh.length+db.length});
cd.forEach(function(x){cs+=x.length});var e=new Uint8Array(22),ev=new DataView(e.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,cs,true);ev.setUint32(16,off,true);
parts=parts.concat(cd,[e]);parts.forEach(function(x){tot+=x.length});var out=new Uint8Array(tot),p=0;parts.forEach(function(x){out.set(x,p);p+=x.length});return out}
function ex(s){return String(s==null?'':s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function cellX(ref,c){var v=c&&typeof c==='object'?c.v:c,s=c&&typeof c==='object'?c.s||0:0;if(v===''||v==null)return s?'<c r="'+ref+'" s="'+s+'"/>':'';return'<c r="'+ref+'"'+(s?' s="'+s+'"':'')+' t="inlineStr"><is><t xml:space="preserve">'+ex(v)+'</t></is></c>'}
/* Gaya: 1 kepala kolom, 2 isi berbingkai (bungkus teks), 3 tebal, 4 teks bungkus polos */
function sheetX(o){var x='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"'+(o.first?' tabSelected="1"':'')+'>'+(o.freeze?'<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>':'')+'</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>'+o.cols.map(function(c,i){return'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+c[0]+'"'+(c[1]?' style="'+c[1]+'"':'')+' customWidth="1"/>'}).join('')+'</cols><sheetData>';
o.rows.forEach(function(r,i){x+='<row r="'+(i+1)+'">'+r.map(function(c,j){return cellX(String.fromCharCode(65+j)+(i+1),c)}).join('')+'</row>'});x+='</sheetData>';
if(o.val&&o.val.length)x+='<dataValidations count="'+o.val.length+'">'+o.val.join('')+'</dataValidations>';return x+'</worksheet>'}
function dv(sq,f){return'<dataValidation type="list" allowBlank="1" showInputMessage="1" sqref="'+sq+'"><formula1>'+ex(f)+'</formula1></dataValidation>'}
function H(a){return a.map(function(v){return{v:v,s:1}})}
function B(a){return a.map(function(v){return{v:v,s:2}})}
var EX=[
['Judul bagian','Ayo mengamati ekosistem','','','',''],
['Teks atau petunjuk','Kerjakan satu per satu. Baca dengan tenang.','','','',''],
['Pilihan ganda','Manakah yang termasuk komponen abiotik?','*Air\nKupu-kupu\nPohon\nBelalang','','ya',''],
['Pilihan jamak','Pilih semua komponen biotik.','*Rumput\n*Kelinci\nBatu\nAir','','',''],
['Jawaban singkat','Sebutkan satu contoh produsen.','','tumbuhan, rumput, padi','',''],
['Isian kalimat','Lengkapi kalimat berikut.','Ibu kota Indonesia adalah [Jakarta].','','',''],
['Memasangkan','Pasangkan makhluk hidup dengan tempat tinggalnya.','Ikan = Sungai\nBurung = Pohon\nKatak = Sawah','','',''],
['Mengurutkan','Urutkan rantai makanan.','Rumput\nBelalang\nKatak\nUlar','','',''],
['Mengelompokkan','Kelompokkan sampah berikut.','Kulit pisang = Organik\nBotol plastik = Anorganik\nDaun kering = Organik','Organik\nAnorganik','',''],
['Tabel isian','Tabel pengamatan','Percobaan 1\nPercobaan 2','Hasil\nKeterangan','ya',''],
['Checklist','Persiapan alat','Alat tulis siap\nLembar pengamatan siap','','','ya'],
['Uraian','Jelaskan hubungan antara produsen dan konsumen.','','','ya',''],
['Refleksi','Bagian mana yang paling kamu suka? Mengapa?','','','',''],
['Penilaian diri','Nilai pekerjaanmu sendiri','Pemahaman\nKetepatan hasil','','','']];
var BH=['Jenis','Teks atau pertanyaan','Pilihan, butir, pasangan, baris','Kolom, kategori, kata kunci','Wajib','Kunci langkah'];
function template(){
var pet=[['Template Worksheet Studio',3],['',0],['Cara memakai',3],
['1. Isi sendiri: lengkapi sheet Info dan sheet Blok. Satu baris di sheet Blok menjadi satu blok pada lembar kerja.',4],
['2. Dengan bantuan AI: unggah berkas ini ke asisten AI pilihan Anda bersama prompt dari Worksheet Studio, lalu unduh berkas Excel hasilnya. Jika AI hanya membalas teks Markdown, salin teksnya.',4],
['3. Kembali ke Worksheet Studio, pada bagian "Mulai dari Excel atau AI" unggah berkas Excel atau tempel Markdown. Periksa hasilnya, lalu sunting di editor.',4],['',0],['Aturan pengisian',3],
['• Jangan mengubah nama sheet Info dan Blok, dan jangan mengubah kepala kolom pada baris 1.',4],
['• Kolom Jenis diisi dari daftar pilihan (lihat sheet Jenis). Kolom B, C, dan D diisi sesuai jenisnya; petunjuknya ada di sheet Jenis.',4],
['• Daftar dalam satu sel (pilihan, pasangan, butir): tulis satu butir per baris di dalam sel (Alt+Enter di Excel, Ctrl+Enter di Google Sheets), atau pisahkan dengan titik koma (;).',4],
['• Pilihan ganda: awali jawaban benar dengan tanda *. Isian kalimat: tulis jawaban di dalam [kurung siku]. Memasangkan: kiri = kanan. Mengelompokkan: butir = kategori.',4],
['• Sheet Contoh hanya contoh pengisian dan tidak ikut dibaca.',4],
['• Gambar tidak bisa diisi lewat Excel; tambahkan di editor setelah diunggah. Tautan audio atau video harus diawali https://.',4],
['• Berkas dibaca di perangkat Anda dan tidak dikirim ke server.',4]].map(function(r){return[{v:r[0],s:r[1]}]});
var info=[H(['Isian','Nilai','Keterangan']),B(['Judul lembar','','Wajib diisi']),B(['Jenjang','Umum','SD, SMP, SMA, SMK, atau Umum']),B(['Kelas','','Contoh: 7 atau X. Fase terisi otomatis bila dikosongkan']),B(['Fase','','A (kelas 1-2), B (3-4), C (5-6), D (7-9), E (10), F (11-12)']),B(['Mata pelajaran','','Atau kompetensi keahlian untuk SMK']),B(['Capaian Pembelajaran (CP)','','Ringkasan CP yang menjadi dasar lembar kerja']),B(['Petunjuk umum untuk murid','','Singkat dan jelas']),B(['Identitas murid','Nama lengkap','Nama lengkap, Nama panggilan (disarankan untuk SD), atau Kode peserta'])];
var jen=[H(['Jenis','Cara mengisi'])].concat(SP.map(function(s){return B([s[1],s[3]])}));
var blok=[H(BH)],cth=[H(BH)].concat(EX.map(B));
var sheets=[
['Petunjuk',sheetX({first:1,cols:[[110,4]],rows:pet})],
['Info',sheetX({cols:[[28,2],[44,2],[56,2]],rows:info,val:[dv('B3','"SD,SMP,SMA,SMK,Umum"'),dv('B5','"A,B,C,D,E,F"'),dv('B9','"Nama lengkap,Nama panggilan,Kode peserta"')]})],
['Blok',sheetX({freeze:1,cols:[[22,2],[48,2],[44,2],[34,2],[10,2],[16,2]],rows:blok,val:[dv('A2:A300','Jenis!$A$2:$A$'+(SP.length+1)),dv('E2:F300','"ya,tidak"')]})],
['Jenis',sheetX({cols:[[26,2],[110,2]],rows:jen})],
['Contoh',sheetX({freeze:1,cols:[[22,2],[48,2],[44,2],[34,2],[10,2],[16,2]],rows:cth})]];
var ns='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',R='xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',hd='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',files=[
['[Content_Types].xml',hd+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map(function(s,i){return'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'}).join('')+'</Types>'],
['_rels/.rels',hd+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
['xl/workbook.xml',hd+'<workbook '+ns+' '+R+'><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+sheets.map(function(s,i){return'<sheet name="'+s[0]+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>'}).join('')+'</sheets></workbook>'],
['xl/_rels/workbook.xml.rels',hd+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map(function(s,i){return'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>'}).join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
['xl/styles.xml',hd+'<styleSheet '+ns+'><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B1B3A"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFC9CED9"/></left><right style="thin"><color rgb="FFC9CED9"/></right><top style="thin"><color rgb="FFC9CED9"/></top><bottom style="thin"><color rgb="FFC9CED9"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']];
sheets.forEach(function(s,i){files.push(['xl/worksheets/sheet'+(i+1)+'.xml',s[1]])});return zip(files)}
function saveBytes(name,bytes,mime){var a=document.createElement('a'),u=URL.createObjectURL(new Blob([bytes],{type:mime}));a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},3000)}
function downloadTemplate(){saveBytes('template-worksheet-studio.xlsx',template(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}

return{SP:SP,faseOf:faseOf,typeOf:typeOf,check:check,parseCsv:parseCsv,readXlsx:readXlsx,sheetsToWs:sheetsToWs,parseMd:parseMd,parseText:parseText,fromFile:fromFile,prompt:prompt,template:template,downloadTemplate:downloadTemplate}})();
