var WSE=(function(){
'use strict';
function h(t,a){var e=document.createElement(t),k,v,kids=[].slice.call(arguments,2);a=a||{};for(k in a){v=a[k];if(k==='class')e.className=v;else if(k.slice(0,2)==='on')e.addEventListener(k.slice(2),v);else if(v===true)e.setAttribute(k,'');else if(v!==false&&v!=null)e.setAttribute(k,v)}(function add(l){l.forEach(function(c){if(Array.isArray(c))return add(c);if(c==null||c===false)return;e.append(c.nodeType?c:document.createTextNode(String(c)))})})(kids);return e}
var uid=function(p){return(p||'x')+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-3)};
var nz=function(s){return String(s==null?'':s).toLowerCase().replace(/\s+/g,' ').trim()};
function lines(v){return(Array.isArray(v)?v:String(v||'').split('\n')).map(function(s){return String(s).trim()}).filter(Boolean)}
function phone(v){var s=String(v||'').trim();if(!/^\+?[\d\s().-]+$/.test(s))return'';var d=s.replace(/\D/g,'');if(d.charAt(0)==='0')d='62'+d.slice(1);else if(s.charAt(0)!=='+'&&d.indexOf('62')!==0)return'';return/^[1-9]\d{8,14}$/.test(d)?d:''}
function email(v){var s=String(v||'').trim();return s.length<=120&&/^[^\s@?&#,;]+@[^\s@?&#,;]+\.[^\s@?&#,;]+$/.test(s)?s:''}
function group(v){var m=/^https:\/\/chat\.whatsapp\.com\/([A-Za-z0-9]{10,40})\/?(\?[\w=&.-]*)?$/.exec(String(v||'').trim());return m?'https://chat.whatsapp.com/'+m[1]:''}
function okSrc(s){return/^(https:\/\/|data:image\/(png|jpe?g|webp|gif);base64,)/i.test(String(s||''))}
function drive(u){var m=/^https:\/\/drive\.google\.com\/(?:file\/d\/|(?:open|uc)\?(?:[^#]*&)?id=)([\w-]{10,})/.exec(String(u||''));return m?'https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1200':u}
function fmt(s){s=Math.max(0,s|0);var m=Math.floor(s/60);return(m<10?'0':'')+m+':'+(s%60<10?'0':'')+s%60}
function cell(v){var s=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'}
function dl(name,mime,text){var a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type:mime+';charset=utf-8'}));a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},3000)}
function slug(s){return String(s||'x').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'x'}
/* Penyimpanan: IndexedDB (satu toko key-value). Data guru ("ws:", "rekap") dan murid ("ans:", "rep:") dipisah lewat awalan kunci. */
function db(){return new Promise(function(ok,no){try{var r=indexedDB.open('rutus-worksheet',1);r.onupgradeneeded=function(){r.result.createObjectStore('kv')};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}}catch(e){no(e)}})}
function kv(mode,fn){return db().then(function(d){return new Promise(function(ok,no){var t=d.transaction('kv',mode),q=fn(t.objectStore('kv'));t.oncomplete=function(){ok(q&&q.result)};t.onerror=t.onabort=function(){no(t.error)}})})}
var store={get:function(k){return kv('readonly',function(s){return s.get(k)})},set:function(k,v){return kv('readwrite',function(s){return s.put(v,k)})},del:function(k){return kv('readwrite',function(s){return s.delete(k)})},keys:function(){return kv('readonly',function(s){return s.getAllKeys()})}};
/* Mesin penilaian: murni data, tanpa tampilan */
var ANS={mc:1,multi:1,short:1,essay:1,blank:1,match:1,order:1,table:1,checklist:1,photo:1,reflect:1,rubric:1,draw:1,sort:1},MAN={essay:1,reflect:1,table:1,photo:1,short:1,draw:1};
function po(b){var o=lines(b.opts);return{t:o.map(function(x){return x.replace(/^\*\s*/,'')}),k:o.map(function(x,i){return x[0]==='*'?i:-1}).filter(function(i){return i>=0})}}
function pb(b){var p=[],a=[],re=/\[([^\]]+)\]/g,l=0,m,s=String(b.text||'');while((m=re.exec(s))){p.push(s.slice(l,m.index));a.push(m[1].split('|').map(nz));l=re.lastIndex}p.push(s.slice(l));return{p:p,a:a}}
function pm(b){return lines(b.pairs).map(function(l){var i=l.indexOf('=');return i<0?[l,'']:[l.slice(0,i).trim(),l.slice(i+1).trim()]})}
function ps(b){var c=lines(b.cats);return{c:c,i:lines(b.items).map(function(l){var k=l.lastIndexOf('='),n=k<0?'':l.slice(k+1).trim();return{t:k<0?l:l.slice(0,k).trim(),k:c.findIndex(function(x){return nz(x)===nz(n)})}})}}
function okMedia(s){return/^(https:\/\/|data:(audio|video)\/[\w.+-]+;base64,)/i.test(String(s||''))}
function cloud(v){return/^https:\/\/edu\.rutusdev\.com\/api\/edu\/q\/[a-z0-9]{24}$/.test(String(v||'').trim())}
function endpoint(v){v=String(v||'').trim();return/^https:\/\/script\.google\.com\/macros\/s\/[\w-]{10,200}\/exec$|^https:\/\/edu\.rutusdev\.com\/api\/edu\/q\/[a-z0-9]{24}$/.test(v)?v:''}
function yt(u){var m=/^https:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(String(u||''));return m?m[1]:''}
function shuf(a,seed){var r=a.map(function(_,i){return i}),s=0,i,j,t;for(i=0;i<seed.length;i++)s=(s*31+seed.charCodeAt(i))>>>0;for(i=r.length-1;i>0;i--){s=(s*1664525+1013904223)>>>0;j=s%(i+1);t=r[i];r[i]=r[j];r[j]=t}if(r.length>1&&r.every(function(v,i){return v===i}))r.push(r.shift());return r}
function done(b,v){var t=b.type,i,n;if(t==='mc')return typeof v==='number';if(t==='multi')return Array.isArray(v)&&v.length>0;if(t==='short'||t==='essay'||t==='reflect')return!!nz(v);if(t==='photo')return!!v;
if(t==='blank'){n=pb(b).a.length;if(!Array.isArray(v))return false;for(i=0;i<n;i++)if(!nz(v[i]))return false;return n>0}
if(t==='match'){n=pm(b).length;if(!Array.isArray(v))return false;for(i=0;i<n;i++)if(!v[i])return false;return true}
if(t==='draw')return!!v;if(t==='sort'){n=ps(b).i.length;if(!Array.isArray(v))return false;for(i=0;i<n;i++)if(typeof v[i]!=='number'||v[i]<0)return false;return n>0}if(t==='order')return Array.isArray(v);
if(t==='table')return Array.isArray(v)&&v.some(function(r){return r&&r.some(function(c){return nz(c)})});
if(t==='checklist'||t==='rubric'){n=lines(b.items).length;if(!Array.isArray(v))return false;for(i=0;i<n;i++)if(!v[i])return false;return n>0}
return true}
function grade(b,v){var t=b.type,o;
if(t==='mc'){o=po(b);return o.k.length?(v===o.k[0]?1:0):null}
if(t==='multi'){o=po(b);if(!o.k.length)return null;return(v||[]).slice().sort().join()===o.k.slice().sort().join()?1:0}
if(t==='blank'){o=pb(b);if(!o.a.length)return null;return o.a.every(function(a,i){return a.indexOf(nz((v||[])[i]))>=0})?1:0}
if(t==='match'){return pm(b).every(function(p,i){return v&&v[i]&&nz(v[i])===nz(p[1])})?1:0}
if(t==='order'){return v&&lines(b.items).every(function(_,i){return v[i]===i})?1:0}
if(t==='sort'){var q=ps(b);if(q.i.some(function(x){return x.k<0}))return null;return q.i.every(function(x,i){return v&&v[i]===x.k})?1:0}if(t==='short'){var k=String(b.keys||'').split(',').map(nz).filter(Boolean),x=nz(v);if(!k.length)return null;return k.some(function(y){return x.indexOf(y)>=0})?1:0}
return null}
function result(ws,A){var c=0,n=0,p=0,d=0,q=0;ws.blocks.forEach(function(b){if(!ANS[b.type])return;q++;if(done(b,A[b.id]))d++;var g=grade(b,A[b.id]);if(g==null){if(MAN[b.type])p++}else{n++;c+=g}});return{correct:c,wrong:n-c,total:n,pending:p,answered:d,questions:q,score:n?Math.round(c/n*100):null}}
function fa(b,v){var t=b.type,it;if(v==null||v==='')return'-';
if(t==='mc')return po(b).t[v]||'-';if(t==='multi')return v.map(function(i){return po(b).t[i]}).join('; ');if(t==='blank')return v.join(' | ');
if(t==='match')return pm(b).map(function(p,i){return p[0]+' → '+(v[i]||'?')}).join('; ');
if(t==='order'){it=lines(b.items);return v.map(function(i){return it[i]}).join(' > ')}
if(t==='table'){var rr=lines(b.rows),cc=lines(b.cols);return rr.map(function(r,i){return r+': '+cc.map(function(c,j){return c+'='+(((v[i]||[])[j])||'-')}).join(', ')}).join('\n')}
if(t==='checklist'){it=lines(b.items);return it.map(function(x,i){return(v[i]?'[x] ':'[ ] ')+x}).join('\n')}
if(t==='sort'){var s2=ps(b);return s2.i.map(function(x,i){return x.t+' → '+(s2.c[v[i]]||'?')}).join('; ')}if(t==='draw')return'[gambar ada di berkas JSON]';if(t==='photo')return'[foto ada di berkas JSON]';
if(t==='rubric'){it=lines(b.items);return it.map(function(x,i){return x+': '+(v[i]||'-')+'/4'}).join('; ')}
if(t==='timer')return fmt(v);return String(v)}
function rows(ws,A){var n=0,out=[];ws.blocks.forEach(function(b){if(b.type==='timer'){out.push({n:'',q:b.q||'Waktu kerja',a:fmt(A[b.id]||0),g:'-'});return}if(!ANS[b.type])return;n++;var g=grade(b,A[b.id]);out.push({n:n,q:b.q||'',a:fa(b,A[b.id]),g:g==null?(MAN[b.type]?'Perlu dicek guru':'-'):g?'Benar':'Salah'})});return out}
function fullText(ws,rep){var o=['HASIL: '+ws.title,'Nama: '+rep.student.name+' | Kelas: '+(rep.student['class']||'-'),''];rows(ws,rep.answers||{}).forEach(function(r){o.push((r.n?r.n+'. ':'')+r.q,'Jawaban: '+r.a,r.g!=='-'?'Hasil: '+r.g:'','')});return o.join('\n').replace(/\n{3,}/g,'\n\n')}
function shortReport(r){var x=r.result;return['HASIL LKPD DIGITAL','LKPD: '+String(r.worksheet.title).slice(0,80)+' (v'+r.worksheet.version+')','Nama: '+r.student.name,'Kelas: '+(r.student['class']||'-'),'Nilai otomatis: '+(x.score==null?'tidak ada soal otomatis':x.score+'/100 ('+x.correct+' benar dari '+x.total+')'),'Perlu dicek guru: '+x.pending+' bagian','Terisi: '+x.answered+'/'+x.questions,'Durasi: '+Math.max(1,Math.round(r.duration_sec/60))+' menit'].concat(r.guard?['Keluar halaman: '+r.guard.violations+' kali']:[],['Berkas JSON memuat jawaban lengkap dan foto bukti.']).join('\n')}
function subject(r){var t=function(v){return String(v||'-').replace(/[\[\]\r\n]/g,' ').slice(0,50).trim().toUpperCase()};return'[WORKSHEET STUDIO] ['+t(r.student['class'])+'] ['+t(r.worksheet.title)+'] '+r.student.name}
function footer(){return h('footer',{class:'we-foot'},h('img',{src:'https://edu.rutusdev.com/logo-rutusdev-edu-dark.png',alt:'Rutusdev Edu',height:24,onerror:function(e){e.target.hidden=true}}),h('a',{href:'https://rutusdev.com',target:'_blank',rel:'noopener'},'</> developed by @hndx07'),h('a',{class:'we-don',href:'https://edu.rutusdev.com/donasi/',target:'_blank',rel:'noopener'},'♡ Donasi'))}
function resize(file){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var s=Math.min(1,1000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.7))};im.onerror=no;im.src=r.result};r.onerror=no;r.readAsDataURL(file)})}
/* Tampilan murid */
function mount(root,ws,opt){
opt=opt||{};if(root._c)root._c();root.textContent='';
var G={on:ws.guard!==false&&!opt.preview,v:0,hid:0,fs:0,ls:[],ov:null,live:false,t:0},A={},S={name:'',cls:''},t0=0,tms=[],wr=[],lock,prog,pt,bar,key='ans:'+ws.id+':'+(ws.version||1),shell=h('div',{class:'we-root'}),sv=null,rep=null;
root._c=function(){tms.forEach(clearInterval);tms=[];gOff()};
function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement}
function fsGo(){var d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(!f)return Promise.resolve(false);try{var r=f.call(d);return r&&r.then?r.then(function(){return true},function(){return false}):Promise.resolve(true)}catch(e){return Promise.resolve(false)}}
function gOn(x,e,f){x.addEventListener(e,f);G.ls.push([x,e,f])}
function gOff(){G.live=false;G.ls.forEach(function(l){l[0].removeEventListener(l[1],l[2])});G.ls=[];if(G.ov){G.ov.remove();G.ov=null}if(fsEl()){var x=document.exitFullscreen||document.webkitExitFullscreen;if(x)try{x.call(document)}catch(e){}}}
function gWarn(t,k){var nw=Date.now();if(nw-G.t>1500){G.v++;G[k]++}G.t=nw;persist();if(G.ov)G.ov.remove();var b=h('button',{type:'button',class:'we-btn we-y'},fsEl()||!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)?'Lanjutkan mengerjakan':'Kembali ke layar penuh');
G.ov=h('div',{class:'we-guard',role:'alertdialog','aria-modal':'true','aria-labelledby':'we-gt'},h('div',{class:'we-card'},h('h2',{id:'we-gt'},'Tetap di lembar kerja'),h('p',{},t),h('p',{class:'we-help'},'Tercatat '+G.v+' kali keluar dari lembar. Catatan ini ikut terkirim ke guru.'),b));
b.onclick=function(){fsGo().then(function(){if(G.ov){G.ov.remove();G.ov=null}})};document.body.append(G.ov);b.focus()}
function guard(){if(!G.on||G.live)return;G.live=true;
gOn(document,'visibilitychange',function(){if(document.hidden)gWarn('Anda membuka aplikasi atau tab lain. Selama mengerjakan, tetap di halaman ini.','hid')});
function fsx(){if(!fsEl()&&!G.ov)gWarn('Anda keluar dari layar penuh. Tekan tombol di bawah untuk kembali.','fs')}
gOn(document,'fullscreenchange',fsx);gOn(document,'webkitfullscreenchange',fsx);
gOn(document,'contextmenu',function(e){e.preventDefault()});
gOn(window,'beforeunload',function(e){e.preventDefault();e.returnValue=''})}
root.append(shell);
function persist(){if(opt.preview)return;clearTimeout(sv);sv=setTimeout(function(){store.set(key,{A:A,S:S,t0:t0,g:{v:G.v,hid:G.hid,fs:G.fs}}).catch(function(){})},400)}
function view(){var k=[].slice.call(arguments);shell.textContent='';shell.append.apply(shell,k.filter(Boolean));if(!opt.nofoot)shell.append(footer());if(!opt.preview)scrollTo(0,0)}
function intro(saved){
var lab={nama:'Nama lengkap',panggilan:'Nama panggilan',kode:'Kode peserta'}[ws.idMode||'nama']||'Nama lengkap';
var n=h('input',{class:'we-in',id:'we-n',autocomplete:'off',maxlength:60}),c=h('input',{class:'we-in',id:'we-c',autocomplete:'off',maxlength:40}),err=h('p',{class:'we-bad',role:'alert'});
if(saved){n.value=saved.S.name||'';c.value=saved.S.cls||''}
function go(resume){var nm=n.value.trim();if(!nm){err.textContent=lab+' wajib diisi.';n.focus();return}S.name=nm.slice(0,60);S.cls=c.value.trim().slice(0,40);if(resume&&saved){A=saved.A||{};t0=saved.t0||Date.now();if(saved.g){G.v=saved.g.v|0;G.hid=saved.g.hid|0;G.fs=saved.g.fs|0}}else{A={};t0=Date.now();G.v=G.hid=G.fs=0}persist();if(G.on)fsGo().then(function(){guard()});work()}
view(h('h1',{},ws.title||'Lembar kerja'),h('p',{class:'we-help'},[ws.level,ws.kelas?'Kelas '+ws.kelas:'',ws.fase?'Fase '+ws.fase:'',ws.subject].filter(Boolean).join(' · ')+(ws.version?' · versi '+ws.version:'')),ws.desc?h('p',{class:'we-tx'},ws.desc):null,
opt.preview?h('p',{class:'we-notice',role:'note'},'Mode pratinjau: begini tampilan murid. Jawaban tidak disimpan.'):null,
saved&&!opt.preview?h('p',{class:'we-notice',role:'status'},'Pekerjaan sebelumnya ditemukan di perangkat ini. Anda bisa melanjutkan.'):null,
h('div',{class:'we-card'},h('div',{class:'we-fld'},h('label',{for:'we-n'},lab),n),h('div',{class:'we-fld'},h('label',{for:'we-c'},'Kelas atau kelompok (opsional)'),c),h('p',{class:'we-help'},'Jangan isi NIK, alamat, atau nomor pribadi.'),G.on?h('p',{class:'we-notice',role:'note'},'Mode fokus: lembar terbuka dalam layar penuh. Keluar layar penuh atau membuka aplikasi lain akan dicatat dan dilaporkan ke guru.'):null,err,
saved&&!opt.preview?h('button',{type:'button',class:'we-btn we-y',onclick:function(){go(true)}},'Lanjutkan'):null,
h('button',{type:'button',class:'we-btn '+(saved&&!opt.preview?'':'we-y'),onclick:function(){if(saved&&!opt.preview&&!confirm('Mulai ulang? Jawaban yang tersimpan di perangkat ini akan diganti.'))return;go(false)}},saved&&!opt.preview?'Mulai ulang':'Mulai mengerjakan')))}
var R={
mc:function(b,set){var o=po(b),g='g'+b.id,box=h('div',{role:'radiogroup','aria-labelledby':'q'+b.id});o.t.forEach(function(t,i){var r=h('input',{type:'radio',name:g});r.checked=A[b.id]===i;r.onchange=function(){set(i)};box.append(h('label',{class:'we-opt'},r,h('span',{},t)))});return box},
multi:function(b,set){var o=po(b),v=(A[b.id]||[]).slice(),box=h('div',{role:'group','aria-labelledby':'q'+b.id});o.t.forEach(function(t,i){var r=h('input',{type:'checkbox'});r.checked=v.indexOf(i)>=0;r.onchange=function(){v=v.filter(function(x){return x!==i});if(r.checked)v.push(i);set(v.slice().sort())};box.append(h('label',{class:'we-opt'},r,h('span',{},t)))});return box},
short:function(b,set){var n=h('input',{class:'we-in',type:'text',maxlength:300,'aria-labelledby':'q'+b.id,autocomplete:'off'});n.value=A[b.id]||'';n.oninput=function(){set(n.value)};return n},
essay:function(b,set){var n=h('textarea',{class:'we-in',rows:5,maxlength:5000,'aria-labelledby':'q'+b.id});n.value=A[b.id]||'';n.oninput=function(){set(n.value)};return n},
blank:function(b,set){var q=pb(b),v=(A[b.id]||[]).slice(),p=h('p',{class:'we-blank'});q.p.forEach(function(s,i){p.append(s);if(i<q.a.length){var n=h('input',{class:'we-in we-bl',type:'text','aria-label':'Isian '+(i+1),maxlength:100,autocomplete:'off',autocapitalize:'off'});n.value=v[i]||'';n.oninput=function(){v[i]=n.value;set(v.slice())};p.append(n)}});return p},
match:function(b,set){var m=pm(b),rs=shuf(m,b.id).map(function(i){return m[i][1]}),v=(A[b.id]||[]).slice(),box=h('div');m.forEach(function(p,i){var id='m'+b.id+i,s=h('select',{class:'we-in',id:id});s.append(h('option',{value:''},'Pilih pasangan…'));rs.forEach(function(r){s.append(h('option',{value:r},r))});s.value=v[i]||'';s.onchange=function(){v[i]=s.value;set(v.slice())};box.append(h('div',{class:'we-fld'},h('label',{for:id},p[0]),s))});return box},
order:function(b,set){var it=lines(b.items),ord=(A[b.id]||shuf(it,b.id)).slice(),box=h('div'),live=h('p',{class:'we-sr',role:'status'});
function draw(f){box.textContent='';var ol=h('ol',{class:'we-ord'});ord.forEach(function(ix,p){ol.append(h('li',{draggable:'true',ondragstart:function(e){e.dataTransfer.setData('text/plain',String(p))},ondragover:function(e){e.preventDefault()},ondrop:function(e){e.preventDefault();var f=+e.dataTransfer.getData('text/plain');if(f>=0&&f!==p&&f<ord.length)mv2(f,p)}},h('span',{},it[ix]),h('button',{type:'button',class:'we-btn we-sm','data-k':p+'u','aria-label':'Naikkan: '+it[ix],disabled:p===0,onclick:function(){mv(p,-1)}},'↑'),h('button',{type:'button',class:'we-btn we-sm','data-k':p+'d','aria-label':'Turunkan: '+it[ix],disabled:p===ord.length-1,onclick:function(){mv(p,1)}},'↓')))});box.append(ol,live);if(f){var x=box.querySelector('[data-k="'+f+'"]');if(x&&x.disabled)x=box.querySelector('[data-k="'+f.slice(0,-1)+(f.slice(-1)==='u'?'d':'u')+'"]');if(x)x.focus()}}
function mv2(f,to){var t=ord.splice(f,1)[0];ord.splice(to,0,t);set(ord.slice());draw(to+'u')}
function mv(p,d){var t=ord[p];ord[p]=ord[p+d];ord[p+d]=t;set(ord.slice());draw((p+d)+(d<0?'u':'d'));live.textContent='Posisi baru: '+(p+d+1)}
draw();return box},
table:function(b,set){var cc=lines(b.cols),rr=lines(b.rows),v=(A[b.id]||[]).map(function(r){return(r||[]).slice()});
return h('div',{class:'we-scroll'},h('table',{},h('caption',{class:'we-sr'},b.q),h('thead',{},h('tr',{},h('th',{scope:'col'},'Item'),cc.map(function(c){return h('th',{scope:'col'},c)}))),h('tbody',{},rr.map(function(r,ri){return h('tr',{},h('th',{scope:'row'},r),cc.map(function(c,ci){var n=h('input',{class:'we-in',type:'text',maxlength:200,'aria-label':r+', '+c});n.value=(v[ri]||[])[ci]||'';n.oninput=function(){v[ri]=v[ri]||[];v[ri][ci]=n.value;set(v.map(function(x){return(x||[]).slice()}))};return h('td',{},n)}))}))))},
checklist:function(b,set){var it=lines(b.items),v=(A[b.id]||[]).slice(),box=h('div',{role:'group','aria-labelledby':'q'+b.id});it.forEach(function(t,i){var c=h('input',{type:'checkbox'});c.checked=!!v[i];c.onchange=function(){v[i]=c.checked;set(it.map(function(_,j){return!!v[j]}))};box.append(h('label',{class:'we-opt'},c,h('span',{},t)))});box.append(h('p',{class:'we-help'},'Centang menunjukkan kemajuan Anda. Guru tetap memeriksa hasil dan bukti pekerjaan.'));return box},
photo:function(b,set){var box=h('div'),st=h('p',{class:'we-help',role:'status'}),f=h('input',{type:'file',accept:'image/jpeg,image/png,image/webp',class:'we-in','aria-labelledby':'q'+b.id});
function draw(){var th=box.querySelector('.we-thumb,.we-rm');if(th)th.remove();[].slice.call(box.querySelectorAll('.we-rm')).forEach(function(x){x.remove()});if(okSrc(A[b.id])){box.append(h('img',{class:'we-thumb',src:A[b.id],alt:'Foto bukti yang diunggah'}),h('button',{type:'button',class:'we-btn we-danger we-rm',onclick:function(){set('');draw()}},'Hapus foto'))}}
f.onchange=function(){var x=f.files&&f.files[0];if(!x)return;if(!/^image\/(jpeg|png|webp)$/.test(x.type)||x.size>8e6){st.textContent='Gunakan foto JPG, PNG, atau WebP, maksimal 8 MB.';return}st.textContent='Memproses foto…';resize(x).then(function(u){set(u);st.textContent='Foto tersimpan di perangkat ini.';draw()},function(){st.textContent='Foto tidak dapat dibaca.'})};
box.append(f,st);draw();return box},
rubric:function(b,set){var it=lines(b.items),v=(A[b.id]||[]).slice(),L=['Perlu bimbingan','Cukup','Baik','Sangat baik'],box=h('div');it.forEach(function(t,i){var g=h('div',{role:'radiogroup','aria-label':t});L.forEach(function(l,k){var r=h('input',{type:'radio',name:'r'+b.id+i});r.checked=v[i]===k+1;r.onchange=function(){v[i]=k+1;set(it.map(function(_,j){return v[j]||0}))};g.append(h('label',{class:'we-opt'},r,h('span',{},(k+1)+'. '+l)))});box.append(h('div',{class:'we-fld'},h('b',{},t),g))});return box}};
R.reflect=R.essay;
R.draw=function(b,set){var box=h('div'),cv=h('canvas',{class:'we-cv',width:640,height:360,role:'img','aria-label':'Papan gambar. Bila sulit menggambar, unggah foto gambar di bawahnya.'}),g=cv.getContext('2d'),col='#0A0F1C',dn=false,st=h('p',{class:'we-help',role:'status'});
function clr(){g.fillStyle='#fff';g.fillRect(0,0,640,360)}clr();
function fit(u,cb){var im=new Image();im.onload=function(){var k=Math.min(640/im.width,360/im.height);clr();g.drawImage(im,0,0,im.width*k,im.height*k);if(cb)cb()};im.src=u}
if(okSrc(A[b.id]))fit(A[b.id]);
function pos(e){var r=cv.getBoundingClientRect();return[(e.clientX-r.left)*640/r.width,(e.clientY-r.top)*360/r.height]}
cv.onpointerdown=function(e){dn=true;try{cv.setPointerCapture(e.pointerId)}catch(x){}var p=pos(e);g.strokeStyle=col;g.lineWidth=4;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0]+.1,p[1]);g.stroke();e.preventDefault()};
cv.onpointermove=function(e){if(!dn)return;var p=pos(e);g.lineTo(p[0],p[1]);g.stroke()};
cv.onpointerup=cv.onpointercancel=function(){if(dn){dn=false;set(cv.toDataURL('image/png'))}};
var cs=h('div',{role:'group','aria-label':'Warna pena'});[['Hitam','#0A0F1C'],['Merah','#B42318'],['Biru','#0369A1'],['Hijau','#0B6B3A']].forEach(function(c){cs.append(h('button',{type:'button',class:'we-btn we-sm',onclick:function(){col=c[1];st.textContent='Pena '+c[0]}},c[0]))});
cs.append(h('button',{type:'button',class:'we-btn we-danger we-sm',onclick:function(){clr();set('');st.textContent='Papan dibersihkan'}},'Hapus'));
var f=h('input',{type:'file',accept:'image/jpeg,image/png,image/webp',class:'we-in','aria-label':'Unggah foto gambar'});f.onchange=function(){var x=f.files&&f.files[0];if(!x||x.size>8e6)return;resize(x).then(function(u){fit(u,function(){set(cv.toDataURL('image/png'))})})};
box.append(cv,cs,st,h('p',{class:'we-help'},'Atau unggah foto gambar dari kertas:'),f);return box};
R.sort=function(b,set){var p=ps(b),v=(A[b.id]||[]).slice(),sel=-1,box=h('div'),body=h('div'),live=h('p',{class:'we-sr',role:'status'});
function cur(i){return typeof v[i]==='number'?v[i]:-1}
function put(c){if(sel<0){live.textContent='Pilih butir terlebih dahulu.';return}v[sel]=c;sel=-1;set(p.i.map(function(_,i){return cur(i)}));draw();live.textContent='Butir dipindahkan.'}
function chip(i){var c=h('button',{type:'button',class:'we-chip','aria-pressed':String(sel===i),draggable:'true','data-i':i,ondragstart:function(e){e.dataTransfer.setData('text/plain',String(i));sel=i},onclick:function(){sel=sel===i?-1:i;draw(i)}},p.i[i].t);return c}
function zone(c,label){var z=h('div',{class:'we-zone'},h('b',{},label)),it=p.i.map(function(_,i){return i}).filter(function(i){return cur(i)===c});z.append(h('div',{class:'we-chips'},it.map(chip)),h('button',{type:'button',class:'we-btn we-sm','aria-label':(c<0?'Kembalikan butir terpilih ke daftar':'Taruh butir terpilih di '+label),onclick:function(){put(c)}},c<0?'Kembalikan':'Taruh di sini'));z.ondragover=function(e){e.preventDefault()};z.ondrop=function(e){e.preventDefault();var i=+e.dataTransfer.getData('text/plain');if(i>=0&&i<p.i.length){sel=i;put(c)}};return z}
function draw(f){body.textContent='';body.append(h('p',{class:'we-help'},'Pilih satu butir, lalu tekan "Taruh di sini" pada kategori. Di komputer, butir juga bisa diseret.'),zone(-1,'Daftar butir'),h('div',{class:'we-zones'},p.c.map(function(c,k){return zone(k,c)})));if(f!=null){var x=body.querySelector('[data-i="'+f+'"]');if(x)x.focus()}}
draw();box.append(body,live);return box};
function media(b){var u=String(b.src||''),y=yt(u),t=/^https:\/\/(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d+)/.exec(u),g=/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/.exec(u),el,
src=y?'https://www.youtube-nocookie.com/embed/'+y+'?rel=0':t?'https://www.tiktok.com/player/v1/'+t[1]+'?rel=0':g?'https://www.instagram.com/'+g[1]+'/'+g[2]+'/embed/':'';
if(src)el=h('iframe',{class:y?'we-vid':'we-vid we-vert',src:src,title:b.q||'Video',sandbox:'allow-scripts allow-same-origin',allow:'encrypted-media; picture-in-picture',loading:'lazy',referrerpolicy:'strict-origin-when-cross-origin'});
else if(/^https:\/\/([\w-]+\.)*(youtube\.com|youtu\.be|tiktok\.com|instagram\.com)\//i.test(u))el=h('p',{},'Tautan video belum didukung. Gunakan tautan lengkap video, bukan tautan pendek.');
else if(okMedia(u)&&/^data:audio|\.(mp3|ogg|wav|m4a|aac)(\?|#|$)/i.test(u))el=h('audio',{controls:true,src:u,preload:'none'});
else if(okMedia(u)&&/^data:video|\.(mp4|webm)(\?|#|$)/i.test(u))el=h('video',{controls:true,src:u,preload:'none',class:'we-vid'});
else if(/^https:\/\//.test(u))el=h('a',{href:u,target:'_blank',rel:'noopener noreferrer',class:'we-btn'},'Buka media di tab baru');else return h('span');
return h('figure',{class:'we-card we-fig'},h('h3',{},b.q||'Media'),el,b.alt?h('figcaption',{class:'we-help'},'Transkrip atau deskripsi: '+b.alt):null)}
function timer(b){var s=A[b.id]||0,iv=null,out=h('output',{class:'we-tm'},fmt(s)),bt=h('button',{type:'button',class:'we-btn',onclick:function(){if(iv){clearInterval(iv);iv=null;bt.textContent='Lanjutkan'}else{iv=setInterval(function(){s++;out.textContent=fmt(s);A[b.id]=s;persist()},1000);tms.push(iv);bt.textContent='Jeda'}}},s?'Lanjutkan':'Mulai');return h('div',{class:'we-card'},h('h3',{},b.q||'Waktu kerja'),out,bt)}
function upd(){var gi=-1;ws.blocks.forEach(function(b,i){if(gi<0&&b.gate&&b.type==='checklist'&&!done(b,A[b.id]))gi=i});wr.forEach(function(w,i){w.hidden=gi>=0&&i>gi});lock.hidden=gi<0;if(gi>=0)wr[gi].after(lock);var r=result(ws,A);pt.textContent=r.answered+' dari '+r.questions+' terisi';bar.value=r.answered;bar.max=Math.max(1,r.questions);return gi}
function work(){var qn=0;wr=[];lock=h('p',{class:'we-notice',role:'status'},'Selesaikan semua centang pada langkah di atas untuk membuka langkah berikutnya.');
pt=h('small',{});bar=h('progress',{'aria-label':'Kemajuan pengerjaan',value:0,max:1});
var list=h('div');
ws.blocks.forEach(function(b){var w,t=b.type;
if(t==='heading')w=h('h2',{class:'we-hd'},b.text);
else if(t==='text')w=h('div',{class:'we-tx'},b.text);
else if(t==='image')w=okSrc(b.src)?h('img',{class:'we-img',src:drive(b.src),alt:b.alt||'',loading:'lazy'}):h('span');
else if(t==='timer')w=timer(b);else if(t==='media')w=media(b);
else if(R[t]){qn++;var set=function(v){A[b.id]=v;persist();upd()};w=h('section',{class:'we-card we-b','aria-labelledby':'q'+b.id},h('h3',{id:'q'+b.id},qn+'. '+(b.q||''),b.req?h('span',{class:'we-req'},'(wajib)'):null),R[t](b,set))}
else w=h('span');
wr.push(w);list.append(w)});
view(h('div',{class:'we-bar'},h('b',{},ws.title),pt,bar),list,h('div',{class:'we-card'},h('p',{class:'we-help'},'Periksa kembali jawaban Anda sebelum menyelesaikan.'),h('button',{type:'button',class:'we-btn we-y we-full',onclick:finish},'Selesai dan lihat laporan'),h('div',{id:'we-miss',role:'alert'})));
upd()}
function finish(){var gi=upd(),miss=[],qn=0;ws.blocks.forEach(function(b,i){if(!ANS[b.type])return;qn++;if(b.req&&!done(b,A[b.id]))miss.push(qn+'. '+(b.q||'').slice(0,60))});var m=document.getElementById('we-miss');m.textContent='';
if(gi>=0||miss.length){m.append(h('p',{class:'we-bad'},gi>=0?'Ada langkah yang belum selesai. Lengkapi checklist terlebih dahulu.':'Bagian wajib yang belum diisi:'),gi>=0?null:h('ul',{},miss.map(function(x){return h('li',{},x)})));return}
if(!opt.preview&&!confirm('Selesaikan dan buat laporan sekarang?'))return;
var r=result(ws,A);rep={format:'rutus-worksheet-report',format_version:1,app:'Worksheet Studio',worksheet:{id:ws.id,title:ws.title,version:ws.version||1,level:ws.level||'',subject:ws.subject||''},student:{name:S.name,'class':S.cls},started_at:new Date(t0).toISOString(),finished_at:new Date().toISOString(),duration_sec:Math.round((Date.now()-t0)/1000),answers:A,result:r,guard:G.on?{violations:G.v,hidden:G.hid,fullscreen_exit:G.fs}:null};gOff();
if(!opt.preview)store.set('rep:'+ws.id+':'+(ws.version||1),rep).catch(function(){});report()}
function report(){var x=rep.result,C=ws.delivery||{},wa=phone(C.wa),mail=email(C.email),grp=group(C.group),ep=endpoint(C.endpoint),brief=shortReport(rep),fn=slug(ws.title)+'-'+slug(S.name),json=JSON.stringify(rep,null,2),sent=h('p',{class:'we-ok',role:'status'}),ta=h('textarea',{class:'we-in we-ro',rows:7,readonly:true,'aria-label':'Ringkasan laporan untuk disalin'}),acts=h('div',{class:'we-card we-noprint'},h('h2',{},'Kirim laporan ke guru'));
ta.value=brief;
function send(l,cls,ask,go){return h('button',{type:'button',class:'we-btn '+cls,onclick:function(){if(!confirm(ask))return;go();sent.textContent='Aplikasi dibuka. Selesaikan pengiriman di sana.'}},l)}
function openWa(n){window.open('https://wa.me/'+n+'?text='+encodeURIComponent(brief),'_blank','noopener')}
if(!grp&&!wa&&!mail&&!ep)acts.append(h('p',{class:'we-notice'},'Guru belum mengatur tujuan pengiriman. Unduh berkas JSON, lalu kirim ke guru dengan cara yang disepakati.'));
else if(grp||wa||mail||!cloud(ep))acts.append(h('p',{class:'we-help'},'Pilih satu. Jika aplikasi tidak terbuka, gunakan Salin atau Unduh.'));
if(grp)acts.append(h('p',{class:'we-help'},'Grup kelas: ',h('a',{href:grp,target:'_blank',rel:'noopener noreferrer'},grp),'. WhatsApp akan meminta Anda memilih obrolan: pilih grup ini. Anggota grup dapat membaca nilai Anda.'),send('Kirim ke grup WhatsApp','we-y','Buka WhatsApp? Pilih grup kelas, lalu tekan kirim.',function(){openWa('')}));
if(wa)acts.append(send('WhatsApp guru',grp?'':'we-y','Kirim ke WhatsApp '+wa+'?',function(){openWa(wa)}));
if(mail)acts.append(send('Email guru',grp||wa?'':'we-y','Kirim ke email '+mail+'? Lampirkan berkas JSON bila ada foto bukti.',function(){location.href='mailto:'+mail+'?subject='+encodeURIComponent(subject(rep))+'&body='+encodeURIComponent('Yth. Bapak/Ibu Guru,\n\nBerikut hasil pengerjaan saya:\n\n'+brief)}));
var pl=function(){return {format:'rutus-worksheet-submit',v:1,attempt:ws.id+'|'+S.name+'|'+rep.finished_at,worksheet:rep.worksheet,student:rep.student,started_at:rep.started_at,finished_at:rep.finished_at,duration_sec:rep.duration_sec,result:rep.result,guard:rep.guard,rows:rows(ws,A).map(function(r){return{n:r.n,q:String(r.q).slice(0,300),a:String(r.a).slice(0,1000),g:r.g}})}},up=function(){sent.className='we-help';sent.textContent='Mengirim…';fetch(ep,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(pl())}).then(function(r){return r.json()}).then(function(d){if(d&&d.ok){rb.hidden=true;rep.sent=1;if(!opt.preview)store.set('rep:'+ws.id+':'+(ws.version||1),rep).catch(function(){});sent.className='we-ok';sent.textContent=d.duplicate?'Hasil ini sudah diterima guru sebelumnya.':'Terkirim. Hasil sudah diterima di akun guru.'}else{sent.className='we-bad';sent.textContent=(d&&d.message?d.message+' ':'Gagal mengirim. ')+'Tekan Kirim ulang atau pakai cara lain di bawah.';rb.hidden=false}},function(){sent.className='we-bad';sent.textContent='Gagal mengirim. Periksa koneksi lalu tekan Kirim ulang, atau pakai cara lain di bawah.';rb.hidden=false});},rb=null;if(ep&&cloud(ep)){rb=h('button',{type:'button',class:'we-btn we-y',hidden:true,onclick:up},'Kirim ulang ke guru');acts.append(rb);if(rep.sent){sent.className='we-ok';sent.textContent='Hasil sudah terkirim ke guru.'}else if(!opt.preview)setTimeout(up,0);else{sent.className='we-help';sent.textContent='Pratinjau: hasil murid terkirim otomatis ke guru saat menekan Selesai.'}}else if(ep)acts.append(h('button',{type:'button',class:'we-btn '+(grp||wa||mail?'':'we-y'),onclick:function(){if(!confirm('Kirim hasil ke Google Spreadsheet guru? Foto dan gambar tidak ikut; kirim berkas JSON bila diminta.'))return;fetch(ep,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(pl())}).then(function(){sent.textContent='Terkirim ke Spreadsheet guru. Server tidak mengirim konfirmasi balik; tanyakan ke guru bila ragu.'},function(){sent.textContent='Gagal mengirim. Periksa koneksi atau pakai cara lain di bawah.';sent.className='we-bad'})}},'Kirim ke Google Spreadsheet'));
acts.append(sent);
if(navigator.share)acts.append(h('button',{type:'button',class:'we-btn',onclick:function(){var f=null;try{f=new File([json],fn+'.json',{type:'application/json'})}catch(e){}var d=f&&navigator.canShare&&navigator.canShare({files:[f]})?{title:'Hasil LKPD',text:brief,files:[f]}:{title:'Hasil LKPD',text:brief};navigator.share(d).catch(function(){})}},'Bagikan beserta berkas'));
acts.append(h('button',{type:'button',class:'we-btn',onclick:function(){if(navigator.clipboard)navigator.clipboard.writeText(brief).then(function(){sent.textContent='Ringkasan tersalin.'},function(){ta.select()});else{ta.select();document.execCommand('copy')}}},'Salin ringkasan'),
h('button',{type:'button',class:'we-btn',onclick:function(){dl(fn+'.json','application/json',json)}},'Unduh JSON'),
h('button',{type:'button',class:'we-btn',onclick:function(){dl(fn+'.csv','text/csv','\ufeff'+['No','Pertanyaan','Jawaban','Hasil'].map(cell).join(',')+'\n'+rows(ws,A).map(function(r){return[r.n,r.q,r.a,r.g].map(cell).join(',')}).join('\n'))}},'Unduh CSV'),
h('button',{type:'button',class:'we-btn',onclick:function(){window.print()}},'Cetak atau simpan PDF'),ta);
var rv=h('div',{class:'we-card'},h('h2',{},'Jawaban Anda'));rows(ws,A).forEach(function(r){rv.append(h('p',{},h('b',{},(r.n?r.n+'. ':'')+r.q),h('br'),r.a.split('\n').reduce(function(a,l,i){if(i)a.push(h('br'));a.push(l);return a},[]),r.g!=='-'?h('br'):null,r.g!=='-'?h('span',{class:r.g==='Benar'?'we-ok':r.g==='Salah'?'we-bad':'we-help'},r.g):null))});
view(h('h1',{},'Laporan pengerjaan'),h('p',{class:'we-help'},ws.title+' · '+S.name+(S.cls?' · '+S.cls:'')),
h('div',{class:'we-stat'},h('div',{},h('b',{},x.score==null?'Menunggu':x.score),'Nilai otomatis'),h('div',{},h('b',{},x.correct+'/'+x.total),'Benar'),h('div',{},h('b',{},x.pending),'Perlu dicek guru'),h('div',{},h('b',{},Math.max(1,Math.round(rep.duration_sec/60))+' mnt'),'Durasi'),rep.guard?h('div',{},h('b',{},rep.guard.violations),'Keluar halaman'):null),
opt.preview?h('p',{class:'we-notice'},'Ini pratinjau. Tombol kirim bekerja seperti pada tampilan murid.'):null,acts,rv,
h('button',{type:'button',class:'we-btn we-noprint',onclick:function(){opt.preview?intro():work()}},opt.preview?'Ulangi pratinjau':'Kembali ke lembar'))}
if(opt.preview)intro();else store.get(key).then(function(s){intro(s&&s.S?s:null)},function(){intro()})}
return{drive:drive,okMedia:okMedia,endpoint:endpoint,cloud:cloud,h:h,uid:uid,nz:nz,lines:lines,phone:phone,email:email,group:group,okSrc:okSrc,cell:cell,dl:dl,slug:slug,fmt:fmt,store:store,mount:mount,footer:footer,fullText:fullText,resize:resize}})();
