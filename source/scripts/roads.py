"""Turn raw OpenStreetMap roads into the driving rules the app uses. Standard library only.
usage: python3 scripts/roads.py <raw.json from fetch_roads.py>   (run from the source folder)

data/roads.min.json    built into the page: tram tracks, one-way streets, stretches closed to cars, and the
                       stretches of the 18 main streets that the "Tracks, one-ways and dead ends" practice asks about
data/road-graph.json   NOT built into the page: every road split at its junctions, with driving directions, tram
                       tracks and turn bans, so a route can be worked out (meant for a future drive mode)

Rule from the app's owner (31 Dec 2026): a place is only marked as no-go where something physical blocks it. A street that is
merely closed to general traffic (Swanston St, Bourke St Mall) is 'limited', which is never shown or asked as closed.
OpenStreetMap does not record raised strips beside tram tracks."""
import collections, json, math, sys
raw = json.load(open(sys.argv[1])); W = raw['ways']; N = raw['nodes']
LAT0, LON0, KX, KY = -37.8136, 144.9631, 88180, 110574
xy = lambda c: ((c[1] - LON0) * KX, (c[0] - LAT0) * KY)
grid = [xy(c) for c in json.load(open('data/grid.json'))]
# street-aligned metres: first number runs along Flinders St (east), second across it (north)
ux, uy = grid[2][0] - grid[1][0], grid[2][1] - grid[1][1]; k = math.hypot(ux, uy); ux, uy = ux / k, uy / k
OX, OY = grid[0]
def rot(c): x, y = xy(c); x -= OX; y -= OY; return (x * ux + y * uy, -x * uy + y * ux)
def unrot(p): x = OX + p[0] * ux - p[1] * uy; y = OY + p[0] * uy + p[1] * ux; return [round(LAT0 + y / KY, 5), round(LON0 + x / KX, 5)]
WIDE, TALL = rot(json.load(open('data/grid.json'))[2])
inside = lambda p, m: -m <= p[0] <= WIDE + m and -m <= p[1] <= TALL + m

EW = ['La Trobe Street', 'Little Lonsdale Street', 'Lonsdale Street', 'Little Bourke Street', 'Bourke Street', 'Little Collins Street', 'Collins Street', 'Flinders Lane', 'Flinders Street']
NS = ['Spencer Street', 'King Street', 'William Street', 'Queen Street', 'Elizabeth Street', 'Swanston Street', 'Russell Street', 'Exhibition Street', 'Spring Street']
ALIAS = {'Bourke Street Mall': 'Bourke Street'}
NOT_ROADS = {'cycleway', 'footway', 'steps', 'construction', 'proposed', 'busway', 'corridor', 'path', 'platform', 'elevator'}
def cars(t):
  "Can general traffic use this road?"
  if t['highway'] in NOT_ROADS or t.get('area') == 'yes': return False
  a = t.get('motorcar') or t.get('motor_vehicle') or t.get('vehicle') or t.get('access')
  return a in ('yes', 'designated') if t['highway'] == 'pedestrian' else a not in ('no', 'permit', 'private')
def ways_dir(t):
  "(allowed along the way as drawn, allowed against it)"
  o = t.get('oneway')
  if t.get('junction') == 'roundabout' and o is None: o = 'yes'
  return (False, True) if o == '-1' else (True, False) if o == 'yes' else (True, True)

roads, trams = [], []
for i, w in W.items():
  t = w['t']; pts = [rot(N[j]['c']) for j in w['n'] if j in N]
  if len(pts) < 2: continue
  if t.get('railway') == 'tram':
    if t.get('service') not in ('siding', 'spur', 'yard'): trams.append((i, t, pts))
  elif 'highway' in t: roads.append((i, t, pts, ALIAS.get(t.get('name'), t.get('name', ''))))
main_trams = [x for x in trams if not x[1].get('service')]
length = lambda q: sum(math.dist(a, b) for a, b in zip(q, q[1:]))

# ---- physical barriers
# Told to us by the owner, who knows the streets. 'block' = the stretch that can't be driven because of it.
CONFIRMED = [{'n': 'Elizabeth Street', 'at': (932, 14), 'block': (0, 114)}]
known = {s['n'] for s in json.load(open('data/streets.min.json'))['2']}
def blocked_stretch(name, p):
  ax = 0 if name in EW else 1
  return any(b['n'] == name and b['block'][0] - 12 < p[ax] < b['block'][1] - 3 for b in CONFIRMED)
barriers = [{'n': b['n'], 'c': unrot(b['at']), 'kind': 'confirmed', 'main': 1} for b in CONFIRMED]; unsure = []
for j, node in N.items():
  t = node['t']
  if t.get('barrier') not in ('bollard', 'gate', 'block', 'jersey_barrier', 'chain', 'lift_gate') or not inside(rot(node['c']), 15): continue
  names = sorted({r[3] for r in roads if r[3] in known and r[1]['highway'] not in NOT_ROADS and j in W[r[0]]['n']})
  if not names: continue
  b = {'n': names[0], 'c': [round(x, 5) for x in node['c']], 'kind': (t.get('bollard', '') + ' ' + t['barrier']).strip()}
  # fixed posts count as blocked; anything that opens, folds or lifts out might not be
  (barriers if t['barrier'] in ('bollard', 'block', 'jersey_barrier') and t.get('bollard') in (None, 'fixed') else unsure).append(b)

# ---- the 18 main streets, block by block
centre = {}
for s in json.load(open('data/streets.min.json'))['1']:
  tot = centre.setdefault(s['n'], [0, 0]); ax = 1 if s['n'] in EW else 0
  for line in s['l']:
    q = [rot(c) for c in line]
    for a, b in zip(q, q[1:]): d = math.dist(a, b); tot[0] += d * (a[ax] + b[ax]) / 2; tot[1] += d
centre = {n: a / b for n, (a, b) in centre.items()}
for b in barriers:   # a sign right at the mouth of a lane would look like it blocks the main street, so draw it 24 m down the lane
  if b.get('main'): continue
  p = list(rot(b['c']))
  for st, mid in centre.items():
    ax = 1 if st in EW else 0
    if abs(p[ax] - mid) < 24: p[ax] = mid + math.copysign(24, p[ax] - mid)
  b['c'] = unrot(p)
def crossings(items, ew, along, lat, reach):
  x, y = (0, 1) if ew else (1, 0)
  for it in items:
    for a, b in zip(it[2], it[2][1:]):
      if a[x] != b[x] and (a[x] - along) * (b[x] - along) <= 0:
        z = a[y] + (along - a[x]) / (b[x] - a[x]) * (b[y] - a[y])
        if abs(z - lat) < reach and abs(b[x] - a[x]) > abs(b[y] - a[y]): yield it, b[x] > a[x], z
def look(street, along):
  "(way for cars: 'both' / 'fwd' / 'back' / 'none', tram tracks?, middle of the road).  fwd = east or north"
  ew = street in EW; reach = 45 if street == 'Spring Street' else 25   # Spring St bends and widens at Parliament
  f = b = False; mid = []
  for it, up, z in crossings([r for r in roads if r[3] == street], ew, along, centre[street], reach):
    mid.append(z)
    if not cars(it[1]): continue
    d = ways_dir(it[1]); f |= d[0] if up else d[1]; b |= d[1] if up else d[0]
  tr = [z for _, _, z in crossings(main_trams, ew, along, centre[street], reach)]
  return ('both' if f and b else 'fwd' if f else 'back' if b else 'none'), bool(tr), (sum(mid) / len(mid) if mid else sum(tr) / len(tr) if tr else centre[street])
def cross_streets(street):
  c = [(n, centre[n]) for n in (NS if street in EW else EW)]
  if street in ('Flinders Lane', 'Collins Street', 'Flinders Street'):
    m = [p[0] for r in roads if r[3] == 'Market Street' for p in r[2] if 0 < p[1] < 240]
    c.append(('Market Street', sum(m) / len(m)))
  return sorted(c, key=lambda q: q[1])
def runs(street, pick, whole=False):
  "join neighbouring blocks where the answer is the same"
  out = []
  c = cross_streets(street)
  if street in ASK_ONLY_TO: c = c[:[n for n, _ in c].index(ASK_ONLY_TO[street]) + 1]
  for (n0, a), (n1, b) in zip(c, c[1:]):
    got = [pick(look(street, a + (b - a) * f)) for f in SAMPLES]
    if whole: got = [max(set(got), key=got.count)]   # tram tracks: the whole block goes with most of it
    if len(set(got)) == 1: parts = [(n0, a, n1, b, got[0])]
    else:   # the rule changes part-way along the block
      j = next(i for i in range(1, len(got)) if got[i] != got[0]); g0, g1 = got[0], got[-1]
      if any(g != g0 for g in got[:j]) or any(g != g1 for g in got[j:]):
        print('CHECK BY HAND', street, n0, n1, got); continue
      m = a + (b - a) * (SAMPLES[j - 1] + SAMPLES[j]) / 2
      print('changes mid-block', street, n0, n1, g0, g1, unrot((m, centre[street]) if street in EW else (centre[street], m)))
      parts = [(n0, a, None, m, g0), (None, m, n1, b, g1)]
    for p in parts:
      if out and out[-1][4] == p[4]: out[-1] = out[-1][:2] + p[2:]
      else: out.append(p)
  return out
SAMPLES = [x / 100 for x in range(16, 88, 6)]
def middle(street, a, b):
  "a line down the middle of the street between two points along it"
  n = max(2, round((b - a) / 25)); q = []
  for i in range(n + 1):
    s = a + (b - a) * i / n; z = look(street, min(max(s, a + 20), b - 20))[2]   # the corners themselves are cluttered with crossing roads
    q.append((s, z) if street in EW else (z, s))
  return [unrot(p) for p in q]
# North of Bourke St the Spring St carriageway splits into Nicholson St and a slip road, too messy for a fair question,
# so the practice only asks about Spring St from Flinders St to Bourke St.
ASK_ONLY_TO = {'Spring Street': 'Bourke Street'}
way_runs, tram_runs = [], []
for st in EW + NS:
  for pick, dest in ((lambda x: x[0], way_runs), (lambda x: x[1], tram_runs)):
    for n0, a, n1, b, g in runs(st, pick, dest is tram_runs):
      line = middle(st, a, b)
      if dest is way_runs:
        q = (( a + b) / 2, centre[st]) if st in EW else (centre[st], (a + b) / 2)
        g = 'blocked' if blocked_stretch(st, q) else 'limited' if g == 'none' else g
      dest.append({'n': st, 'from': n0, 'to': n1, 'v': g, 'l': line})

# ---- one-way arrows: a road marked one-way with no road of the same name going the other way beside it
def opposite_beside(r):
  q = r[2]; h = length(q) / 2; m = None
  for a, b in zip(q, q[1:]):
    d = math.dist(a, b)
    if d >= h > 0 or (a, b) == (q[-2], q[-1]): m = (a, b); mx = (a[0] + (b[0] - a[0]) * min(1, h / d) if d else a[0], a[1] + (b[1] - a[1]) * min(1, h / d) if d else a[1]); break
    h -= d
  dx, dy = m[1][0] - m[0][0], m[1][1] - m[0][1]
  for o in roads:
    if o[3] != r[3] or o[0] == r[0] or not cars(o[1]): continue
    for a, b in zip(o[2], o[2][1:]):
      ex, ey = b[0] - a[0], b[1] - a[1]; l2 = ex * ex + ey * ey
      if not l2: continue
      t = max(0, min(1, ((mx[0] - a[0]) * ex + (mx[1] - a[1]) * ey) / l2))
      cosang = (dx * ex + dy * ey) / math.sqrt(l2 * (dx * dx + dy * dy) or 1)
      if math.dist(mx, (a[0] + t * ex, a[1] + t * ey)) < 35 and (cosang < -.7 or (abs(cosang) > .7 and ways_dir(o[1]) == (True, True))): return True
  return False
def clip(q, m):
  best, cur = [], []
  for p in q:
    if inside(p, m): cur.append(p)
    else:
      if len(cur) > len(best): best = cur
      cur = []
  return max(best, cur, key=len)
one = collections.defaultdict(list)
for r in roads:
  d = ways_dir(r[1])
  if r[3] not in known or d == (True, True) or not cars(r[1]) or r[1]['highway'].endswith('_link') or opposite_beside(r): continue
  q = clip(r[2], 45)
  if q and blocked_stretch(r[3], q[len(q) // 2]): continue
  if len(q) < 2 or length(q) < 15: continue
  one[r[3]].append([unrot(p) for p in (q if d[0] else q[::-1])])
def join(lines):
  "stick end-to-end pieces together so arrows are evenly spaced"
  lines = [l[:] for l in lines]; go = True
  while go:
    go = False
    for i in range(len(lines)):
      for j in range(len(lines)):
        if i != j and lines[i][-1] == lines[j][0]: lines[i] += lines[j][1:]; lines.pop(j); go = True; break
      if go: break
  return lines
tram_lines = [[unrot(p) for p in q] for q in (clip(x[2], 60) for x in trams) if len(q) > 1]
out = {'date': raw['date'], 'tram': tram_lines, 'one': [{'n': n, 'l': join(l)} for n, l in sorted(one.items())],
       'ways': way_runs, 'trams': tram_runs, 'barriers': barriers}
json.dump(out, open('data/roads.min.json', 'w'), separators=(',', ':'), ensure_ascii=False)

# ---- routing graph
use = collections.Counter(j for i, t, p, n in roads if t['highway'] not in NOT_ROADS for j in set(W[i]['n']))
def near_tram(q):
  m = q[len(q) // 2] if len(q) > 2 else ((q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2)
  dx, dy = q[-1][0] - q[0][0], q[-1][1] - q[0][1]
  for _, _, p in main_trams:
    for a, b in zip(p, p[1:]):
      ex, ey = b[0] - a[0], b[1] - a[1]; l2 = ex * ex + ey * ey
      if not l2 or abs(dx * ex + dy * ey) < .8 * math.sqrt(l2 * (dx * dx + dy * dy) or 1): continue
      t = max(0, min(1, ((m[0] - a[0]) * ex + (m[1] - a[1]) * ey) / l2))
      if math.dist(m, (a[0] + t * ex, a[1] + t * ey)) < 9: return True
  return False
nodes, edges = {}, []
for i, t, p, name in roads:
  if t['highway'] in NOT_ROADS or t.get('area') == 'yes': continue
  ids = [j for j in W[i]['n'] if j in N]
  if not any(inside(rot(N[j]['c']), 150) for j in ids): continue
  cut = [0] + [x for x in range(1, len(ids) - 1) if use[ids[x]] > 1] + [len(ids) - 1]
  for a, b in zip(cut, cut[1:]):
    seg = ids[a:b + 1]; q = [rot(N[j]['c']) for j in seg]; d = ways_dir(t)
    limited = not cars(t)   # signs or permits keep general traffic out. Not a physical barrier.
    blocked = any(blocked_stretch(name, x) for x in q[:-1]) and any(blocked_stretch(name, x) for x in q[1:])
    c = not blocked and (not limited or name == 'Swanston Street')   # the owner confirmed Swanston St can be driven
    for j in (seg[0], seg[-1]): nodes[j] = [round(x, 6) for x in N[j]['c']]
    edges.append({'way': i, 'a': seg[0], 'b': seg[-1], 'name': name, 'type': t['highway'], 'm': round(length(q), 1), 'ab': c and d[0], 'ba': c and d[1],
                  'limited': limited, 'blocked': blocked, 'tram': near_tram(q), 'line': [[round(x, 6) for x in N[j]['c']] for j in seg]})
known_ways = {e['way'] for e in edges}; bans = []
for i, r in raw['rels'].items():
  part = lambda role: [ref for _, ref, ro in r['m'] if ro == role]
  if not set(part('from')) & known_ways: continue
  bans.append({'id': i, 'rule': r['t'].get('restriction'), 'when': r['t'].get('restriction:conditional'), 'except': r['t'].get('except'),
               'from': part('from'), 'via': [[ty, ref] for ty, ref, ro in r['m'] if ro == 'via'], 'to': part('to')})
json.dump({'date': raw['date'], 'nodes': nodes, 'edges': edges, 'turns': bans, 'barriers': barriers, 'unconfirmed_barriers': unsure}, open('data/road-graph.json', 'w'), separators=(',', ':'), ensure_ascii=False)
for kind in ('ways', 'trams'):
  print('--', kind)
  for r in out[kind]: print(f"{r['n']}: {r['from']} > {r['to']}: {r['v']}")
print(len(out['one']), 'one-way names', [o['n'] for o in out['one']])
print(len(edges), 'edges', len(nodes), 'nodes', len(bans), 'turn rules')
print('barriers shown:'); [print('  ', b) for b in barriers]
print('not shown, need checking:'); [print('  ', b) for b in unsure]
