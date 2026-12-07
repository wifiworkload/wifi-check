setInterval(refreshData,45000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)refreshData();});
/* หน้าโครง (skeleton): จำไว้ใช้ตอนเข้าสู่ระบบ · ระหว่างเช็ก session ไม่วาดหน้าล็อกอิน (กันแวบ) */
var SKEL_T=$('top').innerHTML,SKEL_M=$('main').innerHTML;
function skelShow(uid){
  var k='staff';try{if(localStorage.getItem('wc-last-uid')===uid&&localStorage.getItem('wc-skel')==='admin')k='admin';}catch(e){}
  document.documentElement.setAttribute('data-skel',k);
  $('top').innerHTML=SKEL_T;$('nav').innerHTML='';$('nav').hidden=true;$('main').innerHTML=SKEL_M;
}
(async function boot(){
  if(!sb){renderAll();$('main').innerHTML='<section class="card"><p class="err">โหลดระบบไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วรีเฟรชหน้านี้</p></section>';return;}
  try{var r=await sb.auth.getSession();if(r.data&&r.data.session)await enter(r.data.session.user.id);}catch(e){}
  if(!me){userThemeOff();renderAll();} // ไม่ได้ล็อกอิน → ธีมของเครื่อง + หน้าล็อกอิน
})();
})();
</script>
