# ล็อกคนไว้กะเดิม (ไม่หมุน) ส่วนคนอื่นหมุนต่อ — ทีม A (rota_periods.fixed) + ทีม B (rota_b.fixed = ไม่สลับกลางวัน/กลางคืน)
# ตรรกะอยู่ใน prod/p_rota.js (rotIdx/isFixed) · SQL dev/supabase/rota_fixed.sql · เทสต์ trotafix
# ไฟล์นี้: ปุ่ม แก้ไข/ยกเลิก ล้างค่าติ๊กที่ค้าง + CSS · รันหลัง patch_dsum ก่อน build_prod
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'app_src.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
rep("    case 'rota-edit':rotaEdit=true;renderView();break;","    case 'rota-edit':rotaEdit=true;rotaFix=null;renderView();break;")
rep("    case 'rota-cancel':rotaEdit=false;rotaWeek=null;renderView();break;","    case 'rota-cancel':rotaEdit=false;rotaWeek=null;rotaFix=null;renderView();break;")
rep("    case 'rotab-edit':rotaBEdit=true;renderView();break;","    case 'rotab-edit':rotaBEdit=true;rotaBFix=null;renderView();break;")
rep("    case 'rotab-cancel':rotaBEdit=false;rotaBStart=null;renderView();break;","    case 'rotab-cancel':rotaBEdit=false;rotaBStart=null;rotaBFix=null;renderView();break;")
css="""
/* ล็อกกะ */
.rfix{display:flex;align-items:center;gap:6px;margin:6px 0 0;font-size:13.5px;font-weight:500;color:var(--muted);cursor:pointer}
.rfix input{width:18px;height:18px;margin:0;accent-color:var(--brand-strong)}
.rfix:has(input:checked){color:var(--ink);font-weight:600}
.rlock{font-size:12px}
"""
rep('#dpbox .overlay{z-index:50}','#dpbox .overlay{z-index:50}'+css)
open(S+'app_src.html','w',encoding='utf-8').write(s);print('rotafix patch ok')
