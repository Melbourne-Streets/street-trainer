/* What there is to know, how each answer went, points, and when Learn mode brings things back. No drawing in here. */
const Learn=(()=>{
const GAP=[0,1,3,7,16,35,80];           // Learn mode: days until something comes back, by how many times it has been remembered
const ITEMS={}, ORDER=[], GROUPS={main:"Main streets",rule:"Road rules",lm:"Landmarks",lane:"Laneways",num:"Street numbers"};
const add=(id,o)=>{ ORDER.push(id); ITEMS[id]=Object.assign({id},o); };
// one-ways and blocked ends first, then tram tracks, then the ordinary both-way streets
const useful=r=>r.t==="way"?(r.v==="both"?3:0):r.t==="out"?(r.v?4:0):r.v?1:2;
const FAME=["Hosier Lane","Degraves Street","Centre Place","AC/DC Lane","Hardware Lane","Duckboard Place","Block Place","Meyers Place","Tattersalls Lane","Bank Place","Market Street","Croft Alley","Drewery Lane","Rutledge Lane","Crossley Street","Liverpool Street","Howey Place","Union Lane","Market Lane","Caledonian Lane","Cohen Place","Guildford Lane","Heffernan Lane","Hardware Street","Manchester Lane","Russell Place","Oliver Lane","Corrs Lane","Royal Lane","McKillop Street"];
CITY.chapters.forEach(([,all],c)=>{ if(c===6) FAME.forEach(n=>add("s:"+n,{n,g:"lane",fame:true,sec:CITY.streets.find(s=>s.n===n).b[0]})); all.filter(k=>!FAME.includes(k)).forEach(k=>{ const lm=k.startsWith("l:"),n=lm?k.slice(2):k, main=!lm&&!!CITY.streets.find(s=>s.n===n).m; add((lm?"l:":"s:")+n,{n,lm,main,g:lm?"lm":main?"main":"lane",sec:lm||main?"":CITY.streets.find(s=>s.n===n).b[0]}); });
  if(c===3) for(const r of RULE_ITEMS.slice().sort((a,b)=>useful(a)-useful(b))) add("r:"+r.key,{n:r.key,rule:r,g:"rule"}); });
for(const n in NUMBERS) add("n:"+n,{n,num:true,g:"num"});
for(const r of NUM_RULES) add("o:"+r.key,{n:r.key,rule:r,g:"num"});
const KEY="street-trainer.lights.v1"; const blank=()=>({v:1,items:{},xp:0,streak:0,day:0,off:0,snd:false,trams:true,pool:"main",how:"type",howLane:"tap",lanes:"fame",len:10,best:0,tests:{},quiz:[],lv:0,lx:0,best60:0,best3:0});
let P=blank(), demo=false, own=null;
const load=()=>{ try{ const o=JSON.parse(localStorage.getItem(KEY)); if(o&&o.v===1&&o.items) { P=Object.assign(blank(),o); P.quiz=P.quiz.filter(q=>q.n===QN); const a="l:Melbourne Central", b=a+" Station"; if(P.items[a]){ if(!P.items[b]) P.items[b]=P.items[a]; delete P.items[a]; }   /* these two are one place now */ } }catch(e){} };
let sv=0; const write=()=>{ sv=0; if(demo) return; try{ localStorage.setItem(KEY,JSON.stringify(P)); }catch(e){} };
const save=()=>{ if(!sv) sv=setTimeout(write,200); }, flush=()=>{ clearTimeout(sv); write(); };   // never hold up an answer
addEventListener("pagehide",flush); document.addEventListener("visibilitychange",()=>document.hidden&&flush());
/* ---- levels. Each opens a part of the city. XP needed to leave a level goes up each time; a very high score on the level test does it too ---- */
const LEVELS=[{n:"Main streets",ic:"grid",play:"The 18 streets of the main grid"},{n:"Tram tracks",ic:"tram",play:"Which streets have them"},{n:"Landmarks",ic:"pin",play:"Stations, parks and buildings"},{n:"Road rules",ic:"rules",play:"One-way streets and dead ends"},{n:"Street numbers",ic:"hash",play:"Where a number falls along a street"},{n:"Well-known laneways",ic:"lane",play:"30 of them, closest tap counts"},{n:"All 239 laneways",ic:"star",play:"Every laneway, by area"}], NEED=[250,400,600,850,1150,1500], TOP=LEVELS.length;
const levelOf=id=>{ const x=ITEMS[id]; return x.rule?({tram:2,odd:5,up:5}[x.rule.t]||4):x.num?5:x.lm?3:x.main?1:x.fame?6:7; }, open=id=>levelOf(id)<=Math.max(1,P.lv), need=()=>NEED[P.lv-1]||0;
/* Moving up takes the XP and 60% of the level right (Jack, 2027-01-02, "somewhere in the middle" of XP alone and 80%): XP alone got people to the top before most streets had come up. Each level starts its XP from 0 */
const GATE=.6, goal=()=>{ const a=ORDER.filter(id=>levelOf(id)===P.lv), n=Math.ceil(GATE*a.length); return {need:n,got:Math.min(n,a.filter(known).length)}; };
/* points go to the XP bar. Call it after the answer is recorded. Returns the level just reached, or 0 */
function gain(n){ P.xp+=n; if(!P.lv||P.lv>=TOP) return 0; P.lx=Math.min(need(),P.lx+n); const g=goal(); if(P.lx<need()||g.got<g.need) return 0; P.lx=0; return ++P.lv; }
function levelUp(){ if(P.lv<TOP){ P.lv++; P.lx=0; save(); } return P.lv; }
/* starting level from the 20 questions: the first topic that isn't solid yet. Later quizzes can lift you, never drop you */
function placeBy(ok){ let l=1; for(const k of ["main","tram","lm","rule","num","lane"]){ if(!ok[k]) break; l++; } const was=P.lv; if(l>P.lv){ P.lv=l; P.lx=0; } save(); return P.lv>was?P.lv:0; }
const placeFrom=(ids,res)=>{ const k={main:5,tram:1,lm:3,rule:2,num:2,lane:3}, c={}; for(const id of ids) if(res[id]==="c"){ const x=ITEMS[id], g=x.rule?(x.rule.t==="tram"?"tram":"rule"):x.g; c[g]=(c[g]||0)+1; } const ok={}; for(const g in k) ok[g]=(c[g]||0)>=k[g]; return placeBy(ok); };
/* the level test: 15 questions, 4 of them from earlier levels to keep those fresh: one from each level in turn, missed ones first, then the longest ago */
const LT=15, LPASS=14, LOLD=4, levelList=()=>{ const of=n=>shuffle(ORDER.filter(id=>levelOf(id)===n)), own=of(P.lv).slice(0,P.lv>1?LT-LOLD:LT), old=[], rank=id=>{ const s=st(id); return s&&s.last!=="c"?-1:late(id)?-.5:s?s.t||0:0; };
  const by=shuffle(Array.from({length:P.lv-1},(_,i)=>i+1)).map(n=>of(n).sort((a,b)=>rank(a)-rank(b))).sort((a,b)=>(rank(b[0])<0)-(rank(a[0])<0)); while(own.length+old.length<LT&&by.some(q=>q.length)) for(const q of by) if(q.length&&own.length+old.length<LT) old.push(q.shift()); return shuffle([...own,...old]); };
/* a long mixed run of everything unlocked, for the rush and three strikes */
const late=id=>{ const s=st(id); return !!s&&s.b>0&&s.due<=today(); }, slipped=id=>{ const s=st(id); return !!s&&s.last!=="c"; };
const run=(n,only)=>{ const o=[], all=ORDER.filter(id=>open(id)&&(!only||only(ITEMS[id]))), A=shuffle(all.filter(id=>late(id)||slipped(id))), B=shuffle(all.filter(id=>!A.includes(id)));
  while(A.length||B.length){ for(const q of [A,A,B]) if(q.length) o.push(q.pop()); }   // first time round: two that are due or were missed, then one other
  if(!o.length) return o; while(o.length<n){ const s=shuffle(all.slice()); if(s[0]===o[o.length-1]) s.push(s.shift()); o.push(...s); } return o.slice(0,n); };
const today=()=>{ const d=new Date(); return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5)+P.off; };
const st=id=>P.items[id];
const known=id=>{ const s=st(id); return !!s&&s.last==="c"; };

const taught=id=>{ const s=st(id); return !!s&&s.b>0; };
const isDue=id=>taught(id)&&!ITEMS[id].num&&st(id).due<=today();
const dueList=()=>ORDER.filter(id=>isDue(id)&&open(id)).sort((a,b)=>st(a).due-st(b).due);
const fresh=()=>ORDER.filter(id=>!taught(id)&&!ITEMS[id].num&&open(id));   // the 18 street number streets aren't shown first, only the number rules are
const shuffle=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
/* Record an answer: c = right first time, p = right after help, i = wrong. */
function answered(id,res,learnMode){ const s=P.items[id]||(P.items[id]={b:0,due:0,n:0,c:0,p:0,i:0,t:0}), t=today(); s.n++; s[res]++; s.run=res==="c"?(s.run||0)+1:0; s.last=res; s.t=Date.now();
  if(!learnMode){ if(res==="c"){ if(!s.b){ s.b=2; s.due=t+GAP[2]; } else if(s.due<=t) settle(id,"c"); } else if(s.b){ if(res==="i") s.b=Math.max(1,s.b-2); s.e=1; s.due=Math.min(s.due,t); } }   // the same schedule in every mode: right when it was due counts as a review, a slip brings it back today
  if(P.day!==t){ P.streak=P.day===t-1?P.streak+1:1; P.day=t; P.best=Math.max(P.best,P.streak); } save(); }
const streakNow=()=>P.day>=today()-1?P.streak:0;
/* ---- Learn mode ---- */
function reviewKind(id){ if(ITEMS[id].rule) return "rule"; if(ITEMS[id].num) return "num"; const s=st(id); if(ITEMS[id].g==="lane") return s.n%2?"find":"pick"; if(s.e) return "type"; if(s.b<=1) return s.n%2?"find":"type"; return (s.n+s.b)%3===0?"find":"type"; }
const firstKind=(id,i)=>ITEMS[id].rule?"rule":i%2?"find":"pick", GAPQ=2, extras=not=>ORDER.filter(id=>taught(id)&&open(id)&&!ITEMS[id].num&&!not.has(id)).sort((a,b)=>st(a).t-st(b).t);
/* the next step: at least two other things come between seeing a street and being asked about it. Returns where it is in the list, or an old one to ask in between */
function nextStep(steps,k,seen){ if(k===steps.length-1&&steps[k].last) return {at:k}; const no=seen.slice(-GAPQ), free=s=>!s.last&&!no.includes(ITEMS[s.id].n); for(let i=k;i<steps.length;i++) if(free(steps[i])) return {at:i}; const ids=new Set(steps.map(s=>s.id)), e=extras(ids).find(id=>free({id})); if(e) return {add:{k:reviewKind(e),id:e}};
  const nw=steps.length<20&&fresh().find(id=>!ids.has(id)&&free({id})); if(nw){ steps.push({k:firstKind(nw,0),id:nw,nw:true}); return {add:{k:"teach",id:nw}}; }   // nothing old to ask: show one more new one
  return {end:true}; }   // a long round with only a just-shown one left: stop here, it comes back next round
/* the Learn button: what's due or was missed, a few new ones, and something they know well to finish on */
function plan(){
  const all=ORDER.filter(open), had=new Set(), take=(a,n)=>{ const o=a.filter(id=>!had.has(id)).slice(0,Math.max(0,n)); o.forEach(id=>had.add(id)); return o; };
  const due=all.filter(late).sort((a,b)=>slipped(b)-slipped(a)||st(a).due-st(b).due), old=all.filter(id=>st(id)&&st(id).b>0&&!late(id)).sort((a,b)=>slipped(b)-slipped(a)||st(a).t-st(b).t);
  const good=old.concat(due).filter(id=>st(id).last==="c"&&!ITEMS[id].num).sort((a,b)=>(st(b).run||0)-(st(a).run||0)||st(b).b-st(a).b), last0=due.length+old.length>4?take(good,1):[];
  const all0=fresh(), les=all0.filter(id=>ITEMS[id].rule&&ITEMS[id].rule.lesson), f=les.slice(0,2).concat(all0.filter(id=>!les.includes(id))), nNew=due.length>=8?1:due.length+old.length>=6?2:due.length+old.length?3:4;
  const nw=take(f.filter(slipped),nNew-1); if(les.length) nw.push(...take(les,Math.min(2,nNew-nw.length)));   /* the number rules come early, two a round at most */
  if(nw.length<nNew) nw.push(...take(f.filter(id=>levelOf(id)===P.lv),1)); nw.push(...take(f,nNew-nw.length));   // the newest topic shows up straight away
  const rv=take(due,9); rv.push(...take(all.filter(id=>ITEMS[id].num&&!st(id)),P.lv===5?2:1)); rv.push(...take(old,7-rv.length));   // street numbers need no showing first
  const names=new Set([...nw,...rv].map(id=>ITEMS[id].n)), last=last0.length&&names.has(ITEMS[last0[0]].n)?take(good.filter(id=>!names.has(ITEMS[id].n)),1):last0;   // not the street whose numbers were just asked
  return {steps:mix(nw,rv).concat(last.map(id=>({k:reviewKind(id),id,last:true}))),nw,rv,last};
}
function mix(nw,rv){
  const left=nw.map((id,i)=>[{k:firstKind(id,i),id,nw:true}]), R=shuffle(rv.slice()).map(id=>[{k:reviewKind(id),id}]);
  const s=[]; if(R.length>1) s.push(R.pop()[0]); nw.forEach((id,i)=>{ s.push({k:"teach",id}); if(i===1&&R.length>2) s.push(R.pop()[0]); });
  /* then mixed up: never something shown or asked in the last two turns, and no fixed order to guess from */
  for(const pool=left.concat(R);;){ const on=pool.filter(p=>p.length); if(!on.length) break; const no=s.slice(-GAPQ).map(x=>ITEMS[x.id].n), ok=on.filter(p=>!no.includes(ITEMS[p[0].id].n)), most=Math.max(...on.map(p=>p.length)), from=ok.length?ok:on, big=from.filter(p=>p.length===most); s.push((big.length&&Math.random()<.6?shuffle(big):shuffle(from))[0].shift()); }
  return s;
}
/* end of a round for one item. s.e is 1 while a new one still has to be remembered once more the same day */
function settle(id,worst){ const s=P.items[id], t=today(); if(!s.b){ s.b=1; s.e=1; s.due=t; save(); return; }
  if(s.e){ if(worst==="c"){ s.e=0; s.due=t+1; } else s.due=t; save(); return; }
  if(worst==="c"){ if(s.due>t){ save(); return; } s.b=Math.min(6,s.b+1); s.due=t+GAP[s.b]; } else { if(worst==="i") s.b=Math.max(1,s.b-2); s.due=t+(worst==="i"?1:Math.max(1,Math.min(3,GAP[s.b-1]))); } save(); }
/* ---- Test me: a set number of different questions, weakest and untried first ---- */
const inPool=(pool,lanes)=>ORDER.filter(id=>{ const x=ITEMS[id]; return x.g===pool&&open(id)&&(pool!=="lane"||lanes==="all"||(lanes==="fame"?x.fame:x.sec===lanes)); });
function testList(pool,lanes,n){ const w=id=>{ const s=st(id); return (!s?1:s.last==="i"?-1.5:late(id)?-1.2:s.last==="p"?-1:2+Math.min(2,s.c*.15))+Math.random()*1.3; };   // missed and due ones first
  const top=(ids,k)=>ids.map(id=>[w(id),id]).sort((a,b)=>a[0]-b[0]).slice(0,k).map(x=>x[1]);
  if(pool!=="all") return shuffle(top(inPool(pool,lanes),n)); lanes="fame";
  const q={main:.3,rule:.2,num:.2,lm:.15,lane:.15}, o=[]; for(const g in q) o.push(...top(inPool(g,lanes),Math.round(n*q[g]))); for(const g in q) if(o.length<n) o.push(...top(inPool(g,lanes).filter(i=>!o.includes(i)),Math.round(n*q[g]*.5))); while(o.length<n){ const id=top(inPool("main").concat(inPool("rule")).filter(i=>!o.includes(i)),1)[0]; if(!id) break; o.push(id); } return shuffle(o).slice(0,n); }
/* ---- the benchmark quiz: 20 questions across everything, always the same mix, so scores can be compared. Laneways come from the well-known ones ---- */
const MIX={main:6,lane:4,lm:4,num:3,rule:3}, QN=20;
const quizList=()=>{ const pick=(a,n)=>shuffle(a.slice()).slice(0,n), little=n=>/^Little|Lane$/.test(n), S=n=>"s:"+n, g=x=>ORDER.filter(id=>ITEMS[id].g===x), kind=k=>pick(g("rule").filter(id=>ITEMS[id].rule.t===k),1);
  const main=shuffle([...pick(CITY.ew.filter(n=>!little(n)),2),...pick(CITY.ew.filter(little),1),...pick(CITY.ns,3)].map(S)), rest=shuffle([...main.slice(2),...pick(FAME,MIX.lane).map(S),...pick(g("lm"),MIX.lm),...pick(g("num").filter(id=>ITEMS[id].num),MIX.num),...kind("way"),...kind("tram"),...kind("out")]);
  return [...main.slice(0,2),...rest]; };   // opens with two main streets, then mixes
const quizDue=()=>P.quiz.length>0&&today()-P.quiz[P.quiz.length-1].d>=7;
const count=g=>tally(ORDER.filter(id=>!g||ITEMS[id].g===g));
const tally=ids=>{ return {all:ids.length,c:ids.filter(known).length,p:ids.filter(i=>st(i)&&st(i).last==="p").length,i:ids.filter(i=>st(i)&&st(i).last==="i").length}; };
const weak=()=>ORDER.filter(id=>st(id)&&st(id).last!=="c").sort((a,b)=>(st(a).last==="i"?0:1)-(st(b).last==="i"?0:1)||st(b).t-st(a).t);
/* preview only: jump to a later stage without touching the real progress */
function stage(n){ if(!demo) own=P; flush(); demo=true; P=Object.assign(blank(),{quiz:[{d:today()-21,s:7,n:QN},{d:today()-13,s:12,n:QN},{d:today()-6,s:16,n:QN}],snd:own.snd,trams:own.trams,pool:own.pool,how:own.how,lanes:own.lanes}); const t=today(); let r=5; const rnd=()=>(r=r*16807%2147483647)/2147483647;
  ORDER.slice(0,n).forEach((id,i)=>{ const b=Math.min(6,Math.max(1,Math.round((1-i/n)*4.2+rnd()*1.6))),x=rnd(); P.items[id]={b,due:t+Math.round((rnd()*1.12-.12)*GAP[b]),n:b+2,c:b+1,p:1,i:0,t:Date.now(),last:n<ORDER.length&&x>.9?(x>.95?"i":"p"):"c"}; });
  P.streak=P.best=Math.min(Math.ceil(n/4),23); P.day=t-1; P.xp=n*36; P.lv=n<100?2:n<ORDER.length?4:TOP; P.lx=Math.round(need()*.4); }
function mine(){ if(demo){P=own;demo=false;} } function ahead(d){ P.off+=d; save(); } function reset(){ if(demo) mine(); P=Object.assign(blank(),{snd:P.snd,trams:P.trams}); flush(); }
load(); if(!P.lv&&P.quiz.length){ const g=P.quiz[P.quiz.length-1].g||{}; placeBy({main:g.main>=5,tram:g.rule>=2,lm:g.lm>=3,rule:g.rule>=3,num:g.num>=2,lane:g.lane>=3}); }   // people who did the quiz before there were levels
return {LEVELS,NEED,GATE,goal,TOP,LT,LPASS,levelOf,open,need,gain,levelUp,placeFrom,levelList,run,get P(){return P;},get demo(){return demo;},ITEMS,ORDER,GROUPS,GAP,save,flush,today,st,known,taught,isDue,dueList,late,slipped,fresh,plan,nextStep,answered,settle,streakNow,testList,quizList,MIX,QN,quizDue,inPool,count,tally,weak,shuffle,stage,mine,ahead,reset};
})();
