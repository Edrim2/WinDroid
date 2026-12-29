/** ROMs CHIP-8 originais escritas em montador e compiladas para binário. */
import { assemble } from "./assembler.js";

const PONG = `
; Teclas: 1/4 = raquete esquerda, 2/3 = raquete direita
        LD V4, 12       ; y raquete esquerda
        LD V5, 12       ; y raquete direita
        LD V0, 30       ; x bola
        LD V1, 15       ; y bola
        LD V2, 1        ; dx
        LD V3, 1        ; dy
        LD V6, 0        ; placar esquerda
        LD V7, 0        ; placar direita
LOOP:
        CLS
        LD F, V6
        LD V8, 24
        DRW V8, 2, 5
        LD F, V7
        LD V8, 36
        DRW V8, 2, 5
        LD I, PADDLE
        LD V8, 2
        DRW V8, V4, 6
        LD I, PADDLE
        LD V8, 61
        DRW V8, V5, 6
        LD I, BALL
        DRW V0, V1, 2
        ; entrada esquerda
        LD V8, 1
        SKP V8
        JP NO_LU
        LD V8, V4
        SE V8, 3
        ADD V4, 0xFE
NO_LU:
        LD V8, 4
        SKP V8
        JP NO_LD
        LD V8, V4
        SE V8, 24
        ADD V4, 2
NO_LD:
        ; entrada direita
        LD V8, 2
        SKP V8
        JP NO_RU
        LD V8, V5
        SE V8, 3
        ADD V5, 0xFE
NO_RU:
        LD V8, 3
        SKP V8
        JP NO_RD
        LD V8, V5
        SE V8, 24
        ADD V5, 2
NO_RD:
        ADD V0, V2
        ADD V1, V3
        SE V1, 1
        JP CHK_BOT
        LD V3, 1
CHK_BOT:
        SE V1, 29
        JP CHK_LEFT
        LD V3, 0xFF
CHK_LEFT:
        SE V0, 5
        JP CHK_RIGHT
        LD V9, V4
        CALL HITL
CHK_RIGHT:
        SE V0, 58
        JP CHK_SCORE
        LD V9, V5
        CALL HITR
CHK_SCORE:
        SE V0, 1
        JP CHK_SCORE_R
        ADD V7, 1
        LD V0, 30
        LD V1, 15
        LD V2, 1
        LD V8, 5
        LD ST, V8
        JP WAIT
CHK_SCORE_R:
        SE V0, 62
        JP WAIT
        ADD V6, 1
        LD V0, 30
        LD V1, 15
        LD V2, 0xFF
        LD V8, 5
        LD ST, V8
WAIT:
        LD V8, 2
        LD DT, V8
W1:
        LD V8, DT
        SE V8, 0
        JP W1
        JP LOOP

HITL:
        LD V8, V1
        SUB V8, V9
        SE VF, 0
        JP HITL_END
        LD VA, 6
        SUB VA, V8
        SE VF, 0
        JP HITL_END
        LD V2, 1
        LD V3, 1
        LD VA, 3
        SUB VA, V8
        SE VF, 0
        JP HITL_END
        LD V3, 0xFF
HITL_END:
        RET

HITR:
        LD V8, V1
        SUB V8, V9
        SE VF, 0
        JP HITR_END
        LD VA, 6
        SUB VA, V8
        SE VF, 0
        JP HITR_END
        LD V2, 0xFF
        LD V3, 1
        LD VA, 3
        SUB VA, V8
        SE VF, 0
        JP HITR_END
        LD V3, 0xFF
HITR_END:
        RET

PADDLE: DB 0xC0, 0xC0, 0xC0, 0xC0, 0xC0, 0xC0
BALL:   DB 0xC0, 0xC0
`;

const BREAKOUT = `
; Teclas: 4 = esquerda, 6 = direita
        LD V0, 30       ; x bola
        LD V1, 20       ; y bola
        LD V2, 1        ; dx
        LD V3, 1        ; dy
        LD V4, 28       ; x raquete
        LD V6, 0        ; placar
        LD V7, 0        ; tijolos restantes
LOOP:
        CLS
        LD F, V6
        LD V8, 28
        DRW V8, 1, 5
        ; tijolos (3 linhas de 6 blocos)
        LD I, BRICK
        LD V8, 4
        DRW V8, 6, 2
        LD V8, 14
        DRW V8, 6, 2
        LD V8, 24
        DRW V8, 6, 2
        LD V8, 34
        DRW V8, 6, 2
        LD V8, 44
        DRW V8, 6, 2
        LD V8, 54
        DRW V8, 6, 2
        LD I, PADDLE
        DRW V4, V5, 2
        LD I, BALL
        DRW V0, V1, 2
        ; mover raquete
        LD V8, 4
        SKP V8
        JP NO_LEFT
        LD V8, V4
        SE V8, 2
        ADD V4, 0xFE
NO_LEFT:
        LD V8, 6
        SKP V8
        JP NO_RIGHT
        LD V8, V4
        SE V8, 54
        ADD V4, 2
NO_RIGHT:
        ADD V0, V2
        ADD V1, V3
        SE V0, 1
        JP CHK_R
        LD V2, 1
CHK_R:
        SE V0, 62
        JP CHK_TOP
        LD V2, 0xFF
CHK_TOP:
        SE V1, 1
        JP CHK_BRICK
        LD V3, 1
CHK_BRICK:
        SE V1, 8
        JP CHK_PADDLE
        LD V3, 0xFF
        LD V8, 9
        LD ST, V8
        ADD V6, 1
        ADD V7, 1
CHK_PADDLE:
        SE V1, 29
        JP WAIT
        LD V8, V0
        SUB V8, V4
        SE VF, 0
        JP RESET
        LD VA, 8
        SUB VA, V8
        SE VF, 0
        JP RESET
        LD V3, 0xFF
        JP WAIT
RESET:
        LD V0, 30
        LD V1, 20
        LD V2, 1
        LD V3, 1
        LD V4, 28
WAIT:
        LD V8, 2
        LD DT, V8
W1:
        LD V8, DT
        SE V8, 0
        JP W1
        JP LOOP
PADDLE: DB 0xFF, 0xFF
BALL:   DB 0xC0, 0xC0
BRICK:  DB 0xFC, 0xFC
`;

const INVADERS = `
; Teclas: 4/6 = nave, 5 = atirar
        LD V0, 30       ; x nave
        LD V1, 29       ; y nave
        LD V2, 28       ; x invasor
        LD V3, 6        ; y invasor
        LD V4, 0        ; direção invasores
        LD V5, 0        ; x tiro (255 = inativo)
        LD V6, 0        ; y tiro
        LD V7, 0        ; pontos
LOOP:
        CLS
        LD F, V7
        LD V8, 2
        DRW V8, 1, 5
        LD I, ALIEN
        DRW V2, V3, 4
        LD I, SHIP
        DRW V0, V1, 3
        SE V5, 0xFF
        JP DRAW_BULLET
        JP INPUT
DRAW_BULLET:
        LD I, BULLET
        DRW V5, V6, 2
INPUT:
        LD V8, 4
        SKP V8
        JP NO_L
        LD V8, V0
        SE V8, 2
        ADD V0, 0xFE
NO_L:
        LD V8, 6
        SKP V8
        JP NO_R
        LD V8, V0
        SE V8, 58
        ADD V0, 2
NO_R:
        LD V8, 5
        SKP V8
        JP FIRED
        SE V5, 0xFF
        JP FIRED
        LD V5, V0
        ADD V5, 2
        LD V6, 26
FIRED:
        SE V5, 0xFF
        JP MOVE_BULLET
        JP MOVE_ALIEN
MOVE_BULLET:
        ADD V6, 0xFE
        SE V6, V3
        JP BULLET_TOP
        ; acerto: x do tiro perto do invasor
        LD V8, V5
        SUB V8, V2
        SE VF, 0
        JP BULLET_TOP
        LD VA, 8
        SUB VA, V8
        SE VF, 0
        JP BULLET_TOP
        LD V5, 0xFF
        ADD V7, 1
        RND V2, 50
        LD V8, 7
        LD ST, V8
        JP MOVE_ALIEN
BULLET_TOP:
        SE V6, 1
        JP MOVE_ALIEN
        LD V5, 0xFF
MOVE_ALIEN:
        SE V4, 0
        JP ALIEN_LEFT
        ADD V2, 1
        LD V8, V2
        SE V8, 54
        JP ALIEN_STEP
        LD V4, 1
        JP ALIEN_STEP
ALIEN_LEFT:
        ADD V2, 0xFF
        LD V8, V2
        SE V8, 2
        JP ALIEN_STEP
        LD V4, 0
ALIEN_STEP:
        LD V8, 3
        LD DT, V8
W1:
        LD V8, DT
        SE V8, 0
        JP W1
        JP LOOP
SHIP:   DB 0x18, 0x3C, 0x7E
ALIEN:  DB 0x24, 0x7E, 0x5A, 0x24
BULLET: DB 0x10, 0x10
`;

const SNAKE = `
; Teclas: 2=cima, 8=baixo, 4=esquerda, 6=direita
        LD V0, 30       ; x cabeça
        LD V1, 16       ; y cabeça
        LD V2, 2        ; dx
        LD V3, 0        ; dy
        LD V4, 0        ; pontos
        RND V5, 50      ; x comida
        ADD V5, 4
        RND V6, 22      ; y comida
        ADD V6, 4
LOOP:
        CLS
        LD F, V4
        LD V8, 2
        DRW V8, 1, 5
        LD I, FOOD
        DRW V5, V6, 2
        LD I, HEAD
        DRW V0, V1, 2
        ; direção
        LD V8, 2
        SKP V8
        JP NO_UP
        LD V2, 0
        LD V3, 0xFF
NO_UP:
        LD V8, 8
        SKP V8
        JP NO_DN
        LD V2, 0
        LD V3, 1
NO_DN:
        LD V8, 4
        SKP V8
        JP NO_LT
        LD V2, 0xFF
        LD V3, 0
NO_LT:
        LD V8, 6
        SKP V8
        JP NO_RT
        LD V2, 1
        LD V3, 0
NO_RT:
        ADD V0, V2
        ADD V1, V3
        SE V0, 1
        JP CHK_R
        JP RESET
CHK_R:
        SE V0, 62
        JP CHK_T
        JP RESET
CHK_T:
        SE V1, 1
        JP CHK_B
        JP RESET
CHK_B:
        SE V1, 29
        JP CHK_FOOD
        JP RESET
CHK_FOOD:
        SE V0, V5
        JP WAIT
        SE V1, V6
        JP WAIT
        ADD V4, 1
        LD V8, 6
        LD ST, V8
        RND V5, 50
        ADD V5, 4
        RND V6, 22
        ADD V6, 4
WAIT:
        LD V8, 3
        LD DT, V8
W1:
        LD V8, DT
        SE V8, 0
        JP W1
        JP LOOP
RESET:
        LD V0, 30
        LD V1, 16
        LD V2, 2
        LD V3, 0
        LD V4, 0
        JP LOOP
FOOD: DB 0x60, 0x60
HEAD: DB 0xE0, 0xE0
`;

const DODGE = `
; Teclas: 4/6 = mover, desvie dos blocos que caem
        LD V0, 30       ; x jogador
        LD V1, 28       ; y jogador
        LD V2, 20       ; x obstáculo
        LD V3, 0        ; y obstáculo
        LD V4, 0        ; pontos
LOOP:
        CLS
        LD F, V4
        LD V8, 28
        DRW V8, 1, 5
        LD I, WALL
        DRW V2, V3, 3
        LD I, PLAYER
        DRW V0, V1, 3
        LD V8, 4
        SKP V8
        JP NO_L
        LD V8, V0
        SE V8, 2
        ADD V0, 0xFE
NO_L:
        LD V8, 6
        SKP V8
        JP NO_R
        LD V8, V0
        SE V8, 58
        ADD V0, 2
NO_R:
        ADD V3, 1
        SE V3, 25
        JP CHK_HIT
        LD V8, V0
        SUB V8, V2
        LD VA, 8
        SUB VA, V8
        SE VF, 0
        JP CHK_HIT
        LD V8, 4
        LD ST, V8
        ADD V4, 1
        LD V3, 0
        RND V2, 52
        ADD V2, 2
CHK_HIT:
        SE V3, 28
        JP WAIT
        LD V8, V0
        SUB V8, V2
        SE VF, 0
        JP WAIT
        LD VA, 8
        SUB VA, V8
        SE VF, 0
        JP WAIT
        LD V8, 8
        LD ST, V8
        LD V4, 0
        LD V3, 0
WAIT:
        LD V8, 2
        LD DT, V8
W1:
        LD V8, DT
        SE V8, 0
        JP W1
        JP LOOP
WALL:   DB 0xF0, 0xF0, 0xF0
PLAYER: DB 0x18, 0x3C, 0x7E
`;

const SOURCES = [
  { id: "pong", title: "Pong", desc: "1/4 e 2/3 movem as raquetes", source: PONG },
  { id: "breakout", title: "Breakout", desc: "4/6 movem a raquete", source: BREAKOUT },
  { id: "invaders", title: "Space Invaders", desc: "4/6 nave · 5 atirar", source: INVADERS },
  { id: "snake", title: "Snake", desc: "2/4/6/8 direção", source: SNAKE },
  { id: "dodge", title: "Dodge", desc: "4/6 desvie dos blocos", source: DODGE }
];

export const CHIP8_ROMS = SOURCES.map((r) => ({ ...r, bytes: assemble(r.source) }));
