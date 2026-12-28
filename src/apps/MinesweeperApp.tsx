import { useCallback, useEffect, useRef, useState } from "react";
import { Flag, Smile, Bomb } from "lucide-react";

interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

const LEVELS = {
  facil: { cols: 9, rows: 9, mines: 10 },
  medio: { cols: 12, rows: 12, mines: 22 },
  dificil: { cols: 14, rows: 14, mines: 36 }
} as const;

type Level = keyof typeof LEVELS;

function makeBoard(cols: number, rows: number): Cell[] {
  return Array.from({ length: cols * rows }, () => ({
    mine: false,
    revealed: false,
    flagged: false,
    adjacent: 0
  }));
}

function neighbors(idx: number, cols: number, rows: number): number[] {
  const r = Math.floor(idx / cols);
  const c = idx % cols;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push(nr * cols + nc);
    }
  }
  return out;
}

function plantMines(board: Cell[], cols: number, rows: number, mines: number, safe: number) {
  const forbidden = new Set([safe, ...neighbors(safe, cols, rows)]);
  const candidates = board.map((_, i) => i).filter((i) => !forbidden.has(i));
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  for (const idx of candidates.slice(0, Math.min(mines, candidates.length))) board[idx].mine = true;
  for (let i = 0; i < board.length; i++) {
    board[i].adjacent = neighbors(i, cols, rows).filter((n) => board[n].mine).length;
  }
}

export function MinesweeperApp() {
  const [level, setLevel] = useState<Level>("facil");
  const cfg = LEVELS[level];
  const [board, setBoard] = useState<Cell[]>(() => makeBoard(cfg.cols, cfg.rows));
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const [flagMode, setFlagMode] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const longPress = useRef<number | null>(null);
  const longFired = useRef(false);

  const reset = useCallback(
    (lv: Level = level) => {
      const c = LEVELS[lv];
      setLevel(lv);
      setBoard(makeBoard(c.cols, c.rows));
      setStarted(false);
      setStatus("playing");
      setSeconds(0);
      setFlagMode(false);
    },
    [level]
  );

  useEffect(() => {
    if (!started || status !== "playing") return;
    const t = window.setInterval(() => setSeconds((s) => Math.min(999, s + 1)), 1000);
    return () => window.clearInterval(t);
  }, [started, status]);

  const flags = board.filter((c) => c.flagged).length;

  const reveal = (idx: number) => {
    if (status !== "playing") return;
    setBoard((prev) => {
      const next = prev.map((c) => ({ ...c }));
      if (next[idx].revealed || next[idx].flagged) return prev;
      if (!started) {
        plantMines(next, cfg.cols, cfg.rows, cfg.mines, idx);
        setStarted(true);
      }
      if (next[idx].mine) {
        next.forEach((c) => {
          if (c.mine) c.revealed = true;
        });
        setStatus("lost");
        return next;
      }
      const queue = [idx];
      while (queue.length) {
        const cur = queue.pop()!;
        const cell = next[cur];
        if (cell.revealed || cell.flagged || cell.mine) continue;
        cell.revealed = true;
        if (cell.adjacent === 0) {
          for (const n of neighbors(cur, cfg.cols, cfg.rows)) {
            if (!next[n].revealed && !next[n].flagged && !next[n].mine) queue.push(n);
          }
        }
      }
      const won = next.every((c) => c.mine || c.revealed);
      if (won) {
        next.forEach((c) => {
          if (c.mine) c.flagged = true;
        });
        setStatus("won");
      }
      return next;
    });
  };

  const toggleFlag = (idx: number) => {
    if (status !== "playing") return;
    setBoard((prev) => {
      if (prev[idx].revealed) return prev;
      const next = prev.map((c) => ({ ...c }));
      next[idx].flagged = !next[idx].flagged;
      return next;
    });
  };

  const cellColor = (n: number) =>
    ["#1976d2", "#107c10", "#e81123", "#744da9", "#a0522d", "#00acc1", "#222", "#888"][n - 1] ?? "#222";

  return (
    <div className="mines-root">
      <div className="mines-toolbar">
        {(Object.keys(LEVELS) as Level[]).map((lv) => (
          <button key={lv} className={`win-btn ${level === lv ? "accent" : ""}`} onClick={() => reset(lv)}>
            {lv === "facil" ? "Fácil" : lv === "medio" ? "Médio" : "Difícil"}
          </button>
        ))}
        <button
          className={`win-btn ${flagMode ? "accent" : ""}`}
          onClick={() => setFlagMode((v) => !v)}
          title="Modo bandeira"
        >
          <Flag size={15} /> Bandeira
        </button>
      </div>

      <div className="mines-hud">
        <div className="mines-counter">
          <Bomb size={15} /> {String(Math.max(0, cfg.mines - flags)).padStart(3, "0")}
        </div>
        <button className="mines-face" onClick={() => reset()} title="Nova partida">
          <Smile size={24} color={status === "lost" ? "#e81123" : status === "won" ? "#107c10" : "#e6a800"} />
        </button>
        <div className="mines-counter">{String(seconds).padStart(3, "0")}s</div>
      </div>

      <div className="mines-board-wrap">
        <div
          className="mines-board"
          style={{ gridTemplateColumns: `repeat(${cfg.cols}, 1fr)`, maxWidth: cfg.cols * 30 }}
        >
          {board.map((cell, idx) => (
            <button
              key={idx}
              className={`mines-cell ${cell.revealed ? "revealed" : ""} ${cell.mine && cell.revealed ? "boom" : ""}`}
              onClick={() => {
                if (longFired.current) {
                  longFired.current = false;
                  return;
                }
                if (flagMode) toggleFlag(idx);
                else reveal(idx);
              }}
              onPointerDown={() => {
                longFired.current = false;
                longPress.current = window.setTimeout(() => {
                  longFired.current = true;
                  toggleFlag(idx);
                }, 420);
              }}
              onPointerUp={() => {
                if (longPress.current) window.clearTimeout(longPress.current);
              }}
              onPointerLeave={() => {
                if (longPress.current) window.clearTimeout(longPress.current);
              }}
            >
              {cell.flagged && !cell.revealed ? (
                <Flag size={14} color="#e81123" />
              ) : cell.revealed && cell.mine ? (
                <Bomb size={14} color="#111" />
              ) : cell.revealed && cell.adjacent > 0 ? (
                <span style={{ color: cellColor(cell.adjacent), fontWeight: 700, fontSize: 12 }}>
                  {cell.adjacent}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <div className="app-statusbar">
        {status === "won"
          ? "Você venceu! Clique no sorriso para jogar de novo."
          : status === "lost"
            ? "Boom! Toque no sorriso para tentar novamente."
            : "Toque para abrir · toque longo ou mode Bandeira para marcar minas"}
      </div>
    </div>
  );
}
