/* Screens, questions, sounds. Rule one: a right answer never makes anyone wait. */
{
const $=i=>document.getElementById(i), esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"), wait=ms=>new Promise(r=>setTimeout(r,ms));
const IC={x:'<path d="M6 6l12 12M18 6L6 18"/>',ok:'<circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.5l3 3 6-6.5"/>',mid:'<circle cx="12" cy="12" r="9.5"/><path d="M7 13c2-3 3.500-3 5-1s3 2 5-1"/>',bad:'<circle cx="12" cy="12" r="9.5"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7"/>',flame:'<path d="M12 3c1 4 6 5.500 6 11a6 6 0 0 1-12 0c0-2.500 1.500-4 2.500-5 .5 1.500 1 2 2 2.500C10.500 8.500 10.500 6 12 3z"/>',star:'<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>',rules:'<path d="M4 12h14M13 6l6 6-6 6"/>',list:'<path d="M5 7h14M5 12h14M5 17h9"/>',rep:'<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',zap:'<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',snd:'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',mute:'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 10l5 5M21 10l-5 5"/>',tick:'<path d="M5 12.5l5 5L19.500 7"/>',play:'<path d="M8 5l11 7-11 7z" fill="currentColor"/>'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const panel=$("panel"), topb=$("top"), coarse=matchMedia("(pointer:coarse)").matches;
const VARS=buildVariants(CITY.streets.map(s=>({key:s.n,kind:"s",names:[s.n].concat(s.n==="Bourke Street"?["Bourke Street Mall","Bourke St Mall"]:[])})).concat(CITY.lms.map(l=>({key:l.n,kind:"l",names:[l.n].concat(l.a)}))));
const right=(text,it)=>checkAnswer(text,it.n,VARS);
const plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;


/* ---- facts shown in Learn mode, and when a street you've named is tapped again ---- */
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
"Swanston Street":"Runs up the middle of the city: Federation Square, the Town Hall and the State Library are all along it.",
"Russell Street":"One street east of Swanston, between Swanston and Exhibition.",
"Exhibition Street":"The second-last cross street, just before Spring.",
"Spring Street":"The eastern edge of the grid. Parliament House is on it."};
const sh=s=>s.replace(/ Street$/,"").replace(/ Lane$/," Lane");
const and=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1];
function where(it){ if(it.lm) return `Near ${and(CITY.lms.find(l=>l.n===it.n).near)}.`; if(it.main) return FACT[it.n]; const s=City.S[it.n];
  return (s.t.length?`Runs off ${and(s.t.slice(0,3))}. `:"")+`It's in the block between ${sh(s.b[0])} and ${sh(s.b[1])}, from ${sh(s.b[2])} up to ${sh(s.b[3])}.`; }
const ONEWAY=new Set(ROADS.one.map(o=>o.n)), BLOCKED=new Set(ROADS.barriers.map(b=>b.n));
/* the road rules of one street, in words */
function ruleText(it){ if(it.lm||it.rule) return ""; const o=[]; if(it.main){ for(const r of RULE_ITEMS) if(r.n===it.n&&(r.t==="way"||(r.t==="tram"&&r.v)||(r.t==="out"&&!r.v))) o.push(r.why.split(". ")[0].replace(/\.$/,"")+"."); } else { if(ONEWAY.has(it.n)) o.push("One-way, in the direction of the arrows."); if(BLOCKED.has(it.n)) o.push("Bollards block part of it."); } return o.join(" "); }

/* ---- sound: made on the spot, off until switched on ---- */
let ac=null; const PENTA=[0,2,4,7,9,12,14,16,19,21,24];
function tone(semi,at,len,vol,type){ if(!Learn.P.snd) return; try{ ac=ac||new (window.AudioContext||window.webkitAudioContext)(); if(ac.state==="suspended")ac.resume(); const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+(at||0); o.type=type||"triangle"; o.frequency.value=330*Math.pow(2,semi/12); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol||.13,t+.012); g.gain.exponentialRampToValueAtTime(.0001,t+(len||.35)); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+(len||.35)+.05); }catch(e){} }
const snd={ok:c=>{const s=PENTA[Math.min(c,10)];tone(s,0,.25);tone(s+7,.09,.45);},mid:()=>tone(2,0,.35),bad:()=>{tone(-9,0,.35,.14,"sine");tone(-11,.12,.45,.14,"sine");},tap:()=>tone(12,0,.08,.05,"sine")};


/* ---- layout ---- */
let AZ=0, view="load", mode="", viewKey="";
const wideScreen=()=>$("app").clientWidth>=760, IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
// how much of the screen the phone keyboard is covering
function keyboard(){ if(!coarse||!document.activeElement||document.activeElement.id!=="name") return 0; const d=innerHeight-(window.visualViewport?visualViewport.height:innerHeight); return d>80?d:IOS?Math.round(innerHeight*.42):0; }
function insets(){ const wide=wideScreen(), open=!panel.classList.contains("hide"), up=panel.classList.contains("up"); City.ins.t=62+(open&&up&&!wide?panel.offsetHeight:0); City.ins.b=open&&!wide&&!up?panel.offsetHeight-10:Math.max(14,wide?0:keyboard()); City.ins.l=open&&wide?400:0; City.ins.r=0; }
function show(html,up){ panel.innerHTML=html; panel.classList.toggle("up",!!up); panel.classList.remove("hide"); panel.scrollTop=0; panel.classList.remove("in"); void panel.offsetWidth; panel.classList.add("in"); }
const on=(id,f)=>{ const e=$(id); if(e) e.onclick=f; };
function reglow(now){ for(const id of Learn.ORDER) City.setGlow(Learn.ITEMS[id].n,Learn.bright(id),now); }
function homeCam(ms){ insets(); City.drag("spin"); const wide=wideScreen(); City.fly(City.fit(City.hullPts(),wide?-.16:.62,wide?.98:.92,wide?30:-26),ms); clearTimeout(homeCam.t); homeCam.t=setTimeout(()=>{ if(view==="home") City.spin(.03); },(ms||0)+400); }
/* move the map only when the question needs a different view */
function look(key,[pts,pad,minD],ms){ insets(); City.drag("pan"); if(key===viewKey) return false; viewKey=key; look.last=[pts,pad,minD]; City.fly(City.fit(pts,AZ,.36,pad,minD),ms==null?300:ms); return true; }

/* ---- home ---- */
function topHome(){ const P=Learn.P; topb.innerHTML=`<b class="nm">Street Trainer</b><span class="stat" title="Days in a row">${ic("flame")}${Learn.streakNow()}</span><span class="stat" title="Points">${ic("star")}${P.xp.toLocaleString()}</span><button class="sq" id="snd" aria-label="${P.snd?"Turn sound off":"Turn sound on"}">${ic(P.snd?"snd":"mute")}</button>`;
  on("snd",()=>{ P.snd=!P.snd; Learn.save(); topHome(); snd.ok(2); }); }
const POOL={main:"Main streets",lane:"Laneways",lm:"Landmarks",rule:"Road rules",all:"Everything"}, HOW={type:"Type the name",tap:"Find it on the map"};
function home(ms){
  view="home"; mode=""; Q=null; viewKey=""; if(document.activeElement) document.activeElement.blur(); City.clear(); City.stretch(null); City.lms(false); City.rules(false); City.heights(1); City.untag(); City.setLabels([]); City.tap(null); reglow(); topHome();
  const c=Learn.count(), due=Learn.dueList().length, P=Learn.P;
  show(`<h1>${c.c?`${c.c} of ${c.all} known`:"Know the CBD"}</h1>${c.c||c.p||c.i?`<div class="meter" style="margin:8px 0 14px"><i style="width:${100*c.c/c.all}%"></i></div>`:"<p>18 main streets, 239 laneways, 26 landmarks and the road rules.</p>"}
   <div class="modes"><button class="go big" id="free">${ic("play")}<span>Free play<small>Tap any street and name it</small></span></button>
   <div class="split"><button class="big" id="test">${ic("zap")}<span>Test me<small>Non-stop questions</small></span></button><button class="set" id="set" aria-label="Change what you're tested on">${POOL[P.pool]}<br><span style="color:var(--ask)">Change</span></button></div>
   <button class="big" id="learn">${ic("rep")}<span>Learn<small>${due?`${due} to go over again`:"Shows new ones, then repeats them until they stick"}</small></span></button></div>
   <div class="foot"><button class="txt" id="res">Results</button><button class="txt" id="tools">Preview tools${Learn.demo?" (example)":""}</button></div>`);
  on("free",free); on("test",()=>test()); on("set",setup); on("learn",()=>learn()); on("res",results); on("tools",tools);
  homeCam(ms==null?700:ms);
}
const head=t=>`<div class="head"><h2>${t}</h2><button class="sq" id="back" aria-label="Close">${ic("x")}</button></div>`;
function setup(){ const P=Learn.P, chip=(k,v,cur)=>`<button data-k="${k}" aria-pressed="${k===cur}">${v}</button>`;
  show(head("Test me on")+`<div class="chips" id="pools">${Object.entries(POOL).map(([k,v])=>chip(k,v,P.pool)).join("")}</div>${P.pool==="rule"?"":`<h2>Answer by</h2><div class="chips" id="hows">${Object.entries(HOW).map(([k,v])=>chip(k,v,P.how)).join("")}</div>`}<button class="go big" id="go">${ic("zap")}Start</button>`);
  on("back",()=>home(300)); on("go",()=>test()); for(const [box,key] of [["pools","pool"],["hows","how"]]) if($(box)) $(box).onclick=e=>{ const b=e.target.closest("[data-k]"); if(b){ P[key]=b.dataset.k; Learn.save(); setup(); } }; }
function results(){ const c=Learn.count(), w=Learn.weak();
  show(head("Results")+`<div class="nums"><div><b style="color:var(--ok)">${c.c}</b>correct</div><div><b style="color:var(--mid)">${c.p}</b>needs practice</div><div><b style="color:var(--bad)">${c.i}</b>incorrect</div></div>`+
   Object.entries(Learn.GROUPS).map(([g,t])=>{ const k=Learn.count(g); return `<div class="ch"><b>${t}</b><span>${k.c} of ${k.all} known</span><div class="meter" style="display:flex"><i style="width:${100*k.c/k.all}%;background:var(--ok);border-radius:0"></i><i style="width:${100*k.p/k.all}%;background:var(--mid);border-radius:0"></i><i style="width:${100*k.i/k.all}%;background:var(--bad);border-radius:0"></i></div></div>`; }).join("")+
   (w.length?`<h2 style="margin-top:14px">To work on</h2><ul class="list">${w.slice(0,40).map(id=>`<li>${esc(Learn.ITEMS[id].n)}</li>`).join("")}</ul>${w.length>40?`<p class="dim">and ${w.length-40} more</p>`:""}`:"")+`<p class="dim" style="margin:12px 0 0">Based on your latest answer for each one. Best run of days: ${Learn.P.best}.</p>`); on("back",()=>home(300)); }
function tools(){ const b=(id,t,s)=>`<button id="${id}">${t}<small>${s}</small></button>`;
  show(head("Preview tools")+`<p>Only in this preview. See how the map looks later on, without changing your own progress.</p><div class="stack">${b("t-40","Main streets known","Plus some road rules, with a few to work on")}${b("t-170","Halfway","About half of everything")}${b("t-all","Everything known","Every street lit up")}${b("t-day","Jump ahead one day","Learn mode brings things back")}${Learn.demo?b("t-mine","Back to my own progress","Leaves the example"):b("t-reset","Start again","Clears your progress in this preview")}</div><p class="dim" style="margin:14px 0 0">Buildings: <a href="https://data.melbourne.vic.gov.au/explore/dataset/2023-building-footprints/" target="_blank" rel="noopener">City of Melbourne</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, simplified. Streets, road rules and map: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>.</p>`);
  on("back",()=>home(300)); const go=f=>()=>{ f(); home(500); };
  on("t-40",go(()=>Learn.stage(40))); on("t-170",go(()=>Learn.stage(170))); on("t-all",go(()=>Learn.stage(Learn.ORDER.length))); on("t-day",go(()=>Learn.ahead(1))); on("t-mine",go(Learn.mine));
  let sure=false; on("t-reset",()=>{ if(!sure){ sure=true; $("t-reset").innerHTML="Tap again to clear it<small>This can't be undone</small>"; return; } Learn.reset(); home(500); }); }

/* ---- playing: shared by all three modes ---- */
let Z=null, Q=null;
const GRID18=()=>City.hullPts();
function frameFor(it,wide){ if(it.lm) return [GRID18().concat(CITY.lms.map(l=>l.p)),12,0]; if(it.main) return [GRID18(),6,0]; const s=City.S[it.n], pts=[]; const need=wide?s.b:null; const [x0,y0,x1,y1]=s.box;
  if(need){ const i=City.S; const u=n=>{const c=i[n].pts;return c;}; const a=CITY.ang,ca=Math.cos(a),sa=Math.sin(a),U=p=>p[0]*ca+p[1]*sa,Vv=p=>-p[0]*sa+p[1]*ca,mean=(n,f)=>{const q=u(n);return q.reduce((t,p)=>t+f(p),0)/q.length;};
    const u0=mean(need[0],U)-25,u1=mean(need[1],U)+25,v0=mean("Flinders Street",Vv)-10,v1=mean("La Trobe Street",Vv)+30; for(const [p,q] of [[u0,v0],[u1,v0],[u1,v1],[u0,v1]]) pts.push([p*ca-q*sa,p*sa+q*ca]); return [pts,14,300]; }
  const m=130; return [[[x0-m,y0-m],[x1+m,y0-m],[x1+m,y1+m],[x0-m,y1+m]],10,420]; }
function nearest(g,mpp,px,filter){ let best=null,bd=1e9; const lim=px*mpp; for(const n in City.S){ if(filter&&!filter(n)) continue; const s=City.S[n]; for(const l of s.lines) for(let i=1;i<l.length;i++){ const [ax,ay]=l[i-1],dx=l[i][0]-ax,dy=l[i][1]-ay,t=Math.max(0,Math.min(1,((g[0]-ax)*dx+(g[1]-ay)*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(g[0]-ax-dx*t,g[1]-ay-dy*t); if(d<bd){bd=d;best=n;} } } return bd<=lim?best:null; }
const DOWN=()=>coarse&&!wideScreen();
function begin(m){ view="play"; mode=m; viewKey=""; clearTimeout(homeCam.t); City.spin(0); City.heights(.1); City.dim(m==="free"?.72:.5); City.clear(); City.setLabels([]); snd.tap();
  Z={c:0,p:0,i:0,combo:0,xp:0,miss:[],res:{},steps:null,k:0,worst:{},fresh:[],known:0}; hud(); }
function hud(){ const P=Learn.P; topb.innerHTML=`<button class="sq" id="quit" aria-label="Finish">${ic("x")}</button>${["c","p","i"].map((k,i)=>`<span class="pill ${k}" id="n-${k}" title="${["Correct","Needs practice","Incorrect"][i]}">${ic(["ok","mid","bad"][i])}<span>0</span></span>`).join("")}<span id="combo"></span><button id="rul" aria-pressed="${P.rules}">Road rules</button>`;
  on("quit",finish); on("rul",()=>{ P.rules=!P.rules; Learn.save(); $("rul").setAttribute("aria-pressed",P.rules); rulesOn(); if(mode==="free"&&!Q) idle(); if($("name")&&!coarse) $("name").focus(); }); }
// arrows and tracks are hidden while the question is about them
const rulesOn=()=>City.rules(view==="play"&&Learn.P.rules&&!(Q&&Q.it.rule&&!Q.done)||!!(Q&&Q.it.rule&&Q.done));
function count(res){ Z[res]++; const e=$("n-"+res); e.lastChild.textContent=Z[res]; e.classList.remove("hit"); void e.offsetWidth; e.classList.add("hit"); $("combo").textContent=Z.combo>2?`${Z.combo} in a row`:""; }
function floater(res,pts,it){ const f=document.createElement("div"); f.className="fl "+res; f.innerHTML=ic(res==="c"?"ok":res==="p"?"mid":"bad")+(pts?`<span>+${pts}</span>`:""); let x,y; const W=$("app").clientWidth,H=$("app").clientHeight; const L=City.LMK[it.n],S=City.S[it.n];
  if(it.rule){ const l=it.rule.l,m=l[l.length>>1]; [x,y]=City.project((m[1]-144.9631)*88180,(m[0]+37.8136)*110574,0); } else if(L) [x,y]=City.project(...L.l.p,0); else { const b=S.lines.reduce((a,b)=>b.length>a.length?b:a); [x,y]=City.project(...b[b.length>>1],0); }
  const I=City.ins; f.style.left=Math.max(I.l+10,Math.min(W-90,x-30))+"px"; f.style.top=Math.max(I.t+30,Math.min(H-I.b-50,y-50))+"px"; $("app").append(f); setTimeout(()=>f.remove(),900); }

/* Every answer ends here. Right: score, light, tick, straight on. Wrong: show the answer, then wait for Next or Enter. */
function answer(res,got){ const it=Q.it,id=Q.id,s=Q.s||{}; Q.done=true; City.tap(null); let pts=0;
  if(res==="c"){ Z.combo++; pts=10+Math.min(10,Z.combo-1); snd.ok(Z.combo-1); } else { Z.combo=0; if(res==="p"){ pts=4; snd.mid(); } else snd.bad(); if(!Z.miss.includes(it.n)) Z.miss.push(it.n); }
  Z.xp+=pts; Learn.P.xp+=pts; Z.res[id]=res; const was=Learn.bright(id); Learn.answered(id,res,mode==="learn"); if(mode==="learn") learned(id,res,s); count(res);
  City.clear(); City.setLabels([]); if(!it.rule){ const b=Learn.bright(id); if(res!=="i"&&b>was) City.ignite(it.n,b); else City.setGlow(it.n,b); }
  $("live").textContent=(res==="c"?"Correct, ":res==="p"?"Needs practice, ":"Incorrect, ")+it.n;
  floater(res,pts,it);
  if(res!=="i"){ if(it.rule) City.stretch(null); else { City.flash(it.n,"good",900); City.tag(it.n,"tag good",mode==="free"?1900:1100); } Q=null; return advance(); }
  Q.wait=true; Q.t=performance.now(); if(it.rule) City.stretch(it.rule.l,"sel"); else { City.mark(it.n,"sel"); if(got&&(City.S[got]||City.LMK[got])) City.mark(got,"bad"); City.setLabels([[it.n,"tag"]].concat(got&&(City.S[got]||City.LMK[got])?[[got,"tag bad"]]:[])); }
  rulesOn(); const why=it.rule?esc(it.rule.why):got&&Q.k==="find"?`You tapped ${esc(got)}.`:got?`You picked ${esc(got)}.`:"";
  if(mode==="free"){ const n=it.n; Q=null; idle(`It's ${n}`); return; }
  show(`<div class="res i" style="margin-bottom:10px">${ic("bad")}<div>${it.rule?"Not quite":esc(it.n)}<small>${why||"That one goes on your list to work on."}</small></div></div><button class="go" id="nx" style="width:100%">Next</button>`,DOWN()&&Q.k==="type"); on("nx",()=>{ Q=null; advance(); }); $("nx").focus({preventScroll:true});
  if(!it.rule&&!it.main&&!it.lm&&got&&City.S[got]) look("w"+id,[boxPts([it.n,got],90),10,420]); }
function boxPts(ns,m){ const o=[]; for(const n of ns){ const [a,b,c,d]=City.S[n].box; o.push([a-m,b-m],[c+m,b-m],[c+m,d+m],[a-m,d+m]); } return o; }
const advance=()=>mode==="free"?idle():mode==="test"?nextTest():nextLearn();

/* ---- typing: the box stays put from one question to the next, so the keyboard never closes ---- */
function typeBox(title,help){ if(!$("name")||!panel.classList.contains("typing")){ show(`<div class="askrow"><b id="ask"></b><button id="help"></button></div><div class="line"><input id="name" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" maxlength="60" placeholder="Type the name" aria-labelledby="ask"><button class="go" id="check" aria-label="Check">${ic("tick")}</button></div><div class="fb" id="fb"></div>`,true); panel.classList.add("typing");
    $("name").onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); submit(); } }; $("check").onpointerdown=e=>e.preventDefault(); on("check",submit); $("help").onpointerdown=e=>e.preventDefault(); on("help",assist); }
  $("ask").textContent=title; const n=$("name"); n.value=""; n.className=""; $("fb").innerHTML=""; $("help").textContent=help||"Hint"; $("help").classList.toggle("hide",!help); }
const focusBox=()=>{ const n=$("name"); if(n) n.focus({preventScroll:true}); };
const what=it=>it.lm?"landmark":it.main?"street":"laneway";
function askType(it){ Q.k="type"; Q.stage="type"; typeBox(`Name this ${what(it)}`,"Hint"); focusBox(); City.mark(it.n,"sel"); }
function submit(){ if(!Q||Q.done||(Q.stage!=="type"&&Q.stage!=="hint")){ if($("name")) $("name").value=""; return; } const n=$("name"), t=n.value.trim(); if(!t) return;
  if(right(t,Q.it)) return answer(Q.stage==="type"?"c":"p"); snd.bad(); n.classList.remove("no"); void n.offsetWidth; n.classList.add("no"); n.select(); Z.combo=0; $("combo").textContent=""; assist(); }
// first a hint, then four options
function assist(){ if(!Q||Q.done) return; if(Q.stage==="type"){ Q.stage="hint"; $("fb").innerHTML=`<div class="hint">${pattern(Q.it)}</div>`; $("help").textContent="Show options"; focusBox(); insets(); return; }
  if(Q.stage!=="hint") return; Q.stage="pick"; const o=options(Q.it); $("fb").innerHTML=optHtml(o); $("help").classList.add("hide"); if(coarse) $("name").blur(); insets(); wire(o,i=>o[i]===Q.it.n?answer("p"):answer("i",o[i])); }
const optHtml=o=>`<div class="opts">${o.map((n,i)=>`<button data-i="${i}">${esc(n)}</button>`).join("")}</div>`;
const wire=(o,f)=>panel.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{ if(Q&&!Q.done) f(+b.dataset.i); });
function options(it){ const near=(list,p)=>list.map(n=>[Math.hypot(...[0,1].map(k=>p(n)[k]-p(it.n)[k])),n]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]); let pool;
  if(it.lm){ const me=CITY.lms.find(l=>l.n===it.n); pool=near(CITY.lms.filter(l=>l.n!==it.n&&l.c===me.c).map(l=>l.n),n=>City.LMK[n].l.p); if(pool.length<3) pool=pool.concat(Learn.shuffle(CITY.lms.filter(l=>l.c!==me.c).map(l=>l.n))); }
  else { const mid=n=>{const b=City.S[n].box;return[(b[0]+b[2])/2,(b[1]+b[3])/2];}; const base=parseName(it.n).base; pool=near(City.names.filter(n=>n!==it.n&&!!City.S[n].m===it.main&&(it.main?CITY.ew.includes(n)===CITY.ew.includes(it.n):parseName(n).base!==base)),mid); }
  return Learn.shuffle([it.n,...Learn.shuffle(pool.slice(0,5)).slice(0,3)]); }
function pattern(it){ const full=/^(street|lane|place|alley|arcade|walk|court|parade|station|police|hospital|of|the|and|no\.?|building|house|market|gardens|centre)$/i; return it.n.split(" ").map((w,i)=>i&&full.test(w)?w:[...w].map((c,k)=>k&&/[a-z]/i.test(c)?"_":c).join("")).map(esc).join("&ensp;"); }

/* ---- choosing and finding ---- */
const plain=(h,up)=>{ panel.classList.remove("typing"); show(h,up); };
function askPick(it){ Q.k="pick"; Q.stage="pick"; const o=options(it); plain(`<h2>Name this ${what(it)}</h2>${optHtml(o)}`); City.mark(it.n,"sel"); wire(o,i=>answer(o[i]===it.n?"c":"i",o[i]===it.n?null:o[i])); }
function askRule(it){ Q.k="rule"; Q.stage="pick"; const r=it.rule; plain(`<h2>${esc(r.q)}</h2><div class="opts" ${r.opts.length>2?'style="grid-template-columns:1fr"':""}>${r.opts.map((n,i)=>`<button data-i="${i}">${esc(n)}</button>`).join("")}</div>`); City.stretch(r.l,"sel"); wire(r.opts,i=>answer(i===r.right?"c":"i")); }
function askFind(it){ Q.k="find"; Q.stage="find"; const lane=!it.main&&!it.lm; let sel=null; plain(`<h2 style="margin:0">Tap ${esc(it.n)}</h2><p id="fh" style="margin:4px 0 0">${lane?`Between ${sh(City.S[it.n].b[0])} and ${sh(City.S[it.n].b[1])}.`:it.lm?"Tap its marker.":"Tap it on the map."}</p><button class="go hide" id="this" style="width:100%;margin-top:10px"></button>`);
  if(lane) City.setLabels([[City.S[it.n].b[0],""],[City.S[it.n].b[1],""]]);
  const done=()=>{ if(Q&&!Q.done&&sel) answer(sel===it.n?"c":"i",sel===it.n?null:sel); }, q=Q;
  City.tap((g,mpp,xy)=>{ if(Q!==q||Q.done) return; const r=it.lm?nearLm(xy,46):near2(g,mpp,34,k=>it.main?City.S[k].m:!City.S[k].m); if(!r) return; if(sel) City.mark(sel,""); sel=r.n; City.mark(sel,"sel"); if(!coarse||r.gap>20) return done();
    snd.tap(); const b=$("this"); b.textContent="Yes, that one"; b.classList.remove("hide"); b.onclick=done; insets(); }); }   // on a crowded phone map, check the tap hit the right one
function nearLm(xy,px){ const d=[]; for(const k in City.LMK){ const p=City.project(...City.LMK[k].l.p,6*City.mpp()); d.push([Math.hypot(p[0]-xy[0],p[1]-xy[1]),k]); } d.sort((a,b)=>a[0]-b[0]); return d[0][0]<px?{n:d[0][1],d:d[0][0],gap:d[1][0]-d[0][0]}:null; }
function near2(g,mpp,px,filter){ const a=nearest(g,mpp,px,filter); if(!a) return null; const D=n=>{ let b=1e9; for(const l of City.S[n].lines) for(let i=1;i<l.length;i++){ const [ax,ay]=l[i-1],dx=l[i][0]-ax,dy=l[i][1]-ay,t=Math.max(0,Math.min(1,((g[0]-ax)*dx+(g[1]-ay)*dy)/(dx*dx+dy*dy||1))); b=Math.min(b,Math.hypot(g[0]-ax-dx*t,g[1]-ay-dy*t)); } return b; };
  const b=nearest(g,mpp,1e4,k=>k!==a&&(!filter||filter(k))); return {n:a,d:D(a)/mpp,gap:b?(D(b)-D(a))/mpp:99}; }
/* put the map where this question needs it */
function aim(it,find){ if(it.rule){ const p=it.rule.l.map(c=>[(c[1]-144.9631)*88180,(c[0]+37.8136)*110574]); let len=0; for(let i=1;i<p.length;i++)len+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]); if(len>420) return look("grid",[GRID18(),6,0]); const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),m=230; return look("r"+it.n,[[[Math.min(...xs)-m,Math.min(...ys)-m],[Math.max(...xs)+m,Math.max(...ys)+m]],10,420]); }
  const f=frameFor(it,find); if(it.main||it.lm){ if(!look(it.lm?"lm":"grid",f)) City.seen(it.n); } else look(find?"c"+City.S[it.n].b[0]:"s"+it.n,f); }
function context(it){ if(it.main||it.lm||it.rule) return []; return [...new Set(City.S[it.n].b)].map(n=>[n,""]); }

/* ---- free play: tap anything, name it ---- */
const LEG=`<div class="leg"><span><svg viewBox="0 0 26 14"><path d="M9 2l7 5-7 5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>One-way</span><span><svg viewBox="0 0 26 14"><path d="M0 4h26M0 10h26M4 1v12M10 1v12M16 1v12M22 1v12" stroke="#b18fff" stroke-width="1.6"/></svg>Tram tracks</span><span><svg viewBox="0 0 26 14"><circle cx="13" cy="7" r="6.6" fill="#dc2626"/><path d="M9.5 7h7" stroke="#fff" stroke-width="2.4"/></svg>Physically blocked</span></div>`;
function free(){ begin("free"); City.lms(true); for(const id in Learn.ITEMS) if(!Learn.ITEMS[id].rule) City.setGlow(Learn.ITEMS[id].n,Learn.bright(id)); idle(); look("free",[GRID18(),6,0],600); City.tap(freeTap); }
function idle(msg,sub){ rulesOn(); City.tap(freeTap); const open=$("name")&&panel.classList.contains("typing");
  // the box stays open (and the phone keyboard with it) while you move from street to street
  if(open){ typeBox(msg||"Tap the next one",""); if(sub) $("fb").innerHTML=`<p style="margin:0">${esc(sub)}</p>`; }
  else plain(`<b>${esc(msg||"Tap a street or a marker to name it")}</b><p style="margin:3px 0 ${Learn.P.rules?8:0}px">${esc(sub||"Zoom in for the laneways.")}</p>${Learn.P.rules?LEG:""}`,true);
  insets(); }
function freeTap(g,mpp,xy){ const lm=nearLm(xy,24), r=near2(g,mpp,coarse?30:18,k=>City.S[k].m||mpp<1.9); let n=null; if(lm&&(!r||lm.d<r.d+8)) n="l:"+lm.n; else if(r) n="s:"+r.n; if(!n) return; const it=Learn.ITEMS[n];
  if(Q&&Q.id===n){ focusBox(); return; } City.clear(); City.setLabels([]);
  if(Z.res[n]==="c"){ Q=null; City.tag(it.n,"tag good",2600); idle(it.n,[it.lm?where(it):"",ruleText(it)].filter(Boolean).join(" ")||where(it)); snd.tap(); return; }   // already named: show what we know about it
  Q={id:n,it}; askType(it); insets(); City.seen(it.n); }

/* ---- test me: one after another until you stop ---- */
function test(){ begin("test"); nextTest(); }
function nextTest(){ const P=Learn.P,id=Learn.pickNext(P.pool,P.how), it=Learn.ITEMS[id]; Q={id,it}; City.lms(!!it.lm,!!it.lm); const find=!it.rule&&P.how==="tap"; if(it.rule) askRule(it); else if(find) askFind(it); else { askType(it); City.setLabels(context(it)); } rulesOn(); aim(it,find); }

/* ---- learn: shows new ones, tests them, and brings them back on later days ---- */
function learn(){ const pl=Learn.plan(); begin("learn"); Z.steps=pl.steps; nextLearn(); }
const later=id=>Z.steps.slice(Z.k).some(s=>s.id===id);
function nextLearn(){ if(Z.k>=Z.steps.length) return finish(); const s=Z.steps[Z.k++], it=Learn.ITEMS[s.id]; Q={id:s.id,it,s}; City.lms(!!it.lm,!!it.lm); City.stretch(null);
  if(s.k==="teach") teach(it); else if(it.rule) askRule(it); else if(s.k==="find") askFind(it); else if(s.k==="pick"){ askPick(it); City.setLabels(context(it)); } else { askType(it); City.setLabels(context(it)); } rulesOn(); aim(it,s.k==="find"); }
function teach(it){ Q.stage="teach"; const s=Q.s; if(it.rule){ Q.done=true; plain(`<p style="margin:0">New road rule</p><h2 style="margin:4px 0 12px">${esc(it.rule.why)}</h2><button class="go" id="got" style="width:100%">Got it</button>`); City.stretch(it.rule.l,"sel"); }
  else { const rt=ruleText(it); plain(`<div class="sign">${esc(it.n)}</div><p>${esc(where(it))}${rt?` ${esc(rt)}`:""}</p><div class="row"><button id="know">I know this one</button><button class="go" id="got">Got it</button></div>`); City.mark(it.n,"sel"); City.setLabels([[it.n,"tag"],...context(it)]);
    on("know",()=>{ Z.steps=Z.steps.filter((x,i)=>i<Z.k||x.id!==s.id); Z.steps.splice(Z.k,0,{k:"type",id:s.id,nw:true,knew:true}); City.clear(); nextLearn(); }); }
  on("got",()=>{ City.clear(); nextLearn(); }); if(!coarse) $("got").focus({preventScroll:true}); }
function learned(id,res,s){ const W="cpi"; Z.worst[id]=W[Math.max(W.indexOf(res),W.indexOf(Z.worst[id]||"c"))]; const it=Q.it;
  if(res==="i"&&Z.steps.filter(x=>x.id===id&&x.again).length<2) Z.steps.splice(Math.min(Z.steps.length,Z.k+2),0,{k:it.rule?"rule":it.lm||it.main?"pick":s.k==="find"?"pick":"find",id,nw:s.nw,again:true});
  if(s.knew&&res==="c"&&Z.known<9){ Z.known++; const inS=new Set(Z.steps.map(x=>x.id)); const nx=Learn.fresh().find(x=>!inS.has(x)&&x!==id); if(nx){ const r=Learn.ITEMS[nx].rule; Z.steps.push({k:"teach",id:nx},...(r?["rule"]:["pick","find","type"]).map(k=>({k,id:nx,nw:true}))); } }
  if(s.knew&&res!=="c") Z.steps.splice(Math.min(Z.steps.length,Z.k+1),0,{k:"teach",id},{k:"find",id,nw:true},{k:"type",id,nw:true});
  if(!later(id)){ const t=Learn.taught(id); Learn.settle(id,Z.worst[id],!!s.nw&&!t,s.knew); if(!t) Z.fresh.push(id); } }

/* ---- finish: just the score ---- */
function finish(){ const z=Z, tot=z.c+z.p+z.i; Q=null; if(!tot) return home(400); const m=mode; view="end"; if(document.activeElement) document.activeElement.blur(); Learn.flush(); City.tap(null); City.clear(); City.stretch(null); City.untag(); City.setLabels([]); City.lms(false); City.rules(false); City.heights(1); topHome(); panel.classList.remove("typing");
  const t=Learn.today(), tm=Learn.ORDER.filter(id=>Learn.taught(id)&&Learn.st(id).due===t+1).length;
  show(`<h1>${z.c} of ${tot} right first time</h1><p>${z.xp} points.${m==="learn"&&tm?` ${tm} to go over again tomorrow.`:""}</p><div class="nums"><div><b style="color:var(--ok)">${z.c}</b>correct</div><div><b style="color:var(--mid)">${z.p}</b>needs practice</div><div><b style="color:var(--bad)">${z.i}</b>incorrect</div></div>${z.miss.length?`<h2>To work on</h2><ul class="list">${z.miss.slice(0,12).map(n=>`<li>${esc(n)}</li>`).join("")}</ul>`:""}<div class="row" style="margin-top:0"><button id="fin">Home</button><button class="go" id="again">${m==="learn"?"Learn more":"Go again"}</button></div>`);
  on("fin",()=>home(300)); on("again",()=>m==="free"?free():m==="test"?test():learn()); insets(); City.drag("spin"); const w=wideScreen(); City.fly(City.fit(City.hullPts(),w?-.16:.62,w?.98:.92,w?30:-26),600); $("again").focus({preventScroll:true}); }

document.addEventListener("keydown",e=>{ if(view!=="play") return; if(e.key==="Escape"){ finish(); return; }
  if(Q&&!Q.done&&Q.stage==="pick"&&/^[1-4]$/.test(e.key)){ const b=panel.querySelector(`[data-i="${e.key-1}"]`); if(b){ e.preventDefault(); b.click(); } } });
let rz=0; const refit=()=>{ clearTimeout(rz); rz=setTimeout(()=>{ City.size(); insets(); if(view==="home") homeCam(0); else if(view==="play"){ if(mode==="free"){ if(Q) City.seen(Q.it.n); } else if(look.last) City.fly(City.fit(look.last[0],AZ,.36,look.last[1],look.last[2]),180); } },90); };
addEventListener("resize",refit); if(window.visualViewport) visualViewport.addEventListener("resize",refit);
// iPhones scroll the page to the box when the keyboard opens; everything is already in view, so put it back
addEventListener("scroll",()=>scrollTo(0,0));

requestAnimationFrame(()=>setTimeout(()=>{ try{ City.init($("cv"),$("labs")); }catch(e){ console.warn(e); $("load").textContent="This device can't show the 3D map. The finished app would show the flat map here instead."; return; } $("load").remove(); reglow(true); home(0); },30));
window.__preview={home,get Q(){return Q;},get Z(){return Z;},get view(){return view;},get mode(){return mode;},right};
}
