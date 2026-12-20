# ตรวจไฟล์ Excel แบบตาราง A/B/C/D เทียบกับไฟล์ส่งออกตารางกะแบบเดิม (ใช้โดย txlgrid.js)
import sys,json,openpyxl
g=openpyxl.load_workbook(sys.argv[1]);o=openpyxl.load_workbook(sys.argv[2]).active
out={'sheets':g.sheetnames,'err':[]}
E=out['err']
old={}
hd=[c.value for c in o[1]]
for r in o.iter_rows(min_row=2,values_only=True):
    d=dict(zip(hd,r));old[(d['date'],d['team'],d['shift_start'])]=d
MON=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม']
def iso(t):
    a=t.split(' ');return '%s-%02d-%02d'%(a[2],MON.index(a[1])+1,int(a[0]))
for sn,team,starts in (('Team A','ทีม A',['10:00','18:00','23:30','08:30']),('Team B','ทีม B',['07:00','19:00'])):
    ws=g[sn];leg={}
    hr=1
    while ws.cell(hr,1).value!='DAY':hr+=1
    lr=hr-1;d0=hr+1
    for i,st in enumerate(starts):
        v=ws.cell(lr,3+i).value
        if v:leg[v.split(' = ')[1]]=v.split(' = ')[0]
    out[sn]={'legend':leg,'head':[c.value for c in ws[hr]],'hr':hr,'freeze':ws.freeze_panes,'checked':0,'gray':0}
    end=d0
    while ws.cell(end,2).value:end+=1
    out[sn]['rows']=end-d0
    lvc={}
    for r in range(d0,end):
        for k in range(len(leg)):
            v=ws.cell(r,len(starts)+4+k).value
            if v:lvc[(k,v)]=lvc.get((k,v),0)+1
    # สรุปการลาด้านบน (แถว 1 ชื่อ · แถว 2 หัว · แถว 3.. รายคน)
    sm={}
    if 'สรุปการลา' not in str(ws.cell(1,1).value):E.append(sn+' แถว 1 ไม่ใช่สรุปการลา')
    for r in range(3,3+len(leg)):
        sm[ws.cell(r,2).value]=[ws.cell(r,c).value for c in range(3,8)]
    out[sn]['summary']=sm
    names=list(leg.keys())
    for k,nm in enumerate(names):
        e=[lvc.get((k,'พักร้อน'),0),lvc.get((k,'ลากิจ'),0),lvc.get((k,'ลาป่วย'),0),lvc.get((k,'หยุด'),0)]
        if sm.get(nm)!=e+[sum(e)]:E.append('%s สรุปการลาของ %s = %s ควรเป็น %s'%(sn,nm,sm.get(nm),e+[sum(e)]))
    out[sn]['b1']=[ws.cell(r,3).value for r in range(d0,end)]
    for r in range(d0,end):
        dt=iso(ws.cell(r,2).value);dow=ws.cell(r,1).value
        for i,st in enumerate(starts):
            c=ws.cell(r,3+i);v=c.value or '';fill=c.fill.fgColor.rgb if c.fill and c.fill.fill_type=='solid' else None
            od=old.get((dt,team,st))
            if od is None:
                if v and fill!='FFF4B183':E.append('%s %s %s: มีค่า %s แต่ไม่มีกะ'%(sn,dt,st,v))
                if dow in('Sat','Sun') and fill=='FFA6A6A6':out[sn]['gray']+=1
                continue
            who=od['cover_name'] if od['status']=='หยุด' else od['regular_name']
            exp=leg.get(who,who or '—')
            if v.split(' (')[0]!=exp:E.append('%s %s %s: ได้ %s ควรเป็น %s'%(sn,dt,st,v,exp))
            out[sn]['checked']+=1
print(json.dumps(out,ensure_ascii=False))
