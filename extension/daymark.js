(()=>{
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const num=x=>x!==''&&x!=null&&Number.isFinite(+x),fmt=n=>Number(n).toFixed(2),up=n=>fmt(Math.ceil(n*100-1e-8)/100),sum=(a,f)=>a.reduce((v,x)=>v+f(x),0)
const scale=[[90,'A+',4.3,4],[85,'A',4,3.9],[80,'A-',3.7,3.7],[77,'B+',3.3,3.3],[73,'B',3,3],[70,'B-',2.7,2.7],[67,'C+',2.3,2.3],[63,'C',2,2],[60,'C-',1.7,1.7],[57,'D+',1.3,1.3],[53,'D',1,1],[50,'D-',.7,.7],[0,'F',0,0]]
function calc(c){
 const official=c.closed&&(c.transfer?[0,c.transcriptGrade||'TR',null,null]:scale.find(x=>x[1]===c.transcriptGrade))
 if(official)return {avg:null,w:100,total:100,earned:null,left:[],valid:true,ready:true,need:null,s:official}
 const a=c.items.filter(r=>!r.off),g=a.filter(r=>num(r.grade)),left=a.filter(r=>!num(r.grade)),total=sum(a,r=>+r.weight||0),w=sum(g,r=>+r.weight||0),earned=sum(g,r=>r.grade*r.weight/100),avg=w?earned*100/w:null
 const valid=Math.abs(total-100)<.000001&&a.every(r=>r.name.trim()&&r.weight>0&&(!num(r.grade)||r.grade>=0&&r.grade<=100))&&c.units>0&&c.code.trim()&&num(c.target)&&c.target>=0&&c.target<=100
 return {avg,w,total,earned,left,valid,ready:valid&&!left.length,need:(c.target-earned)*100/(100-w),s:scale.find(x=>avg+1e-9>=x[0])||scale.at(-1)}
}
const gradeColors = scale.map((_,index)=>{
 const progress=index/(scale.length-1)
 const [start,end,fraction]=progress<=.5
  ? [[22,112,84],[162,87,22],progress*2]
  : [[162,87,22],[172,56,72],(progress-.5)*2]
 return 'rgb('+start.map((channel,i)=>Math.round(channel+(end[i]-channel)*fraction)).join(' ')+')'
})
function skipLabel(left){
 return left.length===1&&/\bfinal\b.*\bexam(?:ination)?\b/i.test(left[0].name)
  ?'Skip final exam'
  :'Skip remaining work'
}
function gradeAccent(result){
 return result.w&&result.avg>=0&&result.avg<=100 ? gradeColors[scale.indexOf(result.s)] : '#77788b'
}
function gradeRequirement(result, cutoff, showGap){
 const {avg, valid, ready, left, earned, w} = result
 if(!valid)return 'Check inputs and weights'
 if(ready){
  if(avg+1e-9>=cutoff)return 'Target achieved'
  if(showGap)return 'Ask for a '+Number(up(cutoff-avg))+'% increase'
  return 'Target out of reach'
 }
 const needed=(cutoff-earned)*100/(100-w)
 if(needed<=1e-9)return skipLabel(left)
 if(needed>100.00000001)return 'Target out of reach'
 return up(needed)+'% needed'+(left.length===1?' on '+esc(left[0].name||'final assessment'):' on remaining work')
}
// Treat repeated syllabus table and heading descriptions as the same assessment.
function assessmentName(name){return name.replace(/\s*[-–—]\s*(?:(?:mon(?:day)?|tue(?:sday|s)?|wed(?:nesday)?|thu(?:rsday|rs)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d|\d{4}-\d{2}-\d{2}).*$/i,'').trim()}
const assessmentKey=name=>assessmentName(name).normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'')
function parse(t){
 const rows=[]
 for(let line of t.split(/\n/)){
 let l=line.replace(/[*_]/g,'').trim(),parts=l.split('|').map(x=>x.trim()).filter(Boolean)
 if(!l.includes('%')||l.length>220||/^(https?|page |total\b)/i.test(parts[0]))continue
 if(parts.length===1&&/^\d+(?:\.\d+)?%\s+/.test(l))l=l.split(/\s+CLO\s*\d/i)[0]
 let name,w,first=parts[0]?.match(/^(\d+(?:\.\d+)?)\s*%$/),last=parts.at(-1)?.match(/^(\d+(?:\.\d+)?)\s*%$/)
 if(parts.length>1&&(first||last)){name=parts[first?1:0];w=+(first||last)[1]}
 else{
 const m=l.match(/^(.{2,105}?)\s*[:–—.\-\s(]+(\d+(?:\.\d+)?)\s*%\s*\)?\s*$/),rev=l.match(/^(\d+(?:\.\d+)?)\s*%\s+(.{2,100})$/)
 if(!m&&!rev)continue
 name=m?m[1]:rev[2];w=+(m?m[2]:rev[1])
 }
 name=name.replace(/^Assessment\s*\d+\s*[-–:]\s*/i,'').trim()
 if(!/[a-z]/i.test(name)||/^(total|overall|minimum|passing|A\+)\b/i.test(name)||!w||w>100)continue
 const pair=name.match(/^(.*?)s?\s*\((\d+)%\s*\+\s*(\d+)%\)$/)
 if(pair&&+pair[2]+ +pair[3]===w){for(let k=1;k<=2;k++)rows.push({name:pair[1]+' '+k,weight:+pair[k+1],source:line});continue}
 rows.push({name:assessmentName(name),weight:w,source:line})
 }
 const seen=new Map()
 for(const row of rows){
  const key=assessmentKey(row.name)+'|'+row.weight
  if(seen.has(key)){const existing=seen.get(key);existing.duplicates=(existing.duplicates||0)+1;continue}
  seen.set(key,row)
 }
 return [...seen.values()]
}
const conflictingWeights=rows=>new Set(rows.map(r=>assessmentKey(r.name))).size!==rows.length
const courseCode=s=>String(s||'').trim().toUpperCase().replace(/^([A-Z]{2,8})\s*(\d{3,4}[A-Z]?)$/,'$1 $2')
const validCourseCode=s=>/^[A-Z]{2,8} \d{3,4}[A-Z]?$/.test(s)
const officialGrades=scale.map(x=>x[1])
const importGrades=[...officialGrades,'IP']
// Text-based SOLUS-style tables: course, title, attempted/earned units, grade, optional points.
// Unknown formats remain reviewable instead of silently guessing a grade or credit value.
function parseTranscript(text){
 let term='',rows=[],seen=new Set()
 for(const raw of text.split(/\r?\n/)){
  const line=raw.trim().replace(/^\|\s*|\s*\|$/g,'').replace(/\s*\|\s*/g,' ').replace(/\t+/g,' ')
  if(!line)continue
  const heading=line.match(/^(?:Term:\s*)?(?:(Fall|Winter|Summer|Spring)\s+(20\d{2})|(20\d{2})\s+(Fall|Winter|Summer|Spring))(?:\s+Term)?$/i)
  if(heading){term=(heading[2]||heading[3])+' '+(heading[1]||heading[4]).toLowerCase();continue}
  const match=line.match(/^([A-Z]{2,8})\s*(\d{3,4}[A-Z]?)\b\s*(.*)$/)
  if(!match)continue
  const code=courseCode(match[1]+' '+match[2]);let rest=match[3].trim(),name=rest,units='',grade=''
  // Grade must occur at the end of the row (apart from numeric grade points).
  const g=rest.match(/(?:^|\s)(A[+-]?|B[+-]?|C[+-]?|D[+-]?|F|IP|IN PROGRESS|P|CR|TR|DR|WD|AU|NG|IN|INC|I|NC|NGR|GD|AG|FA)(?:\s+\d+(?:\.\d+)?)?$/i)
  if(g){grade=g[1].toUpperCase();if(grade==='IN PROGRESS')grade='IP';rest=rest.slice(0,g.index).trim()}
  // Accept one or two unit columns. Prefer attempted units (first column).
  const u=rest.match(/(?:^|\s)(\d+(?:\.\d+)?)(?:\s+(\d+(?:\.\d+)?))?$/)
  if(u&&(g||u[0].includes('.'))){units=+u[1];name=rest.slice(0,u.index).trim()}else{name=rest}
  const key=[code,term,grade,units].join('|');if(seen.has(key))continue;seen.add(key)
  rows.push({code,name,units,grade,term,source:raw,selected:importGrades.includes(grade)&&units>0})
 }
 return rows
}
function mergeTranscript(d,rows){
 let added=0,updated=0,skipped=0
 for(const row of rows){
  const code=courseCode(row.code),term=row.term.trim().toLowerCase(),grade=row.grade,units=+row.units
  if(!validCourseCode(code)||!importGrades.includes(grade)||!Number.isFinite(units)||units<=0)throw Error('Every selected row needs a course code, positive units and a supported grade or IP.')
  const matches=d.courses.filter(c=>courseCode(c.code)===code)
  const exact=term?matches.filter(c=>c.term?.toLowerCase()===term):[]
  const unknown=matches.filter(c=>!c.term)
  const candidates=exact.length?exact:unknown.length?unknown:!term?matches:[]
  if(candidates.length>1){skipped++;continue}
  const current=candidates[0]
  if(current){
   if(current.closed||grade==='IP'){skipped++;continue}
   // Keep all existing assessments, tasks and IDs. The transcript letter takes precedence for GPA.
   Object.assign(current,{units,term:term||current.term||'',transcriptGrade:grade,closed:true,name:row.name||current.name,source:'Imported transcript'});updated++;continue
  }
  if(grade==='IP'&&matches.some(c=>!c.closed)){skipped++;continue}
  d.courses.push({code,name:row.name,units,term,target:90,items:[],closed:grade!=='IP',...(grade==='IP'?{}:{transcriptGrade:grade}),source:'Imported transcript'});added++
 }
 return {added,updated,skipped}
}
async function pdf(file){
 const lib=await import('./pdf.min.mjs')
 globalThis.pdfjsWorker=await import('./pdf.worker.min.mjs')
 const doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise
 let out=[]
 for(let n=1;n<=doc.numPages;n++){
 let page=await doc.getPage(n),lines=[]
 for(const i of (await page.getTextContent()).items){
 if(!i.str?.trim())continue
 let y=i.transform[5],line=lines.find(z=>Math.abs(z.y-y)<3)
 if(!line)lines.push(line={y,words:[]})
 line.words.push({x:i.transform[4],s:i.str})
 }
 out.push('Page '+n,...lines.sort((a,b)=>b.y-a.y).map(l=>l.words.sort((a,b)=>a.x-b.x).map(i=>i.s).join(' ')))
 }
 await doc.destroy();return out.join('\n')
}
function data(raw){
 if(!Array.isArray(raw.courses)||!raw.courses.every(c=>typeof c.code==='string'&&Array.isArray(c.items)&&c.items.every(r=>typeof r.name==='string'&&[r.weight,r.grade,r.marks].every(x=>x==null||x===''||num(x)))))throw Error('Invalid course data')
 let d=structuredClone(raw)
 d.tasks??=[]
 if(d.dismissed&&!Array.isArray(d.dismissed))throw Error('Invalid dismissals');if(!Array.isArray(d.tasks)||!d.tasks.every(t=>typeof t.name==='string'))throw Error('Invalid tasks')
 for(let c of d.courses){c.target??=90;c.units??=3;if(!num(c.units)||!num(c.target))throw Error('Invalid units or target');c.name??='';if(c.transcriptGrade&&!c.transfer&&!officialGrades.includes(c.transcriptGrade))throw Error('Invalid transcript grade');if(!calc(c).ready)c.closed=false}
 return d
}
const css=`
:host{display:block;font:15px/1.45 system-ui,sans-serif;--bg:#f9f9f7;--paper:white;--ink:#202029;--dim:#64646e;--line:#e3e2e7;--purple:#215ba8;--soft:#edf5ff;--green:#e7f6f0;--deep:#155d48;color:var(--ink);background:var(--bg);min-height:100vh}
:host([dark]){color-scheme:dark;--bg:#16161c;--paper:#21212a;--ink:#f6f5fb;--line:#41414f;--dim:#bcbacb;--purple:#9bc9ff;--soft:#20364e;--green:#193c35;--deep:#9de9c7}
*{box-sizing:border-box}main{max-width:1380px;margin:auto;padding:24px 26px 80px}header,.flex,.score,.goal,nav{display:flex;gap:10px;align-items:center;flex-wrap:wrap}header,.between,.goal{justify-content:space-between}header{padding-bottom:18px;border-bottom:1px solid var(--line)}h1,h2,h3,p{margin:0}h1{font-size:25px;letter-spacing:-1px}h2{font-size:21px;letter-spacing:-.6px}h3{font-size:18px}small,.muted,label,summary{color:var(--dim);font-size:14px}button,input,textarea,select{font:inherit;color:inherit;background:var(--paper);border:1px solid var(--line);padding:9px 12px;border-radius:10px;min-width:0}button,summary,select{cursor:pointer}button:hover{border-color:var(--purple)}button:disabled{opacity:.54;cursor:default}.primary{background:#2459a9;color:white;border-color:transparent;font-weight:600}.plain,.x{border:0;background:transparent;color:var(--purple);padding:5px;font-weight:600}.x{color:var(--dim);font-size:19px}input:focus,textarea:focus{outline:2px solid var(--purple)}input[type=checkbox]{width:18px;height:18px;accent-color:var(--purple);margin:0;cursor:pointer}input[type=number]{appearance:textfield;text-align:center}input::-webkit-inner-spin-button{appearance:none}input,textarea{width:100%}textarea{resize:vertical}.grow{flex:1;min-width:80px}.grid,.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start}.stats{grid-template-columns:1fr 1fr 2fr;align-items:stretch;gap:12px;margin:18px 0}.box,article,dialog{border-radius:20px;border:1px solid var(--line);background:var(--paper);padding:22px;min-width:0;color:var(--ink)}.box{padding:17px 20px}.stats b,.score b{font-size:25px;color:var(--purple);letter-spacing:-.7px}.score,.goal{border-radius:10px;background:var(--soft);padding:10px 14px;margin:15px 0}.goal{background:var(--green);color:var(--deep);font-weight:500}.row{display:grid;grid-template-columns:22px minmax(0,3fr) minmax(65px,1fr) minmax(60px,1fr) 25px;gap:8px;align-items:center;margin:7px 0}.off input:not([type=checkbox]){opacity:.5}.bar{height:9px;background:var(--line);border-radius:10px;position:relative;margin:12px 0}.bar i{display:block;background:linear-gradient(90deg,#2465c1,#8abcf7);height:100%;border-radius:10px;transition:width .35s}.bar em{position:absolute;left:75%;height:15px;top:-3px;border-left:2px solid var(--dim)}.task{display:flex;gap:10px;align-items:center;margin-top:10px}.task input:not([type=checkbox]){background:transparent;border-color:transparent;padding:5px}.task input:hover{border-color:var(--line)}.done{text-decoration:line-through;opacity:.6}.finish{width:100%;margin-top:16px;background:var(--soft);font-weight:600;color:var(--purple);border:none;padding:13px}.handle{color:var(--dim);cursor:grab;font-size:22px}.section{margin:25px 0 14px}details{margin:10px 0}summary{font-weight:500}.table{display:grid;grid-template-columns:2fr repeat(3,1fr) auto;gap:8px;align-items:center;border-top:1px solid var(--line);padding:10px 0}dialog{width:min(680px,96vw);max-height:90vh}dialog::backdrop{background:#15163266}p{margin:10px 0;overflow-wrap:anywhere}.warn{color:#bd6427}.tint{background:var(--soft)}.badge{font-size:12px;padding:4px 9px;border-radius:8px;background:var(--soft);color:var(--purple);font-weight:600}.fields{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}output{display:block;margin-top:10px}input[type=range]{accent-color:var(--purple)}@media(max-width:950px){.grid{grid-template-columns:1fr}}@media(max-width:650px){main{padding:12px 9px 50px}.stats{grid-template-columns:1fr 1fr}.stats>:last-child{grid-column:span 2}.box,article,dialog{padding:12px;border-radius:14px}.row{gap:4px;grid-template-columns:19px minmax(0,1fr) 61px 57px 20px}.row input{padding:9px 4px;font-size:14px}.row small,small,.muted{font-size:12px}.table{grid-template-columns:1.5fr 1fr 1fr}.task{gap:4px}button{padding:7px}.score b{font-size:21px}nav{gap:6px}}
`
const btn=(action,label,cl='')=>`<button data-act="${action}" class="${cl}">${label}</button>`
const field=(key,val,label,type='text')=>`<input aria-label="${label}" placeholder="${type==='number'?'—':label}" data-key="${key}" value="${esc(val)}" type="${type}" ${type==='number'?'min="0" step="any"':''}>`
const themes=['Sprinter', 'Spaceship to Mars', 'Fighter jets', 'Alpine climb', 'Ocean dive', 'Night drive', 'Walk home', 'Forest hike', 'Skatepark', 'Cycling', 'Sail to harbour', 'Train journey', 'Moonwalk', 'Ocean liner', 'Time travel', 'Black hole', 'Dinosaur escape', 'Space station battle', 'Champion’s steps', 'Vault mission', 'Stock car race', 'Volcanic quest', 'Web swing', 'Desert countdown', 'Formula 1', 'Snowboarding', 'Cherry blossom', 'Campfire', 'Fishing', 'Against the clock']
const themeAudio = (() => {
 const tone = (frequency, end = frequency, length = .18, type = 'sine', level = .35) =>
  ({frequency, end, length, type, level})
 const texture = (frequency, end, length, level = .32, type = 'bandpass') =>
  ({frequency, end, length, type, level, noise: true})
 // Each phase contains timed layers. Frequencies sweep across each layer's duration.
 const cues = {
  'Sprinter': [
   [[0, texture(270, 120, .16)], [.20, texture(320, 140, .15)]],
   [[0, tone(430, 680, .20, 'triangle')], [.28, texture(1600, 750, .68, .48)], [.38, tone(784, 784, .35, 'triangle')]]
  ],
  'Spaceship to Mars': [
   [[0, texture(110, 510, .42, .55, 'lowpass')], [0, tone(68, 130, .38, 'triangle')]],
   [[0, texture(310, 140, .56, .42, 'lowpass')], [.32, tone(440, 660, .26)], [.51, tone(523, 784, .43)]]
  ],
  'Fighter jets': [
   [[0, texture(480, 2250, .48, .56)], [.03, tone(107, 155, .40, 'sawtooth', .12)]],
   [[0, texture(2450, 300, .81, .57)], [.16, tone(335, 125, .67, 'sawtooth', .16)], [.67, tone(520, 780, .33)]]
  ],
  'Alpine climb': [
   [[0, texture(1650, 800, .24)], [.18, texture(3000, 1600, .23)]],
   [[0, texture(850, 2400, .59)], [.31, tone(349, 349, .6, 'triangle')], [.52, tone(523, 523, .6, 'triangle')]]
  ],
  'Ocean dive': [
   [[0, tone(148, 255, .25)], [.11, tone(285, 486, .22)], [.17, texture(240, 540, .29)]],
   [[0, texture(330, 700, .55)], [.29, tone(523, 523, .56)], [.43, tone(660, 660, .5)], [.56, tone(1047, 1047, .49)]]
  ],
  'Night drive': [
   [[0, tone(62, 97, .44, 'triangle', .50)], [0, texture(490, 300, .43, .34, 'lowpass')]],
   [[0, tone(90, 53, .80, 'triangle', .46)], [.34, texture(2450, 900, .4)], [.49, tone(494, 740, .43, 'triangle')]]
  ],
  'Walk home': [
   [[0, texture(425, 200, .14)], [.23, texture(530, 210, .16)]],
   [[0, texture(360, 165, .18)], [.27, tone(1570, 1100, .12, 'triangle', .23)], [.46, texture(290, 115, .26)], [.58, tone(659, 659, .45)]]
  ],
  'Forest hike': [
   [[0, texture(1800, 900, .19)], [.19, tone(1500, 2250, .17)]],
   [[0, texture(650, 2800, .72)], [.23, tone(1670, 2560, .17)], [.48, tone(2170, 1430, .23)], [.68, tone(1830, 2220, .14)]]
  ],
  'Skatepark': [
   [[0, texture(950, 500, .38, .45)], [.28, tone(290, 105, .10, 'triangle')]],
   [[0, texture(620, 1400, .41)], [.38, tone(410, 120, .13, 'triangle')], [.53, texture(180, 430, .35, .63)]]
  ],
  'Cycling': [
   [[0, texture(2340, 1750, .26)], [.23, tone(1300, 1260, .25)]],
   [[0, texture(2100, 880, .55)], [.27, tone(1570, 1570, .48)], [.53, tone(1319, 1319, .49)]]
  ],
  'Sail to harbour': [
   [[0, texture(740, 1800, .49, .49)], [.15, tone(173, 142, .27, 'triangle', .18)]],
   [[0, texture(1500, 420, .79)], [.30, tone(246, 237, .68, 'triangle')], [.35, tone(369, 357, .62, 'triangle', .27)]]
  ],
  'Train journey': [
   [[0, texture(620, 370, .12)], [.13, texture(580, 325, .11)], [.28, texture(640, 360, .12)]],
   [[0, tone(292, 263, .72, 'triangle')], [.03, tone(390, 350, .59, 'triangle', .26)], [.40, texture(1860, 700, .57, .5)]]
  ],
  'Moonwalk': [
   [[0, texture(380, 188, .25)], [.12, tone(800, 560, .12)]],
   [[0, texture(500, 1320, .29)], [.24, tone(460, 710, .21, 'triangle')], [.50, tone(710, 710, .27, 'triangle')], [.75, texture(1160, 550, .21)]]
  ],
  'Ocean liner': [
   [[0, tone(81, 77, .43, 'triangle', .49)], [.05, texture(510, 990, .41)]],
   [[.20, texture(2200, 230, .88, .64)], [.29, tone(93, 37, .67, 'triangle', .54)], [.46, texture(160, 68, .60, .65, 'lowpass')]]
  ],
  'Time travel': [
   [[0, tone(148, 520, .44, 'sawtooth', .16)], [0, texture(240, 1450, .4)]],
   [[0, tone(180, 890, .43, 'sawtooth', .18)], [.35, texture(2700, 390, .44, .54)], [.49, tone(1340, 290, .59, 'triangle')]]
  ],
  'Black hole': [
   [[0, tone(122, 57, .47, 'triangle', .49)], [.05, texture(510, 230, .43)]],
   [[0, texture(1440, 130, .90, .42)], [.11, tone(165, 40, 1.05, 'triangle', .55)], [.49, tone(101, 36, .74)]]
  ],
  'Dinosaur escape': [
   [[0, texture(195, 76, .24, .54, 'lowpass')], [.15, tone(98, 51, .24, 'triangle')]],
   [[0, texture(500, 210, .61, .59, 'lowpass')], [.18, tone(121, 57, .59, 'sawtooth', .14)], [.54, texture(710, 195, .54)]]
  ],
  'Space station battle': [
   [[0, tone(1460, 220, .20, 'triangle')], [.18, tone(1800, 370, .22, 'triangle')]],
   [[0, tone(1600, 285, .31, 'triangle')], [.33, texture(720, 95, .75, .70, 'lowpass')], [.37, tone(112, 38, .74, 'triangle', .53)]]
  ],
  'Champion’s steps': [
   [[0, texture(450, 160, .15)], [.16, tone(196, 144, .21, 'triangle')], [.31, texture(540, 190, .16)]],
   [[0, tone(261, 261, .4, 'triangle')], [.16, tone(330, 330, .39, 'triangle')], [.32, tone(392, 392, .41, 'triangle')], [.55, tone(523, 523, .60, 'triangle')]]
  ],
  'Vault mission': [
   [[0, tone(950, 950, .10, 'square', .09)], [.16, tone(1270, 1270, .10, 'square', .09)], [.30, texture(720, 200, .15)]],
   [[0, tone(1300, 1300, .14)], [.22, texture(290, 610, .42, .49)], [.54, tone(670, 670, .24)], [.74, tone(1010, 1010, .40)]]
  ],
  'Stock car race': [
   [[0, tone(94, 150, .45, 'sawtooth', .27)], [.02, texture(900, 450, .39)]],
   [[0, tone(180, 72, .86, 'sawtooth', .25)], [.27, texture(1520, 320, .67)], [.58, tone(292, 349, .49, 'triangle')]]
  ],
  'Volcanic quest': [
   [[0, texture(290, 165, .48, .62, 'lowpass')], [.16, tone(59, 43, .31, 'triangle')]],
   [[0, texture(460, 170, .88, .68, 'lowpass')], [.34, tone(93, 34, .67, 'triangle', .50)], [.62, texture(2800, 620, .55)]]
  ],
  'Web swing': [
   [[0, tone(2030, 420, .12, 'triangle')], [.07, texture(1700, 420, .40, .44)]],
   [[0, tone(2520, 300, .18, 'triangle')], [.08, texture(2420, 650, .50, .48)], [.53, texture(340, 125, .25, .48)]]
  ],
  'Desert countdown': [
   [[0, tone(590, 589, .12, 'square', .11)], [.25, texture(1120, 580, .21)]],
   [[0, tone(659, 659, .12, 'square', .10)], [.22, tone(659, 659, .13, 'square', .10)], [.46, tone(988, 988, .41, 'triangle')], [.61, texture(820, 180, .54)]]
  ],
  'Formula 1': [
   [[0, tone(225, 528, .46, 'sawtooth', .19)], [.02, texture(1230, 2240, .44)]],
   [[0, tone(480, 185, .79, 'sawtooth', .22)], [.15, texture(2800, 900, .64)], [.45, tone(620, 320, .37, 'triangle', .26)]]
  ],
  'Snowboarding': [
   [[0, texture(2800, 1020, .46, .50)], [.06, texture(850, 520, .34)]],
   [[0, texture(1100, 2700, .47, .52)], [.43, tone(345, 192, .41)], [.72, texture(1900, 330, .65, .59)]]
  ],
  'Cherry blossom': [
   [[0, texture(1500, 2240, .38, .22)], [.09, tone(1047, 1047, .35, 'sine', .27)]],
   [[0, texture(1250, 1700, .89, .23)], [.16, tone(784, 784, .65)], [.35, tone(1175, 1175, .62, 'sine', .26)], [.55, tone(1568, 1568, .63, 'sine', .21)]]
  ],
  'Campfire': [
   [[0, texture(630, 250, .16)], [.23, texture(760, 340, .15)], [.25, tone(220, 90, .17, 'triangle', .19)]],
   [[.19, texture(490, 140, .20)], [.46, texture(2070, 1340, .15, .52)], [.55, texture(900, 430, .61)], [.69, texture(2670, 1690, .17)], [.82, texture(1850, 1430, .18)]]
  ],
  'Fishing': [
   [[0, texture(1150, 2600, .27, .46)], [.09, tone(655, 241, .19)], [.18, tone(400, 535, .20, 'sine', .24)]],
   [[.26, texture(2420, 520, .48, .64)], [.30, tone(592, 218, .22)], [.39, tone(350, 520, .24)], [.51, texture(1240, 1720, .34)], [.63, tone(660, 820, .43, 'triangle')]]
  ],
  'Against the clock': [
   [[0, tone(580, 680, .09, 'triangle')], [.24, tone(680, 800, .09, 'triangle')]],
   [[0, texture(480, 240, .19)], [.22, tone(950, 950, .15)], [.40, tone(730, 730, .16)], [.58, tone(520, 315, .59)], [.73, tone(164, 120, .89, 'sine', .42)]]
  ]
 }
 let context, noise, active
 function stop() {
  if (!active) return
  active.output.disconnect()
  active = null
 }
 function play(theme, finish, duration) {
  stop()
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Audio) return
  try {
   context ||= new Audio()
   if (context.state !== 'running') context.resume().catch(() => {})
   const output = context.createGain()
   output.gain.value = .20
   output.connect(context.destination)
   const playback = active = {output}
   const start = context.currentTime + .018
   const timing = finish ? duration / 1000 : 1
   const layers = cues[theme][finish ? 1 : 0]
   for (const [offset, layer] of layers) {
    const at = start + offset * timing
    const end = at + layer.length
    const gain = context.createGain()
    gain.gain.setValueAtTime(.0001, at)
    gain.gain.exponentialRampToValueAtTime(layer.level, at + Math.min(.035, layer.length / 4))
    gain.gain.exponentialRampToValueAtTime(.0001, end)
    gain.connect(output)

    let source, frequency
    if (layer.noise) {
     if (!noise) {
      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
     }
     source = context.createBufferSource()
     source.buffer = noise
     const filter = context.createBiquadFilter()
     filter.type = layer.type
     filter.Q.value = layer.type === 'bandpass' ? .65 : .4
     frequency = filter.frequency
     source.connect(filter)
     filter.connect(gain)
    } else {
     source = context.createOscillator()
     source.type = layer.type
     frequency = source.frequency
     source.connect(gain)
    }
    frequency.setValueAtTime(layer.frequency, at)
    frequency.exponentialRampToValueAtTime(layer.end, end)
    source.onended = () => {
     source.disconnect()
     gain.disconnect()
     if (--playback.remaining === 0 && active === playback) stop()
    }
    source.start(at)
    source.stop(end)
   }
   playback.remaining = layers.length
  } catch {
   stop()
  }
 }
 return {play, stop}
})()
const themeGroups=[['Sports & racing', ['Sprinter', 'Skatepark', 'Cycling', 'Formula 1', 'Snowboarding']], ['Outdoor adventure', ['Alpine climb', 'Forest hike', 'Ocean dive']], ['Aviation & space', ['Fighter jets', 'Spaceship to Mars', 'Moonwalk']], ['Travel & everyday life', ['Night drive', 'Walk home', 'Sail to harbour', 'Train journey']], ['Cinema', ['Ocean liner', 'Time travel', 'Black hole', 'Dinosaur escape', 'Space station battle', 'Champion’s steps', 'Vault mission', 'Stock car race', 'Volcanic quest', 'Web swing', 'Desert countdown', 'Against the clock']], ['Nature & relaxation', ['Cherry blossom', 'Campfire', 'Fishing']]]
const themeColors=['#de473c', '#874fd3', '#2484c2', '#16936f', '#1d9bab', '#c24376', '#307cb3', '#40816b', '#b67454', '#4483a6', '#287fa0', '#8f6652', '#6878b6', '#476f9d', '#687eb4', '#aa795c', '#668b65', '#777ba9', '#988477', '#638b9c', '#c95e55', '#b8754f', '#a85e74', '#ab826d', '#ce4e46', '#6195c4', '#ce89a6', '#cc8755', '#5a97a0', '#668f82']
const calendarFilters={courses:'Courses',other:'Other Tasks'}
const taskGroups=[{code:'School',group:0,color:'#307cb3'},{code:'Clubs',group:1,color:'#40816b'},{code:'Other',group:2,color:'#ae783a'}]
const avatarThemes=['Sprinter', 'Fighter jets', 'Alpine climb', 'Walk home', 'Forest hike', 'Skatepark', 'Cycling', 'Champion’s steps', 'Vault mission', 'Volcanic quest', 'Web swing', 'Snowboarding', 'Campfire', 'Fishing', 'Against the clock']
const courseOrders={'low':'Lowest mark','high':'Highest mark','work':'Most work left','custom':'Custom'}
function visibleCourseOrder(data){
 const rows=data.courses.flatMap((course,index)=>{
  if(course.closed||course.hidden)return []
  const stats=calc(course)
  return [{index,avg:stats.avg,remaining:sum(stats.left,item=>Math.max(0,+item.weight||0))}]
 })
 const order=data.courseOrder
 if(order==='work')rows.sort((a,b)=>b.remaining-a.remaining)
 if(order==='low'||order==='high'){
  rows.sort((a,b)=>{
   if(a.avg===null)return b.avg===null?0:1
   if(b.avg===null)return -1
   return order==='low'?a.avg-b.avg:b.avg-a.avg
  })
 }
 return rows.map(row=>row.index)
}
// Keep nested tasks as full records: IDs, deadlines, course links and sync keys survive.
function normalizeTaskParents(tasks){
 const ids=new Map(tasks.map(t=>[t.id,t]));
 const parents=new Map(tasks.map(t=>[t.id,t.parentId]));
 for(const t of tasks){if(t.parentId&&(!ids.has(t.parentId)||t.parentId===t.id||parents.get(t.parentId)))delete t.parentId}
}
function nestTask(tasks,sourceId,targetId){
 const source=tasks.find(t=>t.id===sourceId),target=tasks.find(t=>t.id===targetId);
 if(!source||!target||source===target||target.parentId||tasks.some(t=>t.parentId===sourceId))return false;
 source.parentId=target.id;return true;
}
function taskFraction(task,tasks,now){
 const children=tasks.filter(t=>t.parentId&&t.parentId===task.id&&!isFutureTask(t,now));
 const parts=[...(task.sub||[]).map(s=>s.done?1:0),...children.map(t=>taskFraction(t,tasks,now))];
 return task.done?1:parts.length?parts.reduce((a,b)=>a+b,0)/parts.length:0;
}
function prefs(d){
 if(!Object.hasOwn(courseOrders,d.courseOrder))d.courseOrder='custom'
 if(/^(Ride|Walk) home · (Man|Woman)$/.test(d.theme)){if(!d.avatar&&d.theme.endsWith('Woman'))d.avatar={hairStyle:'Long',hair:'#553740',top:'#d8876c'};d.theme='Walk home'}
 d.avatar=daymarkArt.normalizeAvatar(d.avatar)
 d.themeSounds=d.themeSounds===true
 d.calendarFilters={courses:d.calendarFilters?.courses!==false,other:d.calendarFilters?.other!==false}
 d.taskOrders=Object.fromEntries(taskGroups.map(({group})=>{
  const order=d.taskOrders?.[group]
  return [group,{mode:order?.mode==='custom'?'custom':'upcoming',ids:Array.isArray(order?.ids)?order.ids.filter(id=>typeof id==='string'):[]}]
 }))
 d.tasks.forEach(task=>{
  if(!task.id)task.id='task-'+crypto.randomUUID()
  if(!taskGroups.some(({group})=>group===task.group))task.group=task.course?0:2
 })
 normalizeTaskParents(d.tasks)
 if(['Temple escape','Broomstick chase','Night vigilante','Pirate voyage'].includes(d.theme))d.theme='Forest hike'
 if(!themes.includes(d.theme))d.theme=themes[0]
 if(!Array.isArray(d.goals)||d.goals.length!==2||!d.goals.every(Number.isFinite)||d.goals[0]<=0||d.goals[0]>=d.goals[1])d.goals=[90,120]
 d.courses.forEach((c,i)=>{if(typeof c.id!=='string'||!c.id)c.id='local-'+i+'-'+Math.random().toString(36).slice(2)})
 return d
}
const extra=`
.private-task{align-items:flex-start}.private-note{white-space:pre-wrap;margin:5px 0;overflow-wrap:anywhere}.private-sub{display:flex;align-items:flex-start;gap:6px;margin:7px 0;font-size:12px}.private-sub input{flex:none}.private-task .grow{min-width:0}.boards{align-items:start}.private-task .quiet{font-size:12px}
.task-name{overflow-wrap:anywhere}.task-date{display:block;margin-top:3px}
.task-order{font-size:14px;padding:4px 7px;max-width:100%;min-height:32px}
.paint .task-menu{position:relative;flex:none;align-self:flex-start;margin:0}
.task-menu summary{display:grid;place-items:center;list-style:none;width:30px;height:30px;border:1px solid transparent;border-radius:8px;color:var(--dim)}
.task-menu summary::-webkit-details-marker{display:none}.task-menu summary::marker{content:''}
.task-menu[open] summary,.task-menu summary:hover,.task-menu summary:focus-visible{background:var(--paper);border-color:var(--line);color:var(--ink)}
.task-menu-panel{position:absolute;z-index:5;inset-inline-end:0;top:100%;display:grid;min-width:132px;padding:4px;background:var(--paper);border:1px solid var(--line);border-radius:10px;box-shadow:0 4px 14px #16161c26}
.task-menu-panel button{font-size:14px;text-align:start;padding:5px 9px;border:0;border-radius:6px;white-space:nowrap}
.task-menu-panel button:is(:hover,:focus-visible):not(:disabled){background:var(--soft)}
.task-grip{display:grid;place-items:center;flex:none;align-self:flex-start;width:20px;height:30px;color:var(--dim);cursor:grab;user-select:none}
.task-dots{display:block;width:2px;height:2px;border-radius:50%;background:currentColor;box-shadow:0 -4px currentColor,0 4px currentColor}
.task-grip .task-dots{transform:translateX(-2px);box-shadow:0 -4px currentColor,0 4px currentColor,4px -4px currentColor,4px 0 currentColor,4px 4px currentColor}
.task-grip:hover{color:var(--ink)}.task-grip:active{cursor:grabbing}
.task-dragging{opacity:.55}
.paint .task[data-task-drop="before"]{box-shadow:0 -2px var(--accent)}
.paint .task[data-task-drop="after"]{box-shadow:0 2px var(--accent)}
.paint .task[data-task-drop="inside"]{outline:2px dashed var(--accent);background:var(--soft)}
.nested-task{margin-left:6px;padding-left:8px;border-left:2px solid var(--line)}[data-inline]{cursor:text;overflow-wrap:anywhere}[data-inline]:focus-visible{outline:1px solid var(--purple)}.empty-note{font-size:11px;opacity:.55;margin:2px 0}.inline-editor{width:100%;min-width:0;background:var(--paper)!important;border:1px solid var(--purple)!important;padding:4px!important;resize:vertical}
.task-editor{display:grid;gap:12px}.task-editor label{display:grid;gap:4px}.task-editor fieldset{border:1px solid var(--line);border-radius:12px;min-width:0;padding:8px 12px 12px;margin:0}.task-editor fieldset[hidden]{display:none}.task-editor legend{font-size:14px;color:var(--ink);padding:0 4px}.task-editor input,.task-editor textarea,.task-editor select{box-sizing:border-box;width:100%;margin:0}.task-date-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,135px),1fr));gap:8px}.task-delete{color:#b62735}.task-actions{margin-top:2px}:host([dark]) .task-delete{color:#ffa1aa}

.section h2.title{font:500 42px Georgia,serif;letter-spacing:-1.8px}.hero{background:var(--soft);border-radius:20px;position:relative;overflow:hidden;margin-bottom:18px}.hero canvas{position:absolute;right:0;width:65%;height:100%;image-rendering:pixelated;mask-image:linear-gradient(90deg,transparent,black 32%)}.hero>div{padding:23px 28px;position:relative;width:43%}.hero select{padding:6px;font-size:13px}.hero strong{font-size:38px;letter-spacing:-2px}.hero .bar{height:12px;background:#90b4d540;mask-image:repeating-linear-gradient(90deg,black 0 4.4%,transparent 4.4% 5%)}.hero .bar i{background:var(--race)}.boards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.paint{background:color-mix(in srgb,var(--accent) 12%,var(--paper));border-radius:19px;padding:18px;min-width:0}.paint .task{gap:5px;border-bottom:1px solid color-mix(in srgb,var(--accent) 15%,transparent);padding:7px 0;margin:0;align-items:baseline}.paint .task input{padding:3px}.paint input[type=checkbox],article input[type=checkbox]{accent-color:var(--accent)}.paint .x,.paint .plain{color:color-mix(in srgb,var(--accent) 75%,var(--ink))}.paint .plain{background:var(--paper);border-radius:50%;width:30px;height:30px}.paint small input{color:inherit}.paint .grow>input{font-weight:600}.paint .grow{min-width:0}.paint .badge{background:var(--paper)}.paint .task .x{font-weight:400}.paint details{margin:12px 0 0}.paint summary{font-size:13px}article{background:color-mix(in srgb,var(--accent) 4%,var(--paper));border-color:color-mix(in srgb,var(--accent) 24%,var(--line))}article .score{background:color-mix(in srgb,var(--accent) 12%,var(--paper))}article .score b,article .plain{color:color-mix(in srgb,var(--accent) 72%,var(--ink))}.swatch{width:33px;height:33px;border:0;background:none;padding:2px;cursor:pointer}.paint input[type=checkbox]{flex-shrink:0}.logo{color:var(--purple);font-size:30px}.quiet{font-size:13px;color:var(--dim)}.boards:empty:after{content:'Choose courses or add a course below.'} @media(max-width:950px){.boards{grid-template-columns:repeat(2,minmax(0,1fr))}.hero>div{width:54%;padding:17px}.hero canvas{width:58%}}@media(max-width:620px){.boards{grid-template-columns:1fr}.hero{display:flex;flex-direction:column-reverse}.hero canvas{position:static;width:100%;height:auto;mask-image:none}.hero>div{width:100%;padding:12px 18px}.section h2.title{font-size:32px}.paint{padding:15px}.hero strong{font-size:30px}}
`
const artStyles = `
.hero{display:grid;grid-template-columns:minmax(230px,34%) minmax(0,1fr);background:var(--soft);align-items:center}
.hero>.hero-copy{width:auto;padding:24px 26px;min-width:0}
.hero canvas{position:static;display:block;width:100%;height:auto;mask-image:linear-gradient(90deg,transparent,black 15%);image-rendering:pixelated}
.hero>.hero-progress{grid-column:1/-1;width:100%;padding:3px 26px 14px}
.hero .hero-progress .bar{display:grid;mask-image:none;overflow:hidden;height:10px;margin:0;border-radius:5px;background:color-mix(in srgb,var(--race) 17%,var(--paper))}
.task-segment{min-width:0;background:linear-gradient(to right,var(--race) var(--filled),color-mix(in srgb,var(--race) 18%,var(--paper)) var(--filled))}
.hero .theme-sound{padding:5px 8px;font-size:13px}.theme-sound[aria-pressed=true]{color:var(--purple);border-color:var(--purple)}
.hero .finish-caption{font-size:13px;font-weight:600;color:var(--purple)}
.finish-caption button{margin-left:8px;text-decoration:underline;text-underline-offset:2px}
.grade-head{margin:17px 0 6px}.grade-head p{margin:0}
.grade-head button{padding:5px 9px;font-size:13px}
.grade-ladder{display:grid;gap:3px}
.grade-band{width:100%;display:grid;grid-template-columns:2.2em 5.8em minmax(0,1fr);align-items:center;gap:5px;text-align:left;padding:5px 9px;font-size:13px;border:1px solid transparent;border-radius:8px;color:color-mix(in srgb,var(--band) 74%,var(--ink));background:color-mix(in srgb,var(--band) 12%,var(--paper))}
.grade-band[aria-pressed=true]{border-color:var(--band);font-weight:600}.grade-band:hover{border-color:var(--band)}.grade-band:focus-visible{outline:2px solid var(--band)}
.grade-band .estimate{justify-self:end;text-align:right;overflow-wrap:anywhere}
.grade-band .range{font-variant-numeric:tabular-nums;white-space:nowrap}
.grade-band b{color:inherit}
.gap .estimate{font-weight:600}
.grade-head .gap-switch{display:inline-flex;align-items:center;gap:7px;min-height:34px;padding:5px 8px}
.gap-switch .switch-track{position:relative;display:inline-block;width:30px;height:17px;border-radius:20px;background:#77788b;flex-shrink:0}
.gap-switch .switch-track::after{content:'';position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:50%;background:white}
.gap-switch[aria-checked=true] .switch-track{background:#167054}
.gap-switch[aria-checked=true] .switch-track::after{left:15px}
.switch-state{min-width:2em;text-align:left;color:var(--dim);font-size:12px}
.grade-note{margin:6px 0 0}
@media(max-width:660px){.hero{grid-template-columns:minmax(0,1fr)}.hero>.hero-copy{padding:13px 14px}.hero canvas{mask-image:none}.hero>.hero-progress{padding:10px 14px 12px}.grade-band{grid-template-columns:1.65em 5.25em minmax(0,1fr);padding:5px}}

.avatar-edit{padding:5px 9px;font-size:12px;color:var(--purple);background:var(--paper);white-space:nowrap}.avatar-studio{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:16px;margin:16px 0}.avatar-preview{display:flex;flex-direction:column;gap:10px;align-items:center;align-self:start;position:sticky;top:0}.avatar-preview canvas{width:100%;height:auto;border:1px solid var(--line);border-radius:12px;image-rendering:pixelated}.avatar-fields .fields{gap:8px;margin:8px 0 14px}.avatar-fields label{display:flex;flex-direction:column;gap:4px;font-size:12px}.avatar-fields select{width:100%;font-size:13px;padding:7px}.avatar-fields input[type=color]{width:100%;height:35px;padding:3px;cursor:pointer}.avatar-fields h3{font-size:14px}.avatar-actions{border-top:1px solid var(--line);padding-top:12px}@media(max-width:600px){.avatar-studio{grid-template-columns:1fr}.avatar-preview{position:static}.avatar-preview #avatar-preview{max-width:220px}.avatar-preview #avatar-scene{max-width:440px}}

@media(prefers-reduced-motion:reduce){.hero .bar i{transition:none}}
`

const onqCode=s=>String(s||'').toUpperCase().match(/\b([A-Z]{2,8})\s*(\d{3,4}[A-Z]?)\b/)?.slice(1).join(' ')||''
function onqSnapshot(raw){
 if(raw?.format!=='daymark-onq-v1'||!Array.isArray(raw.courses)||raw.courses.length>300)throw Error('Choose a Daymark Sync snapshot.')
 const seen=new Set(),rows=[]
 for(const c of raw.courses){const code=onqCode(c?.code),id=String(c?.id||'');if(!validCourseCode(code)||!/^\d{1,16}$/.test(id)||seen.has(id))continue;seen.add(id);rows.push({id,code,name:String(c.name||code).slice(0,200),syllabus:typeof c.syllabus==='string'?c.syllabus.slice(0,60000):''})}
 if(!rows.length)throw Error('No recognizable course links. Open the onQ course homepage and try again.')
 return rows
}
// Hourly onQ snapshots are local, validated, and merged non-destructively.
const syncMonths=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
const namedSyncDate=/\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2})(?:,?\s+(20\d{2}))?\b/i
function validSyncDate(date){
 const instant=new Date(date+'T12:00:00Z')
 return Number.isFinite(+instant)&&instant.toISOString().slice(0,10)===date
}
function syncDate(raw, reference){
 const s=String(raw||'').trim()
 let date=s.match(/\b20\d{2}-\d{2}-\d{2}\b/)?.[0]
 if(!date){
  const named=s.match(namedSyncDate)
  if(!named)return null
  const month=syncMonths.indexOf(named[1].slice(0,3).toLowerCase())+1
  const suffix='-'+String(month).padStart(2,'0')+'-'+named[2].padStart(2,'0')
  if(named[3])date=named[3]+suffix
  else if(reference){
   const year=+reference.slice(0,4),anchor=Date.parse(reference)
   date=[year-1,year,year+1].map(y=>y+suffix).filter(validSyncDate)
    .sort((a,b)=>Math.abs(Date.parse(a)-anchor)-Math.abs(Date.parse(b)-anchor))[0]
  }
 }
 if(!date||!validSyncDate(date))return null
 const clock=s.match(/\b(\d{1,2})(?::(\d{2})\s*(AM|PM)?|\s*(AM|PM))\b/i)
 let minutes=null
 if(clock){
  let hours=+clock[1]
  const mins=+(clock[2]||0),period=clock[3]||clock[4]
  if(!period||(hours>=1&&hours<=12)){
   if(period)hours=hours%12+(period.toUpperCase()==='PM'?12:0)
   if(hours<24&&mins<60)minutes=hours*60+mins
  }
 }else if(/\bat noon\b/i.test(s))minutes=720
 else if(/\bat midnight\b/i.test(s))minutes=0
 return {date,minutes,time:minutes==null?'':String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')}
}
function validOnqUrl(v){try{const u=new URL(v);return u.origin==='https://onq.queensu.ca'&&u.pathname.startsWith('/d2l/')?u.href:''}catch{return ''}}
function autoSnapshot(raw){
 if(raw?.format!=='daymark-onq-auto-v2'||!Array.isArray(raw.courses)||raw.courses.length>12||typeof raw.binding!=='string'||!/^[a-f0-9-]{36}$/i.test(raw.binding)||!Number.isFinite(raw.at))throw Error('Invalid hourly snapshot.');
 const trim=(v,n=240)=>typeof v==='string'?v.slice(0,n):'';const arr=a=>Array.isArray(a)?a.slice(0,250):[];const seen=new Set();const courses=[];
 for(const c of raw.courses){const id=String(c?.id||''),code=onqCode(c?.code);if(!/^\d{1,16}$/.test(id)||!validCourseCode(code)||seen.has(id))continue;seen.add(id);const base={id,code,name:trim(c.name,200)||code,syllabus:trim(c.syllabus,60000)};
 base.assignments=arr(c.assignments).filter(a=>/^\d{1,16}$/.test(String(a?.id))&&trim(a.name)).map(a=>({id:String(a.id),name:trim(a.name),url:validOnqUrl(a.url),due:trim(a.due,150),close:trim(a.close,150),submitted:a.submitted===true,status:trim(a.status,180)}));
 base.grades=arr(c.grades).filter(a=>trim(a?.name)).map(a=>({name:trim(a.name),grade:typeof a.grade==='number'&&a.grade>=0&&a.grade<=100?a.grade:null,weight:typeof a.weight==='number'&&a.weight>0&&a.weight<=100?a.weight:null,points:trim(a.points,80),weightText:trim(a.weightText,80)}));
 for(const k of ['announcements','documents'])base[k]=arr(c[k]).filter(a=>trim(a?.name)).map(a=>({name:trim(a.name),url:validOnqUrl(a.url)}));base.scanned=arr(c.scanned).filter(k=>['assignments','grades','announcements','documents'].includes(k));courses.push(base)}
 if(!courses.length)throw Error('No valid courses in hourly snapshot.');const preferences={};for(const k of ['courses','assignments','submission','announcements','grades','documents'])preferences[k]=raw.preferences?.[k]===true;return {format:raw.format,at:raw.at,binding:raw.binding,preferences,courses,issues:arr(raw.issues).map(x=>trim(x,250))}
}
function mergeAutoOnq(d,s){let tasks=0,confirmed=0,marks=0;const pref=s.preferences;
 if(pref.courses)mergeOnq(d,s.courses.map(c=>({...c,syllabus:pref.documents&&pref.grades?c.syllabus:''})));
 for(const rec of s.courses){const c=d.courses.find(c=>c.onqId===rec.id&&!c.closed);if(!c)continue;
 c.onqDetails??={};if(pref.announcements&&rec.scanned.includes('announcements')&&rec.announcements.length)c.onqDetails.announcements=rec.announcements;
 if(pref.documents&&rec.scanned.includes('documents')&&rec.documents.length)c.onqDetails.documents=rec.documents;
 if(pref.documents&&rec.syllabus)c.excerpt=rec.syllabus;
  if(pref.grades&&rec.scanned.includes('grades')&&rec.grades.length){c.onqDetails.grades=rec.grades;for(const row of rec.grades){const matches=c.items.filter(x=>assessmentKey(x.name)===assessmentKey(row.name));if(matches.length>1||row.grade===null)continue;
   if(!matches.length){ // Capture unmatched released marks, but do not count unknown/category weights automatically.
    c.items.push({name:row.name,grade:row.grade,weight:row.weight??'',off:true,onqAutoGrade:row.grade,onqNeedsReview:true});marks++;continue
   }
   const item=matches[0];if(!item.onqManualGrade&&(!num(item.grade)||(item.onqAutoGrade!=null&&+item.grade===item.onqAutoGrade))){item.grade=row.grade;item.onqAutoGrade=row.grade;marks++}}}
 if(pref.assignments||pref.submission)for(const a of rec.assignments){const key='onq-assignment|'+rec.id+'|'+a.id;const due=syncDate(a.due),close=syncDate(a.close),date=due||close;const dueLabel=date?date.date+(date.time?' · '+date.time:'')+(due?'':' · closes'):a.due||a.close||'';
 if(pref.assignments&&date){c.deadlines??=[];const event={name:a.name,...date,status:due?'onQ due date':'onQ closing date',onqKey:key};const old=c.deadlines.find(x=>x.onqKey===key);if(old)Object.assign(old,event);else c.deadlines.push(event)}
 if(d.dismissed?.includes(key))continue;let task=d.tasks.find(x=>x.remoteKey===key);if(!task&&pref.assignments){const candidates=d.tasks.filter(x=>x.course===c.id&&!x.remoteKey&&assessmentKey(x.name)===assessmentKey(a.name));if(candidates.length===1){task=candidates[0];task.remoteKey=key;task.edited=true}else if(!candidates.length){task={course:c.id,name:a.name,due:dueLabel,remoteKey:key,done:false};d.tasks.push(task);tasks++}}
 if(task){if(pref.assignments&&!task.edited&&dueLabel)task.due=dueLabel;if(pref.submission&&a.submitted&&!task.done&&!task.manualCompletion){task.done=true;confirmed++}}
 }
 }
 d.onqSynced=s.at;d.onqAutoAt=s.at;d.onqAutoBinding=s.binding;d.onqAutoIssues=s.issues;return {tasks,confirmed,marks};
}

function onqCalendar(text){
 if(!/BEGIN:VCALENDAR/i.test(text))throw Error('Choose an exported .ics calendar file.')
 const records=[];let event=null
 const unescape=s=>s.replace(/\\[nN]/g,' ').replace(/\\([,;\\])/g,'$1')
 for(const line of text.replace(/\r?\n[ \t]/g,'').split(/\r?\n/)){
 if(line==='BEGIN:VEVENT'){event={};continue}if(line==='END:VEVENT'){if(event)records.push(event);event=null;continue}if(!event)continue;
 const i=line.indexOf(':');if(i<0)continue;const key=line.slice(0,i).split(';')[0].toUpperCase();if(['SUMMARY','UID','DTSTART','DTEND','DESCRIPTION','CATEGORIES','STATUS','RRULE','RECURRENCE-ID'].includes(key))event[key]={value:unescape(line.slice(i+1)),params:line.slice(0,i)}
 }
 const rows=[];for(const e of records.slice(0,2000)){
 if(e.STATUS?.value==='CANCELLED'||e.RRULE||e['RECURRENCE-ID'])continue;
 const start=e.DTSTART;if(!start||!e.SUMMARY)continue;const m=start.value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);if(!m)continue;
 let date=m[1]+'-'+m[2]+'-'+m[3],minutes=m[4]?+m[4]*60+ +m[5]:null;
 if(m[7]){const dt=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6]));const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(dt);const get=k=>parts.find(p=>p.type===k)?.value;date=get('year')+'-'+get('month')+'-'+get('day');minutes=+get('hour')*60+ +get('minute')}
 else if(m[4]&&/TZID=/i.test(start.params)&&!/TZID="?(America\/Toronto|America\/New_York|Eastern Standard Time)"?(?:;|$)/i.test(start.params))continue;
 const name=e.SUMMARY.value.slice(0,240),code=onqCode(name)||onqCode(e.CATEGORIES?.value)||onqCode(e.DESCRIPTION?.value),time=minutes==null?'':String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');rows.push({name,code,date,minutes,time,uid:String(e.UID?.value||name+'|'+date+'|'+time).slice(0,400)})
 }return rows
}
function mergeOnq(d,rows){let added=0,updated=0,skipped=0;for(const r of rows){const byId=d.courses.find(c=>c.onqId===r.id&&!c.closed);const matches=d.courses.filter(c=>!c.closed&&courseCode(c.code)===r.code&&!c.onqId);if(!byId&&matches.length>1){skipped++;continue}let c=byId||matches[0];if(!c){c={id:'onq-'+r.id,onqId:r.id,code:r.code,name:r.name,items:[],units:3,target:90,closed:false,source:'onQ · review course units'};if(d.courses.some(x=>x.id===c.id)){skipped++;continue}d.courses.push(c);added++}else{c.onqId=r.id;updated++}if(r.syllabus){c.excerpt=r.syllabus;if(!c.items.length){const weights=parse(r.syllabus);if(weights.length&&!conflictingWeights(weights)&&sum(weights,x=>x.weight)===100&&!/drop|lowest|best \d/i.test(r.syllabus)){c.items=weights.map(({name,weight})=>({name,weight}));c.source='onQ · verify syllabus weights'}}}}return {added,updated,skipped}}

function board(d,live,connected){
 return `<div class="section flex between"><h2 class="title">Updates</h2><nav><span class="quiet">${d.onqAutoAt?'onQ checked '+esc(new Date(d.onqAutoAt).toLocaleString()):d.synced?'Last refreshed '+esc(new Date(d.synced).toLocaleString()):d.demo?'Demo data':'Local data'}</span>${(live&&(connected??d.synced)?btn('sync','Refresh Chat2L'):'')+btn('choose','Choose courses','primary')}</nav></div>
 <div class="hero" style="--race:${themeColors[themes.indexOf(d.theme)]}"><div class="hero-copy"><div class="flex"><b>⚑ &nbsp; Task progress</b><select id="theme" aria-label="Progress theme">${themeGroups.map(([label,entries])=>`<optgroup label="${label}">${entries.map(n=>`<option ${n===d.theme?'selected':''}>${n}</option>`).join('')}</optgroup>`).join('')}</select>${btn('avatar','Edit avatar','avatar-edit')}<button type="button" data-act="theme-sound" class="theme-sound" aria-label="Theme sounds" aria-pressed="${d.themeSounds===true}">Sound ${d.themeSounds===true?'on':'off'}</button></div><div class="flex"><strong id="percent"></strong><span id="done"></span></div><div class="finish-caption" hidden><span id="finish-caption" aria-live="polite"></span>${btn('replay','Replay','plain')}</div></div><canvas width="${daymarkArt.width}" height="${daymarkArt.height}" aria-hidden="true"></canvas><div class="hero-progress"><div class="bar" id="task-progress" role="progressbar" aria-label="Task progress" aria-valuemin="0" aria-valuemax="100"></div></div></div>
 <div id="task-boards" class="boards"></div>`
}
const isFutureTask=(task,now)=>!task.done&&Number.isFinite(task.showAt)&&task.showAt>now
const shortTaskDate=new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const shortTaskTime=new Intl.DateTimeFormat('en-CA',{hour:'numeric',minute:'2-digit',timeZone:'UTC'})
const revealLabel=new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/Toronto'})
function taskDue(task,reference){
 if(!Object.hasOwn(task,'dueDate'))return syncDate(task.due,reference)
 if(!validSyncDate(task.dueDate))return null
 const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(task.dueTime)?task.dueTime:''
 return {date:task.dueDate,time,minutes:time?+time.slice(0,2)*60+ +time.slice(3):null}
}
function orderedTaskRows(d,group,today){
 const order=d.taskOrders?.[group]
 const ids=order?.mode==='custom'?order.ids:[]
 const ranks=new Map(ids.map((id,index)=>[id,index]))
 return d.tasks.flatMap((task,index)=>task.group===group&&!task.parentId?[{task,index,due:taskDue(task,today)}]:[])
  .sort((a,b)=>{
   const rankDifference=(ranks.get(a.task.id)??ids.length)-(ranks.get(b.task.id)??ids.length)
   if(rankDifference)return rankDifference
   if(!a.due||!b.due)return Number(!!b.due)-Number(!!a.due)
   return a.due.date.localeCompare(b.due.date)||(a.due.minutes??1440)-(b.due.minutes??1440)
  })
}
const isActiveTask=(task,now)=>!task.done&&!isFutureTask(task,now)
function taskBoards(d,now,expanded){
 const today=campusDate()
 return taskGroups.map(group=>{
  const rows=orderedTaskRows(d,group.group,today).filter(({task})=>!d.courses.some(course=>course.id===task.course&&(course.hidden||course.closed)))
  const future=rows.filter(({task})=>isFutureTask(task,now)).sort((a,b)=>a.task.showAt-b.task.showAt)
  const active=rows.filter(({task})=>isActiveTask(task,now))
  const done=rows.filter(({task})=>task.done)
  function row({task,index},scheduled=false,position=-1,nested=false){
   const due=Object.hasOwn(task,'dueDate')?taskDue(task):null
   const date=due?shortTaskDate.format(Date.parse(due.date))+(due.time?' · '+shortTaskTime.format(Date.parse(due.date+'T'+due.time+'Z')):''):task.due
   return `<div class="task private-task ${nested?'nested-task':''}" data-t="${index}" ${position>=0?'data-task-reorder':''}>
    ${scheduled?'':`<input type="checkbox" data-key="done" aria-label="${task.done?'Reopen':'Complete'} ${esc(task.name)}" ${task.done?'checked':''}>`}
    <div class="grow"><div class="${task.done?'done':''}"><span class="task-name" data-inline="name" tabindex="0" title="Double-click to edit">${esc(task.name)}</span></div>
    ${date?`<small class="task-date">${esc(date)}</small>`:''}
    ${scheduled?`<small class="task-date">Shows ${esc(revealLabel.format(task.showAt))}</small>`:''}<p class="quiet private-note ${task.note?'':'empty-note'}" data-inline="note" tabindex="0" title="Double-click to edit">${esc(task.note||'Add description')}</p>${(task.sub||[]).map((sub,j)=>`<div class="private-sub"><input type="checkbox" aria-label="Complete ${esc(sub.name)}" data-key="private-sub" data-sub="${j}" ${sub.done?'checked':''}> <span data-inline="sub" data-sub="${j}" tabindex="0" title="Double-click to edit">${esc(sub.name)}</span></div>`).join('')}${nested?'':d.tasks.flatMap((child,ci)=>child.parentId&&child.parentId===task.id?[row({task:child,index:ci},isFutureTask(child,now),-1,true)]:[]).join('')}</div>
    ${position>=0?'<span class="task-grip" data-task-grip draggable="true" title="Drag to task centre to nest; edges to reorder" aria-hidden="true"><span class="task-dots"></span></span>':''}
    <details class="task-menu"><summary aria-label="Actions for ${esc(task.name)}"><span class="task-dots" aria-hidden="true"></span></summary>
     <div class="task-menu-panel"><button type="button" data-act="edit-task">Edit task</button>
      ${nested?'<button type="button" data-act="promote-task">Move to top level</button>':''}${position<0?'':`<button type="button" data-act="task-up" ${position===0?'disabled':''}>Move up</button><button type="button" data-act="task-down" ${position===active.length-1?'disabled':''}>Move down</button>`}
     </div></details></div>`
  }
  function fold(key,label,list,scheduled){
   const id=group.group+'-'+key
   return list.length?`<details data-task-fold="${id}" ${expanded.has(id)?'open':''}><summary>${label} (${list.length})</summary>${list.map(entry=>row(entry,scheduled)).join('')}</details>`:''
  }
  const custom=d.taskOrders?.[group.group]?.mode==='custom'
  return `<div class="paint" data-board="${group.group}" style="--accent:${group.color}"><div class="flex">
   <h3>${group.code}</h3><span class="badge">${active.length}</span><span class="grow"></span>
   <select class="task-order" data-task-order="${group.group}" aria-label="Order ${group.code} tasks"><option value="upcoming">Upcoming</option><option value="custom" ${custom?'selected':''}>Custom</option></select>
   <button type="button" class="plain" data-act="task" aria-label="Add ${group.code} task">＋</button></div>
   ${active.map((entry,position)=>row(entry,false,position)).join('')||'<p class="quiet">No open tasks</p>'}${fold('future','Future tasks',future,true)}${fold('done','Completed',done,false)}</div>`
 }).join('')
}

const calendarStyles=`
.task-calendar{margin:20px 0;padding:18px}.task-calendar h2,.task-calendar h3{margin:0}.cal-head{margin-bottom:14px}.cal-filter{display:inline-flex;align-items:center;gap:6px;color:var(--ink);cursor:pointer;white-space:nowrap}
.calendar-layout{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:18px}
.cal-nav{margin:0 0 8px}.cal-nav button{font-size:18px;padding:2px 12px}
.cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}
.cal-grid>small{padding:4px 0}.cal-day{min-height:39px;display:flex;align-items:center;justify-content:center;gap:4px;padding:2px}
.cal-day[aria-current=date]{font-weight:700;border-color:var(--purple)}.cal-day[aria-pressed=true]{background:var(--soft);border-color:var(--purple)}
.cal-count{color:var(--purple);background:var(--soft);border-radius:12px;padding:0 4px;font-size:11px;font-weight:700}
.cal-agenda{border:1px solid var(--edge);border-radius:10px;padding:10px;background:var(--soft)}.cal-agenda ul{overflow:auto;max-height:240px;padding:0;margin:7px 0 0;list-style:none}
.cal-agenda li{border-left:3px solid var(--course-color);padding:6px 8px;margin:0 0 6px;border-radius:5px;background:var(--paper);overflow-wrap:anywhere}
.cal-agenda li small{display:block;margin-top:2px}
@media(max-width:700px){.calendar-layout{grid-template-columns:minmax(0,1fr)}.task-calendar{padding:12px}.cal-day{min-height:36px}}
`
const campusZone='America/Toronto'
const campusDate=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:campusZone}).format(new Date())
const campusClock=new Intl.DateTimeFormat('en-CA',{
 timeZone:campusZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
})
function campusWallTime(instant){
 const parts=Object.fromEntries(campusClock.formatToParts(instant).map(({type,value})=>[type,value]))
 return parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute
}
function campusInstant(date,time){
 const wall=date+'T'+time
 const nominal=Date.parse(wall+'Z')
 if(!Number.isFinite(nominal))return null
 // Check both offsets at a clock change. A repeated time uses its first occurrence.
 const halfDay=12*60*60*1000
 const choices=[nominal-halfDay,nominal+halfDay].map(probe=>nominal-(Date.parse(campusWallTime(probe)+'Z')-probe))
 return choices.sort((a,b)=>a-b).find(candidate=>campusWallTime(candidate)===wall)??null
}
function calendarDate(month,day=1){
 return new Date(month+'-'+String(day).padStart(2,'0')+'T12:00:00Z')
}
function calendarEvents(d,today){
 const showCourses=d.calendarFilters.courses,showOther=d.calendarFilters.other
 const events=[],courseDates=new Map()
 const byId=new Map(d.courses.map(course=>[course.id,course]))
 const byCode=new Map(d.courses.map(course=>[onqCode(course.code),course]))
 const eventKey=(course,event)=>JSON.stringify([course.id,event.date,assessmentKey(event.name)])
 if(showCourses)for(const course of d.courses){
  for(const event of Array.isArray(course.deadlines)?course.deadlines:[]){
   if(!event||!validSyncDate(event.date)||typeof event.name!=='string')continue
   const entry={...event,source:course.code,color:gradeAccent(calc(course))}
   const key=eventKey(course,event)
   events.push(entry)
   if(!courseDates.has(key))courseDates.set(key,[])
   courseDates.get(key).push(entry)
  }
 }
 for(const task of d.tasks){
  const name=task.name.trim()
  if(!name)continue
  const code=task.group===0?onqCode(name+' '+task.due):''
  const course=byId.get(task.course)||(code?byCode.get(code):null)
  if(course?!showCourses:!showOther)continue
  const date=taskDue(task,today)
  if(!date)continue
  const matchingDeadlines=course&&courseDates.get(eventKey(course,{...date,name}))
  if(matchingDeadlines){
   if(task.done)for(const entry of matchingDeadlines)entry.completed=true
   continue
  }
  const group=taskGroups[task.group]
  events.push({...date,name,source:course?.code||group?.code||'Task',
   color:course?gradeAccent(calc(course)):group?.color||'#ae783a',completed:!!task.done})
 }
 return events
}
function calendarHeader(filters){
 return `<div class="flex between cal-head"><div><div class="flex"><h2 id="task-calendar-title">Task calendar</h2>
 <div class="flex" role="group" aria-label="Calendar filters">${Object.entries(calendarFilters).map(([key,label])=>`<label class="cal-filter"><input type="checkbox" data-calendar-filter="${key}" ${filters[key]?'checked':''}> ${label}</label>`).join('')}</div></div>
 <small>Saved deadlines · Toronto time</small></div><button type="button" class="plain" data-act="onq">Daymark Sync</button></div>`
}
function calendar(d,month,selected){
 const today=campusDate(), first=calendarDate(month), year=first.getUTCFullYear(), index=first.getUTCMonth()
 const label=new Intl.DateTimeFormat('en-CA',{month:'long',year:'numeric',timeZone:'UTC'}).format(first)
 const events=calendarEvents(d,today).filter(event=>event.date.startsWith(month+'-')).sort((a,b)=>a.date.localeCompare(b.date)||(a.minutes??1440)-(b.minutes??1440)||a.name.localeCompare(b.name))
 const counts=new Map()
 for(const event of events)counts.set(event.date,(counts.get(event.date)||0)+1)
 const days=new Date(Date.UTC(year,index+1,0)).getUTCDate()
 const cells=Array.from({length:first.getUTCDay()},()=>'<span></span>')
 for(let n=1;n<=days;n++){
  const date=month+'-'+String(n).padStart(2,'0')
  const count=counts.get(date)||0
  cells.push(`<button class="cal-day" data-act="cal-date" data-date="${date}" aria-pressed="${date===selected}" ${date===today?'aria-current="date"':''} title="${date} · ${count} deadlines"><span>${n}</span>${count?`<small class="cal-count">${count}</small>`:''}</button>`)
 }
 const list=selected?events.filter(e=>e.date===selected):events
 const wideDate=date=>new Intl.DateTimeFormat('en-CA',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'}).format(calendarDate(date.slice(0,7),+date.slice(8)))
 const empty=d.calendarFilters.courses||d.calendarFilters.other?'No deadlines in this view.':'Select Courses or Other Tasks to show deadlines.'
 return ` <div class="calendar-layout"><div><div class="flex between cal-nav"><button data-act="cal-prev" aria-label="Previous month">‹</button><strong>${label}</strong><button data-act="cal-next" aria-label="Next month">›</button></div>
 <div class="cal-grid">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day=>`<small>${day}</small>`).join('')}${cells.join('')}</div></div>
 <section class="cal-agenda"><div class="flex between"><h3>${selected?wideDate(selected):'This month'}</h3>${selected?btn('cal-all','Show month','plain'):''}</div>
 ${list.length?`<ul>${list.map(e=>`<li style="--course-color:${e.color}"><strong>${e.completed?`<s>${esc(e.name)}</s>`:esc(e.name)}</strong><small>${esc(e.source)} · ${wideDate(e.date)}${e.time?' · '+esc(e.time):''}${e.status?' · '+esc(e.status):''}${e.completed&&e.status!=='Completed'?' · Completed':''}</small></li>`).join('')}</ul>`:`<p class="quiet">${empty}</p>`}</section></div>`
}

class Planner extends HTMLElement{
 constructor(){super();this.v=this.attachShadow({mode:'open'});this.q=s=>this.v.querySelector(s)
 this.v.addEventListener('click',e=>{
  const menu=e.target.closest('.task-menu')
  this.v.querySelectorAll('.task-menu[open]').forEach(open=>{if(open!==menu)open.open=false})
  const button=e.target.closest('button[data-act]')
  if(button)this.action(button.dataset.act,button)
 })
 this.v.addEventListener('dblclick',e=>{const field=e.target.closest('[data-inline]');if(field){e.preventDefault();this.inlineEdit(field)}})
 this.v.addEventListener('keydown',e=>{
  if(e.key==='F2'&&e.target.matches('[data-inline]')){e.preventDefault();this.inlineEdit(e.target);return}
  const menu=e.target.closest('.task-menu[open]')
  if(menu&&e.key==='Escape'){
   e.preventDefault()
   menu.open=false
   menu.querySelector('summary').focus()
  }
 })
 this.v.addEventListener('input',e=>this.edit(e.target))
 this.v.addEventListener('dragstart',event=>{
  if(event.target.closest('[data-task-grip]')){
   const row=event.target.closest('[data-task-reorder]')
   const task=this.d.tasks[+row.dataset.t]
   this.taskDrag={id:task.id,group:task.group,row}
   row.classList.add('task-dragging')
   this.v.querySelectorAll('.task-menu[open]').forEach(menu=>{menu.open=false})
   event.dataTransfer.effectAllowed='move'
   event.dataTransfer.setData('text/plain',task.name)
  }else if(event.target.matches('.handle')){
   this.drag=event.target.closest('article').dataset.i
   event.dataTransfer.setData('text/plain',this.drag)
  }
 })
 this.v.addEventListener('dragend',()=>{
  this.drag=null
  this.clearTaskDrag()
 })
 this.v.addEventListener('change',e=>{
  if(e.target.id==='course-order'||!['grade','weight','on'].includes(e.target.dataset.key))return
  this.reorderCourseCards()
 })
 this.v.addEventListener('dragover',event=>{
  if(this.taskDrag){
   const row=this.taskDropTarget(event)
   if(this.taskDropRow!==row){
    this.taskDropRow?.removeAttribute('data-task-drop')
    this.taskDropRow=row
   }
   if(row){
    event.preventDefault()
    event.dataTransfer.dropEffect='move'
    row.dataset.taskDrop=this.taskDropDirection(event,row)===0?'inside':this.taskDropDirection(event,row)<0?'before':'after'
   }
  }else if(event.target.closest('article'))event.preventDefault()
 })
 this.v.addEventListener('drop',event=>{
  if(this.taskDrag){
   const row=this.taskDropTarget(event)
   const index=this.d.tasks.findIndex(task=>task.id===this.taskDrag.id)
   this.clearTaskDrag()
   if(!row||index<0)return
   event.preventDefault()
   const direction=this.taskDropDirection(event,row),target=this.d.tasks[+row.dataset.t];
   if(direction===0){if(nestTask(this.d.tasks,this.d.tasks[index].id,target.id)){this.refreshTaskBoards();this.updateCalendar();this.save()}}
   else if(target.group===this.d.tasks[index].group)this.moveTask(index,direction,+row.dataset.t)
   return
  }
  const article=event.target.closest('article')
  if(article&&this.drag!=null){
   event.preventDefault()
   this.move(+this.drag,+article.dataset.i)
   this.drag=null
  }
 })
 }
 connectedCallback(){
  this.onTaskVisibility=()=>{if(!document.hidden&&this.nextTaskAt<=Date.now())this.refreshTaskBoards()}
  document.addEventListener('visibilitychange',this.onTaskVisibility)
 }
 start(){let saved;try{saved=JSON.parse(localStorage.getItem('daymark-w3'))}catch{}this.load(saved??{courses:[],tasks:[]})}
 load(d){this.d=data(d);this.render()}
 save(){if(this.hasAttribute('standalone'))try{localStorage.setItem('daymark-w3',JSON.stringify(this.d))}catch{this.q('#msg').textContent='Storage unavailable. Export to keep changes.'}
 this.dispatchEvent(new CustomEvent('daymark-change',{detail:structuredClone(this.d)}))}
 commit(playSound=false){this.render(playSound);this.save()}
 reorderCourseCards(){
  const grid=this.q('.course-grid')
  const order=visibleCourseOrder(this.d)
  order.forEach((index,position)=>{
   const current=grid.children[position]
   if(+current.dataset.i===index)return
   const card=grid.querySelector('article[data-i="'+index+'"]')
   grid.insertBefore(card,current)
  })
 }
 move(i,j){
  const order=visibleCourseOrder(this.d)
  const from=order.indexOf(i),to=order.indexOf(j)
  if(from<0||to<0||from===to)return
  const slots=[...order].sort((a,b)=>a-b)
  order.splice(to,0,order.splice(from,1)[0])
  const cards=order.map(index=>this.d.courses[index])
  slots.forEach((slot,index)=>{this.d.courses[slot]=cards[index]})
  this.d.courseOrder='custom'
  this.commit()
 }

 render(playSound=false){
 const expanded=this.expandedTaskFolds()
 let d=prefs(this.d);this.toggleAttribute('dark',!!d.dark)
 this.v.innerHTML=`<style>${css}${extra}${artStyles}${calendarStyles}.course-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:18px}.course-grid>article{min-width:0;margin:0}.order-label{display:flex;align-items:center;gap:6px}.order-label select{min-width:0}.course-sources{display:grid;gap:12px}.course-sources>div{display:grid;justify-items:start;gap:3px}.course-choice{margin:10px 0}.courses-empty{margin:0;padding:15px;background:var(--paper);border:1px solid var(--line);border-radius:12px}@media(max-width:850px){.course-grid{grid-template-columns:minmax(0,1fr)}}</style><main>
 <header><div class="flex"><h1><span class="logo">☀</span> Daymark</h1><span class="badge">${d.demo?'Sample workspace':'Academic planner'}</span></div>
 <nav>${btn('import','Import backup')+btn('export','Export')+btn('dark',d.dark?'☀ Light':'☾ Dark')+(this.hosted&&this.connected?btn('disconnect','Disconnect Chat2L','plain'):'')+(d.demo?btn('reset','Clear sample data','plain'):'')}</nav></header><small id="msg"></small>
 ${board(d,!!this.provider,this.hosted?this.connected:undefined)}
 <div id="stats" class="stats"></div>
 <section class="box task-calendar" aria-labelledby="task-calendar-title">${calendarHeader(d.calendarFilters)}<div id="task-calendar-view"></div></section>
 <div class="section flex between"><h2>Courses</h2><nav><label class="order-label">Order by <select id="course-order">${Object.entries(courseOrders).map(([key,label])=>`<option value="${key}" ${d.courseOrder===key?'selected':''}>${label}</option>`).join('')}</select></label>${d.demo&&d.courses.some(c=>c.id==='bio'&&!c.closed&&c.items.some(r=>r.id==='mid'&&!num(r.grade)))?btn('release','Simulate midterm grade','plain'):''}${btn('syll','Read syllabus')+btn('add','＋ Course','primary')}</nav></div>
 ${d.courses.every(c=>c.closed)?`<p class="courses-empty">No active courses yet. ${btn('choose','Choose courses','plain')}</p>`:''}
 <div class="course-grid">${visibleCourseOrder(d).map(i=>{const c=d.courses[i];return `<article data-i="${i}" style="--accent:${gradeAccent(calc(c))}">
 <div class="flex"><span title="Drag to rearrange" draggable="true" class="handle">⠿</span><h2 class="grow">${esc(c.code)}</h2>${btn('settings','⚙','x')}</div>
 <div class="muted">${esc(c.name)}</div>${c.privateNote?`<details><summary>Course notes</summary><p>${esc(c.privateNote)}</p></details>`:''}${c.excerpt?btn('excerpt','Review Chat2L syllabus','plain'):''}
 <div class="score"></div>${c.items.some(x=>x.onqNeedsReview&&x.off)?`<p class="quiet">onQ imported released grades below as excluded rows. Verify assessment weights and tick the rows you want counted.</p>`:''}
 <div class="row"><span></span><small>Assessment</small><small>Grade %</small><small>Weight %</small></div>
 ${c.items.map((r,j)=>`<div data-j="${j}" class="row ${r.off?'off':''}"><input type="checkbox" aria-label="Include assessment" data-key="on" ${r.off?'':'checked'}>${field('name',r.name,'Assessment')+field('grade',r.grade,'Grade','number')+field('weight',r.weight,'Weight','number')+btn('del','×','x')}</div>`).join('')}
 <div class="flex between">${btn('row','＋ Add grade','plain')}<small class="total"></small></div><div class="flex between grade-head"><div><strong>Queen’s grade targets</strong><p class="quiet grade-selection"></p></div><button class="gap-switch" data-act="beg" type="button" role="switch" aria-label="And if I beg?" disabled aria-checked="false"><span>And if I beg?</span><span class="switch-track" aria-hidden="true"></span><span class="switch-state" aria-hidden="true">Off</span></button></div>
 <div class="grade-ladder" aria-label="Grade targets"></div>
 <p class="quiet grade-note" hidden>Skip assumes a zero on the remaining work. Check your syllabus for required assessments.</p>
 <details><summary>Exam marks &amp; breakdown</summary><div class="breakdown"></div></details>
 <button class="finish" data-act="finish">Finish course</button><small class="hint"></small></article>`}).join('')}</div>
 <section class="section box"><div class="flex between"><h2>Personal transcript</h2><nav>${btn('transcript','Import transcript','plain')+btn('past','＋ Past course')}</nav></div><p class="muted">Completed courses only · Unit-weighted GPA</p><div id="history"></div>
 <details><summary>How the 4.00 estimate works</summary><p>Each course letter converts separately before weighting by units. This is a planning estimate. Repeated courses count separately.</p>${scale.map(x=>`<div>${x[1]} ≥ ${x[0]}% &nbsp; · &nbsp; ${x[2]} / 4.30 → ${x[3]} / 4.00</div>`).join('')}</details></section>
 <dialog></dialog></main>`
 this.v.querySelectorAll('article').forEach(a=>this.update(a));this.refreshTaskBoards(expanded,playSound);this.updateCalendar()
 }
 setTaskOrder(group,mode){
  const order=this.d.taskOrders[group]
  if(mode==='custom'&&!order.ids.length){
   order.ids=orderedTaskRows(this.d,group,campusDate()).map(entry=>entry.task.id)
  }
  order.mode=mode
  this.refreshTaskBoards()
  this.q('[data-task-order="'+group+'"]')?.focus()
  this.save()
 }
 taskDropTarget(event){
  const row=event.target.closest('[data-task-reorder]')
  const task=row&&this.d.tasks[+row.dataset.t]
  if(!task||task.id===this.taskDrag.id||this.inlineEditing)return null;
  const direction=this.taskDropDirection(event,row);
  if(direction===0)return this.d.tasks.some(t=>t.parentId===this.taskDrag.id)?null:row;
  return task.group===this.taskDrag.group?row:null
 }
 taskDropDirection(event,row){
  const bounds=row.getBoundingClientRect()
  const y=(event.clientY-bounds.top)/Math.max(bounds.height,1);
  return y<.22?-1:y>.78?1:0
 }
 inlineEdit(field){
  if(this.inlineEditing)return;
  const task=this.d.tasks[+field.closest('[data-t]').dataset.t],kind=field.dataset.inline;
  const sub=kind==='sub'?task.sub[+field.dataset.sub]:null;
  const original=kind==='sub'?sub.name:task[kind]||'';
  const editor=document.createElement(kind==='note'?'textarea':'input');
  editor.className='inline-editor';editor.value=original;editor.setAttribute('aria-label',kind==='note'?'Task description':kind==='sub'?'Subtask name':'Task name');if(kind==='note')editor.rows=3;
  this.inlineEditing=true;field.replaceWith(editor);let finished=false;
  const finish=save=>{if(finished)return;finished=true;this.inlineEditing=false;this.finishInline=null;
   const value=editor.value.trim();if(save&&(value||kind==='note')&&value!==original){if(sub)sub.name=value;else{task[kind]=value;if(kind==='name')task.edited=true}this.save()}
   this.refreshTaskBoards();this.updateCalendar();
   if(this.pendingOnq&&this.d.onqAutoBinding&&!this.q('dialog')?.open)this.applyAutoOnq(this.pendingOnq);
  };
  editor.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(false)}else if(e.key==='Enter'&&(kind!=='note'||e.metaKey||e.ctrlKey)){e.preventDefault();finish(true)}});
  editor.addEventListener('blur',()=>finish(true),{once:true});this.finishInline=()=>finish(true);editor.focus();editor.select();
 }
 clearTaskDrag(){
  this.taskDropRow?.removeAttribute('data-task-drop')
  this.taskDrag?.row.classList.remove('task-dragging')
  this.taskDropRow=null
  this.taskDrag=null
 }
 moveTask(index,direction,targetIndex){
  const task=this.d.tasks[index]
  const rows=orderedTaskRows(this.d,task.group,campusDate())
  const now=Date.now(),visible=task=>isActiveTask(task,now)&&!this.d.courses.some(course=>course.id===task.course&&(course.hidden||course.closed))
  const active=rows.filter(entry=>visible(entry.task))
  const from=active.findIndex(entry=>entry.index===index)
  if(from<0)return
  let to=from+direction
  if(targetIndex!==undefined){
   const target=active.findIndex(entry=>entry.index===targetIndex)
   if(target<0||target===from)return
   to=target+(direction>0?1:0)-(from<target?1:0)
  }
  if(to<0||to>=active.length||from===to)return
  const [moved]=active.splice(from,1)
  active.splice(to,0,moved)
  let position=0
  const ids=rows.map(({task})=>visible(task)?active[position++].task.id:task.id)
  this.d.taskOrders[task.group]={mode:'custom',ids}
  this.refreshTaskBoards()
  const menu=targetIndex===undefined?this.q('[data-t="'+index+'"] .task-menu'):null
  if(menu){
   menu.open=true
   const button=menu.querySelector('[data-act="'+(direction<0?'task-up':'task-down')+'"]:enabled')
   const focusTarget=button||menu.querySelector('summary')
   focusTarget.focus()
  }
  this.save()
 }
 expandedTaskFolds(){
  return new Set(Array.from(this.v.querySelectorAll('[data-task-fold][open]'),fold=>fold.dataset.taskFold))
 }
 refreshTaskBoards(expanded=this.expandedTaskFolds(),playSound=false){
  if(this.inlineEditing){clearTimeout(this.taskTimer);this.taskTimer=setTimeout(()=>{if(this.inlineEditing)this.finishInline();this.refreshTaskBoards()},1000);return}
  const now=Date.now()
  this.q('#task-boards').innerHTML=taskBoards(this.d,now,expanded)
  this.summary(playSound,now)
  clearTimeout(this.taskTimer)
  this.nextTaskAt=this.d.tasks.reduce((next,task)=>isFutureTask(task,now)?Math.min(next,task.showAt):next,Infinity)
  if(Number.isFinite(this.nextTaskAt)){
   this.taskTimer=setTimeout(()=>this.inlineEditing?this.finishInline():this.refreshTaskBoards(),Math.min(this.nextTaskAt-now,2147483647))
  }
 }
 summary(playSound=false,now=Date.now()){
 const d=this.d,[lo,hi]=d.goals
 const tasks=d.tasks.filter(t=>!t.parentId&&!isFutureTask(t,now)&&!d.courses.some(c=>c.id===t.course&&(c.closed||c.hidden)))
 const segments=tasks.map(task=>taskFraction(task,d.tasks,now))
 const total=segments.length,done=segments.filter(fill=>fill===1).length
 const filledSegments=sum(segments,fill=>fill)
 const p=total?filledSegments/total:0
 const label=done+' of '+total+' tasks complete'
 this.q('#done').textContent=label
 const track=this.q('#task-progress')
 track.style.gridTemplateColumns=total?'repeat('+total+',minmax(0,1fr))':'none'
 track.style.gap='min(4px,'+(total?35/total:0)+'%)'
 track.innerHTML=segments.map((_,index)=>{
  const fill=Math.min(1,Math.max(0,filledSegments-index))
  return `<span class="task-segment" style="--filled:${fill*100}%"></span>`
 }).join('')
 const percent=p===1?100:Math.min(99,Math.round(p*100))
 track.setAttribute?.('aria-valuetext',percent+'% progress · '+label)
 track.setAttribute?.('aria-valuenow',percent)
 this.q('#percent').textContent=percent+'%'
 const avatarBtn=this.q('[data-act="avatar"]'); if(avatarBtn) avatarBtn.hidden=!avatarThemes.includes(d.theme)
 this.updateScene(p,false,playSound)
 let old=d.courses.filter(c=>c.closed),all=d.courses.filter(c=>c.closed||calc(c).valid&&calc(c).w>0)
 let units=sum(old,c=>calc(c).s[1]!=='F'?+c.units:0)
 const gpa=(a,k)=>{a=a.filter(c=>!c.transfer);return a.length?fmt(sum(a,c=>calc(c).s[k]*c.units)/sum(a,c=>+c.units)):'—'}
 this.q('#stats').innerHTML=[2,3].map(k=>`<div class="box"><small>${k===2?'Queen’s GPA':'4.00 conversion'}</small><div><b>${gpa(old,k)}</b> / ${k===2?'4.30':'4.00'}</div><small>Projected ${gpa(all,k)}</small></div>`).join('')+`<div class="box"><div class="flex between"><strong>${units} units earned</strong>${btn('goals','Edit unit goals','plain')}</div><div class="bar"><i style="width:${Math.min(100,units*100/hi)}%"></i><em style="left:${lo*100/hi}%"></em></div><div class="flex between"><small>${lo} units · ${Math.max(0,lo-units)} left</small><small>${hi} units · ${Math.max(0,hi-units)} left</small></div></div>`
 this.q('#history').innerHTML=old.map(c=>`<div class="table" data-i="${d.courses.indexOf(c)}"><b>${esc(c.code)}${c.term?`<small style="display:block">${esc(c.term)}</small>`:''}</b><span>${c.units} units</span><span>${c.transcriptGrade?esc(c.transcriptGrade)+' · Transcript':fmt(calc(c).avg)+'% · '+calc(c).s[1]}</span><small>${c.transfer?'Not in GPA':calc(c).s[2]+' / '+calc(c).s[3]}</small>${c.transfer?'Transfer credit':''}</div>`).join('')||'Finish a course to see it here.'
 }
 stopScene(){if(this.frame!=null)cancelAnimationFrame(this.frame);this.frame=null}
 disconnectedCallback(){
  this.stopScene()
  themeAudio.stop()
  clearTimeout(this.taskTimer)
  document.removeEventListener('visibilitychange',this.onTaskVisibility)
 }
 updateScene(progress, replay=false, playSound=false){
  const name=this.d.theme,theme=themes.indexOf(name),canvas=this.q('canvas')
  const state=this.art,sameTheme=state?.theme===theme
  if(sameTheme&&state.canvas===canvas&&state.progress===progress&&!replay)return
  this.stopScene()
  const complete=progress===1
  const newlyComplete=complete&&sameTheme&&state.progress<1
  const caught=name==='Fishing'&&complete
   ? daymarkArt.fishingCatch(replay||newlyComplete)
   : null
  this.art={theme,progress,canvas}
  this.q('.finish-caption').hidden=!complete
  const caption=this.q('#finish-caption')
  const ending=caught?'Caught a '+daymarkArt.fishName(caught).toLowerCase():daymarkArt.endings[theme]
  const from=sameTheme?state.progress:progress
  const extended=['Snowboarding','Campfire','Against the clock'].includes(name)
  const duration=complete?(name==='Against the clock'?4600:extended?3400:1950):520
  if(this.d.themeSounds===true&&(replay||playSound&&(!sameTheme||from!==progress))){
   const finish=replay||newlyComplete
   themeAudio.play(name,finish,duration)
  }
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const animate=typeof requestAnimationFrame==='function'&&!reduced&&(replay||from!==progress)
  if(!animate){
   caption.textContent=complete?ending:''
   daymarkArt.draw(canvas,theme,progress,0,complete?1:0,this.d.avatar,caught)
   return
  }
  caption.textContent=complete?(caught?'Reeling it in…':ending):''
  const start=performance.now()
  const tick=now=>{
   const t=Math.min(1,(now-start)/duration)
   const travel=complete?Math.min(1,t*(extended?4:3.5)):t
   const phase=1-(1-travel)**3
   const p=from+(progress-from)*phase
   const finale=complete?Math.max(0,(t-.25)/.75):0
   if(caught&&finale>0&&caption.textContent!==ending)caption.textContent=ending
   daymarkArt.draw(canvas,theme,p,t*14,finale,this.d.avatar,caught)
   this.frame=t<1?requestAnimationFrame(tick):null
  }
  this.frame=requestAnimationFrame(tick)
 }

 update(a){
 const c=this.d.courses[a.dataset.i],{avg,s,w,total,valid,ready,need,left,earned}=calc(c),q=x=>a.querySelector('.'+x)
 q('score').innerHTML=`<b>${w?fmt(avg)+'%':'—'}</b><span class="grow">${w?s[1]:''}</span><small>${+fmt(w)}% graded</small>`
 q('total').textContent='Weight '+ +fmt(total)+' / 100%'
 let solo=left.length===1?left[0]:null
 this.updateTargets(a)
 const accent = gradeAccent(calc(c))
 a.style.setProperty('--accent',accent)
 this.q('.paint[data-board="'+a.dataset.i+'"]')?.style.setProperty('--accent',accent)
 q('finish').disabled=!ready;q('hint').textContent=ready?'Adds this grade to your personal transcript.':'Enter all counted grades and weights totalling 100%.'
 q('breakdown').innerHTML=`<p>${fmt(earned)} course points earned</p>`+c.items.map((r,j)=>r.off?'':`<div class="flex between"><span>${esc(r.name)}</span><b>${num(r.grade)?fmt(r.grade*r.weight/100):'—'} / ${esc(r.weight)}</b></div>`).join('')+(valid&&solo?`<p>Minimum whole marks for ${esc(c.target)}% · <b class="marks"></b></p><label>Total marks${field('marks',solo.marks,'Total marks','number')}</label><p>What if I score <b class="scenario"></b>?</p><input aria-label="Scenario grade" type="range" data-key="slider" min="0" max="100" value="80"><div class="forecast"></div>`:'')+`<p class="muted">${esc(c.source||'Manual entries')} · Excluded rows are omitted.</p>`+btn('syll','Review syllabus weights','plain')
 if(solo&&valid)this.forecast(a)
 if(c.dropCases)q('hint').textContent+=' Lowest two cases are excluded automatically.'
 }
 updateTargets(article){
  const course = this.d.courses[article.dataset.i]
  const result = calc(course)
  const toggle = article.querySelector('[data-act="beg"]')
  if(!result.ready)delete course.showGradeGaps
  const showGap = result.ready && course.showGradeGaps!==false
  article.querySelector('.grade-note').hidden = !result.valid || result.ready
  article.querySelector('.switch-state').textContent = showGap ? 'On' : 'Off' 
  toggle.disabled = !result.ready
  toggle.title = result.ready ? 'Show the gap to each higher grade' : 'Available when all counted marks are entered'
  toggle.setAttribute('aria-checked',showGap)
  const target = scale.find(row=>row[0]===+course.target)
  article.querySelector('.grade-selection').textContent = 'Selected target · '+(target?target[1]+' · ':'')+course.target+'%'
  article.querySelector('.grade-ladder').innerHTML = scale.map(([cutoff, letter],index)=>{
   const upper = scale[index-1]?.[0]
   const range = index===0 ? '90–100%' : cutoff===0 ? '<50%' : cutoff+'–<'+upper+'%'
   const gap = showGap && result.avg+1e-9<cutoff
   return `<button class="grade-band ${gap?'gap':''}" style="--band:${gradeColors[index]}" data-act="target" data-cutoff="${cutoff}" aria-pressed="${+course.target===cutoff}"><b>${letter}</b><span class="range">${esc(range)}</span><span class="estimate">${gradeRequirement(result,cutoff,showGap)}</span></button>`
  }).join('')
 }
 forecast(a){let c=this.d.courses[a.dataset.i],{left,need,earned}=calc(c),r=left[0],slider=a.querySelector('input[type=range]').value
 a.querySelector('.marks').textContent=r.marks>0&&Number.isInteger(+r.marks)?need>100.00000001?'Out of reach':Math.max(0,Math.ceil(need*r.marks/100-1e-9))+'/'+r.marks+' marks':'Enter a total'
 a.querySelector('.scenario').textContent=slider+'%';a.querySelector('.forecast').textContent=fmt(earned+slider*r.weight/100)+'% projected course grade'}
 edit(t){
 const k=t.dataset.key,a=t.closest('article'),task=t.closest('[data-t]')
 if(t.dataset.taskOrder!==undefined)return this.setTaskOrder(+t.dataset.taskOrder,t.value)
 const filter=t.dataset.calendarFilter
 if(Object.hasOwn(calendarFilters,filter)){
  this.d.calendarFilters[filter]=t.checked
  this.updateCalendar()
  this.save()
  return
 }
 if(t.id==='course-order'){
  this.d.courseOrder=t.value
  this.reorderCourseCards()
  this.save()
  return
 }
 if(t.dataset.avatar){this.avatarDraft=daymarkArt.normalizeAvatar({...this.avatarDraft,[t.dataset.avatar]:t.value});this.previewAvatar();return}
 if(t.id==='theme'){this.d.theme=t.value;this.q('.hero').style.setProperty('--race',themeColors[themes.indexOf(t.value)]);this.summary(true);this.save();return}
 if(!k)return
 if(task&&k==='private-sub'){
  this.d.tasks[task.dataset.t].sub[+t.dataset.sub].done=t.checked
  this.summary(t.checked)
  this.save()
  return
 }
 if(task&&k==='done'){
  const current=this.d.tasks[task.dataset.t]
  current.manualCompletion=true
  current.done=t.checked
  this.refreshTaskBoards(undefined,t.checked)
  this.updateCalendar()
  this.save()
  return
 }
 else if(a){let c=this.d.courses[a.dataset.i]
 if(k==='slider')return this.forecast(a)
 if(k==='marks'){calc(c).left[0].marks=t.value;this.forecast(a)}
 else{let row=t.closest('[data-j]'),r=c.items[row.dataset.j];if(k==='on'){r.off=!t.checked;row.classList.toggle('off',r.off)}else {r[k]=t.value;if(k==='grade'){delete r.onqAutoGrade;r.onqManualGrade=true}}
 if(c.dropCases&&k==='grade'&&r.isCase){
 const cases=c.items.filter(x=>x.isCase)
 if(cases.length===10&&cases.every(x=>num(x.grade))){
 const dropped=cases.sort((a,b)=>a.grade-b.grade).slice(0,2)
 c.items.forEach((x,j)=>{if(x.isCase){x.off=dropped.includes(x);let el=a.querySelector('[data-j="'+j+'"]');el.classList.toggle('off',x.off);el.querySelector('input').checked=!x.off}})
 }}
 if(k==='on'&&r.isCase)c.dropCases=false
 this.update(a)}}
 else return
 this.summary();this.save()
 }

 modal(title,body){
 let box=this.q('dialog');box.innerHTML=`<div class="flex between"><h2>${esc(title)}</h2>${btn('close','×','x')}</div>${body}<output class="warn"></output>`;if(!box.open)box.showModal()
 }
 chooseCourses(){
  const active=this.d.courses.map((course,index)=>({course,index})).filter(({course})=>!course.closed)
  const choices=active.map(({course,index})=>`<label class="flex course-choice"><input type="checkbox" data-show="${index}" aria-label="Show ${esc(course.code)}" ${course.hidden?'':'checked'}><span><b>${esc(course.code)}</b> ${esc(course.name)}</span></label>`).join('')
  const chat2lLabel=this.connected?'Refresh Chat2L courses':'Connect Chat2L'
  this.modal('Choose courses',`<div class="course-sources">
   <div>${btn('onq','Set up Daymark Sync','primary')}<small>Recommended for Queen’s onQ. Import your selected courses from Chrome.</small></div>
   <div>${btn('sync',chat2lLabel)}<small>Import courses already synced to your Chat2L account.</small></div>
   <div>${btn('add','Add a course manually')}<small>Enter a course and add your assessments yourself.</small></div>
  </div>${choices?`<hr><h3>Visible courses</h3>${choices}${btn('picked','Save choices','primary')}`:''}`)
 }
 taskEditor(group,index=-1){
  const task=this.d.tasks[index]
  const due=task?taskDue(task,campusDate()):null
  const scheduled=task?isFutureTask(task,Date.now()):false
  const originalShowAt=task?.showAt
  const show=scheduled?campusWallTime(task.showAt).split('T'):[campusDate(),'09:00']
  this.modal(task?'Edit task':'Add task',`<form class="task-editor" id="task-editor">
   <label>Task<input name="name" value="${esc(task?.name)}" required autofocus></label>
   <fieldset><legend>Due date and time</legend><div class="task-date-fields">
    <label>Date<input type="date" name="dueDate" value="${due?.date||''}"></label>
    <label>Time<input type="time" name="dueTime" value="${due?.time||''}"></label>
   </div></fieldset>
   <label>Show<select name="show"><option value="now">Now</option><option value="later" ${scheduled?'selected':''}>Later</option></select></label>
   <fieldset id="task-reveal" ${scheduled?'':'hidden disabled'}><legend>Show on</legend><div class="task-date-fields">
    <label>Date<input type="date" name="showDate" value="${show[0]}" required></label>
    <label>Time<input type="time" name="showTime" value="${show[1]}" required></label>
   </div></fieldset>
   <small class="quiet">Dates and times use Toronto time.</small>
   <label>Source or details<input name="source" value="${esc(task?.due)}"></label>
   <label>Notes<textarea name="note" rows="3">${esc(task?.note)}</textarea></label>
   <div class="flex between task-actions">
    ${task?'<button type="button" data-act="delete-task" class="task-delete">Delete task</button>':'<span></span>'}
    <div class="flex"><button type="button" data-act="close">${task?'Close':'Cancel'}</button><button type="submit" class="primary">${task?'Done':'Add task'}</button></div>
   </div></form>`)
  const form=this.q('#task-editor')
  const controls=form.elements
  controls.show.onchange=()=>{
   const reveal=this.q('#task-reveal')
   reveal.hidden=reveal.disabled=controls.show.value!=='later'
  }
  if(task)form.querySelector('[data-act="delete-task"]').onclick=()=>{
   if(!confirm('Delete this task and its checklist? Nested full tasks will be moved back to the top level.'))return
   for(const child of this.d.tasks)if(child.parentId===task.id)delete child.parentId;
   this.d.tasks.splice(index,1)
   if(task.remoteKey&&!(this.d.dismissed||[]).includes(task.remoteKey))(this.d.dismissed??=[]).push(task.remoteKey)
   this.q('dialog').close()
   this.commit()
  }
  const saveTask=close=>{
   const err=message=>{this.q('dialog output').textContent=message}
   const values=Object.fromEntries(new FormData(form))
   const name=values.name.trim(),dueDate=values.dueDate,dueTime=values.dueTime
   if(!name)return err('Enter a task name.')
   if(dueTime&&!dueDate)return err('Choose a due date for that time.')
   const showAt=values.show!=='later'?null:
    scheduled&&values.showDate===show[0]&&values.showTime===show[1]?originalShowAt:campusInstant(values.showDate,values.showTime)
   if(values.show==='later'&&showAt===null)return err('Choose a valid date and time in Toronto.')
   const result=task||{id:'task-'+crypto.randomUUID(),group,sub:[],done:false}
   const before=JSON.stringify(result)
   const currentDue=task?taskDue(task,campusDate()):null
   const dateChanged=dueDate!==(currentDue?.date||'')||dueTime!==(currentDue?.time||'')
   if(!task||dateChanged){
    result.dueDate=dueDate
    result.dueTime=dueTime
   }
   if(showAt!==null)result.showAt=showAt
   else delete result.showAt
   if(task&&(result.name!==name||result.due!==values.source.trim()||dateChanged))result.edited=true
   Object.assign(result,{name,due:values.source.trim(),note:values.note.trim()})
   if(!task)this.d.tasks.push(result)
   if(close){this.q('dialog').close();this.commit();return}
   this.q('dialog output').textContent='Changes save automatically.'
   if(before!==JSON.stringify(result)){this.refreshTaskBoards();this.updateCalendar();this.save()}
  }
  form.onsubmit=event=>{event.preventDefault();saveTask(true)}
  if(task){
   form.addEventListener('input',event=>{if(event.target!==controls.show)saveTask(false)})
   form.addEventListener('change',()=>saveTask(false))
  }
  form.elements.name.focus()
 }
 avatarMenu(){
  const a=daymarkArt.normalizeAvatar(this.avatarDraft),choices=daymarkArt.avatarChoices
  const select=(key,label)=>`<label>${label}<select data-avatar="${key}" aria-label="${label}">${choices[key].map(v=>`<option ${a[key]===v?'selected':''}>${v}</option>`).join('')}</select></label>`
  const color=(key,label)=>`<label>${label}<input type="color" data-avatar="${key}" aria-label="${label}" value="${a[key]}"></label>`
  this.modal('Edit avatar',`<p>Make the pixel character yours. Your avatar is used in ${avatarThemes.join(', ')}. Sport scenes use their own clothing and equipment; appearance settings still apply.</p><div class="avatar-studio"><div class="avatar-preview"><canvas id="avatar-preview" width="240" height="180" aria-label="Avatar preview"></canvas><small>Live preview</small><canvas id="avatar-scene" width="460" height="112" aria-label="Walk home scene preview"></canvas></div><div class="avatar-fields"><h3>Appearance</h3><div class="fields">${color('skin','Skin tone')+select('build','Body build')+select('hairStyle','Hair style')+color('hair','Hair colour')+select('facialHair','Facial hair')}</div><h3>Clothing</h3><div class="fields">${select('outfit','Top style')+color('top','Top colour')+color('bottom','Trousers colour')+color('shoes','Shoe colour')}</div><h3>Accessories</h3><div class="fields">${select('accessory','Accessory')+color('accessoryColor','Accessory colour')}</div></div></div><div class="flex between avatar-actions"><div class="flex">${btn('avatar-random','Randomize')+btn('avatar-reset','Reset')}</div><div class="flex">${btn('close','Cancel')+btn('avatar-save','Save avatar','primary')}</div></div>`)
  this.previewAvatar()
 }
 previewAvatar(){daymarkArt.preview(this.q('#avatar-preview'),this.avatarDraft);const idx=avatarThemes.includes(this.d.theme)?themes.indexOf(this.d.theme):themes.indexOf('Walk home');daymarkArt.draw(this.q('#avatar-scene'),idx,.52,1.6,0,this.avatarDraft)}
 reviewSyllabus(code,text){this.syllabus(text,this.d.courses.findIndex(c=>!c.closed&&c.code===code),code)}
 transcript(){
 this.modal('Import transcript',`<p>Upload a text-based Queen’s unofficial transcript PDF or paste its course rows. Files are read in this browser; no transcript is sent to Chat2L. Review the results before importing.</p>
 <input type="file" id="transcript-file" accept=".pdf,.txt,.tsv,.md"><p id="transcript-status" class="muted"></p>
 <textarea id="transcript-text" rows="6" placeholder="Fall 2025&#10;ANAT 100 Human Anatomy 3.00 3.00 A+ 12.900&#10;CHEM 112 General Chemistry 6.00 A"></textarea>
 <div class="flex between">${btn('transcript-example','Try an example','plain')+btn('transcript-scan','Extract courses','primary')}</div><div id="transcript-review"></div>`)
 const area=this.q('#transcript-text'),status=this.q('#transcript-status')
 area.oninput=()=>this.q('#transcript-review').innerHTML=''
 this.q('#transcript-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;area.value='';area.oninput();status.textContent='Reading locally…';try{area.value=/\.pdf$/i.test(file.name)?await pdf(file):await file.text();if(!area.isConnected)return;status.textContent=area.value.trim()?'Check extracted text against your transcript.':'No text found. Paste the course rows instead.';this.scanTranscript()}catch{status.textContent='Cannot read this file. Paste course rows instead.'}}
 }
 scanTranscript(){
 const rows=parseTranscript(this.q('#transcript-text').value);this.transcriptRows=rows
 const options=grade=>'<option value="">Choose grade</option>'+importGrades.map(g=>`<option ${g===grade?'selected':''} value="${g}">${g==='IP'?'IP · In progress':g}</option>`).join('')
 this.q('#transcript-review').innerHTML=`<p><b>${rows.length} course rows detected</b> · Edit or exclude rows below. Only A+ through F and in-progress courses are supported. Other grades or missing fields require review; do not substitute an incorrect grade.</p><p class="muted">Existing completed courses are skipped; matching active courses with a final grade are archived without deleting their assessments. Repeated courses with distinct terms are separate. Importing into the demo removes sample data.</p>`+rows.map((row,i)=>`<div data-tr="${i}" style="border-top:1px solid var(--line);padding:10px 0"><div class="flex"><input type="checkbox" aria-label="Include ${esc(row.code)}" data-tr-include ${row.selected?'checked':''}><b class="grow">${esc(row.code)}</b><small>${row.selected?'Detected':'Review needed'}</small></div><div class="fields"><label>Course code${field('code',row.code,'Course code')}</label><label>Course title${field('title',row.name,'Course title')}</label><label>Units${field('units',row.units,'Units','number')}</label><label>Grade<select data-key="letter" aria-label="Grade">${options(row.grade)}</select></label><label>Term${field('term',row.term,'Term')}</label></div><small>${esc(row.source)}</small></div>`).join('')+(rows.length?btn('transcript-apply','Import selected courses','primary'):'<p>No course rows found. Paste one course per line: CODE Title Units Grade.</p>')
 }
 syllabus(text='',i=-1,code=''){
 this.index=i
 this.modal('Read syllabus',`<p>Choose a text-based PDF or paste the assessment section from Chat2L. Use one section and grading scheme at a time.</p>
 <input type="file" id="file" accept=".pdf,.txt,.md"><p id="status"></p>
 <textarea rows="7" id="text" placeholder="Midterm 30%&#10;Coursework 30%&#10;Final exam 40%">${esc(text)}</textarea>
 <div class="flex between">${btn('example','Try an example','plain')+btn('scan','Extract weights','primary')}</div>
 <p>Apply to</p><select id="dest" style="width:100%"><option value="-1">New course</option>${this.d.courses.map((c,j)=>c.closed?'':`<option value="${j}" ${i===j?'selected':''}>${esc(c.code)}</option>`).join('')}</select>
 <p id="newcode">${field('code',code,'New course code')}</p><div id="review"></div>`)
 const q=s=>this.q(s)
 const dest=q('#dest');dest.onchange=()=>q('#newcode').hidden=dest.value!=='-1';dest.onchange()
 q('#text').oninput=()=>q('#review').innerHTML=''
 q('#file').onchange=async e=>{let f=e.target.files[0];if(!f)return
 let status=q('#status'),area=q('#text');area.value='';area.oninput();status.textContent='Reading locally…'
 try{area.value=/\.pdf$/i.test(f.name)?await pdf(f):await f.text();status.textContent='Check the extracted text and remove unrelated sections.';if(area.isConnected)this.scan()}catch{status.textContent='Could not read this file. Paste the assessment table below.'}}
 if(text)this.scan()
 }
 scan(){
 let t=this.q('#text').value,rows=parse(t);this.rows=rows
 this.q('#review').innerHTML=rows.length?`<p><b>Review weights</b> · Check against the original table. Untick unrelated rows. Matched names keep their marks. Unmatched existing rows stay excluded for review.</p>${rows.some(r=>r.duplicates)?'<p class="muted">Repeated descriptions with the same weight were merged.</p>':''}${(conflictingWeights(rows)||/drop|lowest|best \d|online.*blended|blended.*online/i.test(t)||sum(rows,r=>r.weight)>100)?'<p class="warn">Check section choices and drop rules. Apply those rules manually.</p>':''}${rows.map((r,j)=>`<div class="task"><input type="checkbox" checked data-p="${j}"><span class="grow">${esc(r.name)}</span><b>${r.weight}%</b></div><small>${esc(r.source)}</small>`).join('')}<p id="count"></p>${btn('apply','Apply weights','primary')}`:'<p>No clear weights found. Paste one assessment and percentage per line.</p>'
 if(rows.length){this.q('#review').onchange=()=>this.count();this.count()}
 }
 count(){let rows=Array.from(this.v.querySelectorAll('[data-p]:checked'),x=>this.rows[x.dataset.p]),total=sum(rows,r=>r.weight)
 this.q('#count').textContent=+fmt(total)+' / 100% selected'+(conflictingWeights(rows)?' · Select only one weight per assessment.':'');this.q('[data-act=apply]').disabled=Math.abs(total-100)>1e-6||conflictingWeights(rows);return rows}
 updateCalendar(){
  this.month ??= campusDate().slice(0,7)
  this.q('#task-calendar-view').innerHTML=calendar(this.d,this.month,this.selectedDate)
 }
 async sync(){
 if(!this.provider)return this.modal('Connect Chat2L','<p>This offline copy uses saved data. Start the local connector in the developer kit and open its address to sign in. You can also import a backup or read a syllabus here.</p>')
 if(this.busy)return
 this.busy=true
 try{
 let old=this.d,first=!old.synced
 if(first&&!this.hosted&&!confirm('Connect your Chat2L account to read current courses, syllabus excerpts and upcoming deadlines?'))return
 this.q('#msg').textContent='Reading Chat2L…'
 const results=await this.provider(first?null:old.courses.filter(c=>!c.hidden&&!c.closed&&c.remote).map(c=>c.code))
 if(old!==this.d)return
 let d=old.demo?prefs({courses:[],tasks:[],goals:old.goals,dark:old.dark,theme:old.theme,avatar:old.avatar,themeSounds:old.themeSounds,calendarFilters:old.calendarFilters,taskOrders:old.taskOrders}):old
 let notes=[]
 for(const rec of results){
 let c=d.courses.find(x=>!x.closed&&courseCode(x.code)===courseCode(rec.code))||d.courses.find(x=>x.closed&&courseCode(x.code)===courseCode(rec.code))
 if(!c){if(d.courses.some(x=>x.code===rec.code))continue
 c={id:'sync-'+rec.code,code:rec.code,name:rec.name,items:[],units:3,target:90,closed:false,hidden:!first};d.courses.push(c)}
 c.remote=true
 if(Array.isArray(rec.deadlines))c.deadlines=rec.deadlines
 if(c.hidden||c.closed)continue
 if(rec.syllabus){
 c.excerpt=rec.syllabus
 let rows=parse(rec.syllabus)
 if(!c.items.length&&!conflictingWeights(rows)&&sum(rows,x=>x.weight)===100&&!/drop|lowest|best \d|online.*blended|blended.*online/i.test(rec.syllabus)){
 c.items=rows.map(({name,weight})=>({name,weight}));c.source='Chat2L · Verify proposed weights'
 }
 }else notes.push(rec.code+' · Syllabus unavailable')
 if(!c.items.length)notes.push(rec.code+' · Review syllabus weights')
 if(rec.warning)notes.push(rec.code+' · '+rec.warning)
 for(let t of rec.tasks){
 const id=c.id+'|'+t.name
 if(d.dismissed?.includes(id))continue
 let found=d.tasks.find(x=>x.remoteKey===id)
 if(!found)d.tasks.push({...t,course:c.id,remoteKey:id})
 else if(!found.edited)found.due=t.due
 }
 }
 d.synced=Date.now();this.d=prefs(d);this.commit()
 this.q('#msg').textContent=notes.join(' · ')||'Chat2L checked. Review syllabus weights before relying on projections.'
 }catch(e){this.q('#msg').textContent='Chat2L refresh failed. '+e.message}finally{this.busy=false}
 }


 receiveAutoOnq(raw){const s=autoSnapshot(raw);if(this.d.onqAutoBinding&&this.d.onqAutoBinding!==s.binding){this.q('#msg').textContent='Daymark Sync: different extension profile. Export and use a separate browser profile or reset the sync connection.';return 'mismatch'}if(this.d.onqAutoAt>=s.at)return 'current';this.pendingOnq=s;
  const pending=this.q('#onq-pending')
  if(pending)pending.innerHTML=this.pendingOnqMarkup()
  if(!this.d.onqAutoBinding){this.q('#msg').textContent='Daymark Sync snapshot ready. Open Daymark Sync to approve automatic imports.';return 'approval'}
  if(this.inlineEditing||this.q('dialog')?.open||this.v.activeElement?.matches('input,textarea,select')){this.q('#msg').textContent='Daymark Sync: update queued until you finish editing.';return 'deferred'}this.applyAutoOnq(s);return 'applied'}
 applyAutoOnq(s){const next=this.d.demo?prefs({courses:[],tasks:[],goals:this.d.goals,dark:this.d.dark,theme:this.d.theme,avatar:this.d.avatar,themeSounds:this.d.themeSounds,calendarFilters:this.d.calendarFilters,taskOrders:this.d.taskOrders}):structuredClone(this.d);const r=mergeAutoOnq(next,s);this.d=prefs(next);this.pendingOnq=null;this.commit();this.q('#msg').textContent=`onQ checked ${s.courses.length} courses · ${r.tasks} tasks added · ${r.confirmed} confirmed submissions · ${r.marks} matched grades. ${s.issues.length?s.issues.length+' notices in Daymark Sync.':''}`}
 pendingOnqMarkup(){
  const s=this.pendingOnq,d=this.d
  return s?`<p><b>${s.courses.length} course(s) ready:</b> ${s.courses.map(c=>esc(c.code)).join(', ')}. ${d.onqAutoBinding?'Apply pending update.':'Approve this extension profile once to allow subsequent automatic imports.'}</p>${btn('auto-onq-apply',d.onqAutoBinding?'Apply update':'Approve automatic imports','primary')}`:''
 }
 autoOnqMenu(){const d=this.d;const link=(x)=>x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--purple)">${esc(x.name)}</a>`:esc(x.name);const details=d.courses.filter(c=>c.onqDetails).map(c=>`<details><summary>${esc(c.code)} · synced records</summary><h3>Announcements</h3>${(c.onqDetails.announcements||[]).map(x=>`<p>${link(x)}</p>`).join('')||'<p class="quiet">None captured</p>'}<h3>Course documents</h3>${(c.onqDetails.documents||[]).map(x=>`<p>${link(x)}</p>`).join('')||'<p class="quiet">None captured</p>'}<h3>Released grades / displayed weights</h3>${(c.onqDetails.grades||[]).map(x=>`<div class="flex between"><span>${esc(x.name)}</span><small>${x.grade===null?'Not graded':fmt(x.grade)+'%'}${x.weightText?' · '+esc(x.weightText):''}</small></div>`).join('')||'<p class="quiet">None captured</p>'}${(c.onqDetails.grades||[]).some(x=>x.weight!==null)?`<button data-act="onq-grade-weights" data-idx="${d.courses.indexOf(c)}">Review captured weights</button>`:''}<p class="quiet">New released grades are added as excluded rows until you verify their weights. Existing manual marks are preserved. Verify weight categories in onQ.</p></details>`).join('');
 const setup=this.hosted&&!d.onqAutoBinding?`<p><a href="/downloads/Daymark-Sync-v0.2.2.zip" download>Download Daymark Sync for Chrome</a></p>
 <ol><li>Unzip the download. In <b>chrome://extensions</b>, turn on Developer mode and choose <b>Load unpacked</b>. Select the <b>Daymark-Sync</b> folder.</li>
 <li>Sign in to Queen’s onQ. Open the extension, grant access, choose your courses, and enable automatic sync.</li>
 <li>Return to Daymark and approve the first import here. If the extension has a snapshot ready, select <b>Send latest snapshot</b> in its popup.</li></ol>`:''
 this.modal('Daymark Sync · onQ',`${setup}<p>Hourly read-only synchronization runs in the Chrome extension while Chrome is open and onQ is signed in. Enable or pause it from the extension popup. Data stays in this browser.</p><p class="muted">${d.onqAutoAt?'Last import: '+esc(new Date(d.onqAutoAt).toLocaleString()):'No hourly snapshot imported yet.'}</p><div id="onq-pending">${this.pendingOnqMarkup()}</div>${(d.onqAutoIssues||[]).length?`<details><summary>Last import notices</summary>${d.onqAutoIssues.map(x=>`<p class="quiet">${esc(x)}</p>`).join('')}</details>`:''}${details}<hr><label>Course snapshot (.json)<input id="onq-file" type="file" accept=".json,application/json"></label>${btn('onq-read','Review snapshot')}<hr><label>onQ calendar export (.ics)<input id="onq-ics" type="file" accept=".ics,text/calendar"></label>${btn('onq-calendar-read','Review calendar events')}<p class="quiet">Document links are indexed; PDFs are not automatically downloaded. Calendar events from .ics are not verified closing deadlines.</p>${d.onqAutoBinding?btn('auto-onq-reset','Forget sync connection','plain'):''}`)}
 reviewOnq(raw){const rows=onqSnapshot(raw);this.onqRows=rows;this.modal('Review onQ courses',`<p>Only checked courses are imported. Existing grades are preserved. New courses default to 3 units; review them manually.</p>${rows.map((r,i)=>`<label class="flex" style="margin:12px 0"><input type="checkbox" data-onq-course="${i}" checked><span><b>${esc(r.code)}</b> · ${esc(r.name)}${r.syllabus?' · syllabus captured':''}</span></label>`).join('')}${btn('onq-apply','Merge selected courses','primary')}`)}
 reviewOnqCalendar(rows){if(this.d.demo)throw Error('Import your actual courses first.');const active=this.d.courses.filter(c=>!c.closed);if(!active.length)throw Error('Add or import courses first.');this.onqEvents=rows.slice(0,300);this.modal('Review onQ calendar events',`<p>Choose events and match each to a course. Dates are calendar event starts in Toronto time; they may not be submission deadlines.</p>${this.onqEvents.map((r,i)=>{const matches=active.filter(c=>courseCode(c.code)===r.code),matched=matches.length===1?matches[0]:null;return `<div style="border-bottom:1px solid var(--line);padding:10px 0"><label class="flex"><input type="checkbox" data-onq-event="${i}" ${matched&&r.date>=campusDate()?'checked':''}><span>${esc(r.name)} · ${esc(r.date)} ${esc(r.time)}</span></label><select data-onq-match="${i}" aria-label="Match course"><option value="">Choose course</option>${active.map(c=>`<option value="${esc(c.id)}" ${matched===c?'selected':''}>${esc(c.code)}${c.term?' · '+esc(c.term):''}</option>`).join('')}</select></div>`}).join('')||'<p>No supported calendar events found.</p>'}${btn('onq-calendar-apply','Import selected events','primary')}`)}

 action(act,b){
 const a=b.closest('[data-i]'),i=a?+a.dataset.i:-1,d=this.d,cs=d.courses,c=cs[i],q=s=>this.q(s),val=k=>q('dialog [data-key='+k+']').value.trim(),err=t=>q('output').textContent=t
 switch(act){
 case 'avatar':if(!avatarThemes.includes(d.theme))return;this.avatarDraft=daymarkArt.normalizeAvatar(d.avatar);return this.avatarMenu()
 case 'avatar-reset':this.avatarDraft=daymarkArt.normalizeAvatar();return this.avatarMenu()
 case 'avatar-random':{const colors=['#285a88','#be624d','#326b59','#8567a8','#e7b95a','#c0c6d1','#2c3448'];const pick=a=>a[Math.floor(Math.random()*a.length)];this.avatarDraft=daymarkArt.normalizeAvatar({...this.avatarDraft,...Object.fromEntries(Object.entries(daymarkArt.avatarChoices).map(([k,v])=>[k,pick(v)])),top:pick(colors),bottom:pick(colors),shoes:pick(colors),accessoryColor:pick(colors)});return this.avatarMenu()}
 case 'avatar-save':d.avatar=daymarkArt.normalizeAvatar(this.avatarDraft);q('dialog').close();this.art=null;this.summary();this.save();return
 case 'disconnect':return this.disconnectHosted?.()
 case 'close':return q('dialog').close()
 case 'reset':if(d.demo&&confirm('Clear the sample courses and tasks? Export any edits first.')){this.d={courses:[],tasks:[],dark:d.dark,theme:d.theme,avatar:d.avatar,goals:d.goals,themeSounds:d.themeSounds,calendarFilters:d.calendarFilters};break}return
 case 'dark':d.dark=!d.dark;break
 case 'release':cs.find(x=>x.id==='bio').items.find(r=>r.id==='mid').grade=98;break
 case 'target':{
  const cutoff=Number(b.dataset.cutoff)
  if(!scale.some(row=>row[0]===cutoff))return
  c.target=cutoff
  this.update(a)
  a.querySelector('[data-cutoff="'+cutoff+'"]').focus()
  this.save()
  return
 }
 case 'beg':
  if(!calc(c).ready)return
  c.showGradeGaps = c.showGradeGaps===false
  this.updateTargets(a)
  this.save()
  return
 case 'theme-sound':
  d.themeSounds=d.themeSounds!==true
  b.textContent=d.themeSounds?'Sound on':'Sound off'
  b.setAttribute('aria-pressed',String(d.themeSounds))
  if(d.themeSounds)themeAudio.play(d.theme,false,520)
  else themeAudio.stop()
  this.save()
  return
 case 'replay':return this.updateScene(1,true)
 case 'cal-prev':case 'cal-next':{
  const month=calendarDate(this.month)
  month.setUTCMonth(month.getUTCMonth()+(act==='cal-prev'?-1:1))
  this.month=month.toISOString().slice(0,7)
  this.selectedDate=null
  this.updateCalendar()
  q('[data-act="'+act+'"]')?.focus()
  return
 }
 case 'cal-date':
  this.selectedDate=b.dataset.date
  this.updateCalendar()
  q('[data-date="'+this.selectedDate+'"]')?.focus()
  return
 case 'cal-all':this.selectedDate=null;return this.updateCalendar()
 case 'onq-grade-weights':{const idx=+b.dataset.idx,c=d.courses[idx];if(!c)return;const text=(c.onqDetails?.grades||[]).filter(x=>x.weight!==null).map(x=>x.name+' '+x.weight+'%').join('\n');return this.syllabus(text,idx,c.code)}
 case 'onq':return this.autoOnqMenu()
 case 'auto-onq-apply':{const s=this.pendingOnq;if(!s)return err('No snapshot ready.');if(d.demo&&!confirm('Replace sample data with your actual courses? Export sample edits first.'))return;if(d.onqAutoBinding&&d.onqAutoBinding!==s.binding)return err('Different extension profile.');return this.applyAutoOnq(s)}
 case 'auto-onq-reset':{if(!confirm('Forget the extension connection? Imported academic data will be retained. Pause the extension first.'))return;delete d.onqAutoBinding;delete d.onqAutoAt;this.pendingOnq=null;this.commit();return}
 case 'onq-read':{const f=q('#onq-file')?.files[0];if(!f)return err('Select a snapshot.');if(f.size>8000000)return err('Snapshot too large.');return f.text().then(t=>{const raw=JSON.parse(t);if(raw.format==='daymark-onq-auto-v2'){const snap=autoSnapshot(raw);if(d.onqAutoBinding&&d.onqAutoBinding!==snap.binding)throw Error('Different extension profile.');this.pendingOnq=snap;this.autoOnqMenu()}else this.reviewOnq(raw)}).catch(e=>err(e.message))}
 case 'onq-apply':{const rows=this.onqRows?.filter((r,i)=>q('[data-onq-course="'+i+'"]')?.checked);if(!rows?.length)return err('Select at least one course.');if(d.demo&&!confirm('Replace sample workspace with imported courses? Export first if you want to preserve your sample edits.'))return;const next=d.demo?prefs({courses:[],tasks:[],goals:d.goals,dark:d.dark,theme:d.theme,avatar:d.avatar,themeSounds:d.themeSounds,calendarFilters:d.calendarFilters,taskOrders:d.taskOrders}):structuredClone(d);const result=mergeOnq(next,rows);next.onqSynced=Date.now();this.d=prefs(next);this.commit();this.q('#msg').textContent=`onQ import: ${result.added} added, ${result.updated} matched, ${result.skipped} skipped. Check units and syllabus weights.`;return}
 case 'onq-calendar-read':{const f=q('#onq-ics')?.files[0];if(!f)return err('Choose an .ics file.');if(f.size>8000000)return err('Calendar too large.');return f.text().then(t=>this.reviewOnqCalendar(onqCalendar(t))).catch(e=>err(e.message))}
 case 'onq-calendar-apply':{if(d.demo)return err('Import your actual courses first.');let count=0;for(const [i,r] of (this.onqEvents||[]).entries()){if(!q('[data-onq-event="'+i+'"]')?.checked)continue;const c=cs.find(c=>c.id===q('[data-onq-match="'+i+'"]')?.value&&!c.closed);if(!c)continue;const key='onq-ics|'+c.id+'|'+r.uid;const event={name:r.name,date:r.date,minutes:r.minutes,time:r.time,status:'Calendar event',onqKey:key};c.deadlines??=[];const old=c.deadlines.find(x=>x.onqKey===key);if(old)Object.assign(old,event);else c.deadlines.push(event);if(!d.dismissed?.includes(key)){const t=d.tasks.find(t=>t.remoteKey===key);if(!t)d.tasks.push({course:c.id,name:r.name,due:r.date+(r.time?' · '+r.time:''),remoteKey:key});else if(!t.edited)t.due=r.date+(r.time?' · '+r.time:'')}count++}d.onqSynced=Date.now();this.commit();this.q('#msg').textContent=count+' calendar events imported. Verify actual due and closing times in onQ.';return}
 case 'sync':return this.sync()
 case 'choose':return this.chooseCourses()
 case 'picked':this.v.querySelectorAll('[data-show]').forEach(x=>{let j=x.dataset.show;cs[j].hidden=!x.checked});break
 case 'goals':return this.modal('Degree goals',`<p>Choose two unit milestones for your program.</p><div class="fields"><label>First milestone${field('low',d.goals[0],'Units','number')}</label><label>Graduation${field('high',d.goals[1],'Units','number')}</label></div>${btn('setgoals','Save goals','primary')}`)
 case 'setgoals':{let l=+val('low'),h=+val('high');if(!(l>0&&l<h&&Number.isFinite(h)))return err('Graduation units must exceed the positive first milestone.');d.goals=[l,h];break}
 case 'excerpt':return this.syllabus(c.excerpt,i,c.code)
 case 'task':return this.taskEditor(+b.closest('[data-board]').dataset.board)
 case 'edit-task':{
  const menu=b.closest('.task-menu')
  menu.open=false
  menu.querySelector('summary').focus()
  return this.taskEditor(+b.closest('[data-board]').dataset.board,+b.closest('[data-t]').dataset.t)
 }
 case 'promote-task':{const task=d.tasks[+b.closest('[data-t]').dataset.t];delete task.parentId;this.refreshTaskBoards();this.updateCalendar();this.save();return}
 case 'task-up':case 'task-down':return this.moveTask(+b.closest('[data-t]').dataset.t,act==='task-up'?-1:1)

 case 'row':c.items.push({name:'',grade:'',weight:''});this.commit();return q('article[data-i="'+i+'"] [data-j="'+(c.items.length-1)+'"] [data-key=name]').focus()
 case 'del':c.dropCases=false;c.items.splice(+b.closest('[data-j]').dataset.j,1);break
 case 'finish':{const result=calc(c);if(!result.ready||!confirm('Move '+c.code+' to your personal transcript?'))return;c.transcriptGrade=result.s[1];c.closed=true;break}
 case 'open':c.closed=false;break
 case 'settings':case 'past':case 'add':
 this.index=i;this.past=act==='past'
 return this.modal(c?'Course settings':this.past?'Past course':'New course',`<div class="fields"><label>Course code${field('code',c?.code,'Code')}</label><label>Course title${field('title',c?.name,'Title')}</label><label>Units${field('units',c?.units??3,'Units','number')}</label><label>${this.past?'Final grade %':'Target %'}${field('target',this.past?'':c?.target??90,'Percentage','number')}</label></div><div class="flex">${c?btn('prev','Move earlier')+btn('next','Move later')+btn('remove','Remove','plain'):''}${btn('save','Save','primary')}</div>`)
 case 'prev':case 'next':{const order=visibleCourseOrder(d);const step=act==='prev'?-1:1;return this.move(this.index,order[order.indexOf(this.index)+step])}
 case 'remove':if(!confirm('Remove this course and all its marks?'))return;cs.splice(this.index,1);break
 case 'save':{
 let code=val('code'),name=val('title'),units=+val('units'),v=val('target')
 if(!code||!(units>0)||!num(v)||v<0||v>100)return err('Enter a code, positive units and a percentage from 0 to 100.')
 let p={code,name,units,target:this.past?90:+v}
 if(this.index>=0)Object.assign(cs[this.index],p)
 else cs.push({...p,closed:this.past,items:this.past?[{name:'Final grade',grade:+v,weight:100}]:[{name:'',grade:'',weight:''}]})
 break}
 case 'transcript':return this.transcript()
 case 'transcript-example':q('#transcript-text').value='Fall 2025\nANAT 100 Human Anatomy 3.00 3.00 A+ 12.900\nCHEM 112 General Chemistry 6.00 6.00 A 24.000\nWinter 2026\nPHGY 216 Physiology 3.00 0.00 IP';return this.scanTranscript()
 case 'transcript-scan':return this.scanTranscript()
 case 'transcript-apply':{
  const rows=Array.from(this.v.querySelectorAll('[data-tr]')).filter(el=>el.querySelector('[data-tr-include]').checked).map(el=>{const read=k=>el.querySelector('[data-key='+k+']').value.trim();return {code:read('code'),name:read('title'),units:read('units'),grade:read('letter'),term:read('term')}})
  if(!rows.length)return err('Select at least one course.')
  const next=d.demo?prefs({courses:[],tasks:[],goals:d.goals,dark:d.dark,theme:d.theme,avatar:d.avatar,courseOrder:d.courseOrder}):structuredClone(d)
  let result;try{result=mergeTranscript(next,rows)}catch(e){return err(e.message)}
  if(!result.added&&!result.updated)return err('No changes: selected courses already exist or have ambiguous matches.')
  if(d.demo&&!confirm('Replace sample courses and tasks with your transcript? Export demo edits first.'))return
  if(result.updated&&!confirm('Archive '+result.updated+' matching active course(s) using the transcript letter grade? Existing assessments will be kept.'))return
  this.d=prefs(next);this.commit();q('#msg').textContent=`Transcript imported: ${result.added} added, ${result.updated} archived, ${result.skipped} existing or ambiguous skipped.`;return
 }
 case 'edit-transcript':{
  this.index=i;return this.modal('Edit transcript course',`<div class="fields"><label>Code${field('code',c.code,'Code')}</label><label>Title${field('title',c.name,'Title')}</label><label>Units${field('units',c.units,'Units','number')}</label><label>Term${field('term',c.term,'Term')}</label><label>Official grade<select data-key="letter">${officialGrades.map(g=>`<option ${g===c.transcriptGrade?'selected':''}>${g}</option>`).join('')}</select></label></div><div class="flex">${btn('transcript-save','Save','primary')+btn('transcript-reopen','Reopen')+btn('remove','Remove','plain')}</div>`)
 }
 case 'transcript-save':{const x=cs[this.index],code=courseCode(val('code')),units=+val('units'),grade=val('letter');if(!validCourseCode(code)||!Number.isFinite(units)||units<=0||!officialGrades.includes(grade))return err('Check code, units and grade.');Object.assign(x,{code,name:val('title'),units,term:val('term'),transcriptGrade:grade});break}
 case 'transcript-reopen':{if(!confirm('Reopen this course? Its official transcript grade will no longer count toward completed GPA until finished again.'))return;cs[this.index].closed=false;delete cs[this.index].transcriptGrade;break}
 case 'syll':return this.syllabus('',i)
 case 'example':q('#text').value='Lab portfolio 20%\nWeekly quizzes 20%\nMidterm 25%\nFinal exam 35%';q('dialog [data-key=code]').value='BIOL 201';let idx=cs.findIndex(x=>x.code==='BIOL 201'&&!x.closed);q('#dest').value=idx;q('#dest').onchange();return this.scan()
 case 'scan':return this.scan()
 case 'apply':{
 let rows=this.count(),course=cs[+q('#dest').value],code=val('code')
 if(!course&&!code)return err('Enter the new course code.')
 if(Math.abs(sum(rows,r=>r.weight)-100)>1e-6||conflictingWeights(rows))return
 let old=course?.items.slice()||[],items=rows.map(({name,weight})=>{let k=old.findIndex(r=>assessmentKey(r.name)===assessmentKey(name));return {...(k>=0?old.splice(k,1)[0]:{}),name,weight,off:false}})
 items.push(...old.filter(r=>r.name||num(r.grade)).map(r=>({...r,off:true})))
 let source='Reviewed syllabus weights'
 if(course)Object.assign(course,{items,source,dropCases:false});else cs.push({code,name:'',items,source,target:90,units:3})
 break}
 case 'export':{let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}));link.download='Daymark-backup.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);return}
 case 'import':this.modal('Import workspace',`<p>Open a Daymark backup or a reviewed Chat2L snapshot. Import replaces the current courses and tasks.</p><input type="file" accept=".json" id="json"><p>For a new course, use Read syllabus instead.</p>${btn('restore','Replace workspace','primary')}`);return
 case 'restore':{let f=q('#json').files[0];if(!f)return err('Choose a JSON file.')
 return f.text().then(s=>{let next=data({theme:d.theme,avatar:d.avatar,dark:d.dark,goals:d.goals,...JSON.parse(s)});if(confirm('Replace the current workspace?')){this.d=next;this.commit()}}).catch(()=>err('Could not read this Daymark file.'))}
 default:return
 }
 this.commit()
 }
}
customElements.define('daymark-planner',Planner)
})()
