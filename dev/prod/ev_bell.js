    case 'bell-notify':
      var nv=(me.notify===false);
      rpc('set_my_notify',{p_on:nv}).then(function(){me.notify=nv;renderChrome();toast(nv?'เปิดแจ้งเตือนในเว็บแล้ว':'ปิดแจ้งเตือนในเว็บแล้ว',nv?'จะมีป๊อปอัปและตัวเลขที่กระดิ่งเมื่อมีการแจ้งเตือน':'จะไม่มีป๊อปอัปและตัวเลขที่กระดิ่ง (ยังดูรายการได้)');},function(er){toast('ตั้งค่าไม่สำเร็จ',errMsg(er),'warn');});
      break;
    case 'bell-push':
      if(me.push){me.push=false;lsSet('wc-push-'+me.id,'0');pushUnsub();renderChrome();toast('ปิดแจ้งเตือนของเครื่องแล้ว','เครื่องนี้จะไม่เด้งแจ้งเตือนอีก');break;}
      if(pushSupported()){
        pushSub(true).then(function(ok){
          me.push=ok;lsSet('wc-push-'+me.id,ok?'1':'0');renderChrome();
          toast(ok?'เปิดแจ้งเตือนของเครื่องแล้ว':'เบราว์เซอร์ไม่อนุญาต',ok?'เด้งแจ้งเตือนได้แม้ปิดแอปอยู่':'อนุญาตการแจ้งเตือนในตั้งค่าเบราว์เซอร์ก่อน',ok?'ok':'');
        },function(){toast('เปิดแจ้งเตือนไม่สำเร็จ','ลองใหม่อีกครั้ง หรือเพิ่มเว็บลงหน้าจอโฮมแล้วเปิดจากไอคอน');});
        break;
      }
      try{
        if(!window.Notification)throw new Error('none');
        Notification.requestPermission().then(function(p){
          me.push=(p==='granted');lsSet('wc-push-'+me.id,me.push?'1':'0');renderChrome();
          toast(me.push?'เปิดแจ้งเตือนของเครื่องแล้ว':'เบราว์เซอร์ไม่อนุญาต',me.push?'เบราว์เซอร์นี้เด้งได้เฉพาะตอนเปิดแอปอยู่':'อนุญาตการแจ้งเตือนในตั้งค่าเบราว์เซอร์ก่อน');
        },function(){toast('เปิดแจ้งเตือนไม่ได้','เบราว์เซอร์ไม่อนุญาตในหน้านี้');});
      }catch(err){toast('เครื่องนี้ยังเปิดแจ้งเตือนไม่ได้','iPhone: เพิ่มเว็บลงหน้าจอโฮมแล้วเปิดจากไอคอน');}
      break;
    case 'bell-badge':
      var bo=!badgeOn();prefSave('badge',bo);syncBadge();renderChrome();
      toast(bo?'แสดงตัวเลขบนไอคอนแอป':'ซ่อนตัวเลขบนไอคอนแอป',bo?'จำนวนแจ้งเตือนที่ยังไม่อ่าน':'ไอคอนแอปจะไม่มีตัวเลข');
      if(bo&&'setAppBadge' in navigator&&window.Notification&&Notification.permission==='default')try{Notification.requestPermission().then(syncBadge);}catch(x){}
      break;
