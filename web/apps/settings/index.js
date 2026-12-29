import { bus } from "../../core/events.js";
import { APPS } from "../../core/apps.js";
import { settings } from "../../core/store.js";
import { ACCENTS, WALLPAPERS, applyTheme } from "../../ui/theme.js";
import { icon, escapeHtml } from "../../ui/icons.js";
import { confirmDialog } from "../../ui/dialog.js";

export default {
  id: "settings",
  name: "Configurações",
  icon: "settings",
  minWidth: 440,
  minHeight: 360,

  open(body, ctx) {
    let alive = true;
    let section = "aparencia";

    function render() {
      if (!alive) return;
      const s = settings.get();
      const nativeStatus = ctx.native.status ? "Android (APK)" : "Navegador";
      body.innerHTML = `<div class="app-shell">
        <div class="app-bar">
          ${[["aparencia", "palette", "Aparência"], ["tela", "monitor", "Área de trabalho"], ["sistema", "info", "Sistema"]].map(([id, ico, label]) =>
            `<button class="wd-btn ${section === id ? "accent" : ""}" data-section="${id}">${icon(ico, 15)} ${label}</button>`).join("")}
        </div>
        <div class="st-body">
          ${section === "aparencia" ? `
            <h3>Tema</h3>
            <div class="st-row">
              <button class="wd-btn ${s.theme === "light" ? "accent" : ""}" data-theme="light">${icon("sun", 16)} Claro</button>
              <button class="wd-btn ${s.theme === "dark" ? "accent" : ""}" data-theme="dark">${icon("moon", 16)} Escuro</button>
            </div>
            <h3>Cor de destaque</h3>
            <div class="st-row">${ACCENTS.map((a) => `
              <button class="st-accent ${s.accent === a.id ? "on" : ""}" data-accent="${a.id}" title="${a.label}" style="background:${a.color}"></button>`).join("")}</div>
            <h3>Papel de parede</h3>
            <div class="st-walls">${WALLPAPERS.map((w) => `
              <button class="st-wall ${s.wallpaper === w.id ? "on" : ""}" data-wall="${w.id}">
                <span class="wd-wallpaper" data-preview="${w.id}"></span><em>${w.label}</em>
              </button>`).join("")}</div>
            <h3>Animações</h3>
            <label class="st-check"><input type="checkbox" data-motion ${s.motion ? "checked" : ""}> Ativar animações (janelas, menus e notificações)</label>
          ` : ""}
          ${section === "tela" ? `
            <h3>Usuário e idioma</h3>
            <label class="st-label">Nome de usuário</label>
            <input class="wd-field" data-username value="${escapeHtml(s.username)}" maxlength="32">
            <label class="st-label" style="margin-top:12px">Idioma</label>
            <select class="wd-field" data-lang>
              <option value="pt-BR" ${s.language === "pt-BR" ? "selected" : ""}>Português (Brasil)</option>
              <option value="en-US" ${s.language === "en-US" ? "selected" : ""}>English (US)</option>
            </select>
            <h3>Aplicativos fixados na barra</h3>
            <div class="st-pinned">${Object.values(APPS).filter((a) => a.group === "app").map((a) => `
              <label class="st-check"><input type="checkbox" data-pin="${a.id}" ${s.pinned.includes(a.id) ? "checked" : ""}> ${escapeHtml(a.name)}</label>`).join("")}
            </div>
          ` : ""}
          ${section === "sistema" ? `
            <div class="st-info">
              <div><strong>WinDroid</strong> — versão 5.0</div>
              <div><strong>Ambiente:</strong> ${nativeStatus}</div>
              <div><strong>Armazenamento:</strong> IndexedDB (${ctx.fs.usage().files} arquivos)</div>
              <div><strong>Tecnologia:</strong> HTML, CSS e JavaScript puro (módulos ES)</div>
            </div>
            <h3>Restaurar tudo</h3>
            <p class="st-note">Apaga configurações, ícones da área de trabalho, arquivos virtuais, notificações, alarmes e eventos do calendário.</p>
            <button class="wd-btn danger" data-act="reset">Restaurar padrões de fábrica</button>
          ` : ""}
        </div>
      </div>`;

      body.querySelectorAll("[data-section]").forEach((b) => b.addEventListener("click", () => { section = b.dataset.section; render(); }));
      body.querySelectorAll("[data-theme]").forEach((b) => b.addEventListener("click", () => settings.patch({ theme: b.dataset.theme })));
      body.querySelectorAll("[data-accent]").forEach((b) => b.addEventListener("click", () => settings.patch({ accent: b.dataset.accent })));
      body.querySelectorAll("[data-wall]").forEach((b) => b.addEventListener("click", () => settings.patch({ wallpaper: b.dataset.wall })));
      body.querySelector("[data-motion]")?.addEventListener("change", (e) => settings.patch({ motion: e.target.checked }));
      body.querySelector("[data-username]")?.addEventListener("change", (e) => settings.patch({ username: e.target.value.trim() || "Usuário" }));
      body.querySelector("[data-lang]")?.addEventListener("change", (e) => settings.patch({ language: e.target.value }));
      body.querySelectorAll("[data-pin]").forEach((b) => b.addEventListener("change", () => {
        const cur = new Set(settings.get().pinned);
        b.checked ? cur.add(b.dataset.pin) : cur.delete(b.dataset.pin);
        settings.patch({ pinned: [...cur] });
      }));
      body.querySelector('[data-act="reset"]')?.addEventListener("click", async () => {
        if (!await confirmDialog("Restaurar tudo", "Esta ação apaga todos os dados locais do WinDroid. Continuar?", "Restaurar")) return;
        settings.reset();
        applyTheme();
        for (const key of ["wd.desktop.v1", "wd.trash.v1", "wd.notifications.v1", "wd.alarms.v1", "wd.calendar.v1"]) {
          localStorage.removeItem(key);
        }
        indexedDB.deleteDatabase("windroid-fs");
        ctx.notify("Sistema restaurado. Reinicie para recriar os arquivos padrão.", "info", 4000);
      });
    }

    const off = bus.on("settings:change", render);
    render();
    return { close() { alive = false; off(); } };
  },
  close() {}
};
