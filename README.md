# WinDroid

Interface **Windows 10 Enterprise LTSC** para Android, com gerenciador de janelas completo, personalização real da área de trabalho, **Navegador WebView nativo**, **Galeria com papel de parede em qualidade original**, **Paint**, **Campo Minado**, **Reprodutor de Mídia**, **Gerenciador de Tarefas**, Explorador (incluindo arquivos reais do celular), Bloco de Notas, Calculadora científica, CMD e uma ponte nativa (`WineBridge`) para executar aplicativos Win32 (`.exe`) via runtime **Wine + Box64** local (Winlator / Mobox).

> **Importante:** o WinDroid é um *shell* inspirado no Windows 10. Ele **não inclui, não baixa nem redistribui** o Microsoft Windows, e não é afiliado à Microsoft. Para rodar o Windows 10 Enterprise LTSC original é necessária licença válida da Microsoft. A execução de `.exe` depende de um runtime Wine/Box64 instalado no aparelho.

## O que há de novo na v0.4.0

1. **Navegador WebView nativo confiável** — User-Agent Chrome padrão (Google/YouTube não bloqueiam), página de erro com “Tentar novamente”, abertura de links externos/downloads, suporte a popups e botão **Abrir no navegador do celular**.
2. **Busca na web integrada** — digite qualquer termo no Menu Iniciar ou na barra de tarefas e toque em **“Pesquisar … na internet”** (ou pressione Enter) para abrir o navegador já com o resultado.
3. **Papel de parede sem perda de qualidade** — a foto escolhida é copiada/criada sem recompressão em `/sdcard/windroid/Pictures`, exibida em resolução original, com opções de enquadramento (Preencher/Ajustar/Esticar/Centralizar) e escurecimento.
4. **Três temas completos** — Claro, Escuro e **Preto OLED (#000)** aplicados a janelas, menus, barra de tarefas e aplicativos.
5. **Personalização da tela inicial** — tamanho dos ícones (Pequeno/Médio/Grande), mostrar/ocultar rótulos, escolher quais atalhos aparecem, widgets liga/desliga.
6. **Widgets do Windows** — relógio, calendário do mês, status real do sistema (bateria, RAM, Wi-Fi, armazenamento) e notas rápidas editáveis.
7. **Animações** — abertura de janelas, slide do Menu Iniciar, entrada de notificações, toasts, widgets e troca de papel de parede (com opção de ligar/desligar).
8. **Snap Assist (encaixe de janelas)** — arraste a janela até a borda esquerda/direita para ocupar metade da tela, com prévia visual; atalhos `Alt+←/→/↑/↓`.
9. **Barra de tarefas personalizável** — alinhar à esquerda ou centralizar, posição inferior ou superior, modo compacto, transparência/blur, tema claro/escuro e menu de contexto (toque longo/botão direito).
10. **Menu Iniciar com Live Tiles** — blocos coloridos, lista A-Z, busca de aplicativos + web, atalhos para Executar e Gerenciador de Tarefas, energia.
11. **Explorador conectado ao celular** — navegue de verdade em `DCIM`, `Pictures`, `Download`, `Documents` e `Music` via *Este Dispositivo*, com barra de endereço digitável, histórico voltar/avançar, prévia de imagem e **usar qualquer foto como papel de parede** sem perder qualidade.
12. **Gerenciador de Tarefas** — janelas abertas, processos Android em execução, encerrar tarefas e aba de desempenho com RAM, armazenamento, bateria e rede reais do aparelho (plugin `SystemBridge`).
13. **Central de Ações / Configurações Rápidas** — botões que abrem os painéis reais do Android (Wi-Fi, Bluetooth, modo avião, brilho, som, bateria, armazenamento) com status real.
14. **Executar (Win+R)** — `notepad`, `calc`, `mspaint`, `explorer`, `cmd`, `taskmgr`, `control`, `winver`, `minesweeper`, `msedge <url>`, caminho de `.exe` ou busca web.
15. **CMD avançado** — histórico (`↑`/`↓`), autocompletar (`Tab`), `tree`, `mkdir`, `del`, `wallpaper <imagem>`, `taskmgr`, `dir /sdcard/DCIM`.
16. **Calculadora científica** — modo padrão/científico (sin, cos, tan, √, x², xʸ, π, ln, 1/x) e histórico.
17. **Sons de interface sintetizados** — via WebAudio, sem arquivos proprietários, com opção de desativar.

## Aplicativos internos

- **Navegador** (WebView Android nativo dentro da janela; plugin `BrowserPlugin`)
- **Galeria de Fotos** (importa em qualidade original, visualiza e define papel de parede)
- **Paint** (desenho ao toque, PNG, papel de parede)
- **Campo Minado** (fácil/médio/difícil, bandeiras)
- **Reprodutor de Mídia** (MP3/OGG/WAV/M4A)
- **Explorador de Arquivos** (`C:\` → `/sdcard/windroid`, `D:\` → armazenamento real do celular)
- **Bloco de Notas**, **Calculadora**, **Prompt de Comando**, **Gerenciador de Tarefas**
- **Configurações** (temas, tela inicial, barra, papel de parede, runtime Wine)
- **WinDroid Runtime (Wine)** e **Sobre**

## Arquitetura

```
React 18 + Vite + TypeScript (UI do shell)
        │
        ├── @capacitor/filesystem  → /sdcard/windroid e armazenamento externo real
        ├── @capacitor/status-bar  → barra de status sem sobreposição
        ├── BrowserPlugin          → WebView nativo posicionado na janela
        ├── SystemBridgePlugin     → bateria/rede/RAM/armazenamento e painéis do Android
        └── WineBridgePlugin       → detecta Winlator/Mobox e lança .exe
```

Os plugins nativos ficam em `native/android/` e são espelhados em `android/app/src/main/java/br/com/edrim2/windroid/`.

## Como executar

Requisitos: Node.js 20+ e npm.

```bash
npm install
npm run dev            # prévia no navegador em http://127.0.0.1:5175
npm run build          # type-check + bundle de produção em dist/
```

### Instalar o APK

APKs gerados fora do repositório:
- `/root/projects/WinDroid-0.4.0.apk` — release assinado (recomendado)
- `/root/projects/WinDroid-debug.apk` — debug (atualiza por cima do debug anterior)

Envie para o celular, permita "instalar apps desconhecidos" e abra o arquivo.

### Gerar o APK

É necessário ter **JDK 17+** e **Android SDK (platform 34 + build-tools 34)** instalados, com `ANDROID_HOME` configurado.

```bash
npm run android:sync
./scripts/build-apk.sh debug     # ou: release
```

Em máquinas **x86_64** com SDK normal, `./gradlew assembleDebug` funciona direto. Neste ambiente (Ubuntu **arm64**), o `aapt2`/`zipalign` do SDK são binários x86_64 e rodam via `qemu-x86_64-static` com sysroot em `/opt/amd64-root`; `scripts/build-apk.sh` já passa `-Pandroid.aapt2FromMavenOverride`.

## Integração com Wine + Box64 (fase 2)

A ponte já detecta e aciona runtimes instalados (Winlator, Mobox). Para um **runtime embutido** no próprio WinDroid (sem depender de outro app), é necessário:

1. Compilar Wine (arm64) + Box64 + Mesa/VirGL + ALSA com Android NDK (r25+).
2. Empacotar o prefixo Wine e bibliotecas em um módulo/pacote separado (~700 MB – 1,5 GB), baixado sob demanda ou distribuído em APK split.
3. Implementar `com.windroid.runtime` (serviço/Activity que monta o container e executa `wine <exe>`), reconhecido pelo `WineBridgePlugin`.
4. Adicionar controles touch (teclado virtual, mouse virtual, gamepad) sobre a superfície do app Win32.

Detalhes em [`docs/WINE_RUNTIME.md`](docs/WINE_RUNTIME.md).
