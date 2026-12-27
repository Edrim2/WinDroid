import { useCallback, useEffect, useState } from "react";
import { DEFAULT_SETTINGS } from "../config/apps";
import type { WinDroidSettings } from "../types";

const KEY = "windroid.settings.v1";

export function loadSettings(): WinDroidSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<WinDroidSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: WinDroidSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Armazenamento indisponível.
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<WinDroidSettings>(() => loadSettings());

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const update = useCallback((patch: Partial<WinDroidSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const reset = useCallback(() => setSettings({ ...DEFAULT_SETTINGS }), []);

  return { settings, update, reset };
}
