import { Capacitor, registerPlugin } from "@capacitor/core";
import { isNativePlatform } from "./Storage";
import type { SystemStatus } from "../types";

export type SystemPanel =
  | "wifi"
  | "bluetooth"
  | "display"
  | "sound"
  | "battery"
  | "airplane"
  | "apps"
  | "storage"
  | "developer"
  | "settings";

interface SystemBridgePlugin {
  getStatus(): Promise<SystemStatus>;
  openSystemSettings(o: { panel: SystemPanel }): Promise<void>;
  openApp(o: { package: string }): Promise<void>;
  killApp(o: { package: string }): Promise<void>;
}

const Native = registerPlugin<SystemBridgePlugin>("SystemBridge");

const EMPTY: SystemStatus = {
  battery: -1,
  charging: false,
  wifi: false,
  bluetooth: false,
  airplane: false,
  brightness: 50,
  storageTotal: 0,
  storageFree: 0,
  memTotal: 0,
  memAvailable: 0,
  runningApps: []
};

const Stub: SystemBridgePlugin = {
  async getStatus() {
    return EMPTY;
  },
  async openSystemSettings() {},
  async openApp() {},
  async killApp() {}
};

export const SystemBridge: SystemBridgePlugin =
  isNativePlatform() && Capacitor.isPluginAvailable("SystemBridge") ? Native : Stub;

export async function getSystemStatus(): Promise<SystemStatus> {
  try {
    return await SystemBridge.getStatus();
  } catch {
    return EMPTY;
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes < 0) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(v >= 100 || i < 2 ? 0 : 1)} ${units[i]}`;
}
