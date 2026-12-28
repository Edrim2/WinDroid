export function pickFiles(accept: string, multiple = false): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = multiple;
    input.style.position = "fixed";
    input.style.left = "-9999px";
    document.body.appendChild(input);

    let done = false;
    const finish = (files: File[]) => {
      if (done) return;
      done = true;
      window.setTimeout(() => input.remove(), 1000);
      resolve(files);
    };

    input.addEventListener("change", () => finish(Array.from(input.files ?? [])));
    input.addEventListener("cancel", () => finish([]));
    input.click();
  });
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Falha ao ler arquivo"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Imagem inválida"));
    img.src = src;
  });
}

/** Data URL original, sem recompressão (para papel de parede em qualidade máxima). */
export async function fileToOriginalDataUrl(file: File): Promise<string> {
  if (file.size > 8 * 1024 * 1024) {
    return compressImageFile(file, 2400, 0.92);
  }
  return readAsDataUrl(file);
}

/** Converte um arquivo de imagem em data URL JPEG comprimida (para miniaturas da galeria). */
export async function compressImageFile(
  file: File,
  maxDim = 1600,
  quality = 0.82
): Promise<string> {
  const src = await readAsDataUrl(file);
  return compressImageDataUrl(src, maxDim, quality);
}

export async function compressImageDataUrl(
  src: string,
  maxDim = 1600,
  quality = 0.82
): Promise<string> {
  const img = await loadImage(src);
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return src;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", quality);
}
