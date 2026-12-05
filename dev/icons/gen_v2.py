# ไอคอนแอปชุดใหม่ (5 ธ.ค. 2569): หรู มินิมอล 20 แบบให้เลือก
# ใช้: python3 dev/icons/gen_v2.py  → dev/icons/v2/NN.svg (512×512 เต็มกรอบ) + ใช้ในหน้าแกลเลอรี
import math,os
D=os.path.dirname(os.path.abspath(__file__))+'/v2/'
os.makedirs(D,exist_ok=True)

def arc(cx,cy,r,a0=-135,a1=-45):
    x0=cx+r*math.cos(math.radians(a0));y0=cy+r*math.sin(math.radians(a0))
    x1=cx+r*math.cos(math.radians(a1));y1=cy+r*math.sin(math.radians(a1))
    return f'M{x0:.1f} {y0:.1f}A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}'

# สี: (ชื่อ, พื้น 2 ระดับ, สีเส้น 2 ระดับ = ไล่โทนบาง ๆ ให้ดูเป็นโลหะ)
PAL={
 'onyx':   ('Onyx · ทอง',        '#1A1A1C','#0B0B0C','#E9D29A','#B08B47'),
 'ivory':  ('Ivory · ดำ',        '#F7F4EE','#ECE7DD','#1B1B1B','#1B1B1B'),
 'navy':   ('Midnight · แชมเปญ', '#16233A','#0B1424','#EFE0B9','#C7AE78'),
 'emerald':('Emerald · ทอง',     '#0F4A3A','#072A21','#E8CF8F','#B48E4A'),
 'graph':  ('Graphite · เงิน',    '#34383E','#1F2226','#F1F3F5','#AEB4BB'),
 'bone':   ('Bone · บรอนซ์',      '#EFE8DC','#E2D8C6','#8C6A40','#5E4526'),
 'wine':   ('Burgundy · ครีม',    '#5A1426','#330A15','#F4E6CF','#D7BE96'),
 'white':  ('White · กรมท่า',     '#FFFFFF','#F1F2F4','#14284B','#14284B'),
 'black':  ('Black · ขาว',        '#141414','#000000','#FAFAFA','#D9D9D9'),
 'sage':   ('Sage · ถ่าน',        '#D5DDCF','#BFCBB8','#22302A','#22302A'),
}
def defs(u,p):
    _,b1,b2,f1,f2=PAL[p]
    return (f'<defs><linearGradient id="{u}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{b1}"/><stop offset="1" stop-color="{b2}"/></linearGradient>'
            f'<linearGradient id="{u}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{f1}"/><stop offset="1" stop-color="{f2}"/></linearGradient></defs>'
            f'<rect width="512" height="512" fill="url(#{u}b)"/>')
S=lambda u,w:f'fill="none" stroke="url(#{u}f)" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'
F=lambda u:f'fill="url(#{u}f)"'

# รูปทรง (เส้นบาง เว้นที่ว่างเยอะ)
def m_wifi(u):        # คลื่นสัญญาณ 3 เส้น + จุด
    cx,cy=256,330
    return f'<g {S(u,20)}><path d="{arc(cx,cy,70)}"/><path d="{arc(cx,cy,130)}"/><path d="{arc(cx,cy,190)}"/></g><circle cx="{cx}" cy="{cy}" r="17" {F(u)}/>'
def m_clockcheck(u):  # วงนาฬิกา + เครื่องหมายถูกเป็นเข็ม
    return f'<circle cx="256" cy="256" r="150" {S(u,14)}/><path d="M190 262L238 308L326 206" {S(u,18)}/>'
def m_w(u):           # อักษร W เส้นเดียว
    return f'<path d="M136 180L196 340L256 216L316 340L376 180" {S(u,20)}/>'
def m_ringwifi(u):    # วงแหวนบาง ครอบคลื่น
    cx,cy=256,300
    return f'<circle cx="256" cy="256" r="176" {S(u,8)}/><g {S(u,16)}><path d="{arc(cx,cy,52)}"/><path d="{arc(cx,cy,100)}"/></g><circle cx="{cx}" cy="{cy}" r="13" {F(u)}/>'
def m_dial(u):        # หน้าปัด 12 จุด + เข็มเดียว
    dots=''.join(f'<circle cx="{256+150*math.cos(math.radians(i*30-90)):.1f}" cy="{256+150*math.sin(math.radians(i*30-90)):.1f}" r="{9 if i%3==0 else 5}" {F(u)}/>' for i in range(12))
    return dots+f'<path d="M256 256L256 150M256 256L322 290" {S(u,14)}/><circle cx="256" cy="256" r="12" {F(u)}/>'
def m_arccheck(u):    # คลื่นเดียวเหนือเครื่องหมายถูก
    return f'<path d="{arc(256,330,170,-150,-30)}" {S(u,14)}/><path d="M176 300L234 356L340 244" {S(u,22)}/>'
def m_frame(u):       # กรอบสี่เหลี่ยมบาง + คลื่น (เหมือนตราประทับ)
    cx,cy=256,316
    return f'<rect x="116" y="116" width="280" height="280" rx="36" {S(u,8)}/><g {S(u,16)}><path d="{arc(cx,cy,60)}"/><path d="{arc(cx,cy,112)}"/></g><circle cx="{cx}" cy="{cy}" r="13" {F(u)}/>'
def m_wring(u):       # W ในวงแหวน
    return f'<circle cx="256" cy="256" r="170" {S(u,8)}/><path d="M166 200L208 318L256 230L304 318L346 200" {S(u,16)}/>'
def m_halfsun(u):     # ครึ่งวงกลมเต็ม (พระอาทิตย์/สัญญาณ) แบบแบนเรียบ
    return f'<path d="M126 330A130 130 0 0 1 386 330Z" {F(u)}/><path d="M96 378H416" {S(u,12)}/>'
def m_dotarcs(u):     # คลื่นมุมเอียง แบบตัวอักษรย่อ
    cx,cy=170,342
    return f'<g {S(u,18)}><path d="{arc(cx,cy,90,-90,0)}"/><path d="{arc(cx,cy,150,-90,0)}"/><path d="{arc(cx,cy,210,-90,0)}"/></g><circle cx="{cx}" cy="{cy}" r="20" {F(u)}/>'

ICONS=[ # (รูปทรง, สี, ชื่อรูปทรง)
 (m_wifi,'onyx','คลื่นสัญญาณ'),(m_clockcheck,'ivory','นาฬิกา + ถูก'),(m_w,'navy','อักษร W'),(m_ringwifi,'emerald','วงแหวน + คลื่น'),
 (m_dial,'graph','หน้าปัด'),(m_arccheck,'bone','คลื่น + ถูก'),(m_frame,'wine','ตราประทับ'),(m_wring,'white','W ในวงแหวน'),
 (m_halfsun,'black','ครึ่งวง'),(m_dotarcs,'sage','คลื่นมุม'),(m_clockcheck,'onyx','นาฬิกา + ถูก'),(m_wifi,'ivory','คลื่นสัญญาณ'),
 (m_wring,'navy','W ในวงแหวน'),(m_dial,'emerald','หน้าปัด'),(m_ringwifi,'graph','วงแหวน + คลื่น'),(m_w,'bone','อักษร W'),
 (m_arccheck,'wine','คลื่น + ถูก'),(m_dotarcs,'white','คลื่นมุม'),(m_frame,'black','ตราประทับ'),(m_halfsun,'emerald','ครึ่งวง'),
]
out=[]
for i,(fn,p,name) in enumerate(ICONS,1):
    u=f'i{i}'
    body=defs(u,p)+fn(u)
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">{body}</svg>'
    open(D+f'{i:02d}.svg','w').write(svg)
    out.append((i,PAL[p][0],name,svg))
if __name__=='__main__':print(len(out),'icons →',D)
