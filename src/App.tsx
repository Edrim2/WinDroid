import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import {
  BatteryCharging,
  Bluetooth,
  CirclePower,
  HardDrive,
  Lock,
  Monitor,
  Plane,
  RotateCcw,
  Settings as SettingsIcon,
  Sun,
  Volume2,
  Wifi,
  X
} from "lucide-react";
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
import { TaskManagerApp } from "./apps/TaskManagerApp";
import { WineLauncherApp } from "./apps/WineLauncherApp";
import { BootScreen } from "./components/BootScreen";
import { ContextMenu, type MenuEntry } from "./components/ContextMenu";
import { DesktopWidgets } from "./components/DesktopWidgets";
import { AppIcon, WindowsLogo } from "./components/Icons";
import { StartMenu } from "./components/StartMenu";
import { Taskbar } from "./components/Taskbar";
import { WindowFrame } from "./components/WindowFrame";
import { App as CapacitorApp } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { Capacitor } from "@capacitor/core";
import { setBrowserSuspended, toBrowserUrl } from "./runtime/BrowserBridge";
import { WinSound } from "./runtime/sound";
import { WinStorage } from "./runtime/Storage";
import { formatBytes, getSystemStatus, SystemBridge, type SystemPanel } from "./runtime/SystemBridge";
import { launchExe } from "./runtime/WineBridge";
import { useSettings } from "./runtime/useSettings";
import type { AppId, SystemStatus, WindowState } from "./types";

type PowerState = "on" | "off" | "locked";
type SnapDir = "left" | "right";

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
  { appId: "taskmgr", label: "Gerenciador de Tarefas" },
  { appId: "settings", label: "Configurações" }
];

const RUN_HINTS = ["notepad", "calc", "mspaint", "explorer", "cmd", "taskmgr", "control", "winver", "minesweeper", "msedge youtube.com"];

export default function App() {
  const { settings, update, reset } = useSettings();
  const [booting, setBooting] = useState(() => settings.bootAnimation);
  const [power, setPower] = useState<PowerState>("on");
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [startOpen, setStartOpen] = useState(false);
  const [startFocus, setStartFocus] = useState(false);
  const [taskViewOpen, setTaskViewOpen] = useState(false);
  const [clockOpen, setClockOpen] = useState(false);
  const [runOpen, setRunOpen] = useState(false);
  const [runText, setRunText] = useState("");
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; items: MenuEntry[] } | null>(null);
  const [snapPreview, setSnapPreview] = useState<SnapDir | null>(null);
  const [toast, setToast] = useState("");
  const [wallpaperUrl, setWallpaperUrl] = useState<string | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const zRef = useRef(10);
  const idRef = useRef(1);
  const toastTimer = useRef<number | null>(null);
  const taskbarHeight = settings.taskbarCompact ? 40 : 58;

  useEffect(() => {
    document.documentElement.style.setProperty("--accent", settings.accent);
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.anim = settings.animations ? "on" : "off";
    document.documentElement.dataset.taskbar = settings.taskbarCompact ? "compact" : "normal";
  }, [settings.accent, settings.theme, settings.animations, settings.taskbarCompact]);

  useEffect(() => {
    let alive = true;
    if (settings.wallpaper === "custom" && settings.wallpaperCustom) {
      void WinStorage.readImageDataUrl(settings.wallpaperCustom).then((url) => {
        if (alive) setWallpaperUrl(url);
      });
    } else {
      setWallpaperUrl(null);
    }
    return () => {
      alive = false;
    };
  }, [settings.wallpaper, settings.wallpaperCustom]);

  useEffect(() => {
    if (settings.sounds && booting) WinSound.boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setBrowserSuspended(startOpen || taskViewOpen || clockOpen || runOpen || Boolean(contextMenu));
  }, [startOpen, taskViewOpen, clockOpen, runOpen, contextMenu]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => undefined);
    void StatusBar.setStyle({ style: settings.theme === "light" ? Style.Dark : Style.Light }).catch(() => undefined);
    void StatusBar.setBackgroundColor({ color: settings.theme === "black" ? "#000000" : settings.theme === "light" ? "#f3f3f3" : "#101012" }).catch(() => undefined);
  }, [settings.theme]);

  const notify = useCallback(
    (text: string) => {
      setToast(text);
      if (settings.sounds) WinSound.notify();
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(""), 4000);
    },
    [settings.sounds]
  );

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
      if (runOpen) setRunOpen(false);
      else if (startOpen) setStartOpen(false);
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
  }, [runOpen, startOpen, clockOpen, taskViewOpen, contextMenu, windows, closeWindow]);

  const openApp = useCallback(
    (appId: AppId, payload?: Record<string, unknown>) => {
      const def = APP_REGISTRY[appId];
      setStartOpen(false);
      setClockOpen(false);
      setTaskViewOpen(false);
      if (settings.sounds) WinSound.open();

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
      const maxW = Math.max(260, vw - 16);
      const maxH = Math.max(220, window.innerHeight - taskbarHeight - 20);
      const width = Math.min(def.defaultWidth, maxW);
      const height = Math.min(def.defaultHeight, maxH);
      const cascade = (windows.length % 5) * 14;
      const x = Math.max(8, Math.min(Math.round((vw - width) / 2) + cascade - 28, vw - width - 8));
      const minY = settings.taskbarPosition === "top" ? taskbarHeight + 8 : 8;
      const y = Math.max(minY, Math.min(minY + cascade, window.innerHeight - taskbarHeight - height - 8));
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
        snap: null,
        payload
      };
      setWindows((prev) => [...prev, win]);
    },
    [windows, taskbarHeight, settings.taskbarPosition, settings.sounds]
  );

  const moveWindow = useCallback((id: string, x: number, y: number) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, x, y } : w)));
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
  }, []);

  const toggleMaximize = useCallback((id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized, snap: null } : w)));
  }, []);

  const resizeWindow = useCallback((id: string, width: number, height: number) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, width, height } : w)));
  }, []);

  const restoreAndMoveWindow = useCallback((id: string, x: number, y: number, w?: number, h?: number) => {
    setWindows((prev) =>
      prev.map((win) =>
        win.id === id
          ? { ...win, maximized: false, snap: null, x, y, width: w ?? win.width, height: h ?? win.height }
          : win
      )
    );
  }, []);

  const snapWindow = useCallback((id: string, dir: SnapDir | null) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, snap: dir, maximized: false } : w)));
  }, []);

  const handleLaunchExe = useCallback(
    async (path: string) => {
      const result = await launchExe(path);
      notify(result.message);
    },
    [notify]
  );

  const openText = useCallback((path: string) => openApp("notepad", { path }), [openApp]);

  const setCustomWallpaper = useCallback(
    (path: string, name?: string) => {
      update({ wallpaper: "custom", wallpaperCustom: path });
      notify(name ? `Papel de parede: ${name}` : "Papel de parede atualizado!");
    },
    [update, notify]
  );

  const handleWebSearch = useCallback(
    (query: string) => openApp("browser", { url: toBrowserUrl(query) }),
    [openApp]
  );

  const runCommand = useCallback(
    (raw: string) => {
      const text = raw.trim();
      setRunOpen(false);
      if (!text) return;
      const [cmd, ...rest] = text.split(/\s+/);
      const arg = rest.join(" ");
      const key = cmd.toLowerCase();
      if (key === "notepad") openApp("notepad");
      else if (key === "calc" || key === "calculator") openApp("calculator");
      else if (key === "mspaint" || key === "paint") openApp("paint");
      else if (key === "explorer") openApp("explorer", arg ? { path: arg } : undefined);
      else if (key === "cmd" || key === "powershell") openApp("cmd");
      else if (key === "taskmgr" || key === "taskmgr.exe") openApp("taskmgr");
      else if (key === "control" || key === "ms-settings:") openApp("settings");
      else if (key === "winver") openApp("about");
      else if (key === "winmine" || key === "minesweeper") openApp("minesweeper");
      else if (key === "wmplayer") openApp("media");
      else if (key === "gallery") openApp("gallery");
      else if (key === "wine" && arg) void handleLaunchExe(arg);
      else if (["msedge", "chrome", "browser", "firefox", "start"].includes(key)) {
        openApp("browser", arg ? { url: toBrowserUrl(arg) } : undefined);
      } else if (/^https?:\/\/|^[^\s]+\.[a-z]{2,}(\/|$)/i.test(text)) {
        openApp("browser", { url: toBrowserUrl(text) });
      } else {
        handleWebSearch(text);
      }
      setRunText("");
    },
    [openApp, handleLaunchExe, handleWebSearch]
  );

  const handlePower = (action: "restart" | "shutdown" | "lock" | "taskmgr") => {
    setStartOpen(false);
    setClockOpen(false);
    setTaskViewOpen(false);
    if (action === "taskmgr") openApp("taskmgr");
    else if (action === "lock") setPower("locked");
    else if (action === "shutdown") {
      setWindows([]);
      setPower("off");
    } else {
      setWindows([]);
      setPower("on");
      setBooting(true);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "Escape") {
        setStartOpen(false);
        setClockOpen(false);
        setTaskViewOpen(false);
        setRunOpen(false);
        setContextMenu(null);
        return;
      }
      if (e.key === "F4" && e.altKey) {
        const top = [...windows].filter((w) => !w.minimized).sort((a, b) => b.z - a.z)[0];
        if (top) {
          e.preventDefault();
          closeWindow(top.id);
        }
        return;
      }
      if ((e.ctrlKey && e.shiftKey && e.key === "Escape") || (e.ctrlKey && e.altKey && e.key === "Delete")) {
        e.preventDefault();
        openApp("taskmgr");
        return;
      }
      const top = [...windows].filter((w) => !w.minimized).sort((a, b) => b.z - a.z)[0];
      if (top && e.altKey && e.key.startsWith("Arrow")) {
        e.preventDefault();
        if (e.key === "ArrowLeft") snapWindow(top.id, "left");
        else if (e.key === "ArrowRight") snapWindow(top.id, "right");
        else if (e.key === "ArrowUp") toggleMaximize(top.id);
        else minimizeWindow(top.id);
        return;
      }
      if (e.ctrlKey && !e.altKey && !e.metaKey) {
        if (e.key.toLowerCase() === "e") { e.preventDefault(); openApp("explorer"); }
        else if (e.key.toLowerCase() === "i") { e.preventDefault(); openApp("settings"); }
        else if (e.key.toLowerCase() === "n") { e.preventDefault(); openApp("notepad"); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [windows, closeWindow, openApp, snapWindow, toggleMaximize, minimizeWindow]);

  const desktopContextItems = useCallback((): MenuEntry[] => [
    { label: "Atualizar", onClick: () => notify("Área de trabalho atualizada") },
    { label: "Novo documento de texto", onClick: () => openApp("notepad") },
    { label: "Abrir Explorador", onClick: () => openApp("explorer") },
    { label: "Abrir Navegador", onClick: () => openApp("browser") },
    { label: "Abrir Galeria", onClick: () => openApp("gallery") },
    { label: "Personalizar / Papel de parede", onClick: () => openApp("settings"), separatorBefore: true },
    { label: "Executar...", onClick: () => setRunOpen(true) },
    { label: "Gerenciador de Tarefas", onClick: () => openApp("taskmgr") },
    { label: "Abrir Prompt de Comando", onClick: () => openApp("cmd") }
  ], [openApp, notify]);

  const onDesktopContext = (e: ReactMouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".win-window, .taskbar, .start-overlay, .desktop-widgets")) return;
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, items: desktopContextItems() });
  };

  const onDesktopPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "touch") return;
    if ((e.target as HTMLElement).closest(".desktop-icon, .win-window, .taskbar, .start-overlay, .desktop-widgets")) return;
    const timer = window.setTimeout(() => {
      setContextMenu({
        x: Math.min(e.clientX, window.innerWidth - 200),
        y: Math.min(e.clientY, window.innerHeight - 300),
        items: desktopContextItems()
      });
    }, 550);
    const clear = () => window.clearTimeout(timer);
    e.currentTarget.addEventListener("pointerup", clear, { once: true });
    e.currentTarget.addEventListener("pointermove", clear, { once: true });
  };

  const onTaskbarContext = (x: number, y: number) => {
    setContextMenu({
      x: Math.min(x, window.innerWidth - 200),
      y: Math.max(8, Math.min(y, window.innerHeight - 220)),
      items: [
        { label: "Gerenciador de Tarefas", onClick: () => openApp("taskmgr") },
        { label: "Executar...", onClick: () => setRunOpen(true) },
        { label: "Mostrar área de trabalho", onClick: () => setWindows((prev) => prev.map((w) => ({ ...w, minimized: true }))) },
        { label: "Personalizar barra e tema", onClick: () => openApp("settings"), separatorBefore: true }
      ]
    });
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
            onSetWallpaper={(path, name) => setCustomWallpaper(path, name)}
            onMessage={notify}
          />
        );
      case "browser":
        return <BrowserApp initialUrl={typeof win.payload?.url === "string" ? win.payload.url : undefined} />;
      case "gallery":
        return <GalleryApp onSetWallpaper={(path, name) => setCustomWallpaper(path, name)} onMessage={notify} />;
      case "paint":
        return <PaintApp onSetWallpaper={(path, name) => setCustomWallpaper(path, name)} onMessage={notify} />;
      case "media":
        return <MediaApp onMessage={notify} />;
      case "minesweeper":
        return <MinesweeperApp />;
      case "notepad":
        return <NotepadApp initialPath={typeof win.payload?.path === "string" ? win.payload.path : undefined} />;
      case "calculator":
        return <CalculatorApp />;
      case "cmd":
        return (
          <CmdApp
            onOpenApp={openApp}
            onClose={() => closeWindow(win.id)}
            onSetWallpaper={(path, name) => setCustomWallpaper(path, name)}
          />
        );
      case "taskmgr":
        return <TaskManagerApp windows={windows} onCloseWindow={closeWindow} onMessage={notify} />;
      case "settings":
        return <SettingsApp settings={settings} update={update} reset={reset} />;
      case "wine":
        return <WineLauncherApp onOpenSettings={() => openApp("settings")} />;
      case "about":
        return <AboutApp />;
    }
  };

  const focused = [...windows].filter((w) => !w.minimized).sort((a, b) => b.z - a.z)[0];
  const visibleShortcuts = DESKTOP_SHORTCUTS.filter((s) => !settings.hiddenShortcuts.includes(s.appId));
  const topBar = settings.taskbarPosition === "top";

  const wallpaperStyle: React.CSSProperties | undefined = settings.wallpaper === "custom" && wallpaperUrl
    ? {
        backgroundImage: `url("${wallpaperUrl}")`,
        backgroundSize: settings.wallpaperFit === "contain" ? "contain" : settings.wallpaperFit === "stretch" ? "100% 100%" : settings.wallpaperFit === "center" ? "auto" : "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        ["--wp-dim" as string]: String(settings.wallpaperDim)
      }
    : undefined;

  if (power === "off") {
    return (
      <div className="boot-screen" style={{ background: settings.theme === "black" ? "#000" : "#060606" }} onClick={() => {
        setPower("on");
        setBooting(settings.bootAnimation);
      }}>
        <CirclePower size={48} color="#fff" opacity={0.6} />
        <div className="boot-sub">Toque para ligar o WinDroid</div>
      </div>
    );
  }

  if (power === "locked") {
    return (
      <div
        className="boot-screen"
        style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(0,120,215,0.5), transparent 70%), #031225" }}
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

  const quickTiles: { label: string; icon: ReactNode; panel: SystemPanel; active?: boolean }[] = [
    { label: "Wi-Fi", icon: <Wifi size={18} />, panel: "wifi", active: systemStatus?.wifi },
    { label: "Bluetooth", icon: <Bluetooth size={18} />, panel: "bluetooth", active: systemStatus?.bluetooth },
    { label: "Modo avião", icon: <Plane size={18} />, panel: "airplane", active: systemStatus?.airplane },
    { label: "Brilho", icon: <Sun size={18} />, panel: "display" },
    { label: "Som", icon: <Volume2 size={18} />, panel: "sound" },
    { label: "Bateria", icon: <BatteryCharging size={18} />, panel: "battery" },
    { label: "Redes", icon: <Wifi size={18} />, panel: "settings" },
    { label: "Tela", icon: <Monitor size={18} />, panel: "display" },
    { label: "Armazen.", icon: <HardDrive size={18} />, panel: "storage" }
  ];

  return (
    <div
      className={`win-desktop ${topBar ? "topbar" : ""}`}
      data-wallpaper={settings.wallpaper}
      style={wallpaperStyle}
      onContextMenu={onDesktopContext}
      onPointerDown={onDesktopPointerDown}
    >
      {booting && <BootScreen onDone={() => setBooting(false)} />}

      {snapPreview && (
        <div
          className="snap-preview"
          style={{
            left: snapPreview === "left" ? 0 : "50%",
            top: topBar ? taskbarHeight : 0,
            width: "50%",
            height: `calc(100% - ${taskbarHeight}px)`
          }}
        />
      )}

      {settings.showDesktopIcons && (
        <div className={`desktop-icons size-${settings.iconSize} ${settings.iconLabels ? "" : "no-labels"}`}>
          {visibleShortcuts.map((shortcut) => (
            <button
              key={shortcut.appId}
              className={`desktop-icon ${selectedIcon === shortcut.appId ? "selected" : ""}`}
              onClick={() => {
                setSelectedIcon(shortcut.appId);
                openApp(shortcut.appId);
              }}
            >
              <AppIcon appId={shortcut.appId} size={settings.iconSize === "small" ? 30 : settings.iconSize === "large" ? 46 : 38} />
              <span className="desktop-icon-label">{shortcut.label}</span>
            </button>
          ))}
        </div>
      )}

      {settings.desktopWidgets && (
        <DesktopWidgets
          notes={settings.quickNotes}
          onNotesChange={(text) => update({ quickNotes: text })}
          onOpenPanel={(panel) => void SystemBridge.openSystemSettings({ panel }).catch(() => undefined)}
        />
      )}

      {settings.showWatermark && (
        <div className="watermark">
          Windows 10 Enterprise LTSC<br />
          Build 19044.1288 · WinDroid 0.4.0
        </div>
      )}

      {windows
        .filter((w) => !w.minimized)
        .map((win) => (
          <WindowFrame
            key={win.id}
            win={win}
            active={focused?.id === win.id}
            taskbarTop={topBar}
            taskbarHeight={taskbarHeight}
            onFocus={() => focusWindow(win.id)}
            onMove={(x, y) => moveWindow(win.id, x, y)}
            onResize={(w, h) => resizeWindow(win.id, w, h)}
            onRestoreAndMove={(x, y, w, h) => restoreAndMoveWindow(win.id, x, y, w, h)}
            onSnap={(dir) => snapWindow(win.id, dir)}
            onSnapPreview={setSnapPreview}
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
          top={topBar}
          autoFocusSearch={startFocus}
          onOpenApp={openApp}
          onWebSearch={handleWebSearch}
          onOpenRun={() => setRunOpen(true)}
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
            inset: topBar ? `${taskbarHeight}px 0 0` : `0 0 ${taskbarHeight}px`,
            background: "rgba(0,0,0,0.72)",
            backdropFilter: "blur(6px)",
            zIndex: 8400,
            padding: 18,
            overflowY: "auto"
          }}
          onClick={() => setTaskViewOpen(false)}
        >
          <div style={{ color: "#fff", fontSize: 16, marginBottom: 14 }}>Modo de tarefas</div>
          {windows.length === 0 && <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 13 }}>Nenhuma janela aberta.</div>}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
            {windows.map((w) => (
              <button
                key={w.id}
                style={{ background: "#222", color: "#fff", border: "1px solid #555", padding: 12, textAlign: "left", display: "flex", alignItems: "center", gap: 10 }}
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
          <div
            style={{ position: "absolute", inset: 0, zIndex: 8499, top: topBar ? undefined : 0 }}
            onClick={() => setClockOpen(false)}
          />
          <div className={`notification-panel ${!settings.darkTaskbar ? "light" : ""}`} style={{ top: topBar ? taskbarHeight : undefined }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontSize: 32, fontWeight: 300 }}>
                {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
              </div>
              <button className="win-btn" onClick={() => { setClockOpen(false); openApp("settings"); }}>
                <SettingsIcon size={15} /> Personalizar
              </button>
            </div>
            <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 14, textTransform: "capitalize" }}>
              {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
            </div>

            <div style={{ fontSize: 11, opacity: 0.7, textTransform: "uppercase", marginBottom: 8 }}>Ações rápidas</div>
            <div className="quick-grid" style={{ marginBottom: 14 }}>
              {quickTiles.map((q) => (
                <button
                  key={q.label}
                  className={`quick-tile ${q.active ? "on" : ""}`}
                  onClick={() => {
                    void SystemBridge.openSystemSettings({ panel: q.panel }).catch(() => notify("Painel indisponível neste aparelho."));
                  }}
                >
                  {q.icon}
                  <span>{q.label}</span>
                </button>
              ))}
            </div>

            {systemStatus && (
              <div style={{ fontSize: 11, lineHeight: 1.8, opacity: 0.8, marginBottom: 12 }}>
                <div>Bateria: {systemStatus.battery >= 0 ? `${systemStatus.battery}%` : "—"} {systemStatus.charging ? "⚡" : ""}</div>
                <div>Armazenamento livre: {formatBytes(systemStatus.storageFree)}</div>
                <div>Memória livre: {formatBytes(systemStatus.memAvailable)}</div>
              </div>
            )}

            <div style={{ fontSize: 11, opacity: 0.7, textTransform: "uppercase", marginBottom: 8 }}>Energia</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button className="win-btn" onClick={() => handlePower("lock")}><Lock size={14} /> Bloquear</button>
              <button className="win-btn" onClick={() => handlePower("restart")}><RotateCcw size={14} /> Reiniciar</button>
              <button className="win-btn" onClick={() => handlePower("shutdown")}><CirclePower size={14} /> Desligar</button>
            </div>
          </div>
        </>
      )}

      {runOpen && (
        <div className="run-overlay" onClick={() => setRunOpen(false)}>
          <div className="run-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="run-header">
              <WindowsLogo size={18} color="var(--accent)" />
              <strong>Executar</strong>
              <button className="win-ctrl" style={{ marginLeft: "auto" }} onClick={() => setRunOpen(false)}><X size={15} /></button>
            </div>
            <div className="run-body">
              <form onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); runCommand(runText); }}>
                <input
                  className="win-input"
                  style={{ width: "100%" }}
                  value={runText}
                  autoFocus
                  placeholder="notepad, calc, explorer, msedge youtube.com..."
                  onChange={(e) => setRunText(e.target.value)}
                />
                <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", marginTop: 10 }}>
                  <button className="win-btn accent" type="submit">OK</button>
                  <button className="win-btn" type="button" onClick={() => setRunOpen(false)}>Cancelar</button>
                </div>
              </form>
              <div className="run-hints">
                {RUN_HINTS.map((h) => (
                  <button key={h} onClick={() => runCommand(h)}>{h}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-ui" style={{
          position: "absolute",
          left: 12,
          right: 12,
          bottom: topBar ? 12 : `calc(${taskbarHeight}px + 12px)`,
          top: topBar ? `calc(${taskbarHeight}px + 12px)` : undefined,
          background: "#1f1f1f",
          color: "#fff",
          borderLeft: `3px solid ${settings.accent}`,
          padding: "10px 12px",
          fontSize: 12,
          lineHeight: 1.45,
          boxShadow: "0 6px 20px rgba(0,0,0,0.45)",
          zIndex: 9600
        }} onClick={() => setToast("")}>
          {toast}
        </div>
      )}

      {contextMenu && <ContextMenu x={contextMenu.x} y={contextMenu.y} items={contextMenu.items} onClose={() => setContextMenu(null)} />}

      <Taskbar
        settings={settings}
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
          if (!clockOpen) void getSystemStatus().then(setSystemStatus);
        }}
        onContext={onTaskbarContext}
      />
    </div>
  );
}
