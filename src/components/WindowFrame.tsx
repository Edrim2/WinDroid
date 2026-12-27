import { useRef, type PointerEvent, type ReactNode } from "react";
import { Minus, Square, X } from "lucide-react";
import type { WindowState } from "../types";
import { AppIcon } from "./Icons";

export function WindowFrame({
  win,
  active,
  onFocus,
  onMove,
  onMinimize,
  onToggleMaximize,
  onClose,
  children
}: {
  win: WindowState;
  active: boolean;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const drag = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);
  const titleRef = useRef<HTMLDivElement>(null);

  const handleDown = (e: PointerEvent<HTMLDivElement>) => {
    onFocus();
    if (win.maximized || (e.target as HTMLElement).closest(".win-controls")) return;
    drag.current = { px: e.clientX, py: e.clientY, ox: win.x, oy: win.y };
    titleRef.current?.setPointerCapture(e.pointerId);
  };

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const nx = drag.current.ox + (e.clientX - drag.current.px);
    const ny = drag.current.oy + (e.clientY - drag.current.py);
    onMove(Math.max(0, nx), Math.max(0, ny));
  };

  const handleUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    try {
      titleRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Captura já liberada.
    }
  };

  const style = win.maximized
    ? {
        left: 0,
        top: 0,
        width: "100%",
        height: "calc(100% - var(--taskbar-height) - var(--safe-bottom))",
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
      className={`win-window ${win.maximized ? "maximized" : ""} ${active ? "" : "inactive"}`}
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
        onDoubleClick={onToggleMaximize}
      >
        <div className="win-titlebar-icon">
          <AppIcon appId={win.appId} size={18} />
        </div>
        <div className="win-title">{win.title}</div>
        <div className="win-controls">
          <button className="win-ctrl" aria-label="Minimizar" onClick={onMinimize}>
            <Minus size={15} />
          </button>
          <button
            className="win-ctrl"
            aria-label={win.maximized ? "Restaurar" : "Maximizar"}
            onClick={onToggleMaximize}
          >
            <Square size={12} />
          </button>
          <button className="win-ctrl close" aria-label="Fechar" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
      </div>
      <div className="win-body">{children}</div>
    </div>
  );
}
