import { icon, escapeHtml } from "../../ui/icons.js";

export default {
  id: "terminal",
  name: "Terminal",
  icon: "terminal",
  minWidth: 420,
  minHeight: 300,

  open(body, ctx) {
    const fs = ctx.fs;
    const s = { cwd: fs.root.id, history: [], hIdx: -1, lines: [
      "WinDroid Terminal 5.0",
      "Digite 'help' para listar os comandos.\n"
    ] };
    let alive = true;

    const prompt = () => `${fs.path(s.cwd) || "/"}$`;

    function print(text, kind = "out") {
      s.lines.push({ text, kind });
      if (s.lines.length > 400) s.lines.splice(0, 100);
    }

    function render() {
      if (!alive) return;
      body.innerHTML = `<div class="app-shell term-root">
        <div class="term-screen" data-term-screen>
          ${s.lines.map((l) => `<div class="term-line ${typeof l === "object" ? l.kind : "out"}">${escapeHtml(typeof l === "object" ? l.text : l)}</div>`).join("")}
        </div>
        <div class="term-input-row"><span class="term-prompt">${escapeHtml(prompt())}</span>
          <input class="term-input" type="text" autocomplete="off" spellcheck="false" aria-label="Comando">
        </div>
      </div>`;
      const inp = body.querySelector(".term-input");
      const screen = body.querySelector("[data-term-screen]");
      screen.scrollTop = screen.scrollHeight;
      inp.focus();
      inp.addEventListener("keydown", async (e) => {
        if (e.key === "Enter") {
          const cmd = inp.value;
          inp.value = "";
          if (cmd.trim()) { s.history.push(cmd.trim()); s.hIdx = s.history.length; }
          print({ text: `${prompt()} ${cmd}`, kind: "in" });
          await run(cmd);
          render();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          s.hIdx = Math.max(0, s.hIdx - 1);
          inp.value = s.history[s.hIdx] ?? "";
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          s.hIdx = Math.min(s.history.length, s.hIdx + 1);
          inp.value = s.history[s.hIdx] ?? "";
        } else if (e.key === "Tab") {
          e.preventDefault();
          const parts = inp.value.split(" ");
          const last = parts.pop() ?? "";
          const items = fs.list(s.cwd);
          const hit = items.find((i) => i.name.toLowerCase().startsWith(last.toLowerCase()));
          if (hit) { parts.push(hit.name + (hit.type === "folder" ? "/" : "")); inp.value = parts.join(" "); }
        } else if (e.key === "l" && e.ctrlKey) {
          e.preventDefault(); s.lines = []; render();
        }
      });
      screen.addEventListener("click", () => inp.focus());
    }

    function resolve(arg) {
      const clean = arg.trim();
      if (!clean || clean === ".") return fs.get(s.cwd);
      if (clean.startsWith("/")) return fs.resolve(clean);
      return fs.resolve(clean, s.cwd);
    }

    async function run(raw) {
      const parts = raw.trim().split(/\s+/);
      const cmd = (parts.shift() || "").toLowerCase();
      const arg = parts.join(" ");
      try {
        switch (cmd) {
          case "": break;
          case "help":
            print("Comandos: help, ls, cd, pwd, mkdir, touch, cat, rm, mv, cp, tree, open, echo, date, whoami, ver, clear");
            break;
          case "clear": s.lines = []; break;
          case "pwd": print(fs.path(s.cwd) || "/"); break;
          case "ls": {
            const dir = arg ? resolve(arg) : fs.get(s.cwd);
            if (!dir) { print("ls: caminho não encontrado", "err"); break; }
            if (dir.type === "file") { print(dir.name); break; }
            const items = fs.list(dir.id);
            if (!items.length) print("(vazio)");
            else for (const n of items) print(`${n.type === "folder" ? "[DIR] " : String(n.size).padStart(8) + " "}  ${n.name}`);
            break;
          }
          case "cd": {
            const target = resolve(arg || "/");
            if (!target || target.type !== "folder") { print(`cd: não é uma pasta: ${arg}`, "err"); break; }
            s.cwd = target.id;
            break;
          }
          case "mkdir": {
            if (!arg) { print("Uso: mkdir <nome>", "err"); break; }
            const n = await fs.mkdir(s.cwd, arg);
            print(`Pasta criada: ${n.name}`);
            break;
          }
          case "touch": {
            if (!arg) { print("Uso: touch <arquivo>", "err"); break; }
            const n = await fs.writeFile(s.cwd, arg, "", { overwrite: true });
            print(`Arquivo: ${n.name}`);
            break;
          }
          case "cat": {
            const n = resolve(arg);
            if (!n || n.type !== "file") { print(`cat: arquivo não encontrado: ${arg}`, "err"); break; }
            print(await fs.readText(n.id));
            break;
          }
          case "rm": {
            if (!arg) { print("Uso: rm <caminho>", "err"); break; }
            const n = resolve(arg);
            if (!n) { print(`rm: não encontrado: ${arg}`, "err"); break; }
            await fs.trash(n.id);
            print(`Movido para a Lixeira: ${n.name}`);
            break;
          }
          case "mv": {
            const [src, dst] = parts;
            const n = resolve(src);
            const target = dst?.endsWith("/") ? resolve(dst) : (resolve(dst)?.type === "folder" ? resolve(dst) : resolve(dst?.includes("/") ? dst.substring(0, dst.lastIndexOf("/")) : "."));
            if (!n || !target) { print("Uso: mv <origem> <destino>", "err"); break; }
            await fs.move(n.id, target.id);
            if (dst && !dst.endsWith("/") && fs.resolve(dst)?.type !== "folder") await fs.rename(n.id, dst.split("/").pop());
            print(`Movido: ${n.name} → ${fs.path(target.id)}`);
            break;
          }
          case "cp": {
            const [src, dst] = parts;
            const n = resolve(src);
            const target = dst ? (resolve(dst)?.type === "folder" ? resolve(dst) : resolve(s.cwd)) : fs.get(s.cwd);
            if (!n || !target) { print("Uso: cp <origem> <pasta>", "err"); break; }
            const copy = await fs.copy(n.id, target.id);
            print(`Copiado: ${copy.name}`);
            break;
          }
          case "tree": {
            const walk = (id, pre) => {
              const items = fs.list(id);
              items.forEach((n, i) => {
                print(`${pre}${i === items.length - 1 ? "└── " : "├── "}${n.name}`);
                if (n.type === "folder") walk(n.id, pre + (i === items.length - 1 ? "    " : "│   "));
              });
            };
            print(fs.path(s.cwd) || "/");
            walk(s.cwd, "");
            break;
          }
          case "open": {
            const n = resolve(arg);
            if (!n) { print("Arquivo não encontrado", "err"); break; }
            ctx.notify(`Abrir "${n.name}" pelo Explorador`, "info");
            break;
          }
          case "echo": print(arg); break;
          case "date": print(new Date().toLocaleString("pt-BR")); break;
          case "whoami": print("windroid\\usuario"); break;
          case "ver": print("WinDroid Terminal 5.0"); break;
          default: print(`${cmd}: comando não reconhecido. Digite 'help'.`, "err");
        }
      } catch (err) {
        print(err.message, "err");
      }
    }

    render();
    return { close() { alive = false; } };
  },
  close() {}
};
