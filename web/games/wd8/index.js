import { icon, escapeHtml } from "../../ui/icons.js";
import { WD8, PALETTE } from "./cpu.js";
import { WD8_ROMS } from "./roms.js";
import { hexToRom } from "./assembler.js";

const KEYMAP = {
  ArrowLeft: 0, KeyA: 0, Digit4: 0, Numpad4: 0,
  ArrowRight: 1, KeyD: 1, Digit6: 1, Numpad6: 1,
  ArrowUp: 2, KeyW: 2, Digit2: 2, Numpad2: 2,
  ArrowDown: 3, KeyS: 3, Digit8: 3, Numpad8: 3,
  Space: 4, Enter: 4, Digit5: 4, Numpad5: 4, KeyK: 4
};
const DPAD = [
  { bit: 2, label: "↑", act: "up" },
  { bit: 0, label: "←", act: "left" },
  { bit: 1, label: "→", act: "right" },
  { bit: 3, label: "↓", act: "down" }
];

export default {
  id: "wd8",
  name: "Emulador WD-8",
  icon: "game",
  minWidth: 460,
  minHeight: 400,

  open(body, ctx) {
    const cpu = new WD8();
    const s = {
      rom: WD8_ROMS[0], custom: [], running: true, speed: 12000,
      sound: true, audio: null, osc: null, gain: null,
      acc: 0, last: 0, raf: 0, input: 0, hi: 0
    };
    let alive = true;

    // Paleta 4 cores -> ImageData
    const palette = PALETTE.map((hex) => {
      const n = parseInt(hex.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    });
    const off = document.createElement("canvas");
    off.width = 128;
    off.height = 96;
    const offCtx = off.getContext("2d");
    const img = offCtx.createImageData(128, 96);

    function ensureAudio() {
      if (s.audio || !s.sound) return;
      try {
        s.audio = new (window.AudioContext || window.webkitAudioContext)();
        s.osc = s.audio.createOscillator();
        s.gain = s.audio.createGain();
        s.osc.type = "square";
        s.osc.frequency.value = 880;
        s.gain.gain.value = 0;
        s.osc.connect(s.gain);
        s.gain.connect(s.audio.destination);
        s.osc.start();
      } catch { s.audio = null; }
    }
    function setBuzzer(on) {
      if (s.gain && s.audio) s.gain.gain.value = on ? 0.03 : 0;
    }

    function loadRom(rom) {
      s.rom = rom;
      cpu.loadRom(rom.bytes);
      s.acc = 0;
      s.input = 0;
      s.last = performance.now();
      render();
      draw();
    }

    function draw() {
      const cv = body.querySelector(".w8-screen");
      if (!cv) return;
      const v = 0x7000;
      const px = img.data;
      for (let i = 0; i < 3072; i++) {
        const b = cpu.ram[v + i];
        const o = i * 4;
        for (let k = 0; k < 4; k++) {
          const c = palette[(b >> ((3 - k) * 2)) & 3];
          const p = (o + k) * 4;
          px[p] = c[0]; px[p + 1] = c[1]; px[p + 2] = c[2]; px[p + 3] = 255;
        }
      }
      offCtx.putImageData(img, 0, 0);
      const g = cv.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, cv.width, cv.height);
      g.drawImage(off, 0, 0, cv.width, cv.height);

      const info = body.querySelector(".w8-info");
      if (info) {
        info.textContent =
          `PC 0x${cpu.pc.toString(16).toUpperCase().padStart(4, "0")} · ${cpu.cycles} ciclos` +
          `${cpu.sound > 0 ? ` · som ${cpu.sound}` : ""}` +
          `${cpu.halted ? ` · PARADO${cpu.error ? ` (${cpu.error})` : ""}` : ""}`;
      }
    }

    function frame(now) {
      if (!alive) return;
      const dt = Math.min(100, now - s.last);
      s.last = now;
      if (s.running && !cpu.halted) {
        s.acc += dt;
        const stepMs = 1000 / 60;
        while (s.acc >= stepMs) {
          s.acc -= stepMs;
          const cycles = Math.max(1, Math.round(s.speed / 60));
          for (let i = 0; i < cycles && !cpu.halted; i++) {
            cpu.input = s.input;
            cpu.step();
          }
          if (cpu.sound > 0) cpu.sound--;
          cpu.input = s.input;
          draw();
        }
        setBuzzer(s.sound > 0);
      } else setBuzzer(false);
      s.raf = requestAnimationFrame(frame);
    }

    function setBit(bit, on) {
      if (on) s.input |= (1 << bit);
      else s.input &= ~(1 << bit);
      body.querySelectorAll("[data-bit]").forEach((el) => {
        el.classList.toggle("pressed", on && Number(el.dataset.bit) === bit);
      });
      if (on) ensureAudio();
    }

    function saveState() {
      localStorage.setItem(`wd.wd8.state.${s.rom.id}`, JSON.stringify(cpu.snapshot()));
      ctx.notify(`Estado salvo: ${s.rom.title}`, "save", 1600);
    }
    function loadState() {
      const raw = localStorage.getItem(`wd.wd8.state.${s.rom.id}`);
      if (!raw) { ctx.notify("Nenhum estado salvo para esta ROM", "info"); return; }
      cpu.restore(JSON.parse(raw));
      draw();
      ctx.notify("Estado carregado", "refresh", 1600);
    }

    function roms() { return [...WD8_ROMS, ...s.custom]; }

    function render() {
      if (!alive) return;
      body.innerHTML = `<div class="app-shell w8-root">
        <div class="app-bar">
          <button class="wd-btn accent" data-act="run">${icon(s.running ? "pause" : "play", 15)} ${s.running ? "Pausar" : "Executar"}</button>
          <button class="wd-btn" data-act="reset">${icon("refresh", 15)} Reiniciar</button>
          <button class="wd-btn" data-act="save">${icon("save", 15)} Salvar estado</button>
          <button class="wd-btn" data-act="load">${icon("upload", 15)} Carregar</button>
          <button class="wd-btn ${s.sound ? "accent" : ""}" data-act="sound">${icon("volume", 15)} Som</button>
          <label class="w8-speed">Velocidade
            <input type="range" min="4000" max="40000" step="500" value="${s.speed}" data-act="speed"><span>${s.speed} Hz</span>
          </label>
          <button class="wd-btn" data-act="import">${icon("file", 15)} ROM .wd8</button>
        </div>
        <div class="w8-main">
          <div class="w8-left">
            <div class="w8-screen-wrap"><canvas class="w8-screen" width="768" height="576"></canvas></div>
            <div class="w8-caption"><strong>${escapeHtml(s.rom.title)}</strong><span>${escapeHtml(s.rom.desc)}</span></div>
            <div class="w8-info"></div>
          </div>
          <div class="w8-right">
            <div class="w8-title">Controles</div>
            <div class="w8-dpad">
              ${DPAD.map((d) => `<button class="w8-btn w8-k-${d.act} wd-interactive" data-bit="${d.bit}">${d.label}</button>`).join("")}
              <button class="w8-btn w8-fire" data-bit="4">OK</button>
            </div>
            <div class="w8-hint">Teclado: setas ou 2/4/6/8 · Espaço = OK</div>
            <div class="w8-title" style="margin-top:12px">ROMs (${roms().length})</div>
            <div class="w8-roms">${roms().map((r, i) => `
              <button class="w8-rom ${r.id === s.rom.id ? "active" : ""}" data-rom="${i}">${icon("game", 15)} ${escapeHtml(r.title)}</button>`).join("")}</div>
            <div class="w8-note">Console fictício WinDroid: CPU de 8 bits, 32 KB de RAM, VRAM 128×96 com 4 cores, 35 opcodes e montador próprio.</div>
          </div>
        </div>
        <input type="file" accept=".wd8,.bin" hidden data-w8-import>
      </div>`;

      body.querySelector('[data-act="run"]').addEventListener("click", () => {
        s.running = !s.running;
        s.last = performance.now();
        render();
      });
      body.querySelector('[data-act="reset"]').addEventListener("click", () => loadRom(s.rom));
      body.querySelector('[data-act="save"]').addEventListener("click", saveState);
      body.querySelector('[data-act="load"]').addEventListener("click", loadState);
      body.querySelector('[data-act="sound"]').addEventListener("click", () => {
        s.sound = !s.sound;
        ensureAudio();
        render();
      });
      body.querySelector('[data-act="speed"]').addEventListener("input", (e) => {
        s.speed = Number(e.target.value);
        e.target.nextElementSibling.textContent = `${s.speed} Hz`;
      });
      body.querySelector('[data-act="import"]').addEventListener("click", () => body.querySelector("[data-w8-import]").click());
      body.querySelector("[data-w8-import]").addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const text = await file.text();
          const bytes = /^[0-9A-Fa-f\s]+$/.test(text.trim()) && text.trim().length % 2 === 0
            ? hexToRom(text)
            : new Uint8Array(await file.arrayBuffer());
          if (bytes.length > 0x7000) throw new Error("ROM excede 28672 bytes");
          const rom = { id: `custom-${Date.now()}`, title: file.name.replace(/\.[^.]+$/, ""), desc: "ROM importada", bytes };
          s.custom.push(rom);
          loadRom(rom);
          ctx.notify(`ROM carregada: ${rom.title}`, "game");
        } catch (err) { ctx.notify(`ROM inválida: ${err.message}`, "info"); }
      });
      body.querySelectorAll("[data-rom]").forEach((b) =>
        b.addEventListener("click", () => loadRom(roms()[Number(b.dataset.rom)])));

      body.querySelectorAll("[data-bit]").forEach((el) => {
        const bit = Number(el.dataset.bit);
        el.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          el.setPointerCapture(e.pointerId);
          setBit(bit, true);
        });
        el.addEventListener("pointerup", () => setBit(bit, false));
        el.addEventListener("pointercancel", () => setBit(bit, false));
      });
      draw();
    }

    const onKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      const bit = KEYMAP[e.code];
      if (bit !== undefined) { e.preventDefault(); setBit(bit, true); }
    };
    const onKeyUp = (e) => {
      const bit = KEYMAP[e.code];
      if (bit !== undefined) setBit(bit, false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    if (ctx.payload?.fileId) {
      ctx.fs.readBlob(ctx.payload.fileId).then((b) => (b ? b.arrayBuffer() : null)).then((buf) => {
        if (!buf) return;
        const rom = { id: ctx.payload.fileId, title: ctx.payload.name || "ROM", desc: "ROM do Explorador", bytes: new Uint8Array(buf) };
        s.custom.push(rom);
        loadRom(rom);
      }).catch(() => {});
    }

    loadRom(s.rom);
    s.last = performance.now();
    s.raf = requestAnimationFrame(frame);

    return {
      close() {
        alive = false;
        cancelAnimationFrame(s.raf);
        setBuzzer(false);
        s.audio?.close?.();
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
      }
    };
  },
  close() {}
};
