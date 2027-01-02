/* Screens, questions, sounds. Rule one: a right answer never makes anyone wait. */
{
const $=i=>document.getElementById(i), esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"), wait=ms=>new Promise(r=>setTimeout(r,ms));
const IC={grid:'<path d="M4 9h16M4 15h16M9 4v16M15 4v16"/>',tram:'<rect x="6" y="4" width="12" height="13" rx="3"/><path d="M6 11h12M9 20l1.500-3M15 20l-1.500-3M10 4l2-2 2 2"/>',pin:'<path d="M12 21s7-6.300 7-11.500A7 7 0 0 0 5 9.500C5 14.700 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.300"/>',hash:'<path d="M9.500 4l-2 16M16.500 4l-2 16M4.500 9.500h16M3.500 14.500h16"/>',lane:'<path d="M5 4v16M19 4v16M12 5v3M12 11v3M12 17v3"/>',lock:'<rect x="5.500" y="11" width="13" height="9" rx="2"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',clock:'<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 2.500h5"/>',shield:'<path d="M12 3l7.500 3v5.500c0 4.500-3 7.800-7.500 9.500-4.500-1.700-7.500-5-7.500-9.500V6z"/>',up:'<path d="M6 13l6-6 6 6M6 19l6-6 6 6"/>',del:'<path d="M8 6h12v12H8l-5-6zM11.500 9.500l5 5M16.500 9.500l-5 5"/>',down:'<path d="M6 9l6 6 6-6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',ok:'<circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.5l3 3 6-6.5"/>',mid:'<circle cx="12" cy="12" r="9.5"/><path d="M7 13c2-3 3.500-3 5-1s3 2 5-1"/>',bad:'<circle cx="12" cy="12" r="9.5"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7"/>',flame:'<path d="M12 3c1 4 6 5.500 6 11a6 6 0 0 1-12 0c0-2.500 1.500-4 2.500-5 .5 1.500 1 2 2 2.500C10.500 8.500 10.500 6 12 3z"/>',star:'<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>',rules:'<path d="M4 12h14M13 6l6 6-6 6"/>',list:'<path d="M5 7h14M5 12h14M5 17h9"/>',rep:'<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',zap:'<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',snd:'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',mute:'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 10l5 5M21 10l-5 5"/>',tick:'<path d="M5 12.5l5 5L19.500 7"/>',play:'<path d="M8 5l11 7-11 7z" fill="currentColor"/>'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const panel=$("panel"), topb=$("top"), coarse=matchMedia("(pointer:coarse)").matches;
const VARS=buildVariants(CITY.streets.map(s=>({key:s.n,kind:"s",names:[s.n].concat(s.n==="Bourke Street"?["Bourke Street Mall","Bourke St Mall"]:[])})).concat(CITY.lms.map(l=>({key:l.n,kind:"l",names:[l.n].concat(l.a)}))));
// train stations: the name without "Station" is enough (Flagstaff, Parliament, Melbourne Central), or just its first word, like the streets
const TRAINS=new Set(CITY.lms.filter(l=>l.c==="transport").map(l=>l.n));
function station(text,n){ const cut=s=>wordsOf(s).filter(w=>w!=="station"&&w!=="stn"), a=cut(text), b=cut(n), like=(x,y)=>x===y||lev(x,y)<=tol(y.length); if(!a.length) return false;
  return like(a.join(" "),b.join(" "))||(a.length===1&&b[0]!=="melbourne"&&like(a[0],b[0])); }
const right=(text,it)=>checkAnswer(text,it.n,VARS)||(!!it.lm&&TRAINS.has(it.n)&&station(text,it.n));
const plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;


/* ---- facts shown in Learn mode, and when a street you've named is tapped again ---- */
// *stars* go round the one thing that sets a street apart, shown in bold (Jack). Only where there is one: bold everywhere means nothing
const FACT={
"Flinders Street":"The southern edge of the grid, beside the railway and the river. *Flinders Street Station* sits on it.",
"Collins Street":"The second big street up from the river. Going north, the big ones run Flinders, Collins, Bourke, Lonsdale, La Trobe.",
"Bourke Street":"The middle one of the five big streets. *The Mall* is on it, and Parliament House faces its eastern end.",
"Lonsdale Street":"One big street north of Bourke. *Emporium and QV* are both on it.",
"La Trobe Street":"*The northern edge* of the main grid.",
"Flinders Lane":"Sits just north of Flinders Street. Every little street is just north of the big one it's named after.",
"Little Collins Street":"Just north of Collins Street, before you reach Bourke.",
"Little Bourke Street":"Just north of Bourke Street. *Chinatown* is along it.",
"Little Lonsdale Street":"Just north of Lonsdale Street, and the last one before La Trobe.",
"Spencer Street":"The western edge of the grid. *Southern Cross Station* is on it.",
"King Street":"One street in from Spencer. Remember the two royal couples from west to east: *King William, Queen Elizabeth*.",
"William Street":"The second half of King William. *Flagstaff Gardens* is at its northern end.",
"Queen Street":"The first half of Queen Elizabeth, one street east of William.",
"Elizabeth Street":"The second half of Queen Elizabeth. It starts at Flinders Street Station and heads north.",
"Swanston Street":"Runs up the middle of the city: *Federation Square, the Town Hall and the State Library* are all along it.",
"Russell Street":"One street east of Swanston, between Swanston and Exhibition.",
"Exhibition Street":"The second-last cross street, just before Spring.",
"Spring Street":"The eastern edge of the grid. *Parliament House* is on it."};
const rich=s=>esc(s).replace(/\*([^*]+)\*/g,"<b>$1</b>");
const sh=s=>s.replace(/ Street$/,"").replace(/ Lane$/," Lane");
const and=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1];
function where(it){ if(it.lm) return `Near ${and(CITY.lms.find(l=>l.n===it.n).near)}.`; if(it.main) return FACT[it.n]; return ""; }   // laneways say nothing about where they are: the map shows that (Jack)
// the one-line story of a laneway, where there is one. blank: hide the name, for when the name is the question
const story=(it,blank)=>{ let s=!it.lm&&!it.rule&&!it.num&&STORIES[it.n]||""; if(s&&blank) for(const w of it.n.split(" ")) if(!/^(street|lane|place|alley|the|avenue|court|arcade)$/i.test(w)) s=s.replace(new RegExp(w.replace(/s$/,"").replace(/[^a-z]/gi,".")+"('?s)?","gi"),"_____"); return s; };
const storyHtml=(it,blank)=>{ const s=story(it,blank); return s?`<span class="story">${rich(s)}</span>`:""; };
/* after a right answer the story floats over the map while the next question is already up. Taps go straight through it */
function tale(it){ const o=$("tale"); if(o&&o.className) return; if(o) o.remove(); const s=story(it); if(!s||(Z&&Z.quiz)) return; const d=document.createElement("div"); d.id="tale"; d.innerHTML=`<b>${esc(it.n)}</b><br><span class="story">${rich(s)}</span>`; $("app").append(d); const place=()=>{ if(!d.isConnected) return; const w=wideScreen(); d.style.left=(w?($("app").clientWidth-d.offsetWidth)/2:14)+"px"; d.style.top=City.ins.t+8+"px"; }; place(); setTimeout(place,60); setTimeout(()=>d.remove(),5500); }
const ONEWAY=new Set(ROADS.one.map(o=>o.n)), BLOCKED=new Set(ROADS.barriers.map(b=>b.n));
/* the road rules of one street, in words */
function ruleText(it){ if(it.lm||it.rule) return ""; const o=[]; if(it.main){ for(const r of RULE_ITEMS) if(r.n===it.n&&lv()>=(r.t==="tram"?2:4)&&(r.t==="way"||(r.t==="tram"&&r.v)||(r.t==="out"&&!r.v))) o.push(r.why.split(". ")[0].replace(/\.$/,"")+"."); } else { if(ONEWAY.has(it.n)) o.push("One-way, in the direction of the arrows."); if(BLOCKED.has(it.n)) o.push("Bollards block part of it."); } return o.join(" "); }

/* ---- sound: made on the spot, off until switched on ---- */
let ac=null; const PENTA=[0,2,4,7,9,12,14,16,19,21,24];
function tone(semi,at,len,vol,type){ if(!Learn.P.snd) return; try{ ac=ac||new (window.AudioContext||window.webkitAudioContext)(); if(ac.state==="suspended")ac.resume(); const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+(at||0); o.type=type||"triangle"; o.frequency.value=330*Math.pow(2,semi/12); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol||.13,t+.012); g.gain.exponentialRampToValueAtTime(.0001,t+(len||.35)); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+(len||.35)+.05); }catch(e){} }
const snd={win:()=>[0,4,7,12].forEach((s,i)=>tone(s,i*.09,.8,.1)),ok:c=>{const s=PENTA[Math.min(c,10)];tone(s+24,0,.05,.05,"sine");tone(s,0,.25);tone(s+7,.09,.45);},mid:()=>tone(2,0,.35),bad:()=>{tone(-9,0,.35,.14,"sine");tone(-11,.12,.45,.14,"sine");},tap:()=>tone(12,0,.08,.05,"sine")};


/* ---- layout ---- */
let view="load", mode="", viewKey="";
const wideScreen=()=>$("app").clientWidth>=760;
function insets(){ const wide=wideScreen(), open=!panel.classList.contains("hide"), up=panel.classList.contains("up"); City.ins.t=78+(open&&up&&!wide?panel.offsetHeight:0); City.ins.b=open&&!wide&&!up?panel.offsetHeight-10:14; City.ins.l=open&&wide?400:0; City.ins.r=0; }
function show(html,up){ panel.innerHTML=html; panel.classList.toggle("up",!!up); panel.classList.remove("hide"); panel.scrollTop=0; panel.classList.remove("in"); void panel.offsetWidth; panel.classList.add("in"); }
const on=(id,f)=>{ const e=$(id); if(e) e.onclick=f; };
function reglow(now){ for(const id of Learn.ORDER) if(!Learn.ITEMS[id].rule&&!Learn.ITEMS[id].num) City.setGlow(Learn.ITEMS[id].n,Learn.known(id)?1:0,now); }   // home: green = known, nothing else
function blankMap(){ for(const n in City.S) City.setGlow(n,0); for(const n in City.LMK) City.setGlow(n,0); }   // every round starts plain; colour only marks what was answered in it
function homeCam(ms){ insets(); City.drag("spin"); const wide=wideScreen(); City.fly(City.fit(City.hullPts(),wide?-.16:.62,wide?.98:.92,wide?30:-26),ms); clearTimeout(homeCam.t); homeCam.t=setTimeout(()=>{ if(view==="home") City.spin(.03); },(ms||0)+400); }
const FLAT=.42;
/* move the map only when the question needs a different view */
function look(key,[pts,pad,minD],ms){ insets(); if(begin.turn){ begin.turn=false; insets(); viewKey=look.k=key; look.last=[pts,pad,minD]; City.drag("pan"); City.fly(City.fit(pts,0,FLAT,pad,minD),ms||450); return true; } /* each round starts north-up */ City.drag("pan"); if(key===viewKey) return false; viewKey=key; look.last=[pts,pad,minD]; const c=City.cur(); City.fly(City.fit(pts,c.az,c.p,pad,minD),ms==null?320:ms,City.runs().length?230:0); return true; }   // keeps whatever way the person has turned the map

/* ---- home ---- */
function topHome(){ const P=Learn.P; topb.classList.remove("hot"); topb.innerHTML=`<b class="nm">Street Trainer</b><span class="stat" title="Days in a row">${ic("flame")}${Learn.streakNow()}</span><span class="stat" title="Points">${ic("star")}${P.xp.toLocaleString()}</span><button class="sq" id="snd" aria-label="${P.snd?"Turn sound off":"Turn sound on"}">${ic(P.snd?"snd":"mute")}</button>`;
  on("snd",()=>{ P.snd=!P.snd; Learn.save(); topHome(); snd.ok(2); }); }
const POOL={main:"Main streets",lane:"Laneways",lm:"Landmarks",num:"Street numbers",rule:"Road rules",all:"Everything"}, HOW={type:"Type the name",tap:"Find it on the map"};
const lv=()=>Math.max(1,Learn.P.lv), NEEDS={main:1,rule:2,lm:3,all:4,num:5,lane:6}, poolLabel=k=>k==="rule"&&lv()<4?"Tram tracks":k==="all"&&lv()<7?"Everything unlocked":POOL[k];
/* never leave a locked choice selected */
function clampPool(){ const P=Learn.P; if(NEEDS[P.pool]>lv()) P.pool="main"; if(lv()<7) P.lanes="fame"; }
const HUE=["#2f7bd9","#7a5ad6","#c2498f","#d0532f","#c98a12","#1f9a6b","#0e7f9c"];
const badge=(n,size,off)=>`<span class="bdg${off?" off":""}" style="--h:${HUE[n-1]};--z:${size||52}px"><svg viewBox="0 0 60 66" aria-hidden="true"><path class="o" d="M30 2l26 15v32L30 64 4 49V17z"/><path class="n" d="M30 8l21 12v26L30 58 9 46V20z"/></svg>${ic(off?"lock":Learn.LEVELS[n-1].ic)}</span>`;
const xpPct=()=>lv()>=Learn.TOP?100:100*Learn.P.lx/Learn.need();
const nextUp=()=>{ const L=Learn.LEVELS[lv()]; return L?`Next: ${L.n}`:"Everything is unlocked"; };
const xpLine=()=>lv()>=Learn.TOP?`${Learn.P.xp.toLocaleString()} XP`:`${Learn.P.lx} / ${Learn.need()} XP`;
/* the ring in the top bar fills with every answer */
function ring(hit){ const e=$("ring"); if(!e) return; e.innerHTML=`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16.500"/><circle class="f" cx="20" cy="20" r="16.500" style="stroke:${HUE[lv()-1]}" pathLength="100" stroke-dasharray="${xpPct()} 100"/></svg><b>${lv()}</b>`; e.title=`Level ${lv()}, ${xpLine()}`; if(hit){ e.classList.remove("hit"); void e.offsetWidth; e.classList.add("hit"); } }
/* a level reached in the middle of a round: say so without stopping anything. The big moment comes when the round ends */
function toastLevel(n){ const o=$("tale"); if(o) o.remove(); const d=document.createElement("div"); d.id="tale"; d.className="lvt"; d.innerHTML=`${badge(n,40)}<div><b>Level ${n}</b><br>${Learn.LEVELS[n-1].n} unlocked</div>`; $("app").append(d); d.style.left=(wideScreen()?($("app").clientWidth-d.offsetWidth)/2:14)+"px"; d.style.top=City.ins.t+8+"px"; setTimeout(()=>d.remove(),5500); snd.win(); }
/* the big moment */
function celebrate(n,start){ Learn.P.pool=["main","rule","lm","rule","num","lane","lane"][n-1]; if(n===7) Learn.P.lanes="all"; Learn.P.len=10; Learn.save();   /* Test me moves on to the new topic */
  const L=Learn.LEVELS[n-1], o=$("up"); if(o) o.remove(); const d=document.createElement("div"); d.id="up"; d.setAttribute("role","dialog"); d.setAttribute("aria-label",`Level ${n}`); const bits=Array.from({length:28},(_,i)=>{ const a=i/28*6.283+.2*Math.sin(i*7), r=130+90*Math.abs(Math.sin(i*3.700)); return `<i style="--x:${(Math.cos(a)*r).toFixed(0)}px;--y:${(Math.sin(a)*r).toFixed(0)}px;--r:${i*47%360}deg;background:${HUE[i%7]};animation-delay:${.16+i%5*.02}s"></i>`; }).join("");
  const got=start?Learn.LEVELS.slice(0,n):[L]; d.innerHTML=`<div class="card"><div class="med">${bits}<u style="--h:${HUE[n-1]}"></u>${badge(n,118)}</div><h2>${start?`You start at level ${n}`:`Level ${n}`}</h2><p>${start?"Based on your 20 answers. Unlocked:":"Unlocked:"}</p><div class="got">${got.map((x,i)=>`<div>${badge(start?i+1:n,30)}<span><b>${x.n}</b><small>${x.play}</small></span></div>`).slice(-4).join("")}</div>${start&&n>4?`<p class="dim" style="margin:-4px 0 12px">and everything before them</p>`:""}<button class="go" id="onw" style="width:100%">Continue</button></div>`; $("app").append(d); const shut=()=>d.remove(); d.onclick=e=>{ if(e.target===d) shut(); }; $("onw").onclick=shut; $("onw").focus({preventScroll:true}); snd.win(); }
const lvCard=()=>`<button id="lvl" class="lvl" aria-label="See all levels">${badge(lv(),56)}<span><small>Level ${lv()}</small><b>${Learn.LEVELS[lv()-1].n}</b><span class="meter"><i style="width:${xpPct()}%;background:${HUE[lv()-1]}"></i></span><small class="xr"><span>${nextUp()}</span><span>${xpLine()}</span></small></span></button>`;
function levels(){ const P=Learn.P; show(head("Levels")+`<p>Right answers earn XP. Each level takes more than the last. Or pass the level test with ${Learn.LPASS} out of ${Learn.LT} to move up straight away.${lv()>1?" It includes a few questions from earlier levels.":""}</p><div class="lvs">${Learn.LEVELS.map((L,i)=>{ const n=i+1, on=n<=lv(), cur=n===lv(); return `<div class="${on?"":"no"}${cur?" cur":""}">${badge(n,46,!on)}<span><b>${n}. ${L.n}</b><small>${L.play}</small>${cur&&n<Learn.TOP?`<span class="meter"><i style="width:${xpPct()}%;background:${HUE[i]}"></i></span>`:""}</span><em>${cur&&n<Learn.TOP?xpLine():on?ic("tick"):`${Learn.NEED[n-2].toLocaleString()} XP`}</em></div>`; }).join("")}</div>${lv()<Learn.TOP?`<button class="go" id="ltest" style="width:100%">Take the level ${lv()} test</button>`:""}`); on("back",()=>home(300)); on("ltest",levelTest); }
function home(ms){ FX.stop(true); const tl=$("tale"); if(tl) tl.remove(); clampPool();
  view="home"; mode=""; Q=null; viewKey=""; if(document.activeElement) document.activeElement.blur(); City.clear(); City.stretch(null); City.lms(false); City.rules(false); City.heights(1); City.untag(); City.setLabels([]); City.tap(null); City.area(null); $("north").classList.add("hide"); reglow(); topHome();
  const c=Learn.count(), P=Learn.P, taughtAny=()=>Learn.ORDER.some(Learn.taught);
  if(!P.quiz.length){ show(`<h1>Find your level</h1><ol class="steps"><li><b>Answer ${Learn.QN} questions first</b>Main streets, laneways, landmarks, street numbers and road rules. One go at each, no hints. If you don't know, just say so.</li><li><b>Get your starting level</b>Each level unlocks more of the city. Right answers move you up.</li><li><b>See how far you've come</b>Take the same kind of quiz again later and compare it with today's score.</li></ol><button class="go big" id="quiz" style="width:100%">${ic("play")}Start the ${Learn.QN} questions</button><div class="foot"><button class="txt" id="tools">Preview tools</button></div>`); on("quiz",quiz); on("tools",tools); homeCam(ms==null?700:ms); return; }
  show(`${lvCard()}
   <div class="modes"><button class="go big" id="learn">${ic("play")}<span>Learn<small>${taughtAny()?"New streets mixed with ones you've seen":"Start learning the streets"}</small></span></button>
   <div class="split"><button class="big" id="test">${ic("zap")}<span>Test me<em>${testName()}</em><small>${plural(testLen(),"question")}</small></span></button><button class="set" id="set" aria-label="Change what you're tested on"><span style="color:var(--ask)">Change</span></button></div>
   <button class="big" id="free">${ic("pin")}<span>Free play<small>Tap any street and name it</small></span></button></div>
   ${Learn.quizDue()?`<button class="big" id="quiz" style="width:100%;margin-top:8px;justify-content:flex-start;text-align:left">${ic("star")}<span>Check your progress<small>${Learn.QN} questions. Last time you got ${P.quiz[P.quiz.length-1].s}</small></span></button>`:""}
   <div class="foot"><button class="txt" id="res">Results</button><button class="txt" id="tools">Preview tools${Learn.demo?" (example)":""}</button></div>`);
  on("free",free); on("quiz",quiz); on("test",()=>test()); on("set",setup); on("learn",learn); on("lvl",levels); on("res",results); on("tools",tools);
  homeCam(ms==null?700:ms);
}
const head=t=>`<div class="head"><h2>${t}</h2><button class="sq" id="back" aria-label="Close">${ic("x")}</button></div>`;
const secs=CITY.ns.slice(0,-1).map((n,i)=>[n,`${sh(n)} to ${sh(CITY.ns[i+1])}`]);
const poolSize=()=>Learn.P.pool==="all"?1e3:Learn.inPool(Learn.P.pool,Learn.P.lanes).length;
const testLen=()=>{ const P=Learn.P, n=poolSize(); return P.pool==="all"?(P.len==="all"?40:P.len):P.len==="all"?n:Math.min(P.len,n); };
const testName=()=>{ const P=Learn.P; return P.pool!=="lane"?poolLabel(P.pool):P.lanes==="fame"?"Well-known laneways":P.lanes==="all"?"All laneways":`Laneways, ${sh(P.lanes)} to ${sh(CITY.ns[CITY.ns.indexOf(P.lanes)+1])}`; };
/* the strip of the city between two cross streets, when laneways are tested one part at a time */
const secArea=()=>{ const P=Learn.P; if(P.pool!=="lane"||["fame","all"].includes(P.lanes)) return null; const i=CITY.ns.indexOf(P.lanes); return blockOf(null,[P.lanes,CITY.ns[i+1],"Flinders Street","La Trobe Street"]); };
function setup(){ const P=Learn.P, chip=(k,v,cur,nd)=>nd>lv()?`<button disabled class="lk" aria-label="${v}, unlocks at level ${nd}">${ic("lock")}${v} <small>Level ${nd}</small></button>`:`<button data-k="${k}" aria-pressed="${String(k)===String(cur)}">${v}</button>`, lane=P.pool==="lane", size=poolSize(), sec=!["fame","all"].includes(P.lanes);
  show(head("Test me on")+`<div class="chips" id="pools">${Object.keys(NEEDS).map(k=>chip(k,poolLabel(k),P.pool,NEEDS[k])).join("")}</div>${lane?`<h3>Which laneways</h3><div class="chips" id="lanes">${chip("fame","30 well-known ones",P.lanes)}${chip("all","All 239",P.lanes,7)}${lv()<7?"":`<select id="sec" class="${sec?"on":""}" aria-label="One part of the city"><option value="">One part of the city</option>${secs.map(([k,v])=>`<option value="${k}" ${k===P.lanes?"selected":""}>${v}</option>`).join("")}</select>`}</div>`:""}${["rule","num"].includes(P.pool)?"":`<h3>Answer by</h3><div class="chips" id="hows">${lane?chip("tap","Tapping where it is",P.howLane)+chip("type","Typing the name",P.howLane):chip("type",HOW.type,P.how)+chip("tap",HOW.tap,P.how)}</div>`}
   <h3>How many</h3><div class="chips" id="lens">${[10,20].filter(n=>n<size).map(n=>chip(n,n,P.len)).join("")}${P.pool==="all"?chip(40,40,P.len):chip("all",`All ${size}`,P.len>=size?"all":P.len)}</div><button class="go big" id="go">${ic("zap")}Start ${plural(testLen(),"question")}</button>`); City.area(secArea());
  on("back",()=>home(300)); on("go",()=>test()); for(const [box,key] of [["pools","pool"],["hows",lane?"howLane":"how"],["lanes","lanes"],["lens","len"]]) if($(box)) $(box).onclick=e=>{ const b=e.target.closest("[data-k]"); if(b){ P[key]=key==="len"&&b.dataset.k!=="all"?+b.dataset.k:b.dataset.k; if(P.pool==="all"&&P.len==="all") P.len=40; Learn.save(); const y=panel.scrollTop; setup(); panel.scrollTop=y; } };
  if($("sec")) $("sec").onchange=e=>{ if(e.target.value){ P.lanes=e.target.value; Learn.save(); setup(); } }; }
const label=id=>{ const it=Learn.ITEMS[id]; return it.num?`${it.n} numbers`:it.n; };
function results(){ const c=Learn.count(), w=Learn.weak();
  const qz=Learn.P.quiz; show(head("Results")+(qz.length?`<h3 style="margin:0">Benchmark quiz, out of ${Learn.QN}</h3>${bars(qz)}<button id="quiz" style="width:100%;margin-bottom:14px">Take the quiz again</button>`:"")+`<div class="nums"><div><b style="color:var(--ok)">${c.c}</b>correct</div><div><b style="color:var(--mid)">${c.p}</b>needs practice</div><div><b style="color:var(--bad)">${c.i}</b>incorrect</div></div>`+
   Object.entries(Learn.GROUPS).map(([g,t])=>{ const k=Learn.count(g); return `<div class="ch"><b>${t}</b><span>${k.c} of ${k.all} known</span><div class="meter" style="display:flex"><i style="width:${100*k.c/k.all}%;background:var(--ok);border-radius:0"></i><i style="width:${100*k.p/k.all}%;background:#eda020;border-radius:0"></i><i style="width:${100*k.i/k.all}%;background:#dc4b45;border-radius:0"></i></div></div>`; }).join("")+
   (w.length?`<h2 style="margin-top:14px">To work on</h2><ul class="list">${w.slice(0,40).map(id=>`<li>${esc(label(id))}</li>`).join("")}</ul>${w.length>40?`<p class="dim">and ${w.length-40} more</p>`:""}`:"")+`<p class="dim" style="margin:12px 0 0">Based on your latest answer for each one. Best run of days: ${Learn.P.best}.</p>`); on("back",()=>home(300)); on("quiz",quiz); }
function tools(){ const b=(id,t,s)=>`<button id="${id}">${t}<small>${s}</small></button>`;
  show(head("Preview tools")+`<p>Only in this preview. See how the map looks later on, without changing your own progress.</p><div class="stack">${b("t-40","Main streets known","Plus some road rules, with a few to work on")}${b("t-170","Halfway","About half of everything")}${b("t-all","Everything known","Every street green")}${b("t-lv","Go up a level","Shows what the next level looks like")}${b("t-day","Jump ahead one week","The quiz and Learn mode come back")}${Learn.demo?b("t-mine","Back to my own progress","Leaves the example"):b("t-reset","Start again","Clears your progress and shows the first quiz")}</div><p class="dim" style="margin:14px 0 0">Buildings: <a href="https://data.melbourne.vic.gov.au/explore/dataset/2023-building-footprints/" target="_blank" rel="noopener">City of Melbourne</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, simplified. Streets, road rules and map: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. Laneway stories: <a href="https://tlcmap.org/multilayers/103" target="_blank" rel="noopener">The story of Melbourne's lanes</a> (Bate and others, 2024), <a href="https://en.wikipedia.org/wiki/Lanes_and_arcades_of_Melbourne" target="_blank" rel="noopener">Wikipedia</a> and others.</p>`);
  on("back",()=>home(300)); const go=f=>()=>{ f(); home(500); };
  on("t-40",go(()=>Learn.stage(40))); on("t-170",go(()=>Learn.stage(170))); on("t-all",go(()=>Learn.stage(Learn.ORDER.length))); on("t-lv",()=>{ const was=Learn.P.lv, n=Learn.levelUp(); home(500); if(n>was) celebrate(n); }); on("t-day",go(()=>Learn.ahead(7))); on("t-mine",go(Learn.mine));
  let sure=false; on("t-reset",()=>{ if(!sure){ sure=true; $("t-reset").innerHTML="Tap again to clear it<small>This can't be undone</small>"; return; } Learn.reset(); home(500); }); }

/* ---- playing: shared by all three modes ---- */
let Z=null, Q=null;
const GRID18=()=>City.hullPts();
function frameFor(it,wide){ if(it.lm) return [GRID18().concat(CITY.lms.map(l=>l.p)),12,0]; if(it.main) return [GRID18(),6,0]; const s=City.S[it.n], pts=[]; const need=wide?s.b:null; const [x0,y0,x1,y1]=s.box;
  if(need){ const i=City.S; const u=n=>{const c=i[n].pts;return c;}; const a=CITY.ang,ca=Math.cos(a),sa=Math.sin(a),U=p=>p[0]*ca+p[1]*sa,Vv=p=>-p[0]*sa+p[1]*ca,mean=(n,f)=>{const q=u(n);return q.reduce((t,p)=>t+f(p),0)/q.length;};
    const u0=mean(need[0],U)-25,u1=mean(need[1],U)+25,v0=mean("Flinders Street",Vv)-10,v1=mean("La Trobe Street",Vv)+30; for(const [p,q] of [[u0,v0],[u1,v0],[u1,v1],[u0,v1]]) pts.push([p*ca-q*sa,p*sa+q*ca]); return [pts,14,300]; }
  const m=130; return [[[x0-m,y0-m],[x1+m,y0-m],[x1+m,y1+m],[x0-m,y1+m]],10,420]; }
function nearest(g,mpp,px,filter){ let best=null,bd=1e9; const lim=px*mpp; for(const n in City.S){ if(filter&&!filter(n)) continue; const s=City.S[n]; for(const l of s.lines) for(let i=1;i<l.length;i++){ const [ax,ay]=l[i-1],dx=l[i][0]-ax,dy=l[i][1]-ay,t=Math.max(0,Math.min(1,((g[0]-ax)*dx+(g[1]-ay)*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(g[0]-ax-dx*t,g[1]-ay-dy*t); if(d<bd){bd=d;best=n;} } } return bd<=lim?best:null; }
function begin(m){ FX.stop(true); const from=view; view="play"; mode=m; viewKey=""; clearTimeout(homeCam.t); City.spin(0); City.heights(.28); City.dim(m==="free"?0:.15); blankMap(); City.clear(); City.untag(); City.area(null); snd.tap(); if(from!=="play") Object.assign(begin,{turn:true});
  Z={c:0,p:0,i:0,combo:0,xp:0,miss:[],res:{},steps:null,list:null,marks:[],k:0,worst:{},fresh:[],got:new Set(),lv0:Learn.P.lv,pct0:xpPct(),up:0}; }
function hud(){ const P=Learn.P, n=Z.steps?0:Z.list?Z.list.length:0; topb.classList.remove("hot"); topb.innerHTML=`<button class="sq" id="quit" aria-label="Finish">${ic("x")}</button>${mode==="free"?["c","p","i"].map((k,i)=>`<span class="pill ${k}" id="n-${k}" title="${["Correct","Needs practice","Incorrect"][i]}">${ic(["ok","mid","bad"][i])}<span>0</span></span>`).join(""):`<span id="stp"></span>`}<span id="combo"></span><span id="ring"></span>${lv()>1||Z.quiz?`<button id="rul" aria-pressed="${P.trams}"><span class="lg">Tram </span>tracks</button>`:""}${mode==="free"?"":`<div id="seg" role="progressbar" aria-label="Progress"></div><canvas id="fire" aria-hidden="true"></canvas>`}`;
  ring(); on("quit",finish); on("rul",()=>{ P.trams=!P.trams; Learn.save(); $("rul").setAttribute("aria-pressed",P.trams); rulesOn(); if($("name")&&!coarse) $("name").focus(); }); progress(); }
/* how far through: one block per question, coloured as you go. More than 40 becomes one bar. */
function progress(){ const s=$("seg"); if(!s) return; if(Z.rush||Z.strikes) return runBar(); const n=mode==="learn"?Z.steps.length:Z.list.length, k=Z.marks.length, at=Math.min(n,k+1); $("stp").innerHTML=`${at} of ${n}<small>${Z.combo>2&&!wideScreen()?`${Z.combo} in a row`:`${Z.xp} pts`}</small>`; s.setAttribute("aria-valuenow",k); s.setAttribute("aria-valuemax",n);
  if(n>40){ s.innerHTML=`<i class="c" style="flex:${k};animation:none"></i><i style="flex:${Math.max(0,n-k)}"></i>`; return; }
  while(s.children.length<n) s.append(document.createElement("i")); while(s.children.length>n) s.lastChild.remove(); [...s.children].forEach((e,i)=>{ const c=i<k?Z.marks[i]:i===k?"now":""; if(e.className!==c) e.className=c; }); }
// each marking hides while the question is about it. Arrows and barriers otherwise always show
const seeLv=n=>lv()>=n||!!(Z&&Z.quiz);   // the map shows a topic once it's unlocked; the 20 questions cover everything
const rulesOn=()=>{ const r=Q&&Q.it.rule&&!Q.done&&Q.stage!=="teach"?Q.it.rule.t:""; City.rules({on:view==="play",trams:Learn.P.trams&&r!=="tram"&&seeLv(2)||!!(Q&&Q.done&&Q.it.rule&&Q.it.rule.t==="tram"),one:r!=="way"&&seeLv(4),sign:r!=="out"&&seeLv(4)}); };
/* the flame on the progress bar: it starts about a third of the way through a clean run and is at its fullest at four fifths.
   In a round of 15 that's 5 and 12 right in a row. A miss puts it out. It burns on the part of the bar that the streak covers */
function heat(){ const n=Z.rush||Z.strikes?15:mode==="learn"?Z.steps.filter(s=>s.k!=="teach").length:Z.list.length, a=Math.max(3,Math.min(5,Math.round(n/3))), b=Math.max(a+2,Math.min(12,Math.round(n*.8))); return Z.combo<a?0:Math.min(1,.16+.84*(Z.combo-a)/(b-a)); }
function flame(){ const s=$("seg"), c=$("fire"); if(!s||!c||mode==="free") return; const h=heat(), L=s.offsetLeft, W=s.offsetWidth; let from=0, to=1; if(Z.rush) to=Math.max(.02,(Z.end-performance.now())/6e4); else if(Z.strikes) from=Math.min(.67,(Z.i+Z.p)/3); else { const n=mode==="learn"?Z.steps.length:Z.list.length, k=Z.marks.length; let i=k; while(i>0&&Z.marks[i-1]==="c") i--; from=i/n; to=k/n; }
  topb.classList.toggle("hot",h>0); FX.fire(c,h,L+from*W,L+to*W,s.offsetTop+s.offsetHeight/2); }
/* every question right, in a full round of five or more: the score lands in the middle of the screen in a ring of fire, with fireworks.
   Taps go straight through to the buttons and end it. If a level was reached too, its card comes straight after, so then a tap only ends this */
function perfectShow(n,then){ const sc=panel.querySelector(".score"), z=Z; sc.classList.add("full"); const m=document.createElement("div"); m.id="perf"; m.setAttribute("role","status"); m.innerHTML=`<div><b>${FX.CALM?n:0}</b><small>out of ${n}</small></div><strong>Perfect run</strong>`;
  const num=m.querySelector("b"), t0=performance.now(), up=()=>{ if(!m.isConnected) return; const k=Math.min(1,(performance.now()-t0)/700); num.textContent=Math.round(n*k); if(k<1) requestAnimationFrame(up); }; for(let i=0;i<7;i++) tone(PENTA[i],i*.1,.12,.05);
  FX.perfect($("app"),m,{land(){ num.textContent=n; m.classList.add("in"); snd.win(); tone(-17,0,.5,.2,"sine"); try{ navigator.vibrate&&navigator.vibrate([45,40,25]); }catch(e){} },bang(i){ tone(-17-i%3,0,.3,.14,"sine"); tone(PENTA[3+i%5]+12,.02,.5,.04); },done(){ if(then&&Z===z) then(); }}); $("works").classList.toggle("hold",!!then); if(!FX.CALM) requestAnimationFrame(up); }
document.addEventListener("pointerdown",()=>{ if(FX.showing) FX.stop(); },true);
document.addEventListener("keydown",e=>{ if(!FX.showing||e.key==="Tab"||e.key==="Shift") return; if($("works").classList.contains("hold")||e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); } FX.stop(); },true);
function count(res){ Z[res]++; if(Z.marks&&mode!=="free"){ Z.marks.push(res); } const e=$("n-"+res); if(e){ e.lastChild.textContent=Z[res]; e.classList.remove("hit"); void e.offsetWidth; e.classList.add("hit"); } $("combo").textContent=Z.combo>2&&wideScreen()?`${Z.combo} in a row`:""; progress(); flame(); }
function floater(res,pts,it,at,note){ const f=document.createElement("div"); f.className="fl "+res; f.innerHTML=ic(res==="c"?"ok":res==="p"?"mid":"bad")+(pts?`<span>+${pts}${note?` <small style="font-size:15px">${note}</small>`:""}</span>`:""); let x,y; const W=$("app").clientWidth,H=$("app").clientHeight; const L=City.LMK[it.n],S=City.S[it.n];
  if(at) [x,y]=City.project(at[0],at[1],0); else if(it.rule){ const l=it.rule.l,m=l[l.length>>1]; [x,y]=City.project((m[1]-144.9631)*88180,(m[0]+37.8136)*110574,0); } else if(L) [x,y]=City.project(...L.l.p,0); else { const b=S.lines.reduce((a,b)=>b.length>a.length?b:a); [x,y]=City.project(...b[b.length>>1],0); }
  const I=City.ins; f.style.left=Math.max(I.l+10,Math.min(W-90,x-30))+"px"; f.style.top=Math.max(I.t+30,Math.min(H-I.b-50,y-50))+"px"; $("app").append(f); setTimeout(()=>f.remove(),900); }

/* Every answer ends here. Right: score, light, tick, name on the map, straight on. Wrong: show the answer, then wait for Next or Enter.
   more = {at, note, bonus, labels, why, view} for the questions scored by how close the tap was */
function answer(res,got,more){ more=more||{}; const old=Learn.st(Q.id), came=res==="c"&&old&&old.last==="i", easy=old&&old.run>=4; const it=Q.it,id=Q.id,s=Q.s||{}, prox=Q.k==="near"||Q.k==="num"; Q.done=true; City.tap(null); City.area(null); let pts=0;
  if(res==="c"){ Z.combo++; pts=10+(more.bonus||0)+Math.min(10,Z.combo-1); if(came) pts+=5; if(easy) pts=Math.ceil(pts/2); snd.ok(Z.combo-1); try{ navigator.vibrate&&navigator.vibrate(18); }catch(e){} } else { Z.combo=0; if(res==="p"){ pts=4+(more.bonus||0); snd.mid(); } else snd.bad(); Z.miss.push(id); }
  Z.xp+=pts; const up=Z.quiz?0:Learn.gain(pts); if(up) Z.up=up; ring(pts); Z.res[id]=res; Learn.answered(id,res,mode==="learn"); if(mode==="learn") learned(id,res,s); count(res);
  City.clear(); if(!Z.named) City.setLabels([]); if(!it.rule&&!it.num){ if(res==="c") City.ignite(it.n,1); else City.setGlow(it.n,res==="p"?.45:0); }
  $("live").textContent=(res==="c"?"Correct, ":res==="p"?"Needs practice, ":"Incorrect, ")+it.n;
  if(res==="c"||!prox) floater(res,pts,it,more.at,more.note||(came?"got it back":Z.combo>0&&Z.combo%5===0?`${Z.combo} in a row`:"")); if(up) setTimeout(()=>toastLevel(up),30);   // a near miss is explained in the panel instead
  const keep=()=>{ if(res!=="i"&&!it.rule&&!it.lm&&!it.num) City.keep(it.n,res); };
  if(Z.rush&&(res==="i"||prox&&res==="p")){ if(!it.rule&&!it.num){ City.flash(it.n,"bad",900); City.tag(it.n,"bad",1600); } City.stretch(null); Q=null; advance(); return; }   // no stopping in a rush
  if(res==="c"||(res==="p"&&!prox)){ keep(); City.stretch(null); if(it.lm) City.flash(it.n,"good",900); else City.run(it.rule?it.rule.l:it.n); if(it.lm) City.tag(it.n,"good",1500); if(more.tag) City.tag(...more.tag); Q=null; advance(); if(view==="play"&&!Z.rush&&!up) tale(it); return; }
  if(it.rule) City.stretch(it.rule.l,"sel"); else { City.mark(it.n,"sel"); const g=got&&(City.S[got]||City.LMK[got]); if(g) City.mark(got,"bad"); City.setLabels(more.labels||[[it.n,"tag"]].concat(g?[[got,"tag","bad"]]:[],mode!=="free"&&(it.lm||Z.named)?GRID:[])); }
  rulesOn(); const why0=(more.why||(it.rule?esc(it.rule.why):got&&Q.k==="find"?`You tapped ${esc(got)}.`:got?`You picked ${esc(got)}.`:""))+(story(it)?"\u0001"+storyHtml(it):"");
  const why=why0.replace(/^\u0001/,"").replace("\u0001","<br>");
  if(mode==="free"){ const n=it.n; Q=null; idle(`It's ${n}`); return; }
  plain(`<div class="res ${res}" style="margin-bottom:10px">${ic(res==="p"?"mid":"bad")}<div>${more.head||(it.rule?"Not quite":esc(it.n))}<small>${why||"That one goes on your list to work on."}</small></div></div><button class="go" id="nx" style="width:100%">Next</button>`,false); on("nx",()=>{ Q=null; City.clear(); City.stretch(null); City.setLabels([]); keep(); advance(); }); $("nx").focus({preventScroll:true});
  insets(); if(more.view) look("a"+id,more.view); else if(!it.rule&&!it.main&&!it.lm&&got&&City.S[got]) look("w"+id,[boxPts([it.n,got],90),10,420]); }
function boxPts(ns,m){ const o=[]; for(const n of ns){ const [a,b,c,d]=City.S[n].box; o.push([a-m,b-m],[c+m,b-m],[c+m,d+m],[a-m,d+m]); } return o; }
const strict=()=>Z.quiz||Z.lvtest||Z.strikes||Z.rush, skipWord=()=>Z.rush?"Skip":"Don't know";   // one go, no hints
const advance=()=>mode==="free"?idle():mode==="test"?nextTest():nextLearn();

/* ---- typing: the box stays put from one question to the next. On phones and tablets the letters are part of the page, because the
   phone's own keyboard covers half the map: the box is read-only there, so that keyboard never opens ---- */
const keyRow=w=>`<div>${[...w].map(k=>k==="<"?`<button type="button" tabindex="-1" data-c="<" class="w" aria-label="Delete">${ic("del")}</button>`:`<button type="button" tabindex="-1" data-c="${esc(k)}">${esc(k.toUpperCase())}</button>`).join("")}</div>`;
const KEYS=`<div class="pg">${["qwertyuiop","asdfghjkl","zxcvbnm<"].map(keyRow).join("")}</div><div class="pg hide">${["1234567890","-/:&()'.",",!?<"].map(keyRow).join("")}</div><div><button type="button" tabindex="-1" data-c="#" class="w" id="k123">123</button><button type="button" tabindex="-1" data-c=" " class="sp" aria-label="Space">space</button><button type="button" tabindex="-1" data-c="\n" class="w go" id="check" aria-label="Check">${ic("tick")}</button></div><i id="pop"></i>`;
/* the box is drawn by us: KB.c is where the cursor sits, KB.all means the whole answer is marked, so the next letter replaces it */
const KB={v:"",c:0,all:false}, ruler=document.createElement("canvas").getContext("2d"); let blink=0;
function kbSync(){ const n=$("name"); if(n.value!==KB.v){ KB.v=n.value; KB.c=KB.v.length; KB.all=false; } return n; }
function kbPut(v,c,all){ const n=$("name"); n.value=KB.v=v; KB.c=c; KB.all=!!all&&!!v; kbDraw(); }
const textW=(n,s)=>{ if(!ruler.f) ruler.f=ruler.font=(g=>`${g.fontWeight} ${g.fontSize} ${g.fontFamily}`)(getComputedStyle(n)); return ruler.measureText(s).width; };
function kbDraw(){ const n=$("name"), i=$("car"); if(!i) return; const x=textW(n,n.value.slice(0,KB.c)), room=n.clientWidth-30; if(x-n.scrollLeft>room||x<n.scrollLeft) n.scrollLeft=Math.max(0,x-room); const at=n.offsetLeft+16-n.scrollLeft;
  i.className=KB.all?"all":"b"+(blink^=1); i.style.width=KB.all?Math.min(textW(n,n.value),room)+"px":""; i.style.transform=`translateX(${KB.all?at:at+x}px)`; }
function kbTap(x){ const n=kbSync(), v=n.value, px=x-n.getBoundingClientRect().left-16+n.scrollLeft; let c=0, w=0; while(c<v.length){ const z=textW(n,v.slice(0,c+1)); if(px<(w+z)/2) break; w=z; c++; } KB.c=c; KB.all=false; kbDraw(); }
function kbPage(num){ const g=$("keys").querySelectorAll(".pg"); g[0].classList.toggle("hide",num); g[1].classList.toggle("hide",!num); $("k123").textContent=num?"ABC":"123"; }
function typeKey(k){ if(!$("name")) return; if(k==="\n"){ City.hush(0); return submit(); } if(k==="#") return kbPage($("k123").textContent==="123"); const n=kbSync(); n.classList.remove("no"); let v=n.value, c=KB.c; if(KB.all){ v=""; c=0; if(k==="<") return kbPut("",0); }
  const a=v.slice(0,c), b=v.slice(c); if(k==="<"){ if(c) kbPut(a.slice(0,-1)+b,c-1); return; } if(k===" "){ if(!a||a.endsWith(" ")) return kbPut(v,c); if(b.startsWith(" ")) return kbPut(v,c+1); } if(v.length>=40) return;
  kbPut(a+(!a||/[ (\/-]$/.test(a)?k.toUpperCase():k)+b,c+1); if(k==="'") kbPage(false); }
/* works like a phone keyboard: a press shows the letter large, lifting the finger types it, sliding corrects it, and a second finger
   landing types the first one's letter at once. There are no dead gaps: a press between keys goes to the nearest one */
function wireKeys(){ const K=$("keys"), pop=$("pop"), T=new Map(), buzz=()=>{ try{ navigator.vibrate&&navigator.vibrate(6); }catch(e){} }; let rects=[], popT=0;
  const measure=()=>{ rects=[...K.querySelectorAll("button")].filter(b=>b.offsetWidth).map(b=>({b,k:b.dataset.c,r:b.getBoundingClientRect()})); };
  const out=(v,a,b)=>Math.max(a-v,0,v-b), near=(x,y)=>{ let m=null, s=1e9; for(const q of rects){ const d=out(y,q.r.top,q.r.bottom)*50+out(x,q.r.left,q.r.right); if(d<s){ s=d; m=q; } } return m; }, letter=k=>!/[<# \n]/.test(k);
  const lit=(t,q)=>{ if(t.q) t.q.b.classList.remove("hit"); t.q=q; q.b.classList.add("hit"); clearTimeout(popT); if(!letter(q.k)){ pop.className=""; return; } const o=K.getBoundingClientRect(), w=q.r.width+18; pop.textContent=q.b.textContent; pop.style.width=w+"px"; pop.style.transform=`translate(${Math.max(2,Math.min(o.width-w-2,q.r.left-o.left-9))}px,${q.r.top-o.top-58}px)`; pop.className="on"; };
  const end=(id,type)=>{ const t=T.get(id); if(!t) return; T.delete(id); clearTimeout(t.rep); const b=t.q.b; setTimeout(()=>{ if(![...T.values()].some(z=>z.q.b===b)) b.classList.remove("hit"); },80); if(!T.size) popT=setTimeout(()=>{ pop.className=""; },60); if(type&&!t.done) typeKey(t.q.k); };
  K.onpointerdown=e=>{ e.preventDefault(); if(e.button) return; for(const id of [...T.keys()]) end(id,true); if(!K.isConnected||K.classList.contains("hide")) return; City.hush(); measure(); const q=near(e.clientX,e.clientY); if(!q) return; const t={x:e.clientX,y:e.clientY,at:e.clientX}; T.set(e.pointerId,t); try{ K.setPointerCapture(e.pointerId); }catch(_){} lit(t,q); buzz();
    if(q.k==="<"){ t.done=true; typeKey("<"); const again=()=>{ City.hush(); typeKey("<"); t.rep=setTimeout(again,55); }; t.rep=setTimeout(again,420); } };
  K.onpointermove=e=>{ const t=T.get(e.pointerId); if(!t) return; const x=e.clientX, y=e.clientY, q=t.q; if(q.k===" "){ if(!t.done&&Math.abs(x-t.x)>18){ t.done=true; t.at=x; } if(t.done){ const s=Math.trunc((x-t.at)/10); if(s){ t.at+=s*10; const n=kbSync(); KB.c=Math.max(0,Math.min(n.value.length,KB.c+s)); KB.all=false; City.hush(); kbDraw(); } } return; }
    if(t.done||!letter(q.k)||Math.max(out(x,q.r.left,q.r.right),out(y,q.r.top,q.r.bottom))<9) return; const z=near(x,y); if(z&&z!==q&&letter(z.k)) lit(t,z); };
  K.onpointerup=e=>end(e.pointerId,true); K.onpointercancel=e=>{ const t=T.get(e.pointerId); end(e.pointerId,!!t&&t.q.k!=="\n"&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<12); };
  K.addEventListener("touchstart",e=>e.preventDefault(),{passive:false}); K.oncontextmenu=e=>e.preventDefault(); K.onclick=e=>{ const b=e.target.closest("[data-c]"); if(b&&!e.detail) typeKey(b.dataset.c); };   /* a screen reader's press */
  const n=$("name"); n.oncontextmenu=e=>e.preventDefault(); n.onpointerdown=e=>{ e.preventDefault(); if(Q&&(Q.stage==="type"||Q.stage==="hint")){ keysShown(true); kbTap(e.clientX); } }; n.onpointermove=e=>{ if(e.buttons) kbTap(e.clientX); }; }
/* put the letters away: in free play that drops the question, elsewhere a tap on the box brings them back */
function hideKeys(){ if(mode==="free"){ Q=null; City.clear(); City.setLabels([]); idle(); return; } keysShown(false); }
function keysShown(v){ if(!coarse||!$("keys")) return; $("keys").classList.toggle("hide",!v); $("down").classList.toggle("hide",!v); $("car").classList.toggle("hide",!v); insets(); }
function typeBox(title,help){ if(!$("name")||!panel.classList.contains("typing")){ show(`<div class="askrow"><b id="ask"></b><button id="help"></button>${coarse?`<button id="down" aria-label="Hide the letters">${ic("down")}</button>`:""}</div><div class="line"><input id="name" ${coarse?'readonly inputmode="none"':""} autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" maxlength="60" placeholder="Type the name" aria-labelledby="ask">${coarse?'<i id="car"></i>':`<button class="go" id="check" aria-label="Check">${ic("tick")}</button>`}</div><div class="fb" id="fb"></div>${coarse?`<div id="keys">${KEYS}</div>`:""}`,!coarse); panel.classList.add("typing"); if(coarse){ wireKeys(); on("down",hideKeys); }
    $("name").onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); submit(); } }; if(!coarse){ $("check").onpointerdown=e=>e.preventDefault(); on("check",submit); } $("help").onpointerdown=e=>e.preventDefault(); on("help",assist); }
  $("ask").textContent=title; const n=$("name"); n.value=""; n.className=""; if(coarse){ kbPage(false); kbPut("",0); } $("fb").innerHTML=""; $("help").textContent=help||"Hint"; $("help").classList.toggle("hide",!help); panel.querySelector(".line").classList.remove("hide"); keysShown(true); }
const focusBox=()=>{ const n=$("name"); if(n&&!coarse) n.focus({preventScroll:true}); };
const what=it=>it.lm?"landmark":it.main?"street":"laneway";
function askType(it){ Q.k="type"; Q.stage="type"; typeBox(`Name this ${what(it)}`,strict()?skipWord():"Hint"); focusBox(); City.mark(it.n,"sel"); }
function submit(){ if(!Q||Q.done||(Q.stage!=="type"&&Q.stage!=="hint")){ if($("name")) $("name").value=""; return; } const n=$("name"), t=n.value.trim(); if(!t) return;
  if(right(t,Q.it)) return answer(Q.stage==="type"?"c":"p"); if(strict()&&!Z.rush) return answer("i",null,{why:`You typed ${esc(t)}.`}); snd.bad(); n.classList.remove("no"); void n.offsetWidth; n.classList.add("no"); if(coarse) kbPut(n.value,n.value.length,true); else n.select(); if(Z.rush) return; Z.combo=0; $("combo").textContent=""; flame(); assist(); }
// first a hint, then four options
function assist(){ if(!Q||Q.done) return; if(strict()) return answer("i",null,{why:"It's on your list to work on."}); if(Q.stage==="type"){ Q.stage="hint"; $("fb").innerHTML=`<div class="hint">${pattern(Q.it)}</div>${storyHtml(Q.it,true)}`; $("help").textContent="Show options"; focusBox(); insets(); City.seen(Q.it.n); return; }
  if(Q.stage!=="hint") return; Q.stage="pick"; const o=options(Q.it); $("fb").innerHTML=optHtml(o); $("help").classList.add("hide"); keysShown(false); if(coarse) panel.querySelector(".line").classList.add("hide"); insets(); City.seen(Q.it.n); wire(o,i=>o[i]===Q.it.n?answer("p"):answer("i",o[i])); }
const optHtml=o=>`<div class="opts">${o.map((n,i)=>`<button data-i="${i}">${esc(n)}</button>`).join("")}</div>`;
const wire=(o,f)=>panel.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{ if(Q&&!Q.done) f(+b.dataset.i); });
function options(it){ const near=(list,p)=>list.map(n=>[Math.hypot(...[0,1].map(k=>p(n)[k]-p(it.n)[k])),n]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]); let pool;
  if(it.lm){ const me=CITY.lms.find(l=>l.n===it.n); pool=near(CITY.lms.filter(l=>l.n!==it.n&&l.c===me.c).map(l=>l.n),n=>City.LMK[n].l.p); if(pool.length<3) pool=pool.concat(Learn.shuffle(CITY.lms.filter(l=>l.c!==me.c).map(l=>l.n))); }
  else { const mid=n=>{const b=City.S[n].box;return[(b[0]+b[2])/2,(b[1]+b[3])/2];}; const base=parseName(it.n).base; pool=near(City.names.filter(n=>n!==it.n&&!!City.S[n].m===it.main&&(it.main?CITY.ew.includes(n)===CITY.ew.includes(it.n):parseName(n).base!==base)),mid); }
  if(mode==="learn") pool=pool.filter(n=>!Z.got.has("s:"+n)&&!Z.got.has("l:"+n));   /* already green this round: not offered again */
  return Learn.shuffle([it.n,...Learn.shuffle(pool.slice(0,5)).slice(0,3)]); }
function pattern(it){ const full=/^(street|lane|place|alley|arcade|walk|court|parade|station|police|hospital|of|the|and|no\.?|building|house|market|gardens|centre)$/i; return it.n.split(" ").map((w,i)=>i&&full.test(w)?w:[...w].map((c,k)=>k&&/[a-z]/i.test(c)?"_":c).join("")).map(esc).join("&ensp;"); }

/* ---- choosing and finding ---- */
const plain=(h,up)=>{ panel.classList.remove("typing"); show(h,up); };
function askPick(it){ Q.k="pick"; Q.stage="pick"; const o=options(it); plain(`<h2>Name this ${what(it)}</h2>${optHtml(o)}`); City.mark(it.n,"sel"); wire(o,i=>answer(o[i]===it.n?"c":"i",o[i]===it.n?null:o[i])); }
function askRule(it){ Q.k="rule"; Q.stage="pick"; const r=it.rule; plain(`<h2>${esc(r.q)}</h2><div class="opts" ${r.opts.length>2?'style="grid-template-columns:1fr"':""}>${r.opts.map((n,i)=>`<button data-i="${i}">${esc(n)}</button>`).join("")}</div>${strict()?`<button class="txt" id="dk" style="width:100%;margin-top:4px">${skipWord()}</button>`:""}`); on("dk",()=>{ if(Q&&!Q.done) answer("i"); }); City.stretch(r.l,"sel"); wire(r.opts,i=>answer(i===r.right?"c":"i")); }
function askFind(it){ Q.k="find"; Q.stage="find"; const lane=!it.main&&!it.lm; let sel=null; plain(`<h2 style="margin:0">Tap ${esc(it.n)}</h2><p id="fh" style="margin:4px 0 0">${lane?`Between ${sh(City.S[it.n].b[0])} and ${sh(City.S[it.n].b[1])}.`:it.lm?"Tap its marker.":"Tap it on the map."}</p><button class="go hide" id="this" style="width:100%;margin-top:10px"></button>`);
  const done=()=>{ if(Q&&!Q.done&&sel) answer(sel===it.n?"c":"i",sel===it.n?null:sel); }, q=Q;
  City.tap((g,mpp,xy)=>{ if(Q!==q||Q.done) return; const r=findHit(it,g,mpp,xy); if(!r) return; if(sel) City.mark(sel,""); sel=r.n; City.mark(sel,"sel"); if(!coarse||r.gap>20) return done();
    snd.tap(); const b=$("this"); b.textContent="Yes, that one"; b.classList.remove("hide"); b.onclick=done; insets(); }); }   // on a crowded phone map, check the tap hit the right one
/* What a tap means when one thing was asked for. Where streets meet, the tap belongs to all of them, so the one asked for gets the benefit of the doubt */
function findHit(it,g,mpp,xy){ const slack=it.lm?12:Math.min(14,45/mpp),   /* never past 45 m, so the middle of a block still belongs to its own street */
   close=(d,best)=>d<=slack||d-best<=slack*.6;
  if(it.lm){ const r=nearLm(xy,46); if(!r||r.n===it.n) return r; const p=City.project(...City.LMK[it.n].l.p,6*City.mpp()), d=Math.hypot(p[0]-xy[0],p[1]-xy[1]); return d-r.d<=slack*.6?{...r,n:it.n,d}:r; }
  const r=near2(g,mpp,34,k=>it.main?City.S[k].m:!City.S[k].m); if(!r||r.n===it.n) return r; const d=distTo(g,it.n).d/mpp; return close(d,r.d)?{...r,n:it.n,d}:r; }
function nearLm(xy,px){ const d=[]; for(const k in City.LMK){ const p=City.project(...City.LMK[k].l.p,6*City.mpp()); d.push([Math.hypot(p[0]-xy[0],p[1]-xy[1]),k]); } d.sort((a,b)=>a[0]-b[0]); return d[0][0]<px?{n:d[0][1],d:d[0][0],gap:d[1][0]-d[0][0]}:null; }
function near2(g,mpp,px,filter){ const a=nearest(g,mpp,px,filter); if(!a) return null; const D=n=>{ let b=1e9; for(const l of City.S[n].lines) for(let i=1;i<l.length;i++){ const [ax,ay]=l[i-1],dx=l[i][0]-ax,dy=l[i][1]-ay,t=Math.max(0,Math.min(1,((g[0]-ax)*dx+(g[1]-ay)*dy)/(dx*dx+dy*dy||1))); b=Math.min(b,Math.hypot(g[0]-ax-dx*t,g[1]-ay-dy*t)); } return b; };
  const b=nearest(g,mpp,1e4,k=>k!==a&&(!filter||filter(k))); return {n:a,d:D(a)/mpp,gap:b?(D(b)-D(a))/mpp:99}; }
/* put the map where this question needs it: centred on the street, or on the whole grid when you have to find it */
function around(p,m){ const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]); return [[Math.min(...xs)-m,Math.min(...ys)-m],[Math.max(...xs)+m,Math.min(...ys)-m],[Math.max(...xs)+m,Math.max(...ys)+m],[Math.min(...xs)-m,Math.max(...ys)+m]]; }
const lmPts=()=>GRID18().concat(CITY.lms.map(l=>l.p));
function aim(it,find){ if(find&&!it.lm&&!it.main&&inArea()) return look("sec",[around(secArea(),40),6,0]); if(find) return look(it.lm?"lm":"grid",[it.lm?lmPts():GRID18(),it.lm?12:4,0]);
  if(it.rule) return look("r"+it.id,[around(it.rule.l.map(xyOf),90),14,900]); if(it.lm){ const p=City.LMK[it.n].l.p, far=CITY.streets.filter(s=>s.m).map(s=>distTo(p,s.n)).sort((a,b)=>a.d-b.d)[2].d, r=Math.max(320,Math.min(480,far+120)); return look("s"+it.n,[[[p[0]-r,p[1]-r],[p[0]+r,p[1]-r],[p[0]+r,p[1]+r],[p[0]-r,p[1]+r]],10,620]); } /* in the middle, with its nearest main streets round it */
  if(it.num) return look(it.id,[City.S[it.n].pts.concat(NM[it.n].p),wideScreen()?70:22,900]);   /* every number in view, clear of the top bar */
  if(it.main) return look("s"+it.n,[City.S[it.n].pts,wideScreen()?70:22,900]); look("s"+it.n,frameFor(it)); }
// landmark questions name the main grid, so people can place a landmark by its streets. Big streets first; ones that don't fit are left out
const GRID=[...CITY.ew.filter(n=>!/^Little|Lane$/.test(n)),...CITY.ns,...CITY.ew.filter(n=>/^Little|Lane$/.test(n))].map(n=>[n,"ctx"]);
const xyOf=c=>[(c[1]-144.9631)*88180,(c[0]+37.8136)*110574];

const LEG=()=>`<div class="leg">${lv()<4?"":'<span><svg viewBox="0 0 26 14"><path d="M9 2l7 5-7 5" fill="none" stroke="#1b2b3c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>One-way</span>'}${lv()<2?"":'<span><svg viewBox="0 0 26 14"><path d="M0 4h26M0 10h26M4 1v12M10 1v12M16 1v12M22 1v12" stroke="#45474f" stroke-width="1.6"/></svg>Tram tracks</span>'}${lv()<4?"":'<span><svg viewBox="0 0 26 14"><circle cx="13" cy="7" r="6.6" fill="#dc2626"/><path d="M9.5 7h7" stroke="#fff" stroke-width="2.4"/></svg>Physically blocked</span>'}<span><b class="sw" style="background:#14ab5f"></b>Right</span><span><b class="sw" style="background:#eda020"></b>Needed help</span></div>`;
/* ---- scored by how close you tap ---- */
const distTo=(g,n)=>{ let b=1e9,at=null; for(const l of City.S[n].lines) for(let i=1;i<l.length;i++){ const [ax,ay]=l[i-1],dx=l[i][0]-ax,dy=l[i][1]-ay,t=Math.max(0,Math.min(1,((g[0]-ax)*dx+(g[1]-ay)*dy)/(dx*dx+dy*dy||1))),x=ax+dx*t,y=ay+dy*t,d=Math.hypot(g[0]-x,g[1]-y); if(d<b){b=d;at=[x,y];} } return {d:b,at}; };
const metres=d=>d<15?"spot on":`${Math.round(d/10)*10} m away`;
// the block a laneway is in, stretched to cover all of it
function blockOf(n,sides){ const s={pts:n?City.S[n].pts:[],b:sides||City.S[n].b},a=CITY.ang,ca=Math.cos(a),sa=Math.sin(a),U=p=>p[0]*ca+p[1]*sa,V=p=>-p[0]*sa+p[1]*ca,mean=(m,f)=>{const q=City.S[m].pts;return q.reduce((t,p)=>t+f(p),0)/q.length;}; const us=s.pts.map(U),vs=s.pts.map(V);
  const u0=Math.min(mean(s.b[0],U),...us.map(x=>x-8)),u1=Math.max(mean(s.b[1],U),...us.map(x=>x+8)),v0=Math.min(mean(s.b[2],V),...vs.map(x=>x-8)),v1=Math.max(mean(s.b[3],V),...vs.map(x=>x+8)); return [[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([p,q])=>[p*ca-q*sa,p*sa+q*ca]); }
const inArea=()=>mode==="test"&&!Z.quiz&&!Z.redo&&!!secArea();
/* The border drawn round the rough area on every laneway question: four times the hint block. Two blocks wide, between two big streets
   (one block wide and two big streets deep when only one strip of the city is being tested). Which way it's stretched depends on the
   name, so the laneway isn't always in the same spot inside it, and asking again doesn't give anything new away. */
function roughArea(n){ const b=City.S[n].b, big=CITY.ew.filter((_,i)=>i%2===0), h=[...n].reduce((a,c)=>(a*31+c.charCodeAt(0))%997,7)%2; let x=CITY.ns.indexOf(b[0]), x2=x+1, y=CITY.ew.indexOf(b[2])>>1, y2=y+1;
  if(inArea()){ if((h&&y>0)||y2>=big.length-1) y--; else y2++; } else if((h&&x>0)||x2>=CITY.ns.length-1) x--; else x2++;
  return blockOf(n,[CITY.ns[x],CITY.ns[x2],big[y],big[y2]]); }
function askNear(it){ Q.k="near"; Q.stage="tap"; const q=Q; plain(`<div class="askrow" style="margin:0"><b style="font-size:20px">Where is ${esc(it.n)}?</b><button id="help">${strict()?skipWord():"Hint"}</button></div><p id="fh" style="margin:2px 0 0">It's inside the blue border. Tap as close as you can.</p>`); City.area(inArea()?secArea():null,roughArea(it.n)); 
  on("help",()=>{ if(Q!==q||Q.done) return; if(!Q.hint&&!strict()){ Q.hint=true; City.area(blockOf(it.n)); { $("fh").innerHTML=story(it)?storyHtml(it):"It's in the smaller blue block."; insets(); } $("help").textContent="Show me"; look("h"+it.n,[around(blockOf(it.n),110),8,500]); } else answer("i",null,{why:where(it),view:frameFor(it)}); });
  City.tap((g,mpp)=>{ if(Q!==q||Q.done) return; const r=distTo(g,it.n), ok=Math.max(40,Math.min(70,14*mpp)), res=r.d<=ok?(Q.hint?"p":"c"):r.d<=120?"p":"i", miss=r.d>ok;
    answer(res,null,{at:r.at,note:metres(r.d),bonus:Math.round(5*Math.max(0,1-r.d/ok)),head:miss?(res==="p"?`Close, ${metres(r.d)}`:`Not quite, ${metres(r.d)}`):"Got it with a hint",why:esc(where(it)),labels:[[it.n,"tag"],["You","pin","",g],...(Z.named?GRID:[])],view:[around(City.S[it.n].pts.concat(r.d<700?[g]:[]),70),10,420]}); }); }
/* street numbers */
const NM={}; for(const n in NUMBERS){ const N=NUMBERS[n]; NM[n]={...N,p:N.pts.map(xyOf)}; }
const blockNo=(n,num)=>{ const N=NM[n]; for(let k=0;k<N.nums.length-1;k++) if(num<N.nums[k+1]) return k; return N.nums.length-2; };
const spotOf=(n,num)=>{ const N=NM[n],k=blockNo(n,num),t=Math.max(0,Math.min(1,(num-N.nums[k])/(N.nums[k+1]-N.nums[k]))),a=N.p[k],b=N.p[k+1]; return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; };
const numberAt=(n,g)=>{ const N=NM[n]; let b={d:1e9}; for(let k=0;k<N.p.length-1;k++){ const [ax,ay]=N.p[k],dx=N.p[k+1][0]-ax,dy=N.p[k+1][1]-ay,t=Math.max(0,Math.min(1,((g[0]-ax)*dx+(g[1]-ay)*dy)/(dx*dx+dy*dy))),x=ax+dx*t,y=ay+dy*t,d=Math.hypot(g[0]-x,g[1]-y); if(d<b.d) b={d,at:[x,y],num:Math.max(1,Math.round(N.nums[k]+(N.nums[k+1]-N.nums[k])*t))}; } return b; };
const numPins=n=>NM[n].p.map((p,i)=>[i?"≈"+NM[n].nums[i]:"1","pin","small",p]);
const numText=n=>{ const N=NM[n],e=CITY.ew.includes(n); return `Numbers start at ${sh(N.cross[0])} and reach about ${N.nums[N.nums.length-1]} at ${sh(N.cross[N.cross.length-1])}. Odd numbers are on the ${e?(N.oddLeft?"south":"north"):(N.oddLeft?"west":"east")} side.`; };
function askNum(it){ Q.k="num"; Q.stage="tap"; const q=Q,N=NM[it.n],k=Math.floor(Math.random()*(N.nums.length-1)),lo=Math.max(1,N.nums[k]+2),hi=Math.max(lo,N.nums[k+1]-2),num=Q.num=lo+Math.floor(Math.random()*(hi-lo+1)),tb=blockNo(it.n,num),spot=spotOf(it.n,num);
  plain(`<div class="askrow" style="margin:0"><b style="font-size:20px">Where is ${num} ${esc(it.n)}?</b><button id="help">${strict()?skipWord():"Hint"}</button></div><p id="fh" style="margin:2px 0 0">Tap the spot on the blue street.</p>`); City.mark(it.n,"sel");
  const btw=`${num} is between ${sh(N.cross[tb])} and ${sh(N.cross[tb+1])}. `; const end=(res,g)=>answer(res,null,{at:g?g.at:spot,note:g?(Math.abs(g.num-num)<8?"spot on":`${Math.abs(g.num-num)} off`):"",bonus:g&&res==="c"?Math.round(5*Math.max(0,1-Math.abs(g.num-num)/60)):0,tag:[String(num),"good",1500,spot],head:!g?`${num} ${esc(it.n)}`:res==="c"?"":res==="p"?(Q.hint&&blockNo(it.n,g.num)===tb?"Got it with a hint":"Close, one block off"):`Not quite, you tapped about ${g.num}`,why:btw+esc(numText(it.n)),labels:[[String(num),"pin","good",spot],...(g?[[`You: ${g.num}`,"pin","",g.at]]:[]),...numPins(it.n)]});
  on("help",()=>{ if(Q!==q||Q.done) return; if(!Q.hint&&!strict()){ Q.hint=true; const P=numPins(it.n); City.setLabels([P[0],P[P.length-1],P[P.length>>1]]); $("fh").textContent="The numbers at each end and in the middle are on the map."; $("help").textContent="Show me"; } else end("i",null); });
  City.tap((g,mpp)=>{ if(Q!==q||Q.done) return; const r=numberAt(it.n,g); if(r.d>(coarse?60:45)*mpp){ $("fh").textContent=`Tap along ${it.n}, the blue one.`; return; } const off=Math.abs(blockNo(it.n,r.num)-tb); end(off===0?(Q.hint?"p":"c"):off===1?"p":"i",r); }); }

/* ---- free play: tap anything, name it ---- */
function free(){ begin("free"); hud(); City.lms(lv()>=3); idle(); look("free",[GRID18(),6,0],600); City.tap(freeTap); }
function idle(msg,sub){ rulesOn(); City.tap(freeTap); const open=!coarse&&$("name")&&panel.classList.contains("typing");
  // with a real keyboard the box stays open from street to street. On a phone the letters go away after each answer, so the map is clear
  if(open){ typeBox(msg||"Tap the next one",""); if(sub) $("fb").innerHTML=`<p style="margin:0">${rich(sub)}</p>`; }
  else plain(`<b>${esc(msg||(lv()>=3?"Tap a street or a marker to name it":"Tap a street to name it"))}</b><p style="margin:3px 0 8px">${rich(sub||(lv()>=6?"Zoom in for the laneways.":"Streets you get right turn green."))}</p>${coarse&&Z.marks.length+Z.c+Z.p+Z.i?"":LEG()}`,!coarse);
  insets(); }
function freeTap(g,mpp,xy){ const lm=lv()>=3?nearLm(xy,24):null, r=near2(g,mpp,coarse?30:18,k=>City.S[k].m||mpp<1.9); let n=null; if(lm&&(!r||lm.d<r.d+8)) n="l:"+lm.n; else if(r) n="s:"+r.n; if(!n) return; const it=Learn.ITEMS[n]; if(!Learn.open(n)){ Q=null; City.clear(); idle(`${it.fame?"Well-known laneways unlock":"This laneway unlocks"} at level ${Learn.levelOf(n)}`); return; }
  if(Q&&Q.id===n){ focusBox(); return; } City.clear(); City.setLabels([]);
  if(Z.res[n]==="c"){ Q=null; if(it.lm) City.tag(it.n,"good",2600); else if(it.main&&lv()>=5) City.setLabels(numPins(it.n)); idle(it.n,[it.lm?where(it):"",ruleText(it),it.main?(lv()>=5?numText(it.n):""):story(it)].filter(Boolean).join(" ")||where(it)); snd.tap(); return; }   // already named: show what we know about it
  Q={id:n,it}; City.forget(it.n); askType(it); insets(); City.seen(it.n); }

/* ---- test me: a set number of questions, with an end in sight ---- */
let Tset=null;
function test(redo){ clampPool(); if(redo) redo=redo.filter(Learn.open); const P=Learn.P, size=poolSize(); let list; if(redo) list=redo; else { const n=P.len==="all"?(P.pool==="all"?40:size):Math.min(P.len,size); list=Learn.testList(P.pool,P.lanes,n); Tset={key:[P.pool,P.pool==="lane"?P.lanes:"",P.pool==="lane"?P.howLane:["rule","num"].includes(P.pool)?"":P.how,list.length].join("|"),ids:P.pool==="all"?null:Learn.inPool(P.pool,P.lanes),name:P.pool==="lane"?(P.lanes==="fame"?"well-known laneways":P.lanes==="all"?"laneways":"laneways in this part"):poolLabel(P.pool).toLowerCase()}; }
  begin("test"); Z.list=list; Z.named=list.every(id=>Learn.ITEMS[id].g==="lane");   /* only laneways: the main streets keep their names */
  Z.redo=!!redo; Z.before=Tset.ids?Learn.tally(Tset.ids).c:0; hud(); nextTest(); }
function nextTest(){ if(Z.k>=Z.list.length||Z.strikes&&Z.i+Z.p>=3) return finish(); const P=strict()?{how:"type",howLane:"tap"}:Learn.P,id=Z.list[Z.k++], it=Learn.ITEMS[id]; Q={id,it}; if(!it.rule&&!it.num) City.forget(it.n); City.lms(!!it.lm,!!it.lm); const how=it.g==="lane"?P.howLane:P.how, find=!it.rule&&!it.num&&how==="tap";
  if(it.rule) askRule(it); else if(it.num) askNum(it); else if(find) it.g==="lane"?askNear(it):askFind(it); else { askType(it); } rulesOn(); if(it.lm||Z.named&&!City.named()) City.setLabels(GRID); aim(it,find); }

/* ---- the benchmark quiz: on the first visit, then whenever they like. One go at each and no hints, so the score means something ---- */
function quiz(){ begin("test"); Z.quiz=true; Z.t0=Date.now(); Z.list=Learn.quizList(); hud(); nextTest(); }
const bars=q=>`<div class="qz" role="img" aria-label="Quiz scores: ${q.map(x=>x.s).join(", ")}">${(q.length>8?[q[0],...q.slice(-7)]:q).map(x=>`<div>${x.s}<i style="height:${4+x.s*50/Learn.QN}px"></i></div>`).join("")}</div>`;
/* Send a finished quiz's score to GoatCounter: no names, no ids, only e.g. "from 08 to 14". Works on the live site only, and only with
   visitorCounter in config.js, the same switch as the visitor counter. Nothing waits for it, so a blocked or broken counter changes nothing. */
function sendScore(now,first){ try{ const code=(window.STREET_TRAINER_CONFIG||{}).visitorCounter; if(Learn.demo||!code||!/^[a-z0-9-]+$/i.test(code)||!/\.github\.io$/.test(location.hostname)) return; const two=n=>String(n).padStart(2,"0");
  const ping=(p,t)=>{ try{ const stop=new AbortController(); setTimeout(()=>stop.abort(),1e4); fetch(`https://${code}.goatcounter.com/count?`+new URLSearchParams({p,t,e:"true",rnd:Math.random().toString(36).slice(2,8)}),{mode:"no-cors",credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",signal:stop.signal}).catch(()=>{}); }catch(e){} };
  const kind=first?"later":"benchmark", split=Object.entries(now.g).map(([k,n])=>k+n).join("-");
  setTimeout(()=>ping(first?`quiz-later/from-${two(first.s)}-to-${two(now.s)}`:`quiz-benchmark/${two(now.s)}`,first?`Quiz again: was ${first.s}, now ${now.s} out of ${now.n}`:`First quiz: ${now.s} out of ${now.n}`),300);
  setTimeout(()=>ping(`quiz-${kind}-by-type/${split}`,`${first?"Quiz again":"First quiz"} by type: `+Object.entries(now.g).map(([k,n])=>`${Learn.GROUPS[k]} ${n}/${Learn.MIX[k]}`).join(", ")),1300); }catch(e){} }
function quizDone(){ const s=Z.c, N=Learn.QN, q=Learn.P.quiz, first=q[0], last=q[q.length-1], g={}; for(const k in Learn.MIX) g[k]=0; for(const id of Z.list) if(Z.res[id]==="c") g[Learn.ITEMS[id].g]++; const best=Math.max(0,...q.map(x=>x.s));
  q.push({d:Learn.today(),s,n:N,p:Z.p,g,t:Math.round((Date.now()-Z.t0)/1000)}); if(q.length>60) q.splice(1,1); Learn.flush(); sendScore(q[q.length-1],first); const was=Learn.P.lv, up=Learn.placeFrom(Z.list,Z.res), miss=Z.miss.filter(Learn.open); Learn.flush();
  show(`<div class="score"><b>${s}</b><span>out of ${N}${first?"":". That's your benchmark"}</span></div><p>${first?`${s>first.s?`Up ${s-first.s} from your benchmark.`:s===first.s?"The same as your benchmark.":`Your benchmark is ${first.s}.`}${s>best?" Your best yet.":""}`:"Take the quiz again later to see how far you've come."}${Z.p?` ${Z.p} more ${Z.p===1?"was":"were"} close.`:""}</p>${first?bars(q):""}<div class="split5">${Object.entries(Learn.MIX).map(([k,n])=>`<span>${Learn.GROUPS[k]}</span><b>${g[k]} of ${n}</b>`).join("")}</div>${miss.length?`<button id="redo" style="width:100%;margin-bottom:8px">Practise the ${miss.length===1?"one":miss.length} you missed</button>`:""}<button class="go" id="again" style="width:100%">${first?"Home":"Start practising"}</button>`);
  on("redo",()=>{ Tset={key:"missed",ids:null,name:""}; test(miss); }); on("again",()=>home(300)); if(s===N){ perfectShow(N,up?()=>celebrate(up,!was):null); return; } if(s>=N*.7||(first&&s>last.s)) snd.win(); if(up) celebrate(up,!was); }

/* ---- learn: shows new ones, tests them, and brings them back on later days ---- */
/* the main button: the same engine, with more old ones mixed in and a known one to finish on */
function learn(){ const pl=Learn.plan(); begin("learn"); Z.steps=pl.steps; hud(); nextLearn(); }
const later=id=>Z.steps.slice(Z.k).some(s=>s.id===id);
function nextLearn(){ if(Z.k>=Z.steps.length) return finish(); let nx=Learn.nextStep(Z.steps,Z.k,Z.seen||(Z.seen=[])); if(nx.end){ const rest=Z.steps.splice(Z.k), z=rest.find(x=>x.last); for(const id of new Set(rest.map(x=>x.id))) if(Z.worst[id]) Learn.settle(id,Z.worst[id]); if(!z) return finish(); Z.steps.push(z); nx={at:Z.k}; } Z.steps.splice(Z.k,0,nx.add||Z.steps.splice(nx.at,1)[0]); const s=Z.steps[Z.k++], it=Learn.ITEMS[s.id]; Z.seen.push(it.n); Q={id:s.id,it,s}; if(!it.rule&&!it.num) City.forget(it.n); City.lms(!!it.lm,!!it.lm); City.stretch(null);
  if(Z.k-1>Z.marks.length) progress(); if(s.k==="teach") teach(it); else if(it.rule) askRule(it); else if(it.num) askNum(it); else if(s.k==="find") it.g==="lane"?askNear(it):askFind(it); else if(s.k==="pick"){ askPick(it); } else { askType(it); } rulesOn(); if(it.lm) City.setLabels(s.k==="teach"?[[it.n,"tag"],...GRID]:GRID); aim(it,s.k==="find"); }
function teach(it){ Q.stage="teach"; const s=Q.s; if(it.rule){ Q.done=true; plain(`<p style="margin:0">${{tram:"Tram tracks",way:"Which way cars go",out:it.rule.v?"Way through":"Dead end"}[it.rule.t]}</p><h2 style="margin:4px 0 12px">${esc(it.rule.why)}</h2><button class="go" id="got" style="width:100%">Got it</button>`); City.stretch(it.rule.l,"sel"); }
  else { const rt=ruleText(it); plain(`<div class="sign">${esc(it.n)}</div>${story(it)?`<p style="margin-bottom:6px;font-size:17px">${storyHtml(it)}</p>`:""}${where(it)||rt?`<p>${rich([where(it),rt].filter(Boolean).join(" "))}</p>`:""}<button class="go" id="got" style="width:100%">Got it</button>`); City.mark(it.n,"sel"); City.setLabels([[it.n,"tag"]]); }
  on("got",()=>{ City.clear(); City.setLabels([]); Z.marks.push("c"); progress(); nextLearn(); }); if(!coarse) $("got").focus({preventScroll:true}); }
function learned(id,res,s){ if(res==="c") Z.got.add(id); const W="cpi"; Z.worst[id]=W[Math.max(W.indexOf(res),W.indexOf(Z.worst[id]||"c"))]; const it=Q.it;
  if(res!=="c"&&Z.steps.filter(x=>x.id===id&&x.again).length<3) Z.steps.splice(Math.min(Z.steps.length,Z.k+2),0,{k:it.rule?"rule":it.num?"num":it.lm||it.main?"pick":s.k==="find"?"pick":"find",id,nw:s.nw,again:true});
  if(!later(id)){ const t=Learn.taught(id); Learn.settle(id,Z.worst[id]); if(!t) Z.fresh.push(id); } }

const homeView=()=>{ City.drag("spin"); const w=wideScreen(); City.fly(City.fit(City.hullPts(),w?-.16:.62,w?.98:.92,w?30:-26),600); };
/* ---- the level test, then rush and three strikes. Those two are PARKED (Jack, 2027-01-02): not on the home page, opened only by the tests ---- */
function levelTest(){ Tset={key:"level",ids:null,name:""}; begin("test"); Z.lvtest=true; Z.list=Learn.levelList(); Z.named=Z.list.every(id=>Learn.ITEMS[id].g==="lane"); hud(); nextTest(); }
function rush(){ Tset={key:"rush",ids:null,name:""}; begin("test"); Z.rush=true; Z.end=performance.now()+6e4; Z.list=Learn.run(400,x=>!x.num); hud(); nextTest(); clearInterval(rush.t); const z=Z; rush.t=setInterval(()=>{ if(Z!==z||view!=="play"){ clearInterval(rush.t); return; } runBar(); if(performance.now()>=z.end) finish(); },200); }
function strikes(){ Tset={key:"strikes",ids:null,name:""}; begin("test"); Z.strikes=true; Z.list=Learn.run(600); hud(); nextTest(); }
function runBar(){ const s=$("seg"), miss=Z.i+Z.p; if(!s) return; if(Z.rush){ const left=Math.max(0,(Z.end-performance.now())/1000); $("stp").innerHTML=`${Math.ceil(left)} s<small>${Z.c} right</small>`; if(!s.firstChild) s.innerHTML='<i></i><i></i>'; s.firstChild.style.cssText=`flex:${left};background:${left<10?"#dc4b45":"#0b57e3"}`; s.lastChild.style.flex=60-left; if(Z.combo>4) flame(); }
  else { $("stp").innerHTML=`${Z.c} right<small>${Z.xp} pts</small>`; s.innerHTML=[0,1,2].map(i=>`<i class="${i<miss?"i":""}" ${i<miss-1?'style="animation:none"':""}></i>`).join(""); } }
/* XP earned this round: the bar grows from where it was */
const xpBar=z=>`<div class="xpb">${badge(lv(),40)}<span><small><b>Level ${lv()}</b><span>${xpLine()}</span></small><span class="meter"><i id="xpg" style="width:${z.up?0:z.pct0}%;background:${HUE[lv()-1]}"></i></span></span></div>`;
function xpGrow(z,full){ setTimeout(()=>{ const g=$("xpg"); if(g) g.style.width=xpPct()+"%"; },300); if(full) perfectShow(full,z.up?()=>celebrate(z.up):null); else if(z.up) celebrate(z.up); }
function runDone(z,tot){ const P=Learn.P, n=z.c, k=z.rush?"best60":"best3", old=P[k]; let title,sub; if(z.lvtest){ const pass=n>=Learn.LPASS; if(pass&&P.lv===z.lv0) z.up=Learn.levelUp(); title=`<b>${n}</b><span>out of ${tot}</span>`; sub=pass?"That's enough to move straight up.":`You need ${Learn.LPASS} to move straight up. Your ${z.xp} points still count towards it.`; }
  else { if(n>old){ P[k]=n; Learn.save(); } title=`<b>${n}</b><span>${z.rush?"right in 60 seconds":"right before three misses"}</span>`; sub=`${z.xp} points. ${!old?"That's your first score to beat.":n>old?`Your best yet. It was ${old}.`:n===old?"Equal to your best.":`Your best is ${old}.`}`; }
  Learn.flush(); const miss=[...new Set(z.miss)]; show(`<div class="score">${title}</div><p>${sub}</p>${xpBar(z)}${miss.length?`<h3>To work on</h3><ul class="list">${miss.slice(0,8).map(id=>`<li>${esc(label(id))}</li>`).join("")}</ul>`:""}<div class="row" style="margin-top:0"><button id="fin">Home</button><button class="go" id="again">${z.lvtest?"Keep practising":"Go again"}</button></div>`); on("fin",()=>home(300)); on("again",z.lvtest?()=>test():z.rush?rush:strikes); if(n>old) snd.win(); xpGrow(z,z.lvtest&&n===tot&&n); if(!$("up")) $("again").focus({preventScroll:true}); }

/* ---- finish: how you went, how that compares, and how much of the set you now know ---- */
/* ---- drive mode: parked, so nothing opens it. The rest is in drive.js ---- */
function drive(){ begin("drive"); view="drive"; City.lms(false); City.rules(false); Drive.start({show,on,ic,snd,$,panel,insets,grid:GRID,float:(res,pts,at,note)=>floater(res,pts,{},at,note),home:()=>{ Drive.stop(); home(0); },restart:drive,
  top(k,n,pts,R){ topb.innerHTML=`<button class="sq" id="quit" aria-label="Finish">${ic("x")}</button><span id="stp">Job ${Math.min(n,k+1)} of ${n}<small>${pts} pts</small></span><span style="flex:1"></span><div id="seg">${Array.from({length:n},(_,i)=>`<i class="${R[i]?(R[i].top?"c":"p"):i===k?"now":""}"></i>`).join("")}</div>`; on("quit",()=>{ Drive.stop(); home(300); }); },
  end(html){ Drive.stop(); view="end"; topHome(); City.rules(false); City.heights(1); show(html); insets(); homeView(); snd.win(); $("again").focus({preventScroll:true}); } }); }
/* sound starts off, so offer it once, at the end of the first round */
function sndOffer(){ const P=Learn.P; if(P.snd||P.sndAsk) return; P.sndAsk=1; Learn.save(); const d=document.createElement("div"); d.className="offer"; d.innerHTML=`<span>Play a note when you get one right?</span><button id="sy">Turn on</button>`; panel.querySelector(".row").before(d); on("sy",()=>{ P.snd=true; Learn.save(); topHome(); snd.ok(2); d.innerHTML="<span>Sound is on. The button at the top turns it off.</span>"; }); insets(); }
function finish(){ const z=Z, tot=z.c+z.p+z.i; Q=null; clearInterval(rush.t); if(!tot||((z.quiz||z.lvtest)&&z.marks.length<z.list.length)) return home(400); const m=mode, whole=m==="test"&&z.marks.length===z.list.length; view="end"; if(document.activeElement) document.activeElement.blur(); City.tap(null); City.clear(); City.stretch(null); City.area(null); City.untag(); City.lms(false); City.rules(null); City.heights(1); City.dim(0); $("north").classList.add("hide"); topHome(); panel.classList.remove("typing");
  if(z.quiz){ quizDone(); insets(); homeView(); return; }
  if(z.lvtest||z.rush||z.strikes){ Learn.flush(); runDone(z,tot); insets(); homeView(); return; }
  const t=Learn.today(), tm=Learn.ORDER.filter(id=>Learn.taught(id)&&!Learn.ITEMS[id].num&&Learn.st(id).due===t+1).length, perfect=z.c===tot&&(m!=="test"||whole); let note="", bar="";
  if(m==="test"&&whole&&!z.redo){ const T=Learn.P.tests, o=T[Tset.key]; if(!o) note="That's your first score to beat."; else if(z.c>o.b) note=`Your best yet. It was ${o.b}.`; else if(z.c===o.b) note="Equal to your best."; else note=z.c>o.l?`${z.c-o.l} better than last time. Your best is ${o.b}.`:`Your best is ${o.b}.`; T[Tset.key]={b:Math.max(z.c,o?o.b:0),l:z.c}; }
  if(m==="test"&&Tset.ids){ const n=Tset.ids.length,c=Learn.tally(Tset.ids).c; bar=`<h3 style="margin-bottom:4px">${c===n?`You know all ${n} ${Tset.name}`:`${c} of ${n} ${Tset.name} known`}${c>z.before?` <span style="color:var(--ok)">+${c-z.before}</span>`:""}</h3><div class="meter" style="margin:0 0 14px"><i id="grow" data-w="${100*c/n}" style="width:${100*z.before/n}%"></i></div>`; }
  if(m==="learn") note=z.fresh.length?`${z.fresh.length} new ${z.fresh.length===1?"one":"ones"} added to what you know.`:tm?`${tm} to go over again tomorrow.`:""; Learn.flush(); const miss=[...new Set(z.miss)];
  show(`<div class="score"><b>${z.c}</b><span>out of ${tot}${perfect?", a perfect run":""}</span></div><p>${z.xp} points${z.p?`, with ${z.p} close or after a hint`:""}. ${note}</p>${xpBar(z)}${bar}${miss.length?`<h3>To work on</h3><ul class="list">${miss.slice(0,10).map(id=>`<li>${esc(label(id))}</li>`).join("")}</ul>`:""}${m==="test"&&miss.length?`<button id="redo" style="width:100%;margin-bottom:8px">Redo the ${miss.length===1?"one":miss.length} you missed</button>`:""}<div class="row" style="margin-top:0"><button id="fin">Home</button><button class="go" id="again">${m==="learn"?"Learn more":"Go again"}</button></div>`);
  on("fin",()=>home(300)); on("redo",()=>test(miss)); on("again",()=>m==="free"?free():m==="test"?test():learn()); sndOffer(); setTimeout(()=>{ const g=$("grow"); if(g) g.style.width=g.dataset.w+"%"; },250); const full=m!=="free"&&perfect&&tot>=5&&z.marks.length>=(z.steps||z.list).length&&tot; if(z.c>=tot*.8&&!full) snd.win(); insets(); homeView(); xpGrow(z,full); if(!$("up")) $("again").focus({preventScroll:true}); }

document.addEventListener("keydown",e=>{ if($("up")){ if(e.key==="Escape") $("up").remove(); return; } if(view==="drive"){ if(e.key==="Escape"){ Drive.stop(); home(300); } else Drive.key(e); return; } if(view!=="play") return; if(coarse&&$("name")&&!$("keys").classList.contains("hide")&&!e.ctrlKey&&!e.metaKey){ if(/^[a-z ]$/i.test(e.key)){ e.preventDefault(); typeKey(e.key.toLowerCase()); return; } if(e.key==="Backspace"){ typeKey("<"); return; } if(e.key==="Enter"&&e.target===document.body){ e.preventDefault(); submit(); return; } }   /* a tablet with a real keyboard */
  if(e.key==="Escape"){ finish(); return; }
  if(Q&&!Q.done&&Q.stage==="pick"&&/^[1-4]$/.test(e.key)){ const b=panel.querySelector(`[data-i="${e.key-1}"]`); if(b){ e.preventDefault(); b.click(); } } });
let rz=0; const refit=()=>{ clearTimeout(rz); rz=setTimeout(()=>{ City.size(); insets(); if(view==="home") homeCam(0); else if(view==="play"){ if(mode==="free"){ if(Q) City.seen(Q.it.n); } else if(look.last) { const c=City.cur(); City.fly(City.fit(look.last[0],c.az,c.p,look.last[1],look.last[2]),180); }; } },90); };
addEventListener("resize",refit); if(window.visualViewport) visualViewport.addEventListener("resize",refit);
// iPhones scroll the page to the box when the keyboard opens; everything is already in view, so put it back
addEventListener("scroll",()=>scrollTo(0,0));

requestAnimationFrame(()=>setTimeout(()=>{ try{ City.init($("cv"),$("labs")); City.onFrame(v=>{ const b=$("north"),off=view==="play"&&(Math.abs(Math.sin(v.az/2))>.02||Math.abs(v.p-FLAT)>.06); if(off===b.classList.contains("hide")) b.classList.toggle("hide",!off); if(off){ const y=Math.max(84,City.ins.t+10)+"px"; if(b.style.top!==y) b.style.top=y; } if(off) b.firstChild.style.transform=`rotate(${-v.az}rad)`; }); $("north").onclick=()=>{ City.fly({az:0,p:FLAT},300); if($("name")&&!coarse) $("name").focus(); }; }catch(e){ console.warn(e); $("load").textContent="This device can't show the 3D map. The finished app would show the flat map here instead."; return; } $("load").remove(); reglow(true); home(0); },30));
window.__preview={celebrate,home,drive,rush,strikes,get Q(){return Q;},get Z(){return Z;},get view(){return view;},get mode(){return mode;},right,findHit,roughArea,blockOf,story,FACT,rich};
}
