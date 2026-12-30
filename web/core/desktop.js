import { bus } from "./events.js";
import { icon, escapeHtml } from "../ui/icons.js";
import { showMenu, closeMenu } from "../ui/menu.js";
import { promptDialog, propertiesDialog, confirmDialog } from "../ui/dialog.js";
import { toast } from "../ui/toast.js";
import { settings } from "./store.js";
import { ACCENTS, WALLPAPERS, applyTheme } from "../ui/theme.js";

const CELL_W = 96;
const CELL_H = 104;
const PAD = 16;
const KEY_ITEMS = "wd.desktop.v1";
const KEY_TRASH = "wd.trash.v1";

const DEFAULTS = [
  { name: "Este Computador", kind: "shortcut", icon: "computer", appId: "explorer" },
  { name: "Navegador", kind: "shortcut", icon: "globe", appId: "browser" },
  { name: "Explorador", kind: "shortcut", icon: "folder-open", appId: "explorer" },
  { name: "Bloco de Notas", kind: "shortcut", icon: "text", appId: "notepad" },
  { name: "Calculadora", kind: "shortcut", icon: "calc", appId: "calculator" },
  { name: "Paint", kind: "shortcut", icon: "paint", appId: "paint" },
  { name: "Galeria", kind: "shortcut", icon: "image", appId: "gallery" },
  { name: "Player", kind: "shortcut", icon: "music", appId: "player" },
  { name: "Terminal", kind: "shortcut", icon: "terminal", appId: "terminal" },
  { name: "Configurações", kind: "shortcut", icon: "settings", appId: "settings" },
  { name: "Lixeira", kind: "trash", icon: "trash" }
];

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage indisponível
  }
}

function uid() {
  return `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function nowIso() {
  return new Date().toISOString();
}

export class Desktop {
  #root;
  #items = [];
  #trash = [];
  #selected = new Set();
  #clipboard = [];
  #els = new Map();

  constructor(root) {
    this.#root = root;
    this.#items = load(KEY_ITEMS, null);
    if (!Array.isArray(this.#items) || !this.#items.length) {
      this.#items = this.#defaultItems();
      this.#persist();
    }
    this.#trash = load(KEY_TRASH, []);
    // Migração única: quem já usava o desktop recebe o atalho do Navegador uma vez.
    try {
      if (!localStorage.getItem("wd.desktop.browser.v1") && !this.#items.some((i) => i.appId === "browser")) {
        const rows = this.#rows();
        const taken = this.#occupied();
        const cell = { x: 0, y: 0 };
        outer: for (let x = 0; x < 24; x++) {
          for (let y = 0; y < rows; y++) {
            if (!taken.has(`${x},${y}`)) { cell.x = x; cell.y = y; break outer; }
          }
        }
        this.#items.push({
          id: uid(), name: "Navegador", kind: "shortcut", icon: "globe", appId: "browser",
          x: cell.x, y: cell.y, created: nowIso(), modified: nowIso(), size: 0
        });
        localStorage.setItem("wd.desktop.browser.v1", "1");
        this.#persist();
      }
    } catch { /* storage indisponível */ }
    this.#render();
    this.#bind();
  }

  #rows() {
    return Math.max(1, Math.floor((window.innerHeight - PAD * 2) / CELL_H));
  }

  #cols() {
    return Math.max(1, Math.floor((window.innerWidth - PAD * 2) / CELL_W));
  }

  #defaultItems() {
    const rows = this.#rows();
    return DEFAULTS.map((d, i) => ({
      id: uid(),
      ...d,
      x: Math.floor(i / rows),
      y: i % rows,
      created: nowIso(),
      modified: nowIso(),
      size: 0
    }));
  }

  #persist() {
    save(KEY_ITEMS, this.#items);
    save(KEY_TRASH, this.#trash);
  }

  #occupied(excludeId = null) {
    return new Set(
      this.#items.filter((i) => i.id !== excludeId).map((i) => `${i.x},${i.y}`)
    );
  }

  #freeCell(start = 0) {
    const taken = this.#occupied();
    const rows = this.#rows();
    for (let n = start; n < this.#cols() * rows; n++) {
      const x = Math.floor(n / rows);
      const y = n % rows;
      if (!taken.has(`${x},${y}`)) return { x, y };
    }
    return { x: this.#cols() - 1, y: rows - 1 };
  }

  #posStyle(item) {
    return `left:${PAD + item.x * CELL_W}px;top:${PAD + item.y * CELL_H}px`;
  }

  #render() {
    this.#root.innerHTML = "";
    this.#els.clear();
    for (const item of this.#items) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "wd-desktop-icon";
      el.dataset.id = item.id;
      el.style.cssText = this.#posStyle(item);
      el.innerHTML = `${icon(item.icon || "file", 44)}<span class="wd-desktop-icon-name">${escapeHtml(item.name)}</span>`;
      el.title = item.name;
      el.addEventListener("pointerdown", (e) => this.#onIconDown(e, item));
      el.addEventListener("dblclick", () => this.open(item.id));
      el.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.showContext(e.clientX, e.clientY, item.id);
      });
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") this.open(item.id);
        else if (e.key === "F2") { e.preventDefault(); this.rename(item.id); }
        else if (e.key === "Delete") { e.preventDefault(); this.deleteSelected(); }
      });
      this.#root.appendChild(el);
      this.#els.set(item.id, el);
    }
    this.#syncSelection();
  }

  #syncSelection() {
    for (const [id, el] of this.#els) {
      el.classList.toggle("selected", this.#selected.has(id));
    }
  }

  #select(id, additive = false) {
    if (!additive) this.#selected.clear();
    if (additive && this.#selected.has(id)) this.#selected.delete(id);
    else this.#selected.add(id);
    this.#syncSelection();
  }

  #clearSelection() {
    this.#selected.clear();
    this.#syncSelection();
  }

  #onIconDown(e, item) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.stopPropagation();
    const additive = e.ctrlKey || e.metaKey || e.shiftKey;
    if (!this.#selected.has(item.id) || additive) this.#select(item.id, additive);

    const el = this.#els.get(item.id);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = PAD + item.x * CELL_W;
    const origY = PAD + item.y * CELL_H;
    let dragging = false;
    const ids = [...this.#selected];
    const draggables = ids.map((id) => ({
      id,
      el: this.#els.get(id),
      item: this.#items.find((i) => i.id === id)
    })).filter((d) => d.el && d.item);
    const taken = this.#occupied(null);

    const move = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!dragging && Math.hypot(dx, dy) > 6) {
        dragging = true;
        for (const d of draggables) d.el.classList.add("dragging");
      }
      if (!dragging) return;
      for (const d of draggables) {
        d.el.style.transform = `translate(${dx}px, ${dy}px)`;
      }
    };

    const up = (ev) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!dragging) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      for (const d of draggables) {
        d.el.classList.remove("dragging");
        d.el.style.transform = "";
        const cx = origX + d.el.offsetWidth / 2 + dx;
        const cy = origY + d.el.offsetHeight / 2 + dy;
        let col = Math.round((cx - PAD - CELL_W / 2) / CELL_W);
        let row = Math.round((cy - PAD - CELL_H / 2) / CELL_H);
        col = Math.max(0, Math.min(col, this.#cols() - 1));
        row = Math.max(0, Math.min(row, this.#rows() - 1));
        // Evita sobreposição: procura a célula livre mais próxima.
        let best = null;
        for (let r = 0; r < this.#rows(); r++) {
          for (let c = 0; c < this.#cols(); c++) {
            if (taken.has(`${c},${r}`)) continue;
            const dist = Math.hypot(c - col, r - row);
            if (!best || dist < best.dist) best = { x: c, y: r, dist };
          }
        }
        if (best) {
          taken.delete(`${d.item.x},${d.item.y}`);
          d.item.x = best.x;
          d.item.y = best.y;
          taken.add(`${best.x},${best.y}`);
          d.item.modified = nowIso();
          d.el.style.cssText = this.#posStyle(d.item);
        }
      }
      this.#persist();
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  #bind() {
    this.#root.addEventListener("pointerdown", (e) => {
      if (e.target !== this.#root) return;
      showMenu({ x: e.clientX, y: e.clientY, title: "Área de trabalho", items: this.#desktopMenu(e.clientX, e.clientY) });
    });

    // Retângulo de seleção múltipla (apenas arrastando no vazio)
    this.#root.addEventListener("pointerdown", (e) => {
      if (e.target !== this.#root || e.button !== 0) return;
      const rect = this.#root.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const box = document.createElement("div");
      box.className = "wd-desktop-marquee";
      this.#root.appendChild(box);
      let active = false;
      if (!e.shiftKey) this.#clearSelection();

      const move = (ev) => {
        const mx = ev.clientX - rect.left;
        const my = ev.clientY - rect.top;
        if (!active && Math.hypot(mx - sx, my - sy) > 8) {
          active = true;
          closeMenu();
        }
        if (!active) return;
        const left = Math.min(sx, mx);
        const top = Math.min(sy, my);
        const w = Math.abs(mx - sx);
        const h = Math.abs(my - sy);
        box.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${h}px`;
        for (const item of this.#items) {
          const el = this.#els.get(item.id);
          const r = el.getBoundingClientRect();
          const ix = r.left - rect.left;
          const iy = r.top - rect.top;
          const hit = ix < left + w && ix + r.width > left && iy < top + h && iy + r.height > top;
          this.#selected[hit ? "add" : "delete"](item.id);
        }
        this.#syncSelection();
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        box.remove();
        if (active && this.#selected.size) {
          toast(`${this.#selected.size} itens selecionados`, "check", 1600);
        } else if (!active) {
          this.#clearSelection();
        }
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    });

    this.#root.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (e.target.closest(".wd-desktop-icon")) return;
      this.#clearSelection();
      showMenu({ x: e.clientX, y: e.clientY, title: "Área de trabalho", items: this.#desktopMenu(e.clientX, e.clientY) });
    });

    document.addEventListener("keydown", (e) => {
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c" && this.#selected.size) {
        this.copy();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v" && this.#clipboard.length) {
        void this.paste();
      } else if (e.key === "F2" && this.#selected.size === 1) {
        this.rename([...this.#selected][0]);
      } else if (e.key === "Delete" && this.#selected.size) {
        this.deleteSelected();
      }
    });

    window.addEventListener("resize", () => {
      let changed = false;
      for (const item of this.#items) {
        if (item.x >= this.#cols() || item.y >= this.#rows()) {
          const c = this.#freeCell();
          item.x = c.x;
          item.y = c.y;
          changed = true;
        }
        const el = this.#els.get(item.id);
        if (el) el.style.cssText = this.#posStyle(item);
      }
      if (changed) this.#persist();
    });
  }

  #desktopMenu(x = 80, y = 80) {
    return [
      { label: "Nova pasta", icon: "folder-plus", onClick: () => void this.create({ name: "Nova pasta", kind: "folder", icon: "folder" }) },
      { label: "Novo documento", icon: "file-plus", onClick: () => void this.create({ name: "Novo documento.txt", kind: "file", icon: "text" }) },
      { separator: true },
      { label: "Organizar ícones", icon: "grid", onClick: () => this.layout() },
      { label: "Aparência", icon: "palette", onClick: () => this.#appearanceMenu(x, y) },
      { separator: true },
      { label: "Propriedades do sistema", icon: "properties", onClick: () => this.#systemProperties() }
    ];
  }

  #appearanceMenu(x = 80, y = 80) {
    const s = settings.get();
    const items = [
      { label: "Tema claro", icon: "sun", checked: s.theme === "light", onClick: () => settings.patch({ theme: "light" }) },
      { label: "Tema escuro", icon: "moon", checked: s.theme === "dark", onClick: () => settings.patch({ theme: "dark" }) },
      { separator: true },
      ...ACCENTS.map((a) => ({
        label: `Destaque: ${a.label}`,
        checked: s.accent === a.id,
        onClick: () => settings.patch({ accent: a.id })
      })),
      { separator: true },
      ...WALLPAPERS.map((w) => ({
        label: `Papel: ${w.label}`,
        checked: s.wallpaper === w.id,
        onClick: () => settings.patch({ wallpaper: w.id })
      })),
      { separator: true },
      { label: "Animações", icon: "sparkles", checked: s.motion, onClick: () => settings.patch({ motion: !s.motion }) }
    ];
    showMenu({ x, y, title: "Aparência", items });
  }

  #systemProperties() {
    const s = settings.get();
    return propertiesDialog("Propriedades do WinDroid", [
      ["Nome", "WinDroid 5.0"],
      ["Tipo", "Ambiente de trabalho no navegador"],
      ["Tema", s.theme === "light" ? "Claro" : "Escuro"],
      ["Destaque", ACCENTS.find((a) => a.id === s.accent)?.label ?? s.accent],
      ["Papel de parede", WALLPAPERS.find((w) => w.id === s.wallpaper)?.label ?? s.wallpaper],
      ["Animações", s.motion ? "Ativadas" : "Desativadas"],
      ["Itens na área de trabalho", String(this.#items.length)],
      ["Itens na lixeira", String(this.#trash.length)]
    ]);
  }

  #iconMenu(item) {
    const many = this.#selected.size > 1;
    return [
      { label: many ? `Abrir ${this.#selected.size} itens` : "Abrir", icon: item.icon, disabled: many, onClick: () => this.open(item.id) },
      { label: "Renomear", icon: "rename", disabled: many, hint: "F2", onClick: () => this.rename(item.id) },
      { separator: true },
      { label: "Copiar", icon: "copy", hint: "Ctrl+C", onClick: () => this.copy() },
      { label: "Colar", icon: "paste", disabled: !this.#clipboard.length, hint: "Ctrl+V", onClick: () => void this.paste() },
      { label: "Apagar", icon: "delete", hint: "Del", onClick: () => this.deleteSelected() },
      { separator: true },
      { label: "Propriedades", icon: "properties", onClick: () => this.#itemProperties(item) }
    ];
  }

  #itemProperties(item) {
    return propertiesDialog(item.name, [
      ["Nome", item.name],
      ["Tipo", item.kind === "folder" ? "Pasta" : item.kind === "trash" ? "Lixeira" : item.kind === "shortcut" ? "Atalho" : "Arquivo"],
      ["Ícone", item.icon],
      ["Posição", `Coluna ${item.x + 1}, linha ${item.y + 1}`],
      ["Criado", new Date(item.created).toLocaleString("pt-BR")],
      ["Modificado", new Date(item.modified).toLocaleString("pt-BR")],
      ["Tamanho", `${item.size ?? 0} bytes`]
    ]);
  }

  showContext(x, y, id) {
    const item = this.#items.find((i) => i.id === id);
    if (!item) return;
    if (!this.#selected.has(id)) this.#select(id);
    showMenu({ x, y, title: item.name, items: this.#iconMenu(item) });
  }

  open(id) {
    const item = this.#items.find((i) => i.id === id);
    if (!item) return;
    if (item.kind === "trash") {
      toast("Lixeira: sistema de arquivos na Etapa 3", "info");
      return;
    }
    bus.emit("desktop:open", item);
  }

  async create({ name, kind = "file", icon: ico = "file", appId = null, path = null }) {
    let finalName = name;
    let n = 2;
    while (this.#items.some((i) => i.name.toLowerCase() === finalName.toLowerCase())) {
      const base = name.replace(/(\s+\(\d+\))?(\.[^.]+)?$/, "");
      const ext = name.match(/\.[^.]+$/)?.[0] ?? "";
      finalName = `${base} (${n++})${ext}`;
    }
    const cell = this.#freeCell();
    const item = {
      id: uid(),
      name: finalName,
      kind,
      icon: ico,
      appId,
      path,
      x: cell.x,
      y: cell.y,
      created: nowIso(),
      modified: nowIso(),
      size: 0
    };
    this.#items.push(item);
    this.#persist();
    this.#render();
    this.#select(item.id);
    return item;
  }

  async rename(id) {
    const item = this.#items.find((i) => i.id === id);
    if (!item) return;
    const el = this.#els.get(id);
    const label = el.querySelector(".wd-desktop-icon-name");
    const input = document.createElement("input");
    input.className = "wd-desktop-icon-rename";
    input.value = item.name;
    label.replaceWith(input);
    input.focus();
    input.select();
    let done = false;
    const finish = (commit) => {
      if (done) return;
      done = true;
      const val = input.value.trim();
      if (commit && val && val !== item.name) {
        item.name = val;
        item.modified = nowIso();
        this.#persist();
      }
      this.#render();
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); finish(true); }
      else if (e.key === "Escape") { e.preventDefault(); finish(false); }
    });
    input.addEventListener("blur", () => finish(true));
  }

  copy() {
    this.#clipboard = [...this.#selected]
      .map((id) => this.#items.find((i) => i.id === id))
      .filter(Boolean)
      .map((i) => ({ ...i }));
    if (this.#clipboard.length) toast(`${this.#clipboard.length} item(ns) copiado(s)`, "copy", 1800);
  }

  async paste() {
    for (const src of this.#clipboard) {
      await this.create({ name: src.name, kind: src.kind, icon: src.icon, appId: src.appId, path: src.path });
    }
    toast(`${this.#clipboard.length} item(ns) colado(s)`, "paste", 1800);
  }

  deleteSelected() {
    if (!this.#selected.size) return;
    const count = this.#selected.size;
    const removed = this.#items.filter((i) => this.#selected.has(i.id));
    this.#trash.push(...removed.map((i) => ({ ...i, deleted: nowIso() })));
    this.#items = this.#items.filter((i) => !this.#selected.has(i.id));
    this.#clearSelection();
    this.#persist();
    this.#render();
    toast(`${count} item(ns) movido(s) para a Lixeira`, "trash", 2200);
  }

  layout() {
    const rows = this.#rows();
    this.#items.forEach((item, i) => {
      item.x = Math.floor(i / rows);
      item.y = i % rows;
    });
    this.#persist();
    this.#render();
    toast("Ícones organizados na grade", "grid", 1800);
  }

  items() {
    return this.#items.map((i) => ({ ...i }));
  }
  trash() {
    return this.#trash.map((i) => ({ ...i }));
  }
  refresh() {
    applyTheme();
    this.#render();
  }
}
