// 11 ธ.ค. 2569: กดอ่านแจ้งเตือนในกระดิ่งแล้ว รายการต้องไม่เด้งกลับขึ้นบนสุด (มือถือ + จอใหญ่)
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
for(const vp of [{width:390,height:800,n:'mobile'},{width:1100,height:900,n:'desktop'}]){
  const ctx=await b.newContext({viewport:{width:vp.width,height:vp.height}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(300);
  await p.evaluate(()=>{const db=window.__mockdb,t=Date.now();for(let i=0;i<25;i++)db.notifications.push({id:'tb'+i,ts:new Date(t-i*6e4).toISOString(),to_ids:[],title:'ลงเวลาเข้างาน',body:'ทดสอบ '+i+' เข้างานเวลา 08.30 · กะ 08.30 · 11/12',kind:''});});
  await p.fill('#lu','admin');await p.fill('#lp','Admin@2026');await p.click('#lbtn');await p.waitForTimeout(1400);
  const ov=await p.$('#dsumbox .overlay');if(ov)await p.keyboard.press('Escape');
  await p.click('[data-act=bell]');await p.waitForTimeout(200);
  const st=()=>p.$eval('#top .pop',e=>e.scrollTop);
  const badge=()=>p.$eval('[data-act=bell]',e=>(e.getAttribute('aria-label').match(/\d+/)||[''])[0]);
  ok(await p.$eval('#top .pop',e=>e.scrollHeight>e.clientHeight+200),vp.n+': list is scrollable');
  await p.$eval('#top .pop',e=>{e.scrollTop=600;});await p.waitForTimeout(100);
  const s0=await st();
  // กดรายการที่อยู่ในจอ (ยังไม่อ่าน)
  const id=await p.evaluate(()=>{const pop=document.querySelector('#top .pop'),r=pop.getBoundingClientRect();
    const n=[...pop.querySelectorAll('.note[data-id^=tb]')].find(x=>{const q=x.getBoundingClientRect();return q.top>r.top+40&&q.bottom<r.bottom-10&&x.querySelector('.dot:not(.read)');});return n&&n.getAttribute('data-id');});
  ok(!!id,vp.n+': found an unread note in view ('+id+')');
  const b0=await badge();
  await p.click('#top .pop .note[data-id="'+id+'"]');await p.waitForTimeout(200);
  ok(await p.$('#top .pop')!==null,vp.n+': bell list still open');
  ok(Math.abs((await st())-s0)<=2,vp.n+': scroll position kept after reading ('+s0+' → '+(await st())+')');
  ok(await p.$('#top .pop .note[data-id="'+id+'"] .dot.read')!==null,vp.n+': note marked read');
  ok((await badge())!==b0,vp.n+': unread count went down ('+b0+' → '+(await badge())+')');
  // กดอีกรายการ ก็ยังอยู่ที่เดิม
  await p.$eval('#top .pop',e=>{e.scrollTop=900;});await p.waitForTimeout(80);const s1=await st();
  const id2=await p.evaluate(()=>{const pop=document.querySelector('#top .pop'),r=pop.getBoundingClientRect();
    const n=[...pop.querySelectorAll('.note[data-id^=tb]')].find(x=>{const q=x.getBoundingClientRect();return q.top>r.top+40&&q.bottom<r.bottom-10;});return n&&n.getAttribute('data-id');});
  await p.click('#top .pop .note[data-id="'+id2+'"]');await p.waitForTimeout(200);
  ok(Math.abs((await st())-s1)<=2,vp.n+': second tap also keeps position ('+s1+' → '+(await st())+')');
  // ปิดแล้วเปิดใหม่ = เริ่มบนสุดตามปกติ
  await p.click('[data-act=bell]');await p.waitForTimeout(150);await p.click('[data-act=bell]');await p.waitForTimeout(150);
  ok((await st())===0,vp.n+': reopening the bell starts at the top');
  await ctx.close();
}
await b.close();
console.log(errs.length?errs.join('\n'):'NO ERRORS');})();
