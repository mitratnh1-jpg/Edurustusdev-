export const JS_BINGKAI = String.raw`(function(){
var akar=document.getElementById('b'),id=akar.getAttribute('data-id'),UMUR=30*864e5,MAKS_LS=1500000,MAKS_KV=12000000,MAKS_KUNCI=60,f=null,mem={},db=null;
function buka(){return new Promise(function(ok,no){try{var r=indexedDB.open('rutu-murid',1);r.onupgradeneeded=function(){r.result.createObjectStore('draf')};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}}catch(e){no(e)}})}
function toko(mode,fn){return new Promise(function(ok,no){try{var t=db.transaction('draf',mode),q=fn(t.objectStore('draf'));t.oncomplete=function(){ok(q&&q.result)};t.onerror=t.onabort=function(){no(t.error)}}catch(e){no(e)}})}
function ambil(k){if(!db)return Promise.resolve(mem[k]);return toko('readonly',function(s){return s.get(k)})}
function taruh(k,v){var x={v:v,at:Date.now()};if(!db){mem[k]=x;return Promise.resolve()}return toko('readwrite',function(s){return s.put(x,k)})}
function buang(k){if(!db){delete mem[k];return Promise.resolve()}return toko('readwrite',function(s){return s['delete'](k)})}
function daftar(){if(!db)return Promise.resolve(Object.keys(mem));return toko('readonly',function(s){return s.getAllKeys()})}
function bersih(){if(!db)return;try{var c=db.transaction('draf','readwrite').objectStore('draf').openCursor();c.onsuccess=function(){var k=c.result;if(!k)return;if(!k.value||!(k.value.at>Date.now()-UMUR))k['delete']();k['continue']()}}catch(e){}}
function tampil(ls){f=document.createElement('iframe');f.title=document.title;f.setAttribute('sandbox','allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads');f.setAttribute('allow','fullscreen; clipboard-write; web-share; screen-wake-lock');f.name='rdraf:'+JSON.stringify({o:location.origin,ls:ls||{}});f.src='/s/'+id+'/isi'+location.search+location.hash;akar.textContent='';akar.appendChild(f);f.addEventListener('load',function(){try{f.focus()}catch(e){}})}
function teks(k){return typeof k==='string'&&k.length>0&&k.length<=200}
addEventListener('message',function(e){
if(!f||e.source!==f.contentWindow||!e.data||typeof e.data.rdraf!=='object'||!e.data.rdraf)return;
var d=e.data.rdraf,p=id+'|kv|';
if(d.ls){var o={},n=0,k;for(k in d.ls)if(Object.prototype.hasOwnProperty.call(d.ls,k)&&typeof d.ls[k]==='string'&&teks(k)&&n<MAKS_KUNCI){o[k]=d.ls[k];n++}if(JSON.stringify(o).length<=MAKS_LS)taruh(id+'|ls',o).catch(function(){});return}
if(typeof d.n!=='number')return;
function jawab(ok,v){try{f.contentWindow.postMessage({rdrafj:{n:d.n,ok:ok,v:v}},'*')}catch(x){}}
var kerja;
if(d.a==='get'&&teks(d.k))kerja=ambil(p+d.k).then(function(x){return x&&x.v});
else if(d.a==='del'&&teks(d.k))kerja=buang(p+d.k);
else if(d.a==='keys')kerja=daftar().then(function(a){return a.filter(function(x){return String(x).indexOf(p)===0}).map(function(x){return x.slice(p.length)})});
else if(d.a==='set'&&teks(d.k))kerja=daftar().then(function(a){var kunci=p+d.k;if(a.indexOf(kunci)<0&&a.filter(function(x){return String(x).indexOf(p)===0}).length>=MAKS_KUNCI)throw new Error('penuh');if((JSON.stringify(d.v)||'').length>MAKS_KV)throw new Error('besar');return taruh(kunci,d.v)});
else return jawab(false);
kerja.then(function(v){jawab(true,v)},function(){jawab(false)})});
var mulai=false;
function lanjut(ls){if(mulai)return;mulai=true;tampil(ls)}
setTimeout(function(){lanjut(null)},2500);
buka().then(function(d){db=d;bersih();return ambil(id+'|ls')}).then(function(x){lanjut(x&&x.at>Date.now()-UMUR?x.v:null)},function(){db=null;lanjut(null)});
})();`;

export const JS_DRAF = String.raw`(function(){
var d;try{if(window.parent===window||String(window.name).indexOf('rdraf:')!==0)return;d=JSON.parse(window.name.slice(6))}catch(e){return}
if(!d||typeof d.o!=='string')return;
var L=d.ls||{},O=d.o,no=0,tunggu={};
function kirim(m,t){window.parent.postMessage({rdraf:m},O,t||[])}
function simpan(){try{window.name='rdraf:'+JSON.stringify({o:O,ls:L})}catch(e){}kirim({ls:L})}
function pasang(n,v){try{Object.defineProperty(window,n,{configurable:true,value:v})}catch(e){}}
var S={getItem:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(L,k)?L[k]:null},setItem:function(k,v){L[String(k)]=String(v);simpan()},removeItem:function(k){delete L[String(k)];simpan()},clear:function(){L={};simpan()},key:function(i){var a=Object.keys(L);return i>=0&&i<a.length?a[i]:null}};
Object.defineProperty(S,'length',{get:function(){return Object.keys(L).length}});
pasang('localStorage',S);
window.addEventListener('message',function(e){if(e.source!==window.parent||!e.data||!e.data.rdrafj)return;var r=e.data.rdrafj,t=tunggu[r.n];if(!t)return;delete tunggu[r.n];e.stopImmediatePropagation();t(r.ok,r.v)});
function minta(a,k,v){var n=++no;return new Promise(function(ok,g){tunggu[n]=function(y,x){y?ok(x):g(new Error('draf'))};try{kirim({n:n,a:a,k:k,v:v})}catch(e){delete tunggu[n];g(e)}setTimeout(function(){if(tunggu[n]){delete tunggu[n];g(new Error('lama'))}},8000)})}
function transaksi(){var t={error:null},sisa=0,gagal=false;
function op(a,k,v){var q={result:undefined};sisa++;minta(a,k,v).then(function(x){q.result=x;if(q.onsuccess)q.onsuccess({target:q})},function(e){gagal=true;t.error=e}).then(function(){sisa--;if(sisa)return;if(gagal){if(t.onerror)t.onerror({target:t})}else if(t.oncomplete)t.oncomplete({target:t})});return q}
t.objectStore=function(){return{get:function(k){return op('get',String(k))},put:function(v,k){return op('set',String(k),v)},'delete':function(k){return op('del',String(k))},getAllKeys:function(){return op('keys')}}};return t}
pasang('indexedDB',{open:function(){var r={result:{createObjectStore:function(){},transaction:transaksi}};setTimeout(function(){if(r.onsuccess)r.onsuccess({target:r})},0);return r}});
window.RUTU_DRAF=true;
})();`;

const CSS = 'html,body{margin:0;height:100%;overflow:hidden;background:#fff}body{display:flex;flex-direction:column}#t{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:32px;box-sizing:border-box;padding:0 12px;background:#f5f5f5;border-bottom:1px solid #d4d4d4;font:13px/1.3 system-ui,sans-serif;color:#404040}#t a{display:inline-flex;align-items:center;min-height:32px;color:#404040;text-align:right}#t a:focus-visible{outline:2px solid #171717;outline-offset:-2px}@media print{#t{display:none}}#b{position:relative;flex:1;min-height:0;display:grid;place-items:center;font:16px/1.5 system-ui,sans-serif;color:#404040}#b iframe{position:absolute;inset:0;width:100%;height:100%;border:0}';

let hash: Promise<string> | null = null;
const sidik = () => hash ??= crypto.subtle.digest('SHA-256', new TextEncoder().encode(JS_BINGKAI)).then(b => btoa(String.fromCharCode(...new Uint8Array(b))));

export async function bingkai(id: string, judul: string, web: string): Promise<Response> {
  return new Response(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${judul}</title><style>${CSS}</style></head><body><header id="t"><span>Halaman buatan guru</span><a href="${web}/lapor/?h=${id}" target="_blank" rel="noopener noreferrer">Laporkan halaman ini</a></header><main id="b" data-id="${id}"><p role="status">Memuat…</p><noscript><p>Aktifkan JavaScript di peramban untuk membuka lembar ini.</p></noscript></main><script>${JS_BINGKAI}</script></body></html>`, { headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60',
    'X-Rd-Csp': `default-src 'none'; script-src 'sha256-${await sidik()}'; style-src 'unsafe-inline'; frame-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'`,
    'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'strict-origin',
  } });
}

const BATAS_KEPALA = 8192;
const CSS_AMAN = 'input[type="password" i]:not(#_#_#_){display:none!important}';
export function sisipDraf(): TransformStream<Uint8Array, Uint8Array> {
  const skrip = new TextEncoder().encode(`<style>${CSS_AMAN}</style><script>${JS_DRAF}</script>`);
  let awal: Uint8Array | null = new Uint8Array(0);
  const pecah = (a: Uint8Array, paksa: boolean): number => {
    const t = new TextDecoder('latin1').decode(a.subarray(0, BATAS_KEPALA));
    const m = /<head(\s[^>]*)?>/i.exec(t);
    if (m) return m.index + m[0].length;
    if (!paksa) return -1;
    const h = /<html(\s[^>]*)?>/i.exec(t) || /<!doctype[^>]*>/i.exec(t);
    return h ? h.index + h[0].length : 0;
  };
  const keluar = (c: TransformStreamDefaultController<Uint8Array>, a: Uint8Array, i: number) => {
    if (i) c.enqueue(a.subarray(0, i));
    c.enqueue(skrip);
    if (i < a.length) c.enqueue(a.subarray(i));
    awal = null;
  };
  return new TransformStream<Uint8Array, Uint8Array>({
    transform(x, c) {
      if (!awal) { c.enqueue(x); return; }
      const a: Uint8Array = new Uint8Array(awal.length + x.length); a.set(awal); a.set(x, awal.length);
      const i = pecah(a, a.length >= BATAS_KEPALA);
      if (i < 0) awal = a; else keluar(c, a, i);
    },
    flush(c) { if (awal) keluar(c, awal, pecah(awal, true)); },
  });
}
