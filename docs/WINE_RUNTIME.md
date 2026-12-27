# Runtime Wine + Box64 no Android

## Por que não dá para rodar Windows 10 LTSC dentro do app

- Android usa kernel Linux e não permite inicializar um Windows x86/x64 como processo comum.
- Emuladores de CPU x86 em JavaScript/WASM (v86) ou QEMU sem KVM são lentos demais para Windows 10 (ordem de grandeza: dezenas a centenas de vezes mais lentos que nativo; 4–8 GB de RAM necessários).
- Ports de Windows 10 ARM existem para poucos aparelhos Snapdragon e exigem bootloader desbloqueado, firmware/drivers específicos e dual-boot — não são um app.

A alternativa prática para rodar **programas Windows** no celular é **Wine + Box64**:
- **Box64** traduz instruções x86_64 para ARM64 (JIT, com performance razoável).
- **Wine** implementa as APIs Win32 sobre Linux.
- **Mesa/VirGL/Zink + ALSA/PulseAudio** fornecem gráficos e áudio.

Projetos de referência: Winlator (`com.winlator`), Mobox (`com.mobox.runner`).

## Como a ponte WinDroid funciona hoje

`WineBridgePlugin.java`:

| Método | Função |
| --- | --- |
| `getRuntime` | Verifica pacotes conhecidos via `PackageManager` e se `/sdcard/windroid/prefix` existe |
| `launchExecutable` | Recebe URI `content://` do `.exe`, argumentos e pacote/atividade do launcher; dispara `ACTION_VIEW` com `FLAG_GRANT_READ_URI_PERMISSION` |
| `openLauncherSettings` | Abre o app do runtime detectado |
| `requestStorageAccess` | Abre `ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION` (Android 11+) |
| `openRuntimeInstaller` | Abre a página de releases do Winlator |

No navegador (`npm run dev`), `WineBridge` usa uma implementação de fallback que apenas reporta status e não executa `.exe`.

### Configurando no Android

1. Instale o Winlator (ou outro runtime compatível) e configure um container Wine/Box64 nele.
2. No WinDroid, abra **Configurações → Runtime Wine** e verifique o status.
3. Conceda acesso aos arquivos (**Permitir arquivos**) e copie seus `.exe` para `/sdcard/windroid/Jogos`.
4. Ajuste o **Pacote do launcher** e, se necessário, a **Atividade explícita** (ex.: `com.winlator/com.winlator.MainActivity`).
5. Abra **Wine / Box64** no menu Iniciar e toque em **Abrir** ao lado do executável.

> A forma exata como cada versão do Winlator aceita um `.exe` por Intent varia. Caso o launcher não aceite `ACTION_VIEW`, informe a atividade/container específica nas configurações ou estenda `launchExecutable` para invocar o container diretamente.

## Próxima etapa: runtime embutido

Para o WinDroid passar a hospedar o próprio runtime (sem depender de outro APK):

1. **NDK r25+ / r27** + CMake + LLVM: compilar Box64 (`-DARM64=ON`), Wine `win64` + `win32` ( WoW64 opcional), Mesa (VirGL/Turnip) e fontes/ALSA.
2. **Rootfs**: criar `/sdcard/windroid/prefix` (drive_c + registry + dlls) e empacotar em arquivo `.tar.zst` baixado na primeira execução.
3. **Native Activity / SurfaceView**: renderizar a saída do Wine em uma `Surface` Android com EGL, receber eventos de toque/teclado e convertê-los para eventos X11/Wayland (Xvfb ou Weston embutido).
4. **Input virtual**: teclado na tela, mouse virtual (toque/absoluto), controles de gamepad e mapeamento de gestos.
5. **Registro do plugin**: trocar `launchExecutable` para iniciar o serviço `com.windroid.runtime` com `wine64 <caminho>` dentro do container.

Expectativa de tamanho: 700 MB a 1,5 GB de assets + ~2 GB livres para instalar programas. Compilação demorada e consumo de bateria elevado; recomendável apenas em aparelhos com 6 GB+ de RAM e Snapdragon 7xx/8xx ou Tensor/Exynos recentes.

## Licenças

Wine é LGPL-2.1+, Box64 é MIT, Mesa é MIT, Winlator é GPL-3.0. O WinDroid é GPL-3.0. Ao distribuir um pacote com esses componentes, inclua os avisos e códigos-fonte correspondentes a cada licença.
