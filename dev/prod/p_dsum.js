/* สรุปการเข้างานประจำวัน (ผู้ดูแล) — 8 ธ.ค. 2569
   ฐานข้อมูลส่งสรุปของเมื่อวานทุกวันตามเวลาที่ตั้ง (pg_cron → summary_tick → แจ้งเตือน + Web Push เฉพาะผู้ดูแล)
   หน้าเว็บผู้ดูแล: หน้าต่างสรุปเด้งวันละครั้ง หลังระบบส่งสรุปของวันนี้แล้ว (settings.sum_sent = วันนี้) · จำว่าเห็นแล้วในเครื่อง (wc-dsum-<id>)
   เลื่อนดูวันก่อน ๆ ได้ (daily_summary) · เปิด/ปิด + เวลาส่ง ตั้งที่ Admin tool › กฎ (การ์ด dsumCard, admin_set_summary) */
var dsum={open:false,d:'',data:null,busy:false,err:''},dsumUi={on:null,msg:'',err:'',busy:false};
function dsumCfg(){var s=ST();return {on:s.sumOn!==false,time:s.sumTime||'09:00',sent:s.sumSent||''};}
function dsumKey(){return 'wc-dsum-'+(me&&me.id);}
function dsumMin(m){m=+m||0;return m<60?m+' นาที':Math.floor(m/60)+' ชม.'+(m%60?' '+(m%60)+' นาที':'');}
/* เด้งเอง: ผู้ดูแล + เปิดใช้ + ระบบส่งของวันนี้แล้ว + ยังไม่เคยเห็นวันนี้ + ไม่มีหน้าต่างอื่นเปิดอยู่ */
function dsumAuto(){
  if(!me||me.role!=='admin'||dsum.open||document.hidden||document.querySelector('.overlay'))return;
  var c=dsumCfg(),td=bkk(now()).date;
  if(!c.on||c.sent!==td)return;
  try{if(localStorage.getItem(dsumKey())===td)return;localStorage.setItem(dsumKey(),td);}catch(e){return;}
  dsumOpen(addDays(td,-1));
}
async function dsumOpen(d){
  dsum.open=true;dsum.d=d;dsum.data=null;dsum.err='';dsum.busy=true;dsumPaint();
  try{var r=await rpc('daily_summary',{p_date:d});if(dsum.d===d)dsum.data=r;}
  catch(e){if(dsum.d===d)dsum.err=errMsg(e);}
  if(dsum.d===d){dsum.busy=false;dsumPaint();}
}
function dsumClose(){dsum.open=false;dsum.data=null;dsumPaint();}
function dsumChip(r){
  var h=r.k==='ok'?'<span class="chip">ตรงเวลา</span>':r.k==='late'?'<span class="chip late">สาย '+dsumMin(r.late)+'</span>':
    r.k==='leave'?'<span class="chip mute">ลา</span>':'<span class="chip off">ไม่ลงเวลา</span>';
  if(r.early)h+='<span class="chip late">ออกก่อน '+dsumMin(r.early)+'</span>';
  if(r.noout)h+='<span class="chip mute">ยังไม่ลงเวลาออก</span>';
  return h;
}
function dsumTeam(t,tm){
  if(!tm)return '';
  var rows=tm.rows||[],lv=tm.leave||[],n={ok:0,late:0,miss:0};
  rows.forEach(function(r){if(n[r.k]!=null)n[r.k]++;});
  var head='<div class="dshd"><h3>'+esc(TEAMS[t]?TEAMS[t].name:t)+'</h3>';
  if(!tm.works)return '<section class="dsteam">'+head+'</div><p class="muted small">ทีมนี้หยุด'+(tm.hol?' · '+esc(_td(tm.hol)):'')+'</p></section>';
  head+='<div class="dscnt"><span class="chip">ตรงเวลา <b class="tnum">'+n.ok+'</b></span><span class="chip'+(n.late?' late':' mute')+'">สาย <b class="tnum">'+n.late+'</b></span>'+
    (n.miss?'<span class="chip off">ไม่ลงเวลา <b class="tnum">'+n.miss+'</b></span>':'')+(lv.length?'<span class="chip mute">ลา <b class="tnum">'+lv.length+'</b></span>':'')+'</div></div>';
  var list=rows.length?'<ul class="dslist">'+rows.map(function(r){
    var io=r.cin?'เข้า '+esc(r.cin)+(r.cout?' · ออก '+esc(r.cout):''):'';
    return '<li class="dsrow k-'+esc(r.k)+'"><div class="dsn"><b>'+esc(r.name)+'</b><span class="muted small">กะ '+esc(r.start)+'–'+esc(r.end)+(r.cover?' · ทำแทน':'')+'</span></div>'+
      '<div class="dst"><span class="dschips">'+dsumChip(r)+'</span>'+(io?'<span class="muted small tnum">'+io+'</span>':'')+'</div></li>';
  }).join('')+'</ul>':'<p class="muted small">ไม่มีกะที่ต้องลงเวลา</p>';
  var lvh=lv.length?'<p class="small dslv"><b>ลางาน:</b> '+lv.map(function(x){return esc(x.name)+' ('+esc(LEAVE_TH[x.type]||x.type)+')';}).join(', ')+'</p>':'';
  return '<section class="dsteam">'+head+list+lvh+'</section>';
}
function dsumPaint(){
  var box=$('dsumbox');
  if(!box){box=document.createElement('div');box.id='dsumbox';document.body.appendChild(box);}
  if(!dsum.open||!me){box.innerHTML='';return;}
  var td=bkk(now()).date,y=addDays(td,-1),d=dsum.d,body;
  if(dsum.err)body='<p class="err" role="alert">'+esc(dsum.err)+'</p>';
  else if(!dsum.data)body='<p class="muted" role="status">กำลังโหลด…</p>';
  else body=dsumTeam('A',dsum.data.A)+dsumTeam('B',dsum.data.B);
  var sub=(d===y?'เมื่อวาน · ':'')+thDate(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  box.innerHTML='<div class="overlay" data-act="dsum-bg"><div class="modal detm dsm" role="dialog" aria-modal="true" aria-labelledby="dsT" tabindex="-1">'+
    '<div class="dhd"><div class="grow"><h2 id="dsT">สรุปการเข้างาน</h2><p class="muted small">'+esc(sub)+'</p></div>'+
    '<button class="iconbtn" data-act="dsum-prev" aria-label="วันก่อนหน้า"'+(d<=addDays(td,-366)?' disabled':'')+'>‹</button>'+
    '<button class="iconbtn" data-act="dsum-next" aria-label="วันถัดไป"'+(d>=y?' disabled':'')+'>›</button>'+
    '<button class="iconbtn" data-act="dsum-close" aria-label="ปิด">✕</button></div>'+
    '<div class="dbody stack">'+body+'</div>'+
    '<div class="row dft"><button class="btn sec" data-act="dsum-day">ดูรายละเอียดวันนั้น</button><button class="btn" data-act="dsum-ok">รับทราบ</button></div></div></div>';
  var m=box.querySelector('.modal');if(m&&!m.contains(document.activeElement))try{m.focus({preventScroll:true});}catch(e){}
}
/* การ์ดใน Admin tool › กฎ */
function dsumCard(){
  var c=dsumCfg(),u=dsumUi,on=u.on==null?c.on:u.on,td=bkk(now()).date;
  var st=!c.on?'<span class="chip mute">ปิดอยู่</span>':c.sent===td?'<span class="chip">ส่งของวันนี้แล้ว</span>':'<span class="chip late">รอส่ง '+esc(c.time)+' น.</span>';
  return '<section class="card stack" id="dsumCard"><h2>สรุปการเข้างานประจำวัน</h2>'+
    '<p class="muted small">ทุกวันตามเวลาที่ตั้ง ระบบสรุปของเมื่อวานว่าใครตรงเวลา ใครสาย ใครไม่ลงเวลา หรือลา แยกทีม A / B ส่งเป็นแจ้งเตือน (กระดิ่ง + แจ้งเตือนของเครื่อง) ถึงผู้ดูแลเท่านั้น และเด้งหน้าต่างสรุปให้ผู้ดูแลวันละครั้ง</p>'+
    '<p class="small">สถานะ: '+st+'</p>'+
    '<div class="pref">'+swRow('dsum-sw',on,'ส่งสรุปทุกวัน')+'</div>'+
    '<div class="fields"><div><label for="dsumTime">เวลาส่ง</label><input id="dsumTime" type="time" step="60" value="'+esc(getDv('dsumTime',c.time))+'"></div></div>'+
    '<div class="row"><button class="btn" data-act="dsum-save"'+(u.busy?' disabled':'')+'>บันทึก</button><button class="btn sec" data-act="dsum-view">ดูสรุปเมื่อวาน</button>'+
    (u.msg?'<span class="ok" role="status">'+esc(u.msg)+'</span>':'')+(u.err?'<span class="err" role="alert">'+esc(u.err)+'</span>':'')+'</div></section>';
}
async function dsumSave(){
  var u=dsumUi,c=dsumCfg(),on=u.on==null?c.on:u.on,el=$('dsumTime'),t=(el&&el.value||'').slice(0,5);
  u.err='';u.msg='';
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)){u.err='เลือกเวลาส่งสรุป';rerenderSettings();return;}
  u.busy=true;rerenderSettings();
  try{
    await rpc('admin_set_summary',{p_on:on,p_time:t});await loadAll();u.on=null;delete dv.dsumTime;
    u.msg=on?'ส่งสรุปทุกวันเวลา '+t+' น.':'ปิดการส่งสรุปแล้ว';toast(u.msg,on?'ผู้ดูแลจะได้รับแจ้งเตือนสรุปของเมื่อวานทุกวัน':'','ok');
  }catch(e){u.err=errMsg(e);}
  u.busy=false;renderAll();
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-act^="dsum-"]');if(!b||b.disabled||!me||me.role!=='admin')return;
  var a=b.getAttribute('data-act'),td=bkk(now()).date;
  if(a==='dsum-bg'&&e.target!==b)return; // คลิกในหน้าต่าง ไม่ใช่พื้นหลัง
  e.stopPropagation();
  if(a==='dsum-close'||a==='dsum-ok'||a==='dsum-bg')dsumClose();
  else if(a==='dsum-prev')dsumOpen(addDays(dsum.d,-1));
  else if(a==='dsum-next'&&dsum.d<addDays(td,-1))dsumOpen(addDays(dsum.d,1));
  else if(a==='dsum-day'){var d=dsum.d;dsumClose();view='today';resetUi();renderAll();window.scrollTo(0,0);setTimeout(function(){openDet('day:'+d);},30);}
  else if(a==='dsum-view')dsumOpen(addDays(td,-1));
  else if(a==='dsum-sw'&&view==='settings'){if(dsumUi.busy)return;var c=dsumCfg();dsumUi.on=!(dsumUi.on==null?c.on:dsumUi.on);dsumUi.msg=''; // สวิตช์ = บันทึกทันที ไม่ถามยืนยัน
    dsumSave().then(function(){if(dsumUi.err){dsumUi.on=null;rerenderSettings();}});}
  else if(a==='dsum-save'&&view==='settings')dsumSave();
},true);
document.addEventListener('change',function(e){if(e.target&&e.target.id==='dsumTime'){dv.dsumTime=e.target.value;dsumUi.msg='';}},true);
document.addEventListener('keydown',function(e){if(dsum.open&&e.key==='Escape'&&!document.querySelector('#cfbox .overlay')){e.stopImmediatePropagation();dsumClose();}},true);
setInterval(dsumAuto,15000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)setTimeout(dsumAuto,1500);});
