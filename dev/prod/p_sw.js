/* แคชหน้าแอปในเครื่อง (sw.js): เปิดแอปจากในเครื่องทันที → หน้าโลโก้ของ Android สั้นลง
   ลงทะเบียน service worker ให้ทุกคน (เดิมลงเฉพาะตอนเปิดแจ้งเตือน) · มีเวอร์ชันใหม่ → แถบ #swbar แตะแล้วโหลดใหม่ */
function swNew(){
  if($('swbar'))return;
  var b=document.createElement('button');b.id='swbar';b.type='button';
  b.textContent='มีเวอร์ชันใหม่ · แตะเพื่อโหลด';
  b.onclick=function(){b.disabled=true;location.reload();};
  document.body.appendChild(b);
}
(function(){
  if(!('serviceWorker' in navigator)||!window.isSecureContext||(window.__mockdb&&!window.__swForce))return;
  navigator.serviceWorker.addEventListener('message',function(e){if(e.data&&e.data.t==='wc-new')swNew();});
  try{navigator.serviceWorker.startMessages();}catch(e){}
  navigator.serviceWorker.register('sw.js').catch(function(){});
})();
