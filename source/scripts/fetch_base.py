import urllib.request, xml.etree.ElementTree as ET, json, time, sys
W,S,E,N = 144.925,-37.845,145.000,-37.785
step=0.009
ways={}; nodes={}; rels={}
def want(t):
  if 'highway' in t: return True
  if t.get('natural') in ('water','wood','scrub','grassland','wetland') or t.get('waterway') in ('riverbank','dock','river','canal') : return True
  if t.get('leisure') in ('park','garden','pitch','golf_course','stadium','nature_reserve','playground','sports_centre'): return True
  if t.get('landuse') in ('grass','recreation_ground','cemetery','railway','forest','village_green','meadow'): return True
  if t.get('railway') in ('rail','light_rail','subway','tram') : return True
  if t.get('man_made')=='bridge' or t.get('place')=='island' or t.get('area:highway'): return True
  return False
nx=int(round((E-W)/step))+1; ny=int(round((N-S)/step))+1; t=0
for i in range(nx):
  for j in range(ny):
    x=W+i*step; y=S+j*step
    if x>=E or y>=N: continue
    bb=f"{x:.4f},{y:.4f},{min(x+step,E):.4f},{min(y+step,N):.4f}"
    for a in range(4):
      try:
        data=urllib.request.urlopen(urllib.request.Request("https://api.openstreetmap.org/api/0.6/map?bbox="+bb,headers={'User-Agent':'street-quiz-builder/1.0'}),timeout=120).read(); break
      except Exception as e:
        print("retry",bb,e,file=sys.stderr); time.sleep(5)
    else: raise SystemExit("fail "+bb)
    root=ET.fromstring(data); t+=1
    tn={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in root.iter('node')}
    relw=set()
    for r in root.iter('relation'):
      tg={k.get('k'):k.get('v') for k in r.findall('tag')}
      if tg.get('type')=='multipolygon' and want(tg):
        rels[r.get('id')]={'tags':tg,'m':[(m.get('ref'),m.get('role')) for m in r.findall('member') if m.get('type')=='way']}
    for r in rels.values():
      for ref,_ in r['m']: relw.add(ref)
    for w in root.iter('way'):
      tg={k.get('k'):k.get('v') for k in w.findall('tag')}
      if want(tg) or w.get('id') in relw:
        refs=[nd.get('ref') for nd in w.findall('nd')]
        ways[w.get('id')]={'tags':tg,'refs':refs}
        for r_ in refs:
          if r_ in tn: nodes[r_]=tn[r_]
    print(t,bb,len(ways),len(rels),file=sys.stderr)
    time.sleep(1)
json.dump({'ways':ways,'nodes':nodes,'rels':rels},open(sys.argv[1],'w'))
