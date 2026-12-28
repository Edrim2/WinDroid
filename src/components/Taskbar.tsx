import { useEffect, useState } from "react";
import { BatteryCharging, BatteryFull, BatteryLow, Search, Volume2, Wifi, WifiOff } from "lucide-react";
import { PINNED_TASKBAR } from "../config/apps";
import { getSystemStatus } from "../runtime/SystemBridge";
import type { AppId, SystemStatus, WindowState, WinDroidSettings } from "../types";
import { AppIcon, WindowsLogo } from "./Icons";

export function Taskbar({
  settings,
  startOpen,
  windows,
  focusedId,
  onStart,
  onSearch,
  onTaskView,
  onLaunchApp,
  onFocusWindow,
  onClock,
  onContext
}: {
  settings: WinDroidSettings;
  startOpen: boolean;
  windows: WindowState[];
  focusedId: string | null;
  onStart: () => void;
  onSearch: () => void;
  onTaskView: () => void;
  onLaunchApp: (id: AppId) => void;
  onFocusWindow: (id: string) => void;
  onClock: () => void;
  onContext: (x: number, y: number) => void;
}) {
  const [now, setNow] = useState(() => new Date());
  const [status, setStatus] = useState<SystemStatus | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15000);
    const s = window.setInterval(() => void getSystemStatus().then(setStatus), 20000);
    void getSystemStatus().then(setStatus);
    return () => {
      window.clearInterval(t);
      window.clearInterval(s);
    };
  }, []);

  const light = !settings.darkTaskbar;
  const time = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const runningByApp = new Map<AppId, WindowState[]>();
  for (const w of windows) runningByApp.set(w.appId, [...(runningByApp.get(w.appId) ?? []), w]);

  const taskbarApps = [...PINNED_TASKBAR];
  for (const appId of runningByApp.keys()) {
    if (!taskbarApps.includes(appId)) taskbarApps.push(appId);
  }

  const battery = status?.battery ?? -1;
  const BatteryIcon = status?.charging
    ? BatteryCharging
    : battery >= 0 && battery <= 15
      ? BatteryLow
      : BatteryFull;

  return (
    <div
      className={`taskbar ${light ? "light" : ""} ${settings.taskbarPosition === "top" ? "taskbar-top" : ""} ${settings.taskbarCompact ? "compact" : ""} ${settings.taskbarTransparent ? "transparent" : ""}`}
      onContextMenu={(e) => {
        e.preventDefault();
        onContext(e.clientX, e.clientY);
      }}
    >
      <button className={`taskbar-btn start ${startOpen ? "active" : ""}`} aria-label="Iniciar" onClick={onStart}>
        <WindowsLogo size={19} />
      </button>
      <button className="taskbar-btn" aria-label="Pesquisar" onClick={onSearch}>
        <Search size={19} />
      </button>
      <button className="taskbar-btn" aria-label="Modo de tarefas" onClick={onTaskView}>
        <span style={{ width: 18, height: 14, border: "2px solid currentColor", display: "flex", gap: 2, padding: 1 }}>
          <span style={{ flex: 1, background: "currentColor" }} />
          <span style={{ flex: 1, background: "currentColor" }} />
        </span>
      </button>

      <div className={`taskbar-apps ${settings.taskbarAlign === "center" ? "centered" : ""}`}>
        {taskbarApps.map((appId) => {
          const running = runningByApp.get(appId) ?? [];
          const focused = running.some((w) => w.id === focusedId);
          return (
            <button
              key={appId}
              className={`taskbar-app ${running.length ? "running" : ""} ${focused ? "focused" : ""}`}
              title={appId}
              onClick={() => {
                if (running.length) onFocusWindow((running.find((w) => !w.minimized) ?? running[0]).id);
                else onLaunchApp(appId);
              }}
            >
              <AppIcon appId={appId} size={24} />
            </button>
          );
        })}
      </div>

      <div className="tray">
        <span title={status?.wifi ? "Wi-Fi conectado" : "Sem Wi-Fi"}>
          {status?.wifi === false ? <WifiOff size={15} /> : <Wifi size={15} />}
        </span>
        <span title="Volume"><Volume2 size={15} /></span>
        <span title={battery >= 0 ? `Bateria ${battery}%` : "Bateria"}>
          <BatteryIcon size={16} />
        </span>
        <button className="tray-clock" onClick={onClock} title={date}>
          <span>{time}</span>
          <span>{date}</span>
        </button>
      </div>
    </div>
  );
}
