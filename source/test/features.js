// Install as an app (manifest, offline service worker, install prompt), quick test, hints, feedback.
// Serves the built site at a fake https address so the service worker and install bar run as on GitHub Pages.
// usage: node test/features.js <repo folder> <shot dir> [mobile]
const { chromium, devices } = require('playwright');
const fs=require('fs'), path=require('path');
const ROOT=process.argv[2], OUT=process.argv[3], mobile=process.argv[4]==='mobile';
const SITE='https://st.test/street-trainer/';
function ok(c,msg){ console.log((c?'PASS ':'FAIL ')+msg); if(!c) process.exitCode=1; }
const TYPES={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext(mobile? {...devices['iPhone 13']} : {viewport:{width:1280,height:800}});
  let siteUp=true, fbStatus=404; const fbBodies=[];
  await ctx.route('https://st.test/**', r=>{
    if(!siteUp) return r.abort('internetdisconnected');
    let f=new URL(r.request().url()).pathname.replace(/^\/street-trainer\//,''); if(!f) f='index.html';
    const fp=path.join(ROOT,f); if(!fs.existsSync(fp)) return r.fulfill({status:404,body:'nf'});
    r.fulfill({status:200, body:fs.readFileSync(fp), headers:{'content-type':TYPES[path.extname(fp)]||'application/octet-stream'}});
  });
  await ctx.route('https://dmxunrnwluobxtmztpdy.supabase.co/**', r=>{
    const u=r.request().url();
    if(/\/rest\/v1\/feedback/.test(u)){ fbBodies.push({body:JSON.parse(r.request().postData()), auth:r.request().headers()['authorization']||''});
      return fbStatus===201 ? r.fulfill({status:201,body:''}) : r.fulfill({status:404, contentType:'application/json', body:JSON.stringify({code:'PGRST205',message:"Could not find the table 'public.feedback' in the schema cache"})}); }
    r.abort();
  });
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  await p.goto(SITE); await p.waitForTimeout(800);

  // ---- installable ----
  const man=await p.evaluate(async()=>{ const l=document.querySelector('link[rel=manifest]'); const r=await fetch(l.href); return r.json(); });
  ok(man.display==='standalone' && man.icons.some(i=>i.sizes==='512x512') && man.icons.some(i=>i.sizes==='192x192') && man.start_url==='./','manifest ok');
  const sw=await p.evaluate(async()=>{ const r=await navigator.serviceWorker.ready; return !!r.active; });
  ok(sw,'service worker active');
  await p.reload(); await p.waitForTimeout(800);
  ok(await p.evaluate(()=>!!navigator.serviceWorker.controller),'page is controlled by the service worker after reload');
  ok(await p.isVisible('#homeScreen') && !(await p.isVisible('#authScreen')),'opens straight to home, no sign-in screen');
  if(!mobile) ok(!(await p.isVisible('#homeInstall')),'no install bar on desktop without a browser install prompt');
  await p.waitForTimeout(300);
  if(mobile){
    ok(await p.isVisible('#homeInstall'),'install bar on home (phone)');
    await p.click('#homeInstall [data-install]'); await p.waitForTimeout(300);
    ok(await p.isVisible('#modal') && /Add to Home Screen/.test(await p.textContent('#modalBox')),'iPhone: install shows Add to Home Screen steps');
    await p.screenshot({path:OUT+'/install-ios-steps.png'});
    await p.click('#mOk');
    await p.click('#homeInstall [data-hide]'); ok(!(await p.isVisible('#homeInstall')),'install bar can be dismissed');
  } else {
    // Chrome's install prompt: one tap on Install opens it
    await p.evaluate(()=>{ const e=new Event('beforeinstallprompt'); e.prompt=()=>{ window.__prompted=true; return Promise.resolve(); }; e.userChoice=Promise.resolve({outcome:'accepted'}); window.dispatchEvent(e); });
    await p.waitForTimeout(200);
    ok(await p.isVisible('#homeInstall'),'install bar appears when the browser offers install');
    await p.screenshot({path:OUT+'/install-home.png'});
    await p.click('#homeInstall [data-install]'); await p.waitForTimeout(300);
    ok(await p.evaluate(()=>window.__prompted===true),'Install opens the browser install prompt');
    ok(!(await p.isVisible('#homeInstall')),'install bar hides after prompting');
  }
  await p.screenshot({path:OUT+'/home.png', fullPage:true});

  // ---- offline: the installed app still opens ----
  siteUp=false; await p.reload(); await p.waitForTimeout(1500);
  ok(await p.isVisible('#homeScreen'),'opens with no connection (from the saved copy)');
  siteUp=true;

  // ---- quick test ----
  ok(!(await p.$('#quickCard')) && await p.isVisible('[data-play="1"][data-mode="quick"]'),'quick test is a button on each level, no banner');
  await p.click('[data-play="1"][data-mode="quick"]'); await p.waitForTimeout(1500);
  ok(await p.evaluate(()=>G.mode==='quick' && G.n===1 && G.quick.list.length===10 && new Set(G.quick.list).size===10),'quick test: 10 different level 1 streets');
  ok((await p.$$('.qk-pin')).length===4 && (await p.$$('.qk-opts .btn')).length===4,'4 numbered streets on the map and 4 buttons');
  ok(await p.evaluate(()=>new Set(G.q.opts.map(o=>o.name)).size===4 && G.q.opts[G.q.answer].name===G.q.key),'4 different streets, one is the answer');
  await p.screenshot({path:OUT+'/quick-q.png'});
  const view1=await p.evaluate(()=>[map.getCenter().lat.toFixed(6),map.getCenter().lng.toFixed(6),map.getZoom()].join());
  ok(await p.evaluate(()=>map.getBounds().contains(L.latLngBounds(GRID).getCenter())),'level 1 quick test shows the centre of the grid');
  // pins must be visible on screen and not on top of each other
  const pins=await p.$$eval('.qk-pin',ps=>ps.map(x=>{const r=x.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2];}));
  const vw=await p.evaluate(()=>[innerWidth,innerHeight]);
  ok(pins.every(([x,y])=>x>0&&y>0&&x<vw[0]&&y<vw[1]),'all pins on screen');
  let minD=1e9; for(let i=0;i<4;i++) for(let j=i+1;j<4;j++) minD=Math.min(minD,Math.hypot(pins[i][0]-pins[j][0],pins[i][1]-pins[j][1])); ok(minD>=30,'pins do not overlap (min gap '+Math.round(minD)+'px)');
  // panel must not cover pins (phone bottom sheet)
  const panelTop=await p.evaluate(()=>$('panel').getBoundingClientRect().top);
  ok(!mobile || pins.every(([x,y])=>y<panelTop),'pins above the answer panel');
  // Q1: tap the right pin -> correct, moves on by itself
  const ans=await p.evaluate(()=>G.q.answer);
  const pinEls=await p.$$('.qk-pin'); const pb=await pinEls[ans].boundingBox();
  if(mobile) await p.touchscreen.tap(pb.x+pb.width/2,pb.y+pb.height/2); else await p.mouse.click(pb.x+pb.width/2,pb.y+pb.height/2);
  await p.waitForTimeout(250);
  ok(await p.isVisible('.result.ok') && (await p.textContent('#scC'))==='1','right pin = correct');
  await p.screenshot({path:OUT+'/quick-correct.png'});
  await p.waitForTimeout(1400);
  ok(await p.evaluate(()=>G.quick.i===1 && !G.q.done),'moves on to question 2 by itself');
  ok(await p.evaluate(()=>[map.getCenter().lat.toFixed(6),map.getCenter().lng.toFixed(6),map.getZoom()].join())===view1,'map view does not move to the answer between questions');
  // Q2: wrong number button -> incorrect, waits for Next
  const wrongI=await p.evaluate(()=>(G.q.answer+1)%4);
  await p.click(`.qk-opts .btn >> nth=${wrongI}`); await p.waitForTimeout(250);
  ok(await p.isVisible('.result.bad') && (await p.textContent('#scI'))==='1','wrong pick = incorrect');
  await p.screenshot({path:OUT+'/quick-wrong.png'});
  await p.waitForTimeout(1400); ok(await p.evaluate(()=>G.quick.i===1 || G.q.done),'waits after a wrong answer');
  await p.click('#nextBtn'); await p.waitForTimeout(900);
  // Q3: tap on the street line itself (not the pin)
  const pt=await p.evaluate(()=>{ const s=G.q.opts[G.q.answer]; const line=s.comps.flatMap(c=>c.lines).reduce((a,b)=>b.length>a.length?b:a); const pins=[...document.querySelectorAll('.qk-pin')].map(e=>e.getBoundingClientRect()); const r=map.getContainer().getBoundingClientRect(); const pr=$('panel').getBoundingClientRect();
    for(let i=1;i<line.length;i++){ for(const f of [0.5,0.25,0.75]){ const ll=[line[i-1][0]+(line[i][0]-line[i-1][0])*f, line[i-1][1]+(line[i][1]-line[i-1][1])*f]; const c=map.latLngToContainerPoint(ll); const x=r.left+c.x, y=r.top+c.y;
      if(x<20||y<r.top+20||x>innerWidth-20||y>r.bottom-20) continue; if(x>pr.left-5&&x<pr.right+5&&y>pr.top-5&&y<pr.bottom+5) continue; if(pins.some(q=>Math.hypot(q.left+q.width/2-x,q.top+q.height/2-y)<26)) continue;
      // not close to another option
      const near=nearestStreet(L.latLng(ll), 24, G.q.opts.flatMap(o=>o.comps)); if(!near || near.name!==G.q.key) continue; return {x,y}; } } return null; });
  ok(!!pt,'found a spot on the answer street');
  if(pt){ if(mobile) await p.touchscreen.tap(pt.x,pt.y); else await p.mouse.click(pt.x,pt.y); await p.waitForTimeout(250); ok(await p.evaluate(()=>G.q.res==='c'),'tapping the street line picks it'); }
  await p.waitForTimeout(1400);
  // rest: keyboard on desktop, buttons on phone
  for(let k=0;k<10;k++){
    const st=await p.evaluate(()=>({i:G.quick.i, done:G.q.done, modal:!$('modal').classList.contains('hidden')}));
    if(st.modal) break;
    if(st.done){ await p.click('#nextBtn'); await p.waitForTimeout(700); continue; }
    const a=await p.evaluate(()=>G.q.answer);
    if(mobile) await p.click(`.qk-opts .btn >> nth=${a}`); else await p.keyboard.press(String(a+1));
    await p.waitForTimeout(250); await p.click('#nextBtn').catch(()=>{}); await p.waitForTimeout(700);
  }
  ok(await p.isVisible('#modal') && /Quick test: 9 out of 10/.test(await p.textContent('#modalBox')),'summary after 10: '+(await p.textContent('#modalBox h3').catch(()=>'')));
  await p.screenshot({path:OUT+'/quick-summary.png'});
  await p.click('#mAgain'); await p.waitForTimeout(1200);
  ok(await p.evaluate(()=>G.mode==='quick' && G.quick.i===0 && G.sess.c===0),'Go again starts a fresh quick test');
  await p.click('#endBtn'); await p.waitForTimeout(200);
  ok(await p.isVisible('#homeScreen'),'ending an unanswered test goes home');
  const hist=await p.evaluate(()=>({s:PD.sessions.filter(x=>x.mode==='quick').length, a:PD.attempts.filter(a=>/^quick test/.test(a[5])).length}));
  ok(hist.s===1 && hist.a===10,'quick test saved to history: '+JSON.stringify(hist));
  await p.click('#statsBtn'); await p.click('[data-t="h"]');
  ok(/Quick test/.test(await p.textContent('#statsBody')),'sessions list shows Quick test');
  await p.click('#statsBack');
  // level 2 quick test from the level card
  await p.click('[data-play="2"][data-mode="quick"]'); await p.waitForTimeout(1500);
  ok(await p.evaluate(()=>G.n===2 && G.q.opts.length===4),'level 2 quick test');
  await p.screenshot({path:OUT+'/quick-l2.png'});
  await p.click('#endBtn'); await p.waitForTimeout(200);

  // ---- satellite view ----
  let satReq=0;
  await ctx.route(/server\.arcgisonline\.com\/ArcGIS\/rest\/services\/World_Imagery\//, r=>{ satReq++; r.fulfill({status:200, contentType:'image/jpeg', body:fs.readFileSync('/tmp/work/sat.jpg')}); });
  await p.click('[data-play="1"][data-mode="free"]'); await p.waitForTimeout(1200);
  ok(await p.isVisible('.viewsw [data-v="sat"]'),'Map / Satellite switch on the map');
  ok(await p.evaluate(()=>$('mapScreen').querySelector('.viewsw [data-v="map"]').classList.contains('on')),'starts on Map');
  await p.click('.viewsw [data-v="sat"]'); await p.waitForTimeout(1200);
  ok(await p.evaluate(()=>map.hasLayer(SATL) && Object.values(BASEL).every(l=>!map.hasLayer(l))),'satellite photos replace the drawn map');
  ok(satReq>0,'satellite tiles requested ('+satReq+')');
  ok(await p.evaluate(()=>!document.querySelector('img.leaflet-tile[src*="Reference"]') && [...document.querySelectorAll('img.leaflet-tile')].every(i=>/World_Imagery/.test(i.src))),'no street-label layer loaded');
  ok(/Esri/.test(await p.textContent('.leaflet-control-attribution')),'Esri credit shown');
  await p.click('#scC').catch(()=>{});
  await p.evaluate(()=>{ const s=G.L.byName['Collins Street'][0]; ask({kind:'s', key:s.name, si:s.i}); });
  await p.waitForTimeout(300);
  await p.screenshot({path:OUT+'/satellite-free.png'});
  await p.click('#idkBtn').catch(()=>{}); await p.click('#idkBtn').catch(()=>{}); await p.waitForTimeout(200);
  await p.click('#endBtn'); await p.waitForTimeout(200); if(await p.isVisible('#mDone')) await p.click('#mDone');
  await p.reload(); await p.waitForTimeout(800);
  await p.click('[data-play="1"][data-mode="quick"]'); await p.waitForTimeout(1500);
  ok(await p.evaluate(()=>map.hasLayer(SATL)),'satellite choice remembered after reload');
  await p.screenshot({path:OUT+'/satellite-quick.png'});
  await p.click('.viewsw [data-v="map"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>!map.hasLayer(SATL) && Object.values(BASEL).every(l=>map.hasLayer(l))),'back to the drawn map');
  await p.click('#endBtn'); await p.waitForTimeout(200); if(await p.isVisible('#mDone')) await p.click('#mDone');

  // ---- feedback ----
  ok(await p.isVisible('#fbBtn'),'feedback button on home');
  await p.click('#fbBtn'); await p.waitForTimeout(200);
  await p.click('#mOk'); ok(/Type something/.test(await p.textContent('#fbErr')),'empty feedback not sent');
  await p.fill('#fbText','Love it. Please add Docklands!');
  await p.screenshot({path:OUT+'/feedback.png'});
  await p.click('#mOk'); await p.waitForTimeout(500);
  ok(/saved and will send/.test(await p.textContent('#toast')),'table missing: feedback kept to send later');
  ok(await p.evaluate(()=>store.get('mst.fb').length)===1,'1 feedback waiting');
  fbStatus=201;
  await p.click('#statsBtn'); await p.click('#statsBack'); await p.waitForTimeout(600);
  ok(await p.evaluate(()=>store.get('mst.fb'))===null,'feedback sent once the table exists');
  const last=fbBodies[fbBodies.length-1];
  ok(last && last.body.message==='Love it. Please add Docklands!' && last.body.name==='Player' && last.body.email==='' && /home/.test(last.body.place) && !('user_id' in last.body),'feedback row fields: '+JSON.stringify(last&&last.body).slice(0,160));
  ok(fbBodies.length===2,'no duplicate sends ('+fbBodies.length+' requests)');
  await p.click('#fbBtn'); await p.fill('#fbText','second'); await p.click('#mOk'); await p.waitForTimeout(500);
  ok(/has been sent/.test(await p.textContent('#toast')),'feedback sent straight away');

  ok(errs.length===0,'no page errors: '+JSON.stringify(errs));
  await b.close();
})();
