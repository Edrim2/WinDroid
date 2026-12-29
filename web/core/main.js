import { bus } from "./events.js";
import { settings } from "./store.js";
import { initTheme } from "../ui/theme.js";
import { Boot } from "./boot.js";
import { Desktop } from "./desktop.js";
import { Windows } from "./windows.js";
import { Taskbar } from "./taskbar.js";
import { StartMenu } from "./start.js";
import { notifications } from "./notifications.js";
import { native } from "./native.js";
import { VirtualFS } from "./fs.js";

initTheme();
bus.settingsApi = settings;
bus.native = native;

const root = document.getElementById("wd-root");
root.innerHTML = `
  <div class="wd-wallpaper"></div>
  <div class="wd-desktop" id="wd-desktop"></div>
  <div class="wd-window-layer" id="wd-windows"></div>
  <div id="wd-taskbar"></div>
`;

const desktop = new Desktop(document.getElementById("wd-desktop"));
const windows = new Windows(document.getElementById("wd-windows"));
const start = new StartMenu(windows, desktop);
const taskbar = new Taskbar(document.getElementById("wd-taskbar"), windows, start);

const fs = new VirtualFS();

bus.fs = fs;
bus.desktop = desktop;
bus.windows = windows;
bus.start = start;
bus.taskbar = taskbar;

bus.on("desktop:open", (item) => {
  if (item.appId) windows.open(item.appId, { payload: { path: item.path, name: item.name, id: item.id } });
  else notifications.notify("Item da área de trabalho", item.name, item.icon);
});

bus.on("session:unlock", () => {
  notifications.notify("WinDroid 5.0", "Ambiente pronto. Pressione Alt+Q para alternar janelas.", "check");
});

Boot.start();
window.__WD_BOOTED__ = true;

// Banco de arquivos em segundo plano: nunca bloqueia nem derruba o boot.
fs.init().catch((err) => {
  console.error("[WinDroid] fs.init", err);
  notifications.notify("Armazenamento", "Falha ao abrir o banco de arquivos — valerá só nesta sessão.", "info");
});

// Offline: registra o service worker (GitHub Pages e servidores locais).
if ("serviceWorker" in navigator && /^(http|https):$/.test(location.protocol)) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

export { desktop, windows, start, taskbar, Boot };
