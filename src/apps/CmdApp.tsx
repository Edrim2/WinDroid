import { useEffect, useRef, useState } from "react";
import { APP_ORDER, APP_REGISTRY } from "../config/apps";
import { getRuntimeInfo, launchExe } from "../runtime/WineBridge";
import {
  dirname,
  joinPath,
  normalizePath,
  toWindowsPath,
  WinStorage
} from "../runtime/Storage";
import type { AppId } from "../types";

interface Line {
  kind: "input" | "output" | "error";
  text: string;
}

export function CmdApp({
  onOpenApp,
  onClose
}: {
  onOpenApp: (id: AppId) => void;
  onClose: () => void;
}) {
  const [cwd, setCwd] = useState("/");
  const [input, setInput] = useState("");
  const [lines, setLines] = useState<Line[]>([
    { kind: "output", text: "Microsoft Windows [Versão 10.0.19044.1288]" },
    { kind: "output", text: "(c) Microsoft Corporation. Todos os direitos reservados." },
    { kind: "output", text: "WinDroid Command Prompt — shell compatível" },
    { kind: "output", text: "Digite 'help' para ver os comandos disponíveis." },
    { kind: "output", text: "" }
  ]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [lines]);

  const append = (...items: Line[]) => setLines((prev) => [...prev, ...items]);

  const run = async (raw: string) => {
    const prompt = `${toWindowsPath(cwd)}>`;
    const trimmed = raw.trim();
    append({ kind: "input", text: `${prompt} ${raw}` });
    if (!trimmed) return;

    const [cmdRaw, ...rest] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = rest.join(" ");

    switch (cmd) {
      case "help":
        append(
          { kind: "output", text: "Comandos disponíveis:" },
          { kind: "output", text: "  help              lista comandos" },
          { kind: "output", text: "  dir [caminho]     lista arquivos" },
          { kind: "output", text: "  cd <caminho>      muda de pasta (.. para subir)" },
          { kind: "output", text: "  type <arquivo>    exibe conteúdo de texto" },
          { kind: "output", text: "  echo <texto>      imprime texto" },
          { kind: "output", text: "  start <app>       abre app (explorer, notepad, wine, settings...)" },
          { kind: "output", text: "  wine <arquivo.exe> lança .exe via runtime Wine/Box64" },
          { kind: "output", text: "  ver / whoami / systeminfo / ipconfig / date / time / cls / exit" }
        );
        break;
      case "cls":
        setLines([]);
        break;
      case "ver":
        append({ kind: "output", text: "Microsoft Windows [Versão 10.0.19044.1288] (WinDroid LTSC Shell)" });
        break;
      case "whoami":
        append({ kind: "output", text: "windroid\\usuario" });
        break;
      case "echo":
        append({ kind: "output", text: arg });
        break;
      case "date":
        append({ kind: "output", text: new Date().toLocaleDateString("pt-BR") });
        break;
      case "time":
        append({ kind: "output", text: new Date().toLocaleTimeString("pt-BR") });
        break;
      case "systeminfo":
        append(
          { kind: "output", text: "Nome do host:             WINDROID" },
          { kind: "output", text: "Nome do sistema:          Windows 10 Enterprise LTSC (interface)" },
          { kind: "output", text: "Versão do sistema:        10.0.19044.1288" },
          { kind: "output", text: "Arquitetura:              ARM64 (Android)" },
          { kind: "output", text: "Shell:                    WinDroid 0.1.0" },
          { kind: "output", text: "Runtime Win32:            Wine + Box64 (externo / opcional)" }
        );
        break;
      case "ipconfig":
        append(
          { kind: "output", text: "Configuração IP do Windows (simulada)" },
          { kind: "output", text: "  Conexão local:   WLAN" },
          { kind: "output", text: "  IPv4:            127.0.0.1" },
          { kind: "output", text: "  Gateway:         —" }
        );
        break;
      case "dir": {
        const dir = arg ? normalizePath(arg) : cwd;
        const files = await WinStorage.list(dir);
        append(
          { kind: "output", text: ` Diretório de ${toWindowsPath(dir)}` },
          { kind: "output", text: "" },
          ...files.map((f) => ({
            kind: "output" as const,
            text: `${new Date().toLocaleDateString("pt-BR")}  ${f.type === "folder" ? "<DIR> " : String(f.size ?? 0).padStart(8)}  ${f.name}`
          })),
          { kind: "output", text: `  ${files.filter((f) => f.type === "file").length} arquivo(s), ${files.filter((f) => f.type === "folder").length} diretório(s)` }
        );
        break;
      }
      case "cd": {
        if (!arg || arg === "/") {
          setCwd("/");
          break;
        }
        const next = arg === ".." ? dirname(cwd) : normalizePath(arg.startsWith("/") ? arg : joinPath(cwd, arg));
        const entries = await WinStorage.list(next);
        // Pasta inexistente retorna lista vazia; verifica se é filha do pai ou raiz
        const parentEntries = await WinStorage.list(dirname(next));
        const exists = next === "/" || parentEntries.some((e) => e.path === next && e.type === "folder");
        if (!exists && entries.length === 0) {
          append({ kind: "error", text: `O sistema não pode encontrar o caminho especificado: ${toWindowsPath(next)}` });
        } else {
          setCwd(next);
        }
        break;
      }
      case "type": {
        if (!arg) {
          append({ kind: "error", text: "Uso: type <arquivo>" });
          break;
        }
        const target = normalizePath(arg.startsWith("/") ? arg : joinPath(cwd, arg));
        try {
          const content = await WinStorage.readText(target);
          append({ kind: "output", text: content || "(arquivo vazio)" });
        } catch (err) {
          append({ kind: "error", text: String(err) });
        }
        break;
      }
      case "start": {
        const key = arg.toLowerCase() as AppId;
        if (APP_ORDER.includes(key)) {
          onOpenApp(key);
          append({ kind: "output", text: `Iniciando ${APP_REGISTRY[key].name}...` });
        } else {
          append({ kind: "error", text: `Aplicativo desconhecido: ${arg || "(vazio)"}` });
        }
        break;
      }
      case "wine": {
        if (!arg) {
          const info = await getRuntimeInfo();
          append(
            { kind: "output", text: `Runtime: ${info.version}` },
            { kind: "output", text: info.details }
          );
          break;
        }
        const target = normalizePath(arg.startsWith("/") ? arg : joinPath(cwd, arg));
        const result = await launchExe(target);
        append({ kind: result.launched ? "output" : "error", text: result.message });
        break;
      }
      case "winlator":
        onOpenApp("wine");
        append({ kind: "output", text: "Abrindo WinDroid Runtime (Wine)..." });
        break;
      case "exit":
        onClose();
        break;
      default:
        append({
          kind: "error",
          text: `'${cmdRaw}' não é reconhecido como um comando interno ou externo. Digite 'help'.`
        });
    }
    append({ kind: "output", text: "" });
  };

  return (
    <div className="app-root" style={{ background: "#0c0c0c" }}>
      <div className="cmd-screen" onClick={() => document.getElementById("cmd-input")?.focus()}>
        {lines.map((line, i) => (
          <div
            key={i}
            style={{ color: line.kind === "error" ? "#ff7373" : line.kind === "input" ? "#fff" : "#cccccc" }}
          >
            {line.text}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div className="cmd-input-row">
        <span>{toWindowsPath(cwd)}&gt;</span>
        <input
          id="cmd-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              const value = input;
              setInput("");
              void run(value);
            }
          }}
          autoComplete="off"
          spellCheck={false}
          aria-label="Comando"
        />
      </div>
    </div>
  );
}
