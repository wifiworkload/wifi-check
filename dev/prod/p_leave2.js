async function submitLeave(){
  if(busy)return;
  // พักร้อน/ลากิจ: เริ่มได้ตั้งแต่วันนี้ (ลาวันนี้ได้ถึงเที่ยงคืน) · ลาป่วย: ลาล่วงหน้าไม่ได้ ลาวันนี้หรือย้อนหลังได้ไม่เกิน 3 วัน
  var today=bkk(now()).date,f=lv.type==='sick'?addDays(today,-lvSb()):getDv('lvFrom',today),t=addDays(f,lvLen()-1);lv.err='';lv.ok='';
  var days=countDays(me.id,f,t),y=+f.slice(0,4);
  if(lv.type==='sick'&&t>today)lv.err='ลาป่วยลาล่วงหน้าไม่ได้ (ลาได้ถึงวันนี้)';
  else if(lv.type==='sick'&&f<addDays(today,-SICK_BACK))lv.err='ลาป่วยย้อนหลังได้ไม่เกิน 3 วัน';
  else if(lv.type!=='sick'&&f<today)lv.err='เลือกวันที่ตั้งแต่วันนี้เป็นต้นไป';
  else if(!days)lv.err='ช่วงนี้ไม่มีกะของคุณ ไม่ต้องยื่นลา';
  else if(state.leaves.some(function(l){return l.emp===me.id&&(l.status==='pending'||l.status==='approved')&&l.from<=t&&l.to>=f;}))lv.err='มีคำขอลาที่ทับช่วงวันนี้อยู่แล้ว';
  else if(usedY(me.id,lv.type,['approved','pending'],y)+days>quotaOf(me.id,y,lv.type))lv.err='เกินสิทธิ์'+LEAVE_TH[lv.type]+'คงเหลือ';
  if(lv.err){renderView();return;}
  // ถามยืนยันก่อนส่ง
  var rng=sd(f)+(t!==f?' – '+sd(t):'');
  if(!await askConfirm('ส่งคำขอ'+LEAVE_TH[lv.type]+' '+rng+' ('+days+' วันทำงาน) ให้ผู้ดูแลอนุมัติ?','ส่งคำขอ'))return;
  if(busy)return;busy=true;
  try{
    var r=await rpc('request_leave',{p_type:lv.type,p_from:f,p_to:t,p_reason:lv.reason.trim()});
    lv.reason='';lv.len=1;lv.sb=0;lv.ok='';lv.newId=r&&r.id?r.id:null;await loadAll();
    toast('ส่งคำขอลาแล้ว',LEAVE_TH[lv.type]+' '+rng+' · รอผู้ดูแลอนุมัติ','ok');
  }catch(e){lv.err=errMsg(e);}
  busy=false;renderAll();
  var nw=document.querySelector('.lvitem.new');if(nw&&nw.scrollIntoView)nw.scrollIntoView({block:'center',behavior:fxReduced()?'auto':'smooth'});
}
