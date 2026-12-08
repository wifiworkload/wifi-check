# แคชหน้าแอปในเครื่อง (service worker) + แถบ "มีเวอร์ชันใหม่ · แตะเพื่อโหลด"
# รันหลัง patch_skel (แก้ dev/index.html) ก่อน i18n · โค้ดอยู่ใน prod/p_sw.js · ตัว service worker = dev/sw.js (deploy ต้อง copy ไปที่ราก)
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'index.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)
css="""<style>
#swbar{position:fixed;left:0;right:0;margin:0 auto;width:max-content;white-space:nowrap;bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:9999;max-width:calc(100% - 32px);border:0;border-radius:999px;padding:11px 18px;background:var(--ink);color:var(--surface);font:inherit;font-size:14px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer}
</style>
</head>"""
rep('</head>',css)
rep('(async function boot(){',open(S+'prod/p_sw.js',encoding='utf-8').read()+'(async function boot(){')
open(S+'index.html','w',encoding='utf-8').write(s)
print('ok')
