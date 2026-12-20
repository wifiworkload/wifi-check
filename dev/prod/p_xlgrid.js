/* ---------- ส่งออกตารางกะแบบตาราง A/B/C/D (Admin tool › ส่งออกตารางกะ) ----------
   ไฟล์เดียว 2 ชีต: Team A · Team B · แต่ละคนได้ตัวอักษร A, B, C, D ตามลำดับในหน้าพนักงาน (ลาก ⠿ เปลี่ยนได้)
   แถวละวัน · ช่องกะ = ตัวอักษรของคนที่ทำงานจริง (ลา → คนทำแทน) · เสาร์–อาทิตย์/วันที่ทีมไม่ทำงาน = สีเทา
   วันหยุดราชการ (ทีม A) = แถวสีส้ม ใส่ชื่อวันหยุดใน Remark · คนลา = ใส่ประเภทลาในช่อง "ลา" ของคนนั้น */
var XG_FILL=['E6A09A','BDD7EE','C6E0B4','FFF2CC','D9D2E9','F8CBAD'];
var XG_MON=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
var XG_DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
var XG_LV={vac:'พักร้อน',per:'ลากิจ',sick:'ลาป่วย'};
function xgDate(d){var p=d.split('-');return (+p[2])+' '+XG_MON[+p[1]-1]+' '+p[0];}
function xgHead(s){return s.start.replace(':','.')+' - '+s.end.replace(':','.');}
function xgMembers(team){return byOrder(state.employees.filter(function(e){return e.active&&e.role==='staff'&&e.team===team;}));}
function xgSheet(team,f,t){
  var mem=xgMembers(team),L='ABCDEFGHIJ',LT={},cols;
  mem.forEach(function(e,i){LT[e.id]=i;});
  if(team==='A')cols=[{s:shiftById('A2')},{s:shiftById('A3')},{s:shiftById('A4')},{s:shiftById('A1'),flex:shiftById('A5')}];
  else cols=[{s:shiftById('B1')},{s:shiftById('B2')}];
  var nc=2+cols.length,lv0=nc+1;
  var H={fill:'0D0D0D',color:'FFFFFF',bold:true,center:true},G={fill:'A6A6A6'},OR={fill:'FFC000',center:true},HOL={fill:'F4B183',center:true};
  var tag=function(i){return i==null||i<0?'':L.charAt(i);};
  var fillOf=function(i){return XG_FILL[i%XG_FILL.length];};
  /* แถวตัวอักษร = ชื่อ · หมายเหตุ · ลา */
  var r1=[{v:'Team '+team,st:{bold:true,size:12,border:false}},{v:'',st:{border:false}}];
  cols.forEach(function(c,i){var e=mem[i];r1.push(e?{v:tag(i)+' = '+e.name,st:{fill:fillOf(i),bold:true,center:true}}:{v:'',st:{border:false}});});
  r1.push({v:'ระบุ ลาพักร้อน / ลากิจ / ลาป่วย',st:{fill:'FFFF00',bold:true,italic:true,center:true}});
  mem.forEach(function(e,i){r1.push({v:i===0?'ลา':'',st:{center:true,bold:true}});});
  /* แถว 2: หัวคอลัมน์ */
  var r2=[{v:'DAY',st:H},{v:'Date',st:H}];
  cols.forEach(function(c){r2.push(c.flex?{v:c.s.start.replace(':','.')+'-'+c.s.end.replace(':','.')+' , '+c.flex.start.replace(':','.')+' - '+c.flex.end.replace(':','.'),st:{fill:'00FF00',bold:true,center:true}}:{v:xgHead(c.s),st:H});});
  r2.push({v:'Remark',st:H});
  mem.forEach(function(e,i){r2.push({v:tag(i),st:{fill:fillOf(i),bold:true,center:true}});});
  var rows=[],cnt=mem.map(function(){return {vac:0,per:0,sick:0,oth:0};});
  for(var d=f,n=0;d<=t&&n<370;d=addDays(d,1),n++){
    var w=dowOf(d),we=w===0||w===6,hol=state.holidays&&state.holidays[d]?holName(d):'',holOff=team==='A'&&hol&&!we;
    var row=[{v:XG_DOW[w],st:we?OR:(holOff?HOL:{center:true})},{v:xgDate(d),st:holOff?HOL:{center:true}}],rem=[],lv={};
    cols.forEach(function(c){
      var sl=slot(d,c.s),fx=c.flex?slot(d,c.flex):null,use=fx||sl;
      if(holOff){var rg=regularOfS(state,d,c.s),ri=rg?LT[rg.id]:null;row.push({v:tag(ri),st:HOL});return;}
      if(!use){row.push({v:'',st:G});return;}
      var wk=use.working,wi=wk?LT[wk.id]:null,txt=wk?(wi!=null?tag(wi):wk.name):'—';
      if(fx)txt+=' ('+c.flex.start.replace(':','.')+'–'+c.flex.end.replace(':','.')+')';
      if(use.off&&use.regular){
        var ri2=LT[use.regular.id],who=ri2!=null?tag(ri2):use.regular.name,k=use.kind==='swap'?'สลับกะ':(XG_LV[use.kind]||'หยุด');
        if(!fx||use===sl){rem.push(who+' '+k+(wk?' · แทน: '+(wi!=null?tag(wi)+' ('+wk.name+')':wk.name):' · ไม่มีคนทำแทน')+(use.note&&!LEAVE_TH[use.kind]&&use.note!==k?' · '+use.note:''));if(ri2!=null&&use.kind!=='swap'){lv[ri2]=XG_LV[use.kind]||'หยุด';cnt[ri2][XG_LV[use.kind]?use.kind:'oth']++;}}
      }
      if(fx&&sl&&sl.off&&!rem.length&&sl.regular){var r3=LT[sl.regular.id];rem.push((r3!=null?tag(r3):sl.regular.name)+' สลับเป็นกะ '+c.flex.start.replace(':','.')+'–'+c.flex.end.replace(':','.'));}
      row.push({v:txt,st:wi!=null?{fill:fillOf(wi),center:true}:{center:true}});
    });
    if(hol)rem.unshift(hol);
    row.push({v:rem.join(' · '),st:we&&!rem.length?G:(holOff?HOL:{})});
    mem.forEach(function(e,i){row.push({v:lv[i]||'',st:lv[i]?{fill:fillOf(i),center:true}:{center:true}});});
    rows.push(row);
  }
  /* สรุปการลาไว้ด้านบนสุด (ส่งออกเป็นปีก็เห็นทันที) · นับวันทำงานที่ลา · วันหยุดราชการ/วันที่ไม่มีกะไม่นับ */
  var top=[[{v:'สรุปการลา '+xgDate(f)+' – '+xgDate(t),st:{bold:true,size:12,border:false}}]];
  top.push(['','ชื่อ','ลาพักร้อน','ลากิจ','ลาป่วย','หยุดอื่น ๆ','รวม (วัน)'].map(function(h){return {v:h,st:H};}));
  mem.forEach(function(e,i){var c=cnt[i],sum=c.vac+c.per+c.sick+c.oth,cs={center:true};
    top.push([{v:tag(i),st:{fill:fillOf(i),bold:true,center:true}},{v:e.name,st:{}},{v:c.vac,st:cs},{v:c.per,st:cs},{v:c.sick,st:cs},{v:c.oth,st:cs},{v:sum,st:{center:true,bold:true}}]);});
  top.push([]);
  var lr=top.length+1,hr=lr+1,last=XL_COL(nc+mem.length);
  rows=top.concat([r1,r2],rows);
  return {name:'Team '+team,rows:rows,plain:true,freeze:hr,filter:'A'+hr+':'+last+rows.length,
    merges:mem.length>1?[XL_COL(lv0)+lr+':'+last+lr]:[],
    widths:[8,20].concat(cols.map(function(c){return c.flex?26:15;}),[40],mem.map(function(){return 9;}))};
}
function XL_COL(i){var s='';i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26);}return s;}
function xlGrid(f,t){return XL.download([xgSheet('A',f,t),xgSheet('B',f,t)],xlName('schedule-ABCD',f,t));}
