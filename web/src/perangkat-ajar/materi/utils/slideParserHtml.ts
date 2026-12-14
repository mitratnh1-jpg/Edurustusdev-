/** Parser teks cepat untuk guru/AI; seluruh masukan divalidasi sebelum menjadi slide. */
import type { ContentBlock, KonteksNormalisasi, HasilNormalisasi, SlideRole, SlideLayout } from './slideModel';
import { normalisasiSlideInstruksional, parseKeluaranSlideAI } from './slideModel';
import { normalisasiVisual, type MotionScene } from './visualRegistry';
import { buangObrolanAI } from './slideKaya';
const meta=(s:string):Record<string,string>=>{const o:Record<string,string>={};s.split('|').forEach((x,i)=>{const m=/^\s*([\w ]+)\s*:\s*(.+)$/.exec(x.trim());if(m)o[m[1].trim().toLowerCase()]=m[2].trim();else if(i===0)o.judul=x.trim()});return o};
export function parseTeksCepatSlide(teks:string,ctx:KonteksNormalisasi):{ok:true;hasil:HasilNormalisasi}|{ok:false;alasan:string}{
 let raw=buangObrolanAI(String(teks||'')).trim();if(!raw)return{ok:false,alasan:'Masukan masih kosong.'};
 const pagar=/^```(\w*)\s*\n([\s\S]*?)\n?```\s*$/.exec(raw);if(pagar&&pagar[1].toLowerCase()!=='json'&&!/^\s*[\[{]\s*["{\[]/.test(pagar[2]))raw=pagar[2].trim();
 const teksBertag=/^\[(?:SLIDE|BACAAN|PARAGRAF|VOCAB|KOSAKATA|LISTENING|AUDIO|ILUSTRASI|MOTION|POIN|LANGKAH|CATATAN)\]/i.test(raw);if(raw.length>400000)return{ok:false,alasan:'Teks terlalu besar (maksimal 400 KB).'};
 if(/^<(?:!doctype|html|head|body|section|div|p|script|style)\b/i.test(raw))return{ok:false,alasan:'Tempel JSON slide atau teks bertag [SLIDE]/[BACAAN], bukan HTML mentah. Aplikasi akan membentuk HTML aman setelah slide diperiksa.'};
 if(!teksBertag&&(/^[\[{]/.test(raw)||/^```(?:json)?/i.test(raw)||(/"slides"\s*:/.test(raw)&&/[{[]/.test(raw))))return parseKeluaranSlideAI(raw,ctx);
 const chunks=raw.split(/(?=^\s*\[SLIDE\])/im).map(x=>x.trim()).filter(Boolean);if(!chunks.length)return{ok:false,alasan:'Gunakan [SLIDE] untuk memulai setiap slide, atau tempel JSON AI.'};
 const slides:Record<string,unknown>[]=chunks.map((chunk,i)=>{const lines=chunk.split(/\r?\n/);const h=meta(lines.shift()!.replace(/^\[SLIDE\]\s*/i,''));const content:ContentBlock[]=[];let mode='';let buf:string[]=[];let visualIntent:unknown;
 const flush=()=>{if(mode==='reading'&&buf.length)content.push({type:'reading',heading:h.bacaan,paragraphs:buf.join('\n').split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean),source:h.sumber});if(mode==='bullets'&&buf.length)content.push({type:'bullets',items:buf});if(mode==='steps'&&buf.length)content.push({type:'steps',items:buf});buf=[];mode=''};
 lines.forEach(line=>{const m=/^\s*\[(BACAAN|PARAGRAF|VOCAB|KOSAKATA|LISTENING|AUDIO|ILUSTRASI|MOTION|POIN|LANGKAH|CATATAN)\]\s*(.*)$/i.exec(line);if(!m){if(mode)buf.push(line);else if(line.trim()){mode='reading';buf.push(line)}return}flush();const tag=m[1].toUpperCase(),v=meta(m[2]);
 if(tag==='BACAAN'||tag==='PARAGRAF'){mode='reading';h.bacaan=v.judul||v.bacaan||'';h.sumber=v.sumber||''}
 else if(tag==='POIN'||tag==='LANGKAH'){mode=tag==='POIN'?'bullets':'steps';if(m[2].trim())buf.push(m[2].trim())}
 else if(tag==='VOCAB'||tag==='KOSAKATA'){const word=v.kata||v.judul||m[2].split('|')[0].trim();content.push({type:'audio',kind:'vocabulary',label:word||'Vocabulary',text:v.audio||v.teks||word,language:v.bahasa||v.lang||'en-US',phonetic:v.fonetik||v.phonetic,meaning:v.arti||v.meaning,hideTranscript:false})}
 else if(tag==='LISTENING'||tag==='AUDIO')content.push({type:'audio',kind:'listening',label:v.judul||'Listening',text:v.audio||v.teks||v.skrip||m[2],language:v.bahasa||v.lang||'en-US',hideTranscript:true});
 else if(tag==='ILUSTRASI'||tag==='MOTION'){const sc=(v.scene||v.gaya||'flow').toLowerCase();const allowed:MotionScene[]=['flow','cycle','wave','dialog','compare','eco','science','growth'];visualIntent=normalisasiVisual({type:'icon-motion',motionScene:allowed.includes(sc as MotionScene)?sc:'flow',purpose:v.tujuan||'Ilustrasi konsep',subject:v.subjek||h.judul||'Konsep',keyElements:(v.elemen||'Ide utama, Contoh').split(/[,;]/).map(x=>x.trim()).filter(Boolean).slice(0,5),altText:v.alt||`Ilustrasi ${v.subjek||h.judul||'materi'}`}).instruksi}
 else if(tag==='CATATAN')content.push({type:'callout',tone:'info',text:v.catatan||m[2]});});flush();
 return{id:`quick-${i+1}`,role:(h.role||'explanation') as SlideRole,layout:(h.layout||'split') as SlideLayout,title:h.judul||`Slide ${i+1}`,keyMessage:h.pesan||h.judul||'',objectiveIds:[],conceptIds:[],content,...(visualIntent?{visualIntent}:{})};});
 return{ok:true,hasil:normalisasiSlideInstruksional(slides,ctx)};
}
