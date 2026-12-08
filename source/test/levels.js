// Level layout: Level 1 = main grid + key landmarks, Level 2 = old Levels 2 and 3 combined.
// Old history saved as level 3 must still load, count and show as Level 2.
// usage: node levels.js <path or url of index.html> [mobile]
const { chromium, devices } = require('playwright');
const FILE=process.argv[2].startsWith('http')?process.argv[2]:'file://'+process.argv[2]; const mobile=process.argv[3]==='mobile';
function ok(c,msg){ console.log((c?'PASS ':'FAIL ')+msg); if(!c) process.exitCode=1; }
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext(mobile? {...devices['iPhone 13']} : {viewport:{width:1280,height:800}});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto(FILE); await p.waitForTimeout(600);
  ok(await p.isVisible('#homeScreen') && !(await p.isVisible('#logoutBtn')),'opens straight to the home screen, no log-in');
  ok((await p.$$('#levelCards .lvl')).length===2,'home shows 2 levels');
  ok(!(await p.$('[data-play="3"]')),'no level 3 button');
  const info=await p.evaluate(()=>[1,2].map(n=>{const L=prepLevel(n); return {s:L.names.length,l:L.quizLms.length};}));
  ok(info[0].s===18 && info[0].l===26,'level 1: 18 streets + 26 landmarks ('+JSON.stringify(info[0])+')');
  ok(info[1].s===257 && info[1].l===26,'advanced: 257 streets (grid + laneways) + 26 landmarks ('+JSON.stringify(info[1])+')');
  ok(await p.evaluate(()=>{ const a=new Set(prepLevel(2).names); return prepLevel(1).names.every(n=>a.has(n)); }),'level 2 includes every level 1 street');
  // level 1 free play: landmark buttons, landmark question
  await p.click('[data-play="1"][data-mode="free"]'); await p.waitForTimeout(1200);
  ok((await p.$$('.lm-btn')).length===26,'level 1 shows 26 landmark buttons');
  await p.evaluate(()=>{ const l=G.L.quizLms.find(x=>x.name==='Flinders Street Station'); map.setView([l.lat,l.lon],17,{animate:false}); });
  await p.waitForTimeout(300);
  const box=await p.evaluate(()=>{ const r=G.lmMarkers['Flinders Street Station'].getElement().getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; });
  if(mobile) await p.touchscreen.tap(box.x,box.y); else await p.mouse.click(box.x,box.y);
  await p.waitForTimeout(300);
  ok(await p.evaluate(()=>G.q&&G.q.kind==='l'&&G.q.key==='Flinders Street Station'),'level 1 landmark tap asks for the landmark');
  await p.fill('#ansIn','nonsense place'); await p.click('#checkBtn'); await p.waitForTimeout(200); await p.click('#idkBtn'); await p.waitForTimeout(200);
  const opts=await p.$$eval('.answers .ans',bs=>bs.map(x=>x.textContent.slice(1)));
  ok(opts.length===4 && opts.includes('Flinders Street Station'),'landmark multiple choice: '+opts.join(', '));
  ok(await p.evaluate(()=>{ const names=new Set(G.L.quizLms.map(l=>l.name)); return G.q.options.every(o=>names.has(o)); }),'landmark options are all landmarks');
  const i=opts.indexOf('Flinders Street Station'); await p.click(`.answers .ans >> nth=${i}`); await p.waitForTimeout(200);
  ok(await p.isVisible('.result.warn'),'landmark right on multiple choice = needs practice');
  await p.click('#nextBtn'); await p.click('#endBtn'); await p.waitForTimeout(200); await p.click('#mDone');
  // practice in level 1 starts with that landmark (only non-correct item)
  await p.click('[data-play="1"][data-mode="landmarks"]'); await p.waitForTimeout(1300);
  ok(await p.evaluate(()=>G.q.kind+':'+G.q.key)==='l:Flinders Street Station','beginner landmark practice brings back the missed landmark');
  await p.click('#endBtn'); await p.waitForTimeout(300); if(await p.isVisible('#mDone')) await p.click('#mDone');
  await p.click('[data-play="1"][data-mode="practice"]'); await p.waitForTimeout(1300);
  ok(await p.evaluate(()=>G.q.kind)==='s','beginner street practice asks streets only');
  await p.click('#endBtn'); await p.waitForTimeout(200);
  // street numbers: no landmark buttons in the way
  await p.click('[data-play="1"][data-mode="numbers"]'); await p.waitForTimeout(1300);
  ok((await p.$$('.lm-btn')).length===0,'street numbers mode has no landmark buttons');
  await p.click('#endBtn'); await p.waitForTimeout(200);
  // level 2 combined
  await p.click('[data-play="2"][data-mode="free"]'); await p.waitForTimeout(1500);
  ok((await p.$$('.lm-btn')).length===26,'advanced shows 26 landmark buttons');
  await p.click('#endBtn'); await p.waitForTimeout(200);
  // old history: a level 3 session and level 3 answers
  await p.evaluate(()=>{ const t=Date.now()-86400000;
    PD.attempts.push(normAttempt([t,3,'s','Degraves Street','c','degraves'])); PD.attempts.push(normAttempt([t+1,3,'l','Melbourne East Police Station','i','']));
    PD.sessions.push({id:'old3',lvl:3,mode:'free',start:t,end:t+60000,c:1,p:0,i:1}); PD.attempts.sort((a,b)=>a[0]-b[0]); PD.sessions.sort((a,b)=>a.start-b.start); saveLocal(); renderHome(); });
  await p.reload(); await p.waitForTimeout(700);
  ok(await p.isVisible('#homeScreen'),'reload keeps guest');
  await p.click('#statsBtn'); await p.click('[data-t="2"]'); await p.waitForTimeout(200);
  const rows=await p.$$eval('#statsBody tbody tr',r=>r.map(x=>x.textContent));
  ok(rows.some(r=>r.includes('Degraves Street')&&r.includes('Correct')),'old level 3 street answer counts in Level 2');
  ok(rows.some(r=>r.includes('Melbourne East Police Station')&&r.includes('Incorrect')),'old level 3 landmark answer counts in Level 2');
  await p.click('[data-t="h"]'); await p.waitForTimeout(200);
  const lv=await p.$$eval('#statsBody tbody tr td:nth-child(2)',t=>t.map(x=>x.textContent));
  ok(!lv.includes('3') && lv.includes('Advanced'),'sessions table shows old level 3 as Advanced: '+lv.join(','));
  await p.click('#statsBack');
  await p.click('[data-play="2"][data-mode="landmarks"]'); await p.waitForTimeout(1500);
  ok(await p.evaluate(()=>G.q.key)==='Melbourne East Police Station','advanced landmark practice starts with the old level 3 miss');
  // Find the street (Advanced): tap where a laneway is, scored by distance
  await p.click('#endBtn'); await p.waitForTimeout(300); if(await p.isVisible('#mDone')) await p.click('#mDone');
  ok(!(await p.$('#quickCard')),'no Quick test banner at the top');
  ok(/Beginner/.test(await p.textContent('.lv1 h3')) && /Advanced/.test(await p.textContent('.lv2 h3')),'levels are called Beginner and Advanced');
  await p.click('[data-play="2"][data-mode="find"]'); await p.waitForTimeout(1200);
  const fq=await p.evaluate(()=>({kind:G.q.kind, key:G.q.key, drawn:G.overlay.getLayers().length, beginner:prepLevel(1).names.includes(G.q.key)}));
  ok(fq.kind==='f' && fq.drawn===0 && !fq.beginner,'find question: a non-beginner street, nothing drawn on the map '+JSON.stringify(fq));
  const at=await p.evaluate(()=>{ const s=G.L.byName[G.q.key][0]; const pt=s.lines[0][Math.floor(s.lines[0].length/2)]; map.setView(pt,17,{animate:false}); const xy=map.latLngToContainerPoint(pt); const r=map.getContainer().getBoundingClientRect(); return [r.left+xy.x, r.top+xy.y]; });
  await p.waitForTimeout(300); await p.mouse.click(at[0],at[1]); await p.waitForTimeout(500);
  ok(await p.isVisible('.result.ok'),'tapping on the street = correct');
  await p.click('#nextBtn'); await p.waitForTimeout(300);
  await p.evaluate(()=>{ const s=G.L.byName[G.q.key][0]; const pt=s.lines[0][0];   // a spot at least 300 m from the street
    for(const [dy,dx] of [[0.003,0],[-0.003,0],[0,0.004],[0,-0.004],[0.003,0.004],[-0.003,-0.004],[0.006,0.006]]){ const t=L.latLng(pt[0]+dy,pt[1]+dx); if(distToName(G.q.key,t)>300){ map.setView(t,17,{animate:false}); return; } } });
  const c=await p.evaluate(()=>{ const r=map.getContainer().getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; });
  await p.waitForTimeout(300); await p.mouse.click(c[0],c[1]); await p.waitForTimeout(500);
  ok(await p.isVisible('.result.bad') || await p.isVisible('.result.warn'),'tapping away from it is not correct: '+(await p.textContent('#panel')).slice(0,120));
  await p.click('#endBtn'); await p.waitForTimeout(300); if(await p.isVisible('#mDone')) await p.click('#mDone');
  ok(/Find the street: 1 found/.test(await p.textContent('.lv2')),'Advanced card counts found streets: '+(await p.textContent('.lv2 .numline')));
  ok(errs.length===0,'no page errors: '+JSON.stringify(errs));
  await b.close();
})();
