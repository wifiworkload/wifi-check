# วันลา (28 พ.ย. 2569): สิทธิ์วันลารายคน · ผู้ดูแลลาแทน · กติกาวันลาใหม่ + เลือกจำนวนวัน · เมนู "ลา" · การ์ดในหน้าตั้งค่าระบบ (prod/p_leaveq.js)
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'app_src.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
# หน้าขอลาเดิม → ใช้ viewLeave ใหม่ใน p_leaveq.js
i=s.index('function viewLeave(){');j=s.index('function submitLeave(){',i);s=s[:i]+s[j:]
rep("/* ---------- leave ---------- */",open(S+'prod/p_leaveq.js',encoding='utf-8').read()+"/* ---------- leave ---------- */")
rep("var lv={type:'vac',reason:'',err:'',ok:''}","var lv={type:'vac',len:1,reason:'',err:'',ok:''}")
# ผู้ดูแล: หน้า "ลา" + ปุ่มลาแทนพนักงาน
rep("  return '<div class=\"stack\"><div><h1>คำขอลา</h1><p class=\"muted\">อนุมัติแล้วระบบจะตั้งกะเป็นหยุดและระบุผู้ทำแทนในตารางให้อัตโนมัติ</p></div>'+",
    "  return '<div class=\"stack\"><div><h1>ลา</h1><p class=\"muted\">อนุมัติแล้วระบบจะตั้งกะเป็นหยุดและระบุผู้ทำแทนในตารางให้อัตโนมัติ</p></div>'+lvAdmHtml()+")
# รายการลา: ป้ายเมื่อผู้ดูแลบันทึกให้
rep("+esc(LEAVE_TH[l.type])+'</b> <span class=\"muted small tnum\">'","+esc(LEAVE_TH[l.type])+'</b>'+(l.byAdmin?' <span class=\"chip late\">ผู้ดูแลบันทึกให้</span>':'')+' <span class=\"muted small tnum\">'")
# เมนู: ขอลา / คำขอลา → ลา
rep("['leaves','คำขอลา','bag']","['leaves','ลา','bag']")
rep("['leave','ขอลา','bag']","['leave','ลา','bag']")
rep("{v:'leaves',label:'คำขอลา',","{v:'leaves',label:'ลา',",2)
rep("{v:'leave',label:'ขอลา'}","{v:'leave',label:'ลา'}",2)
# ปฏิทินเลือกวัน: วันที่ที่ไม่ได้อยู่เป็นคู่ (เช่น laFrom, holD, clrFrom) ต้องจำค่าที่เลือกด้วย (เดิมเลือกแล้วไม่เปลี่ยน)
rep("function onDate(id,val){\n  var p=PAIRS[id];\n  if(p){","function onDate(id,val){\n  var p=PAIRS[id];\n  if(!p)dv[id]=val;\n  if(p){")
# ผู้ดูแล: การ์ดคำขอลาแสดงขั้นตอนด้วย
rep("    return '<article class=\"card lvcard\">'+leaveRow(l,true)+act+panel+'</article>';","    return '<article class=\"card lvcard\">'+leaveRow(l,true)+lvFlow(l)+act+panel+'</article>';")
# หน้าตั้งค่าระบบ: การ์ดตั้งค่าวันลา
rep("    holCard()+clrCard()+","    holCard()+lvqCard()+clrCard()+")
css="""
/* วันลา */
.ibtn{display:inline-flex;align-items:center;gap:8px}.ibtn svg{flex:none}
.ibtn:active .sendic{transform:translate(3px,-3px)}.sendic{transition:transform .15s}
.lvitem{border-bottom:1px solid var(--line);padding-bottom:8px}.lvitem .li{border-bottom:0}
.lvitem.new{animation:lvnew 1.6s ease-out;border-radius:10px}
@keyframes lvnew{0%{background:var(--brand-soft)}100%{background:transparent}}
.lvflow{list-style:none;margin:4px 0 2px;padding:0;display:flex;align-items:flex-start;gap:0;font-size:13px}
.fs{flex:1;display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;position:relative;min-width:0}
.fs+.fs::before{content:"";position:absolute;top:12px;right:50%;width:100%;height:2px;background:var(--line);z-index:0}
.fs.done+.fs::before,.fs.done+.fs.cur::before{background:var(--brand-strong)}
.fdot{position:relative;z-index:1;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--surface-2);color:var(--muted);border:2px solid var(--line);font-weight:700;font-size:12px}
.fs.done .fdot{background:var(--brand-strong);border-color:var(--brand-strong);color:var(--on-strong)}
.fs.cur .fdot{border-color:var(--amber);background:var(--late-soft)}
.fs.cur .fdot i{width:8px;height:8px;border-radius:50%;background:var(--amber);animation:fpulse 1.4s ease-in-out infinite}
.fs.bad .fdot{background:var(--off);border-color:var(--off);color:#fff}
.fs.off .fdot{opacity:.6}
.fs.cx .fdot{background:var(--muted);border-color:var(--muted);color:#fff}.fs.cx .flab{color:var(--ink);font-weight:600}
.flab{display:flex;flex-direction:column;line-height:1.25;color:var(--muted)}.flab small{font-size:11px}
.fs.done .flab,.fs.cur .flab,.fs.bad .flab{color:var(--ink);font-weight:600}
.fs.cur .flab{color:var(--late)}
@keyframes fpulse{0%,100%{transform:scale(.7);opacity:.6}50%{transform:scale(1.25);opacity:1}}
@media (prefers-reduced-motion:reduce){.lvitem.new,.fs.cur .fdot i{animation:none}}
section.spop.open>*{flex-shrink:0}
.lenst{display:flex;align-items:center;gap:10px;min-height:44px}.lenst b{min-width:56px;text-align:center}
.lenst .btn{min-width:44px;font-size:18px;font-weight:700}
.sbseg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.sbseg button{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:12px;padding:6px 2px;cursor:pointer;min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1.2}
.sbseg button b{font-weight:600;font-size:13px}.sbseg button .small{font-size:11px;opacity:.8}
.sbseg button[aria-pressed="true"]{background:var(--brand-strong);color:var(--on-strong);border-color:var(--brand-strong)}
.dfix{cursor:default;gap:8px;justify-content:flex-start}
.lvrule{margin-top:-4px}
.lvqt td,.lvqt th{white-space:nowrap}
.lvqpick{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px 12px;padding-left:4px}
.lvqlog{max-height:260px;overflow:auto}
.lvbrow{flex-wrap:wrap;gap:6px 14px}.lvbn{min-width:120px;flex:1 1 120px}
.lvbm{display:grid;grid-template-columns:repeat(3,minmax(90px,1fr));gap:10px;flex:3 1 300px}
.lvbx{display:flex;flex-direction:column;gap:3px;min-width:0}
.lvbar{position:relative;height:8px;border-radius:4px;background:var(--surface-2);overflow:hidden}
.lvbar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px}.lvbar i.p{opacity:.35}
"""
rep('#dpbox .overlay{z-index:50}','#dpbox .overlay{z-index:50}'+css)
open(S+'app_src.html','w',encoding='utf-8').write(s);print('leaveq patch ok')
