"""Build the one-file preview. usage: python3 preview/build.py <out.html>   (run from the source folder)
The answer checker comes straight from template.html, so the preview and the live app mark answers the same way."""
import re,sys,json
rd=lambda f:open(f,encoding='utf-8').read()
def stories():   # preview/stories.txt: name|line|sources
    o={}
    for l in rd('preview/stories.txt').splitlines():
        if not l.strip() or l[0]=='#': continue
        n,s,_=l.split('|'); o[n]='Likely named after '+s[1:]+('' if s.endswith('.') else '.') if s[0]=='~' else s
    return json.dumps(o,ensure_ascii=False)
t=rd('template.html');a=t.index('/* ---------------- answer checking');b=t.index('/* ---------------- level data');
parts={'THREE':rd('vendor/three-r160.min.js'),'CITY':rd('preview/city.json'),'ANSWERS':t[a:b],'NUMBERS':rd('data/numbers.json'),'STORIES':stories(),'ROADS':rd('preview/roads.json'),'RULES':rd('preview/roads.js'),'CITY3D':rd('preview/city3d.js'),'FX':rd('preview/fx.js'),'DRIVEDATA':rd('preview/drive.json'),'DRIVE':rd('preview/drive.js'),'LEARN':rd('preview/learn.js'),'UI':rd('preview/ui.js')}
out=re.sub(r'/\*(%s)\*/'%'|'.join(parts),lambda m:parts[m[1]],rd('preview/app.html'))
open(sys.argv[1],'w',encoding='utf-8').write(out);print(sys.argv[1],len(out))
