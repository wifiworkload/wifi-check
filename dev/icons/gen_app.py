# ไอคอนแอปจริง (5 ธ.ค. 2569): แบบที่ 30 ของชุด v3 "อาทิตย์ขึ้น" (Deep teal · ทอง)
# ใช้: python3 dev/icons/gen_app.py && node dev/icons/render_app.js → dev/icons/app/*.png
#   any   = มุมมน (Android/เบราว์เซอร์)  · full = เต็มกรอบ (iPhone ตัดมุมเอง)
#   mask  = เต็มกรอบ ย่อรูปให้อยู่ในวงปลอดภัย 80% (Android maskable)
import os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import gen_v3 as g
D=os.path.dirname(os.path.abspath(__file__))+'/app/'
os.makedirs(D,exist_ok=True)
P='teal';u='a'
_,b1,b2,f1,f2=g.PAL[P]
grad=(f'<defs><linearGradient id="{u}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{b1}"/><stop offset="1" stop-color="{b2}"/></linearGradient>'
      f'<linearGradient id="{u}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{f1}"/><stop offset="1" stop-color="{f2}"/></linearGradient></defs>')
art=g.s30(u)
def svg(rx,scale):
    # รูปเดิมกินช่วง y≈120–358 → เลื่อนลง 17 ให้อยู่กลาง แล้วย่อรอบจุดกลาง
    tf=f'translate(256 256) scale({scale}) translate(-256 -239)'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">{grad}'
            f'<rect width="512" height="512" rx="{rx}" fill="url(#{u}b)"/><g transform="{tf}">{art}</g></svg>')
open(D+'any.svg','w').write(svg(112,1))
open(D+'full.svg','w').write(svg(0,1))
open(D+'mask.svg','w').write(svg(0,0.8))
print('ok →',D)
