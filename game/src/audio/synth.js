// All sound is synthesised with WebAudio at run time: no audio files. One-shot effects (deal,
// play, hit, summon riser and boom, evolve chime, ultimate, win fanfare, loss drone) and a looping
// synthwave track (bass, arpeggio, hats) that starts after the first click or key press.

let ctx = null;
let master = null;
let musicGain = null;
let muted = false;
let musicTimer = null;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.16;
  musicGain.connect(master);
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

export const isMuted = () => muted;

function tone({ freq = 440, to = null, type = 'sine', dur = 0.2, vol = 0.3, delay = 0, attack = 0.005, dest = null }) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(dest ?? master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise({ dur = 0.3, vol = 0.3, delay = 0, filter = 1200, q = 1, type = 'lowpass', sweepTo = null, dest = null }) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(filter, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(dest ?? master);
  src.start(t);
}

export const sfx = {
  click: () => tone({ freq: 880, type: 'square', dur: 0.05, vol: 0.08 }),
  hover: () => tone({ freq: 1320, type: 'sine', dur: 0.04, vol: 0.04 }),
  deal: () => noise({ dur: 0.12, vol: 0.18, filter: 3000, type: 'bandpass', q: 2, sweepTo: 800 }),
  play: () => { tone({ freq: 220, to: 660, type: 'triangle', dur: 0.18, vol: 0.2 }); noise({ dur: 0.15, vol: 0.12, filter: 4000, type: 'highpass' }); },
  part: () => { tone({ freq: 523, type: 'square', dur: 0.08, vol: 0.12 }); tone({ freq: 784, type: 'square', dur: 0.12, vol: 0.12, delay: 0.07 }); noise({ dur: 0.1, vol: 0.15, filter: 6000, type: 'highpass', delay: 0.02 }); },
  hit: (big = false) => { noise({ dur: big ? 0.35 : 0.18, vol: big ? 0.5 : 0.32, filter: big ? 900 : 1800, sweepTo: 200 }); tone({ freq: big ? 140 : 200, to: 50, type: 'sawtooth', dur: 0.2, vol: 0.22 }); },
  block: () => { tone({ freq: 1200, to: 900, type: 'triangle', dur: 0.15, vol: 0.18 }); tone({ freq: 1800, type: 'sine', dur: 0.25, vol: 0.08, delay: 0.03 }); },
  heal: () => { [660, 880, 1100].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, vol: 0.1, delay: i * 0.06 })); },
  destroy: () => { noise({ dur: 0.5, vol: 0.35, filter: 2400, sweepTo: 100 }); tone({ freq: 300, to: 40, type: 'sawtooth', dur: 0.45, vol: 0.18 }); },
  riser: () => { noise({ dur: 1.4, vol: 0.25, filter: 300, sweepTo: 6000, type: 'bandpass', q: 3 }); tone({ freq: 110, to: 880, type: 'sawtooth', dur: 1.4, vol: 0.12, attack: 1.2 }); },
  boom: () => { tone({ freq: 90, to: 30, type: 'sine', dur: 0.9, vol: 0.7 }); noise({ dur: 0.8, vol: 0.45, filter: 1200, sweepTo: 80 }); [262, 330, 392, 523].forEach((f) => tone({ freq: f, type: 'sawtooth', dur: 1.2, vol: 0.06, attack: 0.02 })); },
  evolve: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.14, delay: i * 0.07 })); },
  ultimate: () => { tone({ freq: 55, to: 220, type: 'sawtooth', dur: 1.2, vol: 0.25, attack: 0.6 }); noise({ dur: 1.5, vol: 0.3, filter: 200, sweepTo: 8000, type: 'bandpass', q: 2 }); },
  turn: () => { tone({ freq: 392, type: 'triangle', dur: 0.12, vol: 0.12 }); tone({ freq: 587, type: 'triangle', dur: 0.2, vol: 0.12, delay: 0.1 }); },
  win: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'square', dur: 0.22, vol: 0.12, delay: i * 0.12 })); sfx.boom(); },
  lose: () => { [392, 370, 349, 262].forEach((f, i) => tone({ freq: f, type: 'sawtooth', dur: 0.5, vol: 0.12, delay: i * 0.35 })); noise({ dur: 1.6, vol: 0.2, filter: 400, sweepTo: 60, delay: 0.3 }); },
  error: () => tone({ freq: 160, type: 'square', dur: 0.12, vol: 0.12 }),
};

// ---- music: a 16-step synthwave loop scheduled ahead of time ----

const BASS = [45, 45, 45, 45, 41, 41, 41, 41, 43, 43, 43, 43, 40, 40, 40, 40];
const CHORDS = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]];
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

export function startMusic() {
  const c = ensure();
  if (!c || musicTimer) return;
  let step = 0;
  let next = c.currentTime + 0.1;
  const stepDur = 60 / 104 / 2;
  musicTimer = setInterval(() => {
    while (next < c.currentTime + 0.3) {
      const bar = Math.floor(step / 8) % 4;
      tone({ freq: midi(BASS[(step >> 1) % 16] - 12), type: 'sawtooth', dur: stepDur * 0.9, vol: 0.32, delay: next - c.currentTime, dest: musicGain });
      const chord = CHORDS[bar];
      tone({ freq: midi(chord[step % 3] + 12), type: 'square', dur: stepDur * 0.6, vol: 0.09, delay: next - c.currentTime, dest: musicGain });
      if (step % 2 === 1) noise({ dur: 0.04, vol: 0.08, filter: 8000, type: 'highpass', delay: next - c.currentTime, dest: musicGain });
      if (step % 8 === 0) tone({ freq: 60, to: 35, type: 'sine', dur: 0.25, vol: 0.5, delay: next - c.currentTime, dest: musicGain });
      next += stepDur;
      step += 1;
    }
  }, 60);
}
