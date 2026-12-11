# กระดิ่ง: กดอ่านแจ้งเตือนแล้วรายการไม่เด้งกลับขึ้นบนสุด (11 ธ.ค. 2569)
# renderChrome สร้างแถบบนใหม่ทั้งแถบ (รวมรายการแจ้งเตือน) → ตำแหน่งเลื่อนหาย · จำไว้ก่อนสร้างใหม่แล้วใส่คืน
# รันหลัง patch_sw (แก้ dev/index.html) ก่อน i18n · เทสต์ tbell
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'index.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
rep("  shell.classList.add('in');top.className='topbar in';\n  var u=unread(),t=bkk(now());\n",
    "  shell.classList.add('in');top.className='topbar in';\n"
    "  var bp0=top.querySelector('.pop'),bsc=bp0?bp0.scrollTop:0,bfe=document.activeElement,bfid=bp0&&bfe&&bp0.contains(bfe)?bfe.getAttribute('data-id'):null; // จำตำแหน่งเลื่อนของรายการแจ้งเตือน\n"
    "  var u=unread(),t=bkk(now());\n")
rep("  nav.hidden=!!me.mustChange;\n",
    "  var bp1=bellOpen&&top.querySelector('.pop');\n"
    "  if(bp1){if(bsc)bp1.scrollTop=bsc;if(bfid){var bfb=bp1.querySelector('[data-id=\"'+bfid+'\"]');if(bfb)try{bfb.focus({preventScroll:true});}catch(e){}}}\n"
    "  nav.hidden=!!me.mustChange;\n")
open(S+'index.html','w',encoding='utf-8').write(s)
print('ok')
