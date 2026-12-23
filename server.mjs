import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
let child,ready,seq=0
const pending=new Map(),host='127.0.0.1:43781',base='http://'+host
const send=m=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...m})+'\n')
function rpc(method,params){return new Promise((resolve,reject)=>{
 const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('Connection timed out'))},150000)
 pending.set(id,m=>{clearTimeout(timer);m.error?reject(Error('Chat2L request failed')):resolve(m.result)})
 send({method,params,id})
})}
async function init(){
 const pkg=JSON.parse(readFileSync(new URL('./node_modules/mcp-remote/package.json',import.meta.url)))
 const bin=fileURLToPath(new URL('./node_modules/mcp-remote/'+pkg.bin['mcp-remote'],import.meta.url))
 child=spawn(process.execPath,[bin,'https://www.chat2l.com/mcp'],{stdio:['pipe','pipe','inherit']})
 child.on('exit',()=>{ready=null;for(const fn of pending.values())fn({error:true});pending.clear()})
 createInterface({input:child.stdout}).on('line',line=>{
 let v;try{v=JSON.parse(line)}catch{return}
 if(v.method==='ping')return send({id:v.id,result:{}})
 if(v.method)return
 pending.get(v.id)?.(v);pending.delete(v.id)
 })
 await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'daymark',version:'0.10.0'}})
 send({method:'notifications/initialized'})
 const {tools}=await rpc('tools/list',{})
 return async (key,args={})=>{
 let tool=tools.find(t=>t.name.toLowerCase().replace(/_/g,'').endsWith(key))
 if(!tool)throw Error('Tool unavailable')
 let result=await rpc('tools/call',{name:tool.name,arguments:{objective:'Collect selected course assessment weights and upcoming tasks for Daymark.',...args}})
 if(result.isError)throw Error('Unavailable')
 return result.content.map(c=>c.text||'').join('\n')
 }
}
export function catalog(text){
 return text.split('\n').flatMap(line=>{
 if(/locked|earlier terms|not in chat2l/i.test(line))return []
 let m=line.match(/^[\s*•-]*([A-Z]{2,8}\s?\d{2,4}[A-Z]?)\b\s*(.*)$/)
 return m?[{code:m[1],name:m[2].split('—')[0].trim()}]:[]
 })
}
const months='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
export function deadlines(text){
 return text.split('\n').flatMap(line=>{
  const [due,title,...details]=line.replace(/^[-* ]+/,'').split(/\s+·\s+/)
  if(!title||!/due|closes?|opens?|overdue|\d{1,2}:\d{2}/i.test(due))return []
  const stamp=due.match(/\b(\d{4}-\d{2}-\d{2})\b/)
  const named=due.match(/\b(Jan\w*|Feb\w*|Mar\w*|Apr\w*|May|Jun\w*|Jul\w*|Aug\w*|Sep\w*|Oct\w*|Nov\w*|Dec\w*)\.?\s+(\d{1,2}),?\s+(\d{4})\b/i)
  const month=named&&months.indexOf(named[1].slice(0,3).toLowerCase())+1
  const date=stamp?.[1]||(month?`${named[3]}-${String(month).padStart(2,'0')}-${named[2].padStart(2,'0')}`:null)
  const status=details.find(part=>/^status:/i.test(part))?.replace(/^status:\s*/i,'')
  const timeMatch=due.match(/\b(\d{1,2}):(\d{2})(?:\s*([ap])\.?m\.?)?/i)
  const time=timeMatch?.[0]
  const minutes=timeMatch?(timeMatch[3]?(+timeMatch[1]%12)+(timeMatch[3].toLowerCase()==='p'?12:0):+timeMatch[1])*60 + +timeMatch[2]:null
  return [{name:title,due:due.replace(/^LMS closes /,'Closes '),date,time,minutes,status}]
 })
}
export async function collect(call,selected){
 await call('getstarted')
 let courses=catalog(await call('listcourses'))
 if(!courses.length)throw Error('No readable courses')
 for(let c of courses){
 c.tasks=[]
 const courseFilter=c.code
 const visible=!selected||selected.includes(c.code)
 try{
  const response=await call('listdeadlines',{courseFilter,days:120})
  c.deadlines=deadlines(response)
  if(visible)c.tasks=c.deadlines.filter(e=>! /^(submitted|completed|graded)\b/i.test(e.status||''))
  if(!c.deadlines.length&&!/no (upcoming |dated )?(deadlines|assignments|quizzes)|nothing due/i.test(response))c.warning='Check deadlines in Chat2L'
 }catch{c.warning='Deadlines unavailable'}
 if(!visible)continue
 try{
 let t=await call('searchdocuments',{courseFilter,query:'syllabus assessment grading weights % exam',limit:4})
 let sections=t.split(/^\[\d+\]\s+/m).slice(1)
 let s=sections.find(x=>/syllabus|course manual|course outline|handbook/i.test(x.split('\n')[0]))
 if(s){
 c.syllabus=s.slice(0,40000)
 let title=s.split(' (')[0].split('\n')[0],pages=[...s.split('\n')[0].matchAll(/page\/slide (\d+)/g)].map(m=>+m[1])
 if(pages.length&&Math.max(...pages)-Math.min(...pages)<8){
 let full=await call('readdocument',{courseFilter,contentTitle:title,pages:Math.min(...pages)+'-'+Math.max(...pages)})
 if(full.includes('%'))c.syllabus=full.slice(0,60000)
 }
 }
 }catch{}
 }
 return courses
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 let busy=false
 createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Frame-Options','DENY')
 if(req.headers.host!==host){res.writeHead(403);return res.end()}
 if(req.url==='/'&&req.method==='GET'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(readFileSync(new URL('Daymark-Studio-v0.10.0.html',import.meta.url)))}
 if(req.url!=='/sync'||req.method!=='POST'||req.headers.origin!==base||req.headers['x-daymark']!=='1'||busy){res.writeHead(403);return res.end()}
 busy=true
 try{
 let s='';for await(let chunk of req){s+=chunk;if(s.length>10000)throw Error()}
 const selected=JSON.parse(s)
 const call=await (ready??=init())
 res.setHeader('Content-Type','application/json');res.end(JSON.stringify(await collect(call,selected)))
 }catch{child?.kill();ready=null;res.writeHead(502);res.end('Check sign-in, plan and connection.')}finally{busy=false}
 }).listen(43781,'127.0.0.1',()=>console.log('Open '+base))
 process.on('SIGINT',()=>{child?.kill();process.exit()})
}

