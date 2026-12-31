const { chromium, devices } = require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const {defaultBrowserType,...ip}=devices['iPhone 13'];const c=await b.newContext({...ip,viewport:{width:360,height:560},deviceScaleFactor:1});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));await p.route('**fonts.g**',r=>r.abort());
const ok=(x,m)=>console.log(x?'PASS':'FAIL',m);const home=()=>p.waitForFunction(()=>window.__preview&&__preview.view==='home',null,{timeout:30000});
await p.goto('file://'+require('path').resolve(process.env.PREVIEW||'/tmp/preview.html')+'');await home();ok(true,'intro reaches home');
await p.click('#start');
for(let i=0;i<3;i++){ // "I know this one"
  const n=await p.evaluate(()=>__preview.Q.it.n);await p.click('#know');await p.fill('#name',n.replace('Street','st').toLowerCase());await p.click('#check');ok(await p.evaluate(()=>!!document.querySelector('.res.c')),'lenient answer ok: '+n);
  await p.waitForFunction(o=>__preview.Q&&__preview.Q.it.n!==o,n,{timeout:15000});}
ok(await p.evaluate(()=>Learn.litCount()===3&&Learn.P.items['s:Flinders Street'].b===2&&Learn.P.items['s:Flinders Street'].due-Learn.today()===3),'known streets skip ahead, back in 3 days');
ok(await p.evaluate(()=>__preview.Q.k==='teach'),'more new streets offered after known ones');
await p.click('#quit');await p.waitForTimeout(300);ok(await p.evaluate(()=>/3 new lights/.test(document.querySelector('h1').textContent)&&Learn.P.sessions===0),'quitting early keeps the lights, no streak');
await p.click('#fin');await p.reload();await home();ok(await p.evaluate(()=>Learn.litCount()===3),'progress survives reload');
await p.evaluate(()=>City.settle());await p.waitForTimeout(300);await p.screenshot({path:'/tmp/x1.png'});
await p.click('#prog');await p.waitForTimeout(350);await p.screenshot({path:'/tmp/x2.png'});await p.click('#back');
await p.click('#tools');await p.waitForTimeout(350);await p.screenshot({path:'/tmp/x3.png'});await p.click('#t-20');await p.waitForTimeout(200);ok(await p.evaluate(()=>Learn.demo&&Learn.litCount()===20),'example stage');
const d0=await p.evaluate(()=>Learn.dueList().length);await p.click('#tools');await p.click('#t-day');ok(await p.evaluate(d=>Learn.dueList().length>=d,d0),'jump a day');
await p.click('#more');await p.waitForTimeout(350);await p.screenshot({path:'/tmp/x4.png'});await p.click('#p-lm');ok(await p.evaluate(()=>__preview.Q.it.lm&&__preview.Z.steps.length===10),'landmark practice');await p.click('#quit');await p.waitForTimeout(100);ok(await p.evaluate(()=>__preview.view==='home'),'quit with no answers goes home');
await p.click('#tools');await p.click('#t-mine');await p.waitForTimeout(100);ok(await p.evaluate(()=>!Learn.demo&&Learn.litCount()===3),'own progress back');
await p.click('#snd');await p.click('#tools');await p.click('#t-reset');await p.click('#t-reset');ok(await p.evaluate(()=>Learn.litCount()===0&&Learn.P.snd),'reset');
// schedule rules + every answer accepted for itself
console.log(await p.evaluate(()=>{const o=[];for(const id of Learn.ORDER){const it=Learn.ITEMS[id];if(!__preview.right(it.n,it))o.push(it.n)}return 'answers not accepted: '+(o.join(', ')||'none')}));
console.log(await p.evaluate(()=>{Learn.reset();const id='s:King Street',g=[];Learn.answered(id,'c');Learn.settle(id,'c',true);for(let i=0;i<6;i++){const s=Learn.P.items[id],w=s.due-Learn.today();g.push(w);Learn.P.off+=w;Learn.answered(id,'c');Learn.settle(id,'c')}return 'gaps '+g}));
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll');console.log(er.join('\n')||'no errors');await b.close()})()
