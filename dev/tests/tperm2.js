// สวิตช์ของผู้ดูแล: (1) อนุญาตให้พนักงานเลือกธีมเอง (ปิด = กลางวัน/กลางคืนเท่านั้น) (2) ต้องอนุญาตตำแหน่งก่อนลงเวลา
// นาฬิกาจำลอง จ. 23 พ.ย. 2569 · ข้อมูลจำลอง
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
const DAY='2026-11-23',TIMES=['06:35','08:05','08:35','09:35','10:05','17:35','18:05','23:05','23:35'];
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
async function open(u,pw,hm,prep,locAllowed){
  const opt={viewport:{width:390,height:844}};if(locAllowed){opt.permissions=['geolocation'];opt.geolocation={latitude:13.731,longitude:100.567,accuracy:20};}
  const ctx=await b.newContext(opt);const p=await ctx.newPage();p.on('pageerror',e=>errs.push(u+' '+e.message));
  await p.route('https://nominatim.openstreetmap.org/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{"address":{"road":"ถนนทดสอบ"}}'}));
  await p.clock.install({time:new Date(DAY+'T'+(hm||'10:00')+':00+07:00')});
  await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(300);
  await p.evaluate(()=>{delete window.__geoMock;});
  if(prep)await p.evaluate(prep);
  await p.fill('#lu',u);await p.fill('#lp',pw);await p.click('#lbtn');await p.waitForTimeout(800);
  if(await p.$('#dsumbox .overlay'))await p.keyboard.press('Escape');
  return {ctx,p};
}
const yes=async p=>{await p.waitForTimeout(80);const y=await p.$('#cfbox [data-cf=yes]');if(y)await y.click();await p.waitForTimeout(400);};
// ---------- ผู้ดูแล: สวิตช์ 2 อันในหน้าโปรไฟล์ ----------
{const {ctx,p}=await open('admin','Admin@2026');
 await p.click('#nav [data-act=tab][data-v=profile]');await p.waitForTimeout(200);
 const th=await p.$('[data-act=perm-set][data-k=theme]'),gs=await p.$('[data-act=perm-set][data-k=geo]');
 ok(!!th&&!!gs,'admin: two new switches on the profile page');
 ok(await th.getAttribute('aria-checked')==='false','admin: theme choice off by default');
 ok(await gs.getAttribute('aria-checked')==='true','admin: location required on by default');
 await th.click();await yes(p);await p.click('[data-act=perm-set][data-k=geo]');await yes(p);
 const st=await p.evaluate(()=>({t:window.__mockdb.settings[0].allow_theme,g:window.__mockdb.settings[0].geo_required}));
 ok(st.t===true&&st.g===false,'admin: switches save (theme on, location off)');
 // ผู้ดูแลเองยังเลือกธีมได้ทุกแบบ
 await p.click('[data-act=theme]');await p.waitForTimeout(250);ok(await p.$$eval('.thpop .thopt',e=>e.length)>=3,'admin: all themes still selectable');
 await ctx.close();}
// ---------- พนักงาน: ไม่อนุญาตเลือกธีม ----------
{const {ctx,p}=await open('malee','Temp1234!','10:00',()=>{const d=window.__mockdb,m=d.profiles.find(x=>x.username==='malee');m.prefs={theme:'glass'};});
 ok(await p.evaluate(()=>document.documentElement.getAttribute('data-theme'))==='light','staff (locked): saved Liquid Glass shown as day mode');
 await p.click('[data-act=theme]');await p.waitForTimeout(250);
 ok(await p.$$eval('.thpop .thopt',e=>e.length)===0&&!!(await p.$('.thpop .thlock')),'staff (locked): only day/night switch, with a note');
 await p.click('.thpop .daysw');await p.waitForTimeout(150);await p.click('.thpop [data-act=gear-yes]');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>document.documentElement.getAttribute('data-theme'))==='dark','staff (locked): day/night switch still works');
 await ctx.close();}
// ---------- พนักงาน: ผู้ดูแลอนุญาตแล้ว ----------
{const {ctx,p}=await open('malee','Temp1234!','10:00',()=>{const d=window.__mockdb,m=d.profiles.find(x=>x.username==='malee');m.prefs={theme:'glass'};d.settings[0].allow_theme=true;});
 ok(await p.evaluate(()=>document.documentElement.getAttribute('data-theme'))==='glass','staff (allowed): own Liquid Glass theme comes back');
 await p.click('[data-act=theme]');await p.waitForTimeout(250);
 ok(await p.$$eval('.thpop .thopt',e=>e.length)>=3,'staff (allowed): theme buttons shown');
 await ctx.close();}
// ---------- ตำแหน่ง ----------
let HM=null;
for(const hm of TIMES){const s=await open('malee','Temp1234!',hm,null,true);const can=!!(await s.p.$('#main [data-act=checkin]'));await s.ctx.close();if(can){HM=hm;break;}}
ok(!!HM,'found a check-in time for malee ('+HM+')');
// เปิด (ค่าตั้งต้น) + ไม่อนุญาตตำแหน่ง → กดยืนยันไม่ได้ (เหมือนเดิม)
{const {ctx,p}=await open('malee','Temp1234!',HM,null,false);
 await p.click('#main [data-act=checkin]');await p.waitForTimeout(1500);
 ok(await p.$eval('[data-act=modal-ok]',e=>e.disabled),'location required + not allowed: cannot confirm (as before)');
 await ctx.close();}
// ปิด + ไม่อนุญาตตำแหน่ง → ลงเวลาได้ ไม่บันทึกตำแหน่ง
{const {ctx,p}=await open('malee','Temp1234!',HM,()=>{window.__mockdb.settings[0].geo_required=false;},false);
 await p.click('#main [data-act=checkin]');await p.waitForTimeout(400);
 ok(!(await p.$eval('[data-act=modal-ok]',e=>e.disabled)),'location not required: confirm enabled right away');
 ok(await p.$eval('#mLocRow',e=>getComputedStyle(e).display==='none'),'location not required: staff sees no location line');
 await p.click('[data-act=modal-ok]');await p.waitForTimeout(800);
 ok(/เข้างานสำเร็จ/.test(await p.textContent('#main')),'location not required: check-in succeeds');
 const n=await p.evaluate(()=>{const d=window.__mockdb,me=d.profiles.find(x=>x.username==='malee');const a=d.attendance.filter(x=>x.emp===me.id&&!x.check_out).pop();return a?(d.locs||[]).filter(l=>l.att_id===a.id).length:-1;});
 const calls=await p.evaluate(()=>(window.__calls||[]).filter(c=>c[1]==='set_my_location').length);
 ok(n===0&&calls===0,'location not required: no location saved');
 await ctx.close();}
console.log(errs.length?errs.join('\n'):'NO ERRORS');await b.close();})();
