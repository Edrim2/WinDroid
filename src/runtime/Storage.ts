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

function demoLookup(path: string): DemoNode | undefined {
  const parts = normalizePath(path).split("/").filter(Boolean);
  let node = demoRoot;
  for (const part of parts) {
    if (node.type !== "folder" || !node.children?.[part]) return undefined;
    node = node.children[part];
  }
  return node;
}

const NATIVE_ROOT = "windroid";

function nativePath(path: string): string {
  const clean = normalizePath(path).replace(/^\/+/, "");
  return clean ? `${NATIVE_ROOT}/${clean}` : NATIVE_ROOT;
}

export const WinStorage = {
  isNative: isNativePlatform,

  async ensureRoot(): Promise<void> {
    if (!isNativePlatform()) return;
    try {
      await Filesystem.mkdir({
        path: NATIVE_ROOT,
        directory: Directory.ExternalStorage,
        recursive: true
      });
    } catch {
      // Pasta já existe ou permissão ainda não concedida.
    }
  },

  async list(path: string): Promise<import("../types").FileEntry[]> {
    const clean = normalizePath(path);
    if (!isNativePlatform()) {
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

    await this.ensureRoot();
    try {
      const result = await Filesystem.readdir({
        path: nativePath(clean),
        directory: Directory.ExternalStorage
      });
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
    const result = await Filesystem.readFile({
      path: nativePath(clean),
      directory: Directory.ExternalStorage,
      encoding: Encoding.UTF8
    });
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
    await this.ensureRoot();
    await Filesystem.writeFile({
      path: nativePath(clean),
      data: content,
      directory: Directory.ExternalStorage,
      encoding: Encoding.UTF8
    });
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
    await this.ensureRoot();
    await Filesystem.writeFile({
      path: nativePath(clean),
      data: base64,
      directory: Directory.ExternalStorage
    });
  },

  async readBase64(path: string): Promise<string | null> {
    const clean = normalizePath(path);
    if (!isNativePlatform()) {
      const node = demoLookup(clean);
      const c = node?.type === "file" ? node.content : undefined;
      if (!c) return null;
      return c.includes(",") ? c.slice(c.indexOf(",") + 1) : c;
    }
    const result = await Filesystem.readFile({
      path: nativePath(clean),
      directory: Directory.ExternalStorage
    });
    return typeof result.data === "string" ? result.data : null;
  },

  async delete(path: string): Promise<void> {
    const clean = normalizePath(path);
    if (!isNativePlatform()) {
      const parent = demoLookup(dirname(clean));
      if (parent?.children) delete parent.children[basename(clean)];
      return;
    }
    await Filesystem.deleteFile({
      path: nativePath(clean),
      directory: Directory.ExternalStorage
    });
  },

  async mkdir(path: string): Promise<void> {
    const clean = normalizePath(path);
    if (!isNativePlatform()) {
      const parent = demoLookup(dirname(clean));
      if (!parent || parent.type !== "folder") throw new Error("Pasta pai não encontrada");
      parent.children![basename(clean)] = { type: "folder", children: {} };
      return;
    }
    await Filesystem.mkdir({
      path: nativePath(clean),
      directory: Directory.ExternalStorage,
      recursive: true
    });
  },

  async getNativeUri(path: string): Promise<string> {
    const result = await Filesystem.getUri({
      path: nativePath(path),
      directory: Directory.ExternalStorage
    });
    return result.uri;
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
