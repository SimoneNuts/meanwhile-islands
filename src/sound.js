// What the world sounds like. Nothing is recorded: the sea, the birds, the fire and the drums are made here, by the browser,
// from noise and a few tones. It stays silent until someone asks for it, and it only follows what is on the screen.
let A = null, // the audio context, made at the first touch
  out = null,
  sea = null,
  rain = null,
  next = { bird: 0, crack: 0, drum: 0, cricket: 0 };
const noise = (a, brown) => {
  const b = a.createBuffer(1, a.sampleRate * 4, a.sampleRate),
    d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    d[i] = brown ? (last = (last + 0.02 * w) / 1.02) * 3.5 : w;
  }
  const s = a.createBufferSource();
  s.buffer = b;
  s.loop = true;
  return s;
};
// a sound that never stops, only gets louder or softer
function bed(brown, type, f, q) {
  const s = noise(A, brown),
    fl = A.createBiquadFilter(),
    gn = A.createGain();
  fl.type = type;
  fl.frequency.value = f;
  fl.Q.value = q;
  gn.gain.value = 0;
  s.connect(fl).connect(gn).connect(out);
  s.start();
  return gn;
}
function start() {
  A = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
  out = A.createGain();
  out.gain.value = 0.7;
  out.connect(A.destination);
  sea = bed(true, 'lowpass', 520, 0.5);
  rain = bed(false, 'highpass', 2400, 0.3);
}
// a short sound: a tone that slides, or a puff of noise
function tone(f0, f1, len, vol, type = 'sine', at = A.currentTime) {
  const o = A.createOscillator(),
    gn = A.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, at);
  o.frequency.exponentialRampToValueAtTime(f1, at + len);
  gn.gain.setValueAtTime(0.0001, at);
  gn.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.02, len / 4));
  gn.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(gn).connect(out);
  o.start(at);
  o.stop(at + len + 0.05);
}
function puff(len, vol, f) {
  const s = noise(A, false),
    fl = A.createBiquadFilter(),
    gn = A.createGain(),
    at = A.currentTime;
  fl.type = 'bandpass';
  fl.frequency.value = f;
  gn.gain.setValueAtTime(vol, at);
  gn.gain.exponentialRampToValueAtTime(0.0001, at + len);
  s.connect(fl).connect(gn).connect(out);
  s.start(at, Math.random() * 3);
  s.stop(at + len + 0.05);
}
const bird = () => {
  const f = 2200 + Math.random() * 1800,
    n = 2 + ((Math.random() * 4) | 0);
  for (let k = 0; k < n; k++) tone(f, f * (1.15 + Math.random() * 0.3), 0.09, 0.05, 'sine', A.currentTime + k * 0.13);
};
const cricket = () => {
  for (let k = 0; k < 3; k++) tone(4300, 4200, 0.04, 0.018, 'triangle', A.currentTime + k * 0.07);
};

export const sound = {
  get on() {
    return !!A && A.state === 'running';
  },
  async toggle() {
    if (!A) start();
    else if (A.state === 'running') return void (await A.suspend());
    await A.resume();
  },
  // what is around: how close we are, the night, the rain, and what the island in the middle is doing
  hear({ z, night, wet, birds, fire, party }) {
    if (!this.on) return;
    const now = A.currentTime,
      near = Math.min(1, z * 1.4),
      set = (g, v) => g.gain.setTargetAtTime(v, now, 0.8);
    // the sea breathes: louder and softer every few seconds
    set(sea, (0.22 + 0.1 * Math.sin(now * 0.9) + 0.06 * Math.sin(now * 0.37)) * (0.55 + 0.45 * (1 - near * 0.5)));
    set(rain, wet * 0.16);
    if (near < 0.25) return; // from far away, only the sea
    if (birds && night < 0.5 && wet < 0.4 && now > next.bird) {
      bird();
      next.bird = now + 1.5 + Math.random() * 5;
    }
    if (night > 0.6 && birds && now > next.cricket) {
      cricket();
      next.cricket = now + 0.6 + Math.random() * 1.6;
    }
    if (fire && now > next.crack) {
      puff(0.03 + Math.random() * 0.05, 0.05 + 0.05 * night, 1500 + Math.random() * 2500);
      next.crack = now + 0.08 + Math.random() * (night > 0.5 ? 0.5 : 1.6);
    }
    if (party && now > next.drum) {
      const beat = 0.42;
      tone(110, 55, 0.25, 0.22, 'sine');
      if (Math.random() < 0.5) setTimeout(() => this.on && tone(160, 80, 0.14, 0.12, 'sine'), beat * 500);
      next.drum = now + beat;
    }
  },
};
