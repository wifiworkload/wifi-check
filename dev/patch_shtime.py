# 28 ธ.ค. 2569: เปลี่ยนเวลาเริ่ม/เลิกกะทีม B ได้ (มีผลตั้งแต่วันที่เลือก · prod/p_shtime.js)
# ฐานข้อมูล: dev/supabase/shift_times.sql (ตาราง shift_times · shift_st/shift_et · admin_set_shift_b/admin_del_shift_b)
# รันหลัง patch_zone (แก้ app_src.html) ก่อน build_prod · เทสต์ tshiftb
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'app_src.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
rep("/* ---------- leave ---------- */",open(S+'prod/p_shtime.js',encoding='utf-8').read()+"/* ---------- leave ---------- */")
# แกนกลาง: เวลาของกะตามวันที่
rep("function shiftLabel(s){return s.start","function shiftLabel(s,d){if(d)s=shD(s,d);return s.start")
rep("function crosses(s){return","function crosses(s,d){if(d)s=shD(s,d);return")
rep("function startTs(d,s){return Date.parse(d+'T'+s.start+':00+07:00');}","function startTs(d,s){return Date.parse(d+'T'+shD(s,d).start+':00+07:00');}")
rep("function endTs(d,s){return startTs(d,s)+durMin(s)*60000;}","function endTs(d,s){return startTs(d,s)+durMin(shD(s,d))*60000;}")
# ป้ายเวลาในหน้าที่รู้วันที่
rep("shiftLabel(s2)+' '+thDate(dd","shiftLabel(s2,dd)+' '+thDate(dd")
rep("esc(dayShort(r.d))+' · <span class=\"tnum\">'+shiftLabel(r.s)+'","esc(dayShort(r.d))+' · <span class=\"tnum\">'+shiftLabel(r.s,r.d)+'")
rep("info='กะ '+shiftLabel(st.shift)+","info='กะ '+shiftLabel(st.shift,st.date||(st.rec&&st.rec.date))+",2)
rep("shiftLabel(st.next.shift)","shiftLabel(st.next.shift,st.next.date)")
rep("esc(dayShort(a.date))+' กะ '+shiftLabel(shiftById(a.shift));","esc(dayShort(a.date))+' กะ '+shiftLabel(shiftById(a.shift),a.date);")
rep("shiftLabel(shiftById(a.shift))+'</span><br><span class=\"muted small tnum\">เข้า '","shiftLabel(shiftById(a.shift),a.date)+'</span><br><span class=\"muted small tnum\">เข้า '")
rep("if(d===yest&&(!crosses(s)||r.en<=t))return;","if(d===yest&&(!crosses(s,d)||r.en<=t))return;",2)
rep("TEAMS[r.s.team].name+' · '+shiftLabel(r.s)+'</span><br>'+who","TEAMS[r.s.team].name+' · '+shiftLabel(r.s,r.d)+'</span><br>'+who")
rep("['กะ',shiftLabel(sl2)+(crosses(sl2)?","['กะ',shiftLabel(sl2,q[0])+(crosses(sl2,q[0])?")
rep("'กะ '+shiftLabel(sl2)),sub:dayShort(r2.d)+' · '+shiftLabel(sl2)","'กะ '+shiftLabel(sl2,q[0])),sub:dayShort(r2.d)+' · '+shiftLabel(sl2,q[0])")
rep("var head='<h2>แก้ไขกะ '+shiftLabel(s)+' · '","var head='<h2>แก้ไขกะ '+shiftLabel(s,d)+' · '",2)
rep("dayShort(d)+' กะ '+shiftLabel(s)+(del","dayShort(d)+' กะ '+shiftLabel(s,d)+(del")
rep("aria-label=\"แก้ไขกะ '+shiftLabel(s)+' '+dayShort(d)","aria-label=\"แก้ไขกะ '+shiftLabel(s,d)+' '+dayShort(d)")
rep("esc(thDate(d,{day:'numeric',month:'short'}))+' · '+shiftLabel(s)+' ('+TEAMS[s.team].name+')</span>'","esc(thDate(d,{day:'numeric',month:'short'}))+' · '+shiftLabel(s,d)+' ('+TEAMS[s.team].name+')</span>'")
rep("title=\"'+esc(shiftLabel(s)+' '+txt)","title=\"'+esc(shiftLabel(s,d)+' '+txt)")
rep("'<div class=\"dcard\"><div class=\"dhead\"><b class=\"tnum\">'+shiftLabel(s)+'</b><span class=\"muted small\">'+(crosses(s)?","'<div class=\"dcard\"><div class=\"dhead\"><b class=\"tnum\">'+shiftLabel(s,d)+'</b><span class=\"muted small\">'+(crosses(s,d)?")
# ตารางกะของฉัน: รายการของวันนั้นใช้เวลาของวันนั้น
rep("push({s:s,kind:sl.off?","push({s:shD(s,d),kind:sl.off?")
rep("push({s:s,kind:'off'","push({s:shD(s,d),kind:'off'")
# หัวตารางหลายวัน
rep("'<tr><td><b class=\"tnum\">'+shiftLabel(s)+'</b><br><span class=\"muted small\">'+(crosses(s)?'ข้ามคืน':'ในวันเดียว')+'</span></td>'+wk.map","'<tr><td><b class=\"tnum\">'+shLblR(s,wk)+'</b><br><span class=\"muted small\">'+(crosses(s,wk[0])?'ข้ามคืน':'ในวันเดียว')+'</span></td>'+wk.map")
rep("'<tr><td><b class=\"tnum\">'+shiftLabel(s)+'</b><br><span class=\"muted small\">'+TEAMS[s.team].name","'<tr><td><b class=\"tnum\">'+shLblR(s,days)+'</b><br><span class=\"muted small\">'+TEAMS[s.team].name")
rep("'<th class=\"tnum\">'+shiftLabel(s)+'</th>'","'<th class=\"tnum\">'+shLblR(s,visible)+'</th>'")
rep("var when=dayShort(d)+' กะ '+shiftLabel(s)+' ('","var when=dayShort(d)+' กะ '+shiftLabel(s,d)+' ('",2)
rep("TEAMS[r.s.team].name+' · '+shiftLabel(r.s)+'</b><br>","TEAMS[r.s.team].name+' · '+shiftLabel(r.s,r.d)+'</b><br>")
rep("TEAMS[s.team].name+' · '+shiftLabel(s)+'</td><td>'+who","TEAMS[s.team].name+' · '+shiftLabel(s,r.d)+'</td><td>'+who")
rep("TEAMS[r.s.team].name+' '+shiftLabel(r.s)+'</span><br><span class=\"small\"><span c","TEAMS[r.s.team].name+' '+shiftLabel(r.s,r.d)+'</span><br><span class=\"small\"><span c")
rep("esc(dayShort(x.d))+' · '+shiftLabel(x.s)+'</label>","esc(dayShort(x.d))+' · '+shiftLabel(x.s,x.d)+'</label>")
rep("sd(c.x.d)+' '+shiftLabel(c.x.s)","sd(c.x.d)+' '+shiftLabel(c.x.s,c.x.d)")
# หน้าต่างยืนยันลงเวลา: เวลางานของกะวันนั้น
rep("'<div><dt>เวลางานวันนี้</dt><dd class=\"tnum\">เข้า '+s.start.replace(':','.')+' – ออก '+s.end.replace(':','.')+(crosses(s)?",
    "'<div><dt>เวลางานวันนี้</dt><dd class=\"tnum\">เข้า '+shD(s,modal.date).start.replace(':','.')+' – ออก '+shD(s,modal.date).end.replace(':','.')+(crosses(s,modal.date)?")
# ส่งออก Excel/CSV: เวลาของวันนั้น
rep("TEAMS[s.team].name,shiftLabel(s),sl.regular","TEAMS[s.team].name,shiftLabel(s,r.d),sl.regular")
rep("TEAMS[s.team].name,s.start,s.end,r.sl.regular","TEAMS[s.team].name,shD(s,r.d).start,shD(s,r.d).end,r.sl.regular")
rep("TEAMS[s.team].name,s.start,s.end,sl.regular?sl.regular.username","TEAMS[s.team].name,shD(s,d).start,shD(s,d).end,sl.regular?sl.regular.username")
# ตาราง A/B/C/D: หัวคอลัมน์ = เวลาวันแรก · วันที่เริ่มเวลาใหม่ใส่ใน Remark
rep("{v:xgHead(c.s),st:H}","{v:xgHead(shD(c.s,f)),st:H}")
rep("    var row=[{v:XG_DOW[w],st:we?OR:(holOff?HOL:{center:true})},{v:xgDate(d),st:holOff?HOL:{center:true}}],rem=[],lv={};",
    "    var row=[{v:XG_DOW[w],st:we?OR:(holOff?HOL:{center:true})},{v:xgDate(d),st:holOff?HOL:{center:true}}],rem=[],lv={};\n"
    "    if(d>f){var chg=cols.filter(function(c){return xgHead(shD(c.s,d))!==xgHead(shD(c.s,addDays(d,-1)));});if(chg.length)rem.push('เริ่มเวลากะใหม่ '+chg.map(function(c){return xgHead(shD(c.s,d));}).join(' / '));}")
# การ์ดรอบทำงานทีม B: ใช้เวลากะปัจจุบัน + ส่วนตั้งเวลากะ
rep("คนหนึ่งกะ 07.00–19.00 อีกคน 19.00–07.00 · สลับกะทุก 2 สัปดาห์</p>'","คนหนึ่งกะกลางวัน อีกคนกะกลางคืน · สลับกะทุก 2 สัปดาห์</p>'")
rep("<th>ช่วงทำงาน</th><th>07.00–19.00</th><th>19.00–07.00</th>","<th>ช่วงทำงาน</th><th class=\"tnum\">'+shiftLabel(shiftById('B1'))+'</th><th class=\"tnum\">'+shiftLabel(shiftById('B2'))+'</th>")
rep("'<div><label for=\"rotaBDay\">กะ 07.00–19.00 ใน 2 สัปดาห์แรก</label>","'<div><label for=\"rotaBDay\">กะกลางวัน '+shiftLabel(shiftById('B1'))+' ใน 2 สัปดาห์แรก</label>")
rep("<label for=\"rotaBNight\">กะ 19.00–07.00 ใน 2 สัปดาห์แรก</label>","<label for=\"rotaBNight\">กะกลางคืน '+shiftLabel(shiftById('B2'))+' ใน 2 สัปดาห์แรก</label>")
rep("(คนกะ 07.00–19.00 อยู่กลางวันตลอด เช่นคนใหม่)","(คนกะกลางวันอยู่กลางวันตลอด เช่นคนใหม่)")
rep("'+(b||fut?'แก้ไขรอบทีม B':'ตั้งรอบทีม B')+'</button></div><div class=\"err\" id=\"rotaBErr\" role=\"alert\"></div></section>';",
    "'+(b||fut?'แก้ไขรอบทีม B':'ตั้งรอบทีม B')+'</button></div><div class=\"err\" id=\"rotaBErr\" role=\"alert\"></div>'+shbSection()+'</section>';")
# ถามยืนยันก่อนบันทึก/ยกเลิก
rep("'rotab-save':1,","'rotab-save':1,'shb-save':function(){var m=shbCheck();if(m){var er=$('shbErr');if(er)er.textContent=m;return null;}var u=shbUi;return 'เปลี่ยนเวลากะทีม B ตั้งแต่ '+dayShort(getDv('shbFrom',shbDefFrom()))+' เป็น กะกลางวัน '+hmDot(u.ds)+'–'+hmDot(u.de)+' · กะกลางคืน '+hmDot(u.ns)+'–'+hmDot(u.ne)+'?';},'shb-del':function(b){return 'ยกเลิกการเปลี่ยนเวลากะที่จะเริ่ม '+dayShort(b.getAttribute('data-id'))+'?';},")
css="""
/* เวลากะทีม B */
.shb{border-top:1px solid var(--line);padding-top:12px;margin-top:4px}
.shb h3{margin:0}
.shbpre{gap:6px;flex-wrap:wrap}
.shbpre .chip{cursor:pointer;border:1px solid var(--line);font:inherit;font-size:13px;padding:4px 10px}
.shbpre .chip.on{background:var(--brand);border-color:var(--brand);color:#fff}
.shbli{align-items:center;gap:10px}
.shnew{color:var(--brand-strong);font-weight:600}
.shb b.tnum,.shb .nw,.shnew{white-space:nowrap}
"""
rep("</style>",css+"</style>")
open(S+'app_src.html','w',encoding='utf-8').write(s)
print('patch_shtime ok')
