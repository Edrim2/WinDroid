import { useEffect, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { ACCENT_COLORS, APP_ORDER, APP_REGISTRY } from "../config/apps";
import { pickFiles } from "../runtime/image";
import { WinSound } from "../runtime/sound";
import { WinStorage } from "../runtime/Storage";
import { getRuntimeInfo, WineBridge } from "../runtime/WineBridge";
import type {
  IconSize,
  RuntimeInfo,
  ThemeId,
  WallpaperFit,
  WallpaperId,
  WinDroidSettings
} from "../types";

type Section = "personalizar" | "tela" | "runtime" | "sistema";

const WALLPAPERS: { id: WallpaperId; label: string; preview: string }[] = [
  { id: "ltsc", label: "LTSC Azul", preview: "linear-gradient(140deg, #020a16, #0b4e96)" },
  { id: "bloom", label: "Bloom", preview: "linear-gradient(140deg, #041024, #6b3fa0)" },
  { id: "dark", label: "Escuro", preview: "linear-gradient(140deg, #0b0b0d, #29292e)" },
  { id: "light", label: "Claro", preview: "linear-gradient(140deg, #cfe6f8, #eaf4fb)" }
];

export function SettingsApp({
  settings,
  update,
  reset
}: {
  settings: WinDroidSettings;
  update: (patch: Partial<WinDroidSettings>) => void;
  reset: () => void;
}) {
  const [section, setSection] = useState<Section>("personalizar");
  const [runtime, setRuntime] = useState<RuntimeInfo | null>(null);
  const [notice, setNotice] = useState("");
  const [picking, setPicking] = useState(false);
  const [customPreview, setCustomPreview] = useState<string | null>(null);

  useEffect(() => {
    void getRuntimeInfo().then(setRuntime);
  }, []);

  useEffect(() => {
    let alive = true;
    void WinStoragePreview(settings.wallpaperCustom).then((url) => {
      if (alive) setCustomPreview(url);
    });
    return () => {
      alive = false;
    };
  }, [settings.wallpaperCustom]);

  const chooseWallpaper = async () => {
    setPicking(true);
    try {
      const files = await pickFiles("image/*");
      if (!files[0]) return;
      const path = await WinStorageSaveWallpaper(files[0]);
      update({ wallpaper: "custom", wallpaperCustom: path });
      WinSound.notify();
      setNotice("Papel de parede da galeria aplicado em qualidade original!");
    } catch {
      setNotice("Não foi possível carregar essa imagem.");
    } finally {
      setPicking(false);
    }
  };

  const refreshRuntime = async () => {
    setRuntime(await getRuntimeInfo());
    setNotice("Runtime verificado.");
  };

  const toggleShortcut = (id: (typeof APP_ORDER)[number]) => {
    const hidden = settings.hiddenShortcuts.includes(id);
    update({
      hiddenShortcuts: hidden
        ? settings.hiddenShortcuts.filter((x) => x !== id)
        : [...settings.hiddenShortcuts, id]
    });
  };

  return (
    <div className="settings-layout">
      <div className="settings-nav">
        {(["personalizar", "tela", "runtime", "sistema"] as Section[]).map((s) => (
          <button key={s} className={`settings-nav-item ${section === s ? "active" : ""}`} onClick={() => setSection(s)}>
            {s === "personalizar" ? "Temas e Papel" : s === "tela" ? "Tela Inicial e Barra" : s === "runtime" ? "Runtime Wine" : "Sistema"}
          </button>
        ))}
      </div>

      <div className="settings-body">
        {section === "personalizar" && (
          <>
            <h2 className="settings-title">Personalização</h2>

            <div className="settings-group">
              <span className="settings-label">Tema do Windows</span>
              <div className="settings-row" style={{ flexWrap: "wrap" }}>
                {(
                  [
                    { id: "light", label: "Claro" },
                    { id: "dark", label: "Escuro" },
                    { id: "black", label: "Preto OLED" }
                  ] as { id: ThemeId; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    className={`win-btn ${settings.theme === t.id ? "accent" : ""}`}
                    onClick={() => update({ theme: t.id, darkTaskbar: t.id !== "light" })}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 11, color: "var(--ui-muted)", marginTop: 6 }}>
                O tema muda janelas, menus, barra de tarefas e aplicativos. Preto OLED usa fundo #000 puro.
              </div>
            </div>

            <div className="settings-group">
              <span className="settings-label">Papel de parede</span>
              <div className="settings-row" style={{ flexWrap: "wrap" }}>
                {WALLPAPERS.map((w) => (
                  <button
                    key={w.id}
                    title={w.label}
                    onClick={() => update({ wallpaper: w.id })}
                    style={{
                      width: 62,
                      height: 42,
                      background: w.preview,
                      border: settings.wallpaper === w.id ? "3px solid var(--accent)" : "1px solid var(--ui-border)",
                      borderRadius: 2
                    }}
                  />
                ))}
                {customPreview && (
                  <button
                    title="Sua foto"
                    onClick={() => update({ wallpaper: "custom" })}
                    style={{
                      width: 62,
                      height: 42,
                      backgroundImage: `url("${customPreview}")`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                      border: settings.wallpaper === "custom" ? "3px solid var(--accent)" : "1px solid var(--ui-border)",
                      borderRadius: 2
                    }}
                  />
                )}
              </div>
              <div className="settings-row" style={{ marginTop: 10, flexWrap: "wrap" }}>
                <button className="win-btn accent" disabled={picking} onClick={() => void chooseWallpaper()}>
                  <ImagePlus size={15} /> {picking ? "Carregando..." : "Escolher da galeria"}
                </button>
                {settings.wallpaperCustom && (
                  <button
                    className="win-btn"
                    onClick={() => update({ wallpaper: "ltsc", wallpaperCustom: null })}
                  >
                    <Trash2 size={15} /> Remover foto
                  </button>
                )}
              </div>
              <div style={{ fontSize: 11, color: "var(--ui-muted)", marginTop: 6 }}>
                A foto é copiada sem recompressão para manter a qualidade original do celular.
              </div>

              <label className="settings-label" style={{ marginTop: 10 }}>Enquadramento</label>
              <select
                className="settings-field"
                value={settings.wallpaperFit}
                onChange={(e) => update({ wallpaperFit: e.target.value as WallpaperFit })}
              >
                <option value="cover">Preencher (recortar)</option>
                <option value="contain">Ajustar (inteira)</option>
                <option value="stretch">Esticar</option>
                <option value="center">Centralizar</option>
              </select>

              <label className="settings-label" style={{ marginTop: 10 }}>
                Escurecer papel de parede: {Math.round(settings.wallpaperDim * 100)}%
              </label>
              <input
                type="range"
                min={0}
                max={0.6}
                step={0.02}
                value={settings.wallpaperDim}
                onChange={(e) => update({ wallpaperDim: Number(e.target.value) })}
                style={{ width: "100%" }}
              />
            </div>

            <div className="settings-group">
              <span className="settings-label">Cor de destaque</span>
              <div className="settings-row" style={{ flexWrap: "wrap" }}>
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c}
                    className={`swatch ${settings.accent === c ? "active" : ""}`}
                    style={{ background: c }}
                    onClick={() => update({ accent: c })}
                    aria-label={`Cor ${c}`}
                  />
                ))}
              </div>
            </div>

            <div className="settings-group">
              <span className="settings-label">Animações e sons</span>
              <label className="settings-row">
                <input type="checkbox" checked={settings.animations} onChange={(e) => update({ animations: e.target.checked })} />
                <span>Ativar animações de janelas, menus e inicialização</span>
              </label>
              <label className="settings-row">
                <input type="checkbox" checked={settings.sounds} onChange={(e) => update({ sounds: e.target.checked })} />
                <span>Sons de interface (sintetizados, sem arquivos do Windows)</span>
              </label>
              <label className="settings-row">
                <input type="checkbox" checked={settings.bootAnimation} onChange={(e) => update({ bootAnimation: e.target.checked })} />
                <span>Exibir animação de inicialização</span>
              </label>
              <label className="settings-row">
                <input type="checkbox" checked={settings.showWatermark} onChange={(e) => update({ showWatermark: e.target.checked })} />
                <span>Exibir marca d'água "Windows 10 Enterprise LTSC"</span>
              </label>
            </div>

            <button className="win-btn" onClick={reset}>Restaurar padrões</button>
          </>
        )}

        {section === "tela" && (
          <>
            <h2 className="settings-title">Área de Trabalho e Barra de Tarefas</h2>

            <div className="settings-group">
              <span className="settings-label">Tamanho dos ícones da área de trabalho</span>
              <div className="settings-row">
                {(
                  [
                    { id: "small", label: "Pequeno" },
                    { id: "medium", label: "Médio" },
                    { id: "large", label: "Grande" }
                  ] as { id: IconSize; label: string }[]
                ).map((s) => (
                  <button key={s.id} className={`win-btn ${settings.iconSize === s.id ? "accent" : ""}`} onClick={() => update({ iconSize: s.id })}>
                    {s.label}
                  </button>
                ))}
              </div>
              <label className="settings-row" style={{ marginTop: 8 }}>
                <input type="checkbox" checked={settings.iconLabels} onChange={(e) => update({ iconLabels: e.target.checked })} />
                <span>Mostrar nomes abaixo dos ícones</span>
              </label>
              <label className="settings-row">
                <input type="checkbox" checked={settings.showDesktopIcons} onChange={(e) => update({ showDesktopIcons: e.target.checked })} />
                <span>Mostrar atalhos na área de trabalho</span>
              </label>
              <label className="settings-row">
                <input type="checkbox" checked={settings.desktopWidgets} onChange={(e) => update({ desktopWidgets: e.target.checked })} />
                <span>Mostrar widgets (relógio, calendário, sistema, notas rápidas)</span>
              </label>
            </div>

            <div className="settings-group">
              <span className="settings-label">Atalhos visíveis na área de trabalho</span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {APP_ORDER.map((id) => {
                  const shown = !settings.hiddenShortcuts.includes(id);
                  return (
                    <button key={id} className={`win-btn ${shown ? "accent" : ""}`} style={{ fontSize: 11 }} onClick={() => toggleShortcut(id)}>
                      {shown ? "✓ " : ""}{APP_REGISTRY[id].shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="settings-group">
              <span className="settings-label">Barra de tarefas</span>
              <div className="settings-row" style={{ flexWrap: "wrap" }}>
                <button className={`win-btn ${settings.taskbarAlign === "left" ? "accent" : ""}`} onClick={() => update({ taskbarAlign: "left" })}>
                  Ícones à esquerda
                </button>
                <button className={`win-btn ${settings.taskbarAlign === "center" ? "accent" : ""}`} onClick={() => update({ taskbarAlign: "center" })}>
                  Centralizar
                </button>
                <button className={`win-btn ${settings.taskbarPosition === "bottom" ? "accent" : ""}`} onClick={() => update({ taskbarPosition: "bottom" })}>
                  Embaixo
                </button>
                <button className={`win-btn ${settings.taskbarPosition === "top" ? "accent" : ""}`} onClick={() => update({ taskbarPosition: "top" })}>
                  Em cima
                </button>
              </div>
              <label className="settings-row" style={{ marginTop: 8 }}>
                <input type="checkbox" checked={settings.taskbarCompact} onChange={(e) => update({ taskbarCompact: e.target.checked })} />
                <span>Barra compacta</span>
              </label>
              <label className="settings-row">
                <input type="checkbox" checked={settings.taskbarTransparent} onChange={(e) => update({ taskbarTransparent: e.target.checked })} />
                <span>Transparência / blur</span>
              </label>
              <label className="settings-row">
                <input type="checkbox" checked={!settings.darkTaskbar} onChange={(e) => update({ darkTaskbar: !e.target.checked })} />
                <span>Barra de tarefas em modo claro</span>
              </label>
            </div>
          </>
        )}

        {section === "runtime" && (
          <>
            <h2 className="settings-title">Runtime Wine / Box64</h2>
            <div className="info-box" style={{ marginBottom: 14 }}>
              O WinDroid é o shell Windows 10 LTSC. Para executar programas Win32 (.exe)
              no Android, é necessário um runtime Wine + Box64 (por exemplo Winlator ou
              Mobox), instalado separadamente ou embutido em uma versão futura.
            </div>

            <div className="settings-group">
              <span className="settings-label">Status do runtime</span>
              <div className="settings-row">
                {runtime ? (
                  <span className={`badge ${runtime.available ? "ok" : "warn"}`}>
                    {runtime.available ? "Detectado" : "Não detectado"}
                  </span>
                ) : (
                  <span className="badge warn">Verificando...</span>
                )}
              </div>
              {runtime && <div style={{ fontSize: 12, color: "var(--ui-muted)", lineHeight: 1.5 }}>{runtime.details}</div>}
              <div className="settings-row" style={{ marginTop: 10 }}>
                <button className="win-btn" onClick={() => void refreshRuntime()}>Verificar novamente</button>
                <button className="win-btn" onClick={() => void WineBridge.openLauncherSettings().catch(() => setNotice("Nenhum runtime para abrir."))}>
                  Abrir runtime
                </button>
                <button className="win-btn" onClick={() => void WineBridge.requestStorageAccess()}>Permitir arquivos</button>
                <button className="win-btn accent" onClick={() => void WineBridge.openRuntimeInstaller()}>Instalar Winlator</button>
              </div>
            </div>

            <div className="settings-group">
              <span className="settings-label">Configuração da ponte nativa</span>
              <label className="settings-label">Pacote do launcher</label>
              <input className="settings-field" value={settings.launcherPackage} onChange={(e) => update({ launcherPackage: e.target.value })} />
              <label className="settings-label" style={{ marginTop: 8 }}>Atividade explícita (opcional)</label>
              <input className="settings-field" value={settings.launcherActivity} onChange={(e) => update({ launcherActivity: e.target.value })} />
              <label className="settings-label" style={{ marginTop: 8 }}>PREFIX do Wine</label>
              <input className="settings-field" value={settings.winePrefixPath} onChange={(e) => update({ winePrefixPath: e.target.value })} />
              <label className="settings-label" style={{ marginTop: 8 }}>Argumentos padrão para .exe</label>
              <input className="settings-field" value={settings.wineArgs} onChange={(e) => update({ wineArgs: e.target.value })} />
            </div>

            {notice && <div className="info-box">{notice}</div>}
          </>
        )}

        {section === "sistema" && (
          <>
            <h2 className="settings-title">Sistema</h2>
            <div className="settings-group">
              <div style={{ fontSize: 12, lineHeight: 1.9 }}>
                <div><strong>Editor:</strong> Windows 10 Enterprise LTSC (shell)</div>
                <div><strong>Build:</strong> 10.0.19044.1288</div>
                <div><strong>Plataforma:</strong> {runtime?.platform ?? "..."}</div>
                <div><strong>Versão do WinDroid:</strong> 0.4.0</div>
                <div><strong>Agente de usuário:</strong> {navigator.userAgent}</div>
              </div>
            </div>
            <div className="info-box">
              Este projeto é um shell inspirado no Windows 10, distribuído sob GPL-3.0.
              Não inclui nem redistribui arquivos do Microsoft Windows.
            </div>
          </>
        )}
      </div>
    </div>
  );
}

async function WinStoragePreview(path: string | null): Promise<string | null> {
  if (!path || path.startsWith("data:")) return path;
  try {
    return await WinStorage.readImageDataUrl(path);
  } catch {
    return null;
  }
}

async function WinStorageSaveWallpaper(file: File): Promise<string> {
  return WinStorage.saveOriginalImage(file, `wallpaper-${Date.now()}`);
}
