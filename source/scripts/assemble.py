import json,sys
s=json.load(open('data/streets.json')); lm=json.load(open('data/landmarks.json'))
st={}
for lv in ('1','2','3'):
  st[lv]=[{'n':x['name'],'l':[[[round(a,5),round(b,5)] for a,b in line] for line in x['lines']]} for x in s[lv]]
t=open('app/template.html').read()
d=lambda o: json.dumps(o,separators=(',',':'),ensure_ascii=False)
t=t.replace('/*LEAFLET_CSS*/',open('vendor/leaflet.css').read()).replace('/*LEAFLET_JS*/',open('vendor/leaflet.js').read()).replace('/*BASE*/',open('data/base.json').read())
t=t.replace('/*NUMBERS*/',open('data/numbers.json').read())
t=t.replace('/*STREETS*/',d(st)).replace('/*LANDMARKS*/',d(lm)).replace('/*GRID*/',d(s['grid'])).replace('/*AREA3*/',d(s['clip3']))
open(sys.argv[1],'w').write(t)
print(len(t))
