import { useEffect, useState } from "react";
import { BatteryCharging, HardDrive, MemoryStick, Wifi } from "lucide-react";
import { formatBytes, getSystemStatus, type SystemPanel } from "../runtime/SystemBridge";
import type { SystemStatus } from "../types";

const DAYS = ["D", "S", "T", "Q", "Q", "S", "S"];

function CalendarWidget() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length: days }, (_, i) => i + 1)
  ];
  return (
    <div className="desktop-widget">
      <div className="desktop-widget-title">
        {now.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
      </div>
      <div className="widget-cal-grid">
        {DAYS.map((d, i) => <span key={i} className="widget-cal-head">{d}</span>)}
        {cells.map((d, i) => (
          <span key={i} className={d === now.getDate() ? "widget-cal-today" : ""}>{d ?? ""}</span>
        ))}
      </div>
    </div>
  );
}

export function DesktopWidgets({
  notes,
  onNotesChange,
  onOpenPanel
}: {
  notes: string;
  onNotesChange: (text: string) => void;
  onOpenPanel: (panel: SystemPanel) => void;
}) {
  const [now, setNow] = useState(() => new Date());
  const [status, setStatus] = useState<SystemStatus | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 10000);
    void getSystemStatus().then(setStatus);
    const s = window.setInterval(() => void getSystemStatus().then(setStatus), 15000);
    return () => {
      window.clearInterval(t);
      window.clearInterval(s);
    };
  }, []);

  const memPct = status?.memTotal ? Math.round(((status.memTotal - status.memAvailable) / status.memTotal) * 100) : 0;
  const storagePct = status?.storageTotal ? Math.round(((status.storageTotal - status.storageFree) / status.storageTotal) * 100) : 0;

  return (
    <div className="desktop-widgets">
      <div className="desktop-widget">
        <div className="widget-clock">
          {now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
        </div>
        <div className="widget-date">
          {now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
        </div>
      </div>

      <CalendarWidget />

      <div className="desktop-widget">
        <div className="desktop-widget-title">Sistema</div>
        <div className="widget-stat">
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
            {status?.charging ? <BatteryCharging size={13} /> : <MemoryStick size={13} />} Bateria
          </span>
          <span>{status && status.battery >= 0 ? `${status.battery}%` : "—"}</span>
        </div>
        <div className="widget-stat">
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}><Wifi size={13} /> Rede</span>
          <span style={{ cursor: "pointer" }} onClick={() => onOpenPanel("wifi")}>{status?.wifi ? "Wi-Fi" : "Dados"}</span>
        </div>
        <div className="widget-stat">
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}><MemoryStick size={13} /> RAM</span>
          <span>{memPct}%</span>
        </div>
        <div className="widget-bar"><div style={{ width: `${memPct}%` }} /></div>
        <div className="widget-stat" style={{ marginTop: 5 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}><HardDrive size={13} /> Disco</span>
          <span>{formatBytes(status?.storageFree ?? 0)} livre</span>
        </div>
        <div className="widget-bar"><div style={{ width: `${storagePct}%` }} /></div>
      </div>

      <div className="desktop-widget">
        <div className="desktop-widget-title">Notas rápidas</div>
        <textarea
          className="widget-note"
          value={notes}
          placeholder="Escreva uma nota..."
          onChange={(e) => onNotesChange(e.target.value)}
        />
      </div>
    </div>
  );
}
