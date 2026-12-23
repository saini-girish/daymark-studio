import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createHosted} from './hosted.mjs'
const issuer='https://www.chat2l.com',resource=issuer+'/mcp', origin='https://daymark.example',codes=new Map(),registered=new Map(),accessLog=[]
let now=Date.now(),next=0
const json=(x,status=200,headers={})=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json',...headers}})
async function fake(url,opts){const u=new URL(url),p=u.pathname
 if(p==='/.well-known/oauth-protected-resource')return json({resource,authorization_servers:[issuer]})
 if(p==='/.well-known/oauth-authorization-server')return json({issuer,registration_endpoint:issuer+'/register',authorization_endpoint:issuer+'/authorize',token_endpoint:issuer+'/token',code_challenge_methods_supported:['S256'],token_endpoint_auth_methods_supported:['none']})
 if(p==='/register'){const c=JSON.parse(opts.body);assert.deepEqual(c.redirect_uris,[origin+'/oauth/callback']);assert.equal(c.token_endpoint_auth_method,'none');const id='client'+(++next);registered.set(id,c);return json({client_id:id,token_endpoint_auth_method:'none'})}
 if(p==='/token'){const f=opts.body;assert(registered.has(f.get('client_id')));assert.equal(f.get('resource'),resource);if(f.get('grant_type')==='refresh_token')return json({access_token:f.get('refresh_token').replace('refresh','token'),token_type:'Bearer',expires_in:60});const c=codes.get(f.get('code'));assert(c);assert.equal(f.get('client_id'),c.id);assert.equal(createHash('sha256').update(f.get('code_verifier')).digest('base64url'),c.challenge);codes.delete(f.get('code'));return json({access_token:'token'+c.user,refresh_token:'refresh'+c.user,token_type:'Bearer',expires_in:60})}
 if(p==='/mcp'){const auth=opts.headers.Authorization,student=auth.replace('Bearer token','');assert(['A','B'].includes(student));accessLog.push(student);if(opts.method==='DELETE')return new Response(null,{status:204});const b=JSON.parse(opts.body);if(b.method==='notifications/initialized')return new Response(null,{status:202});let result
  if(b.method==='initialize')result={protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'fake',version:'1'}}
  if(b.method==='tools/list')result={tools:['getStarted','listCourses','listDeadlines','searchDocuments','readDocument'].map(name=>({name,inputSchema:{type:'object',properties:{objective:{},courseFilter:{},days:{},query:{},limit:{},contentTitle:{},pages:{}}}}))}
  if(b.method==='tools/call'){const text={getStarted:'ready',listCourses:`TEST ${student==='A'?'101':'202'} ${student} course — synced`,listDeadlines:'- Due 2026-12-23 at 23:59 · Quiz · status: not submitted',searchDocuments:'[1] Syllabus\nFinal 100%'}[b.params.name]||'';result={content:[{type:'text',text}]}}
  const rpc={jsonrpc:'2.0',id:b.id,result};if(b.method==='tools/call')return new Response('event: message\ndata: '+JSON.stringify(rpc)+'\n\n',{headers:{'Content-Type':'text/event-stream','Mcp-Session-Id':'mcp-'+student}});return json(rpc,200,{'Mcp-Session-Id':'mcp-'+student})
 }
 throw Error('unexpected '+url)
}
const server=createHosted({publicUrl:origin,fetcher:fake,clock:()=>now});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port
function browser(){let cookie='';return async(path,method='GET',data=null,overrides={})=>{const r=await fetch(base+path,{method,redirect:'manual',headers:{Cookie:cookie,...(method==='POST'?{Origin:origin,'X-Daymark':'1','Content-Type':'application/json'}:{}),...overrides},...(method==='POST'?{body:JSON.stringify(data)}:{})});const v=r.headers.get('set-cookie');if(v)cookie=v.split(';')[0];return r}}
try{
 const a=browser(),b=browser();assert.equal((await a('/sync','POST')).status,401);assert.equal((await a('/auth/start','POST',null,{Origin:'https://evil.example'})).status,403)
 const page=await a('/')
 const markup=await page.text()
 assert.match(markup,/name="daymark-hosted"/)
 assert.doesNotMatch(markup,/Cognitive psychology|Social psychology|const sample=/)
 const installer=await a('/downloads/Daymark-Sync-v0.2.1.zip')
 assert.equal(installer.status,200)
 assert.equal(installer.headers.get('content-type'),'application/zip')
 assert.equal(Buffer.from(await installer.arrayBuffer()).subarray(0,4).toString('hex'),'504b0304')
 async function begin(browser,user){const r=await browser('/auth/start','POST');assert.equal(r.status,200);assert.match(r.headers.get('set-cookie'),/HttpOnly; SameSite=Lax;.*Secure/);const u=new URL((await r.json()).url),code='code'+user;codes.set(code,{user,id:u.searchParams.get('client_id'),challenge:u.searchParams.get('code_challenge')});return '/oauth/callback?'+new URLSearchParams({state:u.searchParams.get('state'),code})}
 const pa=await begin(a,'A'),pb=await begin(b,'B');assert.equal((await b(pa)).headers.get('location'),'/?chat2l=invalid');assert.equal((await a(pa)).headers.get('location'),'/?chat2l=connected');assert.equal((await b(pb)).headers.get('location'),'/?chat2l=connected');assert.equal((await a(pa)).headers.get('location'),'/?chat2l=invalid');const sa=await (await a('/session')).json(),sb=await (await b('/session')).json();assert(sa.connected&&sb.connected);assert.notEqual(sa.workspace,sb.workspace)
 const ar=await (await a('/sync','POST')).json(),br=await (await b('/sync','POST')).json();assert.equal(ar[0].code,'TEST 101');assert.equal(br[0].code,'TEST 202');assert.equal(ar[0].tasks.length,1);assert.equal((await a('/sync','POST')).status,429)
 now+=70000;assert.equal((await a('/sync','POST')).status,200);assert(accessLog.includes('A')&&accessLog.includes('B'));assert.equal((await a('/auth/disconnect','POST')).status,200);assert.equal((await a('/sync','POST')).status,401);assert((await (await b('/session')).json()).connected)
 console.log('PASS: hosted OAuth registration, PKCE, state, callback replay protection, cookie isolation, CSRF, JSON/SSE MCP, course isolation, refresh token, disconnect and rate limit')
}finally{await new Promise(resolve=>server.close(resolve))}
