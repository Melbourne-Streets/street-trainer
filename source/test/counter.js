// Visitor counter: one ping per opening, and the game plays the same when it is off, blocked, hanging or failing.
// usage: node test/counter.js <repo folder>
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const ROOT=process.argv[2], SITE='https://melbourne-streets.github.io/street-trainer/';
const TYPES={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
function ok(c,msg){ console.log((c?'PASS ':'FAIL ')+msg); if(!c) process.exitCode=1; }
const COUNTER={
  working: r=>r.fulfill({status:200, contentType:'image/gif', body:''}),
  blocked: r=>r.abort('blockedbyclient'),
  'no such address': r=>r.abort('namenotresolved'),
  hanging: ()=>{},
  'server error': r=>r.fulfill({status:500, body:'x'}),
  'work block page': r=>r.fulfill({status:403, contentType:'text/html', body:'<script>document.title="BLOCKED"</script>'}),
  off: r=>r.abort(),
};
(async()=>{
  const b=await chromium.launch();
  await Promise.all(Object.entries(COUNTER).map(async([name,answer])=>{
    const ctx=await b.newContext({viewport:{width:1280,height:800}}); const pings=[], errs=[], outside=[];
    await ctx.route('**/*', r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='test-code.goatcounter.com'){ pings.push(u); return answer(r); }
      if(!r.request().url().startsWith(SITE)){ outside.push(u.hostname); return r.abort(); }
      const f=u.pathname.replace('/street-trainer/','')||'index.html', fp=path.join(ROOT,f);
      if(!fs.existsSync(fp)) return r.fulfill({status:404,body:'nf'});
      let body=fs.readFileSync(fp);
      if(f==='config.js') body=body.toString().replace(/visitorCounter: "[^"]*"/, `visitorCounter: "${name==='off'?'':'test-code'}"`);
      r.fulfill({status:200, body, headers:{'content-type':TYPES[path.extname(fp)]||'application/octet-stream'}});
    });
    const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
    await p.goto(SITE);   // resolves on load, so a hanging counter would show up here
    ok(await p.isVisible('#homeScreen') && pings.length===0, name+': home is up before the counter is contacted');
    await p.waitForTimeout(3000);
    ok(pings.length===(name==='off'?0:1), name+': pings sent = '+pings.length);
    if(pings[0]) ok(pings[0].pathname==='/count' && pings[0].searchParams.get('p')==='/street-trainer/', name+': ping has the right address');
    await p.click('[data-play="1"][data-mode="free"]', {timeout:5000}); await p.waitForTimeout(700);
    ok(!(await p.isVisible('#homeScreen')), name+': a game starts');
    if(name==='hanging') await p.waitForTimeout(8000);   // past the 10 s give-up
    ok(!errs.length && (await p.title())==='Melbourne Street Trainer', name+': no errors '+errs.join('|'));
    if(outside.length) console.log('  other sites contacted:', [...new Set(outside)].join(', '));
    await ctx.close();
  }));
  await b.close();
})();
