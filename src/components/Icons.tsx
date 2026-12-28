import type { AppId } from "../types";

export function WindowsLogo({ size = 20, color = "#fff" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M2 4.5 11 3.2v8.3H2V4.5Zm10-1.4L22 1.5v9.9H12V3.1ZM2 12.5h9v8.3L2 19.5v-7Zm10 0h10v9.9l-10-1.3v-8.6Z" />
    </svg>
  );
}

export function AppIcon({ appId, size = 28 }: { appId: AppId; size?: number }) {
  switch (appId) {
    case "explorer":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <path d="M4 13a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V13Z" fill="#f2c14e" />
          <path d="M4 19h40v19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V19Z" fill="#ffd96b" />
          <rect x="14" y="24" width="20" height="12" rx="1" fill="#0078d4" />
          <rect x="16" y="26" width="16" height="8" fill="#7dc4f0" />
        </svg>
      );
    case "browser":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="19" fill="#0a84ff" />
          <path d="M24 7c6 5 9 11 9 17 0 4-2 8-5 11h-8c-3-3-5-7-5-11 0-6 3-12 9-17Z" fill="#7cc4ff" opacity="0.85" />
          <path d="M8 20h32M8 28h32" stroke="#fff" strokeWidth="2" opacity="0.7" />
          <path d="M14 36c4-10 11-16 26-19" stroke="#ffd23f" strokeWidth="4" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "gallery":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="5" y="9" width="38" height="30" rx="3" fill="#fff" stroke="#5b8fb9" strokeWidth="2" />
          <rect x="9" y="13" width="30" height="22" fill="#8fd3f4" />
          <circle cx="17" cy="20" r="3.5" fill="#ffd23f" />
          <path d="M9 35l9-9 7 6 6-5 8 8H9Z" fill="#2e8b57" />
        </svg>
      );
    case "paint":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="5" y="7" width="38" height="30" rx="2" fill="#fff" stroke="#888" strokeWidth="2" />
          <path d="M11 31c4-9 9-13 14-9s6-5 11-4" stroke="#e81123" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="16" cy="16" r="3" fill="#ffb900" />
          <circle cx="25" cy="14" r="3" fill="#0078d4" />
          <circle cx="34" cy="17" r="3" fill="#107c10" />
          <path d="M27 42c0-4 3-6 7-6 3 0 5 2 5 4s-2 3-5 3c-2 0-3 1-3 2 0 1-1 1-2 1s-2-1-2-4Z" fill="#7a4b2a" />
        </svg>
      );
    case "minesweeper":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="5" y="5" width="38" height="38" rx="3" fill="#c0c0c0" stroke="#808080" strokeWidth="2" />
          <circle cx="24" cy="26" r="9" fill="#111" />
          <path d="M24 11v30M9 26h30" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="20" cy="22" r="2.2" fill="#fff" />
        </svg>
      );
    case "media":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="19" fill="#5c2d91" />
          <circle cx="24" cy="24" r="14" fill="none" stroke="#c9a6ff" strokeWidth="2" />
          <path d="M20 15v18l15-9-15-9Z" fill="#fff" />
        </svg>
      );
    case "wine":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="4" fill="#6b3fa0" />
          <path d="M12 12h24v7c0 7-4 11-10 12v5h7v3H15v-3h7v-5c-6-1-10-5-10-12v-7Z" fill="#f3e9ff" />
          <circle cx="34" cy="14" r="3" fill="#f3e9ff" />
        </svg>
      );
    case "notepad":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="9" y="6" width="30" height="36" rx="2" fill="#fff" stroke="#9ab4c8" strokeWidth="2" />
          <rect x="9" y="6" width="30" height="7" fill="#0078d4" />
          <g stroke="#8aa8c0" strokeWidth="2">
            <line x1="14" y1="20" x2="34" y2="20" />
            <line x1="14" y1="26" x2="34" y2="26" />
            <line x1="14" y1="32" x2="28" y2="32" />
          </g>
        </svg>
      );
    case "calculator":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="9" y="5" width="30" height="38" rx="3" fill="#3a3a3a" />
          <rect x="13" y="9" width="22" height="9" fill="#c8e6c9" />
          <g fill="#d8d8d8">
            <rect x="13" y="21" width="6" height="5" /><rect x="21" y="21" width="6" height="5" />
            <rect x="29" y="21" width="6" height="5" /><rect x="13" y="28" width="6" height="5" />
            <rect x="21" y="28" width="6" height="5" /><rect x="29" y="28" width="6" height="5" />
            <rect x="13" y="35" width="6" height="5" /><rect x="21" y="35" width="6" height="5" />
          </g>
          <rect x="29" y="35" width="6" height="5" fill="#0078d4" />
        </svg>
      );
    case "cmd":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="4" y="8" width="40" height="32" rx="2" fill="#1a1a1a" stroke="#666" strokeWidth="2" />
          <rect x="4" y="8" width="40" height="6" fill="#0078d4" />
          <path d="m11 21 6 4-6 4m9 0h11" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "taskmgr":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="4" y="8" width="40" height="32" rx="2" fill="#1f1f1f" stroke="#666" strokeWidth="2" />
          <path d="M9 14h30v20H9Z" fill="#0d1f30" />
          <path d="M13 30l5-7 5 4 5-9 6 5" stroke="#39d353" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M13 17h22" stroke="#0078d4" strokeWidth="1.5" opacity="0.6" />
        </svg>
      );
    case "settings":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="17" fill="#7a7a7a" />
          <circle cx="24" cy="24" r="11" fill="#d0d0d0" />
          <circle cx="24" cy="24" r="6" fill="#0078d4" />
          <g fill="#7a7a7a">
            <rect x="22" y="3" width="4" height="9" /><rect x="22" y="36" width="4" height="9" />
            <rect x="3" y="22" width="9" height="4" /><rect x="36" y="22" width="9" height="4" />
          </g>
        </svg>
      );
    case "about":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="18" fill="#0078d4" />
          <circle cx="24" cy="15" r="2.6" fill="#fff" />
          <rect x="22" y="20" width="4" height="15" rx="2" fill="#fff" />
        </svg>
      );
  }
}

export function FileIcon({ ext, isFolder }: { ext?: string; isFolder: boolean }) {
  if (isFolder) {
    return (
      <svg width="32" height="32" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M4 13a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V13Z" fill="#f2c14e" />
        <path d="M4 19h40v19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V19Z" fill="#ffd96b" />
      </svg>
    );
  }
  if (ext === "exe" || ext === "bat") {
    return (
      <svg width="32" height="32" viewBox="0 0 48 48" aria-hidden="true">
        <rect x="7" y="5" width="34" height="38" rx="2" fill="#f3f3f3" stroke="#999" strokeWidth="1.5" />
        <rect x="7" y="5" width="34" height="8" fill="#6b3fa0" />
        <text x="24" y="33" textAnchor="middle" fontSize="13" fontWeight="700" fill="#6b3fa0">
          EXE
        </text>
      </svg>
    );
  }
  return (
    <svg width="32" height="32" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M10 5h20l9 9v29H10V5Z" fill="#fff" stroke="#999" strokeWidth="1.5" />
      <path d="M30 5v9h9" fill="#e0e0e0" stroke="#999" strokeWidth="1.5" />
      <g stroke="#9ab4c8" strokeWidth="2">
        <line x1="15" y1="22" x2="33" y2="22" />
        <line x1="15" y1="28" x2="33" y2="28" />
        <line x1="15" y1="34" x2="26" y2="34" />
      </g>
    </svg>
  );
}
