import json, math, sys, re
from shapely.geometry import LineString, Polygon, MultiLineString, Point
from shapely.ops import linemerge, unary_union
d=json.load(open(sys.argv[1])); W=d['ways']; N=d['nodes']
LAT0,LON0=-37.8136,144.9631; KX=math.cos(math.radians(LAT0))*111320; KY=110574
P=lambda lat,lon:((lon-LON0)*KX,(lat-LAT0)*KY)
U=lambda x,y:(round(LAT0+y/KY,6),round(LON0+x/KX,6))
SW=P(-37.821076,144.955070);NW=P(-37.813173,144.951433);NE=P(-37.807457,144.970857);SE=P(-37.815276,144.974902)
grid=Polygon([SW,NW,NE,SE])
clip12=grid.buffer(15,join_style=2); clip3=grid.buffer(1000)
CORE=['Flinders Street','Flinders Lane','Collins Street','Little Collins Street','Bourke Street','Little Bourke Street','Lonsdale Street','Little Lonsdale Street','La Trobe Street','Spencer Street','King Street','William Street','Queen Street','Elizabeth Street','Swanston Street','Russell Street','Exhibition Street','Spring Street']
ALIAS={'Bourke Street Mall':'Bourke Street'}
EDGE={'Victoria Parade','Victoria Street','Batman Avenue','Wellington Parade South','Kings Way'}
ROAD={'motorway','trunk','primary','secondary','tertiary','unclassified','residential','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link','living_street','service','pedestrian','busway','road'}
def ok(t,inner):
  h=t.get('highway')
  nm=t.get('name','')
  if re.search(r'ramp|entrance|exit|private|car ?park|driveway|#|access|emergency|clocktower|^[A-Z]{2}\d+$',nm,re.I) or h=='motorway_link': return False
  if 'name' not in t or t.get('tunnel')=='yes' or t.get('indoor')=='yes' or t.get('area')=='yes': return False
  if h in ROAD: return True
  if inner and h=='footway' and t.get('footway') not in ('sidewalk','crossing'): return True
  return False
def lines_for(level):
  clip=clip3 if level==3 else clip12
  out={}
  for wid,w in W.items():
    t=w['tags']; nm=ALIAS.get(t.get('name'),t.get('name'))
    if level==1 and nm not in CORE: continue
    if not ok(t, True): continue
    ls=LineString([P(*N[r]) for r in w['refs']])
    if not ls.intersects(clip): continue
    g=ls.intersection(clip)
    parts=[g] if g.geom_type=='LineString' else [p for p in getattr(g,'geoms',[]) if p.geom_type=='LineString']
    for p in parts:
      if p.length<0.5: continue
      # drop stubs: short pieces poking into the clip edge
      if p.length<25 and p.distance(clip.exterior)<1 and ls.length>p.length+1: continue
      # level 3: footways only allowed inside grid
      if level==3 and t['highway']=='footway' and not p.within(clip12.buffer(1)): continue
      out.setdefault(nm,[]).append(p)
  return out
def components(parts,tol=45):
  n=len(parts); par=list(range(n))
  def f(i):
    while par[i]!=i: par[i]=par[par[i]]; i=par[i]
    return i
  for i in range(n):
    for j in range(i+1,n):
      if parts[i].distance(parts[j])<tol: par[f(i)]=f(j)
  g={}
  for i in range(n): g.setdefault(f(i),[]).append(parts[i])
  return list(g.values())
res={}
for lvl in (1,2,3):
  L=lines_for(lvl); streets=[]
  for nm,parts in sorted(L.items()):
    inner=grid.buffer(-10)
    if lvl<3 and nm in EDGE: continue
    if lvl<3 and nm not in CORE and sum(p.intersection(inner).length for p in parts)<10: continue
    for comp in components(parts,300):
      u=unary_union(comp)
      if u.geom_type=='LineString': segs=[u]
      else:
        merged=linemerge(u)
        segs=[merged] if merged.geom_type=='LineString' else list(merged.geoms)
      length=sum(s.length for s in segs)
      if length<15: continue
      segs=[s.simplify(1.0) for s in segs]
      streets.append({'name':nm,'len':round(length),'lines':[[U(*c) for c in s.coords] for s in segs]})
  res[lvl]=streets
  print('level',lvl,len(streets),'streets',len({s['name'] for s in streets}),'names',file=sys.stderr)
res['grid']=[U(*c) for c in grid.exterior.coords]
res['clip3']=[U(*c) for c in clip3.simplify(5).exterior.coords]
json.dump(res,open(sys.argv[2],'w'))
