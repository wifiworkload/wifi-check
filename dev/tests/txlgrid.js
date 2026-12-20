// ส่งออกตารางกะแบบตาราง A/B/C/D: ไฟล์เดียว 2 ชีต (Team A / Team B) ตัวอักษรตรงกับไฟล์ส่งออกแบบเดิมทุกช่อง
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';const {execFileSync}=require('child_process');
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
const ctx=await b.newContext({viewport:{width:1100,height:900},acceptDownloads:true});const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-16T10:00:00+07:00')});
await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(300);
await p.evaluate(()=>{window.__mockdb.rota_b[0].start_date='2026-12-04';});// รอบทีม B เริ่ม 4 ธ.ค. → สลับกลางวัน–กลางคืน 18 ธ.ค.
await p.fill('#lu','admin');await p.fill('#lp','Admin@2026');await p.click('#lbtn');await p.waitForTimeout(800);

await p.click('#nav [data-v=profile]');await p.waitForTimeout(200);
await p.click('#main .admtool');await p.waitForTimeout(250);
await p.click('[data-set-open=export]');await p.waitForTimeout(200);
ok(await p.$('#main section.spop.open [data-act=xl-grid]')!==null,'export card has the A/B/C/D button');
const [d1]=await Promise.all([p.waitForEvent('download'),p.click('#main section.spop.open [data-act=xl-grid]')]);
ok(/^WiFi-Check_schedule-ABCD_2026-12-14_to_2027-01-10\.xlsx$/.test(d1.suggestedFilename()),'file name ('+d1.suggestedFilename()+')');
const [d2]=await Promise.all([p.waitForEvent('download'),p.click('#main section.spop.open [data-act=xl-sched]')]);
const os=require('os'),pa=require('path'),f1=pa.join(os.tmpdir(),'txg_grid.xlsx'),f2=pa.join(os.tmpdir(),'txg_old.xlsx');await d1.saveAs(f1);await d2.saveAs(f2);
const r=JSON.parse(execFileSync('python3',[S+'tests/txlgrid_check.py',f1,f2]).toString());
ok(JSON.stringify(r.sheets)==='["Team A","Team B"]','one file, two sheets: Team A, Team B');
ok(r['Team A'].head.slice(0,7).join('|')==='DAY|Date|10.00 - 19.00|18.00 - 03.00|23.30 - 08.30|08.30-17.30 , 19.00 - 04.00|Remark','Team A headers: '+r['Team A'].head.join('|'));
ok(r['Team B'].head.slice(0,5).join('|')==='DAY|Date|07.00 - 19.00|19.00 - 07.00|Remark','Team B headers: '+r['Team B'].head.join('|'));
ok(Object.values(r['Team A'].legend).join('')==='ABCD'&&Object.keys(r['Team A'].legend).length===4,'Team A legend A–D = '+JSON.stringify(r['Team A'].legend));
ok(Object.values(r['Team B'].legend).join('')==='AB','Team B legend A–B = '+JSON.stringify(r['Team B'].legend));
ok(r['Team A'].rows===28&&r['Team B'].rows===28,'one row per day (28)');
ok(r['Team A'].hr===9&&r['Team A'].freeze==='A10'&&r['Team B'].freeze==='A'+(r['Team B'].hr+1),'leave summary on top, legend + header rows frozen (A '+r['Team A'].freeze+', B '+r['Team B'].freeze+')');
ok(r['Team A'].checked>=70&&r['Team B'].checked>=20,'checked '+r['Team A'].checked+' + '+r['Team B'].checked+' shift cells against the normal export');
ok(r['Team A'].gray>=30,'weekend cells grey ('+r['Team A'].gray+')');
const b1=r['Team B'].b1.filter(Boolean);ok(b1.includes('A')&&b1.includes('B'),'Team B swaps day/night every 2 weeks (07.00 column: '+[...new Set(b1)].join(',')+')');
ok(Object.values(r['Team A'].summary).some(x=>x&&x[4]>0),'leave summary at the top: '+JSON.stringify(r['Team A'].summary));
ok(r.err.length===0,'every letter matches who works'+(r.err.length?': '+r.err.slice(0,5).join(' / '):''));
console.log(errs.length?errs.join('\n'):'NO ERRORS');await b.close();process.exit(errs.length?1:0);})();
