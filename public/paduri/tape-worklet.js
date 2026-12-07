// "Păduri" tape head. Plays a decoded song from memory at a variable, signed
// rate, like a tape under a capstan: pitch follows speed, negative rate plays
// backwards. The page sends { rate } as often as it likes; the rate is smoothed
// here per sample (tape inertia) so steps never click. Position is reported back.
class TapeHead extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ch = null; // Float32Array[] channels
    this.len = 0;
    this.srcRate = sampleRate;
    this.pos = 0; // in source frames
    this.rate = 0; // current (smoothed)
    this.target = 0;
    this.k = 1 - Math.exp(-1 / (0.07 * sampleRate)); // ~70 ms inertia
    this.vol = 1;
    this.tick = 0;
    this.port.onmessage = (e) => {
      const m = e.data;
      if (m.channels) {
        this.ch = m.channels; this.len = m.channels[0].length; this.srcRate = m.sampleRate;
      }
      if (typeof m.rate === 'number') this.target = m.rate;
      if (typeof m.seek === 'number') { this.pos = m.seek * this.srcRate; this.rate = 0; this.target = 0; }
      if (typeof m.inertia === 'number') this.k = 1 - Math.exp(-1 / (m.inertia * sampleRate));
    };
  }

  process(_in, outputs) {
    const out = outputs[0];
    const L = out[0], R = out[1] || out[0];
    const n = L.length;
    if (!this.ch) { L.fill(0); if (R !== L) R.fill(0); return true; }
    const a = this.ch[0], b = this.ch[1] || this.ch[0];
    const step = this.srcRate / sampleRate;
    const last = this.len - 2;
    for (let i = 0; i < n; i++) {
      this.rate += (this.target - this.rate) * this.k;
      let p = this.pos;
      if (p < 0) p = 0; else if (p > last) p = last;
      const j = p | 0, f = p - j;
      // fade out as the tape nearly stops, so a crawling head is silent, not buzzy
      const s = Math.abs(this.rate);
      const g = s >= 0.12 ? 1 : s / 0.12;
      L[i] = (a[j] + (a[j + 1] - a[j]) * f) * g;
      R[i] = (b[j] + (b[j + 1] - b[j]) * f) * g;
      this.pos = p + this.rate * step;
    }
    if (++this.tick % 4 === 0) this.port.postMessage({ pos: this.pos / this.srcRate, rate: this.rate });
    return true;
  }
}
registerProcessor('tape-head', TapeHead);
