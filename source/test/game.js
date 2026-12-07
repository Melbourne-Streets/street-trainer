const { chromium, devices } = require('playwright');
const FILE=process.argv[2].startsWith('http')?process.argv[2]:'file://'+process.argv[2]; const OUT=process.argv[3]; const mobile=process.argv[4]==='mobile';
function ok(c,msg){ console.log((c?'PASS ':'FAIL ')+msg); if(!c) process.exitCode=1; }
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext(mobile? {...devices['iPhone 13'], acceptDownloads:true} : {viewport:{width:1280,height:800}, acceptDownloads:true});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error' && !/basemaps|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(FILE); await p.waitForTimeout(800);
  ok(await p.isVisible('#homeScreen') && !(await p.isVisible('#authScreen')),'opens straight to the home screen, no log-in');
  ok(!(await p.isVisible('#logoutBtn')) && /this device/.test(await p.textContent('#homeWho')),'no log-in or log-out button');
  await p.screenshot({path:OUT+'/home.png'});
  await p.click('[data-play="1"][data-mode="free"]'); await p.waitForTimeout(1500);
  ok(await p.isVisible('#map'),'map visible');
  // helper: tap street by name at the middle of its longest line
  async function tapStreet(name){
    const pt=await p.evaluate(nm=>{
      const s=G.L.byName[nm][0]; let best=null,bl=0; for(const l of s.lines){ if(l.length>bl){bl=l.length;best=l;} }
      // pick the midpoint of the middle segment
      const i=Math.max(1,Math.floor(best.length/2)); const a=best[i-1], c=best[i];
      const ll=[(a[0]+c[0])/2,(a[1]+c[1])/2];
      map.setView(ll, Math.max(map.getZoom(),16), {animate:false});
      const cp=map.latLngToContainerPoint(ll); const r=map.getContainer().getBoundingClientRect();
      return {x:r.left+cp.x, y:r.top+cp.y};
    }, name);
    await p.waitForTimeout(300);
    if(mobile) await p.touchscreen.tap(pt.x,pt.y); else await p.mouse.click(pt.x,pt.y);
    await p.waitForTimeout(400);
    return p.evaluate(()=>G.q&&G.q.key);
  }
  async function pick(t){ const i=await p.$$eval('.answers .ans',(bs,t)=>bs.findIndex(b=>b.textContent.slice(1)===t),t); await p.click(`.answers .ans >> nth=${i}`); }
  let k=await tapStreet('Collins Street'); ok(k==='Collins Street','tap Collins selects Collins (got '+k+')');
  await p.screenshot({path:OUT+'/l1-selected.png'});
  await p.fill('#ansIn','collins st'); await p.click('#checkBtn'); await p.waitForTimeout(300);
  ok(await p.isVisible('.result.ok'),'typed correct shows correct');
  ok((await p.textContent('#scC'))==='1','score correct=1');
  await p.screenshot({path:OUT+'/l1-correct.png'});
  await p.click('#nextBtn');
  k=await tapStreet('Collins Street'); ok(await p.isVisible('#requiz') && await p.evaluate(()=>G.q.info===true),'tapping green street shows info');
  ok(await p.evaluate(()=>G.overlay.getLayers().filter(l=>l instanceof L.Marker).length)===9,'number markers shown on green street');
  await p.screenshot({path:OUT+'/l1-info.png'});
  await p.click('#closeInfo');
  ok(await p.evaluate(()=>document.querySelectorAll('.lm-label').length)===0,'no landmark labels in level 1');
  k=await tapStreet('Bourke Street'); ok(k==='Bourke Street','tap Bourke selects Bourke (got '+k+')');
  await p.fill('#ansIn','lonsdale'); await p.click('#checkBtn'); await p.waitForTimeout(300);
  ok(await p.isVisible('.hintbox') && (await p.textContent('.pattern')).replace(/\s/g,'')==='B_____Street','wrong answer shows a hint first: '+(await p.textContent('.pattern')));
  await p.screenshot({path:OUT+'/l1-hint.png'});
  await p.fill('#ansIn','lonsdale'); await p.press('#ansIn','Enter'); await p.waitForTimeout(300);
  ok(await p.isVisible('.answers .ans'),'wrong answer shows multiple choice');
  const opts=await p.$$eval('.answers .ans',bs=>bs.map(b=>b.textContent.slice(1)));
  ok(opts.length===4 && opts.includes('Bourke Street') && new Set(opts).size===4,'4 distinct options incl. answer: '+opts.join(', '));
  await p.screenshot({path:OUT+'/l1-mc.png'});
  // tapping another street while locked should not switch
  await tapStreet('Spring Street'); ok(await p.evaluate(()=>G.q.key)==='Bourke Street','cannot switch street mid-question');
  await pick('Bourke Street'); await p.waitForTimeout(300);
  ok(await p.isVisible('.result.warn'),'MC correct = needs practice');
  await p.click('#nextBtn');
  k=await tapStreet('Spencer Street'); ok(k==='Spencer Street','tap Spencer');
  await p.click('#idkBtn'); await p.waitForTimeout(200);
  ok(await p.isVisible('.hintbox'),"I don't know shows the hint"); await p.click('#idkBtn'); await p.waitForTimeout(200);
  const wrong=await p.$$eval('.answers .ans',bs=>bs.map(b=>b.textContent.slice(1)).find(t=>t!=='Spencer Street'));
  await pick(wrong); await p.waitForTimeout(300);
  ok(await p.isVisible('.result.bad'),'MC wrong = incorrect');
  ok(await p.textContent('#scP')==='1' && await p.textContent('#scI')==='1','score p=1 i=1');
  await p.screenshot({path:OUT+'/l1-incorrect.png'});
  await p.click('#nextBtn');
  // right after the hint = needs practice
  k=await tapStreet('King Street'); await p.click('#idkBtn'); await p.waitForTimeout(150);
  await p.fill('#ansIn','king'); await p.click('#checkBtn'); await p.waitForTimeout(250);
  ok(await p.isVisible('.result.warn') && /with the hint/.test(await p.textContent('.result')),'right after hint = needs practice');
  ok(await p.textContent('#scP')==='2','score p=2 after hint');
  await p.click('#nextBtn');
  await p.click('#endBtn'); await p.waitForTimeout(300);
  ok(await p.isVisible('#modal'),'end session summary');
  await p.screenshot({path:OUT+'/summary.png'});
  await p.click('#mDone');
  // level 2 landmarks
  await p.click('[data-play="2"][data-mode="free"]'); await p.waitForTimeout(1200);
  const nb=await p.$$eval('.lm-btn',x=>x.length); ok(nb>15,'level 2 shows landmark buttons: '+nb);
  await p.evaluate(()=>{ const l=G.L.quizLms.find(x=>x.name==='Flinders Street Station'); map.setView([l.lat,l.lon],17,{animate:false}); });
  await p.waitForTimeout(400);
  const box=await p.evaluate(()=>{ const el=G.lmMarkers['Flinders Street Station'].getElement().getBoundingClientRect(); return {x:el.left+el.width/2,y:el.top+el.height/2}; });
  if(mobile) await p.touchscreen.tap(box.x,box.y); else await p.mouse.click(box.x,box.y);
  await p.waitForTimeout(300);
  ok(await p.evaluate(()=>G.q&&G.q.kind==='l'&&G.q.key),'landmark tap opens landmark question');
  await p.fill('#ansIn','flinders st station'); await p.press('#ansIn','Enter'); await p.waitForTimeout(300);
  ok(await p.isVisible('.result.ok'),'landmark typed correct');
  await p.screenshot({path:OUT+'/l2-landmark.png'});
  await p.click('#nextBtn');
  k=await tapStreet('Degraves Street'); ok(k==='Degraves Street','tap Degraves laneway (got '+k+')');
  await p.screenshot({path:OUT+'/l2-lane.png'});
  await p.click('#endBtn'); await p.waitForTimeout(200); await p.click('#mDone');
  // practice level 1: should first pick the incorrect (Spencer) then needs-practice (Bourke)
  await p.click('[data-play="1"][data-mode="practice"]'); await p.waitForTimeout(1500);
  const first=await p.evaluate(()=>G.q.key); ok(first==='Spencer Street','practice starts with incorrect street (got '+first+')');
  await p.screenshot({path:OUT+'/practice.png'});
  await p.fill('#ansIn','spencer'); await p.click('#checkBtn'); await p.waitForTimeout(200); await p.click('#nextBtn'); await p.waitForTimeout(900);
  const second=await p.evaluate(()=>G.q.key); ok(['Bourke Street','King Street'].includes(second),'practice then needs-practice street (got '+second+')');
  await p.click('#endBtn'); await p.waitForTimeout(200); await p.click('#mDone');
  // street numbers mode
  await p.click('[data-play="1"][data-mode="numbers"]'); await p.waitForTimeout(1500);
  const nq=await p.evaluate(()=>({k:G.q.key,n:G.q.num}));
  ok(!!nq.k && nq.n>0,'numbers question: '+nq.n+' '+nq.k);
  await p.screenshot({path:OUT+'/numbers-q.png'});
  async function tapLL(fn){ const pt=await p.evaluate(fn); if(mobile) await p.touchscreen.tap(pt.x,pt.y); else await p.mouse.click(pt.x,pt.y); await p.waitForTimeout(400); }
  // tap exactly at the target -> correct
  await tapLL(()=>{ const c=map.latLngToContainerPoint(G.q.targetLL); const r=map.getContainer().getBoundingClientRect(); return {x:r.left+c.x,y:r.top+c.y}; });
  ok(await p.evaluate(()=>G.q.res)==='c','tap at target = correct');
  await p.screenshot({path:OUT+'/numbers-correct.png'});
  await p.click('#nextBtn'); await p.waitForTimeout(1000);
  // tap far away along the street -> incorrect or close; then tap off-street -> toast, no answer
  await tapLL(()=>{ const N=NUMBERS[G.q.key]; const k=blockOf(G.q.key,G.q.num); const far=k<4?N.pts[8]:N.pts[0]; const c=map.latLngToContainerPoint(far); const r=map.getContainer().getBoundingClientRect(); return {x:r.left+c.x,y:r.top+c.y}; });
  ok(['i','p'].includes(await p.evaluate(()=>G.q.res)),'far tap = not correct');
  await p.screenshot({path:OUT+'/numbers-wrong.png'});
  await p.click('#nextBtn'); await p.waitForTimeout(1000);
  await tapLL(()=>{ const r=map.getContainer().getBoundingClientRect(); const c=[[60,r.height/2],[r.width-60,r.height/2],[r.width/2,40],[r.width/2,r.height/3]]; let best=c[0],bd=-1; for(const q of c){ const d=numberAtLatLng(G.q.key,map.containerPointToLatLng(q)).dPx; if(d>bd){bd=d;best=q;} } return {x:r.left+best[0],y:r.top+best[1]}; });
  ok(await p.evaluate(()=>!G.q.done),'off-street tap is ignored');
  await p.click('#endBtn'); await p.waitForTimeout(200); await p.click('#mDone');
  await p.screenshot({path:OUT+'/home-after.png', fullPage:true});
  // stats + persistence
  await p.reload(); await p.waitForTimeout(800);
  ok(await p.isVisible('#homeScreen'),'reload returns to the same profile');
  await p.click('#statsBtn'); await p.screenshot({path:OUT+'/stats.png', fullPage:true});
  const rows=await p.$$eval('#statsBody tbody tr',r=>r.map(x=>x.textContent)); ok(rows.length>=4,'level 1 stats rows: '+rows.length);
  await p.click('[data-t="h"]'); const srows=await p.$$eval('#statsBody tbody tr',r=>r.length); ok(srows===4,'4 sessions recorded: '+srows);
  await p.screenshot({path:OUT+'/sessions.png', fullPage:true});
  await p.click('#statsBack');
  if(!mobile){
    const [dl]=await Promise.all([p.waitForEvent('download'), p.click('#exportBtn')]); const path=OUT+'/export.json'; await dl.saveAs(path);
    // import into a fresh browser
    const c2=await b.newContext(); const p2=await c2.newPage(); await p2.goto(FILE); await p2.waitForTimeout(500);
    await p2.setInputFiles('#importFile', path); await p2.waitForTimeout(500);
    await p2.click('#statsBtn'); const r2=await p2.$$eval('#statsBody tbody tr',r=>r.length); ok(r2>=4,'imported stats present on another device');
    await p2.click('[data-t="h"]'); ok((await p2.$$eval('#statsBody tbody tr',r=>r.length))===4,'imported sessions present');
  }
  { // history an account left on this device joins the device history once log-in is off
    const c3=await b.newContext(); const p3=await c3.newPage(); await p3.goto(FILE); await p3.waitForTimeout(400);
    await p3.evaluate(()=>{ localStorage.clear(); const t=Date.now()-60000;
      localStorage.setItem('mst.auth', JSON.stringify({access_token:'x', refresh_token:'y', expires_at:0, user:{id:'u1', email:'a@b.c', name:'A'}}));
      localStorage.setItem('mst.c.u1', JSON.stringify({attempts:[[t,1,'s','Swanston Street','c','swanston','k1']], sessions:[{id:'s1',lvl:1,mode:'free',start:t,end:t+1,c:1,p:0,i:0}]}));
      localStorage.setItem('mst.o.u1', JSON.stringify({a:[[t+5,1,'s','Collins Street','i','x','k2']], s:{}})); });
    await p3.reload(); await p3.waitForTimeout(800);
    ok(await p3.isVisible('#homeScreen'),'old account on this device: still opens to home');
    await p3.click('#statsBtn'); const n3=await p3.$$eval('#statsBody tbody tr',r=>r.length);
    const left=await p3.evaluate(()=>[localStorage.getItem('mst.c.u1'), localStorage.getItem('mst.o.u1'), JSON.parse(localStorage.getItem('mst.c.guest')).attempts.length]);
    ok(n3>=2 && left[0]===null && left[1]===null && left[2]===2,'old account history moved into this device ('+n3+' rows, '+JSON.stringify(left)+')');
    await p3.reload(); await p3.waitForTimeout(600);
    ok(await p3.evaluate(()=>JSON.parse(localStorage.getItem('mst.c.guest')).attempts.length)===2,'moving it again adds nothing twice');
    await c3.close();
  }
  ok(errs.length===0,'no page errors: '+JSON.stringify(errs));
  await b.close();
})();
