// Service worker del panel del creador (ADR 049). Solo avisos push: no intercepta peticiones
// (sin "fetch"), así que no cachea ni cambia cómo carga el sitio.
self.addEventListener("push", (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {
    d = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(d.title || "Tu academia hoy", {
      body: d.body || "",
      icon: "/icon.png",
      badge: "/icon.png",
      tag: "resumen-diario",
      data: { url: typeof d.url === "string" && d.url.startsWith("/") ? d.url : "/inicio" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/inicio", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ventanas) => {
      for (const v of ventanas) {
        if (v.url.startsWith(self.location.origin) && "focus" in v) {
          v.navigate(url);
          return v.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
