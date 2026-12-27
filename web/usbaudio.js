// KScope's USB audio: what the radio hears, on this computer's speakers (radio app 0.19).
// The sample clock and the player, for a page that only listens. No dependencies; the clock also loads under Node.
(function (root) {
  const RING = 446; // the radio's ring, samples (KScope's: the display's frame buffer)
  const rateOf = (cfg) => 9600 << (cfg & 3);

  // The radio's sample clock, followed frame by frame: feed() says how many samples were lost before this frame.
  class SampleClock {
    constructor() {
      this.reset();
    }
    reset() {
      this.expected = -1; // the next frame's index, or -1 before the first
      this.taken = 0; // samples received
      this.lost = 0; // samples the radio dropped (its ring ran over)
      this.gaps = 0; // how many times
      this.ringMax = 0; // the most samples that waited in the radio's ring
      this.overruns = 0; // frames that said the ring ran over
    }
    feed(f) {
      let gap = 0;
      if (this.expected >= 0) gap = (f.index - this.expected) & 0xffff;
      if (gap) {
        this.lost += gap;
        this.gaps++;
      }
      if (f.fill === 255) this.overruns++;
      else this.ringMax = Math.max(this.ringMax, f.fill * 8);
      this.expected = (f.index + f.n) & 0xffff;
      this.taken += f.n;
      return gap;
    }
  }

  // A gap of lost samples, filled with a straight line from the last sample to the next (at most max of them).
  function bridge(prev, next, gap, max) {
    if (gap > max) return new Int16Array(max);
    const out = new Int16Array(gap);
    for (let i = 0; i < gap; i++) out[i] = prev + ((next - prev) * (i + 1)) / (gap + 1);
    return out;
  }

  // The player. The radio's clock has no crystal and the sound card runs on its own, so an audio worklet resamples
  // (linear) and trims its speed a little to keep about 0.15 s waiting: no slow drift into silence or delay. The
  // worklet is text, loaded as a data: address - a page opened from a file may not load a module from a file.
  // Nothing starts or stops at once (0.8.0): the sound fades in over FADE when it starts, out over the last FADE of what came when
  // it ends, and out and in at a splice - where the radio started its stream again (another source, the FM chip and the main
  // receiver, or a moment away) or the rate changed. The volume glides; the squelch opens over 15 ms; Mute and Radio fade it out.
  const FADE = 0.02;
  const WORKLET = `
    const FADE = ${FADE};
    class KScopeOut extends AudioWorkletProcessor {
      constructor() {
        super();
        this.ring = new Float32Array(65536);
        this.wc = 0; this.rd = 0; /* samples written, and the place read, both counted from the start (the ring is the last 65536) */
        this.rate = 9600; this.gain = 1; this.g = 1; this.primed = false; this.under = 0; this.tick = 0;
        this.up = 1; /* the fade-in of a start: 0 to 1 */
        this.seg = []; /* splices still ahead: where (written samples) and the rate from there */
        this.last = -1e9; /* the last splice passed */
        this.port.onmessage = (ev) => this.message(ev.data);
      }
      message(m) {
        if (m.reset) { this.wc = 0; this.rd = 0; this.seg = []; this.last = -1e9; this.primed = false; }
        if (m.rate && (m.reset || !m.samples)) this.rate = m.rate;
        if (m.gain !== undefined) this.gain = m.gain;
        if (m.samples) {
          const s = m.samples, ring = this.ring, mask = ring.length - 1, waiting = this.wc - Math.floor(this.rd);
          const ahead = this.seg.length ? this.seg[this.seg.length - 1].rate : this.rate, rate = m.rate || ahead;
          if (!this.primed && waiting < 2) { this.rate = rate; this.seg = []; } /* nothing waits: a start, faded in when it plays */
          else if (m.splice || rate !== ahead) this.seg.push({ at: this.wc, rate });
          for (let i = 0; i < s.length; i++) ring[(this.wc + i) & mask] = s[i];
          this.wc += s.length;
          if (this.wc - Math.floor(this.rd) > ring.length - 2) this.rd = this.wc - (ring.length - 2);
        }
      }
      process(inputs, outputs) {
        const out = outputs[0][0], ring = this.ring, mask = ring.length - 1, target = this.rate * 0.15;
        let fill = this.wc - Math.floor(this.rd);
        if (!this.primed && fill >= target) { this.primed = true; this.up = 0; }
        if (!this.primed) out.fill(0);
        else {
          // within 2 % of the nominal speed, towards the target fill
          const trim = Math.max(-0.02, Math.min(0.02, (fill - target) / target * 0.02)),
            kUp = 1 / (FADE * sampleRate), kG = 1 - Math.exp(-1 / (0.01 * sampleRate));
          for (let i = 0; i < out.length; i++) {
            while (this.seg.length && this.rd >= this.seg[0].at) {
              const p = this.seg.shift();
              this.rate = p.rate; this.last = p.at;
              this.port.postMessage({ splice: true });
            }
            fill = this.wc - Math.floor(this.rd);
            if (fill < 2) { out.fill(0, i); this.primed = false; this.under++; break; }
            const i0 = Math.floor(this.rd), f = this.rd - i0, a = ring[i0 & mask], b = ring[(i0 + 1) & mask], n = this.rate * FADE;
            let env = Math.min(1, this.up, fill / n, (this.rd - this.last) / n); /* a start; the end of what came; after a splice */
            if (this.seg.length) env = Math.min(env, (this.seg[0].at - this.rd) / n); /* before a splice */
            this.g += (this.gain - this.g) * kG; /* the volume glides (10 ms) */
            out[i] = (a + (b - a) * f) * this.g * Math.max(0, env);
            if (this.up < 1) this.up += kUp;
            this.rd += this.rate / sampleRate * (1 + trim);
          }
        }
        if (++this.tick % 8 === 0) this.port.postMessage({ fill: (this.wc - Math.floor(this.rd)) / this.rate, under: this.under });
        return true;
      }
    }
    registerProcessor('kscope-out', KScopeOut);`;

  class Player {
    constructor() {
      this.ctx = null;
      this.post = null;
      this.on = false;
      this.rate = 9600;
      this.gain = 1;
      this.fill = 0; // seconds of sound that wait in the worklet
      this.under = 0; // how many times it ran dry
      this.clean = false; // the voice filter as it is
      this.cleanWant = false; // ... and as asked: it changes where the sound it is for begins (the splice), or when what waits has played
      this.open = true; // the squelch: the sound is let through
      this.sleepT = 0;
      this.cleanT = 0;
    }
    // From a click: browsers start audio only then.
    async start() {
      if (!this.ctx) {
        this.ctx = new AudioContext({ latencyHint: 'interactive' });
        await this.ctx.audioWorklet.addModule('data:text/javascript;base64,' + btoa(WORKLET));
        const node = new AudioWorkletNode(this.ctx, 'kscope-out', { numberOfInputs: 0, outputChannelCount: [1] });
        node.port.onmessage = (e) => {
          if (e.data.splice) return this.spliced();
          this.fill = e.data.fill;
          this.under = e.data.under;
        };
        // the voice filter: under 200 Hz and over 3.4 kHz there is no speech, only hum and hiss; with it off the two ends move out of the way
        this.hp = new BiquadFilterNode(this.ctx, { type: 'highpass', Q: 0.7 });
        this.lp1 = new BiquadFilterNode(this.ctx, { type: 'lowpass', Q: 0.54 });
        this.lp2 = new BiquadFilterNode(this.ctx, { type: 'lowpass', Q: 1.31 }); /* the two: a fourth-order Butterworth */
        this.gate = new GainNode(this.ctx, { gain: this.open ? 1 : 0 }); /* the squelch: after everything, before the speakers */
        this.master = new GainNode(this.ctx, { gain: 1 }); /* faded out before the sound is stopped (Radio, Mute) */
        node.connect(this.hp).connect(this.lp1).connect(this.lp2).connect(this.gate).connect(this.master).connect(this.ctx.destination);
        this.filter(this.cleanWant, 0);
        this.post = (m, transfer) => node.port.postMessage(m, transfer || []);
      }
      clearTimeout(this.sleepT);
      this.sleepT = 0;
      await this.ctx.resume();
      this.master.gain.cancelScheduledValues(0);
      this.master.gain.value = 1; /* the worklet starts from silence and fades in */
      this.post({ reset: true, rate: this.rate, gain: this.gain });
      this.on = true;
    }
    stop() {
      this.on = false;
      if (!this.ctx) return;
      const g = this.master.gain,
        t = this.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(0, t + FADE);
      clearTimeout(this.sleepT);
      this.sleepT = setTimeout(
        () => {
          this.sleepT = 0;
          if (!this.on) this.ctx.suspend();
        },
        FADE * 1000 + 40
      );
    }
    // the rate of the samples pushed from now: the worklet changes over where they begin
    setRate(hz) {
      this.rate = hz;
    }
    setClean(on) {
      on = !!on;
      if (on === this.cleanWant) return;
      this.cleanWant = on;
      clearTimeout(this.cleanT);
      if (!this.hp) return;
      if (!this.on || this.fill < 0.03) this.filter(on);
      else
        this.cleanT = setTimeout(
          () => this.filter(this.cleanWant),
          this.fill * 1000 + 250
        ); /* what waits is still the sound before, and some of it is still on its way: the splice says when, this is only for a mark that never comes */
    }
    spliced() {
      if (this.cleanWant !== this.clean) {
        clearTimeout(this.cleanT);
        this.filter(this.cleanWant); /* the FM chip and the main receiver: in the quiet of the splice */
      }
    }
    filter(on, glide = 0.015) {
      this.clean = on;
      const t = this.ctx.currentTime,
        set = (p, v) => {
          p.cancelScheduledValues(t);
          if (!glide) return (p.value = v);
          p.setValueAtTime(p.value, t);
          p.linearRampToValueAtTime(v, t + glide); /* no step in the filter either */
        };
      set(this.hp.frequency, on ? 200 : 10);
      set(this.lp1.frequency, on ? 3400 : 20000);
      set(this.lp2.frequency, on ? 3400 : 20000);
    }
    // The squelch for this computer's sound: opens over 15 ms, closes softly
    setGate(open) {
      if (this.open === !!open) return;
      this.open = !!open;
      if (!this.gate) return;
      const g = this.gate.gain,
        t = this.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      if (open) g.linearRampToValueAtTime(1, t + 0.015);
      else g.setTargetAtTime(0, t, 0.04);
    }
    setGain(g) {
      this.gain = g;
      if (this.post) this.post({ gain: g });
    }
    // Int16Array around zero, full scale 2048. splice: these samples are not the ones before continued (the radio started again)
    push(samples, splice) {
      if (!this.on || !this.post) return;
      const f = new Float32Array(samples.length);
      for (let i = 0; i < f.length; i++) f[i] = samples[i] / 2048;
      this.post({ samples: f, rate: this.rate, splice: !!splice }, [f.buffer]);
    }
  }

  // A recording, kept as it comes in blocks of a million samples (2 MB each; an hour at 38.4 kHz: 133 of them, 276 MB) - not a small array
  // a frame (36 samples), which cost some 300 bytes each and an hour some 1.3 GB. Then a WAV file: 16 bits, one channel. The radio's samples
  // are 12 bits around zero: sixteen times that fills the 16. The file is made of the blocks themselves (a Blob of parts, no copy in one).
  class Recorder {
    constructor(rate, block = 1 << 20) {
      this.rate = rate;
      this.block = block;
      this.blocks = [];
      this.pos = block; /* the last block is full: the next sample opens one */
      this.n = 0;
    }
    put(samples) {
      for (let i = 0; i < samples.length; i++) {
        if (this.pos === this.block) {
          this.blocks.push(new Int16Array(this.block));
          this.pos = 0;
        }
        this.blocks[this.blocks.length - 1][this.pos++] = Math.max(-32768, Math.min(32767, samples[i] * 16));
      }
      this.n += samples.length;
    }
    // the file's parts: the 44 bytes of its head, then the blocks (the last as far as it is filled). Little-endian, as WAV is and as the
    // computers a browser runs on are
    parts() {
      const v = new DataView(new ArrayBuffer(44)),
        tag = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0))),
        n = this.n;
      tag(0, 'RIFF');
      v.setUint32(4, 36 + n * 2, true);
      tag(8, 'WAVEfmt ');
      v.setUint32(16, 16, true);
      v.setUint16(20, 1, true);
      v.setUint16(22, 1, true);
      v.setUint32(24, this.rate, true);
      v.setUint32(28, this.rate * 2, true);
      v.setUint16(32, 2, true);
      v.setUint16(34, 16, true);
      tag(36, 'data');
      v.setUint32(40, n * 2, true);
      return [new Uint8Array(v.buffer), ...this.blocks.map((b, i) => (i === this.blocks.length - 1 ? b.subarray(0, this.pos) : b))];
    }
  }

  root.KScopeAudio = { RING, rateOf, SampleClock, bridge, Recorder, Player, WORKLET, FADE };
})(typeof globalThis !== 'undefined' ? globalThis : this);
