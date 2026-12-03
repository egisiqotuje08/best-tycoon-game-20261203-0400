// audio.js — procedural WebAudio blips: coin, bell, build, turnaway,
// click, storm. No audio files; silent until the first user gesture.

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

export function playSound(name) {
  if (name === 'coin') { tone(1318, 0.09, 'square', 0.045); tone(1760, 0.12, 'square', 0.035, 0.05); }
  else if (name === 'bell') tone(880, 0.3, 'sine', 0.07);
  else if (name === 'build') { tone(220, 0.12, 'triangle', 0.08); tone(330, 0.14, 'triangle', 0.06, 0.07); }
  else if (name === 'turnaway') tone(196, 0.16, 'sawtooth', 0.035);
  else if (name === 'click') tone(660, 0.05, 'square', 0.025);
  else if (name === 'storm') tone(98, 0.5, 'sawtooth', 0.045);
}

export function drainSounds(state) {
  while (state.soundQueue.length) playSound(state.soundQueue.shift());
}
