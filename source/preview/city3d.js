/* The 3D city: ground, water, parks, streets coloured by how well they are known, pale daytime buildings, landmarks, road markings, labels, camera. */
const City=(()=>{
const T=THREE; T.ColorManagement.enabled=false; const W=320, REDUCED=matchMedia("(prefers-reduced-motion: reduce)").matches;
const SKY=0xdfe9f0;
let ren,scene,cam,el,W0=1,H0=1,dpr,labelsEl;
const glow=new Float32Array(W), sel=new Float32Array(W), good=new Float32Array(W), bad=new Float32Array(W), glowTo=new Float32Array(W);
const tex=new T.DataTexture(new Uint8Array(W*4),W,1,T.RGBAFormat); tex.minFilter=tex.magFilter=T.NearestFilter; tex.needsUpdate=true;
const U={uS:{value:tex},uT:{value:0},uH:{value:1},uW:{value:1},uIgn:{value:-1},uIgnT:{value:0},uFog:{value:new T.Color(SKY)},uFar:{value:new T.Vector2(3200,7600)},uDim:{value:0}};
const S={}, names=[]; let LMK={}, hs=1, hsTo=1;
const FOG=`uniform vec3 uFog;uniform vec2 uFar;varying float vD;vec3 fog(vec3 c){return mix(c,uFog,smoothstep(uFar.x,uFar.y,vD));}`;

function streets(){
  const pos=[],nor=[],sid=[],side=[],mn=[],tt=[],idx=[];
  CITY.streets.forEach((s,i)=>{
    names.push(s.n); const lines=s.l.map(l=>{const o=[];for(let k=0;k<l.length;k+=2)o.push([l[k],l[k+1]]);return o;});
    const all=lines.flat(); let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(const [x,y] of all){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    let len=0; for(const l of lines)for(let k=1;k<l.length;k++)len+=Math.hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]);
    S[s.n]={i,n:s.n,m:!!s.m,lines,pts:all,box:[x0,y0,x1,y1],b:s.b,t:s.t,len};
    // position along the street, for the "switching on" sweep
    let dx=x1-x0,dy=y1-y0; const a=all[0]; if(!s.m||true){ let f=all[0],g=all[0],d=-1; for(const p of all){const q=Math.hypot(p[0]-a[0],p[1]-a[1]); if(q>d){d=q;f=p;}} d=-1; for(const p of all){const q=Math.hypot(p[0]-f[0],p[1]-f[1]); if(q>d){d=q;g=p;}} dx=f[0]-g[0];dy=f[1]-g[1];
      const L2=dx*dx+dy*dy||1; S[s.n].al=p=>((p[0]-g[0])*dx+(p[1]-g[1])*dy)/L2; }
    for(const l of lines){ const base=pos.length/3;
      for(let k=0;k<l.length;k++){ const p=l[k],q=l[Math.max(0,k-1)],r=l[Math.min(l.length-1,k+1)];
        let ax=p[0]-q[0],ay=p[1]-q[1],bx=r[0]-p[0],by=r[1]-p[1]; const la=Math.hypot(ax,ay)||1,lb=Math.hypot(bx,by)||1; ax/=la;ay/=la;bx/=lb;by/=lb;
        if(k===0){ax=bx;ay=by;} if(k===l.length-1){bx=ax;by=ay;}
        let nx=-(ay+by),ny=ax+bx; const ln=Math.hypot(nx,ny)||1; nx/=ln;ny/=ln; const m=Math.min(1.6,1/Math.max(.5,nx*-ay+ny*ax));
        for(const e of [-1,1]){ pos.push(p[0],s.m?1:1.4,-p[1]); nor.push(nx*m,0,-ny*m); sid.push(i); side.push(e); mn.push(s.m?1:0); tt.push(S[s.n].al(p)); }
        if(k){ const b=base+k*2; idx.push(b-2,b-1,b,b-1,b+1,b); } } }
  });
  const g=new T.BufferGeometry(); const A=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k)); A("position",pos,3);A("nrm",nor,3);A("sid",sid,1);A("side",side,1);A("mn",mn,1);A("al",tt,1); g.setIndex(idx);
  for(const pass of [0,1]){ const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,defines:{PASS:pass},
    vertexShader:`attribute vec3 nrm;attribute float sid,side,mn,al;uniform sampler2D uS;uniform float uW;varying float vSide,vMn,vAl,vSid,vD;varying vec4 vS;
      void main(){vS=texture2D(uS,vec2((sid+.5)/${W}.,.5));vSide=side;vMn=mn;vAl=al;vSid=sid;float up=max(vS.b,vS.a);
      vec3 p=position+nrm*side*uW*(mn>.5?10.:4.6)*(1.+.7*up);vec4 v=modelViewMatrix*vec4(p,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:FOG+`varying float vSide,vMn,vAl,vSid;varying vec4 vS;uniform float uIgn,uIgnT,uDim,uH;
      void main(){float d=abs(vSide);float e=fwidth(vSide)*1.2;
      if(PASS==0){float a=1.-smoothstep(1.-e,1.,d);gl_FragColor=vec4(fog(vec3(.70,.74,.78)),a);return;}
      float a=1.-smoothstep(.76-e,.76,d);float g=vS.r;
      // green = known, amber = needs practice, red = got wrong
      vec3 st=g>.7?vec3(.11,.70,.40):g>.3?vec3(.96,.66,.13):vec3(.90,.36,.33);float on=step(.1,g);
      if(abs(uIgn-vSid)<.5){float k=uIgnT*1.1;on*=step(vAl,k);st=mix(st,vec3(.75,1.,.80),exp(-abs(vAl-k)*14.)*step(uIgnT,.999));}
      vec3 c=mix(mix(vec3(1.),vec3(.88,.90,.92),smoothstep(.6,1.,uH)),st,on*(1.-uDim));   // on the menu page, streets you don't know yet are quiet
      c=mix(c,vec3(.05,.76,.40),vS.b);c=mix(c,vec3(.90,.16,.16),vS.a);
      gl_FragColor=vec4(fog(c),a);}`});
    const m=new T.Mesh(g,mat); m.frustumCulled=false; m.renderOrder=3+pass; scene.add(m); }
}

function buildings(){
  const pos=[],nor=[],a=[],b=[],uv=[],rn=[],hh=[]; let r=1;
  const rnd=()=>{r=(r*16807)%2147483647;return r/2147483647;};
  const mIdx=names.map(n=>S[n].m?1:0);
  const push=(x,y,z,nx,ny,nz,sa,sb,u,v,q,h)=>{pos.push(x,y,z);nor.push(nx,ny,nz);a.push(sa);b.push(sb);uv.push(u,v);rn.push(q);hh.push(h);};
  for(const [h,sa,sb,c] of CITY.b){ const q=rnd()*97, n=c.length/2; let u=0;
    for(let i=0;i<n;i++){ const j=(i+1)%n,x0=c[2*i],y0=c[2*i+1],x1=c[2*j],y1=c[2*j+1],l=Math.hypot(x1-x0,y1-y0); if(l<.5)continue; const nx=(y1-y0)/l,ny=-(x1-x0)/l;
      const V=(x,y,hh2,uu)=>push(x,hh2,-y,nx,0,-ny,sa,sb,uu,hh2,q,h);
      V(x0,y0,0,u);V(x1,y1,0,u+l);V(x1,y1,h,u+l);V(x0,y0,0,u);V(x1,y1,h,u+l);V(x0,y0,h,u); u+=l; }
    const v=[];for(let i=0;i<n;i++)v.push(new T.Vector2(c[2*i],c[2*i+1]));
    for(const f of T.ShapeUtils.triangulateShape(v,[])) for(const k of f) push(v[k].x,h,-v[k].y,0,1,0,sa,sb,0,h,q,h); }
  const g=new T.BufferGeometry(); const A=(n,x,k)=>g.setAttribute(n,new T.Float32BufferAttribute(x,k)); A("position",pos,3);A("nrm",nor,3);A("sa",a,1);A("sb",b,1);A("wuv",uv,2);A("rn",rn,1);A("hh",hh,1);
  const sh=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
    vertexShader:`uniform float uH;varying float vD;void main(){float h=min(position.y,110.)*uH;vec3 p=vec3(position.x+h*.62,.35,position.z-h*.38);vec4 v=modelViewMatrix*vec4(p,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:FOG+`void main(){gl_FragColor=vec4(fog(vec3(.835,.845,.85)),1.);}`})); sh.frustumCulled=false; scene.add(sh);
  const mat=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
    vertexShader:`attribute vec3 nrm;attribute float rn,hh;uniform float uH;varying vec3 vN;varying float vRn,vD,vY;
      void main(){vN=nrm;vRn=rn;vY=position.y;vec3 p=position;p.y*=uH;vec4 v=modelViewMatrix*vec4(p,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:FOG+`varying vec3 vN;varying float vRn,vY;uniform float uH;
      void main(){float tone=fract(vRn*7.13);vec3 wall=mix(vec3(.80,.835,.87),vec3(.89,.87,.84),tone);
      float s=dot(vN,normalize(vec3(-.62,.0,.55)))*.5+.5;vec3 c=wall*(.76+.27*s)*(.90+.10*smoothstep(0.,40.,vY));
      if(vN.y>.5)c=mix(wall,vec3(.965),.62);
      c=mix(c,vec3(.925,.925,.915),(1.-smoothstep(.1,1.,uH))*.45);gl_FragColor=vec4(fog(c),1.);}`});
  const m=new T.Mesh(g,mat); m.frustumCulled=false; scene.add(m); return m;
}

function ground(){
  const flat=(polys,y,col,extra)=>{ const pos=[];
    for(const rings of polys){ const R=rings.map(r=>{const v=[];for(let i=0;i<r.length;i+=2)v.push(new T.Vector2(r[i],r[i+1]));return v;}); const all=R.flat();
      try{ for(const f of T.ShapeUtils.triangulateShape(R[0],R.slice(1))) for(const k of f) pos.push(all[k].x,y,-all[k].y); }catch(e){} }
    const g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:Object.assign({uC:{value:new T.Color(col)}},U),side:T.DoubleSide,
      vertexShader:`varying vec3 vP;varying float vD;void main(){vP=position;vec4 v=modelViewMatrix*vec4(position,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader:FOG+`uniform vec3 uC;uniform float uT;varying vec3 vP;void main(){vec3 c=uC;${extra||""}gl_FragColor=vec4(fog(c),1.);}`})); m.frustumCulled=false; scene.add(m); };
  const k=9000; flat([[[-k,-k,k,-k,k,k,-k,k]]],-3,0xe6e8e6);
  flat([[CITY.hull]],-1.5,0xefeeea);
  flat(CITY.bg.green,-2.2,0xc9e4bd);
  flat(CITY.bg.water,-2,0x9fcfea,`c+=vec3(.06,.06,.05)*pow(max(0.,sin(vP.x*.05+vP.z*.09+uT*.5)*sin(vP.x*.021-vP.z*.06-uT*.35)),3.);`);
  const L=(ls,col,op)=>{ const p=[]; for(const l of ls) for(let i=2;i<l.length;i+=2) p.push(l[i-2],-1,-l[i-1],l[i],-1,-l[i+1]);
    const g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(p,3)); const m=new T.LineSegments(g,new T.LineBasicMaterial({color:col,transparent:true,opacity:op})); m.frustumCulled=false; scene.add(m); };
  L(CITY.bg.road,0xffffff,1); L(CITY.bg.minor,0xf8f8f6,.9); L(CITY.bg.rail,0xb9bec4,.7);
}

function disc(col,ch,ring){ const cv=document.createElement("canvas"); cv.width=cv.height=96; const x=cv.getContext("2d"); x.fillStyle=ring||"#fff"; x.beginPath(); x.arc(48,48,46,0,7); x.fill(); x.fillStyle=col; x.beginPath(); x.arc(48,48,38,0,7); x.fill(); x.fillStyle="#fff"; x.strokeStyle="#fff"; x.lineWidth=10; x.lineCap=x.lineJoin="round";
  if(ch==="v"){ x.beginPath(); x.moveTo(31,50); x.lineTo(44,63); x.lineTo(67,36); x.stroke(); } else { x.font="800 52px Arial,sans-serif"; x.textAlign="center"; x.textBaseline="middle"; x.fillText(ch,48,51); } const t=new T.CanvasTexture(cv); t.minFilter=T.LinearFilter; return t; }
function landmarks(){ const TX={off:disc("#44566a","?"),c:disc("#149455","v"),p:disc("#b87400","?"),sel:disc("#0b57e3","?"),good:disc("#0aa357","v"),bad:disc("#d3302f","?")};
  for(const l of CITY.lms){ const g=new T.Sprite(new T.SpriteMaterial({map:TX.off,depthTest:false,transparent:true})); g.position.set(l.p[0],6,-l.p[1]); g.renderOrder=9; scene.add(g); LMK[l.n]={l,g,TX,to:0,mode:"",z:l.zone?zoneMesh(l.zone):l.also&&linkMesh([l.p,...l.also]),link:!!l.also,more:(l.also||[]).map(q=>{ const s=new T.Sprite(g.material); s.position.set(q[0],6,-q[1]); s.renderOrder=9; scene.add(s); return s; })}; } }
/* two markers that are one place (Melbourne Central): a line joins them, and they change together */
function linkMesh(p){ const uZ={value:new T.Color(ZC.off)}, G=new T.Group(); for(const [w,c,ro] of [["4.5","vec3(1.)",6.2],["2.6","uZ",6.3]]){ const e=new T.Mesh(strip([p],2.6),new T.ShaderMaterial({uniforms:{...RU,uZ},transparent:true,depthTest:false,side:T.DoubleSide,vertexShader:VS(`uM*${w}`),fragmentShader:`uniform vec3 uZ;void main(){gl_FragColor=vec4(${c},1.);}`})); e.renderOrder=ro; e.frustumCulled=false; G.add(e); } G.visible=false; scene.add(G); return {G,set(c){ uZ.value.setHex(c); }}; }
/* a landmark that is an area (Chinatown) gets a shaded strip with an edge. While it is only one of several markers to choose from the strip stays off, so it gives nothing away */
const ZC={off:0x44566a,c:0x149455,p:0xb87400,sel:0x0b57e3,good:0x0aa357,bad:0xd3302f};
function zoneMesh(q){ const G=new T.Group(), p=[], uZ={value:new T.Color(ZC.off)}; for(const k of [0,1,2,0,2,3]) p.push(q[k][0],2.5,-q[k][1]); const g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(p,3)); const m=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,opacity:.2,depthTest:false,depthWrite:false,side:T.DoubleSide})); m.renderOrder=5;
  const e=new T.Mesh(strip([[...q,q[0],q[1]]],2.6),new T.ShaderMaterial({uniforms:{...RU,uZ},transparent:true,depthTest:false,side:T.DoubleSide,vertexShader:VS("uM*1.8"),fragmentShader:"uniform vec3 uZ;void main(){gl_FragColor=vec4(uZ,1.);}"})); e.renderOrder=6.2; m.frustumCulled=e.frustumCulled=false; G.add(m,e); G.visible=false; scene.add(G); return {G,set(c){ m.material.color.setHex(c); uZ.value.setHex(c); }}; }
function lmFrame(dt,t,mpp){ for(const n in LMK){ const o=LMK[n]; if(o.ft>0){ o.ft-=dt; if(o.ft<=0) o.fm=""; } const md=o.mode||o.fm||"", vis=!!md||lmShow; o.g.visible=vis; for(const s of o.more) s.visible=vis; if(o.z){ const k=md||(o.to>.7?"c":o.to>.3?"p":"off"); o.z.G.visible=vis&&(k!=="off"||!lmOnly||o.link); o.z.set(ZC[k]); } if(!vis) continue;
    o.g.material.map=o.TX[md||(o.to>.7?"c":o.to>.3?"p":"off")]; o.g.renderOrder=md?11:9; o.g.scale.setScalar(mpp*(md?34+(md==="sel"?2*Math.sin(t*4):0):mpp>3?17:21)); for(const s of o.more){ s.scale.copy(o.g.scale); s.renderOrder=o.g.renderOrder; } } }
let lmShow=false, lmOnly=false;

/* ---- camera: looks at (x,y) on the ground from distance d, az = turn, pitch = lean from straight down ---- */
const V={x:60,y:-60,d:4200,az:0,p:.9,ox:0,oy:0}; let tw=null, spin=0;
const ins={l:0,r:0,t:0,b:0};
function place(v){
  const sp=Math.sin(v.p),cp=Math.cos(v.p); cam.position.set(v.x-Math.sin(v.az)*sp*v.d, cp*v.d, -v.y+Math.cos(v.az)*sp*v.d);
  cam.up.set(Math.sin(v.az)*cp,sp,-Math.cos(v.az)*cp); cam.lookAt(v.x,0,-v.y);
  cam.setViewOffset(W0,H0,-v.ox,-v.oy,W0,H0); cam.updateMatrixWorld();
}
const tmp=new T.Vector3(), ray=new T.Raycaster();
function project(x,y,h){ tmp.set(x,h||0,-y).project(cam); return [(tmp.x+1)/2*W0,(1-tmp.y)/2*H0,tmp.z]; }
function pick(sx,sy){ ray.setFromCamera(new T.Vector2(sx/W0*2-1,1-sy/H0*2),cam); const o=ray.ray.origin,d=ray.ray.direction; if(d.y>=-1e-4)return null; const t=-o.y/d.y; return [o.x+d.x*t,-(o.z+d.z*t)]; }
/* the view that fits these ground points in the part of the screen the panel leaves free */
function fit(pts,az,p,pad,minD){
  const fw=W0-ins.l-ins.r-2*pad, fh=H0-ins.t-ins.b-2*pad, f=(H0/2)/Math.tan(cam.fov*Math.PI/360);
  const v={az,p,ox:(ins.l-ins.r)/2,oy:(ins.t-ins.b)/2}; const ca=Math.cos(az),sa=Math.sin(az);
  let cx=0,cy=0; {let a=1e9,b=-1e9,c=1e9,d=-1e9; for(const q of pts){const u=q[0]*ca+q[1]*sa,w=-q[0]*sa+q[1]*ca;a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,w);d=Math.max(d,w);} cx=(a+b)/2;cy=(c+d)/2;}
  const ext=D=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of pts){const u=q[0]*ca+q[1]*sa-cx,w=-q[0]*sa+q[1]*ca-cy,z=Math.max(1,D+w*Math.sin(p)),X=u*f/z,Y=w*Math.cos(p)*f/z;a=Math.min(a,X);b=Math.max(b,X);c=Math.min(c,Y);d=Math.max(d,Y);}return[a,b,c,d];};
  let D=1000; for(let it=0;it<4;it++){ let lo=minD||260,hi=12000; for(let k=0;k<22;k++){const m=(lo+hi)/2,e=ext(m); if(e[1]-e[0]<=fw&&e[3]-e[2]<=fh)hi=m;else lo=m;} D=hi; const e=ext(D); cx+=(e[0]+e[1])/2*D/f; cy+=(e[2]+e[3])/2*D/f/Math.cos(p); }
  v.x=cx*ca-cy*sa; v.y=cx*sa+cy*ca; v.d=D; return v;
}
function seen(n){ const L=ins.l+24,R=W0-ins.r-24,Tp=ins.t+24,B=H0-ins.b-24; place(V); let bd=1e9,bx=0,by=0; const P=S[n]?S[n].lines.flatMap(l=>l.flatMap((p,i)=>i?[0,.25,.5,.75,1].map(k=>[l[i-1][0]+(p[0]-l[i-1][0])*k,l[i-1][1]+(p[1]-l[i-1][1])*k]):[])):[LMK[n].l.p,...(LMK[n].l.also||[])];
  let vis=0; for(const p of P){ const q=project(p[0],p[1]); const dx=Math.max(L-q[0],0,q[0]-R),dy=Math.max(Tp-q[1],0,q[1]-B),d=dx+dy; if(!d) vis++; if(d<bd){bd=d;bx=q[0]<L?L-q[0]:q[0]>R?R-q[0]:0;by=q[1]<Tp?Tp-q[1]:q[1]>B?B-q[1]:0;} } if(vis/P.length>.3) return;
  const cx=(L+R)/2,cy=(Tp+B)/2; if(!vis&&!S[n]||S[n]&&!S[n].m){ let sx=0,sy=0; for(const p of P){const q=project(p[0],p[1]);sx+=q[0]/P.length;sy+=q[1]/P.length;} bx=cx-sx;by=cy-sy; } else { bx*=1.6; by*=1.6; if(!bx&&!by) return; }
  const a=pick(cx,cy),b=pick(cx-bx,cy-by); if(a&&b) fly({x:V.x+b[0]-a[0],y:V.y+b[1]-a[1]},260); }
function fly(v,ms,hold){ spin=0; const from=Object.assign({},V); v=Object.assign({},V,v); let da=v.az-from.az; da=Math.atan2(Math.sin(da),Math.cos(da)); v.az=from.az+da; if(REDUCED)ms=0; if(hp) hold=Math.max(hold||0,HOPALL-100-hp.t);
  if(!ms){ Object.assign(V,v); tw=null; return; } tw={from,to:v,t:-(hold||0)/ms,ms}; }   // hold: wait a moment before moving, so the green run can be seen
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

/* ---- touch, mouse, wheel ---- */
let onTap=null, dragMode="pan"; const ptr=new Map(); let down=null, moved=0;
function controls(){
  const xy=e=>{const r=el.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
  let turn=false; el.addEventListener("contextmenu",e=>e.preventDefault());
  el.addEventListener("pointerdown",e=>{ try{el.setPointerCapture(e.pointerId);}catch(_){} ptr.set(e.pointerId,xy(e)); turn=e.button===1||e.button===2||e.ctrlKey; if(ptr.size===1){down={t:e.timeStamp,p:xy(e)};moved=turn?99:0;} else moved=99; });
  const tilt=v=>Math.min(1.15,Math.max(0,v));
  el.addEventListener("pointermove",e=>{ const o=ptr.get(e.pointerId); if(!o)return; const n=xy(e);
    if(ptr.size===1){ moved=Math.max(moved,Math.hypot(n[0]-down.p[0],n[1]-down.p[1])); if(moved>8){ if(tw){ tw=null; } if(turn||dragMode==="spin"){ spin=0; const k=turn?.006:.005; V.az-=(n[0]-o[0])*k; V.p=tilt(V.p-(n[1]-o[1])*.004); } else { place(V); const a=pick(...o),b=pick(...n); if(a&&b){V.x+=a[0]-b[0];V.y+=a[1]-b[1];clampV();} } } }
    else if(ptr.size===2){ tw=null; spin=0; const q=ptr.get([...ptr.keys()].find(k=>k!==e.pointerId)), d0=Math.hypot(o[0]-q[0],o[1]-q[1])||1,d1=Math.hypot(n[0]-q[0],n[1]-q[1])||1; let da=Math.atan2(n[1]-q[1],n[0]-q[0])-Math.atan2(o[1]-q[1],o[0]-q[0]); da=Math.atan2(Math.sin(da),Math.cos(da));
      place(V); const a=pick((o[0]+q[0])/2,(o[1]+q[1])/2); V.d*=d0/d1; V.az-=da; clampV(); place(V); const b=pick((n[0]+q[0])/2,(n[1]+q[1])/2); if(a&&b&&dragMode==="pan"){V.x+=a[0]-b[0];V.y+=a[1]-b[1];clampV();} }
    ptr.set(e.pointerId,n); });
  const up=e=>{ ptr.delete(e.pointerId); };
  el.addEventListener("click",e=>{ if(!down||moved>8||e.timeStamp-down.t>900||!onTap) return; place(V); const g=pick(...xy(e)); if(g) onTap(g,V.d/((H0/2)/Math.tan(cam.fov*Math.PI/360)),xy(e)); });
  el.addEventListener("mousedown",e=>e.preventDefault());
  el.addEventListener("pointerup",up); el.addEventListener("pointercancel",up);
  el.addEventListener("wheel",e=>{ e.preventDefault(); tw=null; zoomAt(...xy(e),Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.004)); },{passive:false});
}
function clampV(){ V.x=Math.max(-1300,Math.min(1400,V.x)); V.y=Math.max(-1100,Math.min(1100,V.y)); V.d=Math.max(220,Math.min(7000,V.d)); }
function zoomAt(sx,sy,k){ place(V); const a=pick(sx,sy); V.d*=k; clampV(); place(V); const b=pick(sx,sy); if(a&&b&&dragMode==="pan"){V.x+=a[0]-b[0];V.y+=a[1]-b[1];} clampV(); }

/* ---- names that lie along the street. kinds: tag (the answer), kept (named correctly, stays for the round), pin (a spot) ---- */
let labels=[];
const mkLab=(n,kind,cls,at,ttl)=>{ const s=document.createElement("span"); s.className="lab "+kind+" "+(cls||""); s.textContent=n; s.style.opacity=0; labelsEl.append(s); return {n,s,w:s.offsetWidth,o:at?null:S[n],l:at?null:LMK[n],at,kind,ttl,age:0}; };
const drop=f=>{ labels=labels.filter(q=>{ if(!f(q)) return true; q.s.remove(); return false; }); };
/* list of [name, kind, extra class, spot]. Kept names and timed ones stay. */
function setLabels(list){ drop(q=>q.kind!=="kept"&&!q.ttl); const have=new Set(labels.map(q=>q.n)); labels.unshift(...list.filter(q=>q[1]!=="ctx"||!have.has(q[0])).map(q=>mkLab(...q))); }
function tag(n,cls,ms,at){ drop(q=>q.ttl); labels.unshift(mkLab(n,at?"pin":"tag",cls,at,ms||1500)); }
function keep(n,cls){ drop(q=>q.kind==="kept"&&q.n===n); labels.push(mkLab(n,"kept",cls)); }
const forget=n=>drop(q=>q.n===n);   // before asking a name, take it off the map
const kept=n=>labels.some(q=>q.kind==="kept"&&q.n===n);
function labelAge(dt){ for(const q of labels) q.age+=dt*1000; if(labels.some(q=>q.ttl&&q.age>q.ttl)) drop(q=>q.ttl&&q.age>q.ttl); }
/* A name is pinned to one spot on its street, so it moves with the map. It only picks a new spot once the map is still and
   the old one is off the screen or under another name, and it fades out before it moves. */
const cum=l=>l.cum||(l.cum=l.reduce((o,p,i)=>{ o.push(i?o[i-1]+Math.hypot(p[0]-l[i-1][0],p[1]-l[i-1][1]):0); return o; },[]));
function along(l,s){ const c=cum(l),n=l.length-1; let i=1; while(i<n&&c[i]<s)i++; const k=(s-c[i-1])/((c[i]-c[i-1])||1); return [l[i-1][0]+(l[i][0]-l[i-1][0])*k,l[i-1][1]+(l[i][1]-l[i-1][1])*k]; }
function lie(q,a){ const wd=q.w/2+4,[x,y]=project(...along(a.l,a.s)),e=cum(a.l),h=Math.min(35,e[e.length-1]/2),m=Math.max(h,Math.min(e[e.length-1]-h,a.s)),p=project(...along(a.l,m-h)),u=project(...along(a.l,m+h)); const an=Math.atan2(u[1]-p[1],u[0]-p[0]);
  if(a.f===undefined) a.f=Math.abs(an)>1.5708; else if(a.f&&Math.abs(an)<1.3) a.f=false; else if(!a.f&&Math.abs(an)>1.85) a.f=true;   // turn the words over only when they're clearly upside down
  return {x,y,an:an+(a.f?Math.PI:0),hx:Math.abs(Math.cos(an))*wd+4,hy:Math.abs(Math.sin(an))*wd+8}; }
function judge(g,b,used){ g.out=Math.max(0,b.L-g.x+g.hx,g.x+g.hx-b.R)+Math.max(0,b.T-g.y+g.hy,g.y+g.hy-b.B); g.hit=0; for(const u of used) g.hit+=Math.max(0,u[2]+g.hx-Math.abs(g.x-u[0]))*Math.max(0,u[3]+g.hy-Math.abs(g.y-u[1])); g.bad=g.out>30||g.hit>160; return g; }
function spot(q,b,used,mpp){ let best=null; for(const l of q.o.lines){ const c=cum(l),D=c[c.length-1],n=Math.max(2,Math.min(40,Math.ceil(D/mpp/28))); for(let k=0;k<=n;k++){ const a={l,s:D*k/n},g=judge(lie(q,a),b,used),c2=Math.hypot(g.x-(b.L+b.R)/2,g.y-(b.T+b.B)/2)+g.out*20+g.hit*.6; if(!best||c2<best.c) best={c:c2,a,bad:g.bad}; } } return best; }
let camKey="",camAt=0;
function labelFrame(){ if(!labels.length) return; const now=performance.now(), key=[V.x,V.y,V.d,V.az,V.p,ins.t,ins.b,ins.l,W0,H0].map(v=>v.toFixed(3)).join(); if(key!==camKey){ camKey=key; camAt=now; }
  const still=now-camAt>140, mpp=V.d/((H0/2)/Math.tan(cam.fov*Math.PI/360)), b={L:ins.l+6,R:W0-ins.r-6,T:ins.t+6,B:H0-ins.b-6}, used=[];
  for(const n in LMK) if(LMK[n].mode==='sel') for(const q of [LMK[n].l.p,...(LMK[n].l.also||[])]){ const [x,y]=project(...q); used.push([x,y-6,20,20]); }   // don't write over the asked marker
  for(const q of labels){ let g, show=true;
    if(q.kind==="ctx"&&!q.a&&(tw||!still)) continue;   // wait until the map has arrived
    if(q.o){ if(!q.a) q.a=spot(q,b,used,mpp).a; g=judge(lie(q,q.a),b,used);
      if(!still) q.stuck=false; else if(!q.to){ if(g.bad&&!q.stuck){ const s=spot(q,b,used,mpp); if(s.bad) q.stuck=true; else { q.to=s.a; q.at2=now+(q.s.style.opacity==="0"?0:200); } }
        const len=q.o.lines.reduce((m,l)=>m+cum(l)[l.length-1],0)/mpp; q.hid=(q.kind==="kept"||q.kind==="ctx")&&(g.bad&&q.stuck||q.age>1600&&len<q.w*.55); }
      if(q.to){ show=false; if(now>=q.at2){ q.a=q.to; q.to=null; g=judge(lie(q,q.a),b,used); show=true; } }
      if(q.hid||g.x<b.L-20||g.x>b.R+20||g.y<b.T-20||g.y>b.B+20) show=false; }
    else { const [x,y]=project(...(q.at||q.l.l.p)),wd=q.w/2+4; g={x:Math.max(b.L+wd,Math.min(b.R-wd,x)),y:y-(q.at?0:30),an:0,hx:wd,hy:12}; show=!(g.y<b.T-20||g.y>b.B+20||(!q.at||q.ttl)&&(x<b.L-10||x>b.R+10)); }   // off the screen: say nothing rather than point at the wrong place
    q.s.style.opacity=show?1:0; q.s.style.transform=`translate(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px) rotate(${g.an.toFixed(3)}rad) translate(-50%,-50%) translateY(${q.kind==="tag"&&q.o?-23:0}px)`; if(show)used.push([g.x,g.y,g.hx,g.hy]); }
}

/* ---- switching a street on ---- */
let ign=null;
function ignite(n,to,ms){ const s=S[n]; if(!s){ if(LMK[n]) LMK[n].to=to; return; } glow[s.i]=glowTo[s.i]=to; if(REDUCED) return; ign={i:s.i,t:0,ms:ms||450}; U.uIgn.value=s.i; U.uIgnT.value=0; }
function ignFrame(dt){ if(!ign) return; ign.t+=dt*1000/ign.ms; U.uIgnT.value=Math.min(1,ign.t); if(ign.t>=1){ U.uIgn.value=-1; ign=null; } }
/* a coloured flash that dies away by itself, so nothing has to wait for it */
const fl=[]; function flash(n,mode,ms){ const s=S[n]; if(s) fl.push({a:mode==="good"?good:bad,i:s.i,t:1,ms:ms||900}); else if(LMK[n]){ const o=LMK[n]; o.fm=mode; o.ft=(ms||900)/1000; } }
function flashFrame(dt){ for(let k=fl.length-1;k>=0;k--){ const f=fl[k]; f.t-=dt*1000/f.ms; f.a[f.i]=Math.max(0,Math.min(1,f.t*1.6)); if(f.t<=0){ f.a[f.i]=0; fl.splice(k,1); } } }

/* a right answer: green runs along the street from one end to the other, then fades. It lies under the next question, so nothing waits for it */
const runs=[]; function run(what){ const L=typeof what==="string"?S[what]&&S[what].lines:[what.map(pj)]; if(!L) return; const g=strip(L,2.4), P=g.attributes.position.array, D=g.attributes.dist.array, far=(a)=>{ let b=0,m=-1; for(let i=0;i<P.length;i+=3){ const d=Math.hypot(P[i]-P[a],P[i+2]-P[a+2]); if(d>m){ m=d; b=i; } } return b; };
  let a=far(0), b=far(a); if(P[a]>P[b]) [a,b]=[b,a]; const dx=P[b]-P[a], dz=P[b+2]-P[a+2], q=dx*dx+dz*dz||1; for(let i=0;i<D.length;i++) D[i]=((P[i*3]-P[a])*dx+(P[i*3+2]-P[a+2])*dz)/q;
  const u={uM:RU.uM,uK:{value:0},uA:{value:1}}, m=new T.Group(); for(const c of [0,1]){ const o=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,vertexShader:VS(c?"max(11.,uM*6.8)":"max(14.,uM*9.8)"),
    fragmentShader:`uniform float uK,uA;varying float vS,vD;void main(){if(vD>uK)discard;float a=1.-smoothstep(1.-fwidth(vS),1.,abs(vS));vec3 c=${c?"mix(vec3(.04,.66,.35),vec3(.72,1.,.80),exp((vD-uK)*13.)*step(uK,1.02))":"vec3(1.)"};gl_FragColor=vec4(c,a*uA);}`})); o.renderOrder=6.3+c*.1; o.frustumCulled=false; m.add(o); }
  scene.add(m); runs.push({m,u,t:REDUCED?RUNMS:0}); if(runs.length>3) endRun(0); }
const RUNMS=420, FADE=300; function endRun(k){ const r=runs.splice(k,1)[0]; scene.remove(r.m); r.m.children.forEach(o=>{ o.geometry.dispose(); o.material.dispose(); }); }
function runFrame(dt){ for(let k=runs.length-1;k>=0;k--){ const r=runs[k]; r.t+=dt*1000; const e=Math.min(1,r.t/RUNMS); r.u.uK.value=1.04*(1-(1-e)*(1-e)); r.u.uA.value=Math.max(0,1-Math.max(0,r.t-RUNMS)/FADE); if(r.t>=RUNMS+FADE) endRun(k); } }

/* a street number that is right but not spot on: dots hop from the tap to the real address, then it goes off like a small spark there (Jack).
   The next question is already up; fly() keeps the map still until this has landed, so it can be seen */
const HOPMS=480, HOPALL=950; let hp=null; function endHop(){ if(!hp) return; scene.remove(hp.m); hp.m.children.forEach(o=>{ o.geometry.dispose(); o.material.dispose(); }); hp=null; }
function hop(a,b){ endHop(); if(!a) return; const len=Math.hypot(b[0]-a[0],b[1]-a[1]), u={uM:RU.uM,uH:{value:0},uL:{value:len},uR:{value:0},uA:{value:1}}, m=new T.Group(), add=(g,v,f,ro)=>{ const o=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,vertexShader:v,fragmentShader:f})); o.renderOrder=ro; o.frustumCulled=false; m.add(o); };
  add(strip([[a,b]],2.8),VS("uM*11."),`uniform float uM,uH,uL,uR,uA;varying float vS,vD;void main(){float n=max(1.,floor(uL/(uM*18.)+.5)),w=uL/n,c=(floor(vD/w)+.5)*w,g=clamp((uH*uL*1.15-c)/(w*1.6),0.,1.),s=g*(1.+1.1*(1.-g)),q=c/uL;
    s*=1.+.35*exp(-60.*(q-uR*1.6)*(q-uR*1.6))*step(.01,uR);float d=length(vec2((vD-c)/(uM*11.),vS))/max(s,.001),e=fwidth(d);if(g<=0.||d>.78+e)discard;
    vec3 k=mix(vec3(1.,.58,.05),vec3(.04,.66,.35),smoothstep(.1,.95,q));k=mix(k,vec3(1.,.93,.5),.55*(1.-g));gl_FragColor=vec4(mix(k,vec3(1.),smoothstep(.5-e,.5+e,d)),(1.-smoothstep(.78-e,.78+e,d))*uA);}`,6.6);
  const quad=p=>{ const g=new T.BufferGeometry(), P=[], C=[]; for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){ P.push(p[0],2.9,-p[1]); C.push(x,y); } g.setAttribute("position",new T.Float32BufferAttribute(P,3)); g.setAttribute("cn",new T.Float32BufferAttribute(C,2)); return g; }, QV=px=>`attribute vec2 cn;uniform float uM;varying vec2 vC;void main(){vC=cn;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+vec3(cn.x,0.,cn.y)*uM*${px},1.);}`;
  add(quad(a),QV("15."),`uniform float uA;varying vec2 vC;void main(){float d=length(vC),e=fwidth(d);if(d>.9)discard;vec3 k=mix(vec3(1.,.58,.05),vec3(1.),smoothstep(.34-e,.34+e,d));k=mix(k,vec3(1.,.58,.05),smoothstep(.56-e,.56+e,d));gl_FragColor=vec4(k,(1.-smoothstep(.84-e,.84+e,d))*uA);}`,6.7);
  add(quad(b),QV("54."),`uniform float uR,uA;varying vec2 vC;void main(){if(uR<=0.)discard;float d=length(vC),o=1.-(1.-uR)*(1.-uR),pop=min(1.,uR*5.)*(1.+.5*max(0.,1.-uR*3.)),f=1.-uR,
    ring=(1.-smoothstep(.0,.07*f+.015,abs(d-o*.74)))*f,an=mod(atan(vC.y,vC.x)+.2,.7854)-.3927,r2=.3+o*.62,sp=1.-smoothstep(.0,.09*f+.012,length(vec2(d-r2,an*r2)));vec3 k=mix(vec3(.04,.66,.35),vec3(1.,.72,.1),sp);
    float dot_=1.-smoothstep(.19*pop-.02,.19*pop+.02,d),ed=1.-smoothstep(.26*pop-.02,.26*pop+.02,d);float al=max(max(ring,sp*min(1.,f*2.)),ed);if(ed>.0)k=mix(vec3(1.),vec3(.04,.66,.35),dot_);if(al<.01)discard;gl_FragColor=vec4(k,al*uA);}`,6.8);
  scene.add(m); hp={m,u,t:REDUCED?HOPALL*.9:0,len}; }
function hopFrame(dt){ if(!hp) return; hp.t+=dt*1000; const e=Math.min(1,hp.t/HOPMS); hp.u.uH.value=e*e*(3-2*e); hp.u.uR.value=REDUCED?1:Math.max(0,Math.min(1,(hp.t-HOPMS*.9)/(HOPALL-HOPMS*.9))); hp.u.uA.value=Math.max(0,1-Math.max(0,hp.t-HOPALL)/350); if(hp.t>HOPALL+350) endHop(); }

/* ---- road rules: tram tracks, one-way arrows, physical barriers ---- */
const RW={g:null,tram:null,on:false,trams:true,one:true,sign:true}; const pj=c=>[(c[1]-144.9631)*88180,(c[0]+37.8136)*110574];
function strip(lines,y){ const pos=[],nor=[],side=[],dist=[],idx=[]; for(const l of lines){ const base=pos.length/3; let D=0;
    for(let k=0;k<l.length;k++){ const p=l[k],q=l[Math.max(0,k-1)],r=l[Math.min(l.length-1,k+1)]; let dx=r[0]-q[0],dy=r[1]-q[1]; const n=Math.hypot(dx,dy)||1; dx/=n;dy/=n; if(k)D+=Math.hypot(p[0]-q[0],p[1]-q[1]);
      for(const e of [-1,1]){ pos.push(p[0],y,-p[1]); nor.push(-dy,0,-dx); side.push(e); dist.push(D); } if(k){ const b=base+2*k; idx.push(b-2,b-1,b,b-1,b+1,b); } } }
  const g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(pos,3)); g.setAttribute("nrm",new T.Float32BufferAttribute(nor,3)); g.setAttribute("side",new T.Float32BufferAttribute(side,1)); g.setAttribute("dist",new T.Float32BufferAttribute(dist,1)); g.setIndex(idx); return g; }
const RU={uM:{value:1},uT:U.uT,uC:{value:new T.Color(0x35baff)}};
const VS=(px)=>`attribute vec3 nrm;attribute float side,dist;uniform float uM;varying float vS,vD;void main(){vS=side;vD=dist;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+nrm*side*${px},1.);}`;
let hlMesh=null, arrows=null, signs=[], builtM=0;
function roads(){
  RW.g=new T.Group(); scene.add(RW.g);
  const tm=new T.Mesh(strip(ROADS.tram.map(l=>l.map(pj)),3),new T.ShaderMaterial({uniforms:RU,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,vertexShader:VS("max(1.2,uM*mix(3.4,1.25,smoothstep(.9,2.2,uM)))"),
    fragmentShader:`uniform float uM;varying float vS,vD;void main(){float st=exp2(ceil(log2(uM*6.5)));float d=abs(vS);float rail=smoothstep(.42,.5,d)*(1.-smoothstep(.72,.8,d));float tie=step(fract(vD/st),.24);float a=max(rail,tie);a=mix(a,1.,smoothstep(1.4,2.2,uM)*.35);gl_FragColor=vec4(vec3(.27,.28,.31),a*.85);}`})); tm.renderOrder=6; tm.frustumCulled=false; RW.g.add(tm); RW.tram=tm;
  const sh=new T.Shape(); [[-.5,-.8],[.5,0],[-.5,.8],[-.9,.45],[-.33,0],[-.9,-.45]].forEach((p,i)=>i?sh.lineTo(...p):sh.moveTo(...p)); const ge=new T.ShapeGeometry(sh); ge.rotateX(-Math.PI/2);
  const mk=(c,o)=>{ const m=new T.InstancedMesh(ge,new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true}),900); m.renderOrder=o; m.frustumCulled=false; m.count=0; RW.g.add(m); return m; }; arrows=[mk(0xffffff,7),mk(0x1b2b3c,8)];
  const cv=document.createElement("canvas"); cv.width=cv.height=64; const x=cv.getContext("2d"); x.fillStyle="#fff";x.beginPath();x.arc(32,32,31,0,7);x.fill();x.fillStyle="#dc2626";x.beginPath();x.arc(32,32,27,0,7);x.fill();x.fillStyle="#fff";x.fillRect(15,26,34,12);
  const tx=new T.CanvasTexture(cv); for(const b of ROADS.barriers){ const s=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true})),p=pj(b.c); s.position.set(p[0],4,-p[1]); s.renderOrder=9; s.userData.main=!!b.main; RW.g.add(s); signs.push(s); }
}
const ONE=ROADS.one.map(o=>({n:o.n,l:o.l.map(l=>l.map(pj))}));
function roadFrame(mpp){ RU.uM.value=mpp; RW.g.visible=RW.on&&hs<.6; if(!RW.g.visible) return;
  const near=mpp<1.7; RW.tram.visible=RW.trams; for(const a of arrows) a.visible=RW.one; for(const s of signs){ s.visible=RW.sign&&(near||s.userData.main); s.scale.setScalar(mpp*(near?21:18)); }
  if(Math.abs(mpp/builtM-1)<.04) return; builtM=mpp; const size=mpp*(mpp<.9?9:mpp<2?7.5:5.5), gap=mpp*(near?95:62), M=new T.Matrix4(),Q=new T.Quaternion(),UP=new T.Vector3(0,1,0),V3=new T.Vector3(),K=new T.Vector3(); let c=0;
  for(const o of ONE){ if(!near&&!(S[o.n]&&S[o.n].m)) continue; for(const l of o.l){ let len=0; for(let i=1;i<l.length;i++)len+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]); if(len<size*2) continue; const n=Math.max(1,Math.round(len/gap)); let nx=len/n/2,done=0;
      for(let i=1;i<l.length;i++){ const dx=l[i][0]-l[i-1][0],dy=l[i][1]-l[i-1][1],d=Math.hypot(dx,dy); if(!d) continue; while(nx<=done+d&&c<900){ const k=(nx-done)/d; Q.setFromAxisAngle(UP,Math.atan2(dy,dx)); V3.set(l[i-1][0]+dx*k,4,-(l[i-1][1]+dy*k)); arrows[0].setMatrixAt(c,M.compose(V3,Q,K.setScalar(size*1.55))); arrows[1].setMatrixAt(c,M.compose(V3,Q,K.setScalar(size))); c++; nx+=len/n; } done+=d; } } }
  for(const a of arrows){ a.count=c; a.instanceMatrix.needsUpdate=true; } }
/* shade a block (for a hint, or the part of the city being tested), or draw a border round a rough area, or both */
let patch=null; function area(q,border){ if(patch){ scene.remove(patch); patch.children.forEach(m=>{ m.geometry.dispose(); m.material.dispose(); }); patch=null; } if(!q&&!border) return; patch=new T.Group();
  const fill=(q,o)=>{ const p=[]; for(const k of [0,1,2,0,2,3]) p.push(q[k][0],2.5,-q[k][1]); const g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(p,3)); const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0x0b57e3,transparent:true,opacity:o,depthTest:false,depthWrite:false,side:T.DoubleSide})); m.renderOrder=5; m.frustumCulled=false; patch.add(m); };
  const line=(q,w,c,ro)=>{ const o=new T.Mesh(strip([[...q,q[0],q[1]]],2.6),new T.ShaderMaterial({uniforms:RU,transparent:true,depthTest:false,side:T.DoubleSide,vertexShader:VS(`uM*${w}`),fragmentShader:`void main(){gl_FragColor=vec4(${c},1.);}`})); o.renderOrder=ro; o.frustumCulled=false; patch.add(o); };
  if(q){ fill(q,border?.10:.2); if(!border) line(q,"1.6",".04,.34,.89",6.2); } if(border){ fill(border,.07); line(border,"3.8","1.,1.,1.",6.2); line(border,"2.3",".04,.34,.89",6.3); } scene.add(patch); }
/* light up part of a street */
function stretch(line,mode){ hlFor=null; over(line&&[line.map(pj)],mode); }
const stretches=(list,mode)=>{ hlFor=null; over(list.map(l=>l.map(pj)),mode); };   // several whole streets at once
let hlFor=null;
function over(lines,mode,thin){ if(hlMesh){ scene.remove(hlMesh); hlMesh.children.forEach(m=>{ m.geometry.dispose(); m.material.dispose(); }); hlMesh=null; } if(!lines) return; RU.uC.value.set(0x0647d6); hlMesh=new T.Group(); const g=strip(lines,2);
  // white edge first, then all the blue, so a street mapped as two carriageways still reads as one solid band
  for(const core of [0,1]){ const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:RU,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,vertexShader:VS(core?(thin?"max(5.,uM*5.6)":"max(11.,uM*6.8)"):(thin?"max(7.,uM*8.)":"max(14.,uM*9.8)")),
    fragmentShader:`uniform vec3 uC;uniform float uT;varying float vS,vD;void main(){float d=abs(vS),a=1.-smoothstep(1.-fwidth(vS),1.,d);gl_FragColor=vec4(${core?"mix(uC,vec3(.25,.62,1.),.35+.35*sin(uT*5.))":"vec3(1.)"},a);}`})); m.renderOrder=6.5+core*.1; m.frustumCulled=false; hlMesh.add(m); } scene.add(hlMesh); }

/* ways driven, drawn on the map, and an arrow for where you are */
let ways=null; function routes(list,me){ if(ways){ scene.remove(ways); ways.children.forEach(m=>{ m.geometry.dispose(); m.material.dispose(); }); ways=null; } if(!list) return; ways=new T.Group(); let k=0; const add=(g,w,c)=>{ const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:Object.assign({uL:{value:new T.Color(c)}},RU),transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,vertexShader:VS(`uM*${w.toFixed(1)}`),fragmentShader:`uniform vec3 uL;void main(){gl_FragColor=vec4(uL,1.);}`})); m.renderOrder=6.6+k++*.01; m.frustumCulled=false; ways.add(m); };
  for(const r of list){ const P=r.pts.filter((p,i)=>!i||Math.hypot(p[0]-r.pts[i-1][0],p[1]-r.pts[i-1][1])>.5); if(P.length<2) continue; const seg=P.slice(1).map((p,i)=>{ const a=P[i],L=Math.hypot(p[0]-a[0],p[1]-a[1]),e=4/L; return [[a[0]-(p[0]-a[0])*e,a[1]-(p[1]-a[1])*e],[p[0]+(p[0]-a[0])*e,p[1]+(p[1]-a[1])*e]]; }), g=strip(seg,3); add(g,r.w+2,0xffffff); add(g,r.w,r.col); }
  if(me&&me.dot){ const [x,y]=me.p; for(const [z,c] of [[1.45,0xffffff],[1,0x0b57e3]]){ const g=new T.CircleGeometry(me.dot*z,28); g.rotateX(-Math.PI/2); g.translate(x,3,-y); const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true})); m.renderOrder=6.9+(z<1.1?.05:0); m.frustumCulled=false; ways.add(m); } }
  else if(me){ const [x,y]=me.p,[a,b]=me.u,k=me.s||1,q=(f,s)=>[x+(a*f-b*s)*k,y+(b*f+a*s)*k]; for(const [z,c] of [[1.35,0xffffff],[1,0x0b57e3]]){ const pos=[]; for(const p of [q(34*z,0),q(-20*z,22*z),q(-9*z,0),q(34*z,0),q(-9*z,0),q(-20*z,-22*z)]) pos.push(p[0],3,-p[1]); const g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(pos,3)); const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,side:T.DoubleSide})); m.renderOrder=6.9+(z<1.1?.05:0); m.frustumCulled=false; ways.add(m); } } scene.add(ways); }
let quiet=0; const hush=(ms=260)=>{ quiet=performance.now()+ms; };   // the map holds still while letters are being typed, so the phone has time for the keys
let hook=null, last=0, slow=0, frames=0, lite=0, running=true;
function frame(now){
  requestAnimationFrame(frame); if(document.hidden||!running||(now<quiet&&!tw&&!ptr.size&&!runs.length&&!hp)){last=now;return;}
  const raw=(now-last)/1000; last=now; const dt=Math.min(.05,raw||.016);
  // keep it smooth: drop the sharpness, step by step, on slower phones
  if(raw<.5){ slow=slow*.95+raw*.05; if(++frames>70&&slow>.030&&lite<4){ lite++; frames=0; dpr=[dpr,Math.min(dpr,1.5),1.15,.9,.75][lite]; ren.setPixelRatio(dpr); ren.setSize(W0,H0,false); } }
  U.uT.value+=dt; hs+=(hsTo-hs)*Math.min(1,dt*3.2); U.uH.value=hs;
  const d=tex.image.data; for(let i=0;i<names.length;i++){ glow[i]=glowTo[i]; d[i*4]=glow[i]*255; d[i*4+1]=sel[i]*255; d[i*4+2]=good[i]*255; d[i*4+3]=bad[i]*255; } tex.needsUpdate=true;
  if(tw){ tw.t+=dt*1000/tw.ms; const k=ease(Math.max(0,Math.min(1,tw.t))); for(const q in tw.to) V[q]=tw.from[q]+(tw.to[q]-tw.from[q])*k; if(tw.t>=1)tw=null; } else if(spin&&!ptr.size&&!REDUCED) V.az+=spin*dt;
  place(V); U.uFar.value.set(Math.max(3000,V.d*1.35),Math.max(7000,V.d*2.7)); const mpp=V.d/((H0/2)/Math.tan(cam.fov*Math.PI/360)); U.uW.value=Math.max(.42,Math.min(1.9,mpp*(W0<700?.36:.42)));
  ignFrame(dt); flashFrame(dt); runFrame(Math.min(.2,raw||.016)); hopFrame(Math.min(.1,raw||.016)); roadFrame(mpp); lmFrame(dt,U.uT.value,mpp); ren.render(scene,cam); labelAge(dt); labelFrame(); if(hook) hook(V);
}
function size(){ W0=el.clientWidth||1; H0=el.clientHeight||1; ren.setSize(W0,H0,false); cam.aspect=W0/H0; cam.updateProjectionMatrix(); }
function init(canvas,lab){
  el=canvas; labelsEl=lab; ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"}); if(!ren.capabilities.isWebGL2) throw new Error("no webgl2");
  dpr=Math.min(devicePixelRatio||1,2); ren.setPixelRatio(dpr); ren.setClearColor(SKY); ren.outputColorSpace=T.LinearSRGBColorSpace;
  scene=new T.Scene(); cam=new T.PerspectiveCamera(32,1,20,14000); size(); ground(); streets(); buildings(); landmarks(); roads(); controls();
  requestAnimationFrame(frame);
}
const hullPts=()=>{const o=[];for(let i=0;i<CITY.hull.length;i+=2)o.push([CITY.hull[i],CITY.hull[i+1]]);return o;};
return { init,size,hush,run,hop,hopping:()=>hp&&{t:hp.t,len:hp.len},runs:()=>runs.map(r=>+r.u.uK.value.toFixed(2)),named:()=>labels.some(q=>q.kind==="ctx"),routes,mapView(){ hsTo=hs=.28; spin=0; tw=null; dragMode="pan"; },flash,tag,untag(){ drop(()=>true); },keep,kept,forget,lit:()=>names.map((n,i)=>[n,+glowTo[i].toFixed(2)]).filter(q=>q[1]>0),area,cur:()=>tw?tw.to:V,onFrame(f){ hook=f; },stretch,stretches,seen,rules(v){ Object.assign(RW,v||{on:false}); builtM=0; },dim(v){U.uDim.value=v;},mpp:()=>V.d/((H0/2)/Math.tan(cam.fov*Math.PI/360)),fit,fly,project,pick,ignite,setLabels,S,names,get LMK(){return LMK;},V,ins,hullPts,REDUCED,
  setGlow(n,v,now){ const s=S[n]; if(s){glowTo[s.i]=v; if(now)glow[s.i]=v;} else if(LMK[n]) LMK[n].to=v; },
  mark(n,mode){ const s=S[n]; if(s){ if(mode==="sel"){ over(s.lines,"sel",!s.m); hlFor=n; } else if(hlFor===n){ over(null); hlFor=null; } } if(s){good[s.i]=mode==="good"?1:0;bad[s.i]=mode==="bad"?1:0;} else if(LMK[n]) LMK[n].mode=mode||""; },
  clear(){ if(hlFor){ over(null); hlFor=null; } sel.fill(0);if(!fl.length)good.fill(0);bad.fill(0); for(const n in LMK)LMK[n].mode=""; },
  heights(v){ hsTo=v; if(REDUCED)hs=v; }, lms(show,only){ lmShow=show; lmOnly=!!only; }, spin(v){ spin=v; }, drag(m){ dragMode=m; }, tap(f){ onTap=f; },
  stats:()=>({slow,lite,dpr,busy:!!tw}), settle(){ if(tw){Object.assign(V,tw.to);tw=null;} hs=hsTo; glow.set(glowTo); place(V); }   /* for the tests: positions are right at once, not a frame later */ };
})();
