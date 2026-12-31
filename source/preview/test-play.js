// plays whole sessions with a mix of right and wrong answers; checks scheduling and that nothing gets stuck
const { chromium, devices } = require('playwright');
(async()=>{const mob=process.argv[2]==='m', stage=+process.argv[3]||0, miss=+process.argv[4]||0, shots=process.argv[5];const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const {defaultBrowserType,...ip}=devices['iPhone 13'];
const c=await b.newContext(mob?{...ip,deviceScaleFactor:1}:{viewport:{width:1000,height:700}});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message+(e.stack||'').slice(0,300)));
await p.route('**fonts.g**',r=>r.abort());await p.addInitScript(()=>{try{if(!localStorage.getItem('street-trainer.lights.v1'))localStorage.setItem('street-trainer.lights.v1',JSON.stringify({v:1,items:{},seen:true}))}catch(e){}});
await p.goto('file://'+require('path').resolve(process.env.PREVIEW||'/tmp/preview.html')+'');await p.waitForFunction(()=>window.__preview&&__preview.view==='home',null,{timeout:20000});
if(stage)await p.evaluate(n=>{Learn.stage(n);__preview.home(0)},stage);
await p.click('#start');let n=0,seen={},log=[];const t0=Date.now();
while(Date.now()-t0<75000){const v=await p.evaluate(()=>({v:__preview.view,k:__preview.Q&&__preview.Q.k,st:__preview.Q&&__preview.Q.stage,d:__preview.Q&&__preview.Q.done,n:__preview.Q&&__preview.Q.it.n,i:__preview.Z.i,L:__preview.Z.steps.length,main:__preview.Q&&__preview.Q.it.main,lm:__preview.Q&&__preview.Q.it.lm}));
 if(v.v!=='play')break;
 const tag=(v.k==='teach'?'teach':v.d?'done':v.st)+(v.main?'M':v.lm?'L':'l');if(shots&&!seen[tag]){seen[tag]=1;await p.evaluate(()=>City.settle());await p.waitForTimeout(150);await p.screenshot({path:`/tmp/${shots}-${tag}.png`});}
 if(v.d){await p.evaluate(()=>{const e=document.getElementById('nx');e&&e.click()});await p.waitForTimeout(60);continue}
 n++;const wrong=Math.random()<miss;log.push(v.k[0]+(wrong?'!':''));
 if(v.k==='teach')await p.click('#got');
 else if(v.st==='type'){await p.fill('#name',wrong?'zzz road':v.n);if(wrong&&n%2)await p.click('#hint');await p.click('#check')}
 else if(v.st==='pick')await p.evaluate(([n,w])=>{const b=[...document.querySelectorAll('[data-i]')];(b.find(x=>(x.textContent===n)!==w)).click()},[v.n,wrong]);
 else if(v.st==='find'){await p.evaluate(()=>City.settle());await p.waitForTimeout(120);
   // tap a real point on the street, clear of any other candidate
   const xy=await p.evaluate(([nm,wrong])=>{const L=City.LMK[nm],r=document.getElementById('panel').getBoundingClientRect(),W=innerWidth,H=innerHeight;const free=q=>q[0]>8&&q[0]<W-8&&q[1]>62&&q[1]<H-8&&!(q[0]>r.left-4&&q[0]<r.right+4&&q[1]>r.top-4);if(L&&!wrong){const q=City.project(...L.l.p,0);return [q[0],q[1]-6]}
     if(wrong){const k=Object.keys(City.LMK).find(k=>k!==nm&&free(City.project(...City.LMK[k].l.p,0)));if(L)return City.project(...City.LMK[k].l.p,0);}
     const s=City.S[wrong?Object.values(City.S).find(s=>s.n!==nm&&s.m===City.S[nm].m&&s.pts.some(p=>free(City.project(...p,0)))).n:nm];let best=null,bd=-1;for(const l of s.lines)for(let i=1;i<l.length;i++)for(let k=.1;k<1;k+=.2){const g=[l[i-1][0]+(l[i][0]-l[i-1][0])*k,l[i-1][1]+(l[i][1]-l[i-1][1])*k],q=City.project(...g,0);if(!free(q))continue;let d=1e9;for(const o in City.S)if(o!==s.n&&City.S[o].m===s.m)for(const z of City.S[o].pts)d=Math.min(d,Math.hypot(z[0]-g[0],z[1]-g[1]));if(d>bd){bd=d;best=q}}return best},[v.n,wrong]);
   if(!xy){er.push('off screen '+v.n);await p.evaluate(()=>__preview.next());continue}
   if(mob)await p.touchscreen.tap(xy[0],xy[1]);else await p.mouse.click(xy[0],xy[1]);await p.waitForTimeout(80);
   const e=await p.evaluate(()=>{const b=document.getElementById('this');if(b&&!b.disabled){b.click();return 1}return document.getElementById('nx')?1:0});if(!e){er.push('tap missed '+v.n+' '+xy);await p.evaluate(()=>__preview.next())}
   else if(!wrong&&await p.evaluate(()=>!!document.querySelector('.res.i')))er.push('right tap marked wrong: '+v.n)}
}
await p.waitForTimeout(3500);await p.evaluate(()=>City.settle());if(shots)await p.screenshot({path:`/tmp/${shots}-end.png`});
console.log(process.argv.slice(2).join(' '),'|',((Date.now()-t0)/1000|0)+'s',log.join(' '),'|',await p.evaluate(()=>JSON.stringify({view:__preview.view,h:document.querySelector('#panel h1,#panel h2').textContent,xp:Learn.P.xp,streak:Learn.streakNow(),lit:Learn.litCount(),due:Learn.dueList().length,new:__preview.Z.lit.map(i=>[i,Learn.P.items[i].b,Learn.P.items[i].due-Learn.today()])})),'|',er.join('\n')||'ok');await b.close()})()
