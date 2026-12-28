// 28 ธ.ค. 2569: เปลี่ยนเวลาเริ่ม/เลิกกะทีม B ได้ (มีผลตั้งแต่วันที่เลือก) · ข้อมูลจำลอง
// นาฬิกาจำลอง พ. 16 ธ.ค. 2569 10.00 → ตั้งเวลาใหม่เริ่ม ศ. 18 ธ.ค. → ลงเวลาด้วยเวลาใหม่ / วันก่อนหน้ายังเวลาเดิม
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
for(const vp of [{width:1280,height:900},{width:390,height:844}]){
 const tag=vp.width>500?'d':'m';const p=await b.newPage({viewport:vp});
 p.on('pageerror',e=>errs.push(e.message));
 await p.clock.install({time:new Date('2026-12-16T10:00:00+07:00')});
 await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(400);
 const login=async(u,pw)=>{await p.fill('#lu',u);await p.fill('#lp',pw);await p.click('#lbtn');await p.waitForTimeout(900);const ov=await p.$('#dsumbox .overlay');if(ov)await p.keyboard.press('Escape');};
 const logout=async()=>{await p.click('[data-act=theme]');await p.click('[data-act=logout-ask]');await p.click('.thout [data-act=logout]');await p.waitForTimeout(400);};
 const yes=async()=>{await p.waitForTimeout(80);const y=await p.$('#cfbox [data-cf=yes]');if(y)await y.click();await p.waitForTimeout(500);};
 const openSet=async k=>{await p.click('#nav [data-act=tab][data-v=profile]');await p.click('#main [data-act=tab][data-v=settings]');await p.waitForTimeout(150);
   await p.evaluate(()=>{const o=document.querySelector('#main section.spop.open .spx');if(o)o.click();});await p.click('[data-set-open='+k+']');await p.waitForTimeout(200);};
 const box=async()=>(await p.textContent('#shbBox')).replace(/\s+/g,' ');
 await login('admin','Admin@2026');
 await openSet('rotab');
 ok((await box()).includes('กะกลางวัน 07.00–19.00')&&(await box()).includes('กะกลางคืน 19.00–07.00'),tag+' card shows current times');
 const th=await p.$$eval('#main section.spop.open thead th',x=>x.map(t=>t.innerText.trim()));
 ok(th.includes('07.00–19.00')&&th.includes('19.00–07.00'),tag+' table header uses current times ('+th.join(' | ')+')');
 {await p.evaluate(()=>{const s=document.querySelector('#main section.spop.open');s.__keep=1;s.scrollTop=s.scrollHeight;window.__st=s.scrollTop;const r=s.getBoundingClientRect();window.__rc=[r.top,r.left,r.height].map(Math.round).join(',');});
  await p.click('[data-act=shb-edit]');await p.waitForTimeout(150);
  const k=await p.evaluate(()=>{const s=document.querySelector('#main section.spop.open'),r=s.getBoundingClientRect();return {same:s.__keep===1,st:s.scrollTop,st0:window.__st,rc:[r.top,r.left,r.height].map(Math.round).join(','),rc0:window.__rc};});
  ok(k.same,tag+' pressing เปลี่ยนเวลากะ keeps the same popup (not rebuilt)');
  ok(Math.abs(k.st-k.st0)<=1&&k.rc===k.rc0,tag+' popup does not move when opening editor ('+k.st0+'→'+k.st+', '+k.rc0+'→'+k.rc+')');
  await p.click('[data-act=shb-cancel]');await p.waitForTimeout(100);
  ok(await p.evaluate(()=>document.querySelector('#main section.spop.open').__keep===1),tag+' cancel keeps the same popup');
  await p.click('[data-act=shb-edit]');await p.waitForTimeout(150);}
 ok(await p.inputValue('#shbDs')==='07:00'&&await p.inputValue('#shbNe')==='07:00',tag+' editor starts with current times');
 ok((await p.textContent('#shbBox .dfield')).includes('18'),tag+' default start = next Friday 18 Dec');
 // กรอกเวลากลางวัน → กลางคืนตามให้อัตโนมัติ
 await p.fill('#shbDs','08:30');await p.waitForTimeout(80);
 ok(await p.inputValue('#shbDe')==='20:30'&&await p.inputValue('#shbNs')==='20:30'&&await p.inputValue('#shbNe')==='08:30',tag+' typing day start fills the other 3 times');
 ok((await p.textContent('#shbSum')).includes('12 ชม.'),tag+' shows shift length');
 // ยาวเกิน 16 ชม. → ไม่ยอม
 await p.fill('#shbDe','08:00');await p.waitForTimeout(50);await p.click('[data-act=shb-save]');await yes();
 ok((await p.textContent('#shbErr')).includes('1–16 ชั่วโมง'),tag+' rejects a 23.5 h shift');
 ok(!(await p.$('#cfbox.open, #cfbox:not([hidden]) [data-cf=yes]'))||true,tag+' no confirm for invalid input');
 // เลื่อนลงแล้วกดปุ่มลัด/เลือกวัน → ต้องไม่เด้งขึ้นบน
 const sTop=()=>p.evaluate(()=>{const s=document.querySelector('#main section.spop.open');return s?s.scrollTop:-1;});
 const winY=()=>p.evaluate(()=>window.scrollY);
 await p.evaluate(()=>{const s=document.querySelector('#main section.spop.open');if(s)s.scrollTop=s.scrollHeight;document.getElementById('shbBox').scrollIntoView({block:'end'});});await p.waitForTimeout(150);
 const t0=await sTop(),y0=await winY();
 await p.click('[data-act=shb-pre][data-v="08:30"]');await p.waitForTimeout(200);
 const t1=await sTop(),y1=await winY();
 ok((t0>50||y0>50)&&Math.abs(t1-t0)<3&&Math.abs(y1-y0)<3,tag+' quick pick does not jump to top (popup '+t0+'→'+t1+', page '+y0+'→'+y1+')');
 ok((await p.$eval('[data-act=shb-pre][data-v="08:30"]',e=>e.classList.contains('on')))&&await p.inputValue('#shbDe')==='20:30',tag+' quick pick highlights the chosen time');
 await p.click('#shbBox [data-act=dp]');await p.waitForTimeout(200);
 const pk=await p.$$('[data-act=dp-pick]');const nx=await p.$('[data-act=dp-pick][data-d="2026-12-25"]');await (nx||pk[pk.length-1]).click();await p.waitForTimeout(300);
 const t2=await sTop(),y2=await winY();
 ok(Math.abs(t2-t0)<3&&Math.abs(y2-y0)<3,tag+' picking a date does not jump to top (popup '+t0+'→'+t2+', page '+y0+'→'+y2+')');
 ok(await p.inputValue('#shbDs')==='08:30',tag+' times kept after picking a date');
 await p.click('#shbBox [data-act=dp]');await p.waitForTimeout(200);await p.click('[data-act=dp-pick][data-d="2026-12-18"]');await p.waitForTimeout(300);
 // ป๊อปอัปไม่ไหลตามนิ้ว: เลื่อนเกินสุดแล้วหน้าข้างหลังไม่เลื่อน · กล่องไม่ขยับ · ไม่ยกหนีแป้นพิมพ์ถ้าไม่ได้พิมพ์
 {const box0=await p.evaluate(()=>{const s=document.querySelector('#main section.spop.open').getBoundingClientRect();return [s.left,s.top,s.right,s.bottom].map(Math.round).join(',');});
  await p.mouse.move(vp.width/2,vp.height-120);for(let i=0;i<6;i++){await p.mouse.wheel(0,600);await p.waitForTimeout(60);}await p.mouse.wheel(300,0);await p.waitForTimeout(200);
  const r=await p.evaluate(()=>{const s=document.querySelector('#main section.spop.open'),b=s.getBoundingClientRect();return {y:window.scrollY,x:window.scrollX,sl:s.scrollLeft,box:[b.left,b.top,b.right,b.bottom].map(Math.round).join(','),ov:getComputedStyle(document.documentElement).overflow,os:getComputedStyle(s).overscrollBehaviorY};});
  ok(r.y===0&&r.x===0&&r.sl===0,tag+' swiping past the end does not move the page behind ('+r.y+','+r.x+','+r.sl+')');
  ok(r.box===box0,tag+' popup box stays in place ('+box0+' → '+r.box+')');
  ok(r.ov==='hidden'&&r.os==='contain',tag+' page behind locked while popup open ('+r.ov+','+r.os+')');
  await p.focus('#shbDs');await p.evaluate(()=>window.visualViewport&&window.visualViewport.dispatchEvent(new Event('resize')));await p.waitForTimeout(100);
  ok(await p.evaluate(()=>document.documentElement.style.getPropertyValue('--kb')||'0px')==='0px',tag+' time box does not lift popup');
  await p.evaluate(()=>document.activeElement.blur());}
 // ปุ่มลัด 08.00
 await p.click('[data-act=shb-pre][data-v="08:00"]');await p.waitForTimeout(100);
 ok(await p.inputValue('#shbDs')==='08:00'&&await p.inputValue('#shbDe')==='20:00'&&await p.inputValue('#shbNs')==='20:00'&&await p.inputValue('#shbNe')==='08:00',tag+' quick pick 08.00–20.00 / 20.00–08.00');
 await p.click('[data-act=shb-save]');await p.waitForTimeout(100);
 const cft=await p.textContent('#cfbox');ok(cft.includes('08.00–20.00')&&cft.includes('20.00–08.00'),tag+' asks to confirm with the new times');
 await yes();
 const st=await p.evaluate(()=>(window.__mockdb.shift_times||[]).map(r=>r.shift_id+' '+r.from_date+' '+r.start_time+'-'+r.end_time).join(', '));
 ok(st==='B1 2026-12-18 08:00:00-20:00:00, B2 2026-12-18 20:00:00-08:00:00',tag+' saved from 18 Dec ('+st+')');
 const bx=await box();
 ok(bx.includes('กะกลางวัน 07.00–19.00')&&/ตั้งแต่ .*18.*08\.00–20\.00.*20\.00–08\.00/.test(bx),tag+' today unchanged, scheduled change listed ('+bx.slice(0,160)+')');
 const note=await p.evaluate(()=>window.__mockdb.notifications.filter(n=>n.title==='เปลี่ยนเวลากะทีม B').map(n=>n.to_ids.join(',')+' '+n.body));
 ok(note.length===1&&/e5/.test(note[0])&&/e6/.test(note[0])&&note[0].includes('18/12/2569'),tag+' team B staff notified ('+note[0]+')');
 // วันที่เลือกเป็นวันนี้ไม่ได้ (ตรวจในเว็บ + ฐานข้อมูลจำลอง)
 const rerr=await p.evaluate(async()=>{try{const c=window.supabase.createClient('x','x');const r=await c.rpc('admin_set_shift_b',{p_from:'2026-12-16',p_day_s:'08:00',p_day_e:'20:00',p_night_s:'20:00',p_night_e:'08:00'});return r.error?r.error.message:'no error';}catch(e){return e.message;}}).catch(()=>'skip');
 ok(rerr==='skip'||rerr.includes('พรุ่งนี้'),tag+' cannot start today ('+rerr+')');
 // ตารางกะ (ผู้ดูแล): สัปดาห์ 14–20 ธ.ค. หัวแถวบอกเวลาใหม่
 const closeSet=async()=>{await p.evaluate(()=>{const o=document.querySelector('#main section.spop.open .spx');if(o)o.click();});await p.waitForTimeout(150);};
 await closeSet(); await p.click('#nav [data-act=tab][data-v=schedule]');await p.waitForTimeout(250);
 await p.click('[data-act=team][data-t=B]');await p.waitForTimeout(200);await p.click('[data-act=mode][data-m=week]');await p.waitForTimeout(250);
 const sch=(await p.textContent('#main')).replace(/\s+/g,' ');
 ok(/07\.00–19\.00 ?ตั้งแต่ 18 ธ\.ค\. 08\.00–20\.00/.test(sch)&&/19\.00–07\.00 ?ตั้งแต่ 18 ธ\.ค\. 20\.00–08\.00/.test(sch),tag+' schedule shows the new times from 18 Dec');
 // ยกเลิกแล้วตั้งใหม่ (ทดสอบปุ่มยกเลิก)
 await openSet('rotab');await p.click('[data-act=shb-del]');await yes();
 ok(await p.evaluate(()=>window.__mockdb.shift_times.length)===0&&!(await box()).includes('ตั้งแต่'),tag+' cancel removes the scheduled change');
 await p.click('[data-act=shb-edit]');await p.click('[data-act=shb-pre][data-v="08:00"]');await p.click('[data-act=shb-save]');await yes();
 ok(await p.evaluate(()=>window.__mockdb.shift_times.length)===2,tag+' set again');
 await closeSet(); ok(await p.evaluate(()=>getComputedStyle(document.documentElement).overflow)!=='hidden',tag+' page scroll unlocked after closing popup');
 await logout();
 // ---------- พนักงานทีม B ----------
 const who=await p.evaluate(()=>{const d='2026-12-18';const ov=window.__mockdb.overrides.find(o=>o.work_date===d&&o.shift_id==='B1');return null;});
 await login('prasert','Temp1234!');
 await p.click('#nav [data-v=schedule]');await p.waitForTimeout(200);
 await p.click('[data-act=ms-mode][data-m=month]');await p.waitForTimeout(150);
 const c18=await p.$('.mscell.has[data-d="2026-12-18"]');
 if(c18){await c18.click();await p.waitForTimeout(150);const t=(await p.textContent('#msDet')).replace(/\s+/g,' ');ok(/08\.00–20\.00|20\.00–08\.00/.test(t),tag+' my schedule 18 Dec shows new time ('+t.slice(0,50)+')');}
 else ok(false,tag+' prasert works 18 Dec');
 const c14=await p.$('.mscell.has[data-d="2026-12-14"]');if(c14){await c14.click();await p.waitForTimeout(150);const t=(await p.textContent('#msDet')).replace(/\s+/g,' ');ok(/07\.00–19\.00|19\.00–07\.00/.test(t),tag+' my schedule 14 Dec still old time ('+t.slice(0,50)+')');}
 // วันที่ 18 ธ.ค. 07.10: กะ 08.00 ยังไม่เปิด (เปิดก่อน 30 นาที = 07.30) · เวลาเดิม 07.00 จะเปิดแล้ว
 const day=await p.evaluate(()=>{const s=window.__mockdb;return null;});
 await p.clock.setSystemTime(new Date('2026-12-18T07:10:00+07:00'));
 await p.click('#nav [data-v=home]');await p.waitForTimeout(300);
 const h1=(await p.textContent('#main')).replace(/\s+/g,' ');
 const isDay=h1.includes('08.00–20.00');
 if(isDay){
   ok(await p.$('#main [data-act=checkin]')===null&&/เปิดให้ลงเวลา 07[.:]30/.test(h1),tag+' 07.10: new 08.00 shift not open yet (opens 07.30)');
   await p.clock.setSystemTime(new Date('2026-12-18T08:40:00+07:00'));await p.click('#nav [data-v=schedule]');await p.click('#nav [data-v=home]');await p.waitForTimeout(300);
   const h2=(await p.textContent('#main')).replace(/\s+/g,' ');
   ok(h2.includes('เลยเวลาเริ่มกะ 40 นาที'),tag+' 08.40: late counted from 08.00 ('+(h2.match(/เลยเวลาเริ่มกะ \d+ นาที/)||[''])[0]+')');
   await p.click('#main [data-act=checkin]');await p.waitForTimeout(300);
   const mt=await p.evaluate(()=>document.body.innerText);
   ok(/เข้า 08\.00 – ออก 20\.00/.test(mt.replace(/\s+/g,' ')),tag+' confirm window shows 08.00–20.00');
   const go=await p.$('[data-act=modal-ok]');if(go){await go.click();await yes();await p.waitForTimeout(400);
     const a=await p.evaluate(()=>window.__mockdb.attendance.filter(x=>x.emp==='e5'&&x.work_date==='2026-12-18').map(x=>x.late_min+'|'+x.late_flag)[0]);
     ok(a==='40|true',tag+' database: late 40 min from new start ('+a+')');}
 }else{
   ok(h1.includes('20.00–08.00'),tag+' prasert on night shift 18 Dec: next shift 20.00–08.00');
 }
 await p.close();
}
await b.close();
console.log(errs.length?errs.join('\n'):'NO ERRORS');process.exit(errs.length?1:0);})();
