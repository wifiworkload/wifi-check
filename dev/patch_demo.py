# 5 ธ.ค. 2569: Mode DEMO (prod/p_demo.js) + ตัวเลขบนไอคอนแอป / Web Push (prod/p_push.js)
#  + "ไม่มีคนทำแทน" ตอนอนุมัติลา + Operation / ผู้ดูแลที่มาทำแทน ไม่ต้องลงเวลา (ไม่นับว่าขาด/ไม่มีบันทึก)
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'app_src.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
rep("/* ---------- leave ---------- */",open(S+'prod/p_demo.js',encoding='utf-8').read()+open(S+'prod/p_push.js',encoding='utf-8').read()+"/* ---------- leave ---------- */")
rep("bkCard()+geoTestCard()+clrCard()+","bkCard()+geoTestCard()+demoCard()+clrCard()+")
# อนุมัติลา: เลือก "ไม่มีคนทำแทน" ได้
rep("""  return '<option value="">— เลือกผู้ทำงานแทน —</option>'+grp('Operation""",
    """  return '<option value="">— เลือกผู้ทำงานแทน —</option>'+'<option value="none"'+(selected==='none'?' selected':'')+'>— ไม่มีคนทำแทน (หยุด) —</option>'+grp('Operation""")
# คนที่มาทำแทนเป็น Operation / ผู้ดูแล → ไม่ต้องลงเวลา (k = 'exempt')
rep("  else if(t<st)k='future';\n","  else if(w.team==='OPS'||w.role==='admin')k='exempt'; // ทำแทนโดย Operation / ผู้ดูแล: ไม่ต้องลงเวลา\n  else if(t<st)k='future';\n")
rep("    case 'waiting':return '<span class=\"chip mute\">รอเข้างาน</span>';","    case 'waiting':return '<span class=\"chip mute\">รอเข้างาน</span>';\n    case 'exempt':return '<span class=\"chip mute\">ไม่ต้องลงเวลา</span>';")
rep("  if(r.k==='noshow')return 'warn';\n  return 'future';","  if(r.k==='noshow')return 'warn';\n  if(r.k==='exempt')return 'ok';\n  return 'future';")
rep("r.k==='missing'?'ไม่มีบันทึก':''","r.k==='missing'?'ไม่มีบันทึก':r.k==='exempt'?'ไม่ต้องลงเวลา':''")
rep("return {missing:'ไม่มีบันทึก',noshow:'ยังไม่เข้างาน',","return {exempt:'ไม่ต้องลงเวลา',missing:'ไม่มีบันทึก',noshow:'ยังไม่เข้างาน',")
# แถบบน: ตัวเลขบนไอคอนแอป + ป้าย DEMO (ผู้ดูแล)
rep("function renderChrome(){\n","function renderChrome(){\n  syncBadge(); // ตัวเลขบนไอคอนแอป = แจ้งเตือนที่ยังไม่อ่าน\n")
rep("""  top.innerHTML=brandHtml()+'<div class="top-right">'+
    '<div class="user">'""","""  top.innerHTML=brandHtml()+(me.role==='admin'&&demoActive()?'<button class="demopill" data-act="demo-go" title="Mode DEMO เปิดอยู่: ระบบลงเวลาแทนพนักงาน">DEMO</button>':'')+'<div class="top-right">'+
    '<div class="user">'""")
rep("swRow('bell-push',!!me.push,'แจ้งเตือนของเครื่อง (ขณะเปิดแอป)')",
    "swRow('bell-push',!!me.push,'แจ้งเตือนของเครื่อง (แม้ปิดแอป)')+swRow('bell-badge',badgeOn(),'ตัวเลขบนไอคอนแอป')+'<p class=\"muted small bellhint\">iPhone: เพิ่มเว็บไปยังหน้าจอโฮม แล้วเปิดจากไอคอนก่อน จึงจะเปิดแจ้งเตือนและตัวเลขได้</p>'")
css="""
/* Mode DEMO */
.demopill{all:unset;cursor:pointer;font:700 11px/1 inherit;letter-spacing:.08em;padding:5px 8px;border-radius:999px;background:#F5B301;color:#2B2100;margin-left:8px;align-self:center;flex:none}
.demopill:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
.demosum{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding-top:10px}
.bellhint{margin:4px 2px 0}
"""
rep('#dpbox .overlay{z-index:50}','#dpbox .overlay{z-index:50}'+css)
open(S+'app_src.html','w',encoding='utf-8').write(s);print('demo patch ok')
