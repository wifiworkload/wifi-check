const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/',O=__dirname+'/shots/';
const IN={latitude:13.7470,longitude:100.5395,accuracy:20},OUT={latitude:13.731,longitude:100.567,accuracy:20};
const PLACE={lat:13.74661,lng:100.53928};
const OSM={address:{building:'อาคารสำนักงาน',road:'ถนนตัวอย่าง',city:'กรุงเทพมหานคร'},display_name:'x'};
let b;const T=(p)=>p.textContent('body').then(t=>t.replace(/\s+/g,' '));
async function open(o){o=o||{};const opt={viewport:{width:390,height:o.h||844},deviceScaleFactor:2};
  if(o.geo!=='denied'){opt.permissions=['geolocation'];opt.geolocation=o.geo||IN;}
  const ctx=await b.newContext(opt);const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
  await p.route('https://nominatim.openstreetmap.org/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(OSM)}));
  await p.clock.install({time:new Date((o.day||'2026-11-23')+'T'+(o.hm||'17:40')+':00+07:00')});
  await p.addStyleTag?0:0;await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(400);await p.addStyleTag({content:'body>div[style*="FFF4CC"]{display:none!important}'});
  await p.evaluate(a=>{delete window.__geoMock;const s=window.__mockdb.settings[0];if(a.zone){s.zone_on=true;s.zone_places=[{name:'สำนักงานใหญ่',lat:a.pl.lat,lng:a.pl.lng,r:200,place:'อาคารสำนักงาน'}];s.zone_rules={A1:[1,2,3,4,5],A2:[1,2,3,4,5],B1:[1,5]};}s.geo_required=false;},{zone:!!o.zone,pl:PLACE});
  if(o.login!==false){await p.fill('#lu',o.user||'malee');await p.fill('#lp',o.pw||'Temp1234!');await p.click('#lbtn');await p.waitForTimeout(900);}
  return {ctx,p};}
const shot=(p,n,el)=>(el?p.locator(el).first().screenshot({path:O+n+'.png'}):p.screenshot({path:O+n+'.png'}));
(async()=>{b=await chromium.launch();const what=process.argv[2]||'all';
let {ctx,p}=await open({login:false});await shot(p,'01_login');await ctx.close();
({ctx,p}=await open({user:'somchai'}));await shot(p,'02_forcepw');console.log('FORCEPW',(await T(p)).slice(0,400));await ctx.close();
({ctx,p}=await open({hm:'08:20'}));await shot(p,'03_home_wait');await ctx.close();
({ctx,p}=await open({zone:true}));await p.click('#main [data-act=checkin]');await p.waitForTimeout(1500);await shot(p,'05b_modal_normal');console.log('NORMAL',(await p.textContent('#modal')).replace(/\s+/g,' '));await ctx.close();
({ctx,p}=await open({zone:true,user:'nattaya',hm:'09:40'}));await shot(p,'04_home_ready');console.log('HOME',(await p.textContent('#main')).replace(/\s+/g,' ').slice(0,300));
await p.click('#main [data-act=checkin]');await p.waitForTimeout(1500);await shot(p,'05_modal_in');console.log('MODAL',(await p.textContent('#modal')).replace(/\s+/g,' '));
await p.click('#modal [data-act=modal-ok]');await p.waitForTimeout(800);const y=await p.$('#cfbox [data-cf=yes]');if(y){await y.click();await p.waitForTimeout(600);}
await shot(p,'06_home_in');await p.clock.setFixedTime(new Date('2026-11-23T19:02:00+07:00'));await p.waitForTimeout(1200);await shot(p,'06b_home_out');await p.click('#main [data-act=checkout]').catch(e=>console.log('nocheckout'));await p.waitForTimeout(1500);await shot(p,'06c_modal_out');console.log('MODALOUT',(await p.textContent('#modal')).replace(/\s+/g,' '));console.log('AFTERIN',(await p.textContent('#main')).replace(/\s+/g,' ').slice(0,300));await ctx.close();
({ctx,p}=await open({zone:true,user:'nattaya',hm:'09:40',geo:OUT}));await p.click('#main [data-act=checkin]');await p.waitForTimeout(1500);await shot(p,'07_modal_out_zone');console.log('OUTZONE',(await p.textContent('#modal')).replace(/\s+/g,' '));await ctx.close();
({ctx,p}=await open({zone:true,user:'nattaya',hm:'09:40',geo:'denied'}));await p.click('#main [data-act=checkin]');await p.waitForTimeout(1500);await shot(p,'08_modal_denied');console.log('DENIED',(await p.textContent('#modal')).replace(/\s+/g,' '));await ctx.close();
for(const [v,n] of [['schedule','09_sched'],['leave','10_leave'],['history','11_history'],['profile','12_profile']]){
 ({ctx,p}=await open({h:v==='leave'?1300:1000}));await p.click('#nav [data-v='+v+']');await p.waitForTimeout(700);await shot(p,n);console.log(v.toUpperCase(),(await p.textContent('#main')).replace(/\s+/g,' ').slice(0,1500));await ctx.close();}
({ctx,p}=await open({h:1000}));await p.click('#nav [data-v=leave]');await p.waitForTimeout(600);await p.click('#main button:has-text("ลาป่วย")');await p.waitForTimeout(400);console.log('SICK',(await p.textContent('#main')).replace(/\s+/g,' ').slice(0,500));await ctx.close();
({ctx,p}=await open({h:1000}));await p.click('#nav [data-v=schedule]');await p.waitForTimeout(600);await p.click('#nav [data-v=schedule]');await p.click('[data-act=ms-view][data-v=week], button:has-text("สัปดาห์")');await p.waitForTimeout(500);await shot(p,'09b_week');await ctx.close();
({ctx,p}=await open());await p.click('[data-act=bell]');await p.waitForTimeout(500);await shot(p,'13_bell');console.log('BELL',(await p.textContent('#top')).replace(/\s+/g,' ').slice(0,900));await p.click('[data-act=bell]');await p.waitForTimeout(200);
await p.click('[data-act=theme]');await p.waitForTimeout(500);await shot(p,'14_gear');console.log('GEAR',(await p.textContent('.thpop')).replace(/\s+/g,' '));await ctx.close();
await b.close();})();
