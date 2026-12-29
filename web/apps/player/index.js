import { bus } from "../../core/events.js";
import { icon, escapeHtml } from "../../ui/icons.js";

const AUDIO_EXTS = ["mp3", "wav", "ogg", "m4a", "flac", "aac", "webm"];

export default {
  id: "player",
  name: "Player",
  icon: "music",
  minWidth: 400,
  minHeight: 300,

  open(body, ctx) {
    const fs = ctx.fs;
    const s = { items: [], index: -1, playing: false, audioCtx: null, analyser: null, raf: 0 };
    let alive = true;

    const audio = document.createElement("audio");
    audio.preload = "metadata";

    function fmt(sec) {
      if (!Number.isFinite(sec)) return "0:00";
      return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
    }

    async function load() {
      const found = [];
      const walk = (parentId) => {
        for (const n of fs.list(parentId)) {
          if (n.type === "folder") walk(n.id);
          else if (AUDIO_EXTS.includes((n.name.split(".").pop() || "").toLowerCase()) || n.mime?.startsWith("audio/")) found.push(n);
        }
      };
      walk(fs.root.id);
      s.items = [];
      for (const n of found) {
        const blob = await fs.readBlob(n.id);
        s.items.push({ ...n, url: URL.createObjectURL(blob) });
      }
      render();
    }

    function setupVisualizer() {
      if (s.audioCtx || !audio.src) return;
      try {
        s.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const src = s.audioCtx.createMediaElementSource(audio);
        s.analyser = s.audioCtx.createAnalyser();
        s.analyser.fftSize = 64;
        src.connect(s.analyser);
        s.analyser.connect(s.audioCtx.destination);
      } catch {
        s.analyser = null;
      }
    }

    function drawViz() {
      if (!alive) return;
      const cv = body.querySelector(".pl-viz");
      if (!cv) return;
      const g = cv.getContext("2d");
      const w = cv.width, h = cv.height;
      g.clearRect(0, 0, w, h);
      const bars = 24;
      let data = null;
      if (s.analyser) {
        data = new Uint8Array(s.analyser.frequencyBinCount);
        s.analyser.getByteFrequencyData(data);
      }
      for (let i = 0; i < bars; i++) {
        const v = s.playing ? (data ? data[i % data.length] / 255 : 0.25 + 0.2 * Math.sin(Date.now() / 180 + i)) : 0.04;
        const bh = Math.max(3, v * (h - 8));
        g.fillStyle = i % 2 ? "var(--accent)" : "var(--accent-2)";
        g.fillRect(i * (w / bars) + 2, h - bh - 4, w / bars - 4, bh);
      }
      s.raf = requestAnimationFrame(drawViz);
    }

    function select(i, autoplay = true) {
      if (i < 0 || i >= s.items.length) return;
      s.index = i;
      audio.src = s.items[i].url;
      setupVisualizer();
      if (autoplay) audio.play().then(() => { s.playing = true; render(); }).catch(() => { s.playing = false; render(); });
      else render();
    }

    function toggle() {
      if (!s.items.length) return;
      if (s.index < 0) return select(0);
      if (s.playing) { audio.pause(); s.playing = false; render(); }
      else {
        setupVisualizer();
        audio.play().then(() => { s.playing = true; render(); }).catch(() => ctx.notify("Não foi possível reproduzir", "info"));
      }
    }

    function render() {
      if (!alive) return;
      const cur = s.items[s.index];
      body.innerHTML = `<div class="app-shell">
        <div class="app-bar">
          <button class="wd-btn accent" data-act="import">${icon("upload", 15)} Adicionar músicas</button>
          <span style="font-size:12px;color:var(--text-muted)">${s.items.length} faixa(s)</span>
        </div>
        <div class="pl-card">
          <canvas class="pl-viz" width="480" height="90"></canvas>
          <div class="pl-title">${escapeHtml(cur?.name ?? "Nenhuma música carregada")}</div>
          <div class="pl-controls">
            <button class="wd-btn" data-act="prev" ${s.index <= 0 ? "disabled" : ""}>${icon("arrow-left", 16)}</button>
            <button class="pl-play" data-act="toggle" ${!s.items.length ? "disabled" : ""}>${icon(s.playing ? "pause" : "play", 22)}</button>
            <button class="wd-btn" data-act="next" ${s.index >= s.items.length - 1 ? "disabled" : ""}>${icon("arrow-right", 16)}</button>
            <button class="wd-win-btn" data-act="vol">${icon("volume", 17)}</button>
            <input type="range" min="0" max="1" step="0.01" value="${audio.volume}" data-act="volume" aria-label="Volume">
          </div>
          <div class="pl-seek">
            <span>${fmt(audio.currentTime)}</span>
            <input type="range" min="0" max="${audio.duration || 1}" step="0.1" value="${audio.currentTime}" data-act="seek" ${!cur ? "disabled" : ""}>
            <span>${fmt(audio.duration)}</span>
          </div>
        </div>
        <div class="pl-list">${s.items.length ? s.items.map((it, i) => `
          <button class="pl-row ${i === s.index ? "active" : ""}" data-idx="${i}">
            ${icon("music", 16)}<span>${escapeHtml(it.name)}</span>
            ${i === s.index && s.playing ? icon("volume", 14) : ""}
          </button>`).join("") : '<div class="wd-empty">Importe MP3, WAV, OGG ou M4A do seu computador</div>'}</div>
        <input type="file" accept="audio/*" multiple hidden data-pl-import>
      </div>`;
      cancelAnimationFrame(s.raf);
      drawViz();
      bind();
    }

    function bind() {
      body.querySelector('[data-act="import"]').addEventListener("click", () => body.querySelector("[data-pl-import]").click());
      body.querySelector("[data-pl-import]").addEventListener("change", async (e) => {
        if (e.target.files?.length) {
          await fs.importFiles(e.target.files, fs.resolve("/Músicas").id);
          await load();
          ctx.notify("Músicas adicionadas", "music");
        }
      });
      body.querySelector('[data-act="toggle"]').addEventListener("click", toggle);
      body.querySelector('[data-act="prev"]').addEventListener("click", () => select(s.index - 1));
      body.querySelector('[data-act="next"]').addEventListener("click", () => select(s.index + 1));
      body.querySelector('[data-act="volume"]').addEventListener("input", (e) => { audio.volume = Number(e.target.value); });
      body.querySelector('[data-act="seek"]').addEventListener("input", (e) => { audio.currentTime = Number(e.target.value); });
      body.querySelectorAll("[data-idx]").forEach((b) => b.addEventListener("click", () => select(Number(b.dataset.idx))));
    }

    audio.addEventListener("timeupdate", () => {
      if (!alive) return;
      const seek = body.querySelector('[data-act="seek"]');
      const cur = body.querySelector(".pl-seek span");
      if (seek) seek.value = String(audio.currentTime);
      if (cur) cur.textContent = fmt(audio.currentTime);
    });
    audio.addEventListener("ended", () => { if (s.index + 1 < s.items.length) select(s.index + 1); else { s.playing = false; render(); } });

    const off = bus.on("fs:change", () => { if (s.index < 0) void load(); });
    if (ctx.payload?.fileId && fs.get(ctx.payload.fileId)) {
      load().then(() => { const idx = s.items.findIndex((i) => i.id === ctx.payload.fileId); if (idx >= 0) select(idx, false); });
    } else void load();

    return {
      close() {
        alive = false;
        off();
        audio.pause();
        cancelAnimationFrame(s.raf);
        s.items.forEach((i) => URL.revokeObjectURL(i.url));
        s.audioCtx?.close?.();
      }
    };
  },
  close() {}
};
