import { icon, escapeHtml } from "./icons.js";

let container = null;

export function toast(message, iconName = "info", ms = 3200) {
  if (!container) {
    container = document.createElement("div");
    container.className = "wd-toasts";
    document.body.appendChild(container);
  }
  const el = document.createElement("div");
  el.className = "wd-toast";
  el.setAttribute("role", "status");
  el.innerHTML = icon(iconName, 18) + `<span>${escapeHtml(message)}</span>`;
  container.appendChild(el);
  window.setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(8px)";
    window.setTimeout(() => el.remove(), 220);
  }, ms);
  return el;
}
