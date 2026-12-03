# พนักงานเห็นเฉพาะกะของตัวเอง (3 ธ.ค. 2569): หน้าตารางกะของพนักงาน = ตารางกะของฉัน (prod/p_mysched.js)
# หน้าลงเวลา "กะของฉัน" ไม่บอกชื่อคนที่ทำแทน/ถูกแทน (ผู้ดูแลยังเห็นชื่อ)
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'app_src.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
rep("function viewSchedule(){\n","/* ---------- ตารางกะของพนักงาน ---------- */\n"+open(S+'prod/p_mysched.js',encoding='utf-8').read()+"function viewSchedule(){\n  if(me.role!=='admin')return viewMySched(); // พนักงานเห็นเฉพาะกะของตัวเอง\n")
rep("(r.kind==='cover'?'<span class=\"chip\">ทำแทน '+esc(fn(r.other))+'</span>':'<span class=\"chip off\">หยุด · '+esc(fn(r.other))+' ทำแทน</span>')",
    "(me.role!=='admin'&&r.kind==='cover'?'<span class=\"chip\">ทำแทน</span>':r.kind==='cover'?'<span class=\"chip\">ทำแทน '+esc(fn(r.other))+'</span>':r.other&&(me.role==='admin'||ST().showCover)?'<span class=\"chip off\">หยุด · '+esc(fn(r.other))+' ทำแทน</span>':'<span class=\"chip off\">หยุด</span>')")
css="""
/* ตารางกะของฉัน (พนักงาน) */
.msgrid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.msgrid.msh span{text-align:center;font-size:13px;color:var(--muted);padding:2px 0}
.mscell{all:unset;box-sizing:border-box;min-height:74px;border:1px solid var(--line);border-radius:10px;padding:6px;display:flex;flex-direction:column;gap:4px;background:var(--surface);cursor:pointer;min-width:0;overflow:hidden}
.mscell.pad{border:0;background:none;cursor:default}
.mscell.na{background:repeating-linear-gradient(135deg,var(--hatch) 0 6px,transparent 6px 12px)}
.mscell.tod{border-color:var(--brand-strong)}
.mscell.sel{box-shadow:0 0 0 2px var(--brand-strong) inset}
.mscell:focus-visible{outline:2px solid var(--brand);outline-offset:1px}
.msn{font-weight:700;font-size:14px}
.mschip{display:inline-block;font-size:12px;line-height:1.3;padding:2px 6px;border-radius:6px;background:var(--brand-soft);color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mschip.cov{background:#DCE8F8;color:#173A66}
.mschip.off{background:var(--off-soft);color:var(--off)}
.mshol{font-size:11px;color:var(--off);font-weight:600;line-height:1.2}
.msd{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}.msd.off{background:var(--off-soft)}
.msd p{margin:0}
.mswk.sel{background:var(--surface-2)}.mswk.tod .when{font-weight:700}
.mstop{align-items:center}.mspick select{width:auto;min-width:190px;font-weight:600}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.mswk .small{margin-left:6px}
.mshol{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
@media (max-width:640px){.mscell{min-height:58px;padding:4px}.mschip{font-size:11px;padding:1px 3px;text-overflow:clip}.mschip .msl{display:none}.msgrid{gap:4px}.mshol{font-size:10px}}
"""
rep('#dpbox .overlay{z-index:50}','#dpbox .overlay{z-index:50}'+css)
open(S+'app_src.html','w',encoding='utf-8').write(s);print('mysched patch ok')
