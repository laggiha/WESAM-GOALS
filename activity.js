import {html,useState,useMemo,useLoad,S,sb,run,today,addDays,dayDiff,tday,dstr,MONTHS,fmt,Err,Wait} from './lib.js';
// نشاط كل مندوب: عدد الفواتير، وعدد مرات التحصيل، وعدد الزيارات
const M=[['i','فواتير المبيعات','#257de0'],['c','مرات التحصيل','#f47230'],['v','الزيارات','#00b894']];
const pages=async mk=>{const r=await mk(true);if(r.error)throw r.error;const n=Math.ceil((r.count||0)/1000);let o=[];for(let i=0;i<n;i+=6)o=o.concat(...await Promise.all(Array.from({length:Math.min(6,n-i)},(_,k)=>run(mk(false).order('id').range((i+k)*1000,(i+k)*1000+999)))));return o;};
const W=420,H=190,L=34,R=20,T=10,B=26;
export function Activity({from,to,per,ids,pn}){
const[at,setAt]=useState(null),[tab,setTab]=useState(false);
const[d,load,e]=useLoad(async()=>{const q=(t,c)=>h=>sb.from(t).select(c,h?{count:'exact',head:true}:{}).gte(c.split(',')[1],from).lte(c.split(',')[1],to);
const[i,c,v]=await Promise.all([pages(q('sales','seller_id,date')),pages(q('collections','seller_id,date')),pages(h=>sb.from('visits').select('seller_id,at',h?{count:'exact',head:true}:{}).gte('at',from+'T00:00:00+03:00').lt('at',addDays(to,1)+'T00:00:00+03:00'))]);
return{key:from+to,i:i.map(x=>[x.seller_id,x.date]),c:c.map(x=>[x.seller_id,x.date]),v:v.map(x=>[x.seller_id,tday(x.at)])};},[from,to]);
const ok=d&&d.key===from+to;
const g=useMemo(()=>{if(!ok)return null;const n=per==='y'?12:per==='q'?Math.ceil((dayDiff(to,from)+1)/7):dayDiff(to,from)+1,ix=x=>per==='y'?+x.slice(5,7)-1:per==='q'?Math.floor(dayDiff(x,from)/7):dayDiff(x,from);const by={};
for(const[k]of M)for(const[s,x]of d[k]){const o=by[s]||(by[s]={i:Array(n).fill(0),c:Array(n).fill(0),v:Array(n).fill(0)});o[k][ix(x)]++;}
const t=today(),last=t<from?-1:t>to?n-1:ix(t);return{n,by,last};},[d,ok,per]);
const box=c=>html`<section class="card"><div class="row between"><h2>نشاط كل مندوب في ${pn}</h2>${g&&html`<button class="btn2" aria-pressed=${tab} onClick=${()=>setTab(!tab)}>${tab?'اعرض الرسم':'اعرض الأعداد في جدول'}</button>`}</div>${c}</section>`;
if(!g)return box(e?html`<${Err} e=${e} retry=${load}/>`:html`<${Wait}/>`);
const reps=S.sellers.filter(s=>ids.includes(s.branch_id)&&s.user_id&&(s.active||g.by[s.id])),zero=Array(g.n).fill(0),get=s=>g.by[s.id]||{i:zero,c:zero,v:zero},sum=a=>a.reduce((x,y)=>x+y,0);
if(!reps.length)return box(html`<p class="mut">لا يوجد مناديب في هذه المنطقة. أضفهم من صفحة الحسابات.</p>`);
const lab=k=>per==='y'?MONTHS[k]:per==='q'?'أسبوع '+dstr(addDays(from,k*7)):dstr(addDays(from,k));
if(tab)return box(html`<div class="scroll"><table><thead><tr><th scope="col">المندوب</th>${M.map(m=>html`<th scope="col">${m[1]}</th>`)}</tr></thead><tbody>${reps.map(s=>html`<tr key=${s.id}><th scope="row">${s.name}</th>${M.map(([k])=>html`<td>${fmt(sum(get(s)[k]))}</td>`)}</tr>`)}</tbody></table></div>`);
const raw=Math.max(1,...reps.flatMap(s=>M.flatMap(([k])=>get(s)[k]))),st=[1,2,5,10,20,25,50,100,200,500,1000].find(x=>x*4>=raw)||Math.ceil(raw/4),top=Math.max(2*st,Math.ceil(raw/st)*st),ticks=[];for(let y=0;y<=top;y+=st)ticks.push(y);
const X=k=>W-L-(g.n>1?k/(g.n-1):.5)*(W-L-R),Y=v=>H-B-v/top*(H-T-B),every=per==='y'?1:per==='q'?3:5;
const move=ev=>{const b=ev.currentTarget.getBoundingClientRect(),x=(ev.clientX-b.left)/b.width*W,k=Math.round((W-L-x)/(W-L-R)*(g.n-1));setAt(Math.max(0,Math.min(g.last,k)));};
const key=ev=>{const s=ev.key==='ArrowLeft'?1:ev.key==='ArrowRight'?-1:0;if(s){ev.preventDefault();setAt(Math.max(0,Math.min(g.last,(at??g.last)+s)));}else if(ev.key==='Escape')setAt(null);};
// يوم الجمعة بدون أي نشاط لا يُرسم، حتى لا يظهر كهبوط
const off=k=>per==='m'&&new Date(addDays(from,k)+'T12:00:00Z').getUTCDay()===5&&reps.every(s=>M.every(([m])=>!get(s)[m][k])),shown=Array.from({length:g.last+1},(_,k)=>k).filter(k=>!off(k)),end=shown[shown.length-1]??0;
const on=at!=null&&at<=g.last;
return box(html`<p class="mut">${per==='m'?'العدد في كل يوم، بدون أيام الجمعة التي لا نشاط فيها.':per==='q'?'العدد في كل أسبوع.':'العدد في كل شهر.'} المقياس موحد بين المناديب. مرّر على الرسم لترى الأعداد.</p>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:26px 32px;margin-top:16px">${reps.map(s=>{const o=get(s);return html`<div key=${s.id}><div class="row between" style="gap:4px 12px"><span class="b" style="font-size:16px">${s.name}</span><span class="mut sm">${on?lab(at):'مجموع '+pn}</span></div>
<div style="display:flex;flex-wrap:wrap;gap:2px 16px;margin:4px 0 6px;font-size:14px">${M.map(([k,t,c])=>html`<span style="display:flex;align-items:center;gap:6px"><i aria-hidden="true" style=${`width:14px;height:3px;border-radius:2px;background:${c}`}></i>${t} <strong class="b">${fmt(on?o[k][at]:sum(o[k]))}</strong></span>`)}</div>
<svg viewBox=${`0 0 ${W} ${H}`} role="img" tabindex=${g.last>=0?'0':null} aria-label=${s.name+': '+M.map(([k,t])=>t+' '+sum(o[k])).join('، ')} style="display:block;width:100%;height:auto;touch-action:pan-y" onPointerMove=${g.last>=0?move:null} onPointerDown=${g.last>=0?move:null} onPointerLeave=${()=>setAt(null)} onBlur=${()=>setAt(null)} onKeyDown=${key}>
${ticks.map(y=>html`<g><line x1=${R} x2=${W-L} y1=${Y(y)} y2=${Y(y)} stroke=${y?'#E1E7EE':'#B9C6D3'} stroke-width="1"/><text x=${W-L+8} y=${Y(y)+4} font-size="12" fill="#506274" text-anchor="start" direction="ltr">${y}</text></g>`)}
${Array.from({length:g.n},(_,k)=>k).filter(k=>k%every===0).map(k=>html`<text x=${X(k)} y=${H-6} font-size=${per==='y'?10:12} fill="#506274" text-anchor="middle" direction=${per==='m'?'ltr':'rtl'}>${per==='y'?MONTHS[k]:per==='q'?dstr(addDays(from,k*7)):k+1}</text>`)}
${on&&html`<line x1=${X(at)} x2=${X(at)} y1=${T} y2=${H-B} stroke="#12263A" stroke-width="1" stroke-dasharray="3 3"/>`}
${g.last>=0&&M.map(([k,,c])=>html`<g><polyline points=${shown.map(j=>X(j).toFixed(1)+','+Y(o[k][j]).toFixed(1)).join(' ')} fill="none" stroke=${c} stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx=${X(on?at:end)} cy=${Y(o[k][on?at:end])} r="4.5" fill=${c} stroke="#fff" stroke-width="2"/></g>`)}
</svg></div>`;})}</div>`);}
