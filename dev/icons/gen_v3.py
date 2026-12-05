# ไอคอนแอปชุดที่ 3 (5 ธ.ค. 2569): แนวเดียวกับแบบที่ 20 ของชุด v2 (พื้นสีเข้ม + รูปเรขาคณิตทึบสีทอง แบนเรียบ)
# 30 แบบ หลายทรงเรขาคณิต · แบบที่ 20 เดิมเก็บไว้ที่ dev/icons/v2/20.svg
# ใช้: python3 dev/icons/gen_v3.py → dev/icons/v3/NN.svg (512×512)
import math,os
D=os.path.dirname(os.path.abspath(__file__))+'/v3/'
os.makedirs(D,exist_ok=True)

# พื้น 2 ระดับ (ไล่เฉียง) + ทอง 2 ระดับ (ไล่ให้ดูเป็นโลหะ)
PAL={
 'emerald':('Emerald · ทอง',   '#0F4A3A','#072A21','#E8CF8F','#B48E4A'),
 'forest': ('Forest · ทอง',    '#1E3B2C','#0E1F17','#EAD49A','#B8924F'),
 'navy':   ('Midnight · ทอง',  '#16233A','#0B1424','#EFE0B9','#C7AE78'),
 'onyx':   ('Onyx · ทอง',      '#1A1A1C','#0B0B0C','#E9D29A','#B08B47'),
 'wine':   ('Burgundy · ทอง',  '#5A1426','#330A15','#F1DDB0','#C9A467'),
 'teal':   ('Deep teal · ทอง', '#0E3D44','#062327','#E8D29B','#B38F50'),
}
def defs(u,p):
    _,b1,b2,f1,f2=PAL[p]
    return (f'<defs><linearGradient id="{u}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{b1}"/><stop offset="1" stop-color="{b2}"/></linearGradient>'
            f'<linearGradient id="{u}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{f1}"/><stop offset="1" stop-color="{f2}"/></linearGradient></defs>'
            f'<rect width="512" height="512" fill="url(#{u}b)"/>')
F=lambda u:f'fill="url(#{u}f)"'
S=lambda u,w:f'fill="none" stroke="url(#{u}f)" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'
def pt(cx,cy,r,a):return cx+r*math.cos(math.radians(a)),cy+r*math.sin(math.radians(a))
def band(cx,cy,r0,r1,a0=180,a1=360):  # ปล้องครึ่งวง (วงแหวนทึบ) จากมุม a0 ถึง a1
    x0,y0=pt(cx,cy,r1,a0);x1,y1=pt(cx,cy,r1,a1);x2,y2=pt(cx,cy,r0,a1);x3,y3=pt(cx,cy,r0,a0)
    lg=1 if (a1-a0)%360>180 else 0
    return f'M{x0:.1f} {y0:.1f}A{r1} {r1} 0 {lg} 1 {x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}A{r0} {r0} 0 {lg} 0 {x3:.1f} {y3:.1f}Z'
def sector(cx,cy,r,a0,a1):
    x0,y0=pt(cx,cy,r,a0);x1,y1=pt(cx,cy,r,a1);lg=1 if (a1-a0)%360>180 else 0
    return f'M{cx} {cy}L{x0:.1f} {y0:.1f}A{r} {r} 0 {lg} 1 {x1:.1f} {y1:.1f}Z'

# ---- 30 ทรง ----
def s01(u): # ครึ่งวง + เส้นขอบฟ้า (แบบที่ 20) สูงขึ้น + จุด
    return f'<path d="M136 318A120 120 0 0 1 376 318Z" {F(u)}/><path d="M104 362H408" {S(u,12)}/>'
def s02(u): # ครึ่งวง 3 ปล้อง (สัญญาณทึบ)
    return ''.join(f'<path d="{band(256,340,r0,r1)}" {F(u)}/>' for r0,r1 in [(0,58),(84,120),(146,182)])
def s03(u): # ครึ่งวงซ้อนเหลื่อม (ขึ้น-ลง)
    return f'<path d="M116 292A140 140 0 0 1 396 292Z" {F(u)}/><path d="M176 316A80 80 0 0 0 336 316Z" {F(u)}/>'
def s04(u): # วงกลมทึบ + เส้นตัดล่าง (พระอาทิตย์ตก)
    return f'<path d="{sector(256,276,130,180,360)}" {F(u)}/><path d="M126 306H386M156 340H356M196 374H316" {S(u,12)}/>'
def s05(u): # เสี้ยววงกลม 1/4 ซ้อน 3 ชั้น (มุมซ้ายล่าง)
    return ''.join(f'<path d="{band(150,362,r0,r1,270,360)}" {F(u)}/>' for r0,r1 in [(0,70),(96,140),(166,210)])
def s06(u): # สี่เหลี่ยมขนมเปียกปูน + จุด
    return f'<path d="M256 112L400 256L256 400L112 256Z" {F(u)}/><circle cx="256" cy="256" r="34" fill="url(#{u}b)"/>'
def s07(u): # สามเหลี่ยมยอดโค้ง (ภูเขา + พระอาทิตย์)
    return f'<path d="M96 372L216 196L292 300L332 252L416 372Z" {F(u)}/><circle cx="352" cy="168" r="34" {F(u)}/>'
def s08(u): # วงแหวนครึ่งบน + ครึ่งล่างทึบ (สลับ)
    return f'<path d="{band(256,256,100,140,180,360)}" {F(u)}/><path d="{sector(256,256,140,0,180)}" {F(u)}/>'
def s09(u): # วงกลม 2 วงซ้อน (สุริยุปราคา)
    return f'<circle cx="256" cy="256" r="140" {F(u)}/><circle cx="268" cy="244" r="120" fill="url(#{u}b)"/>'
def s10(u): # เสี้ยวพระจันทร์ + จุด
    return f'<path d="M300 116A150 150 0 1 0 396 360A130 130 0 1 1 300 116Z" {F(u)}/><circle cx="352" cy="196" r="20" {F(u)}/>'
def s11(u): # กรอบสี่เหลี่ยมมนบาง + ครึ่งวงทึบข้างใน
    return f'<rect x="120" y="120" width="272" height="272" rx="48" {S(u,10)}/><path d="M176 316A80 80 0 0 1 336 316Z" {F(u)}/>'
def s12(u): # ครึ่งวงกลม 2 ชิ้นหันหลังชนกัน (นาฬิกาทราย)
    return f'<path d="M156 136H356A100 100 0 0 1 156 136Z" {F(u)}/><path d="M156 376H356A100 100 0 0 0 156 376Z" {F(u)}/>'
def s13(u): # พาย 3/4 (นาฬิกา 45 นาที)
    return f'<path d="{sector(256,256,140,-90,180)}" {F(u)}/><circle cx="256" cy="256" r="140" {S(u,8)}/>'
def s14(u): # วงกลมทึบ + วงแหวนบางรอบนอก
    return f'<circle cx="256" cy="256" r="92" {F(u)}/><circle cx="256" cy="256" r="150" {S(u,10)}/>'
def s15(u): # แท่ง 3 แท่งปลายมน (สัญญาณแท่ง)
    return ''.join(f'<rect x="{x}" y="{y}" width="58" height="{372-y}" rx="29" {F(u)}/>' for x,y in [(140,280),(227,212),(314,140)])
def s16(u): # หกเหลี่ยม + ครึ่งวงข้างใน
    pts=' '.join(f'{256+150*math.cos(math.radians(a)):.1f},{256+150*math.sin(math.radians(a)):.1f}' for a in range(-90,270,60))
    return f'<polygon points="{pts}" {F(u)}/><path d="M196 300A60 60 0 0 1 316 300Z" fill="url(#{u}b)"/>'
def s17(u): # โค้งรุ้ง 2 ชั้น + เส้นฐาน
    return f'<path d="{band(256,330,70,110)}" {F(u)}/><path d="{band(256,330,136,176)}" {F(u)}/><path d="M80 370H432" {S(u,10)}/>'
def s18(u): # สี่เหลี่ยมจัตุรัส 4 ช่อง ช่องหนึ่งเป็นวงกลม (ตารางกะ)
    return (f'<rect x="132" y="132" width="110" height="110" rx="20" {F(u)}/><rect x="270" y="132" width="110" height="110" rx="20" {F(u)}/>'
            f'<rect x="132" y="270" width="110" height="110" rx="20" {F(u)}/><circle cx="325" cy="325" r="55" {F(u)}/>')
def s19(u): # วงกลมผ่าครึ่งแนวตั้ง (ทึบ/เส้น) = กลางวัน-กลางคืน
    return f'<path d="M256 116A140 140 0 0 0 256 396Z" {F(u)}/><circle cx="256" cy="256" r="140" {S(u,10)}/>'
def s20(u): # ครึ่งวงลอยเหนือเส้น 2 เส้น (ขอบฟ้าคู่)
    return f'<path d="M156 290A100 100 0 0 1 356 290Z" {F(u)}/><path d="M112 330H400M152 370H360" {S(u,12)}/>'
def s21(u): # หยดน้ำ/หมุดหัวกลม (ตำแหน่ง) ทึบ + รูวงกลม
    return f'<path d="M256 412C256 412 140 300 140 220A116 116 0 0 1 372 220C372 300 256 412 256 412Z" {F(u)}/><circle cx="256" cy="220" r="44" fill="url(#{u}b)"/>'
def s22(u): # วงกลม 3 วงเรียงลง (จังหวะ) ใหญ่→เล็ก
    return f'<circle cx="200" cy="200" r="84" {F(u)}/><circle cx="318" cy="300" r="56" {F(u)}/><circle cx="378" cy="384" r="26" {F(u)}/>'
def s23(u): # สามเหลี่ยมคว่ำ + ครึ่งวง (ถ้วยรางวัลแบบนามธรรม)
    return f'<path d="M136 160H376L256 360Z" {F(u)}/><path d="M196 400H316" {S(u,14)}/>'
def s24(u): # วงกลมเจาะเสี้ยว 1/4 (คีย์/พาย)
    return f'<path d="{sector(256,256,140,0,270)}" {F(u)}/><path d="{sector(276,236,100,270,360)}" {F(u)}/>'
def s25(u): # สี่เหลี่ยมมนเอียง 2 ชิ้นซ้อน (สลับกะ)
    return f'<rect x="150" y="150" width="160" height="160" rx="36" {F(u)}/><rect x="222" y="222" width="140" height="140" rx="32" {S(u,12)}/>'
def s26(u): # ปล้องโค้ง 4 ส่วนรอบวง (หน้าปัด)
    return ''.join(f'<path d="{band(256,256,96,140,a+8,a+82)}" {F(u)}/>' for a in (-90,0,90,180))
def s27(u): # ครึ่งวงกลมแนวตั้ง 2 ชิ้นหันหน้าเข้า (ตัว W/คลื่นนามธรรม)
    return f'<path d="M126 196A64 64 0 0 0 254 196Z" {F(u)}/><path d="M258 196A64 64 0 0 0 386 196Z" {F(u)}/><path d="M126 316A64 64 0 0 1 254 316Z" {F(u)}/><path d="M258 316A64 64 0 0 1 386 316Z" {F(u)}/>'
def s28(u): # ครึ่งวงใหญ่ + จุดเล็กด้านบน (ดวงอาทิตย์ + ดาว)
    return f'<path d="M116 360A140 140 0 0 1 396 360Z" {F(u)}/><circle cx="256" cy="150" r="22" {F(u)}/>'
def s29(u): # วงแหวนหนา เปิดช่อง + จุดกลาง (นาฬิกาเรียบ)
    return f'<path d="{band(256,256,110,148,-60,240)}" {F(u)}/><circle cx="256" cy="256" r="36" {F(u)}/>'
def s30(u): # เส้นขอบฟ้า + ครึ่งวงจมครึ่ง (ดวงอาทิตย์ขึ้น) + 5 รัศมีสั้น
    rays=''.join(f'<path d="M{pt(256,320,166,a)[0]:.1f} {pt(256,320,166,a)[1]:.1f}L{pt(256,320,200,a)[0]:.1f} {pt(256,320,200,a)[1]:.1f}" {S(u,14)}/>' for a in (-160,-125,-90,-55,-20))
    return f'<path d="M146 320A110 110 0 0 1 366 320Z" {F(u)}/><path d="M96 352H416" {S(u,12)}/>'+rays

SH=[s01,s02,s03,s04,s05,s06,s07,s08,s09,s10,s11,s12,s13,s14,s15,s16,s17,s18,s19,s20,s21,s22,s23,s24,s25,s26,s27,s28,s29,s30]
NAMES=['ครึ่งวง + ขอบฟ้า','ครึ่งวง 3 ปล้อง','ครึ่งวงซ้อนขึ้น-ลง','อาทิตย์ตก','เสี้ยวมุม 3 ชั้น','ข้าวหลามตัด','ภูเขา + อาทิตย์','วงแหวน + ครึ่งทึบ','สุริยุปราคา','จันทร์เสี้ยว',
       'กรอบ + ครึ่งวง','นาฬิกาทราย','พาย 3/4','จุด + วงแหวน','แท่งสัญญาณ','หกเหลี่ยม','รุ้ง 2 ชั้น','ตาราง 4 ช่อง','กลางวัน-กลางคืน','ขอบฟ้าคู่',
       'หมุดตำแหน่ง','จุด 3 จังหวะ','ถ้วยนามธรรม','วงกลมเจาะมุม','สี่เหลี่ยมสลับ','หน้าปัด 4 ส่วน','คลื่นสี่ครึ่งวง','อาทิตย์ + ดาว','วงแหวนเปิด','อาทิตย์ขึ้น']
# สี: ส่วนใหญ่ Emerald แบบที่ 20 · สลับโทนเข้มอื่นบ้างให้เลือก
PALS=['emerald','emerald','navy','emerald','teal','onyx','emerald','wine','navy','onyx',
      'emerald','forest','emerald','teal','emerald','navy','emerald','forest','onyx','emerald',
      'wine','emerald','onyx','teal','emerald','navy','forest','emerald','emerald','teal']
out=[]
for i,(fn,p,name) in enumerate(zip(SH,PALS,NAMES),1):
    u=f'j{i}'
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">{defs(u,p)+fn(u)}</svg>'
    open(D+f'{i:02d}.svg','w').write(svg)
    out.append((i,PAL[p][0],name,svg))
if __name__=='__main__':print(len(out),'icons →',D)
