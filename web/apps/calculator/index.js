import { icon, escapeHtml } from "../../ui/icons.js";

export default {
  id: "calculator",
  name: "Calculadora",
  icon: "calc",
  minWidth: 280,
  minHeight: 360,

  open(body) {
    const s = {
      display: "0", prev: null, op: null, fresh: true,
      sci: false, history: [], memory: 0
    };

    const fmt = (v) => Number.isFinite(v) ? String(Math.round(v * 1e10) / 1e10) : "Erro";
    const calc = (a, b, op) => ({
      "+": () => a + b, "-": () => a - b, "×": () => a * b,
      "÷": () => b === 0 ? NaN : a / b, "^": () => Math.pow(a, b)
    }[op]?.() ?? b);

    function push(expr, value) {
      s.history.unshift(`${expr} = ${value}`);
      s.history = s.history.slice(0, 20);
    }

    function press(key) {
      if (/^[0-9]$/.test(key)) {
        s.display = s.fresh || s.display === "0" ? key : s.display + key;
        s.fresh = false;
      } else if (key === ".") {
        if (s.fresh) { s.display = "0."; s.fresh = false; }
        else if (!s.display.includes(".")) s.display += ".";
      } else if (key === "C") {
        s.display = "0"; s.prev = null; s.op = null; s.fresh = true;
      } else if (key === "CE") {
        s.display = "0"; s.fresh = true;
      } else if (key === "⌫") {
        s.display = s.display.length <= 1 || s.display === "Erro" ? "0" : s.display.slice(0, -1);
      } else if (key === "±") {
        s.display = s.display.startsWith("-") ? s.display.slice(1) : `-${s.display}`;
      } else if (key === "%") {
        s.display = fmt(Number(s.display) / 100); s.fresh = true;
      } else if (key === "π") { s.display = fmt(Math.PI); s.fresh = true; }
      else if (key === "e") { s.display = fmt(Math.E); s.fresh = true; }
      else if (["sin", "cos", "tan", "√", "x²", "ln", "log", "1/x"].includes(key)) {
        const n = Number(s.display);
        const fn = {
          sin: () => Math.sin((n * Math.PI) / 180), cos: () => Math.cos((n * Math.PI) / 180),
          tan: () => Math.tan((n * Math.PI) / 180), "√": () => Math.sqrt(n),
          "x²": () => n * n, ln: () => Math.log(n), log: () => Math.log10(n), "1/x": () => 1 / n
        }[key];
        const v = fmt(fn());
        push(`${key}(${s.display})`, v);
        s.display = v; s.fresh = true;
      } else if (["+", "-", "×", "÷", "^"].includes(key)) {
        const cur = Number(s.display);
        if (s.prev !== null && s.op && !s.fresh) {
          const r = calc(s.prev, cur, s.op);
          push(`${fmt(s.prev)} ${s.op} ${s.display}`, fmt(r));
          s.display = fmt(r);
          s.prev = r;
        } else s.prev = cur;
        s.op = key; s.fresh = true;
      } else if (key === "=") {
        if (s.prev !== null && s.op) {
          const r = calc(s.prev, Number(s.display), s.op);
          push(`${fmt(s.prev)} ${s.op} ${s.display}`, fmt(r));
          s.display = fmt(r); s.prev = null; s.op = null; s.fresh = true;
        }
      } else if (key === "M+") s.memory += Number(s.display);
      else if (key === "MR") { s.display = fmt(s.memory); s.fresh = true; }
      else if (key === "MC") s.memory = 0;
      render();
    }

    function render() {
      body.innerHTML = `<div class="app-shell">
        <div class="app-bar">
          <strong style="font-size:13px;margin-right:auto">${s.sci ? "Científica" : "Padrão"}</strong>
          <button class="wd-btn" data-act="hist">${icon("clock", 14)} Histórico</button>
          <button class="wd-btn ${s.sci ? "accent" : ""}" data-act="sci">${icon("calc", 14)} Modo</button>
        </div>
        <div class="calc-display-screen">
          <div class="calc-expr">${escapeHtml(s.prev !== null && s.op ? `${fmt(s.prev)} ${s.op}` : s.memory ? `M=${fmt(s.memory)}` : "")}</div>
          <div class="calc-main">${escapeHtml(s.display)}</div>
        </div>
        ${s.sci ? `<div class="calc-keys sci">${["sin", "cos", "tan", "π", "√", "x²", "xʸ", "ln", "log", "1/x", "M+", "MR", "MC", "^", "e"].map((k) =>
          `<button class="calc-key" data-key="${k}">${k}</button>`).join("")}</div>` : ""}
        <div class="calc-keys">
          ${["%", "CE", "C", "⌫", "7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "-", "±", "0", ".", "+", "MC", "MR", "=", "^"].map((k) =>
            `<button class="calc-key ${["÷", "×", "-", "+", "=", "^"].includes(k) ? "op" : ""} ${k === "=" ? "eq" : ""}" data-key="${k}">${k}</button>`).join("")}
        </div>
        ${s.showHist ? `<div class="calc-history">
          <div class="calc-hist-head"><strong>Histórico</strong><button class="wd-win-btn" data-act="hist">${icon("close", 15)}</button></div>
          ${s.history.length ? s.history.map((h) => `<div class="calc-hist-row">${escapeHtml(h)}</div>`).join("") : '<div class="wd-empty" style="padding:12px">Vazio</div>'}
        </div>` : ""}
      </div>`;

      body.querySelectorAll("[data-key]").forEach((b) => b.addEventListener("click", () => press(b.dataset.key)));
      body.querySelectorAll('[data-act="sci"]').forEach((b) => b.addEventListener("click", () => { s.sci = !s.sci; render(); }));
      body.querySelectorAll('[data-act="hist"]').forEach((b) => b.addEventListener("click", () => {
        s.showHist = !s.showHist;
        render();
      }));
    }

    const onKey = (e) => {
      if (e.target.tagName === "INPUT") return;
      const map = { "/": "÷", "*": "×", Enter: "=", Backspace: "⌫", Escape: "C" };
      const key = map[e.key] ?? e.key;
      if (/^[0-9.+\-^%=]$/.test(key) || ["÷", "×", "=", "⌫", "C"].includes(key)) {
        e.preventDefault(); press(key);
      }
    };
    window.addEventListener("keydown", onKey);
    render();
    return { close() { window.removeEventListener("keydown", onKey); } };
  },

  close() {}
};
