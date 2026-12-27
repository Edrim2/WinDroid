import { useEffect, useState } from "react";
import { basename, joinPath, normalizePath, WinStorage } from "../runtime/Storage";

export function NotepadApp({
  initialPath,
  onTitleChange
}: {
  initialPath?: string;
  onTitleChange?: (title: string) => void;
}) {
  const [path, setPath] = useState<string | null>(
    initialPath ? normalizePath(initialPath) : null
  );
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    if (initialPath) {
      void WinStorage.readText(initialPath).then((content) => {
        if (active) setText(content);
      });
    }
    onTitleChange?.(
      initialPath ? `${basename(initialPath)} - Bloco de Notas` : "Sem título - Bloco de Notas"
    );
    return () => {
      active = false;
    };
  }, [initialPath, onTitleChange]);

  const save = async () => {
    try {
      let target = path;
      if (!target) {
        const name = window.prompt("Nome do arquivo (em Documentos):", "novo.txt");
        if (!name) return;
        target = joinPath("/Documentos", name.endsWith(".txt") ? name : `${name}.txt`);
      }
      await WinStorage.writeText(target, text);
      setPath(target);
      onTitleChange?.(`${basename(target)} - Bloco de Notas`);
      setStatus(`Salvo em ${target}`);
    } catch (err) {
      setStatus(`Erro ao salvar: ${String(err)}`);
    }
  };

  const lines = text.length ? text.split(/\r?\n/).length : 1;

  return (
    <div className="app-root">
      <div className="app-toolbar">
        <button
          className="win-btn"
          onClick={() => {
            setPath(null);
            setText("");
            onTitleChange?.("Sem título - Bloco de Notas");
            setStatus("Novo documento");
          }}
        >
          Novo
        </button>
        <button className="win-btn accent" onClick={() => void save()}>
          Salvar
        </button>
        <span style={{ fontSize: 11, color: "#666", marginLeft: "auto" }}>
          {path ? basename(path) : "Sem título"}
        </span>
      </div>
      <textarea
        className="notepad-editor"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Digite seu texto aqui..."
        spellCheck={false}
      />
      <div className="app-statusbar">
        <span>Ln {lines}, {text.length} caracteres</span>
        {status && <span style={{ marginLeft: "auto" }}>{status}</span>}
      </div>
    </div>
  );
}
