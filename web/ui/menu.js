import { icon, escapeHtml } from "./icons.js";

let active = null;

function close() {
  if (!active) return;
  active.remove();
  active = null;
  document.removeEventListener("pointerdown", onOutside, true);
  document.removeEventListener("keydown", onKey, true);
  window.removeEventListener("blur", close);
}

function onOutside(e) {
  if (active && !active.contains(e.target)) close();
}

function onKey(e) {
  if (!active) return;
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    close();
    return;
  }
  const items = [...active.querySelectorAll(".wd-menu-item:not(:disabled)")];
  const idx = items.indexOf(document.activeElement);
  if (e.key === "ArrowDown") {
    e.preventDefault();
    items[(idx + 1) % items.length]?.focus();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    items[(idx - 1 + items.length) % items.length]?.focus();
  } else if (e.key === "Enter" || e.key === " ") {
    if (document.activeElement?.classList.contains("wd-menu-item")) {
      e.preventDefault();
      document.activeElement.click();
    }
  }
}

/**
 * @param {{x:number,y:number,title?:string,items:Array<{label?:string,icon?:string,disabled?:boolean,separator?:boolean,hint?:string,onClick?:Function,checked?:boolean}>}} opts
 */
export function showMenu({ x, y, title = "", items = [] }) {
  close();
  const el = document.createElement("div");
  el.className = "wd-menu";
  el.setAttribute("role", "menu");
  if (title) el.innerHTML += `<div class="wd-menu-title">${escapeHtml(title)}</div>`;

  for (const it of items) {
    if (it.separator) {
      const sep = document.createElement("div");
      sep.className = "wd-menu-sep";
      sep.setAttribute("role", "separator");
      el.appendChild(sep);
      continue;
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "wd-menu-item wd-interactive";
    btn.setAttribute("role", "menuitem");
    btn.disabled = Boolean(it.disabled);
    btn.innerHTML =
      (it.checked ? icon("check", 16) : it.icon ? icon(it.icon, 18) : '<span style="width:18px"></span>') +
      `<span class="wd-menu-item-label">${escapeHtml(it.label ?? "")}</span>` +
      (it.hint ? `<span class="wd-menu-item-hint">${escapeHtml(it.hint)}</span>` : "");
    btn.addEventListener("click", () => {
      close();
      it.onClick?.();
    });
    el.appendChild(btn);
  }

  document.body.appendChild(el);
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  el.style.left = `${Math.max(4, Math.min(x, window.innerWidth - w - 4))}px`;
  el.style.top = `${Math.max(4, Math.min(y, window.innerHeight - h - 4))}px`;
  active = el;

  document.addEventListener("pointerdown", onOutside, true);
  document.addEventListener("keydown", onKey, true);
  window.addEventListener("blur", close);
  el.querySelector(".wd-menu-item:not(:disabled)")?.focus();
  return el;
}

export { close as closeMenu };
export const contextMenu = { show: showMenu, close };
