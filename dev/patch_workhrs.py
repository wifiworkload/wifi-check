# 6 ธ.ค. 2569: ชั่วโมงทำงานนับเฉพาะเวลาในกะ (workMs ใน prod/p_detail.js)
# มาก่อนเริ่มกะ/ออกหลังจบกะ ไม่นับ · มาสาย/ออกก่อน หักออก · ใช้ทุกที่: ประวัติ รายงาน สถิติ รายละเอียด Excel
import re
p='app_src.html';s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
rep("var ms=recs.reduce(function(sum,a){return sum+(a.out?a.out-a.in:0);},0);","var ms=recs.reduce(function(sum,a){return sum+workMs(a);},0);")
rep("if(a.out){var hrs=(a.out-a.in)/3600000;","if(a.out){var hrs=workMs(a)/3600000;")
rep("a&&a.out?((a.out-a.in)/3600000).toFixed(2):''","a&&a.out?(workMs(a)/3600000).toFixed(2):''")
rep("var ms=cntFin.reduce(function(sum,r){return sum+(r.rec.out?r.rec.out-r.rec.in:0);},0);","var ms=cntFin.reduce(function(sum,r){return sum+workMs(r.rec);},0);")
rep("r.rec&&r.rec.out?((r.rec.out-r.rec.in)/3600000).toFixed(1):'—'","r.rec&&r.rec.out?(workMs(r.rec)/3600000).toFixed(1):'—'")
assert not re.search(r"out-[a-z.]*\.in\b",s.replace('Math.max(0,a.out-a.in)','')),re.findall(r".{40}out-[a-z.]*\.in\b.{20}",s)
open(p,'w',encoding='utf-8').write(s)
print('patch_workhrs ok')
