// audio.js — procedural WebAudio sound per game event, no audio
// files: playCoinSound on every payout, playBellSound when a ship
// lands, playBuildSound on build/upgrade, playTurnawaySound when a
// guest refuses, playStormSound on storm damage, playClickSound on
// UI taps. Silent until the first user gesture.

let ctx = null;

export function ensureAudio() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, delay = 0) {
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playCoinSound() {
  tone(1318, 0.09, 'square', 0.045);
  tone(1760, 0.12, 'square', 0.035, 0.05);
}

export function playBellSound() {
  tone(880, 0.3, 'sine', 0.07);
  tone(1320, 0.22, 'sine', 0.04, 0.09);
}

export function playBuildSound() {
  tone(220, 0.12, 'triangle', 0.08);
  tone(330, 0.14, 'triangle', 0.06, 0.07);
  tone(440, 0.16, 'triangle', 0.05, 0.14);
}

export function playTurnawaySound() {
  tone(196, 0.16, 'sawtooth', 0.035);
  tone(147, 0.2, 'sawtooth', 0.03, 0.08);
}

export function playStormSound() {
  tone(98, 0.5, 'sawtooth', 0.045);
  tone(65, 0.7, 'sawtooth', 0.04, 0.12);
}

export function playClickSound() {
  tone(660, 0.05, 'square', 0.025);
}

export function playSound(name) {
  if (name === 'coin') playCoinSound();
  else if (name === 'bell') playBellSound();
  else if (name === 'build') playBuildSound();
  else if (name === 'turnaway') playTurnawaySound();
  else if (name === 'storm') playStormSound();
  else if (name === 'click') playClickSound();
}

export function drainSounds(state) {
  while (state.soundQueue.length) playSound(state.soundQueue.shift());
}
