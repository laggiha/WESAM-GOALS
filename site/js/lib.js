import {html,useState,useEffect,useRef,createClient} from './vendor.js';
export * from './vendor.js';
const C=window.WISAM||{};
export const ready=!!(C.url&&C.key);
export const sb=ready?createClient(C.url,C.key):null;
export const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
export const CATS=['رواتب وحوافز','إيجارات','شحن ونقل','وقود وسيارات','تسويق وعمولات منصات','أخرى'];
export const REASON={defect:'عيب مصنعي',unsold:'لم يُبع',wrong:'خطأ في الطلب',damage:'تلف في النقل'};
export const COMP={balance:'خصم من رصيده',exchange:'استبدال',cash:'إرجاع نقدي'};
export const METHOD={cash:'كاش',transfer:'تحويل',pos:'شبكة'};
export const KIND={visit:'زيارة',collect:'تحصيل من',followup:'متابعة'};
export const GRADE={good:['ملتزم','good'],late:['متأخر','warn'],bad:['متعثر','bad']};
export const digits=s=>String(s??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g,'.');
export const num=s=>{const n=+digits(s).replace(/[^0-9.-]/g,'');return isFinite(n)?Math.round(n*100)/100:0;};
export const fmt=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:0});
export const sar=n=>fmt(n)+' ر.س';
export const pct=(a,b,d=0)=>b?(a/b*100).toFixed(d)+'%':'0%';
export const norm=s=>digits(s).replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').toLowerCase().replace(/\s+/g,' ').trim();
export const match=(q,...t)=>norm(q).split(' ').every(w=>t.some(x=>norm(x||'').includes(w)));
export const tel=s=>{const t=digits(s).replace(/\D/g,'').replace(/^(00)?966/,'');return /^5\d{8}$/.test(t)?'0'+t:t;};
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh'}).format(new Date());
export const addDays=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
export const dayDiff=(a,b)=>Math.round((new Date(a+'T12:00:00Z')-new Date(b+'T12:00:00Z'))/864e5);
export const dstr=d=>{if(!d)return'';const[y,m,g]=d.slice(0,10).split('-');return +g+' '+MONTHS[m-1]+(y===today().slice(0,4)?'':' '+y);};
export const tstr=t=>new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory',{timeZone:'Asia/Riyadh',hour:'numeric',minute:'2-digit'}).format(new Date(t));
export const tday=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh'}).format(new Date(t));
export const rel=d=>{const n=dayDiff(d,today());return n===0?'اليوم':n===1?'غدًا':n===-1?'أمس':dstr(d);};
export const count=(n,one,two,few,many)=>n===1?one:n===2?two:n+' '+(n%100>=3&&n%100<=10||n===0?few:many);
const ERR={login:'انتهت جلستك. ادخل من جديد.',not_allowed:'هذا الإجراء غير مسموح لحسابك.',username_taken:'اسم المستخدم مستخدم من قبل. اختر غيره.',bad_username:'اسم المستخدم من 3 إلى 20 حرفًا إنجليزيًا أو رقمًا.',weak_password:'كلمة المرور ضعيفة. اكتب 8 خانات على الأقل، وفيها حروف وأرقام.',bad_name:'اكتب الاسم.',targets_mismatch:'مجموع التوزيع لا يساوي تارقت الفرع.',seller_branch:'المندوب المختار ليس من هذه المنطقة.',no_seller:'هذا العميل ليس له مندوب. حدده من صفحة العملاء.',amount_needed:'اكتب المبلغ المحصّل.',customer_missing:'العميل غير موجود.',empty_order:'لا توجد أصناف في الطلب.',order_closed:'هذا الطلب أُغلق من قبل.'};
export const why=e=>{const m=e?.message||e?.error||String(e);if(ERR[m])return ERR[m];if(e?.code==='23505')return /customers_name/.test(m)?'يوجد عميل بهذا الاسم في نفس المنطقة.':/invoice/.test(m)?'رقم الفاتورة مسجل من قبل.':'هذا السجل موجود من قبل.';if(e?.code==='23503')return'لا يمكن الحذف، لأن له سجلات مرتبطة. أوقفه بدلًا من ذلك.';if(e?.code==='42501'||e?.code==='PGRST301')return ERR.not_allowed;if(/fetch|network|Load failed/i.test(m))return'لا يوجد اتصال بالإنترنت. تأكد من الشبكة ثم أعد المحاولة.';console.error(e);return'لم تتم العملية. أعد المحاولة، وإذا تكررت المشكلة راجع إعداد Supabase.';};
export const run=async q=>{const r=await q;if(r.error)throw r.error;return r.data;};
export const all=async mk=>{let o=[],i=0;for(;;){const d=await run(mk().range(i,i+999));o=o.concat(d);if(d.length<1000)return o;i+=1000;}};
export const fn=async b=>{const r=await sb.functions.invoke(C.fn||'rapid-action',{body:b});if(r.error){let j;try{j=await r.error.context.json();}catch(_){}throw j?.error?{message:j.error}:{message:/Failed to send|not found/i.test(r.error.message)?'fetch':r.error.message};}return r.data;};
export const flush=()=>fn({action:'flush'}).catch(()=>{});
// بيانات مشتركة بين الصفحات
export const S={me:null,branches:[],sellers:[],customers:[],subs:new Set()};
export const poke=()=>S.subs.forEach(f=>f());
export const useStore=()=>{const[,f]=useState(0);useEffect(()=>{const g=()=>f(x=>x+1);S.subs.add(g);return()=>S.subs.delete(g);},[]);return S;};
export const loadBase=async()=>{const[b,s,f]=await Promise.all([run(sb.from('branches').select().order('id')),run(sb.from('sellers').select().order('id')),run(sb.from('branch_finance').select())]);S.sellers=s;S.branches=b.map(x=>({expense_budget:0,sales_2026:null,...f.find(y=>y.branch_id===x.id),...x}));poke();};
export const saveFin=(b,o)=>run(sb.from('branch_finance').upsert({branch_id:b.id,expense_budget:b.expense_budget,sales_2026:b.sales_2026,...o}));
export const loadCustomers=async()=>{S.customers=await all(()=>sb.from('customer_balances').select().order('name').order('id'));poke();};
export const bname=id=>S.branches.find(b=>b.id===id)?.name||'';
export const sname=id=>S.sellers.find(b=>b.id===id)?.name||'بدون مندوب';
export const cname=id=>S.customers.find(b=>b.id===id)?.name||'';
export const useLoad=(f,deps=[])=>{const[s,set]=useState({}),n=useRef(0);const go=()=>{const k=++n.current;return f().then(d=>k===n.current&&set({d}),e=>k===n.current&&set(o=>({...o,e:why(e)})));};useEffect(()=>{go();},deps);return[s.d,go,s.e];};
export const useMsg=()=>{const[m,set]=useState(null),[busy,sb_]=useState(false);const lock=useRef(false);
const act=async(f,ok)=>{if(lock.current)return;lock.current=true;sb_(true);set(null);try{const r=await f();const t=typeof ok==='function'?ok(r):ok;if(t)set({t});return true;}catch(e){set({t:typeof e==='string'?e:why(e),bad:1});return false;}finally{lock.current=false;sb_(false);}};
return[html`<p role="status" class=${'b '+(m?.bad?'bad':'good')} >${m?.t||''}</p>`,act,busy,set];};
export const Field=({l,children})=>html`<label class="f">${l}${children}</label>`;
export const Opts=({list,blank})=>html`${blank!=null&&html`<option value="">${blank}</option>`}${list.map(x=>Array.isArray(x)?html`<option value=${x[0]}>${x[1]}</option>`:html`<option value=${x.id}>${x.name}</option>`)}`;
export const live=l=>l.filter(x=>x.active);
export const Kpis=({list})=>html`<section class="kpis">${list.map(k=>html`<div><p class="mut">${k[0]}</p><p class="num">${k[1]}</p>${k[2]&&html`<p class="mut sm">${k[2]}</p>`}</div>`)}</section>`;
export const Err=({e,retry})=>html`<div class="card row between"><p class="bad b">${e}</p><button class="btn2" onClick=${retry}>أعد المحاولة</button></div>`;
export const Wait=()=>html`<p class="mut">جارٍ التحميل</p>`;
export function Picker({value,onPick,list,none='لا يوجد عميل بهذا الاسم. أضفه من صفحة العملاء.',label='العميل'}){
const[q,setQ]=useState(''),[open,setO]=useState(false),[at,setAt]=useState(0);const box=useRef();
useEffect(()=>{setQ(value?value.name:'');},[value]);
useEffect(()=>{const f=e=>{if(!box.current?.contains(e.target))setO(false);};document.addEventListener('pointerdown',f);return()=>document.removeEventListener('pointerdown',f);},[]);
const L=(list||live(S.customers)),H=open&&q.trim()?L.filter(c=>match(q,c.name,c.phone)).slice(0,7):[];
const pick=c=>{onPick(c);setQ(c.name);setO(false);};
return html`<div class="pick" ref=${box}><${Field} l=${label}><input class="in" value=${q} placeholder="اكتب جزءًا من الاسم أو الجوال" autocomplete="off" onInput=${e=>{setQ(e.target.value);setO(true);setAt(0);if(value)onPick(null);}} onFocus=${()=>!value&&setO(true)}
onKeyDown=${e=>{if(e.key==='ArrowDown'){e.preventDefault();setAt(Math.min(at+1,H.length-1));}else if(e.key==='ArrowUp'){e.preventDefault();setAt(Math.max(at-1,0));}else if(e.key==='Enter'&&H[at]){e.preventDefault();pick(H[at]);}else if(e.key==='Escape')setO(false);}}/><//>
${open&&q.trim()&&!value&&html`<div class="pop">${H.map((c,i)=>html`<button type="button" class=${i===at?'on':''} onClick=${()=>pick(c)}><span class="b">${c.name}</span><span class="mut sm">${c.phone||bname(c.branch_id)}</span></button>`)}${!H.length&&html`<p class="mut">${none}</p>`}</div>`}
${value&&html`<p class="mut sm" style="margin-top:4px">${bname(value.branch_id)}، ${sname(value.seller_id)}، رصيده ${sar(value.balance)}</p>`}</div>`;}
export function Dialog({title,close,children}){const r=useRef();useEffect(()=>{r.current.showModal();},[]);return html`<dialog ref=${r} onCancel=${e=>{e.preventDefault();close();}}><div class="row between" style="margin-bottom:14px"><h2>${title}</h2><button class="btn2" onClick=${close}>إغلاق</button></div>${children}</dialog>`;}
// الصوت
let ac;export const unlock=()=>{try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();}catch(_){}};
export const play=k=>{const T={ring:[[880,0,.5],[1318,.16,.7]],coin:[[988,0,.12],[1319,.09,.6]],tap:[[520,0,.16]]}[k];if(!T)return;unlock();if(!ac)return;T.forEach(([f,d,l])=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+.02+d;o.type=k==='coin'?'triangle':'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+l+.05);});};
export const genpw=()=>{const c='abcdefghjkmnpqrstuvwxyz',d='23456789',r=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;return Array.from({length:6},()=>c[r(c.length)]).join('')+Array.from({length:4},()=>d[r(8)]).join('');};
