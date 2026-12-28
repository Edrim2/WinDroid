import type { AppDefinition, AppId, WinDroidSettings } from "../types";

export const APP_REGISTRY: Record<AppId, AppDefinition> = {
  explorer: {
    id: "explorer",
    name: "Explorador de Arquivos",
    shortName: "Explorador",
    description: "Navegue pelas pastas e arquivos do celular",
    category: "sistema",
    defaultWidth: 660,
    defaultHeight: 470,
    singleInstance: false,
    tileColor: "#e6a100"
  },
  browser: {
    id: "browser",
    name: "Navegador",
    shortName: "Navegador",
    description: "Navegue na internet (WebView nativo)",
    category: "acessorio",
    defaultWidth: 720,
    defaultHeight: 540,
    singleInstance: false,
    tileColor: "#0078d4"
  },
  gallery: {
    id: "gallery",
    name: "Galeria de Fotos",
    shortName: "Galeria",
    description: "Veja fotos e use como papel de parede",
    category: "acessorio",
    defaultWidth: 620,
    defaultHeight: 470,
    singleInstance: true,
    tileColor: "#00a4ef"
  },
  notepad: {
    id: "notepad",
    name: "Bloco de Notas",
    shortName: "Bloco de Notas",
    description: "Crie e edite arquivos de texto",
    category: "acessorio",
    defaultWidth: 540,
    defaultHeight: 420,
    singleInstance: false,
    tileColor: "#4c4a48"
  },
  paint: {
    id: "paint",
    name: "Paint",
    shortName: "Paint",
    description: "Desenhe e salve imagens",
    category: "acessorio",
    defaultWidth: 640,
    defaultHeight: 480,
    singleInstance: false,
    tileColor: "#ca5010"
  },
  calculator: {
    id: "calculator",
    name: "Calculadora",
    shortName: "Calculadora",
    description: "Calculadora padrão e científica",
    category: "acessorio",
    defaultWidth: 340,
    defaultHeight: 460,
    singleInstance: true,
    tileColor: "#2b579a"
  },
  minesweeper: {
    id: "minesweeper",
    name: "Campo Minado",
    shortName: "Campo Minado",
    description: "O clássico jogo de deduzir as minas",
    category: "acessorio",
    defaultWidth: 390,
    defaultHeight: 460,
    singleInstance: true,
    tileColor: "#107c10"
  },
  media: {
    id: "media",
    name: "Reprodutor de Mídia",
    shortName: "Mídia",
    description: "Reproduza músicas e áudios do celular",
    category: "acessorio",
    defaultWidth: 450,
    defaultHeight: 390,
    singleInstance: true,
    tileColor: "#744da9"
  },
  cmd: {
    id: "cmd",
    name: "Prompt de Comando",
    shortName: "CMD",
    description: "Console de comandos do WinDroid",
    category: "sistema",
    defaultWidth: 600,
    defaultHeight: 400,
    singleInstance: true,
    tileColor: "#1b1b1b"
  },
  taskmgr: {
    id: "taskmgr",
    name: "Gerenciador de Tarefas",
    shortName: "Tarefas",
    description: "Processos, desempenho e memória do dispositivo",
    category: "sistema",
    defaultWidth: 620,
    defaultHeight: 460,
    singleInstance: true,
    tileColor: "#0063b1"
  },
  settings: {
    id: "settings",
    name: "Configurações",
    shortName: "Configurações",
    description: "Personalização, temas, papel de parede e Wine",
    category: "sistema",
    defaultWidth: 660,
    defaultHeight: 490,
    singleInstance: true,
    tileColor: "#0078d4"
  },
  wine: {
    id: "wine",
    name: "WinDroid Runtime (Wine)",
    shortName: "Wine / Box64",
    description: "Gerencie o runtime de aplicativos Windows e lance .exe",
    category: "runtime",
    defaultWidth: 610,
    defaultHeight: 470,
    singleInstance: true,
    tileColor: "#e81123"
  },
  about: {
    id: "about",
    name: "Sobre o WinDroid",
    shortName: "Sobre",
    description: "Informações do sistema e licença",
    category: "sistema",
    defaultWidth: 490,
    defaultHeight: 390,
    singleInstance: true,
    tileColor: "#4c4a48"
  }
};

export const APP_ORDER: AppId[] = [
  "explorer",
  "browser",
  "gallery",
  "wine",
  "notepad",
  "paint",
  "calculator",
  "minesweeper",
  "media",
  "cmd",
  "taskmgr",
  "settings",
  "about"
];

export const PINNED_TASKBAR: AppId[] = [
  "explorer",
  "browser",
  "gallery",
  "media",
  "notepad",
  "settings"
];

export const LIVE_TILES: AppId[] = ["browser", "gallery", "paint", "media", "minesweeper", "calculator", "wine", "explorer"];

export const DEFAULT_SETTINGS: WinDroidSettings = {
  wallpaper: "ltsc",
  wallpaperCustom: null,
  wallpaperFit: "cover",
  wallpaperDim: 0.12,
  theme: "dark",
  iconSize: "medium",
  iconLabels: true,
  showDesktopIcons: true,
  desktopWidgets: true,
  quickNotes: "Minhas notas rápidas\n• Arraste uma janela para a borda para encaixar\n• Toque com 2 dedos / toque longo no desktop para personalizar",
  accent: "#0078d4",
  darkTaskbar: true,
  showWatermark: true,
  bootAnimation: true,
  animations: true,
  sounds: true,
  taskbarAlign: "left",
  taskbarPosition: "bottom",
  taskbarCompact: false,
  taskbarTransparent: false,
  hiddenShortcuts: [],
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
