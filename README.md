# WinDroid 5.0

**WinDroid** é um ambiente de trabalho completo rodando 100% no navegador — inspirado no Windows 11, com identidade própria. Escrito **à mão em HTML, CSS e JavaScript com módulos ES**: sem frameworks, sem bibliotecas e sem CDN. Funciona no GitHub Pages e **totalmente offline** via service worker.

> **Importante:** o WinDroid é um *shell* inspirado no Windows. Ele **não inclui, não baixa nem redistribui** o Microsoft Windows e não é afiliado à Microsoft.

## Recursos

- **Inicialização** — boot ≤ 3 s com logo animado, tela de bloqueio com relógio/data, login (senha decorativa) e menu de energia (bloquear, reiniciar, desligar).
- **Área de trabalho** — ícones arrastáveis com encaixe em grade, seleção múltipla retangular e menu de contexto (novo, renomear, copiar, colar, apagar, propriedades).
- **Barra de tarefas** — apps fixados e abertos com indicador e miniaturas, busca de apps e arquivos, Central de Ações (volume, brilho, tema, animações, acentos), notificações com histórico e calendário.
- **Janelas** — arrastar, redimensionar nas 8 direções, minimizar/maximizar/fechar, encaixe em metades e quartos, `Alt+Q` para trocar de janela e `Esc` para fechar menus.
- **Arquivos** — sistema de arquivos virtual em IndexedDB: pastas, lixeira, copiar, mover, busca, importar e exportar reais.
- **Design** — variáveis CSS (cores, espaçamentos múltiplos de 4 px, cantos, sombras), temas claro/escuro com 6 cores de destaque, fonte Segoe UI/system-ui, ícones SVG próprios (sem emoji), 6 papéis de parede em CSS e estados normal/hover/pressionado/foco/desativado em tudo.
- **Animações** — 150–250 ms, apenas `transform`/`opacity`, com opção de desligar tudo na Central de Ações.
- **Offline** — service worker com pré-cache de todo o sistema; funciona sem internet após a primeira visita.

## Aplicativos (11)

| App | Destaques |
| --- | --- |
| Explorador | árvore, lista, grade, breadcrumbs, histórico, lixeira, importar/exportar, busca |
| Bloco de Notas | abas, salvar/abrir, localizar/substituir |
| Calculadora | padrão, científica e histórico |
| Paint | pincel, borracha, formas, balde, desfazer, exporta PNG |
| Galeria | miniaturas, zoom e modo de slides |
| Player | músicas, playlist e visualizador |
| Relógio | alarme, cronômetro e temporizador |
| Calendário | eventos |
| Terminal | `help`, `ls`, `cd`, `mkdir`, `touch`, `cat`, `rm`, `mv`, `cp`, `clear` |
| Gerenciador de Tarefas | janelas e processos |
| Configurações | tema, papel de parede, usuário, idioma, restaurar |

## Jogos (emulação real)

Os jogos rodam em **emuladores escritos do zero**, não em reimplementações JavaScript dos jogos:

- **Emulador CHIP-8** (`web/games/chip8/`) — interpretador fiel (35 opcodes, fonte, timers, sprites XOR, áudio), montador simbólico de 2 passes e **5 ROMs** escritas em assembly: Pong, Breakout, Space Invaders, Snake e Dodge. Importa arquivos `.ch8` (binário ou hex).
- **Emulador WD-8** (`web/games/wd8/`) — console fictício WinDroid: CPU de 8 bits com 35 opcodes, 32 KB de RAM, VRAM 128×96 com 4 cores, montador próprio e **3 ROMs** em assembly: WD Racer, WD Whack e WD Breakout. Teclado virtual (setas/2 4 6 8), estados salvos e importação de `.wd8`.

## Estrutura

```
web/
├── core/      # núcleo: boot, janelas, barra, menu, arquivos (IndexedDB), eventos
├── ui/        # ícones SVG, tema, diálogos, menus, toasts
├── apps/      # 11 aplicativos (cada um em sua pasta com index.js + styles.css)
├── games/     # emuladores CHIP-8 e WD-8 (CPU, montador, ROMs, UI)
├── assets/    # logo, papéis de parede, CSS (tokens, base, janelas…)
├── sw.js      # service worker (offline)
└── index.html
```

Cada app/jogo registra **nome, ícone, tamanho mínimo, `open()` e `fechar()`** em `core/apps.js`.

## Como executar

Requisitos: Node.js 20+.

```bash
npm run dev     # prévia em http://127.0.0.1:4173
npm run check   # sintaxe de todos os módulos ES + imports/exports válidos
npm run smoke   # boot completo (boot → bloqueio → login → desktop) em jsdom
npm test        # check + smoke
```

### GitHub Pages

A raiz do repositório possui um `index.html` que redireciona para `web/`. Publique a branch principal em **Settings → Pages → Deploy from a branch** e o sistema carrega em `https://<usuario>.github.io/WinDroid/web/`.

### APK (Capacitor)

`capacitor.config.ts` aponta `webDir: "web"`, então o app Android usa exatamente este desktop:

```bash
npm run android:sync   # copia web/ para o projeto Android
```

## Versionamento

- **5.0.0** — reescrita completa em HTML/CSS/JS puro: desktop web, janelas, arquivos em IndexedDB, 11 apps, emuladores CHIP-8 e WD-8, offline.
- 0.4.x e anteriores — fase React/Capacitor com shell inspirado no Windows 10 (legado no histórico do git).
