import { bus } from "./events.js";
import { APP_LIST, APPS } from "./apps.js";
import { settings } from "./store.js";
import { icon, escapeHtml } from "../ui/icons.js";
import { Boot } from "./boot.js";

function normalize(s) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export class StartMenu {
  #el = null;
  #windows;
  #desktop;
  #searchFocus = false;
  #query = "";
  #showAll = false;

  constructor(windows, desktop) {
    this.#windows = windows;
    this.#desktop = desktop;
    bus.on("os:escape", () => this.hide());
    document.addEventListener("pointerdown", (e) => {
      if (this.#el && !this.#el.contains(e.target) && !e.target.closest('[data-act="start"],[data-act="search"]')) this.hide();
    }, true);
  }

  get isOpen() { return Boolean(this.#el); }

  toggle(focusSearch = false) {
    if (this.#el) this.hide();
    else this.show(focusSearch);
  }

  show(focusSearch = false) {
    this.hide();
    this.#searchFocus = focusSearch;
    this.#query = "";
    this.#showAll = false;
    this.#el = document.createElement("div");
    this.#el.className = "wd-start";
    this.#el.setAttribute("role", "dialog");
    this.#el.setAttribute("aria-label", "Menu Iniciar");
    document.body.appendChild(this.#el);
    this.#render();
    if (focusSearch) this.#el.querySelector("input")?.focus();
  }

  hide() {
    this.#el?.remove();
    this.#el = null;
  }

  #results() {
    const q = normalize(this.#query.trim());
    const apps = !q
      ? APP_LIST
      : APP_LIST.filter((a) => normalize(`${a.name} ${a.id} ${a.group}`).includes(q));
    const files = q && this.#desktop
      ? this.#desktop.items().filter((i) => normalize(i.name).includes(q))
      : [];
    return { apps, files };
  }

  #render() {
    const s = settings.get();
    const q = this.#query.trim();
    const { apps, files } = this.#results();
    const pinned = s.pinned;
    const allApps = [...APP_LIST].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    const recents = this.#desktop ? this.#desktop.items().slice(-6).reverse() : [];

    this.#el.innerHTML = `
      <div class="wd-start-search">
        ${icon("search", 18)}
        <input type="search" value="${escapeHtml(q)}" placeholder="Buscar apps, arquivos e configurações" aria-label="Buscar">
      </div>
      ${q ? `
        <div class="wd-start-scroll">
          <div class="wd-start-title">Melhor correspondência</div>
          ${apps[0] ? `<button class="wd-start-best" data-open-app="${apps[0].id}">
            ${icon(apps[0].icon, 28)}<span><strong>${escapeHtml(apps[0].name)}</strong><small>Aplicativo ${apps[0].group === "game" ? "· Jogo / Emulador" : ""}</small></span>
          </button>` : ""}
          ${apps.length ? `<div class="wd-start-title">Aplicativos</div>
            <div class="wd-start-list">${apps.map((a) => `
              <button class="wd-start-row" data-open-app="${a.id}">${icon(a.icon, 20)}<span>${escapeHtml(a.name)}</span></button>`).join("")}
            </div>` : ""}
          ${files.length ? `<div class="wd-start-title">Arquivos e itens</div>
            <div class="wd-start-list">${files.map((f) => `
              <button class="wd-start-row" data-open-desk="${f.id}">${icon(f.icon, 20)}<span>${escapeHtml(f.name)}</span></button>`).join("")}
            </div>` : ""}
          ${!apps.length && !files.length ? `<div class="wd-empty">Nenhum resultado para “${escapeHtml(q)}”</div>` : ""}
        </div>` : `
        <div class="wd-start-scroll">
          <div class="wd-start-head-row"><span>Fixados</span>
            <button class="wd-text-btn" data-act="all">Todos os aplicativos ${icon("chevron-right", 14)}</button>
          </div>
          ${this.#showAll ? `
            <div class="wd-start-list">${allApps.map((a) => `
              <button class="wd-start-row" data-open-app="${a.id}">${icon(a.icon, 22)}<span>${escapeHtml(a.name)}</span>
                ${a.group === "game" ? '<small>Jogo</small>' : ""}</button>`).join("")}
            </div>` : `
            <div class="wd-start-pinned">${pinned.filter((id) => APPS[id]).map((id) => {
              const a = APPS[id];
              return `<button class="wd-start-tile" data-open-app="${id}">${icon(a.icon, 28)}<span>${escapeHtml(a.name)}</span></button>`;
            }).join("")}</div>
            <div class="wd-start-head-row" style="margin-top:16px"><span>Recentes</span></div>
            <div class="wd-start-list">${recents.length ? recents.map((f) => `
              <button class="wd-start-row" data-open-desk="${f.id}">${icon(f.icon, 20)}<span>${escapeHtml(f.name)}</span></button>`).join("") : '<div class="wd-empty" style="padding:8px">Nenhum item recente</div>'}
            </div>`}
        </div>`}
      <footer class="wd-start-footer">
        <button class="wd-start-user wd-interactive" data-act="user">${icon("user", 20)}<span>${escapeHtml(s.username)}</span></button>
        <button class="wd-win-btn wd-interactive" data-act="power" title="Energia">${icon("power", 18)}</button>
      </footer>
    `;

    const inp = this.#el.querySelector("input");
    inp.addEventListener("input", () => {
      this.#query = inp.value;
      const pos = inp.selectionStart;
      this.#render();
      const next = this.#el.querySelector("input");
      next.focus();
      next.setSelectionRange(pos, pos);
    });
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const first = this.#el.querySelector("[data-open-app],[data-open-desk]");
        first?.click();
      }
    });
    if (this.#searchFocus) inp.focus();

    this.#el.querySelectorAll("[data-open-app]").forEach((b) =>
      b.addEventListener("click", () => { this.hide(); this.#windows.open(b.dataset.openApp); }));
    this.#el.querySelectorAll("[data-open-desk]").forEach((b) =>
      b.addEventListener("click", () => { this.hide(); this.#desktop?.open(b.dataset.openDesk); }));
    this.#el.querySelector('[data-act="all"]')?.addEventListener("click", () => {
      this.#showAll = !this.#showAll;
      this.#render();
    });
    this.#el.querySelector('[data-act="power"]').addEventListener("click", (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      Boot.powerMenu(r.left - 160, r.top - 130);
    });
    this.#el.querySelector('[data-act="user"]').addEventListener("click", () => {
      this.hide();
      this.#windows.open("settings", { single: true });
    });
  }
}
