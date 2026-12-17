/* Alur bersama Quiz & Worksheet Studio */
(function(){
function el(t,a){var e=document.createElement(t),i,k;for(k in a||{}){if(k.slice(0,2)==='on')e[k]=a[k];else if(a[k]!=null&&a[k]!==false)e.setAttribute(k,a[k])}for(i=2;i<arguments.length;i++)if(arguments[i]!=null)e.append(arguments[i]);return e}
/* CP/ATP: beberapa butir, disimpan satu per baris */
function cpList(value,change){var box=el('div',{class:'al-cp'}),a=String(value||'').split('\n').filter(Boolean);if(!a.length)a=[''];
function save(){change(a.map(function(s){return s.trim()}).filter(Boolean).join('\n'))}
function paint(){box.textContent='';box.append(el('b',{},'CP / ATP'));a.forEach(function(v,i){var t=el('textarea',{rows:2,class:'we-in','aria-label':'CP/ATP '+(i+1),placeholder:'CP atau ATP ke-'+(i+1),oninput:function(){a[i]=t.value.replace(/\n/g,' ');save()}});t.value=v;box.append(el('div',{class:'al-row'},t,a.length>1?el('button',{type:'button',class:'al-btn al-danger','aria-label':'Hapus CP/ATP '+(i+1),onclick:function(){a.splice(i,1);save();paint()}},'✕'):null))});
box.append(el('button',{type:'button',class:'al-btn',onclick:function(){a.push('');paint()}},'+ Tambah CP/ATP'))}
paint();return box}
var M=[['basic','1. Basic','Langsung pakai, tanpa akun dan setup. Murid mengirim hasil lewat WhatsApp, email, atau file. Bisa dikerjakan offline.'],
['connected','2. Connected','Hasil masuk otomatis ke Google Spreadsheet Anda lewat Apps Script (Code.gs). Perlu internet saat mengirim.'],
['pro','3. Pro Cloud','Hasil murid masuk ke Akun Rutusdev Edu tanpa Apps Script. Buat pengumpul dari ruang kerja PRO, rekap diunduh sebagai CSV. Butuh versi PRO.']];
function chooser(pick,next){var pro=!!window.EDU_RUANG;return el('div',{class:'al-pick'},el('h2',{},'Pilih jenis implementasi'),...M.map(function(m){var lock=m[0]==='pro'&&!pro;return el('div',{class:'al-card'},el('h3',{},m[1]),el('p',{},m[2]),lock?el('a',{class:'al-btn al-pri',href:'/akun/?next='+encodeURIComponent(next||location.pathname)},'Lihat paket PRO'):el('button',{type:'button',class:'al-btn al-pri',onclick:function(){pick(m[0])}},'Pilih '+m[1].slice(3)),lock?el('p',{class:'al-note'},'Versi Free: pilih Basic atau Connected. Pro Cloud terbuka di ruang kerja PRO.'):null)}))}
function copy(text,btn){navigator.clipboard.writeText(text).then(function(){btn.textContent='Tersalin'},function(){btn.textContent='Gagal. Salin manual.'})}
function gs(url){var b=el('button',{type:'button',class:'al-btn al-pri',onclick:function(){fetch(url).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){copy(t,b)}).catch(function(){b.textContent='Gagal memuat Code.gs'})}},'Salin kode Code.gs');
return el('div',{class:'al-card'},el('p',{},'Buat Spreadsheet > Ekstensi > Apps Script > tempel kode > Terapkan sebagai Aplikasi web (akses: Siapa saja) > salin URL /exec.'),b)}
window.ALUR={el:el,cpList:cpList,chooser:chooser,copy:copy,gs:gs};
})();
/* Kop sekolah (tersimpan di peramban) dan hosting Blogger/Vercel */
(function(){var A=window.ALUR,el=A.el,K='edu.kop';
function get(){try{return JSON.parse(localStorage.getItem(K))||{}}catch(e){return{}}}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function okLogo(s){return/^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(s||'')}
function has(k){return k.on&&(k.l1||k.l2||k.l3||okLogo(k.logo))}
A.kopCard=function(change){var k=get(),msg=el('p',{role:'status'}),prev=el('div');
function save(){try{localStorage.setItem(K,JSON.stringify(k));msg.textContent='Kop tersimpan di peramban ini.'}catch(e){msg.textContent='Penyimpanan penuh, kop gagal disimpan.'}prev.textContent='';var n=A.kopNode();if(n)prev.append(n);if(change)change()}
function txt(key,label){var i=el('input',{type:'text',class:'we-in',maxlength:120,onchange:function(){k[key]=i.value;save()}});i.value=k[key]||'';return el('label',{class:'al-fld'},label,i)}
var on=el('input',{type:'checkbox',onchange:function(){k.on=on.checked;save()}});on.checked=!!k.on;
var file=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp',onchange:function(){var f=file.files[0];if(!f)return;var img=new Image(),u=URL.createObjectURL(f);img.onload=function(){var r=Math.min(1,240/Math.max(img.width,img.height)),c=el('canvas');c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);c.getContext('2d').drawImage(img,0,0,c.width,c.height);k.logo=c.toDataURL('image/png');k.on=on.checked=true;URL.revokeObjectURL(u);save()};img.onerror=function(){msg.textContent='Gambar tidak bisa dibaca.'};img.src=u}});
var n=A.kopNode();if(n)prev.append(n);
return el('div',{class:'al-card'},el('h3',{},'Kop sekolah'),el('label',{},on,' Tampilkan kop di HTML dan cetakan'),el('label',{class:'al-fld'},'Logo sekolah (tidak diunggah ke server)',file),txt('l1','Baris atas (pemerintah/yayasan)'),txt('l2','Nama sekolah'),txt('l3','Alamat/kontak'),el('button',{type:'button',class:'al-btn al-danger',onclick:function(){delete k.logo;file.value='';save()}},'Hapus logo'),msg,prev)};
A.kopNode=function(){var k=get();if(!has(k))return null;return el('div',{class:'al-kop'},okLogo(k.logo)?el('img',{src:k.logo,alt:'Logo sekolah'}):null,el('div',{},el('div',{},k.l1||''),el('strong',{},k.l2||''),el('small',{},k.l3||'')))};
A.withKop=function(html){var k=get();if(!has(k))return html;var s='<div style="display:flex;align-items:center;gap:12px;text-align:center;border-bottom:3px double #000;padding:8px;margin:0 auto 12px;max-width:760px;background:#fff;color:#000">'+(okLogo(k.logo)?'<img alt="Logo sekolah" style="width:64px;height:64px;object-fit:contain" src="'+k.logo+'">':'')+'<div style="flex:1"><div>'+esc(k.l1)+'</div><b style="font-size:1.2em">'+esc(k.l2)+'</b><div style="font-size:.8em">'+esc(k.l3)+'</div></div></div>';return html.replace(/<body[^>]*>/i,function(m){return m+s})};
/* Blogger: satu blok div+iframe. Seluruh halaman di srcdoc agar CSS/JS tidak diubah tema atau editor */
A.blogger=function(html){return'<div><iframe title="Lembar interaktif" style="width:100%;height:85vh;border:0" allow="clipboard-write; web-share" srcdoc="'+esc(html).replace(/\r?\n|\r/g,'&#10;')+'"></iframe></div>'};
A.hostCard=function(getHtml,withQr){var msg=el('p',{role:'status'}),fb=el('textarea',{rows:5,class:'we-in',hidden:'hidden','aria-label':'Kode HTML Blogger'}),qr=el('div');
var b=el('button',{type:'button',class:'al-btn al-pri',onclick:function(){msg.textContent='Menyiapkan…';getHtml(function(h){var s=A.blogger(h);(navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()).then(function(){msg.textContent='HTML Blogger tersalin ('+Math.round(s.length/1024)+' KB).'},function(){fb.value=s;fb.hidden=false;fb.select();msg.textContent='Salin manual dari kotak di bawah.'})})}},'Salin HTML untuk Blogger');
var box=el('div',{class:'al-card'},el('h3',{},'Terbitkan di Blogger (disarankan)'),el('ol',{},el('li',{},'Buat postingan baru di Blogger.'),el('li',{},'Ganti mode penulisan ke Tampilan HTML.'),el('li',{},'Tempel kode, lalu Publikasikan. Jangan kembali ke mode Tulis.'),el('li',{},'Salin alamat postingan untuk tautan dan QR.')),b,msg,fb,
el('p',{},'Alternatif Vercel: unduh HTML, ganti nama menjadi index.html, taruh di repo GitHub, lalu impor repo itu di vercel.com.'));
if(withQr){var u=el('input',{type:'url',class:'we-in',placeholder:'https://…blogspot.com/…'});box.append(el('label',{class:'al-fld'},'Tautan postingan',u),el('button',{type:'button',class:'al-btn',onclick:function(){qr.textContent='';var m=/^https:\/\/\S+$/.test(u.value)&&window.QSQR(u.value);if(!m){qr.textContent='Tautan https tidak valid atau terlalu panjang.';return}var c=el('canvas',{class:'qs-qr'}),g=c.getContext('2d');c.width=c.height=(m.length+8)*6;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';m.forEach(function(r,y){r.forEach(function(d,x){if(d)g.fillRect((x+4)*6,(y+4)*6,6,6)})});qr.append(c)}},'Tampilkan QR'),qr)}
return box};
})();
