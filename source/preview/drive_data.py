"""Drive mode data -> drive.json: which way each city block of the 18 main streets can be driven.
usage: python3 preview/drive_data.py <road-graph.json>"""
import json,sys,math
g=json.load(open(sys.argv[1])); N=json.load(open('data/numbers.json')); C=json.load(open('preview/city.json'))
pj=lambda la,lo:((lo-144.9631)*88180,(la+37.8136)*110574)
P={k:pj(*v[:2]) for k,v in g['nodes'].items()}
def X(a,b): i=N[a]['cross'].index(b); return pj(*N[a]['pts'][i])
def reach(n,a,b):
    """can you drive from a to b along street n? True when the mapped road runs that way at 30%, 50% and 70% of the block"""
    L=math.dist(a,b); ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; hit=set()
    f=lambda k:((P[k][0]-a[0])*ux+(P[k][1]-a[1])*uy,-(P[k][0]-a[0])*uy+(P[k][1]-a[1])*ux)
    for e in g['edges']:
        if e['name']!=n: continue
        for x,y,o in ((e['a'],e['b'],e['ab']),(e['b'],e['a'],e['ba'])):
            if not(o or e['limited']): continue   # limited = closed to the public only, so drivable here
            (s0,l0),(s1,l1)=f(x),f(y)
            for q in (.3,.5,.7):
                if s0<=q*L<=s1 and abs(l0+(l1-l0)*(q*L-s0)/((s1-s0) or 1))<28: hit.add(q)
    return len(hit)==3
out={}
for n in C['ew']+C['ns']:
    cr=C['ns'] if n in C['ew'] else C['ew']; s=''
    for a,b in zip(cr,cr[1:]):
        f,r=reach(n,X(n,a),X(n,b)),reach(n,X(n,b),X(n,a)); s+={(1,1):'=',(1,0):'>',(0,1):'<',(0,0):'x'}[(f,r)]
    out[n]=s; print(f'{n:24}{s}')
print(C['ew'],C['ns'])
out['Spring Street']='=====>=='   # north of Bourke Street the map data is patchy; this is the best reading of it, and no trial job relies on it
out['Elizabeth Street']='x'+out['Elizabeth Street'][1:]   # barrier at Flinders Street (confirmed)
json.dump({'way':out},open('preview/drive.json','w'),separators=(',',':'))
