import urllib.request, xml.etree.ElementTree as ET, json, time, sys
W,S,E,N = 144.948,-37.824,144.978,-37.804
step=0.006; out=[]; seen=set(); pois=[]
x=W
while x<E-1e-9:
  y=S
  while y<N-1e-9:
    bb=f"{x:.4f},{y:.4f},{min(x+step,E):.4f},{min(y+step,N):.4f}"
    for a in range(4):
      try: data=urllib.request.urlopen(urllib.request.Request("https://api.openstreetmap.org/api/0.6/map?bbox="+bb,headers={'User-Agent':'street-quiz-builder/1.0'}),timeout=120).read(); break
      except Exception as e: print('retry',e,file=sys.stderr); time.sleep(5)
    r=ET.fromstring(data); nodes={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in r.iter('node')}
    def handle(kind,el,c):
      t={k.get('k'):k.get('v') for k in el.findall('tag')}
      if 'addr:housenumber' in t and 'addr:street' in t and (kind,el.get('id')) not in seen:
        seen.add((kind,el.get('id'))); out.append([t['addr:street'],t['addr:housenumber'],c[0],c[1]])
    for n in r.iter('node'): handle('n',n,nodes[n.get('id')])
    for w in r.iter('way'):
      pts=[nodes[nd.get('ref')] for nd in w.findall('nd') if nd.get('ref') in nodes]
      if pts: handle('w',w,(sum(p[0] for p in pts)/len(pts),sum(p[1] for p in pts)/len(pts)))
    print(bb,len(out),file=sys.stderr); y+=step; time.sleep(1)
  x+=step
json.dump(out,open(sys.argv[1],'w'))
