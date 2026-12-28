// ล็อกคนไว้กะเดิม (ไม่หมุน) ส่วนคนอื่นหมุนต่อ · ทีม A (ล็อกกะ 10.00) + ทีม B (ไม่สลับกลางวัน/กลางคืน)
// นาฬิกาจำลองวันพุธ 16 ธ.ค. 2569 จึงไม่ขึ้นกับวันที่รันเทสต์ · ข้อมูลจำลอง
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
for(const vp of [{width:1280,height:900},{width:390,height:844}]){
 const tag=vp.width>500?'d':'m';const p=await b.newPage({viewport:vp});
 p.on('pageerror',e=>errs.push(e.message));
 await p.clock.install({time:new Date('2026-12-16T10:00:00+07:00')});
 await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(400);
 await p.fill('#lu','admin');await p.fill('#lp','Admin@2026');await p.click('#lbtn');await p.waitForTimeout(900);
 const ov=await p.$('#dsumbox .overlay');if(ov)await p.keyboard.press('Escape');
 const openSet=async k=>{await p.evaluate(()=>{const o=document.querySelector('#main section.spop.open .spx');if(o)o.click();});await p.waitForTimeout(150);await p.click('#nav [data-act=tab][data-v=profile]');await p.click('#main [data-act=tab][data-v=settings]');await p.waitForTimeout(150);
   await p.evaluate(()=>{const o=document.querySelector('#main section.spop.open .spx');if(o)o.click();});await p.click('[data-set-open='+k+']');await p.waitForTimeout(200);};
 const yes=async()=>{await p.waitForTimeout(80);const y=await p.$('#cfbox [data-cf=yes]');if(y)await y.click();await p.waitForTimeout(500);};
 const rows=sel=>p.$$eval(sel+' tbody tr',rs=>rs.map(r=>[...r.children].map(c=>c.innerText.replace(/\s+/g,' ').trim())));
 // ---------- ทีม A ----------
 await openSet('rota');await p.click('[data-act=rota-edit]');await p.waitForTimeout(150);
 await p.selectOption('#rotaStart',{index:1});await p.waitForTimeout(150); // เริ่มสัปดาห์หน้า
 const names=await p.$$eval('#rotaEd select[id^=rota]:not(#rotaStart)',s=>s.map(x=>(x.selectedOptions[0]||{}).text));
 ok(names.filter(n=>n&&n.indexOf('ว่าง')<0).length===4,tag+' A: 4 people in start week ('+names.join(', ')+')');
 ok(await p.$$eval('#rotaEd input[id^=rotaFix]',x=>x.length)===4,tag+' A: lock tick box under every shift');
 // ล็อกกะที่ไม่มีคน -> ไม่ยอม
 const opts=await p.$$eval('#rota1 option',o=>o.map(x=>x.value));const keep=await p.inputValue('#rota1');
 await p.selectOption('#rota1','');await p.check('#rotaFix1');await p.click('[data-act=rota-save]');await yes();
 ok((await p.textContent('#rotaErr')).includes('ต้องมีคน'),tag+' A: cannot lock an empty shift');
 await p.selectOption('#rota1',keep);await p.uncheck('#rotaFix1');
 // ล็อกกะ 10.00 (ช่องแรก)
 await p.check('#rotaFix0');await p.click('[data-act=rota-save]');await yes();
 const A=await rows('#main section.spop.open');
 const fromW=A.slice(1,8); // ตั้งแต่สัปดาห์หน้า
 const col0=fromW.map(r=>r[1]);
 ok(col0.every(x=>x===col0[0])&&col0[0].includes('🔒'),tag+' A: 10.00 is the same locked person every week ('+col0[0]+')');
 ok(col0[0].replace(/\s*🔒/,'')===names[0],tag+' A: locked person = person chosen for 10.00');
 const others=fromW.map(r=>r.slice(2,5));
 const set0=others[0].slice().sort().join('|');
 ok(others.every(o=>o.slice().sort().join('|')===set0),tag+' A: the other 3 stay within the other shifts');
 ok(others.every((o,i)=>i===0||o.join('|')!==others[i-1].join('|')),tag+' A: the other 3 still rotate each week');
 // ลำดับหมุน 18.00 → 23.30 → 08.30 → 18.00 (ข้าม 10.00)
 ok(others[1][1]===others[0][0]&&others[1][2]===others[0][1]&&others[1][0]===others[0][2],tag+' A: order 18.00 → 23.30 → 08.30 → 18.00');
 ok(!A[0][1].includes('🔒'),tag+' A: this week (before start) not affected');
 ok((await p.textContent('#main section.spop.open')).includes('ล็อก'),tag+' A: status says locked');
 // เปิดแก้ไขใหม่ = ติ๊กค้างไว้
 await p.click('[data-act=rota-edit]');await p.waitForTimeout(150);
 ok(await p.isChecked('#rotaFix0'),tag+' A: editor remembers the lock');
 await p.click('[data-act=rota-cancel]');await p.waitForTimeout(100);
 const lockedName=col0[0].replace(/\s*🔒/,'');
 // ---------- ทีม B ----------
 await openSet('rotab');await p.click('[data-act=rotab-edit]');await p.waitForTimeout(150);
 ok(!!(await p.$('#rotaBFix')),tag+' B: lock tick box shown');
 await p.check('#rotaBFix');await p.click('[data-act=rotab-save]');await yes();
 const B=await rows('#main section.spop.open');
 const st=(await p.$eval('#main section.spop.open',e=>e.innerText));
 const fut=B.filter(r=>r[1]&&r[2]);
 ok(fut.length>=4,tag+' B: blocks listed ('+fut.length+')');
 const after=fut.slice(-4);
 ok(after.every(r=>r[1]===after[0][1]&&r[2]===after[0][2]),tag+' B: no day/night swap after lock ('+after.map(r=>r[1]+'/'+r[2]).join(' · ')+')');
 ok(st.includes('ไม่สลับ'),tag+' B: status says no swap');
 await p.click('[data-act=rotab-edit]');await p.waitForTimeout(150);
 ok(await p.isChecked('#rotaBFix'),tag+' B: editor remembers the lock');
 // เลือกคนใหม่ (สลับคน) → บันทึก → เปิดแก้ไขอีกครั้งต้องเห็นคนที่เพิ่งเลือก ไม่ใช่ของรอบปัจจุบัน
 {const o=await p.$$eval('#rotaBDay option',os=>os.map(x=>x.value).filter(Boolean));const d0=await p.inputValue('#rotaBDay'),n0=await p.inputValue('#rotaBNight');
  const nd=n0||o.find(v=>v!==d0)||o[0],nn=d0&&d0!==nd?d0:'';
  await p.selectOption('#rotaBDay',nd);await p.selectOption('#rotaBNight',nn);await p.click('[data-act=rotab-save]');await yes();
  await p.click('[data-act=rotab-edit]');await p.waitForTimeout(150);
  const d1=await p.inputValue('#rotaBDay'),n1=await p.inputValue('#rotaBNight');
  ok(d1===nd&&n1===nn,tag+' B: editor shows the people just saved ('+[nd,nn]+' → '+[d1,n1]+')');
  const db=await p.evaluate(()=>{const r=(window.__mockdb.rota_b||[]).slice().sort((a,b)=>a.start_date<b.start_date?-1:1).pop();return r&&[r.b_day||'',r.b_night||''].join(',');});
  ok(db===[nd,nn].join(','),tag+' B: saved in database ('+db+')');}
 await p.click('[data-act=rotab-cancel]');
 if(tag==='m'){await openSet('rota');await p.click('[data-act=rota-edit]');await p.waitForTimeout(150);const ed=await p.$('#rotaEd');await ed.scrollIntoViewIfNeeded();await p.screenshot({path:S+'rotafix_m.png'});}
 await p.close();
}
console.log(errs.length?errs.join('\n'):'NO ERRORS');await b.close();})();
