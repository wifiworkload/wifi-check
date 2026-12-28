// 23 ธ.ค. 2569: เขตลงเวลา + แจ้งเตือนลงเวลาเข้า/ออกงาน
// พนักงาน: กะที่บังคับ → ต้องเปิดตำแหน่งและอยู่ในเขต (เข้า + ออก) · นอกเขต/อ่านไม่ได้/ไม่อนุญาต = กดยืนยันไม่ได้ · ส่งพิกัดให้ฐานข้อมูลตรวจซ้ำ
// กะ/วันที่ไม่บังคับ และวันหยุดราชการ = เหมือนเดิม · ผู้ดูแล: การ์ดเขตลงเวลา (วางพิกัด/ลิงก์ → ชื่อสถานที่) + การ์ดแจ้งเตือน
// พนักงานปิดเตือนของตัวเองที่กระดิ่ง · ผู้ดูแลไม่เห็นแจ้งเตือนลงเวลาของพนักงาน · นาฬิกาจำลอง จ. 23 พ.ย. 2569
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
const DAY='2026-11-23',TIMES=['06:35','08:05','08:35','09:35','10:05','17:35','18:05','23:05','23:35'];
const PLACE={lat:13.74661,lng:100.53928},IN={latitude:13.7470,longitude:100.5395,accuracy:20},OUT={latitude:13.731,longitude:100.567,accuracy:20};
const ALL={A1:[0,1,2,3,4,5,6],A2:[0,1,2,3,4,5,6],A3:[0,1,2,3,4,5,6],A4:[0,1,2,3,4,5,6],A5:[0,1,2,3,4,5,6],B1:[0,1,2,3,4,5,6],B2:[0,1,2,3,4,5,6]};
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
const OSM={address:{building:'อาคารทดสอบ',road:'ถนนทดสอบ',city:'กรุงเทพมหานคร'},display_name:'x'};
async function open(o){
  o=o||{};const opt={viewport:{width:o.w||390,height:844}};
  if(o.geo!=='denied'){opt.permissions=['geolocation'];opt.geolocation=o.geo||IN;}
  const ctx=await b.newContext(opt);const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route('https://nominatim.openstreetmap.org/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(OSM)}));
  if(o.demo)await p.addInitScript(()=>{window.__zoneDemo=1;});
  await p.clock.install({time:new Date(DAY+'T'+(o.hm||'08:35')+':00+07:00')});
  await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(300);
  await p.evaluate(a=>{
    if(a.unreadable)window.__geoMock={geo:{getCurrentPosition:function(ok,err){setTimeout(function(){err({code:2});},300);}}};else delete window.__geoMock;
    const s=window.__mockdb.settings[0];
    if(a.zone){s.zone_on=true;s.zone_places=[{name:'สำนักงานทดสอบ',lat:a.place.lat,lng:a.place.lng,r:200,place:'อาคารทดสอบ'}];s.zone_rules=a.rules||{};}
    if(a.geoOff)s.geo_required=false;
    if(a.hol)window.__mockdb.holidays.push({d:a.day,name:'วันหยุดทดสอบ'});
  },{unreadable:!!o.unreadable,zone:!!o.zone,place:PLACE,rules:o.rules,geoOff:!!o.geoOff,hol:!!o.hol,day:DAY});
  await p.fill('#lu',o.user||'malee');await p.fill('#lp',o.pw||'Temp1234!');await p.click('#lbtn');await p.waitForTimeout(800);
  return {ctx,p};
}
const settle=p=>p.waitForFunction(()=>{const e=document.getElementById('mLoc');return e&&!/กำลัง/.test(e.textContent);},null,{timeout:8000}).catch(()=>{});
const okBtn=p=>p.$eval('#modal [data-act="modal-ok"]',e=>e.disabled);
const yes=async p=>{await p.waitForTimeout(80);const y=await p.$('#cfbox [data-cf=yes]');if(y)await y.click();await p.waitForTimeout(300);};
const myOpen=p=>p.evaluate(()=>{const d=window.__mockdb,me=d.profiles.find(x=>x.username==='malee');return d.attendance.filter(x=>x.emp===me.id&&!x.check_out).length;});

// หาเวลาที่ malee เข้างานได้
let HM=null;
for(const hm of TIMES){const s=await open({hm});const can=!!(await s.p.$('#main [data-act=checkin]'));await s.ctx.close();if(can){HM=hm;break;}}
ok(!!HM,'found a check-in time for malee ('+HM+')');

// 1) อยู่ในเขต → ลงเวลาได้ · ส่งพิกัด · พนักงานไม่เห็นชื่อสถานที่/พิกัดของตัวเอง
let {ctx,p}=await open({hm:HM,zone:true,rules:ALL});
await p.click('#main [data-act=checkin]');await settle(p);
let t=await p.textContent('#mLoc');
ok(t.includes('อยู่ในเขตลงเวลา')&&t.includes('สำนักงานทดสอบ'),'inside: says inside the zone ('+t.trim().slice(0,40)+')');
ok(await p.$eval('#mLocRow',e=>getComputedStyle(e).display!=='none'),'inside: zone line is shown to staff');
ok(!(await p.textContent('#modal')).includes('อาคารทดสอบ')&&!/13\.74/.test(await p.textContent('#modal')),'staff does not see own place name / coordinates');
ok(!(await okBtn(p)),'inside: confirm enabled');
await p.click('#modal [data-act="modal-ok"]');await p.waitForTimeout(700);
let ci=await p.evaluate(()=>window.__calls.filter(c=>c[0]==='rpc'&&c[1]==='check_in').map(c=>c[2]));
ok(ci.length===1&&Math.abs(ci[0].p_lat-13.747)<1e-6&&ci[0].p_acc===20,'check_in got coordinates');
ok(await myOpen(p)===1,'checked in');
// ออกงาน: นอกเขต → กดไม่ได้ · กลับเข้าเขต + ลองใหม่ → ได้
await ctx.setGeolocation(OUT);
await p.click('#main [data-act=checkout]');await settle(p);
t=await p.textContent('#mLoc');
ok(t.includes('อยู่นอกเขตลงเวลา')&&t.includes('ต้องอยู่ที่ ')&&!/ห่าง|รัศมี|\d+ ม\./.test(t),'check-out outside: says outside + place name, no radius/distance for staff ('+t.replace(/\s+/g,' ').slice(0,90)+')');
ok(await okBtn(p),'check-out outside: confirm disabled');
await p.click('#modal [data-act="modal-ok"]',{force:true}).catch(()=>{});await p.waitForTimeout(300);
ok(await myOpen(p)===1,'check-out outside: not checked out');
await ctx.setGeolocation(IN);
await p.click('#mLoc [data-act=geo-retry]');await settle(p);
ok((await p.textContent('#mLoc')).includes('อยู่ในเขตลงเวลา')&&!(await okBtn(p)),'retry inside: confirm enabled');
await p.click('#modal [data-act="modal-ok"]');await p.waitForTimeout(700);
ok(await myOpen(p)===0,'checked out inside the zone');
const co=await p.evaluate(()=>window.__calls.filter(c=>c[0]==='rpc'&&c[1]==='check_out').map(c=>c[2]));
ok(co.length===1&&co[0].p_lat!=null,'check_out got coordinates');
await ctx.close();

// 2) นอกเขต / ไม่อนุญาต / อ่านค่าไม่ได้ → ลงเวลาไม่ได้
for(const m of [{k:'outside',geo:OUT,want:'อยู่นอกเขตลงเวลา'},{k:'denied',geo:'denied',want:'ไม่ได้อนุญาตตำแหน่ง'},{k:'unreadable',unreadable:true,want:'กะนี้ต้องเปิดตำแหน่ง'}]){
  ({ctx,p}=await open({hm:HM,zone:true,rules:ALL,geo:m.geo,unreadable:m.unreadable}));
  await p.click('#main [data-act=checkin]');await settle(p);await p.waitForTimeout(200);
  t=await p.textContent('#mLoc');
  ok(t.includes(m.want)&&await okBtn(p),m.k+': blocked with message');
  if(m.k!=='denied')ok(!!(await p.$('#mLoc [data-act=geo-retry]')),m.k+': has "try again"');
  await ctx.close();
}
// 3) ผู้ดูแลปิด "ต้องอนุญาตตำแหน่ง" แต่กะนี้บังคับเขต → ยังต้องอยู่ในเขต
({ctx,p}=await open({hm:HM,zone:true,rules:ALL,geo:OUT,geoOff:true}));
await p.click('#main [data-act=checkin]');await settle(p);
ok((await p.textContent('#mLoc')).includes('อยู่นอกเขตลงเวลา')&&await okBtn(p),'location switch off + zone shift → still enforced');
await ctx.close();
// 4) กะ/วันไม่อยู่ในกฎ หรือวันหยุดราชการ → เหมือนเดิม (อ่านค่าไม่ได้ก็ลงได้)
for(const m of [{k:'other weekday only',rules:{A1:[2],A2:[2],A3:[2],A4:[2],B1:[2],B2:[2]}},{k:'public holiday',rules:ALL,hol:true}]){
  ({ctx,p}=await open({hm:HM,zone:true,rules:m.rules,unreadable:true,hol:m.hol}));
  const can=!!(await p.$('#main [data-act=checkin]'));
  if(!can&&m.hol){ok(true,m.k+': team A off on holiday (no check-in) — not enforced');await ctx.close();continue;}
  await p.click('#main [data-act=checkin]');await settle(p);await p.waitForTimeout(900);
  ok(!(await p.textContent('#mLoc')).includes('เขตลงเวลา')&&!(await okBtn(p)),m.k+': not enforced');
  await ctx.close();
}

// 5) ผู้ดูแล: การ์ดเขตลงเวลา
({ctx,p}=await open({user:'admin',pw:'Admin@2026',w:1100}));
await p.click('#nav [data-v=profile]');await p.click('#main .admtool');await p.waitForTimeout(250);
await p.click('[data-set-tab=rule]');await p.waitForTimeout(80);
ok(JSON.stringify(await p.$$eval('#main .stile:not([hidden])',e=>e.map(x=>x.dataset.tile)))==='["rules","zone","rem","dsum"]','rules tab has zone + reminder tiles');
await p.click('[data-set-open=zone]');await p.waitForTimeout(150);
t=await p.textContent('#zoneCard');
ok(t.includes('ปิดอยู่')&&t.includes('ยังไม่มีสถานที่'),'zone card: off, no places');
const pressed=await p.$$eval('#zoneCard .zday.on',e=>e.map(x=>x.dataset.s+x.dataset.w).sort().join(','));
ok(pressed==='A11,A12,A13,A14,A15,A21,A22,A23,A24,A25,B11,B15','default rules: A 08.30 + 10.00 Mon–Fri, B 07.00 Mon + Fri');
await p.click('#zoneCard [data-act=zone-sw]');await p.waitForTimeout(200);
ok((await p.textContent('#zoneCard')).includes('เพิ่มสถานที่อย่างน้อย 1 แห่ง')&&!(await p.$('#cfbox .overlay')),'switch on without a place → error, no confirm');
ok(await p.$('#zoneCard [data-act=zone-sw][aria-checked=false]')!==null&&await p.evaluate(()=>!window.__mockdb.settings[0].zone_on),'switch flips back off, nothing saved');
await p.click('#zoneCard [data-act=zone-add]');await p.waitForTimeout(100);
await p.fill('#zpC0','https://maps.app.goo.gl/abc');await p.waitForTimeout(100);
ok((await p.textContent('#zpL0')).includes('อ่านพิกัดไม่ได้'),'short link → cannot read');
await p.fill('#zpC0','https://www.google.com/maps/place/X/@13.7466,100.5393,17z/data=!3d13.746612!4d100.539281');
await p.waitForFunction(()=>/อาคารทดสอบ/.test(document.getElementById('zpL0').textContent),null,{timeout:4000}).catch(()=>{});
t=await p.textContent('#zpL0');
ok(t.includes('อาคารทดสอบ')&&t.includes('13.74661, 100.53928'),'pasted Google Maps link → place name shown ('+t.trim().slice(0,30)+')');
ok((await p.inputValue('#zpN0'))==='อาคารทดสอบ','empty name filled from the map');
await p.fill('#zpC0','13.7437, 100.548');
await p.waitForFunction(()=>/13\.74370, 100\.54800/.test(document.getElementById('zpL0').textContent)&&!/กำลังหา/.test(document.getElementById('zpL0').textContent),null,{timeout:4000}).catch(()=>{});
ok((await p.textContent('#zpL0')).includes('13.74370, 100.54800'),'pasted plain coordinates');
await p.fill('#zpN0','สำนักงานใหญ่');await p.fill('#zpR0','150');
await p.click('#zoneCard [data-act=zone-day][data-s=B1][data-w="5"]');await p.waitForTimeout(50);
await p.click('#zoneCard [data-act=zone-save]');
ok((await p.textContent('#cfbox')).includes('บันทึกการตั้งค่าเขตลงเวลา'),'save button asks to confirm');
await yes(p);await p.waitForTimeout(300);
ok(await p.evaluate(()=>window.__mockdb.settings[0].zone_on===false&&window.__mockdb.settings[0].zone_places.length===1),'saved place (still off)');
await p.click('#zoneCard [data-act=zone-sw]');await p.waitForTimeout(300);
ok(!(await p.$('#cfbox .overlay')),'switch on: no confirm');
let st=await p.evaluate(()=>window.__mockdb.settings[0]);
ok(st.zone_on===true&&st.zone_places.length===1&&st.zone_places[0].name==='สำนักงานใหญ่'&&st.zone_places[0].lat===13.7437&&st.zone_places[0].r===150,'zone saved (on, place, radius)');
ok(JSON.stringify(st.zone_rules.B1)==='[1]'&&JSON.stringify(st.zone_rules.A1)==='[1,2,3,4,5]','rules saved (B 07.00 Monday only)');
ok(await p.$('.stile[data-tile=zone] .stbd.on')!==null||(await p.textContent('#zoneCard')).includes('เปิดอยู่'),'shows on');
ok(await p.evaluate(()=>document.querySelector('#zoneCard').scrollWidth<=document.querySelector('#zoneCard').clientWidth+1),'no sideways scroll');
// การ์ดแจ้งเตือนลงเวลา
await p.keyboard.press('Escape');await p.waitForTimeout(150);
await p.click('[data-set-open=rem]');await p.waitForTimeout(150);
ok(await p.$('#remCard [data-act=rem-in-sw][aria-checked=true]')!==null&&await p.$('#remCard [data-act=rem-out-sw][aria-checked=true]')!==null,'reminder card: both on by default');
ok((await p.textContent('#remCard')).includes('ก่อนเข้ากะ 30 นาที'),'explains timing (30 min before)');
ok(!(await p.$('#remCard [data-act=rem-save]')),'reminder card has no save button (switches save by themselves)');
// ตั้งนาทีเตือนเอง: ก่อน/หลัง ทั้งเข้าและออก · เลือกแล้วบันทึกทันที
ok(JSON.stringify(await p.$$eval('#remCard select[data-rf=ib] option',o=>o.map(x=>+x.value)))==='[0,5,10,15,20,30]','check-in "before" options stop at the check-in window (30 min)');
ok(JSON.stringify(await p.$$eval('#remCard select[data-rf]',s=>s.map(x=>x.dataset.rf+'='+x.value)))==='["ib=30","ia=15","xb=0","xa=15"]','defaults: 30 before / 15 after start · at end / 15 after end');
await p.selectOption('#remCard select[data-rf=ib]','10');await p.waitForTimeout(400);
ok(!(await p.$('#cfbox .overlay')),'choosing minutes: no confirm');
await p.selectOption('#remCard select[data-rf=ia]','20');await p.waitForTimeout(400);
await p.selectOption('#remCard select[data-rf=xb]','5');await p.waitForTimeout(400);
await p.selectOption('#remCard select[data-rf=xa]','30');await p.waitForTimeout(400);
st=await p.evaluate(()=>window.__mockdb.settings[0]);
ok(st.rem_in_before===10&&st.rem_in_after===20&&st.rem_out_before===5&&st.rem_out_after===30&&st.rem_in===true&&st.rem_out===true,'minutes saved at once ('+[st.rem_in_before,st.rem_in_after,st.rem_out_before,st.rem_out_after].join('/')+')');
let rt=(await p.textContent('#remCard')).replace(/\s+/g,' ');
ok(rt.includes('ก่อนเข้ากะ 10 นาที และอีกครั้งเมื่อเลยเวลาเข้างาน 20 นาที')&&rt.includes('ก่อนเลิกงาน 5 นาที และอีกครั้งเมื่อเลยเวลาเลิกงาน 30 นาที'),'card text follows the chosen minutes');
ok(JSON.stringify(await p.$$eval('#remCard select[data-rf]',s=>s.map(x=>x.value)))==='["10","20","5","30"]','choices kept after saving');
// บันทึกไม่ได้ → กลับค่าเดิม
await p.evaluate(()=>{window.__mockdb.settings[0].open_before=5;});
await p.evaluate(()=>{const s=document.querySelector('#remCard select[data-rf=ib]');const o=document.createElement('option');o.value='20';s.appendChild(o);s.value='20';s.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(400);
ok((await p.textContent('#remCard')).includes('0–5 นาที')&&(await p.evaluate(()=>window.__mockdb.settings[0].rem_in_before))===10,'invalid minutes: error shown, nothing saved');
await p.evaluate(()=>{window.__mockdb.settings[0].open_before=30;});
await p.click('#remCard [data-act=rem-in-sw]');await p.waitForTimeout(300);
ok(!(await p.$('#cfbox .overlay')),'switch: no confirm');
st=await p.evaluate(()=>window.__mockdb.settings[0]);
ok(st.rem_in===false&&st.rem_out===true&&await p.$('#remCard [data-act=rem-in-sw][aria-checked=false]')!==null,'check-in reminders off, saved at once');
ok(await p.$('#remCard select[data-rf=ib]:disabled')!==null&&await p.$('#remCard select[data-rf=xb]:not(:disabled)')!==null&&st.rem_in_before===10,'check-in minutes greyed out while off (kept)');
await p.click('#remCard [data-act=rem-out-sw]');await p.waitForTimeout(300);
st=await p.evaluate(()=>window.__mockdb.settings[0]);
ok(st.rem_in===false&&st.rem_out===false,'check-out reminders off too');
await ctx.close();
// มือถือ: การ์ดเขตลงเวลาพอดีจอ
({ctx,p}=await open({user:'admin',pw:'Admin@2026',w:360,zone:true,rules:ALL}));
await p.click('#nav [data-v=profile]');await p.click('#main .admtool');await p.waitForTimeout(250);
await p.click('[data-set-open=zone]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>{const c=document.querySelector('#zoneCard');return c&&c.scrollWidth<=c.clientWidth+1&&document.documentElement.scrollWidth<=window.innerWidth+1;}),'mobile 360: zone card fits');
await p.screenshot({path:S+'tests/zone_mobile.png'});
await ctx.close();

// 6) แจ้งเตือนลงเวลา: พนักงานเห็นในกระดิ่ง · ปิดของตัวเองได้ · กดแล้วไปหน้าลงเวลา · ผู้ดูแลไม่เห็น
({ctx,p}=await open({hm:HM,demo:true}));
await p.click('[data-act=bell]');await p.waitForTimeout(200);
t=await p.textContent('#top .pop');
ok(t.includes('อย่าลืมลงเวลาเข้างาน'),'staff bell shows the reminder');
ok(await p.$('#top .pop [data-act=bell-remind][aria-checked=true]')!==null,'staff bell has reminder switch (on)');
await p.click('#top .pop [data-act=bell-remind]');await p.waitForTimeout(600);
ok(await p.$('#top .pop [data-act=bell-remind][aria-checked=false]')!==null,'switch turned off');
ok(await p.evaluate(()=>{const m=window.__mockdb.profiles.find(x=>x.username==='malee');return m.prefs&&m.prefs.remind===false;}),'saved prefs.remind = false');
await p.click('#top .pop .note[data-id=nrem1]');await p.waitForTimeout(300);
ok(await p.$('#main [data-act=checkin], #main [data-act=checkout], #main .ring')!==null,'tapping reminder opens the check-in page');
await ctx.close();
({ctx,p}=await open({user:'admin',pw:'Admin@2026',demo:true,w:1100}));
const ov=await p.$('#dsumbox .overlay');if(ov)await p.keyboard.press('Escape');
await p.click('[data-act=bell]');await p.waitForTimeout(200);
t=await p.textContent('#top .pop');
ok(!t.includes('อย่าลืมลงเวลาเข้างาน'),'admin bell does not show staff reminders');
ok(!(await p.$('#top .pop [data-act=bell-remind]')),'admin has no personal reminder switch');
await ctx.close();
// ภาษาอังกฤษ: การ์ด + หน้าต่างลงเวลา ไม่มีคำไทยหลง
({ctx,p}=await open({hm:HM,zone:true,rules:ALL,geo:OUT}));
await p.click('[data-act=theme]');await p.click('.thpop [data-act=lang-set][data-l=en]');await p.waitForTimeout(150);await p.click('[data-act=theme]');await p.waitForTimeout(350);
await p.keyboard.press('Escape');await p.waitForTimeout(100);
await p.click('#main [data-act=checkin]');await settle(p);
t=await p.textContent('#mLoc');
ok(/Outside the check-in zone/.test(t)&&!/[\u0E00-\u0E7F]/.test(t.replace('สำนักงานทดสอบ','')),'English: zone message translated ('+t.trim().slice(0,40)+')');
await ctx.close();
await b.close();
console.log(errs.length?errs.join('\n'):'NO ERRORS');})();
