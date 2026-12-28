import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Globe,
  Home,
  RotateCw,
  Search,
  ExternalLink,
  Star
} from "lucide-react";
import { BrowserBridge, isBrowserSuspended, isNativeBrowser, toBrowserUrl, type BrowserState } from "../runtime/BrowserBridge";

const HOME_URL = "https://www.google.com";

const BOOKMARKS = [
  { label: "Google", url: "https://www.google.com" },
  { label: "YouTube", url: "https://m.youtube.com" },
  { label: "Wikipedia", url: "https://pt.m.wikipedia.org" },
  { label: "GitHub", url: "https://github.com" },
  { label: "Gmail", url: "https://mail.google.com" },
  { label: "DuckDuckGo", url: "https://duckduckgo.com" }
];

export function BrowserApp({ initialUrl }: { initialUrl?: string }) {
  const [address, setAddress] = useState(initialUrl ?? HOME_URL);
  const [state, setState] = useState<BrowserState>({});
  const [progress, setProgress] = useState(0);
  const [webError, setWebError] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const native = isNativeBrowser();
  const started = useRef(false);

  const syncBounds = useCallback(() => {
    if (!native || !bodyRef.current) return;
    const r = bodyRef.current.getBoundingClientRect();
    void BrowserBridge.setBounds({
      x: r.left,
      y: r.top,
      w: r.width,
      h: r.height,
      visible: r.width > 10 && r.height > 10 && !isBrowserSuspended()
    }).catch(() => undefined);
  }, [native]);

  useEffect(() => {
    if (!native) return;
    let alive = true;
    let handle: { remove: () => Promise<void> } | null = null;
    void BrowserBridge.addListener("state", (data) => {
      if (!alive) return;
      setState(data);
      if (data.url) setAddress(data.url);
    }).then((h) => {
      handle = h;
    });
    void BrowserBridge.addListener("progress", (data) => {
      if (alive && typeof data.progress === "number") setProgress(data.progress);
    });

    const url = toBrowserUrl(initialUrl ?? HOME_URL);
    const start = () => {
      if (!alive || started.current || !bodyRef.current) return;
      started.current = true;
      const r = bodyRef.current.getBoundingClientRect();
      void BrowserBridge.open({
        url,
        x: r.left,
        y: r.top,
        w: r.width,
        h: r.height
      }).catch(() => undefined);
    };
    // Espera o layout da janela assentar antes de posicionar o WebView nativo.
    const t = window.setTimeout(start, 60);
    const i = window.setInterval(syncBounds, 180);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncBounds) : null;
    if (ro && bodyRef.current) ro.observe(bodyRef.current);
    window.addEventListener("resize", syncBounds);

    return () => {
      alive = false;
      window.clearTimeout(t);
      window.clearInterval(i);
      window.removeEventListener("resize", syncBounds);
      ro?.disconnect();
      void handle?.remove();
      void BrowserBridge.close().catch(() => undefined);
    };
  }, [native, initialUrl, syncBounds]);

  const navigate = (text: string) => {
    const url = toBrowserUrl(text);
    setAddress(url);
    if (native) {
      void BrowserBridge.navigate({ url });
    } else {
      setWebError(true);
    }
  };

  return (
    <div className="browser-root">
      <div className="browser-toolbar">
        <button
          className="browser-nav"
          title="Voltar"
          disabled={native ? state.canGoBack === false : false}
          onClick={() => void BrowserBridge.goBack()}
        >
          <ArrowLeft size={17} />
        </button>
        <button
          className="browser-nav"
          title="Avançar"
          disabled={native ? state.canGoForward === false : false}
          onClick={() => void BrowserBridge.goForward()}
        >
          <ArrowRight size={17} />
        </button>
        <button className="browser-nav" title="Recarregar" onClick={() => void BrowserBridge.reload()}>
          <RotateCw size={16} />
        </button>
        <button className="browser-nav" title="Página inicial" onClick={() => navigate(HOME_URL)}>
          <Home size={16} />
        </button>
        <form
          className="browser-address"
          onSubmit={(e) => {
            e.preventDefault();
            navigate(address);
          }}
        >
          <Search size={14} opacity={0.6} />
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Digite um endereço ou pesquise..."
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            onFocus={(e) => e.currentTarget.select()}
          />
        </form>
      </div>

      {native && progress > 0 && progress < 100 && (
        <div className="browser-progress">
          <div style={{ width: `${progress}%` }} />
        </div>
      )}

      <div className="browser-bookmarks">
        <Star size={12} opacity={0.7} />
        {BOOKMARKS.map((b) => (
          <button key={b.label} onClick={() => navigate(b.url)}>
            {b.label}
          </button>
        ))}
      </div>

      <div className="browser-body" ref={bodyRef}>
        {!native && (
          <div className="browser-web-fallback">
            <Globe size={54} opacity={0.45} />
            <h3>Navegador WinDroid</h3>
            <p>
              No APK para Android, esta janela usa um <strong>WebView nativo</strong> e abre
              qualquer site de verdade. Na prévia web do navegador, o site abre em uma nova aba.
            </p>
            <button className="win-btn accent" onClick={() => window.open(toBrowserUrl(address), "_blank", "noopener")}>
              <ExternalLink size={15} /> Abrir {address}
            </button>
            {webError && (
              <p style={{ fontSize: 11, opacity: 0.65 }}>
                Dica: instale o APK para navegar dentro da janela do Windows.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
