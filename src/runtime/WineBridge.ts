import { Capacitor, registerPlugin } from "@capacitor/core";
import { isNativePlatform, WinStorage } from "./Storage";
import { loadSettings } from "./useSettings";
import type { RuntimeInfo } from "../types";

export interface LaunchOptions {
  path: string;
  args?: string;
  launcherPackage?: string;
  launcherActivity?: string;
}

export interface LaunchResult {
  launched: boolean;
  message: string;
}

export interface WineBridgePlugin {
  getRuntime(): Promise<RuntimeInfo>;
  launchExecutable(options: LaunchOptions): Promise<LaunchResult>;
  openLauncherSettings(): Promise<void>;
  openRuntimeInstaller(): Promise<void>;
  requestStorageAccess(): Promise<void>;
}

const NativeBridge = registerPlugin<WineBridgePlugin>("WineBridge");

function webRuntime(): RuntimeInfo {
  return {
    available: false,
    platform: "web",
    launchers: [],
    prefixReady: false,
    version: "0.4.0 (shell web)",
    details:
      "Você está no modo navegador. No Android, o plugin WineBridge detecta " +
      "Winlator/Mobox e permite lançar .exe com Wine + Box64."
  };
}

const WebBridge: WineBridgePlugin = {
  async getRuntime() {
    return webRuntime();
  },

  async launchExecutable({ path }) {
    const runtime = webRuntime();
    return {
      launched: false,
      message: `${runtime.details} Arquivo selecionado: ${path}`
    };
  },

  async openLauncherSettings() {
    // Sem ação no navegador.
  },

  async openRuntimeInstaller() {
    window.open("https://github.com/brundev/Winlator/releases", "_blank", "noopener");
  },

  async requestStorageAccess() {
    // Sem permissão extra no navegador.
  }
};

export const WineBridge: WineBridgePlugin =
  Capacitor.isPluginAvailable("WineBridge") && isNativePlatform()
    ? NativeBridge
    : WebBridge;

export async function getRuntimeInfo(): Promise<RuntimeInfo> {
  if (!isNativePlatform()) return webRuntime();
  try {
    return await WineBridge.getRuntime();
  } catch (err) {
    return {
      available: false,
      platform: "android",
      launchers: [],
      prefixReady: false,
      version: "0.4.0",
      details: `Falha ao consultar o plugin nativo: ${String(err)}`
    };
  }
}

export async function launchExe(path: string): Promise<LaunchResult> {
  const settings = loadSettings();
  if (!isNativePlatform()) {
    return WineBridge.launchExecutable({
      path,
      args: settings.wineArgs,
      launcherPackage: settings.launcherPackage,
      launcherActivity: settings.launcherActivity
    });
  }
  try {
    const uri = await WinStorage.getNativeUri(path);
    return await WineBridge.launchExecutable({
      path: uri,
      args: settings.wineArgs,
      launcherPackage: settings.launcherPackage,
      launcherActivity: settings.launcherActivity
    });
  } catch (err) {
    return {
      launched: false,
      message: `Não foi possível resolver o caminho do arquivo: ${String(err)}`
    };
  }
}
