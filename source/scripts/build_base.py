import json, math, sys
from shapely.geometry import LineString, Polygon, box, MultiPolygon
from shapely.ops import polygonize, unary_union
d=json.load(open(sys.argv[1])); W=d['ways']; N=d['nodes']; R=d['rels']
s=json.load(open(sys.argv[2]))
LAT0,LON0=-37.8136,144.9631; KX=math.cos(math.radians(LAT0))*111320; KY=110574
P=lambda lat,lon:((lon-LON0)*KX,(lat-LAT0)*KY)
U=lambda x,y:[round(LAT0+y/KY,5),round(LON0+x/KX,5)]
grid=Polygon([P(*c) for c in s['grid']])
area=grid.buffer(1000).buffer(900, join_style=2).envelope   # level-3 area plus margin, as a rectangle
def coords(refs): return [P(*N[r]) for r in refs if r in N]
def kind_area(t):
  if t.get('natural')=='water' or t.get('waterway') in ('riverbank','dock'): return 'water'
  if t.get('leisure') in ('park','garden','golf_course','nature_reserve','playground') or t.get('landuse') in ('grass','recreation_ground','forest','village_green','meadow','cemetery') or t.get('natural') in ('wood','scrub','grassland','wetland'): return 'green'
  if t.get('leisure') in ('pitch','stadium','sports_centre'): return 'sport'
  return None
areas={'water':[],'green':[],'sport':[]}
for rid,r in R.items():
  k=kind_area(r['tags'])
  if not k: continue
  lines=[LineString(coords(W[ref]['refs'])) for ref,role in r['m'] if ref in W and len(coords(W[ref]['refs']))>1]
  polys=list(polygonize(unary_union(lines)))
  if not polys: continue
  outer=[p for p in polys]
  # even-odd: union of rings handles holes approx via symmetric difference
  g=None
  for p in sorted(outer,key=lambda p:-p.area):
    g=p if g is None else g.symmetric_difference(p)
  areas[k].append(g)
for wid,w in W.items():
  t=w['tags']; k=kind_area(t)
  if not k: continue
  c=coords(w['refs'])
  if len(c)>=4 and w['refs'][0]==w['refs'][-1]:
    p=Polygon(c)
    if p.is_valid: areas[k].append(p)
out={}
for k,ps in areas.items():
  g=unary_union([p.buffer(0) for p in ps]).intersection(area).simplify(2)
  geoms=[g] if g.geom_type=='Polygon' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='Polygon']
  out[k]=[[[U(*c) for c in poly.exterior.coords]]+[[U(*c) for c in i.coords] for i in poly.interiors] for poly in geoms if poly.area>200]
ROADCLS={'motorway':'major','trunk':'major','primary':'major','motorway_link':'major','trunk_link':'major','primary_link':'major',
 'secondary':'mid','tertiary':'mid','secondary_link':'mid','tertiary_link':'mid',
 'residential':'minor','unclassified':'minor','living_street':'minor','road':'minor','pedestrian':'minor','service':'minor','busway':'minor',
 'footway':'path','path':'path','cycleway':'path'}
lines={'major':[],'mid':[],'minor':[],'path':[],'rail':[]}
for wid,w in W.items():
  t=w['tags']
  if t.get('tunnel') in ('yes','building_passage') or t.get('indoor')=='yes' or t.get('layer','0').startswith('-') or t.get('area')=='yes': continue
  if 'highway' in t: cls=ROADCLS.get(t['highway'])
  elif t.get('railway')=='rail' and t.get('service') not in ('siding','yard','spur'): cls='rail'
  elif t.get('railway')=='rail': cls='rail'
  else: cls=None
  if not cls: continue
  if cls=='path' and t.get('footway') in ('sidewalk','crossing'): continue
  c=coords(w['refs'])
  if len(c)<2: continue
  g=LineString(c).intersection(area)
  parts=[g] if g.geom_type=='LineString' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='LineString']
  for p in parts:
    if p.length<3: continue
    lines[cls].append([U(*c) for c in p.simplify(1.5).coords])
out.update(lines)
out['bounds']=[U(*area.bounds[:2]),U(*area.bounds[2:])]
for k,v in out.items(): print(k, len(v) if isinstance(v,list) else v, file=sys.stderr)
json.dump(out,open(sys.argv[3],'w'),separators=(',',':'))
