// พนักงานไม่เห็นตำแหน่งของตัวเอง (หน้าต่างบอกแค่ "อ่านตำแหน่งแล้ว" · หน้าลงเวลาไม่แสดงตำแหน่ง · อ่านตาราง attendance_locations ไม่ได้) เห็นเฉพาะผู้ดูแล
// ตำแหน่งตอนเข้า/ออกงาน: ขอพิกัดจากเครื่อง → ชื่อสถานที่จาก OpenStreetMap → บันทึก (set_my_location) → แสดงหน้าลงเวลา + รายละเอียดกะของผู้ดูแล (ลิงก์แผนที่)
// กฎ: ต้องอนุญาตตำแหน่งจึงลงเวลาได้ · อนุญาตแล้วแต่อ่านค่าไม่ได้ → ลงเวลาได้ แสดง "อ่านค่าตำแหน่งไม่ได้" · ระหว่างรอคำตอบ ปุ่มยืนยันกดไม่ได้
// กรณี: อนุญาต · ไม่อนุญาต (กดไม่ได้ → เปิดสิทธิ์ → ลองใหม่) · อ่านค่าไม่ได้ · OpenStreetMap ใช้ไม่ได้ (แสดงพิกัดแทน)
// นาฬิกาจำลอง จ. 23 พ.ย. 2569 · ไม่ต่ออินเทอร์เน็ตจริง (จำลองคำตอบ OpenStreetMap)
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
const DAY='2026-11-23',TIMES=['06:35','08:05','08:35','09:35','10:05','17:35','18:05','23:05','23:35'];
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
const OSM={address:{road:'ถนนทดสอบ',suburb:'แขวงทดสอบ',city_district:'เขตทดสอบ',city:'กรุงเทพมหานคร'},display_name:'x'};
const GEO={latitude:13.731,longitude:100.567,accuracy:20};
async function open(hm,mode){
  const opt={viewport:{width:390,height:844}};
  if(mode!=='denied'){opt.permissions=['geolocation'];opt.geolocation=GEO;}
  const ctx=await b.newContext(opt);const p=await ctx.newPage();p.on('pageerror',e=>errs.push(mode+' '+e.message));
  const osm=[];
  await p.route('https://nominatim.openstreetmap.org/**',r=>{osm.push(r.request().url());return mode==='osmfail'?r.abort():r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(OSM)});});
  await p.clock.install({time:new Date(DAY+'T'+hm+':00+07:00')});
  await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(300);
  // ใช้ตำแหน่งเครื่อง (ไม่ใช่ค่าจำลองของหน้าตัวอย่าง) · "อ่านค่าไม่ได้" = เครื่องตอบว่าหาตำแหน่งไม่ได้ (ช้า 800 ms)
  await p.evaluate(m=>{if(m==='unreadable')window.__geoMock={geo:{getCurrentPosition:function(ok,err){setTimeout(function(){err({code:2});},800);}}};else delete window.__geoMock;},mode);
  await p.fill('#lu','malee');await p.fill('#lp','Temp1234!');await p.click('#lbtn');await p.waitForTimeout(700);
  return {ctx,p,osm};
}
const lastIn=p=>p.evaluate(()=>{const d=window.__mockdb,me=d.profiles.find(x=>x.username==='malee');const a=d.attendance.filter(x=>x.emp===me.id&&!x.check_out).pop();return a?((d.locs||[]).find(l=>l.att_id===a.id&&l.kind==='in')||{none:true}):null;});
const settle=p=>p.waitForFunction(()=>{const e=document.getElementById('mLoc'),b=document.querySelector('#modal [data-act="modal-ok"]');return e&&!/กำลังหา/.test(e.textContent)&&(/ไม่ได้อนุญาต/.test(e.textContent)||(b&&!b.disabled));},null,{timeout:15000}).catch(()=>{});
// หาเวลาที่ malee เข้างานได้
let HM=null;
for(const hm of TIMES){const s=await open(hm,'ok');const can=!!(await s.p.$('#main [data-act=checkin]'));await s.ctx.close();if(can){HM=hm;break;}}
ok(!!HM,'found a check-in time for malee ('+HM+')');
for(const mode of ['ok','denied','unreadable','osmfail']){
  const {ctx,p,osm}=await open(HM,mode);
  await p.click('#main [data-act=checkin]');
  if(mode==='unreadable'){
    ok(await p.$eval('[data-act=modal-ok]',e=>e.disabled),mode+': confirm is disabled while finding location');
  }
  await settle(p);
  const mtxt=await p.textContent('#mLoc');
  if(mode==='ok'){
    ok((await p.$eval('#mLocRow',e=>getComputedStyle(e).display==='none'&&!e.closest('#modal').innerText.includes('ตำแหน่ง')))&&!(await p.textContent('#modal')).includes('ถนนทดสอบ')&&!/13\.73/.test((await p.textContent('#modal'))),mode+': staff confirm window has NO location line at all');
    ok(osm.length===1&&/lat=13\.731/.test(osm[0])&&/accept-language=th/.test(osm[0]),mode+': asked OpenStreetMap once, in Thai');
  }else if(mode==='denied'){
    ok(mtxt.includes('ไม่ได้อนุญาตตำแหน่ง')&&mtxt.includes('ต้องอนุญาต'),mode+': says location must be allowed');
    ok(await p.$eval('[data-act=modal-ok]',e=>e.disabled),mode+': confirm button disabled');
    await p.click('[data-act=modal-ok]',{force:true}).catch(()=>{});await p.waitForTimeout(500);
    ok((await lastIn(p))===null&&await p.$('#main [data-act=checkin]')!==null,mode+': cannot check in without location permission');
    ok(osm.length===0,mode+': nothing sent to OpenStreetMap');
    // เปิดสิทธิ์แล้วกด "ลองใหม่"
    await ctx.grantPermissions(['geolocation']);await ctx.setGeolocation(GEO);
    await p.click('[data-act=geo-retry]');await settle(p);
    ok((await p.$eval('#mLocRow',e=>getComputedStyle(e).display==='none'&&!e.closest('#modal').innerText.includes('ตำแหน่ง')))&&!(await p.$eval('[data-act=modal-ok]',e=>e.disabled)),mode+': after allowing + "try again" → location line disappears, confirm enabled');
  }else if(mode==='unreadable'){
    ok((await p.$eval('#mLocRow',e=>getComputedStyle(e).display==='none'&&!e.closest('#modal').innerText.includes('ตำแหน่ง'))),mode+': could not read location → staff sees no location line, can still check in');
    ok(!(await p.$eval('[data-act=modal-ok]',e=>e.disabled)),mode+': confirm enabled');
  }else{
    ok((await p.$eval('#mLocRow',e=>getComputedStyle(e).display==='none'&&!e.closest('#modal').innerText.includes('ตำแหน่ง')))&&!/13\.73/.test((await p.textContent('#modal'))),mode+': OpenStreetMap down → staff sees no location line / coordinates');
  }
  ok((await p.textContent('#modal')).includes('ระบบบันทึกเวลาตอนที่กดยืนยัน'),mode+': staff note mentions time only');
  await p.click('[data-act=modal-ok]');await p.waitForTimeout(1500);
  ok(await p.$('#main [data-act=checkout]')!==null,mode+': check-in succeeded');
  const L=await lastIn(p);
  ok(L&&!L.none,mode+': location saved with the check-in');
  if(L&&!L.none){
    if(mode==='ok'||mode==='denied')ok(L.status==='ok'&&Math.abs(L.lat-13.731)<1e-6&&L.acc===20&&/ถนนทดสอบ/.test(L.place),mode+': saved coords + place');
    if(mode==='unreadable')ok(L.status==='unavailable'&&L.lat===null&&L.place===null,mode+': saved as "unavailable" with no coords');
    if(mode==='osmfail')ok(L.status==='ok'&&L.place===null&&L.lat!==null,mode+': saved coords without place');
  }
  const home=await p.textContent('#main');
  ok(!home.includes('ตำแหน่งเข้างาน')&&!home.includes('ถนนทดสอบ')&&!home.includes('13.731')&&!(await p.$('#main .ioloc')),mode+': staff home does NOT show the location');
  ok(/เข้างานสำเร็จ/.test(home),mode+': success message still shown after location is saved');
  // กันโกง (loc_lock): ตำแหน่งบันทึกตอนกดแล้ว ส่งทับทีหลังไม่ได้ · ชื่อสถานที่เติมได้ครั้งเดียว · ส่งตำแหน่งออกงานก่อนออกงานไม่ได้
  if(L&&!L.none){
    const att=await p.evaluate(()=>{const d=window.__mockdb,me=d.profiles.find(x=>x.username==='malee');return d.attendance.filter(x=>x.emp===me.id&&!x.check_out).pop().id;});
    const atk=await p.evaluate(async id=>{const c=window.supabase.createClient();
      const r1=await c.rpc('set_my_location',{p_att:id,p_kind:'in',p_status:'ok',p_lat:13.9,p_lng:100.9,p_acc:3,p_place:'สำนักงานใหญ่ (ปลอม)'});
      const r2=await c.rpc('set_my_location',{p_att:id,p_kind:'in',p_status:'denied',p_place:'ที่อื่น'});
      const r3=await c.rpc('set_my_location',{p_att:id,p_kind:'out',p_status:'ok',p_lat:13.9,p_lng:100.9,p_acc:3});
      return {e3:r3.error?r3.error.message:''};},att);
    const A=await lastIn(p);
    ok(A.status===L.status&&A.lat===L.lat&&A.lng===L.lng&&A.acc===L.acc,mode+': sending a new location later does NOT change the saved coords/status');
    if(mode==='osmfail')ok(A.place==='สำนักงานใหญ่ (ปลอม)',mode+': empty place name can be filled once only (2nd try ignored)');
    else ok(A.place===L.place,mode+': place name cannot be replaced');
    ok(/หมดเวลาบันทึกตำแหน่ง/.test(atk.e3)&&!(await p.evaluate(id=>(window.__mockdb.locs||[]).some(l=>l.att_id===id&&l.kind==='out'),att)),mode+': cannot send a check-out location before checking out');
  }
  // แจ้งเตือนเข้างาน → ส่งหาผู้ดูแลเท่านั้น (to_ids ว่าง) · พนักงานไม่เห็น
  const nIn=await p.evaluate(()=>window.__mockdb.notifications.filter(n=>n.title==='ลงเวลาเข้างาน'||n.title==='เข้างานสาย').pop()||null);
  ok(nIn&&nIn.to_ids.length===0&&(nIn.title==='เข้างานสาย'||(/เข้างานเวลา \d\d\.\d\d · กะ /.test(nIn.body))),mode+': check-in notifies admins only ('+(nIn&&nIn.body)+')');
  await p.click('[data-act=bell]');await p.waitForTimeout(300);
  ok(!(await p.evaluate(()=>document.body.innerText)).includes('เข้างานเวลา'),mode+': staff bell does not show the check-in notice');
  await p.click('[data-act=bell]').catch(()=>{});await p.waitForTimeout(200);
  // ออกงาน → บันทึกตำแหน่งออกงานด้วย
  await p.click('#main [data-act=checkout]');await settle(p);await p.click('[data-act=modal-ok]');await p.waitForTimeout(1500);
  const L2=await p.evaluate(()=>{const d=window.__mockdb,me=d.profiles.find(x=>x.username==='malee');const a=d.attendance.filter(x=>x.emp===me.id&&x.check_out).sort((x,y)=>x.check_out<y.check_out?-1:1).pop();return (d.locs||[]).find(l=>l.att_id===a.id&&l.kind==='out')||null;});
  // โหลดหน้าใหม่ → พนักงานอ่านตำแหน่งจากฐานข้อมูลไม่ได้ และหน้าไม่แสดงตำแหน่ง
  const vis=await p.evaluate(async()=>{const r=await window.supabase.createClient().from('attendance_locations').select('*');return (r.data||[]).length;}).catch(e=>'err '+e.message);
  ok(vis===0,mode+': staff cannot read attendance_locations ('+vis+')');
  ok(!!L2&&L2.status===(mode==='unreadable'?'unavailable':'ok'),mode+': check-out location saved');
  // ผู้ดูแลเปิดรายละเอียดกะ → เห็นตำแหน่ง + ลิงก์แผนที่
  if(mode==='ok'||mode==='unreadable'){
    await p.click('[data-act=theme]');await p.click('[data-act=logout-ask]');await p.click('.thout [data-act=logout]');await p.waitForTimeout(300);
    // สถานที่ของเขตลงเวลา ห่างจากพิกัดที่ทดสอบ ~8 กม. → ผู้ดูแลเห็น "นอกเขต"
    await p.evaluate(()=>{window.__mockdb.settings[0].zone_places=[{name:'สำนักงานทดสอบ',lat:13.80,lng:100.60,r:200}];});
    await p.fill('#lu','admin');await p.fill('#lp','Admin@2026');await p.click('#lbtn');await p.waitForTimeout(800);
    await p.click('[data-act=bell]');await p.waitForTimeout(300);
    ok(/เข้างานเวลา|เข้างานสาย/.test(await p.evaluate(()=>document.body.innerText)),mode+': admin bell shows the check-in notice');
    await p.click('[data-act=bell]').catch(()=>{});await p.waitForTimeout(200);
    const k=await p.evaluate(()=>{const d=window.__mockdb,me=d.profiles.find(x=>x.username==='malee');const a=d.attendance.filter(x=>x.emp===me.id&&x.check_out).sort((x,y)=>x.check_out<y.check_out?-1:1).pop();return a.work_date+'|'+a.shift_id;});
    await p.evaluate(k=>{const el=document.createElement('button');el.setAttribute('data-act','det');el.setAttribute('data-k','slot:'+k);el.id='__x';document.getElementById('main').appendChild(el);},k);
    await p.click('#__x');await p.waitForTimeout(500);
    const dt=await p.evaluate(()=>document.body.innerText);
    const nOut=await p.evaluate(()=>window.__mockdb.notifications.filter(n=>n.title==='ลงเวลาออกงาน'||n.title==='ออกงานก่อนเวลา').pop()||null);
    ok(nOut&&nOut.to_ids.length===0&&(nOut.title==='ออกงานก่อนเวลา'||(/ออกงานเวลา/.test(nOut.body))),mode+': check-out notifies admins only ('+(nOut&&nOut.body)+')');
    if(mode==='ok'){
      ok(dt.includes('ตำแหน่งเข้างาน')&&dt.includes('ตำแหน่งออกงาน')&&dt.includes('ถนนทดสอบ'),mode+': admin sees check-in/out location in shift details');
      const href=await p.$eval('a.maplink',e=>e.href).catch(()=>'');
      ok(/google\.com\/maps\?q=13\.731000,100\.567000/.test(href),mode+': map link opens the coordinates ('+href+')');
      ok(/นอกเขต/.test(dt)&&/ห่าง สำนักงานทดสอบ 8\.\d กม\./.test(dt),mode+': admin sees "outside zone, N km from the place" from the saved coords');
    }else{ok(dt.includes('อ่านค่าตำแหน่งไม่ได้'),mode+': admin sees "could not read location"');ok(!/นอกเขต|ในเขต/.test(dt),mode+': no zone chip without coords');}
  }
  await ctx.close();
}
await b.close();
console.log(errs.length?errs.join('\n'):'NO ERRORS');process.exit(errs.length?1:0);})();
