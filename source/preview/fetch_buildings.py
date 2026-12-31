import requests,re,io,concurrent.futures as cf,pyarrow.parquet as pq,pyarrow as pa,pyarrow.compute as pc
S=requests.Session();H="https://overturemaps-us-west-2.s3.amazonaws.com/"
BB=(144.948,-37.8235,144.9765,-37.8050)
keys=[];tok=None
while 1:
    p={'list-type':'2','prefix':'release/2026-12-16.0/theme=buildings/type=building/'}
    if tok:p['continuation-token']=tok
    t=S.get(H,params=p,timeout=60).text
    keys+=re.findall(r'<Key>(.*?)</Key><.*?<Size>(\d+)</Size>',t)
    m=re.search(r'<NextContinuationToken>(.*?)<',t)
    if not m:break
    tok=m[1]
print(len(keys))
class F(io.RawIOBase):
    def __init__(s,k,n):s.u=H+k;s.n=n;s.p=0
    def seekable(s):return True
    def readable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def read(s,n=-1):
        if n<0:n=s.n-s.p
        if n==0:return b''
        for a in range(4):
            try:
                r=requests.get(s.u,headers={'Range':f'bytes={s.p}-{s.p+n-1}'},timeout=60)
                if r.status_code==206:break
            except Exception:pass
        s.p+=len(r.content);return r.content
def scan(kn):
    k,n=kn;f=pq.ParquetFile(F(k,int(n)));md=f.metadata;out=[]
    ix={md.schema.column(i).path:i for i in range(md.num_columns)}
    for g in range(md.num_row_groups):
        st={q:md.row_group(g).column(ix['bbox.'+q]).statistics for q in('xmin','xmax','ymin','ymax')}
        if st['xmin'].min<BB[2] and st['xmax'].max>BB[0] and st['ymin'].min<BB[3] and st['ymax'].max>BB[1]:out.append(g)
    return k,n,out
hits=[]
with cf.ThreadPoolExecutor(16) as ex:
    for r in ex.map(scan,keys):
        if r[2]:hits.append(r);print(r[0][-60:],r[2],flush=True)
T=[]
for k,n,gs in hits:
    f=pq.ParquetFile(F(k,int(n)))
    for g in gs:
        t=f.read_row_group(g,columns=['id','bbox','geometry','height','num_floors','min_height','has_parts','sources','names'])
        b=t['bbox'].combine_chunks()
        m=pc.and_(pc.and_(pc.greater(b.field('xmax'),BB[0]),pc.less(b.field('xmin'),BB[2])),pc.and_(pc.greater(b.field('ymax'),BB[1]),pc.less(b.field('ymin'),BB[3])))
        T.append(t.filter(m))
t=pa.concat_tables(T);pq.write_table(t,'b.parquet')
d=t.to_pylist();print(len(d),'h',sum(x['height'] is not None for x in d),'fl',sum(x['num_floors'] is not None for x in d),'either',sum((x['height'] or x['num_floors']) is not None for x in d))
from collections import Counter
print(Counter(s['dataset'] for x in d for s in x['sources']))
