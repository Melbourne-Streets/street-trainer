import json, math, re, sys, statistics as stt
LAT0,LON0=-37.8136,144.9631; KX=math.cos(math.radians(LAT0))*111320; KY=110574
P=lambda lat,lon:((lon-LON0)*KX,(lat-LAT0)*KY)
U=lambda x,y:[round(LAT0+y/KY,6),round(LON0+x/KX,6)]
s=json.load(open('data/streets.json')); A=json.load(open('data/addr.json'))
EW=['Flinders Street','Flinders Lane','Collins Street','Little Collins Street','Bourke Street','Little Bourke Street','Lonsdale Street','Little Lonsdale Street','La Trobe Street']
NS=['Spencer Street','King Street','William Street','Queen Street','Elizabeth Street','Swanston Street','Russell Street','Exhibition Street','Spring Street']
def pts(nm): return [P(*c) for x in s['1'] if x['name']==nm for l in x['lines'] for c in l]
def fitline(nm):
  p=pts(nm); mx=sum(a for a,b in p)/len(p); my=sum(b for a,b in p)/len(p)
  sxx=sum((a-mx)**2 for a,b in p); syy=sum((b-my)**2 for a,b in p); sxy=sum((a-mx)*(b-my) for a,b in p)
  ang=0.5*math.atan2(2*sxy,sxx-syy); return (mx,my),(math.cos(ang),math.sin(ang))
LINES={nm:fitline(nm) for nm in EW+NS}
def inter(a,b):
  (c1,u1),(c2,u2)=LINES[a],LINES[b]
  det=u1[0]*(-u2[1])-u1[1]*(-u2[0]); rx,ry=c2[0]-c1[0],c2[1]-c1[1]
  t=(rx*(-u2[1])-ry*(-u2[0]))/det; return (c1[0]+u1[0]*t,c1[1]+u1[1]*t)
out={}
for nm in EW+NS:
  ew=nm in EW; cross=NS[::-1] if ew else EW   # EW numbered from Spring (east); NS numbered from Flinders (south)
  X=[inter(nm,c) for c in cross]
  # distance along from X[0]
  ux=(X[-1][0]-X[0][0],X[-1][1]-X[0][1]); Ln=math.hypot(*ux); ux=(ux[0]/Ln,ux[1]/Ln); nx=(-ux[1],ux[0])
  pos=[ (x[0]-X[0][0])*ux[0]+(x[1]-X[0][1])*ux[1] for x in X]
  data=[]
  for st,num,la,lo in A:
    if st!=nm: continue
    m=re.match(r'\s*(\d+)',num)
    if not m: continue
    p=P(la,lo); d=(p[0]-X[0][0])*ux[0]+(p[1]-X[0][1])*ux[1]; off=(p[0]-X[0][0])*nx[0]+(p[1]-X[0][1])*nx[1]
    if abs(off)>45 or d<-30 or d>Ln+30: continue
    data.append((d,int(m.group(1)),off))
  # robust linear fit through origin-ish: iterative trimming
  D=data[:]
  for it in range(5):
    n=len(D); mx=sum(d for d,_,_ in D)/n; my=sum(v for _,v,_ in D)/n
    b=sum((d-mx)*(v-my) for d,v,_ in D)/sum((d-mx)**2 for d,_,_ in D); a=my-b*mx
    res=[abs(v-(a+b*d)) for d,v,_ in D]; lim=max(25, sorted(res)[int(len(res)*0.8)])
    D=[x for x,r in zip(D,res) if r<=lim]
  nums=[]
  for i,pp in enumerate(pos):
    est=a+b*pp
    near=[v-(a+b*d) for d,v,_ in D if abs(d-pp)<70]
    if len(near)>=4: est+=max(-30,min(30,stt.median(near)))
    nums.append(est)
  nums[0]=0
  for i in range(1,len(nums)): nums[i]=max(nums[i], nums[i-1]+10)
  nums=[int(5*round(v/5)) for v in nums]
  # parity side: odd numbers on which side (sign of offset)
  odd=[off for d,v,off in D if v%2]; even=[off for d,v,off in D if v%2==0]
  side_odd = (stt.median(odd)>0) if odd and even else None
  # left of travel direction (nx is left of ux)
  out[nm]={'pts':[U(*x) for x in X],'cross':cross,'nums':nums,'oddLeft':side_odd,'n':len(D),'resid':round(stt.median([abs(v-(a+b*d)) for d,v,_ in D]),1)}
  print(nm, len(data), len(D), nums, 'odd on left' if side_odd else 'odd on right', 'mresid',out[nm]['resid'], 'odd/even med', round(stt.median(odd),1) if odd else None, round(stt.median(even),1) if even else None)
json.dump(out,open('data/numbers.json','w'))
