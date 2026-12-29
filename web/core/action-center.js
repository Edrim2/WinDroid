import { bus } from "./events.js";
import { settings } from "./store.js";
import { ACCENTS, applyTheme } from "../ui/theme.js";
import { icon, escapeHtml } from "../ui/icons.js";
import { notifications } from "./notifications.js";

let panel = null;

function calendarHtml() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const first = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const cells = [
    ...Array.from({ length: first }, () => "<span></span>"),
    ...Array.from({ length: days }, (_, i) =>
      `<span class="${i + 1 === now.getDate() ? "wd-cal-today" : ""}">${i + 1}</span>`)
  ].join("");
  return `<div class="wd-ac-section-title">${now.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</div>
    <div class="wd-cal-grid">${["D", "S", "T", "Q", "Q", "S", "S"].map((d) => `<b>${d}</b>`).join("")}${cells}</div>`;
}

function quickHtml() {
  const s = settings.get();
  return `
    <div class="wd-ac-quick">
      <button class="wd-quick-tile ${s.motion ? "on" : ""}" data-act="motion">${icon("sparkles", 18)}<span>Animações</span></button>
      <button class="wd-quick-tile ${s.theme === "light" ? "on" : ""}" data-act="theme">${icon(s.theme === "light" ? "sun" : "moon", 18)}<span>${s.theme === "light" ? "Claro" : "Escuro"}</span></button>
      <button class="wd-quick-tile" data-act="accent">${icon("palette", 18)}<span>Cor</span></button>
      <button class="wd-quick-tile" data-act="clear">${icon("trash", 18)}<span>Limpar</span></button>
    </div>
    <div class="wd-ac-slider">
      ${icon("volume", 18)}
      <input class="wd-range" type="range" min="0" max="100" value="${s.volume}" data-act="volume" aria-label="Volume">
      <span>${s.volume}%</span>
    </div>
    <div class="wd-ac-slider">
      ${icon("brightness", 18)}
      <input class="wd-range" type="range" min="20" max="100" value="${s.brightness}" data-act="brightness" aria-label="Brilho simulado">
      <span>${s.brightness}%</span>
    </div>
    <div class="wd-ac-accents">${ACCENTS.map((a) =>
      `<button class="wd-accent-dot ${s.accent === a.id ? "on" : ""}" data-accent="${a.id}" title="${a.label}" style="background:${a.color}"></button>`
    ).join("")}</div>
  `;
}

function listHtml() {
  const all = notifications.all();
  if (!all.length) return `<div class="wd-ac-empty">Nenhuma notificação</div>`;
  return all.slice(0, 12).map((n) => `
    <div class="wd-ac-notif">
      <span class="wd-ac-notif-icon">${icon(n.icon, 18)}</span>
      <div>
        <strong>${escapeHtml(n.title)}</strong>
        ${n.body ? `<div>${escapeHtml(n.body)}</div>` : ""}
        <small>${new Date(n.time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</small>
      </div>
    </div>`).join("");
}

export function renderActionCenter() {
  if (!panel) return;
  panel.innerHTML = `
    <div class="wd-ac-head">
      <strong>Central de ações</strong>
      <button class="wd-win-btn wd-interactive" data-act="close" aria-label="Fechar">${icon("close", 16)}</button>
    </div>
    ${quickHtml()}
    ${calendarHtml()}
    <div class="wd-ac-section-title">Notificações <button class="wd-text-btn" data-act="clear">Limpar histórico</button></div>
    <div class="wd-ac-list">${listHtml()}</div>
  `;
  bind();
}

function bind() {
  panel.querySelector('[data-act="close"]').addEventListener("click", hide);
  panel.querySelector('[data-act="theme"]').addEventListener("click", () => {
    const s = settings.get();
    settings.patch({ theme: s.theme === "light" ? "dark" : "light" });
    renderActionCenter();
  });
  panel.querySelector('[data-act="motion"]').addEventListener("click", () => {
    settings.patch({ motion: !settings.get().motion });
    applyTheme();
    renderActionCenter();
  });
  panel.querySelector('[data-act="accent"]').addEventListener("click", () => {
    panel.querySelector(".wd-ac-accents")?.classList.toggle("expanded");
  });
  panel.querySelector('[data-act="clear"]').addEventListener("click", () => {
    notifications.clear();
    renderActionCenter();
  });
  for (const el of panel.querySelectorAll(".wd-accent-dot")) {
    el.addEventListener("click", () => {
      settings.patch({ accent: el.dataset.accent });
      renderActionCenter();
    });
  }
  for (const r of panel.querySelectorAll(".wd-range")) {
    r.addEventListener("input", () => {
      settings.patch({ [r.dataset.act]: Number(r.value) });
      const span = r.nextElementSibling;
      if (span) span.textContent = `${r.value}%`;
    });
  }
}

export function toggleActionCenter(anchorRight = 16) {
  if (panel) { hide(); return; }
  panel = document.createElement("aside");
  panel.className = "wd-action-center";
  panel.style.right = `${anchorRight}px`;
  document.body.appendChild(panel);
  renderActionCenter();
  notifications.markRead();
  document.addEventListener("pointerdown", onOutside, true);
  bus.emit("os:escape", null);
}

function onOutside(e) {
  if (panel && !panel.contains(e.target) && !e.target.closest('[data-act="action-center"]')) hide();
}

export function hide() {
  if (!panel) return;
  panel.remove();
  panel = null;
  document.removeEventListener("pointerdown", onOutside, true);
}

bus.on("notifications:change", () => {
  if (panel) renderActionCenter();
});
bus.on("os:escape", hide);
