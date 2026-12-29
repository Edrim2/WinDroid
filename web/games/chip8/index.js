import { icon, escapeHtml } from "../../ui/icons.js";
import { CHIP8 } from "./cpu.js";
import { CHIP8_ROMS } from "./roms.js";
import { hexToRom } from "./assembler.js";

const KEYS = ["1", "2", "3", "C", "4", "5", "6", "D", "7", "8", "9", "E", "A", "0", "B", "F"];

export default {
  id: "chip8",
  name: "Emulador CHIP-8",
  icon: "chip",
  minWidth: 460,
  minHeight: 400,

  open(body, ctx) {
    const cpu = new CHIP8();
    const s = { rom: CHIP8_ROMS[0], custom: [], running: true, speed: 700, sound: true, audio: null, osc: null, gain: null, acc: 0, last: 0, raf: 0 };
    let alive = true;

    function ensureAudio() {
      if (s.audio || !s.sound) return;
      try {
        s.audio = new (window.AudioContext || window.webkitAudioContext)();
        s.osc = s.audio.createOscillator();
        s.gain = s.audio.createGain();
        s.osc.type = "square";
        s.osc.frequency.value = 440;
        s.gain.gain.value = 0;
        s.osc.connect(s.gain);
        s.gain.connect(s.audio.destination);
        s.osc.start();
      } catch { s.audio = null; }
    }

    function setBuzzer(on) {
      if (s.gain && s.audio) s.gain.gain.value = on ? 0.035 : 0;
    }

    function loadRom(rom) {
      s.rom = rom;
      cpu.loadRom(rom.bytes);
      s.acc = 0;
      s.last = performance.now();
      render();
      draw();
    }

    function draw() {
      const cv = body.querySelector(".c8-screen");
      if (!cv) return;
      const g = cv.getContext("2d");
      g.fillStyle = "#070c18";
      g.fillRect(0, 0, cv.width, cv.height);
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#6478ff";
      g.fillStyle = accent;
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 64; x++) {
          if (cpu.display[y * 64 + x]) g.fillRect(x * 10, y * 10, 10, 10);
        }
      }
      const info = body.querySelector(".c8-info");
      if (info) info.textContent = `PC 0x${cpu.pc.toString(16).toUpperCase()} · I 0x${cpu.I.toString(16).toUpperCase()} · DT ${cpu.dt} · ${cpu.cycles} ciclos${cpu.waitingKey >= 0 ? " · aguardando tecla" : ""}`;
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
          for (let i = 0; i < cycles && !cpu.halted; i++) cpu.step();
          cpu.tickTimers();
        }
        setBuzzer(s.sound && cpu.st > 0);
        draw();
      } else setBuzzer(false);
      s.raf = requestAnimationFrame(frame);
    }

    function keyDown(idx) {
      ensureAudio();
      cpu.key(idx, true);
      body.querySelectorAll(".c8-key").forEach((el) => el.classList.toggle("pressed", Number(el.dataset.key) === idx));
    }
    function keyUp(idx) {
      cpu.key(idx, false);
      body.querySelectorAll(".c8-key").forEach((el) => el.classList.toggle("pressed", Number(el.dataset.key) === idx));
    }

    function saveState() {
      localStorage.setItem(`wd.c8.state.${s.rom.id}`, JSON.stringify(cpu.snapshot()));
      ctx.notify(`Estado salvo: ${s.rom.title}`, "save", 1600);
    }
    function loadState() {
      const raw = localStorage.getItem(`wd.c8.state.${s.rom.id}`);
      if (!raw) { ctx.notify("Nenhum estado salvo para esta ROM", "info"); return; }
      cpu.restore(JSON.parse(raw));
      draw();
      ctx.notify("Estado carregado", "refresh", 1600);
    }

    function roms() { return [...CHIP8_ROMS, ...s.custom]; }

    function render() {
      if (!alive) return;
      body.innerHTML = `<div class="app-shell c8-root">
        <div class="app-bar">
          <button class="wd-btn accent" data-act="run">${icon(s.running ? "pause" : "play", 15)} ${s.running ? "Pausar" : "Executar"}</button>
          <button class="wd-btn" data-act="reset">${icon("refresh", 15)} Reiniciar</button>
          <button class="wd-btn" data-act="save">${icon("save", 15)} Salvar estado</button>
          <button class="wd-btn" data-act="load">${icon("upload", 15)} Carregar</button>
          <button class="wd-btn ${s.sound ? "accent" : ""}" data-act="sound">${icon("volume", 15)} Som</button>
          <label style="font-size:11px;display:flex;align-items:center;gap:6px;margin-left:auto">Velocidade
            <input type="range" min="300" max="1400" step="100" value="${s.speed}" data-act="speed"><span>${s.speed} Hz</span>
          </label>
          <button class="wd-btn" data-act="import">${icon("file", 15)} ROM .ch8</button>
        </div>
        <div class="c8-main">
          <div class="c8-left">
            <div class="c8-screen-wrap"><canvas class="c8-screen" width="640" height="320"></canvas></div>
            <div class="c8-caption"><strong>${escapeHtml(s.rom.title)}</strong><span>${escapeHtml(s.rom.desc)}</span></div>
            <div class="c8-info"></div>
          </div>
          <div class="c8-right">
            <div class="c8-title">Teclado CHIP-8</div>
            <div class="c8-keypad">${KEYS.map((k, i) => `<button class="c8-key wd-interactive" data-key="${i}">${k}</button>`).join("")}</div>
            <div class="c8-title" style="margin-top:12px">ROMs (${roms().length})</div>
            <div class="c8-roms">${roms().map((r, i) => `
              <button class="c8-rom ${r.id === s.rom.id ? "active" : ""}" data-rom="${i}">${icon("chip", 15)} ${escapeHtml(r.title)}</button>`).join("")}</div>
            <div class="c8-note">Interpretador CHIP-8 real: 4096 B de RAM, 16 registradores, 35 opcodes, sprites XOR, timers e áudio.</div>
          </div>
        </div>
        <input type="file" accept=".ch8,.bin,.txt" hidden data-c8-import>
      </div>`;

      body.querySelector('[data-act="run"]').addEventListener("click", () => { s.running = !s.running; s.last = performance.now(); render(); });
      body.querySelector('[data-act="reset"]').addEventListener("click", () => loadRom(s.rom));
      body.querySelector('[data-act="save"]').addEventListener("click", saveState);
      body.querySelector('[data-act="load"]').addEventListener("click", loadState);
      body.querySelector('[data-act="sound"]').addEventListener("click", () => { s.sound = !s.sound; ensureAudio(); render(); });
      body.querySelector('[data-act="speed"]').addEventListener("input", (e) => {
        s.speed = Number(e.target.value);
        e.target.nextElementSibling.textContent = `${s.speed} Hz`;
      });
      body.querySelector('[data-act="import"]').addEventListener("click", () => body.querySelector("[data-c8-import]").click());
      body.querySelector("[data-c8-import]").addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const text = await file.text();
          const bytes = /^[0-9A-Fa-f\s]+$/.test(text.trim()) && text.trim().length % 2 === 0
            ? hexToRom(text)
            : new Uint8Array(await file.arrayBuffer());
          const name = file.name.replace(/\.[^.]+$/, "");
          const rom = { id: `custom-${Date.now()}`, title: name, desc: "ROM importada", bytes };
          s.custom.push(rom);
          loadRom(rom);
          ctx.notify(`ROM carregada: ${name}`, "chip");
        } catch (err) { ctx.notify(`ROM inválida: ${err.message}`, "info"); }
      });
      body.querySelectorAll("[data-rom]").forEach((b) => b.addEventListener("click", () => loadRom(roms()[Number(b.dataset.rom)])));
      body.querySelectorAll(".c8-key").forEach((el) => {
        const idx = Number(el.dataset.key);
        el.addEventListener("pointerdown", (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); keyDown(idx); });
        el.addEventListener("pointerup", () => keyUp(idx));
        el.addEventListener("pointercancel", () => keyUp(idx));
      });
      draw();
    }

    const onKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      const idx = KEYS.indexOf(e.key.toUpperCase());
      if (idx >= 0) { e.preventDefault(); keyDown(idx); }
    };
    const onKeyUp = (e) => {
      const idx = KEYS.indexOf(e.key.toUpperCase());
      if (idx >= 0) keyUp(idx);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    if (ctx.payload?.fileId) {
      ctx.fs.readBlob(ctx.payload.fileId).then((b) => {
        if (!b) return;
        return b.arrayBuffer();
      }).then((buf) => {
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
