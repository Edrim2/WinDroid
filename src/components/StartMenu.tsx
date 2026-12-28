import { useEffect, useRef, useState } from "react";
import {
  CirclePower,
  FileText,
  Folder,
  Lock,
  RotateCcw,
  Search,
  Settings,
  X
} from "lucide-react";
import { APP_ORDER, APP_REGISTRY } from "../config/apps";
import type { AppId } from "../types";
import { AppIcon } from "./Icons";

const ALIASES: Record<AppId, string> = {
  explorer: "arquivos pastas este computador gerenciador",
  browser: "internet web chrome edge firefox navegar site google youtube",
  gallery: "fotos imagens galeria papel de parede wallpaper camera",
  paint: "desenho desenhar pintura canvas salvar imagem",
  minesweeper: "jogo minas campo minado diversao",
  media: "musica mp3 audio player reprodutor som",
  wine: "exe executavel winlator box64 mobox jogos runtime wine",
  notepad: "texto txt escrever bloco notas",
  calculator: "calc contas matematica",
  cmd: "terminal console prompt comando",
  settings: "config configuracoes painel personalizar papel parede",
  about: "sobre versao informacoes licenca"
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function StartMenu({
  light,
  autoFocusSearch = false,
  onOpenApp,
  onClose,
  onPower
}: {
  light: boolean;
  autoFocusSearch?: boolean;
  onOpenApp: (id: AppId) => void;
  onClose: () => void;
  onPower: (action: "restart" | "shutdown" | "lock") => void;
}) {
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [powerOpen, setPowerOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!autoFocusSearch) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(t);
  }, [autoFocusSearch]);

  const nq = normalize(query.trim());

  const apps = APP_ORDER.map((id) => APP_REGISTRY[id])
    .filter((a) =>
      nq
        ? normalize(`${a.name} ${a.description} ${ALIASES[a.id]}`).includes(nq)
        : true
    )
    .sort((a, b) => (showAll || nq ? a.name.localeCompare(b.name, "pt-BR") : 0));

  return (
    <div className="start-overlay" onPointerDown={onClose}>
      <div
        className={`start-menu ${light ? "light" : ""}`}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="start-rail">
          <button className="rail-btn" title="Usuário" onClick={onClose}>
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: "#0078d4",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 600,
                fontSize: 12
              }}
            >
              WD
            </span>
          </button>
          <button
            className="rail-btn"
            title="Documentos"
            onClick={() => onOpenApp("explorer")}
          >
            <FileText size={20} />
          </button>
          <button
            className="rail-btn"
            title="Explorador de Arquivos"
            onClick={() => onOpenApp("explorer")}
          >
            <Folder size={20} />
          </button>
          <button
            className="rail-btn"
            title="Configurações"
            onClick={() => {
              onOpenApp("settings");
              onClose();
            }}
          >
            <Settings size={20} />
          </button>
          <div className="rail-spacer" />
          <button
            className="rail-btn"
            title="Ligar / Desligar"
            onClick={() => setPowerOpen((v) => !v)}
          >
            <CirclePower size={20} />
          </button>
        </div>

        <div className="start-main">
          <div
            className="start-search"
            onClick={() => inputRef.current?.focus()}
          >
            <Search size={15} opacity={0.7} />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar aplicativos..."
              autoFocus={autoFocusSearch}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
            />
            {query && (
              <button
                type="button"
                aria-label="Limpar pesquisa"
                onClick={(e) => {
                  e.stopPropagation();
                  setQuery("");
                  inputRef.current?.focus();
                }}
              >
                <X size={15} opacity={0.7} />
              </button>
            )}
          </div>

          <div className="start-section-title">
            {query
              ? `Resultados para "${query.trim()}"`
              : showAll
                ? "Todos os aplicativos (A-Z)"
                : "Aplicativos fixados"}
          </div>

          <div className="start-list">
            {apps.length === 0 && (
              <div style={{ padding: 16, opacity: 0.75, fontSize: 12, lineHeight: 1.5 }}>
                Nenhum aplicativo encontrado para "{query.trim()}".
                <br />
                Tente "calculadora", "notas", "arquivos", "config" ou "cmd".
              </div>
            )}
            {apps.map((app) => (
              <button
                key={app.id}
                className="start-item"
                onClick={() => {
                  onOpenApp(app.id);
                  onClose();
                }}
              >
                <AppIcon appId={app.id} size={26} />
                <div className="start-item-label">
                  <span className="start-item-name">{app.name}</span>
                  <span className="start-item-desc">{app.description}</span>
                </div>
              </button>
            ))}
          </div>

          <div className="start-footer">
            <button
              style={{ display: "flex", alignItems: "center", gap: 8 }}
              onClick={() => {
                setShowAll((v) => !v);
                setQuery("");
              }}
            >
              <span>{showAll ? "Fixados" : "Todos os aplicativos"}</span>
            </button>
            <div className="start-power">
              <button
                className="rail-btn"
                title="Bloquear"
                onClick={() => {
                  onClose();
                  onPower("lock");
                }}
              >
                <Lock size={17} />
              </button>
              <button
                className="rail-btn"
                title="Reiniciar"
                onClick={() => {
                  onClose();
                  onPower("restart");
                }}
              >
                <RotateCcw size={17} />
              </button>
              <button
                className="rail-btn"
                title="Desligar"
                onClick={() => {
                  onClose();
                  onPower("shutdown");
                }}
              >
                <CirclePower size={17} />
              </button>
            </div>
          </div>

          {powerOpen && (
            <div
              style={{
                position: "absolute",
                right: 8,
                bottom: 52,
                background: light ? "#fff" : "#2b2b2b",
                border: "1px solid rgba(128,128,128,0.4)",
                boxShadow: "0 6px 20px rgba(0,0,0,0.4)",
                padding: 4,
                zIndex: 20
              }}
            >
              {(["lock", "restart", "shutdown"] as const).map((action) => (
                <button
                  key={action}
                  className="context-item"
                  onClick={() => {
                    setPowerOpen(false);
                    onClose();
                    onPower(action);
                  }}
                >
                  {action === "lock"
                    ? "Bloquear"
                    : action === "restart"
                      ? "Reiniciar"
                      : "Desligar"}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
