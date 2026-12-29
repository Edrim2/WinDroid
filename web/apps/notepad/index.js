import { icon, escapeHtml } from "../../ui/icons.js";
import { promptDialog, confirmDialog } from "../../ui/dialog.js";

let untitled = 1;

export default {
  id: "notepad",
  name: "Bloco de Notas",
  icon: "text",
  minWidth: 380,
  minHeight: 280,

  async open(body, ctx) {
    const fs = ctx.fs;
    const state = { tabs: [], active: 0, findOpen: false, replaceOpen: false, fontSize: 14 };
    let alive = true;

    function activeTab() { return state.tabs[state.active]; }
    function uid() { return `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`; }

    function newTab({ name = `Sem título ${untitled++}.txt`, content = "", fileId = null } = {}) {
      const t = { id: uid(), name, content, fileId, saved: content, dirty: false };
      state.tabs.push(t);
      state.active = state.tabs.length - 1;
      render();
      return t;
    }

    async function openFile(fileId) {
      const node = fs.get(fileId);
      if (!node) return;
      const existing = state.tabs.find((t) => t.fileId === fileId);
      if (existing) {
        state.active = state.tabs.indexOf(existing);
        render();
        return;
      }
      const content = await fs.readText(fileId);
      newTab({ name: node.name, content, fileId });
    }

    async function save(asNew = false) {
      const t = activeTab();
      if (!t) return;
      const ta = body.querySelector(".np-editor");
      if (ta) t.content = ta.value;
      if (t.fileId && !asNew) {
        await fs.saveText(t.fileId, t.content);
        t.saved = t.content;
        t.dirty = false;
        ctx.notify(`Salvo: ${t.name}`, "save", 1600);
        render();
        return;
      }
      const name = await promptDialog("Salvar como", "Nome do arquivo:", t.name);
      if (!name) return;
      const parent = fs.get("root") ? fs.resolve("/Documentos") : fs.root;
      const node = await fs.writeFile(parent.id, name, t.content, { overwrite: false });
      t.fileId = node.id;
      t.name = node.name;
      t.saved = t.content;
      t.dirty = false;
      ctx.notify(`Salvo em /Documentos/${node.name}`, "save", 1800);
      render();
    }

    function closeTab(index) {
      const t = state.tabs[index];
      if (t?.dirty) {
        confirmDialog("Fechar aba", `“${t.name}” tem alterações não salvas. Fechar mesmo assim?`, "Fechar")
          .then((ok) => {
            if (!ok) return;
            state.tabs.splice(index, 1);
            state.active = Math.max(0, Math.min(state.active, state.tabs.length - 1));
            if (!state.tabs.length) newTab();
            else render();
          });
        return;
      }
      state.tabs.splice(index, 1);
      state.active = Math.max(0, Math.min(state.active, state.tabs.length - 1));
      if (!state.tabs.length) newTab();
      else render();
    }

    function findReplace(replace = false) {
      state.findOpen = true;
      state.replaceOpen = replace;
      render();
      body.querySelector(".np-find-input")?.focus();
    }

    function doFind(replaceAll = false) {
      const ta = body.querySelector(".np-editor");
      const needle = body.querySelector(".np-find-input")?.value ?? "";
      if (!ta || !needle) return;
      const text = ta.value;
      const lower = text.toLowerCase();
      const q = needle.toLowerCase();
      if (replaceAll && state.replaceOpen) {
        const replacement = body.querySelector(".np-replace-input")?.value ?? "";
        const parts = text.split(new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"));
        ta.value = parts.join(replacement);
        tDirty(ta);
        ctx.notify(`${parts.length - 1} substituição(ões)`, "check", 1600);
        return;
      }
      const idx = lower.indexOf(q, ta.selectionEnd <= ta.selectionStart ? ta.selectionStart : ta.selectionEnd);
      const pos = idx >= 0 ? idx : lower.indexOf(q);
      if (pos >= 0) {
        ta.focus();
        ta.setSelectionRange(pos, pos + needle.length);
      } else ctx.notify("Texto não encontrado", "info", 1400);
    }

    function tDirty(ta) {
      const t = activeTab();
      if (!t) return;
      t.content = ta.value;
      t.dirty = t.content !== t.saved;
      const status = body.querySelector(".np-status");
      if (status) updateStatus(status, ta);
      const tabEl = body.querySelector(`.np-tab[data-idx="${state.active}"]`);
      if (tabEl) tabEl.querySelector("span").textContent = (t.dirty ? "• " : "") + t.name;
    }

    function updateStatus(el, ta) {
      const t = activeTab();
      const before = ta.value.slice(0, ta.selectionStart);
      const line = before.split("\n").length;
      const col = before.length - before.lastIndexOf("\n");
      const words = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
      el.innerHTML = `<span>Linha ${line}, coluna ${col}</span><span>${ta.value.length} caracteres · ${words} palavras</span><span>${t.fileId ? escapeHtml(fs.path(t.fileId)) : "Não salvo"}</span>`;
    }

    function render() {
      if (!alive) return;
      const taState = body.querySelector(".np-editor");
      if (taState && activeTab()) activeTab().content = taState.value;
      body.innerHTML = `
        <div class="app-shell">
          <div class="app-bar">
            <button class="wd-btn" data-act="new" title="Nova aba">${icon("plus", 15)} Novo</button>
            <button class="wd-btn" data-act="open">${icon("folder-open", 15)} Abrir</button>
            <button class="wd-btn" data-act="save">${icon("save", 15)} Salvar</button>
            <button class="wd-btn" data-act="saveas">Salvar como</button>
            <span class="exp-sep"></span>
            <button class="wd-btn" data-act="find">${icon("search", 15)} Localizar</button>
            <button class="wd-btn" data-act="replace">Substituir</button>
            <button class="wd-btn" data-act="font" title="Tamanho da fonte">Aa ${state.fontSize}</button>
          </div>
          <div class="np-tabs">${state.tabs.map((t, i) => `
            <div class="np-tab ${i === state.active ? "active" : ""}" data-idx="${i}">
              <span>${t.dirty ? "• " : ""}${escapeHtml(t.name)}</span>
              <button class="wd-win-btn" data-close-tab="${i}" title="Fechar aba">${icon("close", 13)}</button>
            </div>`).join("")}</div>
          ${state.findOpen ? `<div class="np-findbar">
            ${icon("search", 16)}
            <input class="wd-field np-find-input" placeholder="Localizar..." value="${escapeHtml(state.findLast ?? "")}">
            ${state.replaceOpen ? `<input class="wd-field np-replace-input" placeholder="Substituir por...">` : ""}
            <button class="wd-btn" data-act="find-next">Próximo</button>
            ${state.replaceOpen ? `<button class="wd-btn accent" data-act="replace-all">Substituir todos</button>` : ""}
            <button class="wd-win-btn" data-act="find-close">${icon("close", 15)}</button>
          </div>` : ""}
          <div class="np-wrap">
            <textarea class="wd-field np-editor" spellcheck="false" style="font-size:${state.fontSize}px" aria-label="Editor de texto"></textarea>
          </div>
          <div class="app-status np-status"></div>
          <input type="file" accept=".txt,.md,.json,.csv,.log,.js,.css,.html" hidden data-np-import>
        </div>`;

      const ta = body.querySelector(".np-editor");
      ta.value = activeTab()?.content ?? "";
      updateStatus(body.querySelector(".np-status"), ta);
      ta.addEventListener("input", () => tDirty(ta));
      ta.addEventListener("keyup", () => updateStatus(body.querySelector(".np-status"), ta));
      ta.addEventListener("click", () => updateStatus(body.querySelector(".np-status"), ta));
      ta.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); void save(); }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") { e.preventDefault(); findReplace(false); }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "h") { e.preventDefault(); findReplace(true); }
        else if (e.key === "Tab") {
          e.preventDefault();
          const s = ta.selectionStart;
          ta.value = ta.value.slice(0, s) + "    " + ta.value.slice(ta.selectionEnd);
          ta.setSelectionRange(s + 4, s + 4);
          tDirty(ta);
        }
      });

      body.querySelector('[data-act="new"]').addEventListener("click", () => newTab());
      body.querySelector('[data-act="save"]').addEventListener("click", () => void save());
      body.querySelector('[data-act="saveas"]').addEventListener("click", () => void save(true));
      body.querySelector('[data-act="find"]').addEventListener("click", () => findReplace(false));
      body.querySelector('[data-act="replace"]').addEventListener("click", () => findReplace(true));
      body.querySelector('[data-act="font"]').addEventListener("click", () => {
        state.fontSize = state.fontSize >= 22 ? 12 : state.fontSize + 2;
        render();
      });
      body.querySelector('[data-act="open"]').addEventListener("click", () => {
        const files = fs.list(fs.root.id).flatMap((f) => f.type === "folder" ? fs.list(f.id) : [f]);
        const options = files.filter((f) => f.type === "file");
        showOpenMenu(options, body.querySelector('[data-act="open"]'));
      });
      body.querySelector("[data-np-import]").addEventListener("change", async (e) => {
        if (e.target.files?.length) {
          const parent = fs.resolve("/Documentos");
          const added = await fs.importFiles(e.target.files, parent.id);
          if (added[0]) await openFile(added[0].id);
        }
      });
      body.querySelectorAll("[data-close-tab]").forEach((b) => b.addEventListener("click", (e) => {
        e.stopPropagation(); closeTab(Number(b.dataset.closeTab));
      }));
      body.querySelectorAll(".np-tab").forEach((el) => el.addEventListener("click", (e) => {
        if (e.target.closest("[data-close-tab]")) return;
        const ta2 = body.querySelector(".np-editor");
        if (ta2 && activeTab()) activeTab().content = ta2.value;
        state.active = Number(el.dataset.idx);
        render();
      }));
      body.querySelector('[data-act="find-next"]')?.addEventListener("click", () => {
        state.findLast = body.querySelector(".np-find-input").value;
        doFind();
      });
      body.querySelector('[data-act="replace-all"]')?.addEventListener("click", () => doFind(true));
      body.querySelector('[data-act="find-close"]')?.addEventListener("click", () => {
        state.findOpen = state.replaceOpen = false; render(); body.querySelector(".np-editor")?.focus();
      });
      body.querySelector(".np-find-input")?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") doFind();
        if (e.key === "Escape") { state.findOpen = false; render(); }
      });
    }

    function showOpenMenu(files, anchor) {
      import("../../ui/menu.js").then(({ showMenu }) => {
        const r = anchor.getBoundingClientRect();
        showMenu({
          x: r.left, y: r.bottom + 4, title: "Abrir arquivo",
          items: [
            ...files.slice(0, 14).map((f) => ({ label: f.name, icon: "text", onClick: () => void openFile(f.id) })),
            { separator: true },
            { label: "Importar do computador...", icon: "upload", onClick: () => body.querySelector("[data-np-import]").click() }
          ]
        });
      });
    }

    if (ctx.payload?.fileId) await openFile(ctx.payload.fileId);
    else newTab({ name: "Sem título 1.txt", content: "" });

    return {
      close() { alive = false; }
    };
  },

  close() {}
};
