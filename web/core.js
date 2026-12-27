// KScope page, part 1 of 11: the state, the names every part uses, and what is done when the page itself fails.
// The parts are plain scripts that share the page's top-level names (no build step); index.html loads them in
// this order: core, link, frames, scan, draw, mouse, controls, audio, panes, store, start. Frequencies are in the radio's unit, 10 Hz.
const P = globalThis.KScopeProtocol,
  $ = (id) => document.getElementById(id),
  dpr = Math.min(2, window.devicePixelRatio || 1);
// The page's whole state: every field, with what it holds. `undefined` is "nothing yet": the code tests for that, and
// the field gets its first value where that is first known. `window.kscope` is this object (start.js), for the tests.
const S = {
  // ---- the link to the radio (link.js)
  port: null, // the serial port while a radio is connected
  reader: undefined, // its reader
  writer: null, // its writer
  demo: null, // the made-up radio while the demo runs
  info: null, // KScope answers on the radio: { version, lo, hi } (its version, the lowest and highest frequency)
  helloT: undefined, // when the page last asked the radio's state
  aliveT: undefined, // when the page last answered the radio's frames with an ALIVE (keepAlive)
  tickWorker: undefined, // the worker whose timer ticks the HELLO (a hidden tab's own timers can be held back)
  ticker: undefined, // the page's own timer for it, where there is no worker
  lastRx: undefined, // when the radio was last heard
  miss: undefined, // how many times in a row it did not answer; at 3 the app counts as gone
  wantPort: undefined, // the cable went while connected: take the port again when it is back
  expectRun: undefined, // a scan was started and not stopped: start it again when the app is back
  restarting: undefined, // that start is under way
  autoDone: undefined, // ⚙ "start by itself" has started once for this connection
  errT: undefined, // when the page last told of an error of its own (once in 10 s)
  toastT: undefined, // the timer that hides the message at the bottom

  // ---- the radio's channels and what is chosen (controls.js, store.js)
  channels: [], // the radio's memory channels: { index, list, freq, name }
  listed: undefined, // they have all come on this connection
  listNames: {}, // the scan lists' names, by number
  sel: new Set(), // the channels ticked for the scan, by number
  marks: new Set(), // the channels marked with a star, by number
  list: 'all', // the group shown: 'all', 'vhf', 'uhf', 'marked' or a scan list's number
  skips: undefined, // the frequencies skipped
  recent: undefined, // Frequency: the last ones listened to
  lastListen: undefined, // the last frequency listened to, kept over a reload
  fmList: undefined, // the FM receiver's 48 stations
  fmDirty: undefined, // they were changed and not saved yet
  setups: undefined, // the saved set-ups
  impData: undefined, // a settings file that was read and waits for the answer to "replace?"
  saveT: undefined, // the timer that writes the settings a moment after a change
  noSave: undefined, // nothing is written (a settings file is being taken in)
  stepKept: undefined, // the step was chosen or brought back: Points does not set it
  rxfTitle: undefined, // the Filter's hint as the page has it (what Auto chose is added to it)

  // ---- the scan (scan.js)
  mode: 'range', // the Scan card's tab: 'range', 'list' (channels) or 'freq'
  act: 0, // at a signal: 0 stop and listen, 1 note it in Activity, 2 nothing
  scan: null, // the sweep going on: { kind: 'range' | 'list', first, step, count, freqs, ... }
  t0: undefined, // when it started
  sweeps: undefined, // how many sweeps it has made
  sweepT: [], // when each of the last 6 sweeps came (the sweeps a second)
  learning: undefined, // the warm-up: the noise is being learned, nothing stops yet
  ruleHold: undefined, // the warm-up's end is still being sent (the thresholds, the measuring)
  afterSweep: undefined, // a function to call when the sweep going on is complete
  applyT: undefined, // the timer that starts the scan again a moment after a control changed
  freqPaused: undefined, // Frequency: the frequency it was paused on (0: not paused)
  frozen: undefined, // the picture stands still (its pause button)

  // ---- the levels, in dBm (frames.js, draw.js)
  cur: [], // each point's or channel's last reading
  view: undefined, // each one as drawn: it glides to cur
  disp: undefined, // each one as the trace shows it (Live, Average or F4HWN), from each new reading
  peak: [], // each one's peak, falling slowly
  slot: undefined, // F4HWN over 128 points: the radio's 128 columns, each point read into its own
  f4col: undefined, // F4HWN: the columns as drawn in this frame
  pkq: undefined, // F4HWN's dotted peak line, a column at a time
  pkAge: undefined, // how long each of its columns has been held, ms
  pkT: undefined, // when it was last moved
  floor: undefined, // the noise: the level most points are at, rounded
  floorF: undefined, // the same before rounding, smoothed over the sweeps
  base: undefined, // channels: each one's own noise (falls quickly, rises slowly)
  npk: undefined, // channels: the loudest of each one's noise
  cthr: undefined, // channels: each one's threshold as the radio takes it (dBm + 160; 0 the common one, 255 skipped)
  sentThr: undefined, // the same as last sent
  thrT: undefined, // when they were last sent
  keepThr: undefined, // a Manual threshold from the saved settings: the next Start keeps it
  loff: undefined, // how many dB more the radio reads while it listens than in the sweep (measured)
  calib: undefined, // that measuring while it goes on: { f, lv, sent }

  // ---- listening (frames.js, controls.js)
  state: { mode: 'idle' }, // the radio's last STATE frame: { mode, paused, freq, level, stay, fm, ... }
  pendingListen: undefined, // a listening asked for that waits for the warm-up's end: { f, ... }
  manual: undefined, // the listening going on was asked for (a click, Frequency), not a stop of the scan
  manualAt: undefined, // when it was asked for
  lwant: null, // channels: the one chosen to listen to, { k, f } (two may share a frequency)
  lbar: null, // channels: the bar the listening moves, { k, v } (v: the sweep's reading, to go back to)
  lvView: undefined, // the listening level as drawn: it glides too
  noTake: undefined, // just after Skip: until this time the FM receiver does not take the station the radio stops on
  autoSkip: undefined, // the skipped frequency the radio stopped on, sent on its way
  autoSkipT: undefined, // and when (not twice in 1.5 s)
  fmHold: undefined, // the FM receiver was turned off on purpose (the FM card's Stop, or M on the radio): it does not take a station by itself
  fmOffT: undefined, // when the page last sent something that turns the FM receiver off (link.js write): the radio's own FM OFF is told apart
  ses: undefined, // the listening going on, for Activity: { t, freq, peak, ... }
  fmSes: undefined, // what the FM receiver plays, for Activity: { f, t }
  log: [], // Activity's rows
  snd: 'radio', // where the sound goes: 'radio' (its speaker), 'pc' (this computer, over USB) or 'mute'
  aud: undefined, // the USB audio that came: { clock, t0, tLast, win, rate, last, first, raw }
  player: undefined, // this computer's player (an audio worklet), made at the first click on Computer
  guide: undefined, // the guide's window while it is open ({ close, show }: guide.js), null when closed - kept for the tests
  audT: undefined, // the timer of the sound's numbers
  audFm: undefined, // Mute: the FM station the radio was last told to keep off its speaker
  audAsk: undefined, // when the radio was last told where the sound goes
  gate: undefined, // the squelch of the sound on this computer: open (true) or closed
  gateT: undefined, // when the level was last over the threshold while Audio Out is Computer
  updTold: undefined, // the version of an older radio app that was told about already (once for each connection)
  avPaused: undefined, // the page paused the sweep for the Audio view (the FM radio plays): it starts it again
  avPauseT: undefined, // when it did
  avKeep: undefined, // Resume was pressed meanwhile: the sweep is left running until the view changes
  avChip: undefined, // the sweep chip's text before the pause
  audSince: undefined, // since when there is something to hear (it listens, or its FM radio plays)
  rec: undefined, // a recording going on: a KScopeAudio.Recorder (its blocks, n, rate) and its name
  av: undefined, // the Audio view (the sound's spectrum and waterfall): { on, buf, pos, got, db, acc, accN, rows, off, lo, hi, tick, timer, hov, ydrag, lineA, msgA }
  liveT: undefined, // the timer that counts the rows still going on
  liveKey: undefined, // those rows as last drawn
  nzKey: undefined, // the now card's noise scale as last drawn
  lwT: undefined, // the timer that draws waterfall rows while the radio listens (no sweeps come then)

  // ---- the picture (draw.js)
  ylo: -130, // the dBm scale's lower end
  yhi: -40, // and its upper end
  yManual: false, // it was dragged: it does not follow the levels
  ySave: undefined, // the dragged scale of each kind of picture: { spec, list }, each { lo, hi } or null
  yKind: undefined, // the kind on now: 'spec' (Range, Frequency) or 'list' (channels)
  shrinkT: undefined, // since when the scale could be narrower (it shrinks by time)
  bandRows: undefined, // how many rows the bands' names take over the picture
  glideOn: undefined, // the levels are still gliding: another frame is due
  wfRows: 0, // how many waterfall rows there are
  wfT: undefined, // when the last one came
  wfAnim: undefined, // the new row is sliding in
  gateOn: undefined, // a radio is there (the cards are not pale), as last set
  picOff: undefined, // the picture's card is pale, as last set

  // ---- the mouse and the panes (mouse.js, panes.js)
  hov: undefined, // what the pointer rests on: { k, ev, on }
  drag: false, // the threshold line is being dragged
  dragged: undefined, // the pointer moved since it was pressed: the release is not a click
  ydrag: undefined, // the dBm scale is being dragged: { y, lo, hi }
  selA: undefined, // a drag across the picture (zoom into it): where it began, px
  selB: undefined, // and where it is now
  hist: [], // the ranges to go back to
  redo: undefined, // and forward to
  zoomT: undefined, // the timer that ends a turn of the wheel (one step back for the whole turn)
  keyT: undefined, // the timer that sends the threshold a moment after an arrow key
  ratio: undefined, // the picture's share of the left column's height (the bar between them)
  actH: undefined, // Activity's height, px
  ahSet: undefined, // it was set by hand

  test: undefined // what the tests call (start.js)
};
const fmt = (f) => (f / 100000).toFixed(5).replace(/0{1,2}$/, ''),
  MHz = (s) => Math.round(parseFloat(String(s).replace(',', '.')) * 100000);
const PAGE = '1.0.2';
const APP_NEWS =
  "the radio's battery on the page and live on the radio's screen"; /* what an older radio app misses, for the note at Connect: write it anew with each radio app */
const APP = '1.0.2'; /* the radio app this page carries (web/KScope-PC.app, Settings: Download the radio app); app/build.sh's APP_VER */
/* a range's points. The 8.33k step (833) is 25/3 kHz exact, as the radio app 1.0.1 sweeps it (the frequency at place k is
   first + floor((2500k + 1) / 3) in 10 Hz, the airband's channels to the 10 Hz, not 8.330 kHz each, which drifts) */
const ST833 = 833;
/* kF: the frequency at place k; fK: the place of f (not rounded); lastF: the range's last frequency; nPts: the points a step gives across a width */
const kF = (k, sc = S.scan) => sc.first + (sc.step === ST833 ? Math.floor((2500 * k + 1) / 3) : k * sc.step),
  fK = (f, sc = S.scan) => (f - sc.first) / (sc.step === ST833 ? 2500 / 3 : sc.step),
  lastF = (sc = S.scan) => kF(sc.count - 1, sc),
  nPts = (w, st) => Math.floor(st === ST833 ? (w * 3) / 2500 : w / st) + 1;
const FONT =
  "Selawik,'Segoe UI',system-ui,-apple-system,Roboto,'Helvetica Neue',sans-serif"; /* the page's font for what is drawn on a canvas (--font in kscope.css) */
const AV_NOTE = 'sweep paused for the Audio view'; /* the top card's line while ⚙ Pause sweep for FM in Audio holds the sweep */
const nameOf = (f) => (S.channels.find((c) => Math.abs(c.freq - f) < 125) || {}).name || '';
const listK = (f = S.state.freq) =>
  !S.scan || S.scan.kind !== 'list'
    ? -1
    : S.lwant && S.scan.freqs[S.lwant.k] === f
      ? S.lwant.k
      : S.scan.freqs.indexOf(
          f
        ); /* the channel listened to in a channel scan: the one chosen (two channels may share a frequency), else the first on that frequency */
const nameL = (f = S.state.freq) => {
  const k = listK(f);
  return k >= 0 ? S.scan.names[k] || '' : nameOf(f);
}; /* its name: the chosen channel's */
const byNum = () =>
  segVal('chOrder').v === 'num'; /* ⚙ Channels by: Number - by number in the picture and the list (the radio sweeps the same way either way) */
function orderScan() {
  // a channel scan's places in the picture: at[place] = the radio's index, pos[index] = its place. The radio sweeps the VHF input's
  // channels by number, then the UHF input's; the picture stands by frequency (then number), or by number with Channels by: Number
  const s = S.scan;
  if (!s || s.kind !== 'list') return;
  const at = [...s.mems.keys()];
  at.sort((a, b) => (byNum() ? 0 : s.freqs[a] - s.freqs[b]) || s.mems[a] - s.mems[b]);
  s.at = at;
  s.pos = [];
  at.forEach((k, i) => {
    s.pos[k] = i;
  });
}
const slot = (k) => (S.scan.pos ? S.scan.pos[k] : k); /* where channel k stands in the picture */
const MARK = '#ff7a66'; /* a marked channel's colour (the star in its row) */
const segVal = (id) => $(id).querySelector('button.on').dataset;
function setSeg(id, btn) {
  $(id)
    .querySelectorAll('button')
    .forEach((b) => b.classList.toggle('on', b === btn));
}

function pageError(e) {
  console.error(e);
  const now = performance.now();
  if (S.errT && now - S.errT < 10000) return;
  S.errT = now;
  try {
    toast("KScope hit an error and may not show everything right: reload the page. (The details are in the browser's console.)");
  } catch (x) {
    /* */
  }
}
window.addEventListener('error', (e) => pageError(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => pageError(e.reason));
