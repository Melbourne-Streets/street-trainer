// Sending quiz scores: right address and numbers, off outside the live site, and the app carries on when it's blocked or broken.
// usage: PREVIEW=/tmp/preview.html node preview/test-send.js
const {chromium}=require('playwright'),fs=require('fs'); const html=fs.readFileSync(process.env.PREVIEW,'utf8'); const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1; };
const MODES={working:r=>r.fulfill({status:200,body:''}),blocked:r=>r.abort('blockedbyclient'),hanging:()=>{},'server error':r=>r.fulfill({status:500,body:'x'}),off:r=>r.abort(),preview:r=>r.abort()};
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [name,reply] of Object.entries(MODES)){ const c=await b.newContext({viewport:{width:500,height:500}}),site=name==='preview'?'https://example.com/':'https://test.github.io/x/',pings=[],errs=[];
  await c.route('**/*',r=>{ const u=new URL(r.request().url()); if(u.hostname==='test-code.goatcounter.com'){ pings.push(u.searchParams); return reply(r); } if(r.request().url()===site) return r.fulfill({contentType:'text/html',body:html}); r.abort(); });
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); if(name!=='off') await p.addInitScript(()=>{ window.STREET_TRAINER_CONFIG={visitorCounter:'test-code'}; }); await p.goto(site); await p.waitForFunction(()=>window.__preview&&__preview.view==='home');
  // round 1 all "don't know", round 2 from a benchmark of 8
  for(const round of [1,2]){ if(round===2) await p.evaluate(()=>{ Learn.P.quiz=[{d:Learn.today()-7,s:8,n:20,g:{}}]; __preview.home(0); }); await p.evaluate(()=>document.getElementById('quiz').click());
    for(let i=0;i<20;i++) await p.evaluate(()=>{ const q=id=>document.getElementById(id); (q('dk')||q('help')).click(); q('nx').click(); });
    ok(await p.evaluate(()=>!!document.getElementById('again')),`${name}: finish screen is up straight away`); await p.waitForTimeout(1700); }
  const want=name==='off'||name==='preview'?[]:['quiz-benchmark/00','quiz-benchmark-by-type/main0-lane0-lm0-num0-rule0','quiz-later/from-08-to-00','quiz-later-by-type/main0-lane0-lm0-num0-rule0']; ok(JSON.stringify(pings.map(q=>q.get('p')))===JSON.stringify(want),`${name}: sent ${pings.map(q=>q.get('p')).join(', ')||'nothing'}`); ok(pings.every(q=>q.get('e')==='true'),name+': marked as events');
  await p.evaluate(()=>document.getElementById('again').click()); ok(await p.evaluate(()=>__preview.view)==='home'&&!errs.length,`${name}: app carries on, no errors ${errs.join()}`); await c.close(); }
await b.close(); })();
