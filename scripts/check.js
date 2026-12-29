/** Verifica sintaxe de todos os módulos ES do desktop (sem dependências). */
import { readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

async function walk(dir, out = []) {
  for (const ent of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) await walk(p, out);
    else if (ent.name.endsWith(".js")) out.push(p);
  }
  return out;
}

const files = await walk("web");
let failed = 0;
for (const f of files) {
  try {
    execFileSync(process.execPath, ["--check", f], { stdio: "pipe" });
  } catch (e) {
    console.error(`ERRO em ${f}: ${String(e.stderr || e.message)}`);
    failed += 1;
  }
}
console.log(`${files.length - failed}/${files.length} módulos ES válidos`);
if (failed) process.exit(1);

// 2) Imports estáticos e dinâmicos devem apontar para exports que existem.
// (Um import inexistente é SyntaxError de link e derruba o app inteiro.)
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

function exportsOf(src) {
  const names = new Set();
  for (const m of src.matchAll(/\bexport\s+(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of src.matchAll(/\bexport\s*\{([^}]*)\}/g)) {
    for (const part of m[1].split(",")) {
      const name = part.trim().split(/\s+as\s+/).pop().trim();
      if (name) names.add(name);
    }
  }
  if (/\bexport\s+default\b/.test(src)) names.add("default");
  return names;
}

function resolveTarget(fromFile, spec) {
  const p = resolve(dirname(fromFile), spec);
  return p.endsWith(".js") ? p : `${p}.js`;
}

let bad = 0;
const cache = new Map();
for (const f of files) {
  const src = await readFile(f, "utf8");
  const wanted = [];
  // import { a, b as c } from "./x.js"  |  import d from "./x.js"  |  import d, { a } from "./x.js"
  for (const m of src.matchAll(/\bimport\s+([A-Za-z_$][\w$]*)?\s*(?:,\s*)?(?:\{([^}]*)\})?\s*from\s*["']([^"']+\.js)["']/g)) {
    if (m[1]) wanted.push({ spec: m[3], name: "default" });
    for (const part of (m[2] || "").split(",")) {
      const n = part.trim().split(/\s+as\s+/)[0].trim();
      if (n) wanted.push({ spec: m[3], name: n });
    }
  }
  // import("./x.js").then(({ a }) => …)  — desestruturação estática comum
  for (const m of src.matchAll(/import\(\s*["']([^"']+\.js)["']\s*\)\s*\.then\(\s*\(\s*\{([^}]*)\}/g)) {
    for (const part of m[2].split(",")) {
      const n = part.trim().split(/\s+as\s+/)[0].trim();
      if (n) wanted.push({ spec: m[1], name: n });
    }
  }
  for (const { spec, name } of wanted) {
    const target = resolveTarget(f, spec);
    let exp = cache.get(target);
    if (exp === undefined) {
      try { exp = exportsOf(await readFile(target, "utf8")); } catch { exp = null; }
      cache.set(target, exp);
    }
    if (exp === null) { console.error(`ERRO em ${f}: import inexistente "${spec}"`); bad++; }
    else if (!exp.has(name)) { console.error(`ERRO em ${f}: "${name}" não é exportado por "${spec}"`); bad++; }
  }
}
console.log(`${files.length - bad}/${files.length} módulos sem import quebrado`);
if (bad) process.exit(1);
