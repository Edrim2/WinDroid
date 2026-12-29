import { bus } from "../core/events.js";
import { settings } from "../core/store.js";

export const ACCENTS = [
  { id: "indigo", label: "Índigo", color: "#6478ff" },
  { id: "ocean", label: "Oceano", color: "#1e9ef0" },
  { id: "emerald", label: "Esmeralda", color: "#19b87a" },
  { id: "amber", label: "Âmbar", color: "#e89a1c" },
  { id: "rose", label: "Rosa", color: "#e8557f" },
  { id: "violet", label: "Violeta", color: "#9a68f5" }
];

export const WALLPAPERS = [
  { id: "aurora", label: "Aurora" },
  { id: "dunes", label: "Dunas" },
  { id: "mesh", label: "Malha" },
  { id: "grid", label: "Grade" },
  { id: "glass", label: "Vidro" },
  { id: "midnight", label: "Meia-noite" }
];

export function applyTheme(s = settings.get()) {
  const root = document.documentElement;
  root.dataset.theme = s.theme === "light" ? "light" : "dark";
  root.dataset.accent = ACCENTS.some((a) => a.id === s.accent) ? s.accent : "indigo";
  root.dataset.wallpaper = WALLPAPERS.some((w) => w.id === s.wallpaper) ? s.wallpaper : "aurora";
  root.dataset.motion = s.motion && s.animations ? "on" : "off";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = s.theme === "light" ? "#f2f5fb" : "#101322";
}

export function initTheme() {
  applyTheme();
  return bus.on("settings:change", applyTheme);
}
