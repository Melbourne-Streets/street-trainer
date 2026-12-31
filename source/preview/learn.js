/* What there is to know, how each answer went, points, and when Learn mode brings things back. No drawing in here. */
const Learn=(()=>{
const GAP=[0,1,3,7,16,35,80];           // Learn mode: days until something comes back, by how many times it has been remembered
const ITEMS={}, ORDER=[], GROUPS={main:"Main streets",rule:"Road rules",lm:"Landmarks",lane:"Laneways"};
const add=(id,o)=>{ ORDER.push(id); ITEMS[id]=Object.assign({id},o); };
// one-ways and blocked ends first, then tram tracks, then the ordinary both-way streets
const useful=r=>r.t==="way"?(r.v==="both"?3:0):r.t==="out"?(r.v?4:0):r.v?1:2;
CITY.chapters.forEach(([,list],c)=>{ list.forEach(k=>{ const lm=k.startsWith("l:"),n=lm?k.slice(2):k, main=!lm&&!!CITY.streets.find(s=>s.n===n).m; add((lm?"l:":"s:")+n,{n,lm,main,g:lm?"lm":main?"main":"lane"}); });
  if(c===3) for(const r of RULE_ITEMS.slice().sort((a,b)=>useful(a)-useful(b))) add("r:"+r.key,{n:r.key,rule:r,g:"rule"}); });
const KEY="street-trainer.lights.v1"; const blank=()=>({v:1,items:{},xp:0,streak:0,best:0,day:0,off:0,snd:false,rules:true,pool:"main",how:"type"});
let P=blank(), demo=false, own=null;
const load=()=>{ try{ const o=JSON.parse(localStorage.getItem(KEY)); if(o&&o.v===1&&o.items) P=Object.assign(blank(),o); }catch(e){} };
let sv=0; const write=()=>{ sv=0; if(demo) return; try{ localStorage.setItem(KEY,JSON.stringify(P)); }catch(e){} };
const save=()=>{ if(!sv) sv=setTimeout(write,200); }, flush=()=>{ clearTimeout(sv); write(); };   // never hold up an answer
addEventListener("pagehide",flush); document.addEventListener("visibilitychange",()=>document.hidden&&flush());
const today=()=>{ const d=new Date(); return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5)+P.off; };
const st=id=>P.items[id];
const known=id=>{ const s=st(id); return !!s&&s.last==="c"; };
const bright=id=>{ const s=st(id); return !s?0:s.last==="c"?1:s.last==="p"?.45:0; };
const taught=id=>{ const s=st(id); return !!s&&s.b>0; };
const isDue=id=>taught(id)&&st(id).due<=today();
const dueList=()=>ORDER.filter(isDue).sort((a,b)=>st(a).due-st(b).due);
const fresh=()=>ORDER.filter(id=>!taught(id));
const shuffle=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
/* Record an answer: c = right first time, p = right after help, i = wrong. */
function answered(id,res,learnMode){ const s=P.items[id]||(P.items[id]={b:0,due:0,n:0,c:0,p:0,i:0,t:0}), t=today(); s.n++; s[res]++; s.last=res; s.t=Date.now();
  if(!learnMode){ if(res==="c"){ if(!s.b){ s.b=2; s.due=t+GAP[2]; } } else if(s.b) s.due=Math.min(s.due,t); }   // already known: Learn needn't teach it. Slipped: Learn brings it back today
  if(P.day!==t){ P.streak=P.day===t-1?P.streak+1:1; P.day=t; P.best=Math.max(P.best,P.streak); } save(); }
const streakNow=()=>P.day>=today()-1?P.streak:0;
/* ---- Learn mode ---- */
function reviewKind(id){ if(ITEMS[id].rule) return "rule"; const s=st(id); if(s.b<=1) return s.n%2?"find":"pick"; return (s.n+s.b)%3===0?"find":"type"; }
function plan(){
  const due=dueList(), nNew=due.length>=8?1:due.length>=5?2:3, nw=fresh().slice(0,nNew), rv=due.slice(0,nw.length?6:12);
  if(!nw.length&&!rv.length) rv.push(...ORDER.slice().sort((a,b)=>st(a).t-st(b).t).slice(0,10));
  const R=shuffle(rv.slice()).map(id=>({k:reviewKind(id),id})), [a,b,c]=nw, q=(k,id)=>{ if(!id) return []; const r=ITEMS[id].rule; if(r&&k==="find") return []; return [{k:r&&k!=="teach"?"rule":k,id,nw:true}]; }, r=()=>R.length?[R.shift()]:[];
  const s=[...r(),...r(),...q("teach",a),...q("teach",b),...q("find",a),...(b?q("pick",b):q("pick",a)),...r(),...q("teach",c),...q("find",c),...r(),...q("type",a),...q("find",b),...q("pick",c),...r(),...q("type",b),...q("type",c),...R];
  return {steps:s,nw,rv};
}
function settle(id,worst,isNew,knew){ const s=P.items[id], was=s.b, t=today();
  if(knew&&worst==="c") s.b=Math.max(2,s.b); else if(isNew||!was) s.b=Math.max(1,s.b);
  else if(worst==="c"){ if(s.due<=t) s.b=Math.min(6,s.b+1); else { save(); return; } }
  else if(worst==="i") s.b=Math.max(1,s.b-2);
  s.due=t+(worst==="c"?GAP[s.b]:Math.max(1,Math.min(3,GAP[s.b-1]))); if(worst==="i") s.due=t+1; save(); }
/* ---- Test me: weakest and untried first, never the same few twice ---- */
let recent=[];
function pickNext(pool,how){ let g=pool; if(pool==="all"){ const r=Math.random(); g=r<.36?"main":r<.6?"rule":r<.76?"lm":"lane"; }
  let ids=ORDER.filter(id=>ITEMS[id].g===g); const keep=Math.min(8,Math.floor(ids.length/2)); const R=recent.slice(-keep); ids=ids.filter(id=>!R.includes(id));
  const w=id=>{ const s=st(id); return !s?1:s.last==="i"?.3:s.last==="p"?.6:2+Math.min(2,s.c*.15); }; let best=ids[0],bw=1e9; for(const id of ids){ const x=w(id)+Math.random()*1.3; if(x<bw){bw=x;best=id;} } recent.push(best); if(recent.length>20) recent.shift(); return best; }
const count=g=>{ const ids=ORDER.filter(id=>!g||ITEMS[id].g===g); return {all:ids.length,c:ids.filter(known).length,p:ids.filter(i=>st(i)&&st(i).last==="p").length,i:ids.filter(i=>st(i)&&st(i).last==="i").length}; };
const weak=()=>ORDER.filter(id=>st(id)&&st(id).last!=="c").sort((a,b)=>(st(a).last==="i"?0:1)-(st(b).last==="i"?0:1)||st(b).t-st(a).t);
/* preview only: jump to a later stage without touching the real progress */
function stage(n){ if(!demo) own=P; flush(); demo=true; P=Object.assign(blank(),{snd:own.snd,rules:own.rules,pool:own.pool,how:own.how}); const t=today(); let r=5; const rnd=()=>(r=r*16807%2147483647)/2147483647;
  ORDER.slice(0,n).forEach((id,i)=>{ const b=Math.min(6,Math.max(1,Math.round((1-i/n)*4.2+rnd()*1.6))),x=rnd(); P.items[id]={b,due:t+Math.round((rnd()*1.12-.12)*GAP[b]),n:b+2,c:b+1,p:1,i:0,t:Date.now(),last:n<ORDER.length&&x>.9?(x>.95?"i":"p"):"c"}; });
  P.streak=P.best=Math.min(Math.ceil(n/4),23); P.day=t-1; P.xp=n*36; }
function mine(){ if(demo){P=own;demo=false;} } function ahead(d){ P.off+=d; save(); } function reset(){ if(demo) mine(); P=Object.assign(blank(),{snd:P.snd,rules:P.rules}); flush(); }
load();
return {get P(){return P;},get demo(){return demo;},ITEMS,ORDER,GROUPS,GAP,save,flush,today,st,known,taught,isDue,bright,dueList,fresh,plan,answered,settle,streakNow,pickNext,count,weak,shuffle,stage,mine,ahead,reset};
})();
