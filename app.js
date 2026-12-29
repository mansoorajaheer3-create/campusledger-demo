const $=id=>document.getElementById(id);
let state={students:[],attendance:[],grades:[],today:new Date().toISOString().slice(0,10)},page='dashboard',search='',department='All departments',selectedDate='',gradeSearch='',attendanceDraft={},modalHandler=null;
const depts=['Computer Science','Business Administration','Economics','Other'];
const labels={dashboard:'Overview',students:'Students',attendance:'Attendance',grades:'Marks & grades',reports:'Reports'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials=n=>n.split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()).join('');
const pct=(a,b)=>b?Math.round(a/b*100):0;
const fmtDate=d=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric'}).format(new Date(d+'T12:00:00'));
const options=(list,selected)=>list.map(v=>'<option '+(String(v)===String(selected)?'selected':'')+'>'+esc(v)+'</option>').join('');
const person=s=>'<div class="person"><div class="avatar">'+esc(initials(s.name))+'</div><div><b>'+esc(s.name)+'</b><small>'+esc(s.id)+'</small></div></div>';
const pill=v=>'<span class="pill '+esc(v.toLowerCase())+'">'+esc(v)+'</span>';
const button=(label,action,cls='primary')=>'<button class="'+cls+'" data-action="'+action+'">'+label+'</button>';
const head=(title,sub,action='')=>'<div class="page-head"><div><h1>'+title+'</h1><p>'+sub+'</p></div>'+action+'</div>';
const table=(headers,rows,empty='No records found.')=>'<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.join(''):'<tr><td colspan="'+headers.length+'" class="empty">'+empty+'</td></tr>')+'</tbody></table></div>';
const panelHead=(title,sub,extra='')=>'<div class="panel-head"><div><h2>'+title+'</h2><p class="panel-sub">'+sub+'</p></div>'+extra+'</div>';
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),3000);}
const demoKey='campusledger-demo-v1';
const demoStudents=[
 ['CS-2401','Aisha','Computer Science',2],['CS-2402','Diya','Computer Science',2],['CS-2403','Nisha','Computer Science',2],['BA-2404','Kavya','Business Administration',1],['CS-2405','Ananya','Computer Science',3],['CS-2406','Fathima','Computer Science',1],['EC-2407','Meera','Economics',3],['BA-2408','Priya','Business Administration',2],['EC-2409','Ishita','Economics',2],['CS-2410','Pavithra','Computer Science',1],['CS-2411','Sofia','Computer Science',3],['BA-2412','Sana','Business Administration',3]
];
const dDay=(offset=0)=>{const d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
function freshDemo(){
 const result={students:[],attendance:[],grades:[],today:dDay()};
 demoStudents.forEach(([id,name,department,year],i)=>{
 result.students.push({id,name,department,year,email:name.toLowerCase().replace(' ','.')+'@example.edu',status:'Active',created:dDay(-30+i)});
 for(let d=0;d<7;d++)result.attendance.push({student_id:id,date:dDay(-d),status:(i+d*3)%11===0?'Absent':(i+d)%13===0?'Late':'Present'});
 ['Mathematics','Programming','Communication'].forEach((subject,k)=>result.grades.push({student_id:id,subject,score:65+((i*7+k*11)%35),maximum:100}));
 });return result;
}
let demoState=freshDemo();
const migratedStudentIds={'ST-2403':'CS-2403','ST-2406':'CS-2406','ST-2411':'CS-2411'};
const previousSampleNames={'CS-2401':'Aarav Menon','BA-2404':'Kabir Singh','ST-2406':'Vihaan Kapoor','BA-2408':'Rohan Das','CS-2410':'Arjun Nair','BA-2412':'Aditya Shah'};
const previousFullNames={"CS-2401":"Aisha Rahman","CS-2402":"Diya Sharma","CS-2403":"Nisha Rao","BA-2404":"Kavya Raj","CS-2405":"Ananya Iyer","CS-2406":"Fathima Ali","EC-2407":"Meera Patel","BA-2408":"Priya Devi","EC-2409":"Ishita Roy","CS-2410":"Pavithra Kumar","CS-2411":"Sofia Thomas","BA-2412":"Sana Khan"};
function migrateSampleNames(data){
 const sampleEmail=name=>name.toLowerCase().replace(' ','.')+'@example.edu';
 let changed=false;
 for(const student of data.students){
  const canonicalId=migratedStudentIds[student.id]||student.id;
  const oldNames=[previousSampleNames[student.id],previousFullNames[canonicalId]].filter(Boolean);
  const replacement=demoStudents.find(row=>row[0]===canonicalId);
  if(replacement&&oldNames.some(oldName=>student.name===oldName&&student.email===sampleEmail(oldName))){
   student.name=replacement[1];student.email=sampleEmail(replacement[1]);changed=true;
  }
  if(student.department==='Business Statistics'){
   student.department='Computer Science';changed=true;
   const newId=migratedStudentIds[student.id];
   if(newId&&!data.students.some(s=>s.id===newId)){
    const oldId=student.id;student.id=newId;
    for(const a of data.attendance)if(a.student_id===oldId)a.student_id=newId;
    for(const g of data.grades)if(g.student_id===oldId)g.student_id=newId;
   }
  }
 }
 return changed;
}
try{const previous=localStorage.getItem(demoKey);if(previous){const data=JSON.parse(previous);if(Array.isArray(data.students)&&Array.isArray(data.attendance)&&Array.isArray(data.grades)){demoState=data;if(migrateSampleNames(demoState))saveDemo();}}}catch{}
function saveDemo(){try{localStorage.setItem(demoKey,JSON.stringify(demoState));}catch{}}
function resetDemo(){demoState=freshDemo();saveDemo();}
const cleanDemo=(v,n=100)=>String(v??'').trim().slice(0,n);
async function api(url,p){
 if(url==='/api/state'){demoState.today=dDay();return structuredClone({...demoState,students:[...demoState.students].sort((a,b)=>b.created.localeCompare(a.created)||b.id.localeCompare(a.id))});}
 if(url==='/api/student'){
 const id=cleanDemo(p.id,35),name=cleanDemo(p.name),email=cleanDemo(p.email),department=cleanDemo(p.department),year=Number(p.year),status=cleanDemo(p.status);
 if(!id||!name||!/^\S+@\S+\.\S+$/.test(email)||!depts.includes(department)||![1,2,3,4].includes(year)||!['Active','Inactive'].includes(status))throw Error('Please enter valid student details.');
 const i=demoState.students.findIndex(s=>s.id===id);
 if(p.edit){if(i<0)throw Error('Student not found.');demoState.students[i]={...demoState.students[i],name,email,department,year,status};}
 else{if(i>=0)throw Error('Student ID already exists.');if(demoState.students.length>=250)throw Error('The demo supports up to 250 students.');demoState.students.push({id,name,email,department,year,status,created:dDay()});}
 }else if(url==='/api/delete'){demoState.students=demoState.students.filter(s=>s.id!==p.id);demoState.attendance=demoState.attendance.filter(a=>a.student_id!==p.id);demoState.grades=demoState.grades.filter(g=>g.student_id!==p.id);}
 else if(url==='/api/attendance'){for(const r of p.records){const i=demoState.attendance.findIndex(a=>a.student_id===r.id&&a.date===p.date);const data={student_id:r.id,date:p.date,status:r.status};if(i>=0)demoState.attendance[i]=data;else demoState.attendance.push(data);}}
 else if(url==='/api/grade'){const subject=cleanDemo(p.subject,60),score=Number(p.score),maximum=Number(p.maximum);if(!subject||!Number.isFinite(score)||!Number.isFinite(maximum)||maximum<=0||score<0||score>maximum)throw Error('Enter a valid subject and score.');const i=demoState.grades.findIndex(a=>a.student_id===p.id&&a.subject===subject);const data={student_id:p.id,subject,score,maximum};if(i>=0)demoState.grades[i]=data;else demoState.grades.push(data);}
 else throw Error('Unknown action');
 saveDemo();return {ok:true};
}
async function load(){state=await api('/api/state');if(!selectedDate)selectedDate=state.today;}
function navigate(p){page=p;document.querySelectorAll('.nav').forEach(n=>n.classList.toggle('active',n.dataset.page===p));$('breadcrumb').innerHTML='Workspace <span>/</span> '+labels[p];$('sidebar').classList.remove('open');if(p==='attendance')initAttendance();render();}
function stats(){
 const active=state.students.filter(s=>s.status==='Active').length;
 const today=state.attendance.filter(a=>a.date===state.today);
 const present=today.filter(a=>a.status==='Present'||a.status==='Late').length;
 const average=state.grades.length?Math.round(state.grades.reduce((x,g)=>x+g.score/g.maximum*100,0)/state.grades.length):0;
 return {active,today,present,average};
}
function metric(label,value,detail,icon){return '<div class="metric"><div class="metric-top">'+label+'<span class="metric-icon">'+icon+'</span></div><div class="metric-value">'+value+'</div><small>'+detail+'</small></div>';}
function dashboard(){
 const t=stats(),students=state.students;
 let dates=Array.from({length:7},(_,i)=>{let d=new Date(state.today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i-6);const day=d.toISOString().slice(0,10);const a=state.attendance.filter(x=>x.date===day);return {day,rate:pct(a.filter(x=>x.status!=='Absent').length,a.length),label:d.toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'})}});
 const groups=depts.map(d=>({name:d,count:students.filter(s=>s.department===d).length})).filter(d=>d.count);
 const colors=['#168b7f','#6080bf','#d79b58','#7f9c9c','#a99ac9'];
 const deptBars=groups.map((d,i)=>'<div class="dept-row"><div class="dept-top"><span>'+esc(d.name)+'</span><b>'+d.count+'</b></div><div class="track"><div class="fill" style="width:'+pct(d.count,students.length)+'%;background:'+colors[i]+'"></div></div></div>').join('');
 return head('Academic overview','Manage students and monitor academic performance in one place.',button('+ Add student','add'))+
 '<div class="metrics">'+metric('Total students',students.length,t.active+' active enrollments','♙')+metric('Attendance today',t.today.length?pct(t.present,t.today.length)+'%':'—',t.present+' of '+t.today.length+' marked present or late','▤')+metric('Average marks',state.grades.length?t.average+'%':'—',state.grades.length+' recorded results','▥')+metric('Departments',groups.length,'Across all enrolled students','▦')+'</div>'+
 '<div class="dashboard-grid"><div class="panel">'+panelHead('Attendance trend','Present and late records · last 7 days')+'<div class="chart-body"><div class="yaxis"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div><div class="bars">'+dates.map(d=>'<div class="bar-col"><div class="bartrack"><div class="bar" title="'+fmtDate(d.day)+': '+d.rate+'%" style="height:'+d.rate+'%"></div></div><small>'+d.label+'</small></div>').join('')+'</div></div></div><div class="panel">'+panelHead('Students by department','Enrollment distribution')+'<div class="dept-body">'+(deptBars||'<div class="empty">No students yet</div>')+'</div></div></div>'+
 '<div class="panel">'+panelHead('Recent student records','Latest records in the student directory',button('View all students','students','secondary'))+table(['Student','Department','Year','Status'],students.slice(0,5).map(s=>'<tr><td>'+person(s)+'</td><td>'+esc(s.department)+'</td><td>Year '+s.year+'</td><td>'+pill(s.status)+'</td></tr>'))+'</div>';
}
function studentRows(){const q=search.toLowerCase();return state.students.filter(s=>(department==='All departments'||s.department===department)&&[s.name,s.id,s.email,s.department].some(v=>v.toLowerCase().includes(q)));}
function studentTable(){const filtered=studentRows();return table(['Student','Email','Department','Year','Status','Actions'],filtered.map(s=>'<tr><td>'+person(s)+'</td><td>'+esc(s.email)+'</td><td>'+esc(s.department)+'</td><td>Year '+s.year+'</td><td>'+pill(s.status)+'</td><td><button class="table-action" data-action="edit" data-id="'+esc(s.id)+'">Edit</button><button class="table-action delete" data-action="delete" data-id="'+esc(s.id)+'">Delete</button></td></tr>'))+'<div class="table-footer">Showing '+filtered.length+' of '+state.students.length+' students</div>';}
function students(){return head('Student directory','View, search and manage student enrollment records.',button('+ Add student','add'))+'<div class="panel"><div class="toolbar"><div class="filters"><input id="search" class="search" placeholder="Search name, ID or email" value="'+esc(search)+'" aria-label="Search students"><select id="department" aria-label="Filter by department">'+options(['All departments',...depts],department)+'</select></div>'+button('Export CSV','export-students','secondary')+'</div><div id="student-table">'+studentTable()+'</div></div>';}
function initAttendance(){attendanceDraft={};state.students.filter(s=>s.status==='Active').forEach(s=>{attendanceDraft[s.id]=state.attendance.find(a=>a.student_id===s.id&&a.date===selectedDate)?.status||'Present';});}
function attendSummary(){const a=Object.values(attendanceDraft);return '<div class="metrics">'+metric('Active students',a.length,'Attendance roster','♙')+metric('Present',a.filter(v=>v==='Present').length,'On time','✓')+metric('Late',a.filter(v=>v==='Late').length,'Arrived late','◷')+metric('Absent',a.filter(v=>v==='Absent').length,'Not present','×')+'</div>'}
function attendance(){const rows=state.students.filter(s=>s.status==='Active');return head('Attendance','Record and review daily student attendance.',button('Save attendance','save-attendance'))+'<div id="att-summary">'+attendSummary()+'</div><div class="panel"><div class="toolbar"><div class="inline-actions"><label class="filter-label" for="attendance-date">Attendance date</label><input id="attendance-date" type="date" value="'+esc(selectedDate)+'" max="'+esc(state.today)+'"></div>'+button('Mark all present','all-present','secondary')+'</div>'+table(['Student','Department','Attendance status'],rows.map(s=>'<tr><td>'+person(s)+'</td><td>'+esc(s.department)+'</td><td><div class="status-picker">'+['Present','Late','Absent'].map(v=>'<button type="button" class="'+(attendanceDraft[s.id]===v?'chosen':'')+'" data-action="status" data-id="'+esc(s.id)+'" data-s="'+v+'">'+v+'</button>').join('')+'</div></td></tr>'))+'<div class="table-footer">Changes are saved when you select Save attendance.</div></div>';}
const gradeLetter=p=>p>=90?'A+':p>=80?'A':p>=70?'B':p>=60?'C':p>=50?'D':'F';
function gradeTable(){const q=gradeSearch.toLowerCase();let rows=state.grades.map(g=>({g,s:state.students.find(x=>x.id===g.student_id)})).filter(({g,s})=>s&&[s.name,s.id,g.subject].some(x=>x.toLowerCase().includes(q)));return table(['Student','Subject','Score','Percentage','Grade','Action'],rows.map(({g,s})=>{let p=pct(g.score,g.maximum);return '<tr><td>'+person(s)+'</td><td>'+esc(g.subject)+'</td><td><span class="grade-num">'+g.score+'</span> / '+g.maximum+'</td><td>'+p+'%</td><td>'+pill(gradeLetter(p))+'</td><td><button class="table-action" data-action="edit-grade" data-id="'+esc(s.id)+'" data-subject="'+esc(g.subject)+'">Edit</button></td></tr>';}))+'<div class="table-footer">'+rows.length+' results</div>';}
function grades(){return head('Marks & grades','Record student assessments and calculate grades.',button('+ Add marks','add-grade'))+'<div class="panel"><div class="toolbar"><input id="grade-search" class="search" placeholder="Search student or subject" value="'+esc(gradeSearch)+'" aria-label="Search grades">'+button('Export CSV','export-grades','secondary')+'</div><div id="grade-table">'+gradeTable()+'</div></div>';}
function reports(){const rows=state.students.map(s=>{const a=state.attendance.filter(x=>x.student_id===s.id),g=state.grades.filter(x=>x.student_id===s.id),av=g.length?Math.round(g.reduce((x,v)=>x+v.score/v.maximum*100,0)/g.length):null;return '<tr><td>'+person(s)+'</td><td>'+esc(s.department)+'</td><td>'+(a.length?pct(a.filter(x=>x.status!=='Absent').length,a.length)+'%':'—')+'</td><td>'+(av===null?'—':av+'%')+'</td><td>'+(av===null?'—':gradeLetter(av))+'</td></tr>';});return head('Academic reports','Download records or review student-level academic summaries.')+'<div class="report-layout">'+[['Student directory','Export all student enrollment details.','students','♙'],['Attendance report','Export daily student attendance history.','attendance','▤'],['Marks report','Export all subject scores and grades.','grades','▧']].map(x=>'<div class="panel report-card"><div class="report-icon">'+x[3]+'</div><h2>'+x[0]+'</h2><p>'+x[1]+'</p>'+button('Download CSV','export-'+x[2],'secondary')+'</div>').join('')+'</div><div class="panel">'+panelHead('Student performance summary','Attendance and average assessment scores')+table(['Student','Department','Attendance','Average score','Grade'],rows)+'</div>';}
function render(){$('content').innerHTML=({dashboard,students,attendance,grades,reports}[page])();}
function field(label,name,type='text',value='',attrs=''){return '<div><label for="f-'+name+'">'+label+'</label><input id="f-'+name+'" name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attrs+' required></div>'}
function select(label,name,list,value,attrs=''){return '<div><label for="f-'+name+'">'+label+'</label><select id="f-'+name+'" name="'+name+'" '+attrs+'>'+options(list,value)+'</select></div>'}
function modal(title,desc,fields,submit,handler){$('modal-title').textContent=title;$('modal-desc').textContent=desc;$('modal-fields').innerHTML=fields;$('modal-submit').textContent=submit;$('modal-error').textContent='';modalHandler=handler;$('modal').showModal();}
function studentModal(s){const edit=!!s;s=s||{id:'',name:'',email:'',department:depts[0],year:1,status:'Active'};modal(edit?'Edit student':'Add new student','Enter the student’s enrollment details.','<div class="form-grid">'+field('Student ID','id','text',s.id,edit?'readonly':'maxlength="35"')+field('Full name','name','text',s.name,'maxlength="100"')+field('Email address','email','email',s.email)+select('Department','department',depts,s.department)+select('Year','year',[1,2,3,4],s.year)+select('Status','status',['Active','Inactive'],s.status)+'</div>',edit?'Save changes':'Add student',async p=>{await api('/api/student',{...p,edit});toast(edit?'Student updated':'Student added');});}
function gradeModal(id='',subject=''){if(!state.students.length){toast('Add a student first.');return}const g=state.grades.find(x=>x.student_id===id&&x.subject===subject);const stu=state.students.find(s=>s.id===id)||state.students[0];const opts=state.students.map(s=>'<option value="'+esc(s.id)+'" '+(s.id===stu.id?'selected':'')+'>'+esc(s.name)+' · '+esc(s.id)+'</option>').join('');modal(g?'Edit marks':'Record marks','Add an assessment score for a student.','<div class="form-grid"><div class="wide"><label for="f-id">Student</label><select id="f-id" name="id">'+opts+'</select></div>'+field('Subject or assessment','subject','text',subject,'maxlength="60"')+field('Score obtained','score','number',g?.score??'','min="0" step="0.01"')+field('Maximum marks','maximum','number',g?.maximum??100,'min="0.01" step="0.01"')+'</div>','Save marks',async p=>{await api('/api/grade',p);toast('Marks saved');});}
function download(which){let data,header;if(which==='students'){header=['ID','Name','Email','Department','Year','Status'];data=state.students.map(s=>[s.id,s.name,s.email,s.department,s.year,s.status]);}else if(which==='attendance'){header=['Student ID','Name','Date','Status'];data=state.attendance.map(a=>[a.student_id,state.students.find(s=>s.id===a.student_id)?.name||'',a.date,a.status]);}else {header=['Student ID','Name','Subject','Score','Maximum','Percentage','Grade'];data=state.grades.map(g=>[g.student_id,state.students.find(s=>s.id===g.student_id)?.name||'',g.subject,g.score,g.maximum,pct(g.score,g.maximum),gradeLetter(pct(g.score,g.maximum))]);}const csv=[header,...data].map(r=>r.map(v=>{let x=String(v??'');if(/^[=+@-]/.test(x))x="'"+x;return '"'+x.replaceAll('"','""')+'"'}).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='campusledger-'+which+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Report downloaded');}
document.addEventListener('click',async e=>{
 const nav=e.target.closest('[data-page]');if(nav){navigate(nav.dataset.page);return}
 const b=e.target.closest('[data-action]');if(!b)return;const {action,id,s,subject}=b.dataset;
 try{if(action==='reset-demo'){modal('Reset demo','This resets only the sample records in this browser.','<p>Restore the original fictional student records?</p>','Reset demo',async()=>{resetDemo();toast('Demo restored');});}else if(action==='add')studentModal();else if(action==='students')navigate('students');else if(action==='edit')studentModal(state.students.find(x=>x.id===id));else if(action==='delete'){const student=state.students.find(x=>x.id===id);modal('Delete student','This also removes the student’s attendance and marks.','<p>Delete <strong>'+esc(student.name)+'</strong> ('+esc(id)+')?</p>','Delete student',async()=>{await api('/api/delete',{id});toast('Student deleted');});}else if(action==='add-grade')gradeModal();else if(action==='edit-grade')gradeModal(id,subject);else if(action.startsWith('export-'))download(action.slice(7));else if(action==='status'){attendanceDraft[id]=s;b.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('chosen',x===b));$('att-summary').innerHTML=attendSummary();}else if(action==='all-present'){Object.keys(attendanceDraft).forEach(k=>attendanceDraft[k]='Present');render();}else if(action==='save-attendance'){b.disabled=true;await api('/api/attendance',{date:selectedDate,records:Object.entries(attendanceDraft).map(([id,status])=>({id,status}))});await load();initAttendance();render();toast('Attendance saved');}}
 catch(err){toast(err.message);b.disabled=false;}
});
document.addEventListener('input',e=>{if(e.target.id==='search'){search=e.target.value;$('student-table').innerHTML=studentTable();}if(e.target.id==='grade-search'){gradeSearch=e.target.value;$('grade-table').innerHTML=gradeTable();}});
document.addEventListener('change',e=>{if(e.target.id==='department'){department=e.target.value;$('student-table').innerHTML=studentTable()}if(e.target.id==='attendance-date'&&e.target.value){selectedDate=e.target.value;initAttendance();render()}});
$('modal-form').addEventListener('submit',async e=>{e.preventDefault();const b=$('modal-submit');b.disabled=true;$('modal-error').textContent='';try{await modalHandler(Object.fromEntries(new FormData(e.currentTarget)));$('modal').close();await load();if(page==='attendance')initAttendance();render();}catch(err){$('modal-error').textContent=err.message;}finally{b.disabled=false;}});
$('close-modal').onclick=$('cancel-modal').onclick=()=>$('modal').close();
$('mobile-menu').onclick=()=>$('sidebar').classList.toggle('open');
(async()=>{try{await load();render();}catch(e){$('content').innerHTML='<div class="panel empty"><h2>Unable to load records</h2><p>'+esc(e.message)+'</p><button class="primary" onclick="location.reload()">Retry</button></div>';}})();
