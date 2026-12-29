import { bus } from "./events.js";
import { settings } from "./store.js";
import { icon } from "../ui/icons.js";
import { showMenu, closeMenu } from "../ui/menu.js";

let layer = null;
let timer = null;
let ticker = null;
let phase = "boot";

function clearLayer() {
  if (timer) window.clearTimeout(timer);
  if (ticker) window.clearInterval(ticker);
  timer = ticker = null;
  layer?.remove();
  layer = null;
}

function mount(className, html) {
  clearLayer();
  const el = document.createElement("div");
  el.className = `wd-overlay ${className}`;
  el.innerHTML = html;
  document.body.appendChild(el);
  layer = el;
  return el;
}

function clockHtml() {
  const now = new Date();
  return `<div class="wd-lock-clock">${now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</div>
    <div class="wd-lock-date">${now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</div>`;
}

function startClockTicker() {
  ticker = window.setInterval(() => {
    const c = layer?.querySelector(".wd-lock-clock");
    const d = layer?.querySelector(".wd-lock-date");
    if (!c || !d) return;
    const now = new Date();
    c.textContent = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    d.textContent = now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  }, 1000);
}

function showBoot() {
  phase = "boot";
  bus.emit("boot:start");
  const el = mount("wd-boot", `
    <img class="wd-boot-logo" src="./assets/logo.svg" alt="WinDroid">
    <div class="wd-boot-name">WinDroid</div>
    <div class="wd-boot-bar"><i></i></div>
  `);
  // Duração total <= 3 s (1700 ms de animação + 180 ms de saída).
  timer = window.setTimeout(() => {
    el.classList.add("is-leaving");
    timer = window.setTimeout(() => showLock(), 180);
  }, 1750);
}

function showLock() {
  phase = "lock";
  const user = settings.get().username || "Usuário";
  const el = mount("wd-lock", `
    ${clockHtml()}
    <div class="wd-lock-spacer"></div>
    <div class="wd-lock-user">
      <div class="wd-avatar">${user[0]?.toUpperCase() ?? "U"}</div>
      <div class="wd-lock-user-name">${escapeText(user)}</div>
      <button class="wd-btn wd-interactive" data-act="login">${icon("lock", 16)} Entrar</button>
      <div class="wd-lock-hint">Clique no usuário para entrar</div>
    </div>
    <div class="wd-lock-actions">
      <button class="wd-btn wd-interactive" data-act="power" title="Energia">${icon("power", 16)} Energia</button>
    </div>
  `);
  startClockTicker();
  el.querySelector('[data-act="login"]').addEventListener("click", showLogin);
  el.querySelector('[data-act="power"]').addEventListener("click", (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    powerMenu(r.right - 180, r.top - 118);
  });
}

function showLogin() {
  phase = "login";
  const user = settings.get().username || "Usuário";
  const el = mount("wd-login", `
    <form class="wd-login-card">
      <div class="wd-avatar">${user[0]?.toUpperCase() ?? "U"}</div>
      <h2>Bem-vindo</h2>
      <p>Entre no WinDroid. A senha é opcional e apenas decorativa.</p>
      <div>
        <label for="wd-user">Nome de usuário</label>
        <input id="wd-user" class="wd-field" type="text" value="${escapeText(user)}" autocomplete="username" maxlength="32">
      </div>
      <div>
        <label for="wd-pass">Senha (opcional)</label>
        <input id="wd-pass" class="wd-field" type="password" placeholder="••••••••" autocomplete="current-password">
      </div>
      <div class="wd-login-row">
        <button class="wd-text-btn" type="button" data-act="back">Voltar</button>
        <button class="wd-btn accent wd-interactive" type="submit">Entrar</button>
      </div>
    </form>
  `);
  const form = el.querySelector("form");
  form.querySelector('[data-act="back"]').addEventListener("click", showLock);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = form.querySelector("#wd-user").value.trim() || "Usuário";
    settings.patch({ username: name });
    unlock();
  });
  form.querySelector("#wd-user").focus();
}

function escapeText(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function unlock() {
  clearLayer();
  closeMenu();
  phase = "on";
  bus.emit("session:unlock");
}

function lock() {
  closeMenu();
  bus.emit("session:lock");
  showLock();
}

function restart() {
  closeMenu();
  bus.emit("session:restart");
  showBoot();
}

function shutdown() {
  closeMenu();
  phase = "off";
  bus.emit("session:shutdown");
  mount("wd-off", `
    <img class="wd-boot-logo" src="./assets/logo.svg" alt="WinDroid" style="opacity:.25;width:64px;height:64px">
    <button class="wd-off-btn wd-interactive" title="Ligar o WinDroid">${icon("power", 28)}</button>
    <div class="wd-lock-hint">Desligado — toque para ligar</div>
  `).querySelector(".wd-off-btn").addEventListener("click", showBoot);
}

function powerMenu(x, y) {
  showMenu({
    x,
    y,
    title: "Energia",
    items: [
      { label: "Bloquear", icon: "lock", onClick: lock },
      { label: "Reiniciar", icon: "restart", onClick: restart },
      { label: "Desligar", icon: "power", onClick: shutdown }
    ]
  });
}

export const Boot = {
  start: showBoot,
  lock,
  restart,
  shutdown,
  powerMenu,
  get phase() { return phase; }
};
