/* Mode DEMO (Admin tool › ทดสอบ) — 5 ธ.ค. 2569
   เปิดแล้ว ฐานข้อมูลจะลงเวลาแทนพนักงานประจำกะ (ทีม A / B) ตามกะจริงทุก 5 นาที (pg_cron → demo_tick)
   มาสายบ้าง ออกก่อนบ้าง ยื่นลาพักร้อน/ลาป่วยบ้าง (รอผู้ดูแลอนุมัติเอง) · ลืมลงเวลาน้อยมาก
   Operation / ผู้ดูแล ที่มาทำแทน ไม่ต้องลงเวลา · ข้อมูล DEMO ติดธง demo ล้างทิ้งได้โดยไม่กระทบข้อมูลจริง */
var demoUi={on:null,msg:'',err:'',ask:null,busy:false};
function demoCfg(){var s=ST();return {on:!!s.demoOn,from:s.demoFrom||'',to:s.demoTo||''};}
function demoActive(){var c=demoCfg(),d=bkk(now()).date;return c.on&&!!c.from&&!!c.to&&d>=c.from&&d<=c.to;}
function demoCount(){
  var a=state.attendance.filter(function(x){return x.demo;}).length,l=state.leaves.filter(function(x){return x.demo;}).length,n=state.notifications.filter(function(x){return x.demo;}).length;
  return {att:a,leave:l,notif:n};
}
function demoCard(){
  var c=demoCfg(),today=bkk(now()).date,u=demoUi,on=u.on==null?c.on:u.on;
  var st=!c.on?'<span class="chip mute">ปิดอยู่</span>':demoActive()?'<span class="chip">กำลังทำงาน</span>':today<c.from?'<span class="chip late">รอเริ่ม</span>':'<span class="chip off">หมดช่วงแล้ว</span>';
  var range=c.from&&c.to?' · '+esc(thDate(c.from,{day:'numeric',month:'short'}))+' – '+esc(thDate(c.to,{day:'numeric',month:'short',year:'numeric'})):'';
  var n=demoCount(),ask='';
  if(u.ask){
    var k=u.ask;
    ask='<div class="alert-y stack" style="gap:8px" role="alert"><b>ล้างข้อมูล DEMO ทั้งหมด?</b>'+
      '<span class="small">ลงเวลา '+k.att+' รายการ · คำขอลา '+k.leave+' รายการ (และการทำแทนจากการลานั้น '+k.cover+' รายการ) · แจ้งเตือน '+k.notif+' รายการ</span>'+
      '<span class="small">ลบเฉพาะข้อมูลที่ DEMO สร้าง · ข้อมูลจริงไม่ถูกลบ</span>'+
      '<div class="row" style="gap:8px">'+(k.att+k.leave+k.notif?'<button class="btn danger" data-act="demo-clear-yes">ยืนยันล้างข้อมูล DEMO</button>':'<span class="muted small">ไม่มีข้อมูล DEMO</span>')+'<button class="btn sec" data-act="demo-clear-no">ยกเลิก</button></div></div>';
  }
  return '<section class="card stack" id="demoCard"><h2>Mode DEMO</h2>'+
    '<p class="muted small">ให้ระบบเป็นพนักงานประจำกะ (ทีม A / B) แทนชั่วคราว: กดเข้า-ออกงานตามกะของแต่ละคน มาสายบ้าง ออกก่อนบ้าง ยื่นลาพักร้อน / ลาป่วยบ้าง (คุณอนุมัติเองที่เมนูลา) · ลืมลงเวลาน้อยมาก · Operation ที่มาทำแทนไม่ต้องลงเวลา</p>'+
    '<p class="small">สถานะ: '+st+range+'</p>'+
    '<div class="pref">'+swRow('demo-sw',on,'เปิด Mode DEMO')+'</div>'+
    '<div class="fields"><div><label>เริ่มวันที่</label>'+dateField('demoFrom',getDv('demoFrom',c.from||today))+'</div><div><label>ถึงวันที่</label>'+dateField('demoTo',getDv('demoTo',c.to||today.slice(0,4)+'-12-31'))+'</div></div>'+
    '<div class="row"><button class="btn" data-act="demo-save"'+(u.busy?' disabled':'')+'>บันทึก</button>'+(u.msg?'<span class="ok" role="status">'+esc(u.msg)+'</span>':'')+(u.err?'<span class="err" role="alert">'+esc(u.err)+'</span>':'')+'</div>'+
    '<div class="demosum small"><span>ข้อมูลที่ DEMO สร้างไว้: <b class="tnum">'+n.att+'</b> ลงเวลา · <b class="tnum">'+n.leave+'</b> คำขอลา · <b class="tnum">'+n.notif+'</b> แจ้งเตือน</span>'+
    (u.ask?'':'<button class="btn sec sm" data-act="demo-clear"'+(u.busy?' disabled':'')+'>ล้างข้อมูล DEMO…</button>')+'</div>'+ask+
    '</section>';
}
function demoMsg(){var c=demoCfg();return c.on?'เปิด Mode DEMO ('+thDate(c.from,{day:'numeric',month:'short'})+' – '+thDate(c.to,{day:'numeric',month:'short'})+')':'ปิด Mode DEMO แล้ว';}
async function demoSave(){
  var u=demoUi,c=demoCfg(),on=u.on==null?c.on:u.on,f=dv.demoFrom||c.from,t=dv.demoTo||c.to;
  u.err='';u.msg='';
  if(on&&(!f||!t)){u.err='เลือกวันเริ่มและวันสิ้นสุด';rerenderSettings();return;}
  if(f&&t&&f>t){u.err='วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม';rerenderSettings();return;}
  u.busy=true;rerenderSettings();
  try{await rpc('admin_set_demo',{p_on:on,p_from:f||null,p_to:t||null});await loadAll();u.on=null;u.msg=demoMsg();toast(u.msg,on?'ระบบจะลงเวลาแทนพนักงานทุก 5 นาที':'ข้อมูลที่สร้างไว้ยังอยู่ ล้างได้ที่ปุ่ม "ล้างข้อมูล DEMO"','ok');}
  catch(e){u.err=errMsg(e);}
  u.busy=false;renderAll();
}
async function demoClear(dry){
  var u=demoUi;u.err='';u.msg='';u.busy=true;rerenderSettings();
  try{
    var r=await rpc('admin_demo_clear',{p_dry:dry});
    if(dry)u.ask=r||{att:0,leave:0,notif:0,cover:0};
    else{u.ask=null;await loadAll();u.msg='ล้างข้อมูล DEMO แล้ว';toast(u.msg,'ลงเวลา '+r.att+' · คำขอลา '+r.leave+' · แจ้งเตือน '+r.notif,'ok');}
  }catch(e){u.err=errMsg(e);}
  u.busy=false;renderAll();
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-act^="demo-"]');if(!b||b.disabled||!me||me.role!=='admin')return;
  var a=b.getAttribute('data-act');
  if(a==='demo-go'){e.stopPropagation();view='settings';setTab='test';accOpen='demo';resetUi();renderAll();window.scrollTo(0,0);return;} // ป้าย DEMO บนแถบบน → เปิดการ์ด
  if(view!=='settings')return;e.stopPropagation();
  if(a==='demo-sw'){if(demoUi.busy)return;var c=demoCfg();demoUi.on=!(demoUi.on==null?c.on:demoUi.on);demoUi.msg=''; // สวิตช์ = บันทึกทันที ไม่ถามยืนยัน
    demoSave().then(function(){if(demoUi.err){demoUi.on=null;rerenderSettings();}});}
  else if(a==='demo-save')demoSave();
  else if(a==='demo-clear')demoClear(true);
  else if(a==='demo-clear-yes')demoClear(false);
  else if(a==='demo-clear-no'){demoUi.ask=null;rerenderSettings();}
},true);
