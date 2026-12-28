/* عامل خدمة تطبيق رابطة أبناء أبو فاطمة — الإشعارات الخارجية */
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) {}
  var title = d.title || "رابطة أبناء أبو فاطمة بالرياض";
  var opts = {
    body: d.body || "",
    icon: "apple-touch-icon.png",
    badge: "apple-touch-icon.png",
    dir: "rtl",
    lang: "ar",
    vibrate: [200, 100, 200],
    data: { url: d.url || "./" }
  };
  var tasks = [self.registration.showNotification(title, opts)];
  if (self.navigator && self.navigator.setAppBadge) {
    try { tasks.push(self.navigator.setAppBadge(1)); } catch (_) {}
  }
  e.waitUntil(Promise.all(tasks));
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  if (self.navigator && self.navigator.clearAppBadge) {
    try { self.navigator.clearAppBadge(); } catch (_) {}
  }
  var target = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ("focus" in list[i]) return list[i].focus();
      }
      if (clients.openWindow) return clients.openWindow(target);
    })
  );
});

self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(clients.claim()); });
