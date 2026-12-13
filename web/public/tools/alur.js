/* Alur bersama Quiz & Worksheet Studio */
(function(){
function el(t,a){var e=document.createElement(t),i,k;for(k in a||{}){if(k.slice(0,2)==='on')e[k]=a[k];else if(a[k]!=null&&a[k]!==false)e.setAttribute(k,a[k])}for(i=2;i<arguments.length;i++)if(arguments[i]!=null)e.append(arguments[i]);return e}
/* CP/ATP: beberapa butir, disimpan satu per baris */
function cpList(value,change){var box=el('div',{class:'al-cp'}),a=String(value||'').split('\n').filter(Boolean);if(!a.length)a=[''];
function save(){change(a.map(function(s){return s.trim()}).filter(Boolean).join('\n'))}
function paint(){box.textContent='';box.append(el('b',{},'CP / ATP'));a.forEach(function(v,i){var t=el('textarea',{rows:2,class:'we-in','aria-label':'CP/ATP '+(i+1),placeholder:'CP atau ATP ke-'+(i+1),oninput:function(){a[i]=t.value.replace(/\n/g,' ');save()}});t.value=v;box.append(el('div',{class:'al-row'},t,a.length>1?el('button',{type:'button',class:'al-btn','aria-label':'Hapus CP/ATP '+(i+1),onclick:function(){a.splice(i,1);save();paint()}},'✕'):null))});
box.append(el('button',{type:'button',class:'al-btn',onclick:function(){a.push('');paint()}},'+ Tambah CP/ATP'))}
paint();return box}
var M=[['basic','1. Basic','Langsung pakai, tanpa akun dan setup. Murid mengirim hasil lewat WhatsApp, email, atau file. Bisa dikerjakan offline.'],
['connected','2. Connected','Hasil masuk otomatis ke Google Spreadsheet Anda lewat Apps Script (Code.gs). Perlu internet saat mengirim.'],
['pro','3. Pro Cloud (segera hadir)','Akun guru, penyimpanan cloud, dan dasbor.']];
function chooser(pick){return el('div',{class:'al-pick'},el('h2',{},'Pilih jenis implementasi'),...M.map(function(m){return el('div',{class:'al-card'},el('h3',{},m[1]),el('p',{},m[2]),el('button',{type:'button',class:'al-btn al-pri',disabled:m[0]==='pro',onclick:function(){pick(m[0])}},m[0]==='pro'?'Segera hadir':'Pilih '+m[1].slice(3)))}))}
function copy(text,btn){navigator.clipboard.writeText(text).then(function(){btn.textContent='Tersalin'},function(){btn.textContent='Gagal. Salin manual.'})}
function gs(url){var b=el('button',{type:'button',class:'al-btn al-pri',onclick:function(){fetch(url).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){copy(t,b)}).catch(function(){b.textContent='Gagal memuat Code.gs'})}},'Salin kode Code.gs');
return el('div',{class:'al-card'},el('p',{},'Buat Spreadsheet > Ekstensi > Apps Script > tempel kode > Terapkan sebagai Aplikasi web (akses: Siapa saja) > salin URL /exec.'),b)}
window.ALUR={el:el,cpList:cpList,chooser:chooser,copy:copy,gs:gs};
})();
