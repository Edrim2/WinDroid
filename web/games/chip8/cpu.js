/** Interpretador CHIP-8 fiel (COSMAC VIP), sem dependências de DOM. */
const FONT = [
  0xF0, 0x90, 0x90, 0x90, 0xF0, // 0
  0x20, 0x60, 0x20, 0x20, 0x70, // 1
  0xF0, 0x10, 0xF0, 0x80, 0xF0, // 2
  0xF0, 0x10, 0xF0, 0x10, 0xF0, // 3
  0x90, 0x90, 0xF0, 0x10, 0x10, // 4
  0xF0, 0x80, 0xF0, 0x10, 0xF0, // 5
  0xF0, 0x80, 0xF0, 0x90, 0xF0, // 6
  0xF0, 0x10, 0x20, 0x40, 0x40, // 7
  0xF0, 0x90, 0xF0, 0x90, 0xF0, // 8
  0xF0, 0x90, 0xF0, 0x10, 0xF0, // 9
  0xF0, 0x90, 0xF0, 0x90, 0x90, // A
  0xE0, 0x90, 0xE0, 0x90, 0xE0, // B
  0xF0, 0x80, 0x80, 0x80, 0xF0, // C
  0xE0, 0x90, 0x90, 0x90, 0xE0, // D
  0xF0, 0x80, 0xF0, 0x80, 0xF0, // E
  0xF0, 0x80, 0xF0, 0x80, 0x80  // F
];

export class CHIP8 {
  constructor() {
    this.ram = new Uint8Array(4096);
    this.ram.set(FONT, 0x50);
    this.V = new Uint8Array(16);
    this.stack = new Uint16Array(16);
    this.display = new Uint8Array(64 * 32);
    this.keys = new Uint8Array(16);
    this.reset();
  }

  reset() {
    this.ram.fill(0, 0x200);
    this.V.fill(0);
    this.stack.fill(0);
    this.display.fill(0);
    this.keys.fill(0);
    this.I = 0;
    this.pc = 0x200;
    this.sp = 0;
    this.dt = 0;
    this.st = 0;
    this.halted = false;
    this.cycles = 0;
    this.waitingKey = -1;
    this.lastOpcode = 0;
    this.error = "";
  }

  loadRom(bytes) {
    this.reset();
    const rom = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (rom.length > 4096 - 0x200) throw new Error("ROM CHIP-8 muito grande (máx. 3584 bytes)");
    this.ram.set(rom, 0x200);
  }

  key(index, down) {
    if (index >= 0 && index < 16) this.keys[index] = down ? 1 : 0;
  }

  tickTimers() {
    if (this.dt > 0) this.dt--;
    if (this.st > 0) this.st--;
  }

  snapshot() {
    return {
      ram: Array.from(this.ram), V: Array.from(this.V), stack: Array.from(this.stack),
      display: Array.from(this.display), keys: Array.from(this.keys),
      I: this.I, pc: this.pc, sp: this.sp, dt: this.dt, st: this.st,
      halted: this.halted, cycles: this.cycles, waitingKey: this.waitingKey,
      lastOpcode: this.lastOpcode, error: this.error
    };
  }

  restore(s) {
    this.ram.set(s.ram); this.V.set(s.V); this.stack.set(s.stack);
    this.display.set(s.display); this.keys.set(s.keys);
    this.I = s.I; this.pc = s.pc; this.sp = s.sp; this.dt = s.dt; this.st = s.st;
    this.halted = s.halted; this.cycles = s.cycles; this.waitingKey = s.waitingKey;
    this.lastOpcode = s.lastOpcode; this.error = s.error;
  }

  step() {
    if (this.halted) return;
    if (this.pc < 0x200 || this.pc >= 0xFFE) {
      this.halted = true;
      this.error = `PC fora da ROM: 0x${this.pc.toString(16)}`;
      return;
    }
    const op = (this.ram[this.pc] << 8) | this.ram[this.pc + 1];
    this.lastOpcode = op;
    this.pc += 2;
    this.cycles++;

    const x = (op >> 8) & 0xF;
    const y = (op >> 4) & 0xF;
    const kk = op & 0xFF;
    const nnn = op & 0xFFF;
    const n = op & 0xF;
    const V = this.V;

    switch (op & 0xF000) {
      case 0x0000:
        if (op === 0x00E0) this.display.fill(0);
        else if (op === 0x00EE) this.pc = this.stack[--this.sp & 0xF];
        // 0nnn (SYS) ignorado em intérpretes modernos
        break;
      case 0x1000: this.pc = nnn; break;
      case 0x2000: this.stack[this.sp++ & 0xF] = this.pc; this.pc = nnn; break;
      case 0x3000: if (V[x] === kk) this.pc += 2; break;
      case 0x4000: if (V[x] !== kk) this.pc += 2; break;
      case 0x5000: if (n === 0 && V[x] === V[y]) this.pc += 2; break;
      case 0x6000: V[x] = kk; break;
      case 0x7000: V[x] = (V[x] + kk) & 0xFF; break;
      case 0x8000:
        switch (n) {
          case 0x0: V[x] = V[y]; break;
          case 0x1: V[x] |= V[y]; break;
          case 0x2: V[x] &= V[y]; break;
          case 0x3: V[x] ^= V[y]; break;
          case 0x4: {
            const sum = V[x] + V[y];
            V[x] = sum & 0xFF;
            V[0xF] = sum > 0xFF ? 1 : 0;
            break;
          }
          case 0x5: {
            const diff = V[x] - V[y];
            V[x] = diff & 0xFF;
            V[0xF] = V[x] >= V[y] ? 1 : 0;
            break;
          }
          case 0x6: V[0xF] = V[y] & 1; V[x] = V[y] >> 1; break;
          case 0x7: {
            const diff = V[y] - V[x];
            V[x] = diff & 0xFF;
            V[0xF] = V[y] >= V[x] ? 1 : 0;
            break;
          }
          case 0xE: V[0xF] = (V[y] >> 7) & 1; V[x] = (V[y] << 1) & 0xFF; break;
        }
        break;
      case 0x9000: if (n === 0 && V[x] !== V[y]) this.pc += 2; break;
      case 0xA000: this.I = nnn; break;
      case 0xB000: this.pc = (nnn + V[0]) & 0xFFF; break;
      case 0xC000: V[x] = Math.floor(Math.random() * 256) & kk; break;
      case 0xD000: {
        let collided = 0;
        let ix = V[x] % 64;
        let iy = V[y] % 32;
        for (let row = 0; row < n; row++) {
          const sprite = this.ram[(this.I + row) & 0xFFF];
          for (let col = 0; col < 8; col++) {
            if (!(sprite & (0x80 >> col))) continue;
            const px = (ix + col) % 64;
            const py = (iy + row) % 32;
            const pos = py * 64 + px;
            if (this.display[pos]) collided = 1;
            this.display[pos] ^= 1;
          }
        }
        V[0xF] = collided;
        break;
      }
      case 0xE000:
        if (op === 0xE09E) { if (this.keys[V[x] & 0xF]) this.pc += 2; }
        else if (op === 0xE0A1) { if (!this.keys[V[x] & 0xF]) this.pc += 2; }
        break;
      case 0xF000:
        switch (kk) {
          case 0x07: V[x] = this.dt; break;
          case 0x0A: {
            let pressed = -1;
            for (let k = 0; k < 16; k++) if (this.keys[k]) { pressed = k; break; }
            if (pressed < 0) this.pc -= 2;
            else V[x] = pressed;
            break;
          }
          case 0x15: this.dt = V[x]; break;
          case 0x18: this.st = V[x]; break;
          case 0x1E: this.I = (this.I + V[x]) & 0xFFF; break;
          case 0x29: this.I = 0x50 + (V[x] & 0xF) * 5; break;
          case 0x33: {
            const v = V[x];
            this.ram[this.I & 0xFFF] = Math.floor(v / 100);
            this.ram[(this.I + 1) & 0xFFF] = Math.floor(v / 10) % 10;
            this.ram[(this.I + 2) & 0xFFF] = v % 10;
            break;
          }
          case 0x55: for (let i = 0; i <= x; i++) this.ram[(this.I + i) & 0xFFF] = V[i]; break;
          case 0x65: for (let i = 0; i <= x; i++) V[i] = this.ram[(this.I + i) & 0xFFF]; break;
        }
        break;
    }
  }
}
