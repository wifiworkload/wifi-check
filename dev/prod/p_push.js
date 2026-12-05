/* ตัวเลขบนไอคอนแอป + Web Push (5 ธ.ค. 2569)
   - ตัวเลขบนไอคอน = จำนวนแจ้งเตือนที่ยังไม่อ่าน (navigator.setAppBadge) · เปิด-ปิดได้ที่กระดิ่ง จำแยกตามบัญชี (prefs.badge)
   - Push ของเครื่อง: สมัครผ่าน service worker (sw.js) + กุญแจ VAPID → บันทึกที่ push_subs (set_push_sub)
     แจ้งเตือนใหม่ในฐานข้อมูล → ทริกเกอร์เรียก Edge Function "push" → ส่งถึงเครื่อง แม้ปิดแอปอยู่ (พร้อมตัวเลขบนไอคอน)
   - iPhone/iPad: ต้อง "เพิ่มไปยังหน้าจอโฮม" แล้วเปิดจากไอคอนก่อน (iOS 16.4 ขึ้นไป)
   - เบราว์เซอร์ที่ไม่รองรับ: ใช้แบบเดิม (เด้งเฉพาะตอนเปิดแอปอยู่) */
var VAPID_PUB='BBmYIP6yvlefSACO0aLQWYSX_eHD4D9uNs78HEHn9SCjQ_VeELqeCsCSEbdx12zrGL7_obrVeqJfocq8tSSo5eI';
var pushLive=false; // เครื่องนี้สมัคร Push จริงแล้ว (ไม่ต้องเด้งซ้ำจากหน้าเว็บ)
function badgeOn(){return !(UP&&UP.badge===false);}
function syncBadge(){
  try{
    if(!('setAppBadge' in navigator))return;
    var n=me&&badgeOn()?unread():0;
    (n>0?navigator.setAppBadge(n):navigator.clearAppBadge()).catch(function(){});
  }catch(e){}
}
function pushSupported(){return !!(window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&window.Notification)&&!window.__mockdb;}
function pushKey(){var s=VAPID_PUB.replace(/-/g,'+').replace(/_/g,'/'),b=atob(s+'==='.slice((s.length+3)%4)),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}
async function pushSub(ask){
  if(!pushSupported())return false;
  if(Notification.permission!=='granted'){if(!ask)return false;if(await Notification.requestPermission()!=='granted')return false;}
  var reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;
  var sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushKey()});
  var j=sub.toJSON();
  await rpc('set_push_sub',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_on:true});
  pushLive=true;return true;
}
async function pushUnsub(){
  pushLive=false;
  try{
    if(!pushSupported())return;
    var reg=await navigator.serviceWorker.getRegistration(),sub=reg&&await reg.pushManager.getSubscription();
    if(sub){try{await rpc('set_push_sub',{p_endpoint:sub.endpoint,p_p256dh:'',p_auth:'',p_on:false});}catch(e){}await sub.unsubscribe();}
  }catch(e){}
}
// เข้าระบบ: ถ้าเคยเปิด Push ไว้ในเครื่องนี้ สมัครใหม่ให้เงียบ ๆ (ไม่ถามสิทธิ์ซ้ำ) · ออกจากระบบ: เลิกส่งมาเครื่องนี้
function pushResume(){if(me&&me.push)pushSub(false).catch(function(){});}
