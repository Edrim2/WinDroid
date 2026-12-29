/** ROMs WD-8 escritas em montador e compiladas para binário. */
import { assemble } from "./assembler.js";

const RACER = `
; WD Racer - desvie do obstáculo. bits: 0=esquerda, 1=direita
INIT:
        LDI R0, 58
        STW PX, R0
        LDI R0, 30
        STW OX, R0
        LDI R0, 0
        STW OY, R0
        STW SC, R0
LOOP:
        CLS
        LDW SC, R0
        MOV R1, R0
        SHL R1, 1
        ADD R1, R0
        LDI R2, 2
        LDI R3, 2
        LDI R4, 4
        RECT R2, R3, R1, R4, 3
        LDW OX, R0
        LDW OY, R1
        LDI R2, 12
        LDI R3, 10
        RECT R0, R1, R2, R3, 1
        LDW PX, R0
        LDI R1, 80
        LDI R2, 12
        LDI R3, 10
        RECT R0, R1, R2, R3, 3
        LDW OY, R0
        INC R0
        STW OY, R0
        CMP R0, 96
        JC PASSOU
        CMP R0, 71
        JC COLIDE
        JMP SEMCOL
COLIDE:
        CMP R0, 90
        JC SEMCOL
        LDW OX, R1
        LDW PX, R2
        MOV R3, R1
        SUB R3, R2
        CMP R3, 12
        JC WRAP
        JMP OVER
WRAP:
        CMP R3, 245
        JC OVER
        JMP SEMCOL
PASSOU:
        RND R1, 100
        LDI R2, 14
        ADD R1, R2
        STW OX, R1
        LDI R1, 0
        STW OY, R1
        LDW SC, R1
        CMP R1, 40
        JC SEMCOL
        INC R1
        STW SC, R1
SEMCOL:
        KEY R0
        MOV R1, R0
        LDI R2, 1
        AND R1, R2
        JZ NAOEQ
        LDW PX, R1
        CMP R1, 4
        JC MVEQ
        JMP NAOEQ
MVEQ:   DEC R1
        DEC R1
        STW PX, R1
NAOEQ:
        KEY R0
        MOV R1, R0
        LDI R2, 2
        AND R1, R2
        JZ NAOED
        LDW PX, R1
        CMP R1, 114
        JC NAOED
        INC R1
        INC R1
        STW PX, R1
NAOED:
        LDI R0, 80
DELAY:  DEC R0
        JNZ DELAY
        JMP LOOP
OVER:
        SND 40
        LDI R0, 25
D2:     DEC R0
        JNZ D2
        LDI R0, 0
        STW SC, R0
        STW OY, R0
        RND R1, 100
        LDI R2, 14
        ADD R1, R2
        STW OX, R1
        JMP SEMCOL
PX: DB 0
OX: DB 0
OY: DB 0
SC: DB 0
`;

const WHACK = `
; WD Whack - acerte o buraco iluminado. bits: 0=esq 1=dir 2=cima 3=baixo
INIT:
        RND R0, 3
        STW HOLE, R0
        LDI R0, 0
        STW SC, R0
        LDI R0, 100
        STW TIMER, R0
LOOP:
        CLS
        LDW SC, R0
        MOV R1, R0
        SHL R1, 1
        ADD R1, R0
        LDI R2, 2
        LDI R3, 2
        LDI R4, 4
        RECT R2, R3, R1, R4, 3
        LDI R5, 16
        LDI R6, 14
        LDW HOLE, R7
        CMP R7, 0
        JNZ E0
        LDI R0, 10
        LDI R1, 44
        RECT R0, R1, R5, R6, 3
        JMP B1
E0:     LDI R0, 10
        LDI R1, 44
        RECT R0, R1, R5, R6, 1
B1:     CMP R7, 1
        JNZ E1
        LDI R0, 102
        LDI R1, 44
        RECT R0, R1, R5, R6, 3
        JMP B2
E1:     LDI R0, 102
        LDI R1, 44
        RECT R0, R1, R5, R6, 1
B2:     CMP R7, 2
        JNZ E2
        LDI R0, 56
        LDI R1, 6
        RECT R0, R1, R5, R6, 3
        JMP B3
E2:     LDI R0, 56
        LDI R1, 6
        RECT R0, R1, R5, R6, 1
B3:     CMP R7, 3
        JNZ E3
        LDI R0, 56
        LDI R1, 76
        RECT R0, R1, R5, R6, 3
        JMP B4
E3:     LDI R0, 56
        LDI R1, 76
        RECT R0, R1, R5, R6, 1
B4:
        KEY R0
        MOV R1, R0
        CMP R7, 0
        JNZ M1
        LDI R2, 1
        JMP TEST
M1:     CMP R7, 1
        JNZ M2
        LDI R2, 2
        JMP TEST
M2:     CMP R7, 2
        JNZ M3
        LDI R2, 4
        JMP TEST
M3:     LDI R2, 8
TEST:   AND R1, R2
        JZ TEMPO
        SND 16
        LDW SC, R1
        CMP R1, 40
        JC SEMPT
        INC R1
        STW SC, R1
SEMPT:  MOV R3, R7
NV1:    RND R0, 3
        MOV R2, R0
        SUB R2, R3
        JZ NV1
        STW HOLE, R0
        LDI R0, 80
        STW TIMER, R0
        JMP ATRASO
TEMPO:  LDW TIMER, R0
        DEC R0
        STW TIMER, R0
        JNZ ATRASO
        MOV R3, R7
NV2:    RND R0, 3
        MOV R2, R0
        SUB R2, R3
        JZ NV2
        STW HOLE, R0
        LDI R0, 65
        STW TIMER, R0
ATRASO: LDI R0, 55
DELAY:  DEC R0
        JNZ DELAY
        JMP LOOP
HOLE:  DB 0
SC:    DB 0
TIMER: DB 0
TMP:   DB 0
`;

/** Breakout: gerado para cobrir as 3 linhas x 8 colunas de tijolos. */
function breakoutSource() {
  const rowY = [10, 19, 28];
  const rowColor = [3, 2, 1];
  const rowVar = ["B0", "B1", "B2"];
  const parts = [];

  for (let r = 0; r < 3; r++) {
    parts.push(`        LDW ${rowVar[r]}, R6`);
    parts.push(`        CMP R6, 0`);
    parts.push(`        JZ SKIPROW${r}`);
    for (let c = 0; c < 8; c++) {
      parts.push(`        LDI R4, ${1 << c}`);
      parts.push(`        MOV R5, R6`);
      parts.push(`        AND R5, R4`);
      parts.push(`        JZ SK${r}${c}`);
      parts.push(`        LDI R0, ${c * 15}`);
      parts.push(`        LDI R1, ${rowY[r]}`);
      parts.push(`        LDI R2, 14`);
      parts.push(`        LDI R3, 7`);
      parts.push(`        RECT R0, R1, R2, R3, ${rowColor[r]}`);
      parts.push(`SK${r}${c}:`);
    }
    parts.push(`SKIPROW${r}:`);
  }
  return parts.join("\n");
}

const BREAKOUT = `
; WD Breakout - 4 = esquerda, 6 = direita
INIT:
        LDI R0, 56
        STW PX, R0
        LDI R0, 60
        STW BX, R0
        LDI R0, 40
        STW BY, R0
        LDI R0, 1
        STW DX, R0
        LDI R0, 0xFF
        STW DY, R0
        LDI R0, 0
        STW SC, R0
        LDI R0, 0xFF
        STW B0, R0
        STW B1, R0
        STW B2, R0
LOOP:
        CLS
        LDW SC, R0
        MOV R1, R0
        SHL R1, 1
        ADD R1, R0
        LDI R2, 2
        LDI R3, 2
        LDI R4, 4
        RECT R2, R3, R1, R4, 3
__BRICKS__
        LDW PX, R0
        LDI R1, 86
        LDI R2, 16
        LDI R3, 6
        RECT R0, R1, R2, R3, 2
        LDW BX, R0
        LDW BY, R1
        LDI R2, 4
        LDI R3, 4
        RECT R0, R1, R2, R3, 3
        LDW BX, R0
        LDW DX, R1
        ADD R0, R1
        STW BX, R0
        LDW BY, R0
        LDW DY, R1
        ADD R0, R1
        STW BY, R0
        LDW BX, R0
        CMP R0, 1
        JC NX1
        LDI R0, 1
        STW DX, R0
NX1:    LDW BX, R0
        CMP R0, 123
        JNC NX2
        LDI R0, 0xFF
        STW DX, R0
NX2:    LDW BY, R0
        CMP R0, 1
        JC NY1
        LDI R0, 1
        STW DY, R0
NY1:    LDW DY, R0
        CMP R0, 1
        JNZ NY2
        LDW BY, R0
        CMP R0, 83
        JNC NY2
        CMP R0, 92
        JC NY2
        LDW PX, R1
        LDW BX, R3
        MOV R4, R3
        SUB R4, R1
        CMP R4, 16
        JC PW
        JMP BOUNCE
PW:     CMP R4, 253
        JC BOUNCE
        JMP NY2
BOUNCE: LDI R0, 0xFF
        STW DY, R0
        SND 6
NY2:    LDW BY, R0
        CMP R0, 95
        JC LOST
        JMP CHECKB
LOST:   LDI R0, 60
        STW BX, R0
        LDI R0, 50
        STW BY, R0
        LDI R0, 1
        STW DX, R0
        LDI R0, 0xFF
        STW DY, R0
        JMP INPUT
CHECKB: LDW DY, R0
        CMP R0, 0xFF
        JNZ INPUT
        LDW BY, R0
        CMP R0, 7
        JC TB1
        JMP INPUT
TB1:    CMP R0, 17
        JC TB2
        LDI R7, 0
        JMP HITCOL
TB2:    CMP R0, 26
        JC TB3
        LDI R7, 1
        JMP HITCOL
TB3:    CMP R0, 35
        JC INPUT
        LDI R7, 2
HITCOL: LDW BX, R0
        LDI R1, 0
        CMP R0, 15
        JNC COLDONE
        LDI R1, 1
        CMP R0, 30
        JNC COLDONE
        LDI R1, 2
        CMP R0, 45
        JNC COLDONE
        LDI R1, 3
        CMP R0, 60
        JNC COLDONE
        LDI R1, 4
        CMP R0, 75
        JNC COLDONE
        LDI R1, 5
        CMP R0, 90
        JNC COLDONE
        LDI R1, 6
        CMP R0, 105
        JNC COLDONE
        LDI R1, 7
COLDONE:
        LDI R2, 0xFE
        CMP R1, 1
        JNC MASKDONE
        LDI R2, 0xFD
        CMP R1, 2
        JNC MASKDONE
        LDI R2, 0xFB
        CMP R1, 3
        JNC MASKDONE
        LDI R2, 0xF7
        CMP R1, 4
        JNC MASKDONE
        LDI R2, 0xEF
        CMP R1, 5
        JNC MASKDONE
        LDI R2, 0xDF
        CMP R1, 6
        JNC MASKDONE
        LDI R2, 0xBF
MASKDONE:
        LDI R4, 0xFF
        XOR R4, R2
        CMP R7, 0
        JNZ T1R
        LDW B0, R3
        MOV R5, R3
        AND R5, R4
        JZ NOHIT
        AND R3, R2
        STW B0, R3
        JMP CLEARED
T1R:    CMP R7, 1
        JNZ T2R
        LDW B1, R3
        MOV R5, R3
        AND R5, R4
        JZ NOHIT
        AND R3, R2
        STW B1, R3
        JMP CLEARED
T2R:    LDW B2, R3
        MOV R5, R3
        AND R5, R4
        JZ NOHIT
        AND R3, R2
        STW B2, R3
CLEARED:
        LDI R0, 1
        STW DY, R0
        SND 8
        LDW SC, R0
        CMP R0, 40
        JC NOPT
        INC R0
        STW SC, R0
NOPT:   LDW B0, R0
        LDW B1, R1
        OR R0, R1
        LDW B2, R1
        OR R0, R1
        JNZ INPUT
        SND 60
        LDI R0, 0
        LDI R1, 0
        LDI R2, 128
        LDI R3, 96
        RECT R0, R1, R2, R3, 3
        LDI R0, 130
WDELAY: DEC R0
        JNZ WDELAY
        JMP INIT
NOHIT:  JMP INPUT
INPUT:  KEY R0
        MOV R1, R0
        LDI R2, 1
        AND R1, R2
        JZ NOL
        LDW PX, R0
        CMP R0, 2
        JC MVL
        JMP NOL
MVL:    DEC R0
        DEC R0
        STW PX, R0
NOL:    KEY R0
        MOV R1, R0
        LDI R2, 2
        AND R1, R2
        JZ NOR
        LDW PX, R0
        CMP R0, 111
        JC NOR
        INC R0
        INC R0
        STW PX, R0
NOR:    LDI R0, 100
DELAY:  DEC R0
        JNZ DELAY
        JMP LOOP
PX: DB 0
BX: DB 0
BY: DB 0
DX: DB 0
DY: DB 0
SC: DB 0
B0: DB 0
B1: DB 0
B2: DB 0
`.replace("__BRICKS__", breakoutSource());

const SOURCES = [
  { id: "racer", title: "WD Racer", desc: "4/6 desvie do obstáculo", source: RACER },
  { id: "whack", title: "WD Whack", desc: "2/4/6/8 acerte o buraco", source: WHACK },
  { id: "breakout", title: "WD Breakout", desc: "4/6 mova a raquete", source: BREAKOUT }
];

export const WD8_ROMS = SOURCES.map((r) => ({ ...r, bytes: assemble(r.source) }));
