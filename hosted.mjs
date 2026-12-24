import {createServer} from 'node:http'
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {collect} from './server.mjs'
const MCP='https://www.chat2l.com/mcp',RESOURCE='https://www.chat2l.com/.well-known/oauth-protected-resource'
const random=()=>randomBytes(32).toString('base64url')
const challenge=v=>createHash('sha256').update(v).digest('base64url')
const same=(a,b)=>typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
const error=(message,status=502)=>Object.assign(new Error(message),{status})
const TTL=7*24*3600_000, FLOW_TTL=10*60_000
export function createHosted({publicUrl,fetcher=fetch,extraHosts=[],clock=Date.now,secure=true}={}){
 const origin=new URL(publicUrl).origin
 if(secure&&!origin.startsWith('https://'))throw Error('PUBLIC_URL must use HTTPS')
 const callback=origin+'/oauth/callback', cookie=secure?'__Host-daymark':'daymark-dev', sessions=new Map()
 const hosts=new Set(['www.chat2l.com','chat2l.com',...extraHosts])
 function trusted(value){const u=new URL(value);if(u.protocol!=='https:'||u.port||u.username||u.password||!hosts.has(u.hostname))throw error('Chat2L authorization host is not approved. Contact the site operator.');return u}
 async function request(url,opts={}){return fetcher(trusted(url),{...opts,redirect:'error',signal:AbortSignal.timeout(30000)})}
 async function json(url,opts){const r=await request(url,opts);if(!r.ok)throw error('Chat2L authorization request was rejected.');return r.json()}
 let metadata,metadataAt=0
 async function discover(){
  if(metadata&&clock()-metadataAt<3600_000)return metadata
  const pr=await json(RESOURCE),issuer=trusted(pr.authorization_servers?.[0]);if(pr.resource&&pr.resource!==MCP)throw error('Unexpected Chat2L resource identifier.')
  const path=issuer.pathname.replace(/\/$/,'');const candidates=[issuer.origin+'/.well-known/oauth-authorization-server'+path,issuer.origin+'/.well-known/openid-configuration'+path,issuer.origin+path+'/.well-known/openid-configuration']
  let m;for(const u of new Set(candidates)){try{m=await json(u);break}catch{}}
  if(!m||m.issuer!==pr.authorization_servers[0]||!m.registration_endpoint)throw error('Chat2L OAuth discovery or client registration is unavailable.')
  for(const k of ['registration_endpoint','authorization_endpoint','token_endpoint'])trusted(m[k])
  if(m.code_challenge_methods_supported&&!m.code_challenge_methods_supported.includes('S256'))throw error('Chat2L must support PKCE S256.')
  if(m.token_endpoint_auth_methods_supported&&!m.token_endpoint_auth_methods_supported.includes('none'))throw error('Chat2L does not advertise public OAuth clients.')
  metadata={...m,resource:pr.resource||MCP};metadataAt=clock();return metadata
 }
 async function start(s){const m=await discover();const c=await json(m.registration_endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_name:'Daymark',client_uri:origin,redirect_uris:[callback],grant_types:['authorization_code','refresh_token'],response_types:['code'],token_endpoint_auth_method:'none',application_type:'web'})})
  if(!c.client_id||c.token_endpoint_auth_method&&c.token_endpoint_auth_method!=='none')throw error('Chat2L did not register a compatible OAuth client.')
  const state=random(),verifier=random();s.flow={m,clientId:c.client_id,state,verifier,expires:clock()+FLOW_TTL}
  const u=trusted(m.authorization_endpoint);for(const [k,v] of Object.entries({response_type:'code',client_id:c.client_id,redirect_uri:callback,state,code_challenge:challenge(verifier),code_challenge_method:'S256',resource:m.resource}))u.searchParams.set(k,v)
  return u.href
 }
 async function token(flow,params){const t=await json(flow.m.token_endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...params,client_id:flow.clientId,resource:flow.m.resource})});if(typeof t.access_token!=='string'||String(t.token_type).toLowerCase()!=='bearer')throw error('Chat2L did not return a bearer token.')
  return {access:t.access_token,refresh:t.refresh_token||flow.tokens?.refresh,expires:Number.isFinite(+t.expires_in)?clock()+Math.max(0,+t.expires_in)*1000:null}
 }
 async function access(s,force=false){const a=s.auth;if(!a)throw error('Connect Chat2L first.',401);if(!force&&(!a.tokens.expires||a.tokens.expires>clock()+30000))return a.tokens.access
  if(!a.tokens.refresh){if(!force&&a.tokens.expires>clock())return a.tokens.access;s.auth=null;throw error('Chat2L session expired. Reconnect.',401)}
  try{a.tokens=await token(a,{grant_type:'refresh_token',refresh_token:a.tokens.refresh});return a.tokens.access}catch{s.auth=null;throw error('Chat2L session expired. Reconnect.',401)}
 }
 async function mcp(s){let sessionId,version='2025-06-18',seq=0
  async function rpc(method,params={},notification=false){const id=++seq;let body={jsonrpc:'2.0',method,params,...(notification?{}:{id})}
   const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream','MCP-Protocol-Version':version,...(sessionId?{'Mcp-Session-Id':sessionId}:{})}
   const send=async(force=false)=>request(MCP,{method:'POST',headers:{...headers,Authorization:'Bearer '+await access(s,force)},body:JSON.stringify(body)})
   let r=await send();if(r.status===401){await r.body?.cancel();r=await send(true)}if(r.status===401){s.auth=null;throw error('Chat2L session expired. Reconnect.',401)}
   if(!r.ok)throw error('Chat2L request failed ('+r.status+').');sessionId=r.headers.get('mcp-session-id')||sessionId
   if(notification){await r.body?.cancel();return}
   let result;if(r.headers.get('content-type')?.includes('text/event-stream')){const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='';try{while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});if(buffer.length>2_000_000)throw error('Chat2L response too large.');let at;while((at=buffer.search(/\r?\n\r?\n/))>=0){const event=buffer.slice(0,at);buffer=buffer.slice(at).replace(/^\r?\n\r?\n/,'');const data=event.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trimStart()).join('\n');if(!data)continue;let parsed;try{parsed=JSON.parse(data)}catch{continue}if(parsed.id===id){result=parsed;break}}if(result)break}}finally{await reader.cancel().catch(()=>{})}}
   else result=await r.json()
   if(!result||result.id!==id||result.error)throw error('Chat2L returned an invalid or unsuccessful response.');return result.result
  }
  try{const init=await rpc('initialize',{protocolVersion:version,capabilities:{},clientInfo:{name:'Daymark',version:'0.11.1'}});version=init.protocolVersion||version;await rpc('notifications/initialized',{},true);let tools=[],cursor;do{const p=await rpc('tools/list',cursor?{cursor}:{});tools.push(...p.tools);cursor=p.nextCursor}while(cursor&&tools.length<300)
   return {call:async(key,args={})=>{const tool=tools.find(t=>t.name.toLowerCase().replace(/_/g,'').endsWith(key));if(!tool)throw error('Chat2L tool unavailable.');const proposed={objective:'Read selected course weights and upcoming tasks for Daymark.',...args};const schema=tool.inputSchema?.properties;const filtered=schema?Object.fromEntries(Object.entries(proposed).filter(([k])=>Object.hasOwn(schema,k))):proposed;const result=await rpc('tools/call',{name:tool.name,arguments:filtered});if(result.isError)throw error('Chat2L could not read this item.');return result.content?.filter(c=>c.type==='text').map(c=>c.text).join('\n')||''},close:async()=>{if(sessionId)try{const r=await request(MCP,{method:'DELETE',headers:{Authorization:'Bearer '+await access(s),'Mcp-Session-Id':sessionId,'MCP-Protocol-Version':version}});await r.body?.cancel()}catch{}}}
  }catch(e){throw e}
 }
 const html=readFileSync(new URL('./Daymark-Studio-v0.11.1.html',import.meta.url),'utf8').replace('<title>','<meta name="daymark-hosted" content="1"><title>')
 const syncInstaller=readFileSync(new URL('./downloads/Daymark-Sync-v0.2.2.zip',import.meta.url))
 function send(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))}
 function redirect(res,path){res.writeHead(303,{Location:path});res.end()}
 function setCookie(res,id,age){res.setHeader('Set-Cookie',`${cookie}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure?'; Secure':''}`)}
 function get(req){const id=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookie+'='))?.slice(cookie.length+1);const s=sessions.get(id);if(s&&s.expires>clock())return {id,s};if(s)sessions.delete(id);return {}}
 async function body(req){let text='';for await(const chunk of req){text+=chunk;if(text.length>10000)throw error('Request too large.',413)}try{return JSON.parse(text)}catch{throw error('Invalid request.',400)}}
 return createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline' data: blob:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob: data:; img-src 'self' data: blob:; connect-src 'self' data: blob:; font-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
  if(secure)res.setHeader('Strict-Transport-Security','max-age=31536000')
  const u=new URL(req.url,origin);let {id,s}=get(req)
  try{
   if(req.method==='GET'&&u.pathname==='/healthz')return send(res,200,{ok:true})
   if(req.method==='GET'&&u.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html)}
   if(req.method==='GET'&&['/downloads/Daymark-Sync-v0.2.1.zip','/downloads/Daymark-Sync-v0.2.2.zip'].includes(u.pathname)){
    res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="Daymark-Sync-v0.2.2.zip"'})
    return res.end(syncInstaller)
   }
   if(req.method==='GET'&&u.pathname==='/session')return send(res,200,{connected:!!s?.auth,workspace:s?.auth?s.workspace:null})
   if(req.method==='GET'&&u.pathname==='/oauth/callback'){
    if(!s?.flow||s.flow.expires<clock()||!same(u.searchParams.get('state'),s.flow.state))return redirect(res,'/?chat2l=invalid')
    const flow=s.flow;delete s.flow;if(u.searchParams.has('error')||!u.searchParams.get('code'))return redirect(res,'/?chat2l=cancelled')
    try{flow.tokens=await token(flow,{grant_type:'authorization_code',code:u.searchParams.get('code'),redirect_uri:callback,code_verifier:flow.verifier});delete flow.verifier;delete flow.state;s.auth=flow;s.workspace=random();sessions.delete(id);id=random();s.expires=clock()+TTL;sessions.set(id,s);setCookie(res,id,TTL/1000);return redirect(res,'/?chat2l=connected')}catch{return redirect(res,'/?chat2l=failed')}
   }
   if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-daymark']!=='1')return send(res,403,{error:'Request not allowed.'})
   if(u.pathname==='/auth/start'){
    for(const [k,v] of sessions)if(v.expires<=clock())sessions.delete(k)
    if(s?.auth)throw error('Already connected. Refresh your courses.',409)
    if(s?.busy||s?.starting)throw error('A connection is already in progress. Try again shortly.',409)
    if(s?.lastStart&&clock()-s.lastStart<3000)throw error('Please wait before reconnecting.',429)
    if(!s){if(sessions.size>=2000)throw error('The service is at capacity. Try later.',503);id=random();s={expires:clock()+FLOW_TTL};sessions.set(id,s);setCookie(res,id,FLOW_TTL/1000)}
    s.starting=true;s.lastStart=clock();try{return send(res,200,{url:await start(s)})}finally{s.starting=false}
   }
   if(u.pathname==='/auth/disconnect'){if(id)sessions.delete(id);setCookie(res,'',0);return send(res,200,{ok:true})}
   if(u.pathname==='/sync'){
    if(!s?.auth)throw error('Connect Chat2L first.',401);if(s.busy)throw error('A refresh is already in progress.',409);if(s.lastSync&&clock()-s.lastSync<3000)throw error('Please wait before refreshing again.',429)
    const selected=await body(req);if(selected!==null&&(!Array.isArray(selected)||selected.length>100||selected.some(x=>typeof x!=='string'||x.length>50)))throw error('Invalid course selection.',400)
    s.busy=true;s.lastSync=clock();let client;try{client=await mcp(s);const records=await collect(client.call,selected);if(!s.auth||sessions.get(id)!==s)throw error('Session disconnected.',401);return send(res,200,records)}finally{s.busy=false;await client?.close()}
   }
   return send(res,404,{error:'Not found.'})
  }catch(e){return send(res,e.status||502,{error:e.status?e.message:'Unable to connect to Chat2L. Check your connection and try again.'})}
 })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const publicUrl=process.env.PUBLIC_URL||process.env.RENDER_EXTERNAL_URL;if(!publicUrl)throw Error('Set PUBLIC_URL to the public HTTPS origin.');const server=createHosted({publicUrl,extraHosts:(process.env.CHAT2L_AUTH_HOSTS||'').split(',').filter(Boolean)});server.listen(Number(process.env.PORT||8080),'0.0.0.0',()=>console.log('Daymark hosted server ready.'))
}
