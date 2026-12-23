import {collect,deadlines} from './server.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
globalThis.HTMLElement=class{}
globalThis.customElements={define(){}}
eval(fs.readFileSync('extension/progress-art.js','utf8')+';\n'+fs.readFileSync('extension/daymark.js','utf8').replace('customElements.define','Object.assign(globalThis,{Planner,daymarkArt,themes,prefs});customElements.define'))
let calls=[]
const call=async(name,args)=>{
 calls.push(name)
 return {getstarted:'ready',listcourses:'TEST 101 Intro — last synced Dec 18\nTEST 102 — last synced Dec 18',listdeadlines:'- LMS closes Wed, Dec 23, 2026, 2:00 p.m. · Quiz One · TEST 101 · status: not submitted',searchdocuments:'[1] Syllabus (TEST 101) — page/slide 2\nMidterm 20%\nFinal 80%',readdocument:'Midterm 20%\nFinal 80%'}[name]
}
const sample=await collect(call,['TEST 101'])
assert.equal(sample.length,2)
assert.equal(sample[0].tasks.length,1)
assert.equal(sample[0].deadlines[0].date,'2026-12-23')
assert.equal(sample[0].deadlines[0].minutes,840)
assert.equal(sample[1].tasks.length,0)
assert.equal(sample[1].deadlines.length,1)
assert.equal(deadlines('- Due 2026-12-19 at 23:59 · Final · status: submitted')[0].minutes,1439)
assert.equal(calls.filter(c=>c==='readdocument').length,1)
let store={}
globalThis.localStorage={getItem:k=>store[k],setItem:(k,v)=>store[k]=v}
globalThis.CustomEvent=class{}
globalThis.confirm=()=>true
function app(){return Object.assign(Object.create(Planner.prototype),{provider:async()=>sample,hasAttribute:()=>true,dispatchEvent(){},toggleAttribute(){},q(s){return this[s]??={style:{},focus(){}}},v:{querySelectorAll(){return[]}}})}
let a=app()
a.start()
await a.sync()
assert.equal(a.d.courses[0].items.length,2)
a.month='2026-12'
a.updateCalendar()
assert.match(a.q('#task-calendar-view').innerHTML,/Dec(?:ember)? 23|23 Dec/)
assert.match(a.q('#task-calendar-view').innerHTML,/Quiz One/)
a.action('cal-date',{closest:()=>null,dataset:{date:'2026-12-22'}})
assert.doesNotMatch(a.q('#task-calendar-view').innerHTML,/Quiz One/)
a.action('cal-next',{closest:()=>null})
assert.equal(a.month,'2027-01')
assert.equal(a.selectedDate,null)
a.d.tasks[0].done=true
a.d.courses[0].color='#ab1234'
a.d.courses[1].hidden=true
a.d.goals=[96,144]
a.d.dark=true
for(let t of themes){
 a.d.theme=t;a.commit()
 let b=app();b.start()
 assert.deepEqual(b.d,a.d)
 let count=0
 const ctx={createLinearGradient:()=>({addColorStop(){}}),fillRect(){count++},fillText(){},beginPath(){},ellipse(){},stroke(){},save(){},restore(){},translate(){},rotate(){},scale(){}}
 for (const finale of [0,.4,1]) daymarkArt.draw({getContext:()=>ctx},themes.indexOf(t),finale?1:.45,1,finale)
 assert(count>30)
}
await a.sync()
assert.equal(a.d.tasks.length,1)
assert(a.d.tasks[0].done)
assert(a.q('#stats').innerHTML.includes('144 units'))
console.log('PASS: mock connector, merge, settings, all scene draws, storage reload, goals')

let queued
const start=performance.now()
globalThis.requestAnimationFrame=fn=>{queued=fn;return 1}
globalThis.cancelAnimationFrame=()=>{queued=null}
let frameColors=[]
const ctx={
 createLinearGradient:()=>({addColorStop(position,color){frameColors.push(color)}}),
 fillRect(){}, save(){}, restore(){}, translate(){}, rotate(){}, scale(){}
}
const preview=app()
preview.d={theme:'Fighter jets'}
preview.q('canvas').getContext=()=>ctx
preview.updateScene(.75)
assert.equal(preview.q('.finish-caption').hidden,true)
preview.updateScene(1)
assert.equal(preview.q('#finish-caption').textContent,'Sunset toast')
assert.equal(preview.q('.finish-caption').hidden,false)
queued(start+4)
assert(frameColors.includes('#377ebe'))
queued(start+2200)
assert(frameColors.includes('#343460'))
assert.equal(preview.frame,null)
preview.updateScene(1,true)
assert.equal(preview.frame,1)
globalThis.document={removeEventListener(){}}
preview.disconnectedCallback()
assert.equal(queued,null)
const reduced=app()
reduced.d={theme:'Ocean dive'}
globalThis.matchMedia=()=>({matches:true})
reduced.updateScene(.5)
reduced.updateScene(1)
assert.equal(reduced.frame,null)
assert.equal(reduced.q('#finish-caption').textContent,'Treasure unlocked')
console.log('PASS: completion sequence, replay, cancellation, reduced motion')
const track=a.q('#task-progress')
assert.match(track.innerHTML,/--filled:100%/)
a.d.tasks.push({name:'Another task'},{name:'Third task'})
a.summary()
assert.equal((track.innerHTML.match(/task-segment/g)||[]).length,3)
assert.equal((track.innerHTML.match(/--filled:100%/g)||[]).length,1)
a.d.tasks=[]
a.summary()
assert.equal(track.innerHTML,'')

// Exercise the course chooser starting with no workspace in this browser.
store={}
const firstRun=app()
firstRun.hosted=true
firstRun.q('dialog').showModal=function(){this.open=true}
firstRun.start()
assert.deepEqual(firstRun.d.courses,[])
assert.deepEqual(firstRun.d.tasks,[])
assert.match(firstRun.v.innerHTML,/No active courses yet/)
assert.doesNotMatch(firstRun.v.innerHTML,/<article data-i=/)
const control={closest:()=>null}
firstRun.action('choose',control)
const chooser=firstRun.q('dialog').innerHTML
assert.match(chooser,/Set up Daymark Sync[\s\S]*Connect Chat2L[\s\S]*Add a course manually/)
assert.doesNotMatch(chooser,/Save choices/)
firstRun.action('onq',control)
assert.match(firstRun.q('dialog').innerHTML,/Download Daymark Sync for Chrome/)
firstRun.action('add',control)
assert.match(firstRun.q('dialog').innerHTML,/New course/)
for(const [key,value] of Object.entries({code:'MANUAL 101',title:'Manual course',units:'3',target:'90'})){
 firstRun.q('dialog [data-key='+key+']').value=value
}
firstRun.action('save',control)
assert.equal(firstRun.d.courses[0].code,'MANUAL 101')
const existing=app()
existing.start()
assert.equal(existing.d.courses[0].code,'MANUAL 101')
await existing.sync()
assert(existing.d.courses.some(course=>course.code==='MANUAL 101'))
assert(existing.d.courses.some(course=>course.code==='TEST 101'))
existing.q('dialog').showModal=function(){this.open=true}
existing.action('choose',control)
assert.match(existing.q('dialog').innerHTML,/Show MANUAL 101/)
assert.match(existing.q('dialog').innerHTML,/Save choices/)
console.log('PASS: empty first launch, course chooser, manual course persistence, and Chat2L merge')

store={}
const onqFirstRun=app()
onqFirstRun.hosted=true
onqFirstRun.q('dialog').showModal=function(){this.open=true}
onqFirstRun.start()
onqFirstRun.action('choose',control)
onqFirstRun.action('onq',control)
const snapshot={
 format:'daymark-onq-auto-v2',
 binding:crypto.randomUUID(),
 at:Date.now(),
 preferences:{courses:true},
 courses:[{id:'1234',code:'TEST 303',name:'First onQ course'}]
}
assert.equal(onqFirstRun.receiveAutoOnq(snapshot),'approval')
assert.deepEqual(onqFirstRun.d.courses,[])
assert.match(onqFirstRun.q('#onq-pending').innerHTML,/Approve automatic imports/)
onqFirstRun.action('auto-onq-apply',control)
assert.equal(onqFirstRun.d.onqAutoBinding,snapshot.binding)
assert.equal(onqFirstRun.d.courses[0].code,'TEST 303')
console.log('PASS: first Daymark Sync import requires approval and then adds the selected course')
