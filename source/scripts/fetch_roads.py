"""Download raw road, tram and turn-restriction data for the CBD from OpenStreetMap.
usage: python3 scripts/fetch_roads.py <raw.json>"""
import json, sys, time, urllib.request
import xml.etree.ElementTree as ET
W, S, E, N = 144.949, -37.8235, 144.978, -37.805
STEP = 0.0075
ways, nodes, rels = {}, {}, {}
def tags(el): return {t.get('k'): t.get('v') for t in el.findall('tag')}
x = W
while x < E:
  y = S
  while y < N:
    bb = f"{x:.4f},{y:.4f},{min(x+STEP,E):.4f},{min(y+STEP,N):.4f}"
    for a in range(5):
      try:
        req = urllib.request.Request("https://api.openstreetmap.org/api/0.6/map?bbox=" + bb, headers={'User-Agent': 'street-quiz-builder/1.0'})
        data = urllib.request.urlopen(req, timeout=120).read(); break
      except Exception as e:
        print('retry', bb, e, file=sys.stderr); time.sleep(5 * (a + 1))
    else: raise SystemExit('failed ' + bb)
    root = ET.fromstring(data)
    for n in root.iter('node'):
      nodes[n.get('id')] = {'c': [float(n.get('lat')), float(n.get('lon'))], 't': tags(n)}
    for w in root.iter('way'):
      t = tags(w)
      if 'highway' in t or t.get('railway') == 'tram':
        ways[w.get('id')] = {'t': t, 'n': [d.get('ref') for d in w.findall('nd')], 'ts': w.get('timestamp')}
    for r in root.iter('relation'):
      t = tags(r)
      if t.get('type', '').startswith('restriction'):
        rels[r.get('id')] = {'t': t, 'm': [(m.get('type'), m.get('ref'), m.get('role')) for m in r.findall('member')], 'ts': r.get('timestamp')}
    print(bb, len(ways), len(rels), file=sys.stderr)
    y += STEP; time.sleep(1)
  x += STEP
used = {i for w in ways.values() for i in w['n']}
nodes = {k: v for k, v in nodes.items() if k in used}
json.dump({'ways': ways, 'nodes': nodes, 'rels': rels, 'date': time.strftime('%Y-%m-%d')}, open(sys.argv[1], 'w'))
