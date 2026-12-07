// Sign-up refuses government emails (.gov, .gov.au and subdomains). usage: node test/gov.js [mobile]
const { chromium, devices } = require('playwright');
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext(process.argv[2]==='mobile'?{...devices['iPhone 13']}:{}); const sent=[]; await ctx.addInitScript(()=>{ try{ localStorage.setItem('mst.accounts','1'); }catch(e){} });
 await ctx.route(/supabase\.co/, r=>{ sent.push(r.request().url()); r.fulfill({status:200,contentType:'application/json',body:'{}'}); });
 const p=await ctx.newPage(); await p.goto('file://'+require('path').resolve(__dirname,'../../index.html')); await p.waitForTimeout(600);
 await p.click('#tabSignup');
 for(const [em,blocked] of [['x@police.vic.gov.au',true],['X@Agency.GOV',true],['a@gov.au',true],['me@gmail.com',false],['me@govt.nz',false],['me@mygov.com',false]]){
   sent.length=0; await p.fill('#authName','Sam'); await p.fill('#authEmail',em); await p.fill('#authPass','secret12'); await p.click('#authGo'); await p.waitForTimeout(400);
   const t=await p.textContent('#authErr'); const isB=/Government work emails/.test(t);
   console.log((isB===blocked && (blocked? !sent.some(u=>/signup/.test(u)) : sent.some(u=>/signup/.test(u)))?'PASS':'FAIL'), em, '|', t.slice(0,60));
   if(em==='x@police.vic.gov.au') await p.screenshot({path:require('path').join(require('os').tmpdir(),'gov.png')});
   if(!blocked){ await p.click('#tabSignup'); }
 }
 // logging in with any address is unaffected
 await p.click('#tabLogin'); sent.length=0; await p.fill('#authEmail','x@police.vic.gov.au'); await p.fill('#authPass','secret12'); await p.click('#authGo'); await p.waitForTimeout(300);
 console.log(sent.some(u=>/token/.test(u))?'PASS':'FAIL','login not blocked client side');
 await b.close(); })();
