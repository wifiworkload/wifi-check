// หน้าโครง (skeleton) ตอนเปิดแอป: ขึ้นทันทีจาก HTML (ไม่มีหน้าโลโก้/หน้าว่าง) · ระหว่างเช็ก session ไม่แวบหน้าล็อกอิน
// แบบโครง: ยังไม่ล็อกอิน → login · ผู้ดูแล → admin · พนักงาน → staff (จำใน wc-skel) · ธีมของบัญชีล่าสุดมาก่อนสคริปต์ (กันกะพริบ)
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
// ทำให้การเช็ก session ช้า 1.5 วิ จะได้เห็นหน้าโครง
const SLOW=()=>{let real;Object.defineProperty(window,'supabase',{configurable:true,get(){return real;},set(v){const oc=v.createClient;real=Object.assign({},v,{createClient(){const c=oc.apply(v,arguments);const g=c.auth.getSession.bind(c.auth);c.auth.getSession=()=>new Promise(r=>setTimeout(()=>r(g()),1500));return c;}});}});};
const vis=(p,sel)=>p.$eval(sel,e=>{const r=e.getBoundingClientRect();return getComputedStyle(e).display!=='none'&&r.height>0;}).catch(()=>false);
async function page(pre){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(SLOW);if(pre)await p.addInitScript(pre);
  await p.goto('file://'+S+'preview_detail.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(250);return {ctx,p};}
// 1) ยังไม่เคยล็อกอิน
let {ctx,p}=await page();
ok(await p.evaluate(()=>document.documentElement.getAttribute('data-skel'))==='login','fresh device → login skeleton chosen');
ok(await vis(p,'.skel.k-login')&&!(await vis(p,'.skel.k-admin'))&&!(await vis(p,'.skel.k-staff')),'only the login skeleton is shown');
ok(!(await p.$('#lu')),'login form does not flash while checking the session');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390),'no horizontal scroll at 390px');
await p.waitForSelector('#lu',{timeout:6000}).catch(()=>{});
ok(!!(await p.$('#lu'))&&!(await p.$('.skel')),'after the check → login form, skeleton gone');
// ผู้ดูแลล็อกอิน → จำแบบ admin
await p.fill('#lu','admin');await p.fill('#lp','Admin@2026');await p.click('#lbtn');await p.waitForTimeout(1200);
const st=await p.evaluate(()=>({k:localStorage.getItem('wc-skel'),u:localStorage.getItem('wc-last-uid'),sk:!!document.querySelector('#main .skel'),txt:document.getElementById('main').innerText.length}));
ok(st.k==='admin'&&st.u&&!st.sk&&st.txt>50,'admin logged in → remembers admin skeleton, real page replaced it');
ok(!(await p.evaluate(()=>document.body.innerText.includes('กำลังโหลดข้อมูล'))),'old "loading data" text is gone');
const uid=st.u;await ctx.close();
// 2) เปิดใหม่ (มีบัญชีผู้ดูแลล่าสุด + ธีมมืด) → โครงแบบผู้ดูแล สีมืดตั้งแต่แรก
({ctx,p}=await page(`localStorage.setItem('wc-last-uid','${uid}');localStorage.setItem('wc-skel','admin');localStorage.setItem('wc-u-${uid}',JSON.stringify({theme:'dark'}));`));
ok(await vis(p,'.skel.k-admin')&&!(await vis(p,'.skel.k-login')),'returning admin → admin skeleton (KPI tiles + cards)');
ok(await p.evaluate(()=>document.documentElement.getAttribute('data-theme'))==='dark','account theme (dark) applied before the app script');
ok(await vis(p,'.k-admin .sknav')&&await vis(p,'#top .sktop'),'skeleton top bar + bottom menu shown');
await p.screenshot({path:S+'tests/skel_admin.png'});
await ctx.close();
// 3) พนักงาน
({ctx,p}=await page(`localStorage.setItem('wc-last-uid','x1');localStorage.setItem('wc-skel','staff');`));
ok(await vis(p,'.skel.k-staff')&&!(await vis(p,'.skel.k-admin')),'returning staff → staff skeleton');
await p.screenshot({path:S+'tests/skel_staff.png'});
await p.waitForSelector('#lu',{timeout:6000}).catch(()=>{});
await p.fill('#lu','malee');await p.fill('#lp','Temp1234!');await p.click('#lbtn');await p.waitForTimeout(1200);
ok(await p.evaluate(()=>localStorage.getItem('wc-skel'))==='staff'&&!(await p.$('#main .skel')),'staff logged in → remembers staff skeleton');
// ออกจากระบบ → ครั้งหน้าเป็นโครงหน้าล็อกอิน
await p.click('[data-act=theme]');await p.click('[data-act=logout-ask]');await p.click('.thout [data-act=logout]');await p.waitForTimeout(400);
ok(!(await p.evaluate(()=>localStorage.getItem('wc-last-uid'))),'after logout next open uses the login skeleton');
await ctx.close();
await b.close();
console.log(errs.length?errs.join('\n'):'NO ERRORS');process.exit(errs.length?1:0);})();
