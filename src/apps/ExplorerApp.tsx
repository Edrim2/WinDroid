import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Wallpaper
} from "lucide-react";
import { FileIcon } from "../components/Icons";
import {
  basename,
  dirname,
  isExternalPath,
  joinPath,
  toWindowsPath,
  WinStorage
} from "../runtime/Storage";
import { WineBridge } from "../runtime/WineBridge";
import type { FileEntry } from "../types";

const QUICK = [
  { label: "Área de Trabalho", path: "/Área de Trabalho" },
  { label: "Documentos", path: "/Documentos" },
  { label: "Downloads", path: "/Downloads" },
  { label: "Jogos", path: "/Jogos" },
  { label: "Pictures", path: "/Pictures" },
  { label: "Este Computador", path: "/" }
];

const IMAGE_EXTS = ["jpg", "jpeg", "png", "gif", "webp", "bmp"];
const AUDIO_EXTS = ["mp3", "ogg", "wav", "m4a", "flac", "aac"];

export function ExplorerApp({
  initialPath = "/",
  onOpenText,
  onLaunchExe,
  onOpenGallery,
  onOpenMedia,
  onSetWallpaper,
  onMessage
}: {
  initialPath?: string;
  onOpenText: (path: string) => void;
  onLaunchExe: (path: string) => void;
  onOpenGallery?: () => void;
  onOpenMedia?: () => void;
  onSetWallpaper?: (path: string, name: string) => void;
  onMessage?: (text: string) => void;
}) {
  const [history, setHistory] = useState<string[]>([initialPath]);
  const [hIndex, setHIndex] = useState(0);
  const path = history[hIndex] ?? "/";
  const [address, setAddress] = useState(toWindowsPath(initialPath));
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setEntries(await WinStorage.list(path));
    setSelected(null);
    setPreview(null);
  }, [path]);

  useEffect(() => {
    setAddress(toWindowsPath(path));
    void refresh();
  }, [path, refresh]);

  const go = (next: string) => {
    let p = next.trim().replace(/^D:/i, "/sdcard").replace(/^C:/i, "").replace(/\\/g, "/");
    if (!p.startsWith("/")) p = `/${p}`;
    const sliced = history.slice(0, hIndex + 1);
    setHistory([...sliced, p]);
    setHIndex(sliced.length);
    setMessage("");
  };

  const back = () => {
    if (hIndex > 0) setHIndex((i) => i - 1);
  };
  const forward = () => {
    if (hIndex < history.length - 1) setHIndex((i) => i + 1);
  };

  const openEntry = (entry: FileEntry) => {
    if (entry.type === "folder") {
      go(entry.path);
      return;
    }
    const ext = entry.ext ?? "";
    if (ext === "exe" || ext === "bat") onLaunchExe(entry.path);
    else if (["txt", "ini", "log", "md", "json", "cmd"].includes(ext)) onOpenText(entry.path);
    else if (IMAGE_EXTS.includes(ext)) void showPreview(entry.path);
    else if (AUDIO_EXTS.includes(ext)) {
      onOpenMedia?.() ?? setMessage("Abra o Reprodutor de Mídia para ouvir este áudio.");
    } else {
      setMessage(`Sem aplicativo associado para .${ext || "?"}`);
    }
  };

  const showPreview = async (filePath: string) => {
    const url = await WinStorage.readImageDataUrl(filePath);
    setPreview(url);
    setSelected(basename(filePath));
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

  const deleteSelected = async () => {
    if (!selected) return;
    const full = joinPath(path, selected);
    if (!window.confirm(`Excluir "${selected}"?`)) return;
    try {
      await WinStorage.delete(full);
      setPreview(null);
      await refresh();
      onMessage?.(`${selected} excluído.`);
    } catch {
      setMessage("Sem permissão para excluir este arquivo.");
    }
  };

  const setAsWallpaper = async () => {
    if (!selected) return;
    const full = joinPath(path, selected);
    try {
      if (onSetWallpaper) {
        onSetWallpaper(full, selected);
        onMessage?.("Papel de parede aplicado em qualidade original!");
      }
    } catch {
      setMessage("Não foi possível usar esta imagem como papel de parede.");
    }
  };

  const requestAccess = async () => {
    try {
      await WineBridge.requestStorageAccess();
      onMessage?.("Permissão de arquivos solicitada. Tente navegar novamente.");
      await refresh();
    } catch {
      setMessage("Não foi possível solicitar permissão.");
    }
  };

  const isExternal = isExternalPath(path);
  const selectedExt = selected ? selected.split(".").pop()?.toLowerCase() ?? "" : "";

  return (
    <div className="app-root">
      <div className="app-toolbar">
        <button className="win-btn" disabled={hIndex === 0} onClick={back} title="Voltar">
          <ArrowLeft size={14} />
        </button>
        <button className="win-btn" disabled={hIndex >= history.length - 1} onClick={forward} title="Avançar">
          <ArrowRight size={14} />
        </button>
        <button className="win-btn" disabled={path === "/"} onClick={() => go(dirname(path))} title="Subir um nível">
          <ArrowUp size={14} />
        </button>
        <button className="win-btn" onClick={() => void createFolder()} title="Nova pasta" disabled={isExternal}>
          <FolderPlus size={14} /> Nova pasta
        </button>
        <button className="win-btn" onClick={() => void refresh()} title="Atualizar">
          <RefreshCw size={14} />
        </button>
        <form
          style={{ flex: 1, minWidth: 100, display: "flex" }}
          onSubmit={(e) => {
            e.preventDefault();
            go(address);
          }}
        >
          <input className="win-input" style={{ flex: 1 }} value={address} onChange={(e) => setAddress(e.target.value)} />
        </form>
        {selected && (
          <>
            {IMAGE_EXTS.includes(selectedExt) && onSetWallpaper && (
              <button className="win-btn" onClick={() => void setAsWallpaper()} title="Definir como papel de parede">
                <Wallpaper size={14} /> Papel de parede
              </button>
            )}
            <button className="win-btn accent" onClick={() => {
              const entry = entries.find((e) => e.name === selected);
              if (entry) openEntry(entry);
            }}>
              Abrir
            </button>
            {!isExternal && (
              <button className="win-btn" onClick={() => void deleteSelected()} title="Excluir">
                <Trash2 size={14} />
              </button>
            )}
          </>
        )}
      </div>

      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        <div className="explorer-sidebar">
          {QUICK.map((q) => (
            <button key={q.path} className={`explorer-side-item ${path === q.path ? "active" : ""}`} onClick={() => go(q.path)}>
              <span style={{ fontSize: 14 }}>{q.path === "/" ? "💻" : "📁"}</span>
              <span>{q.label}</span>
            </button>
          ))}
          <div style={{ height: 1, background: "var(--ui-border)", margin: "6px 4px" }} />
          <button
            className={`explorer-side-item ${path === "/sdcard" ? "active" : ""}`}
            onClick={() => go("/sdcard")}
          >
            <HardDrive size={15} /> <span>Este Dispositivo</span>
          </button>
          {WinStorage.externalRoots().map((r) => (
            <button
              key={r.path}
              className={`explorer-side-item ${path === r.path ? "active" : ""}`}
              onClick={() => go(r.path)}
            >
              <ImageIcon size={14} /> <span>{r.name}</span>
            </button>
          ))}
          <div style={{ marginTop: "auto", padding: 6 }}>
            <button className="win-btn" style={{ width: "100%", fontSize: 10 }} onClick={() => void requestAccess()}>
              <ShieldCheck size={13} /> Permitir arquivos
            </button>
          </div>
        </div>

        <div className="explorer-content" style={{ position: "relative" }}>
          {isExternal && entries.length === 0 && (
            <div style={{ padding: "8px 12px", fontSize: 11, opacity: 0.75, borderBottom: "1px solid var(--ui-border)" }}>
              Sem acesso a esta pasta do celular? Toque em <strong>Permitir arquivos</strong> na barra lateral e
              habilite “Gerenciar todos os arquivos” para o WinDroid.
            </div>
          )}
          {entries.length === 0 && !isExternal ? (
            <div className="empty-hint">Esta pasta está vazia.</div>
          ) : (
            <div className="file-grid">
              {entries.map((entry) => (
                <button
                  key={entry.path}
                  className={`file-tile ${selected === entry.name ? "selected" : ""}`}
                  onClick={() => {
                    if (entry.type === "folder") openEntry(entry);
                    else {
                      setSelected(entry.name);
                      if (IMAGE_EXTS.includes(entry.ext ?? "")) void showPreview(entry.path);
                    }
                  }}
                  onDoubleClick={() => openEntry(entry)}
                >
                  <FileIcon isFolder={entry.type === "folder"} ext={entry.ext} />
                  <span>{entry.name}</span>
                </button>
              ))}
            </div>
          )}
          {preview && (
            <div
              style={{
                position: "absolute",
                right: 8,
                top: 8,
                width: "min(210px, 45%)",
                maxHeight: "70%",
                background: "var(--ui-surface)",
                border: "1px solid var(--ui-border)",
                boxShadow: "var(--ui-shadow)",
                padding: 6,
                display: "flex",
                flexDirection: "column",
                gap: 6,
                zIndex: 5
              }}
            >
              <img src={preview} alt={selected ?? ""} style={{ maxWidth: "100%", maxHeight: 190, objectFit: "contain" }} />
              <span style={{ fontSize: 10, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {selected}
              </span>
              {onOpenGallery && (
                <button className="win-btn" style={{ fontSize: 10 }} onClick={onOpenGallery}>
                  Abrir na Galeria
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="app-statusbar">
        <span>{entries.length} item{entries.length === 1 ? "" : "s"}</span>
        {message && <span style={{ marginLeft: 12, color: "#e81123" }}>{message}</span>}
        {isExternal && <span style={{ marginLeft: "auto" }}>Armazenamento do celular</span>}
      </div>
    </div>
  );
}
