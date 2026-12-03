/* ตารางกะของพนักงาน (3 ธ.ค. 2569): เห็นเฉพาะกะของตัวเอง ไม่เห็นของเพื่อน · ผู้ดูแลยังเห็นตารางทั้งทีมเหมือนเดิม
   มุมมอง เดือน / สัปดาห์ · กดวันที่ดูรายละเอียด (กะ สถานะ เวลาเข้า-ออกของตัวเอง)
   กะที่ไปทำแทนคนอื่น แสดงแค่ "ทำแทน" ไม่บอกชื่อ · วันที่ตัวเองหยุด บอกชื่อคนที่มาทำแทน
   เลือกเดือนที่อยากดูจากช่องเลือกได้ทันที (ย้อนหลัง 12 เดือน ถึงล่วงหน้า 12 เดือน) */
var msMode='month',msDay='';
function myEntries(d){
  var out=[];
  SHIFTS.forEach(function(s){
    var sl=slot(d,s);if(!sl)return;
    if(sl.working&&sl.working.id===me.id)out.push({s:s,kind:sl.off?(sl.kind==='swap'?'swap':sl.kind==='flex'||s.id==='A5'?'flex':'cover'):'own'});
    else if(sl.off&&sl.regular&&sl.regular.id===me.id)out.push({s:s,kind:'off',why:LEAVE_TH[sl.kind]?LEAVE_TH[sl.kind]:sl.kind==='swap'?'สลับกะ':'หยุด',by:sl.cover||null,hide:!ST().showCover});
  });
  return out;
}
function msLabel(x){
  return x.kind==='own'?'ทำงาน':x.kind==='cover'?'ทำแทน':x.kind==='swap'?'สลับกะ':x.kind==='flex'?'กะฉุกเฉิน':x.why;
}
function msChip(x){
  var cls=x.kind==='off'?'off':x.kind==='own'?'':'cov';
  return '<span class="mschip '+cls+'"><b class="tnum">'+esc(x.s.start.replace(':','.'))+'</b><span class="msl"> '+esc(msLabel(x))+'</span></span>';
}
function myAtt(d,s){return state.attendance.find(function(a){return a.emp===me.id&&a.date===d&&a.shift===s.id;});}
function msDetail(d){
  var es=myEntries(d),hn=me.team==='A'?holName(d):'';
  var body=es.map(function(x){
    var a=x.kind==='off'?null:myAtt(d,x.s);
    return '<div class="msd'+(x.kind==='off'?' off':'')+'"><div class="row between"><b class="tnum">'+shiftLabel(x.s)+'</b><span class="chip '+(x.kind==='off'?'off':x.kind==='own'?'mute':'')+'">'+esc(msLabel(x))+'</span></div>'+
      (a?'<p class="small tnum">เข้า '+fmtHM(a.in)+(a.lateFlag?' <span class="chip late">สาย '+a.late+' นาที</span>':'')+' · ออก '+(a.out?fmtHM(a.out)+(a.earlyFlag?' <span class="chip late">ออกก่อน '+a.early+' นาที</span>':''):'ยังไม่ออก')+'</p>'
         :x.kind==='off'?'<p class="small">ไม่ต้องเข้างานกะนี้'+(x.hide?'':' · ')+(x.hide?'':x.by?'ผู้ทำแทน: <b>'+esc(x.by.name)+'</b>':'<span class="muted">ยังไม่มีผู้ทำแทน</span>')+'</p>':(d<bkk(now()).date?'<p class="muted small">ไม่มีบันทึกเวลา</p>':''))+'</div>';
  }).join('');
  if(!body)body='<p class="muted">'+(hn?'วันหยุด: '+esc(hn):'ไม่มีกะของคุณในวันนี้')+'</p>';
  return '<section class="card stack" id="msDet"><h2>'+esc(thDate(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))+'</h2>'+body+'</section>';
}
function viewMySched(){
  var today=bkk(now()).date,A=schedAnchor||today;if(!msDay)msDay=today;
  var T=TEAMS[me.team],sub=(T?T.name+(T.days&&T.days.length?' ('+teamDayText(me.team)+')':''):'')+' · เห็นเฉพาะกะของคุณ';
  var nav='<div class="row"><button class="btn sec sm" data-act="ms-nav" data-n="-1" aria-label="ก่อนหน้า">‹</button><button class="btn sec sm" data-act="ms-today">วันนี้</button><button class="btn sec sm" data-act="ms-nav" data-n="1" aria-label="ถัดไป">›</button></div>';
  var seg='<div class="seg" role="group" aria-label="มุมมอง"><button data-act="ms-mode" data-m="month" aria-pressed="'+(msMode==='month')+'">เดือน</button><button data-act="ms-mode" data-m="week" aria-pressed="'+(msMode==='week')+'">สัปดาห์</button></div>';
  var body='',title='',cm=A.slice(0,7),opts=[];
  for(var k=-12;k<=12;k++)opts.push(addMonth(today.slice(0,7),k));
  if(opts.indexOf(cm)<0){opts.push(cm);opts.sort();}
  var pick='<label class="mspick"><span class="sr">เลือกเดือน</span><select id="msMonth" aria-label="เลือกเดือน">'+opts.map(function(m){return '<option value="'+m+'"'+(m===cm?' selected':'')+'>'+esc(thDate(m+'-01',{month:'long',year:'numeric'}))+'</option>';}).join('')+'</select></label>';
  if(msMode==='month'){
    var m0=A.slice(0,7);title=thDate(m0+'-01',{month:'long',year:'numeric'});
    var cells=monthGrid(m0).map(function(d){
      if(d.slice(0,7)!==m0)return '<span class="mscell pad"></span>';
      var es=myEntries(d),na=me.team!=='OPS'&&teamDayIdx(me.team,d)<0&&!es.length,hn=me.team==='A'?holName(d):'';
      return '<button type="button" class="mscell'+(na?' na':'')+(d===today?' tod':'')+(d===msDay?' sel':'')+(es.length?' has':'')+'" data-act="ms-pick" data-d="'+d+'" aria-pressed="'+(d===msDay)+'" aria-label="'+esc(dayShort(d))+(es.length?' · '+es.map(function(x){return shiftLabel(x.s)+' '+msLabel(x)+(x.kind==='off'&&x.by&&!x.hide?' ('+x.by.name+' ทำแทน)':'');}).join(', '):'')+'">'+
        '<span class="msn">'+(+d.slice(8))+'</span>'+es.map(msChip).join('')+(hn&&!es.length?'<span class="mshol">'+esc(hn)+'</span>':'')+'</button>';
    }).join('');
    body='<div class="msgrid msh">'+WEEK_ORDER.map(function(w){return '<span>'+DOW_S[w].replace('.','')+'</span>';}).join('')+'</div><div class="msgrid">'+cells+'</div>';
  }else{
    var w0=mondayOf(A);title=thDate(w0,{day:'numeric',month:'short'})+' – '+thDate(addDays(w0,6),{day:'numeric',month:'short',year:'numeric'});
    body='<div class="list">'+[0,1,2,3,4,5,6].map(function(i){var d=addDays(w0,i),es=myEntries(d),hn=me.team==='A'?holName(d):'';
      return '<button type="button" class="li lib mswk'+(d===today?' tod':'')+(d===msDay?' sel':'')+'" data-act="ms-pick" data-d="'+d+'"><span class="when">'+esc(dayShort(d))+'</span><span class="row" style="gap:6px;justify-content:flex-end">'+(es.map(function(x){return msChip(x)+(x.kind==='off'&&x.by&&!x.hide?'<span class="small muted">'+esc(fn(x.by))+' ทำแทน</span>':'');}).join('')||'<span class="muted small">'+(hn?esc(hn):'ไม่มีกะ')+'</span>')+'</span></button>';}).join('')+'</div>';
  }
  return '<div class="stack"><div><h1>ตารางกะของฉัน</h1><p class="muted">'+esc(sub)+'</p></div>'+
    '<div class="row between">'+seg+nav+'</div><div class="row between mstop">'+pick+(msMode==='week'?'<b>'+esc(title)+'</b>':'')+'</div>'+
    '<section class="card">'+body+'</section>'+
    '<p class="muted small"><span class="mschip">ทำงาน</span> <span class="mschip cov">ทำแทน / สลับ / ฉุกเฉิน</span> <span class="mschip off">หยุด / ลา</span></p>'+
    msDetail(msDay)+'</div>';
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-act^="ms-"]');if(!b||!me||view!=='schedule')return;
  e.stopPropagation();var a=b.getAttribute('data-act'),A=schedAnchor||bkk(now()).date;
  if(a==='ms-mode')msMode=b.getAttribute('data-m');
  else if(a==='ms-today'){schedAnchor=bkk(now()).date;msDay=schedAnchor;}
  else if(a==='ms-nav'){var n=+b.getAttribute('data-n');schedAnchor=msMode==='month'?addMonth(A.slice(0,7),n)+'-01':addDays(A,7*n);}
  else if(a==='ms-pick'){msDay=b.getAttribute('data-d');}
  renderView();
  if(a==='ms-pick'){var dd=$('msDet');if(dd&&dd.scrollIntoView&&dd.getBoundingClientRect().top>window.innerHeight-120)dd.scrollIntoView({block:'start',behavior:'smooth'});}
},true);
// เลือกเดือน → ไปเดือนนั้นทันที (ไม่โฟกัสช่องเลือกซ้ำ เพราะ iOS จะเปิดรายการขึ้นมาใหม่)
document.addEventListener('change',function(e){
  var t=e.target;if(!t||t.id!=='msMonth'||view!=='schedule')return;
  var m=t.value,td=bkk(now()).date;schedAnchor=m+'-01';msDay=td.slice(0,7)===m?td:m+'-01';renderView();
});
