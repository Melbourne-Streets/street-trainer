/* What to teach, when to bring it back, points, ranks and streaks. No drawing in here. */
const Learn=(()=>{
const GAP=[0,1,3,7,16,35,80];           // days until a street comes back, by how many times it has been remembered
const BRIGHT=[.12,.5,.68,.82,.92,1,1];
const RANKS=[[0,"New in town"],[150,"Day tripper"],[500,"Commuter"],[1200,"Local"],[2500,"Laneway regular"],[4500,"City guide"],[8000,"Living map"]];
const ITEMS={}, ORDER=[];
CITY.chapters.forEach(([t,list],c)=>list.forEach(k=>{ const lm=k.startsWith("l:"),n=lm?k.slice(2):k; const id=(lm?"l:":"s:")+n; ORDER.push(id); ITEMS[id]={id,n,lm,c,main:!lm&&!!CITY.streets.find(s=>s.n===n).m}; }));
const KEY="street-trainer.lights.v1"; const blank=()=>({v:1,items:{},xp:0,streak:0,best:0,day:0,sessions:0,off:0,snd:false,seen:false});
let P=blank(), demo=false, own=null;
const load=()=>{ try{ const o=JSON.parse(localStorage.getItem(KEY)); if(o&&o.v===1&&o.items) P=Object.assign(blank(),o); }catch(e){} };
const save=()=>{ if(demo) return; try{ localStorage.setItem(KEY,JSON.stringify(P)); }catch(e){} };
const today=()=>{ const d=new Date(); return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5)+P.off; };
const st=id=>P.items[id];
const lit=id=>{ const s=st(id); return !!s&&s.b>0; };
const isDue=id=>lit(id)&&st(id).due<=today();
function bright(id){ const s=st(id); if(!s||!s.b) return 0; const late=today()-s.due; if(late<0) return BRIGHT[s.b]; return BRIGHT[s.b]*Math.max(.32,.78-.3*late/Math.max(1,GAP[s.b])); }
const dueList=()=>ORDER.filter(isDue).sort((a,b)=>bright(a)-bright(b));
const fresh=()=>ORDER.filter(id=>!lit(id));
const chapterOf=()=>{ const f=fresh()[0]; return f?ITEMS[f].c:-1; };
const shuffle=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
/* A session is a list of steps. New ones: shown, then found, picked and typed with other questions in between. */
function reviewKind(id){ const s=st(id); if(!s||s.b<=1) return s&&s.n%2?"find":"pick"; return (s.n+s.b)%3===0?"find":"type"; }
function plan(){
  const due=dueList(), nNew=due.length>=8?1:due.length>=5?2:3, nw=fresh().slice(0,nNew), rv=due.slice(0,nw.length?6:12);
  if(!nw.length&&!rv.length) rv.push(...ORDER.slice().sort((a,b)=>(st(a).t||0)-(st(b).t||0)).slice(0,10));
  const R=shuffle(rv.slice()).map(id=>({k:reviewKind(id),id})), [a,b,c]=nw, q=(k,id)=>id?[{k,id,nw:true}]:[], r=()=>R.length?[R.shift()]:[];
  const s=[...r(),...r(),...q("teach",a),...q("teach",b),...q("find",a),...(b?q("pick",b):q("pick",a)),...r(),...q("teach",c),...q("find",c),...r(),...q("type",a),...q("find",b),...q("pick",c),...r(),...q("type",b),...q("type",c),...R];
  return {steps:s,nw,rv};
}
function practice(kind){ const pool=ORDER.filter(id=>kind==="due"?isDue(id):kind==="lm"?ITEMS[id].lm:kind==="main"?ITEMS[id].main:!ITEMS[id].main&&!ITEMS[id].lm);
  const w=id=>{const s=st(id);return (s?(s.last==="i"?0:s.last==="p"?.5:1.4+s.b*.2):1)+Math.random()*1.2;}; const pick=pool.map(id=>[w(id),id]).sort((a,b)=>a[0]-b[0]).slice(0,10).map(x=>x[1]);
  return {steps:pick.map((id,i)=>({k:["pick","find","type"][i%3],id})),nw:[],rv:pick}; }
function answered(id,res){ const s=P.items[id]||(P.items[id]={b:0,due:0,n:0,c:0,p:0,i:0,t:0}); s.n++; s[res]++; s.last=res; s.t=Date.now()+P.off*864e5; save(); }
/* All of an item's questions in this session are done: decide when it comes back. */
function settle(id,worst,isNew,knew){ const s=P.items[id], was=s.b, t=today();
  if(knew&&worst==="c") s.b=Math.max(2,s.b); else if(isNew||!was) s.b=Math.max(1,s.b);
  else if(worst==="c"){ if(s.due<=t) s.b=Math.min(6,s.b+1); else { save(); return; } }
  else if(worst==="i") s.b=Math.max(1,s.b-2);
  s.due=t+(worst==="c"?GAP[s.b]:Math.max(1,Math.min(3,GAP[s.b-1]))); if(worst==="i") s.due=t+1; save(); }
const rank=(xp=P.xp)=>{ let i=0; while(i<RANKS.length-1&&xp>=RANKS[i+1][0]) i++; const nx=RANKS[i+1]; return {i,name:RANKS[i][1],next:nx&&nx[1],left:nx?nx[0]-xp:0,k:nx?(xp-RANKS[i][0])/(nx[0]-RANKS[i][0]):1}; };
const streakNow=()=>P.day>=today()-1?P.streak:0;
function finished(){ const t=today(); let up=false; if(P.day!==t){ P.streak=P.day===t-1?P.streak+1:1; P.day=t; up=true; } P.best=Math.max(P.best,P.streak); P.sessions++; save(); return up; }
const litCount=()=>ORDER.filter(lit).length;
const chapters=()=>CITY.chapters.map(([t],c)=>{ const ids=ORDER.filter(id=>ITEMS[id].c===c); return {t,ids,lit:ids.filter(lit).length,due:ids.filter(isDue).length}; });
/* preview only: jump to a later stage without touching the real progress */
function stage(n){ if(!demo) own=P; demo=true; P=blank(); P.seen=true; P.snd=own.snd; const t=today(); let r=5; const rnd=()=>(r=r*16807%2147483647)/2147483647;
  ORDER.slice(0,n).forEach((id,i)=>{ const old=1-i/n, b=Math.min(6,Math.max(1,Math.round(old*4.2+rnd()*1.6))); P.items[id]={b,due:t+Math.round((rnd()*1.12-.12)*GAP[b]),n:b+2,c:b+1,p:1,i:0,t:Date.now(),last:"c"}; });
  P.sessions=Math.ceil(n/3); P.streak=n?Math.min(P.sessions,23):0; P.best=P.streak; P.day=t-1; P.xp=Math.round(n*36); }
function mine(){ if(demo){P=own;demo=false;} } function ahead(d){ P.off+=d; save(); } function reset(){ demo=false; const s=P.snd; P=blank(); P.snd=s; P.seen=true; save(); }
load();
return {get P(){return P;},get demo(){return demo;},ITEMS,ORDER,RANKS,GAP,load,save,today,st,lit,isDue,bright,dueList,fresh,chapterOf,plan,practice,answered,settle,rank,streakNow,finished,litCount,chapters,shuffle,stage,mine,ahead,reset,reviewKind};
})();
