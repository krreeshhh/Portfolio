// Swarm sounds synthesized live with Web Audio API (no external audio files).
export type SwarmSound = 'press' | 'release' | 'hover' | 'arrive' | 'tap' | 'key' | 'draw' | 'drop' | 'leave';
type Opts = { pan?: number; dur?: number };

const GAP: Partial<Record<SwarmSound, number>> = {
  hover: 70,
  arrive: 45,
  leave: 45,
  tap: 20,
  key: 12,
  draw: 30,
  drop: 30,
};

let ctx: AudioContext | null = null;
let out: GainNode;
let noise: AudioBuffer;
const lastAt = new Map<SwarmSound, number>();
const muted = (() => {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem('sound-off') === '1';
  } catch {
    return false;
  }
})();

function wake() {
  if (typeof window === 'undefined') return;
  if (!ctx) {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AudioCtx();
    } catch {
      return;
    }
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.ratio.value = 8;
    out = ctx.createGain();
    out.gain.value = 0.7;
    out.connect(limiter).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function tone(dest: AudioNode, t: number, f0: number, f1: number, dur: number, vol: number, type: OscillatorType = 'sine') {
  const o = ctx!.createOscillator();
  const g = ctx!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function air(dest: AudioNode, t: number, f0: number, f1: number, dur: number, vol: number, q = 1, env: 'hit' | 'swell' = 'hit') {
  const s = ctx!.createBufferSource();
  const f = ctx!.createBiquadFilter();
  const g = ctx!.createGain();
  s.buffer = noise;
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  if (env === 'hit') {
    g.gain.exponentialRampToValueAtTime(vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  } else {
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.5);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
  }
  s.connect(f).connect(g).connect(dest);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.02);
}

const SWISH = Float32Array.from({ length: 32 }, (_, i) => {
  const x = i / 31;
  return Math.max(0.0001, x < 0.25 ? Math.sin((Math.PI / 2) * (x / 0.25)) : Math.cos((Math.PI / 2) * ((x - 0.25) / 0.75)));
});

function swish(dest: AudioNode, t: number, f0: number, f1: number, dur: number, vol: number) {
  const d = Math.min(0.13, Math.max(0.08, dur));
  const s = ctx!.createBufferSource();
  const f = ctx!.createBiquadFilter();
  const g = ctx!.createGain();
  s.buffer = noise;
  s.loop = true;
  f.type = 'lowpass';
  f.Q.value = 0.2;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueCurveAtTime(SWISH.map((v) => v * vol), t, d);
  s.connect(f).connect(g).connect(dest);
  s.start(t, Math.random() * 0.5);
  s.stop(t + d + 0.02);
}

function mouse(dest: AudioNode, t: number, k: number, v: number) {
  const j = k * rnd(0.98, 1.02);
  air(dest, t, 4200 * j, 4200 * j, 0.004, 0.26 * v, 1.1);
  tone(dest, t, 1350 * j, 1100 * j, 0.012, 0.07 * v);
  air(dest, t + 0.0025, 7000 * j, 7000 * j, 0.002, 0.1 * v, 2);
}

export function playSwarmSound(name: SwarmSound, { pan = 0, dur = 0.2 }: Opts = {}) {
  if (typeof window === 'undefined' || muted || document.hidden) return;
  wake();
  if (!ctx || ctx.state !== 'running') return;
  const now = performance.now();
  const gap = GAP[name];
  if (gap && now - (lastAt.get(name) ?? -1e9) < gap) return;
  lastAt.set(name, now);

  let dest: AudioNode = out;
  if (pan) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan)) * 0.7;
    p.connect(out);
    dest = p;
  }
  const t = ctx.currentTime + 0.005;
  switch (name) {
    case 'press':
      mouse(dest, t, 1, 1);
      break;
    case 'release':
      mouse(dest, t, 1.18, 0.55);
      break;
    case 'hover':
      tone(dest, t, 2300, 2150, 0.025, 0.045);
      break;
    case 'arrive':
      swish(dest, t, 500, 2200, dur, 0.07);
      break;
    case 'tap':
      mouse(dest, t, 1, 0.5);
      mouse(dest, t + 0.075, 1.18, 0.28);
      break;
    case 'key':
      air(dest, t, rnd(2400, 4200), rnd(2400, 4200), 0.009, rnd(0.05, 0.085), 3);
      tone(dest, t, rnd(700, 950), 600, 0.014, 0.025);
      break;
    case 'draw':
      air(dest, t, 500, 2200, dur, 0.045, 1.4, 'swell');
      break;
    case 'drop':
      tone(dest, t, 520, 240, 0.09, 0.14);
      air(dest, t, 1800, 1800, 0.01, 0.06, 1.5);
      break;
    case 'leave':
      swish(dest, t, 2200, 500, dur, 0.055);
      break;
  }
}

let started = false;
export function startSwarmAudio() {
  if (typeof window === 'undefined' || started) return;
  started = true;
  for (const ev of ['keydown', 'pointerdown', 'pointerup', 'touchend']) {
    window.addEventListener(ev, wake, { passive: true });
  }
}
