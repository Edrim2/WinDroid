/** WD-8: console 8-bit fictício com CPU própria, VRAM 128×96 (4 cores) e som. */
export const VRAM_ADDR = 0x7000;
export const VRAM_W = 128;
export const VRAM_H = 96;
export const PALETTE = ["#0b1020", "#6478ff", "#38d6c4", "#ffcf5c"];

export class WD8 {
  constructor() {
    this.ram = new Uint8Array(0x8000);
    this.R = new Uint8Array(8);
    this.stack = new Uint16Array(16);
    this.reset();
  }

  reset() {
    this.ram.fill(0);
    this.R.fill(0);
    this.stack.fill(0);
    this.pc = 0;
    this.sp = 0;
    this.Z = false;
    this.C = false;
    this.input = 0;
    this.halted = false;
    this.cycles = 0;
    this.sound = 0;
    this.error = "";
  }

  loadRom(bytes) {
    this.reset();
    const rom = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (rom.length > VRAM_ADDR) throw new Error("ROM WD-8 muito grande (máx. 28672 bytes)");
    this.ram.set(rom, 0);
  }

  rb(a) { return this.ram[a & 0x7FFF]; }
  wb(a, v) { this.ram[a & 0x7FFF] = v & 0xFF; }
  imm16() { const v = this.rb(this.pc) | (this.rb(this.pc + 1) << 8); this.pc = (this.pc + 2) & 0x7FFF; return v; }
  arg() { const v = this.rb(this.pc); this.pc = (this.pc + 1) & 0x7FFF; return v; }
  reg() { return this.arg() & 7; }

  clearVram() {
    this.ram.fill(0, VRAM_ADDR, VRAM_ADDR + (VRAM_W * VRAM_H) / 4);
  }

  pixel(x, y, color) {
    if (x < 0 || y < 0 || x >= VRAM_W || y >= VRAM_H) return;
    const idx = VRAM_ADDR + ((y * VRAM_W + x) >> 2);
    const shift = (3 - (x & 3)) * 2;
    this.ram[idx] = (this.ram[idx] & ~(3 << shift)) | ((color & 3) << shift);
  }

  rect(x, y, w, h, color) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.pixel(x + i, y + j, color);
  }

  sprite(addr, x, y, color) {
    for (let row = 0; row < 8; row++) {
      const bits = this.rb(addr + row);
      for (let col = 0; col < 8; col++) {
        if (bits & (0x80 >> col)) this.pixel(x + col, y + row, color);
      }
    }
  }

  snapshot() {
    return {
      ram: Array.from(this.ram), R: Array.from(this.R), stack: Array.from(this.stack),
      pc: this.pc, sp: this.sp, Z: this.Z, C: this.C, input: this.input,
      halted: this.halted, cycles: this.cycles, sound: this.sound, error: this.error
    };
  }

  restore(s) {
    this.ram.set(s.ram); this.R.set(s.R); this.stack.set(s.stack);
    this.pc = s.pc; this.sp = s.sp; this.Z = s.Z; this.C = s.C;
    this.input = s.input; this.halted = s.halted; this.cycles = s.cycles;
    this.sound = s.sound; this.error = s.error;
  }

  step() {
    if (this.halted) return;
    const op = this.arg();
    const R = this.R;

    switch (op) {
      case 0x00: break; // NOP
      case 0x01: R[this.reg()] = this.arg(); break; // LDI r, imm8
      case 0x02: R[this.reg()] = this.rb(this.arg()); break; // LDR r, addr8
      case 0x03: this.wb(this.arg(), R[this.reg()]); break; // STR addr8, r
      case 0x04: { // ADD r, s
        const d = this.reg(), s = this.reg(), v = R[d] + R[s];
        R[d] = v & 0xFF; this.Z = R[d] === 0; this.C = v > 0xFF; break;
      }
      case 0x05: { // SUB r, s
        const d = this.reg(), s = this.reg(), v = R[d] - R[s];
        this.C = R[d] >= R[s]; R[d] = v & 0xFF; this.Z = R[d] === 0; break;
      }
      case 0x06: { const d = this.reg(), s = this.reg(); R[d] &= R[s]; this.Z = R[d] === 0; break; } // AND
      case 0x07: { const d = this.reg(), s = this.reg(); R[d] |= R[s]; this.Z = R[d] === 0; break; } // OR
      case 0x08: { const d = this.reg(), s = this.reg(); R[d] ^= R[s]; this.Z = R[d] === 0; break; } // XOR
      case 0x09: { const d = this.reg(), n = this.arg() & 7; R[d] = (R[d] << n) & 0xFF; this.Z = R[d] === 0; break; } // SHL
      case 0x0A: { const d = this.reg(), n = this.arg() & 7; R[d] = R[d] >> n; this.Z = R[d] === 0; break; } // SHR
      case 0x0B: { const d = this.reg(); R[d] = (R[d] + 1) & 0xFF; this.Z = R[d] === 0; break; } // INC
      case 0x0C: { const d = this.reg(); R[d] = (R[d] - 1) & 0xFF; this.Z = R[d] === 0; break; } // DEC
      case 0x0D: { const d = this.reg(), v = this.arg(); this.Z = R[d] === v; this.C = R[d] >= v; break; } // CMP r, imm8
      case 0x0E: this.pc = this.imm16(); break; // JMP
      case 0x0F: { const a = this.imm16(); if (this.Z) this.pc = a; break; } // JZ
      case 0x10: { const a = this.imm16(); if (!this.Z) this.pc = a; break; } // JNZ
      case 0x11: { const a = this.imm16(); if (this.C) this.pc = a; break; } // JC
      case 0x12: { const a = this.imm16(); if (!this.C) this.pc = a; break; } // JNC
      case 0x13: this.stack[this.sp++ & 15] = this.pc; this.pc = this.imm16(); break; // CALL
      case 0x14: this.pc = this.stack[--this.sp & 15]; break; // RET
      case 0x15: this.wb(0x7E00 + (this.sp++ & 15), R[this.reg()]); break; // PUSH r
      case 0x16: R[this.reg()] = this.rb(0x7E00 + (--this.sp & 15)); break; // POP r
      case 0x17: { const d = this.reg(), max = this.arg(); R[d] = Math.floor(Math.random() * (max + 1)); break; } // RND
      case 0x18: this.clearVram(); break; // CLS
      case 0x19: { const x = R[this.reg()], y = R[this.reg()], c = this.arg(); this.pixel(x, y, c); break; } // PIX
      case 0x1A: { const a = this.imm16(), x = R[this.reg()], y = R[this.reg()], c = this.arg(); this.sprite(a, x, y, c); break; } // SPR
      case 0x1B: { const x = R[this.reg()], y = R[this.reg()], w = R[this.reg()], h = R[this.reg()], c = this.arg(); this.rect(x, y, w, h, c); break; } // RECT
      case 0x1C: R[this.reg()] = this.input; break; // KEY
      case 0x1D: this.sound = this.arg(); break; // SND
      case 0x1E: this.halted = true; break; // HALT
      case 0x1F: R[this.reg()] = R[this.reg()]; break; // MOV r, s
      case 0x20: { const a = this.imm16(); R[this.reg()] = this.rb(a); break; } // LD addr16, r
      case 0x21: { const a = this.imm16(); this.wb(a, R[this.reg()]); break; } // ST addr16, r
      default:
        this.halted = true;
        this.error = `Opcode desconhecido 0x${op.toString(16)} em 0x${(this.pc - 1).toString(16)}`;
    }
    this.cycles++;
    if (this.pc >= VRAM_ADDR && this.pc < 0x7E00) {
      this.halted = true;
      this.error = "PC entrou na VRAM";
    }
  }
}
