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
// ชื่อที่ยอมให้เห็น: คนที่มาทำแทนวันที่ตัวเองหยุด
const strip=t=>t.replace(/ผู้ทำแทน: \S+( \S+)?/g,'').replace(/· \S+ ทำแทน/g,'').replace(/\S+ ทำแทน/g,'').replace(/\(\S+ ทำแทน\)/g,'');
const names=await p.evaluate(()=>window.__mockdb.profiles.map(x=>[x.id,x.name.split(' ')[0]]));
for(const [u,id] of [['malee','e2'],['prasert','e5'],['anan','e7']]){
  await login(u,'Temp1234!');
  const others=names.filter(n=>n[0]!==id&&n[0]!=='e0').map(n=>n[1]);
  for(const t of ['home','schedule','leave','history','profile']){
    await p.click('#nav [data-v='+t+']');await p.waitForTimeout(250);
    const txt=strip(await p.textContent('#main'));const hit=others.filter(o=>txt.includes(o));
    ok(hit.length===0,u+' '+t+': no colleague names except who covers my day off ('+hit.join(',')+')');
  }
  await p.click('#nav [data-v=schedule]');await p.waitForTimeout(200);
  ok((await p.textContent('#main h1')).trim()==='ตารางกะของฉัน','staff schedule = my schedule');
  ok(await p.$('[data-act=steam],[data-act=team]')===null&&!(await p.textContent('#main')).includes('ทีม B ')||u==='prasert','no switching to other team');
  for(const m of ['week','month']){await p.click('[data-act=ms-mode][data-m='+m+']');await p.waitForTimeout(150);const txt=strip(await p.textContent('#main'));const hit=others.filter(o=>txt.includes(o));ok(hit.length===0,u+' '+m+' view: only own');}
  await p.click('[data-act=ms-mode][data-m=month]');
  await p.click('[data-act=ms-nav][data-n="-1"]');await p.waitForTimeout(150);
  const past=await p.$$eval('.mscell.has',e=>e.map(x=>x.dataset.d));
  if(past.length){await p.click('.mscell.has[data-d="'+past[past.length-1]+'"]');await p.waitForTimeout(150);
    const t=await p.textContent('#msDet');ok(/เข้า \d|ไม่มีบันทึกเวลา|ไม่ต้องเข้างาน/.test(t),u+' day detail shows own check-in ('+t.slice(0,60).replace(/\s+/g,' ')+')');}
  else ok(u==='anan','ops staff without covers last month');
  await logout();
}
// มาลีหยุดวันหนึ่ง อนันต์มาทำแทน → มาลีเห็นชื่ออนันต์ (เฉพาะวันที่ตัวเองหยุด)
await login('malee','Temp1234!');await p.click('#nav [data-v=schedule]');await p.waitForTimeout(200);
await p.click('[data-act=ms-today]');await p.waitForTimeout(150);
const T2S={'08.30':'A1','10.00':'A2','18.00':'A3','23.30':'A4'};
const cell=await p.$$eval('.mscell.has',e=>e.map(x=>[x.dataset.d,x.querySelector('.mschip b').textContent]).filter(x=>x[0]>='2026-12-02'&&!x[1].includes('19.00'))[0]);
await p.evaluate(([d,sid])=>{window.__mockdb.overrides.push({work_date:d,shift_id:sid,cover:'e7',note:'ลา',kind:'per',leave_id:null,set_by:'e0',set_at:new Date().toISOString()});},[cell[0],T2S[cell[1]]]);
await logout();await login('malee','Temp1234!');await p.click('#nav [data-v=schedule]');await p.waitForTimeout(200);
await p.click('.mscell[data-d="'+cell[0]+'"]');await p.waitForTimeout(150);
ok((await p.textContent('#msDet')).includes('ผู้ทำแทน: อนันต์')&&await p.$('.mscell[data-d="'+cell[0]+'"] .mschip.off')!==null,'my day off shows who covers me ('+cell[0]+')');
await p.click('[data-act=ms-mode][data-m=week]');await p.waitForTimeout(150);
ok((await p.textContent('#main .list')).includes('อนันต์ ทำแทน'),'week view: shows cover name on my day off');
await p.click('#nav [data-v=home]');await p.waitForTimeout(200);
ok((await p.textContent('#main')).includes('หยุด · อนันต์ ทำแทน'),'home: my upcoming day off shows cover name');
// เลือกเดือนได้ทันที
await p.click('#nav [data-v=schedule]');await p.click('[data-act=ms-mode][data-m=month]');await p.waitForTimeout(150);
const opts=await p.$$eval('#msMonth option',o=>o.map(x=>x.value));
ok(opts.length>=25&&opts.includes('2027-03')&&opts.includes('2025-12'),'month picker: 12 months back to 12 ahead');
await p.selectOption('#msMonth','2027-03');await p.waitForTimeout(250);
ok(await p.$('.mscell[data-d="2027-03-01"]')!==null&&await p.$('.mscell[data-d="2026-12-01"]')===null&&await p.$eval('#msMonth',e=>e.value)==='2027-03','picking March 2027 jumps straight there');
ok(await p.evaluate(()=>!document.activeElement||document.activeElement.id!=='msMonth'),'month picker not re-focused (iOS)');
await p.click('[data-act=ms-mode][data-m=week]');await p.waitForTimeout(150);
ok((await p.textContent('#main')).includes('มี.ค. 2570')||(await p.textContent('#main')).includes('มี.ค.'),'week view follows chosen month');
await logout();
// ผู้ดูแลปิดสวิตช์ "ให้เห็นชื่อผู้ทำแทน" → พนักงานเห็นแค่ว่าหยุด
await login('admin','Admin@2026');await p.click('#nav [data-v=profile]');await p.waitForTimeout(200);
ok(await p.$('[data-act=perm-set][data-k=cover][aria-checked=true]')!==null,'admin: cover-name switch is on by default');
await p.click('[data-act=perm-set][data-k=cover]');await p.waitForTimeout(250);
ok(await p.evaluate(()=>window.__mockdb.settings[0].show_cover===false)&&await p.$('[data-act=perm-set][data-k=cover][aria-checked=false]')!==null,'admin turns it off');
await logout();
await login('malee','Temp1234!');await p.click('#nav [data-v=schedule]');await p.waitForTimeout(200);await p.click('[data-act=ms-mode][data-m=month]');await p.click('[data-act=ms-today]');await p.waitForTimeout(150);
await p.click('.mscell[data-d="'+cell[0]+'"]');await p.waitForTimeout(150);
ok(!(await p.textContent('#main')).includes('อนันต์')&&(await p.textContent('#msDet')).includes('ไม่ต้องเข้างานกะนี้'),'switch off: day off shows no cover name');
await p.click('#nav [data-v=home]');await p.waitForTimeout(200);
ok(!(await p.textContent('#main')).includes('อนันต์')&&(await p.textContent('#main')).includes('หยุด'),'switch off: home shows only "off"');
await logout();
// ผู้ดูแลยังเห็นทั้งทีม
await login('admin','Admin@2026');await p.click('#nav [data-v=schedule]');await p.waitForTimeout(250);
ok((await p.textContent('#main h1')).trim()==='ตารางกะ'&&(await p.textContent('#main')).includes('สมชาย')&&(await p.textContent('#main')).includes('มาลี'),'admin still sees whole team schedule');
await ctx.close();await b.close();
console.log(errs.length?errs.join('\n'):'NO ERRORS');process.exit(errs.length?1:0);})();
