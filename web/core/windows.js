import { bus } from "./events.js";
import { APPS, loadApp, loadStyle } from "./apps.js";
import { icon, escapeHtml } from "../ui/icons.js";
import { native } from "./native.js";

const TASKBAR_H = 56;

function workArea() {
  return { x: 0, y: 0, w: window.innerWidth, h: Math.max(240, window.innerHeight - TASKBAR_H) };
}

function snapRect(zone) {
  const a = workArea();
  const hw = Math.round(a.w / 2);
  const hh = Math.round(a.h / 2);
  switch (zone) {
    case "left": return { x: 0, y: 0, w: hw, h: a.h };
    case "right": return { x: hw, y: 0, w: a.w - hw, h: a.h };
    case "tl": return { x: 0, y: 0, w: hw, h: hh };
    case "tr": return { x: hw, y: 0, w: a.w - hw, h: hh };
    case "bl": return { x: 0, y: hh, w: hw, h: a.h - hh };
    case "br": return { x: hw, y: hh, w: a.w - hw, h: a.h - hh };
    case "max": return a;
    default: return null;
  }
}

function snapZoneFromPointer(px, py) {
  const a = workArea();
  if (py <= 10) return "max";
  const edge = 14;
  const topQuarter = py < a.h * 0.35;
  const bottomQuarter = py > a.h * 0.65;
  if (px <= edge) return topQuarter ? "tl" : bottomQuarter ? "bl" : "left";
  if (px >= a.w - edge) return topQuarter ? "tr" : bottomQuarter ? "br" : "right";
  return null;
}

export class Windows {
  #root;
  #list = [];
  #z = 20;
  #seq = 1;
  #preview = null;

  constructor(root) {
    this.#root = root;
    this.#preview = document.createElement("div");
    this.#preview.className = "wd-snap-preview";
    this.#preview.hidden = true;
    this.#root.appendChild(this.#preview);
    document.addEventListener("keydown", (e) => this.#onKey(e));
    window.addEventListener("resize", () => this.#clampAll());
    native.backButton(() => {
      const top = this.active();
      if (top) this.close(top.id);
      else bus.emit("os:back");
    });
  }

  #onKey(e) {
    const t = e.target;
    const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    if (e.key === "Escape") {
      bus.emit("os:escape");
      return;
    }
    if (typing) return;
    if (e.altKey && e.key.toLowerCase() === "q") {
      e.preventDefault();
      this.cycle();
    } else if (e.altKey && e.key === "F4") {
      const active = this.active();
      if (active) { e.preventDefault(); this.close(active.id); }
    }
  }

  #clampAll() {
    const a = workArea();
    for (const w of this.#list) {
      if (w.snap || w.maximized) {
        const r = w.maximized ? snapRect("max") : snapRect(w.snap);
        if (r) this.#applyRect(w, r);
      } else {
        w.x = Math.max(0, Math.min(w.x, a.w - 80));
        w.y = Math.max(0, Math.min(w.y, a.h - 40));
        w.w = Math.min(w.w, a.w - w.x);
        w.h = Math.min(w.h, a.h - w.y);
        this.#applyRect(w, w);
      }
    }
  }

  #applyRect(w, r) {
    w.el.style.left = `${Math.round(r.x)}px`;
    w.el.style.top = `${Math.round(r.y)}px`;
    w.el.style.width = `${Math.round(r.w)}px`;
    w.el.style.height = `${Math.round(r.h)}px`;
  }

  #showPreview(zone) {
    const r = zone ? snapRect(zone) : null;
    if (!r) {
      this.#preview.hidden = true;
      return;
    }
    this.#preview.hidden = false;
    this.#applyRect({ el: this.#preview }, r);
  }

  async open(appId, { title, icon: ico, width, height, payload = {}, x, y, single = false } = {}) {
    const meta = APPS[appId];
    if (!meta) throw new Error(`App desconhecido: ${appId}`);
    if (single) {
      const existing = this.#list.find((w) => w.appId === appId);
      if (existing) { this.focus(existing.id); return existing; }
    }

    const id = `win-${this.#seq++}`;
    const a = workArea();
    const w = Math.min(width ?? Math.round(a.w * 0.68), a.w - 16);
    const h = Math.min(height ?? Math.round(a.h * 0.74), a.h - 16);
    const offset = (this.#list.length % 6) * 24;
    const win = {
      id,
      appId,
      title: title ?? meta.name,
      icon: ico ?? meta.icon,
      x: x ?? Math.max(8, Math.round((a.w - w) / 2) + offset - 48),
      y: y ?? Math.max(8, Math.round((a.h - h) / 2) + offset - 40),
      w,
      h,
      minW: meta.minWidth,
      minH: meta.minHeight,
      z: ++this.#z,
      minimized: false,
      maximized: false,
      snap: null,
      prevRect: null,
      payload,
      instance: null,
      module: null,
      el: null
    };

    this.#buildFrame(win);
    this.#list.push(win);
    this.focus(id);
    bus.emit("windows:change", this.list());

    // Carrega o módulo do app (cada app registra nome, ícone, tamanho mínimo, open() e close()).
    try {
      loadStyle(appId);
      const mod = await loadApp(appId);
      const bodyEl = win.el.querySelector(".wd-window-body");
      win.module = mod;
      win.instance = await mod.open(bodyEl, {
        windows: this,
        desktop: bus.desktop,
        fs: bus.fs,
        settings: bus.settingsApi,
        notify: bus.notify,
        openApp: (aid, opts) => this.open(aid, opts),
        native,
        payload,
        win
      }, win);
    } catch (err) {
      console.error(err);
      win.el.querySelector(".wd-window-body").innerHTML =
        `<div class="wd-empty">${escapeHtml(meta.name)}<br><small>Este aplicativo será instalado nas próximas etapas.</small></div>`;
    }
    return win;
  }

  #buildFrame(win) {
    const el = document.createElement("section");
    el.className = "wd-window wd-window-open";
    el.dataset.winId = win.id;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", win.title);
    el.innerHTML = `
      <header class="wd-titlebar">
        <span class="wd-title-icon">${icon(win.icon, 18)}</span>
        <span class="wd-title-text">${escapeHtml(win.title)}</span>
        <div class="wd-title-actions">
          <button class="wd-win-btn wd-interactive" data-act="min" title="Minimizar" aria-label="Minimizar">${icon("minimize", 16)}</button>
          <button class="wd-win-btn wd-interactive" data-act="max" title="Maximizar" aria-label="Maximizar">${icon("maximize", 15)}</button>
          <button class="wd-win-btn wd-interactive danger" data-act="close" title="Fechar" aria-label="Fechar">${icon("close", 16)}</button>
        </div>
      </header>
      <div class="wd-window-body"></div>
      ${["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((d) => `<div class="wd-resize wd-resize-${d}" data-dir="${d}"></div>`).join("")}
    `;
    win.el = el;
    this.#applyRect(win, win);
    this.#root.appendChild(el);

    el.addEventListener("pointerdown", () => this.focus(win.id));
    el.querySelector('[data-act="min"]').addEventListener("click", (e) => { e.stopPropagation(); this.minimize(win.id); });
    el.querySelector('[data-act="max"]').addEventListener("click", (e) => { e.stopPropagation(); this.toggleMaximize(win.id); });
    el.querySelector('[data-act="close"]').addEventListener("click", (e) => { e.stopPropagation(); this.close(win.id); });

    const titlebar = el.querySelector(".wd-titlebar");
    titlebar.addEventListener("pointerdown", (e) => this.#startDrag(e, win));
    titlebar.addEventListener("dblclick", () => this.toggleMaximize(win.id));
    for (const h of el.querySelectorAll(".wd-resize")) {
      h.addEventListener("pointerdown", (e) => this.#startResize(e, win, h.dataset.dir));
    }
    window.setTimeout(() => el.classList.remove("wd-window-open"), 220);
  }

  #startDrag(e, win) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest(".wd-title-actions")) return;
    e.preventDefault();
    this.focus(win.id);
    const a = workArea();
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = win.x;
    const oy = win.y;
    const orig = { x: win.x, y: win.y, w: win.w, h: win.h };
    let zone = null;

    const move = (ev) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      // Arrastar uma janela maximizada/encaixada restaura seu tamanho anterior.
      if (win.maximized || win.snap) {
        if (Math.hypot(dx, dy) < 14) return;
        const ratio = Math.min(1, Math.max(0, ev.clientX / a.w));
        const restore = win.prevRect ?? { x: ox, y: oy, w: Math.min(win.w, a.w - 120), h: Math.min(win.h, a.h - 80) };
        win.maximized = false;
        win.snap = null;
        win.w = restore.w;
        win.h = restore.h;
        win.x = Math.round(Math.max(0, Math.min(ev.clientX - restore.w * ratio, a.w - restore.w)));
        win.y = Math.round(Math.max(0, Math.min(ev.clientY - 20, a.h - 44)));
        this.#applyRect(win, win);
        this.#syncMaxIcon(win);
        bus.emit("windows:change", this.list());
      } else {
        win.x = Math.round(Math.max(-win.w + 120, Math.min(ox + dx, a.w - 100)));
        win.y = Math.round(Math.max(0, Math.min(oy + dy, a.h - 40)));
        this.#applyRect(win, win);
      }
      zone = snapZoneFromPointer(ev.clientX, ev.clientY);
      this.#showPreview(zone);
    };

    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      this.#preview.hidden = true;
      if (zone) {
        if (!win.maximized && !win.snap) win.prevRect = orig;
        if (zone === "max") {
          win.maximized = true;
          win.snap = null;
        } else {
          win.maximized = false;
          win.snap = zone;
        }
        const r = snapRect(zone);
        if (r) Object.assign(win, r);
        this.#applyRect(win, win);
        this.#syncMaxIcon(win);
        bus.emit("windows:change", this.list());
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  #startResize(e, win, dir) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (win.maximized || win.snap) return;
    e.preventDefault();
    e.stopPropagation();
    this.focus(win.id);
    const a = workArea();
    const sx = e.clientX;
    const sy = e.clientY;
    const o = { x: win.x, y: win.y, w: win.w, h: win.h };

    const move = (ev) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      let { x, y, w, h } = o;
      const right = o.x + o.w;
      const bottom = o.y + o.h;
      if (dir.includes("e")) w = Math.max(win.minW, Math.min(o.w + dx, a.w - o.x));
      if (dir.includes("s")) h = Math.max(win.minH, Math.min(o.h + dy, a.h - o.y));
      if (dir.includes("w")) {
        w = Math.max(win.minW, Math.min(o.w - dx, right));
        x = right - w;
      }
      if (dir.includes("n")) {
        h = Math.max(win.minH, Math.min(o.h - dy, bottom));
        y = bottom - h;
      }
      Object.assign(win, { x, y, w, h });
      this.#applyRect(win, win);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      bus.emit("windows:change", this.list());
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  #syncMaxIcon(win) {
    const btn = win.el?.querySelector('[data-act="max"]');
    if (btn) btn.innerHTML = icon(win.maximized ? "restore" : "maximize", 15);
  }

  focus(id) {
    const win = this.#list.find((w) => w.id === id);
    if (!win) return;
    win.z = ++this.#z;
    win.el.style.zIndex = String(win.z);
    if (win.minimized) this.#animateRestore(win);
    for (const w of this.#list) w.el.classList.toggle("active", w.id === id);
    bus.emit("windows:change", this.list());
  }

  #animateMinimize(win) {
    const tray = document.querySelector(`.wd-taskbar-app[data-app-id="${win.appId}"]`);
    const wr = win.el.getBoundingClientRect();
    const tr = tray?.getBoundingClientRect() ?? { left: window.innerWidth / 2, top: window.innerHeight - 28, width: 40, height: 40 };
    const dx = tr.left + tr.width / 2 - (wr.left + wr.width / 2);
    const dy = tr.top + tr.height / 2 - (wr.top + wr.height / 2);
    win.el.style.transition = "transform 200ms var(--ease), opacity 200ms var(--ease)";
    win.el.style.transformOrigin = "center center";
    win.el.style.transform = `translate(${dx}px, ${dy}px) scale(0.08)`;
    win.el.style.opacity = "0";
    window.setTimeout(() => {
      if (!win.minimized) return;
      win.el.hidden = true;
      win.el.style.transition = "";
      win.el.style.transform = "";
      win.el.style.opacity = "";
    }, 210);
  }

  #animateRestore(win) {
    win.minimized = false;
    win.el.hidden = false;
    const tray = document.querySelector(`.wd-taskbar-app[data-app-id="${win.appId}"]`);
    const wr = win.el.getBoundingClientRect();
    const tr = tray?.getBoundingClientRect() ?? { left: window.innerWidth / 2, top: window.innerHeight - 28, width: 40, height: 40 };
    const dx = tr.left + tr.width / 2 - (wr.left + wr.width / 2);
    const dy = tr.top + tr.height / 2 - (wr.top + wr.height / 2);
    win.el.style.transition = "none";
    win.el.style.transform = `translate(${dx}px, ${dy}px) scale(0.08)`;
    win.el.style.opacity = "0";
    requestAnimationFrame(() => requestAnimationFrame(() => {
      win.el.style.transition = "transform 200ms var(--ease), opacity 200ms var(--ease)";
      win.el.style.transform = "";
      win.el.style.opacity = "";
      window.setTimeout(() => { win.el.style.transition = ""; }, 210);
    }));
  }

  minimize(id) {
    const win = this.#list.find((w) => w.id === id);
    if (!win || win.minimized) return;
    win.minimized = true;
    this.#animateMinimize(win);
    const next = this.active();
    if (next) next.el.classList.add("active");
    bus.emit("windows:change", this.list());
  }

  toggleMaximize(id) {
    const win = this.#list.find((w) => w.id === id);
    if (!win) return;
    if (win.maximized) {
      const r = win.prevRect ?? win;
      win.maximized = false;
      win.snap = null;
      Object.assign(win, r);
    } else {
      win.prevRect = { x: win.x, y: win.y, w: win.w, h: win.h };
      win.maximized = true;
      win.snap = null;
      Object.assign(win, snapRect("max"));
    }
    this.#applyRect(win, win);
    this.#syncMaxIcon(win);
    this.focus(id);
    bus.emit("windows:change", this.list());
  }

  close(id) {
    const idx = this.#list.findIndex((w) => w.id === id);
    if (idx < 0) return;
    const win = this.#list[idx];
    try {
      win.instance?.close?.();
      win.module?.close?.();
    } catch (err) {
      console.warn("[WinDroid] erro ao fechar app", err);
    }
    this.#list.splice(idx, 1);
    win.el.classList.add("wd-window-close");
    win.el.style.pointerEvents = "none";
    window.setTimeout(() => win.el.remove(), 200);
    bus.emit("windows:change", this.list());
  }

  cycle() {
    const visible = this.#list.filter((w) => !w.minimized).sort((a, b) => b.z - a.z);
    if (visible.length < 2) return;
    const cur = visible.findIndex((w) => w.active);
    const next = visible[(cur + 1) % visible.length];
    this.focus(next.id);
  }

  list() {
    return this.#list.map((w) => ({
      id: w.id, appId: w.appId, title: w.title, icon: w.icon,
      minimized: w.minimized, maximized: w.maximized, snap: w.snap, z: w.z
    }));
  }

  active() {
    return this.#list.filter((w) => !w.minimized).sort((a, b) => b.z - a.z)[0] ?? null;
  }

  showDesktop() {
    for (const w of this.#list) if (!w.minimized) this.minimize(w.id);
  }
}
