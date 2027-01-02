/* The flame on the progress bar and the fireworks for a perfect round. Both are drawn on their own canvas that never takes a tap,
   and both stop by themselves, so neither can hold up a question. */
const FX=(()=>{
const CALM=matchMedia("(prefers-reduced-motion: reduce)").matches, mix=(a,b,k)=>a+(b-a)*k;
const sheet=(c,max)=>{ const w=c.clientWidth, h=c.clientHeight, d=Math.min(max||2,devicePixelRatio||1); if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){ c.width=Math.round(w*d); c.height=Math.round(h*d); } const x=c.getContext("2d"); x.setTransform(d,0,0,d,0,0); x.clearRect(0,0,w,h); return [x,w,h]; };

/* ---- flame. heat 0 to 1; from and to are the two ends of the burning part, in pixels; base is the bar's height on the page ---- */
const F={c:null,heat:0,want:0,from:0,to:0,a:0,b:0,base:66,sparks:[],t:0,on:false,puff:0};
function fire(c,want,from,to,base){ if(!c) return; if(want>F.want&&want>0) F.puff=1; const cold=F.heat<.02||F.c!==c; F.c=c; F.want=want; if(want>0){ F.from=from; F.to=to; F.base=base; if(cold){ F.a=from; F.b=to; } } if(!F.on&&(want>0||F.heat>.01)){ F.on=true; F.t=performance.now(); requestAnimationFrame(burn); } }
const wob=(i,t)=>.5+.5*Math.sin(t*(3.1+i%3*.6)+i*1.9)*Math.sin(t*2.1+i*.7+Math.sin(t*1.1+i));
/* colour, height, width, how far it reaches round the bar */
const LAYERS=[["#f4511e",1,1,6],["#ff8a14",.74,.8,4.2],["#ffc93c",.48,.58,2.4],["#fff1b8",.24,.34,1]];
/* one tongue, from a point on the edge, pointing along (ux,uy) */
function tongue(x,px,py,ux,uy,tall,r,sw){ const nx=-uy, ny=ux, P=(a,b)=>[px+ux*a+nx*b,py+uy*a+ny*b]; x.moveTo(...P(-2,-r)); x.bezierCurveTo(...P(tall*.3,-r*1.05),...P(tall*.62,-r*.45+sw*.3),...P(tall,sw)); x.bezierCurveTo(...P(tall*.66,r*.35+sw*.5),...P(tall*.34,r*1.05),...P(-2,r)); x.closePath(); }
function burn(now){ const c=F.c; if(!c||!c.isConnected||(F.want<=0&&F.heat<.01)){ if(c&&c.isConnected) sheet(c); F.on=false; F.heat=0; F.sparks=[]; return; }
  const gap=now-F.t; if(gap<30&&!CALM){ requestAnimationFrame(burn); return; } F.t=now; const dt=Math.min(.1,gap/1000), t=now/1000, ease=k=>1-Math.exp(-dt*k);
  F.heat=CALM?F.want:mix(F.heat,F.want,ease(F.want>F.heat?3.2:7)); F.a=CALM?F.from:mix(F.a,F.from,ease(8)); F.b=CALM?F.to:mix(F.b,F.to,ease(8)); F.puff=Math.max(0,F.puff-dt*1.9);
  const [x,w,h]=sheet(c), q=F.heat, len=F.b-F.a, H=(7+23*q)*(1+.3*F.puff)*Math.min(1,q*5), step=mix(10,8.500,q), n=Math.max(1,Math.round(len/step)), y=F.base, on=Math.min(1,q*5);
  /* fire all round the bar: a rounded body, tall tongues above, shorter ones licking out below and at both ends */
  if(len>1) for(const [col,hh,ww,pad] of LAYERS){ const R=3.5+pad*on*(.55+.45*q), r=step*.98*ww; if(pad===6&&x.roundRect){ x.fillStyle="#ff8a20"; x.globalAlpha=.085*on; for(let g=1;g<7;g++){ const e=R+g*(1.2+1.3*q); x.beginPath(); x.roundRect(F.a-e+2,y-e-H*.16,len+2*e-4,2*e+H*.16,e); x.fill(); } x.globalAlpha=1; }   /* a soft glow */
    x.fillStyle=col; x.beginPath(); x.roundRect?x.roundRect(F.a-R+2,y-R,len+2*R-4,2*R,R):x.rect(F.a,y-R,len,2*R); x.fill(); x.beginPath();
    for(let i=0;i<=n;i++){ const k=i/n, bx=F.a+k*len, end=Math.min(1,.45+Math.min(k*len,(1-k)*len+4)/26), g=(.55+.45*k)*end*(.5+.7*wob(i,t)), sw=Math.sin(t*2.7+i*1.3)*3*hh*(.5+q);
      tongue(x,bx,y-R+2,0,-1,H*hh*g*(i%2?.7:1.1),r,sw); tongue(x,bx+step*.4*(i<n?1:-1),y+R-2,.18*Math.sin(t*1.7+i),1,H*.36*hh*end*(.45+.7*wob(i+31,t*.9)),r*.9,-sw*.6); }
    for(const s of [-1,1]) for(const d of [-.5,.35]) tongue(x,(s<0?F.a:F.b)+s*(R-4),y+d*R*.6,s*.86,d-.35,H*.34*hh*(.5+.7*wob(s*3+d*9+40,t)),r*.8,0);
    x.fill("nonzero"); }
  /* sparks once it's really going */
  if(!CALM){ if(q>.35&&F.sparks.length<26&&Math.random()<q*.55+F.puff*.5){ const k=1-Math.pow(Math.random(),2)*.8; F.sparks.push({x:F.a+len*k,y:F.base-H*.5,vx:(Math.random()-.5)*26,vy:-(28+44*Math.random()),l:1,r:1+Math.random()*1.3}); }
    F.sparks=F.sparks.filter(s=>{ s.l-=dt*1.5; s.x+=s.vx*dt; s.y+=s.vy*dt; if(s.l<=0) return false; x.globalAlpha=Math.min(1,s.l*1.6); x.fillStyle=s.l>.55?"#ffb020":"#f4511e"; x.beginPath(); x.arc(s.x,s.y,s.r,0,7); x.fill(); return true; }); x.globalAlpha=1; requestAnimationFrame(burn); }
  else F.on=false; }

/* ---- a perfect round: a ring of fire sweeps round in the middle of the screen while the score counts up, it lands, and fireworks go off
   around it. About four seconds. medal = the element in the middle, bang(i) = a shell bursts, land() = the ring closes, done() = it's over ---- */
const GOLD=["#ffd84a","#ff9416","#7ee2a8","#8cc4ff","#ff8fa3","#fff3c4"];
let show=null;
function perfect(host,medal,o){ stop(); const c=document.createElement("canvas"); c.id="works"; c.setAttribute("aria-hidden","true"); host.append(c,medal); const me=show={c,medal,done:o.done}, t0=performance.now(); let last=t0;
  if(CALM){ c.style.background="rgba(11,22,40,.7)"; o.land(); me.timer=setTimeout(()=>{ if(show===me) stop(); },2200); return; }
  const W=c.clientWidth, H=c.clientHeight, cx=W/2, cy=H/2, R=medal.offsetWidth/2, LAND=.78, LEN=4.3, size=Math.min(W,H,760)*.95, P=[]; let landed=false;
  const at=[.02,.32,.5,.86,1.1,1.42,1.62,1.95,2.15,2.3], where=[[.5,.16],[.15,.24],[.86,.2],[.2,.82],[.8,.8],[.1,.5],[.9,.52],[.3,.12],[.7,.14],[.5,.86]], shells=at.map((s,i)=>({s:LAND+s,i,x:W*where[i][0],y:H*where[i][1],big:i===0||i===9?1.25:.8+.3*Math.random(),col:GOLD[i%GOLD.length]}));
  const draw=now=>{ if(show!==me||!c.isConnected) return; const t=(now-t0)/1000, dt=Math.min(.05,(now-last)/1000); last=now; if(t>LEN){ stop(); return; } const [x,w,h]=sheet(c,1.5), out=Math.min(1,Math.max(0,(LEN-t)/.4)), dark=.78*Math.min(1,t*5)*out;
    x.fillStyle=`rgba(9,18,34,${dark})`; x.fillRect(0,0,w,h);
    if(!landed&&t>=LAND){ landed=true; o.land(); for(let i=0;i<70;i++){ const a=Math.random()*6.283, u=R*(2.2+4*Math.random()); P.push({x:cx+Math.cos(a)*R,y:cy+Math.sin(a)*R,px:cx+Math.cos(a)*R,py:cy+Math.sin(a)*R,vx:Math.cos(a)*u,vy:Math.sin(a)*u,l:1,f:.9+.7*Math.random(),col:i%3?"#ffb020":"#fff1b8"}); } }
    /* light behind it, slowly turning */
    const g0=x.createRadialGradient(cx,cy,R*.6,cx,cy,R*2.9); g0.addColorStop(0,`rgba(255,150,40,${.5*out*Math.min(1,t*2)})`); g0.addColorStop(1,"rgba(255,120,20,0)"); x.fillStyle=g0; x.fillRect(cx-R*3,cy-R*3,R*6,R*6);
    if(t>LAND){ const k=Math.min(1,(t-LAND)*2.5)*out; const gr=x.createRadialGradient(cx,cy,R,cx,cy,R*3.1); gr.addColorStop(0,`rgba(255,205,90,${.3*k})`); gr.addColorStop(1,"rgba(255,205,90,0)"); x.fillStyle=gr; x.beginPath(); for(let i=0;i<14;i++){ const a=i/14*6.283+t*.22, b=.1, L=R*(i%2?2.5:3.2); x.moveTo(cx,cy); x.lineTo(cx+Math.cos(a-b)*L,cy+Math.sin(a-b)*L); x.lineTo(cx+Math.cos(a+b)*L,cy+Math.sin(a+b)*L); x.closePath(); } x.fill(); }
    /* the ring of fire */
    const sweep=Math.min(1,t/LAND), se=1-Math.pow(1-sweep,2), n=46, kick=t>LAND?Math.exp(-(t-LAND)*3.2):0, tallest=R*(.36+.34*kick); x.globalAlpha=out;
    for(const [col,hh,ww,pad] of LAYERS){ x.fillStyle=col; x.beginPath(); for(let i=0;i<=n*se;i++){ const a=i/n*6.283-1.5708, ux=Math.cos(a), uy=Math.sin(a), up=.86-.16*uy, head=sweep<1?Math.max(0,1-(n*se-i)/6):0; tongue(x,cx+ux*(R-3),cy+uy*(R-3),ux,uy-.25,(tallest*(i%2?.7:1.1)*(.5+.7*wob(i,t*1.15))*up+R*.4*head)*hh+pad,R*.155*ww,Math.sin(t*2.6+i*1.3)*4*hh); } x.fill(); }
    /* the shock of it closing */
    if(t>LAND&&t<LAND+.6){ const k=(t-LAND)/.6; x.globalAlpha=(1-k)*.9; x.strokeStyle="#fff1b8"; x.lineWidth=2+12*(1-k); x.beginPath(); x.arc(cx,cy,R*(1+2.6*(1-Math.pow(1-k,2))),0,7); x.stroke(); }
    x.globalAlpha=1; x.globalCompositeOperation="lighter"; x.lineCap="round";
    for(const s of shells){ const k=(t-s.s+.3)/.3; if(k<0) continue; if(k<1){ const e=1-(1-k)*(1-k), y=mix(h,s.y,e), y2=mix(h,s.y,Math.max(0,e-.16)); x.strokeStyle="#ffe9a8"; x.globalAlpha=.7; x.lineWidth=2; x.beginPath(); x.moveTo(s.x,y2); x.lineTo(s.x,y); x.stroke(); continue; }
      if(!s.hit){ s.hit=true; o.bang(s.i); const n=s.big>1.2?84:57, v=size*.62*s.big; for(let i=0;i<n;i++){ const a=i/n*6.283+Math.random()*.1, ring=i%3?1:.55, u=v*ring*(.88+.24*Math.random()); P.push({x:s.x,y:s.y,px:s.x,py:s.y,vx:Math.cos(a)*u,vy:Math.sin(a)*u,l:1,f:.75+.35*Math.random(),col:i%3?s.col:"#fff6d8"}); } P.push({flash:1,x:s.x,y:s.y,l:1,f:4.5,r:size*.2*s.big}); } }
    for(let i=P.length-1;i>=0;i--){ const p=P[i]; p.l-=dt*p.f; if(p.l<=0){ P.splice(i,1); continue; } if(p.flash){ const g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r); g.addColorStop(0,"rgba(255,244,205,.9)"); g.addColorStop(1,"rgba(255,220,140,0)"); x.globalAlpha=p.l; x.fillStyle=g; x.beginPath(); x.arc(p.x,p.y,p.r,0,7); x.fill(); continue; }
      const drag=Math.exp(-dt*3.4); p.vx*=drag; p.vy=p.vy*drag+70*dt; p.px=mix(p.px,p.x,.2); p.py=mix(p.py,p.y,.2); p.x+=p.vx*dt; p.y+=p.vy*dt; x.globalAlpha=Math.min(1,p.l*1.8)*out*(p.l<.35?.45+.55*Math.random():1); x.strokeStyle=p.col; x.lineWidth=2.4; x.beginPath(); x.moveTo(p.px,p.py); x.lineTo(p.x,p.y); x.stroke(); }
    x.globalAlpha=1; x.globalCompositeOperation="source-over"; if(t>LEN-.4) medal.classList.add("bye"); requestAnimationFrame(draw); }; requestAnimationFrame(draw); }
/* quiet = leaving the page, so nothing should follow */
function stop(quiet){ if(!show) return; const s=show; show=null; clearTimeout(s.timer); s.c.remove(); s.medal.remove(); if(!quiet&&s.done) s.done(); }
return {fire,perfect,stop,CALM,get heat(){ return F.on||CALM?F.heat:0; },get want(){ return F.want; },get showing(){ return !!show; }};
})();
