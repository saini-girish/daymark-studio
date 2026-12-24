// Experimental student-only read API. Never inspect or export cookies, tokens or raw payloads.
async function readMyGrades(courseId) {
 if(location.origin!=='https://onq.queensu.ca'||!/^\d{1,16}$/.test(courseId))throw Error('Invalid onQ course');
 async function get(path){
  const response=await fetch(path,{method:'GET',credentials:'same-origin',redirect:'error',cache:'no-store',headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Grade API HTTP '+response.status);
  if(!/json/i.test(response.headers.get('content-type')||''))throw Error('Grade API did not return JSON');
  return response.json();
 }
 const versions=await get('/d2l/api/le/versions/');
 const version=versions?.LatestVersion;
 if(typeof version!=='string'||!/^\d+\.\d+$/.test(version))throw Error('Unsupported API version');
 const raw=await get('/d2l/api/le/'+version+'/'+courseId+'/grades/values/myGradeValues/');
 if(!Array.isArray(raw))throw Error('Unsupported grade response');
 const numeric=v=>typeof v==='number'&&Number.isFinite(v);
 const rows=[];
 for(const g of raw.slice(0,250)){
  const name=typeof g?.GradeObjectName==='string'?g.GradeObjectName.trim().slice(0,240):'';
  const shown=typeof g?.DisplayedGrade==='string'?g.DisplayedGrade.trim():'';
  if(!name||g.GradeObjectType!==1||!shown||/^(?:[-–—]+|not graded|ungraded|exempt|not released|n\/a)$/i.test(shown)||/^(?:final\b|total$|overall grade$)/i.test(name)||g.IsExempt===true)continue;
  const n=g.PointsNumerator,d=g.PointsDenominator;
  if(!numeric(n)||!numeric(d)||d<=0||n<0||n>d)continue;
  rows.push({name,grade:Math.round(n/d*1000000)/10000,weight:null,points:n+' / '+d,weightText:''});
 }
 const counts=new Map();for(const row of rows)counts.set(row.name.toLowerCase(),(counts.get(row.name.toLowerCase())||0)+1);
 return rows.filter(row=>counts.get(row.name.toLowerCase())===1);
}
