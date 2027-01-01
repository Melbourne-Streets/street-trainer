/* Drive mode (trial): a job, a driver's-eye view, and one choice at each intersection. No names and no map until the end.
   Quickest = shortest way with the fewest turns. Follows one-way streets, except for a short last stretch. Closed only at physical barriers. */
const Drive=(()=>{
const T=THREE, EW=CITY.ew, NS=CITY.ns, WAY=DRIVEDATA.way;
const pj=c=>[(c[1]-144.9631)*88180,(c[0]+37.8136)*110574];
const TURN=45;        // metres a turn is worth when comparing ways
const LAST=60;        // wrong way down a one-way is fine for the last this many metres (Jack: "about 50 m")
const DX=[0,1,0,-1], DY=[1,0,-1,0], FACE=["north","east","south","west"];
const wide=n=>!/^Little|Lane$/.test(n), HALF=n=>wide(n)?10:3.2, FOOT=n=>wide(n)?15:5;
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

const at=(a,b)=>[NS.indexOf(a+" Street"),EW.indexOf(b)];
const JOBS=[[["Swanston","Flinders Street"],0,"La Trobe Street",200],[["Elizabeth","Collins Street"],2,"Flinders Lane",275],[["Spencer","Collins Street"],1,"Little Bourke Street",205],[["Elizabeth","La Trobe Street"],2,"Flinders Street",300],[["King","Lonsdale Street"],1,"Collins Street",120],[["Exhibition","Flinders Street"],0,"Little Lonsdale Street",460]]
  .map(([f,d,n,num])=>{ const [i,j]=at(...f), to=place(n,num); return {i,j,d,to,best:best(to,i,j,d)}; });

/* ---- the street scene. Built the first time it's needed ---- */
let G=null, car=null, sky=null, pin=null;
function build(){ const {scene,strip,FOG,U}=City.kit; G=new T.Group(); G.visible=false; scene.add(G);
  const mat=(o)=>new T.ShaderMaterial(Object.assign({uniforms:U,side:T.DoubleSide,transparent:true,depthWrite:false},o));
  const layer=(pos,col,ro)=>{ const g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(pos,3)); g.setAttribute("col",new T.Float32BufferAttribute(col,3)); const m=new T.Mesh(g,mat({vertexShader:`attribute vec3 col;varying vec3 vC;varying float vD;varying vec2 vP;void main(){vC=col;vP=position.xz;vec4 v=modelViewMatrix*vec4(position,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`,fragmentShader:FOG+`varying vec3 vC;varying vec2 vP;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}void main(){float n=mix(h(floor(vP*3.)),.5,smoothstep(8.,40.,vD));gl_FragColor=vec4(fog(vC*(.985+.03*n)),1.);}`})); m.frustumCulled=false; m.renderOrder=ro; G.add(m); };
  const quad=(o,c,a,b,h)=>{ const L=dist(a,b)||1, nx=-(b[1]-a[1])/L*h, ny=(b[0]-a[0])/L*h, P=[[a[0]+nx,a[1]+ny],[a[0]-nx,a[1]-ny],[b[0]-nx,b[1]-ny],[b[0]+nx,b[1]+ny]]; for(const k of [0,1,2,0,2,3]){ o.p.push(P[k][0],.12,-P[k][1]); o.c.push(...c); } };
  const foot={p:[],c:[]},road={p:[],c:[]},mark={p:[],c:[]};
  // laneways first, then the main streets over them
  for(const n in City.S) if(!City.S[n].m) for(const l of City.S[n].lines) for(let k=1;k<l.length;k++) quad(foot,[.60,.61,.63],l[k-1],l[k],2);
  const lines=[...EW.map((n,j)=>[n,NS.map((_,i)=>X[i][j])]),...NS.map((n,i)=>[n,EW.map((_,j)=>X[i][j])])];
  for(const pass of [0,1]) for(const [n,P] of lines){ if(pass!==(wide(n)?1:0)) continue; const Q=P.map(p=>p.slice()), far=(a,b,m)=>{ const L=dist(a,b); return [a[0]+(a[0]-b[0])/L*m,a[1]+(a[1]-b[1])/L*m]; }; Q.unshift(far(P[0],P[1],26)); Q.push(far(P[P.length-1],P[P.length-2],26)); for(let k=1;k<Q.length;k++){ quad(foot,[.79,.785,.765],Q[k-1],Q[k],FOOT(n)); quad(road,[.93,.92,.89],Q[k-1],Q[k],HALF(n)+.18); } }
  for(const [n,P] of lines){ const Q=P; for(let k=1;k<Q.length;k++) quad(road,[.45,.465,.49],Q[k-1],Q[k],HALF(n)); quad(road,[.45,.465,.49],Q[0],lines&&[Q[0][0]*2-Q[1][0],Q[0][1]*2-Q[1][1]].map((v,q)=>Q[0][q]+(v-Q[0][q])*.24),HALF(n)); const e=Q.length-1; quad(road,[.45,.465,.49],Q[e],[0,1].map(q=>Q[e][q]+(Q[e][q]-Q[e-1][q])*.24),HALF(n)); }
  const tram=ROADS.tram.map(l=>l.map(pj)); for(const l of tram) for(let k=1;k<l.length;k++) quad(mark,[.53,.54,.55],l[k-1],l[k],1.35);
  for(const l of tram) for(let k=1;k<l.length;k++){ const a=l[k-1],b=l[k],L=dist(a,b)||1,nx=-(b[1]-a[1])/L*.72,ny=(b[0]-a[0])/L*.72; for(const s of [-1,1]) quad(mark,[.27,.285,.31],[a[0]+nx*s,a[1]+ny*s],[b[0]+nx*s,b[1]+ny*s],.05); }
  const trams=new Set(ROADS.trams||[]), white=[.96,.96,.95];
  for(const [n,P] of lines){ const ew=EW.includes(n); for(let k=1;k<P.length;k++){ const a=P[k-1],b=P[k],L=dist(a,b),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L, cr=ew?NS:EW, s0=HALF(cr[k-1])+3,s1=L-HALF(cr[k])-3, w=WAY[n][k-1], pt=(s,o)=>[a[0]+ux*s-uy*o,a[1]+uy*s+ux*o];
      const dash=(o,on,off,h)=>{ for(let s=s0+6;s<s1-6;s+=on+off) quad(mark,white,pt(s,o),pt(Math.min(s+on,s1-6),o),h); };
      if(wide(n)){ dash(3.5,3,6,.07); dash(-3.5,3,6,.07); if(!trams.has(n)) quad(mark,white,pt(s0,0),pt(s1,0),.07); quad(mark,white,pt(s1,.2),pt(s1,9.8),.22); quad(mark,white,pt(s0,-.2),pt(s0,-9.8),.22); }
      else if(w==="="){ dash(0,2,4,.06); quad(mark,white,pt(s1,.1),pt(s1,3),.2); quad(mark,white,pt(s0,-.1),pt(s0,-3),.2); }
      else if(w!=="x"){ const f=w===">"?1:-1; quad(mark,white,pt(f>0?s1:s0,-3),pt(f>0?s1:s0,3),.2); for(const q of [.12,.5,.85]){ const s=s0+(s1-s0)*(f>0?q:1-q); quad(mark,white,pt(s,0),pt(s+f*2.6,0),.13); const t=pt(s+f*4.6,0),u=pt(s+f*2.4,.75),v=pt(s+f*2.4,-.75); for(const z of [t,u,v]){ mark.p.push(z[0],.12,-z[1]); mark.c.push(...white); } } }
      for(const [s,cn] of [[HALF(cr[k-1])+.8,1],[L-HALF(cr[k])-.8,1]]) for(const o of [0,1.7]) quad(mark,white,pt(s+(s<L/2?o*.9:-o*.9),-HALF(n)+.4),pt(s+(s<L/2?o*.9:-o*.9),HALF(n)-.4),.06*cn); } }
  layer(foot.p,foot.c,3.1); layer(road.p,road.c,3.2); layer(mark.p,mark.c,3.3);
  // shadows of the buildings on the road, each spot darkened once
  const sh=new T.Mesh(City.kit.bg,mat({vertexShader:`varying float vD;void main(){float h=min(position.y,70.);vec4 v=modelViewMatrix*vec4(position.x+h*.42,.14,position.z-h*.26,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`,fragmentShader:`varying float vD;void main(){gl_FragColor=vec4(.13,.19,.32,.27*(1.-smoothstep(250.,900.,vD)));}`,stencilWrite:true,stencilFunc:T.EqualStencilFunc,stencilRef:0,stencilZPass:T.IncrementStencilOp})); sh.frustumCulled=false; sh.renderOrder=3.5; G.add(sh);
  // signal poles on the corners
  const pole=new T.BoxGeometry(.16,4.6,.16), head=new T.BoxGeometry(.42,1.1,.42); const solid=c=>new T.ShaderMaterial({uniforms:Object.assign({uC:{value:new T.Color(c)}},U),vertexShader:`varying float vD;varying vec3 vN;void main(){vN=normal;vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`,fragmentShader:FOG+`uniform vec3 uC;varying vec3 vN;void main(){gl_FragColor=vec4(fog(uC*(.85+.15*vN.x)),1.);}`});
  const inst=(g,m,list)=>{ const o=new T.InstancedMesh(g,m,list.length); list.forEach((x,k)=>o.setMatrixAt(k,x)); o.frustumCulled=false; G.add(o); return o; };
  const M=(x,y,z,s,sy)=>new T.Matrix4().compose(new T.Vector3(x,y,-z),new T.Quaternion(),new T.Vector3(s,sy||s,s)), ca=Math.cos(CITY.ang),sa=Math.sin(CITY.ang), po=[],he=[];
  X.forEach((r,i)=>r.forEach((c,j)=>{ const a=HALF(NS[i])+1,b=HALF(EW[j])+1; for(const [p,q] of [[1,1],[1,-1],[-1,1],[-1,-1]]){ const x=c[0]+p*a*ca-q*b*sa,y=c[1]+p*a*sa+q*b*ca; po.push(M(x,2.3,y,1)); he.push(M(x,4.3,y,1)); } })); inst(pole,solid(0x5b646c),po); inst(head,solid(0x23292f),he);
  // real street trees: trunk and crown
  const TR=DRIVEDATA.trees, near=(x,y)=>{ const u=x*ca+y*sa,v=-x*sa+y*ca; for(let k=0;k<9;k++){ if(Math.abs(u-X[k][4][0]*ca-X[k][4][1]*sa)<(HALF(NS[k])+.3)&&v>-545&&v<410) return true; if(Math.abs(v+X[4][k][0]*sa-X[4][k][1]*ca)<(HALF(EW[k])+.3)&&u>-965&&u<925) return true; } return false; };
  const tk=[],cr=[],cc=[]; let r=7; const rnd=()=>(r=r*16807%2147483647)/2147483647; const Q=new T.Quaternion(),UP=new T.Vector3(0,1,0);
  for(let k=0;k<TR.length;k+=3){ const x=TR[k],y=TR[k+1],e=TR[k+2]>9,s=TR[k+2]%10; if(near(x,y)) continue; const w=1.3+s*.4, h=2.9+s*.45, tall=(1+rnd()*.35)*(e?1.25:1.05); tk.push(M(x,h/2,y,.16+s*.045,h)); Q.setFromAxisAngle(UP,rnd()*6.3); cr.push(new T.Matrix4().compose(new T.Vector3(x,h+w*tall*.72,-y),Q,new T.Vector3(w,w*tall,w))); const v=rnd()*.09; cc.push(e?[.36+v,.47+v,.36+v]:[.37+v,.56+v*1.3,.27+v*.6]); }
  inst(new T.CylinderGeometry(1,1.25,1,5),solid(0x75695c),tk);
  const blob=new T.IcosahedronGeometry(1,1), bp=blob.attributes.position; for(let k=0;k<bp.count;k++){ const v=new T.Vector3().fromBufferAttribute(bp,k), q=.86+.24*Math.abs(Math.sin(v.x*5.1+v.y*7.3)*Math.cos(v.z*6.2-v.y*3.1)); bp.setXYZ(k,v.x*q,v.y*q,v.z*q); } blob.computeVertexNormals();
  const cm=new T.ShaderMaterial({uniforms:U,vertexShader:`attribute vec3 cc;varying vec3 vN,vC;varying float vD;void main(){vC=cc;vN=normalize(mat3(instanceMatrix)*normal);vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`,fragmentShader:FOG+`varying vec3 vN,vC;void main(){float l=dot(normalize(vN),normalize(vec3(-.6,.75,.4)))*.5+.5;gl_FragColor=vec4(fog(vC*(.55+.62*l)),1.);}`}); const crown=inst(blob,cm,cr); crown.geometry.setAttribute("cc",new T.InstancedBufferAttribute(new Float32Array(cc.flat()),3));
  sky=new T.Mesh(new T.SphereGeometry(2400,24,12),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 uFog;varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec3 d=normalize(vP);float y=max(0.,d.y);vec3 c=mix(uFog,vec3(.42,.66,.90),smoothstep(0.,.55,y));vec2 q=d.xz/(y+.18)*1.6;float f=n(q)*.55+n(q*2.1)*.3+n(q*4.3)*.15;c=mix(c,vec3(1.),smoothstep(.52,.78,f)*.8*smoothstep(.02,.2,y));gl_FragColor=vec4(c,1.);}`})); sky.frustumCulled=false; sky.renderOrder=-5; G.add(sky);
  const cv=document.createElement("canvas"); cv.width=256; cv.height=320; pin=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),transparent:true,depthTest:false})); pin.renderOrder=20; pin.visible=false; pin.center.set(.5,0); G.add(pin); pin.cv=cv; }
function flag(to){ const x=pin.cv.getContext("2d"); x.clearRect(0,0,256,320); x.fillStyle="#16232f"; x.fillRect(122,120,12,200); x.fillStyle="#0b7a45"; x.strokeStyle="#fff"; x.lineWidth=10; x.beginPath(); x.roundRect(12,12,232,124,22); x.fill(); x.stroke(); x.fillStyle="#fff"; x.font="800 88px Overpass,Arial,sans-serif"; x.textAlign="center"; x.textBaseline="middle"; x.fillText(to.num,128,80); pin.material.map.needsUpdate=true; }

/* ---- driving: the path is a list of points; the car runs along it and stops at its end ---- */
let path=[], cumul=[], s=0, v=0, limits=[], onEnd=null, eye=null;
const vec=d=>{ const a=CITY.ang, c=Math.cos(a), n=Math.sin(a); return [[-n,c],[c,n],[n,-c],[-c,-n]][d]; };
const lane=(i,j,d)=>{ const n=street(i,j,d); return wide(n)?4.2:WAY[n].includes("=")?1.5:0; };
const back=(i,j,d)=>HALF(street(i,j,(d+1)%4))+8;
/* a spot on the left of the street, m metres past (or before) a crossing */
const spot=(i,j,d,m)=>{ const p=X[i][j],u=vec(d),o=lane(i,j,d); return [p[0]+u[0]*m-u[1]*o,p[1]+u[1]*m+u[0]*o]; };
function put(p){ const l=path[path.length-1]; if(l){ const d=dist(l,p); if(d<.05) return; cumul.push(cumul[cumul.length-1]+d); } else cumul.push(0); path.push(p); }
function begin(i,j,d){ path=[]; cumul=[]; s=0; v=0; limits=[]; put(spot(i,j,d,-back(i,j,d)-.2)); put(spot(i,j,d,-back(i,j,d))); }
/* from the stop line, through the crossing in direction e, to the next stop line (or the address) */
function extend(i,j,d,e,to){ const a=spot(i,j,d,-back(i,j,d)), b=spot(i,j,e,back(i,j,e)), u=vec(d), w=vec(e), k=dist(a,b)*(d===e?.33:(e-d+4)%4===2?1.6:.5), s0=cumul[cumul.length-1];
  for(let q=1;q<=24;q++){ const t=q/24,m=1-t; put([0,1].map(z=>m*m*m*a[z]+3*m*m*t*(a[z]+u[z]*k)+3*m*t*t*(b[z]-w[z]*k)+t*t*t*b[z])); } extend.out=cumul[cumul.length-1]; if(d!==e) limits.push([s0,cumul[cumul.length-1],48]);
  const R=to?reach(to,i,j,e):null, x=i+DX[e], y=j+DY[e]; if(R!==null){ if(R>back(i,j,e)+3) put(spot(i,j,e,Math.max(R-7,back(i,j,e)+2))); } else put(spot(x,y,e,-back(x,y,e))); return R!==null; }
function on(m){ m=Math.max(0,Math.min(cumul[cumul.length-1],m)); let k=1; while(k<path.length-1&&cumul[k]<m) k++; const t=(m-cumul[k-1])/((cumul[k]-cumul[k-1])||1),a=path[k-1],b=path[k]; return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; }
let yaw=0, tilt=0;
function step(dt,cam,W,H,ins){ const end=cumul[cumul.length-1], A=190; let cap=125; const brake=(m,vv)=>Math.sqrt(vv*vv+2*A*Math.max(0,m)); cap=Math.min(cap,brake(end-s,0)); for(const [a,b,l] of limits) if(s<b) cap=Math.min(cap,s>a?l:brake(a-s,l));
  if(City.REDUCED){ s=end; v=0; } else { v=Math.min(cap,v+150*dt); s=Math.min(end,s+Math.max(v,end-s>.01?1.2:0)*dt); }
  const p=on(s), look=11, q0=on(s+look), over=s+look-end; let dx=q0[0]-p[0],dy=q0[1]-p[1]; if(over>0){ const z=on(end-.1),e=path[path.length-1],L=dist(e,z)||1; dx+=(e[0]-z[0])/L*over; dy+=(e[1]-z[1])/L*over; }
  let y=Math.atan2(dx,dy), g=y-yaw; g=Math.atan2(Math.sin(g),Math.cos(g)); yaw+=g*Math.min(1,step.snap?1:dt*22); step.snap=false;
  const eyeH=2.3, portrait=H>W; cam.fov=portrait?74:56; cam.near=1; cam.far=2600; cam.up.set(0,1,0); cam.position.set(p[0],eyeH,-p[1]); cam.lookAt(p[0]+Math.sin(yaw)*40,eyeH+(portrait?2.4:3.4),-(p[1]+Math.cos(yaw)*40)); cam.setViewOffset(W,H,0,(ins.b-ins.t)/2*.8,W,H); cam.updateMatrixWorld(); sky.position.copy(cam.position);
  if(pin.visible){ const d=dist(p,[pin.position.x,-pin.position.z]), k=Math.max(3.4,d*.085); pin.scale.set(k,k*1.25,1); }
  if(s>=end-.02&&onEnd){ const f=onEnd; onEnd=null; f(); } }
function see(v){ if(v&&!G) build(); City.eye(v?step:null,G); step.snap=true; }

/* ---- the trial: jobs one after the other ---- */
let ui=null, J=0, R=[], c=null;   // c = the job being driven
const PTS=20;
let seat=false;   // which of the two versions: on the map (default), or the driver's seat
const swap=`<button class="txt" id="swap" style="width:100%;min-height:44px;margin:4px 0 -12px;font-size:15px"></button>`;
function swapOn(){ const b=ui.$("swap"); b.textContent=seat?"Switch to the map version":"Switch to the driver's seat"; b.onclick=()=>{ seat=!seat; ui.restart(); }; }
function start(u){ ui=u; J=0; R=[]; c=null; if(seat) return job(); list=deal(10); T0=performance.now(); City.untag(); mjob(); }

/* ---- the map version: tap the corners you'd turn at (or use the arrow keys). The line jumps there at once and the score comes with the last tap ---- */
let list=[], T0=0, prev=null, glide=null, G0=0;
/* from a standstill any direction is free to start with */
const freeBest=(to,i,j)=>[0,1,2,3].map(d=>{ const b=best(to,i,j,d); return b&&b.w[0]===d?b:null; }).filter(Boolean).reduce((a,b)=>!a||b.c<a.c?b:a,null);
function deal(n){ const o=[], used=new Set(), names=Object.keys(NUMBERS); let guard=0; const rnd=k=>Math.floor(Math.random()*k);
  while(o.length<n&&guard++<4000){ const s=names[rnd(names.length)]; if(used.has(s)) continue; const N=NUMBERS[s],k=rnd(8),a=N.nums[k],b=N.nums[k+1],num=Math.round(a+(b-a)*(.25+.5*Math.random())), to=place(s,num); if(s==="Spring Street"&&to.j>3||s==="Elizabeth Street"&&to.j===0) continue;
    const i=rnd(9),j=rnd(9),w=freeBest(to,i,j); if(!w||w.m<350||w.m>1500||i===8&&j>3) continue; const L=legs(i,j,w.w).length; if(L<(o.length<3?2:2)||L>(o.length<4?2:4)) continue; used.add(s); o.push({i,j,d:w.w[0],to,best:w}); } return o; }
function mjob(){ const o=list[J]; c={o,i:o.i,j:o.j,d:null,w:[],taps:[],pen:0,looks:0,slips:0,done:false,t:performance.now()}; see(false); City.mapView(); City.rules({on:true,trams:false,one:true,sign:true}); City.forget(o.to.n); ui.top(J,list.length,R.reduce((a,b)=>a+b.pts,0),R);
  ui.show(`<div class="job"><b>Get to ${o.to.num} ${o.to.n}</b><button id="undo" disabled>Undo</button></div><p id="say">${J?"&nbsp;":"Tap each corner you'd turn at, then the address."}</p>${swap}`); ui.on("undo",undo); swapOn(); ui.insets(); if(!J) City.fly(City.fit(CORNERS,0,.42,10,300),0); City.tap(mtap); City.setLabels([["Start","pin","",X[o.i][o.j]]]); draw(); }
const CORNERS=[X[0][0],X[8][0],X[8][8],X[0][8]];
const turns=(w,d0)=>w.reduce((a,d,k)=>a+(k?d!==w[k-1]:d0!=null&&d!==d0),0), costOf=w=>length(c.o.i,c.o.j,w,c.o.to)+TURN*turns(w);
/* the line so far, with the newest part running out quickly behind the arrow. The last job's line stays a moment, in green */
function draw(){ const P=points(c.o.i,c.o.j,c.w,c.fin?c.o.to:null), old=glide?glide.at:0; let L=0; for(let k=1;k<P.length;k++) L+=dist(P[k-1],P[k]); glide={P,L,at:Math.min(old,L),from:Math.min(old,L),t:performance.now()}; if(!c.w.length) glide.at=glide.from=glide.L=0; paint(); if(!draw.on){ draw.on=true; requestAnimationFrame(run); } }
function run(){ draw.on=false; if(!c||!glide||c.fin||seat) return; const k=City.REDUCED?1:Math.min(1,(performance.now()-glide.t)/200); glide.at=glide.from+(glide.L-glide.from)*k*(2-k); paint(); if(k<1||prev){ draw.on=true; requestAnimationFrame(run); } }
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
function job(){ const o=JOBS[J]; watch.length=0; c={o,i:o.i,j:o.j,d:o.d,w:[],pen:0,looks:0,slips:0,q:0,done:false}; City.setLabels([]); City.untag(); City.routes(null); City.rules(false); begin(o.i,o.j,o.d); onEnd=null; see(true); pin.visible=false; flag(o.to); hud(); dash(`You're on <b>${street(o.i,o.j,o.d)}</b> at ${street(o.i,o.j,o.d+1)}, facing ${FACE[o.d]}.`); }
function hud(){ ui.top(J,JOBS.length,R.reduce((a,b)=>a+b.pts,0),R); }
const ARROW={3:'<path d="M20 20v-6a4 4 0 0 0-4-4H5M9 5l-5 5 5 5"/>',0:'<path d="M12 21V4M6 10l6-6 6 6"/>',1:'<path d="M4 20v-6a4 4 0 0 1 4-4h11M15 5l5 5-5 5"/>'}, SAY={3:"Left",0:"Straight",1:"Right"};
function dash(msg,bad){ const o=c.o; ui.show(`<div class="job"><b>Get to ${o.to.num} ${o.to.n}</b><button id="where">Where am I?</button></div><p id="say" class="${bad?"no":""}">${msg||"&nbsp;"}</p><div class="turns">${[3,0,1].map(r=>`<button data-r="${r}" aria-label="${SAY[r]}"><svg class="i" viewBox="0 0 24 24">${ARROW[r]}</svg><span>${SAY[r]}</span></button>`).join("")}</div><div class="row" style="margin:0"><button class="txt" id="uturn">Turn around</button>${swap}</div>`); swapOn();
  for(const b of ui.panel.querySelectorAll("[data-r]")) b.onclick=()=>choose(+b.dataset.r); ui.on("uturn",()=>choose(2)); ui.on("where",where); ways(); ui.insets(); }
/* grey out only the ways that leave the map; anything else is for you to know */
function ways(){ for(const b of ui.panel.querySelectorAll("[data-r]")){ b.disabled=c.last||block(c.i,c.j,(c.d+ +b.dataset.r)%4).s==="off"; b.classList.remove("on"); } const u=ui.$("uturn"); if(u) u.disabled=!!c.last; }
function say(t,bad){ const e=ui.$("say"); if(e){ e.innerHTML=t||"&nbsp;"; e.className=bad?"no":""; } }
/* you can pick the next turn as soon as you're through a crossing, so nothing waits. Before that, a second tap is ignored */
function choose(r){ if(!c||c.done||c.last||c.map||c.q) return; const e=(c.d+r)%4, b=block(c.i,c.j,e); if(b.s==="off") return;
  if(!legal(c.o.to,c.i,c.j,e)){ c.slips++; c.pen+=2; ui.snd.bad(); say(b.s==="barrier"?"A barrier blocks that way. Pick another.":"That's one-way, against you. Pick another.",true); return; }
  ui.snd.tap(); const last=extend(c.i,c.j,c.d,e,c.o.to); c.w.push(e); c.d=e; c.q++; say(""); const btn=ui.panel.querySelector(`[data-r="${r}"]`);
  if(last){ c.last=true; ways(); if(btn) btn.classList.add("on"); const p=c.o.to.p,u=vec(e),n=lane(c.i,c.j,e); pin.position.set(p[0]-u[1]*(n+4),0,-(p[1]+u[0]*(n+4))); pin.visible=true; onEnd=arrive; }
  else { c.i=b.i; c.j=b.j; ways(); if(btn) btn.classList.add("on"); const mine=c; const free=()=>{ if(c!==mine) return; c.q=Math.max(0,c.q-1); if(!c.last&&btn) btn.classList.remove("on"); }; watch.push([extend.out+2,free]); } }
const watch=[]; setInterval(()=>{ while(watch.length&&(s>=watch[0][0]||s>=cumul[cumul.length-1]-.1)) watch.shift()[1](); },40);
function drop(t){ const m=c.o; return points(m.i,m.j,c.w,t?m.to:null); }
function where(){ if(!c||c.done||c.last) return; if(c.map){ c.map=false; City.setLabels([]); City.routes(null); City.rules(false); see(true); dash(""); return; }
  c.map=true; c.looks++; c.pen+=5; s=cumul[cumul.length-1]; const p=on(s), u=vec(c.d); see(false); City.mapView(); City.routes([{pts:[...drop(),p],col:0x0b57e3,w:3.2}],{p,u}); City.setLabels(ui.grid); ui.show(`<div class="job"><b>You're on ${street(c.i,c.j,c.d)}, coming up to ${street(c.i,c.j,c.d+1)}</b></div><p>Heading ${FACE[c.d]}. The job is ${c.o.to.num} ${c.o.to.n}.</p><button class="go" id="where" style="width:100%">Back to driving</button>`); ui.on("where",where); ui.insets(); City.fly(City.fit([[p[0]-330,p[1]-330],[p[0]+330,p[1]+330]],0,.42,6,300),0); ui.$("where").focus({preventScroll:true}); }
function arrive(){ const o=c.o, b=o.best, m=length(o.i,o.j,c.w,o.to), extra=Math.max(0,Math.round((m-b.m)/10)*10), tn=w=>w.reduce((a,d,k)=>a+(d!==(k?w[k-1]:o.d)?1:0),0), more=tn(c.w)-tn(b.w), top=extra<30&&more<=0; const pts=Math.max(1,(top?PTS:extra<250?12:6)-c.pen); c.done=true; R.push({extra,more,pts,looks:c.looks,slips:c.slips,top,to:o.to}); (top?ui.snd.ok:ui.snd.mid)(4); hud(); const mine=c; setTimeout(()=>{ if(c===mine) over(top,extra,more,pts,b); },City.REDUCED?0:350); }
function length(i,j,w,to){ let m=0; w.forEach((d,k)=>{ const r=k===w.length-1?reach(to,i,j,d):null, b=block(i,j,d); m+=r!==null?r:b.len; i=b.i; j=b.j; }); return m; }
function over(top,extra,more,pts,b){ const o=c.o, bp=points(o.i,o.j,b.w,o.to), mp=drop(true), W=words(o.i,o.j,o.d,b.w); if(!seat) W[0][0]="Take"; see(false); City.mapView(); City.rules({on:true,trams:false,one:true,sign:true});
  City.routes(top?[{pts:mp,col:0x0aa357,w:4.4}]:[{pts:bp,col:0x0aa357,w:7.5},{pts:mp,col:0x0b57e3,w:3}]); const used=new Set([...legs(o.i,o.j,b.w),...legs(o.i,o.j,c.w)].map(l=>l.n)); used.add(street(o.i,o.j,1)); used.add(street(o.i,o.j,0)); City.setLabels([[`${o.to.num}`,"pin","good",o.to.p],["Start","pin","",X[o.i][o.j]],...ui.grid.filter(g=>used.has(g[0])),...ui.grid.filter(g=>!used.has(g[0])&&wide(g[0]))]);
  const cost=[c.looks?`${c.looks===1?"One look":c.looks+" looks"} at the map`:"",c.slips?`${c.slips===1?"one wrong pick":c.slips+" wrong picks"}`:""].filter(Boolean).join(" and ");
  ui.show(`<div class="res ${top?"c":"p"}" style="margin-bottom:8px">${ui.ic(top?"ok":"mid")}<div>${top?"That's the quickest way":extra>=30?`${extra} m further than the quickest way`:`Same distance, but ${more===1?"one more turn":more+" more turns"}`}<small>+${pts} point${pts===1?"":"s"}${cost?`. ${cost} cost ${c.pen}`:""}</small></div></div>${top?"":`<p class="key" style="gap:14px"><span><b class="sw" style="display:inline-block;background:#0aa357"></b> Quickest</span><span><b class="sw" style="display:inline-block;background:#0b57e3"></b> Yours</span></p>`}<ol class="way">${W.map(([a,n,f])=>`<li>${a} <b>${n}</b></li>`).join("")}</ol>${why(b)}<button class="go" id="nx" style="width:100%">${J<(seat?JOBS:list).length-1?"Next job":"See how you went"}</button>`); ui.on("nx",()=>{ J++; J<(seat?JOBS:list).length?(seat?job:mjob)():summary(); }); ui.insets(); City.fly(City.fit([...bp,...mp],0,.42,34,500),0); ui.$("nx").focus({preventScroll:true}); }
/* the reason, where the quickest way isn't the obvious one */
function why(b){ const o=c.o; let i=o.i,j=o.j; for(let k=0;k<b.w.length;k++){ const x=block(i,j,b.w[k]); if(x.s==="against") return `<p>${o.to.n} is one-way against you here, but it's only the last ${Math.round(reach(o.to,i,j,b.w[k])/5)*5} m.</p>`; i=x.i; j=x.j; } if(o.to.n==="Flinders Street"&&(street(o.i,o.j,o.d)==="Elizabeth Street"||!seat&&NS[o.i]==="Elizabeth Street")) return "<p>Barriers stop you driving between Elizabeth Street and Flinders Street.</p>"; const w=WAY[o.to.n]; if(!/[=x]/.test(w)) return `<p>${o.to.n} is one-way, heading ${w[0]===">"?"east":"west"}.</p>`; return ""; }
const clock=s=>s<60?`${Math.round(s)} seconds`:`${Math.floor(s/60)} min ${Math.round(s%60)} s`;
function summary(){ const t=R.reduce((a,b)=>a+b.pts,0), q=R.filter(r=>r.top).length; c=null; City.untag(); City.routes(null); ui.end(`<div class="score"><b>${q}</b><span>of ${R.length} by the quickest way</span></div><p>${seat?"":`${clock((performance.now()-T0)/1000)} for all ${R.length}. `}${t} points. This is a trial, so it isn't saved.</p><div class="split5">${R.map(r=>`<span>${r.to.num} ${r.to.n}</span><b style="color:var(--${r.top?"ok":"mid"})">${r.top?"Quickest":r.extra>=30?`+${r.extra} m`:"Extra turn"}</b>`).join("")}</div><div class="row" style="margin-top:0"><button id="fin">Home</button><button class="go" id="again">Go again</button></div>`); ui.on("fin",ui.home); ui.on("again",()=>ui.restart()); }
function stop(){ c=null; glide=prev=null; City.tap(null); watch.length=0; see(false); City.routes(null); }
function key(e){ if(!seat){ const d={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3}[e.key]; if(c&&!c.done){ if(d!==undefined){ e.preventDefault(); move(d,1); } else if(e.key==="Backspace"){ e.preventDefault(); undo(); } } return; } const r={ArrowLeft:3,ArrowUp:0,ArrowRight:1,ArrowDown:2}[e.key]; if(r===undefined||!c||c.done||c.map) return; e.preventDefault(); if(!e.repeat) choose(r); }
return {freeBest,deal,set seat(v){ seat=v; },get seat(){ return seat; },get list(){ return list; },start,stop,key,JOBS,best,place,block,legal,words,X,get c(){return c;},get R(){return R;},get left(){return cumul[cumul.length-1]-s;},skip(){ s=cumul[cumul.length-1]; v=0; }};
})();
