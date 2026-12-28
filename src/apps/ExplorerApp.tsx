import { useCallback, useEffect, useState } from "react";
import { ArrowUp, FolderPlus, RefreshCw } from "lucide-react";
import { FileIcon } from "../components/Icons";
import {
  basename,
  dirname,
  joinPath,
  normalizePath,
  toWindowsPath,
  WinStorage
} from "../runtime/Storage";
import type { FileEntry } from "../types";

const QUICK = [
  { label: "Área de Trabalho", path: "/Área de Trabalho" },
  { label: "Documentos", path: "/Documentos" },
  { label: "Downloads", path: "/Downloads" },
  { label: "Jogos", path: "/Jogos" },
  { label: "Pictures (Fotos)", path: "/Pictures" },
  { label: "Este Computador", path: "/" }
];

export function ExplorerApp({
  initialPath = "/",
  onOpenText,
  onLaunchExe,
  onOpenGallery,
  onOpenMedia
}: {
  initialPath?: string;
  onOpenText: (path: string) => void;
  onLaunchExe: (path: string) => void;
  onOpenGallery?: () => void;
  onOpenMedia?: () => void;
}) {
  const [path, setPath] = useState(() => normalizePath(initialPath));
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    const list = await WinStorage.list(path);
    setEntries(list);
    setSelected(null);
  }, [path]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const openEntry = (entry: FileEntry) => {
    if (entry.type === "folder") {
      setPath(entry.path);
      setMessage("");
      return;
    }
    if (entry.ext === "exe" || entry.ext === "bat") {
      onLaunchExe(entry.path);
    } else if (
      ["txt", "ini", "log", "md", "json", "bat", "cmd"].includes(entry.ext ?? "")
    ) {
      onOpenText(entry.path);
    } else if (["jpg", "jpeg", "png", "gif", "webp", "bmp"].includes(entry.ext ?? "")) {
      onOpenGallery?.() ?? setMessage("Abra a Galeria para ver esta imagem.");
    } else if (["mp3", "ogg", "wav", "m4a", "flac", "aac"].includes(entry.ext ?? "")) {
      onOpenMedia?.() ?? setMessage("Abra o Reprodutor de Mídia para ouvir este áudio.");
    } else {
      setMessage(`Sem aplicativo associado para .${entry.ext ?? "?"}`);
    }
  };

  const createFolder = async () => {
    const name = window.prompt("Nome da nova pasta:");
    if (!name) return;
    try {
      await WinStorage.mkdir(joinPath(path, name));
      await refresh();
    } catch (err) {
      setMessage(String(err));
    }
  };

  return (
    <div className="app-root">
      <div className="app-toolbar">
        <button
          className="win-btn"
          disabled={path === "/"}
          onClick={() => setPath(dirname(path))}
          title="Subir um nível"
        >
          <ArrowUp size={14} />
        </button>
        <button className="win-btn" onClick={() => void createFolder()} title="Nova pasta">
          <FolderPlus size={14} /> Nova pasta
        </button>
        <button className="win-btn" onClick={() => void refresh()} title="Atualizar">
          <RefreshCw size={14} />
        </button>
        <input
          className="win-input"
          style={{ flex: 1, minWidth: 100 }}
          value={toWindowsPath(path)}
          readOnly
        />
        {selected && (
          <button
            className="win-btn accent"
            onClick={() => {
              const entry = entries.find((e) => e.name === selected);
              if (entry) openEntry(entry);
            }}
          >
            Abrir
          </button>
        )}
      </div>

      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        <div className="explorer-sidebar">
          {QUICK.map((q) => (
            <button
              key={q.path}
              className={`explorer-side-item ${path === q.path ? "active" : ""}`}
              onClick={() => setPath(q.path)}
            >
              <span style={{ fontSize: 14 }}>{q.path === "/" ? "💻" : "📁"}</span>
              <span>{q.label}</span>
            </button>
          ))}
        </div>

        <div className="explorer-content">
          {entries.length === 0 && (
            <div className="empty-hint">Esta pasta está vazia.</div>
          )}
          <div className="file-grid">
            {entries.map((entry) => (
              <button
                key={entry.path}
                className={`file-tile ${selected === entry.name ? "selected" : ""}`}
                onClick={() => {
                  if (entry.type === "folder") openEntry(entry);
                  else setSelected(entry.name);
                }}
                onDoubleClick={() => openEntry(entry)}
              >
                <FileIcon isFolder={entry.type === "folder"} ext={entry.ext} />
                <span>{entry.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="app-statusbar">
        <span>{entries.length} item(ns)</span>
        {selected && <span>Selecionado: {basename(selected)}</span>}
        {message && <span style={{ marginLeft: "auto", color: "#b00020" }}>{message}</span>}
      </div>
    </div>
  );
}
