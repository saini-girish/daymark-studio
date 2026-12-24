// Executes in the isolated world on a signed-in, student-visible onQ page.
(()=>{
const clean=(v,n=240)=>String(v||'').replace(/\s+/g,' ').trim().slice(0,n);
const code=v=>clean(v,1000).toUpperCase().match(/\b([A-Z]{2,8})\s*(\d{3,4}[A-Z]?)\b/)?.slice(1).join(' ')||'';
const roots=[document];for(let i=0;i<roots.length&&i<350;i++)for(const e of roots[i].querySelectorAll('*'))if(e.shadowRoot)roots.push(e.shadowRoot);
const all=s=>roots.flatMap(r=>[...r.querySelectorAll(s)]);
const visible=e=>e.getClientRects().length>0&&!e.closest('[hidden],[aria-hidden=true]');
const txt=e=>clean(e?.innerText||e?.textContent||e?.getAttribute('aria-label'),12000);
const own=u=>{try{const a=new URL(u,location.href);return a.origin===location.origin&&a.pathname.startsWith('/d2l/')?a:null}catch{return null}};
const anchors=all('a[href]').filter(visible).map(a=>({el:a,url:own(a.href),name:clean([a.innerText,a.getAttribute('aria-label'),a.getAttribute('title')].filter(Boolean).join(' '),300)})).filter(a=>a.url);
const courseId=u=>u.pathname.match(/^\/d2l\/(?:home|le\/content|le\/news)\/(\d+)(?:\/|$)/)?.[1]||u.searchParams.get('ou');
const current=courseId(new URL(location.href));
const courses=new Map();const add=(id,name)=>{const c=code(name);if(c&&/^\d{1,16}$/.test(id||''))courses.set(id,{id,code:c,name:clean(name,200)})};
if(current)add(current,document.title.replace(/^Homepage\s*[-–]\s*/i,''));
for(const a of anchors)if(/^\/d2l\/home\/\d+\/?$/.test(a.url.pathname))add(courseId(a.url),a.name);
// Only follow recognized student navigation routes on the selected institution.
const kinds={assignments:/\/lms\/dropbox\/user\/|\/le\/assignments\/|\/dropbox\/user\//i,grades:/\/lms\/grades\/my_grades\/|\/grades\/my_grades\//i,announcements:/\/lms\/news\/|\/le\/news\//i,documents:/\/le\/content\/\d+\/Home/i};
const nav={};for(const a of anchors){if(courseId(a.url)!==current&&!a.url.pathname.includes('/'+current+'/'))continue;for(const [k,re] of Object.entries(kinds))if(re.test(a.url.pathname)&&!nav[k])nav[k]=a.url.href}
const tables=all('table').filter(visible);const assignments=[],grades=[],announcements=[],documents=[];
const celltext=e=>String(e?.innerText||e?.textContent||'').trim();
const validId=v=>/^\d{1,16}$/.test(v||'');
const explicitDate=(value,label)=>{const v=String(value||'');const re=new RegExp('(?:'+label+')\\s*:?\\s*([^\\n]+)','i');let m=v.match(re);return m?clean(m[1],150):''};
for(const table of tables){let headers=[...table.querySelectorAll('thead th')].map(e=>txt(e).toLowerCase());if(!headers.length)headers=[...table.querySelectorAll('tr:first-child th')].map(e=>txt(e).toLowerCase());
 for(const row of table.querySelectorAll('tr')){if(!visible(row)||row.closest('thead')||(!row.querySelector('td')&&row.querySelector('th')))continue;const cells=[...row.querySelectorAll(':scope > td,:scope > th')];if(!cells.length)continue;
 const get=re=>{const i=headers.findIndex(h=>re.test(h));return i>=0?celltext(cells[i]):''};
 const link=[...row.querySelectorAll('a[href]')].map(a=>({el:a,u:own(a.href)})).find(a=>a.u&&/\/dropbox\/user\/folder_submit_files|\/le\/assignments\//i.test(a.u.pathname));
 if(link){const id=link.u.searchParams.get('db')||link.u.searchParams.get('folderId')||link.u.pathname.match(/\/assignments\/(\d+)/)?.[1];const name=clean(txt(link.el),240);const raw=celltext(row);const sub=get(/submission|completion status/);const due=get(/due date/)||explicitDate(raw,'Due(?: Date)?');const close=get(/end date|closing date|available until/)||explicitDate(raw,'Available until|End Date|Closes');
 // No inference from grade, date or unrelated numbers. Explicit affirmative evidence only.
 const submitted=/\b(?:submitted|[1-9]\d*\s+submission(?:s)?|[1-9]\d*\s+file(?:s)?\s+submitted)\b/i.test(sub)&&!/not submitted|unsubmitted|no submission|0 submission/i.test(sub);
 if(validId(id)&&name)assignments.push({id,name,url:link.u.href,due,close,submitted,status:clean(sub,180)});}
 // Grade pages can contain category summaries as well as actual assessments.
 const isGradePage=/\/grades\/my_grades\//i.test(location.pathname)||/\bgrades\b/i.test(document.title);
 if(isGradePage||headers.some(h=>/grade item|weight achieved/.test(h))){
 const cell=(re)=>{const i=headers.findIndex(h=>re.test(h.replace(/\s+/g,' ').trim()));return i>=0?cells[i]:null};
 const nameCell=cell(/^(grade item|item|assessment|name)(?:\s|$)/i)||cells[0];
 const name=clean(nameCell?.querySelector('a[href]')?.innerText||nameCell?.querySelector('[data-grade-item-name]')?.textContent||celltext(nameCell),240);
 const points=celltext(cell(/^(points|score)(?:\s|$)/i)),weight=celltext(cell(/^(weight achieved|weight)(?:\s|$)/i)),gradeText=celltext(cell(/^(grade|percentage|percent)(?:\s|$)/i))||'';
 const pair=v=>String(v).replace(/,/g,'').match(/(?:^|\n)\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?=\s*(?:$|\n|\())/);
 const pm=pair(points),wm=pair(weight),pct=gradeText.match(/(?:^|\n)\s*(\d+(?:\.\d+)?)\s*%/);
 const pending=/^\s*(?:[-–—]+|not graded|ungraded|exempt|not released|n\/a)(?:\s|$)/i;
 const category=!!(row.matches('[class*="category" i],[class*="subtotal" i]')||cells[0]?.colSpan>1||nameCell?.querySelector('[role=heading]')||nameCell?.matches('[class*="category" i]'));
 const rawGrade=pm&&+pm[2]>0?100*+pm[1]/+pm[2]:pct?+pct[1]:wm&&+wm[2]>0?100*+wm[1]/+wm[2]:null;
 const g=(pending.test(points)&&!pct&&!pm)?null:rawGrade;
 const maxWeight=wm&&+wm[2]>0&&+wm[2]<=100?+wm[2]:null;
 if(name&&(points||weight||gradeText)&&!category&&!/^(?:final (?:calculated |adjusted )?grade|calculated final grade|adjusted final grade|total|overall grade|grade item)$/i.test(name))grades.push({name,grade:g!=null&&g>=0&&g<=100?Math.round(g*10000)/10000:null,weight:maxWeight,points:clean(points,80),weightText:clean(weight,80)});
 }
 }
}
for(const a of anchors){const path=a.url.pathname;const id=path.match(/\/le\/content\/\d+\/viewContent\/(\d+)\/View/i)?.[1];if(id&&a.name)documents.push({id,name:a.name,url:a.url.href,syllabus:/syllabus|course outline/i.test(a.name)});const newsId=path.match(/\/news\/(\d+)\/view/i)?.[1]||a.url.searchParams.get('newsId');if(newsId&&a.name)announcements.push({id:newsId,name:a.name,url:a.url.href});}
// News headings on the actual announcements page; do not capture unrelated page text.
if(/\/news\//i.test(location.pathname))for(const h of all('h2,h3').filter(visible)){const name=txt(h);if(name&&!/^(announcements|news|navigation|filter|search|show more)$/i.test(name)){const link=h.querySelector('a[href]');const url=link?own(link.href):null;announcements.push({id:url?.href||name,name:clean(name,240),url:url?.href||location.href})}}
const dedupe=(a,k)=>[...new Map(a.map(x=>[x[k],x])).values()].slice(0,250);
const main=all('main,[role=main],d2l-html-block').filter(visible).map(e=>e.innerText||e.textContent||'').sort((a,b)=>b.length-a.length)[0]||'';
const syllabus=/syllabus|course outline/i.test(document.title)&&main?main.slice(0,60000):'';
// An account identifier is optional and never collected from cookies or tokens.
const profile=all('header a[href],d2l-navigation a[href],nav a[href]').filter(visible).map(e=>own(e.href)).find(u=>u&&/\/profile\/user_profile\.d2l/i.test(u.pathname)&&u.searchParams.get('userId'));
return {gradeLayout:tables.map(t=>[...t.querySelectorAll('thead th')].map(e=>clean(txt(e),60)).join(' | ')).filter(Boolean).slice(0,4),origin:location.origin,current:current||'',path:location.pathname,title:document.title,login:/\/login|\/saml|\/auth\//i.test(location.pathname)||!!document.querySelector('input[type=password]'),account:profile?.searchParams.get('userId')||'',courses:[...courses.values()],nav,assignments:dedupe(assignments,'id'),grades:dedupe(grades,'name'),announcements:dedupe(announcements,'id'),documents:dedupe(documents,'id'),syllabus};
})()
