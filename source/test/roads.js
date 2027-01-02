// Tracks, one-ways and dead ends on the map, and the practice mode.
// usage: node roads.js <path of index.html> [mobile]
const { chromium, devices } = require('playwright');
const mobile=process.argv[3]==='mobile';
function ok(c,msg){ console.log((c?'PASS ':'FAIL ')+msg); if(!c) process.exitCode=1; }
(async()=>{
  const b=await chromium.launch();
  const p=await (await b.newContext(mobile?{...devices['iPhone 13']}:{viewport:{width:1280,height:800}})).newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.argv[2]); await p.waitForTimeout(500);
  // the rules themselves
  const run=(n,from)=>p.evaluate(([n,f])=>{ const r=ROADS.ways.find(x=>x.n===n&&(!f||x.from===f)); return r&&r.v; },[n,from]);
  ok(await run('Little Bourke Street')==='back','Little Bourke St is one-way west');
  ok(await run('Little Lonsdale Street')==='fwd','Little Lonsdale St is one-way east');
  ok(await run('Little Collins Street','King Street')==='back','Little Collins St is one-way west from King St');
  ok(await run('Flinders Lane','Market Street')==='back','Flinders Ln is one-way west from Market St');
  ok(await run('Elizabeth Street','Flinders Street')==='blocked' && await p.evaluate(()=>ROADS.barriers.some(b=>b.main&&b.n==='Elizabeth Street') && !ROADS.one.some(o=>o.n==='Elizabeth Street')),'Elizabeth St: no-go sign at Flinders St and no arrows');
  ok(await p.evaluate(()=>!ROADS.barriers.some(b=>/^(Swanston|Bourke) Street$/.test(b.n)) && !RULE_ITEMS.some(x=>x.t!=='tram'&&x.n==='Swanston Street') && !/closed/i.test(JSON.stringify(RULE_ITEMS)+rulesLegend())),'nothing says Swanston St or Bourke St Mall is closed');
  const items=await p.evaluate(()=>RULE_ITEMS.map(x=>({k:x.key,ok:x.right>=0&&x.right<x.opts.length&&x.l.length>1,a:x.opts[x.right]})));
  ok(items.every(x=>x.ok) && new Set(items.map(x=>x.k)).size===items.length && items.every(x=>x.k.length<=200),items.length+' questions, all with an answer and a unique key');
  ok(items.find(x=>x.k==='Elizabeth Street onto Flinders St').a==='No' && items.find(x=>x.k==='Russell Street onto Flinders St').a==='Yes','Elizabeth onto Flinders: no. Russell onto Flinders: yes.');
  // every arrow follows the direction of travel in the data
  ok(await p.evaluate(()=>ROADS.one.filter(o=>o.n==='Little Bourke Street').every(o=>o.l.every(l=>l[l.length-1][1]<l[0][1]))),'Little Bourke St arrows point west');
  // on the map in free play, and the switch
  const layers=()=>p.evaluate(()=>RULESL.group.getLayers().length);
  const click=s=>mobile?p.tap(s):p.click(s);
  await click('[data-play="1"][data-mode="free"]'); await p.waitForTimeout(500);
  ok(await layers()>2,'free play shows tracks, one-ways and dead ends');
  ok((await p.textContent('.rulesw')).trim()==='Tracks, one-ways and dead ends','the switch has the new name');
  await click('.rulesw button'); ok(await layers()===0,'the switch turns them off');
  await p.reload(); await p.waitForTimeout(500); await click('[data-play="1"][data-mode="free"]'); await p.waitForTimeout(400);
  ok(await layers()===0,'and that choice is remembered');
  await click('.rulesw button'); ok(await layers()>2,'and on again');
  // a street under an arrow can still be tapped
  const at=await p.evaluate(()=>{ map.setView([-37.8155,144.9632],17,{animate:false}); const o=ROADS.one.find(x=>x.n==='Little Collins Street'); let q=null,d=1e9; for(const l of o.l) for(let i=1;i<l.length;i++) for(let t=0;t<=1;t+=.02){ const c=[l[i-1][0]+t*(l[i][0]-l[i-1][0]),l[i-1][1]+t*(l[i][1]-l[i-1][1])]; const e=map.distance(c,[-37.8152,144.9628]); if(e<d){d=e;q=c;} } const xy=map.latLngToContainerPoint(q), r=map.getContainer().getBoundingClientRect(); return [r.left+xy.x,r.top+xy.y]; });
  await p.waitForTimeout(200); if(mobile) await p.touchscreen.tap(...at); else await p.mouse.click(...at); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>G.q&&G.q.key)==='Little Collins Street','tapping a one-way street still asks its name');
  await click('#endBtn'); await p.waitForTimeout(200);
  // practice
  await click('[data-play="1"][data-mode="rules"]'); await p.waitForTimeout(800);
  ok(await layers()===0 && await p.evaluate(()=>G.q.kind)==='r','question: nothing on the map gives the answer away');
  for(let n=0;n<8;n++){
    const right=await p.evaluate(()=>G.q.item.right), want=n%2?right:(right?0:1);
    await click(`.ans[data-i="${want}"]`); await p.waitForTimeout(700);
    const good=await p.isVisible(n%2?'.result.ok':'.result.bad'), shown=await layers()>2;
    const seen=await p.evaluate(()=>{ const ph=document.getElementById('panel').getBoundingClientRect(), r=map.getContainer().getBoundingClientRect(); return innerWidth>640 || G.q.item.l.every(c=>r.top+map.latLngToContainerPoint(c).y<ph.top+2); });
    if(!good||!shown||!seen||n===7) ok(good&&shown&&seen,`answer ${n+1}: marked, rules shown, stretch not under the panel `+JSON.stringify([good,shown,seen]));
    await click('#nextBtn'); await p.waitForTimeout(700);
  }
  ok(await p.textContent('#scC')==='4' && await p.textContent('#scI')==='4','score counts 4 right, 4 wrong');
  await click('#endBtn'); await p.waitForTimeout(200); await click('#mDone');
  await p.reload(); await p.waitForTimeout(500);
  const line=await p.textContent('.lv1 .numline >> nth=1'); ok(/Tracks, one-ways and dead ends: \d+ correct, \d+ wrong/.test(line) && !/ 0 correct, 0 wrong/.test(line),'saved after reload: '+line);
  await click('#statsBtn'); await p.waitForTimeout(200); ok(/tracks and dead ends/.test(await p.textContent('#statsBody')),'shown in history');
  ok(await p.evaluate(()=>!/road rules|yellow lines|raised strips/i.test(document.getElementById('homeScreen').textContent+document.getElementById('statsScreen').textContent+JSON.stringify(RULE_ITEMS)+JSON.stringify(MODE_LABEL)+rulesLegend())),'no road rules wording left');
  ok(errs.length===0,'no page errors '+JSON.stringify(errs));
  await b.close();
})();
