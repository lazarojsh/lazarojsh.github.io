/* Mysteria — service worker das notificações
   Mostra a notificação do sistema e, ao tocar nela,
   traz a Mysteria para a frente já na conversa certa. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const sala = e.notification.data && e.notification.data.sala;
  const destino = new URL("./index.html" + (sala ? "#sala=" + sala : ""), self.location.href).href;
  e.waitUntil(
    self.clients.matchAll({type: "window", includeUncontrolled: true}).then(clientes => {
      for (const cliente of clientes) {
        if (cliente.url.includes("/tradutor/")) {
          cliente.postMessage({tipo: "abrir-sala", sala});
          return cliente.focus();
        }
      }
      return self.clients.openWindow(destino);
    })
  );
});
