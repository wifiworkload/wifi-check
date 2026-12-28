(function(){
var LS='mockdb';
function uuid(){return 'u'+Math.random().toString(36).slice(2,10);}
var P=[
 ['e0','admin','ผู้ดูแลระบบ','admin',null,null,'000000'],
 ['e1','somchai','สมชาย ใจดี','staff','A','A1','123456'],['e2','malee','มาลี รักงาน','staff','A','A2','123456'],
 ['e3','wichai','วิชัย มั่นคง','staff','A','A3','123456'],['e4','nattaya','ณัฐธิดา สุขใจ','staff','A','A4','123456'],
 ['e5','prasert','ประเสริฐ เก่งกล้า','staff','B','B1','123456'],['e6','kanya','กัญญา ศรีสุข','staff','B','B2','123456'],
 ['e7','anan','อนันต์ ใจเย็น','staff','OPS',null,'123456'],['e8','porntip','พรทิพย์ คล่องงาน','staff','OPS',null,'123456']];
var SH={A1:['A','08:30',510],A2:['A','10:00',540],A3:['A','18:00',540],A4:['A','23:30',540],B1:['B','07:00',720],B2:['B','19:00',720],A5:['A','19:00',540]};
var ROT=['A2','A3','A4','A1'],ANCHOR=null,ROTA=[],ROTB=[];
function monday(d){var w=dow(d);return addDays(d,-((w+6)%7));}
function rotaAt(d){var m=monday(d),b=null;ROTA.forEach(function(r){if(r.week_from<=m&&(!b||r.week_from>b.week_from))b=r;});return b&&b.active?b:null;}
function rotbAt(d){var b=null;ROTB.forEach(function(r){if(r.start_date<=d&&(!b||r.start_date>b.start_date))b=r;});return b&&b.active?b:null;}
function teamWorks(t,d){if(t==='A')return DAYS.A.indexOf(dow(d))>=0&&!(typeof HOLS!=='undefined'&&HOLS[d]);var b=rotbAt(d);if(!b)return DAYS.B.indexOf(dow(d))>=0;var o=((Math.round((Date.parse(d)-Date.parse(b.start_date))/864e5)%14)+14)%14;return [0,1,2,3,7,8,9].indexOf(o)>=0;}
/* ล็อกกะ: ข้ามกะที่ล็อก (ตรงกับ rota_step ในฐานข้อมูล) */
function rotIdxM(n,fixed,i,k,dir){var sh=ROT.slice(0,n),fx=fixed||[];if(fx.indexOf(sh[i])>=0)return i;var R=[];for(var x=0;x<n;x++)if(fx.indexOf(sh[x])<0)R.push(x);var m=R.length;if(!m)return i;var p=R.indexOf(i);return R[((p+dir*k)%m+m)%m];}
function regOf(db,d,sid){if(sid==='A5')return null;
  if(sid==='B1'||sid==='B2'){var b=rotbAt(d);if(b){var c=b.fixed?0:Math.floor(Math.round((Date.parse(d)-Date.parse(b.start_date))/864e5)/14)%2;return (sid==='B1')===(c===0)?b.b_day:b.b_night;}var q=db.profiles.find(function(p){return p.active&&p.role==='staff'&&p.shift_id===sid;});return q?q.id:null;}
  var r=rotaAt(d);if(r){var n=r.cyc,ids=[r.a2,r.a3,r.a4,r.a1].slice(0,n),j=ROT.slice(0,n).indexOf(sid);if(j>=0){var k=Math.round((Date.parse(monday(d))-Date.parse(r.week_from))/6048e5);return ids[rotIdxM(n,r.fixed,j,k,-1)];}var p=db.profiles.find(function(p){return p.active&&p.role==='staff'&&p.shift_id===sid&&ids.indexOf(p.id)<0;});return p?p.id:null;}
  var p2=db.profiles.find(function(p){return p.active&&p.role==='staff'&&p.shift_id===sid;});return p2?p2.id:null;}
function bkk(ts){var f=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit'});return f.format(new Date(ts));}
function addDays(d,n){var x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);}
function dow(d){return new Date(d+'T00:00:00Z').getUTCDay();}
var DAYS={A:[1,2,3,4,5],B:[5,6,0,1]};
/* เวลากะตามวันที่ (เหมือน shift_st/shift_et ในฐานข้อมูล) */
function shT(d,sid){var x=((typeof db!=='undefined'&&db&&db.shift_day_times)||[]).find(function(r){return r.work_date===d&&r.shift_id===sid;});if(x)return x;var b=null;((typeof db!=='undefined'&&db&&db.shift_times)||[]).forEach(function(r){if(r.shift_id===sid&&r.from_date<=d&&(!b||r.from_date>b.from_date))b=r;});return b;}
function toM(t){var p=String(t).split(':');return (+p[0])*60+(+p[1]);}
function st(d,sid){var r=shT(d,sid);return Date.parse(d+'T'+(r?String(r.start_time).slice(0,5):SH[sid][1])+':00+07:00');}
function du(d,sid){var r=shT(d,sid);if(!r)return SH[sid][2];return ((toM(r.end_time)-toM(r.start_time)+1440)%1440)||1440;}
function build(){
  var db={tokens:{},profiles:[],settings:[{id:1,open_before:30,late_after:30,q_vac:10,q_per:3,q_sick:30,allow_avatar:false,allow_name:false,show_cover:true,allow_theme:false,geo_required:true,demo_on:false,demo_from:null,demo_to:null,zone_on:false,zone_places:[],zone_rules:{A1:[1,2,3,4,5],A2:[1,2,3,4,5],B1:[1,5]},rem_in:true,rem_out:true}],overrides:[],attendance:[],leaves:[],notifications:[],reads:[],pw:{}};
  P.forEach(function(p,i){db.profiles.push({id:p[0],username:p[1],name:p[2],role:p[3],team:p[4],shift_id:p[5],phone:'',active:true,can_work:false,notify:true,must_change_pw:p[1]==='somchai',created_at:new Date(1e12+i).toISOString()});db.pw[p[1]]=[p[0],p[1]==='admin'?'Admin@2026':'Temp1234!'];});
  var now=Date.now(),today=bkk(now),x=1;ANCHOR=monday(addDays(today,-28));ROTA=db.rota=[{week_from:ANCHOR,active:true,cyc:3,a2:'e2',a3:'e3',a4:'e4',a1:null},{week_from:monday(addDays(today,16)),active:true,cyc:4,a2:'e1',a3:'e2',a4:'e3',a1:'e4'}];var fr=addDays(today,16);while(dow(fr)!==5)fr=addDays(fr,1);ROTB=db.rota_b=[{start_date:fr,active:true,b_day:'e5',b_night:'e6'}];function R(){x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;}
  for(var i=-100;i<=0;i++){var d=addDays(today,i);Object.keys(SH).forEach(function(sid){
    if(sid==='A5'||DAYS[SH[sid][0]].indexOf(dow(d))<0)return;var e=[regOf(db,d,sid)];if(!e[0])return;var s=st(d,sid),en=s+SH[sid][2]*60000;if(en>now)return;if(R()<.02)return;
    var o=R()<.1?31+Math.floor(R()*40):Math.floor(R()*46)-16,o2=R()<.04?-(8+Math.floor(R()*30)):Math.floor(R()*20);
    db.attendance.push({id:uuid(),emp:e[0],work_date:d,shift_id:sid,check_in:new Date(s+o*6e4).toISOString(),check_out:new Date(en+o2*6e4).toISOString(),late_min:Math.max(0,o),late_flag:o>30,early_min:Math.max(0,-o2),early_flag:o2<0,is_cover:false,by_admin:(e[0]==='e3'?R()<.18:R()<.05)?'e0':null,admin_note:['ลืมเช็กอิน','โทรศัพท์แบตหมด','อินเทอร์เน็ตใช้ไม่ได้'][Math.floor(R()*3)]});});}

  // preview extras: covers, leaves, live shift
  var kinds=['vac','per','sick'],L1={id:'lv1',emp:'e3',type:'vac',from_date:addDays(today,-12),to_date:addDays(today,-11),days:2,reason:'พาครอบครัวเที่ยว',status:'approved',note:'',decided_by:'e0',decided_at:new Date(now-15*864e5).toISOString(),created_at:new Date(now-16*864e5).toISOString()};
  db.leaves.push(L1);
  for(var k=-40;k<15;k+=3){var dd=addDays(today,k);Object.keys(SH).forEach(function(sid,ix){
    if(sid==='A5'||DAYS[SH[sid][0]].indexOf(dow(dd))<0||(k+ix)%5)return;
    var cov=['e7','e8'][(k+ix+100)%2],kd=kinds[(k+ix+99)%3],lid=null;
    if(sid==='A3'&&(dd===L1.from_date||dd===L1.to_date)){kd='vac';lid='lv1';}
    db.overrides.push({work_date:dd,shift_id:sid,cover:cov,note:'',kind:kd,leave_id:lid,set_by:'e0',set_at:new Date(now-20*864e5).toISOString()});
    db.attendance.forEach(function(a){if(a.work_date===dd&&a.shift_id===sid){a.emp=cov;a.is_cover=true;}});
  });}
  ['e3'].forEach(function(){});
  [L1.from_date,L1.to_date].forEach(function(dd){if(DAYS.A.indexOf(dow(dd))>=0&&!db.overrides.some(function(o){return o.work_date===dd&&o.shift_id==='A3';})){db.overrides.push({work_date:dd,shift_id:'A3',cover:'e7',note:'',kind:'vac',leave_id:'lv1',set_by:'e0',set_at:L1.decided_at});db.attendance.forEach(function(a){if(a.work_date===dd&&a.shift_id==='A3'){a.emp='e7';a.is_cover=true;}});}});
  db.leaves.push({id:'lv2',emp:'e2',type:'per',from_date:addDays(today,5),to_date:addDays(today,5),days:1,reason:'ไปทำธุระที่อำเภอ',status:'pending',note:'',decided_by:null,decided_at:null,created_at:new Date(now-5*36e5).toISOString()});
  db.leaves.push({id:'lv3',emp:'e6',type:'sick',from_date:today,to_date:today,days:1,reason:'มีไข้',status:'pending',note:'',decided_by:null,decided_at:null,created_at:new Date(now-2*36e5).toISOString()});
  // currently running shifts get a check-in
  [addDays(today,-1),today].forEach(function(dd){Object.keys(SH).forEach(function(sid){
    if(sid==='A5'||DAYS[SH[sid][0]].indexOf(dow(dd))<0)return;var s0=st(dd,sid),e0=s0+SH[sid][2]*60000;if(!(s0<now&&now<e0))return;
    var ov=db.overrides.find(function(o){return o.work_date===dd&&o.shift_id===sid;}),who=ov?ov.cover:regOf(db,dd,sid);if(!who)return;
    db.attendance.push({id:uuid(),emp:who,work_date:dd,shift_id:sid,check_in:new Date(s0+(sid==='B1'?42:-6)*6e4).toISOString(),check_out:null,late_min:sid==='B1'?42:0,late_flag:sid==='B1',early_min:0,early_flag:false,is_cover:!!ov});});});
  [['คำขอลาใหม่',"'มาลี ขอลา รออนุมัติ (1 วัน)'",[],'',1.5],
   ['เข้างานสาย',"'สมชาย เข้างานสาย 42 นาที (กะ 08.30 · '+(function(x){return x.slice(8,10)+'/'+x.slice(5,7);})(addDays(today,-1))+')'",['e1'],'warn',3],
   ['มอบหมายให้ทำแทน',"'ทำแทน วิชัย วันที่ '+(function(x){return x.slice(8,10)+'/'+x.slice(5,7);})(addDays(today,2))",['e7'],'',5],
   ['ผู้ดูแลลงเวลาแทน',"'บันทึกเวลา '+(function(x){return x.slice(8,10)+'/'+x.slice(5,7);})(addDays(today,-2))+' เข้า 10:02 ออก 19:00'",['e2'],'',8],
   ['สร้างบัญชีใหม่',"'ผู้ดูแลสร้างบัญชีให้ best'",[],'',30]].forEach(function(r,i){
    db.notifications.push({id:'nl'+i,ts:new Date(now-r[4]*36e5).toISOString(),to_ids:r[2],title:r[0],body:eval(r[1]),kind:r[3]});});
  // ตำแหน่งตัวอย่าง (พิกัดสมมติ) ของการลงเวลาล่าสุด
  var PL=[[13.7466,100.5393,'อาคารสำนักงานตัวอย่าง, ถนนเพลินจิต, แขวงลุมพินี, เขตปทุมวัน, กรุงเทพมหานคร'],[13.7563,100.5018,'ถนนราชดำเนินกลาง, แขวงบวรนิเวศ, เขตพระนคร, กรุงเทพมหานคร'],[13.7276,100.5241,'ถนนสีลม, แขวงสุริยวงศ์, เขตบางรัก, กรุงเทพมหานคร']];
  db.locs=[];db.attendance.slice(-14).forEach(function(a,i){
    var p=PL[i%3];db.locs.push({att_id:a.id,kind:'in',emp:a.emp,status:i===5?'denied':'ok',lat:i===5?null:p[0]+i*1e-4,lng:i===5?null:p[1],acc:i===5?null:12+i,place:i===5?null:p[2],created_at:a.check_in});
    if(a.check_out)db.locs.push({att_id:a.id,kind:'out',emp:a.emp,status:'ok',lat:p[0],lng:p[1]+i*1e-4,acc:20,place:p[2],created_at:a.check_out});});
  return db;
}
var HOLS={};
var db=build();
// ตัวอย่างสิทธิ์วันลา: บางคนได้ไม่เท่ากัน + ประวัติการปรับ + การลาที่ผู้ดูแลบันทึกให้
(function(){var y=+bkk(Date.now()).slice(0,4),t0=Date.now();db.lq=[{emp:'e1',yr:y,type:'vac',days:12},{emp:'e5',yr:y,type:'vac',days:15},{emp:'e6',yr:y,type:'per',days:5}];
 db.lql=[{id:3,emp:'e6',yr:y,type:'per',old_days:3,new_days:5,note:'ธุระครอบครัวต่อเนื่อง',by_id:'e0',at:new Date(t0-2*864e5).toISOString()},{id:2,emp:'e5',yr:y,type:'vac',old_days:10,new_days:15,note:'อายุงานครบ 5 ปี',by_id:'e0',at:new Date(t0-9*864e5).toISOString()},{id:1,emp:'e1',yr:y,type:'vac',old_days:10,new_days:12,note:'',by_id:'e0',at:new Date(t0-20*864e5).toISOString()}];
 var td=bkk(t0),d=addDays(td,-20);while(DAYS.A.indexOf(dow(d))<0)d=addDays(d,-1);
 db.leaves.push({id:'lv4',emp:'e4',type:'sick',from_date:d,to_date:d,days:1,reason:'โทรแจ้งว่าป่วย เข้าระบบไม่ได้',status:'approved',note:'',decided_by:'e0',decided_at:new Date(t0-20*864e5).toISOString(),created_at:new Date(t0-20*864e5).toISOString(),by_admin:'e0'});})();
db.holidays=[['2026-12-05','วันพ่อแห่งชาติ'],['2026-12-07','ชดเชยวันพ่อแห่งชาติ'],['2026-12-10','วันรัฐธรรมนูญ'],['2026-12-31','วันสิ้นปี'],['2027-01-01','วันขึ้นปีใหม่'],['2027-02-22','ชดเชยวันมาฆบูชา']].map(function(h){return {d:h[0],name:h[1]};});db.holidays.forEach(function(h){HOLS[h.d]=h.name;});window.__mockdb=db;
// หน้าตัวอย่าง: จำลองตำแหน่งเครื่อง (ไม่ขอสิทธิ์จริง ไม่ส่งข้อมูลออกนอกเครื่อง)
window.__geoMock={geo:{getCurrentPosition:function(ok){setTimeout(function(){ok({coords:{latitude:13.74661,longitude:100.53928,accuracy:15}});},400);}},place:'อาคารสำนักงานตัวอย่าง, ถนนเพลินจิต, แขวงลุมพินี, เขตปทุมวัน, กรุงเทพมหานคร'};
function rowsOf(t){return {profiles:db.profiles,leave_quota:(db.lq||(db.lq=[])).filter(function(r){return session&&(session.role==='admin'||r.emp===session.uid);}),leave_quota_log:(db.lql||(db.lql=[])).filter(function(r){return session&&(session.role==='admin'||r.emp===session.uid);}),settings:db.settings,overrides:db.overrides,attendance:db.attendance,holidays:db.holidays||(db.holidays=[]),shift_times:db.shift_times||(db.shift_times=[]),shift_day_times:db.shift_day_times||(db.shift_day_times=[]),attendance_locations:(db.locs||(db.locs=[])).filter(function(l){return session&&session.role==='admin';}),leaves:db.leaves,notifications:db.notifications,notification_reads:db.reads,rota_periods:db.rota,rota_b:db.rota_b}[t];}
var session=null;window.__calls=[];
function Q(t){this.t=t;this.f=[];this.op='select';}
Q.prototype.select=function(){this.sel=true;return this;};
Q.prototype.eq=function(k,v){this.f.push(function(r){return r[k]===v;});return this;};
Q.prototype.gte=function(k,v){this.f.push(function(r){return r[k]>=v;});return this;};
Q.prototype.order=function(k,o){this.ord=[k,!(o&&o.ascending===false)];return this;};
Q.prototype.limit=function(n){this.lim=n;return this;};Q.prototype.range=function(a,b){this.rng=[a,b];return this;};
Q.prototype.maybeSingle=function(){this.single=true;return this;};
Q.prototype.update=function(o){this.op='update';this.upd=o;return this;};
Q.prototype.then=function(res,rej){
  var rows=rowsOf(this.t).filter(function(r){return this.f.every(function(f){return f(r);});}.bind(this)),data;
  if(this.op==='update'){rows.forEach(function(r){Object.assign(r,this.upd);}.bind(this));window.__calls.push(['update',this.t,this.upd]);data=this.sel?rows.slice():null;}
  else{if(this.t==='notification_reads')rows=rows.filter(function(r){return r.user_id===session.uid;});
    if(this.t==='notifications'&&session.role==='admin')rows=rows.filter(function(r){return r.kind!=='remind'||(r.to_ids||[]).indexOf(session.uid)>=0;});
    if(this.t==='leaves'&&session.role!=='admin')rows=rows.filter(function(r){return r.emp===session.uid;});
    // เหมือน RLS จริง: พนักงานเห็นเฉพาะลงเวลาของตัวเอง และหยุด/ทำแทนที่เกี่ยวกับตัวเอง
    if(this.t==='attendance'&&session.role!=='admin')rows=rows.filter(function(r){return r.emp===session.uid;});
    if(this.t==='overrides'&&session.role!=='admin')rows=rows.filter(function(r){return r.cover===session.uid||(typeof regOf==='function'&&regOf(db,r.work_date,r.shift_id)===session.uid);});
    if(this.ord){var k=this.ord[0],a=this.ord[1];rows=rows.slice().sort(function(x,y){return (x[k]>y[k]?1:x[k]<y[k]?-1:0)*(a?1:-1);});}
    if(this.lim)rows=rows.slice(0,this.lim);if(this.rng)rows=rows.slice(this.rng[0],this.rng[1]+1);data=this.single?(rows[0]||null):rows.slice();}
  return Promise.resolve({data:data,error:null}).then(res,rej);};
// สรุปการเข้างานประจำวัน (จำลอง summary_data / summary_text ในฐานข้อมูล)
function sumHm(ts){return new Date(ts+252e5).toISOString().slice(11,16).replace(':','.');}
function sumData(d){
  var res={date:d,late_after:db.settings[0].late_after};
  ['A','B'].forEach(function(t){
    var works=teamWorks(t,d),rows=[];
    if(works)Object.keys(SH).filter(function(s){return SH[s][0]===t;}).sort(function(a,b){return SH[a][1]<SH[b][1]?-1:SH[a][1]>SH[b][1]?1:a<b?-1:1;}).forEach(function(sid){
      var ov=db.overrides.find(function(o){return o.work_date===d&&o.shift_id===sid;}),w=ov?ov.cover:regOf(db,d,sid);if(!w)return;
      var e=db.profiles.find(function(p){return p.id===w&&p.role==='staff'&&(p.team==='A'||p.team==='B');});if(!e)return;
      var a=db.attendance.find(function(x){return x.work_date===d&&x.shift_id===sid;}),k;
      if(a)k=a.late_flag?'late':'ok';
      else if(db.leaves.some(function(l){return l.emp===w&&l.status==='approved'&&l.from_date<=d&&d<=l.to_date;}))k='leave';
      else k='miss';
      var s=st(d,sid);
      rows.push({name:e.name,shift:sid,start:sumHm(s),end:sumHm(s+du(d,sid)*6e4),k:k,cover:!!ov,late:a&&a.late_flag?a.late_min:0,early:a&&a.early_flag?a.early_min:0,
        cin:a?sumHm(Date.parse(a.check_in)):null,cout:a&&a.check_out?sumHm(Date.parse(a.check_out)):null,noout:!!a&&!a.check_out});
    });
    var lv=db.leaves.filter(function(l){var p=db.profiles.find(function(x){return x.id===l.emp;});return l.status==='approved'&&l.from_date<=d&&d<=l.to_date&&p&&p.team===t&&p.role==='staff';})
      .map(function(l){return {name:db.profiles.find(function(x){return x.id===l.emp;}).name,type:l.type};});
    res[t]={works:works,hol:HOLS[d]||null,rows:rows,leave:lv};
  });
  return res;
}
function sumText(j){
  var out=['A','B'].map(function(t){
    var tm=j[t];if(!tm.works)return 'ทีม '+t+' — วันหยุด';
    var ok=tm.rows.filter(function(r){return r.k==='ok';}).length,lt=tm.rows.filter(function(r){return r.k==='late';}).map(function(r){return r.name+' '+r.late+' นาที';}),
      ms=tm.rows.filter(function(r){return r.k==='miss';}).map(function(r){return r.name;}),lv=tm.leave.map(function(x){return x.name;});
    if(!tm.rows.length&&!lv.length)return 'ทีม '+t+' — ไม่มีกะ';
    var p=['ตรงเวลา '+ok];
    if(lt.length)p.push('มาสาย '+lt.length+' ('+lt.join(', ')+')');
    if(ms.length)p.push('ไม่ลงเวลา '+ms.length+' ('+ms.join(', ')+')');
    if(lv.length)p.push('ลางาน '+lv.length+' ('+lv.join(', ')+')');
    return 'ทีม '+t+' — '+p.join(' · ');
  });
  return j.date.slice(8,10)+'/'+j.date.slice(5,7)+' · '+out.join(' | ');
}
// หน้าตัวอย่าง (window.__dsumDemo): เหมือนระบบส่งสรุปของเมื่อวานไปแล้วตอน 09.00 วันนี้
(function(){var s0=db.settings[0];s0.sum_on=true;s0.sum_time='09:00:00';s0.sum_sent=null;
  if(!window.__dsumDemo)return;var td=bkk(Date.now()),t8=Date.parse(td+'T09:00:00+07:00');if(Date.now()<t8)t8-=864e5,td=addDays(td,-1);
  s0.sum_sent=td;db.notifications.push({id:'nsum',ts:new Date(t8).toISOString(),to_ids:[],title:'สรุปการเข้างานเมื่อวาน',body:sumText(sumData(addDays(td,-1))),kind:'sum'});})();
// หน้าตัวอย่าง (window.__zoneDemo): เปิดเขตลงเวลา (สถานที่ = ตำแหน่งจำลองของเครื่อง) + แจ้งเตือนลงเวลาตัวอย่างในกระดิ่งของ malee
(function(){if(!window.__zoneDemo)return;var s0=db.settings[0];
  s0.zone_on=true;s0.zone_places=[{name:'สำนักงาน (ตัวอย่าง)',lat:13.74661,lng:100.53928,r:200,place:'อาคารสำนักงานตัวอย่าง, ถนนเพลินจิต, แขวงลุมพินี, เขตปทุมวัน, กรุงเทพมหานคร'}];
  var all=[0,1,2,3,4,5,6];s0.zone_rules={A1:all,A2:all,A3:all,A4:all,A5:all,B1:all,B2:all}; // หน้าตัวอย่าง: ทุกกะทุกวัน จะได้ลองได้ทุกเวลา
  db.notifications.push({id:'nrem1',ts:new Date(Date.now()-5*6e4).toISOString(),to_ids:['e2'],title:'อย่าลืมลงเวลาเข้างาน',body:'กะ 10.00–19.00 เปิดให้ลงเวลาแล้ว · เข้างาน 10.00 น.',kind:'remind'});})();
function fail(m){return {data:null,error:{message:m}};}
// เขตลงเวลา (จำลอง zone_req / zone_miss ในฐานข้อมูล)
function zoneReqM(d,s){var st=db.settings[0];if((db.shift_day_times||[]).some(function(r){return r.work_date===d&&r.shift_id===s;}))return false;if(!st.zone_on||!(st.zone_places||[]).length)return false;if((db.holidays||[]).some(function(h){return h.d===d||h[0]===d;}))return false;var r=(st.zone_rules||{})[s];return !!r&&r.indexOf(new Date(d+'T12:00:00Z').getUTCDay())>=0;}
function locPutM(att,kind,emp,a){db.locs=db.locs||[];if(db.locs.some(function(l){return l.att_id===att&&l.kind===kind;}))return;var ok=a.p_lat!=null&&a.p_lng!=null,st=null;if(ok){if(Math.abs(a.p_lat)<=90&&Math.abs(a.p_lng)<=180)st='ok';else{ok=false;st='unavailable';}}else if(['denied','unavailable','timeout','unsupported'].indexOf(a.p_loc)>=0)st=a.p_loc;if(!st)return;db.locs.push({att_id:att,kind:kind,emp:emp,status:st,lat:ok?a.p_lat:null,lng:ok?a.p_lng:null,acc:ok?Math.min(Math.max(a.p_acc||0,0),100000):null,place:null,created_at:new Date().toISOString()});}
function zoneChkM(d,s,a){if(!zoneReqM(d,s))return;if(a.p_lat==null||a.p_lng==null)throw new Error('กะนี้ต้องเปิดตำแหน่ง (GPS) และอยู่ในเขตลงเวลา จึงจะลงเวลาได้');
  var best=null,bn='-',acc=Math.min(Math.max(a.p_acc||0,0),50),t=Math.PI/180;
  for(var i=0;i<db.settings[0].zone_places.length;i++){var z=db.settings[0].zone_places[i],x=Math.sin((z.lat-a.p_lat)*t/2),y=Math.sin((z.lng-a.p_lng)*t/2),dd=2*6371000*Math.asin(Math.sqrt(x*x+Math.cos(a.p_lat*t)*Math.cos(z.lat*t)*y*y));if(dd<=z.r+acc)return;if(best===null||dd<best){best=dd;bn=z.name;}}
  throw new Error('อยู่นอกเขตลงเวลา ต้องอยู่ที่ '+bn+' จึงจะลงเวลาได้');}
var RPC={
 admin_set_zone:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');var P=a.p_places||[];if(P.length>10)throw new Error('สถานที่ไม่ถูกต้อง (ไม่เกิน 10 แห่ง)');
   var out=P.map(function(z){var nm=String(z.name||'').trim();if(!nm)throw new Error('ใส่ชื่อสถานที่');if(typeof z.lat!=='number'||typeof z.lng!=='number'||Math.abs(z.lat)>90||Math.abs(z.lng)>180)throw new Error('พิกัดของ '+nm+' ไม่ถูกต้อง');if(!(z.r>=20&&z.r<=5000))throw new Error('รัศมีของ '+nm+' ต้องอยู่ระหว่าง 20–5000 ม.');return {name:nm.slice(0,60),lat:+z.lat.toFixed(6),lng:+z.lng.toFixed(6),r:Math.round(z.r),place:String(z.place||'').slice(0,200)};});
   if(a.p_on&&!out.length)throw new Error('เพิ่มสถานที่อย่างน้อย 1 แห่งก่อนเปิดใช้');var R={};Object.keys(a.p_rules||{}).forEach(function(k){var v=a.p_rules[k];if(v&&v.length)R[k]=v.filter(function(x,i){return v.indexOf(x)===i;}).sort();});
   var s0=db.settings[0];s0.zone_on=!!a.p_on;s0.zone_places=out;s0.zone_rules=R;return null;},
 admin_set_remind:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');db.settings[0].rem_in=!!a.p_in;db.settings[0].rem_out=!!a.p_out;var s0=db.settings[0],ob=s0.open_before==null?30:s0.open_before;
   if(a.p_in_before!=null&&(a.p_in_before<0||a.p_in_before>ob))throw new Error('เตือนก่อนเข้างานได้ 0–'+ob+' นาที (เวลาที่เปิดให้ลงเวลา)');
   if(a.p_out_before!=null&&(a.p_out_before<0||a.p_out_before>60))throw new Error('เวลาเตือนก่อนเลิกงานต้องอยู่ระหว่าง 0–60 นาที');
   ['in_before','in_after','out_before','out_after'].forEach(function(k){if(a['p_'+k]!=null)s0['rem_'+k]=a['p_'+k];});return null;},
 daily_summary:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');var td=bkk(Date.now());if(!a.p_date||a.p_date>td||a.p_date<addDays(td,-366))throw new Error('วันที่ไม่ถูกต้อง');return sumData(a.p_date);},
 admin_set_summary:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');if(!a.p_time)throw new Error('เลือกเวลาส่งสรุป');var s0=db.settings[0];s0.sum_on=!!a.p_on;s0.sum_time=String(a.p_time).slice(0,5)+':00';return null;},
 set_my_prefs:function(a){var p=db.profiles.find(function(x){return x.id===session.uid;});if(!p)throw new Error('ยังไม่ได้ล็อกอิน');p.prefs=JSON.parse(JSON.stringify(a.p_prefs||{}));return null;},
 admin_set_quota:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');if(!a.p_emps||!a.p_emps.length)throw new Error('เลือกพนักงานอย่างน้อย 1 คน');db.lq=db.lq||[];db.lql=db.lql||[];var s0=db.settings[0],c=0;
   a.p_emps.forEach(function(e){var r=db.lq.find(function(x){return x.emp===e&&x.yr===a.p_yr&&x.type===a.p_type;}),o=r?r.days:s0['q_'+a.p_type],n=Math.max(0,Math.min(366,a.p_mode==='set'?a.p_days:o+a.p_days));
     if(r)r.days=n;else db.lq.push({emp:e,yr:a.p_yr,type:a.p_type,days:n});if(n!==o){c++;db.lql.unshift({id:db.lql.length+1,emp:e,yr:a.p_yr,type:a.p_type,old_days:o,new_days:n,note:a.p_note||'',by_id:session.uid,at:new Date().toISOString()});}});return c;},
 admin_set_leave_defaults:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');var s0=db.settings[0];s0.q_vac=a.p_vac;s0.q_per=a.p_per;s0.q_sick=a.p_sick;return null;},
 admin_request_leave:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');if(!a.p_reason||!a.p_reason.trim())throw new Error('กรอกเหตุผลที่ลาแทน');var me=db.profiles.find(function(p){return p.id===a.p_emp;});var n=0;for(var d=a.p_from;d<=a.p_to;d=addDays(d,1))if(DAYS[SH[me.shift_id][0]].indexOf(dow(d))>=0)n++;
   var l={id:uuid(),emp:me.id,type:a.p_type,from_date:a.p_from,to_date:a.p_to,days:n,reason:a.p_reason.trim(),status:'pending',note:'',decided_by:null,decided_at:null,created_at:new Date().toISOString(),by_admin:session.uid};db.leaves.push(l);return l;},
 set_avatar:function(a){var s0=db.settings[0];if(session.role!=='admin'){if(a.p_emp!==session.uid)throw new Error('เฉพาะผู้ดูแลระบบ');if(!s0.allow_avatar)throw new Error('ผู้ดูแลยังไม่เปิดให้แก้รูปเอง');}var p=db.profiles.find(function(x){return x.id===a.p_emp;});p.avatar=a.p_avatar;return null;},
 set_my_name:function(a){if(session.role!=='admin'&&!db.settings[0].allow_name)throw new Error('ผู้ดูแลยังไม่เปิดให้แก้ชื่อเอง');var nm=(a.p_name||'').trim();if(nm.length<2||nm.length>60)throw new Error('ชื่อต้องยาว 2–60 ตัวอักษร');db.profiles.find(function(x){return x.id===session.uid;}).name=nm;return null;},
 admin_set_demo:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');if(a.p_on&&(!a.p_from||!a.p_to))throw new Error('เลือกวันเริ่มและวันสิ้นสุด');if(a.p_to<a.p_from)throw new Error('วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม');var s0=db.settings[0];s0.demo_on=!!a.p_on;if(a.p_from)s0.demo_from=a.p_from;if(a.p_to)s0.demo_to=a.p_to;return null;},
 admin_demo_clear:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');var dl=db.leaves.filter(function(l){return l.demo;}).map(function(l){return l.id;});var r={att:db.attendance.filter(function(x){return x.demo;}).length,leave:dl.length,notif:db.notifications.filter(function(x){return x.demo;}).length,cover:db.overrides.filter(function(o){return dl.indexOf(o.leave_id)>=0;}).length};if(!a.p_dry){db.overrides=db.overrides.filter(function(o){return dl.indexOf(o.leave_id)<0;});db.attendance=db.attendance.filter(function(x){return !x.demo;});db.leaves=db.leaves.filter(function(x){return !x.demo;});db.notifications=db.notifications.filter(function(x){return !x.demo;});}return r;},
 set_push_sub:function(a){(db.push=db.push||[]).push([session.uid,a.p_endpoint,a.p_on]);return null;},
 admin_set_profile_perms:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');var s0=db.settings[0];if(a.p_avatar!=null)s0.allow_avatar=a.p_avatar;if(a.p_theme!=null)s0.allow_theme=a.p_theme;if(a.p_geo!=null)s0.geo_required=a.p_geo;if(a.p_name!=null)s0.allow_name=a.p_name;if(a.p_cover!=null)s0.show_cover=a.p_cover;return null;},
 set_profile_order:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');(a.p_ids||[]).forEach(function(id,i){var p=db.profiles.find(function(x){return x.id===id;});if(p)p.sort_order=i+1;});return null;},
 set_my_location:function(a){var r=db.attendance.find(function(x){return x.id===a.p_att;});if(!r||r.emp!==session.uid)throw new Error('ไม่พบรายการเข้างาน');
   if(a.p_kind!=='in'&&a.p_kind!=='out')throw new Error('คำสั่งไม่ถูกต้อง');var t=a.p_kind==='in'?r.check_in:r.check_out;if(!t||Date.parse(t)<Date.now()-3e5)throw new Error('หมดเวลาบันทึกตำแหน่ง');
   db.locs=db.locs||[];var l=db.locs.find(function(x){return x.att_id===a.p_att&&x.kind===a.p_kind;}),pl=String(a.p_place||'').trim(); /* เหมือน loc_lock: พิกัดบันทึกตอนกดแล้ว แก้ไม่ได้ เติมได้แค่ชื่อสถานที่ครั้งเดียว */
   if(l){if(l.status==='ok'&&!l.place&&pl)l.place=pl.slice(0,200);return null;}
   if(['denied','unavailable','timeout','unsupported'].indexOf(a.p_status)>=0)db.locs.push({att_id:a.p_att,kind:a.p_kind,emp:r.emp,status:a.p_status,lat:null,lng:null,acc:null,place:null,created_at:new Date().toISOString()});return null;},
 admin_set_holiday:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');db.holidays=(db.holidays||[]).filter(function(h){return h.d!==a.p_d;});if(a.p_name&&a.p_name.trim())db.holidays.push({d:a.p_d,name:a.p_name.trim()});db.holidays.sort(function(x,y){return x.d<y.d?-1:1;});HOLS={};db.holidays.forEach(function(h){HOLS[h.d]=h.name;});return null;},
 admin_clear_data:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');if(!a.p_from||!a.p_to||a.p_from>a.p_to)throw new Error('เลือกช่วงวันที่ให้ถูกต้อง');
   var F=a.p_from,T=a.p_to,inR=function(d){return d>=F&&d<=T;},bd=function(ts){return new Date(Date.parse(ts)+7*36e5).toISOString().slice(0,10);};
   var att=a.p_att?db.attendance.filter(function(x){return inR(x.work_date);}):[],ov=a.p_sched?db.overrides.filter(function(x){return inR(x.work_date);}):[],
     lv=a.p_sched?db.leaves.filter(function(x){return x.from_date<=T&&x.to_date>=F;}):[],nt=a.p_notif?db.notifications.filter(function(x){return inR(bd(x.ts));}):[],
     rp=a.p_rota?(db.rota||[]).filter(function(x){return inR(x.week_from);}):[],rb=a.p_rota?(db.rota_b||[]).filter(function(x){return inR(x.start_date);}):[];
   if(!a.p_dry){var rm=function(arr,del){for(var i=arr.length-1;i>=0;i--)if(del.indexOf(arr[i])>=0)arr.splice(i,1);};
     var ids=att.map(function(x){return x.id;});rm(db.attendance,att);if(db.locs)db.locs=db.locs.filter(function(l){return ids.indexOf(l.att_id)<0;});
     rm(db.overrides,ov);rm(db.leaves,lv);rm(db.notifications,nt);if(db.rota)rm(db.rota,rp);if(db.rota_b)rm(db.rota_b,rb);if(typeof ROTA!=='undefined')rm(ROTA,rp);if(typeof ROTB!=='undefined')rm(ROTB,rb);}
   return {attendance:att.length,overrides:ov.length,leaves:lv.length,notifications:nt.length,rota:rp.length+rb.length};},
 server_now:function(){return new Date().toISOString();},
 admin_set_shift_emg:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');var t=bkk(Date.now()),T=a.p_times||{},S=['A1','A2','A3','A4'];
   if(!a.p_from||!a.p_to)throw new Error('เลือกวันที่ให้ครบ');if(a.p_from<t)throw new Error('เลือกวันเริ่มตั้งแต่วันนี้เป็นต้นไป');if(a.p_to<a.p_from)throw new Error('วันสิ้นสุดต้องไม่ก่อนวันเริ่ม');
   if((Date.parse(a.p_to)-Date.parse(a.p_from))/864e5>61)throw new Error('ตั้งได้ครั้งละไม่เกิน 62 วัน');
   if(!S.some(function(s){return T[s];}))throw new Error('เลือกกะที่จะเปลี่ยนเวลาอย่างน้อย 1 กะ');
   S.forEach(function(s){var v=T[s]||'';if(v&&!(v==='21:00'||(s==='A1'&&v==='19:00')))throw new Error('เวลากะฉุกเฉินไม่ถูกต้อง');});
   var hol=function(d){return (db.holidays||[]).some(function(h){return h.d===d||h[0]===d;});},wk=function(d){var w=new Date(d+'T12:00:00Z').getUTCDay();return w>=1&&w<=5&&!hol(d);};
   var days=[];for(var d=a.p_from;d<=a.p_to;d=new Date(Date.parse(d+'T12:00:00Z')+864e5).toISOString().slice(0,10))if(wk(d))days.push(d);
   if(!days.length)throw new Error('ทีม A ไม่ทำงานในช่วงที่เลือก');
   db.shift_day_times=db.shift_day_times||[];
   var sk=0,done={};days.forEach(function(d){S.forEach(function(s){var cur=db.shift_day_times.find(function(r){return r.work_date===d&&r.shift_id===s;}),v=T[s]||'';
     if((db.attendance||[]).some(function(r){return r.work_date===d&&r.shift_id===s;})){if((cur?String(cur.start_time).slice(0,5):'')!==v)sk++;done[d+s]=1;}});});
   days.forEach(function(d){S.forEach(function(s){if(done[d+s])return;db.shift_day_times=db.shift_day_times.filter(function(r){return !(r.work_date===d&&r.shift_id===s);});var v=T[s]||'';
     if(v){var e=((+v.slice(0,2)+9)%24);db.shift_day_times.push({work_date:d,shift_id:s,start_time:v+':00',end_time:('0'+e).slice(-2)+v.slice(2)+':00'});}});});
   var ids=[];days.forEach(function(d){S.forEach(function(s){if(!T[s]||done[d+s])return;var o=(db.overrides||[]).find(function(r){return r.work_date===d&&r.shift_id===s;}),w=o?o.cover:(typeof regOf==='function'?regOf(db,d,s):null);if(w&&ids.indexOf(w)<0)ids.push(w);});});
   var be=function(d){return d.slice(8)+'/'+d.slice(5,7)+'/'+(+d.slice(0,4)+543);};
   db.notifications.push({id:uuid(),ts:new Date().toISOString(),to_ids:ids,kind:'warn',title:'กะฉุกเฉินทีม A',body:be(a.p_from)+(a.p_to>a.p_from?' – '+be(a.p_to):'')+' · '+S.filter(function(s){return T[s];}).map(function(s){var e=((+T[s].slice(0,2)+9)%24);return 'กะ '+SH[s][1].replace(':','.')+' → '+T[s].replace(':','.')+'–'+('0'+e).slice(-2)+'.'+T[s].slice(3);}).join(' · ')});
   return {days:days.length,skipped:sk};},
 admin_del_shift_emg:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');var t=bkk(Date.now()),f=a.p_from<t?t:a.p_from;
   var n0=(db.shift_day_times||[]).length;db.shift_day_times=(db.shift_day_times||[]).filter(function(r){return !(r.work_date>=f&&r.work_date<=a.p_to&&!(db.attendance||[]).some(function(x){return x.work_date===r.work_date&&x.shift_id===r.shift_id;}));});
   if(db.shift_day_times.length===n0)throw new Error('ไม่มีกะฉุกเฉินที่ยกเลิกได้ในช่วงนี้');return n0-db.shift_day_times.length;},
 admin_set_shift_b:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');var t=bkk(Date.now());
   if(!a.p_from||!a.p_day_s||!a.p_day_e||!a.p_night_s||!a.p_night_e)throw new Error('กรอกเวลาให้ครบ');
   if(a.p_from<=t)throw new Error('เลือกวันเริ่มตั้งแต่พรุ่งนี้เป็นต้นไป');if(Date.parse(a.p_from)>Date.parse(t)+366*864e5)throw new Error('เลือกวันเริ่มได้ไม่เกิน 1 ปี');
   var ln=function(x,y){return (toM(y)-toM(x)+1440)%1440;},dm=ln(a.p_day_s,a.p_day_e),nm=ln(a.p_night_s,a.p_night_e);if(dm<60||dm>960||nm<60||nm>960)throw new Error('กะหนึ่งต้องยาว 1–16 ชั่วโมง');
   db.shift_times=(db.shift_times||[]).filter(function(r){return !(r.from_date===a.p_from&&(r.shift_id==='B1'||r.shift_id==='B2'));});
   db.shift_times.push({shift_id:'B1',from_date:a.p_from,start_time:a.p_day_s+':00',end_time:a.p_day_e+':00'},{shift_id:'B2',from_date:a.p_from,start_time:a.p_night_s+':00',end_time:a.p_night_e+':00'});
   var ids=db.profiles.filter(function(p){return p.team==='B'&&p.role==='staff'&&p.active!==false;}).map(function(p){return p.id;}),dot=function(x){return x.replace(':','.');},p=a.p_from.split('-');
   if(ids.length)db.notifications.push({id:uuid(),ts:new Date().toISOString(),to_ids:ids,title:'เปลี่ยนเวลากะทีม B',body:'ตั้งแต่ '+p[2]+'/'+p[1]+'/'+(+p[0]+543)+' กะกลางวัน '+dot(a.p_day_s)+'–'+dot(a.p_day_e)+' · กะกลางคืน '+dot(a.p_night_s)+'–'+dot(a.p_night_e),kind:''});return null;},
 admin_del_shift_b:function(a){if(session.role!=='admin')throw new Error('เฉพาะผู้ดูแลระบบ');if(!a.p_from||a.p_from<=bkk(Date.now()))throw new Error('ยกเลิกได้เฉพาะที่ยังไม่ถึงวันเริ่ม');
   var n0=(db.shift_times||[]).length;db.shift_times=(db.shift_times||[]).filter(function(r){return !(r.from_date===a.p_from&&(r.shift_id==='B1'||r.shift_id==='B2'));});if(db.shift_times.length===n0)throw new Error('ไม่พบการเปลี่ยนเวลานี้');
   var ids=db.profiles.filter(function(p){return p.team==='B'&&p.role==='staff'&&p.active!==false;}).map(function(p){return p.id;}),p=a.p_from.split('-');
   if(ids.length)db.notifications.push({id:uuid(),ts:new Date().toISOString(),to_ids:ids,title:'ยกเลิกการเปลี่ยนเวลากะทีม B',body:'ที่จะเริ่ม '+p[2]+'/'+p[1]+'/'+(+p[0]+543)+' · ใช้เวลาเดิมต่อ',kind:''});return null;},
 check_in:function(a){var me=db.profiles.find(function(p){return p.id===session.uid;});zoneChkM(a.p_date,a.p_shift,a);
   var ov=db.overrides.find(function(o){return o.work_date===a.p_date&&o.shift_id===a.p_shift;});
   var who=ov?ov.cover:regOf(db,a.p_date,a.p_shift);
   if(who!==me.id)throw new Error('คุณไม่ได้อยู่ในกะนี้');
   if(db.attendance.some(function(x){return x.emp===me.id&&!x.check_out&&st(x.work_date,x.shift_id)+du(x.work_date,x.shift_id)*6e4+12*36e5>Date.now();}))throw new Error('ยังมีกะที่ไม่ได้ออกงาน');
   var s=st(a.p_date,a.p_shift),late=Math.floor((Date.now()-s)/6e4);
   var r={id:uuid(),emp:me.id,work_date:a.p_date,shift_id:a.p_shift,check_in:new Date().toISOString(),check_out:null,late_min:Math.max(0,late),late_flag:late>db.settings[0].late_after,early_min:0,early_flag:false,is_cover:!!ov};
   db.attendance.push(r);locPutM(r.id,'in',me.id,a);if(r.late_flag)db.notifications.push({id:uuid(),ts:new Date().toISOString(),to_ids:[],title:'เข้างานสาย',body:'สาย',kind:'warn'});else{var hm=function(t){return new Date(t+252e5).toISOString().slice(11,16).replace(':','.');};db.notifications.push({id:uuid(),ts:new Date().toISOString(),to_ids:[],title:'ลงเวลาเข้างาน',body:me.name+' เข้างานเวลา '+hm(Date.now())+' · กะ '+hm(s)+' · '+a.p_date.slice(8,10)+'/'+a.p_date.slice(5,7),kind:''});}return r;},
 check_out:function(a){var r=db.attendance.find(function(x){return x.id===a.p_id;});zoneChkM(r.work_date,r.shift_id,a);r.check_out=new Date().toISOString();locPutM(r.id,'out',r.emp,a);var e=st(r.work_date,r.shift_id)+du(r.work_date,r.shift_id)*6e4,early=Math.floor((e-Date.now())/6e4);r.early_min=Math.max(0,early);r.early_flag=early>0;var me=db.profiles.find(function(p){return p.id===r.emp;})||{},hm=function(t){return new Date(t+252e5).toISOString().slice(11,16).replace(':','.');};if(r.early_flag)db.notifications.push({id:uuid(),ts:new Date().toISOString(),to_ids:[],title:'ออกงานก่อนเวลา',body:'ออกก่อน',kind:'warn'});else db.notifications.push({id:uuid(),ts:new Date().toISOString(),to_ids:[],title:'ลงเวลาออกงาน',body:me.name+' ออกงานเวลา '+hm(Date.now())+' · กะ '+hm(st(r.work_date,r.shift_id))+' · '+r.work_date.slice(8,10)+'/'+r.work_date.slice(5,7),kind:''});return r;},
 set_override_days:function(a){var done=0,sk=[];var nm=function(id){var q=db.profiles.find(function(p){return p.id===id;});return q?q.name:'';};
   var shiftOnM=function(id,d){var ks=Object.keys(SH);for(var i=0;i<ks.length;i++){if(ks[i]!=='A5'&&teamWorks(SH[ks[i]][0],d)&&regOf(db,d,ks[i])===id)return ks[i];}return null;};
   var up=function(o){db.overrides=db.overrides.filter(function(x){return !(x.work_date===o.work_date&&x.shift_id===o.shift_id);});db.overrides.push(o);};
   (a.p_dates||[]).forEach(function(d){var t=SH[a.p_shift][0];if(!teamWorks(t,d)){sk.push(d);return;}var reg=regOf(db,d,a.p_shift);
     if(a.p_mode==='work'){db.overrides=db.overrides.filter(function(o){return !(o.work_date===d&&(o.shift_id===a.p_shift||(o.kind==='swap'&&o.cover===reg)));});done++;return;}
     if(a.p_mode==='off'){if(!reg){sk.push(d);return;}up({work_date:d,shift_id:a.p_shift,cover:null,note:a.p_note||'',kind:'',leave_id:null,set_by:session.uid,set_at:new Date().toISOString()});done++;return;}
     if(!reg||reg===a.p_other){sk.push(d);return;}
     if(a.p_mode==='cover'){up({work_date:d,shift_id:a.p_shift,cover:a.p_other,note:a.p_note||'',kind:'',leave_id:null,set_by:session.uid,set_at:new Date().toISOString()});}
     else{var oth=shiftOnM(a.p_other,d);if(!oth||oth===a.p_shift){sk.push(d);return;}up({work_date:d,shift_id:a.p_shift,cover:a.p_other,note:'สลับกะกับ '+nm(reg),kind:'swap',leave_id:null,set_by:session.uid,set_at:new Date().toISOString()});up({work_date:d,shift_id:oth,cover:reg,note:'สลับกะกับ '+nm(a.p_other),kind:'swap',leave_id:null,set_by:session.uid,set_at:new Date().toISOString()});}
     done++;});
   return {done:done,skipped:sk};},
 admin_attendance:function(a){db.attendance=db.attendance.filter(function(x){return !(x.work_date===a.p_date&&x.shift_id===a.p_shift);});if(!a.p_in)return null;
   var s=st(a.p_date,a.p_shift),en=s+du(a.p_date,a.p_shift)*6e4,li=Math.floor((Date.parse(a.p_in)-s)/6e4),eo=a.p_out?Math.floor((en-Date.parse(a.p_out))/6e4):0;
   db.attendance.push({id:uuid(),emp:a.p_emp,work_date:a.p_date,shift_id:a.p_shift,check_in:a.p_in,check_out:a.p_out,late_min:Math.max(0,li),late_flag:li>db.settings[0].late_after,early_min:Math.max(0,eo),early_flag:eo>0,is_cover:db.overrides.some(function(o){return o.work_date===a.p_date&&o.shift_id===a.p_shift;}),by_admin:session.uid,admin_note:a.p_note||''});return null;},
 set_rotation:function(a){var wk=monday(a.p_week||bkk(Date.now()));db.rota=ROTA=db.rota.filter(function(r){return r.week_from<wk;});if(!a.p_week){db.rota.push({week_from:wk,active:false,cyc:4,a2:null,a3:null,a4:null,a1:null});return null;}if((a.p_fixed||[]).some(function(f){return !a['p_'+f.toLowerCase()];}))throw new Error('กะที่ล็อกต้องมีคนอยู่');db.rota.push({week_from:wk,active:true,cyc:4,a2:a.p_a2,a3:a.p_a3,a4:a.p_a4,a1:a.p_a1,fixed:a.p_fixed||[]});return null;},
 set_rotation_b:function(a){if(dow(a.p_start)!==5)throw new Error('วันเริ่มรอบต้องเป็นวันศุกร์');db.rota_b=ROTB=db.rota_b.filter(function(r){return r.start_date<a.p_start;});db.rota_b.push({start_date:a.p_start,active:true,b_day:a.p_day,b_night:a.p_night,fixed:!!a.p_fixed});return null;},
 call_flex:function(a){db.overrides=db.overrides.filter(function(o){return !(o.work_date===a.p_date&&o.kind==='flex');});if(!a.p_emp)return null;db.overrides.push({work_date:a.p_date,shift_id:'A5',cover:a.p_emp,note:a.p_note||'เรียกเข้ากะฉุกเฉิน',kind:'flex',leave_id:null,set_by:session.uid,set_at:new Date().toISOString()});if(a.p_move){var home=Object.keys(SH).find(function(sid){return sid!=='A5'&&regOf(db,a.p_date,sid)===a.p_emp;});if(home&&!db.overrides.some(function(o){return o.work_date===a.p_date&&o.shift_id===home;}))db.overrides.push({work_date:a.p_date,shift_id:home,cover:null,note:'ย้ายไปกะ 19.00–04.00',kind:'flex',leave_id:null,set_by:session.uid,set_at:new Date().toISOString()});}return null;},
 set_override:function(a){db.overrides=db.overrides.filter(function(o){return !(o.work_date===a.p_date&&o.shift_id===a.p_shift);});if(a.p_cover)db.overrides.push({work_date:a.p_date,shift_id:a.p_shift,cover:a.p_cover,note:a.p_note,kind:'',leave_id:null,set_by:session.uid,set_at:new Date().toISOString()});return null;},
 request_leave:function(a){var me=db.profiles.find(function(p){return p.id===session.uid;});var td0=bkk(Date.now());if(a.p_type==='sick'){if(a.p_to>td0)throw new Error('ลาป่วยลาล่วงหน้าไม่ได้ (ลาได้ถึงวันนี้)');if(a.p_from<addDays(td0,-3))throw new Error('ลาป่วยย้อนหลังได้ไม่เกิน 3 วัน');}else if(a.p_from<td0)throw new Error('เลือกวันที่ตั้งแต่วันนี้เป็นต้นไป');var n=0;for(var d=a.p_from;d<=a.p_to;d=addDays(d,1))if(DAYS[SH[me.shift_id][0]].indexOf(dow(d))>=0)n++;
   var l={id:uuid(),emp:me.id,type:a.p_type,from_date:a.p_from,to_date:a.p_to,days:n,reason:a.p_reason,status:'pending',note:'',decided_by:null,decided_at:null,created_at:new Date().toISOString()};db.leaves.push(l);return l;},
 admin_cancel_leave:function(a){var l=db.leaves.find(function(x){return x.id===a.p_id&&x.status==='approved';});if(!l)throw new Error('ไม่พบการลาที่อนุมัติแล้ว');var td=new Date(Date.now()+7*36e5).toISOString().slice(0,10);if(l.from_date<td)throw new Error('เริ่มลาไปแล้ว ยกเลิกไม่ได้ ให้แก้ในตารางกะแทน');db.overrides=db.overrides.filter(function(o){return o.leave_id!==l.id;});l.status='cancelled';l.decided_by=session.uid;l.decided_at=new Date().toISOString();db.notifications.push({id:uuid(),ts:new Date().toISOString(),to_ids:[l.emp],title:'ยกเลิกการลา',body:'ผู้ดูแลยกเลิกการลา',kind:'warn'});return null;},
 cancel_leave:function(a){db.leaves.find(function(l){return l.id===a.p_id;}).status='cancelled';return null;},
 approve_leave:function(a){var l=db.leaves.find(function(x){return x.id===a.p_id;});a.p_covers.forEach(function(c){db.overrides.push({work_date:c.work_date,shift_id:c.shift_id,cover:c.cover,note:'ลา',kind:l.type,leave_id:l.id,set_by:session.uid,set_at:new Date().toISOString()});});l.status='approved';return null;},
 reject_leave:function(a){var l=db.leaves.find(function(x){return x.id===a.p_id;});l.status='rejected';l.note=a.p_note;return null;},
 mark_read:function(a){a.p_ids.forEach(function(i){db.reads.push({notif_id:i,user_id:session.uid});});return null;},
 set_my_notify:function(a){db.profiles.find(function(p){return p.id===session.uid;}).notify=a.p_on;return null;},
 admin_notify:function(a){db.notifications.push({id:uuid(),ts:new Date().toISOString(),to_ids:a.p_to,title:a.p_title,body:a.p_body,kind:a.p_kind});return null;}
};
window.supabase={createClient:function(){return {
  auth:{getSession:function(){return Promise.resolve({data:{session:session&&{user:{id:session.uid}}}});},
    signInWithPassword:function(o){var u=o.email.split('@')[0],r=db.pw[u];if(!r||r[1]!==o.password)return Promise.resolve({data:{},error:{message:'Invalid login credentials'}});session={uid:r[0],role:db.profiles.find(function(p){return p.id===r[0];}).role};return Promise.resolve({data:{user:{id:r[0]}},error:null});},
    signOut:function(o){window.__calls.push(['signOut',o||{}]);session=null;return Promise.resolve({});},
    // จำลอง: __revoked = ถูกออกจากระบบจากเครื่องอื่น (ต่ออายุไม่ได้) · __expiredOnce = หมดอายุครั้งเดียว ต่ออายุแล้วใช้ได้
    refreshSession:function(){window.__calls.push(['refresh']);if(window.__revoked||!session)return Promise.resolve({data:{session:null},error:{message:'Invalid Refresh Token: Refresh Token Not Found'}});window.__expiredOnce=false;return Promise.resolve({data:{session:{user:{id:session.uid}}},error:null});}},
  from:function(t){return new Q(t);},
  rpc:function(n,a){window.__calls.push(['rpc',n,a]);if(window.__revoked||window.__expiredOnce)return Promise.resolve({data:null,status:401,error:{code:'42501',message:'permission denied for function '+n}});try{var d=RPC[n](a||{});return Promise.resolve({data:d,error:null});}catch(e){return Promise.resolve(fail(e.message));}},
  functions:{invoke:function(n,o){window.__calls.push(['fn',n,o.body]);var b=o.body;
    if(window.__revoked||window.__expiredOnce){return Promise.resolve({data:null,error:{message:'Edge Function returned a non-2xx status code',context:{status:401,json:function(){return Promise.resolve({error:'ยังไม่ได้ล็อกอิน'});}}}});}
    var okPw=function(x){return typeof x==='string'&&/^[\x21-\x7E]{8,72}$/.test(x);},err=function(m){return Promise.resolve({data:null,error:{message:m,context:{json:function(){return Promise.resolve({error:m});}}}});};
    var meP=db.profiles.find(function(p){return p.id===session.uid;});
    if(b.action==='change_own'){if(!okPw(b.password))return err('รหัสผ่านไม่ผ่านเกณฑ์');if(db.pw[meP.username][1]!==b.current)return err('รหัสผ่านปัจจุบันไม่ถูกต้อง');if(b.password===b.current)return err('รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม');db.pw[meP.username][1]=b.password;meP.must_change_pw=false;return Promise.resolve({data:{ok:true},error:null});}
    if(meP.role!=='admin')return err('เฉพาะผู้ดูแลระบบ');
    if(b.action==='set_password'){if(!okPw(b.password))return err('รหัสผ่านไม่ผ่านเกณฑ์');var tp=db.profiles.find(function(p){return p.id===b.id;});db.pw[tp.username][1]=b.password;tp.must_change_pw=true;return Promise.resolve({data:{ok:true},error:null});}
    if(b.action==='create'){if(!okPw(b.password))return err('รหัสผ่านไม่ผ่านเกณฑ์');var id=uuid();db.profiles.push({id:id,username:b.username,name:b.name,role:b.role,team:b.team,shift_id:b.shift_id,phone:b.phone||'',active:true,can_work:!!b.can_work,notify:true,must_change_pw:true,created_at:new Date().toISOString()});db.pw[b.username]=[id,b.password];return Promise.resolve({data:{ok:true,id:id},error:null});}
    if(b.action==='delete'){db.profiles=db.profiles.filter(function(p){return p.id!==b.id;});return Promise.resolve({data:{ok:true},error:null});}
    return Promise.resolve({data:{ok:true},error:null});}}
};}};
})();
