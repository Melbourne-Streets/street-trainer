/* Screens, questions, sounds. */
{
const $=i=>document.getElementById(i), esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"), wait=ms=>new Promise(r=>setTimeout(r,ms));
const IC={x:'<path d="M6 6l12 12M18 6L6 18"/>',ok:'<circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.5l3 3 6-6.5"/>',mid:'<circle cx="12" cy="12" r="9.5"/><path d="M7 13c2-3 3.500-3 5-1s3 2 5-1"/>',bad:'<circle cx="12" cy="12" r="9.5"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7"/>',flame:'<path d="M12 3c1 4 6 5.500 6 11a6 6 0 0 1-12 0c0-2.500 1.500-4 2.500-5 .5 1.500 1 2 2 2.500C10.500 8.500 10.500 6 12 3z"/>',star:'<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>',snd:'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',mute:'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 10l5 5M21 10l-5 5"/>',play:'<path d="M8 5l11 7-11 7z" fill="currentColor"/>'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const panel=$("panel"), topb=$("top"), coarse=matchMedia("(pointer:coarse)").matches;
const VARS=buildVariants(CITY.streets.map(s=>({key:s.n,kind:"s",names:[s.n].concat(s.n==="Bourke Street"?["Bourke Street Mall","Bourke St Mall"]:[])})).concat(CITY.lms.map(l=>({key:l.n,kind:"l",names:[l.n].concat(l.a)}))));
const right=(text,it)=>checkAnswer(text,it.n,VARS);
const plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;

/* ---- facts shown when a street is new ---- */
const FACT={
"Flinders Street":"The southern edge of the grid, beside the railway and the river. Flinders Street Station sits on it.",
"Collins Street":"The second big street up from the river. Going north, the big ones run Flinders, Collins, Bourke, Lonsdale, La Trobe.",
"Bourke Street":"The middle one of the five big streets. The Mall is on it, and Parliament House faces its eastern end.",
"Lonsdale Street":"One big street north of Bourke. Emporium and QV are both on it.",
"La Trobe Street":"The northern edge of the main grid.",
"Flinders Lane":"Sits just north of Flinders Street. Every little street is just north of the big one it's named after.",
"Little Collins Street":"Just north of Collins Street, before you reach Bourke.",
"Little Bourke Street":"Just north of Bourke Street. Chinatown is along it.",
"Little Lonsdale Street":"Just north of Lonsdale Street, and the last one before La Trobe.",
"Spencer Street":"The western edge of the grid. Southern Cross Station is on it.",
"King Street":"One street in from Spencer. Remember the two royal couples from west to east: King William, Queen Elizabeth.",
"William Street":"The second half of King William. Flagstaff Gardens is at its northern end.",
"Queen Street":"The first half of Queen Elizabeth, one street east of William.",
"Elizabeth Street":"The second half of Queen Elizabeth. It starts at Flinders Street Station and heads north.",
"Swanston Street":"The spine of the city: Federation Square, the Town Hall and the State Library are all along it.",
"Russell Street":"One street east of Swanston, between Swanston and Exhibition.",
"Exhibition Street":"The second-last cross street, just before Spring.",
"Spring Street":"The eastern edge of the grid. Parliament House is on it."};
const sh=s=>s.replace(/ Street$/,"").replace(/ Lane$/," Lane");
const and=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1];
function where(it){ if(it.lm){ const l=CITY.lms.find(l=>l.n===it.n); return `Near ${and(l.near)}.`; } if(it.main) return FACT[it.n]; const s=City.S[it.n];
  return (s.t.length?`Runs off ${and(s.t.slice(0,3))}. `:"")+`It's in the block between ${sh(s.b[0])} and ${sh(s.b[1])}, from ${sh(s.b[2])} up to ${sh(s.b[3])}.`; }

/* ---- sound: made on the spot, off until switched on ---- */
let ac=null; const PENTA=[0,2,4,7,9,12,14,16,19,21,24];
function tone(semi,at,len,vol,type){ if(!Learn.P.snd) return; try{ ac=ac||new (window.AudioContext||window.webkitAudioContext)(); if(ac.state==="suspended")ac.resume(); const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+(at||0); o.type=type||"triangle"; o.frequency.value=330*Math.pow(2,semi/12); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol||.13,t+.012); g.gain.exponentialRampToValueAtTime(.0001,t+(len||.35)); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+(len||.35)+.05); }catch(e){} }
const snd={ok:c=>{const s=PENTA[Math.min(c,10)];tone(s,0,.25);tone(s+7,.09,.45);},mid:()=>tone(2,0,.35),bad:()=>{tone(-9,0,.35,.14,"sine");tone(-11,.12,.45,.14,"sine");},lit:i=>{for(let k=0;k<4;k++)tone(PENTA[(i+k)%11]+(k>1?12:0),k*.07,.6,.07,"sine");},win:()=>[0,4,7,12,16].forEach((s,i)=>tone(s,i*.09,1,.09)),tap:()=>tone(12,0,.08,.05,"sine")};

/* ---- layout ---- */
let AZ=0, view="load", viewPts=null;
function insets(){ const w=$("app").clientWidth, wide=w>=760, open=!panel.classList.contains("hide"); City.ins.t=58; City.ins.b=open&&!wide?panel.offsetHeight-10:14; City.ins.l=open&&wide?400:0; City.ins.r=0; }
function show(html){ panel.innerHTML=html; panel.classList.remove("hide"); panel.scrollTop=0; panel.classList.remove("in"); void panel.offsetWidth; panel.classList.add("in"); }
const on=(id,f)=>{ const e=$(id); if(e) e.onclick=f; };
function pop(t){ const p=$("pop"); p.textContent=t; p.classList.remove("on"); void p.offsetWidth; p.classList.add("on"); clearTimeout(pop.t); pop.t=setTimeout(()=>p.classList.remove("on"),1900); }
function reglow(now){ for(const id of Learn.ORDER) City.setGlow(Learn.ITEMS[id].n,Learn.bright(id),now); }
const wideScreen=()=>$("app").clientWidth>=760;
function homeCam(ms){ insets(); City.drag("spin"); const wide=wideScreen(); const pts=City.hullPts(); const v=City.fit(pts,wide?-.16:.62,wide?.98:.92,wide?30:-26); City.fly(v,ms); clearTimeout(homeCam.t); homeCam.t=setTimeout(()=>{ if(view==="home") City.spin(.035); },(ms||0)+400); }
function mapCam(pts,ms,pad,minD){ insets(); viewPts=[pts,pad,minD]; City.drag("pan"); City.fly(City.fit(pts,AZ,.36,pad==null?16:pad,minD),ms==null?900:ms); }

/* ---- home ---- */
function topHome(){ const P=Learn.P, k=Learn.streakNow(); topb.innerHTML=`<b class="nm">Street Trainer</b><span class="stat" title="Days in a row">${ic("flame")}${k}</span><span class="stat" title="Points">${ic("star")}${P.xp.toLocaleString()}</span><button class="sq" id="snd" aria-label="${P.snd?"Turn sound off":"Turn sound on"}">${ic(P.snd?"snd":"mute")}</button>`;
  on("snd",()=>{ P.snd=!P.snd; Learn.save(); topHome(); snd.lit(2); }); }
function home(ms){
  view="home"; City.clear(); City.lms(false); City.heights(1); City.setLabels([]); reglow(); topHome();
  const n=Learn.litCount(), tot=Learn.ORDER.length, due=Learn.dueList().length, plan=Learn.plan(), r=Learn.rank(), P=Learn.P;
  const h=!n?"The lights are out":n===tot&&!due?"The whole city is lit":`${n} of ${tot} lit`;
  const p=!n?"Every street you learn switches its lights back on. Start with three.":due?`${due===1?"1 is":due+" are"} fading. Refresh ${due===1?"it":"them"} to bring the glow back.`:n===tot?"Every street, laneway and landmark. Keep it glowing.":P.day===Learn.today()?"You're done for today. Keep going if you like.":"Nothing is fading today, so it's a good time for something new.";
  const sub=[plan.nw.length&&`${plan.nw.length} new`,plan.rv.length&&`${plan.rv.length} to refresh`].filter(Boolean).join(", ");
  show(`<h1>${h}</h1><p>${p}</p>${n?`<div class="rank"><b>${r.name}</b><span>${r.next?`${r.left.toLocaleString()} points to ${r.next}`:"Top rank"}</span><div class="meter"><i style="width:${(r.k*100).toFixed(1)}%"></i></div></div>`:""}
   <button class="go big" id="start">${ic("play")}<span>Start<small>About 3 minutes${sub?": "+sub:""}</small></span></button>
   <div class="row"><button id="prog">Progress</button><button id="more">More practice</button></div><button class="txt" id="tools" style="width:100%;margin:4px 0 -10px;min-height:44px">${Learn.demo?"Preview tools (showing an example)":"Preview tools"}</button>`);
  on("start",()=>run(Learn.plan())); on("prog",progress); on("more",more); on("tools",tools);
  City.tap((g,mpp)=>{ const q=nearest(g,mpp,14); if(!q||view!=="home") return; const id=(City.S[q]?"s:":"l:")+q; if(Learn.lit(id)){ City.setLabels([[q,"tag"]]); clearTimeout(home.t); home.t=setTimeout(()=>view==="home"&&City.setLabels([]),2600); snd.tap(); } });
  homeCam(ms==null?1500:ms);
}
const head=t=>`<div class="head"><h2>${t}</h2><button class="sq" id="back" aria-label="Close">${ic("x")}</button></div>`;
function progress(){ const P=Learn.P,t=Learn.today(); const soon=Learn.ORDER.filter(id=>Learn.lit(id)&&Learn.st(id).due===t+1).length;
  show(head("Progress")+`<div class="nums"><div><b>${Learn.litCount()}</b>lit</div><div><b>${Learn.dueList().length}</b>fading</div><div><b>${P.best}</b>best streak</div></div><p>${soon?`${soon} will be ready to refresh tomorrow. `:""}Each time you remember a street it stays bright for longer, from 1 day up to 80.</p>`+
   Learn.chapters().map(c=>`<div class="ch ${c.lit===c.ids.length?"done":""}"><b>${esc(c.t)}</b><span>${c.lit===c.ids.length?"Complete":`${c.lit} of ${c.ids.length}`}</span><div class="meter"><i style="width:${100*c.lit/c.ids.length}%"></i></div></div>`).join("")); on("back",()=>home(600)); insets(); }
function more(){ const d=Learn.dueList().length; const b=(id,t,s)=>`<button id="${id}">${t}<small>${s}</small></button>`;
  show(head("More practice")+`<div class="stack">${d?b("p-due","Refresh what's fading",`${d} waiting`):""}${b("p-main","Main streets","10 questions on the 18 big ones")}${b("p-lane","Laneways","10 questions from all 239")}${b("p-lm","Landmarks","10 questions from all 26")}</div><p class="dim" style="margin:12px 0 0">Quick test, Free play and Street numbers from the current app would move here too.</p>`);
  on("back",()=>home(600)); for(const k of ["due","main","lane","lm"]) on("p-"+k,()=>run(Learn.practice(k))); }
function tools(){ const b=(id,t,s)=>`<button id="${id}">${t}<small>${s}</small></button>`;
  show(head("Preview tools")+`<p>Only in this preview. See what the app looks like later on, without changing your own progress.</p><div class="stack">${b("t-20","After two weeks","20 streets lit, a few fading")}${b("t-140","Halfway","Half the city lit")}${b("t-all","The whole city","Everything lit")}${b("t-day","Jump ahead one day","See streets come back to be refreshed")}${Learn.demo?b("t-mine","Back to my own progress","Leaves the example"):b("t-reset","Start again","Clears your progress in this preview")}</div><p class="dim" style="margin:14px 0 0">Buildings: <a href="https://data.melbourne.vic.gov.au/explore/dataset/2023-building-footprints/" target="_blank" rel="noopener">City of Melbourne</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, simplified. Streets and map: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>.</p>`);
  on("back",()=>home(600)); const go=f=>()=>{ f(); home(900); };
  on("t-20",go(()=>Learn.stage(20))); on("t-140",go(()=>Learn.stage(140))); on("t-all",go(()=>Learn.stage(Learn.ORDER.length))); on("t-day",go(()=>Learn.ahead(1))); on("t-mine",go(Learn.mine));
  let sure=false; on("t-reset",()=>{ if(!sure){ sure=true; $("t-reset").innerHTML="Tap again to clear it<small>This can't be undone</small>"; return; } Learn.reset(); home(900); }); }

/* ---- a session ---- */
let Z=null, Q=null, timer=0;
const GRID18=()=>City.hullPts();
function run(plan){ if(!plan.steps.length) return home(600); view="play"; clearTimeout(homeCam.t); City.spin(0); City.heights(.1); snd.tap();
  Z={steps:plan.steps.slice(),nw:plan.nw,i:0,combo:0,top:0,xp:0,done:[],lit:[],worst:{},c:0,q:0,known:0,start:Date.now()}; topPlay(); next(); }
function topPlay(){ topb.innerHTML=`<button class="sq" id="quit" aria-label="End session">${ic("x")}</button><div id="bar" role="progressbar" aria-label="Session progress"><i></i></div><span id="combo"></span>`; on("quit",()=>{ clearTimeout(timer); Z.c||Z.lit.length?finish(true):home(); }); }
function prog(){ const b=$("bar"); if(b) b.firstChild.style.width=100*Z.i/Z.steps.length+"%"; const c=$("combo"); if(c) c.textContent=Z.combo>1?`${Z.combo} in a row`:""; }
const later=id=>Z.steps.slice(Z.i).some(s=>s.id===id);
function frameFor(it,wide){ if(it.lm) return [GRID18().concat(CITY.lms.map(l=>l.p)),12,0]; if(it.main) return [GRID18(),6,0]; const s=City.S[it.n], pts=[]; const need=wide?s.b:null; const [x0,y0,x1,y1]=s.box;
  if(need){ const i=City.S; const u=n=>{const c=i[n].pts;return c;}; const a=CITY.ang,ca=Math.cos(a),sa=Math.sin(a),U=p=>p[0]*ca+p[1]*sa,Vv=p=>-p[0]*sa+p[1]*ca,mean=(n,f)=>{const q=u(n);return q.reduce((t,p)=>t+f(p),0)/q.length;};
    const u0=mean(need[0],U)-25,u1=mean(need[1],U)+25,v0=mean("Flinders Street",Vv)-10,v1=mean("La Trobe Street",Vv)+30; for(const [p,q] of [[u0,v0],[u1,v0],[u1,v1],[u0,v1]]) pts.push([p*ca-q*sa,p*sa+q*ca]); return [pts,14,300]; }
  const m=130; return [[[x0-m,y0-m],[x1+m,y0-m],[x1+m,y1+m],[x0-m,y1+m]],10,420]; }
function context(it){ const o=[]; if(it.main||it.lm){ for(const s of CITY.streets) if(s.m&&s.n!==it.n&&Learn.lit("s:"+s.n)) o.push([s.n,""]); } else for(const n of new Set(City.S[it.n].b)) o.push([n,""]); return o; }
function nearest(g,mpp,px,filter){ let best=null,bd=1e9; const lim=px*mpp; for(const n in City.S){ if(filter&&!filter(n)) continue; const s=City.S[n]; for(const l of s.lines) for(let i=1;i<l.length;i++){ const [ax,ay]=l[i-1],dx=l[i][0]-ax,dy=l[i][1]-ay,t=Math.max(0,Math.min(1,((g[0]-ax)*dx+(g[1]-ay)*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(g[0]-ax-dx*t,g[1]-ay-dy*t); if(d<bd){bd=d;best=n;} } } return bd<=lim?best:null; }

function next(){
  clearTimeout(timer); City.clear(); City.setLabels([]); City.tap(null); prog();
  if(Z.i>=Z.steps.length) return finish(false);
  const s=Z.steps[Z.i++], it=Learn.ITEMS[s.id]; Q={s,it,id:s.id,k:s.k,done:false,hint:false,wrong:false}; City.lms(it.lm,it.lm);
  if(s.k==="teach") teach(it); else if(s.k==="find") find(it); else if(s.k==="pick") pickQ(it); else typeQ(it);
}
function teach(it){ const s=Q.s; show(`<div class="sign">${esc(it.n)}</div><p>${esc(where(it))}</p><div class="row"><button id="know">I know this one</button><button class="go" id="got">Got it</button></div>`);
  City.mark(it.n,"sel"); City.setLabels([[it.n,"tag"],...context(it)]); mapCam(...ff(frameFor(it)));
  snd.tap(); on("got",next); $("got").focus({preventScroll:true});
  on("know",()=>{ Z.steps=Z.steps.filter((x,i)=>i<Z.i||x.id!==s.id); Z.steps.splice(Z.i,0,{k:"type",id:s.id,nw:true,knew:true}); next(); }); }
const ff=([p,pad,d])=>[p,900,pad,d];
const what=it=>it.lm?"landmark":it.main?"street":"laneway";
function pickQ(it,retry){ Q.stage="pick"; const o=options(it);
  show(`${retry||""}<h2>${it.lm?"What's this landmark?":it.main?"Which street is lit up?":"Which laneway is lit up?"}</h2><div class="opts">${o.map((n,i)=>`<button data-i="${i}">${esc(n)}</button>`).join("")}</div>`);
  City.mark(it.n,"sel"); if(!it.main&&!it.lm) City.setLabels(context(it)); mapCam(...ff(frameFor(it)));
  panel.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{ if(Q.done) return; const n=o[+b.dataset.i], ok=n===it.n; panel.querySelectorAll("[data-i]").forEach(x=>x.className=o[+x.dataset.i]===it.n?"ok":x===b?"no":"off"); if(!ok&&(City.S[n]||City.LMK[n])) City.mark(n,"bad"); answer(ok?(Q.wrong||Q.hint?"p":"c"):"i",ok?null:n); }); }
function options(it){ const near=(list,p)=>list.map(n=>[Math.hypot(...[0,1].map(k=>p(n)[k]-p(it.n)[k])),n]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]); let pool;
  if(it.lm){ const me=CITY.lms.find(l=>l.n===it.n); pool=near(CITY.lms.filter(l=>l.n!==it.n&&l.c===me.c).map(l=>l.n),n=>City.LMK[n].l.p); if(pool.length<3) pool=pool.concat(Learn.shuffle(CITY.lms.filter(l=>l.c!==me.c).map(l=>l.n))); }
  else { const mid=n=>{const b=City.S[n].box;return[(b[0]+b[2])/2,(b[1]+b[3])/2];}; const base=parseName(it.n).base; pool=near(City.names.filter(n=>n!==it.n&&!!City.S[n].m===it.main&&(it.main?CITY.ew.includes(n)===CITY.ew.includes(it.n):parseName(n).base!==base)),mid); }
  return Learn.shuffle([it.n,...Learn.shuffle(pool.slice(0,5)).slice(0,3)]); }
function pattern(it){ const full=/^(street|lane|place|alley|arcade|walk|court|parade|station|police|hospital|of|the|and|no\.?|building|house|market|gardens|centre)$/i; return it.n.split(" ").map((w,i)=>i&&full.test(w)?w:[...w].map((c,k)=>k&&/[a-z]/i.test(c)?"_":c).join("")).map(esc).join("&ensp;"); }
function typeQ(it){ Q.stage="type";
  show(`<h2>${it.lm?"Name this landmark":`Name this ${what(it)}`}</h2><div id="hintbox"></div><input id="name" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" maxlength="60" placeholder="Type the name" aria-label="Name"><div class="row"><button id="hint">Hint</button><button class="go" id="check">Check</button></div>`);
  City.mark(it.n,"sel"); if(!it.main&&!it.lm) City.setLabels(context(it)); mapCam(...ff(frameFor(it)));
  const go=()=>{ if(Q.done||Q.stage!=="type") return; const t=$("name").value.trim(); if(!t){ $("name").focus(); return; } $("name").blur();
    if(right(t,it)) answer(Q.hint?"p":"c"); else { Q.wrong=true; Z.combo=0; snd.bad(); prog(); pickQ(it,`<div class="res i">${ic("bad")}<div>Not “${esc(t)}”<small>Have a go from these four.</small></div></div>`); } };
  on("check",go); $("name").onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); go(); } }; on("hint",()=>{ Q.hint=true; $("hintbox").innerHTML=`<div class="hint">${pattern(it)}</div>`; $("hint").disabled=true; $("hint").style.opacity=.4; insets(); if(!coarse) $("name").focus(); });
  if(!coarse) $("name").focus({preventScroll:true}); }
function find(it){ Q.stage="find"; let sel=null; const lane=!it.main&&!it.lm;
  show(`<h2>Tap ${esc(it.n)}</h2><p id="fh">${lane?`It's somewhere between ${sh(City.S[it.n].b[0])} and ${sh(City.S[it.n].b[1])}. Pinch or scroll to zoom.`:it.lm?"Tap the marker on the map.":"Tap it on the map."}</p><button class="go" id="this" style="width:100%" disabled>Tap the map first</button>`);
  $("this").style.opacity=.5; if(lane) City.setLabels([[City.S[it.n].b[0],""],[City.S[it.n].b[1],""]]); mapCam(...ff(frameFor(it,true)));
  const done=()=>{ if(Q.done||!sel) return; const ok=sel===it.n; if(!ok) City.mark(sel,"bad"); answer(ok?"c":"i",ok?null:sel); };
  City.tap((g,mpp,xy)=>{ if(Q.done) return; let n=null; if(it.lm){ let bd=44; for(const k in City.LMK){ const p=City.project(...City.LMK[k].l.p,6*mpp),d=Math.hypot(p[0]-xy[0],p[1]-xy[1]); if(d<bd){bd=d;n=k;} } } else n=nearest(g,mpp,34,k=>it.main?City.S[k].m:!City.S[k].m);
    if(!n) return; if(sel) City.mark(sel,""); sel=n; City.mark(n,"sel"); snd.tap(); if(!coarse&&(it.main||it.lm)) return done(); const b=$("this"); b.disabled=false; b.style.opacity=1; b.textContent="Yes, that one"; b.onclick=done; }); }
const PRAISE=["Yes","Right","Got it","Spot on","That's it"];
function answer(res,got){ Q.done=true; const it=Q.it,id=Q.id,s=Q.s; City.tap(null); City.clear(); if(got) City.mark(got,"bad"); City.mark(it.n,res==="i"?"sel":"good");
  City.setLabels([[it.n,"tag "+(res==="i"?"":"good")]].concat(got?[[got,"tag bad"]]:[]));
  Z.q++; let pts=0; if(res==="c"){ Z.c++; Z.combo++; Z.top=Math.max(Z.top,Z.combo); pts=10+Math.min(10,Math.max(0,Z.combo-1)); snd.ok(Z.combo-1); if([5,10,15,20].includes(Z.combo)) pop(`${Z.combo} in a row!`); } else { if(res==="p"){pts=4;snd.mid();} else snd.bad(); Z.combo=0; }
  Z.xp+=pts; Learn.P.xp+=pts; Learn.answered(id,res); const W="cpi"; Z.worst[id]=W[Math.max(W.indexOf(res),W.indexOf(Z.worst[id]||"c"))];
  if(res==="i"&&(Z.steps.filter(x=>x.id===id&&x.again).length<2)) Z.steps.splice(Math.min(Z.steps.length,Z.i+2),0,{k:it.lm||it.main?"pick":s.k==="find"?"pick":"find",id,nw:s.nw,again:true});
  if(s.knew&&res==="c"&&Z.known<7){ Z.known++; const inS=new Set(Z.steps.map(x=>x.id).concat(Z.lit)); const nx=Learn.fresh().find(x=>!inS.has(x)&&x!==id); if(nx) Z.steps.push({k:"teach",id:nx},{k:"pick",id:nx,nw:true},{k:"find",id:nx,nw:true},{k:"type",id:nx,nw:true}); }
  if(s.knew&&res!=="c") Z.steps.splice(Math.min(Z.steps.length,Z.i+1),0,{k:"teach",id},{k:"find",id,nw:true},{k:"type",id,nw:true});
  let on1=false; if(!later(id)){ const was=Learn.lit(id); Learn.settle(id,Z.worst[id],!!s.nw&&!was,s.knew); Z.done.push(id); if(!was){ Z.lit.push(id); on1=true; } }
  prog(); const msg=res==="c"?PRAISE[Z.q%5]:res==="p"?"Got there":"Not quite", sm=res==="i"?(got?`You ${s.k==="find"?"tapped":"picked"} ${esc(got)}. ${esc(it.n)} is the blue one.`:""):res==="p"?`${esc(it.n)}. It'll come back sooner.`:esc(it.n);
  const box=`<div class="res ${res}">${ic(res==="c"?"ok":res==="p"?"mid":"bad")}<div>${msg}<small>${sm}</small></div>${pts?`<em>+${pts}</em>`:""}</div>`;
  const keep=res==="i"||on1; const o=Q.stage==="pick"?panel.querySelector(".opts"):null; const n=document.createElement("div"); n.innerHTML=box+`<button class="go" id="nx" style="width:100%${o?";margin-top:10px":""}">Next</button>`; 
  if(o){ const h=panel.querySelector("h2"); panel.querySelectorAll(".res").forEach(e=>e.remove()); h.replaceWith(n.firstChild); panel.append(n.lastChild); } else { panel.innerHTML=""; panel.append(...n.childNodes); }
  insets(); mapCam(...ff(res==="i"&&got&&City.S[got]&&!it.main&&!it.lm?[boxPts([it.n,got],90),10,420]:frameFor(it)).map((v,i)=>i===1?600:v)); $("nx").onclick=()=>{ if(on1&&busy) return; next(); }; $("nx").focus({preventScroll:true});
  if(on1){ switchOn(id); } else if(res!=="i") timer=setTimeout(next,1150); }
function boxPts(ns,m){ const o=[]; for(const n of ns){ const [a,b,c,d]=City.S[n].box; o.push([a-m,b-m],[c+m,b-m],[c+m,d+m],[a-m,d+m]); } return o; }
let busy=false;
async function switchOn(id){ busy=true; const it=Learn.ITEMS[id], q=Q; await wait(450); City.clear(); City.setLabels([[it.n,"tag"]]); pop(it.lm?"Beacon on":"Lights on"); snd.lit(Z.lit.length); City.heights(.55); await City.ignite(it.n,Math.max(.6,Learn.bright(id)),1100); busy=false; if(q!==Q||view!=="play") return; timer=setTimeout(()=>{ if(q===Q&&view==="play"){ City.heights(.1); next(); } },700); }

/* ---- the end: fly over the city and watch the new ones come on ---- */
async function finish(early){ view="end"; clearTimeout(timer); Q=null; City.tap(null); City.clear(); City.lms(false); City.setLabels([]); const xp0=Learn.P.xp-Z.xp, perfect=!early&&Z.c===Z.q&&Z.q>4; let bonus=early?0:20+(perfect?30:0); Learn.P.xp+=bonus; Z.xp+=bonus;
  if(!early) Learn.finished(); Learn.save(); const z=Z, r0=Learn.rank(xp0), r1=Learn.rank(), ch=Learn.chapters().filter(c=>c.lit===c.ids.length&&c.ids.some(i=>z.lit.includes(i)));
  const n=z.lit.length, t=Learn.today(), tm=Learn.ORDER.filter(id=>Learn.lit(id)&&Learn.st(id).due===t+1).length, k=Learn.streakNow();
  topHome(); reglow(); for(const id of z.lit) City.setGlow(Learn.ITEMS[id].n,0,true); City.heights(1);
  show(`<h1>${n?`${plural(n,"new light")} on`:perfect?"Perfect session":early?"Session ended":"All refreshed"}</h1><p>${ch.length?`Chapter complete: ${esc(ch[0].t)}. `:""}${r1.i>r0.i?`You're now a ${r1.name}. `:""}${tm?`${tm} will be ready to refresh tomorrow.`:"Come back tomorrow to keep the lights on."}</p>
   <div class="nums"><div><b id="cx">0</b>points</div><div><b>${z.q?Math.round(100*z.c/z.q):0}%</b>right first time</div><div><b>${k}</b>day streak</div></div>${z.done.length?`<ul class="list">${z.done.sort((a,b)=>z.lit.includes(b)-z.lit.includes(a)).slice(0,8).map(id=>`<li class="${z.lit.includes(id)?"new":""}">${esc(Learn.ITEMS[id].n)}</li>`).join("")}</ul>`:""}
   <div class="row" style="margin-top:0"><button id="fin">Done</button><button class="go" id="again">Keep going</button></div>`);
  $("cx").textContent=z.xp; on("fin",()=>home()); on("again",()=>run(Learn.plan()));
  if(!City.REDUCED){ const a=performance.now(); const step=()=>{ const e=$("cx"); if(!e||view!=="end") return; const q=Math.min(1,(performance.now()-a)/900); e.textContent=Math.round(z.xp*q); if(q<1) requestAnimationFrame(step); }; step(); }
  insets(); City.drag("spin"); const wide=wideScreen(); City.fly(City.fit(City.hullPts(),wide?.3:.75,1.0,wide?30:-20),1800); setTimeout(()=>view==="end"&&City.spin(.05),1900); await wait(1500);
  let i=0; for(const id of z.lit){ if(view!=="end"){ break; } snd.lit(i++); await City.ignite(Learn.ITEMS[id].n,Learn.bright(id),700); } if(view!=="end"){ reglow(); return; }
  if(!early) snd.win(); if(r1.i>r0.i) pop(r1.name+"!"); else if(ch.length) pop("Chapter complete!"); }

document.addEventListener("keydown",e=>{ if(view==="play"&&Q&&!Q.done&&Q.stage==="pick"&&/^[1-4]$/.test(e.key)){ const b=panel.querySelector(`[data-i="${e.key-1}"]`); if(b) b.click(); } });
let rz=0; addEventListener("resize",()=>{ clearTimeout(rz); rz=setTimeout(()=>{ City.size(); insets(); if(view==="home") homeCam(0); else if(view==="play"&&viewPts&&document.activeElement!==$("name")) mapCam(viewPts[0],0,viewPts[1],viewPts[2]); },120); });

/* ---- opening: the city is lit, then the power goes ---- */
async function open(){
  try{ City.init($("cv"),$("labs")); }catch(e){ console.warn(e); $("load").textContent="This device can't show the 3D city. The finished app would show the flat map here instead."; return; }
  $("load").remove(); const P=Learn.P;
  if(P.seen||City.REDUCED||Learn.litCount()){ reglow(true); home(0); return; }
  view="intro"; for(const n of City.names) City.setGlow(n,1,true); for(const n in City.LMK) City.setGlow(n,1,true); insets(); const w=wideScreen();
  City.fly(City.fit(City.hullPts(),w?-.6:.2,1.08,w?30:-40),0); City.fly(City.fit(City.hullPts(),w?-.16:.62,w?.98:.92,w?30:-26),3600); await wait(2100);
  const order=City.names.slice().sort((a,b)=>City.S[b].box[0]-City.S[a].box[0]); for(let i=0;i<order.length;i++){ City.setGlow(order[i],0); if(i%14===0) await wait(60); } for(const n in City.LMK) City.setGlow(n,0); await wait(700); P.seen=true; Learn.save(); home(1200);
}
requestAnimationFrame(()=>setTimeout(open,30));
window.__preview={home,run,next,get Q(){return Q;},get Z(){return Z;},get view(){return view;},right};
}
