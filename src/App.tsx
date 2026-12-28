import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { CirclePower, Lock, RotateCcw, Wifi, Volume2 } from "lucide-react";
import { APP_REGISTRY } from "./config/apps";
import { AboutApp } from "./apps/AboutApp";
import { BrowserApp } from "./apps/BrowserApp";
import { CalculatorApp } from "./apps/CalculatorApp";
import { CmdApp } from "./apps/CmdApp";
import { ExplorerApp } from "./apps/ExplorerApp";
import { GalleryApp } from "./apps/GalleryApp";
import { MediaApp } from "./apps/MediaApp";
import { MinesweeperApp } from "./apps/MinesweeperApp";
import { NotepadApp } from "./apps/NotepadApp";
import { PaintApp } from "./apps/PaintApp";
import { SettingsApp } from "./apps/SettingsApp";
import { WineLauncherApp } from "./apps/WineLauncherApp";
import { BootScreen } from "./components/BootScreen";
import { ContextMenu, type MenuEntry } from "./components/ContextMenu";
import { AppIcon, WindowsLogo } from "./components/Icons";
import { StartMenu } from "./components/StartMenu";
import { Taskbar } from "./components/Taskbar";
import { WindowFrame } from "./components/WindowFrame";
import { App as CapacitorApp } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { Capacitor } from "@capacitor/core";
import { setBrowserSuspended } from "./runtime/BrowserBridge";
import { launchExe } from "./runtime/WineBridge";
import { useSettings } from "./runtime/useSettings";
import type { AppId, WindowState } from "./types";

type PowerState = "on" | "off" | "locked";

const DESKTOP_SHORTCUTS: { appId: AppId; label: string }[] = [
  { appId: "explorer", label: "Este Computador" },
  { appId: "browser", label: "Navegador" },
  { appId: "gallery", label: "Galeria" },
  { appId: "wine", label: "Wine / Box64" },
  { appId: "notepad", label: "Bloco de Notas" },
  { appId: "paint", label: "Paint" },
  { appId: "media", label: "Música / Mídia" },
  { appId: "minesweeper", label: "Campo Minado" },
  { appId: "calculator", label: "Calculadora" },
  { appId: "cmd", label: "Prompt de Comando" },
  { appId: "settings", label: "Configurações" }
];

export default function App() {
  const { settings, update, reset } = useSettings();
  const [booting, setBooting] = useState(() => settings.bootAnimation);
  const [power, setPower] = useState<PowerState>("on");
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [startOpen, setStartOpen] = useState(false);
  const [startFocus, setStartFocus] = useState(false);
  const [taskViewOpen, setTaskViewOpen] = useState(false);
  const [clockOpen, setClockOpen] = useState(false);
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; items: MenuEntry[] } | null>(null);
  const [toast, setToast] = useState("");
  const zRef = useRef(10);
  const idRef = useRef(1);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.style.setProperty("--accent", settings.accent);
  }, [settings.accent]);

  useEffect(() => {
    setBrowserSuspended(startOpen || taskViewOpen || clockOpen || Boolean(contextMenu));
  }, [startOpen, taskViewOpen, clockOpen, contextMenu]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    // NÃO sobrepor a status bar: o topo das janelas (arrastar/minimizar/maximizar/fechar)
    // precisa ficar abaixo da barra de status e da câmera para receber os toques.
    void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => undefined);
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
    void StatusBar.setBackgroundColor({ color: "#020a16" }).catch(() => undefined);
  }, []);

  const notify = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 4200);
  }, []);

  const focusWindow = useCallback((id: string) => {
    zRef.current += 1;
    const z = zRef.current;
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, z, minimized: false } : w)));
  }, []);

  const closeWindow = useCallback((id: string) => {
    setWindows((prev) => prev.filter((w) => w.id !== id));
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handle: { remove: () => Promise<void> } | null = null;
    void CapacitorApp.addListener("backButton", () => {
      if (startOpen) setStartOpen(false);
      else if (clockOpen) setClockOpen(false);
      else if (taskViewOpen) setTaskViewOpen(false);
      else if (contextMenu) setContextMenu(null);
      else {
        const top = [...windows].sort((a, b) => b.z - a.z)[0];
        if (top) closeWindow(top.id);
        else void CapacitorApp.exitApp();
      }
    }).then((h) => {
      handle = h;
    });
    return () => {
      void handle?.remove();
    };
  }, [startOpen, clockOpen, taskViewOpen, contextMenu, windows, closeWindow]);

  const openApp = useCallback(
    (appId: AppId, payload?: Record<string, unknown>) => {
      const def = APP_REGISTRY[appId];
      setStartOpen(false);
      setClockOpen(false);
      setTaskViewOpen(false);

      if (def.singleInstance) {
        const existing = windows.find((w) => w.appId === appId);
        if (existing) {
          zRef.current += 1;
          const z = zRef.current;
          setWindows((prev) =>
            prev.map((w) =>
              w.id === existing.id ? { ...w, z, minimized: false, payload: payload ?? w.payload } : w
            )
          );
          return;
        }
      }

      zRef.current += 1;
      const id = `win-${idRef.current++}`;
      const vw = window.innerWidth;
      const taskbar = 58;
      const maxW = Math.max(260, vw - 16);
      // O desktop visível termina no topo da barra de tarefas.
      const maxH = Math.max(220, window.innerHeight - taskbar - 20);
      const width = Math.min(def.defaultWidth, maxW);
      const height = Math.min(def.defaultHeight, maxH);
      const cascade = (windows.length % 5) * 14;
      const x = Math.max(8, Math.min(Math.round((vw - width) / 2) + cascade - 28, vw - width - 8));
      const y = Math.max(8, Math.min(8 + cascade, window.innerHeight - taskbar - height - 8));
      const win: WindowState = {
        id,
        appId,
        title: def.name,
        x,
        y,
        width,
        height,
        z: zRef.current,
        minimized: false,
        maximized: false,
        payload
      };
      setWindows((prev) => [...prev, win]);
    },
    [windows]
  );

  const moveWindow = useCallback((id: string, x: number, y: number) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, x, y } : w)));
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
  }, []);

  const toggleMaximize = useCallback((id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w)));
  }, []);

  const resizeWindow = useCallback((id: string, width: number, height: number) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, width, height } : w))
    );
  }, []);

  const restoreAndMoveWindow = useCallback((id: string, x: number, y: number) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, maximized: false, x, y } : w))
    );
  }, []);

  const handleLaunchExe = useCallback(
    async (path: string) => {
      const result = await launchExe(path);
      notify(result.message);
    },
    [notify]
  );

  const openText = useCallback(
    (path: string) => openApp("notepad", { path }),
    [openApp]
  );

  const setCustomWallpaper = useCallback(
    (dataUrl: string) => update({ wallpaper: "custom", wallpaperCustom: dataUrl }),
    [update]
  );

  const handlePower = (action: "restart" | "shutdown" | "lock") => {
    setStartOpen(false);
    setClockOpen(false);
    setTaskViewOpen(false);
    if (action === "lock") {
      setPower("locked");
    } else if (action === "shutdown") {
      setWindows([]);
      setPower("off");
    } else {
      setWindows([]);
      setPower("on");
      setBooting(true);
    }
  };

  const onDesktopContext = (e: ReactMouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".win-window, .taskbar, .start-overlay")) return;
    e.preventDefault();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        { label: "Atualizar", onClick: () => notify("Área de trabalho atualizada") },
        { label: "Novo documento de texto", onClick: () => openApp("notepad") },
        { label: "Abrir Explorador", onClick: () => openApp("explorer") },
        { label: "Abrir Navegador", onClick: () => openApp("browser") },
        { label: "Abrir Galeria", onClick: () => openApp("gallery") },
        { label: "Personalizar / Papel de parede", onClick: () => openApp("settings"), separatorBefore: true },
        { label: "Abrir Prompt de Comando", onClick: () => openApp("cmd") },
        { label: "Sobre o WinDroid", onClick: () => openApp("about"), separatorBefore: true }
      ]
    });
  };

  const onDesktopPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "touch") return;
    if ((e.target as HTMLElement).closest(".desktop-icon, .win-window, .taskbar, .start-overlay")) return;
    const timer = window.setTimeout(() => {
      setContextMenu({
        x: Math.min(e.clientX, window.innerWidth - 190),
        y: Math.min(e.clientY, window.innerHeight - 260),
        items: [
          { label: "Atualizar", onClick: () => notify("Área de trabalho atualizada") },
          { label: "Novo documento de texto", onClick: () => openApp("notepad") },
          { label: "Abrir Explorador", onClick: () => openApp("explorer") },
          { label: "Abrir Navegador", onClick: () => openApp("browser") },
          { label: "Abrir Galeria", onClick: () => openApp("gallery") },
          { label: "Personalizar / Papel de parede", onClick: () => openApp("settings"), separatorBefore: true },
          { label: "Abrir Prompt de Comando", onClick: () => openApp("cmd") }
        ]
      });
    }, 550);
    const clear = () => window.clearTimeout(timer);
    e.currentTarget.addEventListener("pointerup", clear, { once: true });
    e.currentTarget.addEventListener("pointermove", clear, { once: true });
  };

  const renderApp = (win: WindowState): ReactNode => {
    switch (win.appId) {
      case "explorer":
        return (
          <ExplorerApp
            initialPath={typeof win.payload?.path === "string" ? win.payload.path : "/"}
            onOpenText={openText}
            onLaunchExe={(path) => void handleLaunchExe(path)}
            onOpenGallery={() => openApp("gallery")}
            onOpenMedia={() => openApp("media")}
          />
        );
      case "browser":
        return (
          <BrowserApp
            initialUrl={typeof win.payload?.url === "string" ? win.payload.url : undefined}
          />
        );
      case "gallery":
        return <GalleryApp onSetWallpaper={(url) => setCustomWallpaper(url)} onMessage={notify} />;
      case "paint":
        return <PaintApp onSetWallpaper={(url) => setCustomWallpaper(url)} onMessage={notify} />;
      case "media":
        return <MediaApp onMessage={notify} />;
      case "minesweeper":
        return <MinesweeperApp />;
      case "notepad":
        return (
          <NotepadApp
            initialPath={typeof win.payload?.path === "string" ? win.payload.path : undefined}
          />
        );
      case "calculator":
        return <CalculatorApp />;
      case "cmd":
        return <CmdApp onOpenApp={openApp} onClose={() => closeWindow(win.id)} />;
      case "settings":
        return <SettingsApp settings={settings} update={update} reset={reset} />;
      case "wine":
        return <WineLauncherApp onOpenSettings={() => openApp("settings")} />;
      case "about":
        return <AboutApp />;
    }
  };

  const focused = [...windows]
    .filter((w) => !w.minimized)
    .sort((a, b) => b.z - a.z)[0];

  if (power === "off") {
    return (
      <div
        className="boot-screen"
        style={{ background: "#000" }}
        onClick={() => {
          setPower("on");
          setBooting(settings.bootAnimation);
        }}
      >
        <CirclePower size={48} color="#fff" opacity={0.6} />
        <div className="boot-sub">Toque para ligar o WinDroid</div>
      </div>
    );
  }

  if (power === "locked") {
    return (
      <div
        className="boot-screen"
        style={{
          background:
            "radial-gradient(ellipse at 50% 55%, rgba(0,120,215,0.5), transparent 70%), #031225"
        }}
        onClick={() => setPower("on")}
      >
        <div style={{ fontSize: 52, fontWeight: 300, color: "#fff" }}>
          {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
        </div>
        <div style={{ color: "#fff", fontSize: 15 }}>usuário</div>
        <div className="boot-sub"><Lock size={13} /> Toque para desbloquear</div>
      </div>
    );
  }

  return (
    <div
      className="win-desktop"
      data-wallpaper={settings.wallpaper}
      style={
        settings.wallpaper === "custom" && settings.wallpaperCustom
          ? {
              backgroundImage: `url("${settings.wallpaperCustom}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat"
            }
          : undefined
      }
      onContextMenu={onDesktopContext}
      onPointerDown={onDesktopPointerDown}
    >
      {booting && <BootScreen onDone={() => setBooting(false)} />}

      <div className="desktop-icons">
        {DESKTOP_SHORTCUTS.map((shortcut) => (
          <button
            key={shortcut.appId}
            className={`desktop-icon ${selectedIcon === shortcut.appId ? "selected" : ""}`}
            onClick={() => {
              setSelectedIcon(shortcut.appId);
              openApp(shortcut.appId);
            }}
          >
            <AppIcon appId={shortcut.appId} size={38} />
            <span className="desktop-icon-label">{shortcut.label}</span>
          </button>
        ))}
      </div>

      {settings.showWatermark && (
        <div className="watermark">
          Windows 10 Enterprise LTSC<br />
          Build 19044.1288 · WinDroid 0.3.0
        </div>
      )}

      {windows
        .filter((w) => !w.minimized)
        .map((win) => (
          <WindowFrame
            key={win.id}
            win={win}
            active={focused?.id === win.id}
            onFocus={() => focusWindow(win.id)}
            onMove={(x, y) => moveWindow(win.id, x, y)}
            onResize={(w, h) => resizeWindow(win.id, w, h)}
            onRestoreAndMove={(x, y) => restoreAndMoveWindow(win.id, x, y)}
            onMinimize={() => minimizeWindow(win.id)}
            onToggleMaximize={() => toggleMaximize(win.id)}
            onClose={() => closeWindow(win.id)}
          >
            {renderApp(win)}
          </WindowFrame>
        ))}

      {startOpen && (
        <StartMenu
          light={!settings.darkTaskbar}
          autoFocusSearch={startFocus}
          onOpenApp={openApp}
          onClose={() => {
            setStartOpen(false);
            setStartFocus(false);
          }}
          onPower={handlePower}
        />
      )}

      {taskViewOpen && (
        <div
          style={{
            position: "absolute",
            inset: "0 0 calc(var(--taskbar-height) + var(--safe-bottom))",
            background: "rgba(0,0,0,0.72)",
            zIndex: 8400,
            padding: 18,
            overflowY: "auto"
          }}
          onClick={() => setTaskViewOpen(false)}
        >
          <div style={{ color: "#fff", fontSize: 16, marginBottom: 14 }}>
            Modo de tarefas
          </div>
          {windows.length === 0 && (
            <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 13 }}>
              Nenhuma janela aberta.
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
            {windows.map((w) => (
              <button
                key={w.id}
                style={{
                  background: "#222",
                  color: "#fff",
                  border: "1px solid #555",
                  padding: 12,
                  textAlign: "left",
                  display: "flex",
                  alignItems: "center",
                  gap: 10
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  focusWindow(w.id);
                  setTaskViewOpen(false);
                }}
              >
                <AppIcon appId={w.appId} size={26} />
                <span style={{ fontSize: 12 }}>{w.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {clockOpen && (
        <>
          <div style={{ position: "absolute", inset: 0, zIndex: 8499 }} onClick={() => setClockOpen(false)} />
          <div className={`notification-panel ${!settings.darkTaskbar ? "light" : ""}`}>
            <div style={{ fontSize: 34, fontWeight: 300 }}>
              {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
            </div>
            <div style={{ fontSize: 13, opacity: 0.75, marginBottom: 20 }}>
              {new Date().toLocaleDateString("pt-BR", {
                weekday: "long",
                day: "numeric",
                month: "long"
              })}
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
              <button className="win-btn" onClick={() => update({ darkTaskbar: !settings.darkTaskbar })}>
                Tema {settings.darkTaskbar ? "escuro" : "claro"}
              </button>
              <button className="win-btn" onClick={() => openApp("settings")}>
                Configurações
              </button>
            </div>

            <div style={{ fontSize: 11, opacity: 0.7, textTransform: "uppercase", marginBottom: 8 }}>
              Ações rápidas
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
              <button className="win-btn" style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }} onClick={() => notify("Wi-Fi: conectado")}>
                <Wifi size={18} /> Wi-Fi
              </button>
              <button className="win-btn" style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }} onClick={() => notify("Volume: 80%")}>
                <Volume2 size={18} /> Volume
              </button>
              <button className="win-btn" style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }} onClick={() => handlePower("lock")}>
                <Lock size={18} /> Bloquear
              </button>
              <button className="win-btn" style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }} onClick={() => handlePower("restart")}>
                <RotateCcw size={18} /> Reiniciar
              </button>
              <button className="win-btn" style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }} onClick={() => handlePower("shutdown")}>
                <CirclePower size={18} /> Desligar
              </button>
              <button className="win-btn" style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }} onClick={() => openApp("wine")}>
                <WindowsLogo size={18} /> Wine
              </button>
            </div>
          </div>
        </>
      )}

      {toast && (
        <div
          style={{
            position: "absolute",
            left: 12,
            right: 12,
            bottom: "calc(var(--taskbar-height) + var(--safe-bottom) + 12px)",
            background: "#1f1f1f",
            color: "#fff",
            borderLeft: `3px solid ${settings.accent}`,
            padding: "10px 12px",
            fontSize: 12,
            lineHeight: 1.45,
            boxShadow: "0 6px 20px rgba(0,0,0,0.45)",
            zIndex: 9600
          }}
          onClick={() => setToast("")}
        >
          {toast}
        </div>
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenu.items}
          onClose={() => setContextMenu(null)}
        />
      )}

      <Taskbar
        light={!settings.darkTaskbar}
        startOpen={startOpen}
        windows={windows}
        focusedId={focused?.id ?? null}
        onStart={() => {
          setStartOpen((v) => !v);
          setStartFocus(false);
          setClockOpen(false);
          setTaskViewOpen(false);
        }}
        onSearch={() => {
          setStartOpen(true);
          setStartFocus(true);
          setClockOpen(false);
          setTaskViewOpen(false);
        }}
        onTaskView={() => {
          setTaskViewOpen((v) => !v);
          setStartOpen(false);
          setClockOpen(false);
        }}
        onLaunchApp={openApp}
        onFocusWindow={focusWindow}
        onClock={() => {
          setClockOpen((v) => !v);
          setStartOpen(false);
          setTaskViewOpen(false);
        }}
      />
    </div>
  );
}
