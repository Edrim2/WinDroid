import { bus } from "./events.js";

const KEY = "wd.settings.v1";

export const DEFAULTS = Object.freeze({
  theme: "dark",
  accent: "indigo",
  wallpaper: "aurora",
  motion: true,
  volume: 70,
  brightness: 80,
  username: "Usuário",
  language: "pt-BR",
  animations: true,
  pinned: ["browser", "explorer", "notepad", "calculator", "paint", "gallery", "player", "settings"]
});

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULTS };
  }
}

let state = read();

export const settings = {
  get() {
    return { ...state };
  },
  patch(values) {
    state = { ...state, ...values };
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Armazenamento indisponível (modo privado).
    }
    bus.emit("settings:change", this.get());
    return this.get();
  },
  reset() {
    state = { ...DEFAULTS };
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
    bus.emit("settings:change", this.get());
    return this.get();
  }
};
