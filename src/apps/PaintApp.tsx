import { useEffect, useRef, useState } from "react";
import { Eraser, Paintbrush, Save, Trash2, Undo2, Wallpaper } from "lucide-react";
import { WinStorage } from "../runtime/Storage";

const COLORS = ["#000000", "#ffffff", "#e81123", "#ffb900", "#107c10", "#0078d4", "#744da9", "#e3008c", "#795548"];

export function PaintApp({ onSetWallpaper, onMessage }: { onSetWallpaper: (dataUrl: string, name: string) => void; onMessage: (t: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const history = useRef<string[]>([]);
  const [color, setColor] = useState("#000000");
  const [size, setSize] = useState(5);
  const [eraser, setEraser] = useState(false);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
  }, []);

  const snapshot = () => {
    const c = canvasRef.current;
    if (!c) return;
    history.current.push(c.toDataURL("image/jpeg", 0.7));
    if (history.current.length > 12) history.current.shift();
  };

  const undo = () => {
    const c = canvasRef.current;
    const prev = history.current.pop();
    const ctx = c?.getContext("2d");
    if (!c || !ctx || !prev) return;
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
    };
    img.src = prev;
  };

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * c.width,
      y: ((e.clientY - r.top) / r.height) * c.height
    };
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    snapshot();
    drawing.current = true;
    last.current = pos(e);
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || !last.current) return;
    ctx.fillStyle = eraser ? "#ffffff" : color;
    ctx.beginPath();
    ctx.arc(last.current.x, last.current.y, size / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !last.current) return;
    const p = pos(e);
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = eraser ? "#ffffff" : color;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  };

  const up = () => {
    drawing.current = false;
    last.current = null;
  };

  const clear = () => {
    snapshot();
    const c = canvasRef.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
  };

  const save = async (useAsWallpaper = false) => {
    const c = canvasRef.current;
    if (!c) return;
    try {
      await WinStorage.mkdir("/Pictures");
      const name = `Paint-${Date.now()}.jpg`;
      const dataUrl = c.toDataURL("image/jpeg", 0.86);
      await WinStorage.writeBase64(`/Pictures/${name}`, dataUrl.slice(dataUrl.indexOf(",") + 1));
      if (useAsWallpaper) {
        onSetWallpaper(dataUrl, name);
        onMessage("Desenho salvo e definido como papel de parede!");
      } else {
        onMessage(`Salvo em Documentos/Pictures/${name}`);
      }
    } catch {
      onMessage("Não foi possível salvar o desenho.");
    }
  };

  return (
    <div className="paint-root">
      <div className="paint-toolbar">
        <div className="paint-colors">
          {COLORS.map((c) => (
            <button
              key={c}
              className={`paint-swatch ${!eraser && color === c ? "active" : ""}`}
              style={{ background: c }}
              onClick={() => {
                setColor(c);
                setEraser(false);
              }}
              aria-label={`Cor ${c}`}
            />
          ))}
        </div>
        <button className={`win-btn ${eraser ? "accent" : ""}`} onClick={() => setEraser((v) => !v)} title="Borracha">
          <Eraser size={15} />
        </button>
        <input
          type="range"
          min={2}
          max={40}
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
          title={`Espessura: ${size}px`}
          style={{ width: 72 }}
        />
        <button className="win-btn" onClick={undo} title="Desfazer">
          <Undo2 size={15} />
        </button>
        <button className="win-btn" onClick={clear} title="Limpar">
          <Trash2 size={15} />
        </button>
        <button className="win-btn" onClick={() => void save(false)} title="Salvar">
          <Save size={15} /> Salvar
        </button>
        <button className="win-btn accent" onClick={() => void save(true)} title="Definir como papel de parede">
          <Wallpaper size={15} />
        </button>
      </div>
      <div className="paint-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={960}
          height={620}
          className="paint-canvas"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        />
      </div>
      <div className="app-statusbar">
        <Paintbrush size={12} /> Desenhe com o dedo · {eraser ? "Borracha" : color} · {size}px
      </div>
    </div>
  );
}
