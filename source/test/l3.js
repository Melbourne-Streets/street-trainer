const { chromium, devices } = require('playwright');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:800}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.argv[2]); await p.waitForTimeout(500);
  await p.fill('#newProfileName','L3'); await p.click('#createProfileBtn');
  let t=Date.now(); await p.click('[data-play="3"][data-mode="free"]'); await p.waitForTimeout(300); console.log('L3 open ms', Date.now()-t);
  await p.waitForTimeout(800); await p.screenshot({path:process.argv[3]+'/l3.png'});
  // timing a click hit test
  const ms=await p.evaluate(()=>{ const t=performance.now(); for(let i=0;i<20;i++){ projCache={}; nearestStreet(map.getCenter(),12);} return (performance.now()-t)/20; });
  console.log('hit test ms (cold cache)', ms.toFixed(1));
  await p.click('#endBtn');
  await p.click('[data-play="3"][data-mode="practice"]'); await p.waitForTimeout(1500);
  await p.screenshot({path:process.argv[3]+'/l3-practice.png'});
  console.log('practice q', await p.evaluate(()=>G.q.kind+':'+G.q.key));
  console.log('errors', errs);
  await b.close();
})();
