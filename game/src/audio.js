// Synthesised match sounds: no audio files, everything is built from
// oscillators and filtered noise through one Web Audio context. The context
// is created lazily on the first user gesture (browsers block audio before
// one), and every call is a no-op when sound is off or unavailable, so the
// headless screenshot runs stay silent and deterministic.
let context = null;
let enabled = true;
let cheerGain = null;

export function setSoundEnabled(on) {
  enabled = on;
}

function audio() {
  if (!enabled || typeof window === 'undefined') return null;
  try {
    if (!context) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(freq, seconds, type, volume, when = 0) {
  const ctx = audio();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function noise(seconds, volume, lowpass) {
  const ctx = audio();
  if (!ctx) return;
  const start = ctx.currentTime;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}

/** A soft thump when a boot meets the ball. */
export function playKick(hard) {
  tone(hard ? 130 : 100, 0.09, 'sine', hard ? 0.5 : 0.3);
  noise(0.05, 0.12, 900);
}

/** A short referee whistle: one blast, or three for full time. */
export function playWhistle(blasts) {
  for (let i = 0; i < blasts; i += 1) {
    tone(2350, 0.28, 'square', 0.08, i * 0.36);
    tone(2480, 0.28, 'square', 0.05, i * 0.36);
  }
}

/** The crowd rising as the ball crosses the line. */
export function playGoalCheer() {
  noise(1.8, 0.5, 2400);
  tone(660, 0.5, 'triangle', 0.1);
  tone(880, 0.6, 'triangle', 0.1, 0.12);
}

/** A click for menus and buttons. */
export function playClick() {
  tone(740, 0.06, 'triangle', 0.15);
}

/** A low murmur that swells while a goal is celebrated. */
export function startCrowdBed() {
  const ctx = audio();
  if (!ctx || cheerGain) return;
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 500;
  cheerGain = ctx.createGain();
  cheerGain.gain.value = 0.0;
  source.connect(filter).connect(cheerGain).connect(ctx.destination);
  source.start();
  cheerGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.6);
}

export function stopCrowdBed() {
  if (!context || !cheerGain) return;
  const gain = cheerGain;
  cheerGain = null;
  gain.gain.linearRampToValueAtTime(0.0, context.currentTime + 0.4);
}
