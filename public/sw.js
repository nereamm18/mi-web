// HeatWave service worker: makes the app installable and shows a simple page when there is no connection.
const OFFLINE = '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HeatWave</title><body style="font-family:system-ui;padding:2rem;text-align:center;color:#334155"><h1 style="color:#ea580c">Sin conexión</h1><p>HeatWave necesita internet para mostrar la previsión actual. Vuelve a intentarlo en un momento.</p></body></html>';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(event.request).catch(() => new Response(OFFLINE, { headers: { 'content-type': 'text/html; charset=utf-8' } })),
  );
});
