import json, math, re, sys
from shapely.geometry import LineString, Point
from shapely.ops import linemerge, unary_union
LAT0,LON0=-37.8136,144.9631; KX=math.cos(math.radians(LAT0))*111320; KY=110574
P=lambda lat,lon:((lon-LON0)*KX,(lat-LAT0)*KY)
U=lambda x,y:[round(LAT0+y/KY,6),round(LON0+x/KX,6)]
s=json.load(open('data/streets.json')); A=json.load(open('data/addr.json'))
grid=s['grid']; SW,NW,NE,SE=[P(*c) for c in grid[:4]]
def lerp(a,b,t): return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)
EW=['Flinders Street','Flinders Lane','Collins Street','Little Collins Street','Bourke Street','Little Bourke Street','Lonsdale Street','Little Lonsdale Street','La Trobe Street']
NS=['Spencer Street','King Street','William Street','Queen Street','Elizabeth Street','Swanston Street','Russell Street','Exhibition Street','Spring Street']
# idealised centrelines: grid is a parallelogram; EW streets at fractions south->north, NS at fractions west->east
tEW=[i/8 for i in range(9)]; tNS=[i/8 for i in range(9)]
# compute actual fractions using street centroids projected
def centre(nm):
  pts=[P(*c) for x in s['1'] if x['name']==nm for l in x['lines'] for c in l]; return (sum(p[0] for p in pts)/len(pts), sum(p[1] for p in pts)/len(pts))
out={}
for nm in EW+NS:
  ew = nm in EW
  # line: for EW, from SE->SW edge interpolation at fraction; derive by fitting: use idealised line through centre parallel to grid edge
  c=centre(nm)
  d=(SW[0]-SE[0], SW[1]-SE[1]) if ew else (NW[0]-SW[0], NW[1]-SW[1])   # EW: east->west ; NS: south->north
  L=math.hypot(*d); u=(d[0]/L,d[1]/L)
  # project grid corners to find span
  if ew: a,b=SE,SW
  else: a,b=SW,NW
  # start/end = projections of edge streets
  ln=LineString([(c[0]-u[0]*2000,c[1]-u[1]*2000),(c[0]+u[0]*2000,c[1]+u[1]*2000)])
  pts=[]
  for st,num,la,lo in A:
    if st!=nm: continue
    m=re.match(r'\s*(\d+)',num)
    if not m: continue
    p=Point(P(la,lo))
    if ln.distance(p)>45: continue
    pts.append((ln.project(p)-2000, int(m.group(1))))
  # positions of cross streets along this street
  cross = NS if ew else EW
  cpos=[]
  for cn in cross:
    cc=centre(cn)
    cpos.append(( (cc[0]-c[0])*u[0]+(cc[1]-c[1])*u[1] ))
  # crude: cross-street centre projected is not exact intersection for parallelogram; compute intersection of the two idealised lines instead
  cpos=[]
  for cn in cross:
    cc=centre(cn); dv=(NW[0]-SW[0],NW[1]-SW[1]) if ew else (SW[0]-SE[0],SW[1]-SE[1])
    # solve c + s*u = cc + t*dv
    det=u[0]*(-dv[1]) - u[1]*(-dv[0]); rx,ry=cc[0]-c[0],cc[1]-c[1]
    sP=(rx*(-dv[1]) - ry*(-dv[0]))/det
    cpos.append(sP)
  order=sorted(range(len(cross)),key=lambda i:cpos[i])
  blocks=[]
  for k in range(len(order)-1):
    i,j=order[k],order[k+1]
    nums=sorted(n for d_,n in pts if cpos[i]<=d_<cpos[j])
    if len(nums)>=4:
      lo_=nums[int(len(nums)*0.1)]; hi=nums[int(len(nums)*0.9)-1 if len(nums)>9 else -1]
    elif nums: lo_,hi=nums[0],nums[-1]
    else: lo_=hi=None
    blocks.append({'from':cross[i],'to':cross[j],'n':len(nums),'lo':lo_,'hi':hi,'a':U(c[0]+u[0]*cpos[i],c[1]+u[1]*cpos[i]),'b':U(c[0]+u[0]*cpos[j],c[1]+u[1]*cpos[j])})
  out[nm]=blocks
  print(nm, [(b['from'].split()[0],b['to'].split()[0],b['n'],b['lo'],b['hi']) for b in blocks])
json.dump(out,open('data/numbers_raw.json','w'))
