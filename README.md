# WinDroid

Interface **Windows 10 Enterprise LTSC** para Android, com gerenciador de janelas, menu Iniciar, barra de tarefas, **Navegador (WebView nativo)**, **Galeria com papel de parede da sua galeria**, **Paint**, **Campo Minado**, **Reprodutor de Mídia**, Explorador, Bloco de Notas, Calculadora e Prompt de Comando — e uma ponte nativa (`WineBridge`) para executar aplicativos Win32 (`.exe`) através de um runtime **Wine + Box64** local (Winlator / Mobox).

> **Importante:** o WinDroid é um *shell* inspirado no Windows 10. Ele **não inclui, não baixa nem redistribui** o Microsoft Windows, e não é afiliado à Microsoft. Para rodar o Windows 10 Enterprise LTSC original é necessária licença válida da Microsoft. A execução de `.exe` depende de um runtime Wine/Box64 instalado no aparelho.

## Recursos

- Área de trabalho com papéis de parede estilo LTSC **ou qualquer foto da galeria do celular**, atalhos, menu de contexto (toque longo ou botão direito) e marca d'água de build.
- Gerenciador de janelas com **arrastar pelo título**, **redimensionar** (borda direita, inferior e canto), **duplo toque** no título para maximizar/restaurar, **arrastar janela maximizada** para restaurá-la, minimizar, fechar, foco e integração com a barra de tarefas.
- Menu Iniciar estilo LTSC (lista de aplicativos, pesquisa sem acento com sinônimos, trilha lateral, bloquear/reiniciar/desligar).
- Barra de tarefas com Iniciar, Pesquisar, Modo de Tarefas, aplicativos fixados/abertos, bandeja e painel de relógio/ações rápidas.
- Tela de inicialização, bloqueio e desligamento.
- Aplicativos internos:
  - **Navegador** (WebView Android nativo dentro da janela: voltar/avanzar/recarregar, barra de endereço, favoritos; plugin `BrowserPlugin`)
  - **Galeria de Fotos** (importa fotos da galeria para `/sdcard/windroid/Pictures`, visualiza e define qualquer uma como papel de parede)
  - **Paint** (desenho ao toque, cores, borracha, desfazer, salvar e usar como papel de parede)
  - **Campo Minado** (fácil/médio/difícil, bandeiras por toque longo)
  - **Reprodutor de Mídia** (playlist de MP3/OGG/WAV/M4A do celular)
  - **Explorador de Arquivos** (`C:\...` mapeado para `/sdcard/windroid` no Android; sistema de arquivos de demonstração no navegador)
  - **Bloco de Notas** (abrir/salvar `.txt`)
  - **Calculadora**
  - **Prompt de Comando** (`help`, `dir`, `cd`, `type`, `echo`, `start`, `wine`, `systeminfo`, `ver`, `whoami`, `ipconfig`, `date`, `time`, `cls`, `exit`)
  - **Configurações** (personalização, papel de parede da galeria, cor de destaque, tema, parâmetros da ponte Wine)
  - **WinDroid Runtime (Wine)** (detecta runtimes, lista `.exe` e lança via ponte nativa)
  - **Sobre**

## Arquitetura

```
React 18 + Vite + TypeScript (UI do shell)
        │
        ├── @capacitor/filesystem  → arquivos em /sdcard/windroid
        ├── @capacitor/status-bar  → imersão na barra do sistema
        ├── BrowserPlugin (plugin Capacitor) → WebView nativo posicionado na janela
        └── WineBridge (plugin Capacitor customizado)
                 │
                 ├── detecta Winlator / Mobox / com.windroid.runtime
                 ├── solicita acesso aos arquivos (Android 11+)
                 └── envia .exe + argumentos ao runtime Wine + Box64
```

O plugin nativo está em `native/android/WineBridgePlugin.java` (espelhado em `android/app/src/main/java/br/com/edrim2/windroid/WineBridgePlugin.java`).

## Como executar

Requisitos: Node.js 20+ e npm.

```bash
npm install
npm run dev            # prévia no navegador em http://127.0.0.1:5175
npm run build          # type-check + bundle de produção em dist/
```

### Instalar o APK

O APK de depuração fica em `/root/projects/WinDroid-debug.apk` (fora do repositório) e também em `android/app/build/outputs/apk/debug/app-debug.apk`. Envie para o celular, permita "instalar apps desconhecidos" e abra o arquivo. Para atualizar, basta instalar por cima (mesma assinatura).

### Gerar o APK

É necessário ter **JDK 17+** e **Android SDK (platform 34 + build-tools 34)** instalados, com `ANDROID_HOME` configurado.

```bash
npm run android:sync
./scripts/build-apk.sh debug     # ou: release
```

O APK será gerado em `android/app/build/outputs/apk/debug/app-debug.apk`.

Em máquinas **x86_64** com SDK normal, `./gradlew assembleDebug` funciona direto. Neste ambiente (Ubuntu **arm64**), o `aapt2`/`zipalign` do SDK são binários x86_64 e rodam via `qemu-x86_64-static` com um sysroot em `/opt/amd64-root`; o script `scripts/build-apk.sh` já passa `-Pandroid.aapt2FromMavenOverride` apontando para o wrapper.

## Integração com Wine + Box64 (fase 2)

A ponte já detecta e aciona runtimes instalados (Winlator, Mobox). Para um **runtime embutido** no próprio WinDroid (sem depender de outro app), é necessário:

1. Compilar Wine (arm64) + Box64 + Mesa/VirGL + ALSA com Android NDK (r25+).
2. Empacotar o prefixo Wine e bibliotecas em um módulo/pacote separado (~700 MB – 1,5 GB), baixado sob demanda ou distribuído em APK split.
3. Implementar `com.windroid.runtime` (serviço/Activity que monta o container e executa `wine <exe>`), reconhecido pelo `WineBridgePlugin`.
4. Adicionar controles touch (teclado virtual, mouse virtual, gamepad) sobre a superfície do app Win32.

Detalhes em [`docs/WINE_RUNTIME.md`](docs/WINE_RUNTIME.md).

## Estrutura

```
src/
  App.tsx                  shell, gerenciador de janelas, energia
  components/              Desktop/Taskbar/StartMenu/WindowFrame/ContextMenu/Icons/BootScreen
  apps/                    aplicativos internos
  runtime/                 Storage, WineBridge, useSettings
  styles/                  base.css, windows.css
  config/apps.ts           registro de aplicativos e padrões
native/android/            código-fonte do plugin WineBridge
android/                   projeto Android gerado pelo Capacitor
docs/                      notas de arquitetura e runtime
```

## Licença

GNU General Public License v3.0 — veja [LICENSE](LICENSE).

Marcas: Windows e Windows 10 são marcas registradas da Microsoft Corporation. WinDroid é um projeto independente e não é endossado pela Microsoft.
