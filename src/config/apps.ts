import type { AppDefinition, AppId, WinDroidSettings } from "../types";

export const APP_REGISTRY: Record<AppId, AppDefinition> = {
  explorer: {
    id: "explorer",
    name: "Explorador de Arquivos",
    shortName: "Explorador",
    description: "Navegue pelas pastas e arquivos do dispositivo",
    category: "sistema",
    defaultWidth: 620,
    defaultHeight: 440,
    singleInstance: false
  },
  notepad: {
    id: "notepad",
    name: "Bloco de Notas",
    shortName: "Bloco de Notas",
    description: "Crie e edite arquivos de texto",
    category: "acessorio",
    defaultWidth: 520,
    defaultHeight: 400,
    singleInstance: false
  },
  calculator: {
    id: "calculator",
    name: "Calculadora",
    shortName: "Calculadora",
    description: "Calculadora padrão do Windows",
    category: "acessorio",
    defaultWidth: 330,
    defaultHeight: 450,
    singleInstance: true
  },
  cmd: {
    id: "cmd",
    name: "Prompt de Comando",
    shortName: "CMD",
    description: "Console de comandos do WinDroid",
    category: "sistema",
    defaultWidth: 580,
    defaultHeight: 380,
    singleInstance: true
  },
  settings: {
    id: "settings",
    name: "Configurações",
    shortName: "Configurações",
    description: "Personalização e runtime Wine/Box64",
    category: "sistema",
    defaultWidth: 620,
    defaultHeight: 450,
    singleInstance: true
  },
  wine: {
    id: "wine",
    name: "WinDroid Runtime (Wine)",
    shortName: "Wine / Box64",
    description: "Gerencie o runtime de aplicativos Windows e lance .exe",
    category: "runtime",
    defaultWidth: 600,
    defaultHeight: 460,
    singleInstance: true
  },
  about: {
    id: "about",
    name: "Sobre o WinDroid",
    shortName: "Sobre",
    description: "Informações do sistema e licença",
    category: "sistema",
    defaultWidth: 480,
    defaultHeight: 380,
    singleInstance: true
  }
};

export const APP_ORDER: AppId[] = [
  "explorer",
  "wine",
  "notepad",
  "calculator",
  "cmd",
  "settings",
  "about"
];

export const PINNED_TASKBAR: AppId[] = [
  "explorer",
  "wine",
  "notepad",
  "cmd",
  "settings"
];

export const DEFAULT_SETTINGS: WinDroidSettings = {
  wallpaper: "ltsc",
  accent: "#0078d4",
  darkTaskbar: true,
  showWatermark: true,
  bootAnimation: true,
  launcherPackage: "com.winlator",
  launcherActivity: "",
  winePrefixPath: "/sdcard/windroid/prefix",
  wineArgs: ""
};

export const ACCENT_COLORS = [
  "#0078d4",
  "#0063b1",
  "#0099bc",
  "#00b294",
  "#107c10",
  "#ffb900",
  "#e81123",
  "#e3008c",
  "#744da9",
  "#4c4a48"
];
