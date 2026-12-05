/* WiFi-Check service worker: รับ Web Push แล้วแสดงแจ้งเตือน + ตัวเลขบนไอคอนแอป
   ไม่เก็บแคชหน้าเว็บ (เว็บโหลดใหม่จากเซิร์ฟเวอร์ทุกครั้งเหมือนเดิม) */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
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
