# หน้าโครง (skeleton) ตอนเปิดแอป แทนหน้าว่าง/โลโก้ — แสดงทันทีจาก HTML ก่อนโหลดสคริปต์
# · สคริปต์เล็กใน <head> ใส่ธีมของบัญชีล่าสุด (กันกะพริบ) + เลือกแบบโครง data-skel = admin | staff | login
# · ใน body มีโครง 3 แบบ (แสดงแบบเดียวตาม data-skel) · บูต: มี session → คงโครงไว้จนโหลดข้อมูลเสร็จ (ไม่โชว์หน้าล็อกอินแวบ)
# · ล็อกอินแล้วจำแบบไว้ใน localStorage 'wc-skel' (ออกจากระบบ → wc-last-uid หาย → ใช้แบบหน้าล็อกอิน)
# รันหลัง build_prod (แก้ dev/index.html) ก่อน i18n
import os as _os; S=_os.path.dirname(_os.path.abspath(__file__))+'/'
s=open(S+'index.html',encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    n=s.count(a);assert n==count,(n,a[:100]);s=s.replace(a,b)

head="""<style>
/* หน้าโครงตอนเปิดแอป (skeleton) */
.skel{display:none}
html[data-skel=staff] .skel.k-staff,html[data-skel=admin] .skel.k-admin,html[data-skel=login] .skel.k-login{display:block}
.sk{display:block;border-radius:12px;background:linear-gradient(90deg,var(--surface-2) 25%,var(--line) 50%,var(--surface-2) 75%);background-size:200% 100%;animation:skw 1.3s ease-in-out infinite}
@keyframes skw{0%{background-position:150% 0}100%{background-position:-50% 0}}
@media (prefers-reduced-motion:reduce){.sk{animation:none}}
.sktop{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:40px}
.sktop .r{display:flex;gap:10px}
.skc{border-radius:50%!important}
.skrow{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}
.skcard{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:16px;margin-top:12px;display:grid;gap:12px}
.sknav{position:fixed;left:0;right:0;bottom:0;z-index:25;display:flex;justify-content:space-around;gap:8px;border-top:1px solid var(--line);background:var(--surface);padding:10px max(16px,env(safe-area-inset-left,0px)) calc(10px + env(safe-area-inset-bottom,0px))}
.sknav .sk{width:44px;height:34px}
.sklogin{max-width:380px;margin:8vh auto 0;display:grid;gap:14px;justify-items:center}
.vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
</style>
<script>(function(){var R=document.documentElement,k='login';try{var L=localStorage,u=L.getItem('wc-last-uid'),c=null;if(u)try{c=JSON.parse(L.getItem('wc-u-'+u)||'null');}catch(x){}
var t=(c&&c.theme)||L.getItem('shift-checkin-theme')||'';if(t==='custom'){var q=null;try{q=c&&c.custom?c.custom:JSON.parse(L.getItem('wc-custom')||'null');}catch(x){}t=q&&q.base?q.base:'';}
if(t)R.setAttribute('data-theme',t);var w=u&&L.getItem('wc-skel');if(w==='admin'||w==='staff')k=w;}catch(e){}R.setAttribute('data-skel',k);})();</script>
</head>"""
rep("</head>",head)

B=lambda h,w='100%',r='':'<span class="sk'+(' skc' if r=='c' else '')+'" style="height:%s;width:%s"></span>'%(h,w)
nav='<div class="sknav">'+B('34px','44px')*5+'</div>'
staff=('<div class="skel k-staff">'+B('20px','55%')+'<div style="height:10px"></div>'+B('230px','100%')+
  '<div class="skrow">'+B('70px')+B('70px')+'</div><div class="skcard">'+B('16px','40%')+B('14px','90%')+B('14px','75%')+'</div>'+nav+'</div>')
admin=('<div class="skel k-admin">'+B('20px','45%')+'<div class="skrow">'+B('86px')+B('86px')+B('86px')+B('86px')+'</div>'+
  '<div class="skcard">'+B('16px','35%')+B('170px')+'</div><div class="skcard">'+B('16px','40%')+B('44px')+B('44px')+B('44px')+'</div>'+nav+'</div>')
login=('<div class="skel k-login"><div class="sklogin">'+B('72px','72px','c')+B('22px','50%')+'<div style="height:6px"></div>'+
  B('48px')+B('48px')+B('50px')+'</div></div>')
rep('<header class="topbar" id="top"></header>','<header class="topbar" id="top"><div class="sktop">'+B('26px','130px')+'<span class="r">'+B('38px','38px','c')+B('38px','38px','c')+'</span></div></header>')
rep('<main id="main"></main>','<main id="main"><div role="status" aria-busy="true"><span class="vh">Loading…</span>'+staff+admin+login+'</div></main>')
open(S+'index.html','w',encoding='utf-8').write(s);print('skel patch ok')
