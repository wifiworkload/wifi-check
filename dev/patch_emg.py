# 28 ธ.ค. 2569: กะฉุกเฉินทีม A — เปลี่ยนเวลากะชั่วคราวเป็นช่วงวัน (prod/p_emg.js)
# กะ 08.30 → 19.00–04.00 หรือ 21.00–06.00 · กะอื่น → 21.00–06.00 · การ์ดอยู่ในการ์ดหมุนกะทีม A
# ฐานข้อมูล: dev/supabase/shift_emg.sql (ตาราง shift_day_times · shift_st/shift_et · zone_req · admin_set_shift_emg/admin_del_shift_emg)
# รันหลัง patch_shtime (แก้ app_src.html) ก่อน build_prod · เทสต์ temg
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'app_src.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
rep("/* ---------- leave ---------- */",open(S+'prod/p_emg.js',encoding='utf-8').read()+"/* ---------- leave ---------- */")
# แกนกลาง: เวลาของวันนั้น = ฉุกเฉินก่อน · base=true → เวลาปกติ (หัวตาราง, SHIFTS ของวันนี้)
rep("""function shD(s,d){
  if(!s||!d)return s;shBase(s);
  var r=shRow(d,s.id),st=r?r.start:s.b0,en=r?r.end:s.b1;
  if(st===s.start&&en===s.end)return s;
  var o={};for(var k in s)o[k]=s[k];o.start=st;o.end=en;return o;
}""","""function shD(s,d,base){
  if(!s||!d)return s;shBase(s);
  var x=base?null:emRow(d,s.id),r=shRow(d,s.id),st=x?x.start:r?r.start:s.b0,en=x?x.end:r?r.end:s.b1;
  if(st===s.start&&en===s.end&&!x)return s;
  var o={};for(var k in s)o[k]=s[k];o.start=st;o.end=en;if(x)o.emg=true;return o;
}""")
rep("var x=shD(shBase(s),t),st=x.start,en=x.end;","var x=shD(shBase(s),t,true),st=x.start,en=x.end;")
rep("""  var a=shiftLabel(s,days[0]),z=shiftLabel(s,days[days.length-1]);
  if(a===z)return a;
  var ch=days.find(function(d){return shiftLabel(s,d)!==a;});
  return a+'<br><span class="small shnew">ตั้งแต่ '+esc(thDate(ch,{day:'numeric',month:'short'}))+' '+shiftLabel(s,ch)+'</span>';""",
"""  var L=function(d){return shiftLabel(shD(s,d,true));},a=L(days[0]),z=L(days[days.length-1]);
  if(a===z)return a;
  var ch=days.find(function(d){return L(d)!==a;});
  return a+'<br><span class="small shnew">ตั้งแต่ '+esc(thDate(ch,{day:'numeric',month:'short'}))+' '+L(ch)+'</span>';""")
rep("(crosses(s,wk[0])?","(crosses(shD(s,wk[0],true))?")
# เขตลงเวลา: วันกะฉุกเฉินไม่บังคับ
rep("  if(state.holidays&&state.holidays[d])return false;\n  var r=c.rules[sid];","  if(state.holidays&&state.holidays[d])return false;\n  if(emRow(d,sid))return false; // กะฉุกเฉิน: ไม่บังคับเขต (เหมือนกะกลางคืน)\n  var r=c.rules[sid];")
# การ์ดหมุนกะทีม A: ส่วนกะฉุกเฉิน
rep("'<button class=\"btn sec\" data-act=\"rota-off\">ปิดการหมุนกะ</button>':'')+'</div><div class=\"err\" id=\"rotaErr\" role=\"alert\"></div></section>';",
    "'<button class=\"btn sec\" data-act=\"rota-off\">ปิดการหมุนกะ</button>':'')+'</div><div class=\"err\" id=\"rotaErr\" role=\"alert\"></div>'+emgSection()+'</section>';")
# ตารางกะ: ป้ายกะฉุกเฉินในช่อง
rep("function cellHtml(d,s,admin){","function cellHtml(d,s,admin){var h=cellHtml0(d,s,admin),g=emTag(s,d,true);return g?h.replace(/(<\\/(button|div)>)$/,g+'$1'):h;}\nfunction cellHtml0(d,s,admin){")
rep("return '<button class=\"sb '+slotCls(r)+'\"'+dk('slot:'+r.d+'|'+r.s.id)+'><b>'+who+'</b>'","return '<button class=\"sb '+slotCls(r)+'\"'+dk('slot:'+r.d+'|'+r.s.id)+'><b>'+who+'</b>'+emTag(r.s,r.d,true)")
rep("'<div class=\"dcard\"><div class=\"dhead\"><b class=\"tnum\">'+shiftLabel(s,d)+'</b>","'<div class=\"dcard\"><div class=\"dhead\"><b class=\"tnum\">'+shiftLabel(s,d)+'</b>'+emTag(s,d)+'")
rep("return '<span class=\"ml'+(sl.off?' off':'')+'\" title=\"'","return '<span class=\"ml'+(sl.off?' off':'')+(emRow(d,s.id)?' emg':'')+'\" title=\"'")
# ตารางกะของฉัน
rep("'<div class=\"msd'+(x.kind==='off'?' off':'')+'\"><div class=\"row between\"><b class=\"tnum\">'+shiftLabel(x.s)+'</b>","'<div class=\"msd'+(x.kind==='off'?' off':'')+'\"><div class=\"row between\"><b class=\"tnum\">'+shiftLabel(x.s)+'</b>'+(x.s.emg?' <span class=\"chip emg\">กะฉุกเฉิน</span>':'')+'")
# ตาราง A/B/C/D: หัวคอลัมน์ = เวลาปกติ · ช่องที่เป็นกะฉุกเฉินบอกเวลา + Remark
rep("{v:xgHead(shD(c.s,f)),st:H}","{v:xgHead(shD(c.s,f,true)),st:H}")
rep("var chg=cols.filter(function(c){return xgHead(shD(c.s,d))!==xgHead(shD(c.s,addDays(d,-1)));});if(chg.length)rem.push('เริ่มเวลากะใหม่ '+chg.map(function(c){return xgHead(shD(c.s,d));}).join(' / '));}",
    "var chg=cols.filter(function(c){return xgHead(shD(c.s,d,true))!==xgHead(shD(c.s,addDays(d,-1),true));});if(chg.length)rem.push('เริ่มเวลากะใหม่ '+chg.map(function(c){return xgHead(shD(c.s,d,true));}).join(' / '));}")
rep("rem=[],lv={};\n    if(d>f){","rem=[],lv={},emL=[];\n    if(d>f){")
rep("      if(fx)txt+=' ('+c.flex.start.replace(':','.')+'–'+c.flex.end.replace(':','.')+')';",
    "      if(fx)txt+=' ('+c.flex.start.replace(':','.')+'–'+c.flex.end.replace(':','.')+')';\n"
    "      var em=!fx&&emRow(d,c.s.id);if(em){txt+=' ('+hmDot(em.start)+'–'+hmDot(em.end)+')';emL.push(hmDot(shD(c.s,d,true).start)+' → '+hmDot(em.start)+'–'+hmDot(em.end));}")
rep("    if(hol)rem.unshift(hol);","    if(emL.length)rem.push('กะฉุกเฉิน '+emL.join(' / '));\n    if(hol)rem.unshift(hol);")
# ช่องวันที่คู่ (เริ่ม ≤ สิ้นสุด) · เลือกวันในป๊อปอัปแล้วไม่เด้งขึ้นบน (ทุกช่องวันที่ในป๊อปอัป)
rep("lvFrom:['lvFrom','lvTo'],lvTo:['lvFrom','lvTo']};","lvFrom:['lvFrom','lvTo'],lvTo:['lvFrom','lvTo'],emgFrom:['emgFrom','emgTo'],emgTo:['emgFrom','emgTo']};")
rep("if(!b||!dp||dp.id!=='shbFrom')return;","if(!b||!dp||!document.querySelector('#main section.spop.open'))return;")
# ถามยืนยัน
rep("'rotab-save':1,","'rotab-save':1,'emg-save':function(){var m=emgCheck();if(m){var er=$('emgErr');if(er)er.textContent=m;return null;}return emgAsk();},'emg-del':function(b){var x=String(b.getAttribute('data-id')).split('|');return 'ยกเลิกกะฉุกเฉิน '+dayShort(x[0])+(x[1]&&x[1]>x[0]?' – '+dayShort(x[1]):'')+' (กลับไปใช้เวลากะปกติ)?';},")
css="""
/* กะฉุกเฉินทีม A */
.emg{border-top:1px solid var(--line);padding-top:12px;margin-top:4px}
.emg h3{margin:0}
.emgli{align-items:center;gap:10px}
.emgrows{display:flex;flex-direction:column;gap:8px}
.emgr{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.emgn{min-width:118px}
.emgseg{display:flex;gap:6px;flex-wrap:wrap}
.emgseg .chip{cursor:pointer;border:1px solid var(--line);font:inherit;font-size:13px;padding:4px 10px}
.emgseg .chip.on{background:var(--brand);border-color:var(--brand);color:#fff}
.emg .nw,.emg b.tnum{white-space:nowrap}
.chip.emg{background:#3b2f6b;color:#e9e2ff;border-color:#3b2f6b;white-space:nowrap}
.chip.emg.sm{font-size:11px;padding:1px 6px;margin-top:2px}
.ml.emg i{background:#7a5cff!important}
"""
rep("</style>",css+"</style>")
open(S+'app_src.html','w',encoding='utf-8').write(s)
print('patch_emg ok')
