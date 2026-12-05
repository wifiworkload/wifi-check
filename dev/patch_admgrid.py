# 5 ธ.ค. 2569: Admin tool แบบตารางไอคอน แบ่งหมวด (หัวข้อ + ไอคอนวงกลม 3 ช่องต่อแถว) · ปุ่มกรองหมวดขึ้นบรรทัดใหม่ได้ ไม่ต้องเลื่อนข้าง
# โค้ดอยู่ใน prod/p_acc.js (settingsAcc) · ไฟล์นี้ใส่ CSS
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'app_src.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
css="""
/* Admin tool: ตารางไอคอนแบ่งหมวด */
#main .settabs{display:flex;flex-wrap:wrap;gap:8px;overflow:visible;max-width:100%}
#main .settabs button{font:inherit;font-weight:600;font-size:14px;line-height:1;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:9px 14px;min-height:36px;cursor:pointer;white-space:nowrap}
#main .settabs button[aria-selected="true"]{background:var(--brand-strong);border-color:var(--brand-strong);color:var(--on-strong)}
#main .settabs button:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
.setsecs{display:flex;flex-direction:column;gap:18px}
.setsec[hidden]{display:none}
.setsech{margin:0 0 10px 2px;font-size:13px;font-weight:700;letter-spacing:.06em;color:var(--muted)}
.setsecs .setgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.setsecs .stile{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;padding:18px 8px 16px;min-height:124px;border-radius:18px;background:var(--surface);border:1px solid var(--line);box-shadow:0 1px 2px rgba(0,0,0,.04);transition:transform .12s,border-color .12s}
.setsecs .stile[hidden]{display:none}
.setsecs .stile:hover{border-color:var(--brand)}
.setsecs .stile:active{transform:scale(.97)}
.setsecs .stile:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
.setsecs .stic{position:relative;width:52px;height:52px;border-radius:50%;background:var(--brand-soft);color:var(--brand-strong);display:grid;place-items:center}
.setsecs .stl{font-weight:600;font-size:15px;line-height:1.25;color:var(--ink)}
.stbd{position:absolute;top:-4px;right:-10px;font:700 10px/1 inherit;font-style:normal;padding:4px 6px;border-radius:999px;background:#D93B30;color:#fff;box-shadow:0 0 0 2px var(--surface)}
.stbd.on{background:#F5B301;color:#2B2100}
@media (max-width:640px){.setsecs .setgrid{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.setsecs .stile{min-height:112px;padding:14px 6px 12px;border-radius:16px}.setsecs .stl{font-size:13.5px}.setsecs .stic{width:48px;height:48px}}
@media (prefers-reduced-motion:reduce){.setsecs .stile{transition:none}}
"""
rep('#dpbox .overlay{z-index:50}','#dpbox .overlay{z-index:50}'+css)
open(S+'app_src.html','w',encoding='utf-8').write(s);print('admgrid patch ok')
