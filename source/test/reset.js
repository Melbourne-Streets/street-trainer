// Test of "Forgot your password?" and the links emailed by Supabase Auth (reset + sign-up confirmation).
// Supabase is faked inside the browser (page.route), so this needs no backend.
// usage: node reset.js <site url, e.g. http://127.0.0.1:8080/> <screenshot dir> [mobile]
const { chromium, devices } = require('playwright');
const SITE=process.argv[2], OUT=process.argv[3], mobile=process.argv[4]==='mobile';
function ok(c,msg){ console.log((c?'PASS ':'FAIL ')+msg); if(!c) process.exitCode=1; }

// ---- fake Supabase Auth ----
const users={'ann@example.com':{id:'11111111-1111-4111-8111-111111111111',email:'ann@example.com',password:'oldpass1',user_metadata:{name:'Ann'}},
             'bob@example.com':{id:'22222222-2222-4222-8222-222222222222',email:'bob@example.com',password:'bobpass1',user_metadata:{name:'Bob'}}};
const tokens=new Map(), refresh=new Map(), log=[];
let n=0;
function sess(u,ttl){ const at='eyJtok'+(++n), rt='rt'+n; tokens.set(at,u.email); refresh.set(rt,u.email);
  const now=Math.floor(Date.now()/1000); return {access_token:at,refresh_token:rt,expires_in:ttl||3600,expires_at:now+(ttl||3600),token_type:'bearer',user:pub(u)}; }
function pub(u){ return {id:u.id,email:u.email,aud:'authenticated',role:'authenticated',user_metadata:u.user_metadata}; }
async function fake(route){
  const req=route.request(), url=new URL(req.url()), p=url.pathname, m=req.method();
  const json=(s,b)=>route.fulfill({status:s,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:b==null?'':JSON.stringify(b)});
  const body=req.postData()?JSON.parse(req.postData()):{};
  const tok=(req.headers()['authorization']||'').replace(/^Bearer /,'');
  log.push({m,p,q:url.search,body});
  if(m==='OPTIONS') return json(200,null);
  if(p==='/auth/v1/recover'){
    if(body.email==='slow@example.com') return json(429,{code:429,error_code:'over_email_send_rate_limit',msg:'For security purposes, you can only request this after 42 seconds.'});
    if(body.email==='smtp@example.com') return json(500,{code:500,error_code:'unexpected_failure',msg:'Error sending recovery email'});
    return json(200,{});
  }
  if(p==='/auth/v1/user'){
    const e=tokens.get(tok); if(!e) return json(401,{code:401,error_code:'bad_jwt',msg:'invalid JWT: unable to parse or verify signature, token has invalid claims: token is expired'});
    const u=users[e];
    if(m==='GET') return json(200,pub(u));
    if(m==='PUT'){ if(body.password===u.password) return json(422,{code:422,error_code:'same_password',msg:'New password should be different from the old password.'});
      u.password=body.password; return json(200,pub(u)); }
  }
  if(p==='/auth/v1/token'){
    const gt=url.searchParams.get('grant_type');
    if(gt==='password'){ const u=users[body.email]; if(!u||u.password!==body.password) return json(400,{code:400,error_code:'invalid_credentials',msg:'Invalid login credentials'}); return json(200,sess(u)); }
    if(gt==='refresh_token'){ const e=refresh.get(body.refresh_token); if(!e) return json(400,{code:400,error_code:'refresh_token_not_found',msg:'Invalid Refresh Token: Refresh Token Not Found'}); refresh.delete(body.refresh_token); return json(200,sess(users[e])); }
  }
  if(p==='/auth/v1/logout') return route.fulfill({status:204,headers:{'access-control-allow-origin':'*'}});
  if(p.startsWith('/rest/v1/')) return m==='GET' ? json(200,[]) : json(201,null);
  return json(404,{msg:'no route '+p});
}
function linkHash(type,u,ttl){ const s=sess(u,ttl); return `#access_token=${s.access_token}&expires_at=${s.expires_at}&expires_in=${s.expires_in}&refresh_token=${s.refresh_token}&token_type=bearer&type=${type}`; }

(async()=>{
  const b=await chromium.launch();
  const opts=mobile?{...devices['iPhone 13']}:{viewport:{width:1280,height:800}};
  const errs=[];
  async function fresh(){ const ctx=await b.newContext(opts); await ctx.addInitScript(()=>{ try{ localStorage.setItem('mst.accounts','1'); }catch(e){} }); await ctx.route(/\/(auth|rest)\/v1\//,fake);
    // SITE_DIR=<repo folder>: serve the site from disk at the SITE address (no local web server needed)
    if(process.env.SITE_DIR) await ctx.route(u=>u.href.startsWith(SITE), r=>{ const fs=require('fs'), path=require('path'); let f=new URL(r.request().url()).pathname.slice(new URL(SITE).pathname.length)||'index.html'; const fp=path.join(process.env.SITE_DIR,f);
      if(!fs.existsSync(fp)) return r.fulfill({status:404,body:''}); r.fulfill({status:200, body:fs.readFileSync(fp), contentType:{'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'}[path.extname(fp)]||'application/octet-stream'}); });
    const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
    p.on('console',m=>{ if(m.type()==='error' && !/Failed to load resource|ERR_|net::/.test(m.text())) errs.push(m.text()); }); return p; }
  const vis=(p,s)=>p.isVisible(s), txt=(p,s)=>p.textContent(s);
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));

  // ---------- asking for a reset email ----------
  let p=await fresh(); await p.goto(SITE); await p.waitForTimeout(600);
  ok(await vis(p,'#forgotBtn') && !(await vis(p,'#backBtn')),'login screen shows "Forgot your password?"');
  await p.click('#tabSignup'); ok(!(await vis(p,'#forgotBtn')),'forgot link hidden on Create account'); await p.click('#tabLogin');
  await p.fill('#authEmail','ann@example.com'); await p.click('#forgotBtn');
  ok(!(await vis(p,'#authTabs')) && !(await vis(p,'#passField')) && await vis(p,'#emailField') && await vis(p,'#authIntro'),'forgot mode: just the email box and an explanation');
  ok((await txt(p,'#authGo'))==='Email me a reset link','button says "Email me a reset link"');
  ok((await p.inputValue('#authEmail'))==='ann@example.com','typed email carried over');
  await p.screenshot({path:OUT+'/forgot.png'});
  await p.fill('#authEmail',''); await p.click('#authGo'); ok(/email/i.test(await txt(p,'#authErr')),'empty email asks for email');
  log.length=0; await p.fill('#authEmail','ann@example.com'); await p.press('#authEmail','Enter'); await p.waitForTimeout(400);
  const rec=log.find(x=>x.p==='/auth/v1/recover');
  ok(rec && rec.body.email==='ann@example.com','reset request sent for the email');
  ok(rec && new URLSearchParams(rec.q).get('redirect_to')===SITE.replace(/[?#].*$/,''),'reset link returns to this page: '+(rec&&rec.q));
  ok(/emailed it a link/.test(await txt(p,'#authErr')) && (await p.getAttribute('#authErr','class'))==='okmsg','success message shown');
  await p.screenshot({path:OUT+'/forgot-sent.png'});
  await p.fill('#authEmail','slow@example.com'); await p.click('#authGo'); await p.waitForTimeout(300);
  ok(/42 seconds/.test(await txt(p,'#authErr')),'rate limit explained: '+await txt(p,'#authErr'));
  await p.fill('#authEmail','smtp@example.com'); await p.click('#authGo'); await p.waitForTimeout(300);
  ok(/couldn't send the email/.test(await txt(p,'#authErr')),'email-sending failure explained');
  await p.click('#backBtn');
  ok(await vis(p,'#authTabs') && await vis(p,'#passField') && await vis(p,'#forgotBtn') && (await txt(p,'#authGo'))==='Log in','back to log in restores the login form');
  // sign-up also asks for the confirmation link to come back here
  log.length=0; await p.click('#tabSignup'); await p.fill('#authName','Cat'); await p.fill('#authEmail','cat@example.com'); await p.fill('#authPass','catpass1'); await p.click('#authGo'); await p.waitForTimeout(300);
  const su=log.find(x=>x.p==='/auth/v1/signup'); ok(su && new URLSearchParams(su.q).get('redirect_to')===SITE.replace(/[?#].*$/,''),'sign-up confirmation link returns to this page');
  await p.context().close();

  // ---------- following the reset link ----------
  p=await fresh(); await p.goto(SITE+linkHash('recovery',users['ann@example.com'])); await p.waitForTimeout(700);
  ok(await vis(p,'#authScreen') && await vis(p,'#pass2Field') && !(await vis(p,'#emailField')) && !(await vis(p,'#guestArea')),'reset link opens "choose a new password"');
  ok(/ann@example\.com/.test(await txt(p,'#authIntro')),'shows whose password is being changed');
  ok(!(await p.evaluate(()=>location.hash)) && !/access_token/.test(p.url()),'sign-in removed from the address bar');
  ok(await p.evaluate(()=>localStorage.getItem('mst.auth'))===null,'not logged in until the new password is saved');
  await p.screenshot({path:OUT+'/newpass.png'});
  await p.fill('#authPass','abc'); await p.fill('#authPass2','abc'); await p.click('#authGo'); ok(/6/.test(await txt(p,'#authErr')),'short new password rejected');
  await p.fill('#authPass','newpass1'); await p.fill('#authPass2','newpass2'); await p.click('#authGo'); ok(/don't match/.test(await txt(p,'#authErr')),'mismatched passwords rejected');
  await p.fill('#authPass','oldpass1'); await p.fill('#authPass2','oldpass1'); await p.click('#authGo'); await p.waitForTimeout(300); ok(/current password/.test(await txt(p,'#authErr')),'same-as-old password explained');
  await p.fill('#authPass','newpass1'); await p.fill('#authPass2','newpass1'); await p.press('#authPass2','Enter'); await p.waitForTimeout(800);
  ok(users['ann@example.com'].password==='newpass1','password changed on the server');
  ok(await vis(p,'#homeScreen') && (await txt(p,'#homeName'))==='Ann','logged in to the home screen afterwards');
  ok(/Password changed/.test(await txt(p,'#toast')),'confirmation toast shown');
  await p.screenshot({path:OUT+'/after-reset.png'});
  await p.reload(); await p.waitForTimeout(700); ok(await vis(p,'#homeScreen'),'still logged in after reload');
  await p.click('#logoutBtn'); await p.waitForTimeout(400);
  ok(await vis(p,'#forgotBtn') && (await txt(p,'#authGo'))==='Log in','after log out: normal login form');
  await p.fill('#authEmail','ann@example.com'); await p.fill('#authPass','oldpass1'); await p.click('#authGo'); await p.waitForTimeout(400); ok(/don't match/.test(await txt(p,'#authErr')),'old password no longer works');
  await p.fill('#authPass','newpass1'); await p.click('#authGo'); await p.waitForTimeout(700); ok(await vis(p,'#homeScreen'),'new password works');
  await p.context().close();

  // ---------- expired / used / bad links ----------
  p=await fresh(); await p.goto(SITE+'#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'); await p.waitForTimeout(600);
  ok(await vis(p,'#authBanner') && /expired/.test(await txt(p,'#authBanner')),'expired link explained');
  ok(!(await p.evaluate(()=>location.hash)),'error removed from the address bar');
  await p.screenshot({path:OUT+'/expired.png'});
  await p.goto(SITE+'?error=access_denied&error_code=otp_expired&error_description=x'); await p.waitForTimeout(600);
  ok(/expired/.test(await txt(p,'#authBanner')) && !/error/.test(p.url()),'expired link (query style) explained and cleaned up');
  await p.goto('about:blank');
  await p.goto(SITE+'#access_token=eyJbogus&refresh_token=x&expires_in=3600&type=recovery'); await p.waitForTimeout(600);
  ok(/expired/.test(await txt(p,'#authBanner')) && !(await vis(p,'#pass2Field')),'unusable reset link explained');
  await p.context().close();

  // reset link whose sign-in has run out by the time the password is saved
  p=await fresh(); const h=linkHash('recovery',users['bob@example.com']); await p.goto(SITE+h); await p.waitForTimeout(600);
  tokens.clear(); refresh.clear();
  await p.fill('#authPass','bobnew11'); await p.fill('#authPass2','bobnew11'); await p.click('#authGo'); await p.waitForTimeout(500);
  ok(await vis(p,'#emailField') && (await txt(p,'#authGo'))==='Email me a reset link' && /expired/.test(await txt(p,'#authBanner')),'stale reset sign-in sends you to ask for a new link');
  ok(users['bob@example.com'].password==='bobpass1','password not changed');
  await p.context().close();

  // reset page left open over an hour: the sign-in is renewed first
  p=await fresh(); await p.goto(SITE+linkHash('recovery',users['bob@example.com'],30)); await p.waitForTimeout(600);
  log.length=0; await p.fill('#authPass','bobnew11'); await p.fill('#authPass2','bobnew11'); await p.click('#authGo'); await p.waitForTimeout(800);
  ok(log.some(x=>x.p==='/auth/v1/token') && users['bob@example.com'].password==='bobnew11' && await vis(p,'#homeScreen'),'nearly-expired reset sign-in is renewed, then the password saves');
  await p.context().close();

  // cancel on the new-password screen
  p=await fresh(); await p.goto(SITE+linkHash('recovery',users['ann@example.com'])); await p.waitForTimeout(600);
  await p.click('#backBtn'); await p.waitForTimeout(300);
  ok(await vis(p,'#authTabs') && await vis(p,'#guestArea') && !(await vis(p,'#pass2Field')),'cancel returns to the login screen');
  await p.reload(); await p.waitForTimeout(600); ok(!(await vis(p,'#pass2Field')) && await vis(p,'#authTabs'),'reload after cancel does not reopen the reset');
  await p.context().close();

  // someone else already logged in on this device, then follows a reset link and cancels: back to their account
  p=await fresh(); await p.goto(SITE); await p.waitForTimeout(500);
  await p.fill('#authEmail','ann@example.com'); await p.fill('#authPass','newpass1'); await p.click('#authGo'); await p.waitForTimeout(700);
  await p.goto(SITE+linkHash('recovery',users['bob@example.com'])); await p.waitForTimeout(700);
  ok(/bob@example\.com/.test(await txt(p,'#authIntro')),'reset link wins over an existing log in');
  await p.click('#backBtn'); await p.waitForTimeout(600);
  ok(await vis(p,'#homeScreen') && (await txt(p,'#homeWho'))==='ann@example.com','cancel goes back to the account already logged in');
  await p.context().close();

  // ---------- sign-up confirmation link ----------
  p=await fresh(); await p.goto(SITE+linkHash('signup',users['bob@example.com'])); await p.waitForTimeout(800);
  ok(await vis(p,'#homeScreen') && (await txt(p,'#homeName'))==='Bob','confirmation link logs straight in');
  ok(/Email confirmed/.test(await txt(p,'#toast')),'confirmation toast');
  ok(!(await p.evaluate(()=>location.hash)),'confirmation sign-in removed from the address bar');
  await p.context().close();

  ok(errs.length===0,'no page errors '+JSON.stringify(errs));
  await b.close();
})().catch(e=>{ console.error(e); process.exit(1); });
