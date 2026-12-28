import { Capacitor, registerPlugin } from "@capacitor/core";
import { isNativePlatform } from "./Storage";

export interface BrowserState {
  url?: string;
  title?: string;
  canGoBack?: boolean;
  canGoForward?: boolean;
}

export interface BrowserBounds {
  x: number;
  y: number;
  w: number;
  h: number;
  visible: boolean;
}

interface ListenerHandle {
  remove: () => Promise<void>;
}

export type BrowserEventData = BrowserState & { progress?: number };

export interface BrowserPlugin {
  open(o: { url: string; x: number; y: number; w: number; h: number }): Promise<void>;
  setBounds(o: BrowserBounds): Promise<void>;
  navigate(o: { url: string }): Promise<void>;
  goBack(): Promise<void>;
  goForward(): Promise<void>;
  reload(): Promise<void>;
  openExternal(o: { url: string }): Promise<void>;
  close(): Promise<void>;
  getState(): Promise<BrowserState>;
  addListener(
    event: "state" | "progress",
    cb: (data: BrowserEventData) => void
  ): Promise<ListenerHandle>;
}

const NativeBrowser = registerPlugin<BrowserPlugin>("Browser");

export function isNativeBrowser(): boolean {
  return isNativePlatform() && Capacitor.isPluginAvailable("Browser");
}

const noop = async () => undefined;

const WebBrowserStub: BrowserPlugin = {
  open: noop,
  setBounds: noop,
  navigate: noop,
  goBack: noop,
  goForward: noop,
  reload: noop,
  close: noop,
  openExternal: noop,
  async getState() {
    return {};
  },
  async addListener() {
    return { remove: noop };
  }
};

export const BrowserBridge: BrowserPlugin = isNativeBrowser() ? NativeBrowser : WebBrowserStub;

/** Esconde o WebView nativo enquanto o Menu Iniciar ou outro overlay do shell está aberto. */
let browserSuspended = false;
export function setBrowserSuspended(v: boolean): void {
  browserSuspended = v;
}
export function isBrowserSuspended(): boolean {
  return browserSuspended;
}

/** Transforma o texto da barra de endereço em URL navegável. */
export function toBrowserUrl(input: string): string {
  const text = input.trim();
  if (!text) return "https://www.google.com";
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(text)) return text;
  if (text.startsWith("about:")) return text;
  if (/^localhost(:\d+)?(\/.*)?$/.test(text)) return `http://${text}`;
  if (/^(\d{1,3}\.){3}\d{1,3}(:\d+)?(\/.*)?$/.test(text)) return `http://${text}`;
  // Domínio com aparência de endereço (ex.: exemplo.com, wikipedia.org/wiki/...)
  if (/^[^\s]+\.[a-zA-Z]{2,}(:\d+)?(\/.*)?$/.test(text) && !text.includes(" ")) {
    return `https://${text}`;
  }
  return `https://duckduckgo.com/?q=${encodeURIComponent(text)}`;
}
