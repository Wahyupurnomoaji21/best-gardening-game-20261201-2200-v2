// Bloomroof — tiny WebAudio synth: every sound is generated, no files.

export function makeAudio() {
  let ctx = null;
  const api = {
    muted: false,
    ensure() {
      if (!ctx) {
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return ctx;
    },
    tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
      if (this.muted) return;
      const ac = this.ensure();
      if (!ac) return;
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    // One short noise burst (water splash) through a filtered buffer.
    splash() {
      if (this.muted) return;
      const ac = this.ensure();
      if (!ac) return;
      const len = ac.sampleRate * 0.18;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200;
      const gain = ac.createGain();
      gain.gain.value = 0.15;
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start();
    },
    plant() { this.tone(520, 0.12, 'triangle', 0.1); this.tone(780, 0.14, 'triangle', 0.08, 0.06); },
    water() { this.splash(); this.tone(300, 0.2, 'sine', 0.06, 0.05); },
    harvest() { this.tone(660, 0.1, 'triangle', 0.1); this.tone(880, 0.12, 'triangle', 0.1, 0.07); this.tone(1320, 0.16, 'triangle', 0.08, 0.14); },
    coin() { this.tone(990, 0.09, 'square', 0.05); this.tone(1320, 0.14, 'square', 0.05, 0.08); },
    error() { this.tone(180, 0.16, 'sawtooth', 0.06); },
    pigeon() { this.tone(440, 0.08, 'sine', 0.08); this.tone(370, 0.1, 'sine', 0.08, 0.09); },
    day() { this.tone(523, 0.12, 'triangle', 0.09); this.tone(659, 0.12, 'triangle', 0.09, 0.1); this.tone(784, 0.2, 'triangle', 0.09, 0.2); },
  };
  return api;
}
