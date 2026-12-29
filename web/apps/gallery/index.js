import { bus } from "../../core/events.js";
import { icon, escapeHtml } from "../../ui/icons.js";

const IMAGE_EXTS = ["png", "jpg", "jpeg", "webp", "gif", "bmp", "svg"];

function isImage(node) {
  return node.type === "file" && (node.mime?.startsWith("image/") || IMAGE_EXTS.includes((node.name.split(".").pop() || "").toLowerCase()));
}

export default {
  id: "gallery",
  name: "Galeria",
  icon: "image",
  minWidth: 420,
  minHeight: 320,

  open(body, ctx) {
    const fs = ctx.fs;
    const state = { items: [], index: -1, zoom: 1, playing: false, timer: null };
    let alive = true;

    async function load() {
      const nodes = [];
      const walk = (parentId) => {
        for (const n of fs.list(parentId)) {
          if (n.type === "folder") walk(n.id);
          else if (isImage(n)) nodes.push(n);
        }
      };
      walk(fs.root.id);
      state.items = [];
      for (const n of nodes) state.items.push({ ...n, url: await fs.dataUrl(n.id) });
      render();
    }

    function stopSlideshow() {
      state.playing = false;
      if (state.timer) window.clearInterval(state.timer);
      state.timer = null;
    }

    function step(delta) {
      if (!state.items.length) return;
      state.index = (state.index + delta + state.items.length) % state.items.length;
      state.zoom = 1;
      render();
    }

    function viewer() {
      const item = state.items[state.index];
      if (!item) return "";
      return `<div class="gl-viewer">
        <div class="gl-viewer-bar">
          <button class="wd-btn" data-act="back">${icon("arrow-left", 15)} Galeria</button>
          <strong style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(item.name)}</strong>
          <span class="gl-counter">${state.index + 1} / ${state.items.length}</span>
          <button class="wd-btn ${state.playing ? "accent" : ""}" data-act="slideshow">${icon(state.playing ? "pause" : "play", 14)} Apresentação</button>
          <button class="wd-win-btn" data-act="zoom-out">${icon("zoom-out", 15)}</button>
          <span style="font-size:11px">${Math.round(state.zoom * 100)}%</span>
          <button class="wd-win-btn" data-act="zoom-in">${icon("zoom-in", 15)}</button>
        </div>
        <div class="gl-stage"><img src="${item.url}" alt="${escapeHtml(item.name)}" style="transform:scale(${state.zoom})"></div>
        <div class="gl-nav">
          <button class="wd-btn" data-act="prev">${icon("arrow-left", 16)} Anterior</button>
          <button class="wd-btn" data-act="next">Próxima ${icon("arrow-right", 16)}</button>
        </div>
      </div>`;
    }

    function render() {
      if (!alive) return;
      body.innerHTML = `<div class="app-shell">
        <div class="app-bar">
          <button class="wd-btn accent" data-act="import">${icon("upload", 15)} Importar imagens</button>
          <span style="font-size:12px;color:var(--text-muted)">${state.items.length} imagem(ns)</span>
        </div>
        ${state.index >= 0 ? viewer() : `<div class="gl-grid">${state.items.length ? state.items.map((it, i) => `
          <button class="gl-thumb" data-idx="${i}"><img src="${it.url}" alt="${escapeHtml(it.name)}" loading="lazy"><span>${escapeHtml(it.name)}</span></button>
        `).join("") : `<div class="wd-empty">${icon("image", 40)}<br>Nenhuma imagem na Galeria<br><small>Importe fotos ou desenhe no Paint</small></div>`}</div>`}
        <input type="file" accept="image/*" multiple hidden data-gl-import>
      </div>`;
      bind();
    }

    function bind() {
      body.querySelector('[data-act="import"]').addEventListener("click", () => body.querySelector("[data-gl-import]").click());
      body.querySelector("[data-gl-import]").addEventListener("change", async (e) => {
        if (e.target.files?.length) {
          await fs.importFiles(e.target.files, fs.resolve("/Imagens").id);
          await load();
          ctx.notify("Imagens importadas", "image");
        }
      });
      body.querySelectorAll("[data-idx]").forEach((b) => b.addEventListener("click", () => {
        state.index = Number(b.dataset.idx); state.zoom = 1; render();
      }));
      body.querySelector('[data-act="back"]')?.addEventListener("click", () => { stopSlideshow(); state.index = -1; render(); });
      body.querySelector('[data-act="prev"]')?.addEventListener("click", () => step(-1));
      body.querySelector('[data-act="next"]')?.addEventListener("click", () => step(1));
      body.querySelector('[data-act="zoom-in"]')?.addEventListener("click", () => { state.zoom = Math.min(3, state.zoom + 0.25); render(); });
      body.querySelector('[data-act="zoom-out"]')?.addEventListener("click", () => { state.zoom = Math.max(0.5, state.zoom - 0.25); render(); });
      body.querySelector('[data-act="slideshow"]')?.addEventListener("click", () => {
        if (state.playing) stopSlideshow();
        else {
          state.playing = true;
          state.timer = window.setInterval(() => step(1), 2800);
        }
        render();
      });
    }

    const onKey = (e) => {
      if (state.index < 0) return;
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Escape") { stopSlideshow(); state.index = -1; render(); }
    };
    window.addEventListener("keydown", onKey);
    const off = bus.on("fs:change", () => { if (state.index < 0) void load(); });
    if (ctx.payload?.fileId && fs.get(ctx.payload.fileId)) {
      load().then(() => { state.index = state.items.findIndex((i) => i.id === ctx.payload.fileId); render(); });
    } else void load();

    return { close() { alive = false; off(); stopSlideshow(); window.removeEventListener("keydown", onKey); } };
  },
  close() {}
};
