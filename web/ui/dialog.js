import { icon, escapeHtml } from "./icons.js";

let current = null;

export function closeDialog() {
  if (!current) return;
  current.remove();
  current = null;
  document.removeEventListener("keydown", onKey, true);
}

function onKey(e) {
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    closeDialog();
  }
}

function open(build) {
  closeDialog();
  const scrim = document.createElement("div");
  scrim.className = "wd-dialog-scrim";
  const card = document.createElement("div");
  card.className = "wd-dialog";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  scrim.appendChild(card);
  scrim.addEventListener("pointerdown", (e) => {
    if (e.target === scrim) closeDialog();
  });
  document.body.appendChild(scrim);
  document.addEventListener("keydown", onKey, true);
  current = scrim;
  return { scrim, card };
}

export function alertDialog(title, message) {
  return new Promise((resolve) => {
    const { card } = open();
    card.innerHTML = `<h3>${escapeHtml(title)}</h3><p>${escapeHtml(message)}</p>
      <div class="wd-dialog-actions"><button class="wd-btn accent" type="button">OK</button></div>`;
    const ok = card.querySelector("button");
    ok.addEventListener("click", () => { closeDialog(); resolve(); });
    ok.focus();
  });
}

export function confirmDialog(title, message, confirmLabel = "Confirmar") {
  return new Promise((resolve) => {
    const { card } = open();
    card.innerHTML = `<h3>${escapeHtml(title)}</h3><p>${escapeHtml(message)}</p>
      <div class="wd-dialog-actions">
        <button class="wd-btn" data-act="cancel">Cancelar</button>
        <button class="wd-btn accent" data-act="ok">${escapeHtml(confirmLabel)}</button>
      </div>`;
    card.querySelector('[data-act="cancel"]').addEventListener("click", () => { closeDialog(); resolve(false); });
    card.querySelector('[data-act="ok"]').addEventListener("click", () => { closeDialog(); resolve(true); });
    card.querySelector('[data-act="cancel"]').focus();
  });
}

export function promptDialog(title, message, initial = "") {
  return new Promise((resolve) => {
    const { card } = open();
    card.innerHTML = `<h3>${escapeHtml(title)}</h3>${message ? `<p>${escapeHtml(message)}</p>` : ""}
      <form>
        <input class="wd-field" type="text" value="${escapeHtml(initial)}" maxlength="80">
        <div class="wd-dialog-actions">
          <button class="wd-btn" type="button" data-act="cancel">Cancelar</button>
          <button class="wd-btn accent" type="submit">Salvar</button>
        </div>
      </form>`;
    const input = card.querySelector("input");
    input.focus();
    input.select();
    card.querySelector('[data-act="cancel"]').addEventListener("click", () => { closeDialog(); resolve(null); });
    card.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const value = input.value.trim();
      closeDialog();
      resolve(value || null);
    });
  });
}

export function propertiesDialog(title, rows) {
  return new Promise((resolve) => {
    const { card } = open();
    card.innerHTML = `<h3>${icon("properties", 20)} ${escapeHtml(title)}</h3>
      <dl class="wd-props">${rows.map(([k, v]) =>
        `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(String(v))}</dd>`).join("")}</dl>
      <div class="wd-dialog-actions"><button class="wd-btn accent" type="button">Fechar</button></div>`;
    const btn = card.querySelector("button");
    btn.addEventListener("click", () => { closeDialog(); resolve(); });
    btn.focus();
  });
}
