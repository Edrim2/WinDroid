/* WinDroid — service worker: funciona offline após a primeira visita. */
const VERSION = "windroid-v2";

const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/logo.svg",
  // estilos
  "./assets/css/tokens.css",
  "./assets/css/wallpapers.css",
  "./assets/css/base.css",
  "./assets/css/boot.css",
  "./assets/css/desktop.css",
  "./assets/css/menu.css",
  "./assets/css/windows.css",
  "./assets/css/taskbar.css",
  "./assets/css/start.css",
  "./assets/css/action-center.css",
  "./assets/css/apps.css",
  // núcleo
  "./core/main.js",
  "./core/apps.js",
  "./core/boot.js",
  "./core/desktop.js",
  "./core/events.js",
  "./core/fs.js",
  "./core/native.js",
  "./core/notifications.js",
  "./core/start.js",
  "./core/store.js",
  "./core/taskbar.js",
  "./core/windows.js",
  "./core/action-center.js",
  // ui
  "./ui/dialog.js",
  "./ui/icons.js",
  "./ui/menu.js",
  "./ui/theme.js",
  "./ui/toast.js",
  // aplicativos
  "./apps/explorer/index.js", "./apps/explorer/styles.css",
  "./apps/browser/index.js", "./apps/browser/styles.css",
  "./apps/notepad/index.js", "./apps/notepad/styles.css",
  "./apps/calculator/index.js", "./apps/calculator/styles.css",
  "./apps/paint/index.js", "./apps/paint/styles.css",
  "./apps/gallery/index.js", "./apps/gallery/styles.css",
  "./apps/player/index.js", "./apps/player/styles.css",
  "./apps/clock/index.js", "./apps/clock/styles.css",
  "./apps/calendar/index.js", "./apps/calendar/styles.css",
  "./apps/terminal/index.js", "./apps/terminal/styles.css",
  "./apps/taskmgr/index.js", "./apps/taskmgr/styles.css",
  "./apps/settings/index.js", "./apps/settings/styles.css",
  // jogos
  "./games/chip8/index.js", "./games/chip8/styles.css",
  "./games/chip8/cpu.js", "./games/chip8/assembler.js", "./games/chip8/roms.js",
  "./games/wd8/index.js", "./games/wd8/styles.css",
  "./games/wd8/cpu.js", "./games/wd8/assembler.js", "./games/wd8/roms.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.origin !== self.location.origin) return;

  // Navegação: rede primeiro, com reserva do cache para offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put("./index.html", copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("./index.html").then((hit) => hit || Response.error()))
    );
    return;
  }

  // Demais arquivos: cache primeiro, rede como reserva (e preenche o cache).
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
