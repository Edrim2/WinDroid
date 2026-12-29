import { icon } from "../../ui/icons.js";
import { promptDialog } from "../../ui/dialog.js";

const COLORS = ["#1a2035", "#ffffff", "#e8557f", "#e89a1c", "#19b87a", "#1e9ef0", "#6478ff", "#9a68f5", "#8b5a2b", "#c7cede"];

export default {
  id: "paint",
  name: "Paint",
  icon: "paint",
  minWidth: 460,
  minHeight: 360,

  open(body, ctx) {
    const s = { tool: "brush", color: "#1a2035", size: 6, undo: [], redo: [] };
    let drawing = false;
    let start = null;
    let last = null;
    let snapshotBefore = null;

    body.innerHTML = `<div class="app-shell">
      <div class="app-bar">
        ${[
          ["brush", "pincel", "Pincel"], ["eraser", "delete", "Borracha"],
          ["line", "move", "Linha"], ["rect", "maximize", "Retângulo"],
          ["ellipse", "clock", "Elipse"], ["fill", "palette", "Balde"]
        ].map(([id, ico, label]) => `<button class="wd-btn ${s.tool === id ? "accent" : ""}" data-tool="${id}" title="${label}">${icon(ico, 15)}</button>`).join("")}
        <span class="exp-sep"></span>
        <div class="pt-colors">${COLORS.map((c) => `<button class="pt-swatch ${c === s.color ? "on" : ""}" data-color="${c}" style="background:${c}" title="${c}"></button>`).join("")}
          <input type="color" data-custom-color value="${s.color}" title="Cor personalizada"></div>
        <input type="range" min="1" max="40" value="${s.size}" data-size title="Espessura">
        <span class="exp-sep"></span>
        <button class="wd-btn" data-act="undo" title="Desfazer">${icon("undo", 15)}</button>
        <button class="wd-btn" data-act="redo" title="Refazer">${icon("redo", 15)}</button>
        <button class="wd-btn" data-act="clear">Limpar</button>
        <button class="wd-btn accent" data-act="save">${icon("save", 15)} Salvar PNG</button>
      </div>
      <div class="pt-canvas-wrap"><canvas class="pt-canvas" width="960" height="600"></canvas></div>
      <div class="app-status pt-status"><span>Pincel</span><span>6 px</span><span>#1a2035</span></div>
    </div>`;

    const canvas = body.querySelector(".pt-canvas");
    const ctx2d = canvas.getContext("2d", { willReadFrequently: true });
    ctx2d.fillStyle = "#ffffff";
    ctx2d.fillRect(0, 0, canvas.width, canvas.height);

    function snapshot() {
      s.undo.push(ctx2d.getImageData(0, 0, canvas.width, canvas.height));
      if (s.undo.length > 20) s.undo.shift();
      s.redo = [];
    }

    function restore(img) {
      ctx2d.putImageData(img, 0, 0);
    }

    function pos(e) {
      const r = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * canvas.width,
        y: ((e.clientY - r.top) / r.height) * canvas.height
      };
    }

    function floodFill(x, y, hex) {
      const w = canvas.width, h = canvas.height;
      const img = ctx2d.getImageData(0, 0, w, h);
      const d = img.data;
      const sx = Math.floor(x), sy = Math.floor(y);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
      const at = (i) => (i << 2);
      const target = [d[at(sy * w + sx)], d[at(sy * w + sx) + 1], d[at(sy * w + sx) + 2], d[at(sy * w + sx) + 3]];
      const c = parseInt(hex.slice(1), 16);
      const fill = [(c >> 16) & 255, (c >> 8) & 255, c & 255, 255];
      if (target.every((v, i) => Math.abs(v - fill[i]) < 4)) return;
      const match = (i) =>
        Math.abs(d[at(i)] - target[0]) <= 24 &&
        Math.abs(d[at(i) + 1] - target[1]) <= 24 &&
        Math.abs(d[at(i) + 2] - target[2]) <= 24 &&
        Math.abs(d[at(i) + 3] - target[3]) <= 24;
      const stack = [sy * w + sx];
      const seen = new Uint8Array(w * h);
      while (stack.length) {
        const i = stack.pop();
        if (i < 0 || i >= w * h || seen[i] || !match(i)) continue;
        seen[i] = 1;
        d[at(i)] = fill[0]; d[at(i) + 1] = fill[1]; d[at(i) + 2] = fill[2]; d[at(i) + 3] = fill[3];
        const cx = i % w, cy = (i / w) | 0;
        if (cx > 0) stack.push(i - 1);
        if (cx < w - 1) stack.push(i + 1);
        if (cy > 0) stack.push(i - w);
        if (cy < h - 1) stack.push(i + w);
      }
      ctx2d.putImageData(img, 0, 0);
    }

    function drawShape(from, to) {
      ctx2d.strokeStyle = s.color;
      ctx2d.fillStyle = s.color;
      ctx2d.lineWidth = s.size;
      ctx2d.lineCap = "round";
      ctx2d.lineJoin = "round";
      if (s.tool === "line") {
        ctx2d.beginPath(); ctx2d.moveTo(from.x, from.y); ctx2d.lineTo(to.x, to.y); ctx2d.stroke();
      } else if (s.tool === "rect") {
        ctx2d.strokeRect(Math.min(from.x, to.x), Math.min(from.y, to.y), Math.abs(to.x - from.x), Math.abs(to.y - from.y));
      } else if (s.tool === "ellipse") {
        const cx = (from.x + to.x) / 2, cy = (from.y + to.y) / 2;
        const rx = Math.abs(to.x - from.x) / 2, ry = Math.abs(to.y - from.y) / 2;
        ctx2d.beginPath(); ctx2d.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2); ctx2d.stroke();
      }
    }

    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      const p = pos(e);
      snapshot();
      snapshotBefore = ctx2d.getImageData(0, 0, canvas.width, canvas.height);
      drawing = true;
      start = p;
      last = p;
      if (s.tool === "fill") floodFill(p.x, p.y, s.color);
      else if (s.tool === "brush" || s.tool === "eraser") {
        ctx2d.strokeStyle = s.tool === "eraser" ? "#ffffff" : s.color;
        ctx2d.lineWidth = s.size;
        ctx2d.lineCap = "round";
        ctx2d.lineJoin = "round";
        ctx2d.beginPath(); ctx2d.arc(p.x, p.y, s.size / 2, 0, Math.PI * 2); ctx2d.fillStyle = ctx2d.strokeStyle; ctx2d.fill();
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!drawing) return;
      const p = pos(e);
      if (s.tool === "brush" || s.tool === "eraser") {
        ctx2d.strokeStyle = s.tool === "eraser" ? "#ffffff" : s.color;
        ctx2d.lineWidth = s.size;
        ctx2d.beginPath(); ctx2d.moveTo(last.x, last.y); ctx2d.lineTo(p.x, p.y); ctx2d.stroke();
        last = p;
      } else if (["line", "rect", "ellipse"].includes(s.tool)) {
        restore(snapshotBefore);
        drawShape(start, p);
      }
    });

    const end = () => { drawing = false; start = last = snapshotBefore = null; };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);

    function refreshUi() {
      body.querySelectorAll("[data-tool]").forEach((b) => b.classList.toggle("accent", b.dataset.tool === s.tool));
      body.querySelectorAll("[data-color]").forEach((b) => b.classList.toggle("on", b.dataset.color === s.color));
      const st = body.querySelector(".pt-status");
      if (st) st.innerHTML = `<span>${s.tool}</span><span>${s.size} px</span><span>${s.color}</span>`;
    }

    body.addEventListener("click", (e) => {
      const tool = e.target.closest("[data-tool]");
      if (tool) { s.tool = tool.dataset.tool; refreshUi(); return; }
      const col = e.target.closest("[data-color]");
      if (col) { s.color = col.dataset.color; refreshUi(); return; }
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "undo" && s.undo.length) { s.redo.push(ctx2d.getImageData(0, 0, canvas.width, canvas.height)); restore(s.undo.pop()); }
      else if (act === "redo" && s.redo.length) { s.undo.push(ctx2d.getImageData(0, 0, canvas.width, canvas.height)); restore(s.redo.pop()); }
      else if (act === "clear") { snapshot(); ctx2d.fillStyle = "#fff"; ctx2d.fillRect(0, 0, canvas.width, canvas.height); }
      else if (act === "save") void savePng();
    });
    body.querySelector("[data-size]").addEventListener("input", (e) => { s.size = Number(e.target.value); refreshUi(); });
    body.querySelector("[data-custom-color]").addEventListener("input", (e) => { s.color = e.target.value; refreshUi(); });

    async function savePng() {
      const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
      const name = await promptDialog("Salvar imagem", "Nome do arquivo PNG:", `Desenho-${Date.now()}.png`);
      if (!name) return;
      const parent = ctx.fs.resolve("/Imagens");
      const file = await ctx.fs.writeFile(parent.id, name.endsWith(".png") ? name : name + ".png", "", { mime: "image/png", blob, overwrite: false });
      ctx.notify(`Salvo em /Imagens/${file.name}`, "save");
    }

    return { close() {} };
  },
  close() {}
};
