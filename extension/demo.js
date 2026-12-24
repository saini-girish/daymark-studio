const planner=document.querySelector('daymark-planner')
const hosted=typeof document!=='undefined'&&!!document.querySelector('meta[name=daymark-hosted]')
if(typeof location!=='undefined'&&location.origin==='http://127.0.0.1:43781'){
 planner.provider=async selected=>{
 let r=await fetch('/sync',{method:'POST',headers:{'X-Daymark':'1'},body:JSON.stringify(selected)})
 if(!r.ok)throw Error('Check the local connector and sign-in.')
 return r.json()
 }
}

if(hosted){
 planner.hosted=true;planner.connected=false
 const post=async(path,payload)=>{const r=await fetch(path,{method:'POST',headers:{'X-Daymark':'1','Content-Type':'application/json'},body:JSON.stringify(payload??null)});const data=await r.json();if(!r.ok)throw Error(data.error||'Request failed.');return data}
 const status=()=>fetch('/session',{cache:'no-store'}).then(r=>r.json())
 const binding=()=>localStorage.getItem('daymark-hosted-account')
 async function checkWorkspace(state){
  const previous=binding();if(previous!==state.workspace&&previous){
   if(!confirm('This is a new Chat2L connection. To prevent mixing accounts, start a fresh Daymark workspace? Cancel to export your previous data first.'))throw Error('Export your previous workspace, then select Refresh to continue.')
   planner.load({courses:[],tasks:[]});planner.save()
  }
  localStorage.setItem('daymark-hosted-account',state.workspace)
 }
 planner.provider=async selected=>{
  const state=await status();planner.connected=state.connected
  if(!state.connected){const result=await post('/auth/start');location.assign(result.url);return new Promise(()=>{})}
  await checkWorkspace(state)
  try{return await post('/sync',selected)}catch(e){planner.connected=(await status()).connected;planner.render();throw e}
 }
 planner.disconnectHosted=async()=>{
  if(!confirm('Disconnect Chat2L and clear this browser’s Daymark workspace? Export your data first if you want to keep it.'))return
  try{await post('/auth/disconnect');localStorage.removeItem('daymark-hosted-account');localStorage.removeItem('daymark-w3');location.replace('/')}catch(e){planner.q('#msg').textContent=e.message}
 }
}
planner.start()
// Commit pending inline text before navigation or reload.
window.addEventListener('pagehide',()=>planner.finishInline?.())
window.addEventListener('daymark-onq-auto',e=>{let raw,status='error';try{if(typeof e.detail!=='string'||e.detail.length>8000000)return;raw=JSON.parse(e.detail);status=planner.receiveAutoOnq(raw)}catch(err){planner.q('#msg').textContent='Daymark Sync: '+err.message}if(raw)window.dispatchEvent(new CustomEvent('daymark-onq-ack',{detail:JSON.stringify({at:raw.at,status})}))})
// Apply queued, already-approved imports only once the editor has closed. No manual JSON needed.
setInterval(()=>{const s=planner.pendingOnq;if(s&&planner.d.onqAutoBinding===s.binding&&!planner.inlineEditing&&!planner.q('dialog')?.open&&!planner.v.activeElement?.matches('input,textarea,select')){try{planner.receiveAutoOnq(s)}catch(e){planner.q('#msg').textContent='Daymark Sync: '+e.message}}},1500)
window.addEventListener('daymark-onq-snapshot',e=>{try{if(typeof e.detail!=='string'||e.detail.length>8000000)return;planner.reviewOnq(JSON.parse(e.detail))}catch(err){planner.q('#msg').textContent='Daymark Sync: '+err.message}})
if(hosted){
 const result=new URL(location.href).searchParams.get('chat2l')
 history.replaceState(null,'','/')
 fetch('/session',{cache:'no-store'}).then(r=>r.json()).then(async state=>{
  if(planner.connected!==state.connected){planner.connected=state.connected;planner.render()}
  if(state.connected){try{await checkWorkspace(state);await planner.sync()}catch(e){planner.q('#msg').textContent=e.message}}
  else if(result)planner.q('#msg').textContent='Chat2L sign-in did not complete. Select Connect Chat2L to try again.'
 }).catch(()=>{planner.q('#msg').textContent='Unable to reach Daymark’s connection service.'})
}else if(typeof location!=="undefined"&&planner.provider&&planner.d.synced)planner.sync()
