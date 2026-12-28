import { useCallback, useEffect, useState } from "react";
import { Cpu, HardDrive, MemoryStick, RefreshCw, X } from "lucide-react";
import { formatBytes, getSystemStatus, SystemBridge } from "../runtime/SystemBridge";
import type { SystemStatus, WindowState } from "../types";

export function TaskManagerApp({
  windows,
  onCloseWindow,
  onMessage
}: {
  windows: WindowState[];
  onCloseWindow: (id: string) => void;
  onMessage: (t: string) => void;
}) {
  const [tab, setTab] = useState<"processos" | "desempenho">("processos");
  const [status, setStatus] = useState<SystemStatus | null>(null);

  const refresh = useCallback(async () => {
    setStatus(await getSystemStatus());
  }, []);

  useEffect(() => {
    void refresh();
    const t = window.setInterval(() => void refresh(), 4000);
    return () => window.clearInterval(t);
  }, [refresh]);

  const memUsed = status ? Math.max(0, status.memTotal - status.memAvailable) : 0;
  const storageUsed = status ? Math.max(0, status.storageTotal - status.storageFree) : 0;

  return (
    <div className="app-root" style={{ display: "flex", flexDirection: "column" }}>
      <div className="app-toolbar">
        <button className={`win-btn ${tab === "processos" ? "accent" : ""}`} onClick={() => setTab("processos")}>
          Processos
        </button>
        <button className={`win-btn ${tab === "desempenho" ? "accent" : ""}`} onClick={() => setTab("desempenho")}>
          Desempenho
        </button>
        <button className="win-btn" style={{ marginLeft: "auto" }} onClick={() => void refresh()}>
          <RefreshCw size={14} /> Atualizar
        </button>
      </div>

      {tab === "processos" ? (
        <div style={{ flex: 1, overflowY: "auto", padding: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.7, marginBottom: 6 }}>
            JANELAS DO WINDROID ({windows.length})
          </div>
          {windows.length === 0 ? (
            <div style={{ fontSize: 12, opacity: 0.6, padding: 8 }}>Nenhuma janela aberta.</div>
          ) : (
            windows.map((w) => (
              <div key={w.id} className="exe-row" style={{ alignItems: "center" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="exe-row-name">{w.title}</div>
                  <div className="exe-row-path">
                    {w.minimized ? "Minimizada" : w.maximized ? "Maximizada" : w.snap ? `Encaixada (${w.snap})` : "Janela"}
                  </div>
                </div>
                <button
                  className="win-btn"
                  title="Encerrar tarefa"
                  onClick={() => {
                    onCloseWindow(w.id);
                    onMessage(`${w.title} encerrado.`);
                  }}
                >
                  <X size={14} /> Encerrar
                </button>
              </div>
            ))
          )}

          <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.7, margin: "14px 0 6px" }}>
            APLICATIVOS ANDROID EM EXECUÇÃO ({status?.runningApps.length ?? 0})
          </div>
          {(status?.runningApps ?? []).map((app) => (
            <div key={app.package} className="exe-row" style={{ alignItems: "center" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="exe-row-name">{app.name}</div>
                <div className="exe-row-path">{app.package} · {app.memoryMb} MB</div>
              </div>
              <button
                className="win-btn"
                onClick={() => {
                  void SystemBridge.killApp({ package: app.package }).then(() => {
                    onMessage(`${app.name} encerrado.`);
                    void refresh();
                  }).catch(() => onMessage("Sem permissão para encerrar este app."));
                }}
              >
                Encerrar
              </button>
            </div>
          ))}
          {status && status.runningApps.length === 0 && (
            <div style={{ fontSize: 12, opacity: 0.6, padding: 8 }}>
              Lista de processos do Android indisponível neste dispositivo.
            </div>
          )}
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
          <div className="info-box" style={{ marginBottom: 12 }}>
            Dados reais do dispositivo (atualizados a cada 4 segundos).
          </div>
          <div style={{ display: "grid", gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <MemoryStick size={15} color="var(--accent)" /> Memória (RAM)
              </div>
              <div style={{ fontSize: 11, opacity: 0.75 }}>
                {formatBytes(memUsed)} usado de {formatBytes(status?.memTotal ?? 0)} · {formatBytes(status?.memAvailable ?? 0)} livre
              </div>
              <div className="widget-bar" style={{ background: "var(--ui-surface-3)" }}>
                <div style={{ width: `${status?.memTotal ? Math.round((memUsed / status.memTotal) * 100) : 0}%` }} />
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <HardDrive size={15} color="var(--accent)" /> Armazenamento
              </div>
              <div style={{ fontSize: 11, opacity: 0.75 }}>
                {formatBytes(storageUsed)} usado de {formatBytes(status?.storageTotal ?? 0)} · {formatBytes(status?.storageFree ?? 0)} livre
              </div>
              <div className="widget-bar" style={{ background: "var(--ui-surface-3)" }}>
                <div style={{ width: `${status?.storageTotal ? Math.round((storageUsed / status.storageTotal) * 100) : 0}%` }} />
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <Cpu size={15} color="var(--accent)" /> Sistema
              </div>
              <div style={{ fontSize: 11, lineHeight: 1.9, opacity: 0.85 }}>
                <div>Bateria: {status && status.battery >= 0 ? `${status.battery}% ${status.charging ? "(carregando)" : ""}` : "—"}</div>
                <div>Wi-Fi: {status?.wifi ? "Conectado" : "Desconectado"}</div>
                <div>Bluetooth: {status?.bluetooth ? "Ligado" : "Desligado"}</div>
                <div>Brilho: {status?.brightness ?? "—"}%</div>
                <div>Processos Android listados: {status?.runningApps.length ?? 0}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
