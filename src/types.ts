export type AppId =
  | "explorer"
  | "browser"
  | "gallery"
  | "notepad"
  | "paint"
  | "calculator"
  | "minesweeper"
  | "media"
  | "cmd"
  | "taskmgr"
  | "settings"
  | "wine"
  | "about";

export interface WindowState {
  id: string;
  appId: AppId;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
  snap?: "left" | "right" | null;
  payload?: Record<string, unknown>;
}

export type WallpaperId = "ltsc" | "bloom" | "dark" | "light" | "custom";

export type ThemeId = "light" | "dark" | "black";
export type IconSize = "small" | "medium" | "large";
export type WallpaperFit = "cover" | "contain" | "stretch" | "center";

export interface WinDroidSettings {
  wallpaper: WallpaperId;
  /** Caminho do arquivo em /sdcard/windroid (ex.: /Pictures/wallpaper.jpg) ou data: URL legada. */
  wallpaperCustom: string | null;
  wallpaperFit: WallpaperFit;
  wallpaperDim: number;
  theme: ThemeId;
  iconSize: IconSize;
  iconLabels: boolean;
  showDesktopIcons: boolean;
  desktopWidgets: boolean;
  quickNotes: string;
  accent: string;
  darkTaskbar: boolean;
  showWatermark: boolean;
  bootAnimation: boolean;
  animations: boolean;
  sounds: boolean;
  taskbarAlign: "left" | "center";
  taskbarPosition: "bottom" | "top";
  taskbarCompact: boolean;
  taskbarTransparent: boolean;
  hiddenShortcuts: AppId[];
  launcherPackage: string;
  launcherActivity: string;
  winePrefixPath: string;
  wineArgs: string;
}

export interface RuntimeInfo {
  available: boolean;
  platform: "android" | "web";
  launchers: string[];
  prefixReady: boolean;
  version: string;
  details: string;
}

export interface FileEntry {
  name: string;
  path: string;
  type: "folder" | "file";
  size?: number;
  ext?: string;
}

export interface AppDefinition {
  id: AppId;
  name: string;
  shortName: string;
  description: string;
  category: "sistema" | "acessorio" | "runtime";
  defaultWidth: number;
  defaultHeight: number;
  singleInstance: boolean;
  tileColor?: string;
}

export interface SystemStatus {
  battery: number;
  charging: boolean;
  wifi: boolean;
  bluetooth: boolean;
  airplane: boolean;
  brightness: number;
  storageTotal: number;
  storageFree: number;
  memTotal: number;
  memAvailable: number;
  runningApps: { name: string; package: string; memoryMb: number }[];
}
