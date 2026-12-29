/*
 * Service worker suaraku /m: menampilkan push dari Firebase Cloud Messaging.
 * Pesan berupa data saja (lihat FcmPushSender): { judul, teks, tautan, notificationId }.
 * Ketukan menandai notifikasi sudah dibaca, agar WA cadangan untuk notifikasi
 * yang sama tidak dikirim, lalu membuka tiketnya.
 */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

function bacaData(event) {
  if (!event.data) return null;
  let payload;
  try {
    payload = event.data.json();
  } catch {
    return null;
  }
  // FCM membungkus isi pesan data di `data`.
  const d = payload && typeof payload.data === "object" ? payload.data : payload;
  if (!d || typeof d.judul !== "string") return null;
  return d;
}

// Hanya path di situs ini; tautan lain diganti halaman notifikasi.
function tautanAman(tautan) {
  return typeof tautan === "string" && tautan.startsWith("/") && !tautan.startsWith("//")
    ? tautan
    : "/m/notifikasi";
}

self.addEventListener("push", (event) => {
  const d = bacaData(event);
  if (!d) return;
  const notificationId = typeof d.notificationId === "string" ? d.notificationId : "";
  event.waitUntil(
    self.registration.showNotification(d.judul, {
      body: typeof d.teks === "string" ? d.teks : "",
      icon: "/ikon/icon-192.png",
      badge: "/ikon/icon-192.png",
      tag: notificationId || undefined,
      data: { tautan: tautanAman(d.tautan), notificationId },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { tautan, notificationId } = event.notification.data || {};
  const tujuan = new URL(tautanAman(tautan), self.location.origin).href;

  event.waitUntil(
    (async () => {
      if (notificationId && /^[A-Za-z0-9_-]{1,64}$/.test(notificationId)) {
        await fetch(`/api/v1/notifications/${notificationId}/read`, {
          method: "POST",
          credentials: "same-origin",
        }).catch(() => undefined);
      }
      const jendela = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const c of jendela) {
        if ("navigate" in c && new URL(c.url).origin === self.location.origin) {
          await c.focus();
          return c.navigate(tujuan);
        }
      }
      return self.clients.openWindow(tujuan);
    })(),
  );
});
