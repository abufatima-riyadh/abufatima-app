/* عامل خدمة تطبيق اشكانية — الإشعارات الخارجية + وضع الأوفلاين */
var CACHE = "ashkaniya-cache-2026-12-31-101";
var CORE = ["./", "./index.html", "./apple-touch-icon.png", "./taunt-fast2.mp3", "./snd-step.mp3", "./snd-dice.mp3", "./six.mp3", "./out.mp3", "./home.mp3", "./win.mp3", "./start.mp3"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
    }).then(function () { return clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* بيانات Supabase وغيرها: شبكة فقط */
  var isPage = req.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("index.html");
  if (isPage) {
    /* الصفحة: الشبكة أولاً (عشان التحديثات)، والكاش بديل عند الأوفلاين */
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put("./index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match("./index.html", {ignoreSearch: true});
      })
    );
    return;
  }
  /* الملفات الثابتة (أصوات/صور): الكاش أولاً */
  e.respondWith(
    caches.match(req, {ignoreSearch: true}).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      });
    })
  );
});

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) {}
  var title = d.title || "اشكانية";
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
