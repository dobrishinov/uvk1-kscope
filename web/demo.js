// A made-up radio for the Demo button: it answers the same protocol as the KScope app on a radio,
// with a few stations that come and go, so the page can be tried without a radio.
(function (root) {
  const P = root.KScopeProtocol;
  // frequency (10 Hz), level dBm, on seconds, off seconds, offset
  // broadcast FM
  const STATIONS = [
    [10010000, -62, 600, 0, 0],
    [10450000, -70, 600, 0, 0],
    [9480000, -75, 600, 0, 0],
    [43350000, -71, 25, 40, 0],
    [43450000, -86, 1, 36, 5],
    [43882500, -95, 600, 0, 0],
    [43100000, -104, 8, 20, 3],
    [43620000, -98, 15, 50, 10],
    [14550000, -80, 12, 30, 2],
    [14480000, -92, 2, 28, 7],
    [44600625, -96, 6, 25, 4]
  ];
  const CHANNELS = [
    [0, 14560000, 'PLOVDIV', 1],
    [1, 43350000, 'KARDZHALI', 1],
    [2, 14550000, 'SIMPLEX', 1],
    [3, 43450000, 'KCHAT', 1],
    [4, 44600625, 'PMR 1', 2],
    [5, 44603125, 'PMR 3', 2],
    [6, 14480000, 'APRS', 1],
    [7, 14572500, 'RPT SOFIA', 0],
    [8, 15680000, 'MARINE 16', 0],
    [9, 11850000, 'AIR TWR', 0],
    [10, 43300000, 'HOME', 1],
    [11, 43882500, 'BEACON', 2]
  ];
  const ALL = () =>
    CHANNELS.concat(
      (root.KScopeDemo && root.KScopeDemo.extra) || []
    ); /* KScopeDemo.extra: more channels, set before the demo starts (the tests: two channels on one frequency) */
  class DemoPort {
    constructor(onBytes) {
      this.onBytes = onBytes;
      this.parser = new P.Parser((t, p) => this.command(t, p));
      this.lo = 1800000;
      this.hi = 130000000;
      this.mode = 0;
      this.idx = 0;
      this.count = 0;
      this.list = [];
      this.thr = -100;
      this.act = 0;
      this.hold = 3;
      this.t0 = performance.now();
      this.timer = setInterval(() => this.tick(), 50);
      this.volts = 7.95; /* the made-up battery: 73 % of the UV-K1's 1400 mAh one */
      this.batTimer = setInterval(() => {
        const v = Math.round(this.volts * 100);
        this.send(P.R.BATTERY, [3, v & 255, v >> 8, 73]);
      }, 1000);
      this.paused = 0;
      this.listen = null;
      this.loff = 0;
      this.acfg = 0; /* the USB audio the page asked for (as the app's: bits 0-1 rate, 0x40 on) */
      this.aidx = 0;
      this.aT = 0;
      this.low = false; /* true: the sweep reads low as on a real radio (Fast 25, Normal 17, Precise 6 dB under what listening reads) - for the tests */
    }
    close() {
      clearInterval(this.timer);
      clearInterval(this.batTimer);
    }
    write(bytes) {
      const b = Uint8Array.from(bytes);
      setTimeout(() => this.parser.push(b), 0);
    } /* asynchronous, as a real radio: no re-entry into the page */
    send(t, p) {
      this.onBytes(P.frame(t, p));
    }
    now() {
      return (performance.now() - this.t0) / 1000;
    }
    level(f) {
      let v = -124 + Math.random() * 3;
      for (const [sf, d, on, off, o] of STATIONS) {
        const live = off === 0 || (this.now() + o) % (on + off) < on;
        const x = Math.abs(f - sf) / 1250;
        if (live && x < 3) v = Math.max(v, d - x * x * 9 + Math.random() * 2);
      }
      return f < this.lo || f > this.hi || (f >= 63000000 && f < 84000000) ? null : v;
    }
    state() {
      const f = this.mode === 4 ? this.fm * 10000 : this.listen ? this.listen.f : 0,
        l = this.listen ? Math.round(this.level(f) || -160) + 160 : 0;
      const tone =
        this.listen && Math.abs(this.listen.f - 43350000) < 200 ? [0x6e, 0x06, 0x00, 0x80, 0, 0] : [0, 0x80, 0, 0x80, 0, 0]; /* KARDZHALI: CTCSS 79.7 Hz */
      this.send(P.R.STATE, [
        this.listen ? 3 : this.mode,
        this.paused,
        f & 255,
        (f >>> 8) & 255,
        (f >>> 16) & 255,
        (f >>> 24) & 255,
        l,
        this.listen && this.listen.stay ? 1 : 0,
        20,
        ...tone,
        (this.fm || 0) & 255,
        (this.fm || 0) >> 8
      ]);
    }
    command(t, p) {
      const rd32 = (i) => P.rd32(p, i);
      if (t === P.C.HELLO) {
        const i = [0, 18, ...[43450000, this.lo, this.hi].flatMap((v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]), 255, 4];
        this.send(P.R.INFO, i);
        this.state();
      }
      if (t === P.C.CHANNELS) {
        for (const [i, f, n, l] of ALL()) {
          const b = [...n].map((c) => c.charCodeAt(0));
          while (b.length < 10) b.push(0);
          while (b.length < 11) b.push(0);
          this.send(P.R.CHANNEL, [i & 255, i >> 8, l, 0, f & 255, (f >>> 8) & 255, (f >>> 16) & 255, (f >>> 24) & 255, ...b.slice(0, 11), 0]);
        }
        [
          [1, 'ROAD'],
          [2, 'RPT']
        ].forEach(([l, n]) => this.send(P.R.LISTNAME, [l, ...[...n].map((c) => c.charCodeAt(0))]));
        this.send(P.R.END, []);
      }
      if (t === P.C.RANGE) {
        this.first = rd32(0);
        this.step = p[4] | (p[5] << 8);
        this.count = p[6] | (p[7] << 8);
        this.speed = p[8];
        this.mode = 1;
        this.idx = 0;
        this.listen = null;
        this.paused = 0;
        this.state();
      }
      if (t === P.C.LIST_CLEAR) {
        this.list = [];
        this.bits = new Uint8Array(128);
      }
      if (t === P.C.LIST_ADD) {
        this.bits = this.bits || new Uint8Array(128);
        for (let i = 1; i < p.length; i++) this.bits[p[0] + i - 1] = p[i];
        this.list = ALL()
          .filter(([idx]) => (this.bits[idx >> 3] >> (idx & 7)) & 1)
          .sort((a, b) => (a[1] >= 28000000) - (b[1] >= 28000000) || a[0] - b[0])
          .map((c) => c[1]); /* as the app: the VHF input's channels by number, then the UHF input's */
      }
      if (t === P.C.LIST_START) {
        if (this.fm) {
          this.fm = 0;
          this.state();
        }
        this.speed = p[0];
        // as the app: the FM chip off for a channel scan
        this.mode = 2;
        this.count = Math.min(this.list.length, p[1] | (p[2] << 8) || this.list.length);
        this.idx = 0;
        this.listen = null;
        this.paused = 0;
        this.state();
      }
      if (t === P.C.RULE) {
        this.thr = p[0] > 127 ? p[0] - 256 : p[0];
        this.act = p[1];
        this.hold = p[2] / 10;
        if (p.length > 3) this.loff = p[3];
      }
      if (t === P.C.THR) {
        this.cthr = this.cthr || [];
        const o = p[0] | (p[1] << 8); /* u16: up to 1024 places */
        for (let i = 2; i < p.length; i++) this.cthr[o + i - 2] = p[i];
      }
      if (t === P.C.LISTEN) {
        if (this.fm) {
          this.fm = 0;
          this.state();
        }
        this.listen = { f: rd32(0), peak: -160, t: this.now(), quiet: this.now(), stay: true, lthr: this.thr + this.loff };
        this.state();
      }
      if (t === P.C.RESUME) {
        this.paused = 0;
        if (this.listen) this.endListen();
        else this.state();
      }
      if (t === P.C.SKIP) {
        if (this.listen) {
          const f = this.listen.f;
          (this.skip = this.skip || []).push(f);
          this.send(P.R.SKIPPED, [f & 255, (f >>> 8) & 255, (f >>> 16) & 255, (f >>> 24) & 255]);
          this.endListen();
        }
      }
      if (t === P.C.PAUSE) {
        if (this.listen) this.endListen();
        this.paused = 1;
        this.state();
      }
      if (t === P.C.FM) {
        if (this.listen) this.endListen();
        this.fm = p[0] | (p[1] << 8);
        this.state();
      }
      if (t === P.C.FMCH) {
        this.fmch = this.fmch || [1001, 1045, 1070, ...new Array(45).fill(0xffff)];
        if (p.length >= 3) {
          for (let i = 1; i + 1 < p.length; i += 2) this.fmch[p[0] + (i >> 1)] = p[i] | (p[i + 1] << 8);
        } else for (const o of [0, 24]) this.send(P.R.FMCH, [o, ...this.fmch.slice(o, o + 24).flatMap((v) => [v & 255, v >> 8])]);
      }
      if (t === P.C.STOP) {
        this.listen = null;
        this.mode = 0;
        this.fm = 0;
        this.state();
      }
      if (t === P.C.UNSKIP) {
        const f = rd32(0);
        this.skip = f ? (this.skip || []).filter((x) => x !== f) : [];
        if (this.cthr) this.cthr = this.cthr.map((v) => (v === 255 ? 0 : v));
      }
      if (t === P.C.AUDIO && p.length) {
        this.acfg = p[0];
        this.aT = 0;
      }
      if (t === P.C.STAY) {
        if (this.listen) {
          this.listen.stay = true;
          this.state();
        }
      }
    }
    endListen() {
      this.listen = null;
      this.idx = (this.idx + 1) % Math.max(1, this.count);
      this.state();
    }
    audio() {
      // the sound, as the app sends it while the radio listens or its FM receiver plays: frames of 36 samples by the clock. A station
      // is two tones in turn, the FM receiver a chord, an empty frequency noise; with kscope.demo.adrop a frame is left out now and then
      const on = this.acfg & 0x40 && (this.listen || this.fm);
      if (!on) {
        this.aT = 0;
        return;
      }
      const rate = 9600 << (this.acfg & 3),
        now = this.now();
      const src = this.fm ? 'fm' + this.fm : 'rx' + this.listen.f;
      if (!this.aT || src !== this.aSrc) {
        if (!this.aT) this.aT = now;
        this.aSrc = src;
        this.aStart = 8; /* as the app 0.2.1: the first frame of a start, or of another source (the radio starts its stream again for it) */
      }
      const station = this.listen && (this.level(this.listen.f) || -160) > -110;
      while ((now - this.aT) * rate >= 36) {
        const f = new Uint8Array(62);
        f[0] = 0xa5;
        f[1] = 0x5a;
        f[2] = 0x04 | (this.acfg & 0x73) | (this.aStart || 0);
        this.aStart = 0;
        f[3] = 36;
        f[4] = this.aidx & 255;
        f[5] = (this.aidx >> 8) & 255;
        f[6] = 2;
        const v = [];
        for (let i = 0; i < 36; i++) {
          const t = (this.aidx + i) / rate;
          let x = (Math.random() - 0.5) * (station || this.fm ? 60 : 500);
          if (this.fm) x += 350 * Math.sin(2 * Math.PI * 440 * t) + 250 * Math.sin(2 * Math.PI * 554 * t);
          else if (station) x += 500 * Math.sin(2 * Math.PI * (Math.floor(t * 2.5) % 2 ? 1000 : 800) * t);
          v.push(Math.max(0, Math.min(4095, Math.round(2048 + x))));
        }
        for (let i = 0, q = 7; i < 36; i += 2, q += 3) {
          f[q] = v[i] & 255;
          f[q + 1] = (v[i] >> 8) | ((v[i + 1] & 15) << 4);
          f[q + 2] = v[i + 1] >> 4;
        }
        let sum = 0;
        for (let i = 2; i < 61; i++) sum = (sum + f[i]) & 255;
        f[61] = sum;
        this.aT += 36 / rate;
        this.aidx = (this.aidx + 36) & 0xffff;
        if (this.adrop && Math.random() < this.adrop) continue; /* a lost frame: the next one's index jumps */
        this.onBytes(f);
      }
    }
    tick() {
      this.audio();
      if (this.listen) {
        const v = this.level(this.listen.f) || -160;
        this.listen.peak = Math.max(this.listen.peak, Math.round(v));
        if (v >= this.listen.lthr) this.listen.quiet = this.now(); /* as the app: the stop's threshold + the page's offset */
        else if (!this.listen.stay && this.hold < 25 && this.now() - this.listen.quiet >= this.hold) {
          this.endListen();
          return;
        }
        if (Math.random() < 0.3) this.state();
        return;
      }
      if (!this.mode || this.paused || !this.count) return;
      const per = this.speed === 0 ? 60 : this.speed >= 5 ? 12 : 40; // points in 50 ms (fast / normal / precise)
      let first = this.idx,
        out = [];
      for (let k = 0; k < per; k++) {
        const f =
          this.mode === 1
            ? this.first + (this.step === 833 ? Math.floor((2500 * this.idx + 1) / 3) : this.idx * this.step)
            : this.list[this.idx]; /* 833: 25/3 kHz, as the radio app */
        const tv = this.level(f),
          v = tv === null || !this.low ? tv : tv - (this.speed === 0 ? 25 : this.speed >= 5 ? 6 : 17),
          b = v === null ? 0 : Math.max(1, Math.min(255, Math.round(v) + 160));
        out.push(b);
        const ct = this.mode === 2 && this.cthr && this.cthr[this.idx] ? this.cthr[this.idx] - 160 : this.thr;
        const over = v !== null && v >= ct && !(this.skip || []).includes(f);
        if (over && this.act === 0 && !this.fm) {
          this.flush(first, out);
          this.listen = { f, peak: Math.round(v), t: this.now(), quiet: this.now(), stay: false, lthr: ct + this.loff };
          this.state();
          return;
        }
        if (++this.idx >= this.count) {
          this.flush(first, out, true);
          this.idx = 0;
          first = 0;
          out = [];
          break;
        }
      }
      this.flush(first, out);
    }
    flush(first, out, end) {
      for (let i = 0; i < out.length; i += 48) {
        const s = out.slice(i, i + 48),
          f = first + i,
          last = end && i + 48 >= out.length;
        this.send(P.R.POINTS, [(this.mode === 2 ? 1 : 0) | (last ? 0x40 : 0), f & 255, f >> 8, s.length, ...s]);
      }
    }
  }
  root.KScopeDemo = { DemoPort, extra: [] };
})(typeof globalThis !== 'undefined' ? globalThis : this);
