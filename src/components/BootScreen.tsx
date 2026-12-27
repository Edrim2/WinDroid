import { useEffect } from "react";
import { WindowsLogo } from "./Icons";

export function BootScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 1700);
    return () => window.clearTimeout(t);
  }, [onDone]);

  return (
    <div className="boot-screen" onClick={onDone}>
      <WindowsLogo size={64} />
      <div className="boot-spinner" />
      <div className="boot-title">Windows 10 Enterprise LTSC</div>
      <div className="boot-sub">WinDroid · toque para pular</div>
    </div>
  );
}
