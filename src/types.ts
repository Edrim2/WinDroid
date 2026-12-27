export type AppId =
  | "explorer"
  | "notepad"
  | "calculator"
  | "cmd"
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
  payload?: Record<string, unknown>;
}

export type WallpaperId = "ltsc" | "bloom" | "dark" | "light";

export interface WinDroidSettings {
  wallpaper: WallpaperId;
  accent: string;
  darkTaskbar: boolean;
  showWatermark: boolean;
  bootAnimation: boolean;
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
}
