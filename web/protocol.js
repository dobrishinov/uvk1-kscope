// KScope's serial protocol (docs/PROTOCOL.md): frames AB CD type len payload sum, sum = type + len + payload (8 bits).
// Between them, while the radio sends its sound (app 0.19): the audio frames, A5 5A cfg n index fill payload sum.
(function (root) {
  const C = {
    HELLO: 1,
    RANGE: 2,
    LIST_CLEAR: 3,
    LIST_ADD: 4,
    LIST_START: 5,
    CHANNELS: 6,
    RULE: 7,
    LISTEN: 8,
    RESUME: 9,
    SKIP: 10,
    PAUSE: 11,
    STAY: 12,
    SQ: 13,
    ALIVE: 14,
    THR: 15,
    AMP: 16,
    UNSKIP: 17,
    STOP: 18,
    SQM: 19,
    RX: 20,
    FM: 21,
    FMCH: 22,
    AUDIO: 23
  };
  const R = { INFO: 0x81, POINTS: 0x82, CHANNEL: 0x83, STATE: 0x84, HIT: 0x85, END: 0x86, LISTNAME: 0x87, SKIPPED: 0x88, FMCH: 0x89, BATTERY: 0x8a };
  const u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  const u16 = (v) => [v & 255, (v >>> 8) & 255];
  const rd32 = (p, i) => (p[i] | (p[i + 1] << 8) | (p[i + 2] << 16) | (p[i + 3] << 24)) >>> 0;
  function frame(type, payload = []) {
    let s = (type + payload.length) & 255;
    for (const x of payload) s = (s + x) & 255;
    return new Uint8Array([0xab, 0xcd, type, payload.length, ...payload, s]);
  }
  class Parser {
    // bytes in, frames out; onAudio({ cfg, n, index, fill, samples }) for the sound's frames
    constructor(onFrame) {
      this.b = [];
      this.onFrame = onFrame;
      this.onAudio = null;
      this.bad = 0;
    }
    push(bytes) {
      const b = this.b;
      for (const x of bytes) b.push(x);
      for (;;) {
        while (b.length >= 2 && !(b[0] === 0xab && b[1] === 0xcd) && !(b[0] === 0xa5 && b[1] === 0x5a)) b.shift();
        if (b.length < 5) return;
        if (b[0] === 0xa5) {
          // the sound: 12 bits a sample, 3 bytes for 2; samples around zero, full scale 2048
          const cfg = b[2],
            n = b[3],
            total = 8 + (n / 2) * 3;
          if (cfg & 0x80 || (cfg & 3) === 3 || !(cfg & 4) || n < 2 || n > 36 || n & 1) {
            b.shift();
            continue;
          }
          if (b.length < total) return;
          let sum = 0;
          for (let i = 2; i < total - 1; i++) sum = (sum + b[i]) & 255;
          if (sum !== b[total - 1]) {
            this.bad++;
            b.shift();
            continue;
          }
          const samples = new Int16Array(n);
          for (let i = 0, q = 7; i < n; i += 2, q += 3) {
            samples[i] = (b[q] | ((b[q + 1] & 0x0f) << 8)) - 2048;
            samples[i + 1] = ((b[q + 1] >> 4) | (b[q + 2] << 4)) - 2048;
          }
          // cfg 0x08 (app 0.2.1): the first frame after the stream started (again)
          if (this.onAudio) this.onAudio({ cfg, n, index: b[4] | (b[5] << 8), fill: b[6], samples, start: !!(cfg & 8) });
          b.splice(0, total);
          continue;
        }
        if (b.length < 5 + b[3]) return;
        const t = b[2],
          n = b[3],
          p = b.slice(4, 4 + n);
        let s = (t + n) & 255;
        for (const x of p) s = (s + x) & 255;
        if (s === b[4 + n]) this.onFrame(t, p);
        else this.bad++;
        b.splice(0, 5 + n);
      }
    }
  }
  const cmd = {
    hello: () => frame(C.HELLO),
    range: (first, step, count, speed) => frame(C.RANGE, [...u32(first), ...u16(step), ...u16(count), speed]),
    listSel: (offset, bytes) => frame(C.LIST_ADD, [offset, ...bytes]), // the ticked memory channels: a bitmap, byte offset first
    listStart: (speed, count, once, name) =>
      frame(C.LIST_START, [
        speed,
        ...u16(count),
        once ? 1 : 0,
        ...Array.from(
          String(name || '')
            .toUpperCase()
            .slice(0, 12),
          (c) => c.charCodeAt(0) & 127
        )
      ]),
    sq: (mode) => frame(C.SQ, [mode]), // 0 auto, 1 open, 2 off
    unskip: (f) => frame(C.UNSKIP, [f & 255, (f >>> 8) & 255, (f >>> 16) & 255, (f >>> 24) & 255]), // 0: all
    stop: () => frame(C.STOP),
    alive: () => frame(C.ALIVE), // nothing but "the page is here": the radio answers nothing
    // mode 0 auto 1 FM 2 AM 3 USB; filter 0 VFO 1 25k 2 12.5k 3 6.25k 4 AM; gain 0 auto 1-4 strongest first
    rx: (mode, filter, gain) => frame(C.RX, [mode, filter, gain]),
    fm: (f01) => frame(C.FM, [f01 & 255, (f01 >> 8) & 255]), // the FM chip (BK1080) plays f beside the sweep, 0.1 MHz units; 0 = off
    // the radio's sound over USB (app 0.19): rate 0 9.6 kHz, 1 19.2, 2 38.4; raw: no audio filter (the main receiver in FM); speaker: the FM
    // receiver's sound on the radio too; on: the stream
    audio: (rate, raw, speaker, on) => frame(C.AUDIO, [(rate & 3) | (raw ? 0x10 : 0) | (speaker ? 0x20 : 0) | (on ? 0x40 : 0)]),
    fmRead: () => frame(C.FMCH),
    fmWrite: (first, list) => frame(C.FMCH, [first, ...list.flatMap((v) => [v & 255, (v >> 8) & 255])]), // the radio's saved FM stations, then saved
    thr: (offset, bytes) => frame(C.THR, [offset & 255, offset >> 8, ...bytes]), // each channel's threshold by its place in the sweep, from u16 offset (dBm + 160; 0 = the common one, 255 = skipped)
    channels: () => frame(C.CHANNELS),
    // thr is a signed byte, held at -128: lower, it would wrap to +126 and nothing would stop
    // loff: how many dB more listening reads than the sweep; the radio adds it to the threshold while it listens
    rule: (thr, act, hold, loff) => frame(C.RULE, [Math.max(-128, Math.min(127, thr)) & 255, act, hold, loff & 255]),
    listen: (f, am) => frame(C.LISTEN, [...u32(f), am ? 1 : 0]),
    resume: () => frame(C.RESUME),
    skip: () => frame(C.SKIP),
    pause: () => frame(C.PAUSE)
  };
  // CTCSS / DCS from the chip's detector (REG_68, REG_69, REG_6A), as the firmware reads them
  const CTCSS = [
    670, 693, 719, 744, 770, 797, 825, 854, 885, 915, 948, 974, 1000, 1035, 1072, 1109, 1148, 1188, 1230, 1273, 1318, 1365, 1413, 1462, 1514, 1567, 1598, 1622,
    1655, 1679, 1713, 1738, 1773, 1799, 1835, 1862, 1899, 1928, 1966, 1995, 2035, 2065, 2107, 2181, 2257, 2291, 2336, 2418, 2503, 2541
  ];
  const DCS_LOW = [
    0x13, 0x15, 0x16, 0x19, 0x1a, 0x1e, 0x23, 0x27, 0x29, 0x2b, 0x2c, 0x35, 0x39, 0x3a, 0x3b, 0x3c, 0x4c, 0x4d, 0x4e, 0x52, 0x55, 0x59, 0x5a, 0x5c, 0x63, 0x65,
    0x6a, 0x6d, 0x6e, 0x72, 0x75, 0x7a, 0x7c, 0x85, 0x8a, 0x93, 0x95, 0x96, 0xa3, 0xa4, 0xa5, 0xa6, 0xa9, 0xaa, 0xad, 0xb1, 0xb3, 0xb5, 0xb6, 0xb9, 0xbc, 0xc6,
    0xc9, 0xcd, 0xd5, 0xd9, 0xda, 0xe3, 0xe6, 0xe9, 0xee, 0xf4, 0xf5, 0xf9, 0x09, 0x0a, 0x0b, 0x13, 0x19, 0x1a, 0x25, 0x26, 0x2a, 0x2c, 0x2d, 0x32, 0x34, 0x35,
    0x36, 0x43, 0x46, 0x4e, 0x53, 0x56, 0x5a, 0x66, 0x75, 0x86, 0x8a, 0x94, 0x97, 0x99, 0x9a, 0xac, 0xb2, 0xb4, 0xc3, 0xca, 0xd3, 0xd9, 0xda, 0xdc, 0xe3, 0xec
  ];
  const DCS = DCS_LOW.map((v, i) => v | (i >= 64 ? 0x100 : 0));
  const golay = (cw) => {
    let w = cw;
    for (let i = 0; i < 12; i++) {
      w <<= 1;
      if (w & 0x1000) w ^= 0x08ea;
    }
    return (cw | ((w & 0x0ffe) << 11)) >>> 0;
  };
  function dcsOf(code) {
    // the firmware's DCS_GetCdcssCode, and the inverted form
    for (const inv of [false, true]) {
      let c = inv ? (code ^ 0x7fffff) >>> 0 : code;
      for (let i = 0; i < 23; i++) {
        if (((c >> 9) & 7) === 4) {
          const o = c & 0x1ff;
          if (DCS.includes(o) && golay(o + 0x800) === c) return 'D' + o.toString(8).padStart(3, '0') + (inv ? 'I' : 'N');
        }
        c = ((c >>> 1) | (c & 1 ? 0x400000 : 0)) >>> 0;
      }
    }
    return null;
  }
  function toneOf(r68, r69, r6a) {
    if (!(r69 & 0x8000)) {
      const d = dcsOf((((r69 & 0xfff) << 12) | (r6a & 0xfff)) >>> 0);
      if (d) return 'DCS ' + d;
    }
    if (!(r68 & 0x8000)) {
      const f = Math.round(((r68 & 0x1fff) * 4843) / 10000);
      const near = CTCSS.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a));
      if (Math.abs(near - f) <= 15) return 'CTCSS ' + (near / 10).toFixed(1) + ' Hz';
    }
    return null;
  }
  function decode(t, p) {
    // a frame from the radio as an object
    if (t === R.INFO)
      return { kind: 'info', version: `${p[0]}.${Math.floor(p[1] / 10)}.${p[1] % 10}`, vfo: rd32(p, 2), lo: rd32(p, 6), hi: rd32(p, 10), api: p[15] };
    if (t === R.POINTS)
      return {
        kind: 'points',
        list: (p[0] & 1) === 1,
        stride: p[0] & 0x20 ? 4 : 1,
        end: !!(p[0] & 0x40),
        first: p[1] | (p[2] << 8),
        levels: Array.from(p.slice(4, 4 + p[3]), (v) => (v ? v - 160 : null))
      };
    if (t === R.CHANNEL)
      return {
        kind: 'channel',
        index: p[0] | (p[1] << 8),
        list: p[2],
        freq: rd32(p, 4),
        name: String.fromCharCode(...p.slice(8, 19))
          .replace(/\0.*$/, '')
          .trim()
      };
    if (t === R.STATE)
      return {
        kind: 'state',
        mode: ['idle', 'range', 'list', 'listen', 'fm'][p[0]] || 'idle',
        paused: !!p[1],
        freq: rd32(p, 2),
        level: p[6] ? p[6] - 160 : null,
        stay: !!p[7],
        version: p.length > 8 ? `${Math.floor(p[8] / 100)}.${Math.floor(p[8] / 10) % 10}.${p[8] % 10}` : null, // the app's number in one byte, its three digits: 100 is 1.0.0, 21 is 0.2.1, 19 is 0.1.9 (the 0.19 of before)
        tone: p.length >= 15 ? toneOf(p[9] | (p[10] << 8), p[11] | (p[12] << 8), p[13] | (p[14] << 8)) : null,
        fm: p.length >= 17 ? p[15] | (p[16] << 8) : 0
      };
    if (t === R.END) return { kind: 'end' };
    if (t === R.FMCH) {
      const list = [];
      for (let i = 1; i + 1 < p.length; i += 2) list.push(p[i] | (p[i + 1] << 8));
      return { kind: 'fmch', first: p[0], list };
    }
    if (t === R.SKIPPED) return { kind: 'skipped', freq: rd32(p, 0) };
    if (t === R.LISTNAME)
      return {
        kind: 'listname',
        list: p[0],
        name: String.fromCharCode(...p.slice(1, 5))
          .replace(/\0.*$/, '')
          .trim()
      };
    if (t === R.BATTERY && p.length >= 3) return { kind: 'battery', type: p[0], volts: (p[1] | (p[2] << 8)) / 100, percent: p.length > 3 ? p[3] : null }; // app 1.0.2, once a second
    return { kind: 'unknown', t };
  }
  root.KScopeProtocol = { C, R, frame, Parser, cmd, decode, rd32 };
})(typeof globalThis !== 'undefined' ? globalThis : this);
