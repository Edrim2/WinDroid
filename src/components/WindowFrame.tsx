import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Minus, Square, X } from "lucide-react";
import type { WindowState } from "../types";
import { AppIcon } from "./Icons";

type ResizeDir = "e" | "s" | "se";

interface DragState {
  px: number;
  py: number;
  ox: number;
  oy: number;
  startX: number;
  startY: number;
  wasMax: boolean;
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

const TASKBAR_SPACE = 58;

export function WindowFrame({
  win,
  active,
  onFocus,
  onMove,
  onResize,
  onRestoreAndMove,
  onMinimize,
  onToggleMaximize,
  onClose,
  children
}: {
  win: WindowState;
  active: boolean;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onResize: (w: number, h: number) => void;
  onRestoreAndMove: (x: number, y: number) => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const drag = useRef<DragState | null>(null);
  const resize = useRef<ResizeState | null>(null);
  const lastTap = useRef(0);
  const titleRef = useRef<HTMLDivElement>(null);

  const desktopH = () => window.innerHeight - TASKBAR_SPACE;

  /* ---------- Arrastar / duplo toque ---------- */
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

    // Arrastar uma janela maximizada "restaura" ela para o tamanho anterior.
    if (d.wasMax) {
      if (!d.restoring) {
        if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 16) return;
        const ratio = Math.min(1, Math.max(0, e.clientX / window.innerWidth));
        const nx = Math.round(Math.max(0, Math.min(e.clientX - d.w * ratio, window.innerWidth - d.w)));
        const ny = Math.round(Math.max(0, e.clientY - 22));
        d.restoring = true;
        d.px = e.clientX;
        d.py = e.clientY;
        d.ox = nx;
        d.oy = ny;
        onRestoreAndMove(nx, ny);
        return;
      }
    }

    if (!d.moved) return;
    const nx = d.ox + dx;
    const ny = d.oy + dy;
    onMove(
      Math.min(Math.max(nx, -(d.w - 150)), window.innerWidth - 100),
      Math.min(Math.max(ny, 0), desktopH() - 42)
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

  /* ---------- Redimensionar ---------- */
  const handleResizeDown = (e: PointerEvent<HTMLDivElement>, dir: ResizeDir) => {
    e.stopPropagation();
    onFocus();
    resize.current = {
      dir,
      px: e.clientX,
      py: e.clientY,
      w: win.width,
      h: win.height
    };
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
    if (r.dir === "e" || r.dir === "se") {
      nw = Math.min(Math.max(r.w + dx, 270), window.innerWidth - win.x);
    }
    if (r.dir === "s" || r.dir === "se") {
      nh = Math.min(Math.max(r.h + dy, 200), desktopH() - win.y);
    }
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
    ? {
        left: 0,
        top: 0,
        width: "100%",
        height: `calc(100% - ${TASKBAR_SPACE}px)`,
        zIndex: win.z
      }
    : {
        left: win.x,
        top: win.y,
        width: win.width,
        height: win.height,
        zIndex: win.z
      };

  return (
    <div
      className={`win-window ${win.maximized ? "maximized" : ""} ${active ? "active" : ""} ${active ? "" : "inactive"}`}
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
        <div className="win-titlebar-icon">
          <AppIcon appId={win.appId} size={18} />
        </div>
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

      {!win.maximized && (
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
