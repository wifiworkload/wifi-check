/* ตำแหน่งตอนเข้า/ออกงาน
   1) เปิดหน้าต่างยืนยันเข้า/ออกงาน → ขอพิกัดจากเครื่อง (navigator.geolocation)
   2) แปลงพิกัดเป็นชื่อสถานที่ด้วย OpenStreetMap (Nominatim, ภาษาไทย)
   3) กดยืนยัน → check_in/check_out บันทึกพิกัด/สถานะทันที (ตาราง attendance_locations ครั้งเดียว แก้ทีหลังไม่ได้ · เห็นได้เฉพาะผู้ดูแล)
      แล้ว set_my_location เติมได้แค่ชื่อสถานที่ ครั้งเดียว ภายใน 5 นาที (migration loc_lock)
   ไม่อนุญาต/หาไม่เจอ ก็ยังลงเวลาได้ แต่บันทึกสถานะไว้ให้ผู้ดูแลเห็น
   (หน้าตัวอย่างใช้ window.__geoMock แทนเครื่องจริง) */
var geo=null;
/* ตำแหน่ง (ชื่อสถานที่/พิกัด) แสดงเฉพาะผู้ดูแล · พนักงานเห็นแค่ว่าอ่านตำแหน่งได้หรือไม่ */
function geoAdm(){return !!(me&&me.role==='admin');}
function geoPlaceOf(a){
  if(!a)return null;
  var parts=[a.amenity||a.building||a.shop||a.office||a.tourism,a.road,a.suburb||a.quarter||a.neighbourhood||a.village,a.city_district||a.district||a.county||a.town||a.municipality,a.city||a.state||a.province],out=[];
  parts.forEach(function(v){if(v&&out.indexOf(v)<0)out.push(v);});
  return out.length?out.join(', ').slice(0,200):null;
}
function geoReverse(lat,lng){
  var M=window.__geoMock;if(M&&M.place!==undefined)return new Promise(function(r){setTimeout(function(){r(M.place);},150);});
  var ctl=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort();},7000);
  return fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=th&lat='+lat.toFixed(6)+'&lon='+lng.toFixed(6),ctl?{signal:ctl.signal}:{})
    .then(function(r){return r.ok?r.json():null;})
    .then(function(j){clearTimeout(tm);if(!j)return null;return geoPlaceOf(j.address)||((j.display_name||'').split(',').slice(0,3).join(',').trim()||null);})
    .catch(function(){clearTimeout(tm);return null;});
}
/* ผู้ดูแลปิด "ต้องอนุญาตตำแหน่งก่อนลงเวลา" (settings.geo_required): ไม่ขอตำแหน่ง ไม่บล็อก ไม่บันทึก */
function geoReq(){return ST().geoRequired!==false||zoneNow();} /* กะที่ต้องอยู่ในเขตลงเวลา: ขอตำแหน่งเสมอ */
function geoStart(fresh){
  var g={status:'wait',lat:null,lng:null,acc:null,place:null,placeWait:false};geo=g;
  if(!geoReq()){g.status='off';g.p=Promise.resolve(g);return g;}
  g.p=new Promise(function(res){
    var M=window.__geoMock,nav=M&&M.geo?M.geo:(navigator.geolocation||null);
    if(!nav){g.status='unsupported';geoPaint();res(g);return;}
    try{
      nav.getCurrentPosition(function(pos){
        if(geo!==g){res(g);return;}
        g.status='ok';g.lat=pos.coords.latitude;g.lng=pos.coords.longitude;g.acc=Math.round(pos.coords.accuracy||0);g.placeWait=true;geoPaint();
        geoReverse(g.lat,g.lng).then(function(pl){g.place=pl;g.placeWait=false;geoPaint();res(g);});
      },function(err){g.status=err&&err.code===1?'denied':(err&&err.code===3?'timeout':'unavailable');geoPaint();res(g);},
      {enableHighAccuracy:true,timeout:12000,maximumAge:fresh||zoneNow()?0:60000});
    }catch(e){g.status='unavailable';geoPaint();res(g);}
  });
  return g;
}
function geoCoords(L){return L.lat.toFixed(5)+', '+L.lng.toFixed(5);}
function geoMap(L){return 'https://www.google.com/maps?q='+L.lat.toFixed(6)+','+L.lng.toFixed(6);}
function geoBad(st){return st==='denied'?'ไม่ได้อนุญาตตำแหน่ง':'อ่านค่าตำแหน่งไม่ได้';}
/* ต้องอนุญาตตำแหน่งก่อนจึงลงเวลาได้ · ระหว่างรอคำตอบจากเครื่องก็ยังกดยืนยันไม่ได้ */
function geoBlocked(){if(zoneNow())return zoneBlocked();if(!geoReq())return false;return !geo||geo.status==='wait'||geo.status==='denied';}
/* ข้อความในหน้าต่างยืนยัน */
function geoModalHtml(){
  var g=geo;
  if(zoneNow()&&!(g&&g.status==='denied'))return zoneModalHtml(g); /* กะที่ต้องอยู่ในเขต: บอกว่าอยู่ในเขตหรือไม่ (พนักงานด้วย) */
  if(!geoAdm()&&!(g&&g.status==='denied'))return ''; /* พนักงาน: ไม่ใส่ตำแหน่งลงหน้าเว็บเลย (แม้ซ่อนอยู่) */
  if(g&&g.status==='off')return '<span class="muted">ไม่ขอตำแหน่ง (ผู้ดูแลปิดไว้)</span>';
  if(!g||g.status==='wait')return '<span class="muted">กำลังหาตำแหน่ง…</span>';
  if(g.status==='ok')return (g.place?'<span class="locp">'+esc(g.place)+'</span>':'<span class="tnum">'+geoCoords(g)+'</span>'+(g.placeWait?' <span class="muted small">กำลังหาชื่อสถานที่…</span>':''))+' <span class="muted small tnum">±'+g.acc+' ม.</span>';
  if(g.status==='denied')return '<span class="chip off">ไม่ได้อนุญาตตำแหน่ง</span><br><span class="small"><b>ต้องอนุญาตให้เข้าถึงตำแหน่งก่อน จึงจะลงเวลาได้</b></span><br><span class="muted small">เปิดที่การตั้งค่าเบราว์เซอร์ (แตะรูปแม่กุญแจข้างที่อยู่เว็บ → ตำแหน่ง → อนุญาต) แล้วกด "ลองใหม่"</span><br><button type="button" class="btn sec sm" data-act="geo-retry" style="margin-top:6px">ลองใหม่</button>';
  return '<span class="chip late">อ่านค่าตำแหน่งไม่ได้</span><br><span class="muted small">ยังลงเวลาได้ ผู้ดูแลจะเห็นว่าอ่านค่าตำแหน่งไม่ได้</span>';
}
/* พนักงาน: ไม่แสดงบรรทัดตำแหน่งเลย ยกเว้นตอนไม่ได้อนุญาต (ต้องบอกวิธีเปิด) */
function geoRowOn(){return geoAdm()||zoneNow()||!!(geo&&geo.status==='denied');}
function geoPaint(){
  var el=document.getElementById('mLoc');if(el)el.innerHTML=geoModalHtml();
  var rw=document.getElementById('mLocRow');if(rw)rw.style.display=geoRowOn()?'':'none';
  var b=document.querySelector('#modal [data-act="modal-ok"]');if(b&&!busy)b.disabled=geoBlocked();
}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-act="geo-retry"]');if(b&&modal){e.stopPropagation();geoStart(true);geoPaint();}},true);
/* บันทึกหลังเข้า/ออกงานสำเร็จ (ไม่ทำให้การลงเวลาช้า) */
async function geoSave(kind,attId){
  var g=geo;if(!g||!attId||g.status==='off')return;
  await Promise.race([g.p,new Promise(function(r){setTimeout(r,15000);})]);
  var st=g.status==='wait'?'timeout':g.status;
  try{
    var r=await sb.rpc('set_my_location',{p_att:attId,p_kind:kind,p_status:st,p_lat:st==='ok'?g.lat:null,p_lng:st==='ok'?g.lng:null,p_acc:st==='ok'?g.acc:null,p_place:st==='ok'?g.place:null});
    if(r.error)throw r.error;
    if(!geoAdm())return;
    if(!state.locs)state.locs={};
    state.locs[attId+'|'+kind]={status:st,lat:st==='ok'?g.lat:null,lng:st==='ok'?g.lng:null,acc:st==='ok'?g.acc:null,place:st==='ok'?g.place:null};
    if(!modal&&view==='home')geoHomePaint(attId);
  }catch(e){}
}
/* แสดงตำแหน่งที่บันทึกแล้ว (หน้าลงเวลาของเจ้าตัว / รายละเอียดกะของผู้ดูแล) */
function locOf(a,kind){return a&&state.locs?state.locs[a.id+'|'+kind]:null;}
function locHtml(L,withMap){
  if(!L)return '';
  if(L.status!=='ok')return '<span class="chip late">'+geoBad(L.status)+'</span>';
  return (L.place?'<span class="locp">'+esc(L.place)+'</span>':'<span class="tnum">'+geoCoords(L)+'</span>')+' <span class="muted small tnum">±'+(L.acc||0)+' ม.</span>'+
    (withMap?' <a class="maplink" href="'+geoMap(L)+'" target="_blank" rel="noopener">ดูแผนที่</a>':'')+locZone(L);
}
/* ผู้ดูแล: ในเขต/นอกเขต คิดจากพิกัดที่บันทึกตอนกด (ชื่อสถานที่มาจากเครื่องพนักงาน พิกัดคือสิ่งที่เชื่อได้กว่า) */
function locDist(m){return m<1000?m+' ม.':(m/1000).toFixed(m<10000?1:0)+' กม.';}
function locZone(L){
  if(!L||L.status!=='ok'||L.lat==null||!zoneCfg().places.length)return '';
  var h=zoneHit(L);
  return h.ok?'<br><span class="chip zin">ในเขต</span> <span class="small">'+esc(h.name)+'</span>':'<br><span class="chip off">นอกเขต</span> <span class="small">ห่าง '+esc(h.name)+' '+locDist(h.dist)+'</span>';
}
function locRows(a){
  var h='';if(!geoAdm())return h;
  [['in','ตำแหน่งเข้างาน'],['out','ตำแหน่งออกงาน']].forEach(function(k){var L=locOf(a,k[0]);if(L)h+='<div><dt>'+k[1]+'</dt><dd>'+locHtml(L,true)+'</dd></div>';});
  return h;
}
function homeLoc(io){
  if(!geoAdm())return '';
  var b=locOf(io,'out'),a=locOf(io,'in'),L=b||a;if(!L)return '';
  return '<p class="ioloc small"><b>'+(b?'ตำแหน่งออกงาน':'ตำแหน่งเข้างาน')+'</b> '+locHtml(L,false)+'</p>';
}
/* อัปเดตเฉพาะบรรทัดตำแหน่งบนหน้าลงเวลา (ไม่วาดทั้งหน้าใหม่ ข้อความ "เข้างานสำเร็จ" จะได้ไม่หาย) */
function geoHomePaint(attId){
  var io=state.attendance.find(function(x){return x.id===attId;}),box=document.querySelector('#main .iotimes');
  if(!io||!box)return;
  var old=document.querySelector('#main .ioloc'),h=homeLoc(io);if(!h)return;
  var t=document.createElement('div');t.innerHTML=h;
  if(old)old.replaceWith(t.firstChild);else box.parentNode.insertBefore(t.firstChild,box.nextSibling);
}
