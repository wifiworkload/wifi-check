/* WiFi-Check service worker (v2)
   1) รับ Web Push แล้วแสดงแจ้งเตือน + ตัวเลขบนไอคอนแอป
   2) เก็บสำเนาหน้าแอป (index.html) + config.js ไว้ในเครื่อง → เปิดแอปจากในเครื่องทันที ไม่ต้องรอเน็ต
      (หน้าโลโก้ของ Android ตอนเปิดแอปจึงสั้นลง) แล้วโหลดของใหม่จากเซิร์ฟเวอร์เบื้องหลัง
      ถ้าหน้าแอปบนเซิร์ฟเวอร์เปลี่ยน → ส่งข้อความ {t:'wc-new'} ให้หน้าเว็บขึ้นแถบ "มีเวอร์ชันใหม่ · แตะเพื่อโหลด"
   ข้อมูล (Supabase) ไม่ผ่านแคชนี้ — ดึงสดทุกครั้งเหมือนเดิม */
var SHELL = 'wc-shell-v1';
self.addEventListener('install', function (e) {
  self.skipWaiting();
  /* เก็บสำเนาไว้ตั้งแต่ติดตั้ง → การเปิดครั้งถัดไปเร็วทันที */
  var root = self.registration.scope;
  e.waitUntil(caches.open(SHELL).then(function (c) {
    return Promise.all([root, root + 'config.js'].map(function (k) {
      return c.match(k).then(function (h) {
        if (h) return;
        return fetch(k, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) { if (r.ok && r.type === 'basic') return c.put(k, r); });
      }).catch(function () {});
    }));
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('wc-shell-') === 0 && k !== SHELL; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function tell(e) {
  var msg = { t: 'wc-new' };
  var id = e.resultingClientId || e.clientId;
  return (id ? self.clients.get(id) : Promise.resolve(null)).then(function (c) {
    if (c) { c.postMessage(msg); return; }
    return self.clients.matchAll({ type: 'window' }).then(function (l) { l.forEach(function (x) { x.postMessage(msg); }); });
  }).catch(function () {});
}
/* หน้าแอป: ใช้สำเนาในเครื่องก่อน + โหลดใหม่เก็บไว้เบื้องหลัง (ไม่มีสำเนา → รอเน็ตแบบเดิม) */
function shell(e, key) {
  e.respondWith(caches.open(SHELL).then(function (c) {
    return c.match(key).then(function (old) {
      var oldText = old ? old.clone().text() : null; // อ่านก่อนส่งให้หน้าเว็บ (ส่งแล้วอ่านซ้ำไม่ได้)
      var net = fetch(key, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) {
        if (!r || !r.ok || r.type !== 'basic') return r;
        var keep = r.clone();
        var cmp = oldText ? Promise.all([oldText, keep.clone().text()]) : Promise.resolve(null);
        return cmp.then(function (t) {
          return c.put(key, keep).then(function () { if (t && t[0] !== t[1]) return tell(e); });
        }).then(function () { return r; }, function () { return r; });
      });
      if (old) { e.waitUntil(net.catch(function () {})); return old; }
      return net;
    });
  }));
}
/* config.js: ใช้ของในเครื่องก่อน แล้วอัปเดตเบื้องหลัง */
function swr(e, key) {
  e.respondWith(caches.open(SHELL).then(function (c) {
    return c.match(key).then(function (old) {
      var net = fetch(key, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) {
        if (r && r.ok && r.type === 'basic') return c.put(key, r.clone()).then(function () { return r; }, function () { return r; });
        return r;
      });
      if (old) { e.waitUntil(net.catch(function () {})); return old; }
      return net;
    });
  }));
}
self.addEventListener('fetch', function (e) {
  var q = e.request;
  if (q.method !== 'GET') return;
  var root = self.registration.scope, u = q.url.split('#')[0].split('?')[0];
  if (q.mode === 'navigate' && (u === root || u === root + 'index.html')) return shell(e, root);
  if (u === root + 'config.js') return swr(e, root + 'config.js');
});

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  var jobs = [self.registration.showNotification(d.title || 'WiFi-Check', {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || undefined, data: { url: './' }
  })];
  var nav = self.navigator;
  if (nav && 'setAppBadge' in nav) {
    if (typeof d.badge === 'number' && d.badge > 0) jobs.push(nav.setAppBadge(d.badge).catch(function () {}));
    else if (d.badge === 0 || d.badge === null) jobs.push(nav.clearAppBadge().catch(function () {}));
  }
  e.waitUntil(Promise.all(jobs));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) return list[i].focus(); }
    return self.clients.openWindow ? self.clients.openWindow('./') : null;
  }));
});
