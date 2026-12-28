/* ---------- เขตลงเวลา + แจ้งเตือนลงเวลาเข้า/ออกงาน (23 ธ.ค. 2569) ----------
   เขตลงเวลา (settings.zone_on / zone_places / zone_rules · ฐานข้อมูลตรวจซ้ำใน check_in/check_out ด้วย zone_req + zone_miss)
   - กะที่เลือก (ตามวันในสัปดาห์) ต้องเปิดตำแหน่งและอยู่ห่างสถานที่ ≤ รัศมี (+ GPS คลาดเคลื่อนไม่เกิน 50 ม.) ทั้งเข้าและออกงาน
   - วันหยุดราชการ/นักขัตฤกษ์ไม่บังคับ · กฎต้องตรงกับ zone_req / zone_miss ใน dev/supabase/zone_remind.sql
   - ผู้ดูแลตั้งที่ Admin tool › กฎ (การ์ด zoneCard): วางพิกัด/ลิงก์ Google Maps แล้วเห็นชื่อสถานที่ทันที
   แจ้งเตือนลงเวลา (settings.rem_in / rem_out · pg_cron remind_tick ส่งเฉพาะพนักงานคนที่อยู่กะ)
   - การ์ด remCard (ผู้ดูแลเปิด/ปิด) · พนักงานปิดของตัวเองที่กระดิ่ง (prefs.remind) */
var zoneUi={d:null,msg:'',err:'',busy:false},remUi={i:null,o:null,t:null,msg:'',err:'',busy:false},zoneLookT={};
var ZONE_DAYS=[1,2,3,4,5,6,0];
function zoneCfg(){var s=ST();return {on:!!s.zoneOn,places:Array.isArray(s.zonePlaces)?s.zonePlaces:[],rules:s.zoneRules&&typeof s.zoneRules==='object'?s.zoneRules:{}};}
function zoneDow(d){return new Date(d+'T12:00:00Z').getUTCDay();}
/* กะนี้ของวันนั้นต้องอยู่ในเขตไหม (เหมือน zone_req) */
function zoneReqD(d,sid){
  var c=zoneCfg();if(!c.on||!c.places.length||!d||!sid)return false;
  if(state.holidays&&state.holidays[d])return false;
  var r=c.rules[sid];return Array.isArray(r)&&r.indexOf(zoneDow(d))>=0;
}
function zoneNow(){return !!(modal&&zoneReqD(modal.date,modal.shift));}
function zoneDist(la1,lo1,la2,lo2){var R=6371000,t=Math.PI/180,a=Math.sin((la2-la1)*t/2),b=Math.sin((lo2-lo1)*t/2);return 2*R*Math.asin(Math.sqrt(a*a+Math.cos(la1*t)*Math.cos(la2*t)*b*b));}
/* อยู่ในเขตไหม (เหมือน zone_miss): {ok, name, r, dist} ของสถานที่ที่ใกล้ที่สุด */
function zoneHit(g){
  var best=null,acc=Math.min(Math.max(+g.acc||0,0),50);
  zoneCfg().places.forEach(function(p){
    var d=zoneDist(g.lat,g.lng,+p.lat,+p.lng),ok=d<=(+p.r)+acc;
    if(!best||(ok&&!best.ok)||(ok===best.ok&&d<best.dist))best={ok:ok,name:p.name,r:+p.r,dist:Math.round(d)};
  });
  return best||{ok:false,name:'-',r:0,dist:0};
}
function zoneRetry(){return '<br><button type="button" class="btn sec sm" data-act="geo-retry" style="margin-top:6px">ลองใหม่</button>';}
/* บรรทัดตำแหน่งในหน้าต่างยืนยัน เมื่อกะนี้ต้องอยู่ในเขต (พนักงานเห็นแค่ในเขต/นอกเขต ไม่เห็นตำแหน่งของตัวเอง) */
function zoneModalHtml(g){
  if(!g||g.status==='wait')return '<span class="muted">กำลังตรวจว่าอยู่ในเขตลงเวลา…</span>';
  if(g.status!=='ok')return '<span class="chip off">อ่านค่าตำแหน่งไม่ได้</span><br><span class="small"><b>กะนี้ต้องเปิดตำแหน่ง (GPS) และอยู่ในเขตลงเวลา จึงจะลงเวลาได้</b></span><br><span class="muted small">เปิดตำแหน่ง (GPS) ของเครื่อง แล้วกด "ลองใหม่"</span>'+zoneRetry();
  var h=zoneHit(g),pl='';
  if(geoAdm())pl=(g.place?'<span class="locp">'+esc(g.place)+'</span>':'<span class="tnum">'+geoCoords(g)+'</span>')+' <span class="muted small tnum">±'+g.acc+' ม.</span><br>';
  if(h.ok)return pl+'<span class="chip zin">อยู่ในเขตลงเวลา</span> <span class="small">'+esc(h.name)+'</span>';
  /* พนักงานเห็นแค่ชื่อสถานที่ ไม่เห็นรัศมี/ระยะห่าง · ผู้ดูแลเห็นครบ */
  if(!geoAdm())return pl+'<span class="chip off">อยู่นอกเขตลงเวลา</span><br><span class="small"><b>ต้องอยู่ที่ '+esc(h.name)+' จึงจะลงเวลาได้</b></span>'+zoneRetry();
  return pl+'<span class="chip off">อยู่นอกเขตลงเวลา</span><br><span class="small"><b>ต้องอยู่ในเขต '+esc(h.name)+' (รัศมี '+h.r+' ม.) จึงจะลงเวลาได้</b></span><br><span class="muted small tnum">ตอนนี้ห่างประมาณ '+h.dist+' ม.</span>'+zoneRetry();
}
function zoneBlocked(){var g=geo;return !g||g.status!=='ok'||!zoneHit(g).ok;}

/* ---------- ผู้ดูแล: การ์ดเขตลงเวลา ---------- */
function zoneTxt(p){return p.lat==null||p.lng==null?'':(+p.lat).toFixed(6)+', '+(+p.lng).toFixed(6);}
function zoneDraft(){
  if(!zoneUi.d){var c=zoneCfg(),r={};Object.keys(c.rules).forEach(function(k){r[k]=(c.rules[k]||[]).slice();});
    zoneUi.d={on:c.on,rules:r,places:c.places.map(function(p){return {name:p.name||'',lat:+p.lat,lng:+p.lng,r:+p.r||200,place:p.place||'',txt:zoneTxt(p),bad:false,wait:false};})};}
  return zoneUi.d;
}
/* อ่านพิกัดจากข้อความที่วาง: "13.7437, 100.548" · ลิงก์ Google Maps (…!3d13.7!4d100.5 / …@13.7,100.5 / …?q=13.7,100.5) */
function zoneParse(t){
  t=String(t||'').trim();if(!t)return null;
  var m=t.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)||t.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/)||t.match(/(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)/);
  if(!m)return null;var la=+m[1],lo=+m[2];
  if(!isFinite(la)||!isFinite(lo)||Math.abs(la)>90||Math.abs(lo)>180||(la===0&&lo===0))return null;
  return {lat:la,lng:lo};
}
function zoneLookHtml(p){
  if(p.bad)return '<span class="err">อ่านพิกัดไม่ได้ — วางตัวเลขพิกัด เช่น 13.74370, 100.54800 หรือลิงก์ Google Maps แบบเต็ม (ลิงก์ย่อ maps.app.goo.gl ใช้ไม่ได้)</span>';
  if(p.lat==null||isNaN(p.lat))return '<span class="muted">วางพิกัดหรือลิงก์ Google Maps แล้วจะเห็นชื่อสถานที่ตรงนี้</span>';
  var mp=' <a class="maplink" href="'+geoMap(p)+'" target="_blank" rel="noopener">ดูแผนที่</a>';
  if(p.wait)return '<span class="muted">กำลังหาชื่อสถานที่…</span> <span class="tnum muted">'+geoCoords(p)+'</span>'+mp;
  return '📍 '+(p.place?'<span class="locp">'+esc(p.place)+'</span>':'<span class="muted">ไม่พบชื่อสถานที่</span>')+' <span class="tnum muted">'+geoCoords(p)+'</span>'+mp;
}
function zoneLookPaint(i){var p=zoneDraft().places[i],el=$('zpL'+i);if(p&&el)el.innerHTML=zoneLookHtml(p);}
/* ได้พิกัดแล้ว → หาชื่อสถานที่ (OpenStreetMap) · ชื่อยังว่าง → ใส่ชื่อจากแผนที่ให้ */
function zoneLookup(i){
  var p=zoneDraft().places[i];if(!p||p.lat==null)return;
  p.wait=true;p.place='';zoneLookPaint(i);
  clearTimeout(zoneLookT[i]);
  zoneLookT[i]=setTimeout(function(){
    var la=p.lat,lo=p.lng;
    geoReverse(la,lo).then(function(pl){
      if(p.lat!==la||p.lng!==lo)return;p.wait=false;p.place=pl||'';
      if(!p.name&&pl){p.name=pl.split(',')[0].trim().slice(0,60);var n=$('zpN'+i);if(n)n.value=p.name;}
      zoneLookPaint(i);
    });
  },450);
}
function zonePlaceHtml(p,i){
  return '<div class="zplace" data-zi="'+i+'"><div class="fields">'+
    '<div><label for="zpN'+i+'">ชื่อสถานที่</label><input id="zpN'+i+'" data-zf="name" data-zi="'+i+'" maxlength="60" value="'+esc(p.name)+'" placeholder="เช่น สำนักงานใหญ่"></div>'+
    '<div class="zpc"><label for="zpC'+i+'">พิกัด (วางจาก Google Maps)</label><input id="zpC'+i+'" data-zf="coord" data-zi="'+i+'" autocomplete="off" spellcheck="false" value="'+esc(p.txt)+'" placeholder="13.74370, 100.54800"></div>'+
    '<div class="zpr"><label for="zpR'+i+'">รัศมี (ม.)</label><input id="zpR'+i+'" data-zf="r" data-zi="'+i+'" type="number" inputmode="numeric" min="20" max="5000" step="10" value="'+esc(String(p.r))+'"></div></div>'+
    '<p class="small zpl" id="zpL'+i+'" aria-live="polite">'+zoneLookHtml(p)+'</p>'+
    '<div class="row"><button type="button" class="btn sec sm" data-act="zone-here" data-zi="'+i+'">ใช้ตำแหน่งปัจจุบัน</button><button type="button" class="btn sec sm" data-act="zone-del" data-zi="'+i+'">ลบสถานที่นี้</button></div></div>';
}
function zoneRulesHtml(d){
  return ['A','B'].map(function(t){
    var rows=SHIFTS.filter(function(s){return s.team===t;}).map(function(s){
      var on=d.rules[s.id]||[];
      return '<div class="zrrow"><span class="zrs tnum">'+s.start.replace(':','.')+'–'+s.end.replace(':','.')+'</span><span class="zrd">'+ZONE_DAYS.map(function(w){
        var p=on.indexOf(w)>=0;return '<button type="button" class="zday'+(p?' on':'')+'" data-act="zone-day" data-s="'+s.id+'" data-w="'+w+'" aria-pressed="'+p+'" aria-label="'+esc(DOW_TH[w]+' '+s.start)+'">'+['อา','จ','อ','พ','พฤ','ศ','ส'][w]+'</button>';
      }).join('')+'</span></div>';
    }).join('');
    return '<div class="zrteam"><b>'+esc(TEAMS[t].name)+'</b>'+rows+'</div>';
  }).join('');
}
function zoneCard(){
  var c=zoneCfg(),d=zoneDraft(),u=zoneUi;
  var st=!c.on?'<span class="chip mute">ปิดอยู่</span>':'<span class="chip zin">เปิดอยู่ · '+c.places.length+' สถานที่</span>';
  return '<section class="card stack" id="zoneCard"><h2>เขตลงเวลา</h2>'+
    '<p class="muted small">กะที่เลือกด้านล่าง ต้องเปิดตำแหน่ง (GPS) และอยู่ในเขตสถานที่ที่กำหนด จึงจะลงเวลาเข้าและออกงานได้ · วันหยุดราชการ/นักขัตฤกษ์ไม่บังคับ · ระยะวัดจากจุดพิกัด เผื่อความคลาดเคลื่อนของ GPS ไม่เกิน 50 ม. · กะอื่นเป็นไปตามสวิตช์ "ต้องอนุญาตตำแหน่งก่อนลงเวลา" เหมือนเดิม</p>'+
    '<p class="small">สถานะ: '+st+'</p>'+
    '<div class="pref">'+swRow('zone-sw',d.on,'บังคับเขตลงเวลา')+'</div>'+
    '<h3 class="zh">สถานที่</h3>'+(d.places.length?d.places.map(zonePlaceHtml).join(''):'<p class="muted small">ยังไม่มีสถานที่</p>')+
    (d.places.length<10?'<div class="row"><button type="button" class="btn sec sm" data-act="zone-add">+ เพิ่มสถานที่</button></div>':'')+
    '<h3 class="zh">กะที่ต้องอยู่ในเขต</h3><p class="muted small">แตะวันเพื่อเลือก/ไม่เลือก (สีเข้ม = บังคับวันนั้น)</p>'+zoneRulesHtml(d)+
    '<div class="row"><button class="btn" data-act="zone-save"'+(u.busy?' disabled':'')+'>บันทึก</button>'+
    (u.msg?'<span class="ok" role="status">'+esc(u.msg)+'</span>':'')+(u.err?'<span class="err" role="alert">'+esc(u.err)+'</span>':'')+'</div></section>';
}
function zoneHere(i){
  var M=window.__geoMock,nav=M&&M.geo?M.geo:(navigator.geolocation||null),p=zoneDraft().places[i];if(!p)return;
  if(!nav){zoneUi.err='เครื่องนี้อ่านตำแหน่งไม่ได้';rerenderSettings();return;}
  var el=$('zpL'+i);if(el)el.innerHTML='<span class="muted">กำลังหาตำแหน่งปัจจุบัน…</span>';
  nav.getCurrentPosition(function(pos){
    p.lat=+pos.coords.latitude.toFixed(6);p.lng=+pos.coords.longitude.toFixed(6);p.bad=false;p.txt=zoneTxt(p);
    var c=$('zpC'+i);if(c)c.value=p.txt;zoneLookup(i);
  },function(){p.bad=false;if(el)el.innerHTML='<span class="err">อ่านตำแหน่งไม่ได้ — อนุญาตตำแหน่งให้เว็บนี้ก่อน หรือวางพิกัดเอง</span>';},{enableHighAccuracy:true,timeout:12000,maximumAge:0});
}
/* ตรวจร่างก่อนบันทึก: คืนข้อความผิดพลาด หรือ '' ถ้าถูกต้อง */
function zoneInvalid(){
  var d=zoneDraft();
  for(var i=0;i<d.places.length;i++){var p=d.places[i];
    if(!String(p.name||'').trim())return 'ใส่ชื่อสถานที่ที่ '+(i+1);
    if(p.bad||p.lat==null||isNaN(p.lat))return 'พิกัดของ '+p.name+' ไม่ถูกต้อง';
    if(!(p.r>=20&&p.r<=5000))return 'รัศมีของ '+p.name+' ต้องอยู่ระหว่าง 20–5000 ม.';
  }
  if(d.on&&!d.places.length)return 'เพิ่มสถานที่อย่างน้อย 1 แห่งก่อนเปิดใช้';
  return '';
}
async function zoneSave(){
  var d=zoneDraft(),u=zoneUi;u.msg='';u.err=zoneInvalid();if(u.err){rerenderSettings();return;}
  u.busy=true;rerenderSettings();
  try{
    await rpc('admin_set_zone',{p_on:d.on,p_places:d.places.map(function(p){return {name:String(p.name).trim(),lat:+p.lat,lng:+p.lng,r:Math.round(+p.r),place:p.place||''};}),p_rules:d.rules});
    await loadAll();zoneUi.d=null;
    u.msg=d.on?'เปิดใช้เขตลงเวลาแล้ว':'บันทึกแล้ว (ปิดอยู่)';toast(u.msg,d.on?'กะที่เลือกต้องอยู่ในเขตจึงจะลงเวลาได้':'ยังไม่บังคับเขตลงเวลา','ok');
  }catch(e){u.err=errMsg(e);}
  u.busy=false;renderAll();
}

/* ---------- ผู้ดูแล: การ์ดแจ้งเตือนลงเวลา ---------- */
function remCfg(){var s=ST(),t=s.remT||{},ob=s.openBefore==null?30:s.openBefore,n=function(v,d){return v==null||isNaN(+v)?d:+v;};
  return {i:s.remIn!==false,o:s.remOut!==false,t:{ib:Math.min(Math.max(n(t.ib,ob),0),ob),ia:n(t.ia,15),xb:n(t.xb,0),xa:n(t.xa,15)}};}
/* ตัวเลือกนาที (ก่อนเข้างานไม่เกินเวลาที่เปิดให้ลงเวลา) */
var REM_OPT={ib:[0,5,10,15,20,30,45,60],ia:[5,10,15,20,30,45,60],xb:[0,5,10,15,20,30],xa:[5,10,15,20,30,45,60]};
function remSel(k,v,on,lbl){
  var ob=ST().openBefore==null?30:ST().openBefore,l=REM_OPT[k].filter(function(x){return k!=='ib'||x<=ob;});
  if(l.indexOf(v)<0){l.push(v);l.sort(function(a,b){return a-b;});}
  return '<label class="remt"><span>'+lbl+'</span><select data-rf="'+k+'" aria-label="'+lbl+'"'+(on?'':' disabled')+'>'+
    l.map(function(x){return '<option value="'+x+'"'+(x===v?' selected':'')+'>'+(x===0?'ตรงเวลา':x+' นาที')+'</option>';}).join('')+'</select></label>';
}
function remTxtIn(t){return (t.ib?'ก่อนเข้ากะ '+t.ib+' นาที':'ตอนถึงเวลาเข้างาน')+' และอีกครั้งเมื่อเลยเวลาเข้างาน '+t.ia+' นาทีแล้วยังไม่ลง';}
function remTxtOut(t){return (t.xb?'ก่อนเลิกงาน '+t.xb+' นาที':'ตอนถึงเวลาเลิกงาน')+' และอีกครั้งเมื่อเลยเวลาเลิกงาน '+t.xa+' นาทีแล้วยังไม่ลง';}
function remCard(){
  var c=remCfg(),u=remUi,i=u.i==null?c.i:u.i,o=u.o==null?c.o:u.o,t=u.t||c.t;
  var st=c.i||c.o?'<span class="chip zin">เปิดอยู่</span>':'<span class="chip mute">ปิดอยู่</span>';
  return '<section class="card stack" id="remCard"><h2>แจ้งเตือนลงเวลาเข้า-ออกงาน</h2>'+
    '<p class="muted small">ส่งถึงพนักงานคนที่อยู่กะนั้น (กระดิ่ง + แจ้งเตือนของเครื่อง) ผู้ดูแลไม่ได้รับ · คนที่ลา หรือคนทำแทนที่ไม่ต้องลงเวลา ไม่เตือน · พนักงานปิดของตัวเองได้ที่กระดิ่ง</p>'+
    '<p class="small">สถานะ: '+st+'</p>'+
    '<div class="pref">'+swRow('rem-in-sw',i,'เตือนลงเวลาเข้างาน')+'<p class="muted small remh" id="remHIn">'+remTxtIn(t)+'</p>'+
    '<div class="remts">'+remSel('ib',t.ib,i,'ก่อนเวลาเข้างาน')+remSel('ia',t.ia,i,'เลยเวลาเข้างาน (ยังไม่ลง)')+'</div>'+
    swRow('rem-out-sw',o,'เตือนลงเวลาออกงาน')+'<p class="muted small remh" id="remHOut">'+remTxtOut(t)+'</p>'+
    '<div class="remts">'+remSel('xb',t.xb,o,'ก่อนเวลาเลิกงาน')+remSel('xa',t.xa,o,'เลยเวลาเลิกงาน (ยังไม่ลง)')+'</div></div>'+
    (demoActive()?'<p class="small"><span class="chip late">Mode DEMO เปิดอยู่</span> ช่วงนี้เตือนในกระดิ่งอย่างเดียว ไม่เด้งที่มือถือ</p>':'')+
    '<div class="row">'+
    (u.msg?'<span class="ok" role="status">'+esc(u.msg)+'</span>':'')+(u.err?'<span class="err" role="alert">'+esc(u.err)+'</span>':'')+'</div></section>';
}
async function remSave(){
  var c=remCfg(),u=remUi,i=u.i==null?c.i:u.i,o=u.o==null?c.o:u.o,t=u.t||c.t;u.err='';u.msg='';u.busy=true;rerenderSettings();
  try{
    await rpc('admin_set_remind',{p_in:i,p_out:o,p_in_before:t.ib,p_in_after:t.ia,p_out_before:t.xb,p_out_after:t.xa});await loadAll();
    u.msg=i||o?'บันทึกแล้ว':'ปิดแจ้งเตือนลงเวลาแล้ว';u.i=null;u.o=null;u.t=null;
    toast(u.msg,[i?'เข้างาน: '+remTxtIn(t):'',o?'ออกงาน: '+remTxtOut(t):''].filter(Boolean).join(' · ')||'ไม่มีการเตือน','ok');
  }catch(e){u.err=errMsg(e);}
  u.busy=false;renderAll();
}
/* พนักงาน: สวิตช์ในกระดิ่ง */
function remindOn(){return !(UP&&UP.remind===false);}
function remindRow(){if(!me||me.role==='admin')return '';var c=remCfg();if(!c.i&&!c.o)return '';return swRow('bell-remind',remindOn(),'เตือนลงเวลาเข้า-ออกงาน');}

document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-act^="zone-"],[data-act^="rem-"],[data-act="bell-remind"]');if(!b||b.disabled||!me)return;
  var a=b.getAttribute('data-act');
  if(a==='bell-remind'){e.stopPropagation();var v=!remindOn();prefSave('remind',v);renderChrome();toast(v?'เปิดเตือนลงเวลาแล้ว':'ปิดเตือนลงเวลาแล้ว',v?'จะเตือนก่อนเข้ากะและตอนเลิกงาน':'จะไม่เตือนลงเวลาเข้า-ออกงาน');return;}
  if(me.role!=='admin'||view!=='settings')return;
  e.stopPropagation();
  var d=zoneDraft(),i=+b.getAttribute('data-zi');
  if(a==='zone-sw'){if(zoneUi.busy)return;d.on=!d.on;zoneUi.msg=''; // สวิตช์ = บันทึกทันที (พร้อมสถานที่/กะในการ์ด) ไม่ถามยืนยัน
    zoneSave().then(function(){if(zoneUi.err&&zoneUi.d===d){d.on=!d.on;rerenderSettings();}});}
  else if(a==='zone-add'){d.places.push({name:'',lat:null,lng:null,r:200,place:'',txt:'',bad:false,wait:false});zoneUi.msg='';rerenderSettings();var n=$('zpC'+(d.places.length-1));if(n)n.focus();}
  else if(a==='zone-del'){d.places.splice(i,1);zoneUi.msg='';rerenderSettings();}
  else if(a==='zone-here')zoneHere(i);
  else if(a==='zone-day'){var s=b.getAttribute('data-s'),w=+b.getAttribute('data-w'),l=d.rules[s]||(d.rules[s]=[]),k=l.indexOf(w);if(k>=0)l.splice(k,1);else l.push(w);l.sort();b.classList.toggle('on',k<0);b.setAttribute('aria-pressed',String(k<0));zoneUi.msg='';}
  else if(a==='zone-save')zoneSave();
  else if(a==='rem-in-sw'||a==='rem-out-sw'){ // สวิตช์ = บันทึกทันที ไม่ถามยืนยัน
    if(remUi.busy)return;var c=remCfg();if(a==='rem-in-sw')remUi.i=!(remUi.i==null?c.i:remUi.i);else remUi.o=!(remUi.o==null?c.o:remUi.o);remUi.msg='';
    remSave().then(function(){if(remUi.err){remUi.i=null;remUi.o=null;rerenderSettings();}});
  }
},true);
/* เลือกนาทีเตือน = บันทึกทันที (เหมือนสวิตช์ในการ์ดนี้) · บันทึกไม่ได้ → กลับค่าเดิม */
document.addEventListener('change',function(e){
  var t=e.target,k=t&&t.getAttribute&&t.getAttribute('data-rf');if(!k||!me||me.role!=='admin'||remUi.busy)return;
  var c=remCfg(),v={ib:c.t.ib,ia:c.t.ia,xb:c.t.xb,xa:c.t.xa};v[k]=+t.value;remUi.t=v;remUi.msg='';
  remSave().then(function(){if(remUi.err){remUi.t=null;rerenderSettings();}});
},true);
/* พิมพ์/วางในช่อง → เก็บในร่าง (ไม่วาดใหม่ทั้งการ์ด เคอร์เซอร์จะได้ไม่หาย) */
document.addEventListener('input',function(e){
  var t=e.target,f=t&&t.getAttribute&&t.getAttribute('data-zf');if(!f||!me||me.role!=='admin')return;
  var p=zoneDraft().places[+t.getAttribute('data-zi')];if(!p)return;zoneUi.msg='';
  if(f==='name')p.name=t.value;
  else if(f==='r')p.r=+t.value;
  else if(f==='coord'){
    p.txt=t.value;var q=zoneParse(t.value),i=+t.getAttribute('data-zi');
    if(!t.value.trim()){p.lat=null;p.lng=null;p.bad=false;p.place='';zoneLookPaint(i);return;}
    if(!q){p.bad=true;p.lat=null;p.lng=null;zoneLookPaint(i);return;}
    p.bad=false;if(q.lat===p.lat&&q.lng===p.lng)return;p.lat=q.lat;p.lng=q.lng;zoneLookup(i);
  }
},true);
