import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Minus, Square, X } from "lucide-react";
import type { WindowState } from "../types";
import { AppIcon } from "./Icons";

type ResizeDir = "e" | "s" | "se";
type SnapDir = "left" | "right";

interface DragState {
  px: number;
  py: number;
  ox: number;
  oy: number;
  startX: number;
  startY: number;
  wasMax: boolean;
  wasSnapped: boolean;
  restoring: boolean;
  moved: boolean;
  w: number;
  h: number;
}

interface ResizeState {
  dir: ResizeDir;
  px: number;
  py: number;
  w: number;
  h: number;
}

export function WindowFrame({
  win,
  active,
  taskbarTop = false,
  taskbarHeight = 58,
  onFocus,
  onMove,
  onResize,
  onRestoreAndMove,
  onSnap,
  onSnapPreview,
  onMinimize,
  onToggleMaximize,
  onClose,
  children
}: {
  win: WindowState;
  active: boolean;
  taskbarTop?: boolean;
  taskbarHeight?: number;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onResize: (w: number, h: number) => void;
  onRestoreAndMove: (x: number, y: number, w?: number, h?: number) => void;
  onSnap: (dir: SnapDir | null) => void;
  onSnapPreview: (dir: SnapDir | null) => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const drag = useRef<DragState | null>(null);
  const preview = useRef<SnapDir | null>(null);
  const resize = useRef<ResizeState | null>(null);
  const lastTap = useRef(0);
  const titleRef = useRef<HTMLDivElement>(null);

  const desktopH = () => window.innerHeight - taskbarHeight;
  const topInset = () => (taskbarTop ? taskbarHeight : 0);
  const bottomInset = () => (taskbarTop ? 0 : taskbarHeight);

  const setPreview = (dir: SnapDir | null) => {
    if (preview.current === dir) return;
    preview.current = dir;
    onSnapPreview(dir);
  };

  const handleDown = (e: PointerEvent<HTMLDivElement>) => {
    onFocus();
    if ((e.target as HTMLElement).closest(".win-controls")) return;
    drag.current = {
      px: e.clientX,
      py: e.clientY,
      ox: win.x,
      oy: win.y,
      startX: e.clientX,
      startY: e.clientY,
      wasMax: win.maximized,
      wasSnapped: Boolean(win.snap),
      restoring: false,
      moved: false,
      w: win.width,
      h: win.height
    };
    try {
      titleRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 6) {
      d.moved = true;
    }

    // Arrastar maximizada ou encaixada restaura o tamanho anterior.
    if ((d.wasMax || d.wasSnapped) && !d.restoring) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 16) return;
      const ratio = Math.min(1, Math.max(0, e.clientX / window.innerWidth));
      const nx = Math.round(Math.max(0, Math.min(e.clientX - d.w * ratio, window.innerWidth - d.w)));
      const ny = Math.round(Math.max(topInset(), Math.min(e.clientY - 22, window.innerHeight - bottomInset() - 60)));
      d.restoring = true;
      d.px = e.clientX;
      d.py = e.clientY;
      d.ox = nx;
      d.oy = ny;
      onRestoreAndMove(nx, ny, d.w, d.h);
      onSnap(null);
      return;
    }

    if (!d.moved) return;
    // Snap Assist: encostar na borda esquerda/direita mostra prévia de metade da tela.
    const edge = 16;
    if (e.clientX <= edge) setPreview("left");
    else if (e.clientX >= window.innerWidth - edge) setPreview("right");
    else setPreview(null);

    const nx = d.ox + dx;
    const ny = d.oy + dy;
    onMove(
      Math.min(Math.max(nx, -(d.w - 150)), window.innerWidth - 100),
      Math.min(Math.max(ny, topInset()), window.innerHeight - bottomInset() - 42)
    );
  };

  const handleUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    try {
      titleRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (preview.current) {
      onSnap(preview.current);
      setPreview(null);
      return;
    }
    if (!d.moved && !d.restoring) {
      const now = Date.now();
      if (now - lastTap.current < 320) {
        lastTap.current = 0;
        onToggleMaximize();
      } else {
        lastTap.current = now;
      }
    }
  };

  const handleResizeDown = (e: PointerEvent<HTMLDivElement>, dir: ResizeDir) => {
    e.stopPropagation();
    onFocus();
    resize.current = { dir, px: e.clientX, py: e.clientY, w: win.width, h: win.height };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleResizeMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = resize.current;
    if (!r) return;
    const dx = e.clientX - r.px;
    const dy = e.clientY - r.py;
    let nw = r.w;
    let nh = r.h;
    if (r.dir === "e" || r.dir === "se") nw = Math.min(Math.max(r.w + dx, 270), window.innerWidth - win.x);
    if (r.dir === "s" || r.dir === "se") nh = Math.min(Math.max(r.h + dy, 200), desktopH() - win.y);
    onResize(Math.round(nw), Math.round(nh));
  };

  const handleResizeUp = (e: PointerEvent<HTMLDivElement>) => {
    resize.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const style: CSSProperties = win.maximized
    ? { left: 0, top: topInset(), width: "100%", height: `calc(100% - ${taskbarHeight}px)`, zIndex: win.z }
    : win.snap
      ? {
          left: win.snap === "left" ? 0 : "50%",
          top: topInset(),
          width: "50%",
          height: `calc(100% - ${taskbarHeight}px)`,
          zIndex: win.z
        }
      : { left: win.x, top: win.y, width: win.width, height: win.height, zIndex: win.z };

  return (
    <div
      className={`win-window ${win.maximized ? "maximized" : ""} ${active ? "active" : "inactive"}`}
      style={style}
      onPointerDown={onFocus}
    >
      <div
        className="win-titlebar"
        ref={titleRef}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
      >
        <div className="win-titlebar-icon"><AppIcon appId={win.appId} size={18} /></div>
        <div className="win-title">{win.title}</div>
        <div className="win-controls">
          <button
            type="button"
            className="win-ctrl"
            aria-label="Minimizar"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onMinimize}
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            className="win-ctrl"
            aria-label={win.maximized ? "Restaurar" : "Maximizar"}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onToggleMaximize}
          >
            <Square size={13} />
          </button>
          <button
            type="button"
            className="win-ctrl close"
            aria-label="Fechar"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onClose}
          >
            <X size={17} />
          </button>
        </div>
      </div>
      <div className="win-body">{children}</div>

      {!win.maximized && !win.snap && (
        <>
          <div
            className="win-resize win-resize-e"
            onPointerDown={(e) => handleResizeDown(e, "e")}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            onPointerCancel={handleResizeUp}
          />
          <div
            className="win-resize win-resize-s"
            onPointerDown={(e) => handleResizeDown(e, "s")}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            onPointerCancel={handleResizeUp}
          />
          <div
            className="win-resize win-resize-se"
            onPointerDown={(e) => handleResizeDown(e, "se")}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            onPointerCancel={handleResizeUp}
            aria-label="Redimensionar"
          />
        </>
      )}
    </div>
  );
}
