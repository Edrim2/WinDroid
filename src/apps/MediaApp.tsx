import { useEffect, useRef, useState } from "react";
import { Music2, Pause, Play, Plus, SkipBack, SkipForward, Volume2 } from "lucide-react";
import { pickFiles } from "../runtime/image";

interface Track {
  name: string;
  url: string;
}

function fmt(sec: number): string {
  if (!Number.isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function MediaApp({ onMessage }: { onMessage: (t: string) => void }) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  const select = (i: number) => {
    setIndex(i);
    setCurrent(0);
    const a = audioRef.current;
    if (a && tracks[i]) {
      a.src = tracks[i].url;
      void a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => setCurrent(a.currentTime);
    const onMeta = () => setDuration(a.duration);
    const onEnd = () => {
      if (index + 1 < tracks.length) select(index + 1);
      else setPlaying(false);
    };
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("ended", onEnd);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("ended", onEnd);
    };
  }, [index, tracks]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  const addFiles = async () => {
    const files = await pickFiles("audio/*", true);
    if (!files.length) return;
    const added = files.map((f) => ({ name: f.name.replace(/\.[^.]+$/, ""), url: URL.createObjectURL(f) }));
    setTracks((prev) => {
      const next = [...prev, ...added];
      if (index < 0 && next.length) {
        setIndex(0);
        if (audioRef.current) audioRef.current.src = next[0].url;
      }
      return next;
    });
    onMessage(`${added.length} música${added.length > 1 ? "s" : ""} adicionada${added.length > 1 ? "s" : ""}.`);
  };

  const toggle = () => {
    const a = audioRef.current;
    if (!a || !tracks.length) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      if (index < 0) select(0);
      else void a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  return (
    <div className="media-root">
      <audio ref={audioRef} preload="metadata" />
      <div className="media-header">
        <Music2 size={26} color="var(--accent)" />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {index >= 0 ? tracks[index].name : "Reprodutor de Mídia"}
          </div>
          <div style={{ fontSize: 11, opacity: 0.65 }}>
            {tracks.length} faixa{tracks.length === 1 ? "" : "s"} na lista
          </div>
        </div>
        <button className="win-btn accent" onClick={() => void addFiles()}>
          <Plus size={15} /> Adicionar músicas
        </button>
      </div>

      <div className="media-controls">
        <button className="win-btn" disabled={index <= 0} onClick={() => select(index - 1)} title="Anterior">
          <SkipBack size={17} />
        </button>
        <button className="media-play" disabled={!tracks.length} onClick={toggle} title={playing ? "Pausar" : "Reproduzir"}>
          {playing ? <Pause size={22} /> : <Play size={22} />}
        </button>
        <button className="win-btn" disabled={index >= tracks.length - 1} onClick={() => select(index + 1)} title="Próxima">
          <SkipForward size={17} />
        </button>
        <Volume2 size={15} opacity={0.6} />
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          defaultValue={0.8}
          onChange={(e) => {
            if (audioRef.current) audioRef.current.volume = Number(e.target.value);
          }}
          style={{ width: 60 }}
        />
      </div>

      <div className="media-seek">
        <span>{fmt(current)}</span>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={current}
          disabled={!tracks.length}
          onChange={(e) => {
            const t = Number(e.target.value);
            if (audioRef.current) audioRef.current.currentTime = t;
            setCurrent(t);
          }}
        />
        <span>{fmt(duration)}</span>
      </div>

      <div className="media-list">
        {tracks.length === 0 ? (
          <div className="empty-hint">
            <Music2 size={34} opacity={0.35} />
            <div>Nenhuma música na lista</div>
            <div style={{ fontSize: 11, maxWidth: 260, lineHeight: 1.5 }}>
              Toque em <strong>Adicionar músicas</strong> para escolher arquivos MP3, OGG, M4A ou WAV
              do seu celular.
            </div>
          </div>
        ) : (
          tracks.map((t, i) => (
            <button
              key={`${t.name}-${i}`}
              className={`media-track ${i === index ? "active" : ""}`}
              onClick={() => select(i)}
            >
              <Music2 size={13} /> <span>{t.name}</span>
              {i === index && playing && <span style={{ marginLeft: "auto", fontSize: 10 }}>▶</span>}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
