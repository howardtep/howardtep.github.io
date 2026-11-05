// Web Audio helpers: plucked-string synth, beeps, metronome, pitch detection.
let _ctx = null;
function audioCtx() {
  if (!_ctx) _ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (_ctx.state === "suspended") _ctx.resume();
  return _ctx;
}

// ---- Karplus-Strong plucked string ----
const _pluckCache = new Map();
function pluckBuffer(freq) {
  const key = freq.toFixed(2);
  if (_pluckCache.has(key)) return _pluckCache.get(key);
  const c = audioCtx();
  const sr = c.sampleRate;
  const len = Math.floor(sr * 2.5);
  const buf = c.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);
  const N = Math.max(2, Math.round(sr / freq));
  const ring = new Float32Array(N);
  let prev = 0;
  for (let i = 0; i < N; i++) {
    // slightly low-passed noise burst = softer, more guitar-like attack
    const n = Math.random() * 2 - 1;
    prev = prev * 0.5 + n * 0.5;
    ring[i] = prev;
  }
  const decay = 0.997;
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const a = ring[idx];
    const b = ring[(idx + 1) % N];
    out[i] = a;
    ring[idx] = (a + b) * 0.5 * decay;
    idx = (idx + 1) % N;
  }
  _pluckCache.set(key, buf);
  return buf;
}

function pluck(freq, when = 0, gain = 0.35) {
  const c = audioCtx();
  const src = c.createBufferSource();
  src.buffer = pluckBuffer(freq);
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(g).connect(c.destination);
  src.start(c.currentTime + when);
}

function strumChord(chord) {
  let t = 0;
  chord.frets.forEach((fret, i) => {
    if (fret < 0) return;
    pluck(STRINGS[i].freq * Math.pow(2, fret / 12), t, 0.25);
    t += 0.035;
  });
}

function beep(freq = 880, dur = 0.12, when = 0, vol = 0.25) {
  const c = audioCtx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.value = freq;
  const t = c.currentTime + when;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function chime() {
  beep(660, 0.25, 0, 0.2);
  beep(880, 0.25, 0.15, 0.2);
  beep(1320, 0.4, 0.3, 0.2);
}

// ---- Metronome (lookahead scheduler) ----
const Metronome = {
  bpm: 70,
  beatsPerBar: 4,
  running: false,
  _next: 0,
  _beat: 0,
  _timer: null,
  onBeat: null,
  start() {
    const c = audioCtx();
    this.running = true;
    this._beat = 0;
    this._next = c.currentTime + 0.05;
    this._timer = setInterval(() => this._schedule(), 25);
  },
  stop() {
    this.running = false;
    clearInterval(this._timer);
  },
  _schedule() {
    const c = audioCtx();
    while (this._next < c.currentTime + 0.1) {
      const accent = this._beat % this.beatsPerBar === 0;
      beep(accent ? 1500 : 1000, 0.05, this._next - c.currentTime, accent ? 0.35 : 0.2);
      const beat = this._beat % this.beatsPerBar;
      const delay = Math.max(0, (this._next - c.currentTime) * 1000);
      setTimeout(() => this.onBeat && this.onBeat(beat), delay);
      this._next += 60 / this.bpm;
      this._beat++;
    }
  },
};

// ---- Pitch detection (simplified YIN) ----
function detectPitch(buf, sr) {
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / buf.length);
  if (rms < 0.008) return -1;

  const minLag = Math.floor(sr / 1100);
  const maxLag = Math.min(Math.ceil(sr / 65), Math.floor(buf.length / 2));
  const W = buf.length - maxLag;
  const cm = new Float32Array(maxLag + 2);
  cm[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= maxLag; tau++) {
    let s = 0;
    for (let j = 0; j < W; j++) {
      const x = buf[j] - buf[j + tau];
      s += x * x;
    }
    running += s;
    cm[tau] = running ? (s * tau) / running : 1;
  }
  cm[maxLag + 1] = cm[maxLag];

  let tau = -1;
  for (let t = minLag; t <= maxLag; t++) {
    if (cm[t] < 0.15) {
      while (t + 1 <= maxLag && cm[t + 1] < cm[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) {
    // fall back to the global minimum if it's reasonably clear
    let best = minLag;
    for (let t = minLag; t <= maxLag; t++) if (cm[t] < cm[best]) best = t;
    if (cm[best] > 0.35) return -1;
    tau = best;
  }
  const x0 = cm[tau - 1], x1 = cm[tau], x2 = cm[tau + 1];
  const denom = x0 + x2 - 2 * x1;
  const refined = denom ? tau + (x0 - x2) / (2 * denom) : tau;
  return sr / refined;
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
function noteInfo(freq) {
  const midi = 69 + 12 * Math.log2(freq / 440);
  const n = Math.round(midi);
  return {
    name: NOTE_NAMES[((n % 12) + 12) % 12],
    octave: Math.floor(n / 12) - 1,
    cents: (midi - n) * 100,
  };
}
function centsBetween(freq, target) {
  return 1200 * Math.log2(freq / target);
}
