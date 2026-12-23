// 8 ธ.ค. 2569: สรุปการเข้างานประจำวัน (ผู้ดูแล)
// เด้งวันละครั้งหลังระบบส่ง (sum_sent = วันนี้) · แยกทีม A / B · เลื่อนดูวันก่อน · กดแจ้งเตือนเปิดได้ · ตั้งค่าใน Admin tool › กฎ · พนักงานไม่เห็น
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
async function open(demo,w){const ctx=await b.newContext({viewport:{width:w||1100,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  if(demo)await p.addInitScript(()=>{window.__dsumDemo=1;});
  await p.clock.install({time:new Date('2026-12-09T09:00:00+07:00')}); // พุธ → เมื่อวาน = อังคาร 8 ธ.ค. (ทีม A ทำงาน)
  await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(300);return {ctx,p};}
const login=async(p,u,pw)=>{await p.fill('#lu',u);await p.fill('#lp',pw);await p.click('#lbtn');await p.waitForTimeout(1400);};
const yes=async p=>{await p.waitForTimeout(80);const y=await p.$('#cfbox [data-cf=yes]');if(y)await y.click();await p.waitForTimeout(300);};
const box=p=>p.$eval('#dsumbox',e=>e.innerText).catch(()=>'');
const isOpen=p=>p.$('#dsumbox .overlay').then(x=>!!x);
// 1) ผู้ดูแลเข้าสู่ระบบหลังระบบส่งสรุปแล้ว → หน้าต่างเด้ง
let {ctx,p}=await open(true);
await login(p,'admin','Admin@2026');
ok(await isOpen(p),'admin: summary pops up after login');
let t=await box(p);
ok(t.includes('สรุปการเข้างาน')&&t.includes('เมื่อวาน'),'title + "yesterday"');
ok((await p.$$('#dsumbox .dsteam')).length===2&&t.includes('ทีม A')&&t.includes('ทีม B'),'split into Team A / Team B');
const rows=await p.$$eval('#dsumbox .dsrow',e=>e.map(x=>x.className));
ok(rows.length>0,'Team A rows listed ('+rows.length+')');
const a=await p.evaluate(()=>{const db=window.__mockdb,ab=id=>{const e=db.profiles.find(x=>x.id===id);return e&&(e.team==='A'||e.team==='B');};return db.attendance.filter(x=>x.work_date==='2026-12-08'&&ab(x.emp));}); // Operation ที่มาทำแทนไม่นับ
const late=a.filter(x=>x.late_flag).length;
ok((await p.$$('#dsumbox .dsrow.k-late')).length===late,'late count matches data ('+late+')');
ok((await p.$$('#dsumbox .dsrow.k-ok')).length===a.length-late,'on-time count matches data ('+(a.length-late)+')');
ok(await p.$('#dsumbox [data-act=dsum-next][disabled]')!==null,'cannot go past yesterday');
await p.click('#dsumbox [data-act=dsum-prev]');await p.waitForTimeout(250);
t=await box(p);
ok(!t.includes('เมื่อวาน')&&t.includes('7')&&t.includes('ทีมนี้หยุด'),'previous day (7 Dec holiday) → Team A day off');
ok(await p.evaluate(()=>document.querySelector('#dsumbox .modal').scrollWidth<=document.querySelector('#dsumbox .modal').clientWidth+1),'no sideways scroll in window');
await p.click('#dsumbox [data-act=dsum-ok]');await p.waitForTimeout(150);
ok(!(await isOpen(p)),'"Got it" closes');
// วันละครั้ง: กลับมาใหม่ไม่เด้งซ้ำ
await p.reload();await p.waitForTimeout(600);if(await p.$('#lu'))await login(p,'admin','Admin@2026');await p.waitForTimeout(600);
ok(!(await isOpen(p)),'reopen same day → no second popup');
// กดแจ้งเตือนสรุปในกระดิ่ง → เปิดหน้าต่าง
await p.click('[data-act=bell]');await p.waitForTimeout(200);
const nb=await p.$$eval('.bellwrap .note, .bellwrap li, .bellwrap [data-act]',e=>e.map(x=>x.innerText).filter(x=>x.includes('สรุปการเข้างานเมื่อวาน')).length).catch(()=>0);
ok(nb>0,'bell has the summary notification');
const nt=await p.$('.bellwrap :text("สรุปการเข้างานเมื่อวาน")');
if(nt){await nt.click();await p.waitForTimeout(400);}
ok(await isOpen(p)&&(await box(p)).includes('เมื่อวาน'),'clicking it opens yesterday\'s summary');
await p.keyboard.press('Escape');await p.waitForTimeout(150);
ok(!(await isOpen(p)),'Escape closes');
// Admin tool › กฎ › สรุปประจำวัน
await p.click('#nav [data-v=profile]');await p.click('#main .admtool');await p.waitForTimeout(250);
await p.click('[data-set-tab=rule]');await p.waitForTimeout(80);
ok(JSON.stringify(await p.$$eval('#main .stile:not([hidden])',e=>e.map(x=>x.dataset.tile)))==='["rules","zone","rem","dsum"]','rules tab has the daily summary tile');
await p.click('[data-set-open=dsum]');await p.waitForTimeout(150);
t=await p.textContent('#dsumCard');
ok(t.includes('ส่งของวันนี้แล้ว')&&await p.$('#dsumCard [data-act=dsum-sw][aria-checked=true]')!==null&&(await p.inputValue('#dsumTime'))==='09:00','card: on, 09:00, sent today');
await p.fill('#dsumTime','07:30');await p.dispatchEvent('#dsumTime','change');
await p.click('#dsumCard [data-act=dsum-save]');
ok((await p.textContent('#cfbox')).includes('07:30'),'asks to confirm before saving');
await yes(p);await p.waitForTimeout(300);
let calls=await p.evaluate(()=>window.__calls.filter(c=>c[0]==='rpc'&&c[1]==='admin_set_summary').map(c=>c[2]));
ok(calls.length===1&&calls[0].p_on===true&&calls[0].p_time==='07:30','saved time 07:30');
ok(await p.evaluate(()=>window.__mockdb.settings[0].sum_time)==='07:30:00','setting stored');
await p.click('#dsumCard [data-act=dsum-sw]');await p.waitForTimeout(80);
await p.click('#dsumCard [data-act=dsum-save]');await yes(p);await p.waitForTimeout(300);
calls=await p.evaluate(()=>window.__calls.filter(c=>c[0]==='rpc'&&c[1]==='admin_set_summary').map(c=>c[2]));
ok(calls.length===2&&calls[1].p_on===false,'turned off');
ok((await p.textContent('#dsumCard')).includes('ปิดอยู่'),'card shows off');
await p.click('#dsumCard [data-act=dsum-view]');await p.waitForTimeout(300);
ok(await isOpen(p),'"View yesterday" opens the summary even when off');
await p.click('#dsumbox [data-act=dsum-close]');await ctx.close();
// 2) ระบบยังไม่ส่ง (ก่อนเวลา) → ไม่เด้ง
({ctx,p}=await open(false));
await login(p,'admin','Admin@2026');
ok(!(await isOpen(p)),'not sent yet → no popup');
await ctx.close();
// 3) พนักงาน: ไม่เด้ง และขอข้อมูลสรุปไม่ได้
({ctx,p}=await open(true,390));
await login(p,'malee','Temp1234!');
ok(!(await isOpen(p)),'staff: no popup');
const r=await p.evaluate(()=>window.supabase.createClient().rpc('daily_summary',{p_date:'2026-12-08'}));
ok(!!r.error,'staff cannot read the summary');
await ctx.close();
// 4) มือถือ 390px: หน้าต่างพอดีจอ
({ctx,p}=await open(true,390));
await login(p,'admin','Admin@2026');
ok(await isOpen(p),'mobile: popup');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390&&document.querySelector('#dsumbox .modal').scrollWidth<=document.querySelector('#dsumbox .modal').clientWidth+1),'mobile: fits 390px');
await p.screenshot({path:S+'tests/dsum_mobile.png'});
await ctx.close();
await b.close();
console.log(errs.length?errs.join('\n'):'NO ERRORS');process.exit(errs.length?1:0);})();
