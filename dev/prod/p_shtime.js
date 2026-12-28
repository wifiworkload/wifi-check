/* ---------- เวลากะเปลี่ยนได้ตามวันที่ (28 ธ.ค. 2569) ----------
   ตาราง shift_times (shift_id, from_date, start_time, end_time) · ตอนนี้ผู้ดูแลตั้งได้เฉพาะทีม B (B1 กลางวัน, B2 กลางคืน)
   - มีผลตั้งแต่วันที่เลือก (พรุ่งนี้เป็นต้นไป) วันก่อนหน้าใช้เวลาเดิม → ประวัติ สาย/ออกก่อน/ชั่วโมงทำงาน ไม่เปลี่ยน
   - startTs/endTs/shiftLabel/crosses รับวันที่ → ใช้เวลาของวันนั้น (ฐานข้อมูล shift_st/shift_et ต้องตรงกัน)
   - SHIFTS[i].start/end = เวลาของ "วันนี้" (shSync หลังโหลดข้อมูล) · ค่าเดิมในโค้ดเก็บไว้ที่ b0/b1 */
function shRow(d,id){var b=null;((state&&state.shiftTimes)||[]).forEach(function(r){if(r.shift===id&&r.from<=d&&(!b||r.from>b.from))b=r;});return b;}
function shBase(s){if(s.b0==null){s.b0=s.start;s.b1=s.end;}return s;}
function shD(s,d){
  if(!s||!d)return s;shBase(s);
  var r=shRow(d,s.id),st=r?r.start:s.b0,en=r?r.end:s.b1;
  if(st===s.start&&en===s.end)return s;
  var o={};for(var k in s)o[k]=s[k];o.start=st;o.end=en;return o;
}
function shSync(){var t=bkk(now()).date;SHIFTS.forEach(function(s){var x=shD(shBase(s),t),st=x.start,en=x.end;s.start=st;s.end=en;});}
/* หัวตารางหลายวัน: เวลาของวันแรก ถ้าเปลี่ยนระหว่างช่วงบอกเวลาใหม่ด้วย */
function shLblR(s,days){
  if(!days||!days.length)return shiftLabel(s);
  var a=shiftLabel(s,days[0]),z=shiftLabel(s,days[days.length-1]);
  if(a===z)return a;
  var ch=days.find(function(d){return shiftLabel(s,d)!==a;});
  return a+'<br><span class="small shnew">ตั้งแต่ '+esc(thDate(ch,{day:'numeric',month:'short'}))+' '+shiftLabel(s,ch)+'</span>';
}
/* ---------- การ์ด: เวลาเข้า–ออกกะทีม B (อยู่ในการ์ดรอบทำงานทีม B) ---------- */
var shbUi={edit:false,ds:'',de:'',ns:'',ne:'',msg:''},SHB_PRE=['07:00','07:30','08:00','08:30','09:00'];
function shbFuture(){
  var t=bkk(now()).date,m={};
  ((state&&state.shiftTimes)||[]).forEach(function(r){if(r.from>t&&(r.shift==='B1'||r.shift==='B2')){(m[r.from]=m[r.from]||{from:r.from})[r.shift]=r;}});
  return Object.keys(m).sort().map(function(k){return m[k];});
}
function hmDot(t){return String(t||'').replace(':','.');}
function hmAdd(t,min){var m=(toMin(t)+min+1440*2)%1440;return ('0'+Math.floor(m/60)).slice(-2)+':'+('0'+m%60).slice(-2);}
function shbLen(a,b){var m=(toMin(b)-toMin(a)+1440)%1440;return m||1440;}
function shbHrs(m){var h=Math.floor(m/60),r=m%60;return h+' ชม.'+(r?' '+r+' นาที':'');}
function shbDefFrom(){var t=bkk(now()).date,d=addDays(t,1);while(dowOf(d)!==5)d=addDays(d,1);return d;}
function shbSection(){
  var B1=shiftById('B1'),B2=shiftById('B2'),fut=shbFuture();
  var cur='<p>ตอนนี้: กะกลางวัน <b class="tnum">'+shiftLabel(B1)+'</b> · กะกลางคืน <b class="tnum">'+shiftLabel(B2)+'</b></p>';
  var list=fut.map(function(f){
    var a=f.B1,b=f.B2;
    return '<div class="li shbli"><span class="grow">ตั้งแต่ <b>'+esc(thDate(f.from,{weekday:'short',day:'numeric',month:'short',year:'numeric'}))+'</b><br><span class="small">กะกลางวัน <span class="nw tnum">'+(a?hmDot(a.start)+'–'+hmDot(a.end):'เดิม')+'</span> · กะกลางคืน <span class="nw tnum">'+(b?hmDot(b.start)+'–'+hmDot(b.end):'เดิม')+'</span></span></span>'+
      '<button class="btn sm sec" data-act="shb-del" data-id="'+f.from+'">ยกเลิก</button></div>';
  }).join('');
  var msg=shbUi.msg?'<p class="ok small" role="status">'+esc(shbUi.msg)+'</p>':'';
  if(!shbUi.edit)return '<div class="stack shb" id="shbBox"><h3>เวลาเข้า–ออกกะ</h3>'+cur+(list?'<p class="muted small">เปลี่ยนเวลาที่ตั้งไว้</p>'+list:'')+msg+
    '<div class="row"><button class="btn sec" data-act="shb-edit">เปลี่ยนเวลากะ</button></div><div class="err" id="shbErr" role="alert"></div></div>';
  var u=shbUi,dl=shbLen(u.ds,u.de),nl=shbLen(u.ns,u.ne);
  var tf=function(id,v,lab){return '<div><label for="'+id+'">'+lab+'</label><input type="time" id="'+id+'" value="'+esc(v)+'" step="300"></div>';};
  return '<div class="stack shb" id="shbBox"><h3>เปลี่ยนเวลากะทีม B</h3>'+cur+
    '<div class="fields"><div><label>เริ่มใช้ตั้งแต่วันที่</label>'+dateField('shbFrom',getDv('shbFrom',shbDefFrom()))+'</div></div>'+
    '<p class="small muted" style="margin:0">เลือกเวลาเริ่มกะกลางวันแบบเร็ว (กะละ 12 ชม.)</p><div class="row shbpre">'+SHB_PRE.map(function(v){return '<button type="button" class="chip'+(u.ds===v&&u.de===hmAdd(v,720)&&u.ns===u.de&&u.ne===v?' on':'')+'" data-act="shb-pre" data-v="'+v+'">'+hmDot(v)+'–'+hmDot(hmAdd(v,720))+'</button>';}).join('')+'</div>'+
    '<div class="fields">'+tf('shbDs',u.ds,'กะกลางวัน เริ่ม')+tf('shbDe',u.de,'กะกลางวัน เลิก')+'</div>'+
    '<div class="fields">'+tf('shbNs',u.ns,'กะกลางคืน เริ่ม')+tf('shbNe',u.ne,'กะกลางคืน เลิก')+'</div>'+
    '<p class="small muted tnum" id="shbSum">กะกลางวันยาว '+shbHrs(dl)+' · กะกลางคืนยาว '+shbHrs(nl)+'</p>'+
    '<p class="muted small">ก่อนวันเริ่มยังใช้เวลาเดิม ประวัติการลงเวลาเดิมไม่เปลี่ยน · การหมุนกะและคนในกะเหมือนเดิม · พนักงานทีม B จะได้รับแจ้งเตือน</p>'+
    '<div class="err" id="shbErr" role="alert"></div><div class="row"><button class="btn" data-act="shb-save">บันทึกเวลากะ</button><button class="btn sec" data-act="shb-cancel">ยกเลิก</button></div></div>';
}
/* วาดใหม่โดยไม่เด้งขึ้นบน: จำตำแหน่งเลื่อนของป๊อปอัป + หน้า แล้วใส่คืน */
function shbKeep(fn){var sc=document.querySelector('#main section.spop.open'),top=sc?sc.scrollTop:0,wy=window.scrollY;var r=fn();
  var back=function(){var s2=document.querySelector('#main section.spop.open');if(s2)s2.scrollTop=top;if(Math.abs(window.scrollY-wy)>1)window.scrollTo(0,wy);};back();
  if(r&&r.then)r.then(back,back);return r;}
/* ปุ่มเวลาสำเร็จรูป: ใส่ค่าในช่องเลย ไม่ต้องวาดการ์ดใหม่ */
function shbFill(){var u=shbUi;[['shbDs',u.ds],['shbDe',u.de],['shbNs',u.ns],['shbNe',u.ne]].forEach(function(x){var e=$(x[0]);if(e&&e!==document.activeElement)e.value=x[1];});
  document.querySelectorAll('[data-act=shb-pre]').forEach(function(b){var v=b.getAttribute('data-v'),on=u.ds===v&&u.de===hmAdd(v,720)&&u.ns===u.de&&u.ne===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});shbSum();}
function shbOpen(){
  var f=shbFuture()[0],B1=shiftById('B1'),B2=shiftById('B2');
  var a=f&&f.B1?f.B1:B1,b=f&&f.B2?f.B2:B2;
  shbUi={edit:true,ds:a.start,de:a.end,ns:b.start,ne:b.end,msg:''};
  if(f)dv.shbFrom=f.from;else delete dv.shbFrom;
  shbKeep(shbRedraw);
}
/* วาดใหม่เฉพาะการ์ดเวลากะ (ไม่วาดทั้งหน้า → ป๊อปอัปไม่ถูกสร้างใหม่ ไม่ขยับ) */
function shbRedraw(){var b=$('shbBox');if(!b){renderView();return;}b.outerHTML=shbSection();}
function shbCheck(){
  var u=shbUi,t=bkk(now()).date,f=getDv('shbFrom',shbDefFrom());
  if(!/^\d\d:\d\d$/.test(u.ds)||!/^\d\d:\d\d$/.test(u.de)||!/^\d\d:\d\d$/.test(u.ns)||!/^\d\d:\d\d$/.test(u.ne))return 'กรอกเวลาให้ครบ';
  if(f<=t)return 'เลือกวันเริ่มตั้งแต่พรุ่งนี้เป็นต้นไป';
  if(f>addDays(t,366))return 'เลือกวันเริ่มได้ไม่เกิน 1 ปี';
  var dl=(toMin(u.de)-toMin(u.ds)+1440)%1440,nl=(toMin(u.ne)-toMin(u.ns)+1440)%1440;
  if(dl<60||dl>960||nl<60||nl>960)return 'กะหนึ่งต้องยาว 1–16 ชั่วโมง';
  return '';
}
async function shbSave(){
  if(busy)return;var er=$('shbErr'),m=shbCheck();
  if(m){if(er)er.textContent=m;return;}
  var u=shbUi,f=getDv('shbFrom',shbDefFrom());
  busy=true;if(er)er.textContent='';
  try{
    await rpc('admin_set_shift_b',{p_from:f,p_day_s:u.ds,p_day_e:u.de,p_night_s:u.ns,p_night_e:u.ne});
    shbUi={edit:false,msg:'บันทึกแล้ว · เริ่มใช้ '+dayShort(f)};await loadAll();busy=false;renderAll();
    toast('บันทึกเวลากะทีม B แล้ว','เริ่มใช้ '+dayShort(f)+' · กะกลางวัน '+hmDot(u.ds)+'–'+hmDot(u.de),'ok');
  }catch(e){busy=false;er=$('shbErr');if(er)er.textContent=errMsg(e);}
}
async function shbDel(d){
  if(busy)return;var er=$('shbErr');busy=true;if(er)er.textContent='';
  try{
    await rpc('admin_del_shift_b',{p_from:d});
    shbUi={edit:false,msg:'ยกเลิกการเปลี่ยนเวลาแล้ว'};await loadAll();busy=false;renderAll();
    toast('ยกเลิกการเปลี่ยนเวลากะแล้ว',dayShort(d)+' · ใช้เวลาเดิมต่อ','ok');
  }catch(e){busy=false;er=$('shbErr');if(er)er.textContent=errMsg(e);}
}
function shbSum(){var s=$('shbSum'),u=shbUi;if(s&&u.ds&&u.de&&u.ns&&u.ne)s.textContent='กะกลางวันยาว '+shbHrs(shbLen(u.ds,u.de))+' · กะกลางคืนยาว '+shbHrs(shbLen(u.ns,u.ne));}
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!b)return;var a=b.getAttribute('data-act');
  if(a==='shb-edit')shbOpen();
  else if(a==='shb-cancel'){shbUi={edit:false,msg:''};shbKeep(shbRedraw);}
  else if(a==='shb-save')shbKeep(shbSave);
  else if(a==='shb-del')shbKeep(function(){return shbDel(b.getAttribute('data-id'));});
  else if(a==='shb-pre'){var v=b.getAttribute('data-v'),z=hmAdd(v,720);shbUi.ds=v;shbUi.de=z;shbUi.ns=z;shbUi.ne=v;shbFill();}
});
/* เลือกวันเริ่มใช้จากปฏิทิน: หน้าวาดใหม่ → คงตำแหน่งเลื่อน */
document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-act=dp-pick]');if(!b||!dp||dp.id!=='shbFrom')return;
  var sc=document.querySelector('#main section.spop.open'),top=sc?sc.scrollTop:0,wy=window.scrollY;
  setTimeout(function(){var s2=document.querySelector('#main section.spop.open');if(s2)s2.scrollTop=top;if(Math.abs(window.scrollY-wy)>1)window.scrollTo(0,wy);},0);},true);
document.addEventListener('input',function(e){
  var id=e.target&&e.target.id;if(!/^shb[DN][se]$/.test(id||''))return;var v=e.target.value,u=shbUi;if(!/^\d\d:\d\d$/.test(v))return;
  if(id==='shbDs'){var old=u.ds;u.ds=v;if(old&&u.de===hmAdd(old,720)){u.de=hmAdd(v,720);var x=$('shbDe');if(x)x.value=u.de;}
    if(u.ns===hmAdd(old,720)||u.ns===''){u.ns=u.de;var y=$('shbNs');if(y)y.value=u.ns;}if(u.ne===old){u.ne=v;var z=$('shbNe');if(z)z.value=v;}}
  else if(id==='shbDe'){var o2=u.de;u.de=v;if(u.ns===o2){u.ns=v;var y2=$('shbNs');if(y2)y2.value=v;}}
  else if(id==='shbNs')u.ns=v;else u.ne=v;
  shbFill();
});
