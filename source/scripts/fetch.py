import urllib.request, xml.etree.ElementTree as ET, json, time, sys
W,S,E,N = 144.936,-37.834,144.990,-37.795
step=0.009
ways={}; nodes={}; lm=[]
LMKEYS={'tourism','historic','railway','leisure','amenity','building','shop','man_made','public_transport'}
x=W; t=0
while x<E:
  y=S
  while y<N:
    bb=f"{x:.4f},{y:.4f},{min(x+step,E):.4f},{min(y+step,N):.4f}"
    for a in range(4):
      try:
        data=urllib.request.urlopen(urllib.request.Request("https://api.openstreetmap.org/api/0.6/map?bbox="+bb,headers={'User-Agent':'street-quiz-builder/1.0'}),timeout=120).read(); break
      except Exception as e:
        print("retry",bb,e,file=sys.stderr); time.sleep(5)
    else: raise SystemExit("fail "+bb)
    root=ET.fromstring(data); t+=1
    tilenodes={}
    for n in root.iter('node'):
      tilenodes[n.get('id')]=(float(n.get('lat')),float(n.get('lon')))
      tags={tg.get('k'):tg.get('v') for tg in n.findall('tag')}
      if 'name' in tags and LMKEYS & tags.keys(): lm.append({'type':'node','id':n.get('id'),'tags':tags,'c':tilenodes[n.get('id')]})
    for w in root.iter('way'):
      tags={tg.get('k'):tg.get('v') for tg in w.findall('tag')}
      refs=[nd.get('ref') for nd in w.findall('nd')]
      keep=False
      if 'highway' in tags and ('name' in tags or tags.get('highway') in ('footway','pedestrian','service')): keep=True
      if 'name' in tags and LMKEYS & tags.keys(): keep=True
      if keep:
        ways[w.get('id')]={'tags':tags,'refs':refs}
        for r in refs:
          if r in tilenodes: nodes[r]=tilenodes[r]
    print(t,bb,len(ways),file=sys.stderr)
    y+=step; time.sleep(1)
  x+=step
json.dump({'ways':ways,'nodes':nodes,'lmnodes':lm},open(sys.argv[1],'w'))
