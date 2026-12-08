// แคชหน้าแอปในเครื่อง (sw.js): เปิดครั้งถัดไปได้จากในเครื่องทันที (แม้เน็ตหลุด) · หน้าบนเซิร์ฟเวอร์เปลี่ยน → แถบ "มีเวอร์ชันใหม่" แตะแล้วได้ของใหม่
// ใช้เซิร์ฟเวอร์ในเครื่อง (localhost = secure context) เสิร์ฟหน้าตัวอย่าง (ข้อมูลจำลอง) + dev/sw.js
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const S=require('path').join(__dirname,'..')+'/';
(async()=>{const errs=[];const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
let page=fs.readFileSync(S+'preview_detail.html','utf8');const sw=fs.readFileSync(S+'sw.js','utf8');
let down=false,hits=0;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];
  if(down){r.writeHead(503);return r.end('down');}
  if(u==='/'||u==='/index.html'){hits++;r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-cache'});return r.end(page);}
  if(u==='/sw.js'){r.writeHead(200,{'content-type':'text/javascript','cache-control':'no-cache'});return r.end(sw);}
  if(u==='/other.html'){r.writeHead(200,{'content-type':'text/html'});return r.end('<p id=o>other '+(down?1:0)+'</p>');}
  r.writeHead(404);r.end();});
await new Promise(res=>srv.listen(0,'127.0.0.1',res));const base='http://localhost:'+srv.address().port+'/';
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.addInitScript(()=>{window.__swForce=true;});
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
const marker=()=>p.evaluate(()=>(document.documentElement.outerHTML.match(/<!--ver:(\w+)-->/)||[])[1]||'v1');
const bar=()=>p.$eval('#swbar',e=>getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0).catch(()=>false);
// 1) เปิดครั้งแรก → ลงทะเบียน + เก็บสำเนา
await p.goto(base,{waitUntil:'load'});
await p.evaluate(()=>navigator.serviceWorker.ready);
await p.waitForFunction(()=>caches.open('wc-shell-v1').then(c=>c.match(location.origin+'/')).then(r=>!!r),null,{timeout:8000}).catch(()=>{});
ok(await p.evaluate(()=>caches.open('wc-shell-v1').then(c=>c.match(location.origin+'/')).then(r=>!!r)),'first open → page copy stored on the device');
ok(!(await bar()),'first open → no update bar');
// 2) เปิดใหม่ หน้าเหมือนเดิม → ไม่มีแถบ
await p.reload({waitUntil:'load'});await p.waitForTimeout(700);
ok(await p.evaluate(()=>!!navigator.serviceWorker.controller),'page is served through the service worker');
ok(!(await bar()),'same version → no update bar');
// 3) เซิร์ฟเวอร์ล่ม/เน็ตหลุด → ยังเปิดหน้าแอปได้จากในเครื่อง (ขึ้นหน้าโครง/หน้าล็อกอิน)
down=true;await p.reload({waitUntil:'load'});await p.waitForTimeout(400);
ok(await p.evaluate(()=>!!document.getElementById('main')&&(!!document.querySelector('.skel')||!!document.getElementById('lu'))),'server down → app still opens from the device copy');
down=false;
// 4) deploy เวอร์ชันใหม่ → เปิดครั้งแรกยังเป็นของเดิม + แถบแจ้ง · แตะแล้วได้ของใหม่
page=page.replace('</body>','<!--ver:v2-->\n</body>');
await p.reload({waitUntil:'load'});
await p.waitForSelector('#swbar',{timeout:6000}).catch(()=>{});
ok(await marker()==='v1','first open after deploy → still the old copy (instant)');
ok(await bar(),'update bar shown');await p.screenshot({path:S+'tests/sw_bar.png'});
ok((await p.$eval('#swbar',e=>e.textContent).catch(()=>''))==='มีเวอร์ชันใหม่ · แตะเพื่อโหลด','bar text (Thai)');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390),'no horizontal scroll with the bar');
await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.click('#swbar')]);await p.waitForTimeout(600);
ok(await marker()==='v2','tap the bar → new version');
ok(!(await bar()),'after reload → bar gone');
// 5) หน้าอื่นในโดเมนเดียวกันไม่ถูกแคช
await p.goto(base+'other.html');down=true;
const r2=await p.goto(base+'other.html').catch(()=>null);
ok(!r2||r2.status()===503,'other pages (e.g. dev/) are not cached');
down=false;
// 6) หน้าตัวอย่างปกติ (ไม่ได้บังคับ) ไม่ลงทะเบียน service worker
const p2=await (await b.newContext()).newPage();await p2.goto(base,{waitUntil:'load'});await p2.waitForTimeout(500);
ok(!(await p2.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>!!r))),'mock preview does not register the service worker');
await b.close();srv.close();
console.log(errs.length?errs.join('\n'):'NO ERRORS');process.exit(errs.length?1:0);})();
