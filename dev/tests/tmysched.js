// 3 ธ.ค. 2569: พนักงานเห็นเฉพาะกะของตัวเอง (ตารางกะของฉัน) · ไม่เห็นชื่อเพื่อนในทุกเมนู · ผู้ดูแลยังเห็นทั้งทีม
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
const ctx=await b.newContext({viewport:{width:1100,height:900}});const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-01T10:00:00+07:00')});
await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(300);
const login=async(u,pw)=>{await p.fill('#lu',u);await p.fill('#lp',pw);await p.click('#lbtn');await p.waitForTimeout(800);};
const logout=async()=>{await p.click('[data-act=theme]');await p.click('[data-act=logout-ask]');await p.click('.thout [data-act=logout]');await p.waitForTimeout(400);};
const names=await p.evaluate(()=>window.__mockdb.profiles.map(x=>[x.id,x.name.split(' ')[0]]));
for(const [u,id] of [['malee','e2'],['prasert','e5'],['anan','e7']]){
  await login(u,'Temp1234!');
  const others=names.filter(n=>n[0]!==id&&n[0]!=='e0').map(n=>n[1]);
  for(const t of ['home','schedule','leave','history','profile']){
    await p.click('#nav [data-v='+t+']');await p.waitForTimeout(250);
    const txt=await p.textContent('#main');const hit=others.filter(o=>txt.includes(o));
    ok(hit.length===0,u+' '+t+': no colleague names ('+hit.join(',')+')');
  }
  await p.click('#nav [data-v=schedule]');await p.waitForTimeout(200);
  ok((await p.textContent('#main h1')).trim()==='ตารางกะของฉัน','staff schedule = my schedule');
  ok(await p.$('[data-act=steam],[data-act=team]')===null&&!(await p.textContent('#main')).includes('ทีม B ')||u==='prasert','no switching to other team');
  for(const m of ['week','month']){await p.click('[data-act=ms-mode][data-m='+m+']');await p.waitForTimeout(150);const txt=await p.textContent('#main');const hit=others.filter(o=>txt.includes(o));ok(hit.length===0,u+' '+m+' view: only own');}
  await p.click('[data-act=ms-mode][data-m=month]');
  await p.click('[data-act=ms-nav][data-n="-1"]');await p.waitForTimeout(150);
  const past=await p.$$eval('.mscell.has',e=>e.map(x=>x.dataset.d));
  if(past.length){await p.click('.mscell.has[data-d="'+past[past.length-1]+'"]');await p.waitForTimeout(150);
    const t=await p.textContent('#msDet');ok(/เข้า \d|ไม่มีบันทึกเวลา|ไม่ต้องเข้างาน/.test(t),u+' day detail shows own check-in ('+t.slice(0,60).replace(/\s+/g,' ')+')');}
  else ok(u==='anan','ops staff without covers last month');
  await logout();
}
// ผู้ดูแลยังเห็นทั้งทีม
await login('admin','Admin@2026');await p.click('#nav [data-v=schedule]');await p.waitForTimeout(250);
ok((await p.textContent('#main h1')).trim()==='ตารางกะ'&&(await p.textContent('#main')).includes('สมชาย')&&(await p.textContent('#main')).includes('มาลี'),'admin still sees whole team schedule');
await ctx.close();await b.close();
console.log(errs.length?errs.join('\n'):'NO ERRORS');process.exit(errs.length?1:0);})();
