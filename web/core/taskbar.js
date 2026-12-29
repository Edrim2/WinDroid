import { bus } from "./events.js";
import { APPS } from "./apps.js";
import { settings } from "./store.js";
import { icon, escapeHtml } from "../ui/icons.js";
import { showMenu } from "../ui/menu.js";
import { toggleActionCenter } from "./action-center.js";
import { Boot } from "./boot.js";

export class Taskbar {
  #root;
  #windows;
  #start;
  #preview = null;
  #previewTimer = null;

  constructor(root, windows, start) {
    this.#root = root;
    this.#windows = windows;
    this.#start = start;
    this.#render();
    bus.on("windows:change", () => this.#render());
    bus.on("settings:change", () => this.#render());
    window.setInterval(() => this.#tickClock(), 1000);
  }

  #tickClock() {
    const now = new Date();
    const t = this.#root.querySelector(".wd-tb-time");
    const d = this.#root.querySelector(".wd-tb-date");
    if (t) t.textContent = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    if (d) d.textContent = now.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  }

  #render() {
    const wins = this.#windows.list();
    const active = this.#windows.active();
    const pinned = settings.get().pinned;
    const shown = [...pinned];
    const byApp = new Map();
    for (const w of wins) byApp.set(w.appId, [...(byApp.get(w.appId) ?? []), w]);
    for (const appId of byApp.keys()) if (!shown.includes(appId)) shown.push(appId);

    const now = new Date();
    this.#root.className = "wd-taskbar";
    this.#root.innerHTML = `
      <div class="wd-tb-left">
        <button class="wd-tb-btn wd-interactive" data-act="start" title="Iniciar" aria-label="Iniciar">${icon("logo", 26)}</button>
        <button class="wd-tb-btn wd-interactive" data-act="search" title="Buscar" aria-label="Buscar">${icon("search", 20)}</button>
        <button class="wd-tb-btn wd-interactive" data-act="tasks" title="Alternar janela (Alt+Q)" aria-label="Alternar janela">${icon("app-grid", 19)}</button>
      </div>
      <div class="wd-tb-center">
        ${shown.map((appId) => {
          const meta = APPS[appId];
          if (!meta) return "";
          const running = byApp.get(appId) ?? [];
          const isActive = running.some((w) => w.id === active?.id);
          return `<button class="wd-taskbar-app wd-interactive ${running.length ? "running" : ""} ${isActive ? "focused" : ""}"
            data-app-id="${appId}" title="${escapeHtml(meta.name)}">
            ${icon(meta.icon, 24)}
            <i class="wd-tb-indicator"></i>
          </button>`;
        }).join("")}
      </div>
      <div class="wd-tb-right">
        <button class="wd-tb-btn wd-interactive" data-act="action" title="Central de ações" aria-label="Central de ações">${icon("bell", 18)}</button>
        <button class="wd-tb-clock wd-interactive" data-act="clock" title="${now.toLocaleDateString("pt-BR")}">
          <span class="wd-tb-time">${now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
          <span class="wd-tb-date">${now.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}</span>
        </button>
        <button class="wd-tb-show wd-interactive" data-act="desktop" title="Mostrar área de trabalho"></button>
      </div>
    `;

    this.#root.querySelector('[data-act="start"]').addEventListener("click", () => this.#start.toggle());
    this.#root.querySelector('[data-act="search"]').addEventListener("click", () => this.#start.toggle(true));
    this.#root.querySelector('[data-act="tasks"]').addEventListener("click", () => this.#windows.cycle());
    this.#root.querySelector('[data-act="action"]').addEventListener("click", (e) => {
      toggleActionCenter(16);
    });
    this.#root.querySelector('[data-act="clock"]').addEventListener("click", () => toggleActionCenter(16));
    this.#root.querySelector('[data-act="desktop"]').addEventListener("click", () => this.#windows.showDesktop());

    this.#root.addEventListener("contextmenu", (e) => {
      if (e.target.closest(".wd-taskbar-app")) return;
      e.preventDefault();
      showMenu({
        x: e.clientX,
        y: e.clientY - 120,
        title: "Barra de tarefas",
        items: [
          { label: "Gerenciador de Tarefas", icon: "tasks", onClick: () => this.#windows.open("taskmgr", { single: true }) },
          { label: "Configurações", icon: "settings", onClick: () => this.#windows.open("settings", { single: true }) },
          { separator: true },
          { label: "Mostrar área de trabalho", icon: "monitor", onClick: () => this.#windows.showDesktop() },
          { label: "Bloquear", icon: "lock", onClick: () => Boot.lock() }
        ]
      });
    });

    for (const btn of this.#root.querySelectorAll(".wd-taskbar-app")) {
      const appId = btn.dataset.appId;
      const running = byApp.get(appId) ?? [];
      btn.addEventListener("click", () => {
        if (running.length) {
          const top = [...running].sort((a, b) => b.z - a.z)[0];
          if (top.id === active?.id) this.#windows.minimize(top.id);
          else this.#windows.focus(top.id);
        } else {
          this.#windows.open(appId);
        }
      });
      if (running.length) {
        btn.addEventListener("pointerenter", () => this.#showPreview(btn, running, appId));
        btn.addEventListener("pointerleave", () => this.#hidePreview());
      }
    }
  }

  #showPreview(anchor, running, appId) {
    this.#hidePreview();
    const meta = APPS[appId];
    const rect = anchor.getBoundingClientRect();
    const el = document.createElement("div");
    el.className = "wd-task-preview";
    el.innerHTML = `
      <div class="wd-tp-head">${icon(meta.icon, 20)}<strong>${escapeHtml(meta.name)}</strong>
        <span>${running.length} janela${running.length > 1 ? "s" : ""}</span>
      </div>
      <div class="wd-tp-rows">
        ${running.slice(0, 4).map((w) => `
          <div class="wd-tp-row" data-id="${w.id}">
            ${icon(meta.icon, 22)}
            <span>${escapeHtml(w.title)}${w.minimized ? " (minimizada)" : ""}</span>
            <button class="wd-win-btn" data-min="${w.id}" title="Minimizar">${icon("minimize", 14)}</button>
            <button class="wd-win-btn danger" data-close="${w.id}" title="Fechar">${icon("close", 14)}</button>
          </div>`).join("")}
      </div>`;
    document.body.appendChild(el);
    const w = el.offsetWidth;
    el.style.bottom = `${window.innerHeight - rect.top + 8}px`;
    el.style.left = `${Math.max(8, Math.min(rect.left + rect.width / 2 - w / 2, window.innerWidth - w - 8))}px`;
    this.#preview = el;
    el.addEventListener("pointerenter", () => clearTimeout(this.#previewTimer));
    el.addEventListener("pointerleave", () => this.#hidePreview());
    for (const row of el.querySelectorAll(".wd-tp-row")) {
      row.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        this.#windows.focus(row.dataset.id);
        this.#hidePreview();
      });
    }
    el.querySelectorAll("[data-min]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation(); this.#windows.minimize(b.dataset.min);
    }));
    el.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation(); this.#windows.close(b.dataset.close);
    }));
  }

  #hidePreview() {
    this.#previewTimer = window.setTimeout(() => {
      this.#preview?.remove();
      this.#preview = null;
    }, 180);
  }
}
