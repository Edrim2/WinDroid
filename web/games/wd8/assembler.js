/** Montador WD-8: transforma código simbólico em ROM binária. */
const OP = {
  NOP: 0x00, LDI: 0x01, LDR: 0x02, STR: 0x03, ADD: 0x04, SUB: 0x05,
  AND: 0x06, OR: 0x07, XOR: 0x08, SHL: 0x09, SHR: 0x0A,
  INC: 0x0B, DEC: 0x0C, CMP: 0x0D, JMP: 0x0E, JZ: 0x0F, JNZ: 0x10,
  JC: 0x11, JNC: 0x12, CALL: 0x13, RET: 0x14, PUSH: 0x15, POP: 0x16,
  RND: 0x17, CLS: 0x18, PIX: 0x19, SPR: 0x1A, RECT: 0x1B, KEY: 0x1C,
  SND: 0x1D, HALT: 0x1E, MOV: 0x1F, LDW: 0x20, STW: 0x21
};

const SIZE = {
  NOP: 1, RET: 1, CLS: 1, HALT: 1,
  INC: 2, DEC: 2, PUSH: 2, POP: 2, KEY: 2, SND: 2,
  LDI: 3, LDR: 3, STR: 3, ADD: 3, SUB: 3, AND: 3, OR: 3, XOR: 3,
  SHL: 3, SHR: 3, CMP: 3, RND: 3, MOV: 3,
  JMP: 3, JZ: 3, JNZ: 3, JC: 3, JNC: 3, CALL: 3,
  PIX: 4, LDW: 4, STW: 4,
  SPR: 5, RECT: 6
};

function reg(tok) {
  const m = /^R([0-7])$/i.exec(String(tok ?? "").trim());
  return m ? Number(m[1]) : 0;
}

function num(tok, labels, pass) {
  const t = String(tok ?? "0").trim();
  if (t.startsWith("0x") || t.startsWith("$")) return parseInt(t.replace(/^0x|^[$]/i, ""), 16);
  if (/^\d+$/.test(t)) return parseInt(t, 10);
  if (labels.has(t.toUpperCase())) return labels.get(t.toUpperCase());
  if (/^R[0-7]$/i.test(t)) return 0;
  if (pass === 2) throw new Error(`Rótulo ou número desconhecido: "${t}"`);
  return 0;
}

function parse(line) {
  const noComment = line.replace(/;.*$/, "").trim();
  const label = /^([A-Z_][A-Z0-9_]*)\s*:/i.exec(noComment);
  const body = label ? noComment.slice(label[0].length).trim() : noComment;
  const [mn = "", ...rest] = body.split(/\s+/);
  const args = rest.join(" ").split(",").map((a) => a.trim()).filter(Boolean);
  return { label: label?.[1]?.toUpperCase() ?? null, mn: mn.toUpperCase(), args, body };
}

export function assemble(source) {
  const lines = String(source).split(/\r?\n/).map(parse).filter((l) => l.label || l.mn);
  const labels = new Map();
  let addr = 0;

  for (const l of lines) {
    if (l.label) labels.set(l.label, addr);
    if (!l.mn) continue;
    if (l.mn === "DB") addr += l.args.length;
    else {
      const size = SIZE[l.mn];
      if (size === undefined) throw new Error(`Instrução WD-8 desconhecida: ${l.mn}`);
      addr += size;
    }
  }
  if (addr > 0x7000) throw new Error(`ROM WD-8 excede 28672 bytes (${addr})`);

  const out = [];
  const push8 = (v) => out.push(v & 0xFF);
  const push16 = (v) => { push8(v); push8(v >> 8); };

  for (const l of lines) {
    if (!l.mn) continue;
    const a = l.args;
    const v = (i) => num(a[i] ?? "0", labels, 2);
    if (l.mn === "DB") { for (const x of a) push8(num(x, labels, 2)); continue; }
    const code = OP[l.mn];
    push8(code);
    switch (l.mn) {
      case "LDI": push8(reg(a[0])); push8(v(1)); break;
      case "LDR": push8(reg(a[0])); push8(v(1)); break;
      case "STR": push8(v(0)); push8(reg(a[1])); break;
      case "ADD": case "SUB": case "AND": case "OR": case "XOR": case "MOV":
        push8(reg(a[0])); push8(reg(a[1])); break;
      case "SHL": case "SHR": push8(reg(a[0])); push8(v(1)); break;
      case "INC": case "DEC": case "PUSH": case "POP": case "KEY":
        push8(reg(a[0])); break;
      case "CMP": push8(reg(a[0])); push8(v(1)); break;
      case "RND": push8(reg(a[0])); push8(v(1)); break;
      case "SND": push8(v(0)); break;
      case "JMP": case "JZ": case "JNZ": case "JC": case "JNC": case "CALL":
        push16(v(0)); break;
      case "PIX": push8(reg(a[0])); push8(reg(a[1])); push8(v(2)); break;
      case "RECT": push8(reg(a[0])); push8(reg(a[1])); push8(reg(a[2])); push8(reg(a[3])); push8(v(4)); break;
      case "SPR": push16(v(0)); push8(reg(a[1])); push8(reg(a[2])); push8(v(3)); break;
      case "LDW": push16(v(0)); push8(reg(a[1])); break;
      case "STW": push16(v(0)); push8(reg(a[1])); break;
    }
  }
  return new Uint8Array(out);
}

export function hexToRom(hex) {
  const clean = String(hex).replace(/[^0-9A-Fa-f]/g, "");
  if (clean.length % 2) throw new Error("Hex inválido");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}
