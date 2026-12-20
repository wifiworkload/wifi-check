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
    for i,st in enumerate(starts):
        v=ws.cell(1,3+i).value
        if v:leg[v.split(' = ')[1]]=v.split(' = ')[0]
    out[sn]={'legend':leg,'head':[c.value for c in ws[2]],'rows':ws.max_row-2,'freeze':ws.freeze_panes,'checked':0,'gray':0}
    for r in range(3,ws.max_row+1):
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
