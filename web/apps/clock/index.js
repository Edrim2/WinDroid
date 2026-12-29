import { icon, escapeHtml } from "../../ui/icons.js";

const KEY = "wd.alarms.v1";

function loadAlarms() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
function saveAlarms(a) {
  try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* ignore */ }
}

function beep() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [660, 880, 660, 880].forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.001, ac.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.08, ac.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + i * 0.18 + 0.16);
      o.connect(g); g.connect(ac.destination);
      o.start(ac.currentTime + i * 0.18);
      o.stop(ac.currentTime + i * 0.18 + 0.17);
    });
  } catch { /* ignore */ }
}

function fmt(ms) {
  const t = Math.floor(ms / 10);
  const cs = t % 100;
  const s = Math.floor(t / 100) % 60;
  const m = Math.floor(t / 6000) % 60;
  const h = Math.floor(t / 360000);
  return `${h ? String(h).padStart(2, "0") + ":" : ""}${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

export default {
  id: "clock",
  name: "Relógio",
  icon: "clock",
  minWidth: 360,
  minHeight: 340,

  open(body, ctx) {
    const s = {
      tab: "alarm",
      alarms: loadAlarms(),
      sw: { running: false, start: 0, elapsed: 0, laps: [] },
      timer: { running: false, end: 0, remaining: 0, total: 0 }
    };
    let alive = true;
    let tick = null;
    let fired = new Set();

    function startTick() {
      if (tick) return;
      tick = window.setInterval(() => {
        if (!alive) return;
        if (s.sw.running) s.sw.elapsed = performance.now() - s.sw.start;
        if (s.timer.running) {
          s.timer.remaining = Math.max(0, s.timer.end - Date.now());
          if (s.timer.remaining === 0) {
            s.timer.running = false;
            beep();
            ctx.notify("Temporizador concluído!", "alarm");
          }
        }
        const now = new Date();
        const hhmm = now.toTimeString().slice(0, 5);
        for (const a of s.alarms) {
          if (a.enabled && a.time === hhmm && !fired.has(`${a.id}-${now.toDateString()}`)) {
            fired.add(`${a.id}-${now.toDateString()}`);
            beep();
            ctx.notify(`Alarme: ${a.label || a.time}`, "alarm");
          }
        }
        updateLive();
      }, 100);
    }

    function updateLive() {
      if (s.tab === "stopwatch") {
        const el = body.querySelector(".ck-sw-value");
        if (el) el.textContent = fmt(s.sw.elapsed);
      } else if (s.tab === "timer") {
        const el = body.querySelector(".ck-tm-value");
        if (el) el.textContent = fmt(s.timer.remaining);
      }
    }

    function render() {
      if (!alive) return;
      const now = new Date();
      body.innerHTML = `<div class="app-shell">
        <div class="app-bar">
          ${[["alarm", "alarm", "Alarme"], ["stopwatch", "stopwatch", "Cronômetro"], ["timer", "timer", "Temporizador"]].map(([id, ico, label]) =>
            `<button class="wd-btn ${s.tab === id ? "accent" : ""}" data-tab="${id}">${icon(ico, 15)} ${label}</button>`).join("")}
          <span style="margin-left:auto;font-size:13px;font-variant-numeric:tabular-nums;color:var(--text-muted)">${now.toLocaleTimeString("pt-BR")}</span>
        </div>
        <div class="ck-body">
          ${s.tab === "alarm" ? `
            <div class="ck-add-row">
              <input class="wd-field" type="time" data-new-time value="07:00">
              <input class="wd-field" type="text" data-new-label placeholder="Descrição (opcional)">
              <button class="wd-btn accent" data-act="add-alarm">${icon("plus", 15)} Adicionar</button>
            </div>
            <div class="ck-list">${s.alarms.length ? s.alarms.map((a) => `
              <div class="ck-row">
                <button class="wd-btn ${a.enabled ? "accent" : ""}" data-toggle-alarm="${a.id}">${icon("alarm", 16)} ${escapeHtml(a.time)}</button>
                <span style="flex:1;font-size:12px;color:var(--text-muted)">${escapeHtml(a.label || "Alarme")}</span>
                <button class="wd-win-btn danger" data-del-alarm="${a.id}" title="Remover">${icon("delete", 15)}</button>
              </div>`).join("") : '<div class="wd-empty" style="padding:20px">Nenhum alarme criado</div>'}</div>` : ""}
          ${s.tab === "stopwatch" ? `
            <div class="ck-big ck-sw-value">${fmt(s.sw.elapsed)}</div>
            <div class="ck-actions">
              <button class="wd-btn accent" data-act="sw-toggle">${s.sw.running ? "Pausar" : "Iniciar"}</button>
              <button class="wd-btn" data-act="sw-lap" ${s.sw.elapsed ? "" : "disabled"}>Volta</button>
              <button class="wd-btn" data-act="sw-reset">Zerar</button>
            </div>
            <div class="ck-list">${s.sw.laps.map((l, i) => `<div class="ck-row"><span>Volta ${s.sw.laps.length - i}</span><strong>${fmt(l)}</strong></div>`).join("")}</div>` : ""}
          ${s.tab === "timer" ? `
            <div class="ck-add-row">
              <input class="wd-field" type="number" min="0" max="99" value="1" data-tm-h aria-label="Horas"> h
              <input class="wd-field" type="number" min="0" max="59" value="5" data-tm-m aria-label="Minutos"> min
              <input class="wd-field" type="number" min="0" max="59" value="0" data-tm-s aria-label="Segundos"> s
              <button class="wd-btn accent" data-act="tm-start">Definir</button>
            </div>
            <div class="ck-big ck-tm-value">${fmt(s.timer.remaining)}</div>
            <div class="ck-actions">
              <button class="wd-btn" data-act="tm-pause" ${s.timer.total ? "" : "disabled"}>${s.timer.running ? "Pausar" : "Retomar"}</button>
              <button class="wd-btn" data-act="tm-reset">Zerar</button>
            </div>` : ""}
        </div>
      </div>`;

      body.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => { s.tab = b.dataset.tab; render(); }));
      body.querySelector('[data-act="add-alarm"]')?.addEventListener("click", () => {
        const time = body.querySelector("[data-new-time]").value;
        const label = body.querySelector("[data-new-label]").value.trim();
        if (!time) return;
        s.alarms.push({ id: `a-${Date.now()}`, time, label, enabled: true });
        s.alarms.sort((a, b) => a.time.localeCompare(b.time));
        saveAlarms(s.alarms); render();
      });
      body.querySelectorAll("[data-toggle-alarm]").forEach((b) => b.addEventListener("click", () => {
        const a = s.alarms.find((x) => x.id === b.dataset.toggleAlarm);
        if (a) { a.enabled = !a.enabled; saveAlarms(s.alarms); render(); }
      }));
      body.querySelectorAll("[data-del-alarm]").forEach((b) => b.addEventListener("click", () => {
        s.alarms = s.alarms.filter((x) => x.id !== b.dataset.delAlarm);
        saveAlarms(s.alarms); render();
      }));
      body.querySelector('[data-act="sw-toggle"]')?.addEventListener("click", () => {
        if (s.sw.running) { s.sw.elapsed = performance.now() - s.sw.start; s.sw.running = false; }
        else { s.sw.start = performance.now() - s.sw.elapsed; s.sw.running = true; }
        render();
      });
      body.querySelector('[data-act="sw-lap"]')?.addEventListener("click", () => { s.sw.laps.unshift(s.sw.elapsed); render(); });
      body.querySelector('[data-act="sw-reset"]')?.addEventListener("click", () => { s.sw = { running: false, start: 0, elapsed: 0, laps: [] }; render(); });
      body.querySelector('[data-act="tm-start"]')?.addEventListener("click", () => {
        const ms = (Number(body.querySelector("[data-tm-h]").value) * 3600 + Number(body.querySelector("[data-tm-m]").value) * 60 + Number(body.querySelector("[data-tm-s]").value)) * 1000;
        if (ms <= 0) return;
        s.timer = { running: true, total: ms, remaining: ms, end: Date.now() + ms };
        render();
      });
      body.querySelector('[data-act="tm-pause"]')?.addEventListener("click", () => {
        if (s.timer.running) { s.timer.remaining = Math.max(0, s.timer.end - Date.now()); s.timer.running = false; }
        else { s.timer.end = Date.now() + s.timer.remaining; s.timer.running = true; }
        render();
      });
      body.querySelector('[data-act="tm-reset"]')?.addEventListener("click", () => { s.timer = { running: false, end: 0, remaining: 0, total: 0 }; render(); });
    }

    startTick();
    render();
    return { close() { alive = false; window.clearInterval(tick); } };
  },
  close() {}
};
