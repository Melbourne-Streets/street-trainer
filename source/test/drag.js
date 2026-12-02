const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1200,height:800}});
  await p.goto('file://'+process.argv[2]); await p.fill('#newProfileName','D'); await p.click('#createProfileBtn');
  await p.click('[data-play="1"][data-mode="free"]'); await p.waitForTimeout(800);
  const c0=await p.evaluate(()=>map.getCenter());
  await p.mouse.move(700,400); await p.mouse.down(); for(let i=1;i<=20;i++) await p.mouse.move(700+i*40,400+i*25); await p.mouse.up();
  await p.mouse.move(700,400); await p.mouse.down(); for(let i=1;i<=20;i++) await p.mouse.move(700+i*40,400+i*25); await p.mouse.up();
  await p.waitForTimeout(2000); const c1=await p.evaluate(()=>map.getCenter()); await p.waitForTimeout(1500); const c2=await p.evaluate(()=>map.getCenter());
  console.log('moved', (Math.abs(c1.lng-c0.lng)>0.005), 'stayed put after release', Math.abs(c2.lng-c1.lng)<1e-6 && Math.abs(c2.lat-c1.lat)<1e-6); await b.close(); })();
