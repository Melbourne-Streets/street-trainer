"""Make preview/city.json (metres, x east / y north of 144.9631,-37.8136) from the game's data plus the City of Melbourne's 2023 Building Footprints (CC BY 4.0).
usage: python -I preview/prep_city.py <footprints.geojson>   (run from the source folder; needs shapely, numpy).
The geojson: data.melbourne.vic.gov.au dataset 2023-building-footprints, export/geojson, where=in_bbox(geo_point_2d,-37.8235,144.948,-37.8050,144.9765)"""
import json,sys,math,numpy as np
from shapely.geometry import shape,Polygon,LineString,MultiLineString,box,Point
from shapely.ops import transform,unary_union
from shapely.strtree import STRtree
pj=lambda lon,lat:((lon-144.9631)*88180,(lat+37.8136)*110574)
P=lambda ln:[pj(lo,la) for la,lo in ln]
J=lambda f:json.load(open('data/'+f))
ST=J('streets.min.json');LM=J('landmarks.min.json');NUM=J('numbers.json');BASE=J('base.json');MAIN=[s['n'] for s in ST['1']]
ends=np.array([P([c for l in s['l'] for c in l]) for s in ST['1'] if s['n']=='Collins Street'][0]);d=ends[ends[:,0].argmax()]-ends[ends[:,0].argmin()]
A=math.atan2(d[1],d[0]);ca,sa=math.cos(A),math.sin(A)
uv=lambda x,y:(x*ca+y*sa,-x*sa+y*ca)
S={}
for s in ST['2']: S.setdefault(s['n'],[]).extend(P(l) for l in s['l'])
def cen(nm):
    m=MultiLineString(S[nm]);c=m.centroid;return uv(c.x,c.y)
EWs=["Flinders Street","Flinders Lane","Collins Street","Little Collins Street","Bourke Street","Little Bourke Street","Lonsdale Street","Little Lonsdale Street","La Trobe Street"]
NS=[n for n in MAIN if n not in EWs];NS.sort(key=lambda n:cen(n)[0]);print(NS,math.degrees(A),[round(cen(n)[1]) for n in EWs])
G={n:MultiLineString(S[n]) for n in S}
def short(n):return n
def info(nm):
    u,v=cen(nm);cu=[cen(n)[0] for n in NS];cv=[cen(n)[1] for n in EWs]
    i=max(0,min(7,sum(c<u for c in cu)-1));j=max(0,min(7,sum(c<v for c in cv)-1))
    # the main streets it really meets (within 14 m)
    t=[n for n in MAIN if G[n].distance(G[nm])<14]
    return i,j,t
# order: main streets by hand, then landmarks, then laneways column by column (longest first)
CH=[["The long streets",["Flinders Street","Collins Street","Bourke Street","Lonsdale Street","La Trobe Street"]],
    ["Their little sisters",["Flinders Lane","Little Collins Street","Little Bourke Street","Little Lonsdale Street"]],
    ["Crossing the west",["Spencer Street","King Street","William Street","Queen Street"]],
    ["Crossing the east",["Elizabeth Street","Swanston Street","Russell Street","Exhibition Street","Spring Street"]]]
lms=[l for l in LM if 2 in l['levels']]
gl={"transport":"Stations","civic":"Landmarks","shop":"Landmarks","park":"Landmarks"}
CH.append(["Stations and sights",["l:"+l['name'] for l in lms if l['cat'] in gl]]);CH.append(["Essential services",["l:"+l['name'] for l in lms if l['cat'] not in gl]])
lanes={}
for n in S:
    if n in MAIN: continue
    i,j,t=info(n);lanes.setdefault(i,[]).append((-G[n].length,n))
order=[4,5,6,7,3,2,1,0]
for i in order:
    if i in lanes: CH.append([f"Laneways: {NS[i].replace(' Street','')} to {NS[i+1].replace(' Street','')}",[n for _,n in sorted(lanes[i])]])
R=lambda l:[round(c,1) for p in l for c in p]
streets=[]
for n in S:
    i,j,t=info(n);o={"n":n,"l":[R(l) for l in S[n]]}
    if n in MAIN:o["m"]=1
    else:o["b"]=[NS[i],NS[i+1],EWs[j],EWs[j+1]];o["t"]=t
    streets.append(o)
L=[{"n":l['name'],"a":l['alias'],"c":l['cat'],"p":[round(c,1) for c in pj(l['lon'],l['lat'])],"near":sorted(MAIN,key=lambda n:G[n].distance(Point(pj(l['lon'],l['lat']))))[:2]} for l in lms]
# ---- buildings
hull=unary_union([G[n] for n in MAIN]).convex_hull;area=hull.buffer(330)
mainb=unary_union([G[n].buffer(8) for n in MAIN]);names=list(S);tree=STRtree([G[n] for n in names]);mg=[(names.index(n),G[n]) for n in MAIN]
B=[];C=[]
for f in json.load(open(sys.argv[1]))['features']:
    q=f['properties']
    if q['footprint_type']!='Structure' or not f['geometry']: continue
    g=transform(pj,shape(f['geometry'])).buffer(0);h=q['footprint_max_elevation']-q['structure_min_elevation']
    for p in getattr(g,'geoms',[g]):
        if p.geom_type=='Polygon' and p.area>=60 and h>=3 and area.contains(p.centroid): C.append((h,Polygon(p.exterior)))
# drop anything hidden inside something at least as tall (repeats, plant rooms, lower tiers)
C.sort(key=lambda c:-c[0]);ct=STRtree([c[1] for c in C]);tot=0
for k,(h,p) in enumerate(C):
    if any(j<k and C[j][1].intersection(p).area>.93*p.area for j in ct.query(p)): continue
    # a small step on a roof makes no difference from here
    if p.area<160 and any(j>k and h-C[j][0]<5 and C[j][1].intersection(p).area>.9*p.area for j in ct.query(p)): continue
    p=p.simplify(1.3)
    if p.geom_type!='Polygon' or p.is_empty: continue
    tot+=hull.contains(p.centroid)
    near=int(tree.nearest(p));nm=min(mg,key=lambda t:t[1].distance(p))
    nl=near if G[names[near]].distance(p)<60 else -1; mm=nm[0] if nm[1].distance(p)<140 else -1
    c=list(p.exterior.coords)[:-1]
    if not p.exterior.is_ccw:c=c[::-1]
    B.append([round(h),nl,mm,[round(v) for xy in c for v in xy]])
print('buildings',len(B),'inside',tot)
# ---- background
clip=box(-2300,-1700,2300,1900);bg={}
def lines(k,minl=0):
    o=[]
    for l in BASE[k]:
        g=LineString(P(l)).simplify(2).intersection(clip)
        for q in getattr(g,'geoms',[g]):
            if q.geom_type=='LineString' and q.length>minl:o.append([round(v) for xy in q.coords for v in xy])
    return o
def polys(k,mina):
    o=[]
    for rings in BASE[k]:
        try:g=Polygon(P(rings[0]),[P(h) for h in rings[1:]]).buffer(0).simplify(3).intersection(clip)
        except Exception as e:continue
        for q in getattr(g,'geoms',[g]):
            if q.geom_type=='Polygon' and q.area>mina:o.append([[round(v) for xy in q.exterior.coords[:-1] for v in xy]]+[[round(v) for xy in h.coords[:-1] for v in xy] for h in q.interiors])
    return o
bg={"road":lines('major',20)+lines('mid',20),"minor":lines('minor',40),"rail":lines('rail',30),"water":polys('water',200),"green":polys('green',900)}
gh=[round(c) for xy in hull.exterior.coords[:-1] for c in xy]
# the station and the shops above it are one place to everyone (Jack, 2027-01-02): one landmark with two markers
mc=next(l for l in L if l['n']=='Melbourne Central'); ms=next(l for l in L if l['n']=='Melbourne Central Station')
ms['a']+=['Melbourne Central']+mc['a']; ms['also']=[mc['p']]; L.remove(mc)
for c in CH: c[1]=[k for k in c[1] if k!='l:Melbourne Central']
json.dump({"ang":A,"ew":EWs,"ns":NS,"streets":streets,"lms":L,"chapters":CH,"b":B,"bg":bg,"hull":gh},open('preview/city.json','w'),separators=(',',':'))
import os;print(os.path.getsize('preview/city.json'),{k:len(v) for k,v in bg.items()},[(c[0],len(c[1])) for c in CH])
print(streets[60:64])
