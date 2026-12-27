import { useEffect, useState } from "react";
import { BatteryFull, Search, Volume2, Wifi } from "lucide-react";
import { PINNED_TASKBAR } from "../config/apps";
import type { AppId, WindowState } from "../types";
import { AppIcon, WindowsLogo } from "./Icons";

export function Taskbar({
  light,
  startOpen,
  windows,
  focusedId,
  onStart,
  onSearch,
  onTaskView,
  onLaunchApp,
  onFocusWindow,
  onClock
}: {
  light: boolean;
  startOpen: boolean;
  windows: WindowState[];
  focusedId: string | null;
  onStart: () => void;
  onSearch: () => void;
  onTaskView: () => void;
  onLaunchApp: (id: AppId) => void;
  onFocusWindow: (id: string) => void;
  onClock: () => void;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(t);
  }, []);

  const time = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const runningByApp = new Map<AppId, WindowState[]>();
  for (const w of windows) {
    runningByApp.set(w.appId, [...(runningByApp.get(w.appId) ?? []), w]);
  }

  const taskbarApps = [...PINNED_TASKBAR];
  for (const appId of runningByApp.keys()) {
    if (!taskbarApps.includes(appId)) taskbarApps.push(appId);
  }

  return (
    <div className={`taskbar ${light ? "light" : ""}`}>
      <button
        className={`taskbar-btn start ${startOpen ? "active" : ""}`}
        aria-label="Iniciar"
        onClick={onStart}
      >
        <WindowsLogo size={19} />
      </button>
      <button className="taskbar-btn" aria-label="Pesquisar" onClick={onSearch}>
        <Search size={19} />
      </button>
      <button className="taskbar-btn" aria-label="Modo de tarefas" onClick={onTaskView}>
        <span
          style={{
            width: 18,
            height: 14,
            border: `2px solid currentColor`,
            display: "flex",
            gap: 2,
            padding: 1
          }}
        >
          <span style={{ flex: 1, background: "currentColor" }} />
          <span style={{ flex: 1, background: "currentColor" }} />
        </span>
      </button>

      <div className="taskbar-apps">
        {taskbarApps.map((appId) => {
          const running = runningByApp.get(appId) ?? [];
          const focused = running.some((w) => w.id === focusedId);
          return (
            <button
              key={appId}
              className={`taskbar-app ${running.length ? "running" : ""} ${focused ? "focused" : ""}`}
              title={appId}
              onClick={() => {
                if (running.length) {
                  const target = running.find((w) => !w.minimized) ?? running[0];
                  onFocusWindow(target.id);
                } else {
                  onLaunchApp(appId);
                }
              }}
            >
              <AppIcon appId={appId} size={24} />
            </button>
          );
        })}
      </div>

      <div className="tray">
        <span title="Rede">
          <Wifi size={15} />
        </span>
        <span title="Volume">
          <Volume2 size={15} />
        </span>
        <span title="Bateria">
          <BatteryFull size={16} />
        </span>
        <button className="tray-clock" onClick={onClock} title={date}>
          <span>{time}</span>
          <span>{date}</span>
        </button>
      </div>
    </div>
  );
}
