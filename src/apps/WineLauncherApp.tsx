import { useCallback, useEffect, useState } from "react";
import { Play, RefreshCw, Download } from "lucide-react";
import { FileIcon } from "../components/Icons";
import { getRuntimeInfo, launchExe, WineBridge } from "../runtime/WineBridge";
import { WinStorage } from "../runtime/Storage";
import type { FileEntry, RuntimeInfo } from "../types";

export function WineLauncherApp({
  onOpenSettings
}: {
  onOpenSettings: () => void;
}) {
  const [runtime, setRuntime] = useState<RuntimeInfo | null>(null);
  const [exes, setExes] = useState<FileEntry[]>([]);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    setRuntime(await getRuntimeInfo());
    setExes(await WinStorage.findExecutables("/", 3));
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const launch = async (path: string) => {
    setMessage(`Iniciando ${path}...`);
    const result = await launchExe(path);
    setMessage(result.message);
  };

  return (
    <div className="app-root">
      <div className="app-toolbar">
        <button className="win-btn" onClick={() => void refresh()}>
          <RefreshCw size={14} /> Verificar
        </button>
        <button className="win-btn" onClick={onOpenSettings}>
          Configurar ponte
        </button>
        <button
          className="win-btn accent"
          onClick={() => void WineBridge.openRuntimeInstaller()}
        >
          <Download size={14} /> Instalar runtime
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
        <div className="settings-row">
          <span className="settings-label" style={{ margin: 0 }}>
            Wine + Box64
          </span>
          {runtime && (
            <span className={`badge ${runtime.available ? "ok" : "warn"}`}>
              {runtime.available ? "Runtime detectado" : "Runtime não instalado"}
            </span>
          )}
        </div>

        <div className="info-box" style={{ marginTop: 8 }}>
          {runtime?.details ?? "Verificando runtime..."}
        </div>

        <h3 style={{ fontSize: 13, fontWeight: 600, margin: "18px 0 6px" }}>
          Executáveis encontrados ({exes.length})
        </h3>
        {exes.length === 0 ? (
          <div className="empty-hint">
            Nenhum .exe encontrado nas pastas do WinDroid.<br />
            Copie arquivos Windows para <strong>C:\Jogos</strong> ou <strong>C:\Downloads</strong>.
          </div>
        ) : (
          <div className="exe-list">
            {exes.map((exe, i) => (
              <div className="exe-row" key={`${exe.path}-${i}`}>
                <FileIcon isFolder={false} ext={exe.ext} />
                <div className="exe-row-name">
                  <div>{exe.name}</div>
                  <div className="exe-row-path">{exe.path}</div>
                </div>
                <button className="win-btn accent" onClick={() => void launch(exe.path)}>
                  <Play size={13} /> Abrir
                </button>
              </div>
            ))}
          </div>
        )}

        {message && (
          <div className="info-box" style={{ marginTop: 14, background: "#fff4ce", borderLeftColor: "#ffb900" }}>
            {message}
          </div>
        )}

        <p style={{ fontSize: 11, color: "#777", lineHeight: 1.5, marginTop: 16 }}>
          Dica: arquivos .exe de demonstração no modo navegador não executam nada.
          No Android, a ponte WineBridge envia o arquivo ao runtime configurado.
        </p>
      </div>
    </div>
  );
}
