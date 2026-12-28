// 28 ธ.ค. 2569: กะฉุกเฉินทีม A (เปลี่ยนเวลากะชั่วคราวเป็นช่วงวัน) · ข้อมูลจำลอง
// นาฬิกาจำลอง พ. 16 ธ.ค. 2569 10.00 → ตั้ง 16–18 ธ.ค. ทุกกะ 21.00–06.00 (กะ 08.30 → 19.00–04.00)
// → ลงเวลาด้วยเวลาใหม่ · ไม่บังคับเขต · หัวตารางยังเป็นเวลาปกติ · ยกเลิกได้
const {chromium}=require('playwright');const S=require('path').join(__dirname,'..')+'/';
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL: '+m);};
for(const vp of [{width:1280,height:900},{width:390,height:844}]){
 const tag=vp.width>500?'d':'m';const p=await b.newPage({viewport:vp});
 p.on('pageerror',e=>errs.push(e.message));
 await p.clock.install({time:new Date('2026-12-16T10:00:00+07:00')});
 await p.goto('file://'+S+'preview_detail.html');await p.waitForTimeout(400);
 const login=async(u,pw)=>{await p.fill('#lu',u);await p.fill('#lp',pw);await p.click('#lbtn');await p.waitForTimeout(900);const ov=await p.$('#dsumbox .overlay');if(ov)await p.keyboard.press('Escape');};
 const logout=async()=>{await p.click('[data-act=theme]');await p.click('[data-act=logout-ask]');await p.click('.thout [data-act=logout]');await p.waitForTimeout(400);};
 const yes=async()=>{await p.waitForTimeout(80);const y=await p.$('#cfbox [data-cf=yes]');if(y)await y.click();await p.waitForTimeout(500);};
 const openSet=async k=>{await p.click('#nav [data-act=tab][data-v=profile]');await p.click('#main [data-act=tab][data-v=settings]');await p.waitForTimeout(150);
   await p.evaluate(()=>{const o=document.querySelector('#main section.spop.open .spx');if(o)o.click();});await p.click('[data-set-open='+k+']');await p.waitForTimeout(200);};
 const closeSet=async()=>{await p.evaluate(()=>{const o=document.querySelector('#main section.spop.open .spx');if(o)o.click();});await p.waitForTimeout(150);};
 const box=async()=>(await p.textContent('#emgBox')).replace(/\s+/g,' ');
 const rows=()=>p.evaluate(()=>(window.__mockdb.shift_day_times||[]).map(r=>r.work_date+' '+r.shift_id+' '+r.start_time.slice(0,5)+'-'+r.end_time.slice(0,5)).sort());
 await login('admin','Admin@2026');
 // ตั้งเขตลงเวลาให้กะ 10.00 วันพุธ (เพื่อดูว่ากะฉุกเฉินไม่บังคับเขต)
 await p.evaluate(()=>{const s=window.__mockdb.settings[0];s.zone_on=true;s.zone_places=[{name:'สำนักงาน',lat:13.7,lng:100.5,r:200}];s.zone_rules={A2:[1,2,3,4,5],A1:[1,2,3,4,5]};});
 await openSet('rota');
 ok((await box()).includes('ยังไม่มีกะฉุกเฉิน'),tag+' rota A card has emergency section (none yet)');
 await p.click('[data-act=emg-edit]');await p.waitForTimeout(150);
 const opt=await p.$$eval('[data-act=emg-opt]',x=>x.map(b=>b.dataset.s+':'+(b.dataset.v||'-')).join(' '));
 ok(opt==='A1:- A1:19:00 A1:21:00 A2:- A2:21:00 A3:- A3:21:00 A4:- A4:21:00',tag+' 08.30 shift: normal/19.00/21.00 · others: normal/21.00 ('+opt+')');
 // ไม่เลือกกะ → บอกข้อผิดพลาด ไม่ถาม
 await p.click('[data-act=emg-save]');await p.waitForTimeout(150);
 ok(await p.$('#cfbox [data-cf=yes]')===null&&(await p.textContent('#emgErr')).includes('อย่างน้อย 1 กะ'),tag+' nothing chosen: error, no confirm');
 // ปุ่มลัดทุกกะ 21.00 แล้วเปลี่ยนกะ 08.30 เป็น 19.00 · ป๊อปอัปไม่ขยับ
 await p.evaluate(()=>{const s=document.querySelector('#main section.spop.open');s.scrollTop=s.scrollHeight;window.__st=s.scrollTop;s.__k=1;});
 await p.click('[data-act=emg-all]');await p.click('[data-act=emg-opt][data-s=A1][data-v="19:00"]');await p.waitForTimeout(100);
 const on=await p.$$eval('[data-act=emg-opt].on',x=>x.map(b=>b.dataset.s+':'+b.dataset.v).join(' '));
 ok(on==='A1:19:00 A2:21:00 A3:21:00 A4:21:00',tag+' quick button + 08.30 → 19.00 ('+on+')');
 const k1=await p.evaluate(()=>{const s=document.querySelector('#main section.spop.open');return s.__k===1&&Math.abs(s.scrollTop-window.__st)<=1;});
 ok(k1,tag+' choosing times does not rebuild or move the popup');
 // ถึงวันที่ 18 ธ.ค. (ปฏิทิน) · ค่าที่เลือกยังอยู่ · ป๊อปอัปไม่เด้งขึ้นบน
 const st0=await p.evaluate(()=>document.querySelector('#main section.spop.open').scrollTop);
 await p.click('[data-act=dp][data-id=emgTo]');await p.waitForTimeout(150);await p.click('[data-act=dp-pick][data-d="2026-12-18"]');await p.waitForTimeout(250);
 const st1=await p.evaluate(()=>document.querySelector('#main section.spop.open').scrollTop);
 ok(Math.abs(st1-st0)<=2,tag+' picking end date keeps popup position ('+st0+'→'+st1+')');
 ok((await box()).includes('มีผล 3 วันทำงาน'),tag+' 16–18 Dec = 3 workdays');
 ok((await p.$$eval('[data-act=emg-opt].on',x=>x.length))===4,tag+' choices kept after picking a date');
 await p.click('[data-act=emg-save]');await p.waitForTimeout(150);
 const cf=(await p.textContent('#cfbox')).replace(/\s+/g,' ');
 ok(cf.includes('ตั้งกะฉุกเฉินทีม A')&&cf.includes('08.30 → 19.00–04.00')&&cf.includes('10.00 → 21.00–06.00'),tag+' confirm text ('+cf.slice(0,120)+')');
 const done=await p.evaluate(()=>window.__mockdb.attendance.filter(x=>x.work_date==='2026-12-16'&&['A1','A2','A3','A4'].includes(x.shift_id)).map(x=>x.shift_id));
 await yes();
 const r1=await rows();
 ok(r1.length===12-done.length&&r1.includes('2026-12-17 A1 19:00-04:00')&&r1.includes('2026-12-18 A4 21:00-06:00')&&done.every(s=>!r1.some(r=>r.startsWith('2026-12-16 '+s))),tag+' database rows, shifts already checked in today are skipped ('+r1.length+', skipped '+done.join(',')+')');
 ok(done.length===0||(await p.textContent('#toast')).includes('ไม่เปลี่ยน '+done.length+' กะที่ลงเวลาไปแล้ว'),tag+' toast says how many shifts were skipped');
 const nt=await p.evaluate(()=>window.__mockdb.notifications.filter(n=>n.title==='กะฉุกเฉินทีม A').map(n=>n.body+' → '+n.to_ids.length).pop());
 ok(!!nt&&nt.includes('16/12/2569 – 18/12/2569'),tag+' staff notified ('+nt+')');
 ok((await box()).includes('กะ 08.30 → 19.00–04.00')&&(await box()).includes('กะ 23.30 → 21.00–06.00'),tag+' card lists the periods ('+(await box()).slice(0,160)+')');
 const th=await p.$$eval('#main section.spop.open table thead th',x=>x.map(t=>t.innerText.trim()).join('|'));
 ok(th.includes('10.00–19.00')&&th.includes('08.30–17.30')&&!th.includes('21.00'),tag+' rota table header keeps normal times ('+th+')');
 // Excel ตาราง A/B/C/D: ช่องกะฉุกเฉินบอกเวลา + Remark · หัวคอลัมน์ยังเวลาปกติ
 if(tag==='d'){await closeSet();await openSet('export');
   const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#main section.spop.open [data-act=xl-grid]')]);
   const f=require('path').join(require('os').tmpdir(),'temg_grid.xlsx');await dl.saveAs(f);
   const x=require('child_process').execFileSync('python3',['-c',"import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);print(''.join(z.read(n).decode('utf-8','ignore') for n in z.namelist() if n.endswith('.xml')))",f]).toString();
   ok(x.includes('(21.00–06.00)')&&x.includes('(19.00–04.00)'),tag+' Excel A/B/C/D: emergency cells show the time');
   ok(x.includes('กะฉุกเฉิน 10.00 → 21.00–06.00')&&x.includes('08.30 → 19.00–04.00'),tag+' Excel A/B/C/D: Remark says emergency shift');
   ok(x.includes('10.00 - 19.00')&&!x.includes('21.00 - 06.00'),tag+' Excel A/B/C/D: column headers keep normal times');}
 // ตารางกะ (สัปดาห์): ช่องวันที่ 17 มีป้าย 🌙 · หัวแถวยังเวลาปกติ
 await closeSet();await p.click('#nav [data-v=schedule]');await p.waitForTimeout(200);
 await p.click('[data-act=team][data-t=A]');await p.click('[data-act=mode][data-m=week]');await p.waitForTimeout(200);
 const wk=(await p.textContent('#main table.wk')).replace(/\s+/g,' ');
 ok(wk.includes('🌙 21.00–06.00')&&wk.includes('🌙 19.00–04.00'),tag+' week view cells show emergency times');
 ok(wk.includes('10.00–19.00')&&!wk.includes('ตั้งแต่'),tag+' week view row headers keep normal times');
 // พนักงาน: เวลาใหม่ ลงเวลาได้โดยไม่ต้องอยู่ในเขต
 await logout();await login('malee','Temp1234!');
 const h0=(await p.textContent('#main')).replace(/\s+/g,' ');
 const m=h0.match(/(21\.00–06\.00|19\.00–04\.00)/);
 ok(!!m,tag+' staff home shows emergency time today ('+(m?m[1]:h0.slice(0,80))+')');
 const st=m&&m[1]==='19.00–04.00'?'19:00':'21:00';
 ok(await p.$('#main [data-act=checkin]')===null,tag+' 10.00: emergency shift not open yet');
 await p.clock.setSystemTime(new Date('2026-12-16T'+(st==='19:00'?'19:10':'21:10')+':00+07:00'));await p.click('#nav [data-v=schedule]');await p.click('#nav [data-v=home]');await p.waitForTimeout(300);
 const ci=await p.$('#main [data-act=checkin]');ok(!!ci,tag+' check-in open at '+st+' +10');
 if(ci){await ci.click();await p.waitForTimeout(300);
   const mt=(await p.evaluate(()=>document.body.innerText)).replace(/\s+/g,' ');
   ok(st==='21:00'?/เข้า 21\.00 – ออก 06\.00/.test(mt):/เข้า 19\.00 – ออก 04\.00/.test(mt),tag+' confirm window shows emergency times');
   ok(!/นอกเขต|ต้องเปิดตำแหน่ง/.test(mt),tag+' no check-in zone required');
   const go=await p.$('[data-act=modal-ok]');if(go){await go.click();await yes();await p.waitForTimeout(400);}
   const a=await p.evaluate(()=>window.__mockdb.attendance.filter(x=>x.emp==='e2'&&x.work_date==='2026-12-16').map(x=>x.shift_id+'|'+x.late_min)[0]);
   ok(!!a&&/\|10$/.test(a),tag+' database: checked in, 10 min after emergency start ('+a+')');}
 await p.click('#nav [data-v=schedule]');await p.waitForTimeout(200);
 const ms=await p.$('.mscell.has[data-d="2026-12-17"]');if(ms){await ms.click();await p.waitForTimeout(150);ok((await p.textContent('#msDet')).includes('กะฉุกเฉิน'),tag+' my schedule marks emergency shift');}
 // ผู้ดูแลยกเลิก: กะที่ลงเวลาแล้วยังคงไว้
 await logout();await login('admin','Admin@2026');await openSet('rota');
 await p.click('[data-act=emg-del]');await p.waitForTimeout(100);
 ok((await p.textContent('#cfbox')).includes('ยกเลิกกะฉุกเฉิน'),tag+' cancel asks to confirm');await yes();
 for(let i=0;i<3;i++){const d=await p.$('[data-act=emg-del]');if(!d)break;await d.click();await yes();}
 ok(await p.$('[data-act=emg-del]')===null&&(await box()).includes('ลงเวลาแล้ว'),tag+' shift already checked in shows "ลงเวลาแล้ว" (no cancel button)');
 const r2=await rows();
 ok(r2.length===1&&r2[0].startsWith('2026-12-16'),tag+' cancelled except the shift already checked in ('+r2.join(',')+')');
 // ทดสอบ: วันเสาร์อย่างเดียว → ทีม A ไม่ทำงาน
 const e=await p.evaluate(async()=>{try{await window.supabase.createClient('x','x').rpc('admin_set_shift_emg',{p_from:'2026-12-19',p_to:'2026-12-20',p_times:{A2:'21:00'}}).then(r=>{if(r.error)throw new Error(r.error.message);});return 'ok';}catch(x){return x.message;}});
 ok(e.includes('ไม่ทำงาน'),tag+' weekend only is rejected ('+e+')');
 await p.close();
}
await b.close();
console.log(errs.length?errs.join('\n'):'NO ERRORS');process.exit(errs.length?1:0);})();
