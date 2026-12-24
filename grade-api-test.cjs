const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{
 const calls=[];
 const row={GradeObjectName:'Quiz 1',GradeObjectType:1,DisplayedGrade:'80%',PointsNumerator:8,PointsDenominator:10};
 const ctx=vm.createContext({location:{origin:'https://onq.queensu.ca'},AbortSignal,fetch:async(path,options)=>{calls.push([path,options]);return {ok:true,headers:{get:()=> 'application/json'},json:async()=>path.endsWith('/versions/')?{LatestVersion:'1.99'}:[row,{...row,GradeObjectName:'Zero',DisplayedGrade:'0%',PointsNumerator:0},{...row,GradeObjectName:'Unreleased',DisplayedGrade:'',PointsNumerator:9},{...row,GradeObjectName:'Pending',PointsNumerator:null},{...row,GradeObjectName:'Final grade'},{...row,GradeObjectName:'Exempt',IsExempt:true},{...row,GradeObjectName:'Category',GradeObjectType:7},{...row,GradeObjectName:'Duplicate'},{...row,GradeObjectName:'duplicate'}]}}});
 vm.runInContext(fs.readFileSync('sync-extension/grade-api.js','utf8'),ctx);
 const result=await vm.runInContext("readMyGrades('123')",ctx);
 assert.deepEqual(JSON.parse(JSON.stringify(result)),[{name:'Quiz 1',grade:80,weight:null,points:'8 / 10',weightText:''},{name:'Zero',grade:0,weight:null,points:'0 / 10',weightText:''}]);
 assert.equal(calls.length,2);assert.equal(calls[1][0],'/d2l/api/le/1.99/123/grades/values/myGradeValues/');assert(calls.every(c=>c[1].method==='GET'&&c[1].credentials==='same-origin'&&c[1].redirect==='error'));
 await assert.rejects(vm.runInContext("readMyGrades('../other')",ctx));assert.equal(calls.length,2);
 ctx.fetch=async()=>({ok:false,status:403});await assert.rejects(vm.runInContext("readMyGrades('123')",ctx),/403/);
 console.log('PASS: grade API current-user GET only, zero grades, withheld/ungraded/exempt/duplicate filtering, denied access');
})().catch(e=>{console.error(e);process.exitCode=1});
