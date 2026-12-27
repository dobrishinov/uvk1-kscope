// KScope's radio app in the UV-K1 app bench, driven over its USB serial port the way the page drives it.
//   node tests/test_kscope.js            (the bench next to this repository, or WEB=.../uvk1-app-bench/web)
const path = require('path'), fs = require('fs');
const WEB = process.env.WEB || [path.join(__dirname, '..', '..', 'uvk1-app-bench', 'web')].find((d) => fs.existsSync(d));
for (const f of ['cpu.js', 'flash.js', 'emu.js', 'air.js']) require(path.join(WEB, f));
require(path.join(WEB, 'firmware.js'));
const { Radio, KEYS } = globalThis.RadioEmu, { Flash, parseApp } = globalThis.ExtFlash, { Air } = globalThis.VirtualAir;
const APP = path.join(__dirname, '..', 'app', 'KScope-PC.app');
let fails = 0; const check = (name, ok, info = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (info ? '  (' + info + ')' : '')); if (!ok) fails++; };

function bench(opts = {}) {
  const flash = new Flash(); flash.install(parseApp(new Uint8Array(fs.readFileSync(APP))));
  const air = new Air(), sig = {};
  for (const [f, dbm] of opts.signals || []) sig[f] = air.add({ freq: f, dbm, kind: 'carrier' });
  const host = { open: opts.host !== false, inq: [], frames: [], buf: [] };
  const serial = {
    ctl: () => 0x01 | (host.open ? 0x02 : 0),
    read: (port, n) => { const d = host.inq.splice(0, n); return new Uint8Array(d); },
    write: (port, bytes) => { if (!host.open) return false; for (const b of bytes) host.buf.push(b); parse(); return true; },
  };
  function parse() {                                     // AB CD type len payload sum
    const b = host.buf;
    for (;;) {
      while (b.length && !(b[0] === 0xAB && b[1] === 0xCD)) b.shift();
      if (b.length < 5 || b.length < 5 + b[3]) return;
      const t = b[2], n = b[3], p = b.slice(4, 4 + n); let s = (t + n) & 0xFF; for (const x of p) s = (s + x) & 0xFF;
      if (s === b[4 + n]) host.frames.push({ t, p, at: R.T }); else host.bad = (host.bad || 0) + 1;
      b.splice(0, 5 + n);
    }
  }
  const channels = opts.channels || [];
  const listNames = opts.listNames || [];
  const env = { flash, air, serial, channels, listNames, timing: 'cycles', blTimeoutS: opts.bl || 0, saverMode: opts.sav || 'off', vfo: { rx: opts.vfo || 43450000, power: 2, modulation: 0, bandwidth: 0 },
    model: 'k1', callsign: 'LZ1AA', txAllowed: () => true, log: () => {} };
  const R = new Radio(globalThis.FW, env); R.regs[0x30] = 0xBFF1; R.launch(0);   /* REG_30 as the firmware has it while receiving (the emulator starts at 0) */
  let alive = true;
  const run = (ms) => { for (let t = 0; t < ms; t += 1500) { if (alive && host.open) send(14); R.run(R.T + Math.min(1500, ms - t), 1e9); } };   /* the page's ALIVE every 1.5 s */
  const send = (t, payload = []) => { let s = (t + payload.length) & 0xFF; for (const x of payload) s = (s + x) & 0xFF; host.inq.push(0xAB, 0xCD, t, payload.length, ...payload, s); };
  const key = (k) => { R.key = KEYS[k]; run(120); R.key = 19; run(200); };
  return { R, run, send, key, host, sig, air, setAlive: (v) => { alive = v; } };
}
const u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
const u16 = (v) => [v & 255, (v >>> 8) & 255];
const rd32 = (p, i) => (p[i] | p[i + 1] << 8 | p[i + 2] << 16 | p[i + 3] << 24) >>> 0;
const frames = (h, t) => h.frames.filter((f) => f.t === t);
const shots = []; const snap = (R, l) => shots.push({ group: '', l, lcd: Array.from(R.lcd) });

// 1. no computer: the waiting screen
{ const b = bench({ host: false }); b.run(1500); snap(b.R, 'KScope: waiting for the computer'); check('runs with no computer', b.R.mode === 'app' && !b.R.error); }

// 2. the main test: a computer, five channels, three signals in 70 cm
const chans = [[0, 14550000, 'SIMPLEX'], [1, 43350000, 'KARDZHALI'], [2, 43450000, 'KCHAT'], [5, 43300000, 'HOME'], [9, 44600625, 'PMR 1']].map(([index, freq, name]) => ({ index, freq, name, list: index < 3 ? 1 : 0 }));
const b = bench({ signals: [[43350000, -70], [43450000, -88], [43912500, -95]], channels: chans, listNames: ['ROAD', 'RPT'] });
const { R, run, send, key, host, sig, setAlive } = b;
const gpioStart = R.regs[0x33];
run(1200);
send(1); run(300);
const st0 = frames(host, 0x84)[0];
check('HELLO: a STATE with the version (1.0.2: the byte 102), the tone registers and the FM player', st0 && st0.p.length === 17 && st0.p[8] === 102, st0 && `version byte ${st0.p[8]}`);
snap(R, 'KScope: connected, nothing chosen yet');
send(6); run(1500);
const ch = frames(host, 0x83);
const ln = frames(host, 0x87).map((f) => f.p[0] + ':' + String.fromCharCode(...f.p.slice(1, 5)).replace(/\0.*/, ''));
check('CHANNELS: the scan lists\' names too', ln.join(',') === '1:ROAD,2:RPT', ln.join(','));
check('CHANNELS: every memory channel with its name and scan list', ch.length === 5 && String.fromCharCode(...ch[1].p.slice(8, 19)).replace(/\0.*/, '') === 'KARDZHALI' && ch[0].p[2] === 1 && rd32(ch[1].p, 4) === 43350000 && frames(host, 0x86).length === 1, `${ch.length} channels`);
send(7, [(-200 + 256) & 255, 2, 3]);                     // rule: a threshold so low nothing stops yet... (-200 -> clamps to int8)
send(7, [(-200 & 255), 2, 3]);
send(7, [(256 - 120) & 255, 2, 3]);                      // threshold -120 dBm, OFF (no stop, no report)
send(2, [...u32(43300000), ...u16(2500), ...u16(41), 1]); // 433.000 - 434.000 MHz, 25 kHz, normal
const t0 = R.T; run(3000);
const pts = frames(host, 0x82).filter((f) => (f.p[0] & 1) === 0);
const sweep = new Array(41).fill(null);
for (const f of pts) { const first = f.p[1] | f.p[2] << 8, n = f.p[3]; for (let i = 0; i < n; i++) sweep[first + i] = f.p[4 + i] - 160; }
const sweeps = pts.filter((f) => (f.p[1] | f.p[2] << 8) + f.p[3] === 41).length;
check('RANGE: the levels of a sweep, the station on its frequency', sweep[20] > -80 && sweep[20] < -60 && sweep[30] < -110, `433.500: ${sweep[20]} dBm, 433.750: ${sweep[30]} dBm`);
check('RANGE: sweeps per second', sweeps >= 3, `${(sweeps / 3).toFixed(1)} sweeps/s of 41 points (${Math.round(sweeps * 41 / 3)} points/s)`);
run(600); snap(R, 'KScope: scanning 433.000 - 434.000 MHz, its little spectrum');
check('no damaged frames', !host.bad, `${host.bad || 0}`);
// stop on a signal: threshold -90, listen, resume 2 s after it ends
send(7, [(256 - 90) & 255, 0, 20]); run(1500);
const st = frames(host, 0x84).slice(-1)[0];
check('stops on the strongest station over the threshold and listens', st && st.p[0] === 3 && rd32(st.p, 2) === 43350000 && R.audioPath, st && `mode ${st.p[0]}, ${rd32(st.p, 2)}, audio ${R.audioPath}`);
snap(R, 'KScope: stopped on a station, listening');
sig[43350000].enabled = false; run(3500);
check('the station goes quiet: back to scanning (the page logs it from the states)', frames(host, 0x84).slice(-1)[0].p[0] === 1 && !R.audioPath && frames(host, 0x85).length === 0, `mode ${frames(host, 0x84).slice(-1)[0].p[0]}`);
// listen on a frequency from the page, stay, skip
send(8, [...u32(43912500), 0]); run(800);
check('LISTEN from the page: tuned and staying (the audio follows the squelch)', frames(host, 0x84).slice(-1)[0].p[0] === 3 && frames(host, 0x84).slice(-1)[0].p[7] === 1 && rd32(frames(host, 0x84).slice(-1)[0].p, 2) === 43912500);
const sqA = R.audioPath; send(7, [(256 - 100) & 255, 0, 20]); run(400); const sqB = R.audioPath; send(7, [(256 - 90) & 255, 0, 20]); run(400); const sqC = R.audioPath;
check('0.2.1: staying there, the squelch Auto follows a new threshold (a -95 dBm station: closed at -90, open at -100, closed at -90 again)', !sqA && sqB && !sqC, `${sqA} ${sqB} ${sqC}`);
send(10); run(600);
check('SKIP: back to scanning, the frequency left out', frames(host, 0x84).slice(-1)[0].p[0] === 1 && !R.audioPath);
// pause while listening: it stops listening and pauses; resume carries on (0.7 stayed paused); stop; unskip
send(8, [...u32(43450000), 0]); run(800);
const lst = frames(host, 0x84).slice(-1)[0].p[0];
send(11); run(400); const ps = frames(host, 0x84).slice(-1)[0];
check('PAUSE while listening: listening ends, the sweep paused', lst === 3 && ps.p[0] === 1 && ps.p[1] === 1 && !R.audioPath, `was ${lst}, now mode ${ps.p[0]} paused ${ps.p[1]}`);
send(9); run(400); const rs = frames(host, 0x84).slice(-1)[0];
check('RESUME: not paused any more (it may stop again on the station)', rs.p[1] === 0, `mode ${rs.p[0]} paused ${rs.p[1]}`);
send(8, [...u32(43450000), 0]); run(600); send(13, [2]); run(400);
const offA = R.audioPath; send(13, [1]); run(400); const openA = R.audioPath; send(13, [0]); run(200);
check('the audio by the amplifier: squelch Off closes it, Open opens it', offA === false && openA === true, `off ${offA}, open ${openA}`);
send(7, [256 - 90, 0, 255]); send(2, [...u32(43400000), ...u16(2500), ...u16(41), 1]); run(1500);
const nv0 = frames(host, 0x84).slice(-1)[0]; sig[43450000].enabled = false; run(3000);
const nv1 = frames(host, 0x84).slice(-1)[0]; sig[43450000].enabled = true;
check('Carry on "never" (255): stopped on a station, still there after it went quiet', nv0.p[0] === 3 && nv1.p[0] === 3, `mode ${nv0.p[0]} -> ${nv1.p[0]}`);
send(7, [256 - 125, 2, 30]); run(300);
send(18); run(400);
check('STOP: idle', frames(host, 0x84).slice(-1)[0].p[0] === 0);
send(2, [...u32(43300000), ...u16(2500), ...u16(41), 1]); run(500);
// the radio's keys: M pauses
key('MENU'); run(300);
check('M on the radio pauses the sweep', frames(host, 0x84).slice(-1)[0].p[1] === 1);
key('MENU'); run(300);
// the list: channels, one outside the RF path
send(7, [(256 - 130) & 255, 2, 3]);
const bits = new Array(64).fill(0); bits[0] = 0b111;                                  // memory channels 0, 1, 2 ticked
send(3); send(4, [0, ...bits]); send(4, [64, ...new Array(64).fill(0)]); send(5, [1, ...u16(3), 1, ...Array.from('LIST 1 TEST', (c) => c.charCodeAt(0))]); run(1500);
snap(R, 'KScope: scanning channels, with their names');
const lp = frames(host, 0x82).filter((f) => (f.p[0] & 1) === 1).slice(-1)[0];
send(7, [256 - 110, 0, 5]); send(15, [0, 0, 255, 255, 255]); run(1500);
check('each channel\'s own threshold: 255 on all = none stops (skipped)', frames(host, 0x84).slice(-1)[0].p[0] === 2, `mode ${frames(host, 0x84).slice(-1)[0].p[0]}`);
send(15, [0, 0, 0, 0, 0]); run(1500);
const sl = frames(host, 0x84).slice(-1)[0];
check('... back to the common threshold: stops on the station (434.500)', sl.p[0] === 3 && rd32(sl.p, 2) === 43450000, `mode ${sl.p[0]} ${rd32(sl.p, 2)}`);
key('F'); run(800);
check('F on the radio: skipped (and told to the page), the sweep goes on', frames(host, 0x84).slice(-1)[0].p[0] === 2 && frames(host, 0x88).some((f) => rd32(f.p, 0) === 43450000), `mode ${frames(host, 0x84).slice(-1)[0].p[0]}`);
send(7, [256 - 130, 2, 5]);
check('LIST of memory channels across bands: 145.500 (VHF input), 433.500, 434.500 (the station)', lp && lp.p[3] === 3 && lp.p[4] > 0 && lp.p[4 + 2] > 40, lp && Array.from(lp.p.slice(4)).map((v) => v ? v - 160 : 'not measured').join(', '));
{ const f0 = host.frames.length; send(7, [256 - 125, 2, 3]); send(2, [...u32(43000000), ...u16(2500), ...u16(401), 0]); run(2500);
  const pf = host.frames.slice(f0).filter((f) => f.t === 0x82 && (f.p[0] & 1) === 0), seen = new Set(); let ends = 0, s4 = 0;
  for (const f of pf) { const first = f.p[1] | f.p[2] << 8, st = f.p[0] & 0x20 ? 4 : 1; if (st === 4) s4++; if (f.p[0] & 0x40) ends++; for (let i = 0; i < f.p[3]; i++) seen.add(first + i * st); }
  check('interlaced past 128 points: every 4th point in 4 passes, all 401 covered, the sweep end flagged', s4 > 0 && seen.size === 401 && ends >= 1, `${seen.size} points, ${ends} sweep ends`); }
send(2, [...u32(14400000), ...u16(2500), ...u16(81), 0]); run(1200);
check('the input path follows the frequency: VHF LNA (REG_33 bit 2) on 2 m', (R.regs[0x33] & 0x0C) === 0x04, '0x' + R.regs[0x33].toString(16));
send(2, [...u32(43300000), ...u16(2500), ...u16(41), 0]); run(800);
check('... and UHF LNA (bit 3) on 70 cm', (R.regs[0x33] & 0x0C) === 0x08, '0x' + R.regs[0x33].toString(16));
// the stack: from the Apps menu depth (the bench starts apps 792 bytes down)
send(17, [...u32(0)]); run(200); check('UNSKIP all: no fault, still running', !R.error);
// the receiver: filter and gain into the chip; broadcast FM on the BK1080
const r43a = R.regs[0x43], r13a = R.regs[0x13];
send(20, [0, 2, 3]); run(300);
check('RX: the 12.5 kHz filter (REG_43 0x4048) and a fixed gain step (REG_13 0x033A)', R.regs[0x43] === 0x4048 && R.regs[0x13] === 0x033A, `0x${R.regs[0x43].toString(16)} 0x${R.regs[0x13].toString(16)}`);
send(2, [...u32(43300000), ...u16(2500), ...u16(41), 1]); run(500);
send(21, [1001 & 255, 1001 >> 8]); run(500);
const fmst = frames(host, 0x84).slice(-1)[0];
check('FM player: the BK1080 plays 100.1 MHz and the sweep goes on beside it', R.fm.on && R.fm.freq === 1001 && fmst.p[0] === 1 && (fmst.p[15] | fmst.p[16] << 8) === 1001, `fm ${R.fm.on} ${R.fm.freq}, mode ${fmst.p[0]}`);
const pts0 = frames(host, 0x82).length; run(800);
check('... the points keep coming while it plays', frames(host, 0x82).length > pts0);
send(21, [1045 & 255, 1045 >> 8]); run(300);
check('FM player: another station, only retuned', R.fm.on && R.fm.freq === 1045);
check('FM retune: the chip unmuted again after it', !R.fm.mute);
send(11); run(300);
check('PAUSE: paused, the main receiver stays on', R.regs[0x30] !== 0 && frames(host, 0x84).slice(-1)[0].p[1] === 1);
send(9); run(300);
send(5, [1, ...u16(3), 1, ...Array.from('LIST 1 TEST', (c) => c.charCodeAt(0))]); run(600);   // 0.14: a channel scan turns the FM chip off
check('LIST_START with the FM chip playing: the FM chip off, the channels swept', !R.fm.on && frames(host, 0x84).slice(-1)[0].p[0] === 2 && frames(host, 0x84).slice(-1)[0].p[15] === 0);
send(2, [...u32(43000000), ...u16(2500), ...u16(401), 1]); run(300);
send(21, [1045 & 255, 1045 >> 8]); run(300);
send(21, [0, 0]); run(300);
check('FM player off: the chip off, the sweep still going', !R.fm.on && frames(host, 0x84).slice(-1)[0].p[0] === 1);
send(22); run(400);
const fmc = frames(host, 0x89);
check('FM stations: the radio sends its 48 saved slots (two frames)', fmc.length === 2 && fmc[0].p.length === 49 && fmc[1].p[0] === 24, `${fmc.length} frames`);
send(22, [0, 1001 & 255, 1001 >> 8, 1045 & 255, 1045 >> 8]); run(300); send(22); run(400);
const fmc2 = frames(host, 0x89).slice(-2);
check('FM stations: written (and saved) - read back', (fmc2[0].p[1] | fmc2[0].p[2] << 8) === 1001 && (fmc2[0].p[3] | fmc2[0].p[4] << 8) === 1045);
send(20, [0, 0, 0]); run(200);
check('RX back to the VFO\'s filter and the gain the firmware left', R.regs[0x43] === r43a && R.regs[0x13] === r13a);
send(21, [1001 & 255, 1001 >> 8]); run(300);
setAlive(false); run(6500); check('no computer for 5 s: the FM chip off too', !R.fm.on); const n0 = frames(host, 0x82).length; run(1000);
check('no frame from the page for 5 s (a pulled cable): the radio stops and waits', frames(host, 0x82).length === n0);
setAlive(true); send(1); run(400);
check('... a frame again: connected, idle', frames(host, 0x84).slice(-1)[0].p[0] === 0);
check('stack: at least 240 bytes left', R.minSp - R.ramEnd >= 240, `${R.minSp - R.ramEnd} bytes`);
check('no fault', !R.error, R.error || '');
key('EXIT'); run(500);
check('the input path put back as it was at the start', R.regs[0x33] === gpioStart, '0x' + R.regs[0x33].toString(16));
check('EXIT leaves to the Apps menu', R.mode === 'menu', R.mode);
if (process.env.SHOTS) fs.writeFileSync(process.env.SHOTS, JSON.stringify(shots));
// 0.15: the same frequency in two channels (two scan lists): one Skip skips both (0.14 skipped only the one it stopped on, and stopped on the other at once)
{ const cs = [[0, 43300000, 'HOME', 1], [1, 43450000, 'KCHAT', 1], [2, 43450000, 'KCHAT 2', 2], [3, 43912500, 'BEACON', 1]].map(([index, freq, name, list]) => ({ index, freq, name, list }));
  const d = bench({ signals: [[43450000, -70]], channels: cs }); d.run(1000); d.send(1); d.run(300);
  const sel = new Array(64).fill(0); sel[0] = 0b1111;
  d.send(7, [256 - 110, 0, 50]); d.send(3); d.send(4, [0, ...sel]); d.send(4, [64, ...new Array(64).fill(0)]); d.send(5, [1, ...u16(4), 1, ...Array.from('TWO', (c) => c.charCodeAt(0))]); d.run(1500);
  const s1 = frames(d.host, 0x84).slice(-1)[0];
  d.send(10); const n0 = d.host.frames.length; d.run(3000);
  const again = d.host.frames.slice(n0).filter((f) => f.t === 0x84 && f.p[0] === 3);
  check('two channels on one frequency: one SKIP and the sweep never stops there again', s1.p[0] === 3 && rd32(s1.p, 2) === 43450000 && !again.length && frames(d.host, 0x84).slice(-1)[0].p[0] === 2, `stopped ${rd32(s1.p, 2)}, stops after the skip ${again.length}`);
}
{ const cs = [[0, 43300000, 'HOME', 1], [1, 43450000, 'KCHAT', 1]].map(([index, freq, name, list]) => ({ index, freq, name, list }));
  const d = bench({ signals: [[43300000, -70], [43450000, -70]], channels: cs }); d.run(1000); d.send(1); d.run(300);
  const sel = new Array(64).fill(0); sel[0] = 0b11;
  d.send(7, [256 - 110, 0, 50]); d.send(3); d.send(4, [0, ...sel]); d.send(4, [64, ...new Array(64).fill(0)]); d.send(5, [1, ...u16(2), 1]); d.run(1500);   /* it stops on HOME */
  const s1 = frames(d.host, 0x84).slice(-1)[0];
  d.send(8, [...u32(43450000), 0]); d.run(300); d.send(10); const n1 = d.host.frames.length; d.run(3000);   /* Listen on KCHAT from the page, then Skip */
  const stops = d.host.frames.slice(n1).filter((f) => f.t === 0x84 && f.p[0] === 3).map((f) => rd32(f.p, 2));
  check('in a channel scan, a listen the page asked for, then Skip: that frequency skipped, not the channel it had stopped on (0.14 skipped HOME)', rd32(s1.p, 2) === 43300000 && !stops.includes(43450000) && stops.includes(43300000), `stopped ${rd32(s1.p, 2)}; after the skip on ${[...new Set(stops)].join(', ')}`); }

// 0.17: the filter F4HWN's spectrum uses for steps of 15 kHz and more (REG_43 0x3628), chosen by the page's Auto; a value past the table is the VFO's
{ const d = bench({}); d.run(1000); d.send(1); d.run(300); const r0 = d.R.regs[0x43];
  d.send(20, [0, 5, 0]); d.run(200); const a = d.R.regs[0x43]; d.send(20, [0, 1, 0]); d.run(200); const w = d.R.regs[0x43]; d.send(20, [0, 6, 0]); d.run(200); const v = d.R.regs[0x43];
  check('0.17: RX filter 5 = F4HWN spectrum\'s 0x3628, 1 = the firmware\'s 25k 0x3028, past the table = the VFO\'s', a === 0x3628 && w === 0x3028 && v === r0, `${a.toString(16)} ${w.toString(16)} ${v.toString(16)} (VFO ${r0.toString(16)})`);
}
// 0.18: RULE's 4th byte, how much more listening reads than the sweep: the radio adds it to the stop's threshold while it listens
{ const run1 = (loff) => { const d = bench({ signals: [[43350000, -95]] }); d.run(1000); d.send(1); d.run(300);
    d.send(7, loff === null ? [256 - 100, 0, 5] : [256 - 100, 0, 5, loff]); d.send(2, [...u32(43300000), ...u16(2500), ...u16(41), 1]); d.run(4000);
    const m = frames(d.host, 0x84).map((f) => f.p[0]), first = m.indexOf(3); return [first >= 0, first >= 0 && m.slice(first).includes(1), m[m.length - 1]]; };
  const a = run1(null), z = run1(0), b = run1(10);
  check('0.18: a station at -95 dBm, threshold -100: with no offset (3 bytes, or 0) it stops and stays; with an offset of 10 dB the listening threshold is -90 and it goes on after Carry on', a[0] && !a[1] && a[2] === 3 && z[0] && !z[1] && b[0] && b[1], `no byte ${a}; 0 ${z}; 10 ${b}`);
}
// 0.2.1: the radio's screen saver. Set in its menu, 0.2.0 ended it at once (its first sign was taken for a key, which lights the screen),
// so the backlight never went off. Now the app does not take the saver: the backlight goes off after the radio's own time, with or without
{ const lit = (sav) => { const d = bench({ bl: 3, sav }); d.run(1000); d.send(1); d.run(300); d.send(2, [...u32(43300000), ...u16(2500), ...u16(41), 0]);
    let on = 0, saver = 0; for (let i = 0; i < 80; i++) { d.run(100); on += d.R.backlight ? 1 : 0; saver += d.R.saver ? 1 : 0; } return [on / 10, saver, d.R.backlight]; };
  const off = lit('off'), logo = lit('logo');
  check('0.2.1: the backlight goes off after the radio\'s own time (3 s here) and stays off, the screen saver set in the menu or not; the app does not take the saver (it shared the sound\'s memory)',
    !off[2] && !logo[2] && off[0] < 4 && logo[0] < 4 && logo[1] === 0, `lit ${off[0]} s of 8 (saver off), ${logo[0]} s (saver on); saver shown ${logo[1] / 10} s`);
}
// 0.2.1: a channel scan is as long as what the radio read, whatever count the page sent (a lost frame of the ticks: not the last list's
// channels again)
{ const d = bench({ channels: [[0, 14550000, 'A'], [1, 43350000, 'B'], [2, 43450000, 'C'], [5, 43300000, 'D'], [9, 44600625, 'E']].map(([index, freq, name]) => ({ index, freq, name, list: 1 })) });
  d.run(1000); d.send(1); d.run(300); d.send(7, [256 - 130, 2, 3]);
  const bits = new Array(64).fill(0); bits[0] = 0b111;
  d.send(3); d.send(4, [0, ...bits]); d.send(4, [64, ...new Array(64).fill(0)]); d.send(5, [0, ...u16(5), 1]); d.run(1500);
  const ends = frames(d.host, 0x82).filter((f) => (f.p[0] & 1) === 1 && f.p[0] & 0x40).map((f) => (f.p[1] | f.p[2] << 8) + f.p[3]);
  check('0.2.1: three channels ticked, the page said five: the radio sweeps the three it read (each sweep ends at the third)', ends.length > 2 && ends.every((n) => n === 3), `sweeps end at ${[...new Set(ends)].join(', ')}`);
}
// 1.0.0: every ticked channel, all 1024 if ticked, no table of 256: the channels on the VHF input (under 280 MHz) by number, then those on
// the UHF input by number (channel order alone jumped bands at every step on a memory that pairs VHF and UHF channels: the levels were read
// before the receiver settled). Channels 0 (145.500), 300 (433.500), 700 (434.500, a station), 1023 (446.00625); all 1024 ticked: the VHF
// pass has the 1021 others (those that cannot be read keep their place, level 0), then 300, 700, 1023 at places 1021, 1022, 1023
{ const d = bench({ signals: [[43450000, -60]], channels: [[0, 14550000, 'A'], [300, 43350000, 'B'], [700, 43450000, 'C'], [1023, 44600625, 'D']].map(([index, freq, name]) => ({ index, freq, name, list: 1 })) });
  d.run(1000); d.send(1); d.run(300); d.send(7, [256 - 110, 0, 5]);
  d.send(15, [...u16(1022), 255]);                                                   // place 1022 (channel 700) skipped: no stop
  d.send(3); d.send(4, [0, ...new Array(64).fill(255)]); d.send(4, [64, ...new Array(64).fill(255)]); d.send(5, [0, ...u16(1024), 1]); d.run(6000);
  const sweep = (from) => { const pf = frames(d.host, 0x82).filter((f) => (f.p[0] & 1) === 1 && f.at >= from), seen = new Map(); let ends = 0;
    for (const f of pf) { const first = f.p[1] | f.p[2] << 8; if (f.p[0] & 0x40) ends++; for (let i = 0; i < f.p[3]; i++) seen.set(first + i, f.p[4 + i]); } return [seen, ends]; };
  const [seen, ends] = sweep(0), modes = frames(d.host, 0x84).map((f) => f.p[0]);
  check('1.0.0: all 1024 channels ticked: 1024 places; the VHF input\'s first (channel 0 at place 0, the empty ones 0), then the UHF input\'s: channels 300, 700, 1023 at places 1021 - 1023',
    seen.size === 1024 && ends >= 1 && seen.get(0) > 0 && seen.get(1) === 0 && seen.get(1020) === 0 && seen.get(1021) > 0 && seen.get(1022) > 80 && seen.get(1023) > 0,
    `${seen.size} places, ${ends} sweep ends; levels at 0, 1, 1020 - 1023: ${[0, 1, 1020, 1021, 1022, 1023].map((k) => seen.get(k)).join(', ')}`);
  check('1.0.0: THR past place 255 (u16 first): channel 700 skipped by its 255 at place 1022, the station there does not stop the scan', !modes.includes(3), `modes ${[...new Set(modes)]}`);
  d.send(15, [...u16(1022), 0]); d.run(3000);
  const st = frames(d.host, 0x84).slice(-1)[0];
  check('1.0.0: ... its threshold back to the common one: it stops on the station at channel 700 (434.500)', st.p[0] === 3 && rd32(st.p, 2) === 43450000, `mode ${st.p[0]} ${rd32(st.p, 2)}`);
  // a new LIST_START in the middle of a sweep starts at the first channel again (not where the last scan was: its places would be off)
  d.send(7, [256 - 110, 2, 5]); d.send(9); d.run(300);
  d.send(5, [0, ...u16(1024), 1]); d.run(12); const t0 = d.R.T; d.send(5, [0, ...u16(1024), 1]); d.run(3000);
  const loud = [];                                                                   // the first sweep after it only: later ones overwrite its places
  for (const f of frames(d.host, 0x82).filter((x) => (x.p[0] & 1) === 1 && x.at >= t0)) {
    const first = f.p[1] | f.p[2] << 8; for (let i = 0; i < f.p[3]; i++) if (f.p[4 + i] > 80) loud.push(first + i);
    if (f.p[0] & 0x40) break; }
  check('1.0.0: LIST_START again in the middle of a sweep: the next sweep starts at the first channel (the station only at its own place, 1022)', loud.length >= 1 && loud.every((k) => k === 1022), `loud at places ${loud}`);
}
// 1.0.1: a range with the step 833 is the airband's 8.33 kHz channels, 25/3 kHz apart exactly (each point rounded to 10 Hz); 8.330
// kHz would drift 10 Hz every 3 points, 7.6 kHz by the top of 118 - 137 MHz. Carriers on the channels 118.00833 (place 1) and 136.99167
// (place 2279): each loudest on its own place
{ const d = bench({ signals: [[11800833, -60], [13699167, -60]] });
  d.run(1000); d.send(1); d.run(300); d.send(7, [256 - 125, 2, 3]);
  d.send(2, [...u32(11800000), ...u16(833), ...u16(2281), 0]); d.run(9000);
  const lv = new Map();
  for (const f of frames(d.host, 0x82).filter((x) => (x.p[0] & 1) === 0)) { const first = f.p[1] | f.p[2] << 8, st = f.p[0] & 0x20 ? 4 : 1; for (let i = 0; i < f.p[3]; i++) lv.set(first + i * st, f.p[4 + i]); }
  const peak = (lo, hi) => { let k = lo; for (let i = lo; i <= hi; i++) if ((lv.get(i) || 0) > (lv.get(k) || 0)) k = i; return k; };
  const p1 = peak(0, 6), p2 = peak(2270, 2280);
  check('1.0.1: step 833 is 25/3 kHz exact: the carriers on 118.00833 and 136.99167 are loudest at places 1 and 2279 (8.330 kHz would put the top one 3 places off)',
    lv.size === 2281 && p1 === 1 && p2 === 2279, `${lv.size} places; loudest at ${p1} (${lv.get(p1)}) and ${p2} (${lv.get(p2)})`);
}
// 1.0.1: Mode Auto listens in AM in the airband when the radio stops by itself (it was FM: only a listen the page asked for was AM)
{ const af = (lo, sig) => { const d = bench({ signals: [[sig, -60]] }); const seen = [], on = d.R.onStub.bind(d.R);
    d.R.onStub = (name) => { if (name === 'set_af') seen.push(d.R.cpu.r[0] & 0xFF); return on(name); };
    d.run(1000); d.send(1); d.run(300); d.send(7, [256 - 100, 0, 30]); d.send(2, [...u32(lo), ...u16(2500), ...u16(81), 0]); d.run(4000);
    const st = frames(d.host, 0x84).slice(-1)[0]; return [st.p[0], rd32(st.p, 2), seen.filter((v) => v !== 0).slice(-1)[0]]; };
  const air = af(11900000, 12000000), two = af(14400000, 14500000);
  check('1.0.1: Mode Auto, the radio stops by itself: AM (7) on 120.000 in the airband, FM (1) on 145.000',
    air[0] === 3 && air[1] === 12000000 && air[2] === 7 && two[0] === 3 && two[1] === 14500000 && two[2] === 1, `air ${air}, 2 m ${two}`);
}
console.log(fails ? `${fails} FAILED` : 'PASS'); process.exit(fails ? 1 : 0);
