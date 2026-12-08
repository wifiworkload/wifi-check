# 8 ธ.ค. 2569: สรุปการเข้างานประจำวัน (prod/p_dsum.js) — หน้าต่างสรุปเด้งให้ผู้ดูแลวันละครั้ง + การ์ดตั้งค่าใน Admin tool › กฎ
# ฐานข้อมูล: dev/supabase/daily_summary.sql (summary_tick ทุกนาที → แจ้งเตือน + Web Push เฉพาะผู้ดูแล)
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'app_src.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
rep("/* ---------- leave ---------- */",open(S+'prod/p_dsum.js',encoding='utf-8').read()+"/* ---------- leave ---------- */")
rep("    holCard()+lvqCard()+bkCard()+geoTestCard()+demoCard()+clrCard()+","    holCard()+lvqCard()+dsumCard()+bkCard()+geoTestCard()+demoCard()+clrCard()+")
rep("CLOSE='[data-act=modal-cancel],[data-act=det-close],[data-act=pw-close],[data-act=dp-close]'","CLOSE='[data-act=modal-cancel],[data-act=det-close],[data-act=pw-close],[data-act=dp-close],[data-act=dsum-close]'")
css="""
/* สรุปการเข้างานประจำวัน */
#dsumbox .overlay{z-index:44}
.dsm{width:min(720px,100%)}
.dsteam{border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--surface)}
.dshd{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;margin-bottom:4px}
.dshd h3{margin:0;font-size:17px}
.dscnt{display:flex;flex-wrap:wrap;gap:6px}
.dslist{list-style:none;margin:0;padding:0}
.dsrow{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px 12px;padding:9px 0;border-top:1px solid var(--line)}
.dsrow:first-child{border-top:0}
.dsn{display:flex;flex-direction:column;min-width:0}
.dst{display:flex;flex-direction:column;align-items:flex-end;gap:3px;text-align:right;margin-left:auto}
.dschips{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end}
.dslv{margin:8px 0 0}
.dsm .dft{justify-content:flex-end}
#dsumTime{font-size:16px;min-width:8em}
"""
rep('#dpbox .overlay{z-index:50}','#dpbox .overlay{z-index:50}'+css)
open(S+'app_src.html','w',encoding='utf-8').write(s);print('dsum patch ok')
