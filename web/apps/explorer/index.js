import { bus } from "../../core/events.js";
import { icon, escapeHtml } from "../../ui/icons.js";
import { showMenu } from "../../ui/menu.js";
import { promptDialog, propertiesDialog, confirmDialog } from "../../ui/dialog.js";

const MIME_ICON = {
  ".txt": "text", ".md": "text", ".json": "text", ".csv": "text", ".log": "text",
  ".png": "image", ".jpg": "image", ".jpeg": "image", ".webp": "image", ".gif": "image",
  ".mp3": "music", ".wav": "music", ".ogg": "music", ".m4a": "music",
  ".ch8": "chip", ".wd8": "game"
};

function fileIcon(node) {
  if (node.type === "folder") return "folder";
  const ext = "." + (node.name.split(".").pop() || "").toLowerCase();
  return MIME_ICON[ext] ?? "file";
}

function fmtSize(bytes) {
  if (!bytes) return "0 B";
  const u = ["B", "KB", "MB", "GB"];
  let v = bytes, i = 0;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(i ? 1 : 0)} ${u[i]}`;
}

export default {
  id: "explorer",
  name: "Explorador",
  icon: "folder-open",
  minWidth: 460,
  minHeight: 320,

  open(body, ctx) {
    const fs = ctx.fs;
    const state = {
      currentId: fs.root.id,
      view: "list",
      history: [fs.root.id],
      hIdx: 0,
      selected: new Set(),
      expanded: new Set([fs.root.id]),
      clipboard: null,
      trashView: false,
      query: ""
    };
    let alive = true;

    const current = () => fs.get(state.currentId) ?? fs.root;

    function navigate(id, record = true) {
      const node = fs.get(id);
      if (!node) return;
      state.trashView = false;
      state.currentId = id;
      state.expanded.add(id);
      let p = node.parent;
      while (p) { state.expanded.add(p); p = fs.get(p)?.parent; }
      state.selected.clear();
      state.query = "";
      if (record) {
        state.history = state.history.slice(0, state.hIdx + 1);
        state.history.push(id);
        state.hIdx = state.history.length - 1;
      }
      render();
    }

    function entries() {
      if (state.trashView) return fs.trashList();
      if (state.query.trim()) return fs.search(state.query);
      return fs.list(state.currentId);
    }

    function openNode(node) {
      if (node.type === "folder") { navigate(node.id); return; }
      const ext = (node.name.split(".").pop() || "").toLowerCase();
      if (["png", "jpg", "jpeg", "webp", "gif"].includes(ext)) ctx.openApp("gallery", { payload: { fileId: node.id } });
      else if (["mp3", "wav", "ogg", "m4a"].includes(ext)) ctx.openApp("player", { payload: { fileId: node.id } });
      else if (ext === "ch8") ctx.openApp("chip8", { payload: { fileId: node.id } });
      else if (ext === "wd8") ctx.openApp("wd8", { payload: { fileId: node.id } });
      else ctx.openApp("notepad", { payload: { fileId: node.id } });
    }

    async function createFolder() {
      const name = await promptDialog("Nova pasta", "Nome da pasta:", "Nova pasta");
      if (name) { const n = await fs.mkdir(state.currentId, name); navigate(n.id); }
    }

    async function createFile() {
      const name = await promptDialog("Novo arquivo", "Nome do arquivo:", "Novo documento.txt");
      if (name) {
        const n = await fs.writeFile(state.currentId, name, "", { overwrite: false });
        render();
        openNode(n);
      }
    }

    async function renameNode(node) {
      const name = await promptDialog("Renomear", "Novo nome:", node.name);
      if (name && name !== node.name) {
        try { await fs.rename(node.id, name); render(); }
        catch (e) { ctx.notify(e.message, "info"); }
      }
    }

    async function moveNode(node) {
      const dest = await promptDialog("Mover para", "Caminho da pasta de destino (ex.: /Documentos)", "/Documentos");
      if (!dest) return;
      const target = fs.resolve(dest);
      if (!target || target.type !== "folder") { ctx.notify("Pasta de destino não encontrada", "info"); return; }
      try { await fs.move(node.id, target.id); render(); }
      catch (e) { ctx.notify(e.message, "info"); }
    }

    async function deleteNodes(nodes) {
      if (!nodes.length) return;
      const ok = await confirmDialog("Apagar", `Mover ${nodes.length} item(ns) para a Lixeira?`, "Apagar");
      if (!ok) return;
      for (const n of nodes) await fs.trash(n.id);
      state.selected.clear();
      render();
      ctx.notify(`${nodes.length} item(ns) movido(s) para a Lixeira`, "trash");
    }

    function itemMenu(node, x, y) {
      const many = state.selected.size > 1;
      showMenu({
        x, y,
        title: many ? `${state.selected.size} itens` : node.name,
        items: state.trashView ? [
          { label: "Restaurar", icon: "undo", onClick: async () => {
            for (const id of state.selected) await fs.restore(id);
            state.selected.clear(); render();
          } },
          { label: "Esvaziar Lixeira", icon: "trash", onClick: async () => {
            if (await confirmDialog("Esvaziar Lixeira", "Apagar permanentemente todos os itens?", "Esvaziar")) {
              await fs.emptyTrash(); state.selected.clear(); render();
            }
          } }
        ] : [
          { label: "Abrir", icon: "folder-open", disabled: many, onClick: () => openNode(node) },
          { label: "Renomear", icon: "rename", disabled: many, onClick: () => renameNode(node) },
          { separator: true },
          { label: "Copiar", icon: "copy", onClick: () => {
            state.clipboard = [...state.selected].map((id) => fs.get(id)).filter(Boolean);
            ctx.notify(`${state.clipboard.length} item(ns) copiado(s)`, "copy");
          } },
          { label: "Colar", icon: "paste", disabled: !state.clipboard?.length, onClick: async () => {
            for (const src of state.clipboard) await fs.copy(src.id, state.currentId);
            render();
          } },
          { label: "Mover para...", icon: "move", disabled: many, onClick: () => moveNode(node) },
          { separator: true },
          { label: "Exportar arquivo", icon: "download", disabled: many || node.type !== "file", onClick: () => fs.exportFile(node.id) },
          { label: "Apagar", icon: "delete", onClick: () => deleteNodes([...state.selected].map((id) => fs.get(id)).filter(Boolean)) },
          { separator: true },
          { label: "Propriedades", icon: "properties", disabled: many, onClick: () => propertiesDialog(node.name, [
            ["Nome", node.name],
            ["Tipo", node.type === "folder" ? "Pasta" : "Arquivo"],
            ["Caminho", fs.path(node.id)],
            ["Tamanho", fmtSize(node.size)],
            ["Criado", new Date(node.created).toLocaleString("pt-BR")],
            ["Modificado", new Date(node.modified).toLocaleString("pt-BR")]
          ]) }
        ]
      });
    }

    function breadcrumb() {
      const parts = [];
      let cur = current();
      while (cur) { parts.unshift(cur); cur = cur.parent ? fs.get(cur.parent) : null; }
      return parts.map((p, i) => {
        const active = i === parts.length - 1 && !state.trashView;
        return `<button class="exp-crumb ${active ? "active" : ""}" data-crumb="${p.id}">${icon(p.id === fs.root.id ? "computer" : "folder", 14)} ${escapeHtml(p.name)}</button>`;
      }).join(`${icon("chevron-right", 12)}`) + (state.trashView ? `${icon("chevron-right", 12)}<span class="exp-crumb active">Lixeira</span>` : "");
    }

    function treeHtml(node, depth = 0) {
      const kids = fs.list(node.id).filter((n) => n.type === "folder");
      const open = state.expanded.has(node.id);
      return `<div class="exp-tree-row" data-tree="${node.id}" style="padding-left:${8 + depth * 14}px">
          ${kids.length ? `<button class="exp-caret" data-caret="${node.id}">${icon(open ? "chevron-down" : "chevron-right", 12)}</button>` : '<span style="width:16px"></span>'}
          ${icon(node.id === fs.root.id ? "computer" : "folder", 16)}
          <span>${escapeHtml(node.name)}</span>
        </div>
        ${open ? kids.map((k) => treeHtml(k, depth + 1)).join("") : ""}`;
    }

    function contentHtml() {
      const items = entries();
      if (!items.length) return `<div class="wd-empty">${state.query ? "Nenhum resultado" : "Esta pasta está vazia"}</div>`;
      if (state.view === "grid") {
        return `<div class="exp-grid">${items.map((n) => `
          <button class="exp-tile ${state.selected.has(n.id) ? "selected" : ""}" data-node="${n.id}">
            ${icon(fileIcon(n), 40)}
            <span>${escapeHtml(n.name)}</span>
          </button>`).join("")}</div>`;
      }
      return `<table class="exp-table"><thead><tr><th>Nome</th><th>Tipo</th><th>Tamanho</th><th>Modificado</th></tr></thead>
        <tbody>${items.map((n) => `
          <tr class="exp-row ${state.selected.has(n.id) ? "selected" : ""}" data-node="${n.id}">
            <td>${icon(fileIcon(n), 18)} <span>${escapeHtml(n.name)}</span></td>
            <td>${n.type === "folder" ? "Pasta" : (n.name.split(".").pop() || "").toUpperCase()}</td>
            <td>${n.type === "folder" ? "" : fmtSize(n.size)}</td>
            <td>${new Date(n.modified).toLocaleDateString("pt-BR")}</td>
          </tr>`).join("")}</tbody></table>`;
    }

    function render() {
      if (!alive) return;
      const usage = fs.usage();
      body.innerHTML = `
        <div class="exp-root">
          <div class="exp-toolbar">
            <button class="wd-btn" data-act="back" title="Voltar" ${state.hIdx <= 0 ? "disabled" : ""}>${icon("arrow-left", 16)}</button>
            <button class="wd-btn" data-act="fwd" title="Avançar" ${state.hIdx >= state.history.length - 1 ? "disabled" : ""}>${icon("arrow-right", 16)}</button>
            <button class="wd-btn" data-act="up" title="Subir" ${current().id === fs.root.id ? "disabled" : ""}>${icon("arrow-up", 16)}</button>
            <span class="exp-sep"></span>
            <button class="wd-btn" data-act="mkdir">${icon("folder-plus", 16)} Nova pasta</button>
            <button class="wd-btn" data-act="mkfile">${icon("file-plus", 16)} Arquivo</button>
            <button class="wd-btn" data-act="import">${icon("upload", 16)} Importar</button>
            <button class="wd-btn" data-act="trash" title="Lixeira" ${state.trashView ? "disabled" : ""}>${icon("trash", 16)}</button>
            <span class="exp-sep"></span>
            <input class="wd-field exp-search" type="search" placeholder="Buscar em todos os arquivos..." value="${escapeHtml(state.query)}">
            <button class="wd-btn" data-act="view" title="Alternar visualização">${icon(state.view === "list" ? "grid" : "list", 16)}</button>
          </div>
          <div class="exp-crumbs">${breadcrumb()}</div>
          <div class="exp-main">
            <aside class="exp-sidebar">
              <button class="exp-side-item ${!state.trashView && state.currentId === fs.root.id ? "active" : ""}" data-tree="${fs.root.id}">${icon("computer", 16)} Este Computador</button>
              ${treeHtml(fs.root, 0)}
              <button class="exp-side-item ${state.trashView ? "active" : ""}" data-act="trash-view">${icon("trash", 16)} Lixeira (${fs.trashList().length})</button>
            </aside>
            <div class="exp-content" data-exp-content>${contentHtml()}</div>
          </div>
          <div class="exp-status">
            <span>${entries().length} item(ns)</span>
            <span>${usage.files} arquivos · ${fmtSize(usage.bytes)}</span>
          </div>
          <input type="file" multiple hidden data-exp-import>
        </div>`;

      bind();
    }

    function bind() {
      const q = (s) => body.querySelector(s);
      q('[data-act="back"]').addEventListener("click", () => { state.hIdx = Math.max(0, state.hIdx - 1); state.currentId = state.history[state.hIdx]; render(); });
      q('[data-act="fwd"]').addEventListener("click", () => { state.hIdx = Math.min(state.history.length - 1, state.hIdx + 1); state.currentId = state.history[state.hIdx]; render(); });
      q('[data-act="up"]').addEventListener("click", () => { const p = current().parent; if (p) navigate(p); });
      q('[data-act="mkdir"]').addEventListener("click", () => void createFolder());
      q('[data-act="mkfile"]').addEventListener("click", () => void createFile());
      q('[data-act="import"]').addEventListener("click", () => q("[data-exp-import]").click());
      q('[data-act="trash"]').addEventListener("click", () => { state.trashView = true; state.selected.clear(); render(); });
      q('[data-act="trash-view"]').addEventListener("click", () => { state.trashView = true; state.selected.clear(); render(); });
      q('[data-act="view"]').addEventListener("click", () => { state.view = state.view === "list" ? "grid" : "list"; render(); });
      q('[data-exp-import]').addEventListener("change", async (e) => {
        if (e.target.files?.length) {
          const added = await fs.importFiles(e.target.files, state.currentId);
          render();
          ctx.notify(`${added.length} arquivo(s) importado(s)`, "download");
        }
      });
      const search = q(".exp-search");
      search.addEventListener("input", () => {
        state.query = search.value;
        q("[data-exp-content]").innerHTML = contentHtml();
        bindItems();
      });
      search.addEventListener("keydown", (e) => { if (e.key === "Escape") search.blur(); });

      body.querySelectorAll("[data-crumb]").forEach((b) => b.addEventListener("click", () => navigate(b.dataset.crumb)));
      body.querySelectorAll("[data-tree]").forEach((row) => row.addEventListener("click", (e) => {
        const caret = e.target.closest("[data-caret]");
        if (caret) { state.expanded.has(caret.dataset.caret) ? state.expanded.delete(caret.dataset.caret) : state.expanded.add(caret.dataset.caret); render(); return; }
        navigate(row.dataset.tree);
      }));
      bindItems();
    }

    function bindItems() {
      const container = body.querySelector("[data-exp-content]");
      container.querySelectorAll("[data-node]").forEach((el) => {
        const node = fs.get(el.dataset.node);
        if (!node) return;
        el.addEventListener("click", (e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey) {
            state.selected.has(node.id) ? state.selected.delete(node.id) : state.selected.add(node.id);
          } else {
            state.selected.clear();
            state.selected.add(node.id);
          }
          container.querySelectorAll("[data-node]").forEach((x) => x.classList.toggle("selected", state.selected.has(x.dataset.node)));
        });
        el.addEventListener("dblclick", () => state.trashView ? null : openNode(node));
        el.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          if (!state.selected.has(node.id)) { state.selected.clear(); state.selected.add(node.id); }
          container.querySelectorAll("[data-node]").forEach((x) => x.classList.toggle("selected", state.selected.has(x.dataset.node)));
          itemMenu(node, e.clientX, e.clientY);
        });
      });
      container.addEventListener("contextmenu", (e) => {
        if (e.target.closest("[data-node]")) return;
        e.preventDefault();
        state.selected.clear();
        showMenu({ x: e.clientX, y: e.clientY, items: [
          { label: "Nova pasta", icon: "folder-plus", onClick: () => void createFolder() },
          { label: "Importar arquivos", icon: "upload", onClick: () => body.querySelector("[data-exp-import]").click() },
          ...(state.trashView ? [{ label: "Esvaziar Lixeira", icon: "trash", onClick: async () => { await fs.emptyTrash(); render(); } }] : [])
        ] });
      }, { once: true });
    }

    const off = bus.on("fs:change", () => { if (!state.query.trim()) render(); });
    render();
    return {
      close() {
        alive = false;
        off();
      }
    };
  },

  close() {}
};
