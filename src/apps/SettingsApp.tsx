import { useEffect, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { ACCENT_COLORS } from "../config/apps";
import { compressImageFile, pickFiles } from "../runtime/image";
import { getRuntimeInfo, WineBridge } from "../runtime/WineBridge";
import type { RuntimeInfo, WallpaperId, WinDroidSettings } from "../types";

type Section = "personalizar" | "runtime" | "sistema";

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

  const chooseWallpaper = async () => {
    setPicking(true);
    try {
      const files = await pickFiles("image/*");
      if (!files[0]) return;
      const dataUrl = await compressImageFile(files[0], 1600, 0.82);
      update({ wallpaper: "custom", wallpaperCustom: dataUrl });
      setNotice("Papel de parede da galeria aplicado!");
    } catch {
      setNotice("Não foi possível carregar essa imagem.");
    } finally {
      setPicking(false);
    }
  };

  useEffect(() => {
    void getRuntimeInfo().then(setRuntime);
  }, []);

  const refreshRuntime = async () => {
    const info = await getRuntimeInfo();
    setRuntime(info);
    setNotice("Runtime verificado.");
  };

  return (
    <div className="settings-layout">
      <div className="settings-nav">
        {(["personalizar", "runtime", "sistema"] as Section[]).map((s) => (
          <button
            key={s}
            className={`settings-nav-item ${section === s ? "active" : ""}`}
            onClick={() => setSection(s)}
          >
            {s === "personalizar" ? "Personalização" : s === "runtime" ? "Runtime Wine" : "Sistema"}
          </button>
        ))}
      </div>

      <div className="settings-body">
        {section === "personalizar" && (
          <>
            <h2 className="settings-title">Personalização</h2>
            <div className="settings-group">
              <span className="settings-label">Papel de parede da área de trabalho</span>
              <div className="settings-row">
                {WALLPAPERS.map((w) => (
                  <button
                    key={w.id}
                    title={w.label}
                    onClick={() => update({ wallpaper: w.id })}
                    style={{
                      width: 56,
                      height: 38,
                      background: w.preview,
                      border:
                        settings.wallpaper === w.id
                          ? "3px solid var(--accent)"
                          : "1px solid #bbb",
                      borderRadius: 2
                    }}
                  />
                ))}
              </div>
              <div className="settings-row" style={{ marginTop: 10, flexWrap: "wrap" }}>
                {settings.wallpaperCustom && (
                  <button
                    title="Papel de parede da galeria"
                    onClick={() => update({ wallpaper: "custom" })}
                    style={{
                      width: 56,
                      height: 38,
                      backgroundImage: `url("${settings.wallpaperCustom}")`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                      border: settings.wallpaper === "custom" ? "3px solid var(--accent)" : "1px solid #bbb",
                      borderRadius: 2
                    }}
                  />
                )}
                <button className="win-btn accent" disabled={picking} onClick={() => void chooseWallpaper()}>
                  <ImagePlus size={15} /> {picking ? "Carregando..." : "Escolher da galeria"}
                </button>
                {settings.wallpaperCustom && (
                  <button
                    className="win-btn"
                    title="Remover foto"
                    onClick={() => update({ wallpaper: "ltsc", wallpaperCustom: null })}
                  >
                    <Trash2 size={15} /> Remover
                  </button>
                )}
              </div>
              <div style={{ fontSize: 11, color: "#666", marginTop: 6 }}>
                Escolha qualquer foto salva na galeria do celular, ou abra o app Galeria e toque em
                “Usar como papel de parede”.
              </div>
            </div>

            <div className="settings-group">
              <span className="settings-label">Cor de destaque</span>
              <div className="settings-row">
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
              <span className="settings-label">Barra de tarefas e menu Iniciar</span>
              <label className="settings-row">
                <input
                  type="checkbox"
                  checked={!settings.darkTaskbar}
                  onChange={(e) => update({ darkTaskbar: !e.target.checked })}
                />
                <span>Modo claro</span>
              </label>
              <label className="settings-row">
                <input
                  type="checkbox"
                  checked={settings.showWatermark}
                  onChange={(e) => update({ showWatermark: e.target.checked })}
                />
                <span>Exibir marca d'água "Windows 10 Enterprise LTSC"</span>
              </label>
              <label className="settings-row">
                <input
                  type="checkbox"
                  checked={settings.bootAnimation}
                  onChange={(e) => update({ bootAnimation: e.target.checked })}
                />
                <span>Exibir animação de inicialização</span>
              </label>
            </div>

            <button className="win-btn" onClick={reset}>
              Restaurar padrões
            </button>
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
              {runtime && (
                <div style={{ fontSize: 12, color: "#555", lineHeight: 1.5 }}>
                  {runtime.details}
                </div>
              )}
              <div className="settings-row" style={{ marginTop: 10 }}>
                <button className="win-btn" onClick={() => void refreshRuntime()}>
                  Verificar novamente
                </button>
                <button
                  className="win-btn"
                  onClick={() => void WineBridge.openLauncherSettings().catch(() => setNotice("Nenhum runtime para abrir."))}
                >
                  Abrir runtime
                </button>
                <button
                  className="win-btn"
                  onClick={() => void WineBridge.requestStorageAccess()}
                >
                  Permitir arquivos
                </button>
                <button
                  className="win-btn accent"
                  onClick={() => void WineBridge.openRuntimeInstaller()}
                >
                  Instalar Winlator
                </button>
              </div>
            </div>

            <div className="settings-group">
              <span className="settings-label">Configuração da ponte nativa</span>
              <label className="settings-label">Pacote do launcher</label>
              <input
                className="settings-field"
                value={settings.launcherPackage}
                onChange={(e) => update({ launcherPackage: e.target.value })}
                placeholder="com.winlator"
              />
              <label className="settings-label" style={{ marginTop: 8 }}>
                Atividade explícita (opcional)
              </label>
              <input
                className="settings-field"
                value={settings.launcherActivity}
                onChange={(e) => update({ launcherActivity: e.target.value })}
                placeholder="com.winlator/com.winlator.MainActivity"
              />
              <label className="settings-label" style={{ marginTop: 8 }}>
                PREFIX do Wine
              </label>
              <input
                className="settings-field"
                value={settings.winePrefixPath}
                onChange={(e) => update({ winePrefixPath: e.target.value })}
              />
              <label className="settings-label" style={{ marginTop: 8 }}>
                Argumentos padrão para .exe
              </label>
              <input
                className="settings-field"
                value={settings.wineArgs}
                onChange={(e) => update({ wineArgs: e.target.value })}
                placeholder="ex.: -opengl"
              />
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
                <div><strong>Versão do WinDroid:</strong> 0.3.0</div>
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
