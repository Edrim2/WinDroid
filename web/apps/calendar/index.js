import { icon, escapeHtml } from "../../ui/icons.js";
import { promptDialog, confirmDialog } from "../../ui/dialog.js";

const KEY = "wd.calendar.v1";
const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
function save(v) {
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ }
}
function key(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default {
  id: "calendar",
  name: "Calendário",
  icon: "calendar",
  minWidth: 420,
  minHeight: 360,

  open(body, ctx) {
    const s = { view: new Date(), selected: key(new Date()), events: load() };
    let alive = true;

    function render() {
      if (!alive) return;
      const y = s.view.getFullYear(), m = s.view.getMonth();
      const first = new Date(y, m, 1).getDay();
      const days = new Date(y, m + 1, 0).getDate();
      const today = key(new Date());
      const cells = [
        ...Array.from({ length: first }, () => "<div></div>"),
        ...Array.from({ length: days }, (_, i) => {
          const k = key(new Date(y, m, i + 1));
          const count = s.events.filter((e) => e.date === k).length;
          return `<button class="ca-day ${k === today ? "today" : ""} ${k === s.selected ? "selected" : ""}" data-day="${k}">
            <span>${i + 1}</span>${count ? `<i title="${count} evento(s)"></i>` : ""}</button>`;
        })
      ].join("");
      const dayEvents = s.events.filter((e) => e.date === s.selected).sort((a, b) => a.time.localeCompare(b.time));

      body.innerHTML = `<div class="app-shell">
        <div class="app-bar">
          <button class="wd-btn" data-act="prev">${icon("arrow-left", 15)}</button>
          <strong style="min-width:160px;text-align:center;text-transform:capitalize">${s.view.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</strong>
          <button class="wd-btn" data-act="next">${icon("arrow-right", 15)}</button>
          <button class="wd-btn" data-act="today">Hoje</button>
          <button class="wd-btn accent" style="margin-left:auto" data-act="add">${icon("plus", 15)} Novo evento</button>
        </div>
        <div class="ca-main">
          <div class="ca-grid-wrap">
            <div class="ca-week">${DAYS.map((d) => `<span>${d}</span>`).join("")}</div>
            <div class="ca-grid">${cells}</div>
          </div>
          <aside class="ca-side">
            <strong style="font-size:13px">${new Date(s.selected + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</strong>
            <div class="ca-events">
              ${dayEvents.length ? dayEvents.map((e) => `
                <div class="ca-event">
                  <div><b>${escapeHtml(e.time)}</b> ${escapeHtml(e.title)}</div>
                  <div style="display:flex;gap:4px">
                    <button class="wd-win-btn" data-edit="${e.id}" title="Editar">${icon("rename", 14)}</button>
                    <button class="wd-win-btn danger" data-del="${e.id}" title="Apagar">${icon("delete", 14)}</button>
                  </div>
                </div>`).join("") : '<div class="wd-empty" style="padding:16px">Nenhum evento neste dia</div>'}
            </div>
          </aside>
        </div>
      </div>`;

      body.querySelector('[data-act="prev"]').addEventListener("click", () => { s.view = new Date(y, m - 1, 1); render(); });
      body.querySelector('[data-act="next"]').addEventListener("click", () => { s.view = new Date(y, m + 1, 1); render(); });
      body.querySelector('[data-act="today"]').addEventListener("click", () => { const n = new Date(); s.view = n; s.selected = key(n); render(); });
      body.querySelector('[data-act="add"]').addEventListener("click", async () => {
        const title = await promptDialog("Novo evento", `Data: ${s.selected}`, "Novo evento");
        if (!title) return;
        const time = await promptDialog("Horário", "Horário (HH:MM) ou deixe em branco:", "09:00");
        s.events.push({ id: `e-${Date.now()}`, date: s.selected, title, time: time || "—" });
        save(s.events); render();
        ctx.notify("Evento salvo", "calendar");
      });
      body.querySelectorAll("[data-day]").forEach((b) => b.addEventListener("click", () => { s.selected = b.dataset.day; render(); }));
      body.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", async () => {
        const e = s.events.find((x) => x.id === b.dataset.edit);
        if (!e) return;
        const title = await promptDialog("Editar evento", e.date, e.title);
        if (title) { e.title = title; save(s.events); render(); }
      }));
      body.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
        if (!await confirmDialog("Apagar evento", "Remover este evento?", "Apagar")) return;
        s.events = s.events.filter((x) => x.id !== b.dataset.del);
        save(s.events); render();
      }));
    }

    render();
    return { close() { alive = false; } };
  },
  close() {}
};
