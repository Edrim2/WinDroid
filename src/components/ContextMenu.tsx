import type { ReactNode } from "react";

export interface MenuEntry {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  separatorBefore?: boolean;
}

export function ContextMenu({
  x,
  y,
  items,
  onClose
}: {
  x: number;
  y: number;
  items: MenuEntry[];
  onClose: () => void;
}) {
  const maxX = Math.max(8, window.innerWidth - 190);
  const maxY = Math.max(8, window.innerHeight - items.length * 36 - 20);

  return (
    <>
      <div
        style={{ position: "absolute", inset: 0, zIndex: 9499 }}
        onPointerDown={onClose}
      />
      <div
        className="context-menu"
        style={{ left: Math.min(x, maxX), top: Math.min(y, maxY) }}
      >
        {items.map((item) => (
          <div key={item.label}>
            {item.separatorBefore && <div className="context-sep" />}
            <button
              className="context-item"
              onClick={() => {
                onClose();
                item.onClick();
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
