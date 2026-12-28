# 23 ธ.ค. 2569: เขตลงเวลา (บังคับตำแหน่งในกะที่เลือก) + แจ้งเตือนลงเวลาเข้า/ออกงาน (prod/p_zone.js)
# ฐานข้อมูล: dev/supabase/zone_remind.sql (zone_req/zone_miss ใน check_in/check_out · remind_tick ทุกนาที)
# รันหลัง patch_xlgrid (แก้ app_src.html) ก่อน build_prod · เทสต์ tzone
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'app_src.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
rep("/* ---------- leave ---------- */",open(S+'prod/p_zone.js',encoding='utf-8').read()+"/* ---------- leave ---------- */")
rep("holCard()+lvqCard()+dsumCard()+","holCard()+lvqCard()+zoneCard()+remCard()+dsumCard()+")
# กระดิ่งของพนักงาน: สวิตช์ปิดเตือนลงเวลาของตัวเอง
rep("swRow('bell-notify',me.notify!==false,'แจ้งเตือนในเว็บ (เด้งและตัวเลข)')+","swRow('bell-notify',me.notify!==false,'แจ้งเตือนในเว็บ (เด้งและตัวเลข)')+remindRow()+")
# ผู้ดูแลไม่เห็นแจ้งเตือนลงเวลาของพนักงาน (ฐานข้อมูลกรองด้วย RLS แล้ว กันซ้ำในเว็บ)
rep("return me.role==='admin'||n.to.indexOf(me.id)>=0;","return (me.role==='admin'&&n.kind!=='remind')||n.to.indexOf(me.id)>=0;")
css="""
/* เขตลงเวลา */
#zoneCard .zh{margin:6px 0 0;font-size:15px}
.zplace{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.zplace .fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) 7.5em;gap:8px}
@media (max-width:640px){.zplace .fields{grid-template-columns:minmax(0,1fr) 7em}.zplace .fields .zpc{grid-column:1/-1;order:-1}}
.zpl{margin:0;overflow-wrap:anywhere}
.zrteam{display:flex;flex-direction:column;gap:6px}
.zrrow{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
.zrs{min-width:7.5em;font-size:14px}
.zrd{display:flex;flex-wrap:wrap;gap:4px}
.zday{all:unset;box-sizing:border-box;cursor:pointer;min-width:34px;height:34px;padding:0 6px;border-radius:999px;border:1px solid var(--line);display:inline-flex;align-items:center;justify-content:center;font-size:13px;color:var(--muted)}
.zday.on{background:var(--brand);border-color:var(--brand);color:#fff;font-weight:600}
.zday:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
#remCard .remh{margin:-2px 0 6px}
#remCard .remts{display:flex;flex-wrap:wrap;gap:8px 14px;margin:0 0 12px}
#remCard .remt{display:flex;flex-direction:column;gap:4px;font-size:.86rem;flex:1 1 150px;min-width:0}
#remCard .remt select{width:100%}
#remCard .remt select:disabled{opacity:.5}
"""
rep('#dpbox .overlay{z-index:50}','#dpbox .overlay{z-index:50}'+css)
open(S+'app_src.html','w',encoding='utf-8').write(s);print('zone patch ok')
