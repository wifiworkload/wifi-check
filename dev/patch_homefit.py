# หน้าลงเวลา: จอเตี้ย (เช่น iPhone SE) ปุ่มเข้า/ออกงานไม่เล็กกว่าเดิม · จอเล็กมาก + ตัวอักษรใหญ่ ไม่ต้องเลื่อน
# - เข้าโหมดกะทัดรัด (tight) เร็วขึ้น: เมื่อปุ่มจะเล็กกว่า 250 (เดิม 200)
# - โหมดกะทัดรัด: กล่องเวลาเข้า–ออกงานเป็นแถวเดียวเล็ก ๆ, ซ่อนบรรทัดกฎเวลา, นาฬิกาเล็กลง
# - ยังไม่พออีก (จอ 320 + ตัวอักษรใหญ่) → ซ่อนบรรทัดวันที่ + ปุ่มเล็กได้ถึง 128 (ชั้นที่ 2: tight2)
# รันหลัง patch_rotafix ก่อน build_prod · เทสต์ thome, tmobile
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'app_src.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
rep("var ringRO=null,ringTight=false;","var ringRO=null,ringTight=false,ringTight2=false;")
rep("  card.classList.toggle('tight',ringTight);\n","  card.classList.toggle('tight',ringTight);card.classList.toggle('tight2',ringTight2);\n")
rep("  if(!ringTight&&room<200){ringTight=true;card.classList.add('tight');requestAnimationFrame(fitRing);return;}\n",
    "  if(!ringTight&&room<250){ringTight=true;card.classList.add('tight');requestAnimationFrame(fitRing);return;}\n"
    "  if(ringTight&&!ringTight2&&room<170){ringTight2=true;card.classList.add('tight2');requestAnimationFrame(fitRing);return;}\n")
# ชั้นที่ 2 ยังไม่พอ (เช่น ข้อความกะถัดไปยาว 3 บรรทัด): ปุ่มเล็กได้ถึง 128 (เดิมต่ำสุด 150) + ตัวหนังสือในปุ่มเล็กลงตาม
rep("  var want=Math.floor(Math.max(ringTight?150:170,Math.min(maxW,room)));","  var want=Math.floor(Math.max(ringTight2?128:ringTight?150:170,Math.min(maxW,room)));")
rep("window.addEventListener('orientationchange',function(){ringTight=false;});","window.addEventListener('orientationchange',function(){ringTight=false;ringTight2=false;});")
rep("else if(me&&view==='home'){ringTight=false;fitRing();}","else if(me&&view==='home'){ringTight=false;ringTight2=false;fitRing();}")
css="""
/* หน้าลงเวลา โหมดกะทัดรัด: เวลาเข้า–ออกงานเป็นแถวเดียว */
.card.hero.tight .iotimes{gap:6px;margin-top:2px}
.card.hero.tight .iotimes span{flex-direction:row;gap:6px;min-width:0;padding:2px 10px;align-items:baseline}
.card.hero.tight .iotimes b{font-size:16px}
.card.hero.tight .iotimes small{font-size:12px}
.card.hero.tight2>p.muted.center:first-child{display:none}
.card.hero.tight2 .ring{margin:6px auto}
.card.hero.tight2 .ring button span{font-size:clamp(22px,calc(var(--rw)*.19),44px)}
.card.hero.tight2 .ring button small{font-size:clamp(12px,calc(var(--rw)*.1),19px)}
"""
rep('#dpbox .overlay{z-index:50}','#dpbox .overlay{z-index:50}'+css)
open(S+'app_src.html','w',encoding='utf-8').write(s);print('homefit patch ok')
