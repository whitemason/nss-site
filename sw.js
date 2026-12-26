/* NSS 웹 알림 서비스 워커(nss-backend-supabase 028 member-push 와 짝).
 * 알림 서버가 보낸 글은 이 브라우저만 풀 수 있게 잠겨 와요. 받은 글(제목 · 본문 · 열 화면)만 보여 주고 아무것도 저장하지 않아요. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const TABS = ["schedule", "wish", "notice", "swap", "inquiry"];

self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = {}; }
  const tab = TABS.includes(d.tab) ? d.tab : "schedule";
  const title = typeof d.title === "string" && d.title ? d.title : "NSS";
  const body = typeof d.body === "string" ? d.body : "새 알림이 왔어요.";
  event.waitUntil(self.registration.showNotification(title, {
    body,
    tag: typeof d.tag === "string" ? d.tag : tab,
    renotify: true,
    icon: "/icon.png",
    badge: "/icon.png",
    data: { tab, year: Number.isInteger(d.year) ? d.year : null, month: Number.isInteger(d.month) ? d.month : null },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { tab, year, month } = event.notification.data || {};
  const q = new URLSearchParams({ tab: tab || "schedule" });
  if (year && month) { q.set("year", String(year)); q.set("month", String(month)); }
  const url = new URL(`/member/?${q}`, self.location.origin).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin && "focus" in c) {
        await c.focus();
        c.postMessage({ type: "nss-open", tab: tab || "schedule", year, month });
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
