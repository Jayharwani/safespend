/* Imported into the generated service worker (see workbox.importScripts in
   vite.config.ts). It handles taps on reminders, and sends the day's reminder
   when the phone wakes it. The app works the reminders out, see
   src/logic/reminders.ts. This only looks up today's. */

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((open) => {
      const app = open.find((c) => "focus" in c);
      return app ? app.focus() : self.clients.openWindow("/");
    })
  );
});

const done = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

async function remind() {
  const db = await done(indexedDB.open("headroom"));
  try {
    if (!db.objectStoreNames.contains("app")) return;
    const now = new Date();
    const two = (n) => String(n).padStart(2, "0");
    const today = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
    const store = db.transaction("app", "readwrite").objectStore("app");
    const reminder = ((await done(store.get("reminders"))) || []).find((r) => r.day === today);
    if (!reminder || (await done(store.get("reminded"))) === today) return;
    await done(store.put(today, "reminded"));
    await self.registration.showNotification(reminder.title, {
      body: reminder.body,
      tag: "headroom-day",
      icon: "/pwa-192.png",
      badge: "/badge-96.png",
    });
  } finally {
    db.close();
  }
}

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "headroom-day") event.waitUntil(remind());
});
