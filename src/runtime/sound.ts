/** Sons sintetizados via WebAudio (sem arquivos proprietários da Microsoft). */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function beep(freq: number, start: number, dur: number, vol = 0.04, type: OscillatorType = "sine") {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, ac.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(vol, ac.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.02);
}

export const WinSound = {
  boot() {
    beep(392, 0, 0.32, 0.035);
    beep(523.25, 0.16, 0.38, 0.035);
    beep(659.25, 0.34, 0.5, 0.03);
  },
  open() {
    beep(587.33, 0, 0.09, 0.02);
    beep(880, 0.05, 0.12, 0.015);
  },
  click() {
    beep(740, 0, 0.045, 0.012, "triangle");
  },
  notify() {
    beep(659.25, 0, 0.14, 0.028);
    beep(987.77, 0.11, 0.22, 0.022);
  },
  error() {
    beep(220, 0, 0.18, 0.03, "triangle");
  }
};
