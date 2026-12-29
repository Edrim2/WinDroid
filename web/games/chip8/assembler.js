/** Montador CHIP-8: converte código-fonte simbólico em ROM binária (Uint8Array). */
const ORIGIN = 0x200;

function reg(tok = "") {
  const m = /^V([0-9A-F])$/i.exec(String(tok).trim());
  if (!m) return null;
  return parseInt(m[1], 16);
}

function num(tok, labels, pass) {
  const t = String(tok ?? "0").trim();
  if (t.startsWith("0x") || t.startsWith("$")) return parseInt(t.replace(/^0x|^[$]/i, ""), 16);
  if (/^\d+$/.test(t)) return parseInt(t, 10);
  if (labels.has(t.toUpperCase())) return labels.get(t.toUpperCase());
  if (/^V[0-9A-F]$/i.test(t) || ["F", "I", "[I]", "DT", "ST", "K"].includes(t.toUpperCase())) return ORIGIN; // não é imediato
  if (pass === 2) throw new Error(`Rótulo ou número desconhecido: "${t}"`);
  return ORIGIN;
}

function emit(op, out) {
  out.push((op >> 8) & 0xFF, op & 0xFF);
}

function compilePass(lines, pass, labels, out) {
  for (const raw of lines) {
    let line = raw.replace(/;.*$/, "").trim();
    if (!line) continue;
    const label = /^([A-Z_][A-Z0-9_]*)\s*:/i.exec(line);
    if (label) {
      if (pass === 1) labels.set(label[1].toUpperCase(), ORIGIN + out.length);
      line = line.slice(label[0].length).trim();
      if (!line) continue;
    }
    const [mnRaw, ...argParts] = line.split(/\s+/);
    const argRaw = argParts.join(" ");
    const mn = mnRaw.toUpperCase();
    const args = argRaw.split(",").map((a) => a.trim()).filter(Boolean);

    if (mn === "DB") {
      if (pass === 2) for (const a of args) out.push(num(a, labels, pass) & 0xFF);
      else out.push(...args.map(() => 0));
      continue;
    }
    if (mn === "DW") {
      if (pass === 2) for (const a of args) { const v = num(a, labels, pass); out.push((v >> 8) & 0xFF, v & 0xFF); }
      else for (const a of args) { void a; out.push(0, 0); }
      continue;
    }
    const val = (i) => num(args[i] ?? "0", labels, pass);
    const r = (i) => reg(args[i] ?? "") ?? 0;

    switch (mn) {
      case "CLS": emit(0x00E0, out); break;
      case "RET": emit(0x00EE, out); break;
      case "JP":
        if (args.length === 2 && reg(args[0]) === 0) emit(0xB000 | (val(1) & 0xFFF), out);
        else emit(0x1000 | (val(0) & 0xFFF), out);
        break;
      case "CALL": emit(0x2000 | (val(0) & 0xFFF), out); break;
      case "SE":
        emit(args.length === 2 && reg(args[1]) !== null
          ? 0x5000 | (r(0) << 8) | (r(1) << 4)
          : 0x3000 | (r(0) << 8) | (val(1) & 0xFF), out);
        break;
      case "SNE":
        emit(args.length === 2 && reg(args[1]) !== null
          ? 0x9000 | (r(0) << 8) | (r(1) << 4)
          : 0x4000 | (r(0) << 8) | (val(1) & 0xFF), out);
        break;
      case "LD":
        if (args[0]?.toUpperCase() === "I") emit(0xA000 | (val(1) & 0xFFF), out);
        else if (args[0]?.toUpperCase() === "DT") emit(0xF015 | (r(1) << 8), out);
        else if (args[0]?.toUpperCase() === "ST") emit(0xF018 | (r(1) << 8), out);
        else if (args[1]?.toUpperCase() === "DT") emit(0xF007 | (r(0) << 8), out);
        else if (args[1]?.toUpperCase() === "K") emit(0xF00A | (r(0) << 8), out);
        else if (args[1]?.toUpperCase() === "F") emit(0xF029 | (r(0) << 8), out);
        else if (args[1]?.toUpperCase() === "[I]") emit(0xF065 | (r(0) << 8), out);
        else if (args[0]?.toUpperCase() === "[I]") emit(0xF055 | (r(1) << 8), out);
        else if (reg(args[1]) !== null) emit(0x8000 | (r(0) << 8) | (r(1) << 4), out);
        else emit(0x6000 | (r(0) << 8) | (val(1) & 0xFF), out);
        break;
      case "ADD":
        if (args[0]?.toUpperCase() === "I") emit(0xF01E | (r(1) << 8), out);
        else if (reg(args[1]) !== null) emit(0x8004 | (r(0) << 8) | (r(1) << 4), out);
        else emit(0x7000 | (r(0) << 8) | (val(1) & 0xFF), out);
        break;
      case "OR": emit(0x8001 | (r(0) << 8) | (r(1) << 4), out); break;
      case "AND": emit(0x8002 | (r(0) << 8) | (r(1) << 4), out); break;
      case "XOR": emit(0x8003 | (r(0) << 8) | (r(1) << 4), out); break;
      case "SUB": emit(0x8005 | (r(0) << 8) | (r(1) << 4), out); break;
      case "SHR": emit(0x8006 | (r(0) << 8) | (r(1) << 4), out); break;
      case "SUBN": emit(0x8007 | (r(0) << 8) | (r(1) << 4), out); break;
      case "SHL": emit(0x800E | (r(0) << 8) | (r(1) << 4), out); break;
      case "RND": emit(0xC000 | (r(0) << 8) | (val(1) & 0xFF), out); break;
      case "DRW": emit(0xD000 | (r(0) << 8) | (r(1) << 4) | (val(2) & 0xF), out); break;
      case "SKP": emit(0xE09E | (r(0) << 8), out); break;
      case "SKNP": emit(0xE0A1 | (r(0) << 8), out); break;
      case "BCD": emit(0xF033 | (r(0) << 8), out); break;
      case "SYS": emit(0x0000 | (val(0) & 0xFFF), out); break;
      default:
        if (pass === 2) throw new Error(`Instrução desconhecida na linha: ${raw}`);
    }
  }
}

export function assemble(source) {
  const lines = String(source).split(/\r?\n/);
  const labels = new Map();
  const pass1 = [];
  compilePass(lines, 1, labels, pass1);
  const out = [];
  compilePass(lines, 2, labels, out);
  if (out.length > 4096 - ORIGIN) throw new Error("ROM excede 3584 bytes");
  return new Uint8Array(out);
}

export function hexToRom(hex) {
  const clean = String(hex).replace(/[^0-9A-Fa-f]/g, "");
  if (clean.length % 2) throw new Error("Hex inválido");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}
