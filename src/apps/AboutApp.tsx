import { WindowsLogo } from "../components/Icons";

export function AboutApp() {
  return (
    <div className="app-root" style={{ padding: 18, overflowY: "auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
        <WindowsLogo size={40} color="#0078d4" />
        <div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>WinDroid</div>
          <div style={{ fontSize: 12, color: "#666" }}>
            Interface Windows 10 Enterprise LTSC para Android · v0.3.0
          </div>
        </div>
      </div>

      <div className="info-box" style={{ marginBottom: 14 }}>
        <strong>Sobre este projeto</strong><br />
        O WinDroid reproduz a experiência visual e o fluxo de trabalho do Windows 10
        Enterprise LTSC em um dispositivo Android, com gerenciador de janelas, menu
        Iniciar, Explorador, Navegador (WebView), Galeria, Paint, Campo Minado,
        Reprodutor de Mídia, Bloco de Notas, Calculadora e Prompt de Comando.
        <br /><br />
        Programas Win32 (.exe) são executados por meio de um runtime Wine + Box64
        instalado separadamente (Winlator / Mobox) através da ponte nativa WineBridge.
      </div>

      <div style={{ fontSize: 12, lineHeight: 1.8, color: "#444" }}>
        <div><strong>Build exibida:</strong> 10.0.19044.1288 (LTSC 2021)</div>
        <div><strong>Licença do WinDroid:</strong> GNU GPL v3</div>
        <div><strong>Código-fonte:</strong> github.com/Edrim2/WinDroid</div>
      </div>

      <div
        style={{
          marginTop: 16,
          padding: 10,
          background: "#f5f5f5",
          fontSize: 11,
          color: "#666",
          lineHeight: 1.5
        }}
      >
        Aviso: WinDroid não é um produto da Microsoft e não inclui arquivos, imagens
        ou licenças do Microsoft Windows. "Windows" é marca registrada da Microsoft
        Corporation. Para usar o Windows 10 Enterprise LTSC de verdade, é necessária
        licença válida da Microsoft.
      </div>
    </div>
  );
}
