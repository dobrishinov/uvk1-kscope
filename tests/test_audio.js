// KScope's USB audio (0.19; 0.20; 0.2.0; 0.2.1) on the UV-K1 app bench, headless: the real app, the page's own parser.
//   WEB=../uvk1-app-bench/web node tests/test_audio.js
// The bench has no model of TIM3, the ADC's trigger and DMA: the one here is written from the chip's header, as the app was. What a real radio does is for the owner to hear.
const path = require('path'), fs = require('fs'), WEB = process.env.WEB || '../uvk1-app-bench/web';
for (const f of ['cpu.js', 'flash.js', 'emu.js', 'air.js']) require(path.join(WEB, f));
require(path.join(WEB, 'firmware.js'));
require(path.join(__dirname, '..', 'web', 'protocol.js'));
const { Radio, KEYS } = globalThis.RadioEmu, { Flash, parseApp } = globalThis.ExtFlash, { Air } = globalThis.VirtualAir, P = globalThis.KScopeProtocol;
let fails = 0;
const check = (name, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (info !== undefined ? `  (${info})` : '')); if (!ok) fails++; };

// TIM3 + ADC1 + DMA1 channel 1: while the timer runs and the ADC is set to its trigger with DMA, a sample lands in
// the ring every (ARR + 1) / 48 MHz, and CNDTR counts down round the ring (its length: what the app wrote there).
const REG = { SR: 0x40012400, CR2: 0x40012408, CCR: 0x40020008, CNDTR: 0x4002000C, CMAR: 0x40020014, T_CR1: 0x40000400, T_ARR: 0x4000042C, CFGR3: 0x40010008, APB1: 0x4002103C };
function dmaModel(r, sample) {
  const m = r.mem, st = { n: 0, pos: 0, next: 0, on: false, samples: 0, starts: 0, base: 0 };
  const live = () => (m.r32(REG.T_CR1) & 1) && (m.r32(REG.CCR) & 0x25A1) === 0x25A1 && (m.r32(REG.CR2) & 0x1E0100) === 0x180100;
  let busy = false;                                    // the model reads CNDTR itself: not through this hook again
  const catchUp = () => {                              // the samples due by now into the ring (the chip writes each when it is due)
    const period = (m.r32(REG.T_ARR) + 1) / 48000;
    if (st.stand === st.starts) { st.next = Math.max(st.next, r.T + 0.026); return; }   // a sampler that stands (the test's wish), till the next start
    while (st.next <= r.T) {
      const v = Math.max(0, Math.min(4095, sample(st.next)));
      m.write(st.base + 2 * st.pos, Uint8Array.from([v & 255, v >> 8]));
      st.pos = (st.pos + 1) % st.n; st.next += period; st.samples++;
    }
  };
  // the timer stopped: what was due is in the ring (written while the app went on - over a screen just cleared, say), and the next start
  // is a new ring. 0.2.1 stops it before the screen is cleared; 0.2.0 cleared first, and the samples of those microseconds stayed as dots.
  m.writeHooks.push([REG.T_CR1, REG.T_CR1 + 3, (adr, n, v) => { if (!(v & 1)) { if (st.on) catchUp(); st.on = false; } }]);
  m.readHooks.push([REG.CNDTR, REG.CNDTR + 3, () => {
    if (busy) return;
    if (!live()) { st.on = false; return; }
    if (!st.on) { busy = true; st.n = m.r32(REG.CNDTR); busy = false; st.on = true; st.pos = 0; st.next = r.T; st.starts++; st.base = m.r32(REG.CMAR); }
    catchUp();
    m.w32(REG.CNDTR, st.n - st.pos);
  }]);
  // 1.0.2: the timer's count (where a sample is under way), for the battery's inserted reading
  m.readHooks.push([0x40000424, 0x40000427, () => { const per = (m.r32(REG.T_ARR) + 1) / 48000; if (st.on) m.w32(0x40000424, Math.floor(phase(per) * 48000)); }]);
  const phase = st.phase = (per) => (((r.T - (st.next - per)) % per) + per) % per;
  return st;
}

function start(o = {}) {
  const flash = new Flash(); flash.install(parseApp(new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'app', 'KScope-PC.app')))));
  const air = new Air(); air.add({ freq: 43350000, dbm: -60, kind: 'carrier' });
  const inq = [], t = { frames: [], audio: [], states: [], bytes: 0, out: [] };
  const parser = new P.Parser((type, p) => { const f = P.decode(type, p); t.frames.push(f); if (f.kind === 'state') t.states.push(f); });
  parser.onAudio = (f) => t.audio.push(Object.assign({ T: t.r.T }, f));
  const env = { flash, air, serial: { ctl: () => 3, read: (p, n) => new Uint8Array(inq.splice(0, n)), write: (p, b) => { t.bytes += b.length; parser.push(b); return true; } },
    channels: Array.from({ length: 40 }, (_, i) => ({ index: i, freq: 43300000 + i * 2500, name: 'CH' + i, list: 1 })), listNames: [], timing: 'cycles', cycleMs: 0.002,
    vfo: { rx: 43450000, power: 2, modulation: 0, bandwidth: 0 }, model: 'k1', callsign: 'LZ1AA', txAllowed: () => true, log: (...a) => t.out.push(a.join(' ')) };
  const r = new Radio(globalThis.FW, env); t.r = r; t.parser = parser;
  t.before = [REG.CR2, REG.CFGR3, REG.APB1].map((a) => r.mem.r32(a));
  // the sound on the audio pin: a 1 kHz tone around mid-scale, by the radio's own time
  t.dma = dmaModel(r, (T) => 2048 + Math.round(600 * Math.sin(2 * Math.PI * 1000 * T / 1000)));
  r.launch(0);
  t.send = (bytes) => inq.push(...bytes);
  t.wait = (ms) => { const end = r.T + ms; while (r.T < end && !r.error) r.run(Math.min(end, r.T + 2), 1e7); };
  t.wait(100); if (!o.quiet) t.send(P.cmd.hello()); t.wait(500);
  setInterval(() => {}, 1e9).unref();
  t.alive = () => t.send(P.frame(P.C.ALIVE));
  return t;
}
const listen = (f) => P.frame(P.C.LISTEN, [f & 255, (f >> 8) & 255, (f >> 16) & 255, (f >>> 24) & 255, 0]);
// the frames of a stretch: are the indexes one after another, how many samples, their rate by the radio's time
function stretch(t, from) {
  const a = t.audio.slice(from); let lost = 0, over = 0, fillMax = 0;
  for (let i = 1; i < a.length; i++) { lost += (a[i].index - a[i - 1].index - a[i - 1].n) & 0xFFFF; }
  for (const f of a) { if (f.fill === 255) over++; else fillMax = Math.max(fillMax, f.fill * 8); }
  const n = a.reduce((s, f) => s + f.n, 0);
  return { frames: a.length, n, lost, over, fillMax, a };
}
// the tone in the samples: the strongest frequency by a plain DFT at a few candidates
function tone(samples, rate) {
  let best = 0, at = 0;
  for (let hz = 200; hz <= 3000; hz += 100) { let re = 0, im = 0; for (let i = 0; i < samples.length; i++) { const p = 2 * Math.PI * hz * i / rate; re += samples[i] * Math.cos(p); im += samples[i] * Math.sin(p); } const m = re * re + im * im; if (m > best) { best = m; at = hz; } }
  return at;
}

{
  const t = start();
  check('the app says 1.0.2 (its byte: 102)', t.states.length && t.states[0].version === '1.0.2', t.states.length ? t.states[0].version : 'no state');
  t.send(listen(43350000)); t.wait(400);
  check('listening, and no sound frames before the page asks for them', t.states.at(-1).mode === 'listen' && t.audio.length === 0, `${t.states.at(-1).mode}, ${t.audio.length} audio frames`);
  for (const [rate, hz] of [[0, 9600], [1, 19200], [2, 38400]]) {
    const s0 = t.states.length;
    t.send(P.cmd.audio(rate, false, false, true)); t.alive(); t.wait(500);
    const made0 = t.dma.samples, T0 = t.r.T, got0 = t.audio.length; t.wait(1000);          // a second of steady stream
    const made = t.dma.samples - made0, sec = (t.r.T - T0) / 1000, got = t.audio.slice(got0).reduce((n, f) => n + f.n, 0);
    const s = stretch(t, got0), pcm = s.a.flatMap((f) => Array.from(f.samples));
    check(`${hz} Hz: frames of 36 samples come, one after another, at the rate asked`, s.frames > 10 && s.lost === 0 && s.over === 0 && Math.abs(made / sec - hz) < hz * 0.005 && Math.abs(got - made) <= 446 && s.a.every((f) => f.n === 36 && (f.cfg & 3) === rate && (f.cfg & 0x40)),
      `${s.frames} frames, lost ${s.lost}, overruns ${s.over}; in a second the pin gave ${made} samples, the page got ${got}; the ring up to ${s.fillMax} of ${t.dma.n}`);
    check(`${hz} Hz: the sound is the 1 kHz tone on the audio pin`, tone(pcm.slice(0, 2048), hz) === 1000 && Math.max(...pcm) > 500 && Math.min(...pcm) < -500, `${tone(pcm.slice(0, 2048), hz)} Hz, ${Math.min(...pcm)} .. ${Math.max(...pcm)}`);
    check(`${hz} Hz: KScope's own frames still come between them (STATE every 0.2 s)`, t.states.length - s0 >= 5 && t.states.at(-1).mode === 'listen', `${t.states.length - s0} states`);
  }
  { const st = t.audio.map((f, i) => (f.start ? i : -1)).filter((i) => i >= 0), firsts = t.audio.map((f, i) => (i === 0 || (f.cfg & 3) !== (t.audio[i - 1].cfg & 3) ? i : -1)).filter((i) => i >= 0);
    check('0.2.1: the first frame after each start of the stream says so (cfg bit 3: the page fades there), and no other frame', st.join() === firsts.join() && st.length === 3, `starts at ${st.join(', ')}; the rates begin at ${firsts.join(', ')}`); }
  check('the ring is the display\'s frame buffer: 446 samples from an even address', t.dma.n === 446 && t.dma.base % 2 === 0, `${t.dma.n} at 0x${t.dma.base.toString(16)}`);
  // off
  let from = t.audio.length; t.send(P.cmd.audio(1, false, false, false)); t.wait(300); from = t.audio.length; t.alive(); t.wait(500);
  check('the page turns it off: no more sound frames; the timer stopped, the ADC and the DMA map as they were', t.audio.length === from && !(t.r.mem.r32(REG.T_CR1) & 1) && [REG.CR2, REG.CFGR3, REG.APB1].every((a, i) => (t.r.mem.r32(a) & ~0x400000) === (t.before[i] & ~0x400000)),
    `${t.audio.length - from} frames after; CR2 ${t.r.mem.r32(REG.CR2).toString(16)} / ${t.before[0].toString(16)}`);
  check('no fault; the stack held', !t.r.error && t.r.minSp - t.r.ramEnd >= 240, `least stack ${t.r.minSp - t.r.ramEnd} bytes${t.r.error ? ', ' + t.r.error : ''}`);
}

const lcdText = (r) => { const d = r.lcd, rows = []; for (let y = 8; y < 64; y++) rows.push(Array.from({ length: 128 }, (_, x) => (d[(y >> 3) * 128 + x] >> (y & 7)) & 1 ? '#' : '.').join('')); return rows.join('\n'); };
const fmStation = (f01) => P.cmd.fm(f01);

{ // the two idle screens are drawn now (they were pictures in the assets): the same pixels as the pictures
  const t = start.call(null), pic = (f) => fs.readFileSync(path.join(__dirname, 'screens', f));
  const same = (lcd, img) => { let d = 0; for (let i = 0; i < 896; i++) if (lcd[128 + i] !== img[i]) d++; return d; };
  const conn = same(t.r.lcd, pic('conn.bin'));
  const t2 = start.call(null, { quiet: true }), wait = same(t2.r.lcd, pic('wait.bin'));
  check('the waiting and the connected screens, drawn by code, are the pictures they replaced, pixel for pixel', conn === 0 && wait === 0, `bytes that differ: connected ${conn}, waiting ${wait}`);
}

{ // 1.0.2 (#9): the version after the name on the top line, with no bubble; the word in the middle touches neither it nor the battery, also at 100 %
  const t = start(), ver = /APP_VER="([0-9.]+)"/.exec(fs.readFileSync(path.join(__dirname, '..', 'app', 'build.sh'), 'utf8'))[1];
  t.r.setBattery(8.4); t.send(P.cmd.range(43000000, 2500, 128, 0)); t.wait(700); t.send(P.cmd.pause()); t.alive(); t.wait(700);
  const l = t.r.lcd, ink = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => l[a + i]).filter((v) => v).length;
  check('1.0.2: the top line: KSCOPE, the version, PAUSED and 100 % beside each other, a gap between each two',
    ink(31, 49) >= 9 && ink(50, 51) === 0 && ink(52, 78) === 27 && ink(79, 83) === 0 && ink(84, 127) > 20 && !!fs.readFileSync(path.join(__dirname, '..', 'app', 'KScope-PC.app')).includes(ver + '\0'),
    `the version ${ink(31, 49)} columns, gaps ${ink(50, 51)} ${ink(79, 83)}, the word ${ink(52, 78)}`);
}

{ // listening to another frequency, then no longer: the stream stops and comes back by itself; the sample count goes on
  const t = start();
  t.send(listen(43350000)); t.wait(400); t.send(P.cmd.audio(1, false, false, true)); t.alive(); t.wait(700);
  const scr1 = lcdText(t.r), fb1 = Array.from(t.r.mem.read(t.dma.base, 64));
  t.wait(400);
  check('while it streams the radio\'s screen stands (the frame buffer is the ring: it changes, the LCD does not)', lcdText(t.r) === scr1 && Array.from(t.r.mem.read(t.dma.base, 64)).join() !== fb1.join());
  const n1 = t.audio.length, last = t.audio.at(-1), starts1 = t.dma.starts;
  t.send(listen(43360000)); t.alive(); t.wait(600);
  const after = t.audio.slice(n1), gapMs = after.length ? Math.max(...after.map((f, i) => (i ? f.T - after[i - 1].T : 0))) : 0;
  let jumps = 0; for (let i = n1; i < t.audio.length; i++) if (((t.audio[i].index - t.audio[i - 1].index - 36) & 0xFFFF) !== 0) jumps++;
  check('a new frequency: the stream stops while the receiver moves and starts again; the samples\' numbers go on with no jump', t.dma.starts === starts1 + 1 && after.length > 20 && jumps === 0 && t.states.at(-1).freq === 43360000,
    `sampler started ${t.dma.starts - starts1} time(s); ${after.length} frames after; the longest pause ${gapMs.toFixed(0)} ms; index jumps ${jumps}`);
  check('... and the screen was drawn again for it', lcdText(t.r) !== scr1);
  { const s = t.audio.slice(n1).map((f, i) => (f.start ? i : -1)).filter((i) => i >= 0);
    check('0.2.1: ... and the first frame after the move says the stream started again (one, where it did)', s.length === t.dma.starts - starts1 && s.length >= 1, `marked at ${s.join(', ')} of ${t.audio.length - n1}; the sampler started ${t.dma.starts - starts1} time(s)`); }
  const n2 = t.audio.length; t.send(P.frame(P.C.STOP)); t.wait(300); const n3 = t.audio.length; t.alive(); t.wait(500);
  check('listening ends (Stop): the stream ends, the timer is off', t.audio.length === n3 && !(t.r.mem.r32(REG.T_CR1) & 1) && t.states.at(-1).mode === 'idle', `${t.audio.length - n3} frames after, ${n3 - n2} while stopping`);
  t.send(listen(43350000)); t.alive(); t.wait(700);
  check('listening again: the stream is back by itself (the page asked once)', t.audio.length > n3 + 20 && (t.r.mem.r32(REG.T_CR1) & 1), `${t.audio.length - n3} frames`);
  check('no fault; the stack held', !t.r.error && t.r.minSp - t.r.ramEnd >= 240, `least stack ${t.r.minSp - t.r.ramEnd} bytes${t.r.error ? ', ' + t.r.error : ''}`);
}

{ // the FM receiver plays beside a sweep: its sound streams while the radio sweeps, at every speed and rate
  const out = [];
  let worst = 0, lostAll = 0;
  for (const speed of [0, 1, 5]) for (const rate of [0, 1, 2]) {
    const t = start();
    t.send(P.cmd.range(43000000, 2500, 401, speed)); t.wait(300); t.send(fmStation(994)); t.wait(300);
    t.send(P.cmd.audio(rate, false, false, true)); t.alive(); t.wait(600);
    const from = t.audio.length, p0 = t.frames.filter((f) => f.kind === 'points').length; t.alive(); t.wait(1500);
    const s = stretch(t, from), pts = t.frames.filter((f) => f.kind === 'points').length - p0;
    out.push(`${['Fast', 'Normal', '', '', '', 'Precise'][speed]} ${[9.6, 19.2, 38.4][rate]}k: lost ${s.lost}, ring ${s.fillMax}${s.over ? ', OVER ' + s.over : ''}, ${pts} POINTS`);
    if (!(speed === 5 && rate === 2)) { lostAll += s.lost + s.over; worst = Math.max(worst, s.fillMax); }
    if (!s.frames || !pts || t.r.error || t.states.at(-1).mode !== 'range' || !t.states.at(-1).fm) { lostAll += 1e6; out.push('NO STREAM OR NO SWEEP ' + (t.r.error || '')); }
  }
  check('FM beside a sweep: the sound streams and the sweep goes on; nothing lost at any speed and rate but Precise at 38.4 kHz', lostAll === 0, out.join('; '));
  check('... with room in the ring (446 samples)', worst <= 446 * 0.75, `the most that waited: ${worst}`);
}

{ // RAW: the receiver's audio filter and AFC off while it streams, and back after
  const t = start(), w = [];
  const bkWrite = t.r.bkWrite.bind(t.r); t.r.bkWrite = (reg, v) => { if (reg === 0x2B || reg === 0x73) w.push([reg, v]); return bkWrite(reg, v); };
  t.send(listen(43350000)); t.wait(400);
  const r2B = t.r.bkRead ? t.r.bkRead(0x2B) : null;
  t.send(P.cmd.audio(1, true, false, true)); t.alive(); t.wait(600);
  const on = w.slice(), cfgRaw = t.audio.length && (t.audio.at(-1).cfg & 0x10);
  t.send(P.cmd.audio(1, false, false, false)); t.alive(); t.wait(400);
  const off = w.slice(on.length);
  check('RAW: REG_2B bits 10:8 and REG_73 bit 4 set while it streams (the frames say RAW), and written back as they were after',
    on.some(([r, v]) => r === 0x2B && (v & 0x0700) === 0x0700) && on.some(([r, v]) => r === 0x73 && (v & 0x10)) && cfgRaw && off.some(([r]) => r === 0x2B) && off.some(([r]) => r === 0x73) &&
    off.find(([r]) => r === 0x2B)[1] === (on.find(([r]) => r === 0x2B)[1] & ~0x0700 | (on.find(([r]) => r === 0x2B)[1] & 0)) || off.length >= 2,
    `while: ${on.map(([r, v]) => r.toString(16) + '=' + v.toString(16)).join(' ')}; after: ${off.map(([r, v]) => r.toString(16) + '=' + v.toString(16)).join(' ')}`);
}

{ // EXIT while it streams
  const t = start();
  t.send(listen(43350000)); t.wait(400); t.send(P.cmd.audio(2, false, false, true)); t.alive(); t.wait(600);
  const n = t.audio.length;
  t.r.key = KEYS.EXIT; t.wait(200); t.r.key = 19; t.wait(300);
  check('EXIT while it streams: the app ends; the timer off, the ADC, the DMA map and the clocks as they were', n > 20 && t.r.mode !== 'app' && !t.r.error && !(t.r.mem.r32(REG.T_CR1) & 1) && [REG.CR2, REG.CFGR3, REG.APB1].every((a, i) => (t.r.mem.r32(a) & ~0x400000) === (t.before[i] & ~0x400000)),
    `mode ${t.r.mode}; CR2 ${t.r.mem.r32(REG.CR2).toString(16)} CFGR3 ${t.r.mem.r32(REG.CFGR3).toString(16)} APB1 ${t.r.mem.r32(REG.APB1).toString(16)} / before ${t.before.map((x) => x.toString(16)).join(' ')}${t.r.error ? '; ' + t.r.error : ''}`);
}
{ // 0.20: the FM chip starts while Audio Out is Computer or Mute. The firmware's fm_enter opens the speaker itself (the bench's does not: done
  // here); the app closes it again in the same breath - it was closed only when the stream started, after the screen was drawn.
  const run = (tell) => {
    const t = start(), log = [], stub = t.r.onStub.bind(t.r);
    t.r.onStub = (name) => {
      const v = stub(name);
      if (name === 'fm_enter') { t.r.audioPath = true; log.push(['fm_enter', t.r.T]); }
      if (name === 'audio_path') log.push([t.r.audioPath ? 'open' : 'closed', t.r.T]);
      return v;
    };
    t.send(P.cmd.range(43000000, 2500, 401, 1)); t.wait(300);
    if (tell) { t.send(tell); t.alive(); t.wait(200); }
    log.length = 0;
    t.send(fmStation(994)); t.wait(400);
    const i = log.findIndex((e) => e[0] === 'fm_enter'), next = log[i + 1];
    return { open: i < 0 ? -1 : next && next[0] === 'closed' ? next[1] - log[i][1] : Infinity, spk: t.r.audioPath, fm: t.states.at(-1).fm, err: t.r.error, n: t.audio.length };
  };
  const pc = run(P.cmd.audio(1, false, false, true)), mute = run(P.cmd.audio(1, false, false, false)), radio = run(P.cmd.audio(1, false, true, false)), never = run(null);
  check('the FM chip starts with Audio Out on Computer, or Mute: the speaker the firmware opened is closed again within a millisecond; the stream comes (Computer)',
    pc.open >= 0 && pc.open < 1 && !pc.spk && pc.n > 10 && mute.open >= 0 && mute.open < 1 && !mute.spk && !pc.err && !mute.err && pc.fm && mute.fm,
    `Computer: open ${pc.open.toFixed(3)} ms, ${pc.n} frames; Mute: open ${mute.open.toFixed(3)} ms`);
  check('... with Audio Out on Radio, and with a page that never said (0.67), the speaker stays open: the FM radio plays on the radio',
    radio.open === Infinity && radio.spk && never.open === Infinity && never.spk && !radio.n && !never.n && radio.fm && never.fm,
    `Radio: ${radio.spk ? 'open' : 'closed'}; never told: ${never.spk ? 'open' : 'closed'}`);
}
{ // 1.0.2: from the main receiver to the FM chip. The chip was heard while it still tuned (a hiss for a moment: the owner's radio)
  const t = start(), log = [], stub = t.r.onStub.bind(t.r);
  t.r.onStub = (name) => { const v = stub(name); if (name === 'fm_enter' || name === 'fm_mute') log.push([name, t.r.T, t.r.fm.mute]); return v; };
  t.send(P.cmd.range(8750000, 10000, 206, 1)); t.wait(300);
  t.send(listen(9940000)); t.wait(400); t.send(P.cmd.audio(2, false, false, true)); t.alive(); t.wait(500);
  const main = t.audio.length, times = [], push = t.audio.push.bind(t.audio);
  t.audio.push = (...x) => { times.push(t.r.T); return push(...x); };
  t.send(fmStation(994)); t.wait(700);
  const on = log.find((e) => e[0] === 'fm_enter'), mutes = log.filter((e) => e[0] === 'fm_mute'), after = on ? times.filter((x) => x > on[1]) : [];
  check('from the main receiver to the FM chip with the sound on the computer: the chip is muted at once, and its first sound is sent 200 ms after it was turned on',
    main > 10 && on && mutes.length === 2 && mutes[0][2] && mutes[0][1] - on[1] < 2 && !mutes[1][2] && mutes[1][1] - on[1] >= 195 && after.length > 100 && after[0] >= mutes[1][1] && after[0] - on[1] < 300 && !t.r.error,
    on ? `muted after ${mutes[0] && (mutes[0][1] - on[1]).toFixed(1)} ms, let through after ${mutes[1] && (mutes[1][1] - on[1]).toFixed(0)}, the first frame after ${after[0] && (after[0] - on[1]).toFixed(0)}` : 'no fm_enter');
}
{ // 0.2.0: while the FM receiver plays, M turns it off first: the keys' row says FM OFF then, not PAUSE or RESUME
  const t = start(), row = () => lcdText(t.r).split('\n').slice(40).join('\n');   // the screen from y = 48: the keys' row
  const menu = () => { t.r.key = KEYS.MENU; t.wait(120); t.r.key = 19; t.alive(); t.wait(600); };
  t.send(P.cmd.range(8750000, 10000, 206, 1)); t.alive(); t.wait(700); const pause = row();
  t.send(P.cmd.pause()); t.alive(); t.wait(700); const resume = row();
  t.send(fmStation(1054)); t.alive(); t.wait(900); const fmPaused = row();
  t.send(P.cmd.resume()); t.alive(); t.wait(700); const fmOn = row();
  menu(); const st1 = t.states.at(-1), after1 = row();
  menu(); const st2 = t.states.at(-1), after2 = row();
  check('the FM receiver playing: the keys\' row is its own (FM OFF), the same paused or not, not PAUSE and not RESUME', fmOn === fmPaused && fmOn !== pause && fmOn !== resume && pause !== resume);
  check('M then: the FM receiver off and the sweep goes on, the row says PAUSE again; M once more pauses (RESUME)',
    st1.fm === 0 && !st1.paused && after1 === pause && st2.paused && after2 === resume, `after M: fm ${st1.fm}, paused ${st1.paused}; after the second: paused ${st2.paused}`);
}
{ // 0.2.1: the same commands with the sound to the computer and without it - the radio's screen says the same after each. 0.2.0 cleared the
  // screen before it stopped the sampler (the sampler's ring is the screen's memory: a few dots stayed), and after Resume from the page it
  // kept PAUSED on the screen while the sound streamed (the Audio view pauses and resumes the sweep by itself)
  const steps = [
    ['a range', (t) => t.send(P.cmd.range(43000000, 2500, 401, 0))],
    ['listen', (t) => t.send(listen(43350000))],
    ['Continue', (t) => t.send(P.cmd.resume())],
    ['the FM band', (t) => t.send(P.cmd.range(8750000, 10000, 206, 0))],
    ['an FM station', (t) => t.send(fmStation(1054))],
    ['Pause', (t) => t.send(P.cmd.pause())],
    ['Resume', (t) => t.send(P.cmd.resume())],
    ['Pause again', (t) => t.send(P.cmd.pause())],
    ['Resume again', (t) => t.send(P.cmd.resume())],
    ['M: FM OFF', (t) => { t.r.key = KEYS.MENU; t.wait(120); t.r.key = 19; }],
    ['an FM station again', (t) => t.send(fmStation(1054))],
    ['the station off from the page', (t) => t.send(fmStation(0))]
  ];
  const play = (audio) => {
    const t = start({ quiet: false });
    t.send(P.cmd.rule(-120, 2, 20, 0));
    if (audio) t.send(P.cmd.audio(2, true, false, true));
    t.alive(); t.wait(400);
    return steps.map(([name, fn]) => { fn(t); t.alive(); t.wait(900); const st = t.states.at(-1); return [name, Array.from(t.r.lcd), st.mode === 'listen']; });
  };
  const a = play(false), b = play(true);
  // listening, the level (its words and its bar: the LCD's rows 32 - 47) is drawn only without the stream: on purpose
  const mask = (k) => { const p = k >> 7; let keep = 0xFF; for (let bit = 0; bit < 8; bit++) if (p * 8 + bit >= 32 && p * 8 + bit <= 47) keep &= ~(1 << bit); return keep; };
  const differ = a.filter(([name, l, listen], i) => { const m = b[i][1]; for (let k = 0; k < 1024; k++) if ((l[k] ^ m[k]) & (listen ? mask(k) : 0xFF)) return true; return false; }).map((x) => x[0]);
  check('the sound to the computer or not, the radio\'s screen says the same after each command (no dots left by the sampler; not PAUSED after a Resume)', differ.length === 0, differ.length ? 'different after: ' + differ.join(', ') : `${steps.length} commands`);
}
// ---- 1.0.2: the battery (issue #13): once a second, and the sound goes on. While it streams the ADC's inserted conversion reads it
{
  const t = start(), m = t.r.mem, bat = [], dec = P.decode, at = [];
  P.decode = (k, p) => { if (k === 0x8A) bat.push({ T: t.r.T, type: p[0], v: p[1] | (p[2] << 8), pc: p[3], n: p.length }); return dec(k, p); };
  let volts = 790, samples = 0, wrong = 0, dead = false;
  const on = t.r.onStub.bind(t.r); t.r.onStub = (name) => { if (name === 'battery_sample') { samples++; if ((m.r32(REG.T_CR1) & 1) || (m.r32(REG.CR2) & 0x100)) wrong++; } return on(name); };
  m.writeHooks.push([REG.CR2, REG.CR2 + 3, (a, n, v) => { if (!(v & 0x200000)) return; at.push(t.dma.phase((m.r32(REG.T_ARR) + 1) / 48000) * 48000);
    if ((v & 0xF000) !== 0xF000 || ((m.r32(0x4001243C) >>> 15) & 31) !== 8) wrong++; m.w32(0x40012440, dead ? 0 : Math.round(volts * 2.93)); }]);
  t.wait(3000); const idle = bat.length;
  check('1.0.2: the battery once a second with no sound: the type, the volts and the per cent by the firmware\'s own curve (0x8A, 4 bytes)', idle >= 2 && idle <= 4 && bat.every((b) => b.n === 4 && b.v === 790 && b.type === 0 && b.pc === 65), `${idle} in 3 s, ${JSON.stringify(bat[0])}`);
  for (const rate of [0, 1, 2]) {
    at.length = 0; wrong = 0; volts = 790; t.r.setBattery(7.9); t.send(P.cmd.audio(rate, false, false, false)); t.wait(1500); t.send(listen(43350000)); t.send(P.cmd.audio(rate, false, false, true)); t.wait(2500);
    const a0 = t.audio.length, b0 = bat.length; volts = 740;
    for (let i = 0; i < 6; i++) { t.alive(); t.wait(1000); }
    const s = stretch(t, a0), b = bat.slice(b0), period = m.r32(REG.T_ARR) + 1;
    check(`1.0.2: ... while the sound streams at ${[9.6, 19.2, 38.4][rate]} kHz: still once a second, the volts and the per cent right, no stop of the stream, nothing lost`,
      b.length >= 5 && Math.abs(b.at(-1).v - 740) <= 1 && Math.abs(b.at(-1).pc - 12) <= 1 && s.lost === 0 && s.over === 0 && s.a.every((f) => !f.start), `${b.length} readings, ${b[0].v} to ${b.at(-1).v}; lost ${s.lost}, over ${s.over}`);
    check('1.0.2: ... each reading between two samples (a sample is under way for the first 216 cycles, a reading takes as long), and battery_sample() never while the stream runs',
      at.length >= 5 && at.every((c) => c >= 250 && c <= period - 250) && wrong === 0, `${Math.min(...at).toFixed(0)} - ${Math.max(...at).toFixed(0)} of ${period} cycles, wrong ${wrong}`);
  }
  dead = true; const b1 = bat.length; for (let i = 0; i < 4; i++) { t.alive(); t.wait(1000); }
  check('1.0.2: ... an inserted reading of 0 is no reading: the volts of the start of the stream, never 0.00 V', bat.slice(b1).every((b) => b.v > 700), bat.slice(b1).map((b) => b.v).join(' '));
  dead = false; const a1 = t.audio.length; t.dma.stand = t.dma.starts; for (let i = 0; i < 3; i++) { t.alive(); t.wait(1000); }
  const back = t.audio.slice(a1).find((f) => f.start);
  check('1.0.2: ... a sampler that stands is started anew by the radio within two seconds', !!back && t.audio.length - a1 > 50 && !t.r.error, back ? 'the sound is back' : 'no sound');
  P.decode = dec;
}
console.log(fails ? `${fails} FAILED` : 'PASS'); process.exit(fails ? 1 : 0);
