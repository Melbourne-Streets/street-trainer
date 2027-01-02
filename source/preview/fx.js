/* The flame on the progress bar and the fireworks for a perfect round. Both are drawn on their own canvas that never takes a tap,
   and both stop by themselves, so neither can hold up a question. */
const FX=(()=>{
const CALM=matchMedia("(prefers-reduced-motion: reduce)").matches, mix=(a,b,k)=>a+(b-a)*k;
const sheet=(c,max)=>{ const w=c.clientWidth, h=c.clientHeight, d=Math.min(max||2,devicePixelRatio||1); if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){ c.width=Math.round(w*d); c.height=Math.round(h*d); } const x=c.getContext("2d"); x.setTransform(d,0,0,d,0,0); x.clearRect(0,0,w,h); return [x,w,h]; };

/* ---- flame. heat 0 to 1; from and to are the two ends of the burning part, in pixels; base is the bar's height on the page ---- */
const F={c:null,heat:0,want:0,from:0,to:0,a:0,b:0,base:66,sparks:[],t:0,on:false,puff:0};
function fire(c,want,from,to,base){ if(!c) return; if(want>F.want&&want>0) F.puff=1; const cold=F.heat<.02||F.c!==c; F.c=c; F.want=want; if(want>0){ F.from=from; F.to=to; F.base=base; if(cold){ F.a=from; F.b=to; } } if(!F.on&&(want>0||F.heat>.01)){ F.on=true; F.t=performance.now(); requestAnimationFrame(burn); } }
const wob=(i,t)=>.5+.5*Math.sin(t*(5.1+i%3*.9)+i*1.9)*Math.sin(t*3.3+i*.7+Math.sin(t*1.7+i));
const LAYERS=[["#f4511e",1,1],["#ff9416",.72,.74],["#ffd84a",.44,.5],["#fff6cf",.2,.28]];
function burn(now){ const c=F.c; if(!c||!c.isConnected||(F.want<=0&&F.heat<.01)){ if(c&&c.isConnected) sheet(c); F.on=false; F.heat=0; F.sparks=[]; return; }
  const gap=now-F.t; if(gap<30&&!CALM){ requestAnimationFrame(burn); return; } F.t=now; const dt=Math.min(.1,gap/1000), t=now/1000, ease=k=>1-Math.exp(-dt*k);
  F.heat=CALM?F.want:mix(F.heat,F.want,ease(F.want>F.heat?5:9)); F.a=CALM?F.from:mix(F.a,F.from,ease(8)); F.b=CALM?F.to:mix(F.b,F.to,ease(8)); F.puff=Math.max(0,F.puff-dt*2.6);
  const [x,w,h]=sheet(c), q=F.heat, len=F.b-F.a, H=(9+27*q)*(1+.35*F.puff)*Math.min(1,q*5), step=mix(9,7,q), n=Math.max(1,Math.round(len/step));
  /* a warm glow behind it */
  if(len>2){ const top=F.base-H*1.25, bot=F.base+12, g=x.createLinearGradient(0,top,0,bot), m=(F.base-top)/(bot-top); g.addColorStop(0,"rgba(255,160,50,0)"); g.addColorStop(m,`rgba(255,140,30,${.46*q})`); g.addColorStop(1,"rgba(255,140,30,0)"); x.fillStyle=g; for(let k=0;k<5;k++){ x.globalAlpha=.2; x.fillRect(F.a+10-k*5,top,len-20+k*10,bot-top); } x.globalAlpha=1; }   // soft at the ends
  /* tongues, one colour inside the next. Taller towards the newest answer */
  for(const [col,hh,ww] of LAYERS){ if(hh<.3&&q<.55) continue; x.fillStyle=col; x.beginPath(); for(let i=0;i<=n;i++){ const k=i/n, bx=F.a+k*len, tall=H*hh*(.5+.5*k*k)*(.5+.75*wob(i,t))*(i%2?.72:1.1), r=step*1.05*ww, sw=Math.sin(t*4.3+i*1.3)*3.2*hh*(.4+q);
      x.moveTo(bx-r,F.base+3); x.bezierCurveTo(bx-r*1.05,F.base-tall*.42,bx-r*.1+sw*.4,F.base-tall*.55,bx+sw,F.base-tall); x.bezierCurveTo(bx+r*.35+sw*.3,F.base-tall*.55,bx+r*1.05,F.base-tall*.38,bx+r,F.base+3); } x.fill(); }
  /* sparks once it's really going */
  if(!CALM){ if(q>.35&&F.sparks.length<26&&Math.random()<q*.55+F.puff*.5){ const k=1-Math.pow(Math.random(),2)*.8; F.sparks.push({x:F.a+len*k,y:F.base-H*.5,vx:(Math.random()-.5)*26,vy:-(28+44*Math.random()),l:1,r:1+Math.random()*1.3}); }
    F.sparks=F.sparks.filter(s=>{ s.l-=dt*1.5; s.x+=s.vx*dt; s.y+=s.vy*dt; if(s.l<=0) return false; x.globalAlpha=Math.min(1,s.l*1.6); x.fillStyle=s.l>.55?"#ffb020":"#f4511e"; x.beginPath(); x.arc(s.x,s.y,s.r,0,7); x.fill(); return true; }); x.globalAlpha=1; requestAnimationFrame(burn); }
  else F.on=false; }

/* ---- fireworks: about three seconds over the city, which dims while they go off. view = the part of the screen that's clear ---- */
const GOLD=["#ffd84a","#ff9416","#7ee2a8","#8cc4ff","#ff8fa3","#fff3c4"];
let show=null;
function fireworks(host,view,dim,bang){ stop(); if(CALM) return; const c=document.createElement("canvas"); c.id="works"; c.setAttribute("aria-hidden","true"); host.prepend(c); const me=show={c}, W=view.r-view.l, H=view.b-view.t, size=Math.min(W,H*1.5,620), t0=performance.now(), LEN=3400; let last=t0;
  const at=[0,.34,.72,1.05,1.42,1.6,1.78,2.0], where=dim?[[.5,.42],[.2,.34],[.8,.3],[.38,.55],[.66,.5],[.15,.45],[.87,.48],[.5,.3]]:[[.5,.12],[.16,.16],[.84,.14],[.2,.86],[.8,.84],[.1,.2],[.9,.2],[.5,.1]], shells=at.map((s,i)=>({s,i,x:view.l+W*where[i][0],y:view.t+H*where[i][1],big:i===0||i===7?1.35:.85+.3*Math.random(),col:GOLD[i%GOLD.length]})), P=[];
  const draw=now=>{ if(show!==me||!c.isConnected){ c.remove(); return; } const t=(now-t0)/1000, dt=Math.min(.05,(now-last)/1000); last=now; if(now-t0>LEN){ stop(); return; } const [x,w,h]=sheet(c,1.5);
    if(dim){ x.fillStyle=`rgba(11,22,40,${.62*Math.min(1,t*4)*Math.min(1,(LEN/1000-t)*1.5)})`; x.fillRect(0,0,w,h); } x.globalCompositeOperation=dim?"lighter":"source-over"; x.lineCap="round";
    for(const s of shells){ const k=(t-s.s)/.3; if(k<0) continue; if(k<1){ const e=1-(1-k)*(1-k), y=mix(view.b,s.y,e), y2=mix(view.b,s.y,Math.max(0,e-.16)); x.strokeStyle="#ffe9a8"; x.globalAlpha=.8; x.lineWidth=2; x.beginPath(); x.moveTo(s.x,y2); x.lineTo(s.x,y); x.stroke(); continue; }
      if(!s.hit){ s.hit=true; bang(s.i); const n=s.big>1.2?84:57, v=size*.62*s.big; for(let i=0;i<n;i++){ const a=i/n*6.283+Math.random()*.1, ring=i%3?1:.55, u=v*ring*(.88+.24*Math.random()); P.push({x:s.x,y:s.y,px:s.x,py:s.y,vx:Math.cos(a)*u,vy:Math.sin(a)*u,l:1,f:.75+.35*Math.random(),col:i%3?s.col:"#fff6d8"}); } P.push({flash:1,x:s.x,y:s.y,l:1,f:4.5,r:size*.2*s.big}); } }
    for(let i=P.length-1;i>=0;i--){ const p=P[i]; p.l-=dt*p.f; if(p.l<=0){ P.splice(i,1); continue; } if(p.flash){ const g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r); g.addColorStop(0,"rgba(255,244,205,.9)"); g.addColorStop(1,"rgba(255,220,140,0)"); x.globalAlpha=p.l; x.fillStyle=g; x.beginPath(); x.arc(p.x,p.y,p.r,0,7); x.fill(); continue; }
      const drag=Math.exp(-dt*3.4); p.vx*=drag; p.vy=p.vy*drag+70*dt; p.px=mix(p.px,p.x,.2); p.py=mix(p.py,p.y,.2); p.x+=p.vx*dt; p.y+=p.vy*dt; x.globalAlpha=Math.min(1,p.l*1.8)*(p.l<.35?.45+.55*Math.random():1); x.strokeStyle=p.col; x.lineWidth=2.4; x.beginPath(); x.moveTo(p.px,p.py); x.lineTo(p.x,p.y); x.stroke(); }
    x.globalAlpha=1; x.globalCompositeOperation="source-over"; requestAnimationFrame(draw); }; requestAnimationFrame(draw); }
function stop(){ if(show){ show.c.remove(); show=null; } }
return {fire,fireworks,stop,CALM,get heat(){ return F.on||CALM?F.heat:0; },get want(){ return F.want; },get showing(){ return !!show; }};
})();
