/* ---------- กะฉุกเฉินทีม A (28 ธ.ค. 2569) ----------
   ตาราง shift_day_times(work_date, shift_id, start_time, end_time) = เวลาของกะนั้นเฉพาะวันนั้น
   - กะ 08.30 (A1) → 19.00–04.00 หรือ 21.00–06.00 · กะอื่น (A2 A3 A4) → 21.00–06.00 · คนเดิมอยู่กะเดิม
   - shD(s,d) ใช้เวลาฉุกเฉินก่อน (ฐานข้อมูล shift_st/shift_et ต้องตรงกัน) · หัวตาราง/SHIFTS ใช้เวลาปกติ (shD(s,d,true))
   - วันที่เป็นกะฉุกเฉินไม่บังคับเขตลงเวลา (zoneReqD ↔ zone_req)
   - ผู้ดูแลตั้งเป็นช่วงวัน (วันนี้ถึง 62 วัน) เฉพาะ จ.–ศ. ที่ทีม A ทำงาน · การ์ดอยู่ในการ์ดหมุนกะทีม A */
var EMG_S=['A1','A2','A3','A4'],EMG_OPT={A1:['19:00','21:00'],A2:['21:00'],A3:['21:00'],A4:['21:00']};
var emgUi={edit:false,t:{A1:'',A2:'',A3:'',A4:''}};
function emRow(d,id){var r=null;((state&&state.shiftDay)||[]).forEach(function(x){if(x.d===d&&x.shift===id)r=x;});return r;}
function emLbl(st){return hmDot(st)+'–'+hmDot(hmAdd(st,540));}
/* ป้ายในตารางกะ */
function emTag(s,d,sm){var r=s&&d&&emRow(d,s.id);return r?' <span class="chip emg'+(sm?' sm':'')+'">'+(sm?'🌙 '+emLbl(r.start):'ฉุกเฉิน '+emLbl(r.start))+'</span>':'';}
/* ช่วงกะฉุกเฉินตั้งแต่วันนี้ รวมวันทำงานที่ติดกันและตั้งเหมือนกันเป็นช่วงเดียว */
function emgPeriods(){
  var t=bkk(now()).date,by={};
  ((state&&state.shiftDay)||[]).forEach(function(x){if(x.d>=t&&EMG_S.indexOf(x.shift)>=0)(by[x.d]=by[x.d]||{})[x.shift]=x.start;});
  var out=[],prev=null,att=(state&&state.attendance)||[],lk=function(d){return EMG_S.some(function(s){return by[d][s]&&!att.some(function(a){return a.date===d&&a.shift===s;});});};
  Object.keys(by).sort().forEach(function(d){
    var k=EMG_S.map(function(s){return by[d][s]||'';}).join('|');
    var nx=prev?addDays(prev.to,1):null;while(nx&&nx<d&&!teamWorksS(state,'A',nx))nx=addDays(nx,1);
    if(prev&&prev.k===k&&nx===d){prev.to=d;prev.n++;if(lk(d))prev.del=true;}
    else{prev={from:d,to:d,k:k,n:1,t:by[d],del:lk(d)};out.push(prev);}
  });
  return out;
}
function emgLines(t){return EMG_S.filter(function(s){return t[s];}).map(function(s){return '<span class="nw">กะ '+hmDot(shiftById(s).b0||shiftById(s).start)+' → <b class="tnum">'+emLbl(t[s])+'</b></span>';}).join(' · ');}
function emgDays(f,to){var n=0;for(var d=f;d<=to;d=addDays(d,1))if(teamWorksS(state,'A',d))n++;return n;}
function emgSection(){
  var per=emgPeriods(),t=bkk(now()).date;
  var list=per.map(function(p){
    return '<div class="li emgli"><span class="grow"><b>'+esc(thDate(p.from,{weekday:'short',day:'numeric',month:'short'}))+(p.to>p.from?' – '+esc(thDate(p.to,{weekday:'short',day:'numeric',month:'short',year:'numeric'})):' '+(+p.from.slice(0,4)+543))+'</b> <span class="chip mute">'+p.n+' วัน</span><br><span class="small">'+emgLines(p.t)+'</span></span>'+
      (p.del?'<button class="btn sm sec" data-act="emg-del" data-id="'+p.from+'|'+p.to+'">ยกเลิก</button>':'<span class="chip mute">ลงเวลาแล้ว</span>')+'</div>';
  }).join('');
  var head='<h3>🌙 กะฉุกเฉิน (เปลี่ยนเวลาชั่วคราว)</h3><p class="muted small">ใช้เมื่อต้องให้ทีม A ไปทำงานกลางคืน · คนเดิมอยู่กะเดิม เปลี่ยนแค่เวลาของวันที่เลือก (เฉพาะ จ.–ศ. ที่ทีม A ทำงาน) · ไม่บังคับเขตลงเวลา</p>';
  if(!emgUi.edit)return '<div class="stack emg" id="emgBox">'+head+(list?'<p class="muted small">ที่ตั้งไว้</p>'+list:'<p class="muted small">ยังไม่มีกะฉุกเฉิน</p>')+
    '<div class="row"><button class="btn sec" data-act="emg-edit">ตั้งกะฉุกเฉิน</button></div><div class="err" id="emgErr" role="alert"></div></div>';
  var f=getDv('emgFrom',t),to=getDv('emgTo',f);
  var rows=EMG_S.map(function(s){
    var S=shiftById(s),opts=[''].concat(EMG_OPT[s]);
    return '<div class="emgr"><span class="emgn">กะ <b class="tnum">'+hmDot(S.b0||S.start)+'–'+hmDot(S.b1||S.end)+'</b></span><span class="seg emgseg" role="group" aria-label="'+esc('เวลากะ '+hmDot(S.b0||S.start))+'">'+opts.map(function(v){var on=emgUi.t[s]===v;
      return '<button type="button" class="chip'+(on?' on':'')+'" data-act="emg-opt" data-s="'+s+'" data-v="'+v+'" aria-pressed="'+on+'">'+(v?emLbl(v):'ปกติ')+'</button>';}).join('')+'</span></div>';
  }).join('');
  return '<div class="stack emg" id="emgBox">'+head+
    '<div class="fields"><div><label>ตั้งแต่วันที่</label>'+dateField('emgFrom',f)+'</div><div><label>ถึงวันที่</label>'+dateField('emgTo',to)+'</div></div>'+
    '<p class="small muted" id="emgN">มีผล '+emgDays(f,to)+' วันทำงาน</p>'+
    '<div class="row"><button class="btn sm sec" data-act="emg-all">ทุกกะเข้ากลางคืน 21.00–06.00</button></div>'+
    '<div class="emgrows">'+rows+'</div>'+
    '<p class="muted small">กะที่เลือก "ปกติ" ในช่วงนี้จะกลับเป็นเวลาปกติ · กะที่มีคนลงเวลาไปแล้วจะไม่เปลี่ยน · พนักงานที่อยู่กะนั้นจะได้รับแจ้งเตือน</p>'+
    '<div class="err" id="emgErr" role="alert"></div><div class="row"><button class="btn" data-act="emg-save">บันทึกกะฉุกเฉิน</button><button class="btn sec" data-act="emg-cancel">ยกเลิก</button></div></div>';
}
function emgRedraw(){var b=$('emgBox');if(!b){renderView();return;}b.outerHTML=emgSection();}
function emgFill(){
  document.querySelectorAll('[data-act=emg-opt]').forEach(function(b){var on=emgUi.t[b.getAttribute('data-s')]===b.getAttribute('data-v');b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
  var e=$('emgErr');if(e)e.textContent='';
}
function emgCheck(){
  var t=bkk(now()).date,f=getDv('emgFrom',t),to=getDv('emgTo',f);
  if(f<t)return 'เลือกวันเริ่มตั้งแต่วันนี้เป็นต้นไป';
  if(to<f)return 'วันสิ้นสุดต้องไม่ก่อนวันเริ่ม';
  if(to>addDays(f,61))return 'ตั้งได้ครั้งละไม่เกิน 62 วัน';
  if(!EMG_S.some(function(s){return emgUi.t[s];}))return 'เลือกกะที่จะเปลี่ยนเวลาอย่างน้อย 1 กะ';
  if(!emgDays(f,to))return 'ทีม A ไม่ทำงานในช่วงที่เลือก';
  return '';
}
function emgAsk(){
  if(emgCheck())return null;
  var t=bkk(now()).date,f=getDv('emgFrom',t),to=getDv('emgTo',f);
  return 'ตั้งกะฉุกเฉินทีม A '+dayShort(f)+(to>f?' – '+dayShort(to):'')+' ('+emgDays(f,to)+' วันทำงาน) · '+EMG_S.filter(function(s){return emgUi.t[s];}).map(function(s){return 'กะ '+hmDot(shiftById(s).b0||shiftById(s).start)+' → '+emLbl(emgUi.t[s]);}).join(' · ')+'?';
}
async function emgSave(){
  var er=$('emgErr'),m=emgCheck();if(m){if(er)er.textContent=m;return;}
  if(busy)return;busy=true;
  var t=bkk(now()).date,f=getDv('emgFrom',t),to=getDv('emgTo',f),p={};EMG_S.forEach(function(s){p[s]=emgUi.t[s]||'';});
  try{
    var r=await rpc('admin_set_shift_emg',{p_from:f,p_to:to,p_times:p}),n=r&&r.days,sk=r&&r.skipped||0;
    emgUi={edit:false,t:{A1:'',A2:'',A3:'',A4:''}};await loadAll();busy=false;renderAll();
    toast('บันทึกกะฉุกเฉินแล้ว',dayShort(f)+(to>f?' – '+dayShort(to):'')+' · '+(n||emgDays(f,to))+' วันทำงาน'+(sk?' · ไม่เปลี่ยน '+sk+' กะที่ลงเวลาไปแล้ว':''),'ok');
  }catch(e){busy=false;er=$('emgErr');if(er)er.textContent=errMsg(e);}
}
async function emgDel(id){
  if(busy)return;var x=String(id||'').split('|');busy=true;
  try{
    await rpc('admin_del_shift_emg',{p_from:x[0],p_to:x[1]||x[0]});
    await loadAll();busy=false;renderAll();
    toast('ยกเลิกกะฉุกเฉินแล้ว','กลับไปใช้เวลากะปกติ','ok');
  }catch(e){busy=false;var er=$('emgErr');if(er)er.textContent=errMsg(e);}
}
function emgOpen(){
  var t=bkk(now()).date,p=emgPeriods()[0];
  emgUi={edit:true,t:{A1:'',A2:'',A3:'',A4:''}};
  if(p){EMG_S.forEach(function(s){emgUi.t[s]=p.t[s]||'';});dv.emgFrom=p.from<t?t:p.from;dv.emgTo=p.to;}
  else{var d=t;while(!teamWorksS(state,'A',d)&&d<addDays(t,14))d=addDays(d,1);dv.emgFrom=d;dv.emgTo=d;}
  shbKeep(emgRedraw);
}
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!b)return;var a=b.getAttribute('data-act');
  if(a==='emg-edit')emgOpen();
  else if(a==='emg-cancel'){emgUi={edit:false,t:{A1:'',A2:'',A3:'',A4:''}};shbKeep(emgRedraw);}
  else if(a==='emg-save')shbKeep(emgSave);
  else if(a==='emg-del')shbKeep(function(){return emgDel(b.getAttribute('data-id'));});
  else if(a==='emg-opt'){emgUi.t[b.getAttribute('data-s')]=b.getAttribute('data-v');emgFill();}
  else if(a==='emg-all'){EMG_S.forEach(function(s){emgUi.t[s]='21:00';});emgFill();}
});
