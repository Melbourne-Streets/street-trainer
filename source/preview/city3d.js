/* The 3D city: ground, water, parks, glowing streets, buildings whose windows follow the streets, landmark beacons, traffic, camera. */
const City=(()=>{
const T=THREE; T.ColorManagement.enabled=false; const W=320, REDUCED=matchMedia("(prefers-reduced-motion: reduce)").matches;
const NIGHT=0x0a1420;
let ren,scene,cam,el,W0=1,H0=1,dpr,labelsEl;
const glow=new Float32Array(W), sel=new Float32Array(W), good=new Float32Array(W), bad=new Float32Array(W), glowTo=new Float32Array(W);
const tex=new T.DataTexture(new Uint8Array(W*4),W,1,T.RGBAFormat); tex.minFilter=tex.magFilter=T.NearestFilter; tex.needsUpdate=true;
const U={uS:{value:tex},uT:{value:0},uH:{value:1},uW:{value:1},uIgn:{value:-1},uIgnT:{value:0},uFog:{value:new T.Color(NIGHT)},uFar:{value:new T.Vector2(3200,7600)},uWin:{value:1},uDim:{value:.55}};
const S={}, names=[]; let LMK={}, hs=1, hsTo=1, traffic, cars=[];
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
  const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:`attribute vec3 nrm;attribute float sid,side,mn,al;uniform sampler2D uS;uniform float uW;varying float vSide,vMn,vAl,vSid,vD;varying vec4 vS;
      void main(){vS=texture2D(uS,vec2((sid+.5)/${W}.,.5));vSide=side;vMn=mn;vAl=al;vSid=sid;float up=max(max(vS.g,vS.b),vS.a);
      vec3 p=position+nrm*side*uW*(mn>.5?26.:15.+5.*up);p.y+=up*1.5;vec4 v=modelViewMatrix*vec4(p,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:FOG+`varying float vSide,vMn,vAl,vSid;varying vec4 vS;uniform float uT,uIgn,uIgnT,uH,uDim;
      void main(){float d=abs(vSide);float core=1.-smoothstep(.2,.3,d);float halo=pow(1.-d,2.2);
      float g=vS.r*mix(uDim,1.,smoothstep(.1,.5,uH));float spark=0.;if(abs(uIgn-vSid)<.5){float k=uIgnT*1.15;g*=smoothstep(k,k-.05,vAl);spark=exp(-abs(vAl-k)*22.)*step(uIgnT,.999);}
      vec3 lit=vMn>.5?vec3(1.,.76,.40):vec3(1.,.42,.66);
      vec3 c=mix(vec3(.40,.52,.66),vec3(.27,.37,.49),uH)*core*(vMn>.5?1.:.55);
      c=mix(c,lit*(core*.95+halo*.55)+vec3(.28)*core*g,g);
      c+=vec3(1.)*spark*(core+halo);
      float pu=.82+.18*sin(uT*4.);
      c=mix(c,(vec3(.16,.72,1.)*(core+halo*.75)+vec3(.45)*core)*pu,vS.g);
      c=mix(c,vec3(.22,.95,.52)*(core+halo*.8)+vec3(.3)*core,vS.b);
      c=mix(c,vec3(1.,.27,.30)*(core+halo*.7),vS.a);
      float f=1.-smoothstep(uFar.x,uFar.y,vD);gl_FragColor=vec4(c*f,1.);}`});
  const m=new T.Mesh(g,mat); m.frustumCulled=false; m.renderOrder=3; scene.add(m);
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
  const mat=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
    vertexShader:`attribute vec3 nrm;attribute float sa,sb,rn,hh;attribute vec2 wuv;uniform sampler2D uS;uniform float uH;varying vec3 vN;varying vec2 vUv;varying float vRn,vD,vLit,vLane,vHh;
      void main(){float A=sa<0.?0.:texture2D(uS,vec2((sa+.5)/${W}.,.5)).r;float B=sb<0.?0.:texture2D(uS,vec2((sb+.5)/${W}.,.5)).r;
      vLit=max(A,B*.8);vLane=A>B*.8+.01&&sa!=sb?1.:0.;vN=nrm;vUv=wuv;vRn=rn;vHh=hh;vec3 p=position;p.y*=uH;vec4 v=modelViewMatrix*vec4(p,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:FOG+`varying vec3 vN;varying vec2 vUv;varying float vRn,vLit,vLane,vHh;uniform float uH,uT,uWin;
      float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.);}
      void main(){float up=vN.y;float s=dot(vN,normalize(vec3(-.55,.35,.6)))*.5+.5;
      float tone=fract(vRn*7.13);vec3 c=mix(vec3(.058,.090,.128),vec3(.090,.128,.170),tone)*(.62+.75*s);
      if(up>.5){c=mix(vec3(.085,.122,.164),vec3(.120,.160,.205),tone)*(.8+.004*vHh);c=mix(c,vec3(.085,.12,.16),1.-uH);}
      vec3 warm=mix(vec3(1.,.70,.36),vec3(1.,.90,.68),fract(vRn*3.7));
      if(up<.5){vec2 q=vUv/vec2(3.6,3.5);vec2 id=floor(q),f=fract(q);float w=step(.2,f.x)*step(f.x,.82)*step(.28,f.y)*step(f.y,.80);
        float aa=clamp(max(fwidth(q.x),fwidth(q.y))*1.3-.35,0.,1.);float r=h1(id+floor(vRn*13.));float on=step(r,.13+vLit*.42);
        float k=mix(w*on,(.13+vLit*.42)*.30,aa);c+=warm*k*(.45+.6*h1(id*1.7+vRn))*smoothstep(.15,.7,uH)*uWin;
        vec3 sc=mix(vec3(1.,.70,.34),vec3(1.,.36,.62),vLane);c+=sc*vLit*(.55*exp(-vUv.y/9.)+.10*exp(-vUv.y/45.))*mix(.35,1.,uH);}
      gl_FragColor=vec4(fog(c),1.);}`});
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
  const k=9000; flat([[[-k,-k,k,-k,k,k,-k,k]]],-3,0x0d1824);
  flat([[CITY.hull]],-1.5,0x101d2b);
  flat(CITY.bg.green,-2.2,0x12302a);
  flat(CITY.bg.water,-2,0x123a58,`c+=vec3(.10,.20,.26)*pow(max(0.,sin(vP.x*.05+vP.z*.09+uT*.5)*sin(vP.x*.021-vP.z*.06-uT*.35)),3.);`);
  const L=(ls,col,op)=>{ const p=[]; for(const l of ls) for(let i=2;i<l.length;i+=2) p.push(l[i-2],-1,-l[i-1],l[i],-1,-l[i+1]);
    const g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(p,3)); const m=new T.LineSegments(g,new T.LineBasicMaterial({color:col,transparent:true,opacity:op})); m.frustumCulled=false; scene.add(m); };
  L(CITY.bg.road,0x3b536b,.75); L(CITY.bg.minor,0x24384c,.55); L(CITY.bg.rail,0x2f4356,.6);
}

function landmarks(){
  const pil=new T.CylinderGeometry(1,1,1,12,1,true); pil.translate(0,.5,0);
  const gem=new T.OctahedronGeometry(1);
  for(const l of CITY.lms){
    const u={uC:{value:new T.Color(0xb9c6ff)},uA:{value:0}};
    const p=new T.Mesh(pil,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
      vertexShader:`varying float vY;void main(){vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform vec3 uC;uniform float uA;varying float vY;void main(){gl_FragColor=vec4(uC*uA*pow(1.-vY,1.4),1.);}`}));
    const g=new T.Mesh(gem,new T.MeshBasicMaterial({color:0x5b6f86})); g.renderOrder=6; g.material.depthTest=false; g.material.transparent=true;
    p.position.set(l.p[0],0,-l.p[1]); g.position.copy(p.position); p.renderOrder=5; scene.add(p,g);
    LMK[l.n]={l,p,g,u,k:0,to:0,mode:""};
  }
}
function lmFrame(dt,t,mpp){
  for(const n in LMK){ const o=LMK[n]; if(o.ft>0){ o.ft-=dt; if(o.ft<=0) o.fm=""; } const md=o.mode||o.fm||""; o.k+=(o.to-o.k)*Math.min(1,dt*4);
    const on=md!=="", col=md==="sel"?0x35baff:md==="good"?0x3cf08a:md==="bad"?0xff5058:0xffe3b0;
    const vis=on||lmShow||(o.k>.02&&hs>.3); o.p.visible=o.g.visible=vis&&!(lmOnly&&!on&&!lmShow); if(!vis) continue;
    const s=on?1:Math.max(.0,o.k); o.u.uC.value.set(col); o.u.uA.value=on?1.1:s*.75;
    const wd=Math.max(5,mpp*(on?5:2.5)); o.p.scale.set(wd,(on?230:60+150*s)*(.25+.75*hs),wd);
    const gs=mpp*(on?11:6+2*s); o.g.scale.set(gs,gs*1.25,gs); o.g.rotation.y=t*.8; o.g.position.y=gs*1.3+(on?Math.sin(t*3)*gs*.25:0);
    o.g.material.color.set(on?col:s>.05?0xffe3b0:0x9db0c4); o.g.material.opacity=on?1:.92; }
}
let lmShow=false, lmOnly=false;

function mkTraffic(){
  const N=170; for(let i=0;i<N;i++){ const ms=names.filter(n=>S[n].m); const s=S[ms[Math.floor(i*7.3)%ms.length]]; const l=s.lines.reduce((a,b)=>b.length>a.length?b:a); const cum=[0]; for(let k=1;k<l.length;k++)cum.push(cum[k-1]+Math.hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]));
    cars.push({s,l,cum,L:cum[cum.length-1],d:Math.random()*cum[cum.length-1],v:9+Math.random()*7,dir:i%2?1:-1}); }
  const g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(new Float32Array(N*3),3)); g.setAttribute("color",new T.Float32BufferAttribute(new Float32Array(N*3),3));
  traffic=new T.Points(g,new T.PointsMaterial({size:3.2,sizeAttenuation:false,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false})); traffic.frustumCulled=false; traffic.renderOrder=4; scene.add(traffic);
}
function carFrame(dt){
  traffic.visible=hs>.5; if(!traffic.visible) return; const p=traffic.geometry.attributes.position,c=traffic.geometry.attributes.color; traffic.material.size=2.4*dpr;
  cars.forEach((a,i)=>{ a.d+=a.v*a.dir*dt; if(a.d<0)a.d+=a.L; if(a.d>a.L)a.d-=a.L; let k=1; while(k<a.cum.length-1&&a.cum[k]<a.d)k++;
    const q=(a.d-a.cum[k-1])/(a.cum[k]-a.cum[k-1]||1),A=a.l[k-1],B=a.l[k],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1,o=4*a.dir;
    p.setXYZ(i,A[0]+dx*q-dy/l*-o,2.5,-(A[1]+dy*q+dx/l*-o)); const g=glow[a.s.i]; if(a.dir>0)c.setXYZ(i,g,g*.95,g*.8); else c.setXYZ(i,g,g*.22,g*.18); });
  p.needsUpdate=c.needsUpdate=true;
}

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
function seen(n){ const L=ins.l+24,R=W0-ins.r-24,Tp=ins.t+24,B=H0-ins.b-24; place(V); let bd=1e9,bx=0,by=0; const P=S[n]?S[n].lines.flatMap(l=>l.flatMap((p,i)=>i?[0,.25,.5,.75,1].map(k=>[l[i-1][0]+(p[0]-l[i-1][0])*k,l[i-1][1]+(p[1]-l[i-1][1])*k]):[])):[LMK[n].l.p];
  let vis=0; for(const p of P){ const q=project(p[0],p[1]); const dx=Math.max(L-q[0],0,q[0]-R),dy=Math.max(Tp-q[1],0,q[1]-B),d=dx+dy; if(!d) vis++; if(d<bd){bd=d;bx=q[0]<L?L-q[0]:q[0]>R?R-q[0]:0;by=q[1]<Tp?Tp-q[1]:q[1]>B?B-q[1]:0;} } if(vis/P.length>.3) return;
  const cx=(L+R)/2,cy=(Tp+B)/2; if(!vis&&!S[n]||S[n]&&!S[n].m){ let sx=0,sy=0; for(const p of P){const q=project(p[0],p[1]);sx+=q[0]/P.length;sy+=q[1]/P.length;} bx=cx-sx;by=cy-sy; } else { bx*=1.6; by*=1.6; if(!bx&&!by) return; }
  const a=pick(cx,cy),b=pick(cx-bx,cy-by); if(a&&b) fly({x:V.x+b[0]-a[0],y:V.y+b[1]-a[1]},260); }
function fly(v,ms){ spin=0; const from=Object.assign({},V); v=Object.assign({},V,v); let da=v.az-from.az; da=Math.atan2(Math.sin(da),Math.cos(da)); v.az=from.az+da; if(REDUCED)ms=0;
  if(!ms){ Object.assign(V,v); tw=null; return; } tw={from,to:v,t:0,ms}; }
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

/* ---- touch, mouse, wheel ---- */
let onTap=null, dragMode="pan"; const ptr=new Map(); let down=null, moved=0;
function controls(){
  const xy=e=>{const r=el.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
  el.addEventListener("pointerdown",e=>{ try{el.setPointerCapture(e.pointerId);}catch(_){} ptr.set(e.pointerId,xy(e)); if(ptr.size===1){down={t:performance.now(),p:xy(e)};moved=0;} else moved=99; });
  el.addEventListener("pointermove",e=>{ const o=ptr.get(e.pointerId); if(!o)return; const n=xy(e); 
    if(ptr.size===1){ moved=Math.max(moved,Math.hypot(n[0]-down.p[0],n[1]-down.p[1])); if(moved>8){ tw=null; if(dragMode==="spin"){ spin=0; V.az-=(n[0]-o[0])*.005; V.p=Math.min(1.2,Math.max(.25,V.p-(n[1]-o[1])*.004)); } else { place(V); const a=pick(...o),b=pick(...n); if(a&&b){V.x+=a[0]-b[0];V.y+=a[1]-b[1];clampV();} } } }
    else if(ptr.size===2){ tw=null; const k=[...ptr.keys()].find(k=>k!==e.pointerId),q=ptr.get(k); const d0=Math.hypot(o[0]-q[0],o[1]-q[1]),d1=Math.hypot(n[0]-q[0],n[1]-q[1]); zoomAt((n[0]+q[0])/2,(n[1]+q[1])/2,d0/(d1||1)); if(dragMode==="pan"){place(V);const a=pick((o[0]+q[0])/2,(o[1]+q[1])/2),b=pick((n[0]+q[0])/2,(n[1]+q[1])/2);if(a&&b){V.x+=a[0]-b[0];V.y+=a[1]-b[1];clampV();}} }
    ptr.set(e.pointerId,n); });
  const up=e=>{ ptr.delete(e.pointerId); };
  el.addEventListener("click",e=>{ if(!down||moved>8||performance.now()-down.t>900||!onTap) return; place(V); const g=pick(...xy(e)); if(g) onTap(g,V.d/((H0/2)/Math.tan(cam.fov*Math.PI/360)),xy(e)); });
  el.addEventListener("mousedown",e=>e.preventDefault());
  el.addEventListener("pointerup",up); el.addEventListener("pointercancel",up);
  el.addEventListener("wheel",e=>{ e.preventDefault(); tw=null; zoomAt(...xy(e),Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.004)); },{passive:false});
}
function clampV(){ V.x=Math.max(-1300,Math.min(1400,V.x)); V.y=Math.max(-1100,Math.min(1100,V.y)); V.d=Math.max(220,Math.min(7000,V.d)); }
function zoomAt(sx,sy,k){ place(V); const a=pick(sx,sy); V.d*=k; clampV(); place(V); const b=pick(sx,sy); if(a&&b&&dragMode==="pan"){V.x+=a[0]-b[0];V.y+=a[1]-b[1];} clampV(); }

/* ---- street name labels that lie along the street ---- */
let labels=[]; const mkLab=(n,cls,ttl)=>{ const s=document.createElement("span"); s.className="lab "+(cls||""); s.textContent=n; s.style.opacity=0; labelsEl.append(s); return {n,s,w:s.offsetWidth,o:S[n],l:LMK[n],cls,ttl}; };
function setLabels(list){ labels=labels.filter(q=>{ if(q.ttl>0) return true; q.s.remove(); return false; }); labels.push(...list.map(([n,c])=>mkLab(n,c))); }
/* a name that shows for a moment and goes, whatever else is happening */
function tag(n,cls,ms){ labels=labels.filter(q=>{ if(!q.ttl) return true; q.s.remove(); return false; }); labels.unshift(mkLab(n,cls,ms||1500)); }
function labelAge(dt){ if(labels.some(q=>q.ttl&&(q.ttl-=dt*1000)<=0)) labels=labels.filter(q=>{ if(q.ttl===undefined||q.ttl>0) return true; q.s.remove(); return false; }); }
function labelFrame(){
  const L=ins.l+8,R=W0-ins.r-8,Tp=ins.t+8,B=H0-ins.b-8, used=[];
  for(const q of labels){ let best=null; const wd=q.w/2+4;
    if(q.o){ for(const l of q.o.lines) for(let i=1;i<l.length;i++){ const a=project(...l[i-1]),b=project(...l[i]); const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/28)); let an=Math.atan2(b[1]-a[1],b[0]-a[0]); if(an>1.5708)an-=Math.PI; if(an<=-1.5708)an+=Math.PI;
        const hx=Math.abs(Math.cos(an))*wd,hy=Math.abs(Math.sin(an))*wd+8;
        for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n; let c=Math.hypot(x-(L+R)/2,y-(Tp+B)/2)*(q.cls?1:-.25); c+=Math.max(0,L-x+hx,x+hx-R)*20+Math.max(0,Tp-y+hy,y+hy-B)*20; for(const u of used)c+=Math.max(0,u[2]+hx-Math.abs(x-u[0]))*Math.max(0,u[3]+hy-Math.abs(y-u[1]))*.6; if(!best||c<best.c)best={c,x,y,an,hx,hy}; } } }
    else if(q.l){ const [x,y]=project(...q.l.l.p); best={x,y:y-34,an:0,hx:wd,hy:12,c:0}; best.x=Math.max(L+wd,Math.min(R-wd,best.x)); }
    if(!best){q.s.style.opacity=0;continue;} const off=best.x<L-20||best.x>R+20||best.y<Tp-20||best.y>B+20||(!q.cls&&best.c>2500);
    q.s.style.opacity=off?0:1; const lift=q.o&&q.cls?-17:0; q.s.style.transform=`translate(${best.x.toFixed(1)}px,${best.y.toFixed(1)}px) rotate(${best.an.toFixed(3)}rad) translate(-50%,-50%) translateY(${lift}px)`; if(!off)used.push([best.x,best.y,best.hx,best.hy]); }
}

/* ---- switching a street on ---- */
let ign=null;
function ignite(n,to,ms){ const s=S[n]; if(!s){ if(LMK[n]) LMK[n].to=to; return; } glow[s.i]=glowTo[s.i]=to; if(REDUCED) return; ign={i:s.i,t:0,ms:ms||450}; U.uIgn.value=s.i; U.uIgnT.value=0; }
function ignFrame(dt){ if(!ign) return; ign.t+=dt*1000/ign.ms; U.uIgnT.value=Math.min(1,ign.t); if(ign.t>=1){ U.uIgn.value=-1; ign=null; } }
/* a coloured flash that dies away by itself, so nothing has to wait for it */
const fl=[]; function flash(n,mode,ms){ const s=S[n]; if(s) fl.push({a:mode==="good"?good:bad,i:s.i,t:1,ms:ms||900}); else if(LMK[n]){ const o=LMK[n]; o.fm=mode; o.ft=(ms||900)/1000; } }
function flashFrame(dt){ for(let k=fl.length-1;k>=0;k--){ const f=fl[k]; f.t-=dt*1000/f.ms; f.a[f.i]=Math.max(0,Math.min(1,f.t*1.6)); if(f.t<=0){ f.a[f.i]=0; fl.splice(k,1); } } }

/* ---- road rules: tram tracks, one-way arrows, physical barriers ---- */
const RW={g:null,on:false}; const pj=c=>[(c[1]-144.9631)*88180,(c[0]+37.8136)*110574];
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
    fragmentShader:`uniform float uM;varying float vS,vD;void main(){float st=exp2(ceil(log2(uM*6.5)));float d=abs(vS);float rail=smoothstep(.42,.5,d)*(1.-smoothstep(.72,.8,d));float tie=step(fract(vD/st),.24);float a=max(rail,tie);a=mix(a,1.,smoothstep(1.4,2.2,uM)*.35);gl_FragColor=vec4(vec3(.70,.56,1.),a*.9);}`})); tm.renderOrder=6; tm.frustumCulled=false; RW.g.add(tm);
  const sh=new T.Shape(); [[-.5,-.8],[.5,0],[-.5,.8],[-.9,.45],[-.33,0],[-.9,-.45]].forEach((p,i)=>i?sh.lineTo(...p):sh.moveTo(...p)); const ge=new T.ShapeGeometry(sh); ge.rotateX(-Math.PI/2);
  const mk=(c,o)=>{ const m=new T.InstancedMesh(ge,new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true}),900); m.renderOrder=o; m.frustumCulled=false; m.count=0; RW.g.add(m); return m; }; arrows=[mk(0x07101a,7),mk(0xffffff,8)];
  const cv=document.createElement("canvas"); cv.width=cv.height=64; const x=cv.getContext("2d"); x.fillStyle="#fff";x.beginPath();x.arc(32,32,31,0,7);x.fill();x.fillStyle="#dc2626";x.beginPath();x.arc(32,32,27,0,7);x.fill();x.fillStyle="#fff";x.fillRect(15,26,34,12);
  const tx=new T.CanvasTexture(cv); for(const b of ROADS.barriers){ const s=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true})),p=pj(b.c); s.position.set(p[0],4,-p[1]); s.renderOrder=9; s.userData.main=!!b.main; RW.g.add(s); signs.push(s); }
}
const ONE=ROADS.one.map(o=>({n:o.n,l:o.l.map(l=>l.map(pj))}));
function roadFrame(mpp){ RU.uM.value=mpp; RW.g.visible=RW.on&&hs<.5; if(!RW.g.visible) return;
  const near=mpp<1.7; for(const s of signs){ s.visible=near||s.userData.main; s.scale.setScalar(mpp*(near?21:18)); }
  if(Math.abs(mpp/builtM-1)<.04) return; builtM=mpp; const size=mpp*(mpp<.9?9:mpp<2?7.5:5.5), gap=mpp*(near?95:62), M=new T.Matrix4(),Q=new T.Quaternion(),UP=new T.Vector3(0,1,0),V3=new T.Vector3(),K=new T.Vector3(); let c=0;
  for(const o of ONE){ if(!near&&!(S[o.n]&&S[o.n].m)) continue; for(const l of o.l){ let len=0; for(let i=1;i<l.length;i++)len+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]); if(len<size*2) continue; const n=Math.max(1,Math.round(len/gap)); let nx=len/n/2,done=0;
      for(let i=1;i<l.length;i++){ const dx=l[i][0]-l[i-1][0],dy=l[i][1]-l[i-1][1],d=Math.hypot(dx,dy); if(!d) continue; while(nx<=done+d&&c<900){ const k=(nx-done)/d; Q.setFromAxisAngle(UP,Math.atan2(dy,dx)); V3.set(l[i-1][0]+dx*k,4,-(l[i-1][1]+dy*k)); arrows[0].setMatrixAt(c,M.compose(V3,Q,K.setScalar(size*1.55))); arrows[1].setMatrixAt(c,M.compose(V3,Q,K.setScalar(size))); c++; nx+=len/n; } done+=d; } } }
  for(const a of arrows){ a.count=c; a.instanceMatrix.needsUpdate=true; } }
/* light up part of a street */
function stretch(line,mode){ hlFor=null; over(line&&[line.map(pj)],mode); }
let hlFor=null;
function over(lines,mode){ if(hlMesh){ scene.remove(hlMesh); hlMesh.geometry.dispose(); hlMesh=null; } if(!lines) return; RU.uC.value.set(mode==="bad"?0xff5058:mode==="good"?0x3cf08a:0x22c4ff);
  hlMesh=new T.Mesh(strip(lines,2),new T.ShaderMaterial({uniforms:RU,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,vertexShader:VS("max(9.,uM*9.)"),fragmentShader:`uniform vec3 uC;uniform float uT;varying float vS,vD;void main(){float d=abs(vS);float core=1.-smoothstep(.38,.5,d);gl_FragColor=vec4(mix(uC,vec3(1.),core*.45),max(core,.6*(1.-d)))*(.95+.05*sin(uT*4.));}`})); hlMesh.renderOrder=6.5; hlMesh.frustumCulled=false; scene.add(hlMesh); }

let last=0, slow=0, frames=0, lite=0, running=true;
function frame(now){
  requestAnimationFrame(frame); if(document.hidden||!running){last=now;return;}
  const raw=(now-last)/1000; last=now; const dt=Math.min(.05,raw||.016);
  // keep it smooth: drop the sharpness, then the windows' detail, on slower phones
  if(raw<.5){ slow=slow*.95+raw*.05; if(++frames>70&&slow>.030&&lite<4){ lite++; frames=0; dpr=[dpr,Math.min(dpr,1.5),1.15,.9,.75][lite]; ren.setPixelRatio(dpr); ren.setSize(W0,H0,false); } }
  U.uT.value+=dt; hs+=(hsTo-hs)*Math.min(1,dt*3.2); U.uH.value=hs;
  const d=tex.image.data; for(let i=0;i<names.length;i++){ glow[i]+=(glowTo[i]-glow[i])*Math.min(1,dt*3); d[i*4]=glow[i]*255; d[i*4+1]=sel[i]*255; d[i*4+2]=good[i]*255; d[i*4+3]=bad[i]*255; } tex.needsUpdate=true;
  if(tw){ tw.t+=dt*1000/tw.ms; const k=ease(Math.min(1,tw.t)); for(const q in tw.to) V[q]=tw.from[q]+(tw.to[q]-tw.from[q])*k; if(tw.t>=1)tw=null; } else if(spin&&!ptr.size&&!REDUCED) V.az+=spin*dt;
  place(V); U.uFar.value.set(Math.max(3000,V.d*1.35),Math.max(7000,V.d*2.7)); const mpp=V.d/((H0/2)/Math.tan(cam.fov*Math.PI/360)); U.uW.value=Math.max(.42,Math.min(1.9,mpp*(W0<700?.42:.5)));
  ignFrame(dt); flashFrame(dt); roadFrame(mpp); lmFrame(dt,U.uT.value,mpp); carFrame(dt); ren.render(scene,cam); labelAge(dt); labelFrame();
}
function size(){ W0=el.clientWidth||1; H0=el.clientHeight||1; ren.setSize(W0,H0,false); cam.aspect=W0/H0; cam.updateProjectionMatrix(); }
function init(canvas,lab){
  el=canvas; labelsEl=lab; ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"}); if(!ren.capabilities.isWebGL2) throw new Error("no webgl2");
  dpr=Math.min(devicePixelRatio||1,2); ren.setPixelRatio(dpr); ren.setClearColor(NIGHT); ren.outputColorSpace=T.LinearSRGBColorSpace;
  scene=new T.Scene(); cam=new T.PerspectiveCamera(32,1,20,14000); size(); ground(); streets(); buildings(); landmarks(); mkTraffic(); roads(); controls();
  requestAnimationFrame(frame);
}
const hullPts=()=>{const o=[];for(let i=0;i<CITY.hull.length;i+=2)o.push([CITY.hull[i],CITY.hull[i+1]]);return o;};
return { init,size,flash,tag,untag(){ labels=labels.filter(q=>{ if(!q.ttl) return true; q.s.remove(); return false; }); },stretch,seen,rules(v){RW.on=v;builtM=0;},dim(v){U.uDim.value=v;},mpp:()=>V.d/((H0/2)/Math.tan(cam.fov*Math.PI/360)),fit,fly,project,pick,ignite,setLabels,S,names,get LMK(){return LMK;},V,ins,hullPts,REDUCED,
  setGlow(n,v,now){ const s=S[n]; if(s){glowTo[s.i]=v; if(now)glow[s.i]=v;} else if(LMK[n]){LMK[n].to=v; if(now)LMK[n].k=v;} },
  mark(n,mode){ const s=S[n]; if(s&&s.m){ if(mode==="sel"){ over(s.lines,"sel"); hlFor=n; } else if(hlFor===n){ over(null); hlFor=null; } } if(s){sel[s.i]=mode==="sel"?1:0;good[s.i]=mode==="good"?1:0;bad[s.i]=mode==="bad"?1:0;} else if(LMK[n]) LMK[n].mode=mode||""; },
  clear(){ if(hlFor){ over(null); hlFor=null; } sel.fill(0);if(!fl.length)good.fill(0);bad.fill(0); for(const n in LMK)LMK[n].mode=""; },
  heights(v){ hsTo=v; if(REDUCED)hs=v; }, lms(show,only){ lmShow=show; lmOnly=!!only; }, spin(v){ spin=v; }, drag(m){ dragMode=m; }, tap(f){ onTap=f; },
  stats:()=>({slow,lite,dpr,busy:!!tw}), settle(){ if(tw){Object.assign(V,tw.to);tw=null;} hs=hsTo; glow.set(glowTo); } };
})();
