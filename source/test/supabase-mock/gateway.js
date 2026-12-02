// Test stand-in for a Supabase project: mimics GoTrue's endpoints and error shapes,
// forwards /rest/v1 to a real PostgREST over a real Postgres (with the real RLS policies).
const http=require('http'), crypto=require('crypto'), {Pool}=require('pg'), fs=require('fs'), path=require('path');
const SECRET='super-secret-jwt-token-with-at-least-32-characters-long';
const pool=new Pool({connectionString:'postgres://postgres@127.0.0.1:54322/postgres'});
const b64=x=>Buffer.from(typeof x==='string'?x:JSON.stringify(x)).toString('base64url');
function jwt(p){ const h=b64({alg:'HS256',typ:'JWT'}), b=b64(p); return h+'.'+b+'.'+crypto.createHmac('sha256',SECRET).update(h+'.'+b).digest('base64url'); }
const ANON=jwt({role:'anon',iss:'supabase',iat:1700000000,exp:2000000000});
fs.writeFileSync(path.join(__dirname,'anon.key'),ANON);
const ST={ttl:3600, failRest:0, down:false, refresh:new Map(), restCalls:0, authCalls:0, confirm:false};
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,PATCH,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers':'apikey,authorization,content-type,prefer,range,range-unit,x-client-info,accept-profile,content-profile',
  'Access-Control-Expose-Headers':'content-range,content-location'};
function send(res,code,obj,extra){ res.writeHead(code,Object.assign({'Content-Type':'application/json'},CORS,extra||{})); res.end(obj==null?'':JSON.stringify(obj)); }
const err=(res,code,ec,msg)=>send(res,code,{code,error_code:ec,msg});
function hash(pw,salt){ return crypto.scryptSync(pw,salt,32).toString('hex'); }
async function session(u){
  const now=Math.floor(Date.now()/1000), rt=crypto.randomBytes(12).toString('hex');
  ST.refresh.set(rt,{uid:u.id,used:false});
  const user={id:u.id,aud:'authenticated',role:'authenticated',email:u.email,user_metadata:u.raw_user_meta_data||{}};
  return {access_token:jwt({sub:u.id,role:'authenticated',aud:'authenticated',email:u.email,exp:now+ST.ttl,iat:now,user_metadata:user.user_metadata}),
    token_type:'bearer',expires_in:ST.ttl,expires_at:now+ST.ttl,refresh_token:rt,user};
}
function body(req){ return new Promise(r=>{ let d=''; req.on('data',c=>d+=c); req.on('end',()=>r(d)); }); }
http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://x');
  if(req.method==='OPTIONS') return send(res,200,null);
  if(u.pathname.startsWith('/__test/')){ // test controls
    if(u.searchParams.has('revokeAll')){ ST.refresh.clear(); return send(res,200,{revoked:true}); }
    for(const [k,v] of u.searchParams) ST[k]= v==='true'?true: v==='false'?false: isNaN(+v)?v:+v;
    return send(res,200,{ttl:ST.ttl,failRest:ST.failRest,down:ST.down,restCalls:ST.restCalls,authCalls:ST.authCalls,confirm:ST.confirm});
  }
  if(ST.down){ req.socket.destroy(); return; }
  const PUB='sb_publishable_TESTKEY_abcdefghijklmnopqrstuvwxyz';
  if(req.headers.authorization && !/^Bearer eyJ/.test(req.headers.authorization)) return send(res,401,{message:'Invalid JWT in Authorization header'});
  if(req.headers.apikey!==ANON && req.headers.apikey!==PUB) return send(res,401,{message:'Invalid API key',hint:'Double check your Supabase `anon` or `service_role` API key.'});
  const raw=await body(req);
  try{
    if(u.pathname.startsWith('/auth/v1/')){
      ST.authCalls++;
      const j=raw?JSON.parse(raw):{}; const p=u.pathname.slice(9);
      if(p==='signup'&&req.method==='POST'){
        const email=String(j.email||'').trim().toLowerCase();
        if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err(res,400,'validation_failed','Unable to validate email address: invalid format');
        if(String(j.password||'').length<6) return err(res,422,'weak_password','Password should be at least 6 characters.');
        const ex=await pool.query('select 1 from auth.users where email=$1',[email]);
        if(ex.rowCount) return err(res,422,'user_already_exists','User already registered');
        const id=crypto.randomUUID(), salt=crypto.randomBytes(8).toString('hex');
        const r=await pool.query('insert into auth.users(id,email,encrypted_password,raw_user_meta_data) values($1,$2,$3,$4) returning *',[id,email,salt+':'+hash(j.password,salt),j.data||{}]);
        if(ST.confirm) return send(res,200,{id,aud:'authenticated',role:'',email,user_metadata:j.data||{},confirmation_sent_at:new Date().toISOString()});
        return send(res,200,await session(r.rows[0]));
      }
      if(p==='token'&&req.method==='POST'){
        const gt=u.searchParams.get('grant_type');
        if(gt==='password'){
          const r=await pool.query('select * from auth.users where email=$1',[String(j.email||'').trim().toLowerCase()]);
          const row=r.rows[0]; if(!row) return err(res,400,'invalid_credentials','Invalid login credentials');
          const [salt,h]=row.encrypted_password.split(':'); if(hash(String(j.password||''),salt)!==h) return err(res,400,'invalid_credentials','Invalid login credentials');
          return send(res,200,await session(row));
        }
        if(gt==='refresh_token'){
          const e=ST.refresh.get(j.refresh_token); if(!e) return err(res,400,'refresh_token_not_found','Invalid Refresh Token: Refresh Token Not Found');
          if(e.used) return err(res,400,'refresh_token_already_used','Invalid Refresh Token: Already Used');
          e.used=true; const r=await pool.query('select * from auth.users where id=$1',[e.uid]); return send(res,200,await session(r.rows[0]));
        }
        return err(res,400,'validation_failed','unsupported_grant_type');
      }
      if(p==='logout'&&req.method==='POST'){ return send(res,204,null); }
      return err(res,404,'not_found','Not found');
    }
    if(u.pathname.startsWith('/rest/v1/')){
      ST.restCalls++;
      if(ST.failRest>0){ ST.failRest--; return send(res,503,{message:'test outage'}); }
      const h={}; for(const k of ['authorization','content-type','prefer','range','range-unit','accept']) if(req.headers[k]) h[k]=req.headers[k];
      if(!h.authorization) h.authorization='Bearer '+ANON;
      const pr=http.request({host:'127.0.0.1',port:3000,path:u.pathname.slice(8)+u.search,method:req.method,headers:h},pres=>{
        res.writeHead(pres.statusCode,Object.assign({},pres.headers,CORS)); pres.pipe(res);
      });
      pr.on('error',e=>send(res,502,{message:String(e)})); pr.end(raw); return;
    }
    send(res,404,{message:'no route'});
  }catch(e){ send(res,500,{message:String(e)}); }
}).listen(8000,'127.0.0.1',()=>console.log('gateway on 8000'));
