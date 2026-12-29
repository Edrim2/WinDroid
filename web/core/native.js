/** Ponte opcional para os plugins nativos do APK WinDroid (no navegador, é no-op). */
function plugin(name) {
  return globalThis.Capacitor?.Plugins?.[name] ?? null;
}

export const native = {
  get isAndroid() {
    return Boolean(globalThis.Capacitor?.isNativePlatform?.() && globalThis.Capacitor?.getPlatform?.() === "android");
  },
  plugin,
  async call(name, method, args = {}) {
    const p = plugin(name);
    if (!p || typeof p[method] !== "function") return null;
    try {
      return await p[method](args);
    } catch (err) {
      console.warn(`[WinDroid] plugin ${name}.${method}`, err);
      return null;
    }
  },
  status: () => native.call("SystemBridge", "getStatus"),
  openSystemSettings: (panel) => native.call("SystemBridge", "openSystemSettings", { panel }),
  openExternal: (url) => native.call("Browser", "openExternal", { url }),
  launchExe: (path) => native.call("WineBridge", "launchExe", { path }),
  requestStorageAccess: () => native.call("WineBridge", "requestStorageAccess"),
  backButton: (cb) => {
    const app = plugin("App");
    if (!app?.addListener) return () => {};
    let handle = null;
    app.addListener("backButton", cb).then((h) => { handle = h; });
    return () => handle?.remove?.();
  }
};
