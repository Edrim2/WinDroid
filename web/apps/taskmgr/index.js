import { bus } from "../../core/events.js";
import { icon, escapeHtml } from "../../ui/icons.js";

function fmt(b) {
  if (!b) return "—";
  const u = ["B", "KB", "MB", "GB"];
  let v = b, i = 0;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(1)} ${u[i]}`;
}

export default {
  id: "taskmgr",
  name: "Gerenciador de Tarefas",
  icon: "tasks",
  minWidth: 420,
  minHeight: 320,

  open(body, ctx) {
    const s = { tab: "processos" };
    let alive = true;

    function render() {
      if (!alive) return;
      const wins = ctx.windows.list();
      const usage = ctx.fs.usage();
      const mem = performance.memory;
      body.innerHTML = `<div class="app-shell">
        <div class="app-bar">
          <button class="wd-btn ${s.tab === "processos" ? "accent" : ""}" data-tab="processos">${icon("tasks", 15)} Processos</button>
          <button class="wd-btn ${s.tab === "desempenho" ? "accent" : ""}" data-tab="desempenho">${icon("cpu", 15)} Desempenho</button>
          <button class="wd-btn" style="margin-left:auto" data-act="refresh">${icon("refresh", 15)} Atualizar</button>
        </div>
        ${s.tab === "processos" ? `<div class="tm-list">
          <div class="tm-title">Janelas abertas (${wins.length})</div>
          ${wins.length ? wins.map((w) => `
            <div class="tm-row">${icon(w.icon, 20)}
              <div style="flex:1;min-width:0"><strong>${escapeHtml(w.title)}</strong><small>${w.minimized ? "Minimizada" : w.maximized ? "Maximizada" : "Janela"}</small></div>
              <button class="wd-btn danger" data-end="${w.id}">Encerrar tarefa</button>
            </div>`).join("") : '<div class="wd-empty" style="padding:16px">Nenhuma janela aberta</div>'}
        </div>` : `<div class="tm-perf">
          <div class="tm-card"><span>Armazenamento virtual</span><strong>${fmt(usage.bytes)}</strong><small>${usage.files} arquivos · ${usage.folders} pastas</small></div>
          <div class="tm-card"><span>Memória JS</span><strong>${mem ? fmt(mem.usedJSHeapSize) : "Indisponível"}</strong><small>${mem ? `Limite ${fmt(mem.jsHeapSizeLimit)}` : "Navegador não expõe"}</small></div>
          <div class="tm-card"><span>Núcleos lógicos</span><strong>${navigator.hardwareConcurrency || "—"}</strong><small>${navigator.platform || ""}</small></div>
          <div class="tm-card"><span>Ambiente</span><strong>${ctx.native.isAndroid ? "Android (APK)" : "Navegador"}</strong><small>WinDroid 5.0</small></div>
        </div>`}
      </div>`;

      body.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => { s.tab = b.dataset.tab; render(); }));
      body.querySelector('[data-act="refresh"]').addEventListener("click", render);
      body.querySelectorAll("[data-end]").forEach((b) => b.addEventListener("click", () => ctx.windows.close(b.dataset.end)));
    }

    const off = bus.on("windows:change", render);
    render();
    return { close() { alive = false; off(); } };
  },
  close() {}
};
