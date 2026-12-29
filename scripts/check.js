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
