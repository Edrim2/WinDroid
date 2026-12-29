/** Sistema de arquivos virtual persistido no IndexedDB. */
import { bus } from "./events.js";

const DB_NAME = "windroid-fs";
const STORE = "nodes";
const SEED = ["Área de Trabalho", "Documentos", "Imagens", "Músicas", "Downloads", "Jogos"];

function uid() {
  return `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function now() {
  return new Date().toISOString();
}

export class VirtualFS {
  #db = null;
  #nodes = new Map();
  #rootId = "root";
  #ready = null;

  init() {
    if (!this.#ready) this.#ready = this.#init();
    return this.#ready;
  }

  async #init() {
    try {
      this.#db = await new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined") { reject(new Error("IndexedDB indisponível")); return; }
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("Falha ao abrir o IndexedDB"));
        setTimeout(() => reject(new Error("IndexedDB sem resposta em 4 s")), 4000);
      });
      this.#nodes = new Map(await this.#allFromDb());
    } catch (err) {
      // Sem persistência: o sistema segue funcionando só em memória.
      console.warn("[WinDroid] IndexedDB indisponível — arquivos só em memória.", err);
      this.#db = null;
      this.#nodes = new Map();
    }
    if (!this.#nodes.has(this.#rootId)) {
      await this.#put({ id: this.#rootId, parent: null, name: "WinDroid", type: "folder", created: now(), modified: now(), trashed: false });
      for (const name of SEED) await this.mkdir(this.#rootId, name, true);
      await this.writeFile(this.#idOf("Documentos"), "Bem-vindo.txt",
        "Bem-vindo ao WinDroid 5.0!\n\nEste é um sistema de arquivos virtual salvo no IndexedDB do navegador.\n");
      await this.writeFile(this.#idOf("Área de Trabalho"), "Ler-me.txt",
        "Arraste ícones na área de trabalho, use o Explorador e experimente os aplicativos.\n");
    }
    bus.emit("fs:change");
    return this;
  }

  #idOf(name, parent = this.#rootId) {
    for (const n of this.#nodes.values()) {
      if (n.parent === parent && n.name === name && !n.trashed) return n.id;
    }
    return null;
  }

  #allFromDb() {
    return new Promise((resolve, reject) => {
      const tx = this.#db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve(req.result.map((n) => [n.id, n]));
      req.onerror = () => reject(req.error);
    });
  }

  async #put(node) {
    this.#nodes.set(node.id, node);
    if (this.#db) {
      await new Promise((resolve, reject) => {
        const tx = this.#db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(node);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    }
    bus.emit("fs:change");
  }

  async #delete(id) {
    this.#nodes.delete(id);
    if (this.#db) {
      await new Promise((resolve, reject) => {
        const tx = this.#db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(id);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    }
    bus.emit("fs:change");
  }

  get root() { return this.#nodes.get(this.#rootId); }
  get(id) { return this.#nodes.get(id) ?? null; }

  list(parentId = this.#rootId, { trash = false } = {}) {
    return [...this.#nodes.values()]
      .filter((n) => n.parent === parentId && Boolean(n.trashed) === trash)
      .sort((a, b) => (a.type !== b.type ? (a.type === "folder" ? -1 : 1) : a.name.localeCompare(b.name, "pt-BR")))
      .map((n) => ({ ...n }));
  }

  trashList() {
    return [...this.#nodes.values()].filter((n) => n.trashed).map((n) => ({ ...n }));
  }

  childrenRecursive(id, { includeSelf = true } = {}) {
    const out = [];
    const walk = (cur) => {
      if (includeSelf) out.push(cur);
      for (const n of this.#nodes.values()) if (n.parent === cur.id && n.trashed === cur.trashed) walk(n);
    };
    const node = this.get(id);
    if (node) walk(node);
    return out.map((n) => ({ ...n }));
  }

  path(id) {
    const parts = [];
    let cur = this.get(id);
    let guard = 0;
    while (cur && cur.id !== this.#rootId && guard++ < 64) {
      parts.unshift(cur.name);
      cur = cur.parent ? this.get(cur.parent) : null;
    }
    return "/" + parts.join("/");
  }

  resolve(path, parentId = this.#rootId) {
    const parts = String(path).replace(/\\/g, "/").split("/").filter(Boolean);
    let cur = this.get(parentId);
    for (const part of parts) {
      if (!cur) return null;
      if (part === ".") continue;
      if (part === "..") { cur = cur.parent ? this.get(cur.parent) : cur; continue; }
      const next = [...this.#nodes.values()].find((n) => n.parent === cur.id && n.name === part && !n.trashed);
      if (!next) return null;
      cur = next;
    }
    return cur;
  }

  #uniqueName(parentId, name) {
    const taken = new Set(this.list(parentId).map((n) => n.name.toLowerCase()));
    if (!taken.has(name.toLowerCase())) return name;
    const dot = name.lastIndexOf(".");
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : "";
    let i = 2;
    while (taken.has(`${base} (${i})${ext}`.toLowerCase())) i++;
    return `${base} (${i})${ext}`;
  }

  async mkdir(parentId, name, quiet = false) {
    if (!this.get(parentId)) throw new Error("Pasta pai não encontrada");
    const node = {
      id: uid(),
      parent: parentId,
      name: this.#uniqueName(parentId, String(name).trim() || "Nova pasta"),
      type: "folder",
      created: now(),
      modified: now(),
      trashed: false
    };
    await this.#put(node);
    if (!quiet) bus.emit("fs:created", node);
    return node;
  }

  async writeFile(parentId, name, content = "", { mime = "text/plain", blob = null, overwrite = true } = {}) {
    if (!this.get(parentId)) throw new Error("Pasta pai não encontrada");
    const raw = String(name).trim() || "Sem título.txt";
    const clean = overwrite ? raw : this.#uniqueName(parentId, raw);
    const existing = [...this.#nodes.values()].find((n) => n.parent === parentId && n.name === clean && !n.trashed && n.type === "file");
    const node = existing ?? {
      id: uid(), parent: parentId, name: clean, type: "file", created: now(), trashed: false
    };
    node.content = content;
    node.blob = blob;
    node.mime = mime;
    node.size = blob ? blob.size : String(content).length;
    node.modified = now();
    await this.#put(node);
    return node;
  }

  async saveText(id, content) {
    const node = this.get(id);
    if (!node || node.type !== "file") throw new Error("Arquivo não encontrado");
    node.content = String(content);
    node.blob = null;
    node.mime = "text/plain";
    node.size = node.content.length;
    node.modified = now();
    await this.#put(node);
    return node;
  }

  async readText(id) {
    const node = this.get(id);
    if (!node) return "";
    if (node.blob) return await node.blob.text();
    return String(node.content ?? "");
  }

  async readBlob(id) {
    const node = this.get(id);
    if (!node) return null;
    if (node.blob) return node.blob;
    return new Blob([String(node.content ?? "")], { type: node.mime || "text/plain" });
  }

  async dataUrl(id) {
    const node = this.get(id);
    const blob = await this.readBlob(id);
    if (!blob) return null;
    return new Promise((resolve) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result));
      fr.onerror = () => resolve(null);
      fr.readAsDataURL(blob);
    });
  }

  async rename(id, name) {
    const node = this.get(id);
    if (!node || node.id === this.#rootId) throw new Error("Não é possível renomear");
    const clean = String(name).trim();
    if (!clean) throw new Error("Nome inválido");
    node.name = clean;
    node.modified = now();
    await this.#put(node);
    return node;
  }

  async move(id, targetParentId) {
    const node = this.get(id);
    const target = this.get(targetParentId);
    if (!node || !target || target.type !== "folder") throw new Error("Destino inválido");
    if (id === targetParentId || this.childrenRecursive(id).some((c) => c.id === targetParentId)) {
      throw new Error("Não é possível mover uma pasta para dentro dela mesma");
    }
    node.parent = targetParentId;
    node.name = this.#uniqueName(targetParentId, node.name);
    node.modified = now();
    await this.#put(node);
    return node;
  }

  async copy(id, targetParentId = id && this.get(id)?.parent) {
    const src = this.get(id);
    const target = this.get(targetParentId);
    if (!src || !target || target.type !== "folder") throw new Error("Destino inválido");
    const map = new Map();
    const cloneNode = async (original, parent) => {
      const copy = {
        ...original,
        id: uid(),
        parent,
        name: this.#uniqueName(parent, original.name),
        created: now(),
        modified: now(),
        trashed: false
      };
      await this.#put(copy);
      map.set(original.id, copy.id);
      if (original.type === "folder") {
        for (const child of this.list(original.id)) await cloneNode(child, copy.id);
      }
      return copy;
    };
    return cloneNode(src, targetParentId);
  }

  async trash(id) {
    for (const node of this.childrenRecursive(id)) {
      node.trashed = true;
      node.deletedAt = now();
      await this.#put(node);
    }
  }

  async restore(id) {
    const node = this.get(id);
    if (!node) return;
    const parentAlive = node.parent && this.get(node.parent) && !this.get(node.parent).trashed;
    const target = parentAlive ? node.parent : this.#idOf("Documentos");
    for (const n of this.childrenRecursive(id)) {
      n.trashed = false;
      delete n.deletedAt;
      await this.#put(n);
    }
    if (!parentAlive) await this.move(id, target);
  }

  async emptyTrash() {
    for (const n of [...this.#nodes.values()].filter((x) => x.trashed)) await this.#delete(n.id);
  }

  search(query, { includeTrash = false } = {}) {
    const q = String(query).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (!q) return [];
    return [...this.#nodes.values()]
      .filter((n) => n.id !== this.#rootId && (includeTrash || !n.trashed))
      .filter((n) => n.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q))
      .map((n) => ({ ...n, fullPath: this.path(n.id) }))
      .slice(0, 100);
  }

  async importFiles(fileList, parentId) {
    const out = [];
    for (const file of Array.from(fileList)) {
      const isText = file.type.startsWith("text/") || /\.(txt|md|json|csv|js|css|html|log|ini|xml)$/i.test(file.name);
      if (isText && file.size < 2 * 1024 * 1024) {
        out.push(await this.writeFile(parentId, file.name, await file.text(), { mime: file.type || "text/plain" }));
      } else {
        out.push(await this.writeFile(parentId, file.name, "", { mime: file.type || "application/octet-stream", blob: file }));
      }
    }
    return out;
  }

  async exportFile(id) {
    const node = this.get(id);
    if (!node || node.type !== "file") return;
    const blob = await this.readBlob(id);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = node.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  usage() {
    let total = 0;
    let files = 0;
    for (const n of this.#nodes.values()) {
      if (n.type === "file" && !n.trashed) { total += n.size || 0; files++; }
    }
    return { bytes: total, files, folders: [...this.#nodes.values()].filter((n) => n.type === "folder" && !n.trashed).length };
  }
}
