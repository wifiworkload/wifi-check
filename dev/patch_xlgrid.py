# ส่งออกตารางกะแบบตาราง A/B/C/D (ทีม A + ทีม B แยกชีต) · prod/p_xlgrid.js
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'app_src.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
i=s.index('/* schedule */\nfunction cellHtml')
s=s[:i]+open(S+'prod/p_xlgrid.js',encoding='utf-8').read()+'\n'+s[i:]
rep("""'<div class="row">'+xlBtn('xl-sched','ดาวน์โหลด Excel')+'<span class="ok" id="expMsg" role="status"></span></div><p class="muted small">แก้ในไฟล์ Excel แล้วนำเข้ากลับมาได้ที่การ์ดด้านล่าง (อย่าแก้ชื่อหัวคอลัมน์แถวแรก)</p>'+""",
    """'<div class="row">'+xlBtn('xl-sched','ดาวน์โหลด Excel')+xlBtn('xl-grid','แบบตาราง A/B/C/D')+'<span class="ok" id="expMsg" role="status"></span></div><p class="muted small">แก้ในไฟล์ Excel แล้วนำเข้ากลับมาได้ที่การ์ดด้านล่าง (อย่าแก้ชื่อหัวคอลัมน์แถวแรก)</p>'+'<p class="muted small">แบบตาราง A/B/C/D: ไฟล์เดียว แยกชีต Team A / Team B · ตัวอักษรเรียงตามลำดับในหน้าพนักงาน · ไว้ดูหรือพิมพ์ (นำเข้ากลับไม่ได้)</p>'+""")
rep("""    case 'xl-sched':""","""    case 'xl-grid':var gf=getDv('expFrom',mondayOf(bkk(now()).date)),gt=getDv('expTo',gf);if(!gf||!gt||gf>gt){$('expMsg').textContent='เลือกช่วงวันที่ให้ถูกต้อง';break;}if(Math.round((Date.parse(gt)-Date.parse(gf))/864e5)>365){$('expMsg').textContent='เลือกได้ไม่เกิน 1 ปี';break;}xlGrid(gf,gt);toast('กำลังดาวน์โหลด Excel','ตารางกะ A/B/C/D '+sd(gf)+' – '+sd(gt));break;
    case 'xl-sched':""")
open(S+'app_src.html','w',encoding='utf-8').write(s);print('xlgrid patch ok')
