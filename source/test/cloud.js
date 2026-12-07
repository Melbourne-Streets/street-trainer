// End-to-end test of accounts + cloud history against a Supabase-compatible backend.
// usage: node cloud.js <site url> <gateway url> <screenshot dir> [mobile]
const { chromium, devices } = require('playwright');
const SITE=process.argv[2], GW=process.argv[3], OUT=process.argv[4], mobile=process.argv[5]==='mobile';
function ok(c,msg){ console.log((c?'PASS ':'FAIL ')+msg); if(!c) process.exitCode=1; }
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ctl=q=>fetch(GW+'/__test/?'+q).then(r=>r.json());
const RUN=Date.now().toString(36);
(async()=>{
  const b=await chromium.launch();
  const opts=mobile? {...devices['iPhone 13'], acceptDownloads:true} : {viewport:{width:1280,height:800}, acceptDownloads:true};
  const errs=[];
  async function page(ctx){ const c=ctx||await b.newContext(opts); await c.addInitScript(()=>{ try{ localStorage.setItem('mst.accounts','1'); }catch(e){} }); const p=await c.newPage();
    p.on('pageerror',e=>errs.push(e.message));
    p.on('console',m=>{ if(m.type()==='error' && !/Failed to load resource|ERR_|net::/.test(m.text())) errs.push(m.text()); });
    return p; }
  const tap=async(p,x,y)=>{ if(mobile) await p.touchscreen.tap(x,y); else await p.mouse.click(x,y); };
  async function tapStreet(p,name){
    const pt=await p.evaluate(nm=>{
      const s=G.L.byName[nm][0]; let best=null,bl=0; for(const l of s.lines){ if(l.length>bl){bl=l.length;best=l;} }
      const i=Math.max(1,Math.floor(best.length/2)); const a=best[i-1], c=best[i]; const ll=[(a[0]+c[0])/2,(a[1]+c[1])/2];
      map.setView(ll, Math.max(map.getZoom(),16), {animate:false});
      const cp=map.latLngToContainerPoint(ll); const r=map.getContainer().getBoundingClientRect(); return {x:r.left+cp.x, y:r.top+cp.y};
    }, name);
    await p.waitForTimeout(250); await tap(p,pt.x,pt.y); await p.waitForTimeout(300);
    return p.evaluate(()=>G.q&&G.q.key);
  }
  async function answerTyped(p,street,typed){ await tapStreet(p,street); await p.fill('#ansIn',typed); await p.click('#checkBtn'); await p.waitForTimeout(250); await p.click('#nextBtn'); }
  async function signup(p,name,email,pass){ await p.click('#tabSignup'); await p.fill('#authName',name); await p.fill('#authEmail',email); await p.fill('#authPass',pass); await p.click('#authGo'); await p.waitForTimeout(900); }
  async function login(p,email,pass){ await p.click('#tabLogin'); await p.fill('#authEmail',email); await p.fill('#authPass',pass); await p.click('#authGo'); await p.waitForTimeout(900); }
  const syncText=p=>p.textContent('#syncNote');
  const token=p=>p.evaluate(()=>AUTH&&AUTH.access_token);
  async function server(p,table){ const t=await token(p); const key=await p.evaluate(()=>ANON);
    const r=await fetch(`${GW}/rest/v1/${table}?select=*`,{headers:{apikey:key,Authorization:'Bearer '+t}}); return r.json(); }
  const E1=`one.${RUN}@example.com`, E2=`two.${RUN}@example.com`;

  // ---------- sign up + play ----------
  const p=await page(); await p.goto(SITE); await p.waitForTimeout(700);
  ok(await p.isVisible('#authScreen') && await p.isVisible('#authCard') && await p.isVisible('#guestBtn'),'sign-in screen first, with account and guest options');
  await p.screenshot({path:OUT+'/signin.png'});
  await p.click('#authGo'); ok(/email/i.test(await p.textContent('#authErr')),'empty login asks for email');
  await p.fill('#authEmail',E1); await p.click('#authGo'); ok(/password/i.test(await p.textContent('#authErr')),'missing password asks for password');
  await p.click('#tabSignup'); await p.fill('#authEmail',E1); await p.fill('#authPass','secret1'); await p.click('#authGo');
  ok(/name/i.test(await p.textContent('#authErr')),'sign up needs a name');
  await p.fill('#authName','Tess'); await p.fill('#authPass','abc'); await p.click('#authGo'); ok(/6/.test(await p.textContent('#authErr')),'short password rejected');
  await signup(p,'Tess',E1,'secret1');
  ok(await p.isVisible('#homeScreen'),'signed up -> home');
  ok((await p.textContent('#homeName'))==='Tess' && (await p.textContent('#homeWho'))===E1,'home shows name and email');
  ok(/All progress saved/.test(await syncText(p)),'sync note says saved: '+await syncText(p));
  await p.screenshot({path:OUT+'/home.png', fullPage:true});
  await p.click('[data-play="1"][data-mode="free"]'); await p.waitForTimeout(1300);
  await answerTyped(p,'Collins Street','collins st');
  await tapStreet(p,'Bourke Street'); await p.fill('#ansIn','lonsdale'); await p.click('#checkBtn'); await p.waitForTimeout(250); await p.click('#idkBtn'); await p.waitForTimeout(150);
  const i=await p.$$eval('.answers .ans',bs=>bs.findIndex(b=>b.textContent.slice(1)==='Bourke Street')); await p.click(`.answers .ans >> nth=${i}`); await p.waitForTimeout(250);
  ok(await p.isVisible('.result.warn'),'MC right = needs practice'); await p.click('#nextBtn');
  await tapStreet(p,'Spencer Street'); await p.click('#idkBtn'); await p.waitForTimeout(150); await p.click('#idkBtn'); await p.waitForTimeout(150);
  const wrong=await p.$$eval('.answers .ans',bs=>bs.map(b=>b.textContent.slice(1)).find(t=>t!=='Spencer Street'));
  const wi=await p.$$eval('.answers .ans',(bs,w)=>bs.findIndex(b=>b.textContent.slice(1)===w),wrong); await p.click(`.answers .ans >> nth=${wi}`); await p.waitForTimeout(300);
  await p.click('#nextBtn');
  await p.waitForTimeout(800);
  let A=await server(p,'attempts'), S=await server(p,'sessions');
  ok(A.length===3,'3 answers uploaded: '+A.length);
  ok(A.map(a=>a.key+':'+a.res).sort().join()==='Bourke Street:p,Collins Street:c,Spencer Street:i','uploaded results match: '+A.map(a=>a.key+':'+a.res).join());
  ok(S.length===1 && S[0].c===1 && S[0].p===1 && S[0].i===1 && S[0].mode==='free' && S[0].lvl===1,'session uploaded with score 1/1/1');
  await p.click('#endBtn'); await p.waitForTimeout(200); await p.click('#mDone');
  ok((await p.textContent('#levelCards')).includes('1 correct'),'home reflects results');

  // ---------- second device sees the same history ----------
  const p2=await page(); await p2.goto(SITE); await p2.waitForTimeout(500);
  await login(p2,E1,'wrongpass'); ok(/don't match/.test(await p2.textContent('#authErr')),'wrong password: friendly error');
  await login(p2,' '+E1.toUpperCase()+' ','secret1');
  ok(await p2.isVisible('#homeScreen'),'login on second device (email case/spaces ignored)');
  const t2=await p2.textContent('#levelCards'); ok(t2.includes('1 correct') && t2.includes('1 needs practice') && t2.includes('1 incorrect'),'second device shows same level 1 history');
  await p2.click('#statsBtn'); await p2.click('[data-t="h"]'); ok((await p2.$$eval('#statsBody tbody tr',r=>r.length))===1,'second device shows the session');
  await p2.click('#statsBack');
  // practice on device 2 should start with the incorrect street from device 1
  await p2.click('[data-play="1"][data-mode="practice"]'); await p2.waitForTimeout(1300);
  ok(await p2.evaluate(()=>G.q.key)==='Spencer Street','practice on device 2 starts with street missed on device 1');
  await p2.click('#endBtn'); await p2.waitForTimeout(200);
  if(await p2.isVisible('#mDone')) await p2.click('#mDone');

  // ---------- duplicate sign up, other user is independent ----------
  const p3=await page(); await p3.goto(SITE); await p3.waitForTimeout(400);
  await signup(p3,'Dup',E1,'secret1'); ok(/already an account/.test(await p3.textContent('#authErr')),'duplicate email: friendly error');
  await signup(p3,'Ollie',E2,'secret2'); ok(await p3.isVisible('#homeScreen'),'second user signs up');
  const t3=await p3.textContent('#levelCards'); ok(t3.includes('0 correct') && t3.includes('18 not tried'),'second user has independent empty history');
  ok((await server(p3,'attempts')).length===0,'second user cannot see first user rows');

  // ---------- offline: answers wait on the device, then upload ----------
  await p.click('[data-play="1"][data-mode="free"]'); await p.waitForTimeout(1200);
  await ctl('down=true');
  await answerTyped(p,'Queen Street','queen');
  await p.waitForTimeout(600);
  ok(await p.evaluate(()=>pending())===2,'offline answer queued (answer + session)');
  ok((await p.textContent('#scC'))==='1','game keeps working offline');
  await p.click('#endBtn'); await p.waitForTimeout(200); await p.click('#mDone');
  ok(/Can't reach the server/.test(await syncText(p)),'sync note explains offline: '+await syncText(p));
  await p.screenshot({path:OUT+'/offline.png', fullPage:true});
  await p.reload(); await p.waitForTimeout(1200);
  ok(await p.isVisible('#homeScreen') && (await p.textContent('#levelCards')).includes('2 correct'),'reload while offline keeps cached + queued history');
  await ctl('down=false');
  await p.evaluate(()=>window.dispatchEvent(new Event('online'))); await p.waitForTimeout(1500);
  ok(await p.evaluate(()=>pending())===0,'queue empties when back online');
  ok(/All progress saved/.test(await syncText(p)),'sync note back to saved');
  A=await server(p,'attempts'); S=await server(p,'sessions');
  ok(A.length===4 && S.length===2,'offline answer reached the account: '+A.length+'/'+S.length);

  // ---------- server hiccup is retried, nothing doubled ----------
  await ctl('failRest=1');
  await p.click('[data-play="1"][data-mode="free"]'); await p.waitForTimeout(1200);
  await answerTyped(p,'King Street','king');
  await p.waitForTimeout(5500);
  A=await server(p,'attempts'); ok(A.length===5 && new Set(A.map(a=>a.cid)).size===5,'failed upload retried once, no duplicates: '+A.length);
  await p.click('#endBtn'); await p.waitForTimeout(200); await p.click('#mDone');

  // ---------- expiring sign-in is refreshed silently ----------
  await ctl('ttl=70');   // tokens refresh 60 s before expiry, so a 70 s token needs refreshing after ~10 s
  const p4=await page(); await p4.goto(SITE); await p4.waitForTimeout(400); await login(p4,E2,'secret2');
  const tok1=await token(p4); await p4.waitForTimeout(11000);
  await p4.click('[data-play="1"][data-mode="free"]'); await p4.waitForTimeout(1200);
  await answerTyped(p4,'Swanston Street','swanston'); await p4.waitForTimeout(1200);
  ok((await token(p4))!==tok1 && await p4.evaluate(()=>pending())===0,'expired token refreshed and answer uploaded');
  await ctl('ttl=3600');
  // second tab of the same browser picks up the refreshed token instead of reusing the old one
  const p4b=await p4.context().newPage(); await p4b.goto(SITE); await p4b.waitForTimeout(1500);
  ok(await p4b.isVisible('#homeScreen') && (await p4b.textContent('#levelCards')).includes('1 correct'),'new tab stays logged in with synced history');

  // ---------- revoked sign-in: answers kept, banner shown, upload after re-login ----------
  await ctl('revokeAll=1'); await ctl('ttl=3600');
  await p4.evaluate(()=>{ AUTH.expires_at=0; });   // force a refresh on next upload
  await answerTyped(p4,'Russell Street','russell'); await p4.waitForTimeout(1200);
  await p4.click('#endBtn'); await p4.waitForTimeout(200); await p4.click('#mDone');
  ok(await p4.isVisible('#homeBanner') && /run out/.test(await p4.textContent('#homeBanner')),'signed-out banner shown');
  ok(await p4.evaluate(()=>pending())>0,'answer kept on device while signed out');
  await p4.screenshot({path:OUT+'/signed-out.png', fullPage:true});
  await p4.click('#reloginBtn'); ok((await p4.inputValue('#authEmail'))===E2,'re-login form keeps the email');
  await p4.fill('#authPass','secret2'); await p4.click('#authGo'); await p4.waitForTimeout(1500);
  ok(await p4.evaluate(()=>pending())===0,'queued answer uploaded after logging back in');
  const u2=await server(p4,'attempts'); ok(u2.length===2 && u2.some(a=>a.key==='Russell Street'),'user 2 has both answers on the server: '+u2.map(a=>a.key).join());

  // ---------- import (old single-file export format, no ids) ----------
  const fs=require('fs'); const oldFile=OUT+'/old-export.json';
  fs.writeFileSync(oldFile, JSON.stringify({app:"melbourne-street-trainer",v:1,exported:Date.now(),profile:{name:"Old",created:1},data:{
    attempts:[[1700000000000,1,"s","Flinders Street","c","flinders"],[1700000001000,1,"s","Spring Street","i","x"],[1700000002000,2,"l","Flinders Street Station","p",""],["bad"]],
    sessions:[{id:"oldsess1",lvl:1,mode:"free",start:1700000000000,end:1700000002000,c:1,p:1,i:1},{id:"bad"}]}}));
  await p4.setInputFiles('#importFile', oldFile); await p4.waitForTimeout(1500);
  ok(/Added 3 answers and 1 session/.test(await p4.textContent('#toast')),'import adds valid rows only: '+await p4.textContent('#toast'));
  ok((await server(p4,'attempts')).length===5 && (await server(p4,'sessions')).length===2,'imported rows uploaded: '+(await server(p4,'attempts')).length);
  await p4.waitForTimeout(3600);
  await p4.setInputFiles('#importFile', oldFile); await p4.waitForTimeout(800);
  ok(/Nothing new/.test(await p4.textContent('#toast')),'re-import is a no-op');
  ok((await server(p4,'attempts')).length===5,'no duplicates after re-import');
  if(!mobile){
    const [dl]=await Promise.all([p4.waitForEvent('download'), p4.click('#exportBtn')]); const path=OUT+'/export.json'; await dl.saveAs(path);
    const j=JSON.parse(fs.readFileSync(path,'utf8')); ok(j.v===2 && j.data.attempts.length===5 && j.data.attempts.every(a=>typeof a[6]==='string'),'export has all answers with ids');
    // round trip: import own export into user 1 -> adds 5
    const before1=(await server(p,'attempts')).length;
    await p.setInputFiles('#importFile', path); await p.waitForTimeout(1500);
    ok((await server(p,'attempts')).length===before1+5,'export from one account imports into another');
  }

  // ---------- reset history ----------
  await p4.click('#statsBtn'); await p4.click('#resetBtn'); await p4.click('#mOk'); await p4.waitForTimeout(1200);
  ok((await server(p4,'attempts')).length===0 && (await server(p4,'sessions')).length===0,'reset deletes account history');
  ok((await server(p,'attempts')).length>0,'reset does not touch other users');
  await p4.click('#statsBack'); ok((await p4.textContent('#levelCards')).includes('18 not tried'),'home shows empty after reset');

  // ---------- log out ----------
  await p4.click('#logoutBtn'); await p4.waitForTimeout(500);
  ok(await p4.isVisible('#authScreen'),'log out -> sign-in screen');
  const ls=await p4.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mst.')));
  ok(ls.length===0,'log out leaves no history or sign-in on the device: '+ls.join());
  await p4.reload(); await p4.waitForTimeout(600); ok(await p4.isVisible('#authScreen'),'still logged out after reload');

  // ---------- guest ----------
  const g=await page(); await g.goto(SITE); await g.waitForTimeout(400);
  const before=(await ctl('')).restCalls;
  await g.click('#guestBtn'); ok(await g.isVisible('#homeScreen') && /Guest/.test(await g.textContent('#syncNote')),'guest mode');
  await g.click('[data-play="1"][data-mode="free"]'); await g.waitForTimeout(1200);
  await answerTyped(g,'Collins Street','collins'); await g.click('#endBtn'); await g.waitForTimeout(200); await g.click('#mDone');
  await g.reload(); await g.waitForTimeout(900);
  ok(await g.isVisible('#homeScreen') && (await g.textContent('#levelCards')).includes('1 correct'),'guest history survives reload');
  ok((await ctl('')).restCalls===before,'guest never talks to the database');
  await g.click('#logoutBtn'); ok(await g.isVisible('#authScreen'),'guest "Log in" goes to sign-in');

  // ---------- big history pages correctly ----------
  const uid=await p.evaluate(()=>CUR.id); const have1=(await server(p,'attempts')).length;
  require('child_process').execSync(`psql -q -h /tmp -p 54322 -U postgres -c "insert into public.attempts(user_id,cid,t,lvl,kind,key,res,typed) select '${uid}', 'bulk'||g, 1600000000000+g, 1, 's', 'Collins Street', 'c', '' from generate_series(1,2600) g"`);
  const p5=await page(); await p5.goto(SITE); await p5.waitForTimeout(300); await login(p5,E1,'secret1'); await p5.waitForTimeout(1500);
  const n5=await p5.evaluate(()=>PD.attempts.length); ok(n5===have1+2600,'2,600+ answers all downloaded across pages: '+n5+' of '+(have1+2600));
  await p5.click('#statsBtn'); const row=await p5.$$eval('#statsBody tbody tr',r=>r.map(x=>x.textContent).find(t=>t.startsWith('Collins Street'))); ok(/Correct/.test(row||''),'stats use latest answer: '+row);

  ok(errs.length===0,'no page errors: '+JSON.stringify(errs));
  await b.close();
})().catch(e=>{ console.log('FAIL crashed', e); process.exitCode=1; });
