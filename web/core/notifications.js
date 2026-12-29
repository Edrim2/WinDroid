import { bus } from "./events.js";
import { toast } from "../ui/toast.js";

const KEY = "wd.notifications.v1";

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

let items = load();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // ignore
  }
  bus.emit("notifications:change", items);
}

export function notify(titleOrOpts, body = "", ico = "info") {
  const data = typeof titleOrOpts === "object"
    ? titleOrOpts
    : { title: String(titleOrOpts), body, icon: ico };
  const entry = {
    id: `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    title: data.title ?? "WinDroid",
    body: data.body ?? "",
    icon: data.icon ?? "info",
    time: new Date().toISOString(),
    read: false
  };
  items.unshift(entry);
  items = items.slice(0, 60);
  persist();
  toast(`${entry.title}${entry.body ? " — " + entry.body : ""}`, entry.icon);
  return entry;
}

export const notifications = {
  notify,
  all: () => items.map((n) => ({ ...n })),
  clear() {
    items = [];
    persist();
  },
  markRead() {
    items = items.map((n) => ({ ...n, read: true }));
    persist();
  }
};

bus.notify = notify;
