const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1200,height:800}});
  await p.goto('file://'+process.argv[2]); await p.waitForTimeout(500);
  await p.fill('#newProfileName','Hit'); await p.click('#createProfileBtn');
  for(const n of [1,2,3]){
    await p.click(`[data-play="${n}"][data-mode="free"]`); await p.waitForTimeout(800);
    const r=await p.evaluate((n)=>{
      const res={streets:0, never:[], samples:0, other:0, none:0, ex:[]};
      for(const z of (n===1?[15,16,17]:[16,17,18])){
      map.setZoom(z,{animate:false}); projCache={};
      for(const s of G.L.streets){
        let hitOnce=false;
        for(const line of s.lines) for(let i=1;i<line.length;i++){
          for(const f of [0.25,0.5,0.75]){
            const ll=L.latLng(line[i-1][0]+(line[i][0]-line[i-1][0])*f, line[i-1][1]+(line[i][1]-line[i-1][1])*f);
            const got=nearestStreet(ll,12); res.samples++;
            if(!got) res.none++; else if(got.name!==s.name){ res.other++; if(res.ex.length<8 && z===17) res.ex.push(s.name+' -> '+got.name); } else hitOnce=true;
          }
        }
        if(z===(n===1?16:18)){ res.streets++; if(!hitOnce) res.never.push(s.name); }
        s._hit=(s._hit||false)||hitOnce;
      }}
      res.neverAny=G.L.streets.filter(s=>!s._hit).map(s=>s.name);
      return res;
    }, n);
    console.log('L'+n, JSON.stringify({streets:r.streets, samples:r.samples, otherPct:(100*r.other/r.samples).toFixed(1), none:r.none, neverAtMaxZoom:r.never.length, neverAny:r.neverAny, ex:r.ex}));
    await p.click('#endBtn'); await p.waitForTimeout(200); if(await p.isVisible('#mDone')) await p.click('#mDone');
  }
  await b.close();
})();
