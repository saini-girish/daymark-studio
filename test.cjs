const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
global.HTMLElement=class{}
global.customElements={define(){}}
vm.runInThisContext(fs.readFileSync('extension/progress-art.js','utf8'))
vm.runInThisContext(fs.readFileSync('extension/daymark.js','utf8').replace('customElements.define','Object.assign(globalThis,{parse,data,calc,Planner,pdf,gradeRequirement,gradeAccent,visibleCourseOrder,parseTranscript,mergeTranscript,conflictingWeights,nestTask,normalizeTaskParents,taskFraction});customElements.define'))
const sample={
 courses:[
 {id:'bio',code:'BIOL 201',name:'Cell biology',target:90,units:3,items:[
 {id:'lab',name:'Lab portfolio',weight:20,grade:96},
 {id:'q',name:'Weekly quizzes',weight:20,grade:92},
 {id:'mid',name:'Midterm',weight:25,grade:null},
 {id:'exam',name:'Final exam',weight:35,grade:null,marks:70}]},
 {id:'stat',code:'STAT 220',name:'Applied statistics',target:90,units:3,items:[
 {id:'a',name:'Problem sets',weight:30,grade:91},{id:'b',name:'Midterm',weight:30,grade:87},{id:'c',name:'Data project',weight:40,grade:null,marks:50}]},
 {id:'psy',code:'PSYC 110',name:'Social psychology',target:90,units:3,items:[
 {id:'d',name:'Reading responses',weight:30,grade:94},{id:'e',name:'Group presentation',weight:30,grade:96},{id:'f',name:'Final essay',weight:40,grade:95}]}],
 tasks:[{id:'1',course:'stat',name:'Submit data project',due:'Today · 5 PM'},{id:'2',course:'bio',name:'Review membrane transport',due:'Today · 8 PM'},{id:'3',course:'bio',name:'Final exam',due:'Friday · 9 AM'},{id:'4',course:'psy',name:'Return course reader',due:'Monday'}]}
sample.courses.splice(1,0,{code:'PSYC 220',name:'Cognitive psychology',units:3,target:90,items:[95,97,81,86,92,96,92,94,96,100].map((grade,i)=>({name:'Case '+(i+1),grade,weight:2.5,off:i===2||i===3})).concat([{name:'Applied project',weight:20},{name:'Midterm',weight:30,grade:76},{name:'Final exam',weight:30,marks:60}])})
sample.courses.push({code:'ENGL 100',name:'Literature',units:3,items:[{name:'Course grade',weight:100,grade:87}],closed:true})
sample.demo=true
sample.courses[1].id="cog";sample.tasks.push({course:"cog",name:"Review case feedback",due:"Thursday"},{course:"cog",name:"Outline applied project",due:"Saturday"},{course:"bio",name:"Finish lab portfolio",due:"Monday",done:true},{course:"stat",name:"Check regression plots",due:"Wednesday",done:true},{course:"psy",name:"Review essay feedback",due:"Friday"})
const state=data(sample)
let [c,p]=state.courses
assert.equal(Math.ceil(calc(c).need*100),8734)
c.items[2].grade=98
assert.equal(Math.ceil(calc(c).need*.7),56)
assert.equal(calc(p).w,50)
assert(!calc(p).ready)
assert(calc(state.courses[3]).ready)
assert.deepEqual(parse('| Test | 20% |\n| 30% | Essay | CLO |\nFinal exam (50%)\nTotal 100%').map(x=>x.weight),[20,30,50])
let stub=Object.assign(Object.create(Planner.prototype),{d:state,q(s){return this[s]??={style:{}}},toggleAttribute(){},v:{querySelectorAll(){return[]}}})
Planner.prototype.render.call(stub)
assert(stub.v.innerHTML.includes('Finish course'))
assert(stub['#stats'].innerHTML.includes('3.90'))
console.log('Passed grade, completion, GPA, extraction and template checks.')

// A 0.6 % gap must survive weighted arithmetic and display rounding.
const course={id:'gap',code:'TEST 101',target:90,units:3,items:[
 {name:'Midterm',weight:40,grade:87},
 {name:'Final',weight:60,grade:91},
 {name:'Dropped',weight:5,grade:null,off:true},
]}
const complete=calc(course)
assert(complete.ready)
assert.equal(gradeRequirement(complete,90,false),'Target out of reach')
assert.equal(gradeRequirement(complete,90,true),'Ask for a 0.6% increase')
assert.equal(gradeRequirement(complete,85,true),'Target achieved')
const entries={}
const article={dataset:{i:0},querySelector(key){return entries[key]??={setAttribute(k,v){this[k]=v},focus(){}}}}
const app=Object.assign(Object.create(Planner.prototype),{d:{courses:[course]},q:()=>null,save(){},update(a){this.updateTargets(a)}})
app.updateTargets(article)
assert.equal((entries['.grade-ladder'].innerHTML.match(/class="grade-band/g)||[]).length,13)
assert.match(entries['.grade-ladder'].innerHTML,/data-cutoff="0"/)
assert.equal(entries['[data-act="beg"]'].disabled,false)
assert.equal(entries['[data-act="beg"]']['aria-checked'],true)
assert.match(entries['.grade-ladder'].innerHTML,/0\.6% increase/)
app.action('beg',{closest:()=>article})
assert.equal(entries['[data-act="beg"]']['aria-checked'],false)
assert.doesNotMatch(entries['.grade-ladder'].innerHTML,/Ask for a/)
app.updateTargets(article)
assert.equal(entries['.switch-state'].textContent,'Off')
const accentBeforeTargetChange=gradeAccent(calc(course))
app.action('target',{closest:()=>article,dataset:{cutoff:'85'}})
assert.equal(course.target,85)
assert.match(entries['.grade-selection'].textContent,/A · 85%/)
assert.equal(gradeAccent(calc(course)),accentBeforeTargetChange)
course.items[1].grade=null
app.updateTargets(article)
assert(entries['[data-act="beg"]'].disabled)
assert.doesNotMatch(entries['.grade-ladder'].innerHTML,/Ask for a/)
assert.match(entries['.grade-ladder'].innerHTML,/92\.00% needed on Final/)
assert.notEqual(gradeAccent(calc({...course,items:[{name:'Final',weight:100,grade:65}]})),accentBeforeTargetChange)
console.log('PASS: all 13 bands, grade colours, target selection, and the 89.4% example.')

course.items[1].grade=91
app.updateTargets(article)
assert.equal(entries['.switch-state'].textContent,'On')
const incomplete={...course,items:[{name:'Midterm',weight:70,grade:95},{name:'Final exam',weight:30}]}
assert.equal(gradeRequirement(calc(incomplete),60,false),'Skip final exam')
incomplete.items[1].name='Data project'
assert.equal(gradeRequirement(calc(incomplete),60,false),'Skip remaining work')
assert.equal(gradeRequirement(calc(incomplete),90,false),'78.34% needed on Data project')
console.log('PASS: automatic On, saved Off, re-enable on completion, and skip labels.')
const sorting={courseOrder:'low',courses:[
 {items:[{grade:96,weight:60},{weight:40}]},
 {items:[{grade:70,weight:80},{weight:20}]},
 {items:[{weight:100}]},
 {hidden:true,items:[{grade:1,weight:100}]}
].map((c,i)=>({code:'TEST '+i,units:3,target:90,...c,items:c.items.map(r=>({name:'Work',...r}))}))}
assert.deepEqual(visibleCourseOrder(sorting),[1,0,2])
sorting.courseOrder='high'
assert.deepEqual(visibleCourseOrder(sorting),[0,1,2])
sorting.courseOrder='work'
assert.deepEqual(visibleCourseOrder(sorting),[2,0,1])
Planner.prototype.move.call({d:sorting,commit(){}},2,0)
assert.equal(sorting.courseOrder,'custom')
assert.deepEqual(visibleCourseOrder(sorting).map(i=>sorting.courses[i].code),['TEST 0','TEST 2','TEST 1'])
assert.equal(sorting.courses[3].code,'TEST 3')
console.log('PASS: four ordering modes, hidden courses, and manual move from sorted state.')

const chem=parse(`| WileyPLUS Online Mastery Assignments | 20% |
| Virtual labs | 20% |
| Midterm Test -SATURDAY OCTOBER 31st | 20% |
| Final Exam | 40% |
**WileyPlus Online Mastery Assignments (20%)**
**Virtual Labs (20%)**
Midterm Test (20%)
Final Exam (40%)`)
assert.equal(chem.length,4)
assert.equal(chem.reduce((n,r)=>n+r.weight,0),100)
assert.equal(chem[2].name,'Midterm Test')
assert(chem.every(r=>r.duplicates===1))
assert(conflictingWeights(parse('Midterm 20%\nMidterm 30%\nFinal 50%')))
assert.equal(parse('Quiz 1 20%\nQuiz 2 20%').length,2)
const transcript=parseTranscript(`Fall 2025
ANAT 100 Human Anatomy 3.00 3.00 A+ 12.900
CHEM112 General Chemistry 6.00 6.00 A 24.000
CHEM112 General Chemistry 6.00 6.00 A 24.000
2026 Winter Term
PHGY 216 Physiology 3.00 0.00 IP
GLPH 171 Global Health 3.00 3.00 CR
MATH 100 Mathematics 3.00 0.00 F 0.000`)
assert.equal(transcript.length,5)
assert.deepEqual(transcript.map(r=>[r.code,r.units,r.grade,r.selected]),[['ANAT 100',3,'A+',true],['CHEM 112',6,'A',true],['PHGY 216',3,'IP',true],['GLPH 171',3,'CR',false],['MATH 100',3,'F',true]])
const workspace={courses:[{id:'chem',code:'CHEM 112',name:'Chemistry',units:6,target:90,items:[{name:'Midterm',weight:20,grade:91}]}],tasks:[{name:'Existing task',course:'chem'}]}
const selected=transcript.filter(r=>r.selected)
assert.deepEqual(mergeTranscript(workspace,selected),{added:3,updated:1,skipped:0})
assert.equal(workspace.courses[0].id,'chem');assert.equal(workspace.courses[0].items[0].grade,91)
assert.equal(workspace.tasks.length,1)
assert.equal(calc(workspace.courses[0]).avg,null)
assert.equal(calc(workspace.courses[0]).s[2],4)
assert.equal(calc(workspace.courses[0]).s[3],3.9)
assert.equal(data(workspace).courses[0].closed,true)
assert.deepEqual(mergeTranscript(workspace,selected),{added:0,updated:0,skipped:4})
assert.deepEqual(mergeTranscript(workspace,[{code:'CHEM 112',name:'Retake',units:6,grade:'A+',term:'2027 winter'}]),{added:1,updated:0,skipped:0})
assert.throws(()=>mergeTranscript(workspace,[{code:'CHEM 112',units:0,grade:'A+',term:''}]))
console.log('PASS: screenshot duplicate weights, conflicts, transcript extraction, letter GPA, existing marks, repeated import and distinct-term repeat.')

// Task nesting preserves complete records and blocks invalid hierarchies.
const nestedTasks=[{id:'a',group:2,name:'Parent',sub:[{name:'Checklist',done:true}]},{id:'b',group:0,name:'Child',dueDate:'2027-01-10',remoteKey:'key',note:'note',done:false},{id:'c',group:1,name:'Another'}];
assert.equal(nestTask(nestedTasks,'b','a'),true);
assert.equal(nestedTasks[1].remoteKey,'key');assert.equal(nestedTasks[1].dueDate,'2027-01-10');assert.equal(nestedTasks[1].note,'note');
assert.equal(taskFraction(nestedTasks[0],nestedTasks,Date.now()),0.5);
assert.equal(nestTask(nestedTasks,'a','c'),false);assert.equal(nestTask(nestedTasks,'c','b'),false);assert.equal(nestTask(nestedTasks,'c','c'),false);
nestedTasks[1].done=true;assert.equal(taskFraction(nestedTasks[0],nestedTasks,Date.now()),1);
const restored=JSON.parse(JSON.stringify(nestedTasks));normalizeTaskParents(restored);assert.equal(restored[1].parentId,'a');
restored.splice(0,1);normalizeTaskParents(restored);assert.equal(restored[0].parentId,undefined);
console.log('PASS: nested task metadata, fractional progress, invalid nesting and orphan recovery');
