import { useParty } from "@/lib/party/store";

let ctx: AudioContext | null = null;

export function unlockAudio() {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  if (!ctx) ctx = new Ctx();
  if (ctx.state === "suspended") void ctx.resume();
}

function beep(freq: number, dur: number, gain = 0.04, type: OscillatorType = "sine", delay = 0) {
  if (!ctx || !useParty.getState().sound) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function haptic(pattern: number | number[]) {
  if (useParty.getState().sound) navigator.vibrate?.(pattern);
}

export function playTick() {
  haptic(6);
  beep(720, 0.03, 0.025, "square");
}

export function playLand() {
  haptic([18, 30, 26]);
  beep(392, 0.12, 0.045);
  beep(588, 0.16, 0.04, "sine", 0.09);
}

export function playOk() {
  haptic(14);
  beep(494, 0.09, 0.04);
  beep(740, 0.13, 0.035, "sine", 0.08);
}

export function playBuzz() {
  haptic([70, 40, 70]);
  beep(160, 0.22, 0.04, "sawtooth");
}

export function playFanfare() {
  haptic([30, 40, 30, 40, 90]);
  [392, 494, 588, 784].forEach((f, i) => beep(f, 0.22, 0.05, "triangle", i * 0.13));
}
