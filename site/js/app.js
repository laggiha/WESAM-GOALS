import {html,render,useState,useEffect,useStore,ready,sb,run,S,loadBase,loadCustomers,why,digits,useMsg,Field,flush,unlock} from './lib.js';
import {Rep} from './rep.js';import {Admin} from './admin.js';
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
addEventListener('pointerdown',unlock,{once:true});
const useRoute=()=>{const g=()=>location.hash.replace(/^#\//,'');const[r,s]=useState(g());useEffect(()=>{const f=()=>{s(g());scrollTo(0,0);};addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f);},[]);return r;};
function Login({note}){const[u,setU]=useState(''),[p,setP]=useState(''),[msg,act,busy]=useMsg();
const go=e=>{e.preventDefault();act(async()=>{const n=digits(u).trim().toLowerCase();if(!n||!p)throw'اكتب اسم المستخدم وكلمة المرور.';const r=await sb.auth.signInWithPassword({email:n.includes('@')?n:n+'@wisamsmart.internal',password:p});
if(r.error)throw r.error.code==='invalid_credentials'?'اسم المستخدم أو كلمة المرور غير صحيحة.':r.error.code==='user_banned'?'هذا الحساب موقوف. راجع الإدارة.':r.error;sessionStorage.setItem('fresh','1');});};
return html`<div class="center"><form class="login stack" onSubmit=${go}><div style="margin-bottom:10px"><p class="brand">وسام سمارت</p><h1 class="mut" style="font:400 18px Plex">ادخل بالحساب الذي استلمته من الإدارة</h1></div>
${note&&html`<p class="bad b">${note}</p>`}<${Field} l="اسم المستخدم"><input class="in" dir="ltr" autocapitalize="none" autocomplete="username" value=${u} onInput=${e=>setU(e.target.value)}/><//>
<${Field} l="كلمة المرور"><input class="in" dir="ltr" type="password" autocomplete="current-password" value=${p} onInput=${e=>setP(e.target.value)}/><//>
<button class="btn" disabled=${busy}>${busy?'جارٍ الدخول':'دخول'}</button>${msg}<p class="mut">نسيت كلمة المرور؟ اطلب من الإدارة كلمة جديدة.</p></form></div>`;}
function App(){useStore();const route=useRoute(),[ses,setSes]=useState(undefined),[st,setSt]=useState('load'),[note,setN]=useState('');
useEffect(()=>{sb.auth.getSession().then(r=>setSes(r.data.session?.user.id||null));const{data}=sb.auth.onAuthStateChange((_,s)=>setSes(s?.user.id||null));return()=>data.subscription.unsubscribe();},[]);
const boot=async()=>{setSt('load');try{const me=await run(sb.from('profiles').select().eq('id',ses).maybeSingle());if(!me||!me.active){setN(me?'هذا الحساب موقوف. راجع الإدارة.':'هذا الحساب غير مفعّل في النظام.');await sb.auth.signOut();return;}S.me=me;await Promise.all([loadBase(),loadCustomers()]);
if(sessionStorage.getItem('fresh')){sessionStorage.removeItem('fresh');if(me.role==='rep')sb.rpc('log_presence',{p_event:'in'}).then(flush);}setN('');setSt('ok');}catch(e){setSt(why(e));}};
useEffect(()=>{if(ses)boot();else{S.me=null;S.customers=[];}},[ses]);
const logout=async()=>{if(!confirm('تخرج من الحساب؟'))return;if(S.me?.role==='rep'){try{await sb.rpc('log_presence',{p_event:'out'});await flush();}catch(_){}}location.hash='';await sb.auth.signOut();};
if(ses===undefined)return html`<div class="center"><p class="mut">جارٍ التحميل</p></div>`;if(!ses)return html`<${Login} note=${note}/>`;
if(st!=='ok'||!S.me)return html`<div class="center"><div class="stack">${st==='load'?html`<p class="mut">جارٍ التحميل</p>`:html`<p class="bad b">${st}</p><button class="btn" onClick=${boot}>أعد المحاولة</button>`}</div></div>`;
return S.me.role==='admin'?html`<${Admin} route=${route} logout=${logout}/>`:html`<${Rep} route=${route} logout=${logout}/>`;}
const root=document.getElementById('app');root.textContent='';
render(ready?html`<${App}/>`:html`<div class="center"><p>ضع رابط Supabase والمفتاح العام في ملف config.js ثم أعد التحميل.</p></div>`,root);
