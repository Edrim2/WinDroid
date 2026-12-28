import { useCallback, useEffect, useState } from "react";
import { ImagePlus, Trash2, Wallpaper, ChevronLeft } from "lucide-react";
import { WinStorage, extensionOf } from "../runtime/Storage";
import { fileToOriginalDataUrl, pickFiles } from "../runtime/image";

interface Photo {
  path: string;
  name: string;
  dataUrl: string;
}

export function GalleryApp({
  onSetWallpaper,
  onMessage
}: {
  onSetWallpaper: (path: string, name: string) => void;
  onMessage: (text: string) => void;
}) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selected, setSelected] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      await WinStorage.mkdir("/Pictures");
      const entries = await WinStorage.list("/Pictures");
      const files = entries.filter((e) => e.type === "file");
      const loaded: Photo[] = [];
      for (const f of files) {
        const dataUrl = await WinStorage.readImageDataUrl(f.path);
        if (dataUrl) loaded.push({ path: f.path, name: f.name, dataUrl });
      }
      setPhotos(loaded);
    } catch {
      setPhotos([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const importPhotos = async () => {
    setBusy(true);
    try {
      const files = await pickFiles("image/*", true);
      if (!files.length) return;
      let ok = 0;
      for (const file of files) {
        const dataUrl = await fileToOriginalDataUrl(file);
        const ext = extensionOf(file.name) || (file.type === "image/png" ? "png" : "jpg");
        const name = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
        await WinStorage.writeBase64(`/Pictures/${name}`, dataUrl.slice(dataUrl.indexOf(",") + 1));
        ok += 1;
      }
      await load();
      onMessage(`${ok} foto${ok > 1 ? "s" : ""} importada${ok > 1 ? "s" : ""} em qualidade original.`);
    } catch (e) {
      onMessage(`Não foi possível importar: ${e instanceof Error ? e.message : "erro"}`);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (photo: Photo) => {
    try {
      await WinStorage.delete(photo.path);
      setSelected(null);
      await load();
      onMessage("Foto removida.");
    } catch {
      onMessage("Não foi possível remover a foto.");
    }
  };

  if (selected) {
    return (
      <div className="gallery-root">
        <div className="app-toolbar">
          <button className="win-btn" onClick={() => setSelected(null)}>
            <ChevronLeft size={15} /> Voltar
          </button>
          <span style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
            {selected.name}
          </span>
          <button
            className="win-btn accent"
            onClick={() => {
              onSetWallpaper(selected.path, selected.name);
              onMessage("Papel de parede aplicado em qualidade original!");
            }}
          >
            <Wallpaper size={15} /> Usar como papel de parede
          </button>
          <button className="win-btn" title="Excluir" onClick={() => void remove(selected)}>
            <Trash2 size={15} />
          </button>
        </div>
        <div className="gallery-viewer">
          <img src={selected.dataUrl} alt={selected.name} />
        </div>
      </div>
    );
  }

  return (
    <div className="gallery-root">
      <div className="app-toolbar">
        <button className="win-btn accent" disabled={busy} onClick={() => void importPhotos()}>
          <ImagePlus size={15} /> {busy ? "Importando..." : "Importar da galeria"}
        </button>
        <span style={{ fontSize: 11, opacity: 0.7, marginLeft: "auto" }}>
          {photos.length} foto{photos.length === 1 ? "" : "s"}
        </span>
      </div>
      {photos.length === 0 ? (
        <div className="empty-hint" style={{ flex: 1 }}>
          <ImagePlus size={38} opacity={0.35} />
          <div>Sua galeria está vazia no WinDroid</div>
          <div style={{ fontSize: 11, maxWidth: 320, lineHeight: 1.5 }}>
            Toque em <strong>Importar da galeria</strong> e escolha as fotos salvas no celular.
            Elas são guardadas sem perder qualidade e podem virar papel de parede.
            <br />
            Você também pode abrir <strong>Explorador → Este Dispositivo → DCIM / Pictures</strong> e
            usar qualquer foto direto de lá.
          </div>
        </div>
      ) : (
        <div className="gallery-grid">
          {photos.map((p) => (
            <button key={p.path} className="gallery-thumb" onClick={() => setSelected(p)}>
              <img src={p.dataUrl} alt={p.name} loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
