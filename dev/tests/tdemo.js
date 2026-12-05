// 5 ธ.ค. 2569: Mode DEMO (Admin tool › ทดสอบ) · "ไม่มีคนทำแทน" ตอนอนุมัติลา/แก้กะ · Operation ที่มาทำแทนไม่ต้องลงเวลา · ตัวเลขบนไอคอนแอป
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
const ctx=await b.newContext({viewport:{width:1100,height:900}});const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__badge=[];navigator.setAppBadge=function(n){window.__badge.push(n);return Promise.resolve();};navigator.clearAppBadge=function(){window.__badge.push(0);return Promise.resolve();};});
await p.clock.install({time:new Date('2026-12-01T10:00:00+07:00')});
await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(300);
const yes=async()=>{await p.waitForTimeout(80);const y=await p.$('#cfbox [data-cf=yes]');if(y)await y.click();await p.waitForTimeout(250);};
const calls=n=>p.evaluate(n=>window.__calls.filter(c=>c[0]==='rpc'&&c[1]===n).map(c=>c[2]),n);
const vis=sel=>p.$eval(sel,e=>!!(e.offsetWidth||e.offsetHeight)).catch(()=>false);
// Operation มาทำแทนกะ 08.30 วันนี้ (ไม่มีบันทึกเวลา) → "ไม่ต้องลงเวลา" ไม่นับว่าขาด
await p.evaluate(()=>{const db=window.__mockdb;db.overrides=db.overrides.filter(o=>!(o.work_date==='2026-12-01'&&o.shift_id==='A1'));db.overrides.push({work_date:'2026-12-01',shift_id:'A1',cover:'e7',note:'',kind:'',leave_id:null,set_by:'e0',set_at:new Date().toISOString()});db.attendance=db.attendance.filter(a=>!(a.work_date==='2026-12-01'&&a.shift_id==='A1'));});
await p.fill('#lu','admin');await p.fill('#lp','Admin@2026');await p.click('#lbtn');await p.waitForTimeout(900);
const tv=await p.textContent('#main');
ok(tv.includes('ไม่ต้องลงเวลา')&&tv.includes('อนันต์'),'today: Operation cover shows "no check-in needed"');
// ตัวเลขบนไอคอนแอป = แจ้งเตือนที่ยังไม่อ่าน
const unread=await p.evaluate(()=>{const b=document.querySelector('.bellwrap .badge');return b?parseInt(b.textContent,10):0;});
let bd=await p.evaluate(()=>window.__badge);
ok(bd.length>0&&bd[bd.length-1]===unread,'app badge = unread count ('+bd[bd.length-1]+' / '+unread+')');
await p.click('[data-act=bell]');await p.waitForTimeout(150);
ok(await p.$('[data-act=bell-badge][aria-checked=true]')!==null&&(await p.textContent('.bellwrap')).includes('แม้ปิดแอป'),'bell: badge switch (on) + device push (even when closed)');
await p.click('[data-act=bell-badge]');await p.waitForTimeout(500);
bd=await p.evaluate(()=>window.__badge);
ok(bd[bd.length-1]===0&&await p.$('[data-act=bell-badge][aria-checked=false]')!==null,'badge off → icon number cleared');
ok(await p.evaluate(()=>{const e=window.__mockdb.profiles.find(x=>x.id==='e0');return e.prefs&&e.prefs.badge===false;}),'badge choice saved per account (prefs.badge)');
await p.click('[data-act=bell-badge]');await p.waitForTimeout(400);
bd=await p.evaluate(()=>window.__badge);ok(bd[bd.length-1]===unread,'badge back on');
await p.click('[data-act=bell-push]');await p.waitForTimeout(300);
ok((await calls('set_push_sub')).length===0,'preview: no real push subscription (falls back)');
await p.click('[data-act=bell]');await p.waitForTimeout(100);
// Mode DEMO
await p.click('#nav [data-v=profile]');await p.click('#main .admtool');await p.waitForTimeout(250);
await p.click('[data-set-tab=test]');await p.waitForTimeout(80);
ok(JSON.stringify(await p.$$eval('#main .stile:not([hidden])',e=>e.map(x=>x.dataset.tile)))==='["sim","geot","demo","clr"]','test tab has Mode DEMO');
await p.click('[data-set-open=demo]');await p.waitForTimeout(150);
let t=await p.textContent('#demoCard');
ok(t.includes('ปิดอยู่')&&await p.$('#demoCard [data-act=demo-sw][aria-checked=false]')!==null,'DEMO off by default');
ok(await p.$('.demopill')===null,'no DEMO pill when off');
await p.click('[data-act=demo-sw]');await p.waitForTimeout(100);
ok(await p.$('#demoCard [data-act=demo-sw][aria-checked=true]')!==null,'switch on (not saved yet)');
ok(await p.evaluate(()=>!window.__mockdb.settings[0].demo_on),'not saved before pressing save');
await p.click('[data-act=demo-save]');await p.waitForTimeout(120);
ok((await p.textContent('#cfbox')).includes('1 ธ.ค.')&&(await p.textContent('#cfbox')).includes('31 ธ.ค.'),'confirm asks with period (1–31 Dec)');
await yes();
let c=await calls('admin_set_demo');
ok(c.length===1&&c[0].p_on===true&&c[0].p_from==='2026-12-01'&&c[0].p_to==='2026-12-31','saved: on, 1–31 Dec');
ok((await p.textContent('#demoCard')).includes('กำลังทำงาน')&&await vis('.demopill'),'status running + DEMO pill in top bar');
// เลือกช่วงเอง
await p.click('#demoCard [data-act=dp][data-id=demoTo]');await p.waitForTimeout(100);await p.click('[data-act=dp-pick][data-d="2026-12-20"]');await p.waitForTimeout(150);
await p.click('[data-act=demo-save]');await yes();
c=await calls('admin_set_demo');ok(c.length===2&&c[1].p_to==='2026-12-20'&&await p.evaluate(()=>window.__mockdb.settings[0].demo_to==='2026-12-20'),'custom end date saved (20 Dec)');
// ข้อมูลที่ DEMO สร้าง → ล้างได้ (ข้อมูลจริงไม่หาย)
const before=await p.evaluate(()=>window.__mockdb.attendance.length);
await p.evaluate(()=>{const db=window.__mockdb;db.attendance.push({id:'dm1',emp:'e2',work_date:'2026-11-30',shift_id:'A9',check_in:'2026-11-30T09:00:00+07:00',check_out:null,late_min:0,late_flag:false,early_min:0,early_flag:false,is_cover:false,demo:true});db.leaves.push({id:'dl1',emp:'e3',type:'vac',from_date:'2026-12-10',to_date:'2026-12-10',days:1,reason:'ไปเที่ยว',status:'pending',created_at:new Date().toISOString(),demo:true});});
await p.click('#main section.spop.open .spx');await p.click('[data-set-open=demo]');await p.click('[data-act=demo-sw]');await p.click('[data-act=demo-sw]');await p.waitForTimeout(100);
await p.click('[data-act=demo-save]');await yes(); // บันทึกซ้ำ → โหลดข้อมูลใหม่
ok((await p.textContent('#demoCard .demosum')).replace(/\s+/g,' ').includes('1 ลงเวลา · 1 คำขอลา'),'card counts DEMO data');
await p.click('[data-act=demo-clear]');await p.waitForTimeout(250);
ok((await p.textContent('#demoCard')).includes('ล้างข้อมูล DEMO ทั้งหมด?'),'clear asks first (with counts)');
await p.click('[data-act=demo-clear-yes]');await p.waitForTimeout(300);
ok(await p.evaluate(b=>window.__mockdb.attendance.length===b&&!window.__mockdb.leaves.some(l=>l.demo),before),'only DEMO rows removed');
// ป้าย DEMO → เปิดการ์ด
await p.click('#main section.spop.open .spx');await p.waitForTimeout(100);await p.click('#nav [data-v=today]');await p.waitForTimeout(200);
await p.click('.demopill');await p.waitForTimeout(250);
ok(await vis('#demoCard'),'DEMO pill opens the DEMO card');
await p.click('[data-act=demo-sw]');await p.click('[data-act=demo-save]');await p.waitForTimeout(100);
ok((await p.textContent('#cfbox')).includes('ปิด Mode DEMO'),'turning off asks to confirm');await yes();
ok(await p.evaluate(()=>window.__mockdb.settings[0].demo_on===false)&&await p.$('.demopill')===null,'DEMO off → pill gone');
await p.click('#main section.spop.open .spx');
// อนุมัติลา: เลือก "ไม่มีคนทำแทน"
await p.click('[data-set-tab=all]');await p.click('[data-set-open=lvq]');await p.waitForTimeout(150);
await p.click('[data-act=la-go]');await p.waitForTimeout(300);
await p.selectOption('#laEmp','e3');await p.click('[data-act=la-type][data-t=vac]');
await p.click('#laCard [data-act=dp][data-id=laFrom]');await p.waitForTimeout(100);await p.click('[data-act=dp-pick][data-d="2026-12-08"]');await p.waitForTimeout(150);
await p.fill('#laReason','ทดสอบไม่มีคนทำแทน');await p.click('[data-act=la-submit]');await yes();await p.waitForTimeout(300);
const n=(await p.$$('#main select[id^=cv]')).length;
ok(n>0&&await p.$eval('#cv0',e=>[...e.options].some(o=>o.value==='none'&&o.textContent.includes('ไม่มีคนทำแทน'))),'cover select has "no cover" option');
for(let i=0;i<n;i++)await p.selectOption('#cv'+i,'none');
await p.click('[data-act=lv-approve]');await yes();await p.waitForTimeout(200);
c=await calls('approve_leave');
ok(c.length===1&&c[0].p_covers.length===n&&c[0].p_covers.every(x=>x.cover===null&&x.none===true),'approve sends cover=null, none=true');
ok(await p.evaluate(()=>window.__mockdb.overrides.some(o=>o.work_date==='2026-12-08'&&o.cover===null)),'override with no cover (day off)');
await ctx.close();await b.close();
console.log(errs.length?errs.join('\n'):'NO ERRORS');process.exit(errs.length?1:0);})();
