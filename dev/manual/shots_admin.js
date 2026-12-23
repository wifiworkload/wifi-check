// ภาพหน้าจอสำหรับคู่มือผู้ดูแล (หน้าตัวอย่าง ข้อมูลจำลอง) → dev/manual/shots_admin/
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/',O=__dirname+'/shots_admin/';
require('fs').mkdirSync(O,{recursive:true});
const OSM={address:{building:'อาคารสำนักงาน',road:'ถนนตัวอย่าง',city:'กรุงเทพมหานคร'},display_name:'x'};
let b;const T=async(p,s)=>(await p.textContent(s||'#main')).replace(/\s+/g,' ');
async function open(o){o=o||{};const ctx=await b.newContext({viewport:{width:390,height:o.h||844},deviceScaleFactor:2,permissions:['geolocation'],geolocation:{latitude:13.7470,longitude:100.5395,accuracy:20}});
  const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
  await p.route('https://nominatim.openstreetmap.org/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(OSM)}));
  await p.clock.install({time:new Date('2026-11-23T09:40:00+07:00')});
  if(o.dsum)await p.addInitScript(()=>{window.__dsumDemo=1;});
  await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(400);
  await p.addStyleTag({content:'body>div[style*="FFF4CC"]{display:none!important}'});
  if(o.zone)await p.evaluate(()=>{const s=window.__mockdb.settings[0];s.zone_on=true;s.zone_places=[{name:'สำนักงานใหญ่',lat:13.74661,lng:100.53928,r:200,place:'อาคารสำนักงาน'}];s.zone_rules={A1:[1,2,3,4,5],A2:[1,2,3,4,5],B1:[1,5]};});
  await p.fill('#lu','admin');await p.fill('#lp','Admin@2026');await p.click('#lbtn');await p.waitForTimeout(1200);
  const dc=await p.$('#dsumbox [data-act=dsum-close]');if(dc&&!o.dsum){await dc.click();await p.waitForTimeout(200);}
  return {ctx,p};}
const shot=(p,n,full)=>p.screenshot({path:O+n+'.png',fullPage:!!full});
const go=async(p,v)=>{await p.click('#nav [data-v='+v+']');await p.waitForTimeout(700);};
const tool=async(p,k)=>{await go(p,'profile');await p.click('#main button:has-text("Admin tool")');await p.waitForTimeout(500);if(k){await p.click('[data-set-open='+k+']');await p.waitForTimeout(600);}};
(async()=>{b=await chromium.launch();let s;
 s=await open();await shot(s.p,'a01_today');await go(s.p,'schedule');await shot(s.p,'a02_sched');
 await s.p.click('#main [data-act=edit-slot][data-s=A1] >> nth=0');await s.p.waitForTimeout(800);
 let t=await T(s.p,'body');let i=t.indexOf('แก้ไขกะ 08.30');console.log('SLOTA1',t.slice(i,i+1500));
 await s.p.locator('text=แก้ไขกะ 08.30').first().scrollIntoViewIfNeeded();await shot(s.p,'a03_slot');
 await s.ctx.close();
 s=await open({h:1100});await go(s.p,'people');await s.p.click('#main [data-pr] >> nth=1');await s.p.waitForTimeout(500);await shot(s.p,'a04_people');
 await s.p.click('#main [data-act=new-emp]');await s.p.waitForTimeout(600);await shot(s.p,'a05_newemp');await s.ctx.close();
 s=await open({h:1100});await go(s.p,'leaves');await s.p.click('#main [data-act=lv-open] >> nth=0');await s.p.waitForTimeout(700);await shot(s.p,'a06_approve');
 t=await T(s.p);i=t.indexOf('เลือกผู้ทำแทน');console.log('APPROVE',t.slice(i,i+600));await s.ctx.close();
 s=await open({h:1000});await go(s.p,'report');await shot(s.p,'a07_report_cal');
 await s.p.click('#main [data-act=rsec] >> nth=1');await s.p.waitForTimeout(800);await shot(s.p,'a08_report_stats');
 await s.p.click('#main [data-act=rsec] >> nth=2');await s.p.waitForTimeout(800);await shot(s.p,'a09_report_table');await s.ctx.close();
 s=await open({h:1000});await go(s.p,'profile');await shot(s.p,'a10_profile');await tool(s.p);await shot(s.p,'a11_tool');
 for(const k of ['rota','rotab','hol','lvq','rules','zone','rem','dsum','export','import','bk','geot','demo','clr']){
   await s.p.click('[data-set-open='+k+']');await s.p.waitForTimeout(600);if(k==='zone'){}
   await shot(s.p,'t_'+k);if(['geot','demo','clr'].includes(k))console.log('TILE',k,(await T(s.p,'section.spop.open')).slice(0,900));
   await s.p.click('section.spop.open .spx');await s.p.waitForTimeout(250);}
 await s.p.click('[data-set-open=sim]');await s.p.waitForTimeout(700);console.log('SIM',(await T(s.p)).slice(0,900));await shot(s.p,'t_sim');await s.ctx.close();
 s=await open({zone:true,h:1300});await tool(s.p,'zone');await shot(s.p,'t_zone_on');await s.ctx.close();
 s=await open({dsum:true});await s.p.waitForTimeout(800);await shot(s.p,'a12_dsum');console.log('DSUM',!!(await s.p.$('#dsumbox .overlay, #dsumbox *')));await s.ctx.close();
 s=await open();await s.p.click('[data-act=bell]');await s.p.waitForTimeout(500);await shot(s.p,'a13_bell');await s.ctx.close();
 await b.close();})();
