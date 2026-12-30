/** Registro de aplicativos e jogos: nome, ícone, tamanho mínimo, abrir() e fechar(). */
export const APPS = {
  explorer:   { id: "explorer",   name: "Explorador",          icon: "folder-open", minWidth: 460, minHeight: 320, group: "app" },
  browser:    { id: "browser",    name: "Navegador",           icon: "globe",       minWidth: 520, minHeight: 380, group: "app" },
  notepad:    { id: "notepad",    name: "Bloco de Notas",      icon: "text",        minWidth: 380, minHeight: 280, group: "app" },
  calculator: { id: "calculator", name: "Calculadora",         icon: "calc",        minWidth: 280, minHeight: 360, group: "app" },
  paint:      { id: "paint",      name: "Paint",               icon: "paint",       minWidth: 460, minHeight: 360, group: "app" },
  gallery:    { id: "gallery",    name: "Galeria",             icon: "image",       minWidth: 420, minHeight: 320, group: "app" },
  player:     { id: "player",     name: "Player",              icon: "music",       minWidth: 400, minHeight: 300, group: "app" },
  clock:      { id: "clock",      name: "Relógio",             icon: "clock",       minWidth: 360, minHeight: 340, group: "app" },
  calendar:   { id: "calendar",   name: "Calendário",          icon: "calendar",    minWidth: 420, minHeight: 360, group: "app" },
  terminal:   { id: "terminal",   name: "Terminal",            icon: "terminal",    minWidth: 420, minHeight: 300, group: "app" },
  taskmgr:    { id: "taskmgr",    name: "Gerenciador de Tarefas", icon: "tasks",    minWidth: 420, minHeight: 320, group: "app" },
  settings:   { id: "settings",   name: "Configurações",       icon: "settings",    minWidth: 440, minHeight: 360, group: "app" },
  chip8:      { id: "chip8",      name: "Emulador CHIP-8",     icon: "chip",        minWidth: 460, minHeight: 400, group: "game" },
  wd8:      { id: "wd8",      name: "Emulador WD-8",       icon: "game",        minWidth: 460, minHeight: 400, group: "game" }
};

export const APP_LIST = Object.values(APPS);

const cache = new Map();
const styles = new Set();

export function loadStyle(id) {
  if (styles.has(id)) return;
  const base = APPS[id]?.group === "game" ? `./games/${id}` : `./apps/${id}`;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `${base}/styles.css`;
  link.onerror = () => link.remove();
  document.head.appendChild(link);
  styles.add(id);
}

export async function loadApp(id) {
  if (cache.has(id)) return cache.get(id);
  const base = APPS[id]?.group === "game" ? `../games/${id}` : `../apps/${id}`;
  const mod = await import(`${base}/index.js`);
  const app = mod.default;
  if (!app || typeof app.open !== "function" || typeof app.close !== "function") {
    throw new Error(`App "${id}" não registra open()/close()`);
  }
  cache.set(id, app);
  return app;
}
