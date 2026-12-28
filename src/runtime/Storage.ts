import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";

export interface DemoNode {
  type: "folder" | "file";
  content?: string;
  size?: number;
  children?: Record<string, DemoNode>;
}

const DEMO_FS: DemoNode = {
  type: "folder",
  children: {
    "Área de Trabalho": {
      type: "folder",
      children: {
        "Ler-me.txt": {
          type: "file",
          content:
            "WinDroid — Windows 10 Enterprise LTSC (interface)\r\n\r\n" +
            "Este é um shell Windows 10 rodando no Android.\r\n" +
            "Para executar programas .exe de verdade, instale um runtime " +
            "Wine + Box64 (Winlator / Mobox) e configure a ponte em " +
            "Configurações > Runtime Wine.\r\n"
        },
        "Exemplo.exe": { type: "file", content: "" }
      }
    },
    Documentos: {
      type: "folder",
      children: {
        "Notas.txt": {
          type: "file",
          content: "Minhas anotações no WinDroid\r\n"
        },
        Projeto: {
          type: "folder",
          children: {
            "TODO.txt": {
              type: "file",
              content: "[ ] Instalar runtime Wine + Box64\r\n[ ] Copiar .exe para /Jogos\r\n"
            }
          }
        }
      }
    },
    Downloads: {
      type: "folder",
      children: {
        "instalador.exe": { type: "file", content: "" },
        "leia.txt": { type: "file", content: "Arquivos baixados aparecem aqui.\r\n" }
      }
    },
    Jogos: {
      type: "folder",
      children: {
        "README.txt": {
          type: "file",
          content: "Coloque seus jogos e aplicativos Windows (.exe) nesta pasta.\r\n"
        }
      }
    },
    Pictures: {
      type: "folder",
      children: {}
    },
    Sistema: {
      type: "folder",
      children: {
        "windroid.ini": {
          type: "file",
          content:
            "[WinDroid]\r\nbuild=10.0.19044.1288 (LTSC 2021)\r\n" +
            "shell=WinDroid\r\nruntime=wine+box64\r\n"
        }
      }
    }
  }
};

function cloneDemo(): DemoNode {
  return JSON.parse(JSON.stringify(DEMO_FS)) as DemoNode;
}

let demoRoot = cloneDemo();

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

export function normalizePath(path: string): string {
  const clean = path.replace(/\\/g, "/").replace(/\/+/g, "/");
  if (!clean.startsWith("/")) return `/${clean}`;
  return clean === "/" ? "/" : clean.replace(/\/+$/, "");
}

export function toWindowsPath(path: string): string {
  const clean = normalizePath(path);
  if (clean === "/sdcard" || clean.startsWith("/sdcard/")) {
    return clean.replace(/^\/sdcard/, "D:");
  }
  return clean === "/" ? "C:\\" : `C:${clean.replace(/\//g, "\\")}`;
}

export function joinPath(base: string, name: string): string {
  const clean = normalizePath(base);
  return clean === "/" ? `/${name}` : `${clean}/${name}`;
}

export function dirname(path: string): string {
  const clean = normalizePath(path);
  const idx = clean.lastIndexOf("/");
  return idx <= 0 ? "/" : clean.slice(0, idx);
}

export function basename(path: string): string {
  const clean = normalizePath(path);
  return clean === "/" ? "C:" : clean.slice(clean.lastIndexOf("/") + 1);
}

export function extensionOf(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx > 0 ? name.slice(idx + 1).toLowerCase() : "";
}

export function isExternalPath(path: string): boolean {
  const c = normalizePath(path);
  return c === "/sdcard" || c.startsWith("/sdcard/") || c.startsWith("/storage/emulated/0");
}

/** Converte caminho lógico em caminho relativo ao Directory.ExternalStorage do Android. */
function nativeTarget(path: string): { path: string; directory: Directory } {
  const clean = normalizePath(path).replace(/^\/+/, "");
  if (clean.startsWith("sdcard/") || clean === "sdcard") {
    return {
      path: clean === "sdcard" ? "" : clean.slice("sdcard/".length),
      directory: Directory.ExternalStorage
    };
  }
  if (clean.startsWith("storage/emulated/0/") || clean === "storage/emulated/0") {
    return {
      path: clean === "storage/emulated/0" ? "" : clean.slice("storage/emulated/0/".length),
      directory: Directory.ExternalStorage
    };
  }
  return { path: clean ? `windroid/${clean}` : "windroid", directory: Directory.ExternalStorage };
}

const EXTERNAL_ROOTS = ["DCIM", "Pictures", "Download", "Documents", "Music", "Movies", "Notifications"];

function demoLookup(path: string): DemoNode | undefined {
  const parts = normalizePath(path).split("/").filter(Boolean);
  let node = demoRoot;
  for (const part of parts) {
    if (node.type !== "folder" || !node.children?.[part]) return undefined;
    node = node.children[part];
  }
  return node;
}

export const WinStorage = {
  isNative: isNativePlatform,

  async ensureRoot(): Promise<void> {
    if (!isNativePlatform()) return;
    try {
      await Filesystem.mkdir({
        path: "windroid",
        directory: Directory.ExternalStorage,
        recursive: true
      });
    } catch {
      // Pasta já existe ou permissão ainda não concedida.
    }
  },

  /** Pastas reais do celular para o "Este Dispositivo" do Explorador. */
  externalRoots(): { name: string; path: string; type: "folder" }[] {
    return EXTERNAL_ROOTS.map((name) => ({ name, path: `/sdcard/${name}`, type: "folder" }));
  },

  async list(path: string): Promise<import("../types").FileEntry[]> {
    const clean = normalizePath(path);
    if (!isNativePlatform()) {
      if (clean === "/sdcard") {
        return [
          { name: "DCIM", path: "/sdcard/DCIM", type: "folder" },
          { name: "Pictures", path: "/sdcard/Pictures", type: "folder" },
          { name: "Download", path: "/sdcard/Download", type: "folder" },
          { name: "Documentos (demo)", path: "/Documentos", type: "folder" }
        ];
      }
      const node = demoLookup(clean);
      if (!node || node.type !== "folder") return [];
      return Object.entries(node.children ?? {})
        .sort((a, b) => {
          if (a[1].type !== b[1].type) return a[1].type === "folder" ? -1 : 1;
          return a[0].localeCompare(b[0], "pt-BR");
        })
        .map(([name, child]) => ({
          name,
          path: joinPath(clean, name),
          type: child.type,
          size: child.content?.length ?? 0,
          ext: child.type === "file" ? extensionOf(name) : undefined
        }));
    }

    if (!isExternalPath(clean)) await this.ensureRoot();
    const target = nativeTarget(clean);
    try {
      const result = await Filesystem.readdir(target);
      return result.files
        .map((f) => ({
          name: f.name,
          path: joinPath(clean, f.name),
          type: (f.type === "directory" ? "folder" : "file") as "folder" | "file",
          size: f.size,
          ext: f.type === "file" ? extensionOf(f.name) : undefined
        }))
        .sort((a, b) => {
          if (a.type !== b.type) return a.type === "folder" ? -1 : 1;
          return a.name.localeCompare(b.name, "pt-BR");
        });
    } catch {
      return [];
    }
  },

  async readText(path: string): Promise<string> {
    const clean = normalizePath(path);
    if (!isNativePlatform()) {
      const node = demoLookup(clean);
      return node?.type === "file" ? (node.content ?? "") : "";
    }
    const result = await Filesystem.readFile({ ...nativeTarget(clean), encoding: Encoding.UTF8 });
    return typeof result.data === "string" ? result.data : "";
  },

  async writeText(path: string, content: string): Promise<void> {
    const clean = normalizePath(path);
    if (!isNativePlatform()) {
      const parent = demoLookup(dirname(clean));
      if (!parent || parent.type !== "folder") throw new Error("Pasta não encontrada");
      const node = parent.children?.[basename(clean)];
      if (node) {
        node.content = content;
        node.size = content.length;
      } else {
        parent.children![basename(clean)] = {
          type: "file",
          content,
          size: content.length
        };
      }
      return;
    }
    if (!isExternalPath(clean)) await this.ensureRoot();
    await Filesystem.writeFile({ ...nativeTarget(clean), data: content, encoding: Encoding.UTF8 });
  },

  async writeBase64(path: string, base64: string): Promise<void> {
    const clean = normalizePath(path);
    if (!isNativePlatform()) {
      const parent = demoLookup(dirname(clean));
      if (!parent || parent.type !== "folder") throw new Error("Pasta não encontrada");
      parent.children![basename(clean)] = {
        type: "file",
        content: `data:image/png;base64,${base64}`,
        size: base64.length
      };
      return;
    }
    if (!isExternalPath(clean)) await this.ensureRoot();
    await Filesystem.writeFile({ ...nativeTarget(clean), data: base64 });
  },

  async readBase64(path: string): Promise<string | null> {
    const clean = normalizePath(path);
    if (!isNativePlatform()) {
      const node = demoLookup(clean);
      const c = node?.type === "file" ? node.content : undefined;
      if (!c) return null;
      return c.includes(",") ? c.slice(c.indexOf(",") + 1) : c;
    }
    const result = await Filesystem.readFile(nativeTarget(clean));
    return typeof result.data === "string" ? result.data : null;
  },

  async copyFile(from: string, to: string): Promise<void> {
    const a = normalizePath(from);
    const b = normalizePath(to);
    if (!isNativePlatform()) {
      const data = await this.readBase64(a);
      if (data === null) throw new Error("Arquivo de origem não encontrado");
      await this.writeBase64(b, data);
      return;
    }
    if (!isExternalPath(b)) await this.ensureRoot();
    const src = nativeTarget(a);
    const dst = nativeTarget(b);
    await Filesystem.copy({
      from: src.path,
      to: dst.path,
      directory: src.directory,
      toDirectory: dst.directory
    });
  },

  async delete(path: string): Promise<void> {
    const clean = normalizePath(path);
    if (!isNativePlatform()) {
      const parent = demoLookup(dirname(clean));
      if (parent?.children) delete parent.children[basename(clean)];
      return;
    }
    await Filesystem.deleteFile(nativeTarget(clean));
  },

  async mkdir(path: string): Promise<void> {
    const clean = normalizePath(path);
    if (!isNativePlatform()) {
      const parent = demoLookup(dirname(clean));
      if (!parent || parent.type !== "folder") throw new Error("Pasta pai não encontrada");
      parent.children![basename(clean)] = { type: "folder", children: {} };
      return;
    }
    await Filesystem.mkdir({ ...nativeTarget(clean), recursive: true });
  },

  async getNativeUri(path: string): Promise<string> {
    const result = await Filesystem.getUri(nativeTarget(normalizePath(path)));
    return result.uri;
  },

  /** Salva o arquivo original (sem recompressão) como papel de parede e devolve o caminho. */
  async saveOriginalImage(file: File, name = "wallpaper"): Promise<string> {
    let dataUrl: string;
    if (file.size > 8 * 1024 * 1024) {
      const { compressImageFile } = await import("./image");
      dataUrl = await compressImageFile(file, 2560, 0.94);
    } else {
      dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error ?? new Error("Falha ao ler imagem"));
        reader.readAsDataURL(file);
      });
    }
    return this.saveWallpaperDataUrl(dataUrl, name);
  },

  async saveWallpaperDataUrl(dataUrl: string, name = "wallpaper"): Promise<string> {
    const mime = dataUrl.slice(5, dataUrl.indexOf(";"));
    const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
    const path = `/Pictures/${name}.${ext}`;
    await this.mkdir("/Pictures");
    await this.writeBase64(path, dataUrl.slice(dataUrl.indexOf(",") + 1));
    return path;
  },

  /** Retorna data: URL pronta para CSS (caminho ou legado data:). */
  async readImageDataUrl(path: string | null): Promise<string | null> {
    if (!path) return null;
    if (path.startsWith("data:")) return path;
    const b64 = await this.readBase64(path);
    if (!b64) return null;
    const ext = extensionOf(path);
    const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "gif" ? "image/gif" : "image/jpeg";
    return `data:${mime};base64,${b64}`;
  },

  async findExecutables(root = "/", maxDepth = 3): Promise<import("../types").FileEntry[]> {
    const found: import("../types").FileEntry[] = [];
    const walk = async (dir: string, depth: number): Promise<void> => {
      if (depth > maxDepth) return;
      const entries = await this.list(dir);
      for (const entry of entries) {
        if (entry.type === "folder") {
          await walk(entry.path, depth + 1);
        } else if (entry.ext === "exe" || entry.ext === "bat") {
          found.push(entry);
        }
      }
    };
    await walk(root, 0);
    return found;
  }
};
