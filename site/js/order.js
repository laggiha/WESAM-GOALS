// محلل طلبات المناديب: يحوّل الرسالة المختصرة إلى أصناف وكميات
import {digits} from './lib.js';
const B={iphone:'iPhone',samsung:'Samsung',honor:'Honor',huawei:'Huawei',xiaomi:'Xiaomi',redmi:'Redmi',infinix:'Infinix',oppo:'Oppo',vivo:'Vivo',tecno:'Tecno',ipad:'iPad',realme:'Realme',itel:'Itel'};
// ترتيب موديلات الآيفون للنطاقات (من ... إلى ...)
export const IP=['X','XR','XS','XS Max','11','11 Pro','11 Pro Max','12 Mini','12','12 Pro','12 Pro Max','13 Mini','13','13 Pro','13 Pro Max','14','14 Plus','14 Pro','14 Pro Max','15','15 Plus','15 Pro','15 Pro Max','16e','16','16 Plus','16 Pro','16 Pro Max','17','17 Air','17 Pro','17 Pro Max','18','18 Duo','18 Pro','18 Pro Max'];
const VAR={'عادي':'',pro:' Pro',promax:' Pro Max',plus:' Plus',mini:' Mini',air:' Air',duo:' Duo'};
const N={'واحد':1,'وحده':1,'واحده':1,'حبه':1,'حبتين':2,'اثنين':2,'ثنتين':2,'ثنين':2,'اثنتين':2,'ثلاث':3,'ثلاثه':3,'اربع':4,'اربعه':4,'خمس':5,'خمسه':5,'ست':6,'سته':6,'سبع':7,'سبعه':7,'ثمان':8,'ثمانيه':8,'ثمن':8,'تسع':9,'تسعه':9,'عشر':10,'عشره':10,'درزن':12,'خمسطعش':15,'خمسه عشر':15,'عشرين':20,'ثلاثين':30,'خمسين':50,'ميه':100,'مئه':100};
const COLORS=['اسود','ابيض','ازرق','احمر','اخضر','اصفر','برتقالي','بنفسجي','وردي','زهري','بيج','ذهبي','فضي','رمادي','كحلي','بني','شفاف','تيتانيوم','موف','سماوي'];
const SKIP=new Set(['من','كل','لكل','جهاز','موديل','موديلات','اجهزه','حبات','حبه','حبة','قطعه','قطع','و','رسميه','رسمي','ملونه','فقط','مع','لون','الوان','ab']);
const EXC=new Set(['معدا','ماعدا','عدا','الا','ماعد']);
export const clean=t=>' '+digits(t).toLowerCase().replace(/[\u064B-\u0652\u0640\u200e\u200f]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ما عدا/g,'معدا').replace(/فايف\s*دي|5\s*d\b/g,' 5d ').replace(/\biph?\s*(?=\d|x)/g,' iphone ').replace(/(\d)\s*(pro|plus|duo|mini|air|lite|prmax)(?=[a-z\s]|$)/g,'$1 $2').replace(/\bprmax\b/g,' promax ').replace(/[،,;:()\/\\*_\-–]+/g,' ')
 .replace(/برو\s*ما?كس|برما?كس|pro\s*max|بروماكس/g,' promax ').replace(/برو(?![\u0600-\u06ff])|\bpro\b/g,' pro ').replace(/بلس|بلاس|\bplus\b/g,' plus ').replace(/ميني|\bmini\b/g,' mini ').replace(/(^|\s)اير(?=\s|$)|\bair\b/g,' air ')
 .replace(/ديو|دو(?=\s|$)/g,' duo ').replace(/لايت/g,' lite ').replace(/هوت/g,' hot ').replace(/سبارك/g,' spark ').replace(/سمارت/g,' smart ').replace(/(^|\s)نوت(?=\s|\d|$)/g,' note ').replace(/(^|\s)بوب(?=\s|\d|$)/g,' pop ').replace(/فولد/g,' fold ').replace(/تكنو|تيكنو/g,' tecno ').replace(/ايتل/g,' itel ').replace(/ريلمي|ريل مي/g,' realme ').replace(/فيفو/g,' vivo ').replace(/اوبو/g,' oppo ').replace(/(\d)\s*عادي/g,'$1 عادي ').replace(/\s*(?:الترا|\bultra\b)/g,'u').replace(/ايفون|\biphone\b|(?<![\u0600-\u06ff])ابل(?![\u0600-\u06ff])/g,' iphone ').replace(/س[ا]?[مس]+[سم]?ون[جغق]|samsung|galaxy|جالكسي/g,' samsung ').replace(/هونر|اونر|هونور|hon(?:o|ou|e)r/g,' honor ').replace(/هواوي/g,' huawei ').replace(/شاومي/g,' xiaomi ').replace(/ريدمي/g,' redmi ').replace(/انفنكس|انفينكس/g,' infinix ')
 .replace(/(\d)([\u0600-\u06ff])/g,'$1 $2').replace(/([\u0600-\u06ff])(\d)/g,'$1 $2').replace(/\s+/g,' ')+' ';
const numw=w=>{if(/^\d+$/.test(w))return +w;const x=N[w]??N[w.replace(/^و/,'')]??N[w.replace(/^ال/,'')];return x??null;};
const color=w=>COLORS.find(c=>w===c||w==='ال'+c||w==='و'+c)||null;
const code=w=>{const m=w.match(/^([a-z]{1,4})(\d{1,3})([a-z+]{0,3})$/);return m?(m[1]+m[2]).toUpperCase()+(m[3]==='u'?' Ultra':m[3]==='fe'?' FE':m[3].toUpperCase()):null;};
const codeBrand=k=>/^(S|A|M|F|Z|NOTE)\d/.test(k)?'samsung':/^X\d/.test(k)?'honor':/^(Y|P|NOVA|MATE)\d/.test(k)?'huawei':/^HOT|^SMART/.test(k)?'infinix':'';
const key=k=>k.toLowerCase().replace(/ ultra/,'u').replace(/\s/g,'');
// يقرأ موديلًا يبدأ عند الموضع i، ويرجع [الموديل، عدد الكلمات]
function model(w,i,loose){const a=w[i];if(a===undefined)return null;
 if(/^([78]|1[1-9])$/.test(a)){const v=w[i+1];if(v in VAR&&!(a.length<2&&v!=='plus'))return[{b:'iphone',m:a+VAR[v]},2];return loose&&a.length>1?[{b:'iphone',m:a},1]:null;}
 if(/^1[1-9]e$/.test(a))return[{b:'iphone',m:a},1];
 if(['x','xr','xs','xsmax'].includes(a)){if(a==='xs'&&['max','ماكس'].includes(w[i+1]))return[{b:'iphone',m:'XS Max'},2];return[{b:'iphone',m:a==='xsmax'?'XS Max':a.toUpperCase()},1];}
 if(a==='air')return[{b:'iphone',m:'17 Air'},1];
 const c=code(a);return c?[{b:codeBrand(c),m:c},1]:null;}
// يوحّد كتابة الموديل: "SM A07" و"IP 17 PROMAX" و"HOT 40 i" تصبح "A07" و"17 Pro Max" و"Hot 40i"
const BR=x=>{x=String(x||'').toLowerCase().trim();if(/iphone|ايفون|apple|ابل/.test(x))return'iphone';if(/wuawei|huawei/.test(x))return'huawei';const c=clean(x).trim().split(' ').find(w=>B[w]);return c||'';};
const CAP={hot:'Hot',spark:'Spark',smart:'Smart',pop:'Pop',go:'Go',note:'Note',pro:'Pro',plus:'Plus',lite:'Lite',prime:'Prime',fold:'Fold',magic:'Magic',majic:'Magic',pad:'Pad',tab:'Tab',matepad:'MatePad',air:'Air',mini:'Mini',max:'Max',ultra:'Ultra',se:'SE',duo:'Duo'};
const ip1=p=>{const x=p.toLowerCase().replace(/^\s*iph?(one)?\s*/,'').replace(/\s+/g,' ').trim();if(/^xs? ?max$/.test(x))return'XS Max';if(/^x[rs]?$/.test(x))return x.toUpperCase();const m=x.match(/^(\d{1,2}e?) ?(pro ?max|prmax|pro|plus|p|mini|air|duo)?$/);return m?m[1]+(m[2]?/max/.test(m[2])?' Pro Max':{pro:' Pro',plus:' Plus',p:' Plus',mini:' Mini',air:' Air',duo:' Duo'}[m[2]]:''):null;};
const SER={hot:'infinix',smart:'infinix',spark:'tecno',pop:'tecno',note:''};
export function tidy(brand,raw){let b=BR(brand),x=String(raw||'').replace(/\s+/g,' ').trim();if(!x)return{brand:B[b]||String(brand||'').trim(),model:''};
 if(/^ipad/i.test(x)){b='ipad';x=x.slice(4).trim();}
 if(!b||b==='iphone'){const a=x.split(/[\/]|(?<=\d)-(?=\d)/).map(ip1);if(a.every(Boolean)&&(b||/^iph?/i.test(x)))return{brand:'iPhone',model:[...new Set(a)].join('/')};}
 if(b==='iphone')return{brand:'iPhone',model:clean(x).trim()?canon0('iphone',x)||x:x};
 if(!b)return{brand:String(brand||'').trim(),model:x};
 x=x.toLowerCase().replace(/^redmipad/,'pad').replace(/^tap sam /,'tab ').replace(/^(sm|sam|samsung|hon(?:o|ou|e)r|ho|redmi|rm|realme|re|itel|it|huawei|infinix|tecno|vivo|oppo|xiaomi) (?=\S)/,'').replace(/(\d) ?(ultra|plus|lite|pro|inch)\b/g,'$1 $2').replace(/ ?inch/,'').replace(/^a (?=\d)/,'a').replace(/^(air|pro)(?=\d)/,'$1 ').replace(/(\d) ([ci])$/,'$1$2').replace(/^(2\d)u$/,'s$1u').replace(/^([a-z]*\d+)u$/,'$1 ultra');
 return{brand:B[b],model:x.split(' ').map(w=>CAP[w]||(/^\d+i$/.test(w)?w:w.toUpperCase())).join(' ')};}
const canon0=(b,m)=>{const w=clean(b+' '+m).trim().split(' ');for(let i=0;i<w.length;i++){const x=model(w,i,true);if(x&&x[0].b==='iphone')return x[0].m;}return'';};
export const canon=(brand,m)=>{const b=BR(brand);if(b&&b!=='iphone'){const t=tidy(brand,m).model;return{b,k:key(t),m:t};}const t=tidy(brand,m);if(t.brand==='iPhone')return{b:'iphone',k:key(t.model),m:t.model};const x=canon0('',m);return x?{b:'iphone',k:key(x),m:x}:{b,k:key(m||''),m:m||''};};
const words=t=>clean(t).trim().split(' ').filter(x=>x&&x!=='iphone').map(x=>x.replace(/^ال(?=[\u0600-\u06ff]{3})/,'')).map(x=>({'كفرات':'كفر','حمايات':'حمايه','بكجات':'بكج','شواحن':'شاحن','سماعات':'سماعه','كيابل':'كيبل','عدسات':'كاميرا','عدسه':'كاميرا','كامره':'كاميرا','كميرا':'كاميرا','قير':'جير','غير':'جير','ماق':'ماج','ماغ':'ماج','سيليكون':'سيلكون','بعلامه':'علامه','زجاج':'قزاز','لفافه':'لقافه','ستاند':'استاند','لزقه':'حمايه','لزقات':'حمايه'})[x]||x).filter(x=>x!=='wesam');
export const nick=n=>words(n).join(' ');
const cols=t=>t.colors?.length?t.colors:[t.color||''];
export function index(items,aliases=[]){const G=new Map();for(const it of items){const n=nick(it.name);if(!G.has(n))G.set(n,{name:it.name,w:words(it.name),l:[]});const g=G.get(n),c=canon(it.brand,it.model);(c.b==='iphone'?c.m.split('/'):[c.m]).forEach(m=>cols(it).forEach(color=>g.l.push({...it,color,c:{b:c.b,m,k:key(m)}})));}
 const R=[...G.values()];R.al=new Map(aliases.map(a=>[a.alias,R.find(g=>nick(g.name)===nick(a.name))]).filter(x=>x[1]));
 R.dic=new Map();R.forEach(g=>g.l.forEach(t=>{if(!t.c.k||t.c.b==='iphone')return;const l=R.dic.get(t.c.k)||[];if(!l.some(z=>z.b===t.c.b))l.push({b:t.c.b,m:t.c.m});R.dic.set(t.c.k,l);}));return R;}
const inside=(a,b)=>a.w.every(x=>b.w.includes(x));
function findGroup(G,name){const w=words(name),s=w.join(' ');if(!w.length)return{};if(G.al?.get(s))return{g:G.al.get(s)};const ex=G.find(g=>g.w.join(' ')===s);if(ex)return{g:ex};
 const same=G.filter(g=>g.w.length===w.length&&g.w.every(x=>w.includes(x)));if(same.length===1)return{g:same[0]};
 let sup=G.filter(g=>w.every(x=>g.w.includes(x)));if(sup.length>1&&!w.includes('ملون')){const z=sup.filter(g=>!g.w.includes('ملون'));if(z.length)sup=z;}if(sup.length===1)return{g:sup[0]};
 const base=sup.find(g=>sup.every(h=>inside(g,h)));if(base)return{g:base};
 const sub=G.filter(g=>g.w.every(x=>w.includes(x))),mx=Math.max(0,...sub.map(g=>g.w.length)),best=sub.filter(g=>g.w.length===mx&&mx>1);if(!sup.length&&best.length===1)return{g:best[0]};
 return{opts:sup.length?sup:best};}
// أصناف المجموعة التي تطابق موديلًا، ثم الأقرب بإضافة 4G أو 5G
const hits=(g,b,k)=>{const ok=t=>!b||!t.c.b||t.c.b===b,l=g.l.filter(t=>t.c.k===k&&ok(t));if(l.length)return l;const z=g.l.filter(t=>ok(t)&&(t.c.k===k+'4g'||t.c.k===k+'5g'));return z;};
const ids=l=>new Set(l.map(t=>t.id)).size;
// يربط سطرًا لم يُعرف صنفه بمجموعة منتجات يختارها المستخدم
export function assign(o,g){const c=hits(g,BR(o.brand),canon(o.brand,o.model).k),q=o.qty==null?['الكمية؟']:[],b={...o,name:g.name,opts:null,pick:null,flags:q};if(!o.model&&ids(g.l)===1)return{...fill(b,g.l[0]),color:o.color||''};if(!c.length)return{...b,flags:['موديل غير مسجل',...q]};if(ids(c)>1)return{...b,pick:c,flags:['أيهما؟',...q]};
 const w=o.color?c.find(t=>clean(t.color)===clean(o.color))||c.find(t=>clean(t.color).includes(clean(o.color).trim())):c.length===1?c[0]:null;const f=fill(b,w||c[0]);return w?f:{...f,color:o.color||'',pick:c,flags:o.color?q:['حدد اللون',...q]};}
export function parse(text,items=[],aliases=[]){
 const G=index(items,aliases),secs=[];let s=null,exc=false,hold=false;
 const ser=(w,i)=>SER[w[i]]!==undefined&&/^(go|\d+[a-z]?)$/.test(w[i+1]||''),dicAt=(w,i,br)=>{for(let n=Math.min(4,w.length-i);n>0;n--){const k=key(w.slice(i,i+n).join('')),l=G.dic.get(k);if(l&&(!/^[\d.]+$/.test(k)||br&&l.some(z=>z.b===br)))return[k,l,n];}return null;};
 const open=n=>{s={name:n,qty:null,pc:null,nc:null,all:false,ent:[],xc:[],xm:[],col:null};secs.push(s);exc=false;};
 for(const raw of String(text||'').split(/\n+/)){
  const w=clean(raw).trim().split(' ').filter(Boolean);if(!w.length)continue;
  let i=0;if(!hold)exc=false;hold=w.length===1&&EXC.has(w[0]);
  // بداية السطر بكلمة صنف = صنف جديد
  const isP=(x,j)=>x!==undefined&&(/^(5d|9h|10d|11d)$/.test(x)||!SKIP.has(x)&&!EXC.has(x)&&!B[x]&&numw(x)==null&&!color(x)&&!(x in VAR&&x!=='عادي')&&!['الي','حتي','لـ','ل'].includes(x)&&!code(x)&&!['x','xr','xs','xsmax','max'].includes(x)&&!/^\d/.test(x)&&!ser(w,j)&&!dicAt(w,j,''));
  if(isP(w[0],0)){const n=[];const pre=x=>n.length&&G.some(g=>[...n,x].every((z,j)=>words(z)[0]===g.w[j]));while(i<w.length&&(isP(w[i],i)||pre(w[i])||(w[i]==='iphone'&&n.length&&!w.slice(0,i).includes('لكل'))||(color(w[i])==null&&w[i]==='ab'))){n.push(w[i]==='iphone'?'ابل':w[i]);i++;}const rw=raw.trim().split(/\s+/).slice(0,n.length).join(' ');open(clean(rw).trim()===clean(n.join(' ')).trim()?rw:n.join(' '));s.raw=raw.trim();}
  if(!s)open('');
  const head=i>0,L=[];let qty=null,pend=0,last=null,brand='';const extra=[];
  const put=(v)=>{if(L.length>pend){for(let k=pend;k<L.length;k++)L[k].qty=v;pend=L.length;}else qty=v;};
  for(;i<w.length;i++){const a=w[i],nx=w[i+1];
   if(EXC.has(a)){exc=true;continue;}
   if(B[a]){brand=a;if(w[i-1]==='كل'||w[i-1]==='لكل'||((w[i-1]==='موديل'||w[i-1]==='موديلات'||w[i-1]==='اجهزه')&&w.slice(0,i).some(x=>x==='كل'||x==='لكل'))){L.push({all:a,qty,raw,x:exc});qty=null;pend=L.length;}continue;}
   if(a==='من'&&model(w,i+1,true)){const f=model(w,i+1,true),j=i+1+f[1];if(['الي','حتي'].includes(w[j])){const t=model(w,j+1,true);if(t){L.push({from:f[0].m,to:t[0].m,raw,x:exc});i=j+t[1];last='m';continue;}}if(f[0].b==='iphone'&&/^\d+$/.test(w[i+1])&&f[1]===1){put(+w[i+1]);i++;continue;}}
   const lone=/^1[1-9]$/.test(a)&&last===null&&(!head||(nx!==undefined&&numw(nx)!=null))&&!['لكل','حبه','حبات','لون','الوان','كل'].includes(nx);
   {let hit=null;const d=dicAt(w,i,brand);if(d){const[k,l,n]=d,cb=codeBrand(k.toUpperCase()),g=s.name&&findGroup(G,s.name).g,in_=z=>g&&hits(g,z.b,k).length;const z=brand?l.find(z=>z.b===brand):l.find(z=>z.b===cb&&(!g||in_(z)))||l.find(in_)||l.find(z=>z.b===cb)||l[0];if(z)hit=[{...z},n];}
    if(!hit&&ser(w,i))hit=[{b:SER[a],m:CAP[a]+' '+w[i+1]},2];if(!hit&&brand&&brand!=='iphone'&&/^\d+[a-z]?$/.test(a)&&(numw(a)==null||last===null&&nx!==undefined&&numw(nx)!=null))hit=[{b:brand,m:a.toUpperCase()},1];
   if(hit){L.push({...hit[0],raw,x:exc});i+=hit[1]-1;last='m';continue;}}
   const x=model(w,i,lone);if(x){L.push({...x[0],b:brand&&x[0].b!=='iphone'?brand:x[0].b||brand,raw,x:exc});i+=x[1]-1;last='m';continue;}
   const n=numw(a);if(n!=null&&a!=='حبه'){if(['الوان','لون','لونين'].includes(nx)&&n>1){s.nc=n;i++;}else if(w[i-1]==='لون'&&w[i-2]==='كل'){s.pc=n;}else put(n);last='q';continue;}
   const c=color(a);if(c){if(exc)s.xc.push(c);else if(L.length)L[L.length-1].col=c;else s.col=c;continue;}
   if(a==='كل'&&['جهاز','الاجهزه','اجهزه','موديل'].includes(nx)&&!w.slice(i).some(z=>B[z])){s.all=true;continue;}
   if(!SKIP.has(a)&&!['الي','حتي','max'].includes(a))extra.push(a);}
  if(qty!=null){if(head&&!L.length)s.qty=qty;else if(head&&L.length){s.qty=s.qty??qty;}else if(L.length)L.forEach(e=>e.qty==null&&(e.qty=qty));else s.qty=qty;}
  if(head&&L.length===0&&s.qty==null&&qty!=null)s.qty=qty;
  s.xm.push(...L.filter(e=>e.x));s.ent.push(...L.filter(e=>!e.x));
  if(extra.length)(s.extra=s.extra||[]).push(...extra);
 }
 // من أصناف مفهومة إلى أسطر بأكواد
 const out=[];
 for(const s of secs){const f=s.name?findGroup(G,s.name):{},g=f.g,seen=new Set(),add=(m,q,col)=>{
   const c=g?hits(g,m.b,key(m.m)):[];if(m.x&&c.length){const u=ids(c)===1&&c[0].id;if(u&&seen.has(u+'|'+(col||'')))return;seen.add(u+'|'+(col||''));}const base={name:g?g.name:s.name||'',brand:B[m.b]||m.b||'',model:m.m,qty:q??null,raw:s.raw||s.name,flags:[]};if(q==null)base.flags.push('الكمية؟');
   const say=()=>{if(!s.name)base.flags.push('الصنف؟');else if(!g)base.flags.push(f.opts?.length?'أي صنف؟':'صنف غير مسجل');else base.flags.push('موديل غير مسجل');};
   const xs=s.xc,cc=c.filter(t=>!xs.some(z=>clean(t.color||'').includes(z)));const want=col||s.col;
   if(!c.length){say();base.color=want||(s.pc||s.nc?'ألوان':'');if(s.nc)base.note=s.nc+' ألوان'+(xs.length?' معدا '+xs.join('، '):'');if(s.pc){base.qty=s.pc;base.note='من كل لون '+s.pc;base.flags=base.flags.filter(z=>z!=='الكمية؟');}if(!g&&f.opts?.length)base.opts=f.opts.map(o=>o.name);out.push(base);return;}
   if(ids(c)>1){base.color=want||'';base.flags.push('أيهما؟');base.pick=c;out.push(base);return;}
   if(want){const t=c.find(t=>clean(t.color||'').trim()===want)||c.find(t=>clean(t.color||'').includes(want));if(t)out.push(fill(base,t));else{base.color=want;base.note='اللون: '+want;const z=c.length===1&&!c[0].color?c[0]:null;if(z)out.push({...fill(base,z),color:want});else{base.flags.push('لون غير مسجل');out.push({...fill(base,c[0]),color:want,pick:c});}}return;}
   const multi=c.some(t=>t.color);
   if((s.pc||s.nc)&&multi){const l=s.nc&&cc.length>s.nc?null:cc;if(!l){base.flags.push('حدد '+s.nc+' ألوان');out.push({...fill(base,c[0]),color:'',pick:cc,note:s.nc+' ألوان'+(xs.length?' معدا '+xs.join('، '):'')});return;}l.forEach(t=>{const o=fill({...base,flags:[]},t);o.qty=s.pc??q??null;if(o.qty==null)o.flags.push('الكمية؟');out.push(o);});if(s.nc&&l.length<s.nc)out[out.length-1].note='المسجل '+l.length+' ألوان والمطلوب '+s.nc;return;}
   if(c.length===1){const o=fill(base,c[0]);if(s.nc||s.pc){o.note=s.pc?'من كل لون '+s.pc:s.nc+' ألوان'+(xs.length?' معدا '+xs.join('، '):'');if(s.pc&&o.qty==null){o.qty=s.pc;o.flags=o.flags.filter(z=>z!=='الكمية؟');}}out.push(o);return;}
   base.flags.push('حدد اللون');out.push({...fill(base,c[0]),color:'',pick:cc});};
  const range=(a,b)=>{let x=IP.indexOf(a),y=IP.indexOf(b);if(x<0||y<0)return null;if(x>y)[x,y]=[y,x];if(/^1\d$/.test(a)){const m=IP.indexOf(a+' Mini');if(m>=0&&m<x)x=m;}let l=IP.slice(x,y+1).filter(m=>m!=='16e'||g);if(g){const have=l.filter(m=>g.l.some(t=>t.c.b==='iphone'&&t.c.k===key(m)));if(have.length)l=have;}return l.map(m=>({b:'iphone',m}));};
  const exp=e=>e.from?range(e.from,e.to)||[{b:'',m:e.from+' - '+e.to}]:e.all?(g?uniq(g.l.filter(t=>t.c.b===e.all).map(t=>({b:t.c.b,m:t.c.m}))):[]):[{b:e.b,m:e.m}];
  let L=s.ent.flatMap(e=>{const l=exp(e);if(e.all&&!l.length){out.push({name:g?g.name:s.name,brand:B[e.all],model:'كل الموديلات',qty:e.qty??s.qty??null,raw:s.raw,flags:[g?'لا موديلات مسجلة':'صنف غير مسجل']});}return l.map(m=>({m:e.from||e.all?{...m,x:1}:m,q:e.qty??s.qty,c:e.col}));});
  if(!s.ent.length&&(s.all||s.xm.length)){if(g)L=uniq(g.l.map(t=>({b:t.c.b,m:t.c.m}))).map(m=>({m:{...m,x:1},q:s.qty}));else out.push({name:s.name,brand:'',model:'كل الأجهزة',qty:s.qty,raw:s.raw,flags:['صنف غير مسجل']});}
  for(const e of s.xm)for(const m of exp(e)){const same=z=>key(z.m.m)===key(m.m)&&(!m.b||!z.m.b||z.m.b===m.b);if(e.qty!=null){let hit=false;L.forEach(z=>{if(same(z)){z.q=e.qty;hit=true;}});if(!hit)L.push({m,q:e.qty});}else L=L.filter(z=>!same(z));}
  if(!s.ent.length&&!s.all&&!s.xm.length&&s.name){ // صنف بدون موديل
   if(g&&ids(g.l)===1&&g.l.length===1)out.push(fill({qty:s.qty,raw:s.raw,flags:s.qty==null?['الكمية؟']:[]},g.l[0]));else out.push({name:g?g.name:s.name,brand:'',model:'',qty:s.qty,raw:s.raw,flags:[g?'حدد الموديل':f.opts?.length?'أي صنف؟':'صنف غير مسجل',...(s.qty==null?['الكمية؟']:[])],pick:g?g.l:null,opts:g?null:f.opts?.map(o=>o.name)});}
  L.forEach(z=>add(z.m,z.q,z.c));
  if(s.extra?.length&&out.length)out[out.length-1].note=[out[out.length-1].note,'لم أفهم: '+s.extra.join(' ')].filter(Boolean).join('، ');
 }
 return out.map((o,i)=>({k:i,item_id:null,code:'',color:'',note:'',...o}));}
const uniq=l=>{const s=new Set();return l.filter(x=>{const k=x.b+key(x.m);return s.has(k)?false:s.add(k);});};
export const fill=(o,t)=>({...o,item_id:t.id,code:t.code||'',name:t.name,brand:t.brand||'',model:t.model||'',color:t.color||''});

// يعيد تحليل صنف واحد بعد معرفة المقصود به، ويترك بقية الأسطر كما عدّلها المستخدم
export function regroup(lines,text,items,aliases,name,target){const n=nick(name),al=[...aliases.filter(a=>a.alias!==n),{alias:n,name:target}],G=index(items,al),g=G.find(x=>x.name===target);let done=false,mine=l=>!l.item_id&&nick(l.name)===n;
 const old=lines.filter(mine),before=parse(text,items,aliases),after=parse(text,items,al),at=before.findIndex(mine),pre=before.slice(0,at),post=before.length-at-before.slice(at).filter(mine).length;let fresh=at<0?[]:after.slice(pre.length,after.length-post).filter(l=>l.name===target);
 if(!fresh.length||before.filter(mine).length!==old.length)fresh=g?old.map(o=>assign(o,g)):old;
 return lines.flatMap(l=>mine(l)?(done?[]:(done=true,fresh)):[l]).map((o,i)=>({...o,k:i}));}
