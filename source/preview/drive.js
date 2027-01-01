/* Drive mode, on the map. PARKED (Jack, 2027-01-01): not on the home page; opened only by __preview.drive() in the tests.
   An address and a start point: tap each corner you'd turn at. Quickest = shortest way with the fewest turns. Follows one-way streets,
   except for a short last stretch. Closed only at physical barriers. */
const Drive=(()=>{
const EW=CITY.ew, NS=CITY.ns, WAY=DRIVEDATA.way;
const pj=c=>[(c[1]-144.9631)*88180,(c[0]+37.8136)*110574];
const TURN=45;        // metres a turn is worth when comparing ways
const LAST=60;        // wrong way down a one-way is fine for the last this many metres (Jack: "about 50 m")
const DX=[0,1,0,-1], DY=[1,0,-1,0], FACE=["north","east","south","west"];
const wide=n=>!/^Little|Lane$/.test(n);
/* crossings, [cross street index][along street index] */
const X=NS.map((a,i)=>EW.map((b,j)=>{ const p=pj(NUMBERS[a].pts[NUMBERS[a].cross.indexOf(b)]),q=pj(NUMBERS[b].pts[NUMBERS[b].cross.indexOf(a)]); return [(p[0]+q[0])/2,(p[1]+q[1])/2]; }));
const inside=(i,j)=>i>=0&&j>=0&&i<NS.length&&j<EW.length, dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const street=(i,j,d)=>d%2?EW[j]:NS[i];
/* one block, leaving crossing i,j in direction d: "off" the map, "barrier", "against" a one-way, or "ok" */
function block(i,j,d){ const a=i+DX[d],b=j+DY[d]; if(!inside(a,b)) return {s:"off"}; const w=WAY[street(i,j,d)][d%2?Math.min(i,a):Math.min(j,b)], up=d<2; return {s:w==="x"?"barrier":w==="="||w===(up?">":"<")?"ok":"against",i:a,j:b,len:dist(X[i][j],X[a][b])}; }
/* where an address is: its block (lower crossing, along x or y) and how far along it */
function place(n,num){ const N=NUMBERS[n], ew=EW.includes(n), k=N.nums.findIndex((v,q)=>q<N.nums.length-1&&num>=v&&num<N.nums[q+1]), f=(num-N.nums[k])/(N.nums[k+1]-N.nums[k]), L=ew?NS:EW, a=L.indexOf(N.cross[k]),b=L.indexOf(N.cross[k+1]), lo=Math.min(a,b), t=a<b?f:1-f;
  const i=ew?lo:NS.indexOf(n), j=ew?EW.indexOf(n):lo, A=X[i][j],B=ew?X[i+1][j]:X[i][j+1]; return {n,num,i,j,d:ew?1:0,t,len:dist(A,B),p:[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]}; }
/* metres from crossing i,j to the address when leaving in direction d, or null if it isn't on that block */
function reach(to,i,j,d){ if(d%2!==to.d%2) return null; const fwd=d<2; const a=fwd?[i,j]:[i+DX[d],j+DY[d]]; return a[0]===to.i&&a[1]===to.j?(fwd?to.t:1-to.t)*to.len:null; }
const legal=(to,i,j,d)=>{ const b=block(i,j,d), r=reach(to,i,j,d); return b.s==="ok"||b.s==="against"&&r!==null&&r<=LAST||b.s==="barrier"&&r!==null&&d===2; /* the barrier is at the Flinders Street end, so that block can still be entered from the top */ };
/* the quickest way: list of directions, starting at crossing i,j facing d */
function best(to,i,j,d){ const key=(i,j,d)=>i*100+j*10+d, D={}, Q=[{c:0,m:0,i,j,d,w:[]}]; 
  while(Q.length){ let k=0; for(let q=1;q<Q.length;q++) if(Q[q].c<Q[k].c) k=q; const s=Q.splice(k,1)[0]; if(s.end) return s; if(D[key(s.i,s.j,s.d)]) continue; D[key(s.i,s.j,s.d)]=1;
    for(const r of [0,1,3]){ const e=(s.d+r)%4; if(!legal(to,s.i,s.j,e)) continue; const R=reach(to,s.i,s.j,e), b=block(s.i,s.j,e), m=R!==null?R:b.len; Q.push({c:s.c+m+(r?TURN:0),m:s.m+m,i:b.i,j:b.j,d:e,w:[...s.w,e],end:R!==null}); } } return null; }
/* a way as points, and as words */
function points(i,j,w,to){ const o=[X[i][j]]; w.forEach((d,k)=>{ if(k===w.length-1&&to){ o.push(to.p); return; } i+=DX[d]; j+=DY[d]; o.push(X[i][j]); }); return o; }
function legs(i,j,w){ const o=[]; for(const d of w){ if(!o.length||o[o.length-1].d!==d) o.push({n:street(i,j,d),d}); i+=DX[d]; j+=DY[d]; } return o; }
function words(i,j,d0,w){ let d=d0; return legs(i,j,w).map((l,k)=>{ const r=(l.d-d+4)%4; d=l.d; return [["Straight ahead on","Right onto","Back along","Left onto"][r],l.n,FACE[l.d]]; }); }

const vec=d=>{ const a=CITY.ang, c=Math.cos(a), n=Math.sin(a); return [[-n,c],[c,n],[n,-c],[-c,-n]][d]; };

/* ---- the trial: jobs one after the other ---- */
let ui=null, J=0, R=[], c=null;   // c = the job being driven
const PTS=20;
function start(u){ ui=u; J=0; R=[]; c=null; list=deal(10); T0=performance.now(); City.untag(); mjob(); }

/* ---- the map version: tap the corners you'd turn at (or use the arrow keys). The line jumps there at once and the score comes with the last tap ---- */
let list=[], T0=0, prev=null, glide=null, G0=0;
/* from a standstill any direction is free to start with */
const freeBest=(to,i,j)=>[0,1,2,3].map(d=>{ const b=best(to,i,j,d); return b&&b.w[0]===d?b:null; }).filter(Boolean).reduce((a,b)=>!a||b.c<a.c?b:a,null);
function deal(n){ const o=[], used=new Set(), names=Object.keys(NUMBERS); let guard=0; const rnd=k=>Math.floor(Math.random()*k);
  while(o.length<n&&guard++<4000){ const s=names[rnd(names.length)]; if(used.has(s)) continue; const N=NUMBERS[s],k=rnd(8),a=N.nums[k],b=N.nums[k+1],num=Math.round(a+(b-a)*(.25+.5*Math.random())), to=place(s,num); if(s==="Spring Street"&&to.j>3||s==="Elizabeth Street"&&to.j===0) continue;
    const i=rnd(9),j=rnd(9),w=freeBest(to,i,j); if(!w||w.m<350||w.m>1500||i===8&&j>3) continue; const L=legs(i,j,w.w).length; if(L<(o.length<3?2:2)||L>(o.length<4?2:4)) continue; used.add(s); o.push({i,j,d:w.w[0],to,best:w}); } return o; }
function mjob(){ const o=list[J]; c={o,i:o.i,j:o.j,d:null,w:[],taps:[],pen:0,looks:0,slips:0,done:false,t:performance.now()}; City.mapView(); City.rules({on:true,trams:false,one:true,sign:true}); City.forget(o.to.n); ui.top(J,list.length,R.reduce((a,b)=>a+b.pts,0),R);
  ui.show(`<div class="job"><b>Get to ${o.to.num} ${o.to.n}</b><button id="undo" disabled>Undo</button></div><p id="say">${J?"&nbsp;":"Tap each corner you'd turn at, then the address."}</p>`); ui.on("undo",undo); ui.insets(); if(!J) City.fly(City.fit(CORNERS,0,.42,10,300),0); City.tap(mtap); City.setLabels([["Start","pin","",X[o.i][o.j]]]); draw(); }
const CORNERS=[X[0][0],X[8][0],X[8][8],X[0][8]];
const turns=(w,d0)=>w.reduce((a,d,k)=>a+(k?d!==w[k-1]:d0!=null&&d!==d0),0), costOf=w=>length(c.o.i,c.o.j,w,c.o.to)+TURN*turns(w);
/* the line so far, with the newest part running out quickly behind the arrow. The last job's line stays a moment, in green */
function draw(){ const P=points(c.o.i,c.o.j,c.w,c.fin?c.o.to:null), old=glide?glide.at:0; let L=0; for(let k=1;k<P.length;k++) L+=dist(P[k-1],P[k]); glide={P,L,at:Math.min(old,L),from:Math.min(old,L),t:performance.now()}; if(!c.w.length) glide.at=glide.from=glide.L=0; paint(); if(!draw.on){ draw.on=true; requestAnimationFrame(run); } }
function run(){ draw.on=false; if(!c||!glide||c.fin) return; const k=City.REDUCED?1:Math.min(1,(performance.now()-glide.t)/200); glide.at=glide.from+(glide.L-glide.from)*k*(2-k); paint(); if(k<1||prev){ draw.on=true; requestAnimationFrame(run); } }
function paint(){ const out=[]; if(prev&&performance.now()-prev.t>1100) prev=null; if(prev) out.push({pts:prev.pts,col:0x0aa357,w:4.4}); const P=glide.P,pts=[P[0]]; let m=glide.at,p=P[0],u=vec(c.d===null?c.o.d:c.d); for(let k=1;k<P.length&&m>0;k++){ const a=P[k-1],b=P[k],l=dist(a,b),f=Math.min(1,m/l); p=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]; u=[(b[0]-a[0])/l,(b[1]-a[1])/l]; pts.push(p); m-=l; }
  if(pts.length>1) out.push({pts,col:0x0b57e3,w:5}); City.routes(out,c.w.length?{p,u,s:City.mpp()*.55}:{p,dot:City.mpp()*9}); }
/* one block further in direction e. false = can't */
function go(e){ const b=block(c.i,c.j,e), to=c.o.to; if(b.s==="off") return false; if(!legal(to,c.i,c.j,e)){ c.slips++; c.pen+=2; ui.snd.bad(); say(b.s==="barrier"?"A barrier blocks that way.":`${street(c.i,c.j,e)===to.n?"That street":"It"}'s one-way, against you.`,true); return false; }
  const R=reach(to,c.i,c.j,e); c.w.push(e); c.d=e; if(R!==null){ c.fin=true; return false; } c.i=b.i; c.j=b.j; return true; }
function move(e,n){ if(!c||c.done) return; const was=c.w.length; say(""); for(let k=0;k<n&&go(e);k++); if(c.w.length===was) return; c.taps.push(c.w.length-was); ui.$("undo").disabled=false; if(c.fin) return mdone(); ui.snd.tap(); draw(); }
function undo(){ if(!c||c.done||!c.taps.length) return; const keep=c.w.slice(0,c.w.length-c.taps.pop()); c.w=[]; c.i=c.o.i; c.j=c.o.j; c.d=null; for(const e of keep){ c.w.push(e); c.d=e; c.i+=DX[e]; c.j+=DY[e]; } ui.$("undo").disabled=!c.taps.length; say(""); draw(); }
/* a tap counts along the street you're on or the one that crosses it */
function mtap(g){ if(!c||c.done) return; const p=X[c.i][c.j]; let b=null; for(let d=0;d<4;d++){ const u=vec(d),x=g[0]-p[0],y=g[1]-p[1],f=x*u[0]+y*u[1],s=Math.abs(-x*u[1]+y*u[0]); if(f>25&&(!b||s<b.s)) b={d,f,s}; } if(!b) return; if(b.s>Math.max(45,City.mpp()*16)){ say("Tap along your street, or the one crossing it."); return; }
  const near=dist(g,c.o.to.p)<Math.max(35,City.mpp()*16);   /* a tap on the address itself goes all the way to it */
  let i=c.i,j=c.j,m=0,n=0; while(n<8){ const q=block(i,j,b.d); if(q.s==="off") break; if(n&&b.f<m+q.len*.4&&!(near&&reach(c.o.to,i,j,b.d)!==null)) break; n++; m+=q.len; i=q.i; j=q.j; } if(n) move(b.d,n); }
function mdone(){ const o=c.o,b=o.best,m=length(o.i,o.j,c.w,o.to), extra=Math.max(0,Math.round((m-b.m)/10)*10), more=turns(c.w)-turns(b.w), top=costOf(c.w)<=b.c+25, secs=(performance.now()-c.t)/1000, fast=top&&!c.pen&&secs<6; const pts=Math.max(1,(top?PTS:extra<250?12:6)-c.pen)+(fast?5:0); c.done=true; R.push({extra,more,pts,slips:c.slips,looks:0,top,secs,to:o.to});
  for(const l of legs(o.i,o.j,c.w)) if(top) City.keep(l.n,"c"); ui.float(top?"c":"p",pts,o.to.p,fast?"fast":"");
  if(top){ ui.snd.ok(Math.min(10,J)); prev={pts:points(o.i,o.j,c.w,o.to),t:performance.now()}; glide=null; J++; J<list.length?mjob():summary(); return; }   // right: the next job is up at once
  ui.snd.mid(); glide=null; ui.top(J,list.length,R.reduce((a,b)=>a+b.pts,0),R); City.tap(null); const view=Object.assign({},City.V); over(top,extra,more,pts,b); City.fly(view,0); }
function say(t,bad){ const e=ui.$("say"); if(e){ e.innerHTML=t||"&nbsp;"; e.className=bad?"no":""; } }
function length(i,j,w,to){ let m=0; w.forEach((d,k)=>{ const r=k===w.length-1?reach(to,i,j,d):null, b=block(i,j,d); m+=r!==null?r:b.len; i=b.i; j=b.j; }); return m; }
function over(top,extra,more,pts,b){ const o=c.o, bp=points(o.i,o.j,b.w,o.to), mp=points(o.i,o.j,c.w,o.to), W=words(o.i,o.j,o.d,b.w); W[0][0]="Take"; City.mapView(); City.rules({on:true,trams:false,one:true,sign:true});
  City.routes(top?[{pts:mp,col:0x0aa357,w:4.4}]:[{pts:bp,col:0x0aa357,w:7.5},{pts:mp,col:0x0b57e3,w:3}]); const used=new Set([...legs(o.i,o.j,b.w),...legs(o.i,o.j,c.w)].map(l=>l.n)); used.add(street(o.i,o.j,1)); used.add(street(o.i,o.j,0)); City.setLabels([[`${o.to.num}`,"pin","good",o.to.p],["Start","pin","",X[o.i][o.j]],...ui.grid.filter(g=>used.has(g[0])),...ui.grid.filter(g=>!used.has(g[0])&&wide(g[0]))]);
  const cost=[c.looks?`${c.looks===1?"One look":c.looks+" looks"} at the map`:"",c.slips?`${c.slips===1?"one wrong pick":c.slips+" wrong picks"}`:""].filter(Boolean).join(" and ");
  ui.show(`<div class="res ${top?"c":"p"}" style="margin-bottom:8px">${ui.ic(top?"ok":"mid")}<div>${top?"That's the quickest way":extra>=30?`${extra} m further than the quickest way`:`Same distance, but ${more===1?"one more turn":more+" more turns"}`}<small>+${pts} point${pts===1?"":"s"}${cost?`. ${cost} cost ${c.pen}`:""}</small></div></div>${top?"":`<p class="key" style="gap:14px"><span><b class="sw" style="display:inline-block;background:#0aa357"></b> Quickest</span><span><b class="sw" style="display:inline-block;background:#0b57e3"></b> Yours</span></p>`}<ol class="way">${W.map(([a,n,f])=>`<li>${a} <b>${n}</b></li>`).join("")}</ol>${why(b)}<button class="go" id="nx" style="width:100%">${J<list.length-1?"Next job":"See how you went"}</button>`); ui.on("nx",()=>{ J++; J<list.length?mjob():summary(); }); ui.insets(); City.fly(City.fit([...bp,...mp],0,.42,34,500),0); ui.$("nx").focus({preventScroll:true}); }
/* the reason, where the quickest way isn't the obvious one */
function why(b){ const o=c.o; let i=o.i,j=o.j; for(let k=0;k<b.w.length;k++){ const x=block(i,j,b.w[k]); if(x.s==="against") return `<p>${o.to.n} is one-way against you here, but it's only the last ${Math.round(reach(o.to,i,j,b.w[k])/5)*5} m.</p>`; i=x.i; j=x.j; } if(o.to.n==="Flinders Street"&&NS[o.i]==="Elizabeth Street") return "<p>Barriers stop you driving between Elizabeth Street and Flinders Street.</p>"; const w=WAY[o.to.n]; if(!/[=x]/.test(w)) return `<p>${o.to.n} is one-way, heading ${w[0]===">"?"east":"west"}.</p>`; return ""; }
const clock=s=>s<60?`${Math.round(s)} seconds`:`${Math.floor(s/60)} min ${Math.round(s%60)} s`;
function summary(){ const t=R.reduce((a,b)=>a+b.pts,0), q=R.filter(r=>r.top).length; c=null; City.untag(); City.routes(null); ui.end(`<div class="score"><b>${q}</b><span>of ${R.length} by the quickest way</span></div><p>${clock((performance.now()-T0)/1000)} for all ${R.length}. ${t} points. This is a trial, so it isn't saved.</p><div class="split5">${R.map(r=>`<span>${r.to.num} ${r.to.n}</span><b style="color:var(--${r.top?"ok":"mid"})">${r.top?"Quickest":r.extra>=30?`+${r.extra} m`:"Extra turn"}</b>`).join("")}</div><div class="row" style="margin-top:0"><button id="fin">Home</button><button class="go" id="again">Go again</button></div>`); ui.on("fin",ui.home); ui.on("again",()=>ui.restart()); }
function stop(){ c=null; glide=prev=null; City.tap(null); City.routes(null); }
function key(e){ const d={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3}[e.key]; if(!c||c.done) return; if(d!==undefined){ e.preventDefault(); move(d,1); } else if(e.key==="Backspace"){ e.preventDefault(); undo(); } }
return {start,stop,key,deal,best,place,block,X,get c(){ return c; }};
})();
