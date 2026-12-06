// 6 ธ.ค. 2569: ชั่วโมงทำงานนับเฉพาะเวลาในกะ · มาก่อน/ออกหลังไม่นับ · มาสาย/ออกก่อนหักออก
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
const p=await (await b.newContext({viewport:{width:1100,height:900}})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-06T10:00:00+07:00')});
await p.goto('file://'+S+'preview_hook.html');await p.waitForTimeout(300);
await p.fill('#lu','admin');await p.fill('#lp','Admin@2026');await p.click('#lbtn');await p.waitForTimeout(900);
const h=(sh,d,i,o)=>p.evaluate(([sh,d,i,o])=>Math.round(__t.wms({shift:sh,date:d,in:Date.parse(i+'+07:00'),out:Date.parse(o+'+07:00')})/36e3)/100,[sh,d,i,o]);
ok(await h('B1','2026-12-05','2026-12-05T06:40:00','2026-12-05T19:08:00')===12,'early in + late out = full 12 h (not 12.47)');
ok(await h('B1','2026-12-05','2026-12-05T07:20:00','2026-12-05T19:00:00')===11.67,'20 min late is deducted');
ok(await h('B1','2026-12-05','2026-12-05T06:55:00','2026-12-05T18:00:00')===11,'leaving 1 h early is deducted');
ok(await h('B2','2026-12-05','2026-12-05T18:50:00','2026-12-06T07:30:00')===12,'overnight shift clipped to 19.00–07.00');
ok(await h('B1','2026-12-05','2026-12-05T19:30:00','2026-12-05T20:00:00')===0,'entirely outside the shift = 0');
// ตัวเลขในหน้าจอใช้กฎเดียวกัน: รวมชั่วโมงในสถิติ = ผลรวม workMs ของทุกบันทึกที่ออกงานแล้ว
const raw=await p.evaluate(()=>{const A=__t.st().attendance.filter(a=>a.out);return {n:A.length,raw:A.reduce((s,a)=>s+(a.out-a.in),0)/36e5,work:A.reduce((s,a)=>s+__t.wms(a),0)/36e5};});
ok(raw.n>0&&raw.work<raw.raw,'mock data: in-shift hours ('+raw.work.toFixed(1)+') less than raw clock time ('+raw.raw.toFixed(1)+')');
await b.close();console.log(errs.length?errs.join('\n'):'NO ERRORS');process.exit(errs.length?1:0);})();
