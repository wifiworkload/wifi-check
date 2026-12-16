const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
(async()=>{const b=await chromium.launch();const errs=[];
for(const vp of [{width:1280,height:900},{width:390,height:844}]){
const tag=vp.width>500?'d':'m';const p=await b.newPage({viewport:vp});
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|Failed to load/.test(m.text()))errs.push(m.text());});
// ล็อกนาฬิกาเป็นวันจันทร์ 21 ธ.ค. 2569 07:00 (ก่อนกะแรกของทีม A ยังไม่มีบันทึกของวันนั้น) — เดิมล้มเสาร์–อาทิตย์/เมื่อวันนั้นมีบันทึกแล้ว
await p.clock.install({time:new Date('2026-12-21T07:00:00+07:00')});
await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(500);
await p.fill('#lu','admin');await p.fill('#lp','Admin@2026');await p.click('#lbtn');await p.waitForTimeout(700);
if(await p.$('#dsumbox .overlay'))await p.keyboard.press('Escape');
await p.click('#nav [data-act=tab][data-v=profile]');await p.click('#main [data-act=tab][data-v=settings]');await p.click('#main [data-set-open=sim]');await p.waitForTimeout(200);
const chk=(c,m)=>{if(!c)errs.push('FAIL: '+tag+' '+m);};
const res=async()=>(await p.$$eval('.simres',e=>e.map(x=>x.innerText.replace(/\s+/g,' ')).join(' || ')));
console.log(tag,'emp',await p.$eval('#simEmp',e=>e.selectedOptions[0].text),'| shift',await p.$eval('#simShift',e=>e.selectedOptions[0].text));
const expIn=[/ยังไม่ถึงเวลาเปิด/,/✓ เข้างานสำเร็จ เวลา 08:00/,/✓ เข้างานสำเร็จ เวลา 08:30/,/✓ เข้างานสำเร็จ เวลา 09:00 น\. · ตรงเวลา/,/เข้างานสำเร็จ เวลา 09:15 น\. · สาย 45 นาที/,/กะนี้สิ้นสุดแล้ว/];
for(const i of [0,1,2,3,4,5]){await p.click('[data-act=sim-set][data-k=tin] >> nth='+i);await p.click('[data-act=sim-in]');await p.waitForTimeout(80);const r=await res();console.log(tag,' in preset',i,'->',r);chk(expIn[i].test(r),'in preset '+i+' expected '+expIn[i]);}
await p.click('[data-act=sim-set][data-k=tin] >> nth=4');await p.click('[data-act=sim-in]');
const expOut=[/ออกงานสำเร็จ เวลา 17:00 น\. · ออกก่อน 30 นาที/,/✓ ออกงานสำเร็จ เวลา 17:30/,/✓ ออกงานสำเร็จ เวลา 17:45/];
for(const i of [0,1,2]){await p.click('[data-act=sim-set][data-k=tout] >> nth='+i);await p.click('[data-act=sim-out]');await p.waitForTimeout(80);const r=(await res()).split(' || ')[1]||'';console.log(tag,' out preset',i,'->',r);chk(expOut[i].test(r),'out preset '+i+' expected '+expOut[i]);}
if(tag==='d')await p.screenshot({path:S+'sim_d.png',fullPage:true});else await p.screenshot({path:S+'sim_m.png',fullPage:true});
// wrong person
await p.selectOption('#simShift','B1');await p.waitForTimeout(100);await p.click('[data-act=sim-in]');await p.waitForTimeout(80);{const r=await res();console.log(tag,'wrong shift ->',r);chk(/คุณไม่ได้อยู่ในกะนี้/.test(r),'wrong shift refused');}
// custom datetime
await p.selectOption('#simEmp',{index:2});await p.waitForTimeout(100);console.log(tag,'emp2 shift auto',await p.$eval('#simShift',e=>e.selectedOptions[0].text));
await p.fill('#simIn','2026-11-10T09:05');await p.dispatchEvent('#simIn','change');await p.click('[data-act=sim-in]');await p.waitForTimeout(80);console.log(tag,'custom ->',await res());
const nRows=await p.$$eval('table tbody tr',e=>e.length);console.log(tag,'log rows',nRows);chk(nRows===12,'log has 12 rows');
await p.click('[data-act=tab][data-v=today]');await p.click('#nav [data-act=tab][data-v=profile]');await p.click('#main [data-act=tab][data-v=settings]');await p.click('#main [data-set-open=sim]');{const n2=await p.$$eval('table tbody tr',e=>e.length);console.log(tag,'log kept across tabs',n2);chk(n2===nRows,'log kept across tabs');}
await p.close();}
console.log(errs.length?errs.join('\n'):'NO ERRORS');await b.close();})();
